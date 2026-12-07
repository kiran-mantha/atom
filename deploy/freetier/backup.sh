#!/usr/bin/env bash
#
# ATOM — nightly SQLite backup → GCS. Run ON the VM as root, from cron:
#
#   # /etc/cron.d/atom-backup (or `crontab -e`) — daily at 03:17, off the hour
#   # so it does not collide with watchdog/logging noise; the DB is a few MB.
#   17 3 * * * root /usr/local/bin/atom-backup.sh >> /var/log/atom-backup.log 2>&1
#
# WHY `sqlite3 .backup` instead of `cp`: the service keeps atom.db open with a
# WAL, and a plain copy can capture a torn page. `.backup` takes a consistent
# online snapshot (same reasoning as deploy/DEPLOYMENT.md §11).
#
# Requires gsutil (gcloud SDK) on the VM — see README step 7 for the install
# line. On GCE gsutil picks up the VM's own service account from the metadata
# server: no key files, no secrets on disk.

set -euo pipefail

# --- knobs (override via env) ------------------------------------------------
REGION="${REGION:-us-central1}"                     # bucket location (free-tier region)
BACKUP_BUCKET="${BACKUP_BUCKET:-}"                  # e.g. atom-backups-my-project-12345
ATOM_DB_PATH="${ATOM_DB_PATH:-/srv/atom/data/atom.db}"
BACKUP_LOCAL_DIR="${BACKUP_LOCAL_DIR:-/var/backups/atom}"
BACKUP_KEEP="${BACKUP_KEEP:-14}"                    # local copies kept

if [[ -z "$BACKUP_BUCKET" ]]; then
  # Default bucket name atom-backups-<project>, project id from the metadata server.
  PROJECT_ID="${PROJECT_ID:-$(curl -fsS -H 'Metadata-Flavor: Google' \
    http://metadata.google.internal/computeMetadata/v1/project/project-id 2>/dev/null || true)}"
  : "${PROJECT_ID:?set PROJECT_ID or BACKUP_BUCKET}"
  BACKUP_BUCKET="atom-backups-$PROJECT_ID"
fi
: "${BACKUP_BUCKET:?set BACKUP_BUCKET, e.g. BACKUP_BUCKET=atom-backups-my-project}"

command -v sqlite3 >/dev/null 2>&1 || { echo "!! sqlite3 missing — apt-get install -y sqlite3" >&2; exit 1; }
command -v gsutil  >/dev/null 2>&1 || {
  echo "!! gsutil missing — install the gcloud SDK first (see README step 7):" >&2
  echo "     snap install google-cloud-cli --classic" >&2
  echo "     (or the apt repo: https://cloud.google.com/sdk/docs/install)" >&2
  exit 1
}
[[ -f "$ATOM_DB_PATH" ]] || { echo "!! DB not found: $ATOM_DB_PATH" >&2; exit 1; }

mkdir -p "$BACKUP_LOCAL_DIR"
STAMP="$(date +%Y%m%d-%H%M%S)"
TMP_DB="/tmp/atom-backup.db"
LATEST="$BACKUP_LOCAL_DIR/atom-$STAMP.db.gz"

echo "== $(date -Is) backing up $ATOM_DB_PATH"
sqlite3 "$ATOM_DB_PATH" ".backup '$TMP_DB'"
gzip -c "$TMP_DB" > "$LATEST"
rm -f "$TMP_DB"
echo "- $(du -h "$LATEST" | cut -f1) -> $LATEST"

# --- local retention: keep the newest BACKUP_KEEP copies ---------------------
ls -1t "$BACKUP_LOCAL_DIR"/atom-*.db.gz | tail -n +$((BACKUP_KEEP + 1)) | xargs -r rm -f
echo "- local retention: $(ls -1 "$BACKUP_LOCAL_DIR" | wc -l) file(s) kept in $BACKUP_LOCAL_DIR (keep last $BACKUP_KEEP)"

# --- upload ------------------------------------------------------------------
if ! gsutil cp "$LATEST" "gs://$BACKUP_BUCKET/"; then
  cat >&2 <<MSG
!! upload to gs://$BACKUP_BUCKET failed. One-time setup:
   1. create the bucket (from your machine, where you have rights):
        gcloud storage buckets create gs://$BACKUP_BUCKET --location=$REGION --project=<project>
   2. grant THIS VM's service account write access on it:
        gcloud storage buckets add-iam-policy-binding gs://$BACKUP_BUCKET \\
          --member=serviceAccount:\$(curl -fsS -H 'Metadata-Flavor: Google' \\
            http://metadata.google.internal/computeMetadata/v1/instance/service-accounts/default/email) \\
          --role=roles/storage.objectAdmin
MSG
  exit 1
fi

echo "== uploaded: gs://$BACKUP_BUCKET/$(basename "$LATEST")"
echo "== RETENTION NOTE: GCS never deletes on its own — set a lifecycle rule on"
echo "   gs://$BACKUP_BUCKET (Console → Storage → bucket → Lifecycle → delete"
echo "   objects older than ~30d), otherwise objects accumulate and bill after"
echo "   the free 5 GB standard-storage allotment."
