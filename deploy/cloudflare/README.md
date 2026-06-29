# Cloudflare R2 (recommended production storage)

Fastest path compatible with this app: native S3 API, presigned PUT/GET, 10 GB/month free, no VPS maintenance.

## Setup

1. Cloudflare dashboard → **R2** → create bucket `hausverwaltung`.
2. **Manage R2 API tokens** → create token with Object Read & Write on that bucket.
3. Note your **account ID** for the endpoint: `https://<account_id>.r2.cloudflarestorage.com`

## CORS (required for browser uploads)

Dashboard → bucket → **Settings** → **CORS policy**, or upload `r2-cors.json` after replacing `https://your-production-domain.com` with your `SITE_URL`.

Allowed methods: `GET`, `PUT`, `HEAD`. Allowed headers: `*`.

## Convex env (production)

```
S3_ENDPOINT=https://<account_id>.r2.cloudflarestorage.com
S3_REGION=auto
S3_ACCESS_KEY_ID=<token access key id>
S3_SECRET_ACCESS_KEY=<token secret>
S3_BUCKET=hausverwaltung
S3_FORCE_PATH_STYLE=false
SITE_URL=https://your-production-domain.com
```

Local development continues to use MinIO (`docker compose up -d` at repo root) with the defaults in `.env.local`.

## Optional CDN

R2 public buckets can use a custom domain with Cloudflare CDN for cacheable assets. Presigned URLs in this app point at the R2 S3 endpoint directly; keep using `refreshPreviewUrl` when links expire after 7 days.
