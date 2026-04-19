# Famous Quotes — Product Requirements Document

## Overview
A mobile-first quotes app where users browse famous personalities (Gandhi, Einstein, etc.) and read their quotes. Built as an Expo React Native app with a FastAPI + MongoDB backend, secured by Emergent-managed Google OAuth.

## User Roles
- **User** — logs in via Google, browses personalities/quotes, submits feedback.
- **Admin** — identified by `ADMIN_EMAIL` (default `admin@example.com`); manages personalities, quotes, feedback.

## Features
### User-facing
- Google login (Emergent OAuth)
- Browse personalities list with quote counts
- Tap personality → view all quotes in elegant serif typography
- Submit feedback suggesting new personalities
- Profile screen with logout

### Admin
- Add single quote (auto-creates personality if new)
- Bulk upload via `.xlsx` (col A: Personality, col B: Quote; header row auto-detected)
- Delete personalities (cascade deletes quotes)
- View & delete feedback

## Tech Stack
- Frontend: Expo 54 + expo-router, Cormorant Garamond + Manrope fonts
- Backend: FastAPI + Motor (MongoDB)
- Auth: Emergent Google OAuth → backend session exchange → Bearer token (stored via AsyncStorage on mobile / localStorage on web)
- Excel: openpyxl
- File picker: expo-document-picker

## Seeded Data
Gandhi, Einstein, Mandela, APJ Abdul Kalam, Martin Luther King Jr. (total 13 quotes)

## APK Build (Android 11+)
Build is not performed inside this preview environment. To produce an APK:
```bash
cd /app/frontend
npm i -g eas-cli
eas login                    # requires Expo account
eas build:configure
eas build -p android --profile preview   # creates installable APK
```
A `preview` profile in `eas.json` should have `"buildType": "apk"`. The resulting APK can be side-loaded on Android 11+ devices. `android.package` is set to `com.emergent.famousquotes`.

## Deployment
- Ready for Emergent native deployment (health check passed)
- Backend binds to 0.0.0.0:8001, all routes prefixed `/api`
- No hardcoded URLs/secrets; all read from `.env`
