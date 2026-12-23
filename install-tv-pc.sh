#!/usr/bin/env bash
# IndoorWatt – Ubuntu-PC am TV einrichten (Kiosk-Autostart, Bildschirm bleibt an, optional ANT+-Stick)
#
#   Sicher installieren (REF = geprüfter Release-Tag oder Commit):
#     curl -fsSLO https://raw.githubusercontent.com/Jahmann82/velo-trainer/$REF/install-tv-pc.sh
#     curl -fsSLO https://raw.githubusercontent.com/Jahmann82/velo-trainer/$REF/install-tv-pc.sh.sha256
#     sha256sum -c install-tv-pc.sh.sha256 && bash install-tv-pc.sh [--ant]
#   ./install-tv-pc.sh [Optionen]
#
# Optionen:
#   --ant            zusätzlich udev-Regel für ANT+-USB-Stick (Garmin/Dynastream 0fcf:1008/1009) – braucht sudo
#   --uninstall      alles wieder entfernen und Energie-Einstellungen zurücksetzen
#   --dry-run        nur anzeigen, was passieren würde (ändert nichts)
#   --url URL        andere App-Adresse (Standard: indoorwatt.jahmann.ch, mit ?tv=1)
#   --browser CMD    Browser fest vorgeben (Standard: google-chrome, sonst chromium)
#   --no-autostart   kein Start beim Anmelden (nur Menü-Eintrag «IndoorWatt TV»)
#   --no-power       Bildschirmschoner/Energiesparen nicht ändern
#   --root DIR       Test: alle Systempfade (/etc …) unter DIR (für Trockenlauf im Ordner)
#   -h, --help       diese Hilfe
#
# Ohne sudo: alles liegt im Benutzerordner (~/.local, ~/.config). sudo nur mit --ant (udev), wird vorher angekündigt.
# Mehrfach ausführen ist ok (idempotent).
set -euo pipefail

APP_URL_DEFAULT="https://indoorwatt.jahmann.ch/?tv=1"
NAME="velo-trainer-tv"
URL="$APP_URL_DEFAULT"
BROWSER=""
ANT=0; UNINSTALL=0; DRY=0; AUTOSTART=1; POWER=1; ROOT=""

usage() {
  cat <<'EOF'
IndoorWatt – Ubuntu-PC am TV einrichten
  install-tv-pc.sh [--ant] [--uninstall] [--dry-run] [--url URL] [--browser CMD]
                   [--no-autostart] [--no-power] [--root DIR]
  --ant          udev-Regel für ANT+-USB-Stick (braucht sudo, wird angekündigt)
  --uninstall    alles entfernen, Energie-Einstellungen zurücksetzen
  --dry-run      nur anzeigen, nichts ändern
Sicher: herunterladen, sha256sum -c install-tv-pc.sh.sha256, dann: bash install-tv-pc.sh --ant (siehe INSTALL.md)
EOF
}

while [ $# -gt 0 ]; do
  case "$1" in
    --ant) ANT=1 ;;
    --uninstall) UNINSTALL=1 ;;
    --dry-run|-n) DRY=1 ;;
    --url) URL="${2:?--url braucht eine Adresse}"; shift ;;
    --browser) BROWSER="${2:?--browser braucht einen Befehl}"; shift ;;
    --no-autostart) AUTOSTART=0 ;;
    --no-power) POWER=0 ;;
    --root) ROOT="${2:?--root braucht einen Ordner}"; shift ;;
    -h|--help) usage; exit 0 ;;
    *) echo "Unbekannte Option: $1 (Hilfe: --help)" >&2; exit 2 ;;
  esac
  shift
done

if [ "$(id -u)" = "0" ] && [ -z "$ROOT" ]; then
  echo "Bitte NICHT mit sudo starten – das Script fragt selbst nach sudo, nur falls nötig (--ant)." >&2; exit 1
fi

BIN="$HOME/.local/bin"
APPS="$HOME/.local/share/applications"
AUTO="$HOME/.config/autostart"
STATE="$HOME/.config/$NAME"
LAUNCHER="$BIN/$NAME"
DESK_APP="$APPS/$NAME.desktop"
DESK_AUTO="$AUTO/$NAME.desktop"
GS_BAK="$STATE/gsettings.bak"
UDEV="$ROOT/etc/udev/rules.d/51-velo-trainer-ant.rules"

say()  { printf '%s\n' "$*"; }
ok()   { printf '  ✔ %s\n' "$*"; }
skip() { printf '  · %s\n' "$*"; }
run()  { if [ "$DRY" = 1 ]; then printf '  [dry-run] %s\n' "$*"; else "$@"; fi; }

