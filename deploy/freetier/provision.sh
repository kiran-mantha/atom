#!/usr/bin/env bash
#
# ATOM — GCP Always Free tier provisioning. Run LOCALLY (Git Bash / WSL / macOS),
# not on the VM. Creates the single free-tier VM and locks ingress down.
#
# WHY the shape (free-tier constraints; see deploy/freetier/README.md):
#   * e2-micro (1 GB RAM, ~25% sustained CPU) in us-central1/us-east1/us-west1
#     ONLY — any other region or machine type bills. e2-micro is non-preemptible
#     by default, which is what Always Free requires.
#   * Boot disk pd-standard, 30 GB max: pd-balanced/performance disks bill
#     (~$3/mo), and the SQLite DB lives ON this disk — the free tier gives the
#     VM exactly one disk, so this pack has NO separate /mnt/atom-data disk
#     (that layout belongs to the non-free-tier guide in deploy/DEPLOYMENT.md).
#   * The VM keeps an ephemeral external IPv4 (~$3.65/mo, covered by the $300
#     trial for 90 days): outbound internet (apt, Gemini, cloudflared →
#     Cloudflare) needs a public IP, and Cloud NAT would cost MORE than the IP.
#     Ingress, however, stays closed.
#   * No Nginx, no certbot, no ports 80/443 anywhere: an outbound-only
#     Cloudflare Tunnel carries https://atom.<DOMAIN> to http://localhost:8787.
#   * SSH is IAP-only (`gcloud compute ssh --tunnel-through-iap`), OS Login on.

set -euo pipefail

# --- knobs (override via env) ------------------------------------------------
PROJECT_ID="${PROJECT_ID:-}"            # required, e.g. PROJECT_ID=my-atom-12345
ZONE="${ZONE:-us-central1-a}"           # must be inside REGION and an Always Free region
REGION="${REGION:-us-central1}"         # us-central1 = Iowa (free-tier region)
INSTANCE_NAME="${INSTANCE_NAME:-atom}"
MACHINE="${MACHINE:-e2-micro}"          # ONLY machine type on the Always Free tier
DISK_SIZE="${DISK_SIZE:-30GB}"          # 30 GB max on pd-standard; larger = bill
DISK_TYPE="${DISK_TYPE:-pd-standard}"   # pd-balanced bills ~$3/mo — never use it here
NETWORK_TIER="${NETWORK_TIER:-}"        # empty = PREMIUM (GCP default); see note below
CREATE_PROJECT="${CREATE_PROJECT:-0}"    # 1 = create PROJECT_ID when missing
DRY_RUN="${DRY_RUN:-0}"                 # 1 = print every command instead of running it

: "${PROJECT_ID:?set PROJECT_ID — e.g. PROJECT_ID=my-atom-12345 ./provision.sh}"

# --- free-tier sanity guards -------------------------------------------------
case "$ZONE" in
  us-central1-*|us-east1-*|us-west1-*) ;;
  *)
    echo "!! ZONE=$ZONE is outside the Always Free regions (us-central1/us-east1/us-west1) — this VM would bill." >&2
    exit 1
    ;;
esac
case "$ZONE" in
  "$REGION"-*) ;;
  *)
    echo "!! ZONE=$ZONE does not belong to REGION=$REGION." >&2
    exit 1
    ;;
esac
if [[ "$MACHINE" != "e2-micro" ]]; then
  echo "!! MACHINE=$MACHINE is not e2-micro — only e2-micro is Always Free (the \$300 trial covers other types for 90 days)." >&2
fi
if [[ "$DISK_TYPE" != "pd-standard" ]]; then
  echo "!! DISK_TYPE=$DISK_TYPE is not pd-standard — balanced/performance disks bill even on the free tier." >&2
fi

# Every command is echoed before it runs (audit trail); DRY_RUN=1 stops there.
run() {
  echo "+ $*"
  if [[ "$DRY_RUN" == "1" ]]; then return 0; fi
  "$@"
}

echo "== ATOM free-tier provisioning: project=$PROJECT_ID zone=$ZONE vm=$INSTANCE_NAME ($MACHINE, $DISK_SIZE $DISK_TYPE)"

# --- [1/7] optional project creation ----------------------------------------
if [[ "$CREATE_PROJECT" == "1" ]]; then
  echo "-- [1/7] project"
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "+ gcloud projects create $PROJECT_ID --name=ATOM"
  elif gcloud projects describe "$PROJECT_ID" >/dev/null 2>&1; then
    echo "- project $PROJECT_ID already exists"
  else
    run gcloud projects create "$PROJECT_ID" --name=ATOM
    echo "  >> link a billing account now (Cloud Console → Billing → Account"
    echo "     management). Always Free is \$0 but still requires billing, and"
    echo "     the \$300 trial starts when the account is linked."
  fi
fi

# --- [2/7] API + project selection ------------------------------------------
echo "-- [2/7] enable Compute Engine API"
run gcloud config set project "$PROJECT_ID"
run gcloud services enable compute.googleapis.com --project="$PROJECT_ID"

