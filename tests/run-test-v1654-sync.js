// v0.16.54: Variante B – /api/me/* Sync (Upload, Pull, Store, Delete, Download), Nutzertrennung
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const REPO = process.env.REPO || path.resolve(__dirname, '..');
const PORT = 8796;

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');
const sleep = ms => new Promise(r => setTimeout(r, ms));

function reqJson(port, method, p, body, token) {
  return new Promise((res, rej) => {
    const data = body !== undefined ? JSON.stringify(body) : null;
    const headers = {};
    if (data !== null) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (token) headers['Authorization'] = 'Bearer ' + token;
    const r = http.request({ host: '127.0.0.1', port, method, path: p, headers }, resp => {
      let b = ''; resp.on('data', c => b += c);
      resp.on('end', () => {
        let j = null; try { j = JSON.parse(b); } catch (e) {}
        res({ status: resp.statusCode, headers: resp.headers, text: b, json: j });
      });
    });
    r.on('error', rej);
    if (data !== null) r.write(data);
    r.end();
  });
}

function createInviteCli(dataDir, maxUses, admin) {
  const args = ['server/server.js', 'create-invite', '--max-uses', String(maxUses)];
  if (admin) args.push('--admin');
  const out = execSync('node ' + args.join(' '), {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/) || out.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Einladungscode: ' + out);
  return m[1];
}

function rideRowCount(dbPath, userId) {
  const db = new DatabaseSync(dbPath);
  try {
    return db.prepare('SELECT COUNT(*) n FROM rides WHERE user_id=?').get(userId).n;
  } finally { db.close(); }
}

function makeRide(clientId, extra) {
  const t0 = Date.now() - 3600000;
  const summary = {
    id: clientId,
    date: new Date(t0).toISOString(),
    route: 'Alpenpass',
    mode: 'free',
    t: 1200,
    dist: 10500,
    elev: 280,
    avgP: 215,
    np: 222,
    tss: 28,
    avgHr: 145
  };
  return Object.assign({
    id: clientId,
    date: summary.date,
    route: summary.route,
    mode: summary.mode,
    t: summary.t,
    dist: summary.dist,
    elev: summary.elev,
    avgP: summary.avgP,
    np: summary.np,
    tss: summary.tss,
    avgHr: summary.avgHr,
    summary,
    samples: { s: [[200, 140, 86, 31, 0, 50, 50], [205, 141, 87, 31.2, 8.6, 50.2, 50]] }
  }, extra || {});
}

(async () => {
  const procs = [];
  const dataDir = fs.mkdtempSync('/tmp/iw1654-sync-');
  const dbPath = path.join(dataDir, 'community.db');
  let uA, uB, uAdmin;
  try {
    console.log('\n== 1. Statische Prüfungen ==');
    const idx = rd('index.html');
    ok(/var ANT_NETWORK_KEY\s*=\s*null\s*;/.test(idx), 'ANT_NETWORK_KEY=null');
    const syncFiles = ['server/server.js'];
    const syncGlob = fs.readdirSync(path.join(REPO, 'src/js')).filter(f => /sync/i.test(f)).map(f => 'src/js/' + f);
    for (const f of syncFiles.concat(syncGlob)) {
      if (!fs.existsSync(path.join(REPO, f))) continue;
      ok(!rd(f).includes('ß'), f + ': 0 ß (Schweizer Rechtschreibung)');
    }

    console.log('\n== 2. Server & Community-Nutzer ==');
    const pApp = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: dataDir,
        PORT: String(PORT),
        SERVE_APP: '0',
        STRAVA_CLIENT_ID: '',
        STRAVA_CLIENT_SECRET: ''
      }),
      stdio: 'ignore'
    });
    procs.push(pApp);
    await sleep(900);

    const inv = createInviteCli(dataDir, 3, false);
    uA = (await reqJson(PORT, 'POST', '/api/join', { code: inv, name: 'Alex', label: 'PhoneA' })).json;
    uB = (await reqJson(PORT, 'POST', '/api/join', { code: inv, name: 'Lisa', label: 'PhoneB' })).json;
    ok(!!uA.token && !!uB.token && uA.user.id !== uB.user.id, 'Zwei getrennte Nutzer (A & B)');

    const invAdmin = createInviteCli(dataDir, 1, true);
    uAdmin = (await reqJson(PORT, 'POST', '/api/join', { code: invAdmin, name: 'Admin', label: 'AdminPhone' })).json;
    ok(!!uAdmin.token && uAdmin.user.admin === true, 'Admin-Nutzer angemeldet');

    const noTok = await reqJson(PORT, 'GET', '/api/me/rides');
    ok(noTok.status === 401, 'GET /api/me/rides ohne Token -> 401');

    console.log('\n== 3. Zwei Nutzer: Upload-Isolation ==');
    const rideA = makeRide('r-sync-a1');
    const upA = await reqJson(PORT, 'POST', '/api/me/rides', { rides: [rideA] }, uA.token);
    ok(upA.status === 200 && upA.json && (upA.json.added === 1 || upA.json.added >= 1), 'User A: POST /api/me/rides akzeptiert (added)');

    const listB = await reqJson(PORT, 'GET', '/api/me/rides', undefined, uB.token);
    ok(listB.status === 200, 'User B: GET /api/me/rides -> 200');
    const idsB = listB.status === 200 ? (listB.json && listB.json.rides || []).map(r => r.id) : ['__skip__'];
    ok(listB.status === 200 && !idsB.includes('r-sync-a1'), 'User B sieht A-Fahrt nicht');

    const listA = await reqJson(PORT, 'GET', '/api/me/rides', undefined, uA.token);
    ok(listA.status === 200, 'User A: GET /api/me/rides -> 200');
    const mineA = (listA.json && listA.json.rides || []).find(r => r.id === 'r-sync-a1');
    ok(!!mineA && (mineA.route === 'Alpenpass' || mineA.summary), 'User A sieht eigene Fahrt');

    const detailB = await reqJson(PORT, 'GET', '/api/me/rides/r-sync-a1', undefined, uB.token);
    ok(detailB.status === 404, 'User B: GET /api/me/rides/:id fremde Fahrt -> 404');

    const detailA = await reqJson(PORT, 'GET', '/api/me/rides/r-sync-a1', undefined, uA.token);
    ok(detailA.status === 200 && detailA.json && (detailA.json.samples || detailA.json.id === 'r-sync-a1'), 'User A: Detail inkl. samples');

    console.log('\n== 4. Erneuter Upload gleiche client_id (kein Duplikat) ==');
    const rowsBefore = rideRowCount(dbPath, uA.user.id);
    const upA2 = await reqJson(PORT, 'POST', '/api/me/rides', { rides: [makeRide('r-sync-a1', { avgP: 220, summary: { id: 'r-sync-a1', avgP: 220 } })] }, uA.token);
    ok(upA2.status === 200 && upA2.json, 'Zweiter Upload gleiche id -> 200');
    const dupOrUp = (upA2.json.dup || 0) + (upA2.json.updated || 0);
    ok(upA2.json.added === 0 && dupOrUp >= 1, 'Antwort dup oder updated, nicht added');
    const rowsAfter = rideRowCount(dbPath, uA.user.id);
    ok(rowsAfter === rowsBefore, 'SQLite: keine zweite Zeile für gleiche client_id');

    console.log('\n== 5. Soft-Delete & kein Wiederherstellen per Upload ==');
    const del = await reqJson(PORT, 'POST', '/api/me/rides/delete', { ids: ['r-sync-a1'] }, uA.token);
    ok(del.status === 200 && del.json && del.json.deleted >= 1, 'POST /api/me/rides/delete setzt Tombstone');

    const afterDel = await reqJson(PORT, 'GET', '/api/me/rides?includeDeleted=1', undefined, uA.token);
    const tomb = (afterDel.json && afterDel.json.rides || []).find(r => r.id === 'r-sync-a1');
    ok(!!tomb && tomb.deletedAt > 0, 'GET /api/me/rides: deletedAt gesetzt');

    const revive = await reqJson(PORT, 'POST', '/api/me/rides', { rides: [makeRide('r-sync-a1')] }, uA.token);
    ok(revive.status === 200, 'Upload gelöschter id -> 200');
    const skipped = revive.json && (revive.json.skippedDeleted >= 1 || revive.json.added === 0);
    ok(skipped, 'Gelöschte Fahrt wird nicht wiederhergestellt (skippedDeleted oder kein added)');
    const stillDelR = await reqJson(PORT, 'GET', '/api/me/sync', undefined, uA.token);
    const stillDel = stillDelR.json;
    const syncTomb = stillDelR.status === 200 ? (stillDel && stillDel.rides || []).find(r => r.id === 'r-sync-a1') : null;
    ok(stillDelR.status === 200 && !!syncTomb && syncTomb.deletedAt > 0, 'Nach Re-Upload: deletedAt bleibt in sync');

    console.log('\n== 6. Store, Sync-Pull, Download (ohne Migration) ==');
    const storePut = await reqJson(PORT, 'POST', '/api/me/store', {
      items: {
        'vt.settings': { v: JSON.stringify({ ftp: 220, weight: 75 }), updatedAt: Date.now() - 1000 },
        'vt.plan': { v: JSON.stringify({ week: 1 }), updatedAt: Date.now() }
      }
    }, uA.token);
    ok(storePut.status === 200 && storePut.json && storePut.json.saved >= 1, 'POST /api/me/store speichert Whitelist-Keys');

    const storeGet = await reqJson(PORT, 'GET', '/api/me/store', undefined, uA.token);
    ok(storeGet.status === 200 && storeGet.json && storeGet.json.items && storeGet.json.items['vt.settings'], 'GET /api/me/store liefert items');

    const rideA2 = makeRide('r-sync-a2');
    await reqJson(PORT, 'POST', '/api/me/rides', { rides: [rideA2] }, uA.token);
    const sync = await reqJson(PORT, 'GET', '/api/me/sync', undefined, uA.token);
    ok(sync.status === 200 && sync.json && Array.isArray(sync.json.rides) && sync.json.store, 'GET /api/me/sync: rides + store + serverTime');
    ok(sync.status === 200 && typeof sync.json.serverTime === 'number' && sync.json.serverTime > 0, 'GET /api/me/sync: serverTime');
    if (sync.status === 200 && sync.json && Array.isArray(sync.json.rides)) {
      const syncIds = sync.json.rides.map(r => r.id);
      ok(syncIds.includes('r-sync-a2') || sync.json.rides.some(r => r.id === 'r-sync-a1' && r.deletedAt), 'sync: aktive Fahrt oder Tombstone sichtbar');
    }

    const dl = await reqJson(PORT, 'GET', '/api/me/download', undefined, uA.token);
    ok(dl.status === 200 && dl.json, 'GET /api/me/download -> JSON');
    const bak = dl.json;
    ok(bak.app === 'IndoorWatt' && bak.schema === 1, 'Download: app IndoorWatt, schema 1');
    ok(typeof bak.version === 'string' && /^0\.1[6-9]\./.test(bak.version), 'Download: version wie App (0.16.x)');
    ok(bak.data && typeof bak.data === 'object' && typeof bak.data['vt.rides'] === 'string', 'Download: data.vt.rides stringified');
    ok(bak && bak.data && !('vt.com' in bak.data) && !('vt.antkey' in bak.data) && !('vt.stravaq' in bak.data), 'Download: keine vt.com/antkey/stravaq');
    let ridesInBak = [];
    try { ridesInBak = JSON.parse(bak.data['vt.rides'] || '[]'); } catch (e) {}
    ok(Array.isArray(ridesInBak) && ridesInBak.some(r => r.id === 'r-sync-a2'), 'Download: enthält aktive Fahrt A');

    console.log('\n== 7. Admin: rides-Zähler, keine Fremd-Summary ==');
    const adm = await reqJson(PORT, 'GET', '/api/admin/users', undefined, uAdmin.token);
    ok(adm.status === 200 && adm.json && Array.isArray(adm.json.users), 'Admin GET /api/admin/users');
    const rowA = adm.json.users.find(u => u.id === uA.user.id);
    const rowB = adm.json.users.find(u => u.id === uB.user.id);
    ok(rowA && rowA.rides >= 1 && rowB && rowB.rides === 0, 'Admin: rides-Anzahl pro Nutzer (A>=1, B=0)');
    ok(!adm.text.includes('summary_json') && !adm.text.includes('"samples"') && !adm.text.includes('Alpenpass'), 'Admin-Antwort ohne summary/samples/Fremd-Routen');

  } finally {
    for (const p of procs) try { p.kill(); } catch (e) {}
  }

  const summary = '\nErgebnis: ' + (checks - fails) + '/' + checks + ' bestanden' + (fails ? ' (' + fails + ' FEHLER)' : ' – ALLES GRÜN');
  console.log(summary);
  const resultPath = '/tmp/sync-test-result.txt';
  const lines = [
    'run-test-v1654-sync.js @ ' + new Date().toISOString(),
    'Branch: cursor/server-speicherung-cfee',
    'DATA_DIR: ' + dataDir,
    summary,
    '',
    'Erwartete API (Variante B, ohne POST /api/me/migrate):',
    '  POST/GET /api/me/rides, GET /api/me/rides/:clientId',
    '  POST /api/me/rides/delete, GET|POST /api/me/store, GET /api/me/sync, GET /api/me/download',
    '',
    fails ? 'Stand: mindestens eine Prüfung ist fehlgeschlagen (siehe Konsole).' : 'Stand: alle Prüfungen bestanden.',
    '',
    'Migrationstests: bewusst nicht enthalten (keine einmalige Übernahme lokaler Daten).'
  ];
  fs.writeFileSync(resultPath, lines.join('\n') + '\n');
  console.log('Dokumentation: ' + resultPath);
  process.exit(fails ? 1 : 0);
})();