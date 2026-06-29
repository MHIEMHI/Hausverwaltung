#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

if [[ ! -f .env ]]; then
  echo "Missing .env — run: cp .env.example .env && edit values"
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env
set +a

echo "=== Convex production env (copy to dashboard) ==="
echo "S3_ENDPOINT=https://${STORAGE_DOMAIN}"
echo "S3_REGION=us-east-1"
echo "S3_ACCESS_KEY_ID=${S3_APP_ACCESS_KEY}"
echo "S3_SECRET_ACCESS_KEY=${S3_APP_SECRET_KEY}"
echo "S3_BUCKET=${S3_BUCKET:-hausverwaltung}"
echo "S3_FORCE_PATH_STYLE=true"
echo "SITE_URL=${APP_ORIGIN}"
echo ""
echo "=== Next.js production (.env on host) ==="
echo "NEXT_PUBLIC_SITE_URL=${APP_ORIGIN}"
echo ""
echo "CORS allows: ${APP_ORIGIN} (+ localhost for dev tunnels)"
