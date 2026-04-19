from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import uuid
import logging
from datetime import datetime, timezone, timedelta
from typing import List, Optional, Literal

import bcrypt
import jwt
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr

# --- Setup ---
mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI(title="Newtown Residents Business App")
api_router = APIRouter(prefix="/api")

JWT_ALGORITHM = "HS256"
JWT_SECRET = os.environ["JWT_SECRET"]


# --- Helpers ---
def hash_password(password: str) -> str:
    salt = bcrypt.gensalt()
    return bcrypt.hashpw(password.encode("utf-8"), salt).decode("utf-8")


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))
    except Exception:
        return False


def create_access_token(user_id: str, email: str, role: str) -> str:
    payload = {
        "sub": user_id,
        "email": email,
        "role": role,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "type": "access",
    }
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)


def now_utc() -> datetime:
    return datetime.now(timezone.utc)


def serialize(doc: dict) -> dict:
    if not doc:
        return doc
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    for k, v in list(doc.items()):
        if isinstance(v, datetime):
            doc[k] = v.isoformat()
    return doc


async def get_current_user(request: Request) -> dict:
    auth_header = request.headers.get("Authorization", "")
    if not auth_header.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Not authenticated")
    token = auth_header[7:]
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        return serialize(user)
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")


async def require_admin(user: dict = Depends(get_current_user)) -> dict:
    if user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Admin access required")
    return user


# --- Models ---
class RegisterInput(BaseModel):
    name: str
    email: EmailStr
    password: str


class LoginInput(BaseModel):
    email: EmailStr
    password: str


class SocietyInput(BaseModel):
    name: str


class ProductItem(BaseModel):
    name: str
    price: float
    size: Optional[str] = ""
    min_units: Optional[str] = ""


class ServiceAdInput(BaseModel):
    resident_name: str
    enterprise_name: str
    mobile: str
    description: str
    society: str
    media_base64: Optional[str] = ""  # data URI base64 image OR video
    media_type: Literal["image", "video", "none"] = "image"
    products: List[ProductItem] = []
    payment_terms: List[Literal["COD", "Shop Visit", "QR Code"]] = []
    qr_code_base64: Optional[str] = ""


class ReportInput(BaseModel):
    service_id: str
    reason: str


class MessageInput(BaseModel):
    name: str
    email: Optional[str] = ""
    subject: str
    message: str


# --- Auth ---
@api_router.post("/auth/register")
async def register(data: RegisterInput):
    email = data.email.lower().strip()
    existing = await db.users.find_one({"email": email})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_doc = {
        "id": str(uuid.uuid4()),
        "name": data.name.strip(),
        "email": email,
        "password_hash": hash_password(data.password),
        "role": "resident",
        "created_at": now_utc(),
    }
    await db.users.insert_one(user_doc)
    token = create_access_token(user_doc["id"], email, "resident")
    return {"token": token, "user": serialize(dict(user_doc))}


@api_router.post("/auth/login")
async def login(data: LoginInput):
    email = data.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(data.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user["id"], email, user["role"])
    return {"token": token, "user": serialize(dict(user))}


@api_router.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return user


@api_router.delete("/auth/me")
async def delete_my_account(user: dict = Depends(get_current_user)):
    """Permanently delete the current user and all their data (Google Play compliance)."""
    uid = user["id"]
    if user.get("role") == "admin":
        raise HTTPException(status_code=400, detail="Admin account cannot be self-deleted")
    # Cascade delete all user-owned data
    await db.services.delete_many({"user_id": uid})
    await db.reports.delete_many({"reporter_id": uid})
    await db.blocks.delete_many({"$or": [{"blocker_id": uid}, {"blocked_user_id": uid}]})
    await db.users.delete_one({"id": uid})
    return {"ok": True, "deleted": True}


# --- Blocks ---
class BlockInput(BaseModel):
    user_id: str


@api_router.post("/blocks")
async def block_user(data: BlockInput, user: dict = Depends(get_current_user)):
    if data.user_id == user["id"]:
        raise HTTPException(status_code=400, detail="You cannot block yourself")
    target = await db.users.find_one({"id": data.user_id})
    if not target:
        raise HTTPException(status_code=404, detail="User not found")
    existing = await db.blocks.find_one({"blocker_id": user["id"], "blocked_user_id": data.user_id})
    if existing:
        return {"ok": True, "already_blocked": True}
    doc = {
        "id": str(uuid.uuid4()),
        "blocker_id": user["id"],
        "blocked_user_id": data.user_id,
        "blocked_name": target.get("name", ""),
        "created_at": now_utc(),
    }
    await db.blocks.insert_one(doc)
    return serialize(dict(doc))


