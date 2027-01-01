# IndoorWatt

**Installieren: siehe [INSTALL.md](INSTALL.md)** (Handy: Link → Installieren → Pedale; TV-PC: ein Befehl).

Indoor-Velo-App im Zwift-Stil, Singleplayer mit Bots. Eine einzige App-Datei (index.html), installierbar als App (PWA) auf Handy und PC, läuft offline.

## Fahrt auf dem Fernseher (Cast)

Am Handy während der Fahrt Pause → **Auf TV anzeigen**. Der Fernseher öffnet `https://indoorwatt.jahmann.ch/tv`, gibt den Code ein oder scannt den QR. Die 3D-Ansicht läuft lokal auf dem TV, das Handy bleibt Steuerung und Sensor. Details und die optionale Cast-Registrierung: [docs/CAST.md](docs/CAST.md).

## Installieren als App (Handy & PC)

Link: **https://indoorwatt.jahmann.ch/**

**Handy (Samsung Galaxy, Android-Chrome)**
1. Chrome öffnen und den Link aufrufen.
2. Menü ⋮ → «Zum Startbildschirm hinzufügen» bzw. «App installieren».
3. App vom Startbildschirm starten → «Garmin-Pedale verbinden» tippen (Bluetooth und Standort am Handy einschalten).

**Ubuntu-PC (Chrome am TV)**
1. Chrome öffnen und den Link aufrufen.
2. In der Adressleiste rechts auf das Installieren-Symbol (Bildschirm mit Pfeil) klicken → «Installieren».
3. App starten → «Garmin-Pedale verbinden». Findet Chrome kein Bluetooth: Flag einschalten (siehe «Web Bluetooth unter Linux einschalten»).

Die App läuft danach auch offline. Gibt es eine neue Version, erscheint unten «Neue Version verfügbar – Neu laden» (auf dem Startbildschirm auch als grosser Knopf). Tippen lädt sie; während einer Fahrt wird nicht neu geladen.

## Bedienung per Touch
Alle Knöpfe sind antippbar. Während der Fahrt erscheint auf Touch-Geräten eine Leiste: ⏸ Pause, ＋/− (Intensität im ERG-Modus bzw. Simulator-Watt), ⏱ Runde, 🌦 Wetter, ⛶ Vollbild. Die Anzeige passt sich an Handy quer und hoch an. Tastatur und TV-Fernbedienung funktionieren weiter wie bisher.

## Schnellstart auf Ubuntu
~~~
cd velo-trainer
./serve.sh            # startet http://localhost:8080
google-chrome http://localhost:8080   # oder chromium
~~~
Wichtig: Bluetooth im Browser geht nur über **http://localhost** oder https – nicht per Doppelklick auf die Datei (file://). Darum serve.sh.

## Garmin-Pedale verbinden (dein Setup)
1. Pedale aufwecken (ein paar Kurbelumdrehungen).
2. Startbildschirm → **«🚲 Garmin-Pedale verbinden»** → Pedale in der Liste wählen → Koppeln.
3. Leistung (3-s-Mittel) und Kadenz kommen direkt aus den Pedalen. Pulsgurt optional unter «Sensoren».
4. Die Garmin-Uhr/der Edge darf nicht gleichzeitig per Bluetooth mit den Pedalen verbunden sein (ANT+ am Edge ist ok).

Ohne Smart-Trainer gilt:
- **Ziel-Watt-Training:** Die App zeigt Ziel und Ist gross an (grün = im Bereich ±10 %). Liegt du daneben, erscheint «▲ Mehr Druck» bzw. «▼ Weniger» mit Schalt-Tipp, nach 4 s mit Ton.
- **Freie Fahrt:** Steigungen machen dich virtuell langsamer/schneller, der Widerstand am Bike bleibt deiner.
- Ein Smart-Trainer (FTMS) kann optional verbunden werden – dann steuert die App ERG-Watt bzw. die Steigung.

## Web Bluetooth unter Linux einschalten
- Chrome/Chromium aktuell halten. Bluetooth-Dienst: `sudo systemctl enable --now bluetooth`
- Falls «Kein Web Bluetooth»: chrome://flags → **«Experimental Web Platform features»** aktivieren (bei manchen Versionen zusätzlich **«Use the new permissions backend for Web Bluetooth»**), Chrome neu starten.
- BlueZ ab 5.50 empfohlen (bluetoothctl --version). Das Snap-Chromium braucht evtl. `sudo snap connect chromium:bluetooth-control` – sonst lieber Google Chrome (.deb).
- Funkt der Bluetooth-Empfang schlecht (PC weit weg vom Bike): USB-Bluetooth-Dongle mit Verlängerung nahe ans Bike.

