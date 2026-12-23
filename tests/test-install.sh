#!/usr/bin/env bash
# Trockenlauf-Test für install-tv-pc.sh in einem Ordner (falscher HOME, Stubs für Chrome/gsettings/sudo/udevadm)
set -uo pipefail
cd "$(dirname "$0")/.." || exit 1
S="$PWD/install-tv-pc.sh"
T="$(mktemp -d /tmp/vt-install-test.XXXX)"
FAIL=0; N=0
check() { N=$((N+1)); if eval "$2"; then echo "  ok  $1"; else echo "  FEHLER  $1"; FAIL=$((FAIL+1)); fi; }
mkdir -p "$T/stub" "$T/home" "$T/root"
cat > "$T/stub/google-chrome" <<'EOF'
#!/bin/sh
echo "chrome $*" >> "$STUBLOG"
EOF
cat > "$T/stub/sudo" <<'EOF'
#!/bin/sh
echo "sudo $*" >> "$STUBLOG"
EOF
cat > "$T/stub/udevadm" <<'EOF'
#!/bin/sh
echo "udevadm $*" >> "$STUBLOG"
EOF
cat > "$T/stub/gsettings" <<'EOF'
#!/bin/bash
case "$1" in
  list-schemas) printf 'org.gnome.desktop.session\norg.gnome.desktop.screensaver\norg.gnome.settings-daemon.plugins.power\n' ;;
  get) v=$(grep "^$2 $3 " "$GS_DB" | cut -d' ' -f3-); [ -n "$v" ] || exit 1; echo "$v" ;;
  set) echo "gsettings set $2 $3 $4" >> "$STUBLOG"; grep -v "^$2 $3 " "$GS_DB" > "$GS_DB.t"; v="$4"; [ "$3" = idle-delay ] && v="uint32 $4"; echo "$2 $3 $v" >> "$GS_DB.t"; mv "$GS_DB.t" "$GS_DB" ;;