# Datei nur schreiben, wenn sich der Inhalt ändert (idempotent)
put() { # put DATEI MODUS  (Inhalt von stdin)
  local f="$1" mode="$2" tmp
  tmp="$(mktemp)"; cat > "$tmp"
  if [ -f "$f" ] && cmp -s "$tmp" "$f"; then rm -f "$tmp"; skip "unverändert: $f"; return 0; fi
  if [ "$DRY" = 1 ]; then rm -f "$tmp"; printf '  [dry-run] würde schreiben: %s\n' "$f"; return 0; fi
  mkdir -p "$(dirname "$f")"; mv "$tmp" "$f"; chmod "$mode" "$f"; ok "geschrieben: $f"
}
del() { if [ -e "$1" ]; then run rm -f "$1"; ok "entfernt: $1"; else skip "nicht vorhanden: $1"; fi; }

need_sudo() { # need_sudo GRUND BEFEHL...
  local why="$1"; shift
  if [ -n "$ROOT" ] || [ "$DRY" = 1 ]; then run "$@"; return; fi
  say ""; say "⚠ Jetzt braucht es sudo (Administrator-Passwort) – nur für: $why"
  sudo "$@"
}

gs_ok() { command -v gsettings >/dev/null 2>&1 && gsettings list-schemas 2>/dev/null | grep -q '^org.gnome.desktop.session$'; }
GS_KEYS=(
  "org.gnome.desktop.session idle-delay uint32 0"
  "org.gnome.desktop.screensaver lock-enabled false"
  "org.gnome.desktop.screensaver idle-activation-enabled false"
  "org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'nothing'"
  "org.gnome.settings-daemon.plugins.power idle-dim false"
)

find_browser() {
  if [ -n "$BROWSER" ]; then
    command -v "$BROWSER" >/dev/null 2>&1 || { echo "Browser nicht gefunden: $BROWSER" >&2; exit 1; }
    return
  fi
  local b
  for b in google-chrome google-chrome-stable chromium chromium-browser; do
    if command -v "$b" >/dev/null 2>&1; then BROWSER="$b"; return; fi
  done
  say "✖ Kein Chrome/Chromium gefunden. Empfohlen: Google Chrome (.deb):"
  say "   wget https://dl.google.com/linux/direct/google-chrome-stable_current_amd64.deb"
  say "   sudo apt install ./google-chrome-stable_current_amd64.deb"
  say "  Danach dieses Script nochmals starten."
  exit 1
}

uninstall() {
  say "IndoorWatt TV entfernen …"
  del "$DESK_AUTO"; del "$DESK_APP"; del "$LAUNCHER"
  if [ -f "$GS_BAK" ]; then
    if gs_ok; then
      local schema key val
      while read -r schema key val; do
        [ -n "$schema" ] || continue
        val="${val#uint32 }"
        run gsettings set "$schema" "$key" "$val" && ok "zurückgesetzt: $key = $val"
      done < "$GS_BAK"
    else skip "gsettings nicht verfügbar – Energie-Einstellungen nicht zurückgesetzt"; fi
    del "$GS_BAK"
  fi
  if [ -d "$STATE" ] && [ "$DRY" = 0 ]; then rmdir "$STATE" 2>/dev/null || true; fi
  if [ -f "$UDEV" ]; then
    need_sudo "ANT+-udev-Regel entfernen" rm -f "$UDEV"
    if [ -z "$ROOT" ]; then need_sudo "udev neu laden" udevadm control --reload-rules || true; fi
    ok "entfernt: $UDEV"
  fi
  say "Fertig. Deine Fahrten und Einstellungen in der App bleiben im Browser erhalten."
}

install_launcher() {
  # Kiosk mit dem normalen Chrome-Profil: Fahrten, Pedale und Einstellungen sind dieselben wie im normalen Chrome.
  put "$LAUNCHER" 755 <<EOF
#!/usr/bin/env bash
# IndoorWatt TV-Start (von install-tv-pc.sh erzeugt; entfernen: install-tv-pc.sh --uninstall)
URL="\${1:-$URL}"
# Bildschirm nicht abschalten (X11; unter GNOME regeln das die gsettings)
if [ -n "\${DISPLAY:-}" ] && command -v xset >/dev/null 2>&1; then xset s off s noblank -dpms 2>/dev/null || true; fi
# kurz aufs Netz warten (max. 20 s); offline startet die App aus dem Cache
for _ in \$(seq 1 20); do getent hosts indoorwatt.jahmann.ch >/dev/null 2>&1 && break; sleep 1; done
exec "$BROWSER" --kiosk --noerrdialogs --disable-session-crashed-bubble --disable-infobars \\
  --check-for-update-interval=31536000 --autoplay-policy=no-user-gesture-required \\
  --enable-experimental-web-platform-features "\$URL"
EOF
  local desk
  desk="[Desktop Entry]
Type=Application
Name=IndoorWatt TV
Comment=IndoorWatt im Vollbild für den Fernseher (Beenden: Alt+F4)
Exec=$LAUNCHER
Icon=$BROWSER
Terminal=false
Categories=Game;Sports;
X-GNOME-Autostart-enabled=true
X-GNOME-Autostart-Delay=5"
  printf '%s\n' "$desk" | put "$DESK_APP" 644
  if [ "$AUTOSTART" = 1 ]; then printf '%s\n' "$desk" | put "$DESK_AUTO" 644
  else del "$DESK_AUTO"; fi
}

