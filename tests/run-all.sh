#!/usr/bin/env bash
# Alle Tests nacheinander, Logs in tests/out/, Zusammenfassung in tests/out/SUMMARY.txt
cd "$(dirname "$0")" || exit 1
mkdir -p out
SUM=out/SUMMARY.txt; : > "$SUM"
LIST="${*:-run-test.js run-test-m2.js run-test-m3.js run-test-pwa.js run-test-m4.js run-test-m5.js run-test-m6.js run-test-v07.js run-test-v08.js run-test-v09.js run-test-v091.js run-test-v10.js run-test-v11.js run-test-v12.js run-test-v13.js run-test-v13s.js run-test-v14.js run-test-v142.js run-test-v143.js run-test-v143ui.js run-test-v151.js run-test-v161.js run-test-v162.js run-test-v163.js run-test-v164.js run-test-v165.js}"
FAIL=0
for t in $LIST; do
  [ -f "$t" ] || continue
  n=${t#run-test-}; n=${n%.js}; [ "$t" = run-test.js ] && n=m1
  s=$(date +%s)
  timeout 300 node "$t" > "out/$n.log" 2>&1; rc=$?
  pkill -f "vt-cdp-" 2>/dev/null; pkill -f "vt-chrome-" 2>/dev/null
  echo "$n rc=$rc $(( $(date +%s)-s ))s" >> "$SUM"; [ $rc -ne 0 ] && FAIL=$((FAIL+1))
done
bash test-install.sh > out/install.log 2>&1; rc=$?; echo "install rc=$rc" >> "$SUM"; [ $rc -ne 0 ] && FAIL=$((FAIL+1))
echo "DONE fail=$FAIL" >> "$SUM"
