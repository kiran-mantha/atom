# ATOM

A fully standalone, local-first Android app. ATOM is a React + Vite + Tailwind UI packaged by
Capacitor into an installable APK whose WebView loads assets bundled **inside** the app — there is
no ATOM server, no backend, no login, and no account. The only network traffic is the Gemini API
call made directly from the device with the API key you enter yourself, plus an optional, throttled
HTTPS check against GitHub for app updates.

```
Android APK (io.github.kiranmantha.atom)
└─ Capacitor WebView → bundled dist/ assets (mobile/src)
   ├─ local store  → Capacitor Preferences (SharedPreferences, atom.data.v1)
   ├─ Gemini API   → https://generativelanguage.googleapis.com (your key)
   └─ update check → https://api.github.com (optional, throttled)
```

## What it does

- **Voice mode** — a Gemini Live session over WebSocket: 16 kHz PCM mic capture in, 24 kHz playback
  out, barge-in interruption, mic and speaker mute, live captions. Minimizing voice mode keeps the
  session running as a floating pill at the top of the screen so you can keep using the app, and
  tapping the pill returns to the full voice screen without reconnecting.
- **Atom Chat** — multi-session chat with local tool calling (add/complete/delete tasks, add/delete
  agenda events, remember facts). History and sessions are stored on the device.
- **Daily Checklist** — tasks with categories; completed items are purged after a 12-hour retention
  window.
- **Agenda & Events** — a local calendar list, also writable by ATOM through tools.
- **Logs** — dated memory notes, including facts ATOM records via `remember_fact`.
- **Configuration** — Gemini API key (with a "Test key" probe), text and Live model names, voice
  name, honorific, the firefly backdrop toggle, Export/Import backup, and **App & Updates**
  (installed version/build, manual update check, direct APK download).

## Requirements

Building the APK:

- **Node.js 20+** and npm
- **JDK 17+** (this repo is built with JDK 21)
- **Android SDK** with platform 37 / build-tools 37, and `ANDROID_HOME` (or
  `ANDROID_SDK_ROOT`) pointing at it

Running the app:

- An Android 8.0+ device or emulator (`minSdkVersion 26`, `targetSdkVersion 37`)
- A **Gemini API key with billing enabled**. The Live API is a paid feature: a key whose project
  has no usable credits fails with HTTP 402 (`prepayment credits are depleted`), which the app
  surfaces as a readable error.

## Quick start (browser, fastest loop)

```bash
cd mobile
npm install
npm run dev          # http://localhost:5174
```

No login. Open **Configuration** (sliders icon, top right) and paste your Gemini API key;
everything except Chat and Voice already works without one.

## Build and install the APK

```bash
cd mobile

npm run cap:sync      # tsc -b && vite build  → dist/, copy dist/ + plugins into the native project
npm run android:apk        # gradlew.bat assembleDebug
# -> mobile/android/app/build/outputs/apk/debug/app-debug.apk

adb install -r mobile/android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n io.github.kiranmantha.atom/ai.atom.mobile.MainActivity
```

There are no npm workspaces: there is no `package.json` at the repo root, so every command runs
from inside `mobile/`.

## Where your data lives

Everything is a single JSON blob in Capacitor Preferences (Android SharedPreferences) under the key
`atom.data.v1`: checklist, agenda, chat sessions and messages, logs, and settings (including the API
key). Nothing is uploaded to an ATOM server; writes are debounced (~400 ms) per change.

Uninstalling the app removes that storage, so keep a portable copy:

1. **Export** — Configuration → **Data & Backup** → **Export**. A JSON file
   (`atom-backup-YYYY-MM-DD-HHMM.json`) is written to the app's Documents folder and the Android
   share sheet opens so you can save it to Drive, mail it to yourself, or copy it to a computer.
2. **Import** — on any device (or after a reinstall), Configuration → **Data & Backup** → **Import**
   and pick that file. Tasks, events, chat, logs, and settings come back; unknown or missing fields
   are normalized with safe defaults.
3. **Android Auto Backup** — `android:allowBackup="true"` plus `res/xml/backup_rules.xml` includes
   SharedPreferences, so a reinstall on the same device can restore the store automatically. The
   exported file is still the copy you fully control.

## Battery

The drifting **fireflies** backdrop is the app's heaviest animation. Turn it off in
**Configuration → Appearance & Battery**; the canvas then paints once and never schedules another
frame. Even with it on, blooms are baked into an offscreen layer and each glow is a cached sprite
instead of a per-frame gradient, and the animation loop pauses automatically while the app is in the
background and when the system asks for reduced motion.

## Gemini models and voice

There is no `.env` file in the app. Defaults live in `mobile/src/lib/data.ts` and are editable on
the device in Configuration:

| Setting | Default |
| --- | --- |
| Text model | `gemini-3.5-flash-lite` |
| Live (voice) model | `gemini-3.8-live` |
| Voice | `Puck` |
| Honorific used by ATOM | `Sir` |

Both model names can be switched to a newer model from Configuration without a rebuild.

## Native permissions and network policy

`mobile/android/app/src/main/AndroidManifest.xml` declares only:

- `android.permission.INTERNET` — Gemini API calls
- `android.permission.RECORD_AUDIO` — voice mode
- `android.permission.MODIFY_AUDIO_SETTINGS` — audio routing/playback

Cleartext HTTP is disallowed (`res/xml/network_security_config.xml`) and
`allowMixedContent: false`, so all traffic is HTTPS (Gemini plus the optional GitHub update check).

The app also optionally calls `https://api.github.com/repos/kiran-mantha/atom/releases/latest` over
HTTPS to check for updates — at most once every 8 hours, plus manual checks from Settings. The
user-triggered APK download is an HTTPS release-asset URL handed to the Android system browser/
download manager rather than fetched by the WebView. Cleartext remains disallowed.

## Repository layout

```
mobile/
├─ src/                  React UI
│  ├─ components/        Onboarding, HomeScreen, VoiceScreen, MiniVoiceBar,
│  │                     ConfigScreen, UpdateModal, Starfield, RibbonCanvas, cards/
│  ├─ hooks/             useAtomApp (facade), useLocalStore, useAudioPipeline, useUpdater
│  └─ lib/               types, data, storage, backup, gemini, tools, updater, version
├─ public/               Logo + PWA manifest
├─ capacitor.config.ts   Standalone Android shell (webDir: dist, no server.url)
├─ vite.config.ts        Dev server on :5174, no proxies
└─ android/              Generated native Android project (Gradle)
```

## Further documentation

- [`mobile/README.md`](mobile/README.md) — app architecture, data model, build details, permissions.

## License

Copyright (c) 2026 Kiran Mantha — **All Rights Reserved.**

This repository is publicly viewable for reference and downloading official APKs from GitHub Releases, but copying, modifying, redistributing, or commercial use is not permitted without prior written permission. See [`LICENSE`](LICENSE) for details.
