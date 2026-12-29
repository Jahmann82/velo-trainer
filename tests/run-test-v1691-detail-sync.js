// v0.16.91: Detailansicht zeigt Speicherort (_syncAt) wie Zusammenfassung + Retry / Login-Hinweis
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8831;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1691-' + Date.now();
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
    const sync = rd('src/js/28-server-sync.js'), com = rd('src/js/15-community.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.91')), 'Version ≥0.16.91 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/syncRenderDetBar/.test(sync) && /detSyncRetry/.test(sync) && /syncRideForDet/.test(sync), 'Detail-Sync-API');
    ok(/detSync/.test(sync) && /syncRideBarHtml\(syncRideForDet/.test(sync), 'detSync nutzt denselben Bar-Stand');
    ok(/Community-Anmeldung fehlt/.test(sync) && !/Wiederherstellungscode|create-recovery/.test(sync.match(/syncRideBarHtml[\s\S]*?function syncRideForDet/)[0]),
      'Detail-Texte ohne Wiederherstellungscode');
    ok(/id="detStrava"/.test(strava) && /STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Detail + Catch-up-Grenze bleiben');
    ok(/comEnsureSelfUrl/.test(com) && /comRecover/.test(com), 'Origin-Vorbelegung + Admin-Recovery bleiben');
    ok(!com.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Detail-Status + Retry ==');
    let failRides = false;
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
            if (failRides) return json(500, { error: 'Detail-Sync-Testfehler' });
            return json(200, { added: 1 });
          }
          if (u === '/api/rides') return json(200, { ok: true });
          if (u === '/api/me/sync') return json(200, { rides: [], store: {} });
          if (u === '/api/me/store') return json(200, { ok: true });
          if (u === '/api/strava/status') return json(200, { configured: false, connected: false });
          if (u === '/api/strava/uploads') return json(200, { uploads: {} });
          if (u === '/api/strava/upload') return json(500, { error: 'kein echter Strava-Upload im Test' });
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
    const b = await launch(9596, { w: 390, h: 844 });

    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.com', JSON.stringify({url:'${mockBase}', token:'tok', user:{id:1,name:'Alex'}, sent:{}}));
      return true;
    })()`);
    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1800);

    failRides = true;
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=200; R.dist=3500;
      for (var i=0;i<40;i++) R.samples.push([180,125,80,27,i*10,95,48]);
      endRide(true);
      return {id:window.lastRide&&window.lastRide.id, com:comOn()};
    })()`);
    ok(ended && ended.com && ended.id, 'endRide mit Login', ended);
    await sleep(1200);

    /* Aus Verlauf öffnen – nicht Summary; Stand muss in Detail sichtbar sein */
    const opened = await b.ev(`(function(){
      var id=window.lastRide.id;
      DET.id=id; DET.from='history';
      show('detail');
      return {scr:curScreen, detId:DET.id};
    })()`);
    ok(opened && opened.scr === 'detail' && opened.detId === ended.id, 'Detail aus Verlauf geöffnet', opened);
    await sleep(400);

    const detFail = await b.ev(`(function(){
      var el=document.getElementById('detSync');
      var retry=document.getElementById('detSyncRetry');
      var strava=document.getElementById('detStrava');
      var st=syncRideBarState(syncRideForDet());
      var h=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];
      return {
        txt:(el&&el.textContent)||'',
        hasRetry:!!retry,
        hasStrava:!!strava,
        kind:st.kind,
        syncAt:!!(h&&h._syncAt),
        invite:/Einladung|Beitreten/i.test((el&&el.textContent)||''),
        recover:/Wiederherstellungscode|create-recovery/i.test((el&&el.innerHTML)||'')
      };
    })()`);
    ok(detFail && !detFail.syncAt && detFail.hasRetry && detFail.hasStrava &&
      /nur auf diesem Gerät|fehlgeschlagen|Noch nicht auf dem Server/.test(detFail.txt) &&
      !/✓ Auf dem Server/.test(detFail.txt) && !detFail.invite && !detFail.recover,
      'Detail: fehlender Upload = nur Gerät + Retry, Strava-Leiste bleibt', detFail);

    failRides = false;
    hits.length = 0;
    await b.ev(`(function(){
      var orig=stravaCatchUpAndFlush, calls=0;
      window.__stravaCatchCalls=0;
      stravaCatchUpAndFlush=function(){window.__stravaCatchCalls++; return Promise.resolve(null)};
      document.getElementById('detSyncRetry').click();
      setTimeout(function(){stravaCatchUpAndFlush=orig}, 50);
      return true;
    })()`);
    await sleep(1800);

    const detOk = await b.ev(`(function(){
      var el=document.getElementById('detSync');
      var retry=document.getElementById('detSyncRetry');
      var strava=document.getElementById('detStrava');
      var st=syncRideBarState(syncRideForDet());
      var h=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];
      return {
        txt:(el&&el.textContent)||'',
        hasRetry:!!retry,
        hasStrava:!!strava,
        kind:st.kind,
        syncAt:!!(h&&h._syncAt),
        stravaCatch:window.__stravaCatchCalls||0
      };
    })()`);
    const posted = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    const stravaUp = hits.filter(h => h.url === '/api/strava/upload');
    ok(posted.length >= 1, 'Detail-Retry POSTet /api/me/rides', posted.length);
    ok(stravaUp.length === 0, 'Kein Strava-Upload durch Detail-Retry', stravaUp.length);
    ok(detOk && detOk.syncAt && detOk.kind === 'ok' && /✓ Auf dem Server/.test(detOk.txt) &&
      !detOk.hasRetry && detOk.hasStrava,
      'Detail: nach Retry ✓ Server, Strava-Leiste bleibt', detOk);

    /* Fake Strava-Status darf durch Sync-Bar nicht verschwinden */
    const stravaKeep = await b.ev(`(function(){
      STRAVA.connected=true; STRAVA.loaded=true; STRAVA.autoUpload=false;
      STRAVA.uploads[DET.id]={status:'ready', activityId:4242};
      stravaRenderRideBars();
      var before=(document.getElementById('detStrava')&&document.getElementById('detStrava').textContent)||'';
      syncRenderDetBar();
      var after=(document.getElementById('detStrava')&&document.getElementById('detStrava').textContent)||'';
      return {before:before, after:after, hasOk:/✓ Auf Strava/.test(after)};
    })()`);
    ok(stravaKeep && stravaKeep.hasOk && stravaKeep.before === stravaKeep.after,
      'Strava-Status in Detail bleibt nach Sync-Render', stravaKeep);

    console.log('== Ohne Login: nur Gerät, kein Einladungs-CTA ==');
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      var h=load('vt.rides',[]);
      h.forEach(function(r){delete r._syncAt});
      save('vt.rides',h);
      DET.id=window.lastRide.id; DET.from='history';
      show('detail');
      return true;
    })()`);
    await sleep(400);
    const detLocal = await b.ev(`(function(){
      var el=document.getElementById('detSync');
      var txt=(el&&el.textContent)||'';
      var html=(el&&el.innerHTML)||'';
      return {
        txt:txt,
        hasRetry:!!document.getElementById('detSyncRetry'),
        invite:/Einladung|Beitreten|join/i.test(txt+html),
        recover:/Wiederherstellungscode|create-recovery|recover/i.test(txt+html),
        needLogin:/Anmeldung fehlt/.test(txt),
        onlyDevice:/nur auf diesem Gerät/i.test(txt),
        fakeServer:/✓ Auf dem Server/.test(txt)
      };
    })()`);
    ok(detLocal && detLocal.onlyDevice && detLocal.needLogin && !detLocal.invite &&
      !detLocal.recover && !detLocal.hasRetry && !detLocal.fakeServer,
      'Ohne Token: nur Gerät + Anmeldung fehlt, kein CTA/Code', detLocal);

    /* Verlauf-Chips aus v0.16.90 bleiben */
    const histStill = await b.ev(`(function(){
      show('history');
      var chip=document.querySelector('.hist-row .hist-sync');
      return {chip:(chip&&chip.textContent)||'', has:!!chip};
    })()`);
    ok(histStill && histStill.has && /nur Gerät/.test(histStill.chip),
      'Verlaufs-Chips bleiben', histStill);

    b.close();
    web.close();

    console.log('== SERVE_APP: Detail nach echtem Upload ==');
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

    const b2 = await launch(9595, { w: 390, h: 844 });
    await b2.nav(SRV + '/?wiz=0', 1200);
    await b2.ev('localStorage.clear();true');
    await b2.nav(SRV + '/?wiz=0', 1800);

    const code = createInvite(DATA, true);
    await b2.ev("show('community');true");
    await sleep(900);
    await b2.ev("document.getElementById('comCode').value='" + code + "';document.getElementById('comName').value='Alex';document.getElementById('comJoin').click();true");
    await sleep(1500);
    ok(await b2.ev('comOn()') === true, 'Admin angemeldet');

    const ended2 = await b2.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=220; R.dist=4000;
      for (var i=0;i<45;i++) R.samples.push([185,128,82,28,i*11,98,49]);
      endRide(true);
      return window.lastRide&&window.lastRide.id;
    })()`);
    ok(!!ended2, 'Fahrt gespeichert', ended2);
    await sleep(2200);

    await b2.ev(`(function(){
      DET.id='${ended2}'; DET.from='history';
      show('detail');
      return true;
    })()`);
    await sleep(500);
    const liveDet = await b2.ev(`(function(){
      var el=document.getElementById('detSync');
      var h=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];
      return {
        txt:(el&&el.textContent)||'',
        syncAt:!!(h&&h._syncAt),
        hasRetry:!!document.getElementById('detSyncRetry'),
        hasStrava:!!document.getElementById('detStrava')
      };
    })()`);
    const onSrv = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try { return !!db.prepare('SELECT 1 FROM rides WHERE client_id=? AND deleted_at IS NULL').get(ended2); }
      finally { db.close(); }
    })();
    ok(onSrv, 'Fahrt wirklich auf Server', ended2);
    ok(liveDet && liveDet.syncAt && /✓ Auf dem Server/.test(liveDet.txt) && !liveDet.hasRetry && liveDet.hasStrava,
      'Detail zeigt Server erst nach bestätigtem Upload', liveDet);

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
