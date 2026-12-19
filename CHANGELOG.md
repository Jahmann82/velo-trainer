# Changelog – IndoorWatt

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
- Im Hintergrund lief die Fahrzeit nur halb oder gar nicht weiter (Timer-Drosselung) → wird bis 2 min nachgerechnet, sonst Pause.
- Kein Hinweis bei Sensor-Abbruch, Workout zählte Nullen → Auto-Pause.
- «Verlauf löschen», «Fahrt löschen», «Verwerfen» ohne Rückfrage → 2× drücken.
- «Verlauf löschen» liess die Sekundendaten liegen (Speicherfresser) → werden mitgelöscht.
- Sehr lange Fahrten: Maximum über Math.max.apply konnte bei sehr vielen Werten abbrechen → Schleife.
- Kamera-Neigung: bei voller Neigung schwarze Ecken → Zoom passend zur Neigung.
- Feine helle Querlinien zwischen Strassen-Segmenten entfernt.
- Auto-Qualität (3D) stieg bei 60 Hz nie wieder hoch → mit Gedächtnis gegen Pendeln korrigiert.
- Cache 0.7.0, Versionsanzeige v0.7.

## v0.6 (M6) – 15.12.2026
**Neu**
- **3D-Ansicht (optional, umschaltbar):** eigenes schlankes WebGL ohne externe Bibliotheken/CDN. Strasse als Band mit Höhenprofil und Kurven, Gelände und Berge je Thema, Wasser an Meer/See, Himmel/Nebel/Dunkelheit je Tageszeit und Wetter, Regen und Sterne, Bäume/Häuser/Felsen/Startbogen. Bots und Ghost als Fahrer-Figuren, Namen über den Köpfen. Verfolgerkamera, alternativ «hoch hinten» (C). Umschalten mit V oder 🧊.
- **Qualität Auto/Niedrig/Hoch** mit fps-Messung; Auto senkt Auflösung, Sichtweite und Deko stufenweise. Ohne WebGL oder bei Kontextverlust automatisch 2D.
- **TV-Modus** (Einstellung oder ?tv=1): Overscan-Rand, grössere HUD-Schrift, kräftiger Fokusrahmen; alle Menüs per D-Pad erreichbar (automatisch geprüft), Zurück-Taste überall, Play/Pause pausiert.
- **Wake Lock vollständig:** nach Sichtbarkeitswechsel neu angefordert, Status in der Diagnose.
- README: Anleitung Ubuntu-PC am TV (Kiosk, Autostart, kein Bildschirmschoner) und Handy → TV (Smart View/Chromecast).
- Cache 0.6.0, Versionsanzeige v0.6 (M6).

**Behoben**
- Fokus-Wiederherstellung in Diagnose/Sensoren konnte bei bestimmten IDs einen Fehler werfen (jetzt getElementById).

## v0.5 (M5) – 15.12.2026
**Neu**
- **GPX-Import** echter Strecken mit geglättetem Höhenprofil, Steigung, Distanz und Höhenmetern. Gespeichert in der Routenliste, mit Bots, Ghost, Bestenliste, automatischem KOM und Zielsprint. A→B-Strecken enden im Ziel (Countdown-Hinweise), Rundkurse laufen in Runden. Importe lassen sich löschen.
- **2 echte Schweizer Strecken:** Gotthardpass Andermatt–Airolo (26 km, 680 Hm) und Meiringen–Spiez entlang Brienzer- und Thunersee (47 km). Strecke: Veloland Schweiz (ASTRA/SchweizMobil, opendata.swiss), Höhen © swisstopo. GPX-Dateien in routes/.
- **Erfolge:** 24 Abzeichen (Distanz, Höhenmeter, Bestzeiten, Workouts, Serien, echte Strecken, Pläne …), dezente Einblendung nach der Fahrt, Übersicht mit Fortschritt.
- **Trainingspläne:** FTP-Aufbau 6 Wochen, Grundlage 4 Wochen, Wiedereinstieg 3 Wochen. Kalender, nächste Einheit mit einem Tipp (auch auf dem Startbildschirm), Fortschritt aus dem Verlauf (km, h, TSS pro Woche).
- **ANT+-Schlüssel** als eine Konstante (ANT_NETWORK_KEY) ganz oben im Script; auf null gesetzt kann man ihn in der Diagnose eingeben.
- Startbildschirm neu geordnet (zwei Spalten), Cache 0.5.0, Versionsanzeige v0.5 (M5).