# --- [3/7] the VM ------------------------------------------------------------
# External IPv4 is created ON PURPOSE (see header): no --no-address here.
# NETWORK_TIER (optional, area of nuance — leave empty unless you know why):
#   Free tier includes 1 GB/month of *Premium* egress, and everything this VM
#   sends (apt, cloudflared → Cloudflare, Gemini calls, GCS backups) counts
#   against it. Setting NETWORK_TIER=STANDARD puts the VM's external access
#   config on the Standard tier, which is metered separately and (per current
#   GCP pricing) leaves roughly 200 GB/month before any charge — verify current
#   numbers, this is an area where GCP changes things. The trade-off: Standard
#   uses Google's non-premium paths, which can add latency to the Cloudflare
#   Tunnel. Default (empty) = PREMIUM, which is what the tunnel wants.
echo "-- [3/7] create VM"
VM_ARGS=(
  "$INSTANCE_NAME"
  --project="$PROJECT_ID"
  --zone="$ZONE"
  --machine-type="$MACHINE"
  --image-family=ubuntu-2404-lts-amd64
  --image-project=ubuntu-os-cloud
  --boot-disk-type="$DISK_TYPE"
  --boot-disk-size="$DISK_SIZE"
  --metadata=enable-oslogin=TRUE
)
if [[ -n "$NETWORK_TIER" ]]; then
  VM_ARGS+=(--network-tier="$NETWORK_TIER")
fi
run gcloud compute instances create "${VM_ARGS[@]}"

# --- [4/7] deny ALL ingress --------------------------------------------------
# The default VPC ships with ingress-allow rules; the architecture here is
# default-deny with a single outbound tunnel, so every one of them goes.
# (default-allow-ssh must die — see the header; the rest are the other GCP
# defaults: icmp, rdp, and the internal 10.128.0.0/9 allow.)
echo "-- [4/7] delete default ingress rules"
for rule in default-allow-ssh default-allow-icmp default-allow-rdp default-allow-internal; do
  if [[ "$DRY_RUN" == "1" ]]; then
    echo "+ gcloud compute firewall-rules delete $rule --project=$PROJECT_ID --quiet"
  elif gcloud compute firewall-rules describe "$rule" --project="$PROJECT_ID" >/dev/null 2>&1; then
    run gcloud compute firewall-rules delete "$rule" --project="$PROJECT_ID" --quiet
  else
    echo "- $rule not present — skipping"
  fi
done

# --- [5/7] the ONE deliberate ingress exception ------------------------------
# IAP TCP forwarding reaches port 22 from Google's IAP range ONLY
# (35.235.240.0/20). Without this rule the SSH command printed at the end
# fails — documented deviation from "zero ingress rules". It is NOT reachable
# from the public internet; delete it if you want literally zero ingress and
# are willing to give up `gcloud compute ssh --tunnel-through-iap`.
echo "-- [5/7] allow IAP-only SSH (tcp:22 from 35.235.240.0/20)"
if [[ "$DRY_RUN" == "1" ]]; then
  echo "+ gcloud compute firewall-rules create allow-iap-ssh --project=$PROJECT_ID --allow=tcp:22 --source-ranges=35.235.240.0/20"
elif gcloud compute firewall-rules describe allow-iap-ssh --project="$PROJECT_ID" >/dev/null 2>&1; then
  echo "- allow-iap-ssh already exists"
else
  run gcloud compute firewall-rules create allow-iap-ssh \
    --project="$PROJECT_ID" \
    --direction=INGRESS \
    --allow=tcp:22 \
    --source-ranges=35.235.240.0/20 \
    --description="IAP TCP forwarding only — ATOM free tier (see deploy/freetier/provision.sh)"
fi

# --- [6/7] verify: expect only allow-iap-ssh ---------------------------------
echo "-- [6/7] remaining INGRESS rules (expect only allow-iap-ssh)"
if [[ "$DRY_RUN" == "1" ]]; then
  echo "+ gcloud compute firewall-rules list --project=$PROJECT_ID --filter=direction=INGRESS"
else
  gcloud compute firewall-rules list --project="$PROJECT_ID" --filter="direction=INGRESS"
fi

# --- [7/7] print the access commands -----------------------------------------
echo "-- [7/7] done. SSH is IAP-only (no public port 22):"
echo "     gcloud compute ssh $INSTANCE_NAME --tunnel-through-iap --zone=$ZONE --project=$PROJECT_ID"
echo
echo "== Next: deploy/freetier/README.md — step 2 is setup-vm.sh, e.g.:"
echo "     gcloud compute ssh $INSTANCE_NAME --tunnel-through-iap --zone=$ZONE --project=$PROJECT_ID \\"
echo "       --command='sudo DOMAIN=your-domain.tld bash -s' < deploy/freetier/setup-vm.sh"
echo
echo "== BUDGET REMINDER: set a budget alert (Cloud Console → Billing → Budgets &"
echo "   alerts, or 'gcloud billing budgets create --billing-account=<id> ...')."
echo "   Always Free should read \$0/mo; anything above a few dollars means"
echo "   something escaped the free tier, or the \$300 trial expired and the"
echo "   external IP (\$3.65/mo) plus egress started billing."
