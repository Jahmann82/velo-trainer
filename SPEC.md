# IndoorWatt – Spezifikation (Software-Fabrik, Rolle A)

Stand: 15.12.2026 · Beschreibt den Ausbau bis v0.9. Neuere Änderungen: CHANGELOG.md

## Vision
Eine eigene Indoor-Velo-App im Stil von Zwift – aber Singleplayer: du fährst mit deinen Sensoren auf virtuellen Routen, Bots fahren mit, und Trainingsmodi (Ziel-Watt, Kadenz) machen das Training gezielt und spannend. Start klein, dann Schritt für Schritt mehr Grafik, Routen und Funktionen.

## Dein Setup (Ausgangslage)
- Normales Indoor-Bike (kein Smart-Trainer) + **Garmin-Leistungspedale** (Rally/Vector, Bluetooth «Cycling Power» 0x1818 mit Kurbeldaten → Kadenz).
- Optional Pulsgurt (Bluetooth Heart Rate 0x180D).
- Ubuntu-PC am Fernseher, Bedienung mit Tastatur/Fernbedienung.

Folgen für die App:
- **Garmin-Pedale = Hauptverbindung** (grosser Knopf «Garmin-Pedale verbinden» auf dem Startbildschirm). Kadenz aus Kurbelumdrehungen (Überlauf bei 65535 korrekt, 0 U/min nach 3 s ohne neue Umdrehung), Leistung als 3-s-Mittel.
- **Kein Trainer-Steuern:** Ziel-Watt-Training heisst: Die App zeigt Ziel vs. Ist gross an, färbt grün/gelb und gibt Hinweis + Ton «schwerer/leichter schalten». In der freien Fahrt wirkt die Steigung nur aufs virtuelle Tempo.
- Smart-Trainer (FTMS 0x1826, echtes ERG + Steigungssimulation) bleibt **optional** drin, falls später einer dazukommt.

## Plattform-Entscheid
**Hauptplattform: Web-App in Chrome/Chromium auf Ubuntu, Bild auf den TV (HDMI).**
- Web Bluetooth gibt es in Chrome unter Linux (BlueZ) – kein App-Store, kein Build-System, eine einzige index.html, offline.
- Läuft auch am Laptop/Desktop zum Testen; Simulator ohne Sensoren.
- Apple-TV-App (tvOS, braucht Mac + Xcode, Swift/CoreBluetooth) ist **ganz am Schluss, tiefe Priorität**.

