# ATOM Deployment — GCP Always Free Tier (primary) + standard GCE VM

**Primary path: the GCP Always Free tier** — see §0 below for the quick start, cost table, and connectivity design. Sections 1–12 remain the full guide for a standard GCE VM (second persistent disk, Nginx, certbot) and stay valid as the *alternative* path if you later add a domain you control and open 443.

Production runs on a **Google Compute Engine VM (Ubuntu/Debian, Node 24)** with a **persistent disk** for SQLite — not Cloud Run or another container platform. That is deliberate: the DB file lives on a mounted disk (`/mnt/atom-data/atom.db`), so it survives restarts, redeploys, and image rebuilds, which is what makes SQLite viable in production.

Reference layout: app at `/srv/atom`, persistent disk mounted at `/mnt/atom-data` (`0700`, service user `atom`), secrets at `/etc/atom/atom.env` (`0600`), systemd unit `atom.service`, Nginx reverse proxy with TLS serving `client/dist` and proxying `/api` + `/ws` to `127.0.0.1:8787`. Adjust names, paths, and the domain (`https://atom.example.com`) as needed.

## 0. Free-tier quick start — the primary path

ATOM is deployed on the **GCP Always Free tier**, and this is the recommended way to run it. The automation lives in **`deploy/freetier/`** — `provision.sh`, `setup-vm.sh`, `tunnel-setup.sh`, `backup.sh`, `watchdog.sh`, `ship.sh` — with usage details in [`deploy/freetier/README.md`](freetier/README.md). Sections 1–12 below are the alternative path for a standard VM.

### What costs what (verified Dec 2026)

| Item | Free? | Notes |
| --- | --- | --- |
| `e2-micro` VM (1 GB RAM, ~25% sustained CPU, bursts) | $0 | **Only** in `us-west1` (Oregon), `us-central1` (Iowa), `us-east1` (South Carolina) — any other region bills in full |
| Persistent disk | $0 | ≤ 30 GB of **`pd-standard`** only. The console defaults to *balanced* disk, which bills ~$3/mo, and 31 GB also breaks the free tier |
| Outbound data transfer | $0 | 1 GB/month on **Premium** tier. Setting `--network-tier=STANDARD` on the VM's access config gives ~200 GB before charges — recommended for the egress-heavy voice/audio workload |
| External IPv4 | **$3.65/mo** | The one unavoidable cost ($0.005/hr in use; the free tier covers only 1 hr/month). Covered by the $300/90-day trial for its first 90 days. A VM with **no** external IP cannot reach the internet at all without Cloud NAT, which costs *more* (~$4.70+/mo: NAT IP $3.65 + ~$1/VM + $0.045/GiB), so the ephemeral IPv4 is the cheaper choice |
| Cloud Storage (DB backups) | $0 | 5 GB-months in `us-west1`/`us-central1`/`us-east1` |
| Gemini API — `gemini-2.5-flash-native-audio-latest` (Live voice), `gemini-2.5-flash` (text + health probe) | $0 | Free tier — rate-limited, see caveats below |
| **Total** | **$0 during the 90-day trial, ≈ $3.65/mo after** | Set a budget alert anyway (Billing → Budgets), even on free tier |

### Nine steps, in order

