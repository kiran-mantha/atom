# ATOM — Architecture & Session Record

> Living architectural reference for Antigravity coding sessions. Read this before modifying connectors, database schemas, WebSocket protocols, or HUD components, and append major changes to the **Change Log**.

---

## 1. High-Level System Layers

```text
+-------------------------------------------------------------------+
|               ATOM CLIENT UI (React + Vite)                       |
|  - Design System: Stitch "ATOM — Future Command Deck"             |
|    (Project ID: 14258540632706023484)                             |
|  - StarfieldCanvas + Header Telemetry (GEMINI LINKED probe)       |
|  - Left Dock Rail + Free-Move Spatial Stage (persisted layouts)   |
|  - Collapsible Right-Side Atom Command Stream Drawer              |
|    (Default Composer + Antigravity-style Voice Mode Panel)        |
|  - AuthGate: "Sign in with Google" gate until session valid       |
|  - HITL Confirmation Modal for Write Proposals                    |
+---------------------------------+---------------------------------+
                                   | HTTP REST + WebSocket (/ws)
+---------------------------------v---------------------------------+
|             ATOM ORCHESTRATOR (Node 24 + Express + ws)            |
|  - AtomSessionBridge: Gemini Live (audio) + Gemini Flash (text)   |
|  - GeminiHealthTracker: Zero-token metadata probe + live errors   |
|  - ConnectorRegistry: Startup discovery, dynamic tool filtering,  |
|    and idempotent HITL Proposal Gate                              |
|  - GoogleOAuthManager: OAuth2 code flow + refresh token renewal   |
|  - SessionMiddleware: atom_session cookie + allowlist gate        |
+---------+-----------------------+-----------------------+---------+
          |                       |                       |
+---------v---------+   +---------v---------+   +---------v---------+
|  GEMINI API       |   |  SQLITE (node:    |   |  EXTERNAL APIS    |
|  - Live Audio     |   |  sqlite + WAL)    |   |  - Google Calendar|
|  - Text Fallback  |   |  data/atom.db     |   |  - Gmail (top 7)  |
|  - Tool Calling   |   |                   |   |                   |
+-------------------+   +-------------------+   +-------------------+
```

---

## 2. Monorepo Workspace Structure

* `packages/shared/src/` — Shared TypeScript contracts compiled to `@atom/shared`:
  * `cards.ts` — `ConnectorId`, `UiCard` union (`ChecklistCard`, `LogsCard`, `CalendarCard`, `EmailListCard`, `JobPipelineCard`, `SystemCapabilitiesCard`, `ImprovementIdeasCard`), `CardLayout`, `ConnectorStatus`.
  * `context.ts` — `AtomState`, `UiContext` (`focusedCardId`, `selectedItemIds`, `visibleCardSummaries` with compact `preview` lines), `TranscriptChunk`, `GoogleAuthStatus`.
  * `proposals.ts` — `PendingProposal`, `ProposalStatus`.
  * `protocol.ts` — `ClientToServerMessage`, `ServerToClientMessage`, `GeminiLinkStatus`.
* `server/src/` — Express + WebSocket backend (`:8787`):
  * `index.ts` — App composition (`createAtomApp`), REST endpoints, WebSocket server.
  * `db/schema.sql` & `db/client.ts` — SQLite WAL setup (`node:sqlite` `DatabaseSync`) + default seeding.
  * `auth/googleOAuth.ts` — Google OAuth2 authorization code & refresh token lifecycle (`oauth_tokens` table, Calendar/Gmail connector flow).
  * `auth/session.ts` — Signed `atom_session` cookie issuance/verification and the session middleware that gates `/api/*` and `/ws` with 401.
  * `auth/loginOAuth.ts` — Separate Google login code flow (`openid email profile`), `email_verified` check, and `ALLOWED_USER_EMAILS` allowlist.
  * `gemini/liveBridge.ts` — Bidirectional Gemini Live API bridge + text fallback + tool dispatch; model names come from `gemini/models.ts` (`GEMINI_LIVE_MODEL` / `GEMINI_TEXT_MODEL`, read at startup).
  * `gemini/models.ts` — Single source of truth for Gemini model names resolved from the environment at startup.
  * `gemini/health.ts` — `GeminiHealthTracker` (`ai.models.get` metadata probe on the `GEMINI_TEXT_MODEL`).
  * `connectors/` — All domain modules implementing `AtomConnector`.
  * `utils/env.ts` & `utils/auditLog.ts` — `.env` loader & correlation-ID audit trail.
