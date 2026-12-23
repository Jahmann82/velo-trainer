// v0.16.48: Multi-User Strava OAuth, AES-256-GCM Token-Verschlüsselung, Refresh, .fit-Upload, Duplikatschutz & UI/XSS
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execSync } = require('child_process');
const { DatabaseSync } = require('node:sqlite');

const REPO = process.env.REPO || path.resolve(__dirname, '..');
const PORT_NOCFG = 8794;
const PORT_APP = 8798;
const PORT_MOCK = 8799;

let fails = 0, checks = 0;
const ok = (c, m) => { checks++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

const XSS_ATHLETE = 'Ronny <img src=x onerror="window.__xss=1">';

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

function makeDummyFitBase64() {
  const b = Buffer.alloc(64, 0);
  b[0] = 14; b[1] = 0x10; b[2] = 0x54; b[3] = 0x08;
  b.write('.FIT', 8, 'ascii');
  return b.toString('base64');
}

function startMockStrava() {
  const log = { tokens: [], refreshes: [], uploads: [], polls: [], deauths: [] };
  let nextUpId = 5000, nextActId = 900000;
  const uploadMap = new Map();

  const srv = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://127.0.0.1:' + PORT_MOCK);
    const chunks = [];
    req.on('data', c => chunks.push(c));
    req.on('end', () => {
      const raw = Buffer.concat(chunks);
      const sendJ = (st, obj) => { res.writeHead(st, { 'Content-Type': 'application/json' }); res.end(JSON.stringify(obj)); };

      if (u.pathname === '/oauth/token' && req.method === 'POST') {
        const b = JSON.parse(raw.toString('utf8'));
        const nowSec = Math.floor(Date.now() / 1000);
        if (b.grant_type === 'authorization_code') {
          log.tokens.push(b);
          if (b.code === 'codeA') {
            return sendJ(200, {
              access_token: 'strava_access_userA_initial',
              refresh_token: 'strava_refresh_userA_initial',
              expires_at: nowSec + 3600,
              athlete: { id: 1001, firstname: XSS_ATHLETE, lastname: '' }
            });
          }
          if (b.code === 'codeB') {
            return sendJ(200, {
              access_token: 'strava_access_userB_initial',
              refresh_token: 'strava_refresh_userB_initial',
              expires_at: nowSec + 3600,
              athlete: { id: 2002, firstname: 'Lisa', lastname: 'Berg' }
            });
          }
          return sendJ(400, { message: 'invalid code' });
        }
        if (b.grant_type === 'refresh_token') {
          log.refreshes.push(b);
          if (b.refresh_token === 'strava_refresh_userA_initial') {
            return sendJ(200, {
              access_token: 'strava_access_userA_refreshed',
              refresh_token: 'strava_refresh_userA_refreshed',
              expires_at: nowSec + 7200
            });
          }
          return sendJ(400, { message: 'invalid refresh' });
        }
      }

      if (u.pathname === '/oauth/deauthorize' && req.method === 'POST') {
        log.deauths.push(raw.toString('utf8'));
        return sendJ(200, { access_token: 'revoked' });
      }

      if (u.pathname === '/api/v3/uploads' && req.method === 'POST') {
        const auth = req.headers.authorization || '';
        const text = raw.toString('latin1');
        const hasFit = text.includes('.FIT');
        const hasDataType = text.includes('name="data_type"') && text.includes('fit');
        const hasTrainer = text.includes('name="trainer"') && text.includes('1');
        const upId = String(++nextUpId);
        const actId = String(++nextActId);
        log.uploads.push({ auth, hasFit, hasDataType, hasTrainer, upId, actId });
        if (auth.includes('userA')) {
          uploadMap.set(upId, { id_str: upId, status: 'Your activity is ready.', activity_id_str: actId, error: null });
          return sendJ(201, { id_str: upId, status: 'Your activity is still being processed.', activity_id: null, error: null });
        }
        return sendJ(201, { id_str: upId, status: 'Your activity is ready.', activity_id_str: actId, error: null });
      }

      if (u.pathname.startsWith('/api/v3/uploads/') && req.method === 'GET') {
        const id = u.pathname.split('/').pop();
        log.polls.push({ id, auth: req.headers.authorization || '' });
        const rec = uploadMap.get(id);
        return sendJ(200, rec || { id_str: id, status: 'error', error: 'not found' });
      }

      sendJ(404, { error: 'unknown mock endpoint ' + u.pathname });
    });
  });
  return new Promise(r => srv.listen(PORT_MOCK, '127.0.0.1', () => r({ srv, log })));
}

