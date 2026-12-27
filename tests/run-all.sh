#!/usr/bin/env bash
# Alle Tests nacheinander. Logs in tests/out/, Zusammenfassung in tests/out/SUMMARY.txt, Exit 1 bei Fehlern.
#   ./run-all.sh                      alles
#   ./run-all.sh run-test-v12.js …    nur diese (CI-Shards)
#   ./run-all.sh … install            zusätzlich Installer-Smoke
# Braucht: node >= 22.13, python3, google-chrome, opencv (cv2) für QR-Tests (v09/v13)
cd "$(dirname "$0")" || exit 1
mkdir -p out shots
SUM=out/SUMMARY.txt; : > "$SUM"
node ../build.js --check || exit 1
if ! python3 -c 'import cv2' 2>/dev/null; then
  echo "FEHLER: Python-Modul cv2 fehlt (QR-Tests). Install: pip3 install --user opencv-python-headless" >&2
  exit 1
fi
if [ $# -gt 0 ]; then LIST="$*"; else LIST="run-test.js $(ls run-test-*.js | sort -V) install"; fi
# Eigener Webserver, falls auf 8765 noch keiner läuft
SRV=
if ! curl -sfo /dev/null http://localhost:8765/index.html; then
  python3 -m http.server 8765 --bind 127.0.0.1 --directory .. >/dev/null 2>&1 & SRV=$!
  trap 'kill $SRV 2>/dev/null' EXIT; sleep 1
fi
FAIL=0
run() { # name befehl…
  local n=$1 s rc; shift; s=$(date +%s)
  # m6 (SwiftShader) misst FPS über rAF; Timeout bleibt gross für langsame Runner.
  timeout "${TEST_TIMEOUT:-1800}" "$@" > "out/$n.log" 2>&1; rc=$?
  if [ $rc -eq 124 ]; then echo "TIMEOUT nach ${TEST_TIMEOUT:-1800}s" | tee -a "out/$n.log"; fi
  pkill -f "vt-cdp-" 2>/dev/null; pkill -f "vt-chrome-" 2>/dev/null
  echo "$n rc=$rc $(( $(date +%s)-s ))s" | tee -a "$SUM"; [ $rc -ne 0 ] && FAIL=$((FAIL+1))
}
for t in $LIST; do
  if [ "$t" = install ] || [ "$t" = test-install.sh ]; then
    if [ "$(id -u)" -eq 0 ]; then
      echo "install skipped (root)" | tee -a "$SUM"
    else
      run install bash test-install.sh
    fi
    continue
  fi
  n=${t#run-test-}; n=${n%.js}; [ "$t" = run-test.js ] && n=m1
  run "$n" node "$t"
done
echo "DONE fail=$FAIL" | tee -a "$SUM"
[ "$FAIL" -eq 0 ]
