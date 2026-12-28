# IndoorWatt – Roadmap

Stand 15.12.2026 (nach v0.14). Grundsatz: zuerst Stabilität mit echter Hardware, dann wenige, gut gemachte Funktionen.

## Priorität 1 – jetzt (vor neuen Funktionen)
1. **Test mit echter Hardware:** Garmin-Pedale und Pulsgurt am Galaxy S25 Edge (Chrome) und am TV. Log aus 🔬 Diagnose zurückmelden, FIT-Datei in Garmin Connect prüfen. Erst danach Sensor-Code weiter anpassen.
2. **Community-Server in Betrieb nehmen:** zuerst lokal (`docker compose up -d`), dann kleiner VPS mit HTTPS (siehe server/README.md). Erst mit HTTPS funktioniert der Server zusammen mit der App auf GitHub Pages.
3. **Performance am TV messen** (fps-Anzeige in der Diagnose) und bei Bedarf Grafikstufen nachjustieren.

## Priorität 2 – nächste Ausbaustufe
4. **Gemeinsam fahren (Gruppenfahrt, später Rennen).** Aufwand mittel. Die Architektur ist vorbereitet: gleiche Geräte-Tokens, Server mit Nutzern. Ergänzt werden ein Endpunkt für den aktuellen Stand (Route, Distanz, Watt, ca. 1× pro Sekunde, kurze Gültigkeit) und Server-Sent Events. Die anderen Fahrer werden wie heute die Bots gezeichnet. Für 5 Personen reicht der kleinste VPS.
5. **Drohnenvideo-Strecken.** Machbar, Aufwand mittel bis gross (vor allem Aufnahme und Aufbereitung).
   - Format: MP4 (H.264, 1080p, 30 fps, konstante Fluggeschwindigkeit) plus GPS-Track (GPX, oder die SRT-Telemetrie der Drohne, umgewandelt in GPX).
   - Ablauf in der App: Video und Track werden über die Zeit verknüpft. Die gefahrene Distanz bestimmt die Videoposition, die Abspielgeschwindigkeit folgt dem Tempo (`playbackRate`, stufenlos; bei Stillstand Pause). Höhenprofil und Steigung kommen aus dem Track wie bei den GPX-Routen.
   - Grenzen: Videodateien sind gross (ca. 1 GB pro 10 min in 1080p), deshalb nicht auf GitHub Pages, sondern lokal laden oder vom eigenen Server. Gleichmässig fliegen, sonst ruckelt die Abspielgeschwindigkeit. Flugregeln beachten (BAZL, Drohnen-Kategorien).
   - Quelle: playbackRate – https://developer.mozilla.org/en-US/docs/Web/API/HTMLMediaElement/playbackRate
6. **Kleine Zwift-Spielereien** (je klein, einzeln): Richtungswechsel/U-Turn, Sprint- und KOM-Segmente mit Trikots, Power-ups, Ride-ons in der Community. Nur, was die Stabilität nicht gefährdet.

## Priorität 3 – später
7. **Apple-TV/iOS-App.** Safari auf iOS/tvOS kann kein Web Bluetooth, deshalb braucht es eine native App (Swift, CoreBluetooth) oder einen Wrapper. Grösster Aufwand, kommt zuletzt (Entscheid: «Apple app kann warten»).
8. **Mapillary-Bilder als Streckenvorschau** (statt Street View). Bilder stehen unter CC BY-SA, nutzbar mit Namensnennung; die Abdeckung in der Schweiz ist lückenhaft und muss pro Strecke geprüft werden. Eher für Vorschaubilder als für flüssige Fahrten geeignet.
   - Quelle: https://www.mapillary.com/terms (Nutzerinhalte unter CC BY-SA)

## Verworfen
9. **Google Street View.** Nicht umsetzbar im Sinn einer Fahrt-Strecke:
   - Die Google Maps Platform Terms verbieten, Inhalte vorab zu laden, zu speichern oder zu cachen (3.2.3 a/b) und daraus eigene Inhalte zu erstellen (3.2.3 c). Ein Video aus Street-View-Bildern fällt darunter.
   - Kosten: Static Street View 10 000 Aufrufe pro Monat gratis, danach 7 USD pro 1000; Dynamic Street View 5000 gratis, danach 14 USD pro 1000. Eine Fahrt mit einem Bild alle 10 m bräuchte rund 100 Bilder pro km.
   - Quellen: https://cloud.google.com/maps-platform/terms, https://developers.google.com/maps/billing-and-pricing/pricing
