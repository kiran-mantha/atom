# ATOM — GCP Always Free deployment pack

One `e2-micro` VM in `us-central1`, one 30 GB `pd-standard` disk, zero public
ingress: SSH is IAP-only and all inbound traffic arrives through an
outbound-only Cloudflare Tunnel at `http://localhost:8787`. No Nginx, no
certbot, no ports 80/443.

**Windows:** every local script is plain bash — run it in **Git Bash** or
**WSL** (or any Linux/macOS shell); `bash deploy/freetier/<script>.sh` works
even when the exec bit is missing on a Windows checkout. The VM scripts run as
`root` on the VM.

## Scripts

| Script | Runs on | What it does |
|---|---|---|
| `provision.sh` | local | Creates the `e2-micro` VM (region-guarded), deletes the default ingress rules, adds the IAP-only SSH rule, prints the SSH command. Every command is echoed; `DRY_RUN=1` prints without running. |
| `setup-vm.sh` | VM (root) | 1 GB swapfile, minimal apt + `sqlite3`, Node 24 (NodeSource), user `atom`, `/srv/atom{,/data}`, static `cloudflared` binary, `/etc/atom/atom.env` skeleton (0600), adapted `atom.service`. |
| `tunnel-setup.sh` | VM (root) | `cloudflared service install <TOKEN>` (hidden prompt) **or** a locally-managed `config.yml` template with `atom.<DOMAIN>` → `http://localhost:8787`; enables the service and verifies with `curl http://localhost:8787/healthz`. |
| `backup.sh` | VM (cron) | `sqlite3 .backup` (WAL-consistent) → gzip → `gsutil cp` to `atom-backups-<project>`, keeps the last 14 locally. Crontab line in the header. |
| `watchdog.sh` | VM (cron) | Probes `/healthz`; on failure `systemctl restart atom`, logged to `/var/log/atom-watchdog.log`, max one restart per 10 min (stamp file). Crontab line in the header. |
| `ship.sh` | local | `npm run build`, tarball, `gcloud compute scp --tunnel-through-iap`, then runs `deploy-remote.sh`. |
| `deploy-remote.sh` | VM (root) | Untars into `/srv/atom`, `npm ci --omit=dev`, `systemctl restart atom`, health check. Called by `ship.sh`. |

## Order of operations

1. **`provision.sh`** (local) — `PROJECT_ID=... ./deploy/freetier/provision.sh`.
2. **`setup-vm.sh`** (VM) — `gcloud compute ssh atom --tunnel-through-iap ... --command='sudo DOMAIN=your.tld bash -s' < deploy/freetier/setup-vm.sh`.
3. **Domain + tunnel** (web) — get a free domain (e.g. eu.org), add it as a zone in Cloudflare, create a tunnel in Zero Trust (Networks → Tunnels), copy the token.
4. **`tunnel-setup.sh`** (VM) — paste the token (input is hidden); verify `https://atom.<DOMAIN>/healthz`.
5. **Fill `/etc/atom/atom.env`** (VM) — `SESSION_SECRET` (`openssl rand -hex 32`), Gemini + Google OAuth keys, `ALLOWED_USER_EMAILS`; then `systemctl restart atom`.
6. **`ship.sh`** (local) — first deploy: builds, ships, `npm ci`, restarts. Re-run after every code change.
7. **Backup + watchdog cron** (VM) — `gcloud compute scp deploy/freetier/backup.sh deploy/freetier/watchdog.sh --tunnel-through-iap ... atom:/tmp/`, then `sudo install -m 0755 /tmp/backup.sh /usr/local/bin/atom-backup.sh` and the same for `watchdog.sh` → `atom-watchdog.sh`, add the crontab lines from each header. Backup needs the gcloud SDK: `snap install google-cloud-cli --classic`, plus the one-time bucket create + IAM grant printed on first failure.
8. **Google Cloud Console** (web) — register **both** HTTPS redirect URIs on the Web OAuth client: `https://atom.<DOMAIN>/api/auth/google/callback` (login) and `https://atom.<DOMAIN>/api/oauth/google/callback` (connector).
9. **Consent screen** (web) — add test users while the app is in Testing, or publish the consent screen once ready.

## Intentional divergences from `deploy/DEPLOYMENT.md`

- **No Nginx** — the Cloudflare Tunnel replaces the reverse proxy; TLS terminates at Cloudflare and only outbound connections leave the VM.
- **One disk** — the DB is at `/srv/atom/data/atom.db` on the boot disk (free tier = one disk), not `/mnt/atom-data`.
- **Firewall** — default-deny ingress, with exactly one exception: `tcp:22` from `35.235.240.0/20` (Google's IAP range), required for `gcloud compute ssh --tunnel-through-iap`. Everything else is denied; the default-allow-* rules are deleted by `provision.sh`.
- **Ephemeral external IPv4 kept** (~$3.65/mo, trial-covered) for egress — Cloud NAT would cost more. Optional `NETWORK_TIER=STANDARD` on `provision.sh` trades Premium's 1 GB/mo free egress for Standard's much larger allowance; see the comment there.
- **Gemini** — `gemini-2.5-flash-native-audio-latest` and `gemini-2.5-flash` are free-of-charge on the Gemini API free tier (rate-limited; content may be used for improvement), so no Gemini billing is needed.

**Known gap (flagged for review):** `client/dist` is built and shipped, but the
Express app deliberately has no `express.static` (Nginx served the SPA in the
full guide — see the comment in `server/src/index.ts`). With this pack the
tunnel delivers the API on `:8787` only; serving the client needs either
static serving added to the app or a second `cloudflared` ingress rule — no
line in these scripts changes either way.
