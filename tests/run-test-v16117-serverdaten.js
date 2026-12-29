// v0.16.117: Serverdaten-Zugang – Env-Passwort, Sitzung, Fahrten nach Nutzer, Soft-Delete; Gate/Admin bleiben
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8858;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v16117-' + Date.now();
const OPS_PW = 'test-ops-' + Date.now().toString(36);
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function createInvite(dataDir, admin) {
  const args = ['server/server.js', 'create-invite', '--max-uses', '3'];
  if (admin) args.push('--admin');
  const out = execSync('node ' + args.join(' '), {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/) || out.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Code: ' + out);
  return m[1];
}

async function api(method, p, body, token) {
  const h = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = 'Bearer ' + token;
  const r = await fetch(SRV + p, { method, headers: h, body: body != null ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, json: j };
}

function makeRide(id, o) {
  o = o || {};
  const d = o.date || Date.now() - 3600e3;
  return {
    id, date: new Date(d).toISOString(), route: o.route || 'Alpenpass', mode: 'free',
    t: o.t || 600, dist: o.dist || 12000, elev: o.elev || 220, avgP: o.avgP || 190,
    np: o.np || 200, tss: o.tss || 45, avgHr: o.avgHr || 135
  };
}

(async () => {
  const procs = [];
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
    const com = rd('src/js/15-community.js'), sd = rd('src/js/29-serverdaten.js'), srv = rd('server/server.js');
    const envEx = rd('.env.example');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.117')), 'Version ≥0.16.117 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.117')), 'Startseiten-Version ≥0.16.117', mHome && mHome[1]);
    ok(verGte('0.16.117', '0.16.116') && !verGte('0.16.116', '0.16.117'), 'Numerisch: 0.16.117 > 0.16.116');
    ok(/id="serverdaten"/.test(srcIdx) && /sdBody/.test(srcIdx), 'Screen #serverdaten in src/index.html');
    ok(/@@include js\/29-serverdaten\.js/.test(srcIdx), '29-serverdaten.js eingebunden');
    ok(/\/api\/serverdaten\/login/.test(srv) && /ADMIN_PASSWORD/.test(srv) && /opsPasswordOk/.test(srv) && /timingSafeEqual/.test(srv), 'Server: Serverdaten-API + timingSafe');
    ok(/serverdaten===1|serverdaten\)==='1'/.test(com) || /serverdaten/.test(com), 'Community-Gate erlaubt serverdaten');
    ok(/sdLogin/.test(sd) && /sdDelete/.test(sd) && /Soft-Delete|gelöscht|ADMIN_PASSWORD/.test(sd + srv), 'Client: Login/Löschen');
    ok(/ADMIN_PASSWORD/.test(envEx) && !envEx.match(/ADMIN_PASSWORD=\S+/), '.env.example nennt Variable ohne Wert');
    ok(!/ADMIN_PASSWORD\s*=\s*['\"]?\w/.test(sd) && !/ADMIN_PASSWORD\s*=\s*['\"]?\w/.test(idx), 'Kein Passwortwert im Client/Build');
    ok(!com.includes('ß') && !sd.includes('ß') && !srv.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Ohne ADMIN_PASSWORD: kein Zugriff ==');
    fs.mkdirSync(DATA, { recursive: true });
    const pOff = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: DATA, PORT: String(PORT), SERVE_APP: '1',
        STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '',
        ALLOWED_ORIGINS: SRV + ',http://localhost:8765'
      }),
      stdio: 'ignore'
    });
    procs.push(pOff);
    for (let i = 0; i < 50; i++) {
      try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(100); }
    }
    const hOff = await (await fetch(SRV + '/api/health')).json();
    ok(hOff && hOff.serverdaten === false, 'Health: serverdaten aus ohne Env', hOff);
    const offLogin = await api('POST', '/api/serverdaten/login', { password: 'x' });
    ok(offLogin.status === 503, 'Login ohne Env → 503', offLogin.status);
    const offRides = await api('GET', '/api/serverdaten/rides');
    ok(offRides.status === 503, 'Rides ohne Env → 503', offRides.status);
    try { pOff.kill('SIGKILL'); } catch (e) {}
    procs.pop();
    await sleep(300);

    console.log('== Mit ADMIN_PASSWORD: Login, Liste, Soft-Delete ==');
    const DATA2 = DATA + '-on';
    fs.mkdirSync(DATA2, { recursive: true });
    const pOn = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: DATA2, PORT: String(PORT), SERVE_APP: '1',
        ADMIN_PASSWORD: OPS_PW,
        STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '',
        ALLOWED_ORIGINS: SRV + ',http://localhost:8765'
      }),
      stdio: 'ignore'
    });
    procs.push(pOn);
    for (let i = 0; i < 50; i++) {
      try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(100); }
    }
    const hOn = await (await fetch(SRV + '/api/health')).json();
    ok(hOn && hOn.serverdaten === true, 'Health: serverdaten an', hOn);

    const badPw = await api('POST', '/api/serverdaten/login', { password: 'wrong-' + Date.now() });
    ok(badPw.status === 403, 'Falsches Passwort abgelehnt', badPw.status);

    const noTok = await api('GET', '/api/serverdaten/rides');
    ok(noTok.status === 401 || noTok.status === 503, 'Rides ohne Sitzung abgelehnt', noTok.status);

    const adminCode = createInvite(DATA2, true);
    const memCode = createInvite(DATA2, false);
    const joinA = await api('POST', '/api/join', { code: adminCode, name: 'Pat', label: 'Test' });
    const joinB = await api('POST', '/api/join', { code: memCode, name: 'Sam', label: 'Test' });
    ok(joinA.status === 200 && joinA.json.user && joinA.json.user.admin === true && joinA.json.user.id === 1, 'Admin-Konto id 1', joinA.json.user);
    ok(joinB.status === 200 && joinB.json.user && !joinB.json.user.admin, 'Mitglied ohne Admin', joinB.json.user);

    const upA = await api('POST', '/api/me/rides', { rides: [makeRide('r-ops-a1', { route: 'Kehren' }), makeRide('r-ops-a2', { route: 'Küste', dist: 8000 })] }, joinA.json.token);
    const upB = await api('POST', '/api/me/rides', { rides: [makeRide('r-ops-b1', { route: 'Flachland' })] }, joinB.json.token);
    ok(upA.status === 200 && upB.status === 200, 'Fahrten hochgeladen');

    /* Community-Token darf Serverdaten nicht nutzen */
    const memTry = await api('GET', '/api/serverdaten/rides', undefined, joinA.json.token);
    ok(memTry.status === 401, 'Community-Admin-Token ≠ Serverdaten-Sitzung', memTry.status);

    const okLogin = await api('POST', '/api/serverdaten/login', { password: OPS_PW });
    ok(okLogin.status === 200 && okLogin.json && okLogin.json.token, 'Richtiges Passwort → Sitzung', { status: okLogin.status });
    const opsTok = okLogin.json.token;

    const list = await api('GET', '/api/serverdaten/rides', undefined, opsTok);
    ok(list.status === 200 && Array.isArray(list.json.users), 'GET rides mit Sitzung');
    const uPat = (list.json.users || []).find(u => u.id === 1);
    const uSam = (list.json.users || []).find(u => u.name === 'Sam');
    ok(!!uPat && (uPat.rides || []).some(r => r.id === 'r-ops-a1' && r.route === 'Kehren'), 'Pat: Kehren sichtbar', uPat && uPat.rides);
    ok(!!uSam && (uSam.rides || []).some(r => r.id === 'r-ops-b1'), 'Sam: Flachland sichtbar', uSam && uSam.rides);
    ok((uPat.rides || []).every(r => !r.samples && r.summary === undefined), 'Antwort ohne Samples/Summary-Blob');

    const delNo = await api('POST', '/api/serverdaten/rides/delete', { userId: 1, id: 'r-ops-a1' });
    ok(delNo.status === 401, 'Löschen ohne Sitzung abgelehnt', delNo.status);

    const delOk = await api('POST', '/api/serverdaten/rides/delete', { userId: 1, id: 'r-ops-a1' }, opsTok);
    ok(delOk.status === 200 && delOk.json && delOk.json.deleted >= 1, 'Soft-Delete mit Sitzung', delOk.json);

    const db = new DatabaseSync(path.join(DATA2, 'community.db'));
    let row;
    try {
      row = db.prepare('SELECT deleted_at FROM rides WHERE user_id=? AND client_id=?').get(1, 'r-ops-a1');
    } finally { db.close(); }
    ok(row && row.deleted_at != null, 'SQLite: deleted_at gesetzt', row);

    const list2 = await api('GET', '/api/serverdaten/rides', undefined, opsTok);
    const gone = ((list2.json.users || []).find(u => u.id === 1) || {}).rides || [];
    const tomb = gone.find(r => r.id === 'r-ops-a1');
    ok(!!tomb && tomb.deletedAt > 0, 'Gelöschte Fahrt erkennbar', tomb);

    const revive = await api('POST', '/api/me/rides', { rides: [makeRide('r-ops-a1')] }, joinA.json.token);
    ok(revive.status === 200 && (revive.json.skippedDeleted >= 1 || revive.json.added === 0), 'Re-Upload stellt Soft-Delete nicht wieder her', revive.json);

    /* Einladungspflicht / angemeldetes Gerät: nicht aussperren */
    const b = await launch(9617, { w: 390, h: 844 });
    await b.nav(SRV + '/?wiz=0', 900);
    await b.ev('localStorage.clear();sessionStorage.clear();true');
    await b.nav(SRV + '/?wiz=0', 1600);
    const gate = await b.ev("show('home');curScreen==='community'&&!!document.getElementById('comGate')&&!comOn()");
    ok(!!gate, 'Ohne Login bleibt Einladungspflicht');

    await b.ev("comSave({url:" + JSON.stringify(SRV) + ",token:" + JSON.stringify(joinA.json.token) + ",user:" + JSON.stringify(joinA.json.user) + ",sent:{},serveApp:1});save('vt.syncUid',1);true");
    await b.nav(SRV + '/?wiz=0', 1800);
    const logged = await b.ev("({on:comOn(),admin:!!(comCfg().user&&comCfg().user.admin),id:comCfg().user&&comCfg().user.id,gate:comNeedsGate(),scr:curScreen})");
    ok(logged && logged.on && logged.admin && logged.id === 1 && !logged.gate && logged.scr === 'home',
      'Wiederhergestelltes/angemeldetes Admin-Gerät: Home, kein Gate', logged);

    await b.nav(SRV + '/?serverdaten=1&wiz=0', 1800);
    const sdUi = await b.ev("({scr:curScreen,login:!!document.getElementById('sdLogin'),pw:!!document.getElementById('sdPw'),body:(document.getElementById('sdBody')||{}).textContent||''})");
    ok(sdUi && sdUi.scr === 'serverdaten' && sdUi.login && sdUi.pw, 'UI /?serverdaten=1 zeigt Login', sdUi);

    await b.ev("document.getElementById('sdPw').value=" + JSON.stringify(OPS_PW) + ";document.getElementById('sdLogin').click();true");
    await sleep(1200);
    const after = await b.ev("({scr:curScreen,hasPat:/Pat/.test((document.getElementById('sdBody')||{}).textContent||''),hasSam:/Sam/.test((document.getElementById('sdBody')||{}).textContent||''),hasKehren:/Kehren|gelöscht/.test((document.getElementById('sdBody')||{}).textContent||''),logout:!!document.getElementById('sdLogout')})");
    ok(after && after.scr === 'serverdaten' && after.logout && after.hasPat && after.hasSam, 'Nach Login: Fahrten gruppiert nach Nutzer', after);

    /* Bestehende Admin-API weiter */
    const comAdm = await api('GET', '/api/admin/users', undefined, joinA.json.token);
    ok(comAdm.status === 200 && Array.isArray(comAdm.json.users), 'Community-Admin /api/admin/users bleibt');

  } finally {
    for (const p of procs) try { p.kill('SIGKILL'); } catch (e) {}
  }

  console.log('\nErgebnis: ' + (n - fails) + '/' + n + ' bestanden' + (fails ? ' (' + fails + ' FEHLER)' : ' – ALLES GRÜN'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
