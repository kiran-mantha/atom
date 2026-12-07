# ATOM — Spatial Gemini Command Center

Local-first spatial HUD powered by Gemini Live API, SQLite (`node:sqlite` + WAL), HITL write confirmation gates, and a pluggable `AtomConnector` registry.

## Prerequisites

- **Node.js 24+** (`node:sqlite` built-in)
- **`.env` copied from `.env.example`** with `GEMINI_API_KEY` (or set in the host environment), `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, `ALLOWED_USER_EMAILS`, `SESSION_SECRET`, and `AUTH_REDIRECT_URI`
- **A Google account listed in `ALLOWED_USER_EMAILS`** — sign-in is required

## Quick Start

```bash
# 1. Build shared types, server, and client
npm run build

# 2. Run unit/integration tests
npm test

# 3. Start both orchestrator (:8787) and HUD client (:5173)
npm run dev
```

Open `http://localhost:5173` in your browser and sign in with Google using an allowlisted account.

## Authentication & access

ATOM is allowlist-only: sign-in uses Google's `openid email profile` scopes, requires `email_verified === true`, and checks the trimmed/lowercased email against `ALLOWED_USER_EMAILS` (comma-separated, case-insensitive). Unverified or non-allowlisted accounts are rejected with HTTP 403. A successful login issues a signed `atom_session` cookie that is `HttpOnly` and `SameSite=Lax` (also `Secure` when `NODE_ENV=production`) and valid for 7 days. `POST /api/auth/logout` clears it, and `GET /api/auth/me` returns `{ authenticated, email? }`. Every other `/api/*` route and `/ws` requires the cookie and returns 401 otherwise; the client shows a "Sign in with Google" gate until authenticated.

Google Cloud Console setup:

1. Configure the **OAuth consent screen**, then create a **Web OAuth client**.
2. Under **Authorized redirect URIs**, register *both* callbacks:
   - `http://localhost:8787/api/oauth/google/callback` — Google Calendar/Gmail connector OAuth.
   - `http://localhost:8787/api/auth/google/callback` — login (`AUTH_REDIRECT_URI`).
   - In production, add the HTTPS equivalents of both (e.g. `https://atom.example.com/...`).
3. Copy the client ID and secret into `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET`, set `CLIENT_ORIGIN` to the HUD origin (default `http://localhost:5173`), and set `AUTH_REDIRECT_URI` to the login callback above. Connector OAuth (`GOOGLE_REDIRECT_URI`) remains a separate flow.

## Gemini models

The Gemini model names are environment variables read at server startup, so switching models needs no code change — set the variable and restart:

- `GEMINI_LIVE_MODEL` — Gemini Live (voice) model, default `gemini-2.5-flash-native-audio-latest`.
- `GEMINI_TEXT_MODEL` — text fallback and health-probe model, default `gemini-2.5-flash`.
- `GEMINI_LIVE_VOICE` — spoken Live voice name (e.g. `Puck`, `Charon`, `Kore`, `Aoede`); unset means the API default voice.

Set any of them to a newer/better model or voice whenever you want to change it; all are documented in `.env.example`.

## Database storage

State lives in a local SQLite database (WAL mode) at `ATOM_DB_PATH`, defaulting to `./data/atom.db` at the repo root. It is internal-only: Express never serves `data/` or `*.db`, `*.db-wal`, `*.db-shm` files (those requests return 404), no database port is exposed, and only the backend process touches the file. On POSIX the parent directory is created `0700` and the database file `0600`. In production point `ATOM_DB_PATH` at a mounted persistent disk; see `deploy/DEPLOYMENT.md`.

Production runs on a **GCE VM with a persistent disk** (systemd + Nginx, not a container platform) — see `deploy/DEPLOYMENT.md`. That is why SQLite works in production: the DB file lives on the mounted disk at `/mnt/atom-data/atom.db`, not in an ephemeral container filesystem, so it survives restarts and deploys.

**Deployment target:** the primary target is the **GCP Always Free tier** — one `e2-micro` VM in a free US region (`us-west1`/`us-central1`/`us-east1`), a single 30 GB `pd-standard` disk with data at `/srv/atom/data`, and an outbound Cloudflare Tunnel for ingress (no Nginx, no open inbound ports). The one recurring cost is the VM's external IPv4 at ~$3.65/mo, covered by GCP's $300/90-day trial; disk, egress within the free allotment, Cloud Storage backups, and the Gemini models all run at $0. See [`deploy/freetier/README.md`](deploy/freetier/README.md) for setup and [`deploy/DEPLOYMENT.md`](deploy/DEPLOYMENT.md) for the full guide.

Gemini free-tier caveats: rate-limited (e.g. ~65K TPM on Live), your content may be used to improve Google's products, and audio-only Live sessions cap at 15 minutes (the bridge reconnects, so long voice sessions drop and resume).

## Architecture Overview

- `packages/shared` — Shared TypeScript contracts for UI cards, spatial layouts, `UiContext`, `PendingProposal`, and WebSocket events.
- `server/` — Express + WebSocket orchestrator, `ConnectorRegistry`, `SystemConnector` (runtime self-introspection + `improvement_ideas`), `ChecklistConnector`, `CalendarConnector`, `GmailConnector`, `JobTrackerConnector` (optional), and `AtomSessionBridge` (Gemini Live + text fallback).
- `client/` — Interactive Sci-Fi HUD with live audio capture/playback, waveform + streaming caption rail, draggable/dockable cards, item selection context (`activeCardId` + `selectedItemIds`), HITL confirmation modal, and connector toggle drawer.