function createInviteCli(dataDir, maxUses) {
  const out = execSync('node server/server.js create-invite --max-uses ' + maxUses, {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Einladungscode: ' + out);
  return m[1];
}

(async () => {
  const procs = [];
  let mock = null;
  let b = null;
  try {
    console.log('\n== 1. Statische Prüfungen ==');
    const idx = rd('index.html');
    ok(/var ANT_NETWORK_KEY\s*=\s*null\s*;/.test(idx), 'ANT_NETWORK_KEY=null');
    ok((idx.match(/var VERSION='v([\d.]+)'/) || [])[1] === (rd('sw.js').match(/const VERSION = '([\d.]+)'/) || [])[1], 'Gleiche Version in index.html & sw.js');
    for (const f of ['index.html', 'sw.js', 'server/server.js', 'INSTALL.md', 'README.md', '.env.example', 'docker-compose.yml']) {
      ok(!rd(f).includes('ß'), f + ': 0 ß (Schweizer Rechtschreibung)');
    }

    console.log('\n== 2. Graceful Disabled (ohne Strava-Keys) ==');
    const dataNoCfg = fs.mkdtempSync('/tmp/iw1648-nocfg-');
    const pNoCfg = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, { DATA_DIR: dataNoCfg, PORT: String(PORT_NOCFG), SERVE_APP: '1', STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '' }),
      stdio: 'ignore'
    });
    procs.push(pNoCfg);
    await sleep(900);
    const inv0 = createInviteCli(dataNoCfg, 1);
    const j0 = await reqJson(PORT_NOCFG, 'POST', '/api/join', { code: inv0, name: 'Test0', label: 'CLI' });
    ok(j0.status === 200 && !!j0.json.token, 'Join ohne Strava-Keys erfolgreich');
    const st0 = await reqJson(PORT_NOCFG, 'GET', '/api/strava/status', undefined, j0.json.token);
    ok(st0.status === 200 && st0.json.configured === false && st0.json.connected === false, 'status: configured=false, connected=false');
    const con0 = await reqJson(PORT_NOCFG, 'POST', '/api/strava/connect', {}, j0.json.token);
    ok(con0.status === 503, 'connect ohne Strava-Keys liefert 503');
    pNoCfg.kill();

    console.log('\n== 3. Multi-User OAuth, AES-256-GCM, Refresh, Upload & Duplikatschutz ==');
    mock = await startMockStrava();
    const dataDir = fs.mkdtempSync('/tmp/iw1648-main-');
    const pApp = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: dataDir,
        PORT: String(PORT_APP),
        SERVE_APP: '1',
        PUBLIC_URL: 'http://127.0.0.1:' + PORT_APP,
        STRAVA_CLIENT_ID: '999888',
        STRAVA_CLIENT_SECRET: 'super_secret_never_leak',
        STRAVA_API_BASE: 'http://127.0.0.1:' + PORT_MOCK,
        STRAVA_OAUTH_BASE: 'http://127.0.0.1:' + PORT_MOCK,
        STRAVA_POLL_MS: '60'
      }),
      stdio: 'ignore'
    });
    procs.push(pApp);
    await sleep(900);

    const inv = createInviteCli(dataDir, 2);
    const uA = (await reqJson(PORT_APP, 'POST', '/api/join', { code: inv, name: 'Ronny', label: 'PhoneA' })).json;
    const uB = (await reqJson(PORT_APP, 'POST', '/api/join', { code: inv, name: 'Lisa', label: 'PhoneB' })).json;
    ok(!!uA.token && !!uB.token && uA.user.id !== uB.user.id, '2 getrennte Community-Nutzer angemeldet (User A & User B)');

    const unauth = await reqJson(PORT_APP, 'GET', '/api/strava/status');
    ok(unauth.status === 401, '/api/strava/status ohne Token -> 401');

    const cA = await reqJson(PORT_APP, 'POST', '/api/strava/connect', {}, uA.token);
    ok(cA.status === 200 && cA.json.url.includes('/oauth/authorize'), 'User A connect liefert OAuth-URL');
    const urlA = new URL(cA.json.url);
    const stateA = urlA.searchParams.get('state');
    ok(urlA.searchParams.get('client_id') === '999888' && urlA.searchParams.get('scope') === 'activity:write' && stateA.length >= 32, 'OAuth-Parameter korrekt (client_id, scope=activity:write, state>=32)');

    const badCb = await reqJson(PORT_APP, 'GET', '/api/strava/callback?code=codeA&state=invalid_foreign_state_1234567890');
    ok(badCb.status === 302 && /strava=error/.test(badCb.headers.location || ''), 'Fremder/ungültiger State wird abgelehnt (strava=error)');

    const okCbA = await reqJson(PORT_APP, 'GET', '/api/strava/callback?code=codeA&state=' + encodeURIComponent(stateA));
    ok(okCbA.status === 302 && /strava=confirm&sc=[\w-]{40,}#community/.test(okCbA.headers.location || ''), 'User A Callback erfolgreich (302 -> ?strava=confirm&sc=…#community)');
    const sc = r => new URL(r.headers.location).searchParams.get('sc');
    const stPre = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uA.token);
    ok(!stPre.json.connected, 'Ohne Bestätigung durch das Gerät noch nicht verbunden');
    ok((await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc(okCbA) })).status === 401, 'Bestätigung ohne Anmeldung -> 401');
    const cfA = await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc(okCbA) }, uA.token);
    ok(cfA.status === 200 && cfA.json.ok, 'User A bestätigt die Verbindung');
    ok((await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc(okCbA) }, uA.token)).status === 410, 'Bestätigung gilt nur einmal');
    // Angriff: Link von User A, zugestimmt im Browser von User B
    const cX = await reqJson(PORT_APP, 'POST', '/api/strava/connect', {}, uA.token);
    const cbX = await reqJson(PORT_APP, 'GET', '/api/strava/callback?code=codeB&state=' + encodeURIComponent(new URL(cX.json.url).searchParams.get('state')));
    ok((await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc(cbX) }, uB.token)).status === 403, 'Fremde Freigabe wird abgelehnt (403)');

    const replayCb = await reqJson(PORT_APP, 'GET', '/api/strava/callback?code=codeA&state=' + encodeURIComponent(stateA));
    ok(replayCb.status === 302 && /strava=error/.test(replayCb.headers.location || ''), 'State-Replay wird abgelehnt (One-Time-Use)');

    const cB = await reqJson(PORT_APP, 'POST', '/api/strava/connect', {}, uB.token);
    const stateB = new URL(cB.json.url).searchParams.get('state');
    const okCbB = await reqJson(PORT_APP, 'GET', '/api/strava/callback?code=codeB&state=' + encodeURIComponent(stateB));
    ok(okCbB.status === 302 && /strava=confirm&/.test(okCbB.headers.location || ''), 'User B Callback erfolgreich');
    ok((await reqJson(PORT_APP, 'POST', '/api/strava/confirm', { code: sc(okCbB) }, uB.token)).status === 200, 'User B bestätigt die Verbindung');

    const stA = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uA.token);
    const stB = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uB.token);
    ok(stA.json.connected && stA.json.athleteId === '1001' && !stA.text.includes('strava_access_') && !stA.text.includes('super_secret'), 'User A Status isoliert, keine Tokens/Secrets in Antwort');
    ok(stB.json.connected && stB.json.athleteId === '2002' && stB.json.athleteName === 'Lisa Berg', 'User B Status isoliert (Lisa Berg)');

    const dbFileBuf = fs.readFileSync(path.join(dataDir, 'community.db'));
    const dbWalPath = path.join(dataDir, 'community.db-wal');
    const dbWalBuf = fs.existsSync(dbWalPath) ? fs.readFileSync(dbWalPath) : Buffer.alloc(0);
    const rawDbStr = dbFileBuf.toString('latin1') + dbWalBuf.toString('latin1');
    ok(!rawDbStr.includes('strava_access_userA_initial') && !rawDbStr.includes('strava_refresh_userA_initial') && !rawDbStr.includes('strava_access_userB_initial') && !rawDbStr.includes('super_secret_never_leak'), 'Keine Klartext-Tokens oder Secrets in community.db / WAL');
    const dbCheck = new DatabaseSync(path.join(dataDir, 'community.db'));
    const tokRowA = dbCheck.prepare('SELECT access_token_enc, refresh_token_enc FROM strava_tokens WHERE user_id=?').get(uA.user.id);
    ok(tokRowA.access_token_enc.split(':').length === 3 && tokRowA.refresh_token_enc.split(':').length === 3, 'Tokens in DB im AES-256-GCM Format (iv:tag:ct)');

    dbCheck.prepare('UPDATE strava_tokens SET expires_at=? WHERE user_id=?').run(Math.floor(Date.now() / 1000) - 60, uA.user.id);
    dbCheck.close();

    const badFit = await reqJson(PORT_APP, 'POST', '/api/strava/upload', { clientId: 'bad1', fitBase64: Buffer.from('not-a-fit-file-at-all').toString('base64') }, uA.token);
    ok(badFit.status === 400, 'Ungültige FIT-Datei wird mit 400 abgewiesen');

    const fitB64 = makeDummyFitBase64();
    const upA1 = await reqJson(PORT_APP, 'POST', '/api/strava/upload', { clientId: 'ride-a-1', fitBase64: fitB64, name: 'IndoorWatt · Pass', description: '220 W', trainer: true }, uA.token);
    ok(upA1.status === 200 && upA1.json.ok && upA1.json.status === 'ready' && upA1.json.activityId === '900001', 'User A Upload erfolgreich nach Refresh + Poll (activityId=900001)');
    ok(mock.log.refreshes.length === 1, 'Automatischer Token-Refresh wurde ausgelöst');
    ok(mock.log.uploads[0].auth === 'Bearer strava_access_userA_refreshed' && mock.log.uploads[0].hasFit && mock.log.uploads[0].hasDataType && mock.log.uploads[0].hasTrainer, 'Upload ging mit erneuertem User-A-Token & gültigem .FIT raus');
    ok(mock.log.polls.length === 1, 'Processing-Upload wurde einmalig nachgefragt (Poll)');

    const upCountBefore = mock.log.uploads.length;
    const upA1Dup = await reqJson(PORT_APP, 'POST', '/api/strava/upload', { clientId: 'ride-a-1', fitBase64: fitB64, name: 'IndoorWatt · Pass' }, uA.token);
    ok(upA1Dup.status === 200 && upA1Dup.json.activityId === '900001' && mock.log.uploads.length === upCountBefore, 'Duplikatschutz verhindert zweiten Strava-Upload für dieselbe Fahrt');

    const upB1 = await reqJson(PORT_APP, 'POST', '/api/strava/upload', { clientId: 'ride-b-1', fitBase64: fitB64, name: 'IndoorWatt · Küste' }, uB.token);
    ok(upB1.status === 200 && upB1.json.status === 'ready' && upB1.json.activityId === '900002', 'User B Upload erfolgreich (activityId=900002)');
    ok(mock.log.uploads[1].auth === 'Bearer strava_access_userB_initial', 'User B Upload nutzte strikt User B Token (Multi-User-Trennung)');

    const setB = await reqJson(PORT_APP, 'POST', '/api/strava/settings', { autoUpload: false }, uB.token);
    ok(setB.status === 200 && setB.json.autoUpload === false, 'User B autoUpload=false gespeichert');
    const stB2 = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uB.token);
    ok(stB2.json.autoUpload === false, 'User B Status zeigt autoUpload=false');

    const discB = await reqJson(PORT_APP, 'POST', '/api/strava/disconnect', {}, uB.token);
    ok(discB.status === 200 && discB.json.ok, 'User B Disconnect erfolgreich');
    ok(mock.log.deauths.some(d => d.includes('strava_access_userB_initial')), 'Strava /oauth/deauthorize wurde mit User B Token aufgerufen');
    const stB3 = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uB.token);
    const stA3 = await reqJson(PORT_APP, 'GET', '/api/strava/status', undefined, uA.token);
    ok(!stB3.json.connected && stA3.json.connected, 'User B getrennt, User A bleibt unabhängig verbunden');

    console.log('\n== 4. Headless Chrome UI, XSS & Layout (Desktop 1280x720 & Mobile 390x844) ==');
    b = await launch(9548, { w: 1280, h: 720 });
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__csp=[];window.__errs=[];document.addEventListener('securitypolicyviolation',function(e){window.__csp.push(e.violatedDirective+' '+e.blockedURI)});window.addEventListener('error',function(e){window.__errs.push(e.message)});" });
    const base = 'http://127.0.0.1:' + PORT_APP + '/index.html';
    await b.nav(base + '?wiz=0&sim=1&auto=0', 1800);

    const seedJs = "(function(){" +
      "localStorage.clear();" +
      "localStorage.setItem('vt.com', JSON.stringify({ url: 'http://127.0.0.1:" + PORT_APP + "', token: " + JSON.stringify(uA.token) + ", user: " + JSON.stringify(uA.user) + ", sent: {} }));" +
      "var now = Date.now();" +
      "var r1 = { id: 'ride-a-1', start: now - 3600000, date: new Date(now - 3600000).toISOString(), route: 'Alpenpass', mode: 'free', wo: '', t: 1200, dist: 10500, avgSpd: 31.5, avgP: 215, maxP: 340, np: 222, avgHr: 145, maxHr: 168, avgCad: 88, elev: 280, kj: 258, tss: 28, rank: 1, of: 4 };" +
      "var r2 = { id: 'ride-a-2', start: now - 600000, date: new Date(now - 600000).toISOString(), route: 'Küste', mode: 'free', wo: '', t: 600, dist: 5200, avgSpd: 31.2, avgP: 200, maxP: 310, np: 205, avgHr: 140, maxHr: 158, avgCad: 86, elev: 45, kj: 120, tss: 12, rank: 2, of: 4 };" +
      "localStorage.setItem('vt.rides', JSON.stringify([r2, r1]));" +
      "var samples = []; for (var i = 0; i < 60; i++) samples.push([200, 140, 86, 31, i * 8.6, 50 + i * 0.2, 50]);" +
      "localStorage.setItem('vt.ride.ride-a-1', JSON.stringify({ s: samples }));" +
      "localStorage.setItem('vt.ride.ride-a-2', JSON.stringify({ s: samples }));" +
      "return true;" +
      "})()";
    await b.ev(seedJs);

    await b.nav(base + '?wiz=0&strava=connected#community', 1800);
    await sleep(600);
    const comCheck = JSON.parse(await b.ev("(function(){" +
      "var card = document.getElementById('stravaCard');" +
      "var imgs = document.querySelectorAll('#stravaCard img').length;" +
      "return JSON.stringify({" +
      " urlHasStrava: location.search.includes('strava=')," +
      " screen: curScreen," +
      " cardText: card ? card.textContent : ''," +
      " imgs: imgs," +
      " xss: window.__xss," +
      " hasAuto: !!document.getElementById('stravaAutoToggle')," +
      " hasDisc: !!document.getElementById('stravaDisconnectBtn')," +
      " overflow: document.documentElement.scrollWidth > window.innerWidth + 2" +
      "});})()"));
    ok(!comCheck.urlHasStrava && comCheck.screen === 'community', '?strava=connected bereinigt URL & öffnet #community');
    ok(comCheck.xss === undefined && comCheck.imgs === 0 && comCheck.cardText.includes('<img src=x'), 'XSS-Payload im Strava athlete_name sicher per escHtml entschärft');
    ok(comCheck.hasAuto && comCheck.hasDisc && !comCheck.overflow, 'Desktop #community: Strava-Karte mit Auto-Upload & Trennen, kein Overflow');

    await b.ev("(function(){ var r2 = load('vt.rides',[])[0]; window.lastRide = r2; renderSummary(r2, [200,205,210]); show('summary'); return true; })()");
    await sleep(400);
    const sumBefore = await b.ev("document.getElementById('sumStrava').textContent");
    ok(sumBefore.includes('Zu Strava hochladen'), '#summary zeigt «Zu Strava hochladen» für neue Fahrt');
    await b.ev("document.querySelector('#sumStrava [data-strava-upload]').click(); true");
    await sleep(1000);
    const sumAfter = JSON.parse(await b.ev("(function(){ var el = document.getElementById('sumStrava'); var a = el.querySelector('a.strava-link'); return JSON.stringify({ txt: el.textContent, href: a ? a.href : '', rel: a ? a.rel : '' }); })()"));
    ok(sumAfter.txt.includes('Auf Strava') && sumAfter.href.includes('https://www.strava.com/activities/900003') && sumAfter.rel.includes('noopener'), '#summary nach Upload: ✓ Auf Strava + sicherer Link');

    await b.ev("DET.id='ride-a-1'; show('detail'); true");
    await sleep(400);
    const detCheck = JSON.parse(await b.ev("(function(){ var el = document.getElementById('detStrava'); var a = el && el.querySelector('a.strava-link'); return JSON.stringify({ txt: el ? el.textContent : '', href: a ? a.href : '' }); })()"));
    ok(detCheck.txt.includes('Auf Strava') && detCheck.href.includes('https://www.strava.com/activities/900001'), '#detail zeigt ✓ Auf Strava + Link für bereits hochgeladene Fahrt');

    await b.send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await b.ev("show('community'); true");
    await sleep(400);
    const mobCheck = JSON.parse(await b.ev("(function(){ var card = document.getElementById('stravaCard'); var r = card ? card.getBoundingClientRect() : null; return JSON.stringify({ visible: !!(r && r.width > 200 && r.height > 40), overflow: document.documentElement.scrollWidth > window.innerWidth + 2, csp: window.__csp, errs: window.__errs }); })()"));
    ok(mobCheck.visible && !mobCheck.overflow, 'Mobile 390x844 #community: Strava-Karte sichtbar & überlappungsfrei');
    ok(mobCheck.csp.length === 0 && mobCheck.errs.length === 0, '0 CSP-Verletzungen & 0 JS-Fehler (csp=' + mobCheck.csp.length + ', errs=' + mobCheck.errs.length + ')');

  } finally {
    if (b) try { await b.close(); } catch (e) {}
    if (mock) try { mock.srv.close(); } catch (e) {}
    for (const p of procs) try { p.kill(); } catch (e) {}
  }

  console.log('\nErgebnis: ' + (checks - fails) + '/' + checks + ' bestanden' + (fails ? ' (' + fails + ' FEHLER)' : ' – ALLES GRÜN'));
  process.exit(fails ? 1 : 0);
})();
