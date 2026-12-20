# ATOM Mobile (Android)

The ATOM app. A React + Vite + Tailwind UI in `src/`, packaged by Capacitor into an installable
Android APK. **There is no server, no Google login, and no account required.** The UI is bundled
into the APK (`webDir: dist`, no `server.url`), all data lives on the device, and the only outbound
traffic is the Gemini API call made with the key you enter in Configuration, plus an optional HTTPS
update check against `api.github.com`.

```
mobile/
├─ src/                  React UI
│  ├─ components/        Onboarding, HomeScreen, VoiceScreen, MiniVoiceBar,
│  │                     ConfigScreen, UpdateModal, Starfield, RibbonCanvas, cards/
│  ├─ hooks/             useAtomApp (facade), useLocalStore, useAudioPipeline, useUpdater
│  └─ lib/               types, data, storage, backup, gemini, tools, updater, version
├─ public/               Logo + PWA manifest
├─ capacitor.config.ts   Android shell config (standalone, bundled UI)
├─ vite.config.ts        Dev server on :5174, no API/WS proxies
└─ android/              Generated native Android project (Gradle)
```

## No Google login

There is no sign-in, no allowlist, and no `atom_session` cookie. The only Google interaction is
calling the Gemini API directly from the WebView with the key stored on this device.

## Architecture

- `useLocalStore` — loads the whole dataset from Capacitor Preferences on start, keeps it in React
  state, and saves the full blob with a ~400 ms debounce after each change. `normalizeAppData`
  repairs/normalizes anything loaded from disk or from a backup file.
- `useAtomApp` — the facade the screens talk to: tasks, agenda, logs, chat sessions, settings, Live
  voice start/stop, backup export/import, and `eraseAll` (exposed by the facade but not yet wired to
  a button in Configuration).
- `useAudioPipeline` — mic capture downsampled to 16 kHz PCM base64, 24 kHz playback queue,
  barge-in interruption (mic chunks are suppressed while ATOM speaks, plus a short echo tail), mic
  and speaker mute, and an optional local Web Speech interim caption.
- `lib/gemini.ts` — `runTextTurn` (function-calling loop with `lib/tools.ts` executing tools
  locally), `connectLiveSession` (Live WebSocket bridge), `testGeminiKey`, `buildSystemPrompt`,
  `describeGeminiError`.
- `lib/tools.ts` — the Gemini function declarations ATOM can call: `list_checklist`,
  `add_checklist_item`, `complete_checklist_item`, `delete_checklist_item`,
  `clear_completed_tasks`, `list_agenda`, `add_agenda_event`, `delete_agenda_event`,
  `remember_fact`. Every one writes straight to local state — there is no approval gate because
  there is no remote system to write to.
- `lib/updater.ts` — fetches the latest GitHub release from `api.github.com`, compares semver,
  persists the skip/last-check values, and maps failures (offline, rate-limit, HTTP, parse) to
  readable messages.
- `lib/version.ts` — resolves the installed version: native `CapApp.getInfo()` in the APK, falling
  back to the Vite `__APP_VERSION__`/`__APP_BUILD__` define on the web.
- `useUpdater` — shared updater state consumed by `App` and `Configuration`: the 8-hour auto-check
  throttle, manual checks, and the startup modal's download/later/skip actions.
- `Starfield` / `RibbonCanvas` — canvas background (see **Battery**) and the voice-mode ribbon.

## Screens

- **Onboarding** — three slides, then "Enter ATOM"; the flag is stored locally so it shows once.
- **Home** — status header, mic button, and a bottom dock of cards: Daily Checklist, Logs,
  Agenda & Events, Atom Chat. One card expands at a time.
- **Voice** — Live session with timer, status, mute controls, and a minimize (PiP) button.
  Minimizing unmounts the full screen but keeps the session alive behind a floating pill
  (`MiniVoiceBar`) with status, a one-line caption, and an end-call button; tapping the pill
  reopens the full screen on the same session. The pill disappears on its own if the session dies.
- **Configuration** — Gemini API Key (with "Test key"), Models (text + Live), Voice & Persona
  (voice name, honorific), Appearance & Battery (fireflies), Data & Backup (Export/Import), **App &
  Updates** (installed version/build, last-checked time, status, a manual check, release notes, and a
  direct APK download plus a link to the GitHub releases), and a live count of tasks/events/logs.

## App updates

ATOM checks GitHub Releases for a newer build and offers a one-tap download. It never installs
anything itself — tapping download hands the APK to Android.

- **Single-source version** — `package.json` (`0.2.0`) feeds the Vite `__APP_VERSION__` define for
  web and dev, while the APK reports its own `versionName "0.2.0"` / `versionCode 2` through
  `CapApp.getInfo()`. `lib/version.ts` uses the native value when packaged and falls back to the
  define on the web.
- **Startup modal** — a smoked-glass prompt appears when a newer release exists, showing the version
  jump and release notes with three actions: **Download Update** (opens the APK), **Later**
  (dismisses it for this session), and **Skip this version** (persisted so the same release never
  nags again; a newer one still will).
- **Settings → App & Updates** — shows `vX.Y.Z (build N)`, the last-checked time, a status line
  (Up to date / Update available / Checking… / an error message), a **Check for updates** button,
  the release notes, a direct **Download vX.Y.Z (.apk)** button, and a link to
  `https://github.com/kiran-mantha/atom/releases`.
- **Direct download** — opens the first release asset whose name ends in `.apk`
  (`browser_download_url`) in the system browser/downloader so Android prompts to save it. If a
  release ships no `.apk` asset, the button falls back to the release `html_url` and is labeled
  accordingly.
