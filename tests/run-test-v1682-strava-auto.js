// v0.16.82: Strava Auto-Upload – Queue behalten, Auth-Fehler sichtbar, FIT-Retry, Community-Pflicht
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT_APP = 8812;
const PORT_MOCK = 8813;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function reqJson(port, method, p, body, token) {
  return new Promise((res, rej) => {
    const data = body !== undefined ? JSON.stringify(body) : null;
    const headers = {};
    if (data !== null) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = http.request({ host: '127.0.0.1', port, method, path: p, headers }, resp => {
      let b = ''; resp.on('data', c => b += c);
      resp.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) {} res({ status: resp.statusCode, json: j, text: b, headers: resp.headers }); });
    });
    r.on('error', rej);
    if (data !== null) r.write(data);
    r.end();
  });
}
function makeDummyFitBase64() {
  const b = Buffer.alloc(64, 0);
  b[0] = 14; b[1] = 0x10; b[2] = 0x54; b[3] = 0x08;
  b.write('.FIT', 8, 'ascii');
  return b.toString('base64');
}
function createInviteCli(dataDir) {
  const out = execSync('node server/server.js create-invite --max-uses 3', {
    cwd: REPO, env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Einladungscode: ' + out);
  return m[1];
}
function startMockStrava() {
  const log = { refreshes: [], uploads: [] };
  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1');
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      const sendJ = (st, obj) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };
      if (u.pathname === '/oauth/token' && req.method === 'POST') {
        const b = JSON.parse(raw.toString('utf8'));
        const nowSec = Math.floor(Date.now() / 1000);
        if (b.grant_type === 'authorization_code') {
          return sendJ(200, {
            access_token: 'acc_init', refresh_token: 'bad_refresh',
            expires_at: nowSec + 3600, athlete: { id: 42, firstname: 'Test', lastname: 'Rider' }
          });
        }
        if (b.grant_type === 'refresh_token') {
          log.refreshes.push(b.refresh_token);
          return sendJ(401, { message: 'Authorization Error' });
        }
      }
      if (u.pathname === '/api/v3/uploads' && req.method === 'POST') {
        log.uploads.push(req.headers.authorization || '');
        return sendJ(201, { id_str: 'u1', status: 'ready', activity_id_str: 'act99', error: null });
      }
      if (u.pathname.startsWith('/api/v3/uploads/')) return sendJ(200, { id_str: 'u1', status: 'ready', activity_id_str: 'act99' });
      sendJ(404, { error: 'nope' });
    });
  });
  return new Promise(r => srv.listen(PORT_MOCK, '127.0.0.1', () => r({ srv, log })));
}

