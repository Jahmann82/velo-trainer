# Geodaten für Gotthard, Brienzersee und Rüetschberg

Seit v0.16.144 nutzt die 3D-Ansicht der eingebauten Strecken `ch_gotthard` und `ch_brienzersee` echtes Gelände und echte Luftbilder aus Open Government Data von swisstopo. Seit v0.16.149 gilt dasselbe für `ch_ruetschberg` (Rüetschberg-Runde im Thurgau).

## Quellen

| Inhalt | Quelle | Lizenz |
| --- | --- | --- |
| Höhenmodell | swissALTI3D (data.geo.admin.ch, STAC `ch.swisstopo.swissalti3d`, 2-m-Auflösung) | © swisstopo, OGD |
| Luftbild | SWISSIMAGE (STAC `ch.swisstopo.swissimage-dop10`, 2-m-Auflösung) | © swisstopo, OGD |
| Fernstufe | Höhendienst `profile.json` und WMS `ch.swisstopo.swissimage` von geo.admin.ch | © swisstopo, OGD |
| Himmel | Poly Haven HDRI `kloofendal_48d_partly_cloudy_puresky` | CC0 |
| Rüetschberg-Routing / Gebäude / Bichelsee | OpenStreetMap + BRouter | ODbL |
| Gotthard-Fahrbahnbelag (Nordrampe und Tremola) | OpenStreetMap `surface=sett`/`cobblestone` (Overpass entlang der ganzen GPX, nicht nur Südrampe) | ODbL |
| Gotthard-Barrieren (Leitplanke, Mauer, Bord) | OpenStreetMap `barrier=guard_rail`/`wall`/`retaining_wall`/`kerb` (Overpass entlang der GPX) | ODbL |
| Strassenbreite / Markierung | OpenStreetMap `width`/`lanes`/`highway` | ODbL |

Die Quellenangabe steht in den Einstellungen der App unter «Quellen und Credits».

## Kacheln neu erzeugen

Voraussetzungen: Python 3 mit `numpy` und `Pillow` (`pip install numpy pillow`) sowie Internetzugang zu `data.geo.admin.ch`, `api3.geo.admin.ch`, `wms.geo.admin.ch` und `dl.polyhaven.org`.

```sh
python3 tools/gen-geo.py              # alle Strecken und der Himmel
python3 tools/gen-geo.py gotthard     # nur Gotthard
python3 tools/gen-geo.py brienzersee  # nur Brienzersee
python3 tools/gen-geo.py ruetschberg  # nur Rüetschberg-Runde
python3 tools/gen-geo.py sky          # nur den Himmel
```

Rohdaten landen in `~/.cache/velo-geo` (mit `GEO_CACHE=/pfad` änderbar). Der Zwischenspeicher braucht etwa 1 GB und ist nur für einen erneuten Lauf nötig.

Das Skript liest die Streckenpunkte aus `BUILTIN_GPX` in `src/js/09-routen-plaene.js`, rechnet sie mit der Näherungsformel von swisstopo nach LV95 um und wählt für jede 1-km-Kachel den neuesten Jahrgang.

## Aufbau

Je Strecke liegt ein Ordner unter `assets/geo/<strecke>/`. `index.json` beschreibt die Stufen. Eine Kachel deckt lokal `x = i*size … (i+1)*size` (Ost) und `y = j*size … (j+1)*size` (Nord) ab, Ursprung ist der Startpunkt der Strecke.

| Stufe | Kachel | Korridor | Höhen | Luftbild |
| --- | --- | --- | --- | --- |
| 0 | 1024 m | ±350 m | 8 m | 2 m |
| 1 | 4096 m | ±2.5 km | 32 m | 8 m |
| 2 | 16384 m | ±7 km | 128 m | 32 m |

- `L<stufe>_<i>_<j>.png`: Höhen als 16-Bit-Wert in Rot (hoch) und Grün (tief), Einheit 0.1 m, 129 × 129 Stützpunkte, Zeilen von Nord nach Süd.
- `L<stufe>_<i>_<j>.jpg`: Luftbild, gleiche Ausrichtung.
- `assets/geo/sky.jpg` und `sky.json`: obere Halbkugel des HDRI, logarithmisch kodiert, mit Sonnenrichtung und Umgebungslicht.

## Darstellung in der App

`src/js/34-gfx-geo.js` lädt die Kacheln beim Start einer Fahrt. Bis sie bereitstehen oder wenn sie fehlen, zeigt die App die bisherige GPX-Grafik.

- **Rüetschberg:** Höhenprofil und Steigung (`r.el` / `r.gr`, Trainer-Widerstand, HUD) kommen aus swissALTI3D entlang der Fahrbahn, leicht geglättet (Median5 + Fenster 5 zweimal) – nicht aus der GPX-/BRouter-Höhe. Nach dem Tausch werden Profil, Hm-Anzeige und Routenliste neu gezeichnet (`vt-elev-ready`).
- **Gotthard / Brienzersee:** behalten vorerst die GPX-Höhe (Tunnel, Galerien, Felshänge verfälschen Roh-DEM-Samples); Gelände-Mesh folgt dem DEM und wird nahe der Fahrbahn an die GPX-Höhe angeglichen.
- In der Ferne dient das Luftbild als Grundfarbe, in der Nähe übernehmen PBR-Detailtexturen für Gras, Fels und Schnee.
- Alle Modelle stehen 10 cm im Gelände-Mesh.
- ACES-Tonkurve, weiche Schatten von Gelände und Modellen sowie Höhendunst gelten für Gelände, Strasse und Himmel.

`deploy.sh` und `Dockerfile` liefern `assets/geo/` mit aus. Der Service Worker speichert die Kacheln erst beim ersten Abruf.

Pflaster-Albedo (v0.17.21): Wikimedia Commons `File:Tremola_Süd_links_A8381.jpg`, `File:Tremola_Süd_rechts_A_8380.jpg`, `File:Tremola-san-gottardo.jpg` (grau verwitterter Granit, mittlere Luminanz der Fahrbahn ~0.40–0.43); Bauweise IVS TI 6.2.2.
