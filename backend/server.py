from fastapi import FastAPI, APIRouter, HTTPException, Depends, Header, UploadFile, File, Request
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import io
import logging
import uuid
import requests
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime, timezone, timedelta
from openpyxl import load_workbook

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]
ADMIN_EMAIL = os.environ.get('ADMIN_EMAIL', 'admin@example.com').lower()

app = FastAPI()
api_router = APIRouter(prefix="/api")

# ============================ MODELS ============================
class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    is_admin: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Personality(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    bio: Optional[str] = ""
    category: Optional[str] = "General"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Quote(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    personality_id: str
    personality_name: str
    text: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Feedback(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    user_email: str
    message: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class AddQuoteRequest(BaseModel):
    personality_name: str
    quote_text: str
    category: Optional[str] = "General"

class FeedbackRequest(BaseModel):
    message: str

class SessionExchangeRequest(BaseModel):
    session_id: str

# ============================ AUTH HELPER ============================
async def get_current_user(authorization: Optional[str] = Header(None)) -> User:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = authorization.replace("Bearer ", "").strip()
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="Invalid session")
    expires_at = session.get("expires_at")
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    if expires_at and expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    if expires_at and expires_at < datetime.now(timezone.utc):
        raise HTTPException(status_code=401, detail="Session expired")
    user_doc = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user_doc:
        raise HTTPException(status_code=401, detail="User not found")
    return User(**user_doc)

async def require_admin(user: User = Depends(get_current_user)) -> User:
    if not user.is_admin:
        raise HTTPException(status_code=403, detail="Admin access required")
    return user

# ============================ AUTH ROUTES ============================
@api_router.post("/auth/session")
async def exchange_session(req: SessionExchangeRequest):
    # REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH
    try:
        r = requests.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": req.session_id},
            timeout=10,
        )
        if r.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session_id")
        data = r.json()
    except requests.RequestException as e:
        raise HTTPException(status_code=502, detail=f"Auth provider error: {e}")

    email = data["email"].lower()
    name = data["name"]
    picture = data.get("picture", "")
    session_token = data["session_token"]

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture, "is_admin": email == ADMIN_EMAIL}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "is_admin": email == ADMIN_EMAIL,
            "created_at": datetime.now(timezone.utc),
        })

    expires_at = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires_at,
        "created_at": datetime.now(timezone.utc),
    })

    user_doc = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    return {"session_token": session_token, "user": User(**user_doc).model_dump(mode="json")}

@api_router.get("/auth/me")
async def auth_me(user: User = Depends(get_current_user)):
    return user.model_dump(mode="json")

@api_router.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(None)):
    if authorization and authorization.startswith("Bearer "):
        token = authorization.replace("Bearer ", "").strip()
        await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}

# ============================ PERSONALITIES & QUOTES ============================
@api_router.get("/personalities")
async def list_personalities(user: User = Depends(get_current_user)):
    pipeline = [
        {"$lookup": {"from": "quotes", "localField": "id", "foreignField": "personality_id", "as": "_quotes"}},
        {"$addFields": {"quote_count": {"$size": "$_quotes"}}},
        {"$project": {"_id": 0, "_quotes": 0}},
        {"$sort": {"name": 1}},
    ]
    return await db.personalities.aggregate(pipeline).to_list(1000)

@api_router.get("/categories")
async def list_categories(user: User = Depends(get_current_user)):
    cats = await db.personalities.distinct("category")
    return sorted([c for c in cats if c])