## Meilensteine
| | Inhalt | Status |
|---|---|---|
| **M1 MVP** | Garmin-Pedale (CP), Puls, optional FTMS; Simulator; Physik (Gewicht, Steigung, Roll- und Luftwiderstand, Windschatten); 2 Routen (Küste 14 km, Alpenpass 20 km) in Pseudo-3D; Höhenprofil + Minikarte; 5 Bots; Modi Freie Fahrt / Ziel-Watt / Kadenz; TV-HUD, Tastatur-/Fernbedienung; Zusammenfassung + Verlauf (localStorage) | ✅ v0.1 |
| **M2 Training & Daten** | Workout-Editor + Import (.zwo/.erg/.mrc), FIT/TCX-Export (Upload zu Garmin Connect/Strava von Hand), Verlauf mit Detailansicht, FTP-Test (Rampe/20 min), Zonen-Zeit, Runden-/Segmentzeiten, Pedal-Balance-Anzeige (Garmin) | ✅ v0.2 (Workout-Editor, Import, FIT, Detail-Verlauf, Rampentest, Zonen, Runden/Segmente, Balance) |
| **M3 Welt & Bots** | Schönere Grafik (Kurven-Banking, Tag/Nacht, Wetter), 3–4 weitere Routen, KOM/Sprint-Segmente mit Bestzeiten, Bot-Gruppen mit Windschatten-Dynamik und Attacken, «Ghost» deiner Bestfahrt | ✅ v0.3 (5 Routen, Tageszeit/Wetter, Banking, Bot-Gruppen + Attacken, Ghost, Countdown, Bestenlisten) |
| **M4 Sensoren** | ANT+-USB-Stick (WebUSB/WebSerial), Speed-Sensor, automatische Wiederverbindung bekannter Geräte beim Start, Smart-Trainer-Feinschliff (Schwierigkeit, Bremsen bergab) | ✅ v0.4 (Auto-Verbinden via getDevices/watchAdvertisements, Speedsensor, ANT+ per WebUSB, Trainer-Modi, Diagnose-Bildschirm; getestet mit Geräte-Simulation) |
| **M5 Echte Routen** | GPX-Import realer Strecken (z. B. Schweizer Pässe), Höhendaten, Strassenbild-/Karten-Kacheln vorgecacht, Erfolge/Abzeichen, Trainingspläne über Wochen | ✅ v0.5 (GPX-Import, 2 echte CH-Strecken aus offenen Daten, 24 Abzeichen, 3 Trainingspläne mit Kalender; Karten-Kacheln/Strassenbild nicht umgesetzt – braucht Online-Daten, siehe M6) |
| **M6 3D & TV** | Echte 3D-Welt (WebGL), Kameraperspektiven, TV-Modus, Wake Lock | ✅ v0.6 (eigenes WebGL statt three.js – kleiner, offline; 2 Kameras, Qualität Auto/Niedrig/Hoch, 2D-Fallback; TV-Modus mit D-Pad und Overscan; Wake Lock mit Neuanforderung) |
| **v0.7 Härtung** | Leistung 2D, Code-Review mit Randfällen, Datensicherheit (Export/Import, Speicher voll, Updates), Assistent «Erste Fahrt» | ✅ v0.7 |
| **v0.8 Auswertung** | Statistik (Power-Kurve, FTP-Verlauf, CTL/ATL/TSB, Wochen, Pulszonen), Audio-Töne + Sprachansagen, Auto-FTP-Vorschlag | ✅ v0.8 |
| **v0.9 Installation** | install-tv-pc.sh (Kiosk, Energiesparen, ANT+-udev), QR «Aufs Handy», App-installieren-Knopf, INSTALL.md | ✅ v0.9 |
| **M7 Apple TV** *(tiefe Priorität)* | Native tvOS-App (Swift, CoreBluetooth) oder Android-TV-Variante | später |

## Nicht im Ziel
Mehrspieler/Community, Konten, Cloud.


## Plattform & Verteilung (ab v0.3)
- PWA: manifest.json, Service Worker mit versioniertem Cache (velo-trainer-<Version>-<Build>), Update-Banner mit skipWaiting erst auf Tippen, kein Neuladen während der Fahrt.
- Touch: Touch-Leiste in der Fahrt, responsive Anzeige (Handy quer: rem = min(1.25vw, 2.22vh); hoch: eigenes Layout). Tastatur/Fernbedienung bleiben.
- Hosting: eigener Server https://indoorwatt.jahmann.ch (Docker + Caddy, siehe server/README.md). Das Repo ist nur die Quelle. `deploy.sh` (GitHub Pages) ist nur noch eine Alternative.

## Sensoren (ab v0.4)
- Gemerkte Geräte in localStorage vt.devs {kind:{id,name}}; beim Start getDevices() → ID-Abgleich → watchAdvertisements (falls vorhanden) oder direkt gatt.connect(). Abbruch: 6 Versuche mit Backoff (2–15 s), danach watchAdvertisements.
- Quellen-Priorität: Leistung cp > ant > ftms > vpow (aus Tempo) > sim; Kadenz cp > ant > csc > spd > ftms > sim; Puls hrm > ant > ftms > sim; Tempo spd > csc > ftms.
- ANT+: WebUSB 0x0fcf, Kanal 0 Powermeter (Gerätetyp 11, Periode 8182), Kanal 1 Puls (120, 8070), Frequenz 57, unbegrenzte Suche. Seite 0x10 (Leistung, Kadenz, Balance).
- FTMS: 0x2ACC Fähigkeiten, 0x2AD6 Widerstandsbereich, Op 0x11 Sim (Steigung × Schwierigkeit), 0x05 ERG, 0x04 Widerstand.

