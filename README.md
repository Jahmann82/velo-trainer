# IndoorWatt (v0.14)

**Installieren: siehe [INSTALL.md](INSTALL.md)** (Handy: Link → Installieren → Pedale; TV-PC: ein Befehl).

Indoor-Velo-App im Zwift-Stil, Singleplayer mit Bots. Eine einzige App-Datei (index.html), installierbar als App (PWA) auf Handy und PC, läuft offline.

## Installieren als App (Handy & PC)

Link: **https://jahmann82.github.io/velo-trainer/**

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
   `google-chrome --kiosk --noerrdialogs --disable-session-crashed-bubble "https://jahmann82.github.io/velo-trainer/?tv=1"`
   (offline/lokal: `./serve.sh` und `http://localhost:8080/?tv=1`; Bluetooth braucht https oder localhost.)
3. Automatisch beim Anmelden starten: Datei `~/.config/autostart/velo-trainer.desktop` anlegen:
   ```
   [Desktop Entry]
   Type=Application
   Name=IndoorWatt
   Exec=google-chrome --kiosk --noerrdialogs --disable-session-crashed-bubble "https://jahmann82.github.io/velo-trainer/?tv=1"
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
- **GPX-Import:** Fahrt starten → Route → «📂 GPX-Datei laden» (Export aus Komoot, Strava, Garmin Connect …). Die App glättet das Höhenprofil (Ausreisser-Filter plus gleitender Mittelwert über ca. 120 m), berechnet Steigung, Distanz und Höhenmeter, glättet zu scharfe Kurven für die Grafik und speichert die Route in der Routenliste (bis 200 km). Bots, Ghost, Bestenliste, Windschatten und Wetter laufen wie gewohnt. Automatisch angelegt werden ein Anstieg (KOM, der grösste Aufstieg) und ein Zielsprint (die letzten 500 m).
  - **A→B-Strecken** enden im Ziel: Hinweise «Noch 5 km / 1 km / 200 m», dann «🏁 Ziel erreicht!» und die Zusammenfassung. Liegen Start und Ende weniger als 150 m auseinander, gilt die Route als Rundkurs (endlos in Runden).
  - Eigene Importe lassen sich im Setup wieder löschen (zweimal tippen).
- **Zwei echte Schweizer Strecken eingebaut:**
  - **Gotthardpass (Andermatt – Airolo):** 26 km, ca. 680 Hm, bis 11 %, Passhöhe 2107 m
  - **Brienzersee & Thunersee (Meiringen – Spiez):** 47 km, ca. 510 Hm, flach mit Rampen
  - Quelle der Strecke: Veloland Schweiz, ASTRA/SchweizMobil (opendata.swiss, «Open use. Must provide the source»). Höhen: © swisstopo (Höhenmodell über den Profil-Dienst von geo.admin.ch). Die GPX-Dateien liegen auch im Ordner routes/.
- **Erfolge (🏅 auf dem Startbildschirm):** 24 Abzeichen, z. B. 100/500/1000 km, 1000 Hm, Everest (8848 Hm), Bergziege (500 Hm in einer Fahrt), Segment-Bestzeiten, Workouts, FTP-Test, Serien (3 bzw. 7 Tage, 3 Wochen mit je 2+ Fahrten), echte Strecke, Gotthard bezwungen, Nacht-/Regenfahrt, Sieger gegen Bots, Plan-Woche und Plan geschafft. Neue Abzeichen erscheinen nach der Fahrt kurz oben rechts und in der Zusammenfassung. Die Übersicht zeigt den Fortschritt zu jedem Abzeichen. Fahrten vor v0.5 werden mitgezählt.
- **Trainingspläne (🗓):** FTP-Aufbau 6 Wochen (3× pro Woche, FTP-Test am Anfang und Ende), Grundlage 4 Wochen (3×), Wiedereinstieg 3 Wochen (2×).
  - Kalender mit Wochentagen: ✓ erledigt, rot verpasst, orange umrandet heute. Pro Woche siehst du km, Stunden und TSS aus dem Verlauf.
  - Die nächste Einheit startest du mit einem Tipp, auch direkt auf dem Startbildschirm («🗓 Heute: …»). Gefahren wird auf der im Setup gewählten Route, also auch auf dem Gotthard.
  - Eine Einheit zählt als erledigt, wenn du mindestens 80 % des Workouts gefahren bist (FTP-Test: mindestens 10 min). Verpasste Einheiten kannst du nachholen.
- **ANT+-Netzwerkschlüssel:** ist nicht im Code enthalten (ANT_NETWORK_KEY = null). Wer einen ANT+-USB-Stick nutzt, trägt ihn unter Sensoren → Diagnose ein; er wird nur lokal auf dem Gerät gespeichert. Den Schlüssel bekommt man als ANT+-Mitglied bzw. ANT+-Lizenznehmer von Garmin/Dynastream (ANT+ Adopter / ANT+ Alliance). Für die Garmin-Pedale per Bluetooth ist er nicht nötig.
- Versionsanzeige v0.5 (M5), Cache 0.5.0.

## Neu in M6 – 3D-Ansicht & TV
- **3D-Ansicht** (Einstellungen → Ansicht, oder während der Fahrt **V** bzw. Knopf 🧊): eigene WebGL-Grafik ohne Bibliothek, komplett offline. Strasse als Band mit echtem Höhenprofil und Kurven (bei GPX die echte Form inkl. Spitzkehren), Gelände je Strecke (Alpen, Hügel, Wüste, Meer/See mit Wasser), Berge am Horizont, Himmel und Nebel je Tageszeit/Wetter, Regen, Sterne. Bots und Ghost als Fahrer-Figuren mit tretenden Beinen und Namen. Kamera: Verfolger oder «hoch hinten» (Taste **C**).
- **Qualität** Auto/Niedrig/Hoch: Auto misst die Bildrate und senkt bei Ruckeln Auflösung, Sichtweite und Deko (Bäume/Häuser) stufenweise ab und hebt sie wieder an. fps-Anzeige in der Diagnose.
- **2D bleibt Standard.** Ohne WebGL oder bei einem Grafikfehler schaltet die App automatisch auf 2D zurück.
- **TV-Modus** mit Overscan-Rand, grosser Schrift und vollständiger D-Pad-Bedienung (siehe «Auf den Fernseher»).
- **Wake Lock** komplett: wird nach Tab-/App-Wechsel automatisch neu geholt und beim Fahrtende freigegeben.

## Neu in v0.7 – Härtung vor dem ersten echten Test
- **Erste Fahrt** (Assistent, erscheint beim allerersten Start; später über Start → «🧭 Erste Fahrt» oder Einstellungen): 1 Browser-Check (Chrome, https, Web Bluetooth, Bluetooth an, WebGL, Wake Lock), 2 Pedale verbinden mit Live-Watt, 3 Gewicht und FTP (mit Schätzung 2.5 W/kg), 4 Probefahrt 10 min auf der flachen Küstenrunde. Jeder Schritt überspringbar, Zurück-Taste geht einen Schritt zurück.
- **Daten sichern:** Einstellungen → Daten → «Alle Daten exportieren» speichert eine JSON-Datei (Verlauf mit Sekundendaten, eigene Routen/GPX, Pläne, Erfolge, Bestzeiten, Ghosts, Einstellungen). «Daten importieren» liest sie wieder ein; der Verlauf wird zusammengeführt (keine Doppelten). Speicheranzeige mit Warnung ab 80 %, Erinnerung auf dem Startbildschirm, wenn länger nicht gesichert.
- **Kein Datenverlust:** Updates tauschen nur den Offline-Cache, nie die gespeicherten Daten (getestet). Wird der Speicher voll, löscht die App zuerst die Sekundendaten (Diagramme) der ältesten Fahrten, nie den Verlauf selbst, und warnt. Der Browser wird gebeten, die Daten dauerhaft zu behalten.
- **Sensor-Abbruch:** Kommt von den Pedalen ein paar Sekunden nichts mehr, warnt die App; nach rund 7 Sekunden pausiert sie automatisch (keine Nullen im Workout) und fährt von selbst weiter, sobald wieder Daten kommen. Wer selbst «Weiter» drückt, fährt ohne Pause weiter.
- **Hintergrund:** War die App kurz im Hintergrund (bis 2 min), wird die Zeit nachgerechnet statt verloren; länger → automatische Pause.
- **Sicherheitsabfrage** (2× drücken) für «Verlauf löschen», «Fahrt löschen» und «Verwerfen» einer Fahrt über 1 Minute – wichtig mit Fernbedienung.
- **2D schneller:** Strasse wird pro Farbe gesammelt gezeichnet statt Segment für Segment mit Clipping, Himmel/Berge/Wolken kommen aus einem Zwischenspeicher. Auto-Qualität gilt jetzt auch für 2D (Auflösung 100/80/65/50 %), Einstellung «Grafik-Qualität (2D und 3D)».

## Neu in v0.8 – Statistik, Audio, FTP-Vorschlag
- **📊 Statistik** (Startseite): Power-Kurve (beste 5 s / 1 / 5 / 20 / 60 min, gesamt und letzte 6 Wochen), FTP-Verlauf (Punkte nach Quelle: Rampentest, 20-min, manuell), Trainingslast der letzten 90 Tage mit Fitness (CTL, 42 Tage), Ermüdung (ATL, 7 Tage) und Form (TSB = CTL − ATL von gestern) aus dem TSS, Wochensummen (12 Wochen, TSS und Stunden), Pulszonen-Verteilung. Eigene Canvas-Grafiken; am TV alles auf einem Bildschirm (3 Spalten), am Handy hochkant untereinander.
- **Audio** (WebAudio, dezent): 3-2-1-Countdown vor jedem Intervallwechsel, Ton bei Ziel-Watt zu tief/hoch (mit Hysterese: an ab 12 % / 12 W Abweichung, aus erst unter 5 % / 6 W – kein Pendeln), Töne bei Segment-Start, Bestzeit und Abzeichen. Optional Sprachansage auf Deutsch («Intervall, 250 Watt, 3 Minuten», «Noch 30 Sekunden, dann 250 Watt»). Einstellungen: Töne, Lautstärke (0 = stumm), Ton bei Ziel-Watt, Sprachansagen.
- **Auto-FTP-Vorschlag**: Nach einer Fahrt mit mindestens 20 min Leistung wird beste 20 min × 95 % angeboten, wenn das mindestens 3 % über deiner FTP liegt (Rampentest wie bisher: bestes 1-min × 75 %). Nie automatisch – nur per Knopf. «Nein danke» merkt sich den Wert und fragt erst bei einem höheren wieder. Auch auf der Statistikseite (Basis letzte 6 Wochen).
- Verlauf speichert jetzt bis 500 Fahrten (vorher 50), damit Fitness- und FTP-Verlauf über Monate stimmen; Sekundendaten weiter für die letzten 15.

## Neu in v0.9 – Installation ganz einfach
- **INSTALL.md**: Kurzanleitung Handy, TV-PC, Updates.
- **install-tv-pc.sh** (TV-PC, ein Befehl): sicher per Download + SHA256-Prüfung statt ungeprüftem Direktruf per curl (siehe INSTALL.md: Datei von gepinntem Tag/Commit laden, `sha256sum -c install-tv-pc.sh.sha256`, dann `bash install-tv-pc.sh`). Richtet Kiosk-Autostart mit ?tv=1 ein (Chrome, sonst Chromium, normales Profil = dieselben Fahrten), Menü-Eintrag, Bildschirmschoner/Sperre/Energiesparen aus (GNOME, alte Werte gesichert; sonst xset im Start-Script), Chrome-Flag für Web Bluetooth. «--ant»: udev-Regel für ANT+-Stick 0fcf:1008/1009 (einzige Stelle mit sudo, wird angekündigt). «--dry-run», «--uninstall», «--no-autostart», «--no-power», «--url». Mehrfach ausführen ist ok.
- **📱 Aufs Handy** (Startseite): QR-Code der App-Adresse, offline erzeugt (eigener QR-Generator in index.html), mit 3 Schritten fürs Handy.
- **⬇ App installieren**: Knopf erscheint auf der Startseite, sobald Chrome die Installation anbietet (beforeinstallprompt), und steht immer unter «Aufs Handy»; ohne Angebot kommt der passende Hinweis (Android-Chrome-Menü, PC-Adressleiste, iPhone).

## Neu in v0.10–v0.11 – Grafik-Details
Gelände mit Hügeln und Licht, Strasse mit Randlinien, Himmel mit Sonne, Wolken und Dunst, Bergkulisse mit Schneegrenze, Bäume, Büsche, Felsen und Zäune per Instancing, Schattenflecken, Fahrer mit drehender Kurbel. Nach einem WebGL-Kontextverlust (Standby) baut sich die 3D-Ansicht selbst wieder auf.

## Neu in v0.12–v0.14 – Mini-Community (optional)
Für höchstens 5 Personen: Fahrten der anderen sehen (Feed, Wochen- und Monatsrangliste mit Distanz, Zeit, Höhenmetern, Watt). Kein Live-Fahren.
- **Beitreten:** Einladungs-QR mit dem Handy scannen, Namen eingeben, fertig. Kein Passwort.
- **TV/PC anmelden:** Am TV Community → «QR-Code zum Anmelden zeigen», mit dem angemeldeten Handy scannen und bestätigen.
- **Fahrten** werden nach dem Speichern automatisch hochgeladen (ohne Duplikate).
- Braucht einen eigenen kleinen Server (Ordner server/, Docker Compose). Ohne Server-Adresse läuft die App wie bisher offline. Anleitung und Hosting-Empfehlung: [server/README.md](server/README.md). Spätere Ideen: [ROADMAP.md](ROADMAP.md).

## Tests (für die Box)
`tests/run-all.sh` startet alle Tests nacheinander (headless Chrome, lokaler Server auf Port 8765), Ergebnis in `tests/out/SUMMARY.txt`. `deploy.sh` bricht ab, wenn der ANT+-Schlüssel, eine Datenbank, eine .env oder das Admin-Token im Build landen würde.

## Neue Version veröffentlichen (für die Box)
- **Nur bauen, ohne GitHub-Login:** ./deploy.sh --build-only → erzeugt pages-repo/ und velo-trainer-pages.zip. Diese Dateien in die Wurzel des main-Branches von jahmann82/velo-trainer hochladen (z. B. im Browser «Add file → Upload files»).
- **Direkt veröffentlichen:** einmalig gh auth login (Konto jahmann82), danach ./deploy.sh – legt das Repo bei Bedarf an, pusht und schaltet Pages ein.
Jeder Build bekommt eine neue Build-Nummer im Service Worker, damit Handy und PC das Update-Banner zeigen.

## Grenzen
- Bluetooth und ANT+ sind nur mit simulierten Geräten getestet (die Build-Box hat keinen Funk) – erster echter Test mit deinen Pedalen steht aus; dafür ist die Diagnose da.
- Auto-Verbinden braucht Chrome mit getDevices (je nach Version hinter einem Flag). Widerstands-Modus am Smart-Trainer: Skala je nach Hersteller unterschiedlich.
- 2D-Grafik ist Pseudo-3D (bei GPX werden Spitzkehren abgeflacht); die 3D-Ansicht zeigt die echte Form. 3D-Bildraten sind nur mit Software-Rendering (Headless-Chrome) gemessen – auf echter Grafik (PC, S25) deutlich höher; ein Test auf deinem TV-PC steht aus. 3D-Gelände neben der Strasse ist schematisch (kein echtes Geländemodell). Höhen aus Geländemodell bzw. GPX – in Tunneln oder auf Brücken können kurze Rampen ungenau sein. Der FIT-Export ist mit einem unabhängigen Decoder (fitdecode, CRC) geprüft, aber noch nicht mit einem echten Upload zu Garmin Connect oder Strava.
- Sekundendaten nur für die letzten 15 Fahrten (bei vollem Speicher weniger). Wird der Browser-Speicher gelöscht (z. B. «Browserdaten löschen»), ist alles weg, was nicht exportiert wurde – darum ab und zu «Alle Daten exportieren».

## Dateien
- index.html – die App · SPEC.md – Plan/Meilensteine · serve.sh – lokaler Server · tests/run-test.js und tests/run-test-m2.js – Headless-Tests (Chrome + Node) · tests/check_fit.py – FIT-Prüfung · CHANGELOG.md · manifest.json, sw.js, icons/ – App-Installation und Offline-Cache · deploy.sh – Veröffentlichen auf GitHub Pages · tests/run-test-m3.js, tests/run-test-pwa.js, tests/run-test-m4.js (+ tests/bt-mock.js) – M3-, App/Touch- und Sensor-Tests · tests/run-test-m5.js – GPX/Erfolge/Plan-Test · tests/run-test-m6.js – 3D/TV/Wake-Lock-Test · tests/run-test-v07.js – Härtungstest (Speicher voll, Export/Import, Update, Assistent, Sensor-Abbruch …) · tests/run-test-v08.js – Statistik/Audio/FTP-Vorschlag-Test · tests/run-test-v09.js – QR/Installieren-Test · tests/test-install.sh – Trockenlauf-Test für install-tv-pc.sh · INSTALL.md, install-tv-pc.sh – Installation · tests/perf-2d.js – 2D-Leistungsmessung · routes/ – echte Strecken als GPX · routes-src/ – Rohdaten und Erzeugung · pages-repo/, velo-trainer-pages.zip – gebaute Seite (deploy.sh) · screens-m1/m2/m3/m4/m5/m6.png, screens-v07.png, screens-v08.png, screens-v09.png, screens-pwa.png – Screenshots