* `client/src/` — Spatial HUD frontend (`:5173`):
  * `App.tsx` & `styles/hud.css` — Shell, Left Dock, Free-Move Stage, design tokens.
  * `hooks/useAuth.ts` — Session bootstrap via `/api/auth/me`, sign-in/logout state.
  * `components/AuthGate.tsx` — "Sign in with Google" gate shown until the session is authenticated.
  * `hooks/useAtomSession.ts` — WS connection, REST bootstrap, layout persistence, UI context sync.
  * `hooks/useAudioPipeline.ts` — 2048-sample 16kHz PCM mic capture, 24kHz PCM playback with barge-in interrupt, mic/speaker mute, and local Web Speech interim preview.
  * `components/CaptionBar.tsx` — Header, Gemini Link telemetry pill, Connectors & Chat triggers.
  * `components/AtomChatDrawer.tsx` — Right-side drawer + Voice Mode panel (`0:00` timer, mute, speaker, End).
  * `components/SpatialCardFrame.tsx` — Drag-and-drop positioning, dock/undock, collapse/expand.
  * `components/cards/*` — Card views for Checklist, Logs, Calendar, Mail Feed, Job Pipeline, System Capabilities, Improvement Roadmap.

---

## 3. SQLite Schema (`data/atom.db`, WAL Mode)

Configurable via `ATOM_DB_PATH` (default `./data/atom.db`). The database is internal-only: parent directory `0700` and DB file `0600` on POSIX, no TCP port, and Express returns 404 for `data/` and `*.db` / `*.db-wal` / `*.db-shm` requests.

| Table | Purpose | Owner |
| :--- | :--- | :--- |
| `checklist_items` | Daily tasks (`today`, `work`, `errands`) | `ChecklistConnector` |
| `daily_logs` | Date-indexed 1–2 sentence journal entries (`entry_date`, `content`, `source`) | `LogsConnector` |
| `calendar_events` | Local sandbox calendar fallback events | `CalendarConnector` |
| `job_applications` | Optional job pipeline rows | `JobTrackerConnector` |
| `improvement_ideas` | Self-improvement backlog (`proposed`, `accepted`, `dismissed`, `implemented`) | `SystemConnector` |
| `ui_layouts` | Spatial card positions (`zone`, `x`, `y`, `width`, `height`, `is_collapsed`) | `server/index.ts` |
| `connector_configs` | Per-connector enable/disable flags & metadata | `ConnectorRegistry` |
| `proposals` | HITL `PENDING_APPROVAL` write queue + `idempotency_key` | `ConnectorRegistry` |
| `oauth_tokens` | Google OAuth access/refresh tokens (`provider = 'google'`) | `GoogleOAuthManager` |
| `audit_logs` | Tool calls, OAuth events, errors with `correlation_id` | `AuditLogger` |

---

## 4. Pluggable Connector Contract (`AtomConnector`)

Defined in `server/src/connectors/types.ts`:
1. **Core Connectors (cannot be disabled):**
   * `system` (`SystemConnector`) — `get_atom_capabilities`, `list_improvement_ideas`, `propose_improvement_idea`.
   * `checklist` (`ChecklistConnector`) — `get_checklist`, `add_checklist_item`, `toggle_checklist_item`, `update_checklist_item`, `delete_checklist_item`.
   * `logs` (`LogsConnector`) — `add_log_entry`, `get_logs`.
