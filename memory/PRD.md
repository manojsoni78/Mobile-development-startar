# NewTown Colony Connect Business App - PRD

## Overview
A mobile-first community marketplace app where residents of Newtown colonies can post service ads (tuitions, home-cooked food, baking, etc.) and discover neighbourhood services. Admins moderate all ads, manage allowed societies, receive feedback, and handle abuse reports.

## Users
- **Resident**: Self-registers, posts ads (needs admin approval), browses feed, contacts admin, reports shops.
- **Admin** (pre-seeded: admin@newtown.com / admin123): Approves / rejects / suspends / deletes ads, adds or removes allowed societies, reviews feedback inbox and reports.

## Core Features (Shipped)
- **Auth**: JWT Bearer auth (no cookies - mobile-first). Register (resident role default). Pre-seeded admin account on startup.
- **Service Ads**: Resident name, Enterprise name, Mobile, Description, Society (from allowed list), Photo or 5-sec video upload (base64), Product list (name / price / size / min units), Payment terms (COD / Shop Visit / QR Code) with optional QR image upload.
- **Moderation Workflow**: `pending` → admin `approve` → `approved` (appears in feed) or `rejected`. Admin can `suspend` any live ad.
- **Society Management**: Admin can add or remove allowed society names. Residents can only pick from the list when posting.
- **Report Button**: On each feed card. Resident submits a reason → admin reports inbox.
- **Contact Admin**: Dedicated tab with simple form (name, subject, message). Admin inbox with read/unread markers.
- **Resident Tabs**: Discover (feed + society filter + FAB), My Ads (status per card, delete), Contact, Profile.
- **Admin Tabs**: Pending, Services (Approved / Suspended / Rejected), Reports, Societies, Messages, Profile.

## Tech Stack
- **Backend**: FastAPI + Motor (MongoDB) + PyJWT + bcrypt. UUID-based IDs (no ObjectId leaks).
- **Frontend**: Expo Router (SDK 54) + React Native + axios + AsyncStorage + expo-image-picker.
- **Storage**: MongoDB collections - `users`, `societies`, `services`, `reports`, `messages`. Base64 media stored inline.
- **Design**: Organic & Earthy palette (moss green #2C4A3B, terracotta #C85A40, bone #F9F6F0) — community-friendly cohesive aesthetic.

## Key API Endpoints (all `/api` prefixed)
- `POST /auth/register`, `POST /auth/login`, `GET /auth/me`
- `GET /societies`, `POST /societies` (admin), `DELETE /societies/{id}` (admin)
- `POST /services`, `GET /services`, `GET /services/mine`, `DELETE /services/{id}`
- `GET /admin/services?status=...`, `POST /admin/services/{id}/(approve|reject|suspend|unsuspend)`, `DELETE /admin/services/{id}`
- `POST /reports`, `GET /admin/reports`
- `POST /messages`, `GET /admin/messages`, `POST /admin/messages/{id}/read`

## Business Enhancement Hook
Admin can boost monetisation later by adding "Featured Ad" slots (paid via Stripe UPI) – the approval UI is already in place to flip a `featured` flag.

## Google Play Compliance (Feb 2026)
- ✅ Unique Android package: `com.newtown.colonyconnect`, `versionCode: 1`
- ✅ In-app account deletion: `DELETE /api/auth/me` cascades user + ads + reports + blocks (Profile → "Delete My Account")
- ✅ Admin self-delete blocked (prevents admin lockout)
- ✅ Block seller flow: `POST/DELETE /api/blocks` + "Blocked Sellers" screen under Profile
- ✅ Feed server-side filters ads from blocked sellers
- ✅ Report + admin moderation + report inbox (already shipped)
- ✅ Permission rationales set for iOS (NSPhotoLibrary/NSCamera/NSMicrophone) and Android plugin config
- Pending for Play Console upload: Privacy Policy URL, Data Safety form declarations, feature graphic / screenshots

## Credentials
- Admin (seeded): `admin@newtown.com` / `admin123`
- Test resident: register via UI or API.
