# Variante B – Sync-API (Implementierungsvertrag)

Nicht deployen. Branch: `cursor/server-speicherung-cfee`. Version in App unverändert lassen (0.16.53). ANT_NETWORK_KEY bleibt null. Keine Secrets. Deutsch mit ss.

## Auth
Alle `/api/me/*`-Endpunkte: Bearer-Geräte-Token. Nutzer-ID **nur** aus Token (`device(req).id`), nie aus Request-Body/Query.

## Schema (SQLite, additive Migration)

### rides (erweitern)
Bestehende Spalten bleiben. Neu:
- `summary_json TEXT` – volle lokale Ride-Zusammenfassung (JSON), optional
- `samples_json TEXT` – `{s:[...], gaps?:...}` Sekundendaten, optional
- `updated_at INTEGER` – ms
- `deleted_at INTEGER` – Löschmarke, NULL = aktiv

Bestehende Feed-/Rangliste-Queries filtern `deleted_at IS NULL`.
Bestehende Zeilen ohne summary_json: beim Pull als Summary aus Spalten bauen.

### user_kv
```
user_id INTEGER, k TEXT, v TEXT, updated_at INTEGER,
PRIMARY KEY(user_id, k), FOREIGN KEY user_id ON DELETE CASCADE
```
Erlaubte Schlüssel (Whitelist):  
`vt.settings`, `vt.sel`, `vt_last_cfg_v1`, `vt_custom_wo_v1`, `vt.wos`, `vt.wofav`,  
`vt.gpx`, `vt.plan`, `vt.ach`, `vt.ftpHist`, `vt.ftpDecl`,  
sowie Präfixe `vt.best.`, `vt.lb.`, `vt.ghost.`

### ride_tombstones (optional, falls deleted_at an rides reicht)
Nicht nötig wenn deleted_at an rides.

## Endpunkte

### POST /api/rides (bestehend, erweitern)
Weiterhin Summary-Upload für Feed. Zusätzlich wenn Body-Ride `summary` oder volle Felder hat: `summary_json` speichern (OR IGNORE / bei Duplikat summary ergänzen wenn leer).  
`deleted_at`-Fahrten nicht wieder einfügen.

### POST /api/me/rides (neu, max Body 2_500_000)
Body: `{ rides: [ { id, date, route, mode, t, dist, elev, avgP, np, tss, avgHr, summary?, samples? } ] }`  
- `id` = client_id  
- `summary` = volles lokales Ride-Objekt (JSON)  
- `samples` = `{s: [...]}` oder null  
Upsert: bei bestehendem (user_id, client_id): Summary/Samples nur ergänzen/überschreiben wenn neuer/reicher; wenn `deleted_at` gesetzt → 200 mit `{skippedDeleted:1}` nicht wiederherstellen.  
Antwort: `{ added, updated, dup, bad, skippedDeleted }`

### GET /api/me/rides
Query: `since` (optional ms), `limit` (max 500).  
Liefert nur Fahrten des Token-Users:  
`{ rides: [{ id, date, route, mode, t, dist, elev, avgP, np, tss, avgHr, summary, hasSamples, updatedAt, deletedAt }] }`  
`summary` aus summary_json oder aus Spalten synthetisiert. Samples **nicht** in der Liste (zu gross).

### GET /api/me/rides/:clientId
Eine Fahrt inkl. samples (wenn vorhanden). 404 wenn andere User-ID oder unbekannt.

### POST /api/me/rides/delete
Body: `{ ids: ["r…"] }` – setzt deleted_at=now(), soft. Antwort `{ deleted: n }`

### GET /api/me/store
Alle user_kv des Users: `{ items: { [k]: { v, updatedAt } } }`

### POST /api/me/store
Body: `{ items: { [k]: { v, updatedAt } } }`  
Nur Whitelist-Keys. Merge: Server behält neueres `updatedAt`. Antwort `{ saved, skipped }`

### Kein /api/me/migrate
Entscheid 25.12.2026: Keine einmalige Übernahme lokaler Daten (es gibt noch keine). Nicht implementieren.

### GET /api/me/sync
Kombi-Pull: `{ rides: [...ohne samples, inkl. deletedAt], store: {...}, serverTime }`  
Optional `?includeDeleted=1` (default an für Tombstones).

### GET /api/me/download
Backup-JSON wie App: `{ app:'IndoorWatt', schema:1, version:'0.16.53', exportedAt, data: { 'vt.rides': stringified, 'vt.ride.ID': ..., 'vt.settings': ... } }`  
Nur Daten dieses Users. Keine vt.com/vt.antkey/vt.stravaq.

### Admin
`/api/admin/users` weiter nur rides-**Anzahl**, keine Summary/Samples anderer.

## Client (src/js/28-server-sync.js + Hooks)

1. Queue `vt.syncq` (lokal, nicht auf Server): ausstehende Ride-Uploads und Deletes.
2. Nach endRide (wenn comOn): lokal speichern (wie heute) → Queue → Upload versuchen.
3. Beim Start und nach Join/Pair: Pull vom Server + lokale Kopie setzen/aktualisieren, dann Queue flush. **Keine** einmalige migrate-Übernahme.
4. Abgleich: Fahrten nach id; Tombstones entfernen lokal; store-Keys nach updatedAt (Server ist Quelle beim Pull).
5. delRide: lokal löschen + Tombstone in Queue + Server POST delete.
6. clearhist: alle ids tombstonen.
7. UI: Community «Abgleichen», Datensicherung «Meine Daten herunterladen» (Server wenn angemeldet).
8. Nutzertrennung (vertretbar): Prefix `u{id}.` für syncbare Keys wenn user.id bekannt; Device-Keys (vt.com, vt.antkey, vt.devs, vt.stravaq, IndexedDB) unprefixed. Grenze dokumentieren.

## Tests (tests/run-test-v1654-sync.js)
Node, ohne Browser wo möglich:
1. Zwei Nutzer join → A Upload Ride → B GET /me/rides sieht nichts von A; A sieht eigene.
2. Erneuter POST derselben client_id → keine Duplikat-Zeile.
3. Delete → GET zeigt deletedAt; erneuter Upload stellt nicht wieder her.
4. Store push + GET sync liefert Store; Download-Format IndoorWatt-Backup.
5. Admin users endpoint liefert keine summary_json.
6. ANT_NETWORK_KEY=null, Schweizer Rechtschreibung in geänderten Dateien.
7. Optional Browser-Smoke: SERVE_APP=1, Join, Sync-Button.

## README
server/README.md: Variante B kurz beschreiben. Additive DB-Schema-Erweiterungen sind automatisch (CREATE/ALTER IF). Keine Nutzerdaten-Übernahme.