## Echte Strecken & Pläne (ab v0.5)
- GPX → Projektion (lokal, Meter) → Abtastung alle 5 m → Höhe: Median 5 + 2× gleitender Mittelwert ±60 m; Lage: 2× ±15 m; Kurven für die Grafik auf das 99%-Quantil der eingebauten Routen begrenzt. Steigung ±4 Abschnitte gemittelt, max. ±25 %.
- A→B: 2 km flacher Auslauf hinter dem Ziel (keine Sprünge im Blickfeld), Fahrt endet bei r.fin. Rundkurs, wenn Start/Ende < 150 m (Lücke auf den letzten 300 m ausgeglichen).
- Speicherung: vt.gpx (Punkte ≥ 10 m, Delta-kodiert), Ghost/Bestenliste über die Routen-ID.
- Eingebaute Strecken: Veloland-Etappen 3.05 und 8.02 (geo.admin.ch API, ASTRA), Höhen per profile.json (swisstopo DHM), erzeugt nach routes-src/, eingebettet delta-kodiert.
- Erfolge: vt.stats (Summen, Tage) + vt.ach (Datum je Abzeichen). Pläne: vt.plan {id, start (Montag), done{woche-einheit}}; Einheit erledigt ab 80 % der Workout-Dauer.


## M6 – 3D & TV (v0.6)
- 3D: WebGL1, ein Shader (Farbe, Tönung, Distanznebel), Welt in Stücken à 64 Segmente (je ein statischer Puffer, bei Bedarf erzeugt, nach 4 s ohne Nutzung freigegeben), Koordinaten relativ zur Kamera. Himmel als Verlauf, Bergkranz am Horizont.
- Qualität: Niedrig (60 % Auflösung, 1.3 km Sicht, ohne Deko), Hoch (bis 150 % Auflösung, 2.6 km, Deko), Auto (Stufen 100/80/65/50 %, ab Ø >21 ms pro Bild während 1.5 s tiefer, <14 ms während 6 s höher).
- Fallback: kein WebGL, Shaderfehler oder Kontextverlust → 2D mit Hinweis.
- TV: Klasse tv auf html/body, Fahrt-Fläche mit 4.5 % Rand, Grafik füllt trotzdem den ganzen Schirm. D-Pad-Abdeckung pro Bildschirm per Breitensuche über moveFocus getestet.
- Presentation API: nicht umgesetzt (nicht testbar, Spiegeln genügt).


## v0.7 – Härtung
- Speichern: save() meldet Erfolg; bei QuotaExceeded werden die Sekundendaten der ältesten Fahrten gelöscht (nie vt.rides), danach Warnung. Schema-Version vt.schema=1; Updates ändern nur den Service-Worker-Cache.
- Export-Format: {app:'velo-trainer', format:1, version, date, data:{Schlüssel: Rohtext}} mit allen vt.*-Schlüsseln. Import: vt.rides nach id zusammenführen, vorhandene Sekundendaten nicht überschreiben, übrige Schlüssel übernehmen, danach neu laden.
- Sensor-Abbruch: Leistung gilt nach 3 s ohne Paket als weg (wie bisher); Warnung nach weiteren 1.5 s, Auto-Pause nach 4 s; Weiter automatisch, sobald wieder Daten da sind; manuelles Weiter schaltet die Auto-Pause für diesen Abbruch ab.
- Hauptschleife: Zeitlücken bis 120 s werden in 0.1-s-Schritten nachgerechnet, grössere Lücken pausieren.
- Auto-Qualität (2D und 3D): Stufe tiefer bei Ø >21 ms pro Bild während 1.5 s, höher bei Ø <18 ms während 8 s, aber nicht in eine Stufe, die in den letzten 90 s zu langsam war.

