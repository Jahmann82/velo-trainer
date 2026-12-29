// v0.16.93: Datensicherung zeigt Server vs. nur Gerät (_syncAt), ohne Einladungs-CTA
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8833;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1693-' + Date.now();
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
    const sync = rd('src/js/28-server-sync.js'), data = rd('src/js/11-datensicherheit-assistent.js');
    const com = rd('src/js/15-community.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.93')), 'Version ≥0.16.93 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/id="dataSync"/.test(data) && /syncRenderDataBar/.test(sync) && /syncDataBarHtml/.test(sync), 'dataSync + Datensicherung-Sync-API');
    ok(/dataSyncGo/.test(sync) && /syncRetryData/.test(sync) && /syncDataCounts/.test(sync), 'Abgleichen in Datensicherung');
    ok(/Community-Anmeldung fehlt/.test(sync.match(/syncDataBarHtml[\s\S]*?function syncRenderDataBar/)[0]) &&
      !/Einladung|Wiederherstellungscode|create-recovery/.test(sync.match(/syncDataBarHtml[\s\S]*?function syncRenderDataBar/)[0]),
      'Datensicherung-Hinweis ohne Einladungs-CTA / Recovery-Code');
    ok(/id="dataExp"/.test(data) && /id="dataImp"/.test(data) && /Backup sichern/.test(data), 'Backup sichern/laden bleibt');
    ok(/id="sumSync"/.test(idx) && /id="histSync"/.test(idx) && /id="homeSync"/.test(idx) && /syncRenderDetBar/.test(sync),
      'Summary/Verlauf/Detail/Home-Sync bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/comEnsureSelfUrl/.test(com) && /comRecover/.test(com), 'Origin-Vorbelegung + Admin-Recovery bleiben');
    ok(!com.includes('ß') && !sync.includes('ß') && !data.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Datensicherung Zähler + Abgleichen ==');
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
            if (failRides) return json(500, { error: 'Data-Sync-Testfehler' });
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
    const b = await launch(9592, { w: 390, h: 844 });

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

    await b.ev("show('settings');true");
    await sleep(400);
    const dataFail = await b.ev(`(function(){
      var bar=document.getElementById('dataSync');
      var go=document.getElementById('dataSyncGo');
      var use=document.getElementById('dataUse');
      var cnt=syncDataCounts();
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      var html=(bar&&bar.innerHTML)||'';
      return {
        bar:(bar&&bar.textContent)||'',
        hasGo:!!go,
        use:(use&&use.textContent)||'',
        cnt:cnt,
        syncAt:!!(h&&h._syncAt),
        invite:/Einladung|Beitreten|join|Wiederherstellungscode|create-recovery/i.test(html+(bar&&bar.textContent||'')),
        fakeAllServer:/^0 nur auf diesem Gerät|✓ Server/.test((bar&&bar.textContent)||'') && cnt.local===0
      };
    })()`);
    ok(dataFail && !dataFail.syncAt && dataFail.hasGo && dataFail.cnt.server === 0 && dataFail.cnt.local >= 1 &&
      /auf dem Server/.test(dataFail.bar) && /nur auf diesem Gerät/.test(dataFail.bar) &&
      /Fahrten:/.test(dataFail.use) && !dataFail.invite,
      'Datensicherung: fehlender Upload = 0 Server + lokal + Abgleichen', dataFail);

    failRides = false;
    hits.length = 0;
    const catchBefore = await b.ev(`(function(){
      window.__stravaCatchCalls=0;
      var orig=stravaCatchUpAndFlush;
      stravaCatchUpAndFlush=function(){window.__stravaCatchCalls=(window.__stravaCatchCalls||0)+1;return Promise.resolve(null)};
      window.__stravaCatchOrig=orig;
      return true;
    })()`);
    ok(!!catchBefore, 'Strava-Catch-up Hook gesetzt');
    await b.ev("document.getElementById('dataSyncGo').click();true");
    await sleep(1800);
    const dataOk = await b.ev(`(function(){
      var bar=document.getElementById('dataSync');
      var go=document.getElementById('dataSyncGo');
      var cnt=syncDataCounts();
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      var calls=window.__stravaCatchCalls||0;
      if(window.__stravaCatchOrig){stravaCatchUpAndFlush=window.__stravaCatchOrig;delete window.__stravaCatchOrig}
      return {
        bar:(bar&&bar.textContent)||'',
        hasGo:!!go,
        cnt:cnt,
        syncAt:!!(h&&h._syncAt),
        stravaCatch:calls
      };
    })()`);
    const posted = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    const stravaUp = hits.filter(h => h.url === '/api/strava/upload');
    ok(posted.length >= 1, 'Abgleichen POSTet /api/me/rides', posted.length);
    ok(stravaUp.length === 0, 'Kein Strava-Upload durch Datensicherung-Abgleich', stravaUp.length);
    ok(dataOk && dataOk.syncAt && dataOk.cnt.server >= 1 && dataOk.cnt.local === 0 && !dataOk.hasGo &&
      dataOk.stravaCatch === 0 && /auf dem Server/.test(dataOk.bar),
      'Datensicherung: nach Abgleich Server-Zähler, kein Strava-Catch-up', dataOk);

    /* Home/Verlauf-Chips bleiben und nutzen nicht dataSync-Klassen */
    const otherViews = await b.ev(`(function(){
      show('home');
      var homeChip=document.querySelector('#homeRides .hist-sync');
      show('history');
      var histChip=document.querySelector('#histList .hist-row .hist-sync');
      var dataChips=document.querySelectorAll('#dataBox .hist-sync').length;
      return {
        home:(homeChip&&homeChip.textContent)||'',
        hist:(histChip&&histChip.textContent)||'',
        dataHistSync:dataChips
      };
    })()`);
    ok(otherViews && /✓ Server/.test(otherViews.home) && /✓ Server/.test(otherViews.hist) && otherViews.dataHistSync === 0,
      'Home/Verlauf-Chips bleiben; Datensicherung ohne .hist-sync', otherViews);

    console.log('== Ohne Login: nur Gerät, kein CTA ==');
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      var h=load('vt.rides',[]);
      h.forEach(function(r){delete r._syncAt});
      save('vt.rides',h);
      show('settings');
      return true;
    })()`);
    await sleep(400);
    const dataLocal = await b.ev(`(function(){
      var bar=document.getElementById('dataSync');
      var txt=(bar&&bar.textContent)||'';
      var html=(bar&&bar.innerHTML)||'';
      var cnt=syncDataCounts();
      return {
        bar:txt,
        cnt:cnt,
        hasGo:!!document.getElementById('dataSyncGo'),
        invite:/Einladung|Beitreten|join/i.test(txt+html),
        recover:/Wiederherstellungscode|create-recovery/i.test(txt+html),
        needLogin:/Anmeldung fehlt/.test(txt),
        onlyDevice:/nur auf diesem Gerät/i.test(txt),
        claimsServer:/\d+ auf dem Server/.test(txt)
      };
    })()`);
    ok(dataLocal && dataLocal.onlyDevice && dataLocal.needLogin && !dataLocal.invite &&
      !dataLocal.recover && !dataLocal.hasGo && !dataLocal.claimsServer && dataLocal.cnt.server === 0,
      'Ohne Token: nur Gerät + Anmeldung fehlt, kein Server-Claim/CTA', dataLocal);

    /* Backup-Buttons bleiben */
    const bak = await b.ev(`(function(){
      return {
        exp:!!document.getElementById('dataExp'),
        imp:!!document.getElementById('dataImp'),
        dl:!!document.getElementById('dataDlMe')
      };
    })()`);
    ok(bak && bak.exp && bak.imp && bak.dl, 'Backup-Buttons bleiben', bak);

    b.close();
    web.close();

    console.log('== SERVE_APP: Datensicherung nach echtem Upload ==');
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

    const b2 = await launch(9591, { w: 390, h: 844 });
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

    await b2.ev("show('settings');true");
    await sleep(500);
    const liveData = await b2.ev(`(function(){
      var bar=document.getElementById('dataSync');
      var cnt=syncDataCounts();
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {
        bar:(bar&&bar.textContent)||'',
        cnt:cnt,
        syncAt:!!(h&&h._syncAt),
        hasGo:!!document.getElementById('dataSyncGo')
      };
    })()`);
    const onSrv = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try { return !!db.prepare('SELECT 1 FROM rides WHERE client_id=? AND deleted_at IS NULL').get(ended2); }
      finally { db.close(); }
    })();
    ok(onSrv, 'Fahrt wirklich auf Server', ended2);
    ok(liveData && liveData.syncAt && liveData.cnt.server >= 1 && liveData.cnt.local === 0 && !liveData.hasGo &&
      /auf dem Server/.test(liveData.bar),
      'Datensicherung zeigt Server erst nach bestätigtem Upload', liveData);

    const loggedOut = await b2.ev(`(function(){
      show('settings');
      var c=comCfg(),token=c.token;
      delete c.token;comSave(c);
      var missing=(document.getElementById('dataSync')&&document.getElementById('dataSync').textContent)||'';
      var cnt=syncDataCounts();
      c.token=token;comSave(c);
      show('community');
      document.getElementById('comLogout').click();
      show('settings');
      var after=(document.getElementById('dataSync')&&document.getElementById('dataSync').textContent)||'';
      return {missing:missing,cnt:cnt,after:after,com:comOn()};
    })()`);
    ok(loggedOut && /Anmeldung fehlt/.test(loggedOut.missing) && loggedOut.cnt.server === 0 &&
      !/\d+ auf dem Server/.test(loggedOut.after) && !loggedOut.com,
      'Ohne Anmeldung kein Server-Claim in Datensicherung', loggedOut);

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
