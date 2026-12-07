#!/usr/bin/env bash
#
# ATOM — Cloudflare Tunnel on the VM. Run ON the VM as root.
#
# The VM has NO public ingress: cloudflared dials OUT to Cloudflare, and the
# public hostname https://atom.<DOMAIN> arrives at http://localhost:8787
# (loopback only — 8787 is never exposed; GCP firewall is default-deny, see
# provision.sh). Ports 80/443 never open on the VM, so there is no certbot and
# no Nginx — the tunnel REPLACES the reverse proxy from deploy/DEPLOYMENT.md.
#
# Usage:
#   sudo DOMAIN=your-domain.tld ./tunnel-setup.sh              # prompts for the token (hidden input)
#   sudo DOMAIN=... TUNNEL_TOKEN=... ./tunnel-setup.sh         # token mode, no prompt
#   sudo DOMAIN=... ./tunnel-setup.sh --local                  # write config.yml template (locally-managed tunnel)
#
# Two ways to run a tunnel — pick one:
#   * REMOTELY-managed (recommended, token mode): create the tunnel in the
#     Cloudflare Zero Trust dashboard (Networks → Tunnels → Create a tunnel →
#     Cloudflared), paste the token here; the dashboard owns routing config.
#   * LOCALLY-managed (--local): you keep config.yml on the VM; the template
#     below has the ingress rule atom.<DOMAIN> → http://localhost:8787.

set -euo pipefail

DOMAIN="${DOMAIN:-}"
MODE="token"
TOKEN="${TUNNEL_TOKEN:-}"
for arg in "$@"; do
  case "$arg" in
    --local) MODE="local" ;;
    *) DOMAIN="$arg" ;;
  esac
done
: "${DOMAIN:?must be set — e.g. sudo DOMAIN=your-domain.tld ./tunnel-setup.sh}"

if [[ "$MODE" == "token" && -z "$TOKEN" ]]; then
  # Hidden input: the token never lands in shell history or the scrollback.
  read -r -s -p "Cloudflare tunnel token (Zero Trust → Networks → Tunnels): " TOKEN
  echo
fi

CONF_DIR="/etc/cloudflared"

if [[ "$MODE" == "token" ]]; then
  echo
  echo "== install cloudflared as a systemd service (token mode)"
  # `cloudflared service install <TOKEN>` writes the credentials/config under
  # /etc/cloudflared and registers cloudflared.service. The token is never
  # echoed, never written to any file in this repo, and never committed.
  cloudflared service install "$TOKEN"
  systemctl daemon-reload
  systemctl enable cloudflared
  systemctl restart cloudflared
  systemctl is-active cloudflared
else
  echo
  echo "== local mode: write $CONF_DIR/config.yml (template)"
  install -d -o root -g root -m 0755 "$CONF_DIR"
  if [[ -f "$CONF_DIR/config.yml" ]]; then
    echo "- $CONF_DIR/config.yml already exists — left untouched"
  else
    cat > "$CONF_DIR/config.yml" <<EOF
# Locally-managed cloudflared tunnel (template — replace the two <...> values).
# Setup: Cloudflare Zero Trust → Networks → Tunnels → Create a tunnel →
# "Run a tunnel yourself". Copy the tunnel ID below and save the credentials
# JSON it gives you as /etc/cloudflared/<TUNNEL_ID>.json on this VM.
tunnel: <TUNNEL_ID>
credentials-file: /etc/cloudflared/<TUNNEL_ID>.json

ingress:
  # Public hostname atom.<DOMAIN> → the app on loopback. The GCP firewall has
  # no ingress rule for 8787 (or anything else) — this is the ONLY way in.
  - hostname: atom.$DOMAIN
    service: http://localhost:8787
  # Everything else is refused.
  - service: http_status:404

# NOTE (known gap, flagged for review): deploy/nginx.conf used to serve
# client/dist; the Express app deliberately has no express.static (see the
# comment in server/src/index.ts), so with this pack the tunnel delivers the
# API on 8787 only. If/when the app serves client/dist itself, no line above
# changes.
EOF
    chmod 0644 "$CONF_DIR/config.yml"
    echo "- template written to $CONF_DIR/config.yml"
  fi
  if grep -q '<TUNNEL_ID>' "$CONF_DIR/config.yml" 2>/dev/null; then
    echo "- template still contains <TUNNEL_ID> placeholders:"
    echo "    edit $CONF_DIR/config.yml, then: systemctl enable --now cloudflared"
  else
    systemctl enable cloudflared
    systemctl restart cloudflared
  fi
fi

echo
echo "== verification"
echo "-- cloudflared service:"
systemctl is-enabled cloudflared 2>/dev/null || echo "  (not enabled yet — fill the config.yml template first)"
systemctl is-active cloudflared 2>/dev/null || echo "  (not running yet)"
journalctl -u cloudflared -n 20 --no-pager 2>/dev/null | tail -n 20 || true

echo "-- app on loopback (if this fails, run ship.sh first — the code lands in step 6):"
curl -sS http://localhost:8787/healthz || echo "  not up yet — come back after ship.sh + systemctl restart atom"

echo "-- end-to-end through Cloudflare (best effort; DNS may still be propagating):"
curl -sS --max-time 10 "https://atom.$DOMAIN/healthz" || echo "  not reachable yet — check the zone's DNS record and the tunnel's public hostname"
