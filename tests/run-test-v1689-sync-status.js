// v0.16.89: Speicherort in Summary (Server / Upload / nur Gerät), Sync-Retry, Self-Host ohne URL-Feld
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8829;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1689-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 320))); };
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

(async () => {
  const procs = [];
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const com = rd('src/js/15-community.js'), sync = rd('src/js/28-server-sync.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.89')), 'Version ≥0.16.89 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/id="sumSync"/.test(idx) && /syncRideBarHtml/.test(sync) && /syncMarkUploaded/.test(sync), 'sumSync + Status-API');
    ok(/Auf dem Server gespeichert/.test(sync) && /Wird auf den Server hochgeladen/.test(sync) && /Nur auf diesem Gerät/.test(sync), 'Status-Texte');
    ok(/sumSyncRetry/.test(sync) && /syncRetrySum/.test(sync), 'Retry nach Fehler');
    ok(/Anmeldung fehlt/.test(com) && /selfChecked/.test(com) && /wird erkannt/.test(com), 'Self-Host: kein Adress-Feld vor Check + Login-Hinweis');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/comEnsureSelfUrl/.test(com) && /comRecover/.test(com), 'Origin-Vorbelegung + Admin-Recovery bleiben');
    ok(!/create-invite/.test(com) || /comInvite/.test(com), 'Einladungen nur über angemeldeten Admin-UI');
    ok(!com.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Summary-Status + Retry ==');
    let failRides = false, holdRides = false;
    const heldRides = [];
    const hits = [];
    const web = http.createServer((q, s) => {
      const u = q.url.split('?')[0];
      if (u.startsWith('/api/')) {
        let b = ''; q.on('data', c => b += c); q.on('end', () => {
          hits.push({ method: q.method, url: u, body: b });
          const json = (code, obj) => {
            s.writeHead(code, { 'Content-Type': 'application/json' });
            s.end(JSON.stringify(obj));
          };
          if (u === '/api/health') return json(200, { ok: true, app: 'indoorwatt-community', serveApp: false });
          if (u === '/api/me/rides' && q.method === 'POST') {
            if (failRides) return json(500, { error: 'Sync-Testfehler' });
            if (holdRides) { heldRides.push(() => json(200, { added: 1 })); return; }
            return json(200, { added: 1 });
          }
          if (u === '/api/rides') return json(200, { ok: true });
          if (u === '/api/me/sync') return json(200, { rides: [], store: {} });
          if (u === '/api/me/store') return json(200, { ok: true });
          if (u === '/api/strava/status') return json(200, { configured: false, connected: false });
          if (u === '/api/strava/uploads') return json(200, { uploads: {} });
          if (u === '/api/feed') return json(200, { rides: [] });
          if (u.indexOf('/api/leaderboard') === 0) return json(200, { rows: [] });
          return json(200, { ok: true });
        });
        return;
      }
      let f = decodeURIComponent(u); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png' }[path.extname(f)] || 'text/plain' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT + 1, '127.0.0.1', r));
    const mockPort = PORT + 1;
    const mockBase = 'http://127.0.0.1:' + mockPort;
    const b = await launch(9599, { w: 390, h: 844 });

    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.com', JSON.stringify({url:'${mockBase}', token:'tok', user:{id:1,name:'Alex'}, sent:{}}));
      return true;
    })()`);
    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1800);

    failRides = true;
    hits.length = 0;
    const endedFail = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=200; R.dist=3500;
      for (var i=0;i<40;i++) R.samples.push([180,125,80,27,i*10,95,48]);
      endRide(true);
      return {id:window.lastRide&&window.lastRide.id, com:comOn()};
    })()`);
    ok(endedFail && endedFail.com && endedFail.id, 'endRide mit Login', endedFail);
    await sleep(1200);
    const barFail = await b.ev(`(function(){
      var el=document.getElementById('sumSync');
      var st=syncRideBarState(window.lastRide);
      return {txt:(el&&el.textContent)||'', kind:st.kind, hasRetry:!!document.getElementById('sumSyncRetry'), syncAt:!!(window.lastRide&&window.lastRide._syncAt)};
    })()`);
    ok(barFail && barFail.kind === 'error' && barFail.hasRetry && /fehlgeschlagen|Sync-Testfehler/.test(barFail.txt) && !barFail.syncAt,
      'Summary: Fehler + Retry, kein Server-Erfolg', barFail);

    failRides = false;
    hits.length = 0;
    await b.ev("document.getElementById('sumSyncRetry').click();true");
    await sleep(1400);
    const barOk = await b.ev(`(function(){
      var el=document.getElementById('sumSync');
      var st=syncRideBarState(window.lastRide);
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {txt:(el&&el.textContent)||'', kind:st.kind, syncAt:!!(h&&h._syncAt), queued:!!syncQ().rides[window.lastRide.id]};
    })()`);
    const posted = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    ok(posted.length >= 1, 'Retry POSTet /api/me/rides', posted.length);
    ok(barOk && barOk.kind === 'ok' && /Auf dem Server/.test(barOk.txt) && barOk.syncAt && !barOk.queued,
      'Summary: Auf dem Server nach Retry', barOk);

    console.log('== Unbestätigte Fahrt ohne laufenden Upload ==');
    const idle = await b.ev(`(function(){
      var h=load('vt.rides',[]);
      h.forEach(function(r){if(r.id===window.lastRide.id)delete r._syncAt});
      save('vt.rides',h);
      delete window.lastRide._syncAt;
      var q=syncQ();delete q.rides[window.lastRide.id];syncSaveQ(q);
      SYNC.sumErr=null;syncRenderRideBar();
      var el=document.getElementById('sumSync');
      return {kind:syncRideBarState().kind,txt:el.textContent,retry:!!document.getElementById('sumSyncRetry'),flushing:SYNC.flushing};
    })()`);
    ok(idle.kind === 'missing' && idle.retry && !idle.flushing && /Noch nicht auf dem Server/.test(idle.txt) && !/Wird auf den Server/.test(idle.txt),
      'Ohne Upload und ohne Bestätigung: noch nicht auf Server + Retry', idle);

    const queuedIdle = await b.ev(`(function(){
      syncEnqueueRide(window.lastRide.id);syncRenderRideBar();
      var el=document.getElementById('sumSync');
      return {kind:syncRideBarState().kind,txt:el.textContent,retry:!!document.getElementById('sumSyncRetry')};
    })()`);
    ok(queuedIdle.kind === 'missing' && queuedIdle.retry && !/Wird auf den Server/.test(queuedIdle.txt),
      'Wartende Fahrt ohne laufenden Upload: Retry sichtbar', queuedIdle);

    holdRides = true;
    await b.ev("document.getElementById('sumSyncRetry').click();true");
    for (let i = 0; i < 30 && !heldRides.length; i++) await sleep(50);
    const uploading = await b.ev(`({kind:syncRideBarState().kind,txt:document.getElementById('sumSync').textContent})`);
    ok(heldRides.length === 1 && uploading.kind === 'pending' && /Wird auf den Server hochgeladen/.test(uploading.txt),
      'Während laufendem Upload: wird hochgeladen', uploading);
    holdRides = false;
    heldRides.splice(0).forEach(fn => fn());
    await sleep(500);
    const uploaded = await b.ev(`(function(){
      var h=load('vt.rides',[]).filter(function(r){return r.id===window.lastRide.id})[0];
      return {kind:syncRideBarState().kind,txt:document.getElementById('sumSync').textContent,stored:!!(h&&h._syncAt),last:!!window.lastRide._syncAt};
    })()`);
    ok(uploaded.kind === 'ok' && uploaded.stored && uploaded.last && /Auf dem Server gespeichert/.test(uploaded.txt),
      'Bestätigter Upload markiert vt.rides und lastRide', uploaded);

    console.log('== Server-Abgleich gleicht lastRide an ==');
    const merged = await b.ev(`(async function(){
      var h=load('vt.rides',[]);
      h.forEach(function(r){if(r.id===window.lastRide.id)delete r._syncAt});
      save('vt.rides',h);
      delete window.lastRide._syncAt;
      var sr=JSON.parse(JSON.stringify(window.lastRide));
      await syncMergeRides([{id:sr.id,date:sr.date,updatedAt:Date.now(),summary:sr,hasSamples:false}]);
      var stored=load('vt.rides',[]).filter(function(r){return r.id===sr.id})[0];
      return {kind:syncRideBarState().kind,txt:document.getElementById('sumSync').textContent,stored:stored&&stored._syncAt,last:window.lastRide._syncAt};
    })()`);
    ok(merged.kind === 'ok' && merged.stored && merged.last === merged.stored && /Auf dem Server gespeichert/.test(merged.txt),
      'Server-Abgleich überträgt _syncAt auf lastRide', merged);

    const stale = await b.ev(`(function(){
      delete window.lastRide._syncAt;
      syncRenderRideBar();
      return {kind:syncRideBarState(window.lastRide).kind,txt:document.getElementById('sumSync').textContent,last:!!window.lastRide._syncAt};
    })()`);
    ok(stale.kind === 'ok' && stale.last && /Auf dem Server gespeichert/.test(stale.txt),
      'Gespeicherte Bestätigung gilt auch bei veraltetem lastRide', stale);

    const staleReverse = await b.ev(`(function(){
      var h=load('vt.rides',[]);
      h.forEach(function(r){if(r.id===window.lastRide.id)delete r._syncAt});
      save('vt.rides',h);
      syncRenderRideBar();
      return {kind:syncRideBarState().kind,txt:document.getElementById('sumSync').textContent,retry:!!document.getElementById('sumSyncRetry')};
    })()`);
    ok(staleReverse.kind === 'missing' && staleReverse.retry && !/✓ Auf dem Server/.test(staleReverse.txt),
      'Ohne gespeicherte Bestätigung kein Server-Erfolg', staleReverse);

    console.log('== Ohne Login: nur Gerät ==');
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=180; R.dist=3000;
      for (var i=0;i<30;i++) R.samples.push([160,120,75,26,i*10,90,45]);
      endRide(true);
      return true;
    })()`);
    await sleep(400);
    const barLocal = await b.ev(`(function(){
      var el=document.getElementById('sumSync');
      var st=syncRideBarState(window.lastRide);
      return {txt:(el&&el.textContent)||'', kind:st.kind, needLogin:!!st.needLogin};
    })()`);
    ok(barLocal && barLocal.kind === 'local' && barLocal.needLogin && /Nur auf diesem Gerät/.test(barLocal.txt) && /Anmeldung fehlt/.test(barLocal.txt),
      'Summary ohne Token: nur Gerät + Anmeldung fehlt', barLocal);

    await b.ev("show('community');true");
    await sleep(400);
    const comBody = await b.ev("(document.getElementById('comBody')||{}).textContent||''");
    ok(/Anmeldung fehlt/.test(comBody) && /nur auf diesem Gerät/.test(comBody) && !/Trag die Adresse/.test(comBody),
      'Community ohne Token: Login-Hinweis, kein Adress-Feld', comBody.slice(0, 200));
    const loginNote = await b.ev(`({
      txt:(document.getElementById('comLoginNote')||{}).textContent||'',
      invite:!!document.getElementById('comInvite'),
      admin:!!document.getElementById('comAdmin'),
      recover:!!document.getElementById('comRecoverGo')
    })`);
    ok(/bestehendes Konto/.test(loginNote.txt) && /einmaligen Wiederherstellungslink/.test(loginNote.txt) &&
      /Eine Einladung erstellt ein neues Konto/.test(loginNote.txt) && !/Mit Einladung oder Geräte-QR anmelden/.test(loginNote.txt),
      'Hinweis verweist auf bestehendes Konto und warnt vor neuem Konto', loginNote);
    ok(!loginNote.invite && !loginNote.admin && !loginNote.recover, 'Ohne Anmeldung keine Einladungen oder Admin-Funktionen', loginNote);

    b.close();
    web.close();

    console.log('== SERVE_APP: Origin ohne Adress-Feld, Sync nach Save ==');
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

    const b2 = await launch(9600, { w: 390, h: 844 });
    await b2.nav(SRV + '/?wiz=0', 1200);
    await b2.ev('localStorage.clear();true');
    await b2.nav(SRV + '/?wiz=0', 1800);

    await b2.ev("show('community');true");
    await sleep(900);
    const selfUi = await b2.ev(`(function(){
      var c=comCfg();
      show('home');
      var body=(document.getElementById('comBody')||{}).textContent||'';
      document.getElementById('comName').value='Ohne Code';
      document.getElementById('comJoin').click();
      return {url:c.url, hasUrlField:!!document.getElementById('comUrl'), entry:!!document.getElementById('comGate') && /Nur mit Einladungscode/.test(body), invite:/Einladung/.test(body), screen:curScreen, on:comOn(), pair:!!document.getElementById('comPairBtn')};
    })()`);
    ok(selfUi && selfUi.url === SRV && !selfUi.hasUrlField && selfUi.entry && selfUi.invite &&
      selfUi.screen === 'community' && !selfUi.on && selfUi.pair,
      'Self-Host: Origin gesetzt, kein Adress-Feld, Einstieg nur mit Einladung', selfUi);

    const code = createInvite(DATA, true);
    await b2.ev("document.getElementById('comCode').value='" + code + "';document.getElementById('comName').value='Alex';document.getElementById('comJoin').click();true");
    await sleep(1500);
    const logged = await b2.ev('comOn()');
    ok(logged === true, 'Admin angemeldet');

    const before = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try { return db.prepare('SELECT COUNT(*) n FROM rides WHERE deleted_at IS NULL').get().n; }
      finally { db.close(); }
    })();
    const ended = await b2.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=220; R.dist=4000;
      for (var i=0;i<45;i++) R.samples.push([185,128,82,28,i*11,98,49]);
      endRide(true);
      return {id:window.lastRide&&window.lastRide.id, queued:!!(window.lastRide&&syncQ().rides[window.lastRide.id])};
    })()`);
    ok(ended && ended.id && ended.queued, 'Fahrt sofort in Sync-Queue', ended);
    await sleep(2000);
    const afterUi = await b2.ev(`(function(){
      var el=document.getElementById('sumSync');
      var st=syncRideBarState(window.lastRide);
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {txt:(el&&el.textContent)||'', kind:st.kind, syncAt:!!(h&&h._syncAt)};
    })()`);
    const after = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try {
        return {
          n: db.prepare('SELECT COUNT(*) n FROM rides WHERE deleted_at IS NULL').get().n,
          has: !!db.prepare('SELECT 1 FROM rides WHERE client_id=? AND deleted_at IS NULL').get(ended.id)
        };
      } finally { db.close(); }
    })();
    ok(after.n >= before + 1 && after.has, 'Fahrt wirklich auf Server', { before, after });
    ok(afterUi && afterUi.kind === 'ok' && afterUi.syncAt && /Auf dem Server/.test(afterUi.txt),
      'Summary zeigt Server-Erfolg erst nach Upload', afterUi);

    b2.close();
  } catch (e) {
    console.error(e);
    fails++;
  } finally {
    procs.forEach(p => { try { p.kill(); } catch (e) {} });
    try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) {}
  }
  console.log('DONE checks=' + n + ' fail=' + fails);
  process.exit(fails ? 1 : 0);
})();
