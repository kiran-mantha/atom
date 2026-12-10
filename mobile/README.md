# ATOM Mobile (Android)

A fully local, standalone Android app for ATOM. The UI is a React + Vite + Tailwind app
(`mobile/`) packaged with Capacitor into an installable APK. **There is no server, no Google
login, and no account required.** Everything runs on the device: your Gemini API key, tasks,
agenda, chat, notes, and settings are stored locally on the phone.

```
mobile/
├─ src/                 React UI (Onboarding, Home tray, Voice, Config)
├─ public/              Logo + PWA manifest
├─ capacitor.config.ts  Android shell config (standalone, bundled UI)
└─ android/             Generated native Android project (Gradle)
```

## No Google login

ATOM Mobile is a local app with config loaded on the device. You do **not** sign in with
Google, there is no allowlist, and no `atom_session` cookie is involved. The only Google
interaction is calling the Gemini API directly with the API key you enter in Configuration —
that key stays on this device.

## Where data lives

All app data is stored on the device in Capacitor Preferences (Android SharedPreferences)
under the key `atom.data.v1`:

- Daily checklist
- Agenda & events
- Atom chat history
- Memory notes
- Settings (models, voice, honorific, API key, fireflies)

Nothing is uploaded to an ATOM server.

## Battery

The drifting **fireflies** backdrop is the app's heaviest animation. Turn it off in
**Configuration → Appearance & Battery** to stop the animation loop completely (the backdrop then
paints once and never schedules another frame). The loop also pauses automatically while the app is
in the background.

## Keeping your data (portability)

App storage is tied to the installed app, so if you uninstall ATOM the in-app data is removed
unless you have a copy. To keep your data forever:

1. **Export a backup** — open the **Data & Backup** card and tap **Export Backup**. A JSON
   file (`atom-backup-YYYY-MM-DD-HHMM.json`) is written to the app's Documents folder and the
   Android share sheet opens so you can save it to Drive, email it to yourself, copy it to a
   computer, etc. That file is your portable copy and survives app deletion.
2. **Restore** — on any device (or after a reinstall), open **Data & Backup** → **Restore
   From File** and select your exported JSON. All your tasks, events, chat, and notes come back.
3. **Android Auto Backup** — `android:allowBackup="true"` plus `res/xml/backup_rules.xml`
   includes SharedPreferences in Android Auto Backup, so a reinstall on the same device can
   restore the in-app store. The exported file is still the copy you fully control.

## Build the Android APK

Prerequisites: JDK 17+, Android SDK (platform 37, build-tools 37) and `ANDROID_HOME` set.

```bash
# 1. Build the mobile UI bundled into the APK
npm run build -w mobile

# 2. Sync native assets into the Android project
npm run cap:sync -w mobile

# 3. Build the debug APK
npm run android:apk -w mobile
# -> mobile/android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on a connected device/emulator:

```bash
adb install -r mobile/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n ai.atom.mobile/.MainActivity
```

## Run the UI in a browser (fastest loop)

```bash
npm run dev -w mobile
```

Open http://localhost:5174 — no login required, just add your Gemini API key in Configuration
to enable Chat and Voice.

## Native permissions

`android/app/src/main/AndroidManifest.xml` declares:

- `android.permission.INTERNET` (Gemini API calls)
- `android.permission.RECORD_AUDIO`
- `android.permission.MODIFY_AUDIO_SETTINGS`

Cleartext HTTP is never allowed (`res/xml/network_security_config.xml`); all traffic is HTTPS
to the Gemini API.

## Layout / config notes

- Card layouts are desktop-only; mobile uses a single expanded card per tray icon.
- The Config screen shows the Gemini model and key status. The API key is saved in this app's
  storage only.
- HITL proposals surface as an approval sheet before any connector write runs.
- Version shown in Config: `ATOM Mobile · v0.2.0 · standalone`.