@api_router.get("/personalities/{personality_id}/quotes")
async def get_quotes(personality_id: str, user: User = Depends(get_current_user)):
    personality = await db.personalities.find_one({"id": personality_id}, {"_id": 0})
    if not personality:
        raise HTTPException(status_code=404, detail="Personality not found")
    quotes = await db.quotes.find({"personality_id": personality_id}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return {"personality": personality, "quotes": quotes}

# ============================ ADMIN ROUTES ============================
async def _add_quote(personality_name: str, quote_text: str, category: str = "General"):
    name = personality_name.strip()
    text = quote_text.strip()
    cat = (category or "General").strip() or "General"
    if not name or not text:
        return None
    p = await db.personalities.find_one({"name": name}, {"_id": 0})
    if not p:
        p_obj = Personality(name=name, category=cat)
        p = p_obj.model_dump()
        await db.personalities.insert_one(p.copy())
    else:
        # Update category if personality exists with default
        if cat and p.get("category") in (None, "", "General") and cat != "General":
            await db.personalities.update_one({"id": p["id"]}, {"$set": {"category": cat}})
    q_obj = Quote(personality_id=p["id"], personality_name=name, text=text)
    await db.quotes.insert_one(q_obj.model_dump())
    return q_obj

@api_router.post("/admin/quote")
async def add_single_quote(req: AddQuoteRequest, admin: User = Depends(require_admin)):
    q = await _add_quote(req.personality_name, req.quote_text, req.category or "General")
    if not q:
        raise HTTPException(status_code=400, detail="Invalid data")
    return {"ok": True, "quote": q.model_dump(mode="json")}

@api_router.post("/admin/bulk-upload")
async def bulk_upload(file: UploadFile = File(...), admin: User = Depends(require_admin)):
    if not file.filename.endswith((".xlsx", ".xls")):
        raise HTTPException(status_code=400, detail="Upload .xlsx or .xls file")
    contents = await file.read()
    try:
        wb = load_workbook(io.BytesIO(contents), read_only=True, data_only=True)
        ws = wb.active
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Cannot read excel: {e}")

    added = 0
    skipped = 0
    rows = list(ws.iter_rows(values_only=True))
    # Skip header row if first row looks like header
    if rows and rows[0] and isinstance(rows[0][0], str) and rows[0][0].strip().lower() in ("name", "personality", "personality name"):
        rows = rows[1:]
    for row in rows:
        if not row or len(row) < 2:
            skipped += 1
            continue
        name = row[0]
        quote = row[1]
        category = row[2] if len(row) >= 3 and row[2] else "General"
        if not name or not quote:
            skipped += 1
            continue
        q = await _add_quote(str(name), str(quote), str(category))
        if q:
            added += 1
        else:
            skipped += 1
    return {"ok": True, "added": added, "skipped": skipped}

@api_router.delete("/admin/personality/{personality_id}")
async def delete_personality(personality_id: str, admin: User = Depends(require_admin)):
    await db.quotes.delete_many({"personality_id": personality_id})
    res = await db.personalities.delete_one({"id": personality_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}

@api_router.delete("/admin/quote/{quote_id}")
async def delete_quote(quote_id: str, admin: User = Depends(require_admin)):
    res = await db.quotes.delete_one({"id": quote_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}

# ============================ FEEDBACK ============================
@api_router.post("/feedback")
async def submit_feedback(req: FeedbackRequest, user: User = Depends(get_current_user)):
    if not req.message.strip():
        raise HTTPException(status_code=400, detail="Message required")
    fb = Feedback(
        user_id=user.user_id,
        user_name=user.name,
        user_email=user.email,
        message=req.message.strip(),
    )
    await db.feedback.insert_one(fb.model_dump())
    return {"ok": True, "feedback": fb.model_dump(mode="json")}

@api_router.get("/admin/feedback")
async def list_feedback(admin: User = Depends(require_admin)):
    items = await db.feedback.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    return items

@api_router.delete("/admin/feedback/{feedback_id}")
async def delete_feedback(feedback_id: str, admin: User = Depends(require_admin)):
    res = await db.feedback.delete_one({"id": feedback_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Not found")
    return {"ok": True}

# ============================ SEED DATA ============================
SEED_DATA = [
    ("Mahatma Gandhi", "Leaders", [
        "Be the change that you wish to see in the world.",
        "The weak can never forgive. Forgiveness is the attribute of the strong.",
        "An eye for an eye only ends up making the whole world blind.",
    ]),
    ("Albert Einstein", "Scientists", [
        "Imagination is more important than knowledge.",
        "Life is like riding a bicycle. To keep your balance, you must keep moving.",
        "Try not to become a man of success, but rather try to become a man of value.",
    ]),
    ("Nelson Mandela", "Leaders", [
        "Education is the most powerful weapon which you can use to change the world.",
        "It always seems impossible until it's done.",
        "The greatest glory in living lies not in never falling, but in rising every time we fall.",
    ]),
    ("A. P. J. Abdul Kalam", "Scientists", [
        "Dream is not that which you see while sleeping it is something that does not let you sleep.",
        "If you want to shine like a sun, first burn like a sun.",
    ]),
    ("Martin Luther King Jr.", "Leaders", [
        "Darkness cannot drive out darkness; only light can do that. Hate cannot drive out hate; only love can do that.",
        "The time is always right to do what is right.",
    ]),
]

async def seed_db():
    count = await db.personalities.count_documents({})
    if count > 0:
        # backfill categories for existing personalities if missing
        await db.personalities.update_many({"category": {"$exists": False}}, {"$set": {"category": "General"}})
        return
    for name, category, quotes in SEED_DATA:
        p = Personality(name=name, category=category)
        await db.personalities.insert_one(p.model_dump())
        for qt in quotes:
            q = Quote(personality_id=p.id, personality_name=name, text=qt)
            await db.quotes.insert_one(q.model_dump())
    logger.info("Database seeded with initial personalities")

# ============================ HEALTH ============================
@api_router.get("/")
async def root():
    return {"message": "Famous Quotes API", "status": "ok"}

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

@app.on_event("startup")
async def on_startup():
    await seed_db()

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