## v0.4 (M4) – 15.12.2026
**Neu**
- **Sensor-Diagnose** (Sensoren → 🔬 Diagnose): Werte, Paketrate, Rohdaten (hex), Batterie (0x180F), Hersteller/Modell/Firmware, Signalstärke, Anzahl neue Verbindungen, Fähigkeiten des Browsers (Bluetooth, getDevices, watchAdvertisements, WebUSB, Wake Lock, installiert) und ein Protokoll zum Kopieren.
- **Geräte merken und automatisch verbinden** nach dem Neuladen (getDevices, watchAdvertisements, wo vorhanden). Bei Abbruch: mehrere Versuche, danach Warten auf das Funksignal. Klarer Hinweis samt Chrome-Flag, wenn der Browser das nicht kann. «Trennen» vergisst das Gerät.
- **Speedsensor** (CSC, Radumdrehungen) als eigener Sensor, Radumfang einstellbar; geschätzte Leistung aus dem Tempo, wenn kein Powermeter da ist.
- **ANT+ über USB-Stick** (WebUSB, Garmin/Dynastream): Powermeter (Leistung, Kadenz, Balance) und Puls, wird ebenfalls gemerkt.
- **Smart-Trainer:** Modus Steigung (Sim) oder Widerstand fix, liest die Trainer-Fähigkeiten (FTMS Feature, Widerstandsbereich), Testknöpfe in der Diagnose; Tempo vom Trainer wird gelesen.
- **deploy.sh --build-only:** baut pages-repo/ und velo-trainer-pages.zip zum Hochladen, ohne GitHub-Login.
- Service-Worker-Cache auf 0.4.0, Versionsanzeige v0.4 (M4).

**Getestet** mit simulierten Bluetooth-Geräten und simuliertem ANT+-Stick im Headless-Chrome (Verbinden, Abbruch, Auto-Verbinden nach Neuladen, Fallback ohne getDevices). Echte Hardware steht noch aus.

## v0.3 (M3) – 14.12.2026
**Neu**
- **3 neue Routen** (jetzt 5): Waldrunde Tannengrund (10 km, kurze, giftige Wellen), Seeufer Lago Azzurro (16 km flach mit steiler Rampe), Canyon Rossa (24 km, lange Anstiege). Jede hat eigene Landschaft, eigenen Hintergrund und eigene Segmente (Sprints und KOMs).
- **Tageszeit:** Auto (nach Uhrzeit), Morgen, Tag, Abend, Nacht mit Sternen und Mond. **Wetter:** Klar, Wolkig, Regen (animiert), Nebel, Zufall. Auswahl im Setup, während der Fahrt mit den Tasten **T** und **W**.
- **Grafik:** Kurven mit Überhöhung (Banking) und Kamera-Neigung in Kurven. Ist ein PC dafür zu langsam (unter ca. 50 fps), schaltet sich die Neigung automatisch ab. Neue Objekte: Laubbäume, Segelboote, Kakteen, rote Felsen, Büsche.
- **Bot-Gruppen:** Bots fahren an Hinterräder heran, nutzen den Windschatten und bilden Gruppen. Starke Bots greifen an (häufiger am Berg) und sind danach müde. Anzeige «⚡ Name greift an!» und «GRUPPE n» bzw. «SOLO». Bis zu 10 Bots.
- **Ghost:** Deine beste Fahrt pro Route (höchstes Ø-Tempo, ab 5 min) fährt halbtransparent mit, mit Abstand in der Fahrerliste. Lässt sich in den Einstellungen ausschalten.
- **Start-Countdown** 3-2-1-LOS mit Tönen.
- **Bestenlisten:** Top 10 pro Route für Runden und jedes Segment, Platzierung direkt nach dem Ziel. Neuer Bildschirm «🏆 Bestenliste» (im Verlauf).
- Versionsanzeige v0.3 (M3).
- **App (PWA):** installierbar auf Handy und PC (manifest.json, Icons 192/512, Vollbild). Service Worker mit versioniertem Offline-Cache; bei neuer Version Banner «Neue Version verfügbar – Neu laden».
- **Touch:** alle Knöpfe antippbar, Touch-Leiste in der Fahrt (Pause, ＋/−, Runde, Wetter, Vollbild), Anzeige passt sich an Handy quer und hoch an.
- **deploy.sh:** veröffentlicht neue Versionen mit einem Befehl auf GitHub Pages.

