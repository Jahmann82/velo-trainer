## v0.17.21 – 01.01.2027 (Pflaster-Albedo, Bankette, OSM-Barrieren)

- **Tremola-Pflaster:** Verwittertes Granitgrau mit Braun-/Dunkelvariation, dunkleren Moos-/Schmutzfugen und reifenpolierten Spuren. Albedo an Wikimedia-Fotos `Tremola_Süd_links_A8381.jpg` / `Tremola_Süd_rechts_A_8380.jpg` / `Tremola-san-gottardo.jpg` und IVS TI 6.2.2 (dadi di granito 1937–1941); mittlere Luminanz ~0.36–0.42. Anti-Moire-Fade (`fwidth`/Distanz) blendet auf den neuen Mittelwert.
- **Bankette:** Auf Gotthard, Rüetschberg und Brienzersee weicher Kies→Gras-Übergang statt harter Schnitt, leichte Dachquerneigung. Tremola: Granitbordsteine auf sett; niedrige Stein-/Stützmauern bei OSM `barrier=wall|retaining_wall` und in bekannten Kehren (IVS).
- **Leitplanken:** OSM `barrier=guard_rail` (`GT_BAR`) wo vorhanden, sonst bisherige Heuristik. Auf Rüetschberg-Bauern-/Track-/unclassified-Abschnitten (`roadHw≥4`) keine Leitplanken ohne OSM-Treffer.
- **Randlinien:** Weisse Kantenlinien sitzen ~0.25 m innerhalb der Asphaltkante auf jeder Strassenbreite. Der Querabstand wird nicht mehr doppelt mit `roadHalf` skaliert.
- **Test:** `run-test-v1721-road-edges.js` (Pflaster-Luminanzband, Rüetschberg-Farm ohne Guard, Bankett/Camber, Randlinien innerhalb des Asphalts auf allen Geo-Strecken). Bestehende Schwellen, volle Auflösung/MSAA und HUD unverändert ausser Version.
- **Basis:** 0.17.19. 0.17.20 bleibt für die UI-Runde reserviert.

## v0.17.19 – 01.01.2027 (Fahrbahnbelag und Markierungen)

- **Tremola / Gotthard-Pflaster:** Abschnitte mit OSM `surface=sett`/`cobblestone` werden als Granit-Pflaster gezeichnet; sonst Asphalt. `GT_ROAD` wird nach GPX-Distanz gelesen, der 2-km-Auslauf bleibt Asphalt. Pflaster nutzt eine mipmapped, anisotrop gefilterte Textur und blendet das Muster per `fwidth`/Distanz in eine ruhige Granitfarbe. Die Ersatzgrafik kompiliert denselben Shader als GLSL ES 3.00. Quelle: Overpass entlang der ganzen GPX (ODbL), gepackt in `GT_ROAD` (`tools/gen-gotthard-road.js`).
- **Rüetschberg / schmale Thurgauer Wege:** Markierung nach OSM `highway`/`lanes`/Breite – keine Mittellinie unter ~5 m Breite oder auf `unclassified`/`residential`/`service`/`track`; Kantenlinien wo sinnvoll. Hauptstrassen behalten weisse gestrichelte Mittellinie. Ländlicher Asphalt mit Flickstellen/Verschleiss.
- **Breite:** OSM `width`/`lanes` bzw. vorhandene `RB_GEO.rw` fließen in `roadHalf` und die Korridor-Logik; Haus- und Korridorprüfungen unverändert.
- **Test:** `run-test-v1719-road-surfaces.js` prüft Belag/Markierung je Segment. Volle Auflösung/MSAA und `renderMs`-Schwellen unverändert. HUD unverändert ausser Version.
- **Basis:** 0.17.17. 0.17.18 bleibt für die UI-Runde reserviert.

## v0.17.17 – 01.01.2027 (Gebäude auf Gotthard und Brienzersee)

- **Gebäude:** Gotthard und Brienzersee nutzen dasselbe Fassadensystem wie die Rüetschberg-Runde: OSM-Grundrisse an echten Positionen, Höhen aus swissBUILDINGS3D `measuredHeight` (© swisstopo) oder OSM `building:levels`, dithered Fassaden-LOD. Uri und Tessin: Stein im Erdgeschoss, Holz darüber. Brienzersee-Dörfer: Chalets. Kein Gebäude im Fahrbahnkorridor und keines im See. Ein Grundriss wandert höchstens 2.5 m nach aussen; sonst bleibt er ungesetzt. Prozedurale Chalets und GWR-Kästen entfallen, wo Grundrisse stehen.
- **Vielfalt:** Putz, Läden, Dachfarbe und Dachform (Sattel, Krüppelwalm, Walm) kommen aus unabhängigen Hashes der Gebäudeposition, damit Nachbarhäuser selten gleich aussehen.
- **Tests:** `run-test-v177-haeuser.js` prüft Dorfzahlen und den Fahrbahnkorridor auch auf Gotthard und Brienzersee. Die 12-m-Prüfung für prozedurale Häuser bleibt. Echte Grundrisse mit `source==='osm'` prüft `run-test-v1717-osm-footprints.js` an der Kante (roadHalf+1.5 m), nicht im Wasser, Sockel auf dem Gelände, Schwerpunkt höchstens 2.5 m vom OSM-Punkt. Ein Grundriss, der dafür weiter wandern müsste, wird nicht gesetzt. Bestehende Schwellen unverändert. Volle Auflösung/MSAA bleibt.
- **Credits:** Jede Quelle einmal in den Einstellungen.
- **Basis:** 0.17.15. 0.17.16 bleibt für die UI-Runde reserviert.

## v0.17.15 – 01.01.2027 (Fassaden, Credits, Korridor alle Routen)

- **Fassaden (Rüetschberg):** Gebäude nutzen weiter Höhen aus swissBUILDINGS3D/`building:levels` und OSM-Grundrisse. Wohnbauten haben je Etage Fenster mit dunklem Glas, sichtbarem Rahmen und Läden, eine Eingangstür zur Strasse, Sockel und Traufbrett. Putz bleibt zwischen den Feldern sichtbar; Farbe wechselt je Haus. Scheunen sind eigene Baukörper: hohe Satteldächer, senkrechte braune Schalung, grosses Tor zur Fahrbahn und am Giebel, kaum Fenster, oft neben dem Bauernhaus. Strassennahe Hofbauten der Basisroute sind keine See-Chalets mit dunklem Obergeschoss mehr. Wandfarben laufen über den Putzpfad, damit keine Fassade im Tageslicht schwarz bleibt. Fenster, Läden und Schalung liegen in einem eigenen Mesh und werden nur nah gezeichnet; Rückwände bleiben ohne diese Details. Fenster, Läden und Schalung blenden per Dither zwischen 170 und 250 m aus, gleich wie die übrigen Props, statt am Blockabstand von 170 m zu springen. Unter 170 m bleibt die Fassade voll detailliert. LOD ohne Detail in der Ferne; Instancing unverändert.
- **Credits:** Jede Quelle nur einmal (Einstellungen + Routenbeschreibung), inkl. swissBUILDINGS3D und OSM.
- **Korridor:** Gelände bleibt auf allen eingebauten Routen im Korridor (Fahrbahnbreite + 1 m) auf Fahrbahnhöhe. Fantasie-Routen nutzen denselben Flachkorridor. `run-test-v175-korridor.js` prüft Geo- und Fantasie-Routen. Gotthard-Kehren: höhere Stützmauer, Bordstein aussen und Anschnitt innen.
- **Tests:** `run-test-m6.js` und `run-test-m6b.js` laufen in eigenen Shards. `tests-ok` verlangt alle Shards. `run-test-v1715-facade-lod.js` prüft, dass Fassaden am Detailübergang nicht springen. `run-test-v1680-ride-feedback.js` hält die Fahrt an und liest die Uhr in derselben Auswertung; die Prüfung bleibt exakt 10:00.
- **Basis:** 0.17.14. 0.17.12 bleibt für HUD reserviert. Volle Auflösung/MSAA und bestehende Schwellen unverändert.

## v0.17.14 – 01.01.2027 (TV-Cast: Fahrt vom Handy auf den Fernseher)

- **TV-Ansicht:** `/tv` bzw. `?view=tv` zeigt die 3D-Fahrt vollflächig mit grossem HUD (Watt, Kadenz, Tempo, Zeit, Distanz, Segmente, Mitfahrer, Höhenprofil) für 1080p und 4K. Keine Touch-Steuerung auf dem TV.
- **Live-Sync:** Das Handy sendet den Fahrtzustand mehrmals pro Sekunde an den Community-Server. Der TV zeichnet die Szene lokal. Kopplung per kurzem Code oder QR. Sitzungen sind ephemer, Token-geschützt und geben keine fremden Nutzerdaten preis.
- **Cast:** Chrome kann die Presentation API nutzen. Google Cast mit eigenem Empfänger braucht eine registrierte App-ID (`CAST_RECEIVER_APP_ID`, leer bis zur Registrierung, siehe `docs/CAST.md`). Fallback: Dialog «Auf TV anzeigen» mit Code und QR. Hinweis auf Google-Home-Bildschirmspiegelung mit geringerer Schärfe.
- **Robustheit:** Wiederverbinden nach kurzem Unterbruch oder TV-Sleep, Wake Lock auf dem Handy während der Fahrt, Sitzung endet mit der Fahrt oder über «TV-Sitzung beenden».
- **Test:** `run-test-v1714-tv-cast.js` (zwei Browser, Distanz/Watt unter 1 s, Layout 1920×1080 und 3840×2160).
- **Version:** 0.17.12 bleibt für HUD reserviert, 0.17.13 für die Grafikrunde.

## v0.17.11 – 31.12.2026 (Rüetschberg: echte OSM-Gebäude)

- **Gebäude:** Entlang der Rüetschberg-Runde stehen OSM-Gebäudegrundrisse (`building=*`, ODbL) an ihren echten Positionen: Dorfkerne, Streuhöfe und Scheunen. Höhen aus swissBUILDINGS3D `measuredHeight` (© swisstopo, CC-BY), sonst OSM `building:levels`. Low-Poly-Extrusion mit Satteldach und schweiztypischen Materialien, LOD ohne Fenster in der Ferne. Kein Gebäude im Fahrbahnkorridor. Fassaden sind belichtet und haben Fenster auf der Aussenseite; einzelne Laubbäume stehen in den Lücken davor, damit die Foto-Silhouette sichtbar bleibt.
- **Test:** `run-test-v177-haeuser.js` prüft Dorfzahlen gegen OSM und den Korridor. Geodaten unter 10 MB. Credits nennen swissBUILDINGS3D.
- **Basis:** Baut auf 0.17.9 (volle Auflösung/MSAA). 0.17.8/0.17.10 bleiben für HUD reserviert.

## v0.17.9 – 31.12.2026 (Grafik: volle Auflösung und MSAA zurück)

- **Handy/Desktop Auto:** Standard wieder volle Geräteauflösung bis `min(devicePixelRatio, 2)` mit MSAA. Die 0.8×-Kappe und das Abschalten von MSAA auf dem Handy (0.17.5/0.17.7) sind weg. Bei dpr>1 sinkt die Auflösung adaptiv nie unter 1.0×.
- **Aufwärmen:** In den ersten ~8 s nach Fahrtstart keine Auto-Absenkung (Shader-Compile und Texture-Upload dürfen länger brauchen). Danach nur bei anhaltend schlechten Frames (ema>28 für 4 s).
- **Schärfe:** Geo-Detailtexturen mit Anisotropie und trilinearer Mip-Filterung; Schattenkarte 256² (vorher 128²). Hoch-Qualität nutzt ebenfalls bis 2×.
- **Test:** `run-test-v179-quality.js` prüft auf einem dpr-2-Handy-Viewport Canvas ≥ 1.0×, MSAA und `renderMs < 10`. Die phone3d-Grenze in m6 bleibt.
- **Version:** 0.17.8 bleibt für den HUD-Agenten reserviert. Gebäude (Rüetschberg) folgen als 0.17.11.

## v0.17.7 – 31.12.2026 (Rüetschberg: Strasse auf der ganzen Runde)

- **Kehren:** Die Tremola liegt auf der Veloland-Linie und damit auf der OSM-Fahrbahn (Abstand an den engen Bögen unter 0,05 m). Die Prüfung ≤ 1 m zur GPX bei gleicher Distanz bleibt. In den engen Bögen wird höchstens 0,25 m ausgerundet, damit der Radius nicht weggeglättet wird. Der Innenrand wird nur dort breiter, wo die Kante auf dem eigenen Schenkel bleibt (höchstens 4,48 m). Dazu Querneigung, aussen Stützmauer und Steinkante, Anschnitt innen und Schüttung aussen. Kamera und Fahrer gleiten weicher durch die Kehre.
- **Korridor:** Auf Gotthard, Brienzersee und Rüetschberg liegt das Gelände in Fahrbahnbreite + 1 m auf Fahrbahnhöhe und geht seitlich in den Hang über (Anschnitt bergseits, Schüttung talseits). Nahmesh, Fern-LOD und Blockkanten nutzen dieselbe Höhe. `run-test-v175-korridor.js` prüft alle 5 m: kein Geländepunkt im Korridor höher als Fahrbahn + 0,05 m. Der Höhenversatz Strasse−DEM läuft seitlich über 52 m aus, damit Bäume neben der Strasse auf dem DEM bleiben. Das Nahmesh neben der Fahrbahn liegt bis 0,55 m tiefer, damit der Hang den Baumfuss nicht verdeckt. Höher als die Fahrbahn wird es nicht.
- **Sprung:** Nach einem Seek (Test, Profil, Weiterfahren) blieb die Anzeige auf dem alten Physikstand. Geo plante die vorherige Stelle, und beim Nachziehen entstanden Objekte innerhalb 300 m. Liegt `R.dist` mehr als 25 m neben dem Physikstand, wird der Stand nachgezogen. Die 300-m-Prüfung in `run-test-v16144-geo.js` bleibt. Der Bichelsee-Uferschnitt wird bei km 5,8 gemessen, weil die neue OSM-Linie den See dort erreicht (vorher km 6,5 auf der längeren BRouter-Runde).
- **Rüetschberg-Linie:** BRouter-Hin-und-zurück entfernt. Die Mittellinie folgt der OSM-Fahrbahn, inklusive Kreiseln in Bichelsee und Aadorf, statt Sehnen über die Kurven. Die Runde ist ~20,6 km. Samples alle 5 m, Ausrundung höchstens 1 m neben dieser Linie.
- **Breite:** Halbbreite nach OSM-highway entlang der ganzen Runde (Radweg schmal, Hauptstrasse breit). Wechsel laufen über etwa 40 m aus. Auf schmalen Wegen keine Mittellinie. Wo zwei Fahrbahnen näher als die gezeichnete Breite liegen (Kreiselausfahrt Bichelsee), bleibt die Kante auf dem eigenen Schenkel.
- **Höhe:** Fahrbahn weiter aus swissALTI3D, leicht geglättet (Median5 + Fenster 5 zweimal), damit keine Steigungssprünge > 3 %/10 m entstehen. Bei km 11,17 fällt das Roh-DEM unter der Fahrbahn um gut 4 m und kommt zurück; die Strasse überbrückt diese Senke (Abweichung lokal bis 3,2 m, Mittel 0,14 m).
- **Test:** `run-test-v173-strasse.js` prüft die ganze Runde: Höhe gegen swissALTI3D, Höhensprünge, Knicke, Breite, See und Häuser.
- **Handy-Leistung:** Auf dem Handy mit `devicePixelRatio > 1` zeichnet Auto mit 0,8× und ohne MSAA (bisher 1,25× mit MSAA). Die Zeichenfläche bleibt auf allen Auto-Stufen bei 0,8×, damit das Zurücksetzen auf Stufe 0 den SwiftShader-Puffer nicht neu anlegt. Sichtweite und Sprites folgen weiter der Stufe. Die Prüfung `renderMs < 10` in `run-test-m6.js` bleibt unverändert. Hohe Qualität behält MSAA und bis zu 1,5×. Bei `devicePixelRatio` 1 ändert sich die Auflösung nicht.
- **Tests:** Drei Prüfungen warteten nicht auf einen festen Zustand. `run-test-v16144-geo.js` spult erst vor, wenn die Geo-Jobs leer sind, und hält den Fahrer dabei an. Die Grenze bleibt: nach 1,2 km kein neues Objekt innerhalb von 300 m. `run-test-v170-geo-photo.js` misst Baum-Pixel, Grünsättigung und Silhouette erst, wenn Atlas, Baum-LOD und Einblendung fertig sind, mit festgehaltener Kamera. Die Schwellen bleiben, auch `checked > 0` an der Silhouette. `run-test-m6.js` misst phone3d Stufe 0 erst nach Aufwärmbildern, als Median über 120 Einzelbilder. Shaderbau und Textur-Upload liegen vor dem Messfenster. Die Grenze bleibt `renderMs < 10`.
- **Version:** Main steht auf 0.17.6. Die Strassenarbeit folgt darauf als 0.17.7, damit die Version und der Service-Worker-Cache nicht zurückgehen. HUD-Dateien von 0.17.6 bleiben unverändert.

## v0.17.6 – 31.12.2026 (Fahrt-HUD: Zielbereich, Distanz, Segmentliste unten)

- **Zielbereich:** Die Watt-Kachel zeigt mit Farbe und Pfeil, ob die über etwa 3 s geglättete Leistung unter, im oder über dem Segmentziel liegt. Dasselbe gilt für die Kadenz, wenn das Segment eine Kadenzvorgabe hat. Bei pulsgesteuerten Abschnitten oder freier Fahrt mit Pulszone erscheint die Puls-Kachel mit derselben Warnung.
- **Distanz:** Die gefahrene Distanz steht mit einer Nachkommastelle in den Hauptwerten, auf Routen zusätzlich die Restdistanz.
- **Segmentliste:** Die Liste sitzt unten links über dem Höhenprofil und scrollt weiter zum aktuellen Abschnitt. Die Fahrerliste bleibt. Der Tonknopf sitzt oben rechts und überdeckt Liste und Chip nicht. Im Hochformat ist die Liste etwa 180 px breit.
- **Herzfrequenz-Bereich:** Neuer Fahrmodus. Ziel ist eine Pulszone Z1–Z5 aus Max.-Puls oder Schwellenpuls, Standard Z2, oder ein eigener bpm-Bereich. Die Puls-Kachel zeigt den Bereich und die Warnung. Mit steuerbarem ERG-Trainer passt ein PI-Regler die Zielwatt alle 12 s in kleinen Schritten an. Ohne steuerbaren Trainer erscheint der Hinweis kräftiger/lockerer. Ohne Pulssensor gibt es einen Hinweis und die Fahrt läuft ohne Pulsregelung weiter.
- **Test:** `run-test-v176-ride-hud.js`.
- **sw.js:** VERSION = App-Version.

## v0.17.4 – 31.12.2026 (Fahrt-HUD: Fahrer, Segmentliste, Höhenprofil)

- **Fahrer:** Die Legende mit Mitfahrern, Ghost und Gruppe ist wieder im Fahrt-HUD, mit Watt, W/kg und Abstand.
- **Segmente:** Links steht die vertikale Liste aller geplanten Abschnitte mit Länge, Dauer, Zielwatt, % FTP und Zonenfarbe. Der aktuelle Abschnitt ist hervorgehoben, erledigte sind gedimmt, Restzeit und Restdistanz stehen in der Zeile. Die Anstrengung aktualisiert die Zielwatt sofort. Im Hochformat ist die Liste kompakt und einklappbar.
- **Höhenprofil:** Unten wieder das Streckenprofil (DEM, neu nach `vt-elev-ready`) mit Position und farbigen Segmentflächen. Das Profil ist etwa 40 % höher als die schlanke Leiste aus 0.17.2. Oben bleiben Watt, Kadenz, Tempo, Zeit und Segment gross. Auf einer Route liegen Profil, Segmente und Positionsmarker auf derselben Distanzachse.
- **Liste und Rampen:** Die Segmentliste scrollt den aktuellen Abschnitt in den sichtbaren Bereich. Rampen zeigen Watt- und Prozentbereich, zum Beispiel `100–140 W · 50–70 %`.
- **Test:** `run-test-v174-ride-hud.js`. `run-test-v172-ride-hud.js` und `run-test-v1650-botwatt.js` prüfen die wieder sichtbare Fahrerliste und das höhere Profil.
- **sw.js:** VERSION = App-Version.

## v0.17.2 – 31.12.2026 (Schlankes Fahrt-HUD und Segmentleiste)

- **Fahrt-HUD:** Nur noch Watt, Kadenz, Tempo, Zeit und das aktuelle Segment (Name, Zielwatt, Rest). Puls, Distanz, Steigung, Höhe, Fahrerliste, Karte und Zusatzbanner sind ausgeblendet; Distanz, Höhe, Puls und Fahrer stehen in der Pause. Die Zeit-Kachel behält den Restzeit-Umschalter.
- **Segmentleiste:** Unten ersetzt eine schlanke Leiste das Höhenprofil. Jeder geplante Workout- bzw. Streckenabschnitt ist ein Block nach Länge, Höhe und Farbe nach Intensität; aktuelle Position und aktuelles Segment sind markiert. Nach `vt-elev-ready` zeichnet die Leiste die Streckenabschnitte mit den neuen DEM-Steigungen neu.
- **Anstrengung:** Die bestehende Anstrengung (`R.int` / Setup-Vorschau) skaliert Zielwatt sowie Balkenhöhe und -farbe sofort, während der Fahrt und in der Vorschau.
- **Test:** `run-test-v172-ride-hud.js`. `run-test-v1650-botwatt.js` prüft die Fahrerliste nicht mehr als sichtbares HUD-Element.
- **sw.js:** VERSION = App-Version.

## v0.17.1 – 31.12.2026 (Rüetschberg: Höhenprofil aus swissALTI3D)

- **Höhe/Steigung (Rüetschberg):** `r.el` / `r.gr` aus swissALTI3D entlang der Fahrbahn – leicht geglättet (Median5 + Fenster 5 zweimal), nicht aus GPX/BRouter. Trainer (`gradeAt` → FTMS) und HUD nutzen dieselben Werte. Nach dem DEM-Tausch: Profil/Hm/Routenliste neu (`prepCanvases`, `vt-elev-ready`).
- **Gotthard / Brienzersee:** GPX-Höhe (Tunnel/Galerie/Felshang); DEM nur fürs Gelände-Mesh. Bei Steigungs-Sprüngen >3 %/10 m leichte Nachglättung (`geoPolishGrades`).
- **Rüetschberg-Referenz:** ~22,3 km, ca. **314 Hm**, max. Steigung ca. **12–13 %** (wie geo.admin). Hm-Abweichung < 5 %, keine Steigungs-Sprünge > 3 % auf 10 m; alle Geo-Strecken: Gotthard maxG ≤ 12 %, Brienzersee ≤ 14 % (`run-test-v171-geo-elev.js`).
- **Credits:** Routenbeschreibung behält `OSM/BRouter (ODbL) · © swisstopo` bzw. `Landschaft: © swisstopo, BAFU, BFS`.

## v0.17.0 – 29.12.2026 (3D-Grafik: swisstopo-Gelände, Streaming und Rüetschberg-Runde)

- **Gelände:** swissALTI3D-DEM und SWISSIMAGE-Orthofoto für Gotthard, Brienzersee und die neue Rüetschberg-Runde (Eschlikon – Bichelsee – Aadorf); © swisstopo. Gebäude und Wald aus Orthofoto/OSM (ODbL), Bichelsee auf echter Seehöhe mit Reflexion und freiem Seeblick.
- **Streaming:** Bis 3 km Landschaft voraus, Ringpuffer entlang der Vorausstrecke (kein Nachladen innerhalb 300 m nach 1,2 km Vorspulen), zeitlich gedeckelte Aufbauarbeit, LOD-Kette und weiche Sprung-Überblendung bei Positionswechseln.
- **Wald:** CC0-Fotobillboards (Poly Haven `hi_imp_*`) statt Low-Poly-Kugeln auf allen drei Geo-GPX-Strecken; Laub- und Nadelbäume nach Höhenlage gemischt, Bodenkontakt. Shader wie hi-gfx (lin→Licht→srgb), Quad −1…1 mit vollem Atlas-UV, harter Alpha-Schnitt und Deckungs-Mipmaps ohne dunkle Kartenkanten; keine Mesh-/i11-Kegel mehr. Foto-Budget 72 (phone3d Stufe 0, renderMs unter 10 ms). Ersatzgrafik behält Fallback-Bäume für die Bodenprüfung.
- **Rüetschberg:** Neue GPX-Runde (BRouter fastbike, ODbL), ~22,3 km / 286 Hm, highway-abhängige Fahrbahnbreite, Geo-Assets ≲10 MB.
- **Stabilität:** Statistik-Pfeiltasten setzen `scrollTop` zuverlässig; `run-test-v1649.js` ohne `scrollIntoView`-Ersatz. Versionsprüfungen akzeptieren 0.17.x.
- **sw.js:** VERSION = App-Version.

## v0.16.148 – 29.12.2026 (Hi-Gfx: Überblendung bei Positions-Sprüngen)

- **Sprung:** Klick ins Höhenprofil, Demo-Seek oder Weiterfahren einer gesicherten Fahrt: bei einem Positionswechsel um mehr als die Pufferlänge (oder wenn der Puffer am Ziel fehlt) kurz auf Dunst/Schwarz überblenden (ca. 300–600 ms), den Landschaftspuffer am Ziel synchron vorbauen und erst dann einblenden.
- **Test:** `run-test-v16148-hi-jump.js` springt auf 5 Positionen je Strecke und prüft, dass danach innerhalb 300 m kein Objekt neu erscheint.

## v0.16.147 – 29.12.2026 (Hi-Gfx Streaming und LOD see/coast/alp)

- **Vorladen:** Geländestücke samt Vegetation liegen bis zu 3 km voraus bereit. Beim regulären Streckenstart füllt ein Ladebildschirm den Puffer. Danach baut eine zeitlich gedeckelte Leerlauf-Aufgabe nach.
- **Sichtweite:** Bäume und Häuser reichen bis an den Horizont, der Dunst setzt weiter hinten voll ein.
- **LOD-Kette:** Vegetation nah als räumliches Modell aus gekreuzten Flächen, mittel vereinfacht, fern als Billboard. Häuser nah als volle GLB-Modelle, mittel vereinfacht, fern als Billboard.
- **Überblendung:** LOD-Wechsel und Erscheinen in der Ferne werden per Raster-Überblendung (Dither) weich eingeblendet.
- **Performance:** Geländestücke entstehen nur in der Leerlaufzeit und nicht im Bild. Ferne Vegetation wird gebündelt und zwischengespeichert. Nach einem WebGL-Kontextverlust werden die Streaming-Puffer verworfen und neu aufgebaut.
- **Test:** `run-test-v16147-hi-stream.js` spult die Kamera vor und prüft ≥ 2 km Landschaft voraus sowie dass innerhalb 300 m kein Objekt neu erscheint.

