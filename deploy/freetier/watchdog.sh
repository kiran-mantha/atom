#!/usr/bin/env bash
#
# ATOM — health watchdog. Run ON the VM as root, from cron:
#
#   # every 5 minutes; the script itself enforces a 10-minute restart cooldown
#   # so a genuinely broken app is restarted at most once per cooldown window
#   # instead of being thrashed on every tick.
#   */5 * * * * root /usr/local/bin/atom-watchdog.sh >> /var/log/atom-watchdog.log 2>&1
#
# The app's own liveness endpoint is GET /healthz (returns 200 when up, and
# deliberately never touches Gemini or the DB — see server/src/index.ts).

set -euo pipefail

# --- knobs (override via env) ------------------------------------------------
WATCHDOG_URL="${WATCHDOG_URL:-http://127.0.0.1:8787/healthz}"
WATCHDOG_LOG="${WATCHDOG_LOG:-/var/log/atom-watchdog.log}"
WATCHDOG_STAMP="${WATCHDOG_STAMP:-/run/atom-watchdog.stamp}"   # /run is tmpfs: cooldown resets on reboot
WATCHDOG_COOLDOWN="${WATCHDOG_COOLDOWN:-600}"                 # seconds — one restart per 10 min max
WATCHDOG_TIMEOUT="${WATCHDOG_TIMEOUT:-5}"                     # curl max time

log() { echo "$(date -Is) $*" >> "$WATCHDOG_LOG"; }

# Healthy? Then we are done — no log spam on the happy path.
if curl -fsS --max-time "$WATCHDOG_TIMEOUT" "$WATCHDOG_URL" >/dev/null 2>&1; then
  exit 0
fi

log "healthz FAILED ($WATCHDOG_URL)"

now="$(date +%s)"
if [[ -f "$WATCHDOG_STAMP" ]]; then
  last="$(cat "$WATCHDOG_STAMP" 2>/dev/null || echo 0)"
  if (( now - last < WATCHDOG_COOLDOWN )); then
    log "within cooldown ($(( (now - last) ))s < ${WATCHDOG_COOLDOWN}s) — not restarting"
    exit 0
  fi
fi

log "restarting atom (cooldown ${WATCHDOG_COOLDOWN}s)"
date +%s > "$WATCHDOG_STAMP"
if systemctl restart atom; then
  # Give the process a moment, then re-probe so the log says whether it helped.
  sleep 3
  if curl -fsS --max-time "$WATCHDOG_TIMEOUT" "$WATCHDOG_URL" >/dev/null 2>&1; then
    log "recovered after restart"
  else
    log "STILL DOWN after restart — check: journalctl -u atom -n 50"
  fi
else
  log "systemctl restart atom FAILED"
fi