install_power() {
  if [ "$POWER" = 0 ]; then skip "Energiesparen: nicht geändert (--no-power)"; return; fi
  if ! gs_ok; then skip "kein GNOME-gsettings – Bildschirmschoner bitte in den Systemeinstellungen ausschalten (das Start-Script macht xset s off -dpms)"; return; fi
  local line schema key val cur
  if [ ! -f "$GS_BAK" ]; then
    local bak=""
    for line in "${GS_KEYS[@]}"; do
      read -r schema key _ <<< "$line"
      cur="$(gsettings get "$schema" "$key" 2>/dev/null)" || continue
      bak+="$schema $key $cur"$'\n'
    done
    printf '%s' "$bak" | put "$GS_BAK" 644
  else skip "Sicherung der alten Energie-Einstellungen existiert schon"; fi
  for line in "${GS_KEYS[@]}"; do
    read -r schema key val <<< "$line"
    val="${val#uint32 }"
    cur="$(gsettings get "$schema" "$key" 2>/dev/null)" || { skip "nicht vorhanden: $schema $key"; continue; }
    cur="${cur#uint32 }"
    if [ "$cur" = "$val" ]; then skip "schon gesetzt: $key = $val"; else run gsettings set "$schema" "$key" "$val"; ok "gesetzt: $key = $val"; fi
  done
}

install_ant() {
  local rule tmp
  rule='# IndoorWatt: ANT+-USB-Stick (Garmin/Dynastream) für Chrome/WebUSB freigeben
SUBSYSTEM=="usb", ATTRS{idVendor}=="0fcf", ATTRS{idProduct}=="1008", MODE="0666", TAG+="uaccess"
SUBSYSTEM=="usb", ATTRS{idVendor}=="0fcf", ATTRS{idProduct}=="1009", MODE="0666", TAG+="uaccess"
# Linux-Seriell-Treiber vom Stick lösen, damit der Browser ihn öffnen kann
ACTION=="bind", SUBSYSTEM=="usb", DRIVER=="usb_serial_simple", ATTRS{idVendor}=="0fcf", RUN+="/bin/sh -c '"'"'echo -n %k > /sys/bus/usb/drivers/usb_serial_simple/unbind'"'"'"'
  if [ -f "$UDEV" ] && [ "$(cat "$UDEV")" = "$rule" ]; then skip "unverändert: $UDEV"; return; fi
  tmp="$(mktemp)"; printf '%s\n' "$rule" > "$tmp"
  need_sudo "ANT+-udev-Regel nach $UDEV schreiben" install -D -m 644 "$tmp" "$UDEV"
  rm -f "$tmp"
  if [ -z "$ROOT" ]; then
    need_sudo "udev neu laden" udevadm control --reload-rules || true
    need_sudo "angeschlossene Sticks neu erkennen" udevadm trigger --subsystem-match=usb || true
  fi
  ok "ANT+-Regel: $UDEV (Stick einmal aus- und wieder einstecken)"
}

[ "$DRY" = 1 ] && say "Trockenlauf (--dry-run): es wird nichts geändert."
if [ -n "$ROOT" ]; then say "Testmodus: Systempfade unter $ROOT"; fi

if [ "$UNINSTALL" = 1 ]; then uninstall; exit 0; fi

say "IndoorWatt am TV-PC einrichten …"
find_browser
ok "Browser: $BROWSER"
say "Start-Script und Menü-Eintrag:"; install_launcher
say "Bildschirm bleibt an:"; install_power
if [ "$ANT" = 1 ]; then say "ANT+-USB-Stick:"; install_ant; else skip "ANT+-Stick: übersprungen (mit --ant einrichten)"; fi
case ":$PATH:" in *":$BIN:"*) ;; *) skip "Hinweis: $BIN ist nicht im PATH – egal, der Autostart nutzt den vollen Pfad." ;; esac
AUTO_TXT="beim nächsten Anmelden automatisch"; [ "$AUTOSTART" = 1 ] || AUTO_TXT="Autostart ausgeschaltet – Menü «IndoorWatt TV»"

cat <<EOF

Fertig ✔
• Start: $AUTO_TXT, oder jetzt: $LAUNCHER
• Beenden: Alt+F4 · Adresse: $URL
• Bluetooth: Dienst an? sudo systemctl enable --now bluetooth
  Das Start-Script setzt das Chrome-Flag «Experimental Web Platform features» für Web Bluetooth.
  Klappt Bluetooth trotzdem nicht: chrome://flags → «Experimental Web Platform features» aktivieren, Chrome neu starten.
  Snap-Chromium: sudo snap connect chromium:bluetooth-control (besser Google Chrome .deb).
• Läuft Chrome schon, öffnet sich nur ein normales Fenster – dann Chrome ganz schliessen und neu starten.
• Entfernen: install-tv-pc.sh --uninstall
EOF
