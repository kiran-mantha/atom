#!/usr/bin/env bash
#
# ATOM — one-shot VM bootstrap. Run ON the VM as root:
#
#   sudo DOMAIN=your-domain.tld ./setup-vm.sh
#   sudo ./setup-vm.sh your-domain.tld
#
# Or straight from your machine (Git Bash / WSL), before anything else ships:
#
#   gcloud compute ssh atom --tunnel-through-iap --zone=us-central1-a --project=<project> \
#     --command='sudo DOMAIN=your-domain.tld bash -s' < deploy/freetier/setup-vm.sh
#
# Divergence from deploy/DEPLOYMENT.md (intentional, free-tier constraints):
#   * NO Nginx/certbot — the Cloudflare Tunnel (tunnel-setup.sh) replaces the
#     reverse proxy; TLS terminates at Cloudflare, only outbound is used.
#   * NO separate data disk — the free tier gives one 30 GB pd-standard boot
#     disk, so the DB lives at /srv/atom/data/atom.db instead of
#     /mnt/atom-data/atom.db (and the systemd unit needs no RequiresMountsFor).
#
# No secrets are written here: atom.env is created as a skeleton the operator
# fills in (root-owned 0600). Nothing in this file ever contains a key.

set -euo pipefail

DOMAIN="${1:-${DOMAIN:-}}"
: "${DOMAIN:?must be set — the public hostname will be atom.<DOMAIN>, e.g. sudo DOMAIN=eu.org ./setup-vm.sh}"

step() { echo; echo "== $*"; }

# --- [1/8] swap --------------------------------------------------------------
# MANDATORY: e2-micro has 1 GB RAM; Node + Gemini Live audio buffers will OOM
# without swap. 1 GB file, persisted in fstab so it survives reboots.
step "[1/8] 1 GB swapfile (e2-micro = 1 GB RAM; the app OOMs without swap)"
if swapon --show=NAME --noheadings 2>/dev/null | grep -q '^/swapfile$'; then
  echo "- already enabled"
else
  if [[ ! -f /swapfile ]]; then
    fallocate -l 1G /swapfile || dd if=/dev/zero of=/swapfile bs=1M count=1024 status=progress
    chmod 600 /swapfile
    mkswap /swapfile >/dev/null
  fi
  swapon /swapfile
  grep -q '^/swapfile ' /etc/fstab || echo '/swapfile none swap sw 0 0' >> /etc/fstab
fi
free -h

# --- [2/8] minimal apt + tools ----------------------------------------------
step "[2/8] apt update (minimal) + curl, ca-certificates, gnupg, sqlite3"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
# sqlite3 is installed here because backup.sh uses `sqlite3 .backup` for a
# WAL-consistent snapshot (a plain `cp` of a live DB can be torn).
# NOTE: gcloud/gsutil is deliberately NOT installed here — backup.sh needs it
# for GCS uploads; see deploy/freetier/README.md step 7 for the install line.
apt-get install -y --no-install-recommends curl ca-certificates gnupg sqlite3

# --- [3/8] Node 24 -----------------------------------------------------------
step "[3/8] Node 24 (NodeSource) — the unit runs node /srv/atom/server/dist/index.js"
if command -v node >/dev/null 2>&1 && node --version | grep -q '^v24\.'; then
  echo "- $(node --version) already installed"
else
  curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
  apt-get install -y --no-install-recommends nodejs
  node --version
fi
echo "- Ubuntu 24.04 + Node 24 + the app fit comfortably in the 30 GB boot disk"

# --- [4/8] service user ------------------------------------------------------
step "[4/8] system user 'atom' (no login shell, no home)"
if id -u atom >/dev/null 2>&1; then
  echo "- user atom already exists"
else
  useradd --system --home /nonexistent --shell /usr/sbin/nologin atom
fi

# --- [5/8] app + data dirs ---------------------------------------------------
step "[5/8] /srv/atom (code) and /srv/atom/data (0700 atom — the SQLite DB)"
# Single-disk layout: data sits on the boot disk (free tier has exactly one
# disk — see the header). Data dir is 0700 owned by the service user, matching
# deploy/DEPLOYMENT.md §3's permission model.
install -d -o root -g root -m 0755 /srv/atom
install -d -o atom  -g atom  -m 0700 /srv/atom/data

# --- [6/8] cloudflared -------------------------------------------------------
step "[6/8] cloudflared (official static binary — no apt repo to maintain)"
if [[ -x /usr/local/bin/cloudflared ]]; then
  echo "- already present: $(/usr/local/bin/cloudflared --version 2>/dev/null || echo 'unknown version')"
else
  # Cloudflare's documented download pattern for the amd64 static binary.
  # Static beats the apt repo here: fewer moving parts on a 1 GB VM, and the
  # binary is replaced by re-running this (or `cloudflared update`).
  curl -fsSL https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-linux-amd64 \
    -o /usr/local/bin/cloudflared
  chmod 0755 /usr/local/bin/cloudflared
  cloudflared --version