**Leistung:** Gemessen in Headless-Chrome ohne GPU, 1920×1080, Nacht + Regen, 10 Bots: 60 fps (95 % der Frames ≤ 17 ms). Ohne GPU kostet die Kamera-Neigung Leistung (ca. 40 fps). Darum schaltet der Leistungswächter sie dort ab.

## v0.2 (M2) – 14.12.2026
**Neu**
- **Eigene Workouts:** Editor mit Fernbedienung (Schritte Konstant/Rampe, Dauer und % FTP mit −/+, Intervall-Block, Name, Speichern/Löschen). Eigene Workouts erscheinen im Ziel-Watt-Training.
- **Import:** Zwift .zwo (Warmup, Cooldown, Ramp, SteadyState, IntervalsT, FreeRide, MaxEffort, Kadenz), .erg (Watt, mit FTP aus der Datei) und .mrc (Prozent).
- **FTP-Rampentest:** 5 min einfahren, dann jede Minute mehr Watt. Der Test endet automatisch, wenn du 10 s unter 60 % der Vorgabe liegst. Neue FTP = 75 % der besten Minute, Knopf «FTP übernehmen». Warnung, wenn der Test auffällig früh endet.
- **FIT-Export** (Garmin-FIT-Aktivität, «Virtuelle Fahrt»): Sekundendaten mit Leistung, Puls, Kadenz, Tempo, Distanz, Höhe und Pedal-Balance, dazu Runden und eine Zusammenfassung (NP, TSS, FTP). Zum Hochladen von Hand in Garmin Connect oder Strava.
- **Verlauf mit Detailansicht:** Diagramm (Leistung nach Zonen, Puls, Höhe), Kennzahlen, beste 5 s, 1 min, 5 min und 20 min, Zonen, Runden, Segmente, FIT-Export, Löschen.
- **Zeit in Zonen** (6 Leistungs-, 5 Pulszonen) in der Zusammenfassung und im Detail.
- **Runden:** automatisch pro Routenrunde, manuell mit Taste **L**.
- **Segmente mit Bestzeiten:** Sprint Leuchtturm und Dünen-Hügel (Küste), KOM Silberhorn (Alpenpass). Anzeige während der Fahrt, 🏆 bei neuer Bestzeit.
- **Pedal-Balance** L/R von den Garmin-Pedalen im HUD, im Mittel pro Fahrt und im FIT.
- Versionsanzeige v0.2 (M2) auf dem Startbildschirm.

**Technik:** Sekundendaten der letzten 15 Fahrten liegen im Browser (localStorage). Die Zusammenfassungen von bis zu 50 Fahrten bleiben erhalten.

## v0.1 (M1) – 14.12.2026
- MVP: Garmin-Pedale (Cycling Power), Pulsgurt, optional Smart-Trainer (FTMS), Simulator; Physik mit Windschatten; Routen Küstenrunde Seewind und Alpenpass Silberhorn in Pseudo-3D; 5 Bots; Freie Fahrt, Ziel-Watt- und Kadenz-Training mit Schalt-Hinweisen; TV-Bedienung; Zusammenfassung und Verlauf.