## v0.8 – Statistik, Audio, FTP-Vorschlag
- **Statistik**: statsData() rechnet aus vt.rides (bis 500): Power-Kurve aus best.p5/p60/p300/p1200/p3600 (fehlt p3600, aus Sekundendaten), CTL = CTL + (TSS − CTL)/42, ATL analog /7, TSB = CTL − ATL des Vortags (TrainingPeaks-Konvention), Tagesraster ab erster Fahrt, Anzeige 90 Tage; Wochen Montag–Sonntag (ISO-KW); Pulszonen-Summen aus zones.h. Grafiken: eigenes Canvas (Achsen, Legende, Leerzustand), 3 Spalten im Querformat, 1 Spalte hochkant.
- **Audio**: tone() mit Hüllkurve, Lautstärke S.vol/10; sfx-Tabelle (tick, step, up, down, seg, pb, badge); Ziel-Watt-Hysterese cueHyst (an > max(12 W, 12 %), aus < max(6 W, 5 %)), Ton frühestens nach 3 s, höchstens alle 8 s; say() mit de-DE/de-CH, bricht alte Ansage ab. Einstellungen: sound, vol, cues, voice.
- **FTP**: Vorschlag = round(p1200 × 0.95) nur ≥ FTP × 1.03, nicht nach Rampentest, nicht ≤ abgelehntem Wert (vt.ftpDecl); Übernahme nur per Knopf, Fokus bleibt auf «Fertig». FTP-Verlauf vt.ftpHist (Datum, Wert, Quelle), beim ersten Start aus den Fahrten aufgebaut.
- Test: tests/run-test-v08.js (Nachrechnung Power-Kurve/CTL/ATL/TSB/Wochen/Pulszonen, Layout TV/Handy/TV-Modus, D-Pad, Audio-Log, Sprachansagen, Hysterese, Vorschlag/Nein danke).

## v0.9 – Installation ganz einfach
- **install-tv-pc.sh**: Bash, set -euo pipefail, nur Benutzerpfade (~/.local/bin/velo-trainer-tv, ~/.local/share/applications, ~/.config/autostart); Dateien werden nur bei Inhaltsänderung geschrieben (idempotent). GNOME-gsettings: idle-delay 0, lock/idle-activation aus, sleep-inactive-ac-type nothing, idle-dim aus; alte Werte in ~/.config/velo-trainer-tv/gsettings.bak, --uninstall stellt sie zurück. --ant: /etc/udev/rules.d/51-velo-trainer-ant.rules (MODE 0666 + uaccess für 0fcf:1008/1009, löst usb_serial_simple), sudo nur hier und vorher angekündigt. --root DIR leitet Systempfade für Tests um. Test: tests/test-install.sh (31 Prüfungen mit Stubs für Chrome, gsettings, sudo, udevadm).
- **QR**: QRC.make(text) → Matrix (Byte-Modus UTF-8, EC-Stufe M, Version 1–10, Reed-Solomon GF(256), Masken-Wahl per Strafpunkten), QRC.draw(canvas,text,px) mit 4 Modulen Ruhezone. App-URL = aktuelle https-Adresse, lokal die GitHub-Pages-Adresse.
- **Installieren**: beforeinstallprompt wird abgefangen (Knopf auf Start + unter «Aufs Handy»), appinstalled → Meldung; Hinweise je nach Gerät.
- Test: tests/run-test-v09.js (QR mit OpenCV dekodiert: App-QR, Bildschirmfoto, 27 Encoder-Fälle inkl. Umlaute und Version 10; Install-Knopf mit echtem und simuliertem beforeinstallprompt; Layout TV/Handy/TV-Modus; D-Pad).
