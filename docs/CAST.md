# Chromecast / TV (IndoorWatt)

Die Fahrt startet auf dem Handy. Bluetooth-Trainer und Pulsgurt bleiben dort verbunden. Der Fernseher zeigt die 3D-Fahrt und das HUD und zeichnet die Szene selbst aus dem Live-Zustand. Es wird kein Videostream geschickt.

## Was ohne Cast-Registrierung geht

- **Kopplungscode und QR** (funktioniert immer): Am TV `https://indoorwatt.jahmann.ch/tv` im Browser öffnen (Google TV / Android TV: Browser-App). Code vom Handy eingeben oder QR scannen.
- **W3C Presentation API**: In Chrome auf Android und Desktop versucht die App, die TV-Seite auf einem zweiten Display zu öffnen (`PresentationRequest` mit der HTTPS-URL). Das klappt bei angeschlossenen Präsentationsdisplays. Chromecast und Google TV nehmen eine freie HTTPS-URL in der Regel **nicht** als Cast-Empfänger an.
- **Google Cast Web Sender** mit eigenem HTML-Empfänger braucht eine **registrierte Receiver Application ID**. Ohne diese ID startet Cast die IndoorWatt-Seite nicht. Die Konstante `CAST_RECEIVER_APP_ID` in `src/js/37-tv-cast.js` bleibt deshalb leer, bis die ID eingetragen ist. Der Kopplungsweg bleibt aktiv.
- **Bildschirm streamen** in Google Home spiegelt das Handybild, mit geringerer Schärfe.

Philips-Fernseher mit Android TV oder Google TV haben Chromecast built-in und einen Browser bzw. die Cast-Laufzeit. Saphi-Modelle haben oft weder Chromecast noch einen brauchbaren Browser; dort hilft nur ein externer Chromecast oder ein HDMI-Gerät.

## Cast-Empfänger registrieren (optional)

1. [Google Cast SDK Developer Console](https://cast.google.com/publish/) öffnen und als Entwickler registrieren (einmalige Gebühr laut Google).
2. **Add New Application** → **Custom Receiver**.
3. Name: `IndoorWatt`.
4. Receiver-URL: `https://indoorwatt.jahmann.ch/tv`
5. Speichern und die **Application ID** notieren.
6. Während der Entwicklung das Cast-Gerät in der Console registrieren, sonst lädt nur ein registriertes Gerät den unveröffentlichten Empfänger.
7. Die Application ID in `src/js/37-tv-cast.js` bei `CAST_RECEIVER_APP_ID` eintragen, `node build.js` ausführen, committen. Danach kann Chrome die TV-Seite per Cast öffnen. Die Kopplung per Code bleibt, weil der Cast-Kanal die Ride-Daten nicht ersetzt: Handy und TV sprechen weiter über den Community-Server.

Cast SDK: `https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1` (nur geladen, wenn die App-ID gesetzt ist). CSP erlaubt dafür `https://www.gstatic.com`.

## Ablauf

1. Fahrt auf dem Handy starten.
2. Pause → **Auf TV anzeigen**, oder den TV-Knopf im HUD.
3. Optional **Chromecast / Präsentation**. Sonst Code/QR nutzen.
4. TV öffnet `/tv`, verbindet sich, zeichnet lokal.
5. **TV-Sitzung beenden** oder Fahrtende schliesst die Sitzung. Nach Sleep oder kurzem Netzunterbruch verbinden sich beide Seiten erneut, solange die Sitzung gilt.

## Server

Sitzungen liegen nur im Speicher (`/api/tv/create|join|push|poll|beat|end`). Host- und View-Token werden als SHA-256 gespeichert. Ohne Token gibt es keinen Zustand. Es werden keine Community-Fahrten und keine Daten anderer Nutzer ausgeliefert. Das Datenbankschema bleibt unverändert.