## v0.16.144 – 29.12.2026 (3D-Grafik: echtes Gelände und Luftbilder von swisstopo)

- **Geodaten:** Gotthard und Brienzersee liegen auf dem Höhenmodell swissALTI3D mit Luftbildern SWISSIMAGE (© swisstopo). Die vorverarbeiteten Kacheln in `assets/geo/` decken einen Korridor von ±2.5 km ab und werden mit der Entfernung gröber. `tools/gen-geo.py` erzeugt sie; Anleitung in `docs/GEODATEN.md`.
- **Darstellung:** Luftbild als Grundfarbe in der Ferne, PBR-Detailtexturen für Gras, Fels und Schnee in der Nähe. ACES-Tonkurve, CC0-HDRI-Himmel, weiche Schatten von Gelände und Modellen, Höhendunst.
- **Strasse:** Die eingebauten Strecken folgen jetzt genau der GPX-Linie (höchstens 1 m Ausrundung). Das Gelände schliesst nahtlos an die Fahrbahn an.
- **Bodenhaftung:** Bäume, Häuser, Leitplanken und Steine stehen 10 cm im neuen Gelände. GLTF-Bäume werden vom Gelände verdeckt.
- **Voraus:** Gelände, Strasse und Vegetation stehen 3 km voraus bereit. Nach dem Vorspulen erscheint nichts Neues innerhalb von 300 m. Test: `tests/run-test-v16144-geo.js`.
- **Credits:** Quellenangaben mit © swisstopo in den Einstellungen.
- **Rückfall:** Solange die Kacheln laden oder fehlen, bleibt die bisherige Grafik aktiv.
- **sw.js:** VERSION = App-Version.

## v0.16.142 – 29.12.2026 (3D-Grafik: Gotthard Quaternius-GLTF-Nadelbäume)

- **Fix:** Gotthard (`32-gfx-gpx.js`): Quaternius-CC0-Nadelbäume als echte GLTF-Meshes im MeshStandard-Overlay; RawShader-Pines nur Fallback.
- **Gelände und Strasse:** Die ganze Strecke liegt auf einem gemeinsamen Höhenfeld, das auch zwischen den Kehren zusammenhängt. Fahrbahn ~6.3 m mit weissen Rand- und Mittellinien, texturiertem Kies-Bankett und daneben Alpwiese und Fels. Die Stahl-Leitplanke ist durchgehend und steht talseitig.
- **Bodenhaftung:** Bäume, Häuser, Büsche, Steine und Leitplanken-Pfosten stehen mit ihrem tiefsten Punkt (BBox-Min) 10 cm im Gelände-Mesh. Bei den GLTF-Bäumen sitzt der Ursprung jetzt auf dem Stammfuss. Test `run-test-v16134-boden.js`: Abstand Fuss–Terrain über 0.2 m = FAIL.
- **Keine schwebende Strasse:** Bei km 10.4 hing ein ferner Strassenabschnitt im Himmel, weil die Strasse deutlich weiter gezeichnet wurde als das Gelände darunter. Ein gröberes Ferngelände reicht jetzt bis in den Dunst, und Strassenabschnitte werden nur gezeichnet, wenn darunter Gelände steht. In sehr engen Kehren faltet sich die Fahrbahn-Innenseite nicht mehr über den Gegenschenkel.
- **Test:** `run-test-v16142-strasse.js` prüft jedes Strassen-Vertex der ganzen Strecke gegen GPX- und Terrainhöhe (Abweichung über 1 m = FAIL).
- **sw.js:** VERSION = App-Version.

## v0.16.140 – 29.12.2026 (3D-Grafik: Brienzersee und Thunersee)

- **Befund:** Die eingebaute Strecke Meiringen–Spiez (`ch_brienzersee`) zeigte Kegelberge, zufällige Häuser und Wasser auf der rechten Seite über die ganze Länge, auch im Haslital ohne See.
- **Fix:** Neue dünne Schicht `33-gfx-gpx-see.js` über `32-gfx-gpx.js` (gleiche CC0-Texturen, gleicher Shader, gleiche Stahl-Leitplanke). Gelände quer zur Strecke und ferne Berge aus dem Höhenmodell, Brienzersee, Thunersee und Aare an ihrer echten Lage und Höhe, Wald aus der Landeskarte, rund 3300 Häuser an ihren Standorten (mindestens 12 m ab Strassenmitte), Leitplanken nur an Hang und Ufer, keine Zäune. Dunkle Terrain-Schürze und Balkon-Querbalken entfernt; Dächer ohne Terrakotta-Rot. Asphalt mit sichtbarer Körnung, hellere Rand-/Mittellinien, Kiesstrand am Ufer. Gotthard, see/coast/alp und Fantasie unverändert.
- **Bodenhaftung:** Bäume, Büsche, Gras, Häuser und Leitplanken werden auf die exakte Höhe des Gelände-Meshes gesetzt (tiefster Punkt 10 cm eingesenkt). Ohne Gelände darunter entfällt das Objekt. Nadelbäume sind nicht mehr grau eingefärbt, Laubkronen ohne Kachelmuster. Ferne Bäume haben Stämme, Haussockel reichen an jeder Ecke ins Gelände. Test `run-test-v16134-boden.js`: Abstand Fuss–Terrain über 0.2 m = FAIL.
- **Daten:** `33-gfx-gpx-brienzersee-daten.js` (rund 100 KB, offline). Höhen, Wald und Gewässer © swisstopo, Seen © BAFU, Gebäude GWR © BFS.
- **Version:** 0.16.140 (nach Hi-Gfx 0.16.136 auf main).
- **sw.js:** VERSION = App-Version.

## v0.16.136 – 29.12.2026 (Hi-Gfx Realismus see/coast/alp)

- **Bodenkontakt:** Bäume, Häuser, Leitplanken, Boote und Steine stehen auf dem gezeichneten Geländedreieck. Fuss = Unterkante der Bounding-Box, 10 cm eingesenkt.
- **Realismus:** CC0-PBR-Texturen von Poly Haven (max. 1024 px), HDRI-Himmel, ACES-Tonemapping, Distanzdunst und texturierte Fernhügel.
- **Vegetation:** Vorbeleuchtete Impostoren aus Poly-Haven-Modellen, per Instancing mit LOD. Häuser bleiben GLB-Modelle.
- **Performance:** Geometrie und Instanzen werden einmal pro Geländestück gebaut. Weiche Schatten nur in Kameranähe. Qualität «Niedrig» nutzt die Basis-Darstellung.
- **Leitplanken:** Nur auf steilen Alp-Abschnitten ausserhalb der Dörfer, durchgehend parallel neben der Fahrbahn.
- **Autos:** Keine geparkten Autos auf Hi-Gfx-Strecken. Fahrer bleiben deckend.
- **Test:** `run-test-v16136-hi-ground.js` prüft, dass kein Fuss mehr als 0.2 m vom Gelände abweicht.
- **sw.js:** VERSION = App-Version, neue Hi-Gfx-Texturen in der Gfx-Liste.

## v0.16.133 – 29.12.2026 (Fantasie-Gfx: Schatten, dichteres Unterholz, Canyon-Tiefe, Dunst)
- **Schatten:** FAN3-InstancedMeshes werfen Soft-Schatten; die Shadow-Map deckt nur die Nähe um die Fahrer ab.
- **Vegetation:** dichteres Unterholz auf Wald und Canyon, mehr Gras und Sträucher am Fahrbahnrand.
- **Canyon:** Felswände mit echter Tiefe (Vorsprünge, Nischen, Schichten) statt flacher Platten.
- **Dunst:** stärkerer Ferndunst auf Gelände und GLTF-Modellen.
- **Unverändert:** see/coast/alp, GPX, HUD, Sensoren, Physik.

## v0.16.131 – 29.12.2026 (Fantasie-Gfx Nacharbeit: GLTF-Unterholz, Gras, Licht)
- **Wald:** Sträucher, Farne, Grasbüschel und bemooste Felsen als GLTF-Modelle zusammen mit den Nadelbäumen auf beiden Strassenseiten; einzelne Quaternius-Laubbäume (`MapleTree_1.glb`, grünes Laub). Mit aktivem FAN3 stehen hinten Nadelbaum-LOD-Modelle statt einfacher Kronenformen; Büsche sind ausgedünnt, damit sie lockerer wirken. Autos am Strassenrand entfallen.
- **Canyon:** rotes Geröll aus Quaternius-Felsen sowie gedämpfte Wüstensträucher und trockene Grasbüschel (entsättigte Blatt-Textur) am Fuss der Felswände; Box-Felsen und Füllbüsche am Wandfuss entfallen, solange FAN3 läuft. Kakteen als runde Säulen.
- **Fix:** Alle Quaternius-Modelle stehen aufrecht (Export-Rotation des Nodes wird aufgehoben); Poly-Haven-Modelle werden nicht mehr gekippt. Grasmodell ohne UVs erhält einen Höhenverlauf. Props bleiben ortsfest und werden per Instancing gezeichnet. FAN3 wird vor dem Leeren des Tiefenpuffers gezeichnet, damit Gelände und Felswände Modelle korrekt verdecken und keine Bäume über der Strasse erscheinen.
- **Boden/Licht:** Waldboden mit Moos-, Laub- und Feinstruktur; Canyon-Sand mit Kies und Felsanteil; zusätzlicher Ferndunst auf Gelände und GLTF-Modellen; Overlay-Licht folgt der Tageszeit.
- **Unverändert:** see/coast/alp, GPX, HUD, Sensoren, Physik; Canyon ohne GLTF-Felsplatten.

## v0.16.128 – 29.12.2026 (Fantasie-Gfx: echte Quaternius-Nadelbäume)
- **Wald-Nadelbäume:** Quaternius PineTree_1/3 (CC0) als MeshStandard-Overlay (FAN3); Blatt-Material `*_Leaves` bekommt die Nadel-Textur (Alpha-Cut). GLTF bleibt nach der Z-up-Korrektur aufrecht (Yaw in YXZ). Sichtbare Strecke wird zuerst bestückt, sonst lag das Budget hinter der Kamera. Ferne Füllbäume nutzen das LOD-Mesh statt Pyramiden; Fantasie-Chunks auch bei Low-Quality mit Sprites.
- **Canyon:** RawShader-Felswände bleiben; GLTF-Felswände werden nicht zusätzlich gesetzt (dunkle Platten). rock_09 wird auf lesbare Grösse skaliert; Props mit negativem Pivot sitzen auf dem Boden.
- **Assets:** `tools/gen-fan-pine-lod.js` / `32b-fan-pine-lod.js`; Overlay mit Fehler-Fallback für SwiftShader.
- **Assistent:** Nach der Community-Health-Probe öffnet sich der Wizard erneut, falls der 50-ms-Start noch in der spekulativen Sperre lag (grösseres Fantasie-Bundle).
- **Test:** `run-test-v16115-com-copy` mockt `/api/strava/*`, damit der 404-Toast den Kopieren-Toast nicht überschreibt. `run-test-v16128-fan3-server.js` prüft `server/server.js`: alle Modelle HTTP 200, Service Worker aktiv, FAN3-Fahrt nach Login.
- **Unverändert:** see/coast/alp, GPX, HUD, Sensoren, Physik; Canyon ohne neue Leitplanken/Bretter.

## v0.16.126 – 29.12.2026 (3D-Grafik: Gotthard Quaternius-Pines/Felsböschung)

- **Fix:** Gotthard (`32-gfx-gpx.js`): Quaternius-CC0-Nadelbäume mit voller Krone (keine kahlen Stammspitzen), helles Alpingeröll (`rock_boulder_dry_*`), verzinkte Leitplanke nur auf Boden-Ebenen (nicht Over), abwärts Felsböschung auch unter höheren Serpentinen. see/coast/alp und Fantasie-Assets unverändert.
- **sw.js:** VERSION = App-Version; Gotthard-Texturen optional im Offline-Cache.

## v0.16.124 – 29.12.2026 (Fantasie-Gfx Review: Kamera-Anstieg, Laub, keine Bretter)

- **Community-Server/SW:** `assets/` und `vendor/jsm/` ausliefern (sichere Endungen, kein Traversal); Dockerfile kopiert `assets/`; SW precacht Kern per `addAll`, Gfx-Texturen einzeln mit catch (CI: kein Hang an `serviceWorker.ready`).
- **Canyon-Kamera:** Verfolger-Y snapt bei Höhenfehler >0.85 m und klemmt ≥ Fahrbahn+1.35 m – Physik läuft bei Render-Stalls weiter, XZ-only-Snap reichte im Anstieg nicht.
- **Wald-Laub:** Vertexgrün ohne Atlas/Y-Noise; Nadelkronen ohne gestapelte Röcke (keine Ring-Streifen).
- **Geländer/Bretter:** keine Guards/Rails/Fence/Schilder; Wald ohne helle Bordstein-/Walk-Streifen am Fahrbahnrand.
- **Fahrer:** Beine/Velo voll deckend (AUTO-Meshes ohne Asphalt-Textur-Missklassifikation).
- **Canyon:** weichere Fels-Oberkante; mehr Geröll und Sträucher am Fuss.
- **Texturen:** Quaternius-Laub/Rinde/roter Fels im RawShader + Offline-Cache.

## v0.16.123 – 29.12.2026 (Fantasie-Gfx: dichterer Wald/Canyon, CC0-Assets, hellere Fahrer)

- **Wald/Canyon:** hellgrauer PBR-Asphalt, dichtere fanTree/fanPine, geschichtete Canyon-Felsen, i11-Kegel/schwebebende Felsen entfernt; helleres Fahrer-Shading + Bodenschatten-Näherung.
- **Assets (CC0):** Quaternius-Kiefern/Büsche/Gras/Felsen + Texturen; Poly Haven fern/shrub/rock_face inkl. LICENSE. MeshStandard-GLTF-Overlay vorbereitet, vorerst deaktiviert (`FAN3_ENABLE=0`, Second-Pass/SwiftShader).
- **Noch nicht Skeku / nicht merge-fertig.**

## v0.16.122 – 28.12.2026 (Fantasie-Gfx Nacharbeit: heller Asphalt, dichter Wald, Canyon-Fels, GLTF)
- **Fix:** Waldrunde und Canyon deutlich aufgehellt (kein schwarzer Asphalt, keine matschigen Fahrer). Grauer AmbientCG-Asphalt, helleres Licht ohne Doppel-Tonemap auf RawShader. Waldrunde: dichte Laub-/Nadelbäume, Büsche, Farne, Unterholz, Chalets in Lichtungen. Canyon: geschichtete rote Felswände, Geröll, Sträucher, keine schwebenden Kegel. CC0-GLTF-Props (Poly Haven fern/shrub/rock/rock_face) als MeshStandard-Overlay mit Schatten und ACES; Import-Map für Three.js. HUD, Sensoren, Physik, Einladung, see/coast/alp und GPX unverändert.

## v0.16.121 – 28.12.2026 (3D-Grafik: Fantasie-Strecken wald + canyon)
- **Befund:** `wald` und `canyon` blieben Low-Poly (Kegelbäume, flacher Asphalt, spärliche Props) und lagen klar hinter der Skeku-Vorlage sowie hinter den Hi-Gfx-Strecken see/coast/alp.
- **Fix:** Neues Modul `32-gfx-fantasie.js` nur für `wald` und `canyon` (keine Änderung an see/coast/alp oder GPX). CC0-Texturen (Poly Haven): Asphalt, Gras, Dach, Putz, Holz, Fels, Sand inkl. Lizenzhinweis. Texturierter RawShader mit Materialcodes (PBR-ähnlich), ACES-Tone-Mapping, Dunst. Waldrunde: dichte Laub-/Nadelbäume ohne Kegel-Instanzen, Chalets in Lichtungen, Laternen/Autos, Metall-Leitplanken nur in Steilstellen. Canyon: Felsen, Kakteen, Sand/Fels-Boden, Leitplanken an Rampen, keine Zäune auf der Spur. Fahrer-Mesh wie Hi-Gfx. HUD, Sensoren, Physik, Einladung unverändert.
- **sw.js:** VERSION = App-Version; Texturen im Offline-Cache.

## v0.16.119 – 28.12.2026 (3D-Grafik: Hi-Gfx für 3 Strecken)
- **Befund:** Die stilisierte Landschaft (flache Flächen, Kegelbäume, spärliche Props) wirkt neben modernen Indoor-Cycling-Apps blass. Auftrag: mindestens 2–3 Strecken deutlich ansprechender, ohne Fremd-Assets und ohne Performance-Bruch auf Handy/TV. Nach Review: grosse einfarbige Kästen an der Spur, kaum lesbare Dächer/Fenster, unsichtbare Autos, flache Vegetation und zu einfache Fahrer.
- **Fix:** Hi-Gfx für `see`, `coast` und `alp`. Kompakte Häuser/Chalets mit Satteldach, Überstand, Fenstern/Läden/Tür und variablen Fassaden/Ziegeldächern, mind. ~11 m abseits der Fahrbahn (keine Anschnitte vor der Kamera, nichts auf der Spur). Trottoir, weisse Kanten, Laternen, sichtbare parkierte Autos (sparsam), Leitplanken, niedrige Steinmauern, Ortsschilder. Vielfältigere Büsche/Bäume und Böschungsflecken. Auf Hi-Gfx-Strecken detaillierteres Fahrer-Mesh (Helm/Trikot/Handschuhe); Yaw und Pedalrichtung unverändert. Übrige Strecken unverändert. Alles prozedural. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Demo, Community, Einladung, Admin, Serverdaten, Puls-/Wattzonen, Strava-Catch-up und 2D bleiben. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.118 – 28.12.2026 (Einstellungen: eigene Wattzonen)
- **Befund:** Leistungszonen kamen nur aus der FTP (55/76/91/106/121 %). Die Wattbereiche der Zonen sollen selbst gesetzt werden können, nicht nur die FTP – analog zu den eigenen Pulsgrenzen aus v0.16.114.
- **Fix:** Unter FTP und der Zonen-Vorschau (`#setPowZones`) editierbare Grenzen für Z2–Z6-Beginn (Stepper, 20–800 W, streng steigend). Anzeige als Bereiche (Z1 unter …, Z2 …–…, Z6 ab …). Ohne eigene Grenzen bleibt die %-Berechnung; FTP aktualisiert dann die Zonen. Nach manueller Änderung speichert `vt.settings.powBounds` die Grenzen und gilt für HUD (`pZone`), Fahrten-Zonenzeit, Summary/Detail/Statistik (`zones()`) und die Vorschau – FTP überschreibt sie nicht mehr. «Aus FTP berechnen» löscht die eigenen Grenzen. Ungültige Eingaben werden verworfen. Pulszonen, Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Einladungspflicht, Admin-Wiederherstellung, Community und Serverdaten-Zugang bleiben. Backup/Import behält gültige `powBounds`. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.117 – 28.12.2026 (Serverdaten-Zugang für den Betreiber)
- **Befund:** Der Betreiber brauchte einen eigenen Zugang zu den auf dem Server gespeicherten Fahrten – einsehen, welcher Community-Nutzer welche Strecken gefahren hat, und falsch erstellte Einträge löschen. Das bestehende Community-Admin (Einladen/Nutzer) zeigt keine Fahrtdetails und ist nicht dasselbe.
- **Fix:** Separater Zugang unter `/?serverdaten=1`, geschützt durch `ADMIN_PASSWORD` aus der Server-Umgebung (nicht im Repo). Fehlt die Variable, ist der Zugang aus (503, keine Daten). Login mit zeitkonstantem Passwortvergleich, Rate-Limit, serverseitige Sitzung (Bearer). Liste gruppiert nach Nutzer inkl. gelöschter Einträge; Löschen ist Soft-Delete (`deleted_at`) wie bei Nutzer-Löschung, damit Sync nichts wiederherstellt. Community-Login, Einladungspflicht, Recovery, Pairing und App-Admin bleiben unverändert. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.116 – 28.12.2026 (Community: nur mit Einladung auf SERVE_APP)
- **Befund:** Auf indoorwatt.jahmann.ch (App vom Community-Server) konnte man die App ohne Einladung nutzen; die Community-Adresse verwirrte. Ohne Login speichert der Server zwar nichts, aber die App war offen. Nutzer-Cap 5 war für eine kleine eingeladene Runde eng.
- **Fix:** Wenn die App vom Community-Server kommt (`SERVE_APP` / Health `serveApp`), gilt ein einfacher Einstieg: Einladungscode + Anzeigename → Beitreten. Ohne gültige Einladung und ohne bestehende Anmeldung keine App-Nutzung; Server lehnt Join/Upload ohne Auth weiter ab. Kein «Community-Server»-Adressfeld für Eingeladene. Schon Mitglied: Pairing-QR vom Einstieg; bestehendes Konto (Admin) über Pairing oder einmalige Wiederherstellung – Einladung legt immer ein neues Mitglied an (kein zweiter Admin). Admin bleibt DB-Flag; Admin-Einladungen nur CLI; letzter Admin nicht entfernbar. Kopieren von Code/Link bleibt. `MAX_USERS` Standard/Obergrenze 20 (weiter per Env). Selbst gehostete statische App ohne Community-Server bleibt offline nutzbar. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, eigene Pulszonen und Catch-up-Grenze bleiben. Test-Mindestversionsprüfungen numerisch (verGte). Startseite angemeldeter Nutzer mit gespeicherten Fahrten wird beim Laden ohne Fehler gezeichnet.
- **sw.js:** VERSION = App-Version.

