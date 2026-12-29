// v0.16.92: Startseite «Letzte Fahrten» zeigt Speicherort (_syncAt) wie Verlauf/Detail
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8832;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1692-' + Date.now();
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
    const sync = rd('src/js/28-server-sync.js'), home = rd('src/js/24-zonen-kamera.js');
    const com = rd('src/js/15-community.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.92')), 'Version ≥0.16.92 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/id="homeSync"/.test(idx) && /syncHomeBarHtml/.test(sync) && /syncDecorateHomeRows/.test(sync), 'homeSync + Home-Sync-API');
    ok(/syncHistChipHtml/.test(home) && /hr-end/.test(home), 'Home-Zeilen nutzen syncHistChipHtml');
    ok(/Community-Anmeldung fehlt/.test(sync.match(/syncHomeBarHtml[\s\S]*?function syncDecorateHomeRows/)[0]) &&
      !/Einladung|Wiederherstellungscode|create-recovery/.test(sync.match(/syncHomeBarHtml[\s\S]*?function syncDecorateHomeRows/)[0]),
      'Home-Hinweis ohne Einladungs-CTA / Recovery-Code');
    ok(/id="sumSync"/.test(idx) && /id="histSync"/.test(idx) && /syncRenderDetBar/.test(sync), 'Summary/Verlauf/Detail-Sync bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/comEnsureSelfUrl/.test(com) && /comRecover/.test(com), 'Origin-Vorbelegung + Admin-Recovery bleiben');
    ok(!com.includes('ß') && !sync.includes('ß') && !home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Home-Chips + Login-Hinweis ==');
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
            if (failRides) return json(500, { error: 'Home-Sync-Testfehler' });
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
    const b = await launch(9594, { w: 390, h: 844 });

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

    await b.ev("show('home');true");
    await sleep(400);
    const homeFail = await b.ev(`(function(){
      var id=window.lastRide.id;
      var row=document.querySelector('#homeRides .hr-row[data-hrid="'+id+'"]');
      var chip=row&&row.querySelector('.hist-sync');
      var bar=document.getElementById('homeSync');
      var st=syncRideBarState(syncStoredRide(id));
      var h=load('vt.rides',[]).filter(function(x){return x.id===id})[0];
      return {
        hasRow:!!row,
        chip:(chip&&chip.textContent)||'',
        chipTitle:(chip&&chip.getAttribute('title'))||'',
        bar:(bar&&bar.textContent)||'',
        kind:st.kind,
        syncAt:!!(h&&h._syncAt),
        fakeServer:/✓ Server/.test((chip&&chip.textContent)||'')
      };
    })()`);
    ok(homeFail && homeFail.hasRow && !homeFail.syncAt && /nur Gerät/.test(homeFail.chip) &&
      !homeFail.fakeServer && !/✓ Server/.test(homeFail.bar),
      'Home: fehlender Upload = nur Gerät, kein Server-Chip', homeFail);

    failRides = false;
    hits.length = 0;
    await b.ev(`(async function(){
      var orig=stravaCatchUpAndFlush,calls=0;
      stravaCatchUpAndFlush=function(){calls++;return Promise.resolve(null)};
      window.__stravaCatchCalls=0;
      try{
        await syncFull(false);
        window.__stravaCatchCalls=calls;
        show('home');
        return true;
      }finally{stravaCatchUpAndFlush=orig}
    })()`);
    await sleep(1800);

    const homeOk = await b.ev(`(function(){
      var id=window.lastRide.id;
      var row=document.querySelector('#homeRides .hr-row[data-hrid="'+id+'"]');
      var chip=row&&row.querySelector('.hist-sync');
      var st=syncRideBarState(syncStoredRide(id));
      var h=load('vt.rides',[]).filter(function(x){return x.id===id})[0];
      return {
        chip:(chip&&chip.textContent)||'',
        kind:st.kind,
        syncAt:!!(h&&h._syncAt),
        stravaCatch:window.__stravaCatchCalls||0,
        bar:(document.getElementById('homeSync')&&document.getElementById('homeSync').textContent)||''
      };
    })()`);
    const posted = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    const stravaUp = hits.filter(h => h.url === '/api/strava/upload');
    ok(posted.length >= 1, 'Abgleich POSTet /api/me/rides', posted.length);
    ok(stravaUp.length === 0, 'Kein Strava-Upload durch Home-Abgleich', stravaUp.length);
    ok(homeOk && homeOk.syncAt && homeOk.kind === 'ok' && /✓ Server/.test(homeOk.chip) && !homeOk.bar,
      'Home: nach Abgleich ✓ Server, kein Login-Hinweis', homeOk);

    /* Klick auf Zeile öffnet Detail */
    const opened = await b.ev(`(function(){
      var id=window.lastRide.id;
      var row=document.querySelector('#homeRides .hr-row[data-hrid="'+id+'"]');
      if(!row)return {ok:false};
      row.click();
      return {scr:curScreen, detId:DET&&DET.id, from:DET&&DET.from};
    })()`);
    ok(opened && opened.scr === 'detail' && opened.detId === ended.id && opened.from === 'home',
      'Klick auf Home-Zeile öffnet Detail', opened);

    console.log('== Anmeldung fehlt, während Startseite ausgeblendet ist ==');
    const hiddenMissing = await b.ev(`(function(){
      show('home');
      var read=function(){return [].map.call(document.querySelectorAll('#homeRides .hr-row .hist-sync'),function(el){return el.textContent})};
      var before=read();
      show('history');
      var c=comCfg(),token=c.token;
      delete c.token;comSave(c);
      var immediately=read();
      var hiddenBar=document.getElementById('homeSync').textContent;
      show('history');
      var history=[].map.call(document.querySelectorAll('#histList .hist-row .hist-sync'),function(el){return el.textContent});
      show('home');
      var reopened=read();
      var bar=document.getElementById('homeSync').textContent;

      /* Erneut anmelden und bestätigten Stand prüfen */
      c=comCfg();c.token=token;comSave(c);
      var restored=read();

      /* Bestätigung entfällt, während eine andere Ansicht offen ist */
      show('detail');
      var h=load('vt.rides',[]),syncAt=h[0]._syncAt;
      delete h[0]._syncAt;save('vt.rides',h);
      var unconfirmed=read();
      h[0]._syncAt=syncAt;save('vt.rides',h);

      /* Direkt geänderter Speicher: beim Öffnen der Startseite neu lesen */
      c=comCfg();delete c.token;localStorage.setItem('vt.com',JSON.stringify(c));
      show('home');
      var direct=read();
      c.token=token;comSave(c);
      show('home');
      return {before:before,immediately:immediately,hiddenBar:hiddenBar,history:history,reopened:reopened,bar:bar,restored:restored,unconfirmed:unconfirmed,direct:direct,final:read()};
    })()`);
    const onlyLocal = a => Array.isArray(a) && a.length > 0 && a.every(t => /nur Gerät/.test(t));
    const onlyServer = a => Array.isArray(a) && a.length > 0 && a.every(t => /✓ Server/.test(t));
    ok(hiddenMissing && onlyServer(hiddenMissing.before) && onlyLocal(hiddenMissing.immediately) &&
      /Anmeldung fehlt/.test(hiddenMissing.hiddenBar) && onlyLocal(hiddenMissing.history) &&
      onlyLocal(hiddenMissing.reopened) && /Anmeldung fehlt/.test(hiddenMissing.bar) && onlyLocal(hiddenMissing.direct),
      'Home ohne Anmeldung: auch ausgeblendet und beim erneuten Öffnen nur Gerät', hiddenMissing);
    ok(hiddenMissing && onlyServer(hiddenMissing.restored) && onlyLocal(hiddenMissing.unconfirmed) && onlyServer(hiddenMissing.final),
      'Ausgeblendete Startseite zeigt jeweils den bestätigten Stand', hiddenMissing);

    console.log('== Ohne Login: Hinweis, kein Einladungs-CTA ==');
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      var h=load('vt.rides',[]);
      h.forEach(function(r){delete r._syncAt});
      save('vt.rides',h);
      show('home');
      return true;
    })()`);
    await sleep(400);
    const homeLocal = await b.ev(`(function(){
      var bar=document.getElementById('homeSync');
      var txt=(bar&&bar.textContent)||'';
      var html=(bar&&bar.innerHTML)||'';
      var chips=[].map.call(document.querySelectorAll('#homeRides .hist-sync'),function(el){return el.textContent});
      return {
        bar:txt,
        chips:chips,
        invite:/Einladung|Beitreten|join/i.test(txt+html),
        recover:/Wiederherstellungscode|create-recovery/i.test(txt+html),
        needLogin:/Anmeldung fehlt/.test(txt),
        onlyDevice:/nur auf diesem Gerät/i.test(txt),
        fakeServer:chips.some(function(t){return /✓ Server/.test(t)})
      };
    })()`);
    ok(homeLocal && homeLocal.onlyDevice && homeLocal.needLogin && !homeLocal.invite &&
      !homeLocal.recover && !homeLocal.fakeServer &&
      homeLocal.chips.length && homeLocal.chips.every(t => /nur Gerät/.test(t)),
      'Ohne Token: Home-Hinweis + nur Gerät, kein CTA/Code', homeLocal);

    /* Verlauf-Chips bleiben */
    const histStill = await b.ev(`(function(){
      show('history');
      var chip=document.querySelector('.hist-row .hist-sync');
      return {chip:(chip&&chip.textContent)||'', has:!!chip};
    })()`);
    ok(histStill && histStill.has && /nur Gerät/.test(histStill.chip),
      'Verlaufs-Chips bleiben', histStill);

    b.close();
    web.close();

    console.log('== SERVE_APP: Home nach echtem Upload ==');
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

    const b2 = await launch(9593, { w: 390, h: 844 });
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

    await b2.ev("show('home');true");
    await sleep(500);
    const liveHome = await b2.ev(`(function(){
      var id=window.lastRide&&window.lastRide.id;
      var chip=document.querySelector('#homeRides .hr-row[data-hrid="'+id+'"] .hist-sync');
      var h=load('vt.rides',[]).filter(function(x){return x.id===id})[0];
      var bar=document.getElementById('homeSync');
      return {
        chip:(chip&&chip.textContent)||'',
        syncAt:!!(h&&h._syncAt),
        bar:(bar&&bar.textContent)||''
      };
    })()`);
    const onSrv = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try { return !!db.prepare('SELECT 1 FROM rides WHERE client_id=? AND deleted_at IS NULL').get(ended2); }
      finally { db.close(); }
    })();
    ok(onSrv, 'Fahrt wirklich auf Server', ended2);
    ok(liveHome && liveHome.syncAt && /✓ Server/.test(liveHome.chip) && !liveHome.bar,
      'Home zeigt Server erst nach bestätigtem Upload', liveHome);

    const loggedOut = await b2.ev(`(function(){
      var read=function(){return [].map.call(document.querySelectorAll('#homeRides .hist-sync'),function(el){return el.textContent})};
      show('history');
      var c=comCfg(),token=c.token;
      delete c.token;comSave(c);
      var missing=read();
      c.token=token;comSave(c);
      show('community');
      document.getElementById('comLogout').click();
      var after=read();
      var screen=curScreen;
      show('home');
      return {missing:missing,after:after,screen:screen,reopened:read(),com:comOn(),rows:document.querySelectorAll('#homeRides .hr-row').length};
    })()`);
    ok(loggedOut && onlyLocal(loggedOut.missing) && !loggedOut.com &&
      !loggedOut.after.some(t => /✓ Server/.test(t)) && !loggedOut.reopened.some(t => /✓ Server/.test(t)),
      'Abmelden aus anderer Ansicht hinterlässt keinen Server-Chip auf der Startseite', loggedOut);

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