@api_router.delete("/blocks/{blocked_user_id}")
async def unblock_user(blocked_user_id: str, user: dict = Depends(get_current_user)):
    res = await db.blocks.delete_one({"blocker_id": user["id"], "blocked_user_id": blocked_user_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Block not found")
    return {"ok": True}


@api_router.get("/blocks")
async def list_my_blocks(user: dict = Depends(get_current_user)):
    items = await db.blocks.find({"blocker_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
    return items


# --- Societies ---
@api_router.get("/societies")
async def list_societies():
    items = await db.societies.find({}, {"_id": 0}).sort("name", 1).to_list(500)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
    return items


@api_router.post("/societies")
async def add_society(data: SocietyInput, admin: dict = Depends(require_admin)):
    name = data.name.strip()
    if not name:
        raise HTTPException(status_code=400, detail="Society name required")
    existing = await db.societies.find_one({"name": name})
    if existing:
        raise HTTPException(status_code=400, detail="Society already exists")
    doc = {"id": str(uuid.uuid4()), "name": name, "created_at": now_utc()}
    await db.societies.insert_one(doc)
    return serialize(dict(doc))


@api_router.delete("/societies/{society_id}")
async def delete_society(society_id: str, admin: dict = Depends(require_admin)):
    res = await db.societies.delete_one({"id": society_id})
    if res.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Society not found")
    return {"ok": True}


# --- Services ---
async def _get_service_doc(service_id: str):
    svc = await db.services.find_one({"id": service_id})
    if not svc:
        raise HTTPException(status_code=404, detail="Service not found")
    return svc


@api_router.post("/services")
async def create_service(data: ServiceAdInput, user: dict = Depends(get_current_user)):
    # Validate society exists
    soc = await db.societies.find_one({"name": data.society})
    if not soc:
        raise HTTPException(status_code=400, detail="Society not allowed. Please choose a listed society.")
    doc = {
        "id": str(uuid.uuid4()),
        "user_id": user["id"],
        "user_email": user["email"],
        "resident_name": data.resident_name.strip(),
        "enterprise_name": data.enterprise_name.strip(),
        "mobile": data.mobile.strip(),
        "description": data.description.strip(),
        "society": data.society.strip(),
        "media_base64": data.media_base64 or "",
        "media_type": data.media_type,
        "products": [p.dict() for p in data.products],
        "payment_terms": data.payment_terms,
        "qr_code_base64": data.qr_code_base64 or "",
        "status": "pending",  # pending | approved | rejected | suspended
        "report_count": 0,
        "created_at": now_utc(),
        "updated_at": now_utc(),
    }
    await db.services.insert_one(doc)
    return serialize(dict(doc))


@api_router.get("/services")
async def list_approved_services(society: Optional[str] = None, request: Request = None):
    q: dict = {"status": "approved"}
    if society:
        q["society"] = society
    # Exclude services from sellers the caller has blocked (if logged in)
    blocked_ids: list = []
    auth_header = request.headers.get("Authorization", "") if request else ""
    if auth_header.startswith("Bearer "):
        try:
            payload = jwt.decode(auth_header[7:], JWT_SECRET, algorithms=[JWT_ALGORITHM])
            uid = payload.get("sub")
            if uid:
                blocks = await db.blocks.find({"blocker_id": uid}, {"_id": 0, "blocked_user_id": 1}).to_list(500)
                blocked_ids = [b["blocked_user_id"] for b in blocks]
        except Exception:
            pass
    if blocked_ids:
        q["user_id"] = {"$nin": blocked_ids}
    items = await db.services.find(q, {"_id": 0}).sort("created_at", -1).to_list(500)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
        if isinstance(i.get("updated_at"), datetime):
            i["updated_at"] = i["updated_at"].isoformat()
    return items


@api_router.get("/services/mine")
async def list_my_services(user: dict = Depends(get_current_user)):
    items = await db.services.find({"user_id": user["id"]}, {"_id": 0}).sort("created_at", -1).to_list(500)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
        if isinstance(i.get("updated_at"), datetime):
            i["updated_at"] = i["updated_at"].isoformat()
    return items


@api_router.get("/services/{service_id}")
async def get_service(service_id: str):
    svc = await _get_service_doc(service_id)
    return serialize(dict(svc))


@api_router.delete("/services/{service_id}")
async def delete_service(service_id: str, user: dict = Depends(get_current_user)):
    svc = await _get_service_doc(service_id)
    if svc["user_id"] != user["id"] and user.get("role") != "admin":
        raise HTTPException(status_code=403, detail="Not permitted")
    await db.services.delete_one({"id": service_id})
    return {"ok": True}


# --- Admin Service Moderation ---
@api_router.get("/admin/services")
async def admin_list_services(status: Optional[str] = None, admin: dict = Depends(require_admin)):
    q: dict = {}
    if status:
        q["status"] = status
    items = await db.services.find(q, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
        if isinstance(i.get("updated_at"), datetime):
            i["updated_at"] = i["updated_at"].isoformat()
    return items


@api_router.post("/admin/services/{service_id}/approve")
async def admin_approve(service_id: str, admin: dict = Depends(require_admin)):
    await _get_service_doc(service_id)
    await db.services.update_one(
        {"id": service_id},
        {"$set": {"status": "approved", "updated_at": now_utc()}},
    )
    return {"ok": True}


@api_router.post("/admin/services/{service_id}/reject")
async def admin_reject(service_id: str, admin: dict = Depends(require_admin)):
    await _get_service_doc(service_id)
    await db.services.update_one(
        {"id": service_id},
        {"$set": {"status": "rejected", "updated_at": now_utc()}},
    )
    return {"ok": True}


@api_router.post("/admin/services/{service_id}/suspend")
async def admin_suspend(service_id: str, admin: dict = Depends(require_admin)):
    await _get_service_doc(service_id)
    await db.services.update_one(
        {"id": service_id},
        {"$set": {"status": "suspended", "updated_at": now_utc()}},
    )
    return {"ok": True}


@api_router.post("/admin/services/{service_id}/unsuspend")
async def admin_unsuspend(service_id: str, admin: dict = Depends(require_admin)):
    await _get_service_doc(service_id)
    await db.services.update_one(
        {"id": service_id},
        {"$set": {"status": "approved", "updated_at": now_utc()}},
    )
    return {"ok": True}


@api_router.delete("/admin/services/{service_id}")
async def admin_delete_service(service_id: str, admin: dict = Depends(require_admin)):
    await _get_service_doc(service_id)
    await db.services.delete_one({"id": service_id})
    await db.reports.delete_many({"service_id": service_id})
    return {"ok": True}


# --- Reports ---
@api_router.post("/reports")
async def report_service(data: ReportInput, user: dict = Depends(get_current_user)):
    svc = await _get_service_doc(data.service_id)
    doc = {
        "id": str(uuid.uuid4()),
        "service_id": data.service_id,
        "service_name": svc.get("enterprise_name", ""),
        "reporter_id": user["id"],
        "reporter_email": user["email"],
        "reason": data.reason.strip(),
        "created_at": now_utc(),
    }
    await db.reports.insert_one(doc)
    await db.services.update_one(
        {"id": data.service_id}, {"$inc": {"report_count": 1}}
    )
    return serialize(dict(doc))


@api_router.get("/admin/reports")
async def admin_list_reports(admin: dict = Depends(require_admin)):
    items = await db.reports.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
    return items


# --- Messages / Feedback ---
@api_router.post("/messages")
async def submit_message(data: MessageInput):
    doc = {
        "id": str(uuid.uuid4()),
        "name": data.name.strip(),
        "email": (data.email or "").strip(),
        "subject": data.subject.strip(),
        "message": data.message.strip(),
        "created_at": now_utc(),
        "read": False,
    }
    await db.messages.insert_one(doc)
    return serialize(dict(doc))


@api_router.get("/admin/messages")
async def admin_list_messages(admin: dict = Depends(require_admin)):
    items = await db.messages.find({}, {"_id": 0}).sort("created_at", -1).to_list(1000)
    for i in items:
        if isinstance(i.get("created_at"), datetime):
            i["created_at"] = i["created_at"].isoformat()
    return items


@api_router.post("/admin/messages/{message_id}/read")
async def admin_mark_read(message_id: str, admin: dict = Depends(require_admin)):
    res = await db.messages.update_one({"id": message_id}, {"$set": {"read": True}})
    if res.matched_count == 0:
        raise HTTPException(status_code=404, detail="Message not found")
    return {"ok": True}


# --- Root ---
@api_router.get("/")
async def root():
    return {"app": "NewTown Colony Connect Business App", "status": "ok"}


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

logging.basicConfig(level=logging.INFO, format="%(asctime)s - %(name)s - %(levelname)s - %(message)s")
logger = logging.getLogger(__name__)


@app.on_event("startup")
async def on_startup():
    # Indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.societies.create_index("name", unique=True)
    await db.services.create_index("id", unique=True)
    await db.services.create_index("user_id")
    await db.services.create_index("status")
    await db.blocks.create_index([("blocker_id", 1), ("blocked_user_id", 1)], unique=True)

    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@newtown.com").lower()
    admin_password = os.environ.get("ADMIN_PASSWORD", "admin123")
    # Remove any stale admin accounts whose email no longer matches the env
    await db.users.delete_many({"role": "admin", "email": {"$ne": admin_email}})
    existing = await db.users.find_one({"email": admin_email})
    if existing is None:
        await db.users.insert_one({
            "id": str(uuid.uuid4()),
            "name": "Admin",
            "email": admin_email,
            "password_hash": hash_password(admin_password),
            "role": "admin",
            "created_at": now_utc(),
        })
        logger.info(f"Seeded admin: {admin_email}")
    elif not verify_password(admin_password, existing["password_hash"]):
        await db.users.update_one(
            {"email": admin_email},
            {"$set": {"password_hash": hash_password(admin_password), "role": "admin"}},
        )
        logger.info(f"Updated admin password for: {admin_email}")

    # Seed default societies
    default_societies = [
        "Newtown Heights",
        "Newtown Greens",
        "Newtown Palms",
        "Newtown Orchid",
    ]
    for s in default_societies:
        if not await db.societies.find_one({"name": s}):
            await db.societies.insert_one({"id": str(uuid.uuid4()), "name": s, "created_at": now_utc()})


@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()