(async () => {
  const procs = [];
  let mock = null, b = null;
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js'), strava = rd('src/js/26-strava.js'), srvSrc = rd('server/server.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.82')), 'Version ≥0.16.82 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/keepQueue/.test(strava) && /stravaMaybeAutoAfterRide/.test(strava), 'Client: Queue behalten + Auto nach Fahrt');
    ok(/Community anmelden/.test(strava) && /attempt<5/.test(strava), 'Client: Community-Pflicht + FIT-Retries');
    ok(/strava-upload-auth/.test(srvSrc) && /accessExpired/.test(srvSrc), 'Server: Auth-Audit + accessExpired');
    const upBlock = srvSrc.slice(srvSrc.indexOf("p === '/api/strava/upload' && req.method === 'POST'"));
    const insAt = upBlock.indexOf('INSERT INTO strava_uploads');
    const tokAt = upBlock.indexOf('getValidStravaToken');
    ok(insAt >= 0 && tokAt > insAt, 'Server: INSERT vor getValidStravaToken');

    mock = await startMockStrava();
    const dataDir = fs.mkdtempSync('/tmp/iw1682-');
    const pApp = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: dataDir, PORT: String(PORT_APP), SERVE_APP: '1',
        PUBLIC_URL: 'http://127.0.0.1:' + PORT_APP,
        STRAVA_CLIENT_ID: '111', STRAVA_CLIENT_SECRET: 'sec',
        STRAVA_API_BASE: 'http://127.0.0.1:' + PORT_MOCK,
        STRAVA_OAUTH_BASE: 'http://127.0.0.1:' + PORT_MOCK,
        STRAVA_POLL_MS: '0'
      }),
      stdio: 'ignore'
    });
    procs.push(pApp);
    await sleep(1000);

    console.log('== Server Auth-Fail hinterlässt strava_uploads-Zeile ==');
    const inv = createInviteCli(dataDir);
    const join = (await reqJson(PORT_APP, 'POST', '/api/join', { code: inv, name: 'Alex', label: 'Phone' })).json;
    const tok = join.token;
    const con = await reqJson(PORT_APP, 'POST', '/api/strava/connect', {}, tok);
    const state = new URL(con.json.url).searchParams.get('state');
    const cb = await new Promise((res, rej) => {
      http.get({ host: '127.0.0.1', port: PORT_APP, path: '/api/strava/callback?code=x&state=' + encodeURIComponent(state) }, r => {
        res({ status: r.statusCode, loc: r.headers.location || '' });
        r.resume();
      }).on('error', rej);
    });
    ok(cb.status === 302 && /strava=confirm/.test(cb.loc), 'OAuth callback → confirm');
    const sc = new URL(cb.loc).searchParams.get('sc');
    const cf = await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc }, tok);
    ok(cf.status === 200, 'Confirm ok');

    const st = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, tok);
    ok(st.json.connected === true && st.json.accessExpired === false, 'Status connected', st.json);

    const db = new DatabaseSync(path.join(dataDir, 'community.db'));
    db.prepare('UPDATE strava_tokens SET expires_at=? WHERE user_id=?').run(Math.floor(Date.now() / 1000) - 120, join.user.id);
    db.close();

    const st2 = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, tok);
    ok(st2.json.connected === true && st2.json.accessExpired === true, 'accessExpired bei altem Token', st2.json);

    const up = await reqJson(PORT_APP, 'POST', '/api/strava/upload', {
      clientId: 'ride-auth-fail', fitBase64: makeDummyFitBase64(), name: 'Test', description: '', trainer: true
    }, tok);
    ok(up.status === 401 && /neu verbinden|abgelaufen/i.test((up.json && up.json.error) || ''), 'Upload 401 bei Refresh-Fail', up);
    ok(mock.log.uploads.length === 0, 'Kein echter Strava-Upload bei Auth-Fail');

    const db2 = new DatabaseSync(path.join(dataDir, 'community.db'));
    const row = db2.prepare('SELECT status, error FROM strava_uploads WHERE client_id=?').get('ride-auth-fail');
    const aud = db2.prepare("SELECT action FROM audit WHERE action='strava-upload-auth' ORDER BY id DESC LIMIT 1").get();
    db2.close();
    ok(row && row.status === 'error' && /neu verbinden|abgelaufen/i.test(row.error || ''), 'strava_uploads Fehlerzeile vorhanden', row);
    ok(!!aud, 'Audit strava-upload-auth');

    console.log('== Client: Queue bleibt bei Auth-Fehler; Auto braucht comOn ==');
    b = await launch(9582, { w: 390, h: 844 });
    const base = 'http://127.0.0.1:' + PORT_APP + '/index.html?wiz=0&sim=1&auto=0';
    await b.nav(base, 1800);
    await b.ev("(function(){ localStorage.clear(); return true })()");
    await b.nav(base, 1200);

    const noCom = await b.ev(`(function(){
      window.lastRide={id:'r-local-1',t:900,dist:5000,route:'Alpenpass',mode:'free',avgP:140,tss:20,date:new Date().toISOString()};
      save('vt.rides',[window.lastRide]);
      var samples=[]; for(var i=0;i<30;i++) samples.push([140,120,80,25,i*10,100,50]);
      save('vt.ride.r-local-1',{s:samples});
      stravaMaybeAutoAfterRide(window.lastRide);
      return {q:load('vt.stravaq',[]), toast:(document.getElementById('toast')||{}).textContent||''};
    })()`);
    ok(noCom.q.length === 0 && /Community/i.test(noCom.toast), 'Ohne comOn: keine Queue, Toast Community', noCom);

    await b.ev(`(function(){
      localStorage.setItem('vt.com', JSON.stringify({url:'http://127.0.0.1:${PORT_APP}',token:${JSON.stringify(tok)},user:${JSON.stringify(join.user)},sent:{}}));
      STRAVA.loaded=false; STRAVA.connected=false; STRAVA.configured=true; STRAVA.autoUpload=true;
      return true;
    })()`);
    await b.ev('stravaLoadStatus()');
    await sleep(800);

    const queued = await b.ev(`(function(){
      save('vt.rides',[]); save('vt.stravaq',[]); STRAVA.uploads={}; STRAVA.connected=true; STRAVA.loaded=true;
      window.lastRide={id:'r-auth-q',t:900,dist:5000,route:'Alpenpass',mode:'free',avgP:140,tss:20,date:new Date().toISOString()};
      save('vt.rides',[window.lastRide]);
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,120,50]);
      save('vt.ride.r-auth-q',{s:samples});
      stravaEnqueue('r-auth-q');
      return load('vt.stravaq',[]);
    })()`);
    ok(queued.indexOf('r-auth-q') >= 0, 'Queue enthält Fahrt', queued);

    await b.ev('stravaFlushQueue(); true');
    await sleep(1500);
    const after = await b.ev(`(function(){
      return {
        q: load('vt.stravaq',[]),
        up: STRAVA.uploads['r-auth-q']||null,
        connected: !!STRAVA.connected
      };
    })()`);
    ok(after.q.indexOf('r-auth-q') >= 0, 'Queue nach Auth-Fail behalten', after);
    ok(after.up && after.up.keepQueue && /neu verbinden|abgelaufen/i.test(after.up.error || ''), 'keepQueue + Fehlermeldung', after.up);
    ok(!after.connected, 'Client connected=false nach 401');

  } finally {
    if (b) try { await b.close(); } catch (e) {}
    if (mock) try { mock.srv.close(); } catch (e) {}
    for (const p of procs) try { p.kill(); } catch (e) {}
  }
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
