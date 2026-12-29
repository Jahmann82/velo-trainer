// v0.16.90: Verlauf zeigt Speicherort pro Fahrt (_syncAt) und Abgleich ohne Einladungs-CTA
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8830;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1690-' + Date.now();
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
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.90')), 'Version ≥0.16.90 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/id="histSync"/.test(idx) && /syncHistChipHtml/.test(sync) && /syncRetryHist/.test(sync), 'histSync + Chip/Abgleich-API');
    ok(/histSyncGo/.test(sync) && /syncDecorateHistRows/.test(sync), 'Abgleichen-Button + Zeilen-Chips');
    ok(/Fahrten liegen nur auf diesem Gerät/.test(sync) && !/Einladung/.test(sync.match(/syncHistBarHtml[\s\S]*?function/)[0]), 'Hist-Banner ohne Einladungs-CTA');
    ok(/id="sumSync"/.test(idx) && /syncRideBarHtml/.test(sync), 'Summary-Speicherstatus bleibt');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/comEnsureSelfUrl/.test(com) && /comRecover/.test(com), 'Origin-Vorbelegung + Admin-Recovery bleiben');
    ok(!com.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Verlauf Chips + Abgleichen ==');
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
            if (failRides) return json(500, { error: 'Hist-Sync-Testfehler' });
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
    const b = await launch(9598, { w: 390, h: 844 });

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

    await b.ev("show('history');true");
    await sleep(400);
    const histFail = await b.ev(`(function(){
      var bar=document.getElementById('histSync');
      var chip=document.querySelector('.hist-row[data-id="'+window.lastRide.id+'"] .hist-sync');
      var go=document.getElementById('histSyncGo');
      var st=syncRideBarState(window.lastRide);
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {
        bar:(bar&&bar.textContent)||'',
        chip:(chip&&chip.textContent)||'',
        chipTitle:(chip&&chip.getAttribute('title'))||'',
        hasGo:!!go,
        kind:st.kind,
        syncAt:!!(h&&h._syncAt)
      };
    })()`);
    ok(histFail && !histFail.syncAt && histFail.hasGo && /nur Gerät|noch nicht auf dem Server/.test(histFail.bar) &&
      /nur Gerät/.test(histFail.chip) && !/✓ Server/.test(histFail.chip),
      'Verlauf: fehlender Upload = nur Gerät + Abgleichen', histFail);

    failRides = false;
    hits.length = 0;
    await b.ev("document.getElementById('histSyncGo').click();true");
    await sleep(1800);
    const histOk = await b.ev(`(function(){
      var bar=document.getElementById('histSync');
      var chip=document.querySelector('.hist-row[data-id="'+window.lastRide.id+'"] .hist-sync');
      var go=document.getElementById('histSyncGo');
      var st=syncRideBarState(window.lastRide);
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {
        bar:(bar&&bar.textContent)||'',
        chip:(chip&&chip.textContent)||'',
        hasGo:!!go,
        kind:st.kind,
        syncAt:!!(h&&h._syncAt)
      };
    })()`);
    const posted = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    ok(posted.length >= 1, 'Abgleichen POSTet /api/me/rides', posted.length);
    ok(histOk && histOk.syncAt && histOk.kind === 'ok' && /✓ Server/.test(histOk.chip) && !histOk.hasGo,
      'Verlauf: nach Abgleich ✓ Server, kein Abgleichen-Button', histOk);

    const stravaCalls = await b.ev(`(async function(){
      var orig=stravaCatchUpAndFlush,calls=0;
      stravaCatchUpAndFlush=function(){calls++;return Promise.resolve(null)};
      try{
        await syncFull(false);
        var afterSync=calls;
        show('history');
        return {afterSync:afterSync,afterOpen:calls,chip:(document.querySelector('.hist-row .hist-sync')||{}).textContent||''};
      }finally{stravaCatchUpAndFlush=orig}
    })()`);
    ok(stravaCalls && stravaCalls.afterSync === 0 && stravaCalls.afterOpen === 1 && /✓ Server/.test(stravaCalls.chip),
      'Abgleich aktualisiert Verlauf ohne zusätzlichen Strava-Abgleich', stravaCalls);

    console.log('== Ohne Login: nur Gerät, kein Einladungs-CTA ==');
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      var h=load('vt.rides',[]);
      h.forEach(function(r){delete r._syncAt});
      save('vt.rides',h);
      show('history');
      return true;
    })()`);
    await sleep(400);
    const histLocal = await b.ev(`(function(){
      var bar=document.getElementById('histSync');
      var chips=[].map.call(document.querySelectorAll('#histList .hist-row .hist-sync'),function(el){return el.textContent});
      var txt=(bar&&bar.textContent)||'';
      return {
        bar:txt,
        chips:chips,
        hasGo:!!document.getElementById('histSyncGo'),
        invite:/Einladung|Beitreten|join/i.test(txt),
        needLogin:/Anmeldung fehlt/.test(txt),
        onlyDevice:/nur auf diesem Gerät/i.test(txt)
      };
    })()`);
    ok(histLocal && histLocal.onlyDevice && histLocal.needLogin && !histLocal.invite && !histLocal.hasGo &&
      histLocal.chips.length && histLocal.chips.every(t => /nur Gerät/.test(t)),
      'Ohne Token: nur Gerät + Anmeldung fehlt, kein Einladungs-CTA', histLocal);

    const sumStill = await b.ev(`(function(){
      show('summary');
      syncRenderRideBar();
      var el=document.getElementById('sumSync');
      return {txt:(el&&el.textContent)||'', has:!!el};
    })()`);
    ok(sumStill && sumStill.has && /Nur auf diesem Gerät/.test(sumStill.txt),
      'Summary-Speicherstatus bleibt sichtbar', sumStill);

    b.close();
    web.close();

    console.log('== SERVE_APP: Verlauf nach echtem Upload ==');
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

    const b2 = await launch(9597, { w: 390, h: 844 });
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

    await b2.ev("show('history');true");
    await sleep(500);
    const liveHist = await b2.ev(`(function(){
      var id=window.lastRide&&window.lastRide.id;
      var chip=document.querySelector('.hist-row[data-id="'+id+'"] .hist-sync');
      var h=load('vt.rides',[]).filter(function(x){return x.id===id})[0];
      var bar=document.getElementById('histSync');
      return {
        chip:(chip&&chip.textContent)||'',
        syncAt:!!(h&&h._syncAt),
        bar:(bar&&bar.textContent)||'',
        hasGo:!!document.getElementById('histSyncGo')
      };
    })()`);
    const onSrv = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try { return !!db.prepare('SELECT 1 FROM rides WHERE client_id=? AND deleted_at IS NULL').get(ended2); }
      finally { db.close(); }
    })();
    ok(onSrv, 'Fahrt wirklich auf Server', ended2);
    ok(liveHist && liveHist.syncAt && /✓ Server/.test(liveHist.chip) && !liveHist.hasGo,
      'Verlauf zeigt Server erst nach bestätigtem Upload', liveHist);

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