## v0.16.115 – 28.12.2026 (Community: Codes/Links kopieren)
- **Befund:** In der Community werden Einladungs- und Pairing-Codes als Text gezeigt, ohne Kopieren-Knopf. Auf dem Handy ist Markieren und Kopieren umständlich.
- **Fix:** «Kopieren»-Knöpfe neben dem Einladungscode und dem Einladungslink in `#comInvBox`, neben dem Pairing-Code während dem Warten auf ein anderes Gerät, und neben dem Pairing-Code in der Bestätigungsnotiz (`#comPairAsk`), wenn dort ein Code steht. Clipboard-API in sicherem Kontext, sonst Fallback wie `copyFallback` / `copyLog` in `08-sensoren.js`. Toast «Code kopiert» bzw. «Link kopiert»; bei Fehlschlag Text markieren und Hinweis zum langen Drücken. Knöpfe touch-tauglich (`min-height: 44px`). Einladen, Admin-Regeln und Wiederherstellung unverändert; keine Secrets in Logs. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.114 – 28.12.2026 (Einstellungen: eigene Pulszonen)
- **Befund:** Pulszonen kamen nur aus Max. Puls (60/70/80/90 %). Die Pulsbereiche der Zonen sollen selbst gesetzt werden können, nicht nur der Max-Puls.
- **Fix:** Unter Max. Puls und der Zonen-Vorschau (`#setHrZones`) editierbare Grenzen für Z2–Z5-Beginn (Stepper, 40–240 bpm, streng steigend). Anzeige als Bereiche (Z1 unter …, Z2 …–…, Z5 ab …). Ohne eigene Grenzen bleibt die %-Berechnung; Max-Puls aktualisiert dann die Zonen. Nach manueller Änderung speichert `vt.settings.hrBounds` die Grenzen und gilt für HUD (`hZone`), Fahrten-Zonenzeit, Summary/Detail/Statistik (`zones()`) und die Vorschau – Max-Puls überschreibt sie nicht mehr. «Aus Max-Puls berechnen» löscht die eigenen Grenzen. Ungültige Eingaben werden verworfen. Leistungszonen, Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben. Backup/Import behält gültige `hrBounds`. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.113 – 28.12.2026 (Startseite: Höhenmeter vs. Vorwoche)
- **Befund:** Die Startseiten-Wochenkarte (`#homeWeekGoal`) vergleicht seit v0.16.104/v0.16.110 Trainingszeit und Distanz mit der Vorwoche, nicht aber die Höhenmeter – obwohl gespeicherte Fahrten `elev` (Hm) haben.
- **Fix:** Zusätzliche Zeilen unter den bestehenden Vergleichen: «Höhenmeter diese Woche: N Hm» und – wenn die Vorwoche mindestens eine gespeicherte Fahrt hat – «Höhenmeter gegenüber Vorwoche: N Hm mehr/weniger» bzw. «gleich» (`fmtWeekElevVsPrev16113`, Summe aus `weekStats(...).elev`, Vorwoche mit `weekStats(rides, Date.now()-7*86400000)`, Mo–So lokal). Gleich bei gleichen gerundeten ganzen Hm. Ohne Fahrt diese Woche und ohne Vorwoche entfallen die Höhenmeter-Zeilen; ohne Vorwoche nur der Vergleich. Minuten-/Distanz-Vergleich, Wochenziel, Rest, Fahrtenliste, Speicherchips und «Letzte Fahrt» bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.112 – 28.12.2026 (Zusammenfassung: Distanz vs. Vorwoche)
- **Befund:** Seit v0.16.110/v0.16.111 vergleichen Startseiten-Wochenkarte und Verlauf-Wochenzeile die Distanz dieser Woche mit der Vorwoche. Die Wochenziel-Zeile in der Zusammenfassung nach einer Fahrt (`#sumWeekGoal`) zeigte nur den Minuten-Vergleich, nicht die Distanz.
- **Fix:** `#sumWeekGoal` zeigt zusätzlich denselben Distanz-Vergleich «Distanz gegenüber Vorwoche: X.X km mehr/weniger» bzw. «gleich» (`fmtWeekDistVsPrev16110`, Distanz aus `weekStats(...).distKm`, Vorwoche mit `weekStats(rides, Date.now()-7*86400000)`). Eine Nachkommastelle, Punkt als Dezimaltrennzeichen; gleich bei gleichen gerundeten Werten. Nur wenn die Vorwoche mindestens eine Fahrt hat; sonst entfällt die Distanzzeile wie die Minutenzeile (kein Fehler). Minuten-Vergleich, Wochenziel, Rest, Speicherung, Strava-Status und bestehende Vergleichszeilen bleiben. Die Distanzvergleiche auf Startseite und im Verlauf bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.111 – 28.12.2026 (Verlauf-Wochenzeile: Distanz vs. Vorwoche)
- **Befund:** Seit v0.16.110 vergleicht die Startseiten-Wochenkarte die Distanz dieser Woche mit der Vorwoche. Die Wochenzeile im Verlauf (`#histWeekBar`) zeigte nur den Minuten-Vergleich, nicht die Distanz.
- **Fix:** `#histWeekBar` zeigt zusätzlich denselben Distanz-Vergleich «Distanz gegenüber Vorwoche: X.X km mehr/weniger» bzw. «gleich» (`fmtWeekDistVsPrev16110`, Distanz aus `weekStats(...).distKm`, Vorwoche mit `weekStats(rides, Date.now()-7*86400000)`). Eine Nachkommastelle, Punkt als Dezimaltrennzeichen; gleich bei gleichen gerundeten Werten. Nur wenn die Vorwoche mindestens eine Fahrt hat; sonst entfällt die Distanzzeile wie die Minutenzeile (kein Fehler). Minuten-Vergleich, Wochenziel-Rest, Fahrtenliste, Speicherchips und «Letzte Fahrt» bleiben. Bei Verlaufssuche weiterhin alle gespeicherten Fahrten für den Vergleich (`allReal`), wie die Wochenzeile schon. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.110 – 28.12.2026 (Startseite: Distanz vs. Vorwoche)
- **Befund:** Die Startseiten-Wochenkarte (`#homeWeekGoal`) vergleicht seit v0.16.104 die Trainingszeit mit der Vorwoche, nicht aber die Distanz – obwohl `weekStats().distKm` bereits vorliegt.
- **Fix:** Zusätzliche kompakte Zeile unter dem Minuten-Vergleich: «Distanz gegenüber Vorwoche: X.X km mehr/weniger» bzw. «gleich» (`fmtWeekDistVsPrev16110`, Distanz aus `weekStats(...).distKm`, Vorwoche mit `weekStats(rides, Date.now()-7*86400000)`). Eine Nachkommastelle, Punkt als Dezimaltrennzeichen; gleich bei gleichen gerundeten Werten. Nur wenn die Vorwoche mindestens eine Fahrt hat; sonst entfällt die Distanzzeile wie die Minutenzeile (kein Fehler). Minuten-Vergleich, Wochenziel, Rest, Fahrtenliste, Speicherchips und «Letzte Fahrt» bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.109 – 28.12.2026 (Verlauf: Letzte Fahrt vor X Tagen)
- **Befund:** Die Startseite zeigt seit v0.16.107, wie viele Kalendertage die neueste gespeicherte Fahrt her ist. Im Verlauf (`#history`) fehlte diese kompakte Orientierung unter der Wochenzeile.
- **Fix:** Kompakte Zeile `#histLastAgo` direkt unter `#histWeekBar` und vor `#histList`: «Letzte Fahrt: heute», «Letzte Fahrt: gestern» oder «Letzte Fahrt: vor … Tagen» (`newestRideMs16107`, `fmtLastRideAgo16107`; Kalendertage in lokaler Zeit, nicht 24-Stunden-Blöcke). Massgeblich ist die Fahrt mit dem spätesten gültigen Datum, nicht die Array-Position. Ohne gespeicherte Fahrt oder ohne gültiges Datum entfällt die Zeile (kein Fehler). Wochenzeile, Vorwochen-Vergleich, Speicherchips, Fahrtenliste und die Startseiten-Zeile «Letzte Fahrt» bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.108 – 28.12.2026 (Statistik: Letzte 8 Wochen vs. Vorwoche)
- **Befund:** Die Statistik-Karte «Letzte 8 Wochen» (`#statWeek8Card`) zeigt Balken und die aktuelle Woche in Minuten oder TSS, aber nicht, ob diese Kalenderwoche mehr oder weniger als die Vorwoche war – anders als Startseite, Verlauf und Zusammenfassung seit v0.16.104–106.
- **Fix:** Kompakte Zeile unter dem Kartenkopf: «Gegenüber Vorwoche: … min/TSS mehr/weniger» bzw. «gleich» (`fmtWeekVsPrev16108`, gleiche Mo–So-Wochen wie die Balken). Folgt dem Minuten-/TSS-Tab und aktualisiert sich beim Umschalten. Nur wenn die Vorwoche mindestens eine Fahrt hat; sonst entfällt die Zeile (kein Fehler). Balken, Tabs, Wochenziel und die Vergleichszeilen auf Startseite/Verlauf/Zusammenfassung bleiben. Fahrtenliste, Speicherchips und «Letzte Fahrt: …» bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.107 – 28.12.2026 (Startseite: Letzte Fahrt vor X Tagen)
- **Befund:** Die Startseite listet die letzten Fahrten (`#homeRides`), sagt aber nicht, wie lange die letzte gespeicherte Fahrt her ist – unpraktisch beim Indoor-Training mit Wochenrhythmus.
- **Fix:** Kompakte Zeile in `#homeRides`: «Letzte Fahrt: heute», «Letzte Fahrt: gestern» oder «Letzte Fahrt: vor … Tagen» (Kalendertage in lokaler Zeit, nicht 24-Stunden-Blöcke). Massgeblich ist die Fahrt mit dem spätesten gültigen Datum, nicht die Array-Position. Ohne gespeicherte Fahrt oder ohne gültiges Datum entfällt die Zeile (kein Fehler). Fahrtenliste, Speicherchips, Wochenziel und Vorwochen-Vergleich bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.106 – 28.12.2026 (Zusammenfassung: Trainingszeit vs. Vorwoche)
- **Befund:** Seit v0.16.104/v0.16.105 vergleichen Startseiten-Wochenkarte und Verlauf-Wochenzeile die Trainingszeit dieser Woche mit der Vorwoche. Die Wochenziel-Zeile in der Zusammenfassung nach einer Fahrt (`#sumWeekGoal`) zeigte diesen Vergleich noch nicht.
- **Fix:** `#sumWeekGoal` zeigt denselben kompakten Vergleich «Gegenüber Vorwoche: … min mehr/weniger» bzw. «gleich» (`fmtWeekVsPrev16104`, `weekStats` mit Vorwochen-Zeitpunkt). Nur wenn die Vorwoche mindestens eine gespeicherte Fahrt hat; sonst entfällt die Zeile (kein Fehler). Wochenziel, Restminuten, Speicherung, Strava-Status und bestehende Vergleichszeilen bleiben. Die Vergleiche auf Startseite und im Verlauf bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.105 – 28.12.2026 (Verlauf-Wochenzeile: Trainingszeit vs. Vorwoche)
- **Befund:** Seit v0.16.104 vergleicht die Startseiten-Wochenkarte die Trainingszeit dieser Woche mit der Vorwoche. Die Wochenzeile im Verlauf (`#histWeekBar`) zeigte diesen Vergleich noch nicht.
- **Fix:** `#histWeekBar` zeigt denselben kompakten Vergleich «Gegenüber Vorwoche: … min mehr/weniger» bzw. «gleich» (`fmtWeekVsPrev16104`, `weekStats` mit Vorwochen-Zeitpunkt). Nur wenn die Vorwoche mindestens eine gespeicherte Fahrt hat; sonst entfällt die Zeile (kein Fehler). Wochenziel, Restminuten und bestehende Verlaufsinhalte bleiben. Die Startseiten-Zeile aus v0.16.104 bleibt. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.104 – 28.12.2026 (Wochenkarte: Trainingszeit vs. Vorwoche)
- **Befund:** Die Startseiten-Wochenkarte zeigt Fahrten, Zeit, Distanz und Wochenziel, aber nicht, ob diese Woche mehr oder weniger trainiert wurde als letzte Woche.
- **Fix:** Kompakte Zeile unter dem Wochenziel-Balken in `#weekCard` / `#homeWeekGoal`: «Gegenüber Vorwoche: … min mehr/weniger» bzw. «gleich» (Mo–So, gleiche Minutenrechnung wie `weekStats`). Ohne gespeicherte Fahrt in der Vorwoche entfällt die Zeile (kein Fehler). Wochenziel, Restminuten, Fahrtenzahl, Distanz und TSS bleiben. Speicher-/Sync-Hinweise auf der Startseite bleiben sichtbar. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.103 – 28.12.2026 (Beste Ø je Strecke: Fahrtenanzahl + Datum)
- **Befund:** Die Statistik-Karte «Beste Ø je Strecke» zeigt seit v0.16.102 Streckenname und beste Ø-Leistung, aber nicht, wann dieser Bestwert gefahren wurde und wie viele Fahrten auf der Strecke liegen.
- **Fix:** Jede Zeile zeigt zusätzlich die Anzahl der gezählten Fahrten und das Datum der Fahrt mit der besten Ø-Leistung (Schweizer Kurzformat, z. B. 28.12.2026). Gezählt werden dieselben Fahrten wie bisher (≥2 mit endlicher Ø). Bei gleicher bester Ø das Datum der neuesten dieser Fahrten; fehlt/ungültig das Datum, bleibt die Zeile ohne Datum. Sortierung, Leermeldung, persönliche Bestwerte, Wochenziel, Verlauf «Best Ø» und Vergleichszeilen bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.102 – 28.12.2026 (Statistik: Beste Ø je Strecke)
- **Befund:** Der Verlauf kennzeichnet seit v0.16.101 den aktuellen Streckenbestwert der Ø-Leistung. In der Statistik gibt es persönliche Bestwerte für 1/5/20 Minuten, aber keine Übersicht der besten Ø-Leistung je Strecke.
- **Fix:** Kompakte Karte «Beste Ø je Strecke» in `#stats` (`#statRouteBestCard`): pro Strecke die höchste Ø-Leistung unter den gespeicherten Fahrten. Nur Strecken mit mindestens zwei Fahrten mit endlicher Ø-Leistung (gleiche Regel wie Verlauf «Best Ø»). Fahrten ohne Strecke oder ohne endliche Ø werden ignoriert. Sortierung: höchste Ø zuerst, bei Gleichstand Streckenname. Ohne passende Strecke: kurzer Hinweis «Noch kein Streckenvergleich möglich». Persönliche Bestwerte, Wochenziel, Verlaufskennzeichnung und Vergleichszeilen bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.101 – 28.12.2026 (Verlauf: Streckenbest Ø kennzeichnen)
- **Befund:** Seit v0.16.100 zeigen Zusammenfassung und Detail, ob eine Fahrt die bisher beste Ø-Leistung auf derselben Strecke ist. Im Verlauf fehlte diese Kennzeichnung – die Liste lässt sich nicht nach Bestleistungen durchsehen.
- **Fix:** Jede Verlaufszeile zeigt kompakt «Best Ø», wenn ihre Ø-Leistung der aktuelle Streckenbestwert unter allen gespeicherten Fahrten derselben Strecke ist (einschliesslich späterer Fahrten). Gleichstand: alle mit derselben besten Ø kennzeichnen. Nur eine Fahrt auf der Strecke, ohne Strecke oder ohne endliche Ø: keine Kennzeichnung. Speicherung, Strava-Status, Wochenziel und die Vergleichszeilen in Zusammenfassung/Detail bleiben. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (verGte).
- **sw.js:** VERSION = App-Version.

## v0.16.100 – 28.12.2026 (Beste Ø-Leistung auf derselben Strecke)
- **Befund:** Zusammenfassung und Detail vergleichen eine Fahrt mit der letzten früheren Fahrt auf derselben Strecke (v0.16.98/v0.16.99), aber nicht mit der bisher besten Ø-Leistung auf dieser Strecke – unpraktisch, wenn die letzte Fahrt schwach und eine frühere stark war.
- **Fix:** Kompakte Bestwert-Zeile in Zusammenfassung (`#sumRouteBest`) und Detail (`#detRouteBest`): «Bisher beste Ø-Leistung auf dieser Strecke» oder «Ø … W unter bester früherer Leistung». Nur frühere gespeicherte Fahrten derselben Strecke zählen (aktuelle Fahrt nicht als Vorgänger). Ohne frühere Fahrt keine Bestwert-Zeile. Die bestehende Zeile «Gegenüber letzter Fahrt» bleibt. Speicherung, Strava-Status, «Zur Community», Wochenziel und «Nochmal fahren» bleiben sichtbar. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode. Test-Mindestversionsprüfungen numerisch (damit 0.16.100 > 0.16.99).
- **sw.js:** VERSION = App-Version.

## v0.16.99 – 28.12.2026 (Detail: Vergleich zur letzten Fahrt auf derselben Strecke)
- **Befund:** Seit v0.16.98 vergleicht die Zusammenfassung nach einer Fahrt Zeit/Distanz/Ø Leistung mit der letzten früheren gespeicherten Fahrt auf derselben Strecke. In der Detailansicht einer gespeicherten Fahrt im Verlauf fehlte dieser Vergleich.
- **Fix:** Die Detailansicht (`#detRouteCmp`) zeigt dieselbe kompakte Vergleichszeile wie die Zusammenfassung (`findPrevSameRoute1698` / `fmtRouteCmp1698`). Label auf Deutsch: «Gegenüber letzter Fahrt:» (auch in der Zusammenfassung statt «Vs.»). Ohne frühere Fahrt auf derselben Strecke keine Zeile und kein Fehler. Speicherung, Strava-Status, «Zur Community» und «Nochmal fahren» bleiben sichtbar und unverändert. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Wochenziel-Rest und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode.
- **sw.js:** VERSION = App-Version.

## v0.16.98 – 28.12.2026 (Zusammenfassung: Vergleich zur letzten Fahrt auf derselben Strecke)
- **Befund:** Nach einer Fahrt sieht man die Werte dieser Fahrt und den Wochenziel-Rest, aber nicht, ob man auf derselben Strecke schneller oder stärker war als beim letzten Mal.
- **Fix:** Nach einer gespeicherten Fahrt zeigt `#sumRouteCmp` eine kompakte Vergleichszeile gegenüber der letzten früheren gespeicherten Fahrt auf derselben Strecke (Zeit länger/kürzer, Distanz weiter/kürzer, Ø Leistung stärker/schwächer, jeweils mit Differenz). Ohne frühere Fahrt auf derselben Strecke keine Zeile und kein Fehler. Demo-Fahrten werden nicht gespeichert und erzeugen keinen Vergleich. Wochenziel, Speicherung, Strava-Status und «Zur Community» bleiben sichtbar und unverändert. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode.
- **sw.js:** VERSION = App-Version.

## v0.16.97 – 28.12.2026 (Zusammenfassung: Wochenziel-Rest wie Startseite)
- **Befund:** Startseite, Statistik-Wochenkarte und Verlauf-Wochenzeile zeigen seit v0.16.95/v0.16.96, wie viel noch bis zum Wochenziel fehlt. Die Zusammenfassung nach einer Fahrt (`renderSummary`) zeigte das noch nicht.
- **Fix:** Nach einer gespeicherten Fahrt zeigt `#sumWeekGoal` kompakt die gefahrene Zeit dieser Woche und solange das Ziel nicht erreicht ist «noch …» aus `weekStats().leftMin` (dieselbe Zahl wie Startseite/Verlauf). Ist es erreicht: «✓ Wochenziel erreicht» ohne Rest. Speicherung, Strava-Status und «Zur Community» bleiben sichtbar und unverändert. Keine neue grosse Ansicht. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode.
- **sw.js:** VERSION = App-Version.

## v0.16.96 – 28.12.2026 (Verlauf: Wochenziel-Rest wie Startseite)
- **Befund:** Startseite und Statistik-Wochenkarte zeigen seit v0.16.95, wie viel noch bis zum Wochenziel fehlt. Die Wochenzeile im Verlauf (`#histWeekBar`) zeigte Fahrzeit/TSS/Sterne und den Balken – aber nicht die Restzeit.
- **Fix:** `#histWeekBar` zeigt dieselbe Restangabe «noch …» aus `weekStats().leftMin`, solange das Wochenziel nicht erreicht ist. Ist es erreicht, bleibt der erreichte Stand ohne Rest. Keine neue Ansicht. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Speicherstand, «Zur Community», Strava-Status und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode.
- **sw.js:** VERSION = App-Version.

## v0.16.95 – 28.12.2026 (Wochenziel: Restminuten auf der Startseite)
- **Befund:** Die Wochenkarte auf der Startseite zeigte Prozent und gefahrene Zeit (`X / Ziel · %`), aber nicht, wie viel noch bis zum Wochenziel fehlt – unpraktisch beim Indoor-Training mit Wochenziel.
- **Fix:** Solange das Wochenziel nicht erreicht ist, zeigt `#homeWeekGoal` klar «noch …» (Restminuten). Ist es erreicht, bleibt «✓ Wochenziel erreicht». Dieselbe Restangabe in der Wochenkarte (`#weekCard` / `#homeWeekGoal`), keine neue Ansicht. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Speicherstand, «Zur Community», Strava-Status und Catch-up-Grenze bleiben; kein Einladungs-CTA, kein Wiederherstellungscode.
- **sw.js:** VERSION = App-Version.

## v0.16.94 – 28.12.2026 (Zur Community aus Speicherhinweis)
- **Befund:** Zusammenfassung, Verlauf, Detail, Startseite und Datensicherung zeigen den bestätigten Speicherstand. Wenn die Community-Anmeldung fehlt, stand dort «Community-Anmeldung fehlt» – ohne Weg zur bestehenden Community-Ansicht. Ohne Anmeldung bleiben Fahrten lokal und der automatische Strava-Upload kann nicht laufen.
- **Fix:** Überall, wo der Speicherhinweis «Community-Anmeldung fehlt» sagt, führt «Zur Community» zur bestehenden Community-Ansicht (anmelden am bestehenden Konto oder bereits angemeldetes Gerät nutzen). Kein Einladungs-CTA, kein Wiederherstellungscode und kein Recovery-Link in diesen Hinweisen. Navigation pausiert die Fahrt nicht und täuscht keinen Upload vor; ohne Anmeldung weiterhin ehrlich «nur auf diesem Gerät». Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Strava-Status und Catch-up-Grenze bleiben.
- **sw.js:** VERSION = App-Version.

## v0.16.93 – 28.12.2026 (Datensicherung: Server vs. nur Gerät)
- **Befund:** Zusammenfassung, Verlauf, Detail und Startseite («Letzte Fahrten») zeigen den bestätigten Speicherstand (`_syncAt`). Unter Einstellungen → Datensicherung sah man nur die Anzahl Fahrten – nicht, ob sie auf dem Server oder nur auf diesem Gerät liegen.
- **Fix:** Datensicherung zeigt «X auf dem Server · Y nur auf diesem Gerät» anhand desselben bestätigten Stands (`_syncAt`) – kein vorgetäuschter Server-Erfolg. Ohne Community-Anmeldung: klar «Fahrten liegen nur auf diesem Gerät – Community-Anmeldung fehlt» (kein Einladungs-CTA, kein Wiederherstellungscode). Angemeldet mit fehlenden Uploads: «Abgleichen» über bestehenden Sync, ohne zusätzlichen Strava-Catch-up. Backup sichern/laden, Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Strava-Status und Catch-up-Grenze bleiben.
- **sw.js:** VERSION = App-Version.

## v0.16.92 – 28.12.2026 (Startseite: Speicherort unter Letzte Fahrten)
- **Befund:** Zusammenfassung, Verlauf und Detail zeigen seit v0.16.89–v0.16.91 den bestätigten Speicherstand (`_syncAt`). Unter «Letzte Fahrten» auf der Startseite fehlte dieser Stand – unklar, ob die letzten Fahrten auf dem Server liegen.
- **Fix:** Jede Zeile unter «Letzte Fahrten» zeigt denselben bestätigten Stand wie Verlauf/Detail (✓ Server / Upload / nur Gerät) – kein vorgetäuschter Server-Erfolg. Ohne Anmeldung: kurzer Hinweis «Fahrten liegen nur auf diesem Gerät – Community-Anmeldung fehlt» (kein Einladungs-CTA, kein Wiederherstellungscode). Klick auf eine Zeile öffnet weiterhin das Detail. Der Speicherstand der Startseite wird auch bei ausgeblendeter Startseite aktualisiert, insbesondere nach dem Abmelden oder bei fehlender Anmeldung. Sensoren, Anstrengung, Mitte-Menü, Zeit-Toggle, Strava-Status und Catch-up-Grenze bleiben.
- **sw.js:** VERSION = App-Version.

## v0.16.91 – 28.12.2026 (Detail: Speicherort wie Zusammenfassung)
- **Befund:** Zusammenfassung und Verlauf zeigen seit v0.16.89/v0.16.90 den bestätigten Speicherstand (`_syncAt`). In der Detailansicht einer später geöffneten Fahrt fehlte dieser Stand – unklar, ob die Fahrt auf dem Server oder nur lokal liegt.
- **Fix:** Detail zeigt denselben Stand wie Zusammenfassung/Verlauf (✓ Server / Upload / nur Gerät) – kein vorgetäuschter Server-Erfolg. Angemeldet und noch nicht auf dem Server: «Erneut versuchen». Ohne Anmeldung: klar «nur auf diesem Gerät» + Anmeldung fehlt (kein Einladungs-CTA, kein Wiederherstellungscode in der UI). Strava-Status in Detail bleibt; Catch-up-Grenze unverändert.
- **sw.js:** VERSION = App-Version.

## v0.16.90 – 28.12.2026 (Verlauf: Speicherort pro Fahrt + Abgleich)
- **Befund:** Nach dem Speichern zeigt die Zusammenfassung den Speicherort (`_syncAt`). Im Verlauf war weiterhin unklar, welche Fahrten auf dem Server liegen und welche nur lokal.
- **Fix:** Jede Verlaufszeile zeigt denselben bestätigten Stand wie die Zusammenfassung (✓ Server / Upload / nur Gerät) – kein vorgetäuschter Server-Erfolg. Angemeldet mit fehlenden Uploads: Hinweis + «Abgleichen». Ohne Anmeldung: klar «Fahrten liegen nur auf diesem Gerät» (kein Einladungs-CTA). Summary-Status, Self-Host, Recovery und Strava-Catch-up bleiben.
- **sw.js:** VERSION = App-Version.

## v0.16.89 – 27.12.2026 (Speicherort sichtbar: Server / Upload / nur Gerät)
- **Befund:** Nach dem Speichern war unklar, ob die Fahrt auf dem Server liegt oder nur lokal. Ohne Anmeldung auf dem eigenen Community-Server (SERVE_APP) wirkte Community wie «Server-Adresse fehlt», obwohl Origin schon passt.
- **Fix:** Zusammenfassung zeigt klar «Auf dem Server», «Wird hochgeladen …» oder «Nur auf diesem Gerät» (mit Hinweis bei fehlender Anmeldung). Nach Speichern wird der Sync angestossen; Fehler mit «Erneut versuchen», Erfolg erst nach echtem Upload (`_syncAt`). Ohne laufenden Upload und ohne Bestätigung: «Noch nicht auf dem Server» mit Retry. Self-Host: kein Adress-Feld solange Origin geprüft/gesetzt; ohne Token klar «Anmeldung fehlt – Fahrten nur lokal», mit Hinweis auf das bestehende Konto. Origin-Vorbelegung und Admin-Recovery bleiben; kein offener Admin-Login; Einladungen nur für angemeldeten Admin.
- **sw.js:** VERSION = App-Version.

## v0.16.88 – 27.12.2026 (Admin-Wiederherstellung ohne neuen Nutzer)
- **Befund:** Ohne Token zeigt Community nach Origin-Vorbelegung nur «Neu hier?». Normale/Admin-Einladung legt einen neuen Nutzer an – Fahrten hängen dann nicht am bestehenden Admin. Pairing braucht ein zweites angemeldetes Gerät.
- **Fix:** Einmalige Wiederherstellung (`create-recovery` / `POST /api/recover`): neues Gerät am bestehenden Nutzer, kein neuer User. Link nur mit Geheimcode (nicht öffentlich). Nach Login: stashierte Daten unter `u<id>.*` werden übernommen und per Sync hochgeladen. «Andere Server-Adresse» stashiert vorher wie Abmelden.
- **sw.js:** VERSION = App-Version.

## v0.16.87 – 27.12.2026 (Community-Origin vorbelegt, Sync nach Fahrt)
- **Befund:** Unter Community musste eine Server-Adresse eingetragen werden; Einladungen fehlten. Gespeicherte Fahrten lagen nur lokal (`rides` auf dem Server ohne die heutige Fahrt). Ohne `vt.com.url` ist `comOn()` falsch → kein Sync, keine Admin-Einladung.
- **Fix:** Läuft die App vom Community-Server (`/api/health` → `indoorwatt-community`), wird `location.origin` automatisch als Server-URL gesetzt (ohne manuelles Feld). «Andere Server-Adresse» setzt `noSelf`. Nach Login/Start/Online: `syncFull` holt lokale Fahrten nach, die noch fehlen. Strava-Catch-up-Grenze und «bereits ready/duplicate» bleiben – keine erneute Strava-Sendung für manuell hochgeladene Fahrten.
- **sw.js:** VERSION = App-Version.

## v0.16.86 – 27.12.2026 (Kein zweiter Strava-POST solange processing)

- **Befund:** Nach Offline-Ende und Online-Catch-up zählte v1649 `ups=6` statt `1`. Upload antwortete mit `processing` (ohne `activityId`); Catch-up und Flush reihten die Fahrt erneut ein und POSTETen mehrfach (endRide, Summary, online, verzögerter Flush).
- **Fix:** `stravaUploadInFlight` – bei `pending`/`uploading`/`processing` weder Catch-up noch erneuter Upload-POST; Status-Poll bis `ready` bleibt. Einmal nachholen und Direkt-Upload nach `endRide(true)` unverändert. Catch-up-Grenze `STRAVA_CATCHUP_MIN_START=1798404600000` bleibt.
- **sw.js:** VERSION = App-Version.

## v0.16.85 – 27.12.2026 (Upload/Sync auch bei angemeldetem Gerät absichern)

- **Befund:** `last_seen` 20:01 heisst nur: danach kein gültiger Geräte-Request. `comOn()` fehlend ist möglich, aber unbewiesen. Geprüft: Wrapper, Timeouts, pagehide, SW, STRAVA.loaded/connected.
- **Lücken:** Sync-Queue erst nach 300 ms; `syncFlushQueue` brach still ab wenn schon ein Flush lief; kein Flush bei pagehide; Strava nutzte ggf. veraltetes `connected` vom Start.
- **Fix:** Fahrt sofort in Sync-Queue; Flush nachziehen wenn busy; pagehide/visibility Flush für Sync und Strava (lastRide nur bei Catch-up-Grenze oder Direkt-Upload nach endRide); nach `endRide` Strava-Status neu laden. Catch-up-Grenze bleibt 21:50 Zürich; kein Upload ohne Anmeldung.
- **sw.js:** VERSION = App-Version.

## v0.16.84 – 27.12.2026 (Community-Anmeldung sichtbar, Strava nach Login)

- **Befund:** `strava_uploads` 0, `last_seen` 20:01, Fahrt nicht in `rides` → kein authentifizierter Request vom fahrenden Gerät. Server-Strava (Auto an, Refresh gültig) reicht nicht: `comOn()` braucht `vt.com` URL+Token **auf diesem Gerät**. FIT-Download ist lokal und braucht keine Anmeldung.
- **Fix:** Login-Hinweis auch für Fahrten vor Catch-up-Grenze. Nach Community-Login sofort Sync + Strava-Catch-up/Flush. SW-Register mit `updateViaCache:'none'` und sofortigem `update()` (skipWaiting weiter nur per Tippen). Catch-up-Grenze bleibt 27.12.2026 21:50 Zürich; kein Upload ohne Anmeldung.
- **sw.js:** VERSION = App-Version.

## v0.16.83 – 27.12.2026 (Strava-Upload nach Speichern wirklich anstossen)

