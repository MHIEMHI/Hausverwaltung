#!/usr/bin/env bash
set -euo pipefail

# Bootstrap Docker on an Oracle Cloud Always Free Ubuntu VM.
# Run as root or with sudo: curl -fsSL ... | bash   OR   sudo ./setup-vm.sh

if [[ "${EUID:-0}" -ne 0 ]]; then
  echo "Run as root (sudo ./setup-vm.sh)"
  exit 1
fi

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y ca-certificates curl gnupg ufw

# Docker (official)
install -m 0755 -d /etc/apt/keyrings
curl -fsSL https://download.docker.com/linux/ubuntu/gpg -o /etc/apt/keyrings/docker.asc
chmod a+r /etc/apt/keyrings/docker.asc
echo \
  "deb [arch=$(dpkg --print-architecture) signed-by=/etc/apt/keyrings/docker.asc] https://download.docker.com/linux/ubuntu \
  $(. /etc/os-release && echo "${VERSION_CODENAME}") stable" \
  > /etc/apt/sources.list.d/docker.list
apt-get update
apt-get install -y docker-ce docker-ce-cli containerd.io docker-compose-plugin

systemctl enable --now docker

# Firewall: SSH + HTTP(S) for Caddy/MinIO S3 API
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo ""
echo "Docker installed. Next steps:"
echo "  1. Copy deploy/oracle-cloud/ to this VM"
echo "  2. cp .env.example .env && edit secrets + STORAGE_DOMAIN + APP_ORIGIN"
echo "  3. Point DNS A record for STORAGE_DOMAIN to this VM's public IP"
echo "  4. docker compose up -d"
echo "  5. Apply deploy/oracle-cloud/convex-production.env.example to Convex"