2. **Toggleable / Optional Connectors:**
   * `calendar` (`CalendarConnector`) — Uses live Google Calendar API when OAuth connected, else local SQLite sandbox. Writes (`propose_calendar_event`) always require HITL approval.
   * `gmail` (`GmailConnector`, **Mail Feed**) — Disabled by default until OAuth connected or manually enabled. Capped at **latest 7 threads** for UI cleanliness and token budget. Replies (`propose_email_reply`) require HITL approval.
   * `job_tracker` (`JobTrackerConnector`) — Disabled by default. Tools omitted from Gemini schema when off.

---

## 5. Human-in-the-Loop (HITL) Write Gate

All external/mutating writes (`propose_calendar_event`, `propose_email_reply`, `propose_job_application_update`) follow a strict two-phase flow:
1. Tool execution inserts a row into `proposals` (`status = 'PENDING'`) and returns `{ status: 'PENDING_APPROVAL', proposal }`.
2. Client opens `ApprovalModal` displaying exact summary + JSON payload.
3. User clicks **Approve & Execute** or **Reject** -> `ConnectorRegistry.resolveProposal()` executes idempotently via `executeApprovedProposal()` and updates status to `EXECUTED` / `REJECTED`.

---

## 6. Environment Variables (`.env` at repo root)

* `GEMINI_API_KEY` — Required for Gemini Live & Text APIs (can be set in OS environment).
* `GEMINI_LIVE_MODEL` — Optional override for the Gemini Live (voice) model, read from the environment at server startup (default: `gemini-2.5-flash-native-audio-latest`).
* `GEMINI_TEXT_MODEL` — Optional override for the text fallback model, which also serves as the health-probe model, read at server startup (default: `gemini-2.5-flash`).
* `GEMINI_LIVE_VOICE` — Optional Gemini Live prebuilt voice name (e.g. `Puck`, `Charon`, `Kore`, `Aoede`), read from the environment at each Live connect; unset/empty means the API's default voice.
* `GOOGLE_CLIENT_ID` & `GOOGLE_CLIENT_SECRET` — Required for live Gmail & Google Calendar OAuth.
* `GOOGLE_REDIRECT_URI` — Connector OAuth callback, default `http://localhost:8787/api/oauth/google/callback`.
* `CLIENT_ORIGIN` — Default `http://localhost:5173`.
* `ALLOWED_USER_EMAILS` — Required comma-separated Google login allowlist; entries are trimmed and compared case-insensitively. Empty means nobody can log in.
* `SESSION_SECRET` — Required in production to sign `atom_session`. If unset in dev, a random ephemeral secret is generated and sessions reset on restart.
* `AUTH_REDIRECT_URI` — Login OAuth callback, default `http://localhost:8787/api/auth/google/callback`; must be registered in Google Cloud Console (distinct from `GOOGLE_REDIRECT_URI`).
* `ATOM_DB_PATH` — SQLite path, default `./data/atom.db`; point at a mounted persistent disk in production.
* `CHECKLIST_DONE_RETENTION_HOURS` — Hours before a completed checklist item is purged, default `12`; `0` (or a negative value) disables the purge. Read at each purge so a restart picks up changes; invalid values fall back to the default.
* `NODE_ENV=production` — Enables the `Secure` flag on the session cookie (requires HTTPS).

### 6.1 Model selection & deployment target

Gemini model and voice names are resolved from the environment through a single source of truth, `server/src/gemini/models.ts`. The live bridge, text fallback, and health probe all read from it, so pointing `GEMINI_LIVE_MODEL` / `GEMINI_TEXT_MODEL` at a newer model — or `GEMINI_LIVE_VOICE` at a different spoken voice — is purely a configuration change (set the variable, restart) — never a code change.

