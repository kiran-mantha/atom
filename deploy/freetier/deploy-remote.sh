#!/usr/bin/env bash
#
# ATOM — remote half of ship.sh. Runs ON the VM as root (ship.sh invokes it
# over IAP SSH): untar the freshly built artifacts, install runtime deps,
# restart the service, prove it is healthy.
#
# Nothing is built here — `npm run build` already ran on the developer machine
# (a 1 GB e2-micro compiling TypeScript is slow and pointless). The VM only
# installs production dependencies.

set -euo pipefail

TARBALL="${1:-/tmp/atom-dist.tar.gz}"
APP_DIR="/srv/atom"

[[ -f "$TARBALL" ]] || { echo "!! $TARBALL not found — ship.sh did not scp it?" >&2; exit 1; }
if [[ ! -f /etc/atom/atom.env ]]; then
  echo "!! WARNING: /etc/atom/atom.env is missing — atom will not start."
  echo "   Run setup-vm.sh and fill the skeleton first (README steps 2 and 5)."
fi

echo "== untar -> $APP_DIR"
# Clear previous build output first: tar has no --delete, so this is the
# rsync --delete equivalent — files removed locally disappear remotely too.
rm -rf "$APP_DIR/server/dist" "$APP_DIR/client/dist" "$APP_DIR/packages"/*/dist
# --no-same-owner: the tarball was built on the developer machine as a normal
# user; GNU tar as root would otherwise preserve those foreign uid/gid values.
tar --no-same-owner -xzf "$TARBALL" -C "$APP_DIR"
rm -f "$TARBALL"

echo "== npm ci --omit=dev (runtime deps only)"
npm ci --omit=dev --prefix "$APP_DIR"
# If your npm misbehaves with --prefix + workspaces, use instead:
#   (cd "$APP_DIR" && npm ci --omit=dev)

echo "== restart atom"
systemctl restart atom
sleep 3
systemctl is-active atom

echo "== healthz"
curl -sS --max-time 5 http://localhost:8787/healthz && echo
