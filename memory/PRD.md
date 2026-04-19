# Famous Quotes — Product Requirements Document

## Overview
Mobile-first quotes app. Users browse famous personalities, read their quotes, save favourites, share them, and suggest new personalities. Admins manage content. Built as Expo React Native + FastAPI + MongoDB, secured by Emergent Google OAuth.

## Roles
- **User** — Google login, browse/search/filter/favourite/share quotes, submit feedback.
- **Admin** — identified by `ADMIN_EMAIL` (currently `manojsoni78@gmail.com`); manages personalities, quotes, categories, feedback.

## Features
### User
- Google login (Emergent OAuth)
- Browse personalities with quote counts + category badges
- **Search** by name
- **Filter by category** (chips: All / Leaders / Scientists / General / custom)
- Tap → view all quotes with elegant serif typography
- **Heart/unheart** quotes to save to Favourites (stored locally via AsyncStorage/IndexedDB)
- **Share** quote (native share sheet on mobile, navigator.share / clipboard on web)
- **Favourites tab** to review saved quotes
- Submit feedback suggesting new personalities
- Profile + logout

### Admin
- Add single quote (with optional category)
- Bulk upload `.xlsx` (col A: Name, col B: Quote, col C optional: Category)
- Delete personalities (cascade deletes quotes)
- View & delete user feedback

## Tech Stack
- Frontend: Expo 54, expo-router, Cormorant Garamond + Manrope fonts, `@react-native-async-storage/async-storage`
- Backend: FastAPI + Motor, aggregation pipeline for joins, openpyxl for Excel
- Auth: Emergent Google OAuth → Bearer token
- Icons: Custom Gandhi-spectacles themed icon, adaptive icon, splash (generated via PIL)

## Seed Data
- Mahatma Gandhi (Leaders, 3 quotes)
- Albert Einstein (Scientists, 3)
- Nelson Mandela (Leaders, 3)
- A. P. J. Abdul Kalam (Scientists, 2)
- Martin Luther King Jr. (Leaders, 2)

## Deployment
- Emergent native deployment health check: **PASS** (zero findings)
- All URLs/secrets from env, /api prefix, CORS open

## APK (Android 11+)
See `/app/APK_BUILD_INSTRUCTIONS.md`. Pre-configured:
- `eas.json` with `preview` profile → `buildType: apk`
- `app.json` → `android.package: com.emergent.famousquotes`
- Steps: `npm i -g eas-cli && cd frontend && eas login && eas build -p android --profile preview`

## Environment
- `backend/.env`: `MONGO_URL`, `DB_NAME`, `ADMIN_EMAIL=manojsoni78@gmail.com`
- `frontend/.env`: `EXPO_PUBLIC_BACKEND_URL`, proxy/hostname managed