- **Befund:** Nach dem Speichern kam kein authentifizierter Request an (`strava_uploads` 0, `last_seen` 20:01). Eine mögliche Client-Ursache: `renderSummary` vor den Nachläufen – wirft sie, entfallen Upload und Sync. Nicht als einzige bewiesene Ursache.
- **Fix:** `endRide` fängt Summary-Fehler ab; Strava- und Sync-Wrapper nutzen `finally`. Nach Speichern sofort Upload anstossen (`stravaMaybeAutoAfterRide`, unabhängig von der Catch-up-Grenze). Catch-up lokaler Fahrten nur ab 27.12.2026 21:50 Europe/Zurich (kein FIT-Export-Marker; manuell hochgeladene heutige Fahrt nicht nachholen). Bereits `ready`/`duplicate` nicht erneut. Ohne Community-Anmeldung Toast, kein erfundener Upload.
- **sw.js:** VERSION = App-Version.

## v0.16.82 – 27.12.2026 (Strava Auto-Upload zuverlässig)

- **Strava Auto-Upload:** Community-Anmeldung ist Pflicht (`comOn`); ohne Login Toast. Warteschlange bleibt bei Auth-/Netz-/FIT-Fehlern (kein stilles Verwerfen). FIT-Bau mit mehreren Retries + Fallback. Nach Fahrtende sichtbarer Start/Fehler.
- **Server:** Upload-Versuch wird *vor* Token-Refresh in `strava_uploads` geschrieben – abgelaufener Refresh hinterlässt eine Fehlerzeile + Audit statt 0 Zeilen. Status meldet `accessExpired`/`accessExpiresAt`.
- **Community-Sync:** Sync-Fehler nach Fahrtende als Toast.
- **sw.js:** VERSION = App-Version.

## v0.16.81 – 27.12.2026 (Menü ohne Pause, Anstrengung wirkt, Strava-Auto)

- **Mitte-Menü:** Tippen auf leere Bildmitte zeigt die Touch-Leiste (Pause / ± Anstrengung / …), die Fahrt läuft weiter. Pause erst über den Pause-Knopf. Nochmal tippen oder Timeout blendet das Menü aus.
- **Anstrengung:** ± (Touch & Pfeiltasten) steuert immer `R.int` (40–150 %, 10er-Schritte), nicht mehr wirkungsloses `S.diff` bei Pedalen ohne FTMS. Watt-Training: Ziel-Watt proportional (140→126 bei 90 %). Freie Fahrt: virtuelle Steigung × Anstrengung (tiefer = leichter). FTMS-Neigung berücksichtigt `R.int` ebenfalls.
- **Strava Auto-Upload:** Warteschlange wird nicht mehr gelöscht, wenn (noch) nicht verbunden. Nach Fahrtende: Status laden, Upload anstossen, Fehler/Reconnect sichtbar. Summary holt ausstehende Uploads nach. FIT-Share aus v0.16.80 bleibt.
- **Beibehalten:** Crawl-Floor an Steigungen, Runden entfernt, Zeit-Toggle, Pedal-Reconnect, Demo, Landschaft.
- **sw.js:** VERSION = App-Version.

## v0.16.80 – 27.12.2026 (Ride-Feedback: Steigung, Anstrengung, Menü, Zeit)

- **Physik:** Bei pedallender Leistung (≥ 25 W) immer etwas Vortrieb – kein Stillstand mehr an steilen Rampen (z. B. Brienz) bei 100–110 W; gilt für dich und die Bots.
- **Anstrengung:** ± %-Steuerung skaliert die Ziel-Watt im Watt-Training (100 % = Vorgabe, 90 % = −10 %). Toast zeigt «Anstrengung … % · Ziel … W»; Workout-HUD-Steuerung ist tippbar (`pointer-events`).
- **Pause-Menü:** Touch-Leiste in der Mitte ist nicht mehr dauerhaft sichtbar. Tippen auf die freie Bildmitte (Canvas) öffnet das Pause-Menü.
- **Runden:** Manuelle Rundenzeiten und der Runden-Knopf entfernt (sinnlos auf einer Route).
- **Zeit-Kachel:** Tippen (oder L) wechselt zwischen vergangener Zeit und Restzeit, wenn eine Restzeit existiert (feste Dauer oder Workout).
- **Strava/FIT:** FIT-Export nutzt `application/vnd.ant.fit` und Web Share (Android kann an die Strava-App reichen). Automatischer Upload bleibt über Community-Server + Strava-OAuth (`STRAVA_CLIENT_ID`/`SECRET` + «Mit Strava verbinden»); ohne das kein Fake-Erfolg.
- **Beibehalten:** Pedal-Reconnect, Dauerwahl, Demo, Kurven-Glättung, Fahrer/Kurbel, 3D-Landschaft.
- **sw.js:** VERSION = App-Version.

## v0.16.79 – 27.12.2026 (index.html an src angleichen)

- **Build:** `index.html` mit `node build.js` neu erzeugt – eine Zeile in `btFailUI` (Diagnose-Log) wich von `src/js/08-sensoren.js` ab; CI «index.html passt nicht zu src/» behoben. Pedal-Reconnect-Verhalten unverändert (v0.16.78).
- **sw.js:** VERSION = App-Version (Cache-Bust nach dem Sync).

## v0.16.78 – 27.12.2026 (Garmin Rally: hängendes Verbinden)

- **Bluetooth:** Hängendes `gatt.connect()` (typisch Chrome/Android nach dem 2. Verbinden der Pedale) bricht nach 12 s ab → Status «Fehler», Knopf wieder «Verbinden», nächster Tipp öffnet die Geräteauswahl. Tippen während «verbinde …» bricht ab statt denselben Versuch zu wiederholen. Beim Reset immer `gatt.disconnect()` (auch ohne `connected`), damit der hängende Aufbau freigegeben wird. Kurze Pause nach Trennen 1 s.
- **Beibehalten:** Pulsgurt, Dauerwahl v0.16.77, Demo, Kurven-Glättung, Fahrer-Fixes, 3D-Landschaft.
- **sw.js:** VERSION = App-Version.

## v0.16.77 – 27.12.2026 (Freie Fahrt: Trainingsdauer wählen)

- **Setup:** Bei Freier Fahrt grosse Dauer-Auswahl (20 / 30 / 45 / 60 / 90 min oder ohne feste Dauer). Letzte Wahl bleibt gespeichert.
- **Fahrt:** Restzeit im HUD; bei Erreichen der Zeit Toast «Zeit erreicht» und automatisches Speichern/Beenden. Workouts mit eigener Länge unverändert.
- **sw.js:** VERSION = App-Version.

## v0.16.76 – 27.12.2026 (Kurven weicher, Demo-Start mit Fahrern, Profil-Seek)
- **Kurven:** Fahrer (inkl. eigener) drehen weicher mit der Strasse – Richtung zwischen Segmenten interpoliert + kurze zeitliche Yaw/Pitch-Glättung. Kein Extra-Yaw; Räder/Kurbel unverändert `wAng=(o.d||0)/.336`, `ph=-ph`. Landscape = v0.16.74.
- **Demo-Start:** Kein Countdown; erstes Bild zeigt schon Startansicht mit Fahrergruppe.
- **Demo-Profil:** Tippen auf das untere Höhenprofil springt die Demo an diese Streckenposition (Route-Auswahl bleibt).
- **sw.js:** VERSION = App-Version.

## v0.16.74 – 27.12.2026 (Kehren: gestaffelte Berge mit Tiefe)

- **Gotthard ~km 14.60–14.80:** Zwei km-gegate Staffel-Grate (nah + Mittel) mit Lappen-Kontur, Tal-Einschnitt dazwischen und etwas mehr Fern-Himmel; nahe Flächen dunkler, ferne etwas luftiger – erkennbare Schichten statt einer grünen Masse. Gate weiter aus bei 15.10 / 11.38 / Küste / Wald.
- **Beibehalten:** v0.16.73-Vorgrat-Idee (kmW), Fahrer-Fixes, Demo-Routenwahl. Kein Deploy.

## v0.16.73 – 27.12.2026 (Kehren: Vorgrat nur ~km 14.60–14.80)

- **Gotthard:** Ring-Vorgrat (cmp77-Retarget rr≈950/rel≈280) mit Distanz-Gate kmW ≈14500–14950; aus bei 15.10 / 11.38 / Küste / Wald. Geschwungene Kontur, kein Spike, kein nah-links Klumpen. Baseline-Absenkung unverändert.
- **sw.js:** VERSION = App-Version.

## v0.16.72 – 27.12.2026 (Landscape zurück auf v0.16.69)

- **Revert v0.16.71:** Böschungs-Nadelbäume/Felsen inkl. `roadMin` 5.2 und Distanz-Tiefenfarbe entfernt.
- **Revert v0.16.70 Landscape:** Mittelband-Höhe, Vorberge, Chunk-Flecken, Ring-VS/Uniforms und ungated Mittelhang-Nadelbäume zurück – Anstieg km 11.38 und Kehren wieder wie v0.16.69.
- **Beibehalten:** Fahrer-Fixes (kein Extra-Yaw, gerade Kamera, `wAng=+d/r`, `ph=-ph`), Demo-Routenwahl. Kein Deploy.

## v0.16.71 – 27.12.2026 (Kehren: Tiefencues ohne Silhouette) – zurückgezogen

- Böschungsprops + Distanzfarbe – regressierte Phone 15.10/14.80 und Anstieg 11.38; in v0.16.72 revertiert.

## v0.16.70 – 26.12.2026 (Kehren: Mittelband-Grate, Vorberge näher)

- **Gotthard-Kehren:** Mittelband im Ring-Shader behält Grate (`midL` senkt Weiches, nicht Spitzen); Nahzone sanfter; ferne Kette etwas tiefer für Himmel. Vorberge näher/höher, linkes Mittelband-Terrain etwas höher mit Wiesen-/Felsflecken und zusätzlichen Nadelbäumen – Staffelung ohne Curtain/Skirt/Fill.
- **Geschützt:** Anstieg km 11.38 (gdn≈0), Küste und Wald unverändert. Gerade Kamera, kein Extra-Yaw, `wAng=+d/r`, `ph=-ph` und Demo-Routenwahl bleiben.

## v0.16.69 – 26.12.2026 (Kurbel/Beine vorwärts, Räder wieder +d/r)

- **Räder:** Vorzeichen aus v0.16.68 zurück auf `wAng=+(o.d)/.336`. `mRX(+a)` bewegt die Felgenoberkante nach +Z (Vorwärts).
- **Kurbel/Beine:** In `drawRiderLegs11` die lokale Phase negieren (`ph=-ph`), gespeicherte Kadenz-Phase unverändert. Pedale und `mRX(-ph)` bleiben zueinander ausgerichtet; steigende Phase bewegt das Top-Pedal nach +Z.
- **Eigener Fahrer:** Extra-Yaw-Entfernung aus v0.16.68 bleibt (kein `+0.14`).

## v0.16.68 – 26.12.2026 (Fahrer geradeaus, Räder vorwärts)

- **Eigener Fahrer:** Extra-Yaw `+0.14` aus v0.16.67 entfernt – Modell wieder parallel zur Spur wie die anderen. Verfolger-Kamera bleibt mittig gerade hinter dem Fahrer (kein Seitenversatz).
- **Räder:** fälschlich auf `−d/r` gestellt (korrigiert in v0.16.69). Kurbel/Beine blieben rückwärts (korrigiert in v0.16.69).

## v0.16.67 – 26.12.2026 (gerade Verfolger-Kamera, Demo-Route, Kehren-Staffelung)

- **Kamera:** Verfolger (Phone/Desktop/Kehren/Hoch hinten) immer gerade hinter dem Fahrer – kein seitlicher Versatz (−1.05 m), kein Phone-Lens-Shift (`Pm[8]`), kein Rechtsziel in Desktop-Kehren.
- **Demo:** Vor dem Start erscheint eine Routenwahl mit allen Setup-Routen (inkl. GPX). Auswahl wird getrennt von der echten Fahrt gespeichert (`vt.demoRoute`). Handyfreundlich als Bottom-Sheet.
- **Gotthard km 15.10:** Linker Vorderhang gestaffelt (Mittelband, Vorberge, Bäume/Büsche, Wiesenflecken) ohne Curtain/Skirt/Fill und ohne stärkeren Rechtsblick. Phone-Fahrer bleibt voll sichtbar. Anstieg 11.38, Küste, Wald geschützt.
- **CI-Fixes** aus dem vorherigen Commit bleiben (Community-Feed, Fahrerlisten-Layout, Bot-Watt-Version).

## v0.16.66 – 26.12.2026 (beige Vorhang weg, Landscape = v0.16.64)

- **Gotthard-Kehren:** Schürze + linke Vorhang-Kette aus v0.16.65 entfernt (beige Wand, Löcher, Überhänge). Gelände/Ring/Bank wieder wie v0.16.64 (grün/grau gestaffelte Berge, Himmel). Phone-Kamera in Kehren bleibt welt-hinter dem Fahrer (15.10 nicht abgeschnitten). Desktop-Kehren: nur Framing (leichter Rechtsblick + FOV), kein Fill-Mesh. Anstieg 11.38, Küste, Wald unverändert.
- **Workout-HUD:** unverändert (volle Danach-Kadenz, kein Duplikat).
- **CI:** Community-Feed nach Beitritt neu laden (Fahrten waren schon hochgeladen, die Seite zeigte «Noch keine Fahrten»). Fahrerliste mit W/kg bleibt auf Desktop über der Minikarte und auf dem Handy über dem Simulator-Hinweis. Der Bot-Watt-Test prüft die aktuelle Version statt fest 0.16.50.

## v0.16.65 – 26.12.2026 (Kehren: Extent/Framing statt Shader-Höhe)

- **Gotthard-Kehren (Framing/Extent):** Kamera in Kehren welt-hinter dem Fahrer; Schürze + Vorhang-Kette (Regression: beige Wand). Bank stark abgesenkt. Anstieg/Küste/Wald Gate ≈0.
- **Workout-HUD:** unverändert aus v0.16.64.

## v0.16.64 – 26.12.2026 (Kehren: linker Rand geschlossen, HUD ohne Duplikat)

- **Gotthard-Kehren:** Abfahrt+Kehren öffnen links Himmel und gestaffelte Kulisse (wie km 11.38): ferne Kette und linke Vorberg-/Wandmasse absenken, nah-links grünes Dreieck dämpfen – kein Hochziehen am Bildrand (keine grüne Wand), kein leerer Wiesenrand. Phone-Kamera weiter + links, Ziel etwas rechts, leichter Lens-Shift. Anstieg km 11.38 unverändert (gdn≈0).
- **Workout-HUD:** Danach-Chip umbricht (Watt·Kadenz ohne «U/min»), Kadenz vollständig lesbar. Die doppelte «Danach: …»-Fusszeile unter den Chips entfällt; Countdown («Gleich in … s») bleibt.

## v0.16.63 – 25.12.2026 (Kehren ohne grüne Wand, 2D-Landschaft weg, HUD konsistent)

- **Gotthard-Kehren:** Die linke Vorberg-Anhebung aus v0.16.61 (Ursache der grünen Wand / wenig Himmel) ist zurück. In Abfahrt+Kehren senken wir ferne Gipfel sanft ab für Himmel und gestaffelte Kulisse; linker Bildrand weich, keine Wand. Linke Böschung in engen Kehren flach auslaufen, ohne Vorderhang aufzurichten. Anstieg km 11.38, Küste und Wald unverändert geschützt (gdn≈0).
- **Kein 2D-Landschafts-Fallback:** Bei WebGL-/3D-Fehler nur noch Meldungsfläche + HUD/Karten. `_renderFail` statt `_render2d`; 2D-Sprite-Zeichner (`SPR.tree`/…) entfernt. Tore, Profil, HUD, Workouts, Demo, Server-Sync und `M6API` bleiben.
- **Workout-HUD (aus v0.16.62):** Jetzt/Danach und Banner teilen Name + Dauer + Watt/Kadenz; Live-Ziel wie `#zbTgt` bei Rampen.

## v0.16.62 – 25.12.2026 (Workout-HUD: Abschnittsnamen konsistent)

- **Jetzt/Danach-Chips & Fusszeile:** Abschnittsname + Dauer + Watt/Kadenz überall gleich. «Jetzt» nutzt dasselbe Live-Ziel wie `#zbTgt`/`#zbCad` (Rampen nicht mehr als Spanne vs. Momentanwert). «Danach»-Chip und `#zbNext` teilen dieselbe Zeile; `#zbNext` trägt wieder das Präfix «Danach:», damit der nächste Name nicht wie der aktuelle wirkt (v0.16.61-Regression neben dem Abschluss-Banner).

## v0.16.61 – 25.12.2026 (nur 3D, Kehren-Kulisse, spielerische Intervall-Ziele)

- **2D-Ansicht entfernt:** Schalter in Touchbar, Demo-Leiste und Desktop-Knopf, Einstellung «Ansicht 2D/3D» und Taste V sind weg. Die App startet immer in 3D; alte gespeicherte `v3d=0`-Werte öffnen in 3D. Geteilte Teile bleiben (Tore/`gates1610`, Profil/Karte, HUD, Workouts, Demo, Server-Sync, `M6API`). Fehlt WebGL2 oder bricht 3D ab, erscheint eine klare Notmeldung statt schwarzem Bildschirm – HUD und Training laufen weiter.
- **3D-Kehren (Gotthard):** Linke Vorberge werden bildschirmseitig angehoben (weniger Himmelsspalt). Linke Böschung in engen Kehren flacher, Fernstreifen weggelassen (weniger Vorderhang-Dreieck bei km 15.10). Anstieg km 11.38, Küste und Wald geschützt. Offen: linker Bildrand in den Kehren kann je nach Kamerawinkel noch abrupter wirken – weiter iterieren.
- **Intervall-Ziele spielerischer:** Im Workout-Banner sind Watt- und Kadenz-Ziel des aktuellen Abschnitts gemeinsam sichtbar; «Jetzt»/«Danach»-Chips zeigen Dauer plus Watt- und Kadenz-Ziel des nächsten Abschnitts. Das Zwift-Tor am Intervallende beschriftet ebenfalls beide Ziele.

## v0.16.58 – 25.12.2026 (Server-Speicherung Variante B)

- Trainings- und Nutzerdaten liegen auf dem Server, das Gerät behält eine lokale Kopie. Keine Migration.
- Der Startfehler `M6API is not defined` aus v0.16.57 bleibt behoben.

## v0.16.57 – 25.12.2026 (schwarzer Bildschirm beim Start behoben)

- Die seit v0.16.52 fehlende Zeile `var M6API=...` ist wieder da. Ohne sie brach der Start mit `M6API is not defined` ab, und die Seite blieb schwarz.

# Changelog – IndoorWatt

## v0.16.56 (2026-12-25, nur lokal)
- **Mehr Himmel in den Gotthard-Kehren:** ferne Alpenberge in den Blickrichtungen von km 14.50 und 15.10 abgesenkt, bis 40 %. Dort ist der Himmel wieder ein breites Band, die Kulisse bleibt gestaffelt. Die ferne Kette bei km 11.38 bleibt. Der dunkle Gipfel bei km 15.00 ist nicht mehr oben abgeschnitten.
- Offen: Böschungskante links bei km 14.60/14.70; der linke Hang bei km 14.60/14.80 ist niedriger, läuft aber weiter aus dem Bildrand.

## v0.16.55 (2026-12-25, nur lokal)
- **3D-Alpen in den Gotthard-Kehren klarer:** wärmere Felsfarben, fleckiger Fels an steilen Flanken, dunklere bewaldete Tallagen, schwächere Luftperspektive und weniger Ring-Nebel, dazu unregelmässige Vorberge. Die grau-grün vernebelte Wand aus v0.16.54 ist farbiger und gestaffelter, der helle Querstreifen bei km 14.00 ist weitgehend weg.
- **Felsen in den Alpen** moosig-oliv statt grau. Das angeschnittene Dreieck bei km 14.80 bleibt in der Form sichtbar.
- Offen: harte Silhouette und dunkler Gipfel bei km 15.00, Böschungskante links bei km 14.60/14.70.

## v0.16.54 (2026-12-25)
- **3D-Bergkulisse als echtes durchgehendes 3D-Höhenfeld (`src/js/14-3d-landschaft.js`):** Gestapelte Ring-Bänder vollständig durch ein kontinuierliches 3D-Polar-Höhenfeld (`NR=38`, `NA=240`) mit tiefem Alpental, gestaffelten Fels- und Schneegipfeln, echten 3D-Oberflächennormalen, gerichteter Sonnen-/Schattenmodellierung und sanfter Luftperspektive ersetzt. Waagrechte Farbbänder und eintönige Hintergrundwände in den Gotthard-Kehren sind aufgelöst; die fernen Berge bei km 11.38 bleiben klar sichtbar.
- **Kamera-Nickwinkel in engen Kehren (`src/js/10-ansicht-3d.js`):** Extremes Abwärtskippen der Kamera in engen Serpentinen begrenzt, sodass Himmel und Bergkulisse auch bei km 15.10 im Bild bleiben.

## v0.16.53 – 25.12.2026 (3D-Kehren ohne weisse Nebelwand, gestaffelte Alpen- und Talkulisse)
- **3D-Berg- und Talkulisse (`ringMesh`, `RING_FS`):** Die Alpenkulisse nutzt neu vier gestaffelte Ebenen (grüne Voralpen-Hügel bis weit ins Tal `y = -1800`, bewaldete Mittelgebirgszüge, schieferblaue Alpenkämme und schneebedeckte Hochgipfel). Dadurch füllt bei Abfahrten und Kehren (Gotthard km 13.83–15.20) nicht mehr die weisse Nebelwand den Hintergrund, sondern farbige Täler, Berge und blauer Himmel.
- **Horizont-Dunst & Nebel (`RING_FS`, `SKY_FS`, `10-ansicht-3d.js`):** Der maximale Nebel-Anteil auf den fernen Bergketten (`uFogMax`) wurde bei klarem Wetter von `0.68` auf `0.26` reduziert, der Horizont-Nebelmix (`s1`) von `0.80` auf `0.22` und der Himmels-Dunst (`uHaze`) auf `0.32` abgesenkt. Die Gauss-Dunstglocke im Ring-Shader bleibt weich (`0.10`), sodass keine waagrechten Bänder zurückkehren.
- **Ohne Regressionen:** Strasse unter allen Fahrern, keine schwebenden Stücke, 2D/3D-Schalter unverändert; Küste, Wald und Alpenpass Querformat unverändert sauber.

## v0.16.52 – 25.12.2026 (3D-Bergkulisse und Himmel ohne waagrechte Nebelbänder)
- **3D-Bergkulisse (`ringMesh`, `RING_FS`):** Die drei gestaffelten Bergketten zeigen jetzt echte, weich schattierte Alpensilhouetten mit bläulich-kühler Luftperspektive statt verwaschener waagrechter Bänder. Am Horizont gehen die Hänge nahtlos in den Taldunst (`uHzC`) über; der untere Ausblendbereich liegt unterhalb des Horizonts, sodass bei Abfahrten und Kehren (Gotthard km 14.00–15.20, 13.83) kein blasses waagrechtes Band mehr quer durch den Himmel läuft.
- **3D-Himmel & Wolken (`SKY_FS`):** Weicher vertikaler Wolken-Übergang oberhalb des Horizonts statt harter Abschneidekante auf Sonnenhöhe, hellere und natürlichere Wolkenschattierung. Die hellen waagrechten Bänder rechts am Gotthard-Anstieg (km 11.38) sind damit vollständig behoben.
- **Verifiziert ohne Regression:** Komplette 3D-Gruppenserie (Gotthard km 11.38, 13.83, 14.00–15.20, Küste km 9.21 & 12.71, Wald km 2.50, Alpenpass Querformat km 7.89).

## v0.16.51 – 25.12.2026 (3D-Grafikfehler in Kehren, Horizont und Gelände behoben)
- **3D-Gelände in Kehren:** Seitliche Geländegrenze (`terrLim1651`) mit gleichmässiger Vorwärts-/Rückwärts-Glättung statt hartem Sprung, gemeinsame Geländehöhe (`terrHgt1651`) für Stücke und Instanzen (sanftes Auslaufen gegen 0 bei engen Kehren) und Abbruch der Geländestreifen bei Überdeckung anderer Fahrbahnen (`triCoversRoad1651`). Keine grünen Dreiecke im Himmel, keine schmalen grünen Streifen und keine überhängenden Hänge mehr.
- **Keine schwebenden Objekte oder Strassenstücke:** Feinere Stückgrösse (`CH = 8`, nur 15 m hinter dem Fahrer geladen) sowie Filterung von Häusern, Pfosten, Felsen, Bäumen, Büschen und Zäunen auf den tatsächlich gezeichneten Geländebereich abseits anderer Spuren. Keine schwebenden Häuser, Pfosten, Bäume, Felsen oder obere Kehrenstrassen mehr im Himmel.
- **Horizont-Kulisse & Küste:** Alle Ringe der Bergkulisse (`ringMesh`) liegen vollständig innerhalb der Far-Clip-Ebene (3200 m) mit angepasstem Nebelverlauf und deaktiviertem `depthWrite`; Küsten-Kulisse läuft zum Meer hin weich aus. Keine diagonale Himmelskante und keine hellen waagrechten Nebelbänder mehr.
- **Fahrer, Schilder & Querformat:** Nahbereichs-Filter (`< 3.6 m`) gegen riesige fremde Fahrer direkt an der Kamera, helle Namensschild-Pillen mit Kollisionsvermeidung, und `climbHud` im Handy-Querformat links unter der Kopfzeile.

## v0.16.50 – 25.12.2026 (Bot-Gegner in realistischen Trainingswatt, W/kg in der Fahrerliste)
- **Bot-Stärke:** Die Bots fahren jetzt in absoluten Trainingswatt statt relativ zur eigenen FTP. Leicht 70–100 W, mittel (Standard) 85–120 W (Schnitt um 100 W), stark 120–160 W. Steigung höchstens +8 %, Aufholen höchstens +10 %, Antritte ×1.25 (stark ×1.4). Harte Obergrenze: leicht 115 W, mittel 150 W, stark 250 W. Gespeicherte Einstellung «Bot-Stärke» (leicht/mittel/stark) gilt weiter; wiederhergestellte Fahrten aus älteren Versionen werden umgestellt.
- **W/kg:** Die Fahrerliste zeigt für jeden Bot, «Du» und den Ghost die Watt und darunter bzw. daneben die W/kg (aktuelle Leistung geteilt durch Körpergewicht). Eigenes Gewicht aus dem Profil, Bots mit ihrem Körpergewicht ohne Velo (Gesamtmasse minus 8.5 kg Velo).
- **Tempo:** Unverändert. Flach mit 75 kg + 9 kg Velo: 100 W ≈ 26.2 km/h, 150 W ≈ 30.7 km/h, 200 W ≈ 34.2 km/h.

