# Velo-Trainer installieren

Link: **https://jahmann82.github.io/velo-trainer/**

## 📱 Handy (Samsung Galaxy, Chrome)
1. **Link öffnen** – in Chrome antippen oder am TV «📱 Aufs Handy» wählen und den QR-Code mit der Kamera scannen.
2. **Installieren** – in der App «⬇ App installieren» tippen. Kein Knopf? Chrome-Menü ⋮ → «App installieren» bzw. «Zum Startbildschirm hinzufügen».
3. **Pedale verbinden** – App vom Startbildschirm starten → «Garmin-Pedale verbinden». Bluetooth und Standort am Handy einschalten, Pedale kurz antreten.

Danach läuft die App auch ohne Internet.

## 📺 TV-PC (Ubuntu)
Ein Befehl im Terminal (ohne sudo):
~~~
curl -fsSL https://jahmann82.github.io/velo-trainer/install-tv-pc.sh | bash
~~~
Mit ANT+-USB-Stick (fragt einmal nach dem sudo-Passwort, nur für die USB-Regel):
~~~
curl -fsSL https://jahmann82.github.io/velo-trainer/install-tv-pc.sh | bash -s -- --ant
~~~
Das Script:
- startet die App beim Anmelden im Vollbild (Kiosk, TV-Modus), Beenden mit **Alt+F4**
- legt im Menü «Velo-Trainer TV» an
- schaltet Bildschirmschoner, Sperre und Energiesparen aus (alte Werte werden gesichert)
- setzt das Chrome-Flag für Web Bluetooth

Erst schauen, was passiert: «… | bash -s -- --dry-run». Alles rückgängig: «… | bash -s -- --uninstall».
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
