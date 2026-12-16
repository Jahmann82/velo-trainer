#!/usr/bin/env bash
# Velo-Trainer lokal starten (Web Bluetooth braucht http://localhost)
cd "$(dirname "$0")"
PORT=$1
[ -z "$PORT" ] && PORT=8080
echo "Velo-Trainer laeuft: http://localhost:$PORT   (Strg+C beendet)"
exec python3 -m http.server "$PORT" --bind 127.0.0.1