## v0.16.49 – 23.12.2026 (Robustheit: Fahrt geht nicht mehr verloren, Server stabil, Code aufgeteilt)
- **Fahrt wiederherstellen:** Der Stand der laufenden Fahrt wird alle 10 s gesichert. Nach Absturz, leerem Akku oder Neuladen bietet die Startseite «Weiterfahren», «Speichern» oder «Verwerfen» an.
- **Kein Neuladen während der Fahrt:** weder beim Erstbesuch noch durch ein Update aus einem anderen Tab. Der Einladungscode bleibt beim Neuladen erhalten.
- **Server:** Fehlerhafte Anfragen beenden ihn nicht mehr, Fehler werden geloggt, SIGTERM schliesst die Datenbank sauber. Fremde Fehlversuche sperren den Admin nicht mehr aus.
- **Backup:** Anleitung zum Wiederherstellen korrigiert (`-wal`/`-shm`), Hinweis zum Strava-Schlüssel, `.gitignore`.
- **Strava:** Automatische Uploads werden nachgeholt, wenn man offline war. Hängende Uploads lösen sich auf. «Trennen» widerruft auch mit abgelaufenem Token. Die Verbindung schliesst nur noch das Gerät ab, das sie gestartet hat; der Rücksprung führt zur App, von der man kam. App und Server gemeinsam aktualisieren.
- **Sicherheit:** Importierte Backups und Bluetooth-Gerätenamen können keinen Code mehr einschleusen.
- **Update:** Der Service Worker umgeht den HTTP-Cache, damit nach zwei schnellen Releases nicht die alte App hängen bleibt.
- **Export:** FIT und TCX enthalten Pausen, Endzeit und Uhr stimmen überein.
- **Ghost:** Eine kurze schnelle Fahrt ersetzt keine volle Runde mehr.
- **TV:** Pfeil runter/hoch scrollt, wenn kein Knopf mehr folgt (Statistik).
- **Kombi-Sensoren:** Nach einem Abbruch verbinden alle Rollen neu.
- **Code:** `index.html` wird aus `src/` gebaut (`node build.js`), ungenutzte Funktionen entfernt.
- **Adresse:** Hauptadresse der App ist https://indoorwatt.jahmann.ch (Anleitungen, QR-Code bei lokalem Betrieb, TV-Installer).

## v0.16.48 – 20.12.2026 (Multi-User Strava OAuth & automatischer .fit-Upload)
- **Backend (server/server.js):** Pro Community-Nutzer getrennte Strava-Anbindung über OAuth2 (`/api/strava/status`, `/api/strava/connect`, `/api/strava/callback`, `/api/strava/settings`, `/api/strava/disconnect`, `/api/strava/upload`, `/api/strava/uploads`).
- **Sicherheit:** Strava-Tokens werden mit **AES-256-GCM** verschlüsselt in `community.db` gespeichert; OAuth-CSRF-State ist One-Time-Use mit 10 min TTL; Tokens verlassen nie den Server. Automatischer Token-Refresh und Duplikatschutz pro Fahrt.
- **App (index.html):** Strava-Karte im Community-Screen («Mit Strava verbinden», Auto-Upload-Schalter, 2-Klick-Trennen), automatischer Hintergrund-Upload nach Fahrtende sowie Status-Chip & 1-Klick-Nachholen in `#summary` und `#detail`.
- **Konfiguration & Doku:** `STRAVA_CLIENT_ID`, `STRAVA_CLIENT_SECRET` und `STRAVA_TOKEN_KEY` in `docker-compose.yml` & `.env.example` ergänzt; 3-Schritt-Einrichtung in `INSTALL.md` und `README.md`.

## v0.16.47 – 20.12.2026 (Security-Hardening: XSS bei Importen, Sicherheits-Header, Port 8787, TV-Installer)
- **Gespeichertes XSS über Datei-Importe geschlossen (S1):** Neue zentrale Escape-Funktion `escHtml()` (inkl. `"` und `'`) für alle dynamischen Namen in `innerHTML`: Editor-Liste & Editor-Titel eigener/importierter Workouts (`data-id`/`id` ebenfalls), Routen-Auswahl (`data-route`, Name, Beschreibung), GPX-Löschknopf, Detail-Titel (`r.route`, `r.wo`), Verlauf (`data-id`), Startseite «Letzte Fahrten», Bestenliste, KOM-Segment-HUD, Segment-Tabelle sowie gemerkte/verbundene Sensor-Gerätenamen. GPX-Einträge aus `vt.gpx` (auch aus Backups) werden beim Laden nur mit gültiger ID (`A–Z a–z 0–9 _ -`) übernommen. Legitime Namen wie `Sweet Spot 3×8`, `Gotthardpass (Andermatt – Airolo)` oder `Kurz & knackig` erscheinen unverändert.
- **Sicherheits-Header (S2):** `server/server.js` setzt für App, API und 404-Antworten `Content-Security-Policy` (inkl. `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'self'`, `form-action 'self'`), `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin` und `Permissions-Policy` (Kamera/Mikrofon/Geolocation/Payment aus, Bluetooth/USB für sich selbst erlaubt). `server/Caddyfile` setzt dieselben Header plus HSTS. `index.html` enthält zusätzlich eine kompatible CSP als `<meta>`-Tag. Der dynamische Three.js-Import läuft ohne `new Function`, damit die CSP kein `'unsafe-eval'` braucht.
- **Port 8787 nur lokal (S3):** `docker-compose.yml` bindet standardmässig auf `127.0.0.1` (`${BIND:-127.0.0.1}`); für LAN-Tests bewusst `BIND=0.0.0.0`. Caddy im Profil `vps` erreicht den Community-Container weiter über das Docker-Netz.
- **TV-Installer ohne ungeprüfte Pipe-Installation (S4):** INSTALL.md, README.md und der Script-Kopf beschreiben den sicheren Weg: `install-tv-pc.sh` und `install-tv-pc.sh.sha256` von einem gepinnten Tag/Commit laden, `sha256sum -c install-tv-pc.sh.sha256`, erst dann `bash install-tv-pc.sh`.

## v0.16.46 – 20.12.2026 (Cross-Screen- & Viewport-Audit, CH-Rechtschreibung & Feinschliff)
- **Desktop-HUD-Abstand bereinigt (`#hBots`):** Die Fahrerliste rechts oben sitzt auf Desktop (`1280×720`) jetzt mit sauberem Abstand (`top: 10.5rem`) unter der Top-Leiste – 0 Überlappungen in 2D-Workout, 3D-Workout und freier Fahrt (Gotthardpass), ohne Einfluss auf Handy-Hoch- oder Querformat.
- **Robuste Summary-Auswertung (`endRide`):** Defensives Sample-Parsing gegen fehlende oder nicht-numerische Messwerte verhindert `NaN`/`-Infinity` bei Ø/Max-Watt, NP, TSS und Arbeit auch in Randfällen.
- **Vollständiges Cross-Screen- & Qualitäts-Audit:** Alle 10 Screens (`#home`, `#setup`, `#ride` 2D/3D/Gotthardpass Normal & Fokus, Pause 2D/3D, `#summary`, `#history`, `#detail`, `#stats`, `#settings`) auf `1280×720`, `390×844` und `844×390` verifiziert: 0 Überläufe, 0 HUD-Überlappungen, 0 `NaN`/`undefined`, 0 `ß` (100 % Schweizer Rechtschreibung), 0 JS-Fehler.

## v0.16.45 – 20.12.2026 (Fokus-HUD-Feinschliff, Verlauf-Summe & Suche, +5 min Ausfahren)
- **Fokus-HUD (`#hudFocusBtn`, Taste `H`) komplett kollisionsfrei:** Blendet in Workout & freier Fahrt jetzt zusätzlich auch das lila KOM-Segment (`#hSeg`) sauber aus und ignoriert ausgeblendete Chips im Mobile-Layout (`lay1629`) – Top-Kacheln, `#hWo` / `#hTz` und `#prof` bleiben ruhig und ohne Überlappung auf `1280×720`, `390×844` und `844×390`.
- **Verlauf mit Live-Summenzeile & dezenter Suche (`#history`):** Neue kompakte 1-Zeilen-Summe (`#histFilterSum`) direkt unter den Filter-Pills (z. B. `4 Fahrten · 3h 12m · 108 km · Ø 196 W`, bei 0 Treffern `Keine passenden Fahrten`). Ab `>= 5` gespeicherten Fahrten erscheint rechts in der Filterzeile das Suchfeld `#histSearch` (`Route oder Workout suchen…`, bei `< 5` Fahrten komplett unsichtbar) mit Live-Filterung in Kombination mit allen Filter-Pills.
- **`+5 min Ausfahren` nach Workout-Ende:** Im Workout-Abgeschlossen-Banner (`#zb1627`) erscheint ein dezenter 1-Tipp-Button `+5 min Ausfahren` (`#woCooldownBtn`), der einen 5-Minuten-Cool-down-Block (`300 s`, `50 % FTP` / Z1, Kadenz `80–90`) ohne Mutation der Workout-Vorlage und ohne Verlust bisheriger Sterne/Daten anhängt und den Workout-Timer nahtlos fortsetzt.

## v0.16.44 – 20.12.2026 (Home-Quicklinks, 3D-Kamera per C & Pause-Menü, ruhige Summary-Einordnung)
- **Klickbare Quicklinks auf dem Startscreen (`#home`) ohne zusätzliche UI-Elemente:**
  - **«Letzte Fahrten» (`#homeRides`):** Jede Zeile ist dezent hover- und tastaturbedienbar (feines `›` rechts) und öffnet beim Klick/Enter direkt `#detail` für genau diese Fahrt; «Zurück» führt wieder sauber auf `#home` (aus `#history` weiterhin zurück zu `#history`).
  - **Wochenziel-Fortschritt (`#homeWeekGoal`):** Dezent klickbar mit Hover-Rahmen und feinem `›` rechts — öffnet direkt `#stats` (8-Wochen-Übersicht & Bestwerte).
- **Schneller 3D-Kamera-Wechsel per Taste `C` & Pause-Menü (`#pauseCam`):**
  - Während einer laufenden 3D-Fahrt wechselt Taste `C` sofort zwischen `Verfolger` und `Hoch hinten`, speichert die Wahl und zeigt einen kurzen ruhigen Toast (`📷 Kamera: …`). Im 2D-Modus erscheint ein dezenter Hinweis (`3D-Kamera nur in 3D verfügbar`).
  - Im Pause-Overlay erscheint im 3D-Modus ein kompakter 1-Tipp-Button **`📷 Kamera: …`** für Handy/Touchscreen; in `#pauseKeys` ist `C Kamera` ergänzt.
- **Ruhige 1-Zeilen-Trainings-Einordnung in `#summary` (`#sumNote`):** Zeigt nach Fahrten ab `60 s` genau eine sachliche Einordnungszeile anhand von Dauer, TSS und Intensitätsfaktor (`IF = NP / FTP` bzw. `Ø Watt / FTP`) für lockere Einheit, solide Grundlage oder intensive Belastung; bei kurzen Testfahrten (`< 60 s`) bleibt die Zeile ausgeblendet.

## v0.16.43 – 20.12.2026 (Live-Zonen-Vorschau, Runden-Delta & kompakter Wochenziel-Fortschritt)
- **Live-Zonen-Vorschau in `#settings` (`#setPowZones` & `#setHrZones`):** Direkt unter `FTP` zeigt eine ruhige, farbcodierte Chip-Leiste die exakten Leistungszonen `Z1–Z6` in Watt (identisch zu `pZone`), direkt unter `Max. Puls` die Pulszonen `Z1–Z5` in `bpm` (identisch zu `hZone`). Beide Leisten aktualisieren sich sofort bei jedem Klick auf `−`/`+` und umbrechen am Handy (`390×844`) ohne Überlauf.
- **Runden-Vergleich im Live-Runden-Toast:** Ab Runde 2 ergänzt der Runden-Toast (Tipp auf `ZEIT`-Kachel oder Taste `L`) direkt das Watt-Delta zur Vorrunde (`(+14 W)`, `(−8 W)` oder `(±0 W)`), sofern die Vorrunde `avgP > 0` hatte; Runde 1 bleibt unverändert knapp.
- **Dezenter Wochenziel-Fortschritt auf `#home` (`#homeWeekGoal`):** Die Wochenanzeige auf dem Startscreen ist als ruhige, schlanke Fortschrittszeile mit 5-px-Balken aufgebaut (`Wochenziel: 1h 55m / 3h · 64 % · 2 Fahrten`, bei `0` Fahrten `Wochenziel: 0m / 3h · 0 %`, ab `>= 100 %` ruhig grün mit `✓ Wochenziel erreicht`).

## v0.16.42 – 20.12.2026 (.tcx-Export mit Runden, 8-Wochen-Chart & ruhiger Menü-Toast)
- **`.tcx`-Export für Garmin Connect & Strava (in `#summary` und `#detail`):** Erzeugt strikt wohlgeformtes TrainingCenterDatabase-XML (`buildTCX`, `exportTCX`). Bei Fahrten mit `>= 2` Runden bekommt jede Runde ihren eigenen `<Lap StartTime="…">`-Block mit exakter Zeit, Distanz, `<AverageHeartRateBpm>`, `<Cadence>`, `<AvgWatts>` und zugehörigen `<Trackpoint>`-Daten; ohne Runden bleibt es bei einem sauberen `<Lap>`-Block. Ergänzt XML-escapete `<Notes>` mit Route sowie optional Workout-Name und Score.
- **Ruhiger 8-Wochen-Trainingsbalken («Letzte 8 Wochen») in `#stats`:** Kompakte dunkle Karte (`#statWeek8Card`) mit den letzten 8 Kalenderwochen (Mo–So, laufende Woche dezent hervorgehoben), aktueller Wochen-Kennzahl (`Diese Woche: …`), Umschalter **`Minuten` | `TSS`** und sauberem Leerzustand.
- **Ruhige `#toast`-Position in Menüs & vollständige Pause-Shortcuts:** Ausserhalb der Fahrt (`#settings`, `#setup`, `#detail`, `#history`, `#stats`, `#home` usw.) sitzt `#toast` ruhig am unteren Bildschirmrand (`bottom: 24px`), ohne über Eingabefeldern oder Titeln zu schweben; während der Fahrt bleibt die kollisionsfreie HUD-Position unverändert. Pause-Overlay zeigt alle wichtigen Tasten (`Space`, `L`, `B/N`, `H`, `G`, `Z`, `↑/↓`, `T/W`, `Esc`) in einer ruhigen Zeile.

## v0.16.41 – 20.12.2026 (Indoor-Bike-Hinweis, JSON-Backup & eigene Workouts bearbeiten)
- **Intelligenter Indoor-Bike-Hinweis im Workout-Pill (`#zbDelta`):** Bei deutlicher Watt-Abweichung (`> max(15 W, 12 %)`) und aktiver Kadenz zeigt das bestehende Abweichungs-Pill gezielt an, ob Widerstand oder Trittfrequenz angepasst werden soll (`↑ schneller treten`, `↑ Widerstand +`, `↓ ruhiger treten`, `↓ Widerstand −`) – abgestimmt auf das Kadenz-Ziel des Abschnitts (Fallback `80–95 U/min`), ohne ein einziges neues UI-Element.
- **1-Klick JSON-Backup & Restore in `#settings`:** Ruhiger Abschnitt **«Datensicherung»** mit **«↓ Backup sichern»** (`indoorwatt-backup-YYYY-MM-DD.json`, Schema `1`, inkl. eigener Workouts, ohne sensible Schlüssel) und **«↑ Backup laden»** mit Validierung, duplikatfreiem Merge für Fahrten & eigene Workouts sowie sofortiger UI-Aktualisierung.
- **Eigene & importierte Workouts bearbeiten & sicher löschen:** Auf Karten eigener/importierter Workouts in `#setup` (nie bei eingebauten Workouts) stehen dezente `✎`- (öffnet Builder/Editor und aktualisiert ohne Duplikat) und `×`-Buttons mit 2-Klick-Bestätigung (`Löschen?`, 3 s Timeout, kein Browser-Dialog) bereit.

## v0.16.40 – 20.12.2026 (Handy-Querformat am Lenker, Sensor-Warnung & .zwo-Export)
- **Handy-Querformat (`844×390` Landscape) komplett bereinigt:** Gezielte Media-Query `@media (orientation:landscape) and (max-height:500px)` ohne Einfluss auf Desktop oder Handy-Portrait. Kompakte Top-Kacheln, zentriertes Workout-Banner (`#hWo`) bzw. Zielzone + Anstieg-Streifen (`#hTz`/`#climbHud`), Abschnittsliste standardmässig als kompakter Chip (`#woListChip`) links unter den Kacheln, sauber gestapelte linke Button-Säule (`#hudFocusBtn`, `#desk3d`, `#sndBtn`) und kollisionsfreie KOM-Box (`#hSeg`) – 0 Überlappungen, volle Strassensicht in der Mitte.
- **Ruhiger Sensor-Signal-Hinweis (`#sensWarn`):** Bei echten Fahrten (`!sim.on`) erscheint nach `> 8 s` ohne Paket eines zuvor aktiven Watt- oder Pulssensors ein dezenter klickbarer Hinweis-Chip (`⚠ Watt-Signal fehlt · Neu verbinden` bzw. Puls), der per 1 Tipp direkt neu verbindet oder den Sensor-Dialog öffnet. Im Simulator und bei aktivem Signal 100 % unsichtbar.
- **`.zwo`-Kadenz-Import & 1-Klick `.zwo`-Export:** `parseZWO()` übernimmt `Cadence` / `CadenceLow` / `CadenceHigh` / `CadenceResting` direkt ins `cad: [min, max]`-Format für die `KADENZ`-Kachel. Neuer Button `⬇ .zwo exportieren` in der Workout-Vorschau (`#woPrev`) und im Workout-Editor (`#editor`) erzeugt sauberes, Zwift-kompatibles `.zwo`-XML mit verlustfreiem Re-Import.

## v0.16.39 – 20.12.2026 (KOM-Box & Toast kollisionsfrei, Detail-Chart-Fix & Runden-Tabelle)
- **KOM-/Segment-Box (`#hSeg`) kollisionsfrei auf Desktop & Handy:** Liegt auf Desktop sauber rechts neben der linken Button-Säule (`left: 4.5rem; bottom: 12.4rem`, über Simulator-Leiste & Profil) und im Handy-Portrait sauber oberhalb der linken Buttons (`bottom: 32.5rem`) – 0 Überlappung mit `#sndBtn`, `#hudFocusBtn`, `#desk3d`, `#hSim`, `#hBots` oder `#climbHud`.
- **Handy-Portrait `#toast` sauber unter `#climbHud`:** Bei aktivem Live-Anstieg-Streifen setzt `posToast1639()` (inkl. `body.climb-on`) den Toast dynamisch unterhalb von `#climbHud` – 0 Überlappung.
- **Leere Detail-Chart-Box bereinigt:** `#detail` rendert `#detChart` nur noch, wenn tatsächlich Sekundendaten mit Leistung oder Puls `> 0` vorliegen (`hasChartData1639`); kein leerer dunkler Kasten mehr über den Workout-Abschnitten.
- **1-Tipp-Runde auf `ZEIT`-Kachel + aufklappbare Runden-Tabelle:** Tipp auf `#tTime` (`title="Neue Runde (L)"`) oder Taste `L` legt eine Runde inkl. kompaktem Toast (`Runde X · Zeit · Ø W`) an und speichert `laps` (`n, dur, dist, avgP, avgHr`) mit der Fahrt. Ab `>= 2` Runden zeigen `#summary` und `#detail` eine standardmässig zugeklappte Zeile `🏁 Runden (X) anzeigen ▾` (`#sumLapsBtn` / `#detLapsBtn`).

## v0.16.38 – 20.12.2026 (Live-Anstieg-Streifen, SVG-Sterne & Trainingsplan-Feinschliff)
- **Gestochen scharfe SVG-Sterne (Halb-Stern-Fix):** Zentraler Inline-SVG-Helper `starSvg(val, skip)` ohne doppelte IDs ersetzt die Unicode-Zeichen (`⯨`) in `#woList`, `#summary` und `#detail` – volle, halbe und leere Sterne erscheinen auf jedem Gerät gestochen scharf ohne fehlende Font-Kästchen (`▯`).
- **Zwift-style Live-Anstieg-Streifen (`#climbHud`) in freier Fahrt:** Erkennt anhaltende Anstiege (`≥ 2.8 %`, mind. `250 m` & `20 Hm`) direkt aus dem Strecken-Höhenprofil (`elevAt`/`gradeAt`) und zeigt ruhig oben mittig (dynamisch unter Top-Kacheln & `#hTz`, 0 Überlappung) `⛰ Anstieg · noch X.XX km · +XX Hm · Ø X.X %` mit aktueller Steigung und farbcodiertem Mini-Höhenbalken inkl. Fortschrittspunkt. Beim Überqueren des Gipfels erscheint für 3 s ruhig `⛰ Gipfel erreicht!`. Auf flachen Passagen, im Workout-Modus und im Fokus-HUD (`H`) bleibt der Streifen komplett unsichtbar.
- **Trainingsplan (`#plan`) Kurz-Audit & Polish:** Alle Plan-Einheiten inkl. FTP-Rampe und Route-Fallback verifiziert; die nächste anstehende Einheit zeigt jetzt zusätzlich ein kompaktes Mini-Blockprofil und `~TSS` sowie die aktive Setup-Route.

## v0.16.37 – 20.12.2026 (Live-TSS, Routen-Höhenprofile & aufklappbare Detail-Abschnitte)
- **Live-TSS dezent in der `ZEIT`-Kachel:** Sobald die laufende Fahrt mindestens `1 TSS` erreicht (identische Formel wie im Pause-Status `#pauseStats`), ergänzt `#hLap` ruhig zu `Runde 1 · 18 TSS` (bei `0 TSS` bleibt es bei `Runde 1`, ohne Zeilenumbruch auf Desktop & Handy).
- **Routen-Höhenprofil-Silhouetten in `#setup`:** Jede Routenkarte (inkl. importierter GPX-Routen) zeigt ein kompaktes Mini-Höhenprofil (`22–24 px`, SVG) mit sanfter Steigungs-Einfärbung von flach (Blau) über mittel (Grün/Gelb) bis steil (Orange/Rot) im sauberen Raster auf Desktop & Handy.
- **Aufklappbare Workout-Abschnitte im Fahrt-Detail (`#detail`):** Neue Workout-Fahrten speichern die kompakten Abschnitts-Details (`woSegs`) mit ab. In `#detail` erscheint standardmässig zugeklappt `★ Workout-Abschnitte (X/Y ★) anzeigen ▾` (`#detWoSegBtn`) und klappt per Klick die komplette Abschnitts-Übersicht mit Ziel-/Ø-Watt, Dauer und Sternen auf; bei Fahrten ohne `woSegs` bleibt der Bereich ausgeblendet.

## v0.16.36 – 20.12.2026 (Abschnitt zurück, Workout-Builder & kompakte Pulszonen)
- **Abschnitt neu starten / zurück (`⏮`) im Workout-Banner & Taste `B`:** Kompakter Button `#woPrevBtn` direkt neben `- 100 % +` und `⏭` im Workout-Banner (ohne Zeilenumbruch auf Desktop & Handy). Nach `> 5 s` im aktuellen Abschnitt startet er den Abschnitt sauber neu (inkl. Reset von Zeit & Trefferzähler für ehrliche Sterne); bei `≤ 5 s` springt er zum Anfang des vorherigen Abschnitts zurück. Auch per Taste `B` bedienbar.
- **«+ Eigenes Workout»-Builder poliert:** 4 schnelle 1-Klick-Vorlagen (`4×4 VO2max`, `3×10 Sweet Spot`, `60 min Grundlage Z2`, `Pyramide 1-2-3-2-1`) plus Live-Blockprofil-Vorschau im selben Stil wie `#woPrev` inklusive `Dauer`, `~TSS` und `~kcal`.
- **Kompakter Pulszonen-Balken (`Z1–Z5`) in Abschluss & Fahrt-Detail:** `#hZoneCard` direkt unter `#pZoneCard` zeigt neu denselben schlanken gestapelten Farbbalken plus Chips nur für tatsächlich gefahrene Pulszonen (`> 0 s`, mit Zeit & Prozent). Fahrten ohne Pulsdaten blenden den Bereich komplett aus.

## v0.16.35 – 20.12.2026 (Watt-Glättung, kompakte Zonen-Verteilung & Workout-Abschluss)
- **Watt-Glättung (`3s / 10s / 1s`) verfeinert:** Tipp auf die WATT-Kachel (`#tPow`) oder Taste `G` schaltet zyklisch `3s → 10s → 1s → 3s` (gespeichert in `S.pwAvg`, synchron mit den Einstellungen). Der Zielkorridor-Zeiger im Workout-Banner nutzt jetzt auch bei `0 W` konsequent den aktiven Glättungswert ohne Rückfall auf 3 s.
- **Kompakte Leistungszonen-Verteilung (`Z1–Z6`) in Abschluss & Fahrt-Detail:** `#pZoneCard` in `#summary` und `#detail` zeigt neu einen schlanken gestapelten Zonen-Balken in den Zonenfarben plus kompakte Chips nur für tatsächlich gefahrene Zonen (`> 0 s`, z. B. `Z2 18:00 (42 %)`). Ältere Fahrten ohne Zonendaten blenden die Karte sauber aus.
- **Workout-Abschluss & Pause-Shortcuts:** Vollständig gefahrene Workouts zeigen oben in `#summary` einen ruhigen Abschluss-Hinweis (`✓ Workout abgeschlossen · ★ X/Y · Gesamtzeit`). Die Shortcut-Zeile im Pause-Menü nennt neu auch `H Fokus-HUD` und `G Watt-Glättung`.

## v0.16.34 – 20.12.2026 (Empfehlung für heute, Pause-Status, Workout-Favoriten & Handy-Toast)
- **Startscreen-Empfehlung («Empfehlung für heute»):** Neue ruhige Karte `#homePick` auf `#home` wählt automatisch ein passendes Workout anhand der letzten 48 h (nach harter Einheit mit ≥ 50 TSS oder hohem Z4/Z5-Anteil: `Grundlage Z2`, sonst sinnvolle Rotation aus Klassikern) mit kurzem Grund, Mini-Zonenprofil, `~TSS` und 1-Tipp-`Starten`-Button.
- **Pause-Menü mit kompaktem Fahrtstatus:** Neue Statuszeile `#pauseStats` direkt im Pause-Overlay zeigt `Gefahren XX:XX · Ø XXX W · XX TSS` (inkl. Puls falls aktiv) und im Workout zusätzlich `Abschnitt X/Y (Name) · Noch XX:XX · ★ X.X` – ohne Scrollen auf Desktop und Handy.
- **Workout-Favoriten & `~kcal`-Vorschau:** Jede Workout-Karte in `#setup` hat einen dezenten Stern-Button (`.wo-fav-btn`, gespeichert in `vt.wofav`), der Favoriten stabil an den Anfang sortiert. Die Workout-Vorschau `#woPrev` ergänzt die geschätzte Energie (`~XXX kcal`).
- **Handy-Portrait Toast-Position:** `#toast` positioniert sich im Handy-Portrait sauber unterhalb der kompletten oberen Kachelzeilen (freie Fahrt) bzw. unterhalb des Workout-Banners `#hWo` (Workout) – ohne Überlappung.