esac
EOF
chmod +x "$T"/stub/*
cat > "$T/gs.db" <<'EOF'
org.gnome.desktop.session idle-delay uint32 300
org.gnome.desktop.screensaver lock-enabled true
org.gnome.desktop.screensaver idle-activation-enabled true
org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'suspend'
org.gnome.settings-daemon.plugins.power idle-dim true
EOF
cp "$T/gs.db" "$T/gs.orig"
export HOME="$T/home" STUBLOG="$T/stub.log" GS_DB="$T/gs.db" PATH="$T/stub:$PATH"
: > "$STUBLOG"
L="$HOME/.local/bin/velo-trainer-tv"; A="$HOME/.config/autostart/velo-trainer-tv.desktop"; M="$HOME/.local/share/applications/velo-trainer-tv.desktop"
U="$T/root/etc/udev/rules.d/51-velo-trainer-ant.rules"; B="$HOME/.config/velo-trainer-tv/gsettings.bak"

echo "1) --dry-run"
out=$(bash "$S" --dry-run --ant --root "$T/root" 2>&1); rc=$?
check "rc 0" "[ $rc = 0 ]"
check "keine Dateien" "[ -z \"\$(find \"$HOME\" \"$T/root\" -type f)\" ]"
check "keine gsettings-Änderung" "cmp -s \"$T/gs.db\" \"$T/gs.orig\""
check "zeigt Aktionen" "grep -q 'dry-run' <<< \"\$out\" && grep -q 'würde schreiben' <<< \"\$out\""

echo "2) Installation ohne --ant: kein sudo"
out=$(bash "$S" 2>&1); rc=$?
check "rc 0" "[ $rc = 0 ]"
check "kein sudo" "! grep -q '^sudo' \"$STUBLOG\""
check "Start-Script ausführbar" "[ -x \"$L\" ]"
check "Kiosk + ?tv=1 + BT-Flag" "grep -q -- '--kiosk' \"$L\" && grep -q 'indoorwatt.jahmann.ch/?tv=1' \"$L\" && grep -q -- '--enable-experimental-web-platform-features' \"$L\""
check "Autostart + Menü" "grep -q \"Exec=$L\" \"$A\" && [ -f \"$M\" ]"
check "Energiesparen aus" "grep -q 'idle-delay uint32 0' \"$GS_DB\" && grep -q 'lock-enabled false' \"$GS_DB\" && grep -q \"sleep-inactive-ac-type 'nothing'\" \"$GS_DB\""
check "Sicherung alter Werte" "grep -q 'idle-delay uint32 300' \"$B\" && grep -q \"'suspend'\" \"$B\""
check "Launcher-Syntax" "bash -n \"$L\""
check "Launcher startet Chrome" "DISPLAY= bash \"$L\" >/dev/null 2>&1; grep -q 'chrome --kiosk.*?tv=1' \"$STUBLOG\""
check "Bluetooth-Hinweis" "grep -q 'Experimental Web Platform features' <<< \"\$out\""
h1=$(cat "$L" "$A" "$M" "$B" | md5sum)

echo "3) nochmals (idempotent) + --ant per Weiterleitung an bash"
: > "$STUBLOG"
out=$(cat "$S" | bash -s -- --ant --root "$T/root" 2>&1); rc=$?
check "rc 0" "[ $rc = 0 ]"
check "Dateien unverändert" "[ \"\$(cat \"$L\" \"$A\" \"$M\" \"$B\" | md5sum)\" = \"$h1\" ]"
check "meldet unverändert" "[ \$(grep -c 'unverändert' <<< \"\$out\") -ge 3 ]"
check "keine gsettings-Schreibvorgänge" "! grep -q 'gsettings set' \"$STUBLOG\""
check "udev-Regel 0fcf:1008/1009" "grep -q '\"1008\"' \"$U\" && grep -q '\"1009\"' \"$U\" && grep -q 'uaccess' \"$U\""
out=$(bash "$S" --ant --root "$T/root" 2>&1)
check "udev idempotent" "grep -q \"unverändert: $U\" <<< \"\$out\""
check "Autostart nur einmal" "[ \$(find \"$HOME/.config/autostart\" -type f | wc -l) = 1 ]"

echo "4) sudo wird angekündigt (ohne --root, sudo-Stub)"
: > "$STUBLOG"
out=$(bash "$S" --ant 2>&1)
check "Ankündigung vor sudo" "grep -q 'Jetzt braucht es sudo' <<< \"\$out\" && grep -q '^sudo install -D -m 644 .* /etc/udev/rules.d/51-velo-trainer-ant.rules' \"$STUBLOG\" && grep -q '^sudo udevadm control --reload-rules' \"$STUBLOG\""

echo "5) --no-autostart"
bash "$S" --no-autostart >/dev/null 2>&1
check "Autostart weg, Menü bleibt" "[ ! -f \"$A\" ] && [ -f \"$M\" ]"
bash "$S" >/dev/null 2>&1

echo "6) --uninstall"
out=$(bash "$S" --uninstall --root "$T/root" 2>&1); rc=$?
check "rc 0" "[ $rc = 0 ]"
check "alles entfernt" "[ -z \"\$(find \"$HOME\" \"$T/root\" -type f)\" ] && [ ! -d \"$HOME/.config/velo-trainer-tv\" ]"
check "Energie-Einstellungen zurück" "diff <(sort \"$T/gs.db\") <(sort \"$T/gs.orig\") >/dev/null"
out=$(bash "$S" --uninstall --root "$T/root" 2>&1); rc=$?
check "zweites --uninstall ok" "[ $rc = 0 ]"

echo "7) kein Browser"
mkdir -p "$T/min"; for c in bash sh cat cmp mktemp mv chmod mkdir dirname rm grep id printf sed rmdir install md5sum find; do p=$(command -v $c) && ln -sf "$p" "$T/min/$c"; done
ln -sf "$T/stub/gsettings" "$T/min/gsettings"
out=$(PATH="$T/min" bash "$S" 2>&1); rc=$?
check "Abbruch mit Hinweis" "[ $rc = 1 ] && grep -q 'Kein Chrome/Chromium' <<< \"\$out\" && grep -q 'google-chrome-stable' <<< \"\$out\""

echo "8) Optionen"
out=$(bash "$S" --quatsch 2>&1); rc=$?; check "unbekannte Option rc 2" "[ $rc = 2 ]"
out=$(bash "$S" --help 2>&1); rc=$?; check "--help" "[ $rc = 0 ] && grep -q -- '--uninstall' <<< \"\$out\""
out=$(bash "$S" --dry-run --url 'http://localhost:8080/?tv=1' 2>&1); export out; check "--url im Trockenlauf" "grep -q 'localhost:8080' <<< \"\$out\""

rm -rf "$T"
echo "$((N-FAIL))/$N ok"
if [ "$FAIL" = 0 ]; then echo "ALLE OK"; else echo "FEHLGESCHLAGEN: $FAIL"; exit 1; fi
