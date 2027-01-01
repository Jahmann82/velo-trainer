# IndoorWatt Community-Server

Kleiner Server für die Mini-Community (standardmässig höchstens 20 Nutzer, `MAX_USERS`). Für den Community-Feed und die Rangliste reichen Zusammenfassungen; angemeldete Nutzer können zusätzlich Fahrten inkl. Sekundendaten und Einstellungen serverseitig ablegen (Variante B).
Node.js ohne externe Abhängigkeiten (eingebautes `node:sqlite`), Daten in einer SQLite-Datei im Volume. Beim Start werden fehlende Tabellen/Spalten automatisch angelegt (`CREATE IF NOT EXISTS`, `ALTER TABLE` im Try/Catch) – vor grösseren Umstellungen wie üblich `./server/backup.sh` ausführen.

App und Server laufen zusammen auf https://indoorwatt.jahmann.ch (`SERVE_APP=1`). Das GitHub-Repo ist nur die Quelle.
Läuft die App vom Community-Server selbst (`SERVE_APP=1`, z. B. https://indoorwatt.jahmann.ch), gilt Einladungspflicht: ohne Code und ohne bestehende Anmeldung keine App-Nutzung und kein Speichern auf dem Server. Die Server-Adresse ist die aktuelle Origin – kein manuelles Eintragen. Wer das Projekt selbst hostet, hat eigene URL und eigenen Server. Ohne Community-Server (nur statische App) läuft alles wie bisher offline.

**Gerät-Anmeldung verloren (bestehendes Konto):** Keine neue Einladung verwenden (die legt einen neuen Nutzer an). Stattdessen einmalig im Container:

~~~
docker compose exec community node /app/server/server.js create-recovery [--user-id 1] [--hours 24]
~~~

Der Befehl schreibt einen einmaligen Link nach `recovery-link.txt` im Datenordner (und auf stdout). Den Link nur an den betroffenen Nutzer schicken – nicht öffentlich posten. Nach dem Öffnen ist dasselbe Konto wieder angemeldet; lokale bzw. unter `u<id>.*` abgelegte Fahrten werden abgeglichen.

## Lokal starten (Test)

Hinweis: Auf der Build-Box gab es kein Docker. Getestet wurde der Server dort direkt mit Node.js 24 (inkl. Ende-zu-Ende-Tests in headless Chrome); die Compose-Datei ist syntaktisch geprüft, aber nicht mit Docker gestartet.

Mit Docker (empfohlen):
~~~
cp .env.example .env        # optional, Standardwerte reichen lokal
docker compose up -d
~~~
Dann im Browser: http://localhost:8787 (der Server liefert die App gleich mit aus).

Ohne Docker (Node.js 24):
~~~
SERVE_APP=1 DATA_DIR=./server/data node server/server.js
~~~

## Admin: Einladungen und Nutzer
Beim ersten Start erzeugt der Server ein Admin-Token und speichert es in `admin-token.txt` im Datenordner (im Container: Volume `community-data`, Datei nur für den Besitzer lesbar).
~~~
docker compose exec community node /app/server/server.js invite    # Einladungscode + Link (QR-Inhalt)
docker compose exec community node /app/server/server.js users     # Nutzer, Geräte, Fahrten
docker compose exec community node /app/server/server.js remove 3  # Nutzer inkl. Fahrten löschen
~~~
Der Link aus `invite` lässt sich in der App als QR zeigen (Community → «＋ Einladung (QR)», nur als Admin). Admin wird nur, wer mit einer Admin-Einladung beitritt (`server.js create-invite --admin`).

## Serverdaten-Zugang (Betreiber, v0.16.117)
Zusätzlicher Zugang nur für den Betreiber, getrennt vom Community-Login und von der Admin-Rolle in der App. Dort sieht man pro Community-Nutzer die gespeicherten Fahrten (inkl. als gelöscht markierte) und kann einzelne Einträge soft-löschen (`deleted_at`), damit Sync sie nicht wieder hochlädt.

1. In der Server-`.env` die Variable `ADMIN_PASSWORD` setzen (nicht committen). Fehlt sie oder ist leer, ist der Zugang aus und liefert keine Daten.
2. App öffnen: `https://<deine-domain>/?serverdaten=1` (lokal z. B. `http://127.0.0.1:8787/?serverdaten=1`).
3. Passwort eingeben. Sitzung gilt serverseitig (Bearer-Token); nach Abmelden oder Ablaufen keine Daten mehr.

API (nur mit gültiger Betreiber-Sitzung): `POST /api/serverdaten/login`, `GET /api/serverdaten/rides`, `POST /api/serverdaten/rides/delete`, `POST /api/serverdaten/logout`. Community-Mitglieder kommen ohne dieses Passwort nicht hinein. Rate-Limit gegen Durchprobieren; Passwortvergleich zeitkonstant; keine Secrets in Logs.

## Ablauf für Nutzer
1. **Beitreten (Handy):** Einladungs-QR mit der Kamera scannen → App öffnet sich mit Server und Code → nur den Namen eingeben → «Beitreten». Das Gerät bekommt ein langlebiges Geräte-Token.
2. **TV/PC anmelden:** Dort Community öffnen → «QR-Code zum Anmelden zeigen». Mit dem angemeldeten Handy scannen → «Bestätigen». Alternativ den angezeigten Code im Handy unter Community → «Gerät anmelden» eintippen. Der Code gilt 5 Minuten und nur einmal.
3. **Fahrten:** werden nach dem Speichern automatisch hochgeladen, zusätzlich über «↻ Fahrten hochladen» bzw. «Abgleichen». Mehrfaches Hochladen erzeugt keine Duplikate; gelöschte Fahrten erscheinen nicht mehr im Feed.
4. **Ansehen:** Feed (neueste Fahrten aller) und Rangliste Woche/Monat nach Distanz. Eigene Daten (Fahrten, Einstellungen) nur über `/api/me/*` mit Geräte-Token – Admin sieht nur Anzahlen, keine Trainingsdetails anderer.

## Sync-API (Variante B, Kurzüberblick)
| Endpunkt | Zweck |
|----------|--------|
| `POST /api/rides` | Wie bisher Zusammenfassungen für den Feed; optional `summary` |
| `POST /api/me/rides` | Volle Fahrten inkl. `summary` / `samples` (Body bis 2,5 MB) |
| `GET /api/me/rides` | Eigene Fahrtenliste (ohne Samples); optional `?since=` |
| `GET /api/me/rides/:id` | Eine Fahrt inkl. Samples |
| `POST /api/me/rides/delete` | Soft-Delete (`deleted_at`) |
| `GET/POST /api/me/store` | Schlüssel-Wert-Einstellungen (Whitelist) |
| `GET /api/me/sync` | Kombi-Pull Fahrten + Store |
| `GET /api/me/download` | JSON-Backup nur für den angemeldeten Nutzer |

Nutzer-ID kommt immer aus dem Geräte-Token, nie aus dem Request-Body. Spezialtabellen: `rides` (erweitert um `summary_json`, `samples_json`, `updated_at`, `deleted_at`) und `user_kv`. Die Schema-Änderung ist additiv und läuft beim Serverstart. Vor dem späteren Deploy: `./server/backup.sh`. Es gibt keine einmalige Übernahme alter lokaler Daten.

Kein Community-Live-Fahren. TV-Cast (v0.17.14) nutzt eigene Endpunkte `/api/tv/create`, `/api/tv/join`, `/api/tv/push`, `/api/tv/poll`, `/api/tv/beat`, `/api/tv/end`. Sitzungen nur im Speicher, Token als Hash, kein Datenbankschema. `/tv` liefert die App aus.

Kein Live-Fahren. Die Datenstruktur (Nutzer, Geräte, Fahrten mit Zeitstempel) ist so angelegt, dass später Live-Status oder gemeinsame Fahrten ergänzt werden können.

## Sicherheit
- Geräte-Tokens, Einladungs- und Pairing-Codes werden nur als SHA-256-Hash gespeichert. Beim Pairing erzeugt der TV sein Token selbst; der Server kennt nur den Hash.
- Ein angemeldetes Gerät folgt keinem Link auf einen anderen Server ohne Rückfrage (sonst könnte ein präparierter QR-Code das Token abgreifen).
- Pairing: Der TV kennt zusätzlich ein Geheimnis; nur er kann das neue Token abholen.
- Rate-Limits pro IP (Beitritt, Pairing, Admin) und pro Nutzer (Uploads). Die IP aus X-Forwarded-For gilt nur mit TRUST_PROXY=1 (hinter Caddy, Port 8787 nur auf 127.0.0.1).
- CORS nur für https://jahmann82.github.io, localhost und den eigenen Origin (Modus «Server liefert App mit aus»).
- Eingaben werden bereinigt und in der App escaped ausgegeben.
- Keine Secrets im Repo: Token entstehen erst beim Start im Daten-Volume.
- Abmelden löscht nur das Token dieses Geräts.

## Backup
~~~
./server/backup.sh            # legt ./backup/community-JJJJMMTT-HHMMSS.db an
~~~
Wiederherstellen (die Dateien `-wal` und `-shm` müssen weg, sonst spielt SQLite den alten Stand wieder ein):
~~~
docker compose stop community
docker compose run --rm --no-deps -T --user root -v "$PWD/backup:/restore:ro" community sh -c \
  'rm -f /data/community.db-wal /data/community.db-shm && cp /restore/DATEI.db /data/community.db && chown node:node /data/community.db'
docker compose up -d community
~~~
- **Strava-Schlüssel:** Das Backup enthält ihn nicht. `STRAVA_TOKEN_KEY` in `.env` setzen und getrennt aufbewahren.
- **Zweiter Ort:** Die Backups liegen auf demselben Server. Regelmässig auf einen anderen Rechner kopieren.

## Hosting: lokal testen, später kleiner VPS

**Wichtig:** Die App auf GitHub Pages läuft über https. Ein Browser blockiert von dort Aufrufe an einen http-Server (Mixed Content). Der Server braucht deshalb https, oder die App wird vom Server selbst geladen.

**Empfehlung**
1. **Jetzt lokal testen:** `docker compose up -d` auf einem Rechner im Heimnetz, App vom Server laden: http://localhost:8787. Port 8787 ist standardmässig nur auf 127.0.0.1 gebunden; sollen andere Geräte im Heimnetz direkt zugreifen, in `.env` bewusst `BIND=0.0.0.0` setzen (nur im vertrauten Netz, da unverschlüsseltes HTTP). So gibt es kein Mixed-Content-Problem. Andere ausserhalb des Heimnetzes erreichen den Home-PC aber nicht.
2. **Für die Community mit mehreren Personen: kleiner gemieteter VPS.** Derselbe Stack läuft ohne Umbau dort, mit Caddy für automatisches HTTPS:
   - Domain (oder Subdomain) per DNS-A-Record auf die IP des VPS zeigen lassen.
   - Docker installieren, Repo holen, `.env` aus `.env.example` mit `DOMAIN=` und `PUBLIC_URL=https://<domain>` anlegen, `BIND` muss nicht gesetzt werden: Port 8787 ist standardmässig nur auf 127.0.0.1 gebunden und damit nicht direkt aus dem Netz erreichbar.
   - `docker compose --profile vps up -d`
   - App unter https://<domain> öffnen: die Server-Adresse ist vorbelegt. Alternativ Einladungs-QR oder manuell eintragen (z. B. wenn die App noch von GitHub Pages kommt).

**Kosten (geprüft am 15.12.2026 auf den Anbieterseiten, vor dem Kauf nochmals prüfen)**
- **Infomaniak VPS Lite (Schweiz, Genf):** ab CHF 2.70 pro Monat für 1 vCPU, 2 GB RAM, 20 GB. Der Preis gilt bei jährlicher Bindung und wird als Einmalbetrag für 12 Monate bezahlt. Quelle: https://www.infomaniak.com/de/hosting/vps-lite
- **Hetzner Cloud CX23 (Deutschland/Finnland):** 5.99 € pro Monat zzgl. MwSt. (2 vCPU, 4 GB RAM, 40 GB, 20 TB Traffic), stundengenau abgerechnet, jederzeit kündbar. Am 15.12. war der Tarif auf der Seite teils als «not available» markiert (Verfügbarkeit je Standort). Quelle: https://www.hetzner.com/cloud/cost-optimized/
- Dazu eine Domain oder Subdomain, deren A-Record auf den VPS zeigt (für das HTTPS-Zertifikat von Caddy). Quelle: https://caddyserver.com/docs/automatic-https

**Empfehlung:** Infomaniak VPS Lite, wenn die Daten in der Schweiz liegen sollen und 12 Monate Bindung okay sind; Hetzner CX23, wenn du monatlich flexibel bleiben willst. Docker installieren nach https://docs.docker.com/engine/install/ubuntu/

**Schritte auf dem VPS (Ubuntu)**
~~~
# 1. Docker installieren (Anleitung oben), dann:
git clone https://github.com/Jahmann82/velo-trainer.git && cd velo-trainer
cp .env.example .env     # DOMAIN, PUBLIC_URL setzen, BIND=127.0.0.1 und TRUST_PROXY=1 aktivieren
docker compose --profile vps up -d
docker compose exec community node /app/server/server.js create-invite --admin   # erste Einladung (du wirst Admin)
~~~
Danach den Einladungslink als QR auf dem Handy öffnen (oder in der App unter Community die Adresse eintragen).

Für eine kleine Community (bis ca. 20 Nutzer) reicht der kleinste Tarif locker.

Tunnel-Lösungen auf dem Home-PC (Tailscale Funnel, Cloudflare Tunnel) wären technisch möglich, sind aber nicht der Hauptweg, weil der Home-PC dann dauerhaft laufen und gepflegt werden muss.

## Später: gemeinsames Fahren
Noch nicht gebaut. Vorgesehen: ein Endpunkt für den aktuellen Stand (Route, Distanz) mit kurzer Gültigkeit und Abruf im Sekundentakt oder Server-Sent Events. Die Anmeldung und Geräte-Tokens bleiben gleich.

## Installation auf dem Infomaniak VPS Lite (15.12.2026)
- Server: Ubuntu 26.04, Docker Engine aus dem offiziellen Docker-Repo (inkl. Compose-Plugin), unattended-upgrades aktiv.
- Firewall auf dem VPS: `ufw` erlaubt nur 22, 80 und 443.
- Dateien liegen in `~/velo-trainer` (nur Dockerfile, Compose, App-Dateien und `server/`). `.env`: `DOMAIN=indoorwatt.jahmann.ch`, `PUBLIC_URL=https://indoorwatt.jahmann.ch`, `SERVE_APP=1`, `BIND=127.0.0.1`, `TRUST_PROXY=1`, `TZ=Europe/Zurich`, Rechte 600.
- Start: `docker compose --profile vps up -d --build` (beide Container mit `restart: unless-stopped`).
- Einladung: `docker compose exec community node /app/server/server.js invite`. Admin-Token: `/var/lib/docker/volumes/velo-trainer_community-data/_data/admin-token.txt`.
- Backup: Cron täglich 03:15 Uhr Serverzeit (der VPS läuft auf UTC, also 04:15 Uhr Zürcher Zeit im Winter), `./server/backup.sh`, die letzten 14 Sicherungen bleiben in `~/velo-trainer/backup`.
- Wichtig: Im Infomaniak Manager muss die Firewall des VPS eingehend TCP 80 und 443 erlauben, sonst kann Let's Encrypt kein Zertifikat ausstellen.

## Neue Version ausrollen
App und Server immer zusammen aktualisieren. Auf dem VPS in `~/velo-trainer`:
~~~
./server/backup.sh                                   # zuerst sichern
# neuen Stand holen: Dockerfile, .dockerignore, docker-compose.yml, index.html, sw.js, manifest.json,
# INSTALL.md, README.md, CHANGELOG.md, icons/, vendor/ und server/ (die vorhandene .env nicht überschreiben)
docker compose --profile vps up -d --build
curl -fsS https://indoorwatt.jahmann.ch/api/health   # erwartet: "ok":true
~~~
Geräte zeigen danach «Neue Version verfügbar». Zurück geht es mit dem vorherigen Stand und demselben Befehl.