## v0.16.33 – 20.12.2026 (Kadenz-Ziel, Profil-Tooltip & Persönliche Bestwerte)
- **Desktop-Abschnittsliste bereinigt:** `#woList` begrenzt ihre Höhe auf Desktop jetzt sauber oberhalb von `#hudFocusBtn` (mindestens 10 px Luft, keine Überlappung).
- **Kadenz-Richtbereich in Workouts:** Alle 6 Standard-Workouts enthalten sinnvolle Kadenz-Ziele (`80–90`, `85–95`, `90–100` U/min). Während eines Workouts zeigt die KADENZ-Kachel ruhig `Ziel 85–95` mit dezentem grünem Akzent im Zielbereich und sanftem Amber bei >5 U/min Abweichung; in freier Fahrt bleibt `U/min` unverändert.
- **Interaktives Block-Tooltip im Workout-Profil:** Beim Hover (Desktop) oder Antippen (Handy) auf einen Block im unteren Workout-Profil erscheint ein kompaktes dunkles Tooltip (`#profTip`) mit Abschnitt, Ziel-Watt, Dauer und Kadenz-Richtwert, sauber im Viewport ausgerichtet.
- **Persönliche Bestwerte (1 / 5 / 20 min) & FTP-Vorschlag:** Neue ruhige Karte `#statBestCard` in der Statistik mit Bestwerten (Watt, W/kg, Datum) aus allen Fahrten (inkl. Speicherung von `best1`, `best5`, `best20` bei neuen Fahrten). Liegt `95 %` des 20-min-Bestwerts mindestens 3 W über der aktuellen FTP, lässt sich der FTP-Vorschlag mit einem Klick übernehmen.

## v0.16.32 – 20.12.2026 (Intervall-Bogen 2D/3D, 3-2-1 Countdown, Verlauf-Woche & Detail-Feinschliff)
- **Zwift-Intervall-Bogen (2D & 3D) + 3-2-1 Countdown:** Im Workout-Modus erscheint ab 10 s vor Abschnittsende ein leuchtender Bogen über der Strasse in der Zonenfarbe des nächsten Abschnitts (mit Ziel-Label wie `202 W` bzw. `ZIEL` vor Trainingsende) und fährt sauber über den Fahrer hinweg. In den letzten 3 Sekunden pulsiert ein dezenter `3`/`2`/`1`-Badge neben der Restzeit im Workout-Banner, optional begleitet von 3 leisen WebAudio-Tönen (660/660/880 Hz).
- **Kompakte Wochenzeile im Verlauf:** Über den Filter-Pills zeigt `#histWeekBar` die aktuelle Woche (Mo–So) mit Fahrzeit, TSS, gesammelten `★` und dezentem Wochenziel-Balken (bzw. «Diese Woche: noch keine Fahrt»).
- **Fahrt-Detail & Handy-Feinschliff:** Fehlende Werte wie `NP` oder `Höhenmeter` erscheinen sauber als `–` statt `undefined`; Workout-Fahrten zeigen im Detail ihren `★`-Stand im Vergleich zum persönlichen Bestwert. Im Handy-Portrait sitzen die drei linken Buttons (`🧊`, `👁`, `🔊`) exakt gleichmässig übereinander, und der Nacht-Mond liegt frei im Himmel statt unter der `HÖHE`-Kachel.

## v0.16.31 – 20.12.2026 (Fokus-HUD, Verlauf-Filter & «↻ Nochmal fahren»)
- **Fokus-HUD (👁 / Taste H):** Blendet Fahrerliste, Minimap und Abschnittsliste sanft aus; Top-Kacheln, Workout-Banner/Zielzone, Profil und die linken Buttons bleiben. Start immer «Normal». Linke Button-Säule sitzt jetzt frei über der Simulator-Leiste.
- **Verlauf-Filter:** `Alle` · `Workouts` · `Zielzone` · `Freie Fahrt` (gemerkt), Leer-Meldung bei 0 Treffern, goldenes Sterne-Badge (`★ 4.5/16`) neben dem Zielzonen-Badge.
- **«↻ Nochmal fahren» im Fahrt-Detail:** Startet dieselbe Route, denselben Modus und dasselbe Workout bzw. dieselbe Zielzone; sicherer Fallback bei gelöschter Route/Workout.

## v0.16.30 – 20.12.2026 (6er Workout-Bibliothek, Sterne-Bestwert, ruhige System-Toasts & 3D-Hüfte)
- **3 neue Zwift-Klassiker:** «Grundlage Z2» (45 min, 34 min bei 68 % FTP), «Schwelle 2×12» (42 min, 2 × 12 min bei 98 % FTP), «Over-Unders 3×9» (43 min, 92/105 % FTP). Bibliothek als 3×2-Raster (Desktop) bzw. 2×3 (Handy).
- **★ Bestwert pro Workout:** Setup-Vorschau zeigt den persönlichen Bestwert (`Bestwert ★ X / Y`); am Fahrtende goldenes Badge «★ Neuer Bestwert», wenn übertroffen.
- **Ruhige System-Toasts:** Während der Fahrt erscheinen Hinweise (z. B. «Kamera-Neigung aus – für flüssige 60 fps») unter den Top-Kacheln bzw. dem Workout-Banner, nie darüber.
- **3D-Hüfte:** Becken ~14 % schmaler, Oberschenkel-Ansatz bündig – schlanke Silhouette ohne Gelenkkugeln.

## v0.16.29 – 20.12.2026 (UI-Entschlackung, einheitliche Workout-Karte & Workout-Vorschau)
- **Ruhiger Intervallwechsel:** Kein redundanter Start-Toast mehr im Workout (auch nicht beim Skip) – stattdessen ein kurzer Zonen-Glow (0,8 s) am Workout-Banner. Der einzelne Feedback-Hinweis (`✓ Erholung · Ø 61 W · 0 % im Ziel · ☆`) sitzt sauber unter Banner bzw. Abschnitte-Chip, Windschatten-Badge am Handy darunter.
- **Eine Karte «★ Workout-Abschnitte»** am Fahrtende und im Verlauf statt zwei: Kopf `★ X / Y · N Blöcke`, pro Abschnitt Stern, Name (inkl. «(teilw.)»), Dauer, Ziel → Ø, kurzer Balken und Badge «% im Ziel»; am Handy zweizeilig. Ältere Fahrten ohne Daten: keine Karte.
- **Workout-Vorschau im Setup:** Mini-Block-Silhouetten auf allen Workout-Karten (Ziel-Watt, Kadenz, eigene); über «Los geht's» eine Vorschau-Karte mit grossem Blockprofil (Zonenfarben, Rampen, FTP-Linie), Dauer, geschätztem TSS (IF² × h × 100), Ø/Max-Ziel-Watt und Anzahl Blöcke; «Abschnitte anzeigen» klappt die Liste auf.
- **Tests:** neuer `tests/run-test-v1629.js` (Desktop 1280×720, Handy 390×844).

## v0.16.28 – 20.12.2026 (Zwift-Workout-Blockprofil, Live-Watt-Linie & Intervall-Sterne)
- **Zwift-Blockprofil unten (Standard im Workout):** alle Abschnitte proportional nach Dauer & Ziel-Watt (echte Rampen, skaliert mit Intensität 50–150 %), Zonenfarben Z1–Z6, aktueller Abschnitt hell mit weissem Rahmen, erledigter Bereich abgedunkelt, gestrichelte FTP-Linie, Fortschrittslinie und deine gefahrene Leistung als glatte weisse Live-Watt-Linie (pause-bewusst).
- **1-Tipp-Umschalter `Workout | Strecke`** oben rechts im Profil (nur im Workout; freie Fahrt zeigt unverändert das Höhenprofil).
- **Intervall-Sterne:** pro Abschnitt Anteil Sekunden im Zielkorridor (±7 % Watt bzw. Kadenz-Korridor): ≥ 75 % ★, ≥ 50 % ⯨, sonst ☆; Skip vor 50 % = ⏭ (0 Sterne). Anzeige in der Abschnittsliste, Gesamt im Listen-Header (`★ 2,5 / 9`) und im Post-Intervall-Hinweis.
- **Auswertung:** `woStars` wird in der Fahrt gespeichert (abwärtskompatibel) und als Karte «★ Workout-Sterne» am Fahrtende und in der Fahrt-Detailansicht gezeigt.
- **Handy-Fix:** Windschatten-Badge sitzt im Workout unter Banner/Abschnitte-Chip statt hinter Simulator-Leiste/Ton-Knopf.
- **Tests:** neuer `tests/run-test-v1628.js` (Desktop 1280×720, Handy 390×844, 0 Überlappungen, 0 JS-Fehler).

## v0.16.27 – 20.12.2026 (Zwift-Workout-HUD: Abschnitte, Ziel-Watt, Restzeiten & aufgeräumtes UI)
- **Ein Top-Center-Workout-Banner statt verstreuter Boxen:** Kopfzeile mit Zonen-Farbpunkt, Abschnittsname, «Abschnitt 3/9» und **Gesamt-Restzeit** (`Gesamt noch 35:59`); Hauptzeile mit grossem **Ziel-Watt** (bzw. Ziel-Kadenz + Richtwert-Watt), ruhigem Abweichungs-Badge (`✓ im Ziel` / `−48 W · ↑ etwas mehr` / `+21 W · ↓ etwas ruhiger`) und grosser **Abschnitts-Restzeit**; dünner zonenfarbiger Fortschrittsbalken.
- **Live-Watt-Korridor-Gauge (8 px):** heller Zielkorridor (±10 %, mind. ±10 W – wie die Trefferquote) in der Mitte, glatter Marker für deine aktuelle Leistung (grün im Ziel, blau zu wenig, orange zu viel).
- **Fusszeile:** «Danach: 3:00 · 121 W Erholung» bzw. «Letzter Abschnitt», in den letzten 15 s dezent gelb hervorgehoben («Gleich in 8 s: …»); rechts die bestehende Intensitäts-Pill (`− 100 % +`, 50–150 %) und ein touch-freundlicher `⏭`-Skip.
- **Schlanke Abschnittsliste `#woList`:** Desktop/TV (≥ 900 px) links als halbtransparente Karte mit Zonen-Farbstreifen, Status (✓ erledigt, ⏭ übersprungen, ▶ aktiv mit live laufender Restzeit, kommend dezent), Dauer & Ziel-Watt; aktiver Abschnitt scrollt automatisch ins Sichtfeld, per Pfeil einklappbar. Handy: standardmässig eingeklappt, 1-Tipp-Chip `☰ Abschnitte 3/9` öffnet/schliesst die Liste als Drawer.
- **Entschlackung:** Die schwebenden Workout-Hinweise (`▲ Mehr Druck`-Cue, 15-s-Vorschau-Popup) sind im Workout ausgeblendet – ihre Information steht jetzt im Banner. Auto-Pause-, Segment-, Runden- und Trink-Hinweise bleiben. Freie Fahrt bleibt unverändert.
- **Kompatibel:** Alle bisherigen DOM-IDs (`#woSoll`, `#woStep`, `#woTarget`, `#woBias*`, `#woSkip`, Tasten N/↑/↓/Esc) funktionieren weiter.
- **Tests:** neuer `tests/run-test-v1627.js` (Desktop 1280×720 2D/3D, Handy 390×844 2D/3D, Handy quer 844×390; 0 Überlappungen, 0 JS-Fehler).

## v0.16.26 – 19.12.2026 (3D-Hüfte/Becken, ruhigere Bewegung & weicher Horizont)
- **Anatomische 3D-Hüfte / Bib-Shorts:** Die Oberschenkel-Shorts hatten oben eine Halbkugel (Gelenkkugel), die seitlich aus dem kleinen Becken-Ellipsoid herausragte – daher die «modellartigen» runden Hüft-Klötze links und rechts. Neu beginnt der Oberschenkel oben schlank und flach im Becken und wird erst darunter wieder kräftiger; das Becken/Gesäss ist etwas breiter und tiefer, sodass die Oberschenkel-Ansätze vollständig darin liegen. Weicher Übergang vom Trikotsaum über das Gesäss in die Hosenbeine, ohne abstehende Kugeln – bei Hauptfahrer und allen Bots.
- **Ruhigere Bewegung:** Das Wiegen im Wiegetritt wurde von 0.062 auf 0.025 (ca. 40 %) reduziert; im Sitzen bleibt das seitliche Pendeln wie bisher aus (ROCK163=0).
- **Weicher tiefer Himmel / Horizont:** Die Horizont-Kulisse (ferne Hügel-/Dunstwand) hatte pro Segment abwechselnd helle und dunkle Facetten und eine harte Oberkante. Neu: 360 statt 120 Segmente, keine Wechselhelligkeit, geglättete Silhouette und ein eigener Shader, der die Kulisse nach oben stufenlos in die Horizont-Himmelsfarbe überblendet – keine vertikalen Streifen, keine harte Kante, in allen Tageszeiten/Wetterlagen und auf allen Routen.
- Unverändert: Bluetooth, ANT+ (ANT_NETWORK_KEY=null), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.25-Features.

## v0.16.25 – 19.12.2026 (Verlauf-Zielzonen-Badge & Dezentes Korridor-Audio-Feedback)
- **Kompaktes Zielzonen-Badge in der Verlaufsliste (`#history` / `.hist-tz`):**
  - Gespeicherte freie Fahrten mit `tzSum` zeigen direkt in der Verlaufszeile ein farbcodiertes Badge `🎯 Z2 · 85 %` (grün `>= 80 %`, gelb `>= 60 %`, orange `< 60 %`).
  - Gleichzeitig wurde die Verlaufszeile (`.hist-row`) responsiv fürs Handy (`390×844`) optimiert (kein horizontaler Überlauf). Ältere Fahrten ohne `tzSum` bleiben unverändert und werfen 0 Fehler.
- **Dezentes Korridor-Audio-Feedback & optischer Hinweis bei freier Fahrt mit Zielzone:**
  - Bei durchgehend `>= 10 s` ausserhalb des Zielkorridors (mit anliegender Leistung `P > 0`, nicht pausiert / nicht in Auto-Pause) erscheint ein kurzer, sanfter optischer Puls auf `#hTz` (`.tz-pulse`) plus — sofern Ton aktiviert ist — ein angenehmer, unterscheidbarer Doppelton (aufsteigend bei zu wenig Watt, absteigend bei zu viel Watt).
  - Ein 20-Sekunden-Cooldown verhindert störendes Dauerpiepsen; bei Rückkehr in den Zielkorridor, Zielzonenwechsel oder Pause wird der Zähler (`R.tzOutSec`) sofort zurückgesetzt.

## v0.16.24 – 19.12.2026 (Zielzone im Freie-Fahrt-Setup, «↻ Nochmal» & Trefferquote am Fahrtende/Verlauf)
- **Zielzonen-Vorauswahl im Freie-Fahrt-Setup (`#setup` / `#tzWrap`):**
  - Kompakte, handyfreundliche Pill-Zeile **«Zielzone (optional)»**: `Ohne` (Standard), `Z2 Grundlage`, `Z3 Tempo`, `Z4 Schwelle` inkl. live berechnetem Watt-Korridor gemäss aktueller FTP (`S.ftp`).
  - Touch-freundlich (`>= 46 px` Höhe, 2×2-Raster am Handy `390×844` ohne Überlauf). Beim Start der freien Fahrt ist die gewählte Zielzone sofort aktiv (`R.tz` gesetzt, `#hTz` sichtbar; bei Workouts weiterhin immer ausgeblendet).
- **Mitmerken in «↻ Nochmal: …» (`#homeRepeat`):**
  - Die gewählte Zielzone (`tz`) wird im Last-Ride-Config-Objekt mitgespeichert (auch wenn sie unterwegs per Pause-Menü oder Taste `Z` geändert wird) und kompakt im Button-Label angezeigt (z. B. `↻ Nochmal: Küstenrunde Seewind · Ziel Z2`).
  - Ein Klick startet direkt wieder mit dieser Zielzone. Ältere gespeicherte Einträge ohne `tz` bleiben voll abwärtskompatibel (`Ohne`).
- **Trefferquote am Fahrtende (`#summary`) & im Verlauf (`#detail`):**
  - Freie Fahrten mit aktiver Zielzone speichern `tzSum` (`{ z, name, lo, hi, inSec, totSec, pct }`) direkt im Ride-Objekt (`vt.rides`).
  - Am Fahrtende und in der Fahrt-Detailansicht erscheint die kompakte Status-Karte **«🎯 Zielzone …»** mit farbigem Trefferquote-Badge (grün `>= 80 %`, gelb `>= 60 %`, orange `< 60 %`), Zeit im Ziel (`m:ss` von `m:ss`) und Fortschrittsbalken. Volle Abwärtskompatibilität für Fahrten ohne `tzSum` und Workouts.

## v0.16.23 – 19.12.2026 (Live-Zonenbalken in der WATT-Kachel & Optionale Zielzone für freie Fahrt)
- **Live-Zonenbalken (`#powZBar`) direkt in der WATT-Kachel (`#tPow`):**
  - Dezenter, 5 px hoher mehrfarbiger `Z1–Z6`-Fortschrittsbalken am unteren Rand der WATT-Kachel (konsistente `PZC`-Farben), der live die Zonenverteilung der laufenden Fahrt anzeigt.
  - Subzeile `#hPowZ` zeigt kompakt die bereits gesammelte Zeit in der aktuell gefahrenen Zone (z. B. `Z2 12:30 · 2.0 W/kg`), ohne Umbruch oder Überlauf am Handy (`390×844`). Das 1-Tipp-Glättungs-Umschalten (`3 s / 10 s / 1 s`) bleibt unverändert.
- **Optionale Zielzone für freie Fahrt (`#hTz`, `#pauseTz`, Taste `Z`):**
  - Nur bei freier Fahrt (`R.mode === 'free'`, bei Workouts automatisch ausgeblendet): umschaltbar zwischen **Aus** (Standard), **Z2 Grundlage** (`56–75 % FTP`), **Z3 Tempo** (`76–90 % FTP`) und **Z4 Schwelle** (`91–105 % FTP`).
  - Umschaltbar über den neuen Button im Pause-Menü (`#pauseTz`) sowie direkt während der Fahrt per Taste `Z` (mit kurzem Toast).
  - Kompakte Ziel-Pill `#hTz` unter der Topbar mit Live-Wattkorridor, Richtungs-Hinweis (`✓ im Ziel`, `↑ etwas mehr`, `↓ etwas ruhiger`) und aktiver Trefferquote in `%` (pausiert sauber bei manueller Pause & Auto-Pause).
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.22-Features.

## v0.16.22 – 19.12.2026 (Statistik: Leistungszonen-Bilanz 7 Tage / 4 Wochen & Polarisations-Check)
- **Leistungszonen-Bilanz in der Statistik (`#statZoneCard` in `#stats`):**
  - Kompakte, handyfreundliche Karte direkt in der Statistik mit zwei Touch-Pills als Zeitraum-Umschalter: **«7 Tage»** (Standard) und **«4 Wochen»** (letzte 28 Tage).
  - Summiert `pZones` (sowie abwärtskompatibel `zones.p`) aller Fahrten im gewählten Zeitraum und zeigt Gesamtzeit, Anzahl Fahrten sowie die vertraute `Z1–Z6`-Balkenansicht mit ruhigem Leerzustand ohne Daten.
- **Polarisations-Check (3-Segment-Balken über den `Z1–Z6`-Zeilen):**
  - Gruppiert die Watt-Zonen in **Grundlage (`Z1–Z2`)**, **Tempo (`Z3`)** und **Intensiv (`Z4–Z6`)** mit exakt auf 100 % gerundeten Anteilen und klarem 3-Segment-Balken.
  - Sachliche Einschätzung ab 10 Minuten Trainingsdaten im Zeitraum: **«Gut polarisiert»** (`Grundlage >= 75 %` & `Tempo <= 15 %`), **«Viel Tempo (Z3)»** (`Tempo >= 25 %`), **«Stark intensiv»** (`Intensiv >= 30 %`) oder **«Ausgewogen»** (darunter «Noch zu wenig Daten für Polarisations-Check»).
- **Mobil & Touch:** Alle Umschalter mit >= 40 px Touch-Höhe, auf Handy Hochformat (`390×844`) ohne horizontalen Überlauf.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.21-Features.

## v0.16.21 – 19.12.2026 (Leistungs- & Puls-Zonen-Auswertung Z1–Z6 / Z1–Z5)
- **Präzise Zonen-Erfassung während der Fahrt (`R.pZones`, `R.hZones`):**
  - Sekundengenaue Erfassung der realen Zeit in den 6 Watt-Zonen (`Z1–Z6`, konsistent zu `pZone` / `S.ftp`) und 5 Puls-Zonen (`Z1–Z5`, konsistent zu `hZone` / `S.maxhr`) direkt im Fahrttick – strikt nur bei aktiver Fahrt (nicht während manueller Pause oder Auto-Pause).
  - Saubere Rundung per Grösster-Rest-Verfahren (`roundZones`), sodass die Summen auch bei kurzen Fahrten exakt zur aktiven Fahrzeit bzw. den aktiven Pulssamples passen (keine `NaN`, keine Division durch 0).
- **Fahrtende-Übersicht (`#summary`):**
  - Klare, kompakte, handyfreundliche Karte **«Leistungszonen»** (`#pZoneCard`) mit `Z1 Erholung` bis `Z6 Anaerob`, farbigem Fortschrittsbalken, Zeit (`m:ss` / `h:mm:ss`) und Prozentanteil (`%`).
  - Darunter (nur bei Pulsdaten > 0 s) die ebenso saubere Karte **«Puls-Zonen»** (`#hZoneCard`) mit `Z1 Erholung` bis `Z5 Maximum`, farbigem Balken, Zeit und Prozentanteil – ohne Überlauf im Hochformat (`390×844`).
- **Verlauf & Fahrt-Detailansicht (`vt.rides` / `#detail`):**
  - Speichert `pZones` und `hZones` (zusätzlich zu `zones`) direkt im Ride-Objekt und zeigt beide Zonen-Karten auch in der Fahrt-Detailansicht im Verlauf.
  - Volle Abwärtskompatibilität für ältere Fahrten ohne `pZones`/`hZones` (automatische Berechnung aus vorhandenen Sekundendaten oder sauberes Ausblenden ohne Fehler).
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.20-Features.

## v0.16.20 – 19.12.2026 (3D-Bodenschatten, nahtlose 3D-Schultern & wählbares Pro-Team-Kit)
- **3D-Bodenschatten auf dem Asphalt (`G.rShadowAmb` / `G.rShadowCore`):**
  - Zweistufiger, weicher Oval-Schatten (breiter Umgebungsschatten + dunkler Reifen-Kontaktschatten knapp über der Strassenebene, ohne Z-Fighting) unter dem eigenen Fahrer und allen Bots – verankert die 3D-Fahrer sauber auf dem Asphalt und passt sich der Tageszeit an.
- **Nahtloser 3D-Schulter-/Deltoid-Übergang (`riderMesh`):**
  - Abgesetzte äussere Schulterkugel entfernt; oberer Torso, Trapezius-Brücke zum Kragen, Deltoids und Oberarme fliessen jetzt organisch und ohne Stufe ineinander (Spieler & Bots).
- **Wählbares Pro-Team-Kit (`S.kit`) in den Einstellungen (2D & 3D):**
  - 5 kuratierte Pro-Kits als kompakte Farb-Pills oben in den Einstellungen (`#setRows`): **Orange Pro** (`#f97316`, Standard), **Swiss Red** (`#dc2626`), **Alpine Blue** (`#0284c7`), **Stealth Carbon** (`#334155` mit Silber-Glanz) und **Mint Aero** (`#10b981`).
  - Dauerhaft gespeichert in `localStorage` (`vt.settings`, defensiv validiert) und sofort konsistent aktiv in 2D und 3D (Trikot, Helm-Mittelkamm, Socken-Akzent, Trinkflaschen-Band, Fahrerliste, Höhenprofil und Minimap).
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.19-Features.

## v0.16.19 – 19.12.2026 (Pro-Politur: Fahrer-Anatomie, 3D-Knie-Kinematik, Wiegetritt, Aero-Tuck & 3D-Radrotation)
- **2D-Fahrer & Rennrad weiter verfeinert:**
  - Sauberer Aero-Trikotkragen und natürlich schattierter Nacken-Übergang zwischen Helm und Schultern.
  - Natürlichere, schulterbreite Rennrad-Armhaltung (Oberarme nach aussen-vorne, Unterarme sauber nach vorne auf die Bremsgriffe bzw. im Aero-Tuck in die Unterlenker-Bögen).
  - Harter Oval-Glanzfleck entfernt; ersetzt durch weiche, organische Stoff- und Muskel-Schattierung, dezente Querfalten über den 3 Rückentaschen und abgerundeten elastischen Trikotsaum mit Gripper-Rand.
  - Geschwungene Gastrocnemius-Waden (breitere obere Wade → schlanke Achillessehne) und saubere Kurbel-/Ketten-Darstellung ohne groben Diagonalstrich über die Nabe.
  - **Dynamische Haltungswechsel (weich interpoliert):** Wiegetritt ab `>= 6 %` Steigung oder `>= 125 % FTP` (angehobene Hüfte, sichtbarer Sattel, dezentes Rahmen-Pendeln im Tritttakt) und Aero-Tuck ab `>= 38 km/h` oder im Windschatten (tieferer Oberkörper & Helm, engere Ellbogen, Hände in den Drops).
- **3D-Fahrer & Rennrad (Three.js) grundlegend korrigiert & geglättet:**
  - **3D-Bein-Kinematik repariert (`mRX(-ta)` / `mRX(-sa)`):** Oberschenkel und Unterschenkel treffen sich jetzt mathematisch exakt am Knie statt nach hinten wegzudrehen – keine flachen Knie-Kappen und keine abstehenden Bot-Beine mehr. Runde hautfarbene Knie-Gelenkkugel schliesst das Gelenk lückenlos.
  - Glattere Torso-, Schulter-, Kragen-, Nacken- und Helm-Geometrie mit mehr Radialsegmenten.
  - **Echte 3D-Laufrad-Rotation:** Vorder- und Hinterrad (`G.wheel3d` mit 50-mm-Carbon-Felge, Felgen-Akzenten & 12 Speichen) drehen sich exakt mit der Fahrgeschwindigkeit (`o.d / 0.336`).
  - Wiegetritt (angehobene Hüfte + leichtes Rahmen-Wiegen) und Aero-Tuck (flacherer, vorgeneigter Oberkörper) auch in 3D aktiv.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.18-Features.

