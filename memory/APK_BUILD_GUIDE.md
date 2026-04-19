# Building an APK for NewTown Colony Connect Business App

APK builds happen on **Expo's cloud servers** (EAS Build) — free tier is fine for personal / internal distribution. You cannot build an APK from inside the Emergent container.

Below is the exact sequence you run on **your own laptop** (Windows / Mac / Linux). Total time: ~15–25 min for the build.

---

## 1. One-time setup (do this once on your laptop)

```bash
# install Node 18+ if not installed, then:
npm install -g eas-cli
eas --version       # verify
```

Sign up / sign in at https://expo.dev if you don't have an account. Then:

```bash
eas login
# enter the username + password you registered
```

---

## 2. Get the project code on your laptop

**Option A — Use Emergent "Save to GitHub"** (easiest)
1. Push this repo to your GitHub from the Emergent sidebar.
2. `git clone <your-repo-url>`
3. `cd <repo>/frontend`
4. `yarn install`

**Option B — Download zip from Emergent** and extract, then:
```bash
cd frontend
yarn install
```

---

## 3. Set your production backend URL

Before building, point the APK to your **deployed** backend (not the preview URL).

Edit `frontend/eas.json` → replace `https://colony-marketplace.preview.emergentagent.com` inside `build.preview.env.EXPO_PUBLIC_BACKEND_URL` and `build.production.env.EXPO_PUBLIC_BACKEND_URL` with your Emergent deployment URL, e.g. `https://newtown.emergent.host`.

You can keep it as the preview URL for testing — both work.

---

## 4. Link the project to your Expo account (first time only)

```bash
cd frontend
eas init
# accept defaults — it creates an entry in expo.dev and updates app.json with a project id
```

---

## 5. Trigger the APK build

```bash
eas build -p android --profile preview
```

This will:
- Queue the build on Expo's cloud servers
- Use the `preview` profile → output is `.apk` (not `.aab`)
- Take ~15–25 min for the first build (cached thereafter)

When it finishes, you'll see a URL like:
```
https://expo.dev/accounts/<you>/projects/newtown-colony-connect-business-app/builds/<id>
```

Click it → **Download** button gives you `application-xxxxx.apk`.

---

## 6. Install the APK

**On your Android phone:**
1. Transfer the `.apk` file to your phone (USB / Google Drive / WhatsApp).
2. Open the file → Android will prompt "Install unknown apps". Allow for your file manager.
3. Install → open **NewTown Colony Connect Business App**.
4. Sign in with `manojsoni78@gmail.com` / `abc@123`.

**To share with others (internal distribution):**
- Copy the Expo download URL — anyone with the link can download the APK.
- Or upload the `.apk` to Google Drive / Firebase App Distribution / direct download link.

---

## 7. For Play Store submission (later)

When ready to publish officially:
```bash
eas build -p android --profile production     # produces .aab (App Bundle)
eas submit -p android                         # uploads to Play Console directly
```

You'll need:
- Play Console developer account (one-time $25)
- Privacy policy URL (mandatory)
- Feature graphic 1024×500
- At least 2 phone screenshots
- Data Safety form filled

---

## Troubleshooting

**"Android package com.newtown.colonyconnect must be unique"** → already handled, unique package set.

**Build fails with SDK mismatch** → run `npx expo install --fix` locally then rebuild.

**Want both platforms?**
```bash
eas build -p all --profile preview        # Android APK + iOS (simulator build)
```

iOS distribution requires an Apple Developer account ($99/year) for real-device builds.

---

## Current config summary
| Setting | Value |
|---|---|
| App name | NewTown Colony Connect Business App |
| Android package | com.newtown.colonyconnect |
| iOS bundle ID | com.newtown.colonyconnect |
| Version | 1.0.0 |
| versionCode | 1 |
| Target SDK | 35 (Android 15) — meets Play Store 2025 requirement |
| Permissions | CAMERA, RECORD_AUDIO, READ_MEDIA_IMAGES, READ_MEDIA_VIDEO |
