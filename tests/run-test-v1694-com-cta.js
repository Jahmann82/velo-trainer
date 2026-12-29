// v0.16.94: «Zur Community» aus Speicherhinweisen (kein Einladungs-/Recovery-CTA)
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8834;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1694-' + Date.now();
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

function loginMissingSlice(src, startRe, endRe) {
  const m = src.match(new RegExp(startRe.source + '[\\s\\S]*?' + endRe.source));
  return m ? m[0] : '';
}

(async () => {
  const procs = [];
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const sync = rd('src/js/28-server-sync.js');
    const com = rd('src/js/15-community.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.94')), 'Version ≥0.16.94 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/function syncGoComBtn/.test(sync) && /function syncGoCommunity/.test(sync) && /syncGoCom/.test(sync),
      'syncGoComBtn + syncGoCommunity API');
    ok(/Zur Community/.test(sync) && /class="go syncGoCom"/.test(sync), 'CTA-Text «Zur Community»');

    const rideSlice = loginMissingSlice(sync, /function syncRideBarHtml/, /function syncRideForDet/);
    const dataSlice = loginMissingSlice(sync, /function syncDataBarHtml/, /function syncRenderDataBar/);
    const homeSlice = loginMissingSlice(sync, /function syncHomeBarHtml/, /function syncDecorateHomeRows/);
    const histSlice = loginMissingSlice(sync, /function syncHistBarHtml/, /function syncDecorateHistRows/);
    ok(/Community-Anmeldung fehlt/.test(rideSlice) && /syncGoComBtn/.test(rideSlice), 'Summary/Detail: Zur Community bei Anmeldung fehlt');
    ok(/Community-Anmeldung fehlt/.test(dataSlice) && /syncGoComBtn/.test(dataSlice), 'Datensicherung: Zur Community bei Anmeldung fehlt');
    ok(/Community-Anmeldung fehlt/.test(homeSlice) && /syncGoComBtn/.test(homeSlice), 'Home: Zur Community bei Anmeldung fehlt');
    ok(/Community-Anmeldung fehlt/.test(histSlice) && /syncGoComBtn/.test(histSlice), 'Verlauf: Zur Community bei Anmeldung fehlt');
    const banned = /Einladung|Wiederherstellungscode|create-recovery|recover\?|iw\.recover/;
    ok(!banned.test(rideSlice) && !banned.test(dataSlice) && !banned.test(homeSlice) && !banned.test(histSlice),
      'Speicherhinweise ohne Einladungs-CTA / Recovery-Code/Link');
    const goFn = (sync.match(/function syncGoCommunity\([\s\S]*?\n\}/) || [])[0] || '';
    ok(/show\('community'\)/.test(goFn) && !/pause\(/.test(goFn) && goFn.length > 20,
      'Zur Community navigiert ohne pause()');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/comEnsureSelfUrl/.test(com) && /comPairBtn/.test(com), 'Community-Ansicht + Geräte-QR bleiben');
    ok(/id="sumSync"/.test(idx) && /id="histSync"/.test(idx) && /id="homeSync"/.test(idx) && /id="dataSync"/.test(idx),
      'Summary/Verlauf/Home/Datensicherung-Sync-Bars bleiben');
    ok(!com.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== Mock-API: Zur Community aus Hinweisen, Fahrt läuft weiter ==');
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
          if (u === '/api/me/rides' && q.method === 'POST') return json(200, { added: 1 });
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
    const b = await launch(9588, { w: 390, h: 844 });

    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.com', JSON.stringify({url:'${mockBase}'}));
      localStorage.setItem('vt.rides', JSON.stringify([{
        id:'r-local-1694', date:Date.now()-3600000, t:600, dist:5000, elev:40,
        avgP:140, route:'coast', mode:'free', samples:[[100,120,70,20,0,80,40]]
      }]));
      return true;
    })()`);
    await b.nav(mockBase + '/index.html?wiz=0&sim=1', 1800);

    const views = await b.ev(`(function(){
      function check(id, showId){
        if(showId)show(showId);
        var el=document.getElementById(id);
        var txt=(el&&el.textContent)||'';
        var html=(el&&el.innerHTML)||'';
        var btn=el&&el.querySelector('.syncGoCom');
        return {
          txt:txt,
          hasCta:!!btn && /Zur Community/.test(btn.textContent||''),
          invite:/Einladung|Beitreten|join|Wiederherstellungscode|create-recovery/i.test(txt+html),
          needLogin:/Anmeldung fehlt/.test(txt),
          onlyDevice:/nur auf diesem Gerät/i.test(txt)
        };
      }
      var home=check('homeSync','home');
      var hist=check('histSync','history');
      var data=check('dataSync','settings');
      DET={id:'r-local-1694',from:'history'};
      show('detail');
      syncRenderDetBar();
      var det=check('detSync');
      show('summary');
      window.lastRide=load('vt.rides',[])[0];
      SYNC.sumRideId=window.lastRide.id;
      syncRenderRideBar();
      var sum=check('sumSync');
      return {home:home,hist:hist,data:data,det:det,sum:sum};
    })()`);
    const allViews = ['home', 'hist', 'data', 'det', 'sum'];
    ok(allViews.every(k => views[k] && views[k].needLogin && views[k].onlyDevice && views[k].hasCta && !views[k].invite),
      'Alle Speicherhinweise: nur Gerät + Anmeldung fehlt + Zur Community, kein Invite/Recovery', views);

    /* Fahrt läuft: Zur Community darf nicht pausieren und keinen Upload vortäuschen */
    hits.length = 0;
    const rideNav = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      var before={scr:curScreen, paused:!!(R&&R.paused), ended:!!(R&&R.ended)};
      show('home');
      syncRenderHomeBar();
      var btn=document.querySelector('#homeSync .syncGoCom');
      if(btn)btn.click();
      return {
        before:before,
        after:{scr:curScreen, paused:!!(R&&R.paused), ended:!!(R&&R.ended)},
        hasPair:!!document.getElementById('comPairBtn'),
        hasJoin:!!document.getElementById('comJoin'),
        note:(document.getElementById('comLoginNote')&&document.getElementById('comLoginNote').textContent)||'',
        recoverBtn:!!document.getElementById('comRecoverGo'),
        recoverCode:!!document.getElementById('comRecoverCode'),
        inviteAdmin:!!document.getElementById('comInvite')
      };
    })()`);
    await sleep(400);
    const noUpload = hits.filter(h => h.url === '/api/strava/upload' || h.url === '/api/me/rides');
    ok(rideNav && rideNav.before.scr === 'ride' && !rideNav.before.paused &&
      rideNav.after.scr === 'community' && !rideNav.after.paused && !rideNav.after.ended,
      'Zur Community pausiert die laufende Fahrt nicht', rideNav);
    ok(rideNav && /Anmeldung fehlt/.test(rideNav.note) && rideNav.hasPair && rideNav.hasJoin &&
      !rideNav.recoverBtn && !rideNav.recoverCode && !rideNav.inviteAdmin,
      'Community-Ansicht: bestehendes Konto / Gerät, kein Recovery-Code in Hinweis-CTA-Pfad', rideNav);
    ok(noUpload.length === 0, 'Kein Upload durch Zur-Community-Klick', noUpload.length);

    /* Ohne URL: Hinweis ohne CTA (kein Server zum Anmelden) */
    const noUrl = await b.ev(`(function(){
      if(R&&!R.ended){R.ended=true;R=null}
      var c=comCfg(); delete c.url; c.noSelf=1; comSave(c);
      show('home'); syncRenderHomeBar();
      var bar=document.getElementById('homeSync');
      return {
        txt:(bar&&bar.textContent)||'',
        hasCta:!!(bar&&bar.querySelector('.syncGoCom')),
        onlyDevice:/nur auf diesem Gerät/i.test((bar&&bar.textContent)||'')
      };
    })()`);
    ok(noUrl && noUrl.onlyDevice && !noUrl.hasCta && !/Anmeldung fehlt/.test(noUrl.txt),
      'Ohne Server-URL: nur Gerät, kein Community-CTA', noUrl);

    b.close();
    web.close();

    console.log('== SERVE_APP: CTA führt zur Anmeldung am bestehenden Konto ==');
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

    const b2 = await launch(9587, { w: 390, h: 844 });
    await b2.nav(SRV + '/?wiz=0', 1200);
    await b2.ev('localStorage.clear();true');
    await b2.nav(SRV + '/?wiz=0', 1800);

    /* Fahrt lokal speichern ohne Token */
    await b2.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=200; R.dist=3500;
      for (var i=0;i<40;i++) R.samples.push([180,125,80,27,i*10,95,48]);
      endRide(true);
      return true;
    })()`);
    await sleep(800);

    const gated = await b2.ev(`(function(){
      show('summary');
      return {screen:curScreen, on:comOn(), entry:!!document.getElementById('comGate'), hasUrlField:!!document.getElementById('comUrl')};
    })()`);
    ok(gated && gated.screen === 'community' && !gated.on && gated.entry && !gated.hasUrlField,
      'Ohne Einladung: Zusammenfassung gesperrt, Einladungs-Einstieg sichtbar', gated);

    /* Angemeldet auf der Zusammenfassung, dann geht die Anmeldung verloren */
    const tmpInv = createInvite(DATA, false);
    const tmpJoin = await (await fetch(SRV + '/api/join', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: tmpInv, name: 'Temp', label: 'Test' })
    })).json();
    const fromSum = await b2.ev(`(function(){
      var original=comCfg();
      comSave(Object.assign({},original,{token:${JSON.stringify(tmpJoin.token || '')},user:${JSON.stringify(tmpJoin.user || null)}}));
      show('summary');
      comSave(original);
      syncRenderRideBar();
      var btn=document.querySelector('#sumSync .syncGoCom');
      var before=curScreen;
      if(btn)btn.click();
      var gate=document.getElementById('comGate');
      return {
        before:before,
        after:curScreen,
        hasCta:!!btn,
        note:gate?gate.textContent:'',
        hasJoin:!!document.getElementById('comJoin'),
        hasPair:!!document.getElementById('comPairBtn'),
        hasUrlField:!!document.getElementById('comUrl'),
        on:comOn(),
        bar:(document.getElementById('sumSync')&&document.getElementById('sumSync').textContent)||''
      };
    })()`);
    ok(fromSum && fromSum.hasCta && fromSum.before === 'summary' && fromSum.after === 'community' &&
      fromSum.hasJoin && fromSum.hasPair && !fromSum.hasUrlField && !fromSum.on && /Nur mit Einladungscode/.test(fromSum.note),
      'Summary → Zur Community öffnet Community-Ansicht', fromSum);

    const code = createInvite(DATA, true);
    await b2.ev("document.getElementById('comCode').value='" + code + "';document.getElementById('comName').value='Alex';document.getElementById('comJoin').click();true");
    await sleep(1500);
    ok(await b2.ev('comOn()') === true, 'Am bestehenden Konto angemeldet');

    await sleep(1800);
    const afterLogin = await b2.ev(`(function(){
      show('summary');
      syncRenderRideBar();
      var bar=document.getElementById('sumSync');
      var h=load('vt.rides',[]).filter(function(x){return x.id===window.lastRide.id})[0];
      return {
        bar:(bar&&bar.textContent)||'',
        hasCta:!!(bar&&bar.querySelector('.syncGoCom')),
        syncAt:!!(h&&h._syncAt),
        needLogin:/Anmeldung fehlt/.test((bar&&bar.textContent)||'')
      };
    })()`);
    const onSrv = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try {
        const row = db.prepare('SELECT client_id FROM rides WHERE deleted_at IS NULL ORDER BY id DESC LIMIT 1').get();
        return !!(row && row.client_id);
      } finally { db.close(); }
    })();
    ok(onSrv, 'Nach Anmeldung Fahrt auf Server', onSrv);
    ok(afterLogin && afterLogin.syncAt && !afterLogin.hasCta && !afterLogin.needLogin &&
      /Auf dem Server/.test(afterLogin.bar),
      'Nach Login: Server-Stand statt Zur-Community-Hinweis', afterLogin);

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