## Auf den Fernseher
**TV-Modus** (Einstellungen → «TV-Modus» oder Link mit ?tv=1): grössere Anzeige, 5 % Rand gegen Overscan (abgeschnittene Bildränder), deutlich sichtbarer Fokus. Alles ist ohne Maus bedienbar: Pfeiltasten/D-Pad, Enter/OK, Zurück (Esc, Backspace, TV-Zurück-Taste). Play/Pause der Fernbedienung pausiert die Fahrt.

**Ubuntu-PC am TV (empfohlen)**
Am einfachsten mit einem Befehl: `install-tv-pc.sh` (siehe INSTALL.md). Von Hand:
1. PC per HDMI an den TV, Bluetooth an, Chrome öffnen.
2. Vollbild: **F** drücken (oder Knopf «Vollbild»). Oder Kiosk-Modus (ohne Leisten, Beenden mit Alt+F4):
   `google-chrome --kiosk --noerrdialogs --disable-session-crashed-bubble "https://indoorwatt.jahmann.ch/?tv=1"`
   (offline/lokal: `./serve.sh` und `http://localhost:8080/?tv=1`; Bluetooth braucht https oder localhost.)
3. Automatisch beim Anmelden starten: Datei `~/.config/autostart/velo-trainer.desktop` anlegen:
   ```
   [Desktop Entry]
   Type=Application
   Name=IndoorWatt
   Exec=google-chrome --kiosk --noerrdialogs --disable-session-crashed-bubble "https://indoorwatt.jahmann.ch/?tv=1"
   ```
4. Bildschirm nicht abschalten lassen (falls der PC sonst sperrt):
   `gsettings set org.gnome.desktop.session idle-delay 0` und `gsettings set org.gnome.desktop.screensaver lock-enabled false`
5. Bedienung mit Funktastatur, USB-/Bluetooth-Fernbedienung (Air-Mouse mit Pfeilen) oder HDMI-CEC, wenn der PC das kann.

**Handy → TV**
- Samsung Galaxy: Schnelleinstellungen → **Smart View** → Samsung-TV bzw. Miracast-TV wählen (Bildschirm spiegeln). Für Chromecast/Google TV: Google-Home-App → Gerät → **Bildschirm übertragen**. Handy quer halten; die Sensoren bleiben mit dem Handy verbunden.
- Spiegeln hat etwas Verzögerung (ca. 0.1–0.3 s) – fürs Training ok, der PC am HDMI ist direkter. Desktop-Chrome kann einen Tab an einen Chromecast streamen (⋮ → Streamen …).
- Presentation API (zweiter Bildschirm mit eigener Ansicht) ist bewusst nicht eingebaut: Android-Chrome unterstützt sie nur eingeschränkt, und sie ist hier nicht testbar. Spiegeln deckt den Zweck ab.

**Bildschirm wach:** Während der Fahrt hält die App den Bildschirm wach (Wake Lock) und holt die Sperre nach einem App-/Tab-Wechsel automatisch zurück. Status in Sensoren → Diagnose.

- Apple TV: kommt als letzter Meilenstein (siehe SPEC.md).

## Ohne Sensoren testen
«Sensoren» → Simulator «Ein»; Watt/Kadenz mit +/−, oder «Auto-Fahrer» folgt dem Workout. Schnell-Link: http://localhost:8080/?sim=1&auto=1

## Was drin ist (M1)
- Routen: **Küstenrunde Seewind** (14 km, wellig, Meer) und **Alpenpass Silberhorn** (20 km, ca. 600 Hm, bis 9 %).
- Modi: Freie Fahrt · Ziel-Watt-Training (Sweet Spot 3×8, VO2max 5×3, Kurz & knackig) · Kadenz-Training (Pyramide, Spin-Ups, Kraftausdauer).
- 0–6 Bots (leicht/mittel/stark), Windschatten (bis −30 % Luftwiderstand), Höhenprofil, Minikarte, Leistungs- und Pulszonen-Farben.
- Zusammenfassung: Ø/Max Watt, NP, TSS, Puls, Kadenz, kJ, Höhenmeter, Zeit im Zielbereich, Platzierung. Verlauf (letzte 50) im Browser gespeichert.
- Einstellungen: Gewicht, Velogewicht, FTP, Max-Puls, Trainer-Schwierigkeit (nur Smart-Trainer), Bots, Töne.

## Neu in M2 (siehe CHANGELOG.md)
- **Eigene Workouts / Import:** Fahrt starten → Ziel-Watt-Training → «✎ Eigene Workouts». Import von .zwo, .erg und .mrc über «📂 Datei importieren». Die Dateiauswahl braucht Maus oder Tastatur.
- **FTP-Test:** Modus «FTP-Test». Gang und Widerstand so wählen, dass du die Ziel-Watt triffst, bis es nicht mehr geht. Danach «FTP übernehmen».
- **FIT-Export:** Verlauf → Fahrt wählen → «⬇ FIT exportieren». Die Datei landet in «Downloads». Dann in Garmin Connect (Importieren → Daten) oder bei Strava (Hochladen → Datei) hochladen.
- **Runden:** Taste L während der Fahrt. Segmente (Sprint/KOM) laufen automatisch mit Bestzeiten.
- **Pedal-Balance** L/R erscheint, sobald die Pedale sie senden.