1. **`provision.sh`** — create the `e2-micro` VM in a free region with a `pd-standard` boot disk, Standard-tier egress, and **all ingress denied**.
2. **`setup-vm.sh`** — 1 GB swapfile (mandatory), Node 24, service user `atom`, app at `/srv/atom`, data at `/srv/atom/data`.
3. **eu.org + Cloudflare zone + tunnel token** — register a free subdomain at [eu.org](https://nic.eu.org) (e.g. `yourname.eu.org`, free forever), add it as a **zone on Cloudflare** (Cloudflare accepts eu.org; if it is rejected, the fallback is a ~$10/yr domain), then create a **named tunnel** in the Cloudflare dashboard (Networking → Tunnels), add public hostname `atom.<DOMAIN>` → `http://localhost:8787`, and copy the tunnel token.
4. **`tunnel-setup.sh`** — run `cloudflared service install <TOKEN>` on the VM.
5. **`/etc/atom/atom.env`** — secrets as in §5, with `ATOM_DB_PATH=/srv/atom/data/atom.db` and `https://atom.<DOMAIN>` for the URIs and `CLIENT_ORIGIN`.
6. **Google Cloud Console** — register both HTTPS redirect URIs, fix the consent screen name, and add test users (§8).
7. **`ship.sh`** — build locally and ship the artifacts; never build on the VM.
8. **`backup.sh` + `watchdog.sh`** — install as cron jobs; backups go to Cloud Storage.
9. **Budget alert** — Billing → Budgets, even though the only charge is the IPv4.

### Cloudflare Tunnel instead of Nginx

The connectivity design (this intentionally diverges from the Nginx sections of this doc):

- The VM keeps an ephemeral external IPv4 for **outbound** traffic, but **all ingress firewall rules are denied** — delete the default-allow-ssh rule. Nothing listens publicly; ports 80/443 are never opened.
- An **outbound-only Cloudflare Tunnel** (`cloudflared` as a systemd service) connects *out* to Cloudflare's edge. The public hostname `atom.<DOMAIN>` routes to `http://localhost:8787`. Cloudflare terminates HTTPS, provides the cert, DDoS protection, and the WebSocket path for `/ws` — so there is **no Nginx and no certbot**.
- **SSH via IAP TCP tunnel** (OS Login on): `gcloud compute ssh atom --zone=us-central1-a --tunnel-through-iap`.
- **Egress:** everything leaving the VM — Gemini API calls, tunnel traffic to browsers — counts against egress. ~30 KB/s of voice audio ≈ 1 GB per ~9 hours, which is why Standard network tier matters for voice usage.

The Nginx + certbot path (§7) remains valid as the alternative if you later add a domain you control and open 443; the app itself is unchanged either way.

### Free-tier caveats

- **1 GB RAM → a 1 GB swapfile is mandatory.** Node + SQLite + cloudflared fit comfortably with it.
- **Never build on the VM** — `tsc` + `vite` OOM at 1 GB. Build locally and ship with `deploy/freetier/ship.sh`.
- **Gemini free tier:** both models are free of charge, but rate-limited (~65K TPM on Live) and *your content may be used to improve Google's products* (no data-quality guarantee — fine for personal use). A paid upgrade is only needed for higher rate limits / no data usage. Free-tier limits are per GCP project, so the same project can host both the VM and the API key.
- **Audio-only Live sessions are capped at 15 minutes**; the bridge reconnects, so long voice sessions drop and resume. Known free-tier behavior, not a bug.

## 1. Provision the VM

- **Machine type:** `e2-small` is plenty; `e2-medium` if you want headroom for voice sessions.
- **Image:** Ubuntu 22.04 or 24.04 LTS.
- **Firewall:** allow only **443** (and optionally **22** from your own IP for SSH). Port **8787 is never exposed publicly** — only Nginx on the same host talks to it over `127.0.0.1`.

```bash
# Example (adjust to your project/region):
gcloud compute instances create atom-vm \
  --machine-type=e2-small \
  --image-family=ubuntu-2404-lts-amd64 \
  --image-project=ubuntu-os-cloud \
  --zone=us-central1-a \
  --tags=atom-https

gcloud compute firewall-rules create atom-https \
  --allow=tcp:443 --target-tags=atom-https
# Optionally allow SSH only from your IP:
gcloud compute firewall-rules create atom-ssh \
  --allow=tcp:22 --source-ranges=<your-ip>/32 --target-tags=atom-https
```

## 2. Attach and mount the persistent disk

> **Free tier (§0):** there is no second disk — a single **30 GB `pd-standard` boot disk** holds everything, with data at `/srv/atom/data` (`ATOM_DB_PATH=/srv/atom/data/atom.db`). Everything in this section (create/attach/format/mount a separate disk at `/mnt/atom-data`) applies only to non-free-tier setups with a second disk.

Create a `pd-balanced` disk, attach it to the VM, then format it **once** and mount it by UUID.

```bash
gcloud compute disks create atom-data --size=20GB --type=pd-balanced --zone=us-central1-a
gcloud compute instances attach-disk atom-vm --disk=atom-data --zone=us-central1-a

# On the VM — identify the new device (e.g. /dev/sdb, or /dev/nvme1n1 on some images):
lsblk

# ONE TIME ONLY — wipes the disk:
sudo mkfs.ext4 /dev/sdb
```

Add an `fstab` entry **by UUID** so the disk mounts at boot (`nofail` keeps the VM booting if the disk is detached):

```bash
sudo blkid /dev/sdb                      # copy the UUID
# /etc/fstab — replace the UUID with your disk's value
UUID=<data-disk-uuid>  /mnt/atom-data  ext4  defaults,nofail  0  2

sudo mkdir -p /mnt/atom-data
sudo mount -a
df -h /mnt/atom-data                     # confirm the mount is present
```

## 3. Service user + permissions

Create the unprivileged service user and the directory it owns with restrictive permissions:

```bash
sudo useradd --system --home /nonexistent --shell /usr/sbin/nologin atom
sudo install -d -o atom -g atom -m 0700 /mnt/atom-data
```

`ATOM_DB_PATH` then points at `/mnt/atom-data/atom.db` (`/srv/atom/data/atom.db` on free tier — same `0700` parent, `0600` file rules apply). Do not expose this disk over the network — there is no database port, and the app itself refuses to serve `data/` or `*.db*` paths.

## 4. Install Node 24 and the app

Install Node 24 (NodeSource, or `n`/`fnm` — any method that gives you Node ≥ 24):

```bash
# NodeSource example (Ubuntu 24.04):
curl -fsSL https://deb.nodesource.com/setup_24.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version                         # v24.x
```

Then get the code to `/srv/atom` and build it (see §9 for shipping options):

```bash
sudo mkdir -p /srv/atom
sudo chown "$USER":"$USER" /srv/atom
git clone <your-repo-url> /srv/atom      # or rsync/scp from your machine
cd /srv/atom
npm ci
npm run build                           # builds shared types, server, and client
```

The systemd unit runs `/srv/atom/server/dist/index.js`; Nginx serves `/srv/atom/client/dist`. Both come from `npm run build`.

## 5. Secrets — `/etc/atom/atom.env`

Keep secrets in a root-owned `0600` file; the systemd unit loads it with `EnvironmentFile=`.

```bash
sudo install -d -o root -g root -m 0755 /etc/atom
sudo tee /etc/atom/atom.env >/dev/null <<'EOF'
NODE_ENV=production
GEMINI_API_KEY=replace-with-your-api-key
GEMINI_LIVE_MODEL=gemini-2.5-flash-native-audio-latest
GEMINI_TEXT_MODEL=gemini-2.5-flash
# Optional spoken Live voice (Puck, Charon, Kore, Aoede, ...); comment out for the API default voice
# GEMINI_LIVE_VOICE=Puck
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=your-client-secret
# Connector OAuth callback (registered in Google Cloud Console)
GOOGLE_REDIRECT_URI=https://atom.example.com/api/oauth/google/callback
# Login OAuth callback (also registered in Google Cloud Console)
AUTH_REDIRECT_URI=https://atom.example.com/api/auth/google/callback
CLIENT_ORIGIN=https://atom.example.com
ALLOWED_USER_EMAILS=user1@gmail.com,user2@gmail.com
SESSION_SECRET=<paste output of: openssl rand -hex 32>
# Free tier (§0): ATOM_DB_PATH=/srv/atom/data/atom.db — single boot disk, no /mnt/atom-data
ATOM_DB_PATH=/mnt/atom-data/atom.db
EOF
sudo chown root:root /etc/atom/atom.env
sudo chmod 0600 /etc/atom/atom.env
```

- `SESSION_SECRET` is required in production: `openssl rand -hex 32`.
- `ALLOWED_USER_EMAILS` is comma-separated and case-insensitive. An empty value means nobody can log in.
- `AUTH_REDIRECT_URI` and the HTTPS `GOOGLE_REDIRECT_URI` must both be registered as authorized redirect URIs on the Google Web OAuth client; `CLIENT_ORIGIN` must match the browser origin.
- `NODE_ENV=production` adds the `Secure` flag to `atom_session`, so HTTPS is required end to end.
- `GEMINI_LIVE_MODEL` (default `gemini-2.5-flash-native-audio-latest`) selects the Gemini Live voice model; `GEMINI_TEXT_MODEL` (default `gemini-2.5-flash`) selects the text fallback *and* the health-probe model; `GEMINI_LIVE_VOICE` (optional) selects the spoken prebuilt voice, e.g. `Puck`, `Charon`, `Kore`, `Aoede`. All are read at startup — to change them, edit this file and restart the service; no code change is needed.
- The deployed image/repo must **not** contain `.env` or `client_secret.json` — everything lives only in `/etc/atom/atom.env`.

## 6. systemd

Install the provided unit, which runs the built server as an unprivileged user and grants write access only to the data disk:

```bash
sudo install -m 0644 deploy/atom.service /etc/systemd/system/atom.service
sudo systemctl daemon-reload
sudo systemctl enable --now atom
sudo systemctl status atom
journalctl -u atom -f                   # tail logs
```

Key directives in `deploy/atom.service`: `EnvironmentFile=/etc/atom/atom.env`, `User=atom`, `WorkingDirectory=/srv/atom`, `ExecStart=/usr/bin/node /srv/atom/server/dist/index.js`, `RequiresMountsFor=/mnt/atom-data` (the unit will not start before the disk is mounted), plus hardening — `NoNewPrivileges=true`, `ProtectSystem=strict`, `ProtectHome=true`, `PrivateTmp=true`, and `ReadWritePaths=/mnt/atom-data`.

On free tier there is no separate mount: install the same unit with `RequiresMountsFor=` and `ReadWritePaths=` pointed at `/srv/atom/data` instead (data lives on the boot disk).

## 7. Nginx + TLS

Use the provided `deploy/nginx.conf` snippet as a starting point (TLS assumed; replace `server_name` and the certificate paths):

```bash
sudo apt-get install -y nginx
sudo install -m 0644 deploy/nginx.conf /etc/nginx/sites-available/atom
sudo ln -s /etc/nginx/sites-available/atom /etc/nginx/sites-enabled/atom

# Let's Encrypt (certbot) — issue the certificate, then fix up the cert paths above:
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d atom.example.com

sudo nginx -t && sudo systemctl reload nginx
```

It terminates TLS, proxies `/api/` and `/ws/` (with WebSocket upgrade headers) to `127.0.0.1:8787`, serves the built `client/dist` statically, and explicitly denies `.db`, `.db-wal`, `.db-shm`, and `/data/` with 404s. The app also blocks those paths, so the Nginx rules are defense in depth. The database must never be reachable via a public path or a database port.

For any load balancer or uptime check, use **`GET /healthz`** as the health endpoint (it returns 200 when the server is up).

## 8. Google Cloud Console

Register **BOTH** redirect URIs on the Web OAuth client:

- `https://<domain>/api/oauth/google/callback` — Calendar/Gmail connector (`GOOGLE_REDIRECT_URI`).
- `https://<domain>/api/auth/google/callback` — login (`AUTH_REDIRECT_URI`).

The `http://localhost:8787/...` URIs only work for local dev; a production sign-in fails with a redirect-mismatch error until the HTTPS equivalents are registered.

Free-tier specifics (§0), with `<your-domain>` the eu.org zone on Cloudflare:

- `https://atom.<your-domain>/api/auth/google/callback` — login.
- `https://atom.<your-domain>/api/oauth/google/callback` — Gmail/Calendar connector.
- Rename the OAuth consent screen app from `n8n-workflow` to **ATOM**, and add the allowlisted emails as **test users** (or Publish the app).
- Set the authorized/verified domain to `<your-domain>` — eu.org subdomains need DNS verification.

## 9. Build/ship code

Keep it short — pick one:

- **Build on the VM:** `cd /srv/atom && git pull && npm ci && npm run build && systemctl restart atom`.
- **Build elsewhere:** run `npm run build` in CI (e.g. Cloud Build), then `gcloud compute scp` or `rsync` the workspace to `/srv/atom` and restart the service.

Either way, `npm run build` must run before restart — the unit executes the built `server/dist/index.js` and Nginx serves the built `client/dist`.

## 10. Internal-only checklist

- [ ] No static route serves `data/`; requests for `/data/` and `*.db*` return 404 (app **and** Nginx).
- [ ] Data directory `0700`, DB file `0600`, `/etc/atom/atom.env` `0600` — all owned correctly (`atom` for the disk, `root` for the env file).
- [ ] No database port listening; SQLite is the only access path and only the backend process opens it.
- [ ] `atom_session` is `Secure` + `HttpOnly` + `SameSite=Lax` and the site is reached over HTTPS.
- [ ] `SESSION_SECRET` is set (production refuses to run securely without it).
- [ ] `ALLOWED_USER_EMAILS` is set to the intended accounts (empty denies everyone).
- [ ] `GEMINI_LIVE_MODEL` / `GEMINI_TEXT_MODEL` / `GEMINI_LIVE_VOICE` are set to the intended models and voice (or left at their defaults).
- [ ] Port 8787 is not open in the firewall; only Nginx proxies to it locally.

Free-tier additions (§0):

- [ ] VM is `e2-micro` in `us-west1`, `us-central1`, or `us-east1` — any other region bills in full.
- [ ] Boot disk is **`pd-standard`** and ≤ 30 GB (the console defaults to *balanced* at ~$3/mo; 31 GB also breaks the free tier).
- [ ] All ingress denied (default-allow-ssh deleted), no ports 80/443, and the Cloudflare Tunnel is healthy: `curl https://atom.<domain>/healthz` returns 200.
- [ ] 1 GB swapfile present (mandatory at 1 GB RAM); nothing is built on the VM.
- [ ] Budget alert set (Billing → Budgets), even though the only charge is the IPv4.
- [ ] Gemini free-tier caveats accepted: rate-limited (~65K TPM on Live), content may be used to improve Google's products, audio-only Live sessions capped at 15 minutes.
- [ ] Egress plan: voice/audio traffic counts against transfer — Standard network tier (~200 GB vs 1 GB Premium free) recommended for voice usage.

## 11. Backups

> **Free tier (§0):** use `deploy/freetier/backup.sh` on a cron — it stops the service (or uses SQLite's online backup), copies from `/srv/atom/data`, and uploads to Cloud Storage (5 GB-months free in the free regions).

Stop the service first, or use SQLite's online backup, so the WAL is checkpointed. Copy the DB together with any WAL/SHM files:

```bash
sudo systemctl stop atom
sudo tar czf /var/backups/atom-$(date +%F).tar.gz -C /mnt/atom-data atom.db atom.db-wal atom.db-shm
sudo systemctl start atom
```

Online alternative: `sqlite3 /mnt/atom-data/atom.db ".backup '/var/backups/atom/atom.db'"`. Copying only `atom.db` while the service is running can produce an inconsistent backup.

Also back up the secrets file — you need it to restore on a new VM:

```bash
sudo cp -a /etc/atom/atom.env /var/backups/atom.env-$(date +%F)
```

## 12. Rollback

Keep the previous build directory (e.g. `/srv/atom.prev`, or the previous git ref/CI artifact) alongside the current one. To roll back:

```bash
sudo rsync -a --delete /srv/atom.prev/ /srv/atom/
cd /srv/atom && npm ci && npm run build   # if dependencies changed
sudo systemctl restart atom
```

The data disk is untouched by a rollback — `ATOM_DB_PATH` still points at `/mnt/atom-data/atom.db`, so state carries over.
