#!/usr/bin/env bash
#
# ATOM — build locally, ship the built artifacts to the free-tier VM, restart.
# Run from anywhere inside the repo on YOUR machine (Git Bash / WSL / macOS).
#
# WHY tar + `gcloud compute scp` and NOT rsync-over-IAP:
#   rsync needs a local port-forward helper (`gcloud compute start-iap-tunnel
#   <vm> 22 --local-port=...`) running in the background plus a cleanup trap.
#   That is fragile — it leaves stray listeners when a run is interrupted, and
#   the ProxyCommand-over-gcloud patterns break easily in Windows shells. A
#   single tarball pushed with `gcloud compute scp --tunnel-through-iap` is one
#   self-contained command with no background helper, and deploy-remote.sh
#   does the deterministic part (untar, npm ci, restart). Trade-offs: no
#   incremental sync (we rm the dist dirs remotely instead of rsync --delete)
#   and the whole payload is re-sent every run — at a few MB that is cheaper
#   than debugging a flaky tunnel. (Requires the allow-iap-ssh rule from
#   provision.sh.)
#
# What ships: built dist/ dirs + the package manifests npm ci needs.
# What NEVER ships: node_modules (the VM runs `npm ci --omit=dev`), .env,
# client_secret.json, or anything from data/.

set -euo pipefail

# --- knobs (override via env) ------------------------------------------------
PROJECT_ID="${PROJECT_ID:-}"
ZONE="${ZONE:-us-central1-a}"
INSTANCE_NAME="${INSTANCE_NAME:-atom}"
BUILD="${BUILD:-1}"   # BUILD=0 to ship existing dist/ without rebuilding

: "${PROJECT_ID:?set PROJECT_ID — e.g. PROJECT_ID=my-atom-12345 ./deploy/freetier/ship.sh}"

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
REPO_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
cd "$REPO_ROOT"
[[ -f package.json && -d server && -d client && -f package-lock.json ]] \
  || { echo "!! not at the repo root ($REPO_ROOT) — run this from the atom checkout" >&2; exit 1; }

# --- build -------------------------------------------------------------------
if [[ "$BUILD" == "1" ]]; then
  echo "== build (npm run build: shared -> server -> client)"
  npm run build
else
  echo "== BUILD=0 — shipping existing dist/"
fi

# --- stage -------------------------------------------------------------------
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
STAGE="$WORK/stage"
TARBALL="$WORK/atom-dist.tar.gz"
mkdir -p "$STAGE"

echo "== stage build outputs + package manifests"
cp package.json package-lock.json "$STAGE/"
# Every workspace needs its package.json on the VM: npm ci resolves the
# "workspaces" globs from the root manifest and the lockfile references them.
for pkg in server client packages/*; do
  [[ -f "$pkg/package.json" ]] || continue
  mkdir -p "$STAGE/$pkg"
  cp "$pkg/package.json" "$STAGE/$pkg/"
  if [[ -d "$pkg/dist" ]]; then
    cp -r "$pkg/dist" "$STAGE/$pkg/dist"
  fi
done
find "$STAGE" -type d -name dist -prune -print

# --- pack --------------------------------------------------------------------
echo "== pack"
tar -czf "$TARBALL" -C "$STAGE" .
ls -lh "$TARBALL"

# --- ship --------------------------------------------------------------------
echo "== scp tarball -> ${INSTANCE_NAME}:/tmp/atom-dist.tar.gz (via IAP tunnel)"
gcloud compute scp "$TARBALL" "${INSTANCE_NAME}:/tmp/atom-dist.tar.gz" \
  --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap

echo "== scp deploy-remote.sh"
gcloud compute scp "$SCRIPT_DIR/deploy-remote.sh" "${INSTANCE_NAME}:/tmp/deploy-remote.sh" \
  --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap

echo "== remote: untar + npm ci --omit=dev + systemctl restart atom"
gcloud compute ssh "$INSTANCE_NAME" \
  --project="$PROJECT_ID" --zone="$ZONE" --tunnel-through-iap \
  --command="sudo bash /tmp/deploy-remote.sh"

echo
echo "== shipped. Watch it live: gcloud compute ssh $INSTANCE_NAME --tunnel-through-iap --zone=$ZONE --project=$PROJECT_ID --command='journalctl -u atom -f'"