## Neu in M3
- **5 Routen:** Küste, Alpenpass, Waldrunde Tannengrund, Seeufer Lago Azzurro, Canyon Rossa. Alle haben Segmente.
- **Tageszeit und Wetter:** im Setup wählen. Während der Fahrt: **T** = Tageszeit, **W** = Wetter.
- **Bots** (bis 10, unter Einstellungen) fahren in Gruppen und greifen an. **Ghost** = deine beste Fahrt auf der Route (Einstellungen: Ghost ein/aus).
- **Bestenliste:** Verlauf → «🏆 Bestenliste».
- **Kamera-Neigung in Kurven:** unter Einstellungen. Ruckelt der PC, schaltet die App sie automatisch aus.

## Neu in M4 – Sensoren
- **Erster Test mit den Garmin-Pedalen (Galaxy S25 Edge):** App öffnen → Sensoren → «Verbinden» bei den Pedalen (zuerst kurbeln, damit sie aufwachen) → «🔬 Diagnose». Dort siehst du Watt, Kadenz, Links/Rechts-Balance, Pakete pro Sekunde (Pedale ca. 1–4 /s), die Rohdaten, Batterie (falls die Pedale sie melden), Hersteller/Modell/Firmware und ein Protokoll. «Protokoll kopieren» legt alles in die Zwischenablage – praktisch, falls etwas nicht geht.
- **Geräte merken & automatisch verbinden:** Verbundene Sensoren werden gemerkt. Nach dem Neuladen verbindet die App sie selbst (Chrome-Funktion getDevices; wo vorhanden wartet sie mit watchAdvertisements auf das Funksignal, z. B. bis die Pedale aufwachen). Bricht die Verbindung ab, versucht sie es mehrmals neu und wartet danach auf das Signal. «Trennen» vergisst das Gerät.
  - Falls Chrome das noch nicht kann (Hinweis auf dem Sensoren-Bildschirm): chrome://flags/#enable-web-bluetooth-new-permissions-backend → Enabled → Chrome neu starten. Ohne das Flag: nach dem Neuladen einmal pro Sensor «Verbinden» tippen.
- **Speedsensor (Hinterrad):** eigener Eintrag, liest die Radumdrehungen (CSC). Radumfang in den Einstellungen (Standard 2105 mm = 700x25c). Ohne Powermeter schätzt die App die Leistung aus dem Tempo (abschaltbar, ungenau – die Pedale gehen immer vor).
- **ANT+ USB-Stick (Garmin/Dynastream, WebUSB):** Sensoren → ANT+ USB-Stick → Verbinden. Empfängt Leistung, Kadenz, Balance (Powermeter) und Puls. Bluetooth geht vor, ANT+ ist Ersatz.
  - Ubuntu: einmalig Zugriff erlauben und den Kernel-Treiber vom Stick lösen:

        echo 'SUBSYSTEM=="usb", ATTRS{idVendor}=="0fcf", MODE="0666"' | sudo tee /etc/udev/rules.d/51-ant.rules
        echo 'blacklist usb_serial_simple' | sudo tee /etc/modprobe.d/ant-stick.conf
        sudo udevadm control --reload-rules   # danach Stick neu einstecken

  - Android: Stick mit USB-C-OTG-Adapter, Chrome fragt nach Erlaubnis.
- **Smart-Trainer (optional):** Modus «Steigung (Sim)» mit Trainer-Schwierigkeit oder «Widerstand fix», liest die Fähigkeiten des Trainers aus. In der Diagnose gibt es Testknöpfe (0 %, 5 %, 150 W, Widerstand).
- **Versionsanzeige v0.4 (M4).** Das Update-Banner erscheint nach dem Veröffentlichen von selbst.

## Neu in M5 – Echte Strecken, Erfolge, Trainingspläne

## 🟠 Strava-Direktupload (Community)
Mit eigenem Community-Server kann jedes Mitglied unter **Community → Strava** sein Strava-Konto per OAuth verbinden und Fahrten automatisch als `.fit` hochladen. Einrichtung in 3 Schritten: siehe [INSTALL.md](INSTALL.md).

## Entwickeln
Der App-Code liegt in `src/` (`src/js`, `src/css`, Gerüst in `src/index.html`). `index.html` ist das gebaute Ergebnis und wird nie von Hand geändert:
~~~
node build.js            # baut index.html aus src/
node build.js --check    # prüft, ob index.html aktuell ist
./tests/run-all.sh       # alle Tests (braucht Node ab 22.13, python3, google-chrome)
~~~
Alle Script-Teile landen in einem gemeinsamen `<script>`-Block. Die Reihenfolge der Dateien ist wichtig, weil spätere Teile Funktionen aus früheren erweitern.