fi

# --- [7/8] /etc/atom/atom.env skeleton ---------------------------------------
step "[7/8] /etc/atom/atom.env skeleton (root:root 0600 — the ONLY place secrets live)"
install -d -o root -g root -m 0755 /etc/atom
if [[ -f /etc/atom/atom.env ]]; then
  echo "- /etc/atom/atom.env already exists — left untouched (edit it by hand)"
else
  # Unquoted EOF so $DOMAIN expands; nothing else in the body interpolates.
  # systemd EnvironmentFile: comments must be on their OWN lines (no inline
  # trailing # after a value — systemd would treat it as part of the value).
  cat > /etc/atom/atom.env <<EOF
# ATOM environment — root-owned 0600, loaded by systemd (EnvironmentFile=).
# Fill in every <...> placeholder, then: systemctl restart atom
#
# Divergence from deploy/DEPLOYMENT.md: no Nginx (the Cloudflare Tunnel proxies
# to 127.0.0.1:8787) and no separate data disk (single 30 GB pd-standard boot
# disk), hence ATOM_DB_PATH below. PORT is set by the systemd unit.

NODE_ENV=production

# Generate with: openssl rand -hex 32
# Paste the output on the next line. Required in production.
SESSION_SECRET=<paste-output-of-openssl-rand-hex-32>

# Gemini API free tier: gemini-2.5-flash-native-audio-latest (Live voice) and
# gemini-2.5-flash (text + health probe) are free-of-charge on the free tier —
# rate-limited, and prompts/responses may be used for model improvement. No
# billing account is needed for these two models.
GEMINI_API_KEY=<paste-gemini-api-key>
GEMINI_LIVE_MODEL=gemini-2.5-flash-native-audio-latest
GEMINI_TEXT_MODEL=gemini-2.5-flash
# Optional spoken Live voice (Puck, Charon, Kore, Aoede, ...); comment out for the default voice
# GEMINI_LIVE_VOICE=Puck

# Google OAuth — Cloud Console → APIs & Services → Credentials → Web application
GOOGLE_CLIENT_ID=<paste-client-id>.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=<paste-client-secret>
# BOTH HTTPS redirect URIs must be registered on that same OAuth client:
AUTH_REDIRECT_URI=https://atom.$DOMAIN/api/auth/google/callback
GOOGLE_REDIRECT_URI=https://atom.$DOMAIN/api/oauth/google/callback
CLIENT_ORIGIN=https://atom.$DOMAIN

# Comma-separated, case-insensitive. Empty value = nobody may log in.
ALLOWED_USER_EMAILS=<you@gmail.com,other@gmail.com>

# SQLite on the boot disk (free tier: one disk only — see header)
ATOM_DB_PATH=/srv/atom/data/atom.db
EOF
  chown root:root /etc/atom/atom.env
  chmod 0600 /etc/atom/atom.env
  echo "- skeleton written — edit it before starting the service"
fi

# --- [8/8] systemd unit ------------------------------------------------------
# Adapted from deploy/atom.service: paths moved to the single-disk layout,
# Environment=PORT=8787 added, RequiresMountsFor=/mnt/atom-data dropped (there
# is no second disk), After= extended with cloudflared.service so the outbound
# tunnel is up around the app. Hardening kept verbatim.
step "[8/8] systemd unit /etc/systemd/system/atom.service"
cat > /etc/systemd/system/atom.service <<'EOF'
[Unit]
Description=ATOM Orchestrator (free tier)
# Single boot disk: no RequiresMountsFor (the DB is at /srv/atom/data on the
# root filesystem). Wait for networking and for the outbound Cloudflare tunnel.
Wants=network-online.target
After=network-online.target cloudflared.service

[Service]
Type=simple
User=atom
Group=atom
WorkingDirectory=/srv/atom
EnvironmentFile=/etc/atom/atom.env
Environment=PORT=8787
ExecStart=/usr/bin/node /srv/atom/server/dist/index.js
Restart=on-failure
RestartSec=3
NoNewPrivileges=true
ProtectSystem=strict
ProtectHome=true
PrivateTmp=true
ReadWritePaths=/srv/atom/data

[Install]
WantedBy=multi-user.target
EOF
chmod 0644 /etc/systemd/system/atom.service
systemctl daemon-reload
# ENABLE only: the code lands in step 6 (ship.sh), which does the first
# `systemctl restart atom`. Starting now would fail — no dist/ yet.
systemctl enable atom
echo "- unit installed and enabled (starts after ship.sh ships the build)"

echo
echo "== setup-vm complete. Order from here (see deploy/freetier/README.md):"
echo "   3. create the domain + Cloudflare zone + tunnel, copy the token"
echo "   4. tunnel-setup.sh"
echo "   5. edit /etc/atom/atom.env (SESSION_SECRET, Gemini + Google keys)"
echo "   6. ship.sh from your machine"
echo "   7. install backup.sh / watchdog.sh cron"
