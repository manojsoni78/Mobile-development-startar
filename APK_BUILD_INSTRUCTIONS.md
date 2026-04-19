# Build an Installable APK for Android 11+

The `eas build` command requires an Expo account and the EAS cloud — it cannot run inside this preview environment. Below are the exact steps to produce an APK on your local machine.

## 1. Prerequisites (on your laptop, not here)
- Node.js 18+ installed
- An Expo account — sign up free at https://expo.dev/signup

## 2. Download this project
Click **"Save to GitHub"** in the Emergent UI (or download the zip) so you have `/app/frontend` on your laptop.

## 3. Install the EAS CLI
```bash
npm install -g eas-cli
```

## 4. Log in
```bash
cd frontend
eas login          # enter Expo username / password
```

## 5. Link the project (first-time only)
```bash
eas init --id <your-expo-project-id>
```
Or just run `eas build` and answer "yes" when it asks to create a new EAS project.

## 6. Build the APK
```bash
eas build -p android --profile preview
```
- Uses the `preview` profile from `eas.json` (already configured with `"buildType": "apk"`).
- The build runs on Expo's cloud (~10–20 minutes).
- On completion you will get a download URL for the `.apk` file.

## 7. Install on Android 11+
- Transfer the downloaded `.apk` to your Android device.
- Enable **Install from unknown sources** for your file manager.
- Tap the file to install.

## Notes
- Target SDK: Expo 54 → Android 14 (minSdk defaults to 24, compatible with Android 11+).
- `android.package` is `com.emergent.famousquotes` (in `app.json`); change it before your first build if you want a custom id.
- If you want Google Play submission later, switch to the `production` profile which builds an `.aab`.

## Troubleshooting
- **`EAS project not configured`** → run `eas init` inside `frontend/`.
- **`Invalid credentials`** → `eas credentials` → let EAS generate a new Android keystore.
- **API calls fail from the APK** → make sure `EXPO_PUBLIC_BACKEND_URL` in `frontend/.env` points to your **deployed** backend URL (not the preview) before running `eas build`.
