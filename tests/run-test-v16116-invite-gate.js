// v0.16.116: SERVE_APP-Einladungspflicht – Einstieg Code+Name, kein Adressfeld; Server erzwingt Invite/Auth; MAX_USERS 20
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8856;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v16116-' + Date.now();
const STATIC_PORT = 8857;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function createInvite(dataDir, admin) {
  const args = ['server/server.js', 'create-invite', '--max-uses', '2'];
  if (admin) args.push('--admin');
  const out = execSync('node ' + args.join(' '), {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/) || out.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Code: ' + out);
  return m[1];
}

function rideCount(dbPath, userId) {
  const db = new DatabaseSync(dbPath);
  try {
    return db.prepare('SELECT COUNT(*) n FROM rides WHERE user_id=? AND deleted_at IS NULL').get(userId).n;
  } finally { db.close(); }
}

(async () => {
  const procs = [];
  let staticSrv = null;
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
    const com = rd('src/js/15-community.js'), srv = rd('server/server.js');
    const strava = rd('src/js/26-strava.js'), sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.16\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.116')), 'Version ≥0.16.116 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.16\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.116')), 'Startseiten-Version ≥0.16.116', mHome && mHome[1]);
    ok(verGte('0.16.116', '0.16.115') && !verGte('0.16.115', '0.16.116'), 'Numerisch: 0.16.116 > 0.16.115');
    ok(/function comNeedsGate/.test(com) && /function comServeApp/.test(com) && /function comEntryHtml/.test(com) && /function comMaybeGate/.test(com), 'Gate-Helfer vorhanden');
    ok(/comGate/.test(com) && /Nur mit Einladungscode/.test(com) && /Community beitreten/.test(com), 'Einfacher Einstiegstext');
    ok(/comServeApp\(\)/.test(com) && /Andere Server-Adresse/.test(com), 'Adress-Clear auf SERVE_APP blockiert');
    ok(/Math\.min\(20/.test(srv) && /MAX_USERS \|\| 20/.test(srv), 'MAX_USERS Standard/Cap 20');
    ok(/comPairApprove/.test(com) && /comInvite/.test(com) && /comRecover/.test(com) && /comCopyBtn/.test(com), 'Einladen / Pairing / Recovery / Kopieren bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(!com.includes('ß') && !srv.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(!/\bRonny\b/.test(com) && !/\bRonny\b/.test(srv) && !/\bRonny\b/.test(rd('CHANGELOG.md').slice(0, 800)), 'kein Name Ronny in Patch-Text');

    console.log('== SERVE_APP: Gate ohne Login ==');
    fs.mkdirSync(DATA, { recursive: true });
    const pApp = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: DATA, PORT: String(PORT), SERVE_APP: '1',
        STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '',
        ALLOWED_ORIGINS: SRV + ',http://localhost:8765'
      }),
      stdio: 'ignore'
    });
    procs.push(pApp);
    for (let i = 0; i < 50; i++) {
      try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(100); }
    }
    const health = await (await fetch(SRV + '/api/health')).json();
    ok(health && health.app === 'indoorwatt-community' && health.serveApp === true && health.max === 20,
      'Health serveApp + max 20', health);

    const badJoin = await fetch(SRV + '/api/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'AAAAAAAA', name: 'Bot', label: 'x' })
    });
    const badJ = await badJoin.json().catch(() => ({}));
    ok(badJoin.status === 403, 'Join ohne gültige Einladung abgelehnt', { status: badJoin.status, err: badJ.error });

    const badRide = await fetch(SRV + '/api/me/rides', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rides: [{ id: 'x', date: new Date().toISOString(), t: 120, dist: 1000 }] })
    });
    ok(badRide.status === 401, 'Upload ohne Token abgelehnt', badRide.status);

    const b = await launch(9616, { w: 390, h: 844 });
    await b.nav(SRV + '/?wiz=0', 1000);
    await b.ev('localStorage.clear();sessionStorage.clear();true');
    await b.nav(SRV + '/?wiz=0', 2000);

    const gate0 = await b.ev(`(async function(){
      await comEnsureSelfUrl();
      var scr=curScreen;
      show('home');
      await new Promise(r=>setTimeout(r,200));
      var after=curScreen;
      var t=(document.getElementById('comBody')||{}).textContent||'';
      return {
        scr:scr, after:after,
        gate:comNeedsGate(), serve:comServeApp(),
        hasGate:!!document.getElementById('comGate'),
        hasUrl:!!document.getElementById('comUrl'),
        hasCode:!!document.getElementById('comCode'),
        hasName:!!document.getElementById('comName'),
        hasJoin:!!document.getElementById('comJoin'),
        hasPair:!!document.getElementById('comPairBtn'),
        txt:/Community beitreten/.test(t) && /Einladungscode/.test(t)
      };
    })()`);
    ok(gate0 && gate0.gate && gate0.serve && gate0.after === 'community' && gate0.hasGate && !gate0.hasUrl && gate0.hasCode && gate0.hasName && gate0.hasJoin && gate0.hasPair && gate0.txt,
      'Gate: nur Einstieg, Home gesperrt, kein Adressfeld', gate0);

    console.log('== Admin-Beitritt + Fahrt auf Server ==');
    const code = createInvite(DATA, true);
    await b.ev("document.getElementById('comCode').value='" + code + "';document.getElementById('comName').value='Pat';document.getElementById('comJoin').click();true");
    await sleep(1600);
    const logged = await b.ev("var c=comCfg();({on:comOn(),admin:!!(c.user&&c.user.admin),name:c.user&&c.user.name,scr:curScreen,gate:comNeedsGate()})");
    ok(logged && logged.on && logged.admin && logged.name === 'Pat' && !logged.gate && logged.scr === 'home',
      'Admin angemeldet, App frei', logged);

    const uid = await b.ev('(comCfg().user||{}).id');
    const before = rideCount(path.join(DATA, 'community.db'), uid);
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=200; R.dist=3500;
      for (var i=0;i<40;i++) R.samples.push([180,125,80,27,i*10,95,48]);
      endRide(true);
      var id=window.lastRide&&window.lastRide.id;
      return {id:id, queued:!!(id&&syncQ().rides[id]), com:comOn()};
    })()`);
    ok(ended && ended.com && ended.id && ended.queued, 'Fahrt in Sync-Queue', ended);
    await sleep(1800);
    const afterEnd = rideCount(path.join(DATA, 'community.db'), uid);
    ok(afterEnd >= before + 1, 'Fahrt auf Server nach endRide', { before, afterEnd, uid });

    console.log('== Mitglieds-Einladung + Kopieren ==');
    await b.ev("show('community');true");
    await sleep(400);
    await b.ev("document.getElementById('comInvite').click();true");
    await sleep(900);
    const inv = await b.ev('COM.invite||null');
    ok(inv && /^[A-Z2-9]{8}$/.test(inv.code) && /join=/.test(inv.link), 'Einladung inkl. Link', inv && { code: inv.code, link: inv.link });
    const copyUi = await b.ev(`(function(){
      var box=document.getElementById('comInvBox');
      return {
        codeBtn:!!(box&&box.querySelector('[data-comcopy="code"]')),
        linkBtn:!!(box&&box.querySelector('[data-comcopy="link"]'))
      };
    })()`);
    ok(copyUi.codeBtn && copyUi.linkBtn, 'Kopieren-Knöpfe bei Einladung', copyUi);

    /* App-Einladung ist immer Mitglied – Admin nur per CLI */
    const memJoin = await fetch(SRV + '/api/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: inv.code, name: 'Sam', label: 'Test' })
    });
    const memJ = await memJoin.json();
    ok(memJoin.status === 200 && memJ.user && !memJ.user.admin, 'App-Einladung erzeugt Mitglied ohne Admin', memJ.user);

    console.log('== Statische App ohne SERVE_APP: kein Gate ==');
    staticSrv = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      if (f.startsWith('/api/')) { s.writeHead(404); return s.end(); }
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] || 'text/plain' });
        s.end(d);
      });
    });
    await new Promise(r => staticSrv.listen(STATIC_PORT, '127.0.0.1', r));
    const SU = 'http://127.0.0.1:' + STATIC_PORT + '/index.html?wiz=0&sim=1';
    await b.nav(SU, 1200);
    await b.ev('localStorage.clear();sessionStorage.clear();true');
    await b.nav(SU, 1800);
    const free = await b.ev(`(async function(){
      await comEnsureSelfUrl();
      show('home');
      await new Promise(r=>setTimeout(r,200));
      return {scr:curScreen, gate:comNeedsGate(), serve:comServeApp(), on:comOn()};
    })()`);
    ok(free && free.scr === 'home' && !free.gate && !free.serve, 'Statische App ohne Community: Startseite frei', free);

    const errs = b.errors.filter(e => !/Failed to load|net::|404/.test(e));
    ok(errs.length === 0, 'keine JS-Fehler', errs);

    b.close();
  } catch (e) {
    console.error(e);
    fails++;
  } finally {
    procs.forEach(p => { try { p.kill(); } catch (e) {} });
    if (staticSrv) try { staticSrv.close(); } catch (e) {}
    try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) {}
  }
  console.log(fails ? ('FEHLER: ' + fails + '/' + n) : ('ALLE OK (' + n + ')'));
  process.exit(fails ? 1 : 0);
})();
