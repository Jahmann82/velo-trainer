# IndoorWatt installieren

Link: **https://jahmann82.github.io/velo-trainer/**

## 📱 Handy (Samsung Galaxy, Chrome)
1. **Link öffnen** – in Chrome antippen oder am TV «📱 Aufs Handy» wählen und den QR-Code mit der Kamera scannen.
2. **Installieren** – in der App «⬇ App installieren» tippen. Kein Knopf? Chrome-Menü ⋮ → «App installieren» bzw. «Zum Startbildschirm hinzufügen».
3. **Pedale verbinden** – App vom Startbildschirm starten → «Garmin-Pedale verbinden». Bluetooth und Standort am Handy einschalten, Pedale kurz antreten.

Danach läuft die App auch ohne Internet.

## 📺 TV-PC (Ubuntu)
Sicher (empfohlen): Script zuerst herunterladen, mit der SHA256-Prüfsumme aus [install-tv-pc.sh.sha256](install-tv-pc.sh.sha256) prüfen und erst dann starten.
Die Dateien müssen zum selben Stand gehören (gleicher Release-Tag bzw. Commit); die Prüfsumme steht auch im Release bzw. in INSTALL.md.
~~~bash
# REF = geprüfter Release-Tag oder Commit, z. B. v0.16.47
REF=f391155   # oder ein Release-Tag, sobald vorhanden
curl -fsSLO "https://raw.githubusercontent.com/Jahmann82/velo-trainer/$REF/install-tv-pc.sh"
curl -fsSLO "https://raw.githubusercontent.com/Jahmann82/velo-trainer/$REF/install-tv-pc.sh.sha256"
sha256sum -c install-tv-pc.sh.sha256      # muss «install-tv-pc.sh: OK» melden, sonst NICHT starten
bash install-tv-pc.sh                    # mit ANT+-Stick: bash install-tv-pc.sh --ant
~~~
Wer das Repo schon lokal hat: `sha256sum -c install-tv-pc.sh.sha256 && bash install-tv-pc.sh`.
Nicht verwenden: das Script ungeprüft per curl direkt an bash weiterzureichen (das führt ungeprüft aus, was gerade auf dem Server liegt).

Ohne sudo (ausser optional mit `--ant`).

Das Script:
- startet die App beim Anmelden im Vollbild (Kiosk, TV-Modus), Beenden mit **Alt+F4**
- legt im Menü «IndoorWatt TV» an
- schaltet Bildschirmschoner, Sperre und Energiesparen aus (alte Werte werden gesichert)
- setzt das Chrome-Flag für Web Bluetooth

Erst schauen, was passiert: `bash install-tv-pc.sh --dry-run`. Alles rückgängig: `bash install-tv-pc.sh --uninstall`.
Bluetooth geht nicht? «sudo systemctl enable --now bluetooth», dann in Chrome chrome://flags → «Experimental Web Platform features» aktivieren.
Läuft Chrome schon, kommt nur ein normales Fenster: Chrome ganz schliessen und neu starten.

## 🔄 Updates
Passieren automatisch. Gibt es eine neue Version, erscheint unten der Balken **«Neue Version verfügbar – Neu laden»**. Antippen, fertig. Während einer Fahrt wird nie neu geladen. Fahrten und Einstellungen bleiben erhalten (Sicherung: Einstellungen → Daten exportieren).

## 🔑 ANT+-USB-Stick (optional)
Nur nötig, wenn du Sensoren über einen ANT+-USB-Stick statt Bluetooth verbindest. Der ANT+-Netzwerkschlüssel ist nicht in der App enthalten. Eintragen: **Sensoren → 🔬 Diagnose → ANT+-Netzwerkschlüssel**, dann «Speichern». Er bleibt nur auf diesem Gerät gespeichert. Den Schlüssel erhalten ANT+-Mitglieder bzw. Lizenznehmer von Garmin/Dynastream (ANT+ Alliance).

## 👥 Community (optional, höchstens 5 Personen)
1. **Server starten** (einmal, durch den Admin): lokal mit `docker compose up -d`, für Zugriff von ausserhalb auf einem kleinen VPS mit HTTPS. Alles Weitere in [server/README.md](server/README.md).
2. **Einladen:** `docker compose exec community node /app/server/server.js invite` gibt einen Link aus. Als QR zeigen (oder als Admin in der App: Community → «＋ Einladung (QR)»).
3. **Beitreten (Handy):** QR scannen → Namen eingeben → «Beitreten». Kein Passwort.
4. **TV/PC anmelden:** Am TV Community → «QR-Code zum Anmelden zeigen» → mit dem angemeldeten Handy scannen → «Bestätigen».