The target deployment is a **GCE VM + persistent disk** (Ubuntu/Debian, Node 24, systemd + Nginx) — *not* Cloud Run or another container platform. The DB file lives on the mounted disk at `/mnt/atom-data/atom.db`, which is what keeps SQLite viable in production; see `deploy/DEPLOYMENT.md`.

---

## 7. Session Change Log

* **2026-12-03 (Initial + Slice 1):** Scaffolded `@atom/shared`, `@atom/server`, `@atom/client` with `node:sqlite` WAL store, `ConnectorRegistry`, `SystemConnector` self-introspection, `ChecklistConnector`, `CalendarConnector`, `GmailConnector`, `JobTrackerConnector`, and Gemini Live + text fallback.
* **2026-12-03 (Google OAuth):** Added `GoogleOAuthManager`, `oauth_tokens` table, `/api/oauth/google/*` endpoints, and live Google Calendar + Gmail REST integration with sandbox fallback.
* **2026-12-03 (Stitch UI & Telemetry):** Applied Stitch design (`14258540632706023484` — ATOM Telemetry HUD), `StarfieldCanvas`, collapsible right-side `AtomChatDrawer`, dual-mode Voice Mode panel, unified Checklist category filter/add, and real `GeminiHealthTracker` header status (`GEMINI LINKED`).
* **2026-12-03 (Logs Card, Mail Feed 7-cap, Voice Sync):** Added `LogsConnector` (`daily_logs` table + `LogsCardView` showing latest date with history toggle, voice + typed recording), renamed Gmail card to `Mail Feed` capped at latest 7 threads, lowered PCM capture buffer to 2048 samples + tighter Gemini VAD + local Web Speech interim preview for low-latency captions, and enriched `visibleCardSummaries` preview context for lightweight screen reading.
* **2026-12-05 (Authentication & Database Isolation):** Added Google login with `openid email profile`, an `email_verified` check, and the `ALLOWED_USER_EMAILS` allowlist; issued a signed `atom_session` cookie (`HttpOnly`, `SameSite=Lax`, `Secure` in production, 7 days) with `AuthGate` on the client and 401/403 enforcement across `/api/*` and `/ws`. Moved SQLite behind `ATOM_DB_PATH` with `0700`/`0600` permissions and no static or TCP exposure, and added `deploy/DEPLOYMENT.md`, `deploy/nginx.conf`, and `deploy/atom.service`.
* **2026-12-07 (Env-configurable Gemini models & GCE target):** Resolved Gemini model names from the environment at startup via `server/src/gemini/models.ts` (`GEMINI_LIVE_MODEL`, `GEMINI_TEXT_MODEL`), added the spoken Live voice override `GEMINI_LIVE_VOICE`, and documented the GCE VM + persistent disk deployment target in `deploy/DEPLOYMENT.md`.
* **2026-12-07 (Configurable checklist retention):** Made the completed-item purge window configurable via `CHECKLIST_DONE_RETENTION_HOURS` (default 12h; `0` disables). Applied to both the purge-on-read path in `ChecklistConnector.listItems` and the 30-minute periodic cleanup timer.

---

## 8. Authentication & Session

Login is a flow separate from connector OAuth: `GET /api/auth/google/start` redirects to Google with scopes `openid email profile`, and `GET /api/auth/google/callback` verifies `email_verified === true` and checks the trimmed/lowercased email against `ALLOWED_USER_EMAILS`. Unverified or non-allowlisted accounts are rejected with **403**. Success issues a signed `atom_session` cookie (`HttpOnly`, `SameSite=Lax`, 7 days; `Secure` when `NODE_ENV=production`); `POST /api/auth/logout` clears it and `GET /api/auth/me` returns `{ authenticated, email? }`. All other `/api/*` routes and `/ws` require the cookie and return **401** otherwise; the client renders `AuthGate` until authenticated.

Connector authorization remains separate: `GoogleOAuthManager` still owns `oauth_tokens` and the `/api/oauth/google/*` callbacks (`GOOGLE_REDIRECT_URI`). Session authentication neither grants nor reuses connector tokens.