## v0.16.18 – 19.12.2026 (Pro-Upgrade der 2D- & 3D-Fahrer- und Rennrad-Grafik)
- **2D-Fahrer & Carbon-Aero-Rennrad auf Pro-Niveau überarbeitet:**
  - Mehrschichtiger, tageszeitabhängiger Bodenschatten unter Reifen und Fahrer.
  - Echtes 50-mm-Carbon-Aero-Rennrad (Räder strikt in einer Linie) mit abgesenkten V-Sattelstreben (Dropped Seatstays), Aero-Sattelstütze, konturiertem Rennradsattel, rotem Aero-Rücklicht (mit weichem Leuchtkranz bei Abend/Nacht), Trinkflasche im Rahmen, Kettenblatt, gestufter Silber-Kassette & Schaltwerk rechts, drehendem Speichen-/Felgenglanz sowie Drop-Bar-Lenker mit Bremsgriffen (Hoods) und Unterlenker-Bögen strikt vor dem Fahrer.
  - Sportlich-anatomische Fahrer-Silhouette für eigenen Fahrer und alle Bots (mit automatischem Detail-LOD): definierte Waden (Gastrocnemius), hohe weisse Aero-Radsocken mit Abschlussbündchen, konturierte Rennradschuhe mit Carbon-Sohle & BOA-Punkt, Bib-Shorts mit Lycra-Verlauf & Beinabschluss-Gripper, V-geschnittenes Pro-Trikot mit 3D-Zylinder-Schattierung, Pro-Team-Streifen, 3 Rückentaschen, Aero-Kragen, Kurzarm-Ärmeln mit dunklem Bündchen, Unterarmen mit Radhandschuhen an den Bremsgriffen, Sportbrillen-Bügeln sowie einem modernen Aero-Rennradhelm mit dunklem EPS-Rand, Team-Mittelkamm, 4 Heck-Lüftungsschlitzen und Hinterkopf-Verstellrad.
- **3D-Fahrer & Rennrad (Three.js) auf dasselbe Pro-Niveau angehoben:**
  - 50-mm-Carbon-Aero-Laufräder mit 12 Speichen, Nabe, gestufter Kassette & Schaltwerk rechts, Carbon-Aero-Rahmen mit abgesenkten V-Sattelstreben, Trinkflasche, konturiertem Sattel mit rotem Rücklicht und Drop-Bar-Lenker mit Bremsgriffen (Räder strikt in einer Linie).
  - Sportlicher 3D-Fahrer mit Bib-Shorts samt Beinabschluss-Gripper, definierter Wade, hohen weissen Aero-Radsocken, konturierten Rennradschuhen, Pro-Trikot mit Team-Streifen & 3 Rückentaschen, Ärmelbündchen, Handschuhen, Sportbrille und Aero-Helm mit EPS-Rand, Heck-Lüftungen & Verstellrad – komplett über gecachte Geometrien für flüssige 60 fps auch im Peloton.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, 2D/3D-Schalter sowie alle v0.16.8–v0.16.17-Features.

## v0.16.17 – 19.12.2026 (Auto-Pause bei Trittstopp & 1-Tipp-Schnellstart «↻ Letzte Fahrt»)
- Auto-Pause bei Trittstopp (`S.autoPause`):
  - Neue Einstellung «Auto-Pause» (`Aus` / `5 s` / `10 s`, Standard `5 s`, defensiv validiert und dauerhaft gespeichert).
  - Sobald während einer normalen Fahrt (nach dem ersten Tritt oder ab 3 s Fahrzeit) weder Leistung noch Kadenz anliegen (`P <= 0 && cad <= 0`), pausiert die Fahrt nach Ablauf der eingestellten Zeit automatisch, ohne das grosse Pause-Menü zu öffnen: Fahrzeit, Workout-Timer, Distanz, Samples und Durchschnitte bleiben sauber eingefroren.
  - Oben in `#hNext` erscheint mit höchster Priorität das pulsierende Banner «⏸ Auto-Pause · Weiter treten zum Fortsetzen»; sobald wieder getreten wird (`P >= 15` oder `cad >= 20`), laufen Fahrt und Workout sofort und nahtlos ohne einzigen Tipp weiter. Manuelle Pause behält jederzeit Vorrang; in der Demo und bei `Aus` bleibt Auto-Pause inaktiv.
- 1-Tipp-Schnellstart «↻ Letzte Fahrt» (`#homeRepeat`) auf der Startseite:
  - Speichert beim Start jeder normalen Fahrt (nicht in der Demo) Route, Modus, Workout, Tageszeit und Wetter defensiv unter `vt_last_cfg_v1`.
  - Zeigt direkt unter «▶ Fahrt starten» einen kompakten Button «↻ Nochmal: <Route> · <Workout/Freie Fahrt>» (sauber mit Ellipsis auf Desktop und Handy), der mit einem Tipp exakt diese Konfiguration lädt und sofort startet. Gelöschte eigene Workouts oder Routen werden defensiv erkannt und sauber ausgeblendet.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10), Intervall-Vorschau & Segment-Ankündigung (v0.16.11), Intervall-Feedback & Skip (v0.16.12), Touch-Intensität & Intervall-Auswertung (v0.16.13), Workout-Baukasten (v0.16.14), Watt-Glättung & Trink-Erinnerung (v0.16.15) sowie 1-Tipp-Runde & Wochen-Fortschritt (v0.16.16).

## v0.16.16 – 19.12.2026 (1-Tipp-Runde mit Runden-Feedback & Wochen-Fortschritt)
- 1-Tipp-Runde (Lap) mit 4-s-Runden-Feedback:
  - Die «ZEIT»-Kachel im HUD (`#tTime`) ist während einer normalen Fahrt (nicht in der Demo und nicht während des Countdowns) direkt antippbar und startet mit 3-s-Prellschutz eine neue Runde; die Rundenanzeige zählt manuelle und Strecken-Runden sauber hoch.
  - Neuer Button «🏁 Neue Runde» im Pause-Menü (`#pauseLap`, nur in normaler Fahrt sichtbar, nicht in der Demo), der dieselbe Runden-Funktion auslöst und das Pause-Menü direkt schliesst.
  - Bei jeder manuellen Runde (Tipp auf `#tTime`, `#pauseLap`, Touch-Leiste oder Taste `L`) erscheint für 4 s oben in `#hNext` eine kompakte Auswertung der abgeschlossenen Runde (z. B. `🏁 Runde 1 · 5:00 · Ø 184 W · Ø 146 bpm`, Puls wird ohne Pulsgurt weggelassen). Die 15-s-Workout-Vorschau und das 4-s-Intervall-Feedback behalten Vorrang; Runden-Feedback steht vor der Trink-Erinnerung.
- Wochen-Fortschritt auf der Startseite (`#weekCard`):
  - Neue Einstellung «Wochenziel» (`S.weekGoalMin`, 1 h bis 15 h in 30-min-Schritten, Standard 3 h, defensiv validiert und dauerhaft gespeichert).
  - Kompakte Karte «Diese Woche · Mo–So» auf der Startseite: zählt exakt die Fahrten der aktuellen Kalenderwoche (Montag 00:00 bis Sonntag 23:59 Ortszeit) mit Fahrtenzahl, Gesamtzeit, Distanz, TSS, Prozent-Badge und Fortschrittsbalken (grün mit «✓ Wochenziel erreicht!» ab 100 %; freundlicher Leerzustand bei 0 Fahrten).
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10), Intervall-Vorschau & Segment-Ankündigung (v0.16.11), Intervall-Feedback & Skip (v0.16.12), Touch-Intensität & Intervall-Auswertung (v0.16.13), Workout-Baukasten (v0.16.14) sowie Watt-Glättung & Trink-Erinnerung (v0.16.15).

## v0.16.15 – 19.12.2026 (Umschaltbare Watt-Glättung 1 s / 3 s / 10 s & Trink-Erinnerung)
- **Umschaltbare Watt-Glättung direkt im HUD & in den Einstellungen:** Die WATT-Kachel im HUD ist jetzt direkt antippbar und wechselt reihum zwischen `3 s` (Standard), `10 s` und `1 s` – sichtbar am kompakten Badge neben «Watt» (`3s` / `10s` / `1s`) und kurzem Toast. Auch per Taste `G` (ausserhalb von Eingabefeldern) oder in den Einstellungen unter «Watt-Glättung» umschaltbar und dauerhaft gespeichert. Die 1-s-Aufzeichnung (`R.samples`, FIT/TCX-Export, Bestwerte) bleibt unverfälscht.
- **Trink-Erinnerung (Aus / 10 / 15 / 20 min):** In den Einstellungen konfigurierbar (Standard: `15 min`). Während normaler Fahrten (freie Fahrt & Workout, nicht in der Demo und nicht während Pause) erscheint zu jedem Intervall für ca. 5 s ein gut lesbares Cyan-Banner (`💧 Kurz trinken · 15 min`) mit sanftem Doppel-Tropfen-Ton (respektiert Stummschaltung). Intervall-Vorschau (15 s), Intervall-Feedback (4 s) und Segment-Ankündigungen haben immer Vorrang; die Trink-Erinnerung nutzt sauber den freien Slot innerhalb eines 15-s-Fensters ohne Überlappung.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10), Intervall-Vorschau & Segment-Ankündigung (v0.16.11), Intervall-Feedback & Skip (v0.16.12), Touch-Intensität & Intervall-Auswertung (v0.16.13) sowie Workout-Baukasten (v0.16.14).

## v0.16.14 – 19.12.2026 (Eigener Workout-Baukasten «+ Eigenes Workout»)
- **Workout-Baukasten direkt in der Workout-Auswahl:** Über den neuen Knopf «+ Eigenes Workout» lassen sich eigene Intervall-Workouts (oder reine Z2-Blöcke mit 1 Intervall / 0 min Pause) direkt am Handy oder Desktop erstellen, speichern, sofort auswählen und wieder löschen.
- **Konfigurierbare Blöcke & 1-Tipp-Vorlagen:** Name, Aufwärmen (0–20 min, Rampe 50–65 % FTP), Intervalle (1–12× Belastung 0.5–60 min bei 50–150 % FTP und Pause 0–15 min bei 40–85 % FTP; Pause entfällt nach dem letzten Intervall oder bei 0 min) und Ausfahren (0–20 min, Rampe 60–45 % FTP) sowie drei Schnell-Vorlagen («Z2 45 min», «4×4 VO2max», «3×10 Sweet Spot»).
- **Live-Vorschau im Baukasten:** Zeigt sofort das farbige Zonen-Profil, die Gesamtdauer, die echten Ziel-Watt passend zur eigenen FTP (Belastung & Pause) sowie den geschätzten TSS.
- **Nahtlose Integration & Verwaltung:** Eigene Workouts werden defensiv unter `vt_custom_wo_v1` in `localStorage` gespeichert, erscheinen mit «Eigenes»-Badge, Mini-Profilbalken und «✕»-Löschknopf (mit sauberem Rückfall auf das erste Standard-Workout) und funktionieren ohne Sonderfälle mit Intervall-Toren, 15-s-Vorschau, 4-s-Feedback, Intervall-Überspringen, ±5 %-Touch-Intensität, Fahrtende-Auswertung und Verlauf.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10), Intervall-Vorschau & Segment-Ankündigung (v0.16.11), Intervall-Feedback & Skip (v0.16.12) sowie Touch-Intensität & Intervall-Auswertung (v0.16.13).

## v0.16.13 – 19.12.2026 (Workout-Intensität per Touch & Intervall-Auswertung am Fahrtende)
- Touch-Steuerung für Workout-Intensität (−5 % / +5 %): Kompakte, gut tippbare Pill (`−` · `100 %` · `+`) direkt oben rechts im Workout-HUD (`#hWo`) bei Watt-Workouts (ERG), inklusive sofortiger Aktualisierung von Soll-Watt, Intervall-Vorschau und Workout-Balken sowie farblicher Hervorhebung bei geänderter Intensität (50 %–150 %, Tipp auf den Prozentwert setzt auf 100 % zurück). Bei reinen Kadenz-Workouts automatisch ausgeblendet. Zusätzlich kompakte Intensitäts-Zeile direkt im Pause-Menü.
- Intervall-Auswertung am Fahrtende: Protokolliert während des Workouts jeden abgeschlossenen oder übersprungenen Block (inkl. laufendem Block ab 5 s bei frühzeitigem Beenden) und zeigt auf dem Abschlussbildschirm (sowie im Fahrt-Detail) eine kompakte, scrollbare Karte «Workout-Intervalle» mit Blockname, Dauer, Soll vs. Ø Ist und farbcodiertem Zielbereich-Badge (Grün ab 80 %, Gelb 50–79 %, Orange unter 50 %, Grau für übersprungen). In freier Fahrt bleibt die Abschlussansicht unverändert.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10), Intervall-Vorschau & Segment-Ankündigung (v0.16.11) sowie Intervall-Feedback & Skip-Steuerung (v0.16.12).

## v0.16.12 – 19.12.2026 (Intervall-Feedback & Skip-Steuerung im Workout)
- Intervall-Feedback direkt nach jedem abgeschlossenen Workout-Intervall: Erfasst während jedes Blocks die Ist-Werte (Ø Watt, bei Kadenz-Workouts zusätzlich Ø Kadenz, sowie % der Zeit im Zielbereich für genau diesen Block) und blendet nach dem Wechsel für 4 s eine kompakte Auswertung oben im HUD ein (z. B. «✓ Einfahren · Ø 142 W · 94 % im Ziel», Grün ab 80 %, Gelb 50–79 %, Orange unter 50 %). Bei kurzen Folgeintervallen hat die 15-s-Vorschau automatisch Vorrang.
- Intervall überspringen im Workout: Neuer Button «⏭ Intervall überspringen» im Pause-Menü (nur während eines aktiven Workouts sichtbar, nicht in freier Fahrt, Demo oder nach Abschluss) sowie Tastenkürzel `N` (ausserhalb von Eingabefeldern). Ein Tipp springt sauber zum nächsten Intervall, schliesst das Pause-Menü direkt, aktualisiert Balken/Zeit/Soll-Watt sofort und zeigt für 2,5 s «⏭ Intervall übersprungen» statt einer falschen Wertung. Beim letzten Intervall wird das Workout sauber abgeschlossen und die Fahrt läuft in freier Fahrt weiter.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9), leuchtende Tore & 3D-HUD (v0.16.10) sowie Intervall-Vorschau & Segment-Ankündigung (v0.16.11).

## v0.16.11 – 19.12.2026 (Intervall-Vorschau mit Widerstands-Hinweis & Segment-Ankündigung)
- Workout Intervall-Vorschau (ab 15 s vor Wechsel): Ein kompakter, gut lesbarer Hinweis oben in der Mitte kündigt das nächste Intervall an, ohne Fahrer, Soll/Ist-Watt oder Fahrerliste zu verdecken (Handy hoch, Handy quer und TV).
  - Bei Ziel-Watt-Workouts: nächstes Ziel-Watt und direkter Handlungs-Hinweis für manuelle Widerstandsregelung («Widerstand ↑» ab +10 W, «Widerstand ↓» ab −10 W, sonst «halten»).
  - Bei Kadenz-Workouts: nächste Ziel-Kadenz, Gang-/Widerstands-Hinweis («leichter ↓» / «schwerer ↑») und Richtwert-Watt.
  - Beim letzten Intervall: «Gleich in X s: Workout fertig 🏁».
  - Dezenter 3-2-1-Countdown-Ton bei 3, 2 und 1 s vor dem Wechsel (nur bei eingeschaltetem und nicht stummgeschaltetem Ton, einmal pro Sekunde, abgesichert gegen gesperrten AudioContext).
- Segment-Ankündigung in freier Fahrt: 15–250 m vor dem nächsten Sprint- oder KOM-Starttor erscheint oben eine klare Vorwarnung («⚡ Sprint … in … m» in Grün, «⛰ KOM … in … m» in Orange/Rot). Sobald das Segment startet oder passiert ist, blendet sie sauber aus; bei aktivem Workout oder in der Demo überlagert sie nichts.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer/Helm (v0.16.8), Umgebungs-Fallbacks (v0.16.9) sowie leuchtende Tore und 3D-HUD (v0.16.10).

## v0.16.10 – 19.12.2026 (Leuchtendes Zwift-Tor in 2D & 3D, 3D-HUD-Feinschliff)
- Leuchtendes Zwift-Tor in 2D und 3D: Über die gesamte Strasse spannt sich jetzt ein modernes, leuchtendes Portal mit zwei seitlichen Pfeilern, hellem Querbalken, halbtransparentem Lichtvorhang und leuchtender Bodenlinie. Typ-Farben machen sofort klar, was kommt: Grün für Sprint, Rot/Orange für Berg/KOM, Cyan/Weiss für Ziel/Runde und Gelb/Orange für das Ende des laufenden Workout-Intervalls.
- Schon aus bis zu 250 m Entfernung sichtbar, sodass man im Training gezielt auf Sprints, KOMs, Rundenziele und Intervallgrenzen zufahren kann. Ohne Tor in Sicht entsteht kein zusätzlicher Zeichen-Overhead.
- 2D-Tiefensortierung: Tore und Fahrer werden exakt nach Distanz gemischt; Fahrer fahren sauber durch das Tor hindurch und werden danach nicht vom Tor überdeckt. Landschaft und Bäume bleiben unberührt.
- 3D (Three.js): Jedes sichtbare Tor wird exakt an der Streckenrichtung ausgerichtet und nutzt nur zwei wiederverwendete Geometrien (minimaler Draw-Call-Aufwand für flüssige 60 fps auf Handy und TV), inklusive scharfem Typ-Schild im Bogen.
- 3D-HUD-Feinschliff:
  - Der 2D-Neigungshinweis («Kamera-Neigung aus – für flüssige 60 fps») wird nur noch im 2D-Modus (`!S.v3d`) ausgelöst, da 2D-Kamera-Neigung in 3D nicht aktiv ist.
  - Aktiver 3D-Status einheitlich auf allen drei 🧊-Knöpfen (Touchbar `[data-tc="v3d"]`, Desktop/TV `#desk3d`, Demo `#demo3d`) mit orangefarbenem Rahmen/Glow und `aria-pressed="true"`, synchronisiert bei Fahrt-/Demo-Start, `toggle3d()`, Taste `V` und Einstellungswechsel.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus, Räder in einer Linie, Fahrer-Ausrichtung und Helm aus v0.16.8 sowie Umgebungs-Fallbacks aus v0.16.9.

## v0.16.9 – 19.12.2026 (3D-Schwarzbild und 2D-Farbfehler bei ungültiger Umgebung behoben)
- 3D-Schwarzbild behoben: Bei unbekannten Tageszeit-Werten in `ENV.tod` (z. B. aus ungültigem `localStorage` oder Skript-Aufrufen) fehlte in `render3d()` ein Fallback für `dark`. Dadurch wurde `uDark` im WebGL-Shader zu `NaN` und Strasse, Gelände, Häuser sowie Fahrer blieben pechschwarz (nur Himmel und Namen waren sichtbar). `resolveEnv()` prüft Tageszeit und Wetter jetzt strikt gegen die gültigen Werte, und `render3d()` nutzt sichere Fallbacks.
- 2D-Untergrund behoben: Bei unbekannten Wetter-Werten in `ENV.wx` fehlten in `envTheme()` Fallbacks für `fogMax` und `fogPow`, wodurch `mix()` ungültige `rgb(NaN,...)`-Farben lieferte und die 2D-Strasse vom Meerblau überdeckt wurde. `envTheme()`, `mix()` und `mixHex()` sind jetzt gegen `NaN` abgesichert.
- 2D/3D-Umschaltung: Beim Wechsel auf 3D werden Kamera-Glättung (`G.cam`) und Frame-Zeitstempel (`G.last`) sauber zurückgesetzt.
- Unverändert: Bluetooth, ANT+ (`ANT_NETWORK_KEY=null`), Wiederverbinden, Protokoll, 2D als Standard, Demo-Modus und 2D/3D-Knöpfe.

## v0.16.8 – 16.12.2026 (Lenker vor dem Fahrer, Helm als Helmschale, 2D/3D-Knopf in der Demo)
- 2D: Der Lenker wurde als dunkler Bügel über den unteren Rücken gezeichnet, mit den Händen an den Enden. Dadurch sass der Fahrer scheinbar rückwärts. Der Lenker wird jetzt vor dem Oberkörper gezeichnet und liegt damit vor dem Fahrer in Fahrtrichtung, vom Rücken verdeckt. Die Arme führen nach vorne zum Lenker, die Hände sind von hinten verdeckt.
- 2D-Helm: Vorher eine flache Scheibe über einem grossen sichtbaren Kopf. Jetzt eine runde, glatte Helmschale, die den Kopf bis zum Kragen umschliesst, mit zwei angedeuteten Lüftungsschlitzen.
- 3D: Der Fahrer sitzt richtig herum, der Lenker liegt vor ihm (per Seitenansicht geprüft). Der Helm war eine weisse Kugel mit kleinem Anhängsel hinten und einem in Trikotfarbe getönten Grat oben, der als Fleck auf dem Helm erschien. Jetzt eine glatte, längliche Helmschale ohne Fleck.
- Gilt für den eigenen Fahrer und die Bots.
- Demo: Die Demo-Leiste hat neu einen 2D/3D-Knopf 🧊, gleiches Symbol und gleiche Funktion wie in der normalen Fahrt. Er ist am Handy im Hoch- und Querformat und auf dem TV sichtbar und antippbar und verdeckt die Demo-Regler nicht. Knopf in der normalen Fahrt, Einstellung «Ansicht» und Taste V bleiben.
- Normale Fahrt auf TV und Desktop ohne Touch: Dort fehlte die Touchbar und damit der 2D/3D-Knopf. Neu gibt es links über dem Ton-Knopf einen sichtbaren 🧊-Knopf mit gleicher Funktion. Er verdeckt keine Anzeigen. Am Handy bleibt der Knopf in der Touchbar; in der Demo wird nur der Knopf der Demo-Leiste gezeigt.
- Unverändert: Bluetooth, ANT+, Wiederverbinden, Protokoll, 2D als Standard, Räder in einer Linie wie in v0.16.7, Bäume hinter den Fahrern, Soll/Ist, Fahrerliste.

## v0.16.7 – 16.12.2026 (Bäume hinter den Fahrern, Soll/Ist auch im Kadenz-Training, Fahrerliste am Handy)
- 2D: Die neue Landschaft aus v0.16.6 (Asphalt-Körnung, Gras, Bäume am Rand) wurde nach den Fahrern gezeichnet und lag dadurch über ihnen, besonders in Kurven. Sie wird jetzt vor Sprites und Fahrern gezeichnet. Fahrer liegen immer vor Bäumen, Büschen und Hintergrund.
- 3D: Nach der Welt wird der Tiefenpuffer geleert, danach werden die Fahrer gezeichnet. Bäume oder Gelände näher an der Kamera können die Fahrer nicht mehr überdecken. Die Fahrer verdecken sich untereinander weiterhin richtig.
- Soll/Ist-Watt: Im Ziel-Watt-Training (auch FTP-Test) war die Anzeige auf dem Handy sichtbar. Im Kadenz-Training fehlte sie; dort erscheinen jetzt Soll (Richtwert-Watt) und Ist gross nebeneinander, das Kadenz-Ziel bleibt stehen. Freie Fahrt und Demo haben keine Wattvorgabe und bleiben ohne Anzeige.
- Fahrerliste «FAHRER · GRUPPE …»: Sie war nicht verschwunden, aber im Hochformat am Handy auf die eigene Zeile eingeklappt, und Antippen öffnete sie nicht, weil alle HUD-Felder `pointer-events:none` haben. Die Liste nimmt Antippen jetzt an, und im Hochformat ist sie zu Beginn der Fahrt aufgeklappt.
- Unverändert: Bluetooth, ANT+, Wiederverbinden, Protokoll, 2D als Standard, Räder wie in v0.16.6.

## v0.16.6 – 16.12.2026 (Landschaft mit Struktur, Soll/Ist-Watt, Segmentbalken)
- Kamera wie in der Zwift-Vorlage: 2D 3.8 m hinter dem Fahrer auf 1.7 m Höhe, 3D 4.2 m dahinter auf 1.9 m, mittig. Räder bleiben echte Räder in Fahrtrichtung.
- Behoben: In 2D verschwand der eigene Fahrer mit der näheren Kamera zeitweise, weil nahe Strassenstücke (unter 0.8 m vor der Kamera) samt Fahrer übersprungen wurden. Der Fahrer wird dort jetzt immer gezeichnet.
- Landschaft: 2D mit Asphalt-Körnung, Grasflecken, Grasbüscheln und Bäumen am Rand; 3D mit kräftigerer Asphalt- und Grasstruktur im Shader (ohne zusätzliche Zeichenaufrufe). Die Kurvenglättung aus v0.16.5 bleibt.
- Hinweis «Kamera-Neigung aus – für flüssige 60 fps»: erscheint nur kurz (ca. 2.5 s), stand aber mitten im Bild und verdeckte in 3D den Fahrer. Er steht jetzt oben unter der Datenleiste und ist kleiner.
- Ziel-Watt-Training: Soll-Watt und Ist-Watt gross nebeneinander; Ist-Wert grün im Zielbereich, sonst gelb/rot.
- Segmentbalken: läuft ab bis zum nächsten Segment, mit Restzeit als Zahl und Name des nächsten Segments. Ohne Workout (z. B. freie Fahrt, Demo) nicht sichtbar.
- Windschatten- und Watt-Hinweise liegen im Workout unterhalb des Fahrers, damit sie Soll/Ist nicht verdecken.
- Vorgemerkt für die nächste Runde: leuchtendes Tor wie in Zwift.

