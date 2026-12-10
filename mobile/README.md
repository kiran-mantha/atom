# ATOM Mobile (Android)

The ATOM app. A React + Vite + Tailwind UI in `src/`, packaged by Capacitor into an installable
Android APK. **There is no server, no Google login, and no account required.** The UI is bundled
into the APK (`webDir: dist`, no `server.url`), all data lives on the device, and the only outbound
traffic is the Gemini API call made with the key you enter in Configuration.

```
mobile/
├─ src/                  React UI
│  ├─ components/        Onboarding, HomeScreen, VoiceScreen, MiniVoiceBar,
│  │                     ConfigScreen, Starfield, RibbonCanvas, cards/
│  ├─ hooks/             useAtomApp (facade), useLocalStore, useAudioPipeline
│  └─ lib/               types, data, storage, backup, gemini, tools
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
  (voice name, honorific), Appearance & Battery (fireflies), Data & Backup (Export/Import), and a
  live count of tasks/events/logs.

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
adb shell am start -n ai.atom.mobile/.MainActivity
```

`npm run cap:sync` runs `build` + `cap sync android` in one step; `npm run cap:open` opens the
project in Android Studio.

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
`allowMixedContent: false`; all traffic is HTTPS to the Gemini API.

## Known limitations

- **Fonts/icons are fetched from Google's CDN.** `index.html` loads Material Symbols and the Geist /
  Outfit families from `fonts.googleapis.com`, so fully offline the icons degrade to ligature text.
  Vendoring those font files into `public/` would make the app 100% offline.
- Card layouts are phone-shaped (single expanded card per tray icon); there is no desktop layout.
- Version shown in Configuration: `ATOM Mobile · v0.2.0 · standalone`.
