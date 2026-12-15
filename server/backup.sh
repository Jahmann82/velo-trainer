#!/usr/bin/env bash
# Sicherung der Community-Datenbank aus dem laufenden Docker-Container
#   ./server/backup.sh [zielordner]
set -euo pipefail
cd "$(dirname "$0")/.."
OUT="${1:-./backup}"
mkdir -p "$OUT"
F="community-$(date +%Y%m%d-%H%M%S).db"
docker compose exec -T community node /app/server/server.js backup "/data/$F"
docker compose cp "community:/data/$F" "$OUT/$F"
docker compose exec -T community rm -f "/data/$F"
echo "Backup: $OUT/$F"