## v0.16.5 – 16.12.2026 (Räder in einer Linie, Kurven ohne Ruckeln, runder)
- 2D: Vorder- und Hinterrad stehen jetzt in einer Linie wie bei einem echten Velo von hinten. Die Ansicht ist leicht erhöht, darum schaut das Vorderrad etwas höher zwischen den Beinen über dem Hinterrad hervor. Kein seitlich versetztes Rad und kein blauer Querrahmen mehr; Gabel und Sattelrohr senkrecht in derselben Linie.
- 3D: Die Verfolgerkamera steht wieder mittig hinter dem Fahrer (vorher 1.7 m seitlich) und etwas höher (3.1 m statt 2.5 m). Beide Räder liegen sichtbar in einer Linie, der Fahrer ist wieder in der Bildmitte.
- Behoben: In Kurven ruckelte das Bild. Ursache: Die 2D-Strasse wurde in 5-m-Stücken gebaut und die Krümmung des aktuellen Stücks immer ganz statt anteilig gerechnet. Alle 5 m (bei 25 km/h ca. alle 0.7 s) sprang dadurch die ganze Strasse samt Fahrern und Häusern seitlich – im Test bis 1.3 m in 40 m Entfernung, jetzt höchstens 0.1 m Knick und kein Sprung mehr. Die Blickrichtung (Hintergrund, Berge) wird jetzt zwischen den Stücken interpoliert statt in Stufen nachgeführt.
- 2D-Qualität: Die automatische Qualitätsanpassung wechselt viel seltener (erst nach 2.5 s statt 1.5 s Langsamkeit, Hochstufen frühestens nach 15 s, eine zu langsame Stufe wird 10 min gemieden). Jeder Wechsel ändert die Canvas-Grösse und erzeugt einen Hänger. Die tiefste Stufe ist nicht mehr so grob (72 % statt 50 % Auflösung), das Bild wirkt weniger eckig.
- Runder: 2D-Fahrer mit weichen Schultern, runden Schulterkappen, Knien und leicht gerundeten Waden. 3D-Räder und Körper mit deutlich mehr Segmenten.
- Landschaft 2D: ruhigere Asphalt- und Randstreifen (weniger Streifenmuster), weisse Randlinien. Farbmischung des Seitenstreifens korrigiert (wurde vorher ungültig berechnet).
- Unverändert: Fahrer bleibt aufrecht, nur die Beine bewegen sich; Demo-Ende ohne Speicherfrage; Bluetooth, Wiederverbinden, ANT+ und Protokoll (53 Funktionen identisch mit v0.16.4).

## v0.16.4 – 16.12.2026 (2D: zwei Räder klar sichtbar)
- 2D: Das Vorderrad ist jetzt schräg versetzt hinter dem Hinterrad sichtbar, klar radförmig (Reifen, helle Felge, Speichen) und über einen blauen Rahmen mit dem Hinterrad verbunden. Fahrer und Velo bleiben eine zusammenhängende Figur wie bisher: Der Fahrer sitzt auf dem Sattel, die Beine gehen zu den Pedalen, der Rahmen liegt unter dem Fahrer. Vorher war das Vorderrad nur ein schmaler grauer Streifen neben dem Hinterrad.
- Fahrer bleibt aufrecht, nur die Beine bewegen sich, kein Pendeln nach links und rechts (unverändert aus v0.16.3).
- 3D unverändert: Durch die seitliche Kamera sind beide Räder klar sichtbar.
- Bluetooth, Wiederverbinden, ANT+ und Protokoll unverändert.

## v0.16.3 – 16.12.2026 (flüssigere Fahrt, weniger Pendeln, Demo ohne Speicherfrage)
- Behoben: Die Welt bewegte sich beim Fahren ruckelig. Ursache: Die Anzeige rechnete die Position zwischen den Physikschritten zwar weiter, nahm dafür aber den Zeitpunkt, an dem das Bild gerade berechnet wurde. Dieser Zeitpunkt schwankt gegenüber dem Bildschirmtakt (das Bild wird zum Bildschirmzeitpunkt angezeigt), dadurch sprang die Welt von Bild zu Bild unterschiedlich weit (teilweise auf das Dreifache bzw. unter die Hälfte). Ausserdem blieb die Bewegung nach 150 ms ohne Physikschritt stehen. Neu richtet sich die Anzeige nach dem Bildschirmzeitpunkt jedes Bildes (requestAnimationFrame), die Weiterrechnung läuft bis 300 ms, und die Bildschirmzeit läuft nie rückwärts. Messung headless 412×891, Demo: Schwankung der angezeigten Geschwindigkeit von Bild zu Bild (Variationskoeffizient) 2D ca. 0.28–0.31 → ca. 0.008, 3D ca. 0.34–0.39 → ca. 0.007, keine Rücksprünge und kein Stillstand mehr. In 2D folgen Kamerarichtung und -neigung jetzt zeitbasiert statt pro Bild. Hinweis: Headless-Werte sagen nichts über die Bildrate auf dem Handy.
- 3D: Die Verfolgerkamera steht jetzt leicht seitlich (1.7 m), dadurch sind Hinterrad und Vorderrad beide sichtbar. Vorher lag das Vorderrad genau hinter dem Hinterrad, das Rad sah aus wie ein Einrad.
- 2D: Neben dem Hinterrad ist jetzt ein leicht versetztes Vorderrad mit Gabel gezeichnet, damit auch hier zwei Räder zu sehen sind.
- Fahrer bleibt auf Geraden gerade: Das Pendeln von Oberkörper und Fahrer nach links und rechts ist ganz entfernt (0 statt 0.035 rad in v0.16.2). Nur Beine, Kurbel und Pedale bewegen sich, der Oberkörper bleibt ruhig. Die Kurvenneigung ist dezenter (halb so stark, höchstens 0.2 statt 0.42 rad).
- Demo-Modus: Die Speicherfrage kam aus dem Pausenmenü («Beenden & speichern» / «Verwerfen»), das der Pausenknopf der Demo-Leiste und die Zurück-Taste öffnen. Im Demo-Modus zeigt das Pausenmenü dort nur noch «✖ Demo beenden», das direkt zum Start zurückführt. Auch «Verwerfen» fragt in der Demo nicht mehr nach. Gespeichert wird eine Demo nie. Bei echten Fahrten bleibt das Pausenmenü mit Speichern und der Nachfrage beim Verwerfen unverändert.
- Bluetooth, Wiederverbinden, ANT+ und Protokoll unverändert.

## v0.16.2 – 16.12.2026 (Geräusche und Hintergrundmusik)
- Fahrgeräusche, komplett per Web Audio im Browser erzeugt (keine Audiodateien, nichts von fremden Servern, keine Lizenzfragen): Fahrtwind abhängig vom Tempo, Rollgeräusch der Reifen, leises Kettenrauschen und leise Klicks im Takt der Kadenz.
- Umgebung passend zur Strecke: Meeresrauschen mit Wellen an der Küste, leiseres Wasser am See, sonst dezente Vogelstimmen.
- Hintergrundmusik: ruhige, warme Instrumentalschleife (Flächen-Akkorde Cmaj7–Am7–Fmaj7–G6, Bass, sanfte Zupftöne, leichtes Echo), 76 bpm.
- Ton startet erst mit dem Start der Fahrt oder der Demo (Tippen). Einstellungen: Fahrgeräusche und Hintergrundmusik je ein/aus mit eigener Lautstärke, gemerkt unter vt.audio.
- Stummschalt-Knopf während der Fahrt unten links, über der Bedienleiste; im Hochformat weder über dem Fahrer noch über den Daten.
- Pause, Ende und App im Hintergrund blenden den Ton aus. Funktioniert auch im Demo-Modus.
- Bluetooth, ANT+, Protokoll, Community, Assistent, Demo und Layout sonst unverändert.


## v0.16.0 – 16.12.2026 (3D-Grafik läuft jetzt mit Three.js)
- 3D-Ansicht auf Three.js (r187, MIT) umgestellt. Three.js liegt fest im Projekt (vendor/three.module.min.js, kein CDN), ist im Offline-Cache und wird von GitHub Pages und vom Server (VPS/Docker) ausgeliefert.
- Three.js übernimmt WebGL-Kontext, Puffer, Shader-Programme, Zeichenreihenfolge, Grösse und den Neuaufbau nach Verlust des Grafikkontexts. Welt, Strecken, Fahrer (rund, Kurvenneigung, Tritttakt), Himmel, Nebel, Texturen und die Interpolation gegen das 10-Hz-Ruckeln sind unverändert übernommen.
- Neu sichtbar: weiche Schatten unter den Fahrern (vorher wegen falscher Anzahl nicht gezeichnet).
- Three.js wird erst geladen, wenn 3D gebraucht wird. Lädt es nicht oder fehlt WebGL2, bleibt die App bei 2D.
- Grundlage für die nächsten Schritte (Ton/Musik, später echte 3D-Modelle und Licht/Schatten von Three.js).
- Unverändert: Bluetooth (Pedale, Pulsgurt, Wiederverbinden, gemerktes Gerät), ANT+, Protokoll kopieren, Community, Assistent, Hochformat, Simulator.
- Cache 0.16.0, Versionsanzeige v0.16.0.

## v0.15.2 – 16.12.2026 (Fahrer runder und dynamischer)
- 3D-Fahrer: Körper aus Kapseln und Ellipsoiden statt Quadern – runde Hüfte, schmalere Taille, runde Schultern, Arme mit runden Gelenken, runder Helm, runde Räder mit Felge. Beine (Ober-/Unterschenkel) ebenfalls rund.
- 2D-Fahrer: rundere Silhouette mit schmalerer Taille, runden Schultern, rundem Helm mit Glanz, runden Knien und Rad mit Felge; etwas grösser dargestellt.
- Dynamik (3D und 2D): Fahrer neigt sich in Kurven in die Kurve (abhängig von Kurvenradius und Tempo, max. ca. 24°), Oberkörper wippt leicht im Tritttakt (Kadenz), bei hoher Leistung etwas tiefere Haltung. Alle Übergänge weich geglättet.
- Interpolation der Anzeige aus v0.15.0/v0.15.1 unverändert.
- Cache 0.15.2, Versionsanzeige v0.15.2.

## v0.15.1 – 16.12.2026 (Grafik Runde 2: 2D erwachsener, 3D-Fahrer und -Häuser)
- 2D: Himmel mit sanftem Verlauf, weichem Sonnenschein und flachen, weichen Wolkenschleiern statt Comic-Formen. Bergketten in 3–4 Schichten mit Dunst zum Fuss (Luftperspektive), Schnee nur als zarter Anflug, Dunstband am Horizont. Ruhigere Himmelsfarben.
- 2D: Tannen aus 6 feinen, zweifarbig schattierten Stufen, Häuser mit Dachüberstand, Fenstern mit Läden, Tür und Kamin, Wand- und Dachfarbe je Haus verschieden; Chalets ebenso. Keine dicken Umrisse.
- 3D-Fahrer neu: Trikot in der Fahrerfarbe mit Schattierung und Streifen, dunkle Hose, Arme mit Ärmeln, Unterarmen und Handschuhen, Nacken, Helm mit Streifen in Trikotfarbe. Beine treten weiter. Textur wird beim Fahrer ausgeschaltet.
- 3D-Häuser: Satteldach mit Überstand, Fenster mit Läden, Tür, Kamin, mehrere Wand- und Dachfarben, ein oder zwei Stockwerke.
- 3D-Himmel: Horizont-Dunst in der Nebelfarbe, damit Himmel und ferne Landschaft ineinander übergehen.
- Stabilität: Beim Wiederaufnehmen nach «Pause» springt die Anzeige nicht mehr (Zeitbasis der Interpolation wird zurückgesetzt, in der Pause wird nicht extrapoliert). Neuer Test tests/run-test-v151.js: Rundenende, Pause/Weiter, Tempowechsel, 2D und 3D – Position läuft nie rückwärts, Kamera springt nicht.
- Cache 0.15.1, Versionsanzeige v0.15.1.

## v0.15.0 – 16.12.2026 (Grafik Runde 1: 3D-Ruckeln, realistischere Darstellung)
- Behoben: 3D «flackerte» bzw. ruckelte. Ursache: Die Physik (Position) wird nur alle 100 ms neu berechnet, gezeichnet wird mit bis zu 60 fps – die Welt sprang dadurch nur 10×/s weiter. Für die Anzeige wird die Position jetzt zwischen den Physikschritten mit der aktuellen Geschwindigkeit weitergerechnet (auch Mitfahrer, Trittfrequenz; gilt auch für 2D). Messung 412×891: Bildunterschiede zwischen Frames jetzt gleichmässig statt Spitzen bei jedem Physikschritt. Im Stillstand war das Bild schon vorher stabil (kein Z-Fighting, 24-Bit-Tiefe).
- Zusätzlich für die Tiefenstabilität: Nahebene 0.3 → 0.7 m, Mittellinie und Randlinien näher an der Fahrbahn (0.012/0.014 m statt 0.025/0.02 m).
- 3D realistischer: prozedurale Texturen im Shader (Wiese mit grossen und feinen Flecken, Asphalt mit feiner Körnung, Erde), leichtes Tonemapping, Strassenstreifen dezenter. Textur in Weltkoordinaten, damit sie nicht mitwandert; bei Qualität «Niedrig» bzw. tiefster Auto-Stufe aus.
- Bäume: Fichten mit gezackten, unregelmässigen Astkränzen, Laubbäume mit Krone aus mehreren Ballen, mehr Farbabstufung. Die einfachen Kegel-/Rauten-Bäume aus den Streckenstücken entfallen, wenn Instancing verfügbar ist.
- 2D erwachsener: Wiese entsättigt und ruhiger, stärkere Luftperspektive zum Horizont, bunte Randstreifen durch dezente Bankettfarbe ersetzt.
- Cache 0.15.0, Versionsanzeige v0.15.0.

## v0.14.3 – 15.12.2026 (Sicherheit Community-Server)
- Beitritt nur noch mit gültigem, nicht widerrufenem, nicht abgelaufenem Einladungscode (Standard: 1 Nutzung, optional max_uses). Ohne oder mit falschem Code: 403. Kein offener Beitritt, auch nicht bei leerer Datenbank.
- Admin-Rolle nur noch über eine ausdrückliche Admin-Einladung (CLI im Container: node server/server.js create-invite --admin). «Wer zuerst beitritt, wird Admin» entfällt.
- Admin-Token (admin-token.txt) gilt nur noch lokal: 127.0.0.1 ohne Proxy-Header. Über die öffentliche Adresse: 403. CLI-Befehle arbeiten direkt auf der Datenbank.
- Admin-Endpunkte nur mit Admin-Gerät. Admin-Einladungen per HTTP gesperrt, unbekannte Felder (z. B. role/admin bei Beitritt oder Namensänderung) ergeben 403.
- Neues Gerät für einen Admin: Bestätigung am angemeldeten Admin-Gerät mit Warnhinweis (confirmAdmin).
- Strengere Limits: Beitritt 5 Fehlversuche/15 min pro IP und 60/h gesamt, Pairing 10/10 min, Admin 20/min und 10 Fehlversuche/h. Pairing-Geheimnis konstant-zeitlich verglichen.
- Audit-Log in der Datenbank (Einladungen, Widerruf, Entfernen, Admin-Geräte, abgelehnte Admin-Zugriffe). CLI: audit.
- Admin-Verwaltung in der App: Mitglieder entfernen, Geräte abmelden, offene Einladungen widerrufen. Sich selbst bzw. den letzten Admin entfernen ist gesperrt.
- Assistent «Erste Fahrt» jetzt in 5 Schritten: Pedale und Pulsgurt getrennt. Der Weiter-Knopf folgt live dem Status: verbunden → «Weiter» (hervorgehoben), beim Verbinden mit Statusanzeige, sonst «Ohne Pedale weiter» bzw. «Ohne Pulsgurt weiter». Zurück-Knopf und «Schritt x von 5».
- Neuer Name: «IndoorWatt» statt «Velo-Trainer» (Titel, App-Name, Startbild, Diagnose-Protokoll, FIT- und Export-Dateinamen, TV-Menüeintrag, Server-Name «indoorwatt-community»). Unverändert, damit nichts verloren geht: gespeicherte Daten (vt.*), Repo und Pages-Adresse, Docker-Volume, Ordner auf dem Server, Installationspfade am TV-PC. Alte Offline-Caches werden beim Update aufgeräumt.
- Neue Tests tests/run-test-v143.js (Server) und tests/run-test-v143ui.js (Assistent). Cache 0.14.3, Versionsanzeige v0.14.3.

## v0.14.2 – 15.12.2026 (Sensoren, Protokoll, Hochformat-Handy)
- Behoben: Garmin Rally liess sich nach «Trennen» nicht mehr erneut verbinden. Nach dem Trennen wird das Gerät jetzt gemerkt: «Verbinden» verbindet es ohne neue Geräteauswahl. Nach einem Fehlschlag öffnet «Verbinden» die Geräteauswahl. Verspätete Trenn-Ereignisse werden ignoriert, Verbindungsaufbauten laufen nicht mehr parallel, nach dem Trennen wartet die App kurz (Android). Ein hängender Zustand wird beim Tippen auf «Verbinden» zurückgesetzt. Gilt für alle Bluetooth-Sensoren. Notifications und Listener werden beim Trennen aufgeräumt.
- Behoben: ANT+-Stick blieb nach einem Fehler auf «Trennen» stehen; jetzt geht «Verbinden» wieder.
- Fehler beim Verbinden stehen im Protokoll in klaren Worten.
- Behoben: «Protokoll kopieren» in der Sensor-Diagnose. Zwischenablage, sonst Textfeld mit execCommand, sonst wird der Text markiert. Das Protokoll ist markierbar und wird nicht mehr jede halbe Sekunde neu geschrieben. Ergebnis als Hinweis.
- Hochformat-Handy (bis 500 px breit): zwei kompakte Wertezeilen (Watt, Puls, Kadenz, Zeit; darunter Distanz, Tempo, Steigung, Höhe klein), Workout-Anzeige klein oben darunter, Hinweis kurz («▲ Mehr Druck +56 W»), Fahrerliste eingeklappt (antippen zum Öffnen), 2D-Horizont tiefer, damit Fahrer und Strasse in der freien Mitte liegen. Safe Areas berücksichtigt. TV und Querformat unverändert.
- Neuer Test tests/run-test-v142.js, Screenshot tests/shots/v142-portrait-412x891.png.
- Cache 0.14.2, Versionsanzeige v0.14.2.

## v0.14.1 – 15.12.2026 (Review-Nachtrag)
- Pairing-Bestätigung am Handy mit Warnhinweis («nur bestätigen, wenn genau dieser Code auf deinem eigenen TV/PC steht») und «Abbrechen». Grund: Ein fremder Pairing-Link könnte sonst ein fremdes Gerät mit deinem Konto verbinden.
- Solange die Rückfrage zu einem fremden Server offen ist, wird keine Pairing-Bestätigung angezeigt.
- Cache 0.14.1, Versionsanzeige v0.14.1.

## v0.14 – 15.12.2026 (Feinschliff, Gesamt-Review, Doku)
- Behoben: Im Modus «Server liefert die App mit aus» hat der Service Worker auch API-Antworten (Feed, Rangliste) gecacht. Der Feed blieb dadurch veraltet, und Antworten mit Token lagen im Browser-Cache. API-Aufrufe gehen jetzt immer direkt an den Server.
- deploy.sh bricht ab, wenn der ANT+-Schlüssel, eine Datenbank, eine .env oder das Admin-Token im Build landen würde.
- Doku: README und INSTALL mit Community-Teil, server/README.md mit geprüften Hosting-Kosten und Schritten für den VPS, neue ROADMAP.md mit Priorisierung der späteren Ideen.
- Neuer Test tests/run-test-v14.js (Service Worker und API, TV-Ansicht der Community).
- Cache 0.14.0, Versionsanzeige v0.14.

## v0.13 – 15.12.2026 (Community II)
- Anmeldung am TV/PC per QR-Code: Der TV zeigt einen QR, das angemeldete Handy scannt und bestätigt (Device-Pairing). Alternativ Code eintippen.
- Server kann die App selbst ausliefern (SERVE_APP=1), dann gibt es nur einen Origin und kein Mixed-Content-Problem.
- Sicherer Pairing-Ablauf: Der TV erzeugt sein Geräte-Token selbst und schickt es beim Start mit; der Server speichert nur den Hash. Damit liegt nie ein Token im Klartext in der Datenbank (bisher kurz bis zur Abholung).
- Schutz vor fremden Links: Öffnet ein angemeldetes Gerät einen Einladungs- oder Pairing-Link mit einer anderen Server-Adresse, fragt die App zuerst nach und schickt das Token nicht an den fremden Server. Wer die Server-Adresse ändert, wird abgemeldet.
- Server-Härtung: X-Forwarded-For nur mit TRUST_PROXY=1 (sonst liessen sich Rate-Limits umgehen), zu grosse Anfragen sauber mit 413, ungültige Zahlen in Feed/Rangliste abgefangen, Zeitzone Europe/Zurich für die Ranglisten (Compose).
- Neuer Test tests/run-test-v13s.js (Sicherheit), Testlauf aller Tests mit tests/run-all.sh.
- Cache 0.13.0.

## v0.12 – 15.12.2026 (Community I)
- Optionaler Community-Server unter server/ (Node.js ohne externe Abhängigkeiten, SQLite), Docker-Compose mit einer Datei, optionaler Caddy für HTTPS auf einem VPS, Backup-Skript.
- Beitritt per Einladungs-QR (Link mit Code und Server-Adresse), nur Name eingeben, Gerät bekommt ein langlebiges Token. Höchstens 5 Nutzer.
- Community-Seite: Fahrten hochladen (automatisch nach der Fahrt, idempotent), Feed, Wochen- und Monatsrangliste. Admin kann Einladungs-QR in der App erzeugen.
- Ohne Server-Adresse läuft alles wie bisher offline. Lokale Fahrten bleiben unverändert.
- Cache 0.12.0, Versionsanzeige v0.12.

## v0.11 – 15.12.2026 (Grafik-Details II, Stabilität)
- WebGL-Kontextverlust (z. B. nach Standby am TV oder Handy): Die Fahrt läuft in 2D weiter, nach der Wiederherstellung wird 3D automatisch neu aufgebaut (bisher blieb es dauerhaft bei 2D).
- Behoben: Der neue Himmel-Shader liess einen WebGL-Fehler (INVALID_OPERATION) zurück, weil die Attribute des Hauptshaders beim Zeichnen des Himmels aktiv blieben.
- Vegetation per Instancing wird nur im sichtbaren Bereich um den Fahrer hochgeladen (weniger Speicher und Zeichenaufwand).
- Neuer Test tests/run-test-v10.js (alle Routen, Wetter, LOD, Animation, Fallback ohne Instancing) und tests/run-test-v11.js (Kontextverlust).
- Cache 0.11.0, Versionsanzeige v0.11.

## v0.10 – 15.12.2026 (Grafik-Details I)
- Gelände neben der Strasse mit Hügeln und Mulden aus einem wiederholbaren Rauschen in Weltkoordinaten, Sonnenlicht über Flächennormalen (dezent, ohne Streifen), abgedunkelte Bankette (Ambient Occlusion).
- Strasse mit weissen Randlinien und leichter Asphaltkörnung; Bergkulisse aus drei gestaffelten Ketten mit Schneegrenze.
- Himmel mit eigenem Shader: Verlauf, Sonne je Tageszeit, ziehende Wolken, Dunst am Horizont. Fällt der Shader aus, bleibt der bisherige Himmel.
- Bäume, Büsche, Grasbüschel, Felsen und Zäune per Instancing (ANGLE_instanced_arrays), nur in der Nähe der Fahrerposition gezeichnet (LOD). Ohne Instancing bleibt die bisherige Darstellung.
- Weiche Schattenflecken unter Bäumen, Felsen und Fahrern.
- Fahrer: Kurbel und Pedale drehen mit der Kadenz, Beine folgen per Zweigelenk-Berechnung dem Pedal.
- Cache 0.10.0, Versionsanzeige v0.10.

## v0.9.1 – 15.12.2026 (ANT+-Schlüssel nicht im Repo)
- Der öffentliche ANT+-Netzwerkschlüssel ist aus dem Code entfernt (ANT_NETWORK_KEY = null).
- ANT+: Ohne Schlüssel zeigt die Sensoren-Seite einen Hinweis. Eintragen unter Sensoren → 🔬 Diagnose; der Schlüssel wird nur lokal auf dem Gerät gespeichert. Den Schlüssel erhalten ANT+-Mitglieder bzw. Lizenznehmer von Garmin/Dynastream (ANT+ Alliance). Bluetooth-Sensoren wie die Garmin-Pedale brauchen ihn nicht.
- Cache 0.9.1, Versionsanzeige v0.9.1.

## v0.9 – 15.12.2026 (Installation ganz einfach)
**Neu**
- install-tv-pc.sh: TV-PC in einem Befehl (Kiosk-Autostart ?tv=1, Bildschirm bleibt an, Bluetooth-Flag, optional ANT+-udev-Regel mit angekündigtem sudo), idempotent, --dry-run, --uninstall. shellcheck sauber.
- «📱 Aufs Handy»: QR-Code der App-URL, eingebetteter QR-Generator (offline, Byte-Modus, Fehlerkorrektur M, bis Version 10).
- «⬇ App installieren» über beforeinstallprompt, sonst Hinweis passend zum Gerät.
- INSTALL.md (Handy, TV-PC, Updates). deploy.sh legt INSTALL.md und install-tv-pc.sh mit auf die Seite (curl-Link).
- Startseite etwas kompakter (13 Knöpfe passen auf 1080p und TV-Modus).
- Cache 0.9.0, Versionsanzeige v0.9.

## v0.8 – 15.12.2026 (Statistik, Audio, FTP-Vorschlag)
**Neu**
- Statistik-Seite: Power-Kurve (5 s–60 min, gesamt/6 Wochen), FTP-Verlauf, Trainingslast CTL/ATL/TSB aus TSS, Wochensummen, Pulszonen. Eigenes Canvas-Charting, TV (eine Seite, D-Pad) und Handy.
- Audio: WebAudio-Töne (Countdown 3-2-1, Ziel-Watt zu tief/hoch mit Hysterese, Segment, Bestzeit, Abzeichen), Lautstärke 0–10, einzeln abschaltbar; Sprachansagen Deutsch (speechSynthesis, bevorzugt Schweizer Stimme).
- Auto-FTP-Vorschlag nach der Fahrt (beste 20 min × 95 %), nie automatisch übernommen; «Nein danke» wird gemerkt. FTP-Änderungen werden mit Quelle protokolliert.
- 60-min-Bestwert pro Fahrt; Verlauf bis 500 Fahrten.
- Cache 0.8.0, Versionsanzeige v0.8.

## v0.7 – 15.12.2026 (Härtung)
**Neu**
- Assistent «Erste Fahrt» (Browser-Check, Pedale, Gewicht/FTP, Probefahrt 10 min), überspringbar und jederzeit wieder aufrufbar.
- Export/Import aller Daten als JSON (Verlauf wird beim Import zusammengeführt), Speicheranzeige, Warnung ab 80 %, Sicherungs-Erinnerung, dauerhafter Speicher angefragt.
- Auto-Pause bei Sensor-Abbruch mit Warnung und automatischem Weiterfahren.
- Auto-Qualität auch für 2D; Einstellung heisst jetzt «Grafik-Qualität (2D und 3D)».

**Leistung**
- 2D: Strassen-Segmente werden pro Farbe gesammelt gezeichnet (statt rund 1500 Einzel-Füllungen und 300 Clip-Bereichen pro Bild), Hintergrund (Himmel, Sonne, Wolken, Berge) zwischengespeichert, Clipping nur noch, wo eine Kuppe etwas verdeckt.

**Behoben (Review)**
- Speichern schlug bei vollem Speicher still fehl → Fahrt konnte verloren gehen. Jetzt: alte Sekundendaten opfern, sonst deutliche Warnung.