- **Throttle and storage** — the automatic check runs at most once every 8 hours, and only after the
  app is ready and onboarded; manual checks always run and never pop the modal. `localStorage` keys
  `atom.updates.skippedVersion` and `atom.updates.lastCheckedAt` persist the skip and last-check
  time.
- **HTTPS only** — the check is a plain HTTPS `GET` to `api.github.com`, silent on failure during the
  automatic run; cleartext stays disallowed and the download URL is an HTTPS asset handed to the
  system browser.

## Where data lives

A single JSON blob in Capacitor Preferences (Android SharedPreferences) under `atom.data.v1`:

- Daily checklist
- Agenda & events
- Atom chat sessions and messages
- Logs (memory notes)
- Settings (models, voice, honorific, API key, active chat session, fireflies)

Nothing is uploaded to an ATOM server. Writes are debounced, so state survives a force-stop and
relaunch.

## Battery

The drifting **fireflies** backdrop is the heaviest animation in the app. Turn it off in
**Configuration → Appearance & Battery**: the backdrop then paints once and never schedules another
frame (verified: 0 `requestAnimationFrame` calls per second versus ~4–7 with it on). The setting is
persisted, included in backups, and defaults to on. With fireflies on, blooms are baked into an
offscreen layer repainted only on resize and each glow is a cached sprite, the loop pauses while the
app is backgrounded, and it respects `prefers-reduced-motion`.

Minimizing voice mode stops the `RibbonCanvas` animation (the screen unmounts) while deliberately
keeping the audio session running.

## Keeping your data (portability)

App storage is tied to the installed app, so an uninstall removes the in-app data unless you have a
copy.

1. **Export** — Configuration → **Data & Backup** → **Export**. A JSON file
   (`atom-backup-YYYY-MM-DD-HHMM.json`) is written to `Directory.Documents` (persistent, visible in a
   file manager) and the Android share sheet opens so you can move it off the device.
2. **Import** — Configuration → **Data & Backup** → **Import** and select an exported JSON. Both the
   wrapped format (`{ app, version, exportedAt, data }`) and a bare data object are accepted, and
   anything missing is filled with defaults (legacy backups without the fireflies setting get
   `true`).
3. **Android Auto Backup** — `android:allowBackup="true"` plus `res/xml/backup_rules.xml` includes
   SharedPreferences in Android Auto Backup, so a same-device reinstall can restore the store. The
   exported file is still the copy you fully control.

## Build the Android APK

Prerequisites: JDK 17+ (built with JDK 21), Android SDK with platform 37 / build-tools 37, and
`ANDROID_HOME` set. There is no root `package.json`; run everything from `mobile/`.

```bash
cd mobile
npm install

npm run build            # tsc -b && vite build → dist/
npx cap sync android     # copy dist/ + native plugin config into android/
npm run android:apk      # cd android && gradlew.bat assembleDebug
# -> android/app/build/outputs/apk/debug/app-debug.apk
```

Install it on a connected device/emulator:

```bash
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n io.github.kiranmantha.atom/ai.atom.mobile.MainActivity
```

`npm run cap:sync` runs `build` + `cap sync android` in one step; `npm run cap:open` opens the
project in Android Studio.

The version shown in-app comes from `package.json`/the Vite `__APP_VERSION__` define for web and from
Android's `versionName "0.2.0"` / `versionCode 2` (in `android/app/build.gradle`) on the device — bump
both when you cut a release.

## Run the UI in a browser (fastest loop)

```bash
cd mobile
npm run dev
```

Open http://localhost:5174 — no login required; add your Gemini API key in Configuration to enable
Chat and Voice. In the browser the mic works (localhost is a secure context) and Export falls back to
a normal file download; the Documents-folder + share-sheet path only exists in the APK.

## Gemini API key and billing

The key is pasted in Configuration and stored only in this app's storage. It is used for both text
(function calling) and Live voice. The **Test key** button probes the text model and reports the
failure reason.

The Live API is paid: a valid key on a project without usable credits returns HTTP 402
(`prepayment credits are depleted`), which the app shows as a readable message instead of a silent
failure. Text chat works independently of the Live quota. Defaults are
`gemini-3.5-flash-lite` (text) and `gemini-3.8-live` (voice, `Puck`), both editable in
Configuration.

## Native permissions

`android/app/src/main/AndroidManifest.xml` declares only:

- `android.permission.INTERNET` (Gemini API calls)
- `android.permission.RECORD_AUDIO` (voice mode)
- `android.permission.MODIFY_AUDIO_SETTINGS` (audio routing)

Cleartext HTTP is never allowed (`res/xml/network_security_config.xml`) and
`allowMixedContent: false`; all traffic is HTTPS (Gemini plus the optional GitHub update check).

The app also makes an optional HTTPS `GET` to `api.github.com` to check for updates (throttled to
once every 8 hours, plus manual checks). The user-triggered APK download is an HTTPS release-asset
URL opened in the system browser/download manager, not a WebView request.

## Known limitations

- **Fonts/icons are fetched from Google's CDN.** `index.html` loads Material Symbols and the Geist /
  Outfit families from `fonts.googleapis.com`, so fully offline the icons degrade to ligature text.
  Vendoring those font files into `public/` would make the app 100% offline.
- Card layouts are phone-shaped (single expanded card per tray icon); there is no desktop layout.
- The Configuration footer shows the resolved installed version — native `CapApp.getInfo()` in the
  APK, the Vite `__APP_VERSION__` define on web — rather than a hardcoded string, so it tracks the
  build.
