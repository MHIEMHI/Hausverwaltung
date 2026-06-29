# Oracle Cloud Always Free + MinIO (production)

Self-hosted S3-compatible storage for the Hausverwaltung document upload flow (presigned PUT/GET via `@aws-sdk/client-s3`).

## Architecture

```
Browser ──PUT/GET──► https://storage.yourdomain.com (Caddy TLS)
                              │
                              ▼
                         MinIO :9000
                              │
Convex actions ◄── S3_ENDPOINT + app access key (presigned URLs)
```

Local development uses root `docker compose up -d` (MinIO on `http://127.0.0.1:9000`).

## 1. Oracle Cloud VM

1. Sign up: [Oracle Cloud Always Free](https://www.oracle.com/cloud/free/)
2. Create an **Ampere A1** instance (Ubuntu 22.04+, 4 OCPU / 24 GB free tier)
3. Add ingress rules on the **subnet security list** (not just OS firewall):
   - TCP **22** (SSH)
   - TCP **80**, **443** (Caddy → MinIO S3 API)
4. Note the **public IP**

## 2. Bootstrap the VM

```bash
ssh ubuntu@<vm-public-ip>
sudo bash setup-vm.sh
```

Or copy `deploy/oracle-cloud/` to the VM and run `setup-vm.sh` there.

## 3. Configure DNS

Create an **A record**:

| Name | Points to |
|---|---|
| `storage.yourdomain.com` | VM public IP |

Optional: `app.yourdomain.com` → your Next.js host (Vercel, etc.)

## 4. Deploy MinIO + Caddy

On the VM:

```bash
cd deploy/oracle-cloud   # or ~/oracle-cloud after scp
cp .env.example .env
nano .env                # set STORAGE_DOMAIN, ACME_EMAIL, APP_ORIGIN, secrets
docker compose up -d
docker compose logs -f minio-init   # wait for "ready"
./print-convex-env.sh               # prints Convex env block
```

Generate strong secrets:

```bash
openssl rand -base64 32
```

| Variable | Purpose |
|---|---|
| `STORAGE_DOMAIN` | Public S3 hostname (`S3_ENDPOINT` host) |
| `APP_ORIGIN` | Your app URL — must match `SITE_URL` / CORS |
| `S3_APP_ACCESS_KEY` / `S3_APP_SECRET_KEY` | Convex credentials (auto-created in MinIO) |
| `MINIO_ROOT_*` | Admin only (console on `127.0.0.1:9001` via SSH tunnel) |

### MinIO console (optional)

```bash
ssh -L 9001:127.0.0.1:9001 ubuntu@<vm-ip>
# open http://localhost:9001
```

## 5. Convex production env

Paste output from `./print-convex-env.sh` into **Convex dashboard → Settings → Environment variables**, or use `convex-production.env.example` as a template.

Required keys:

```
S3_ENDPOINT=https://storage.yourdomain.com
S3_REGION=us-east-1
S3_ACCESS_KEY_ID=<S3_APP_ACCESS_KEY>
S3_SECRET_ACCESS_KEY=<S3_APP_SECRET_KEY>
S3_BUCKET=hausverwaltung
S3_FORCE_PATH_STYLE=true
SITE_URL=https://app.yourdomain.com
```

Redeploy Convex after changing env vars.

## 6. Next.js production

Set on your hosting provider:

```
NEXT_PUBLIC_SITE_URL=https://app.yourdomain.com
```

(Plus existing `NEXT_PUBLIC_CONVEX_*` URLs.)

## 7. Verify upload

1. Sign in to the app → **Documents**
2. Upload a file — browser PUT goes to `https://storage.yourdomain.com/...`
3. Convex stores metadata; preview uses presigned GET (7-day TTL, refresh via `documents.actions.refreshPreviewUrl`)

## Troubleshooting

| Issue | Fix |
|---|---|
| CORS error on upload | `APP_ORIGIN` must exactly match browser origin (scheme + host + port). Re-run `docker compose up -d` after editing `.env` |
| Certificate errors | DNS must point to VM before Caddy can issue Let's Encrypt cert |
| 403 on PUT | Check `S3_APP_*` keys match Convex env; bucket name `hausverwaltung` |
| Mixed content | App must be HTTPS if `S3_ENDPOINT` is HTTPS |

## Updating CORS after changing APP_ORIGIN

```bash
docker compose up -d --force-recreate minio-init
```
