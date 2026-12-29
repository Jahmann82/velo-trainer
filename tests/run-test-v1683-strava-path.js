// v0.16.83: Strava-Upload nach endRide, auch bei Summary-Fehler; Catch-up lokaler Fahrten
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8823;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js'), fahrt = rd('src/js/03-fahrt.js'), strava = rd('src/js/26-strava.js'), sync = rd('src/js/28-server-sync.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.83')), 'Version ≥0.16.83 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/Summary-Fehler darf Speichern/.test(fahrt), 'endRide fängt Summary-Fehler ab');
  ok(/finally/.test(strava) && /stravaCatchUpLocal/.test(strava) && /stravaCatchUpAndFlush/.test(strava), 'Strava finally + Catch-up');
  ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Catch-up ab 27.12.2026 21:50 Zürich');
  ok(/stravaEnqueue\(lr\.id\)/.test(strava) && /stravaMaybeAutoAfterRide/.test(strava), 'endRide enqueued direkt, ohne Catch-up-Grenze');
  ok(/finally/.test(sync) && /syncAfterEndRide/.test(sync), 'Sync-Wrapper finally');

  const hits = [];
  const web = http.createServer((q, s) => {
    const u = q.url.split('?')[0];
    if (u.startsWith('/api/')) {
      let b = ''; q.on('data', c => b += c); q.on('end', () => {
        hits.push({ method: q.method, url: u, body: b });
        s.writeHead(200, { 'Content-Type': 'application/json' });
        if (u === '/api/strava/status') return s.end(JSON.stringify({ configured: true, connected: true, autoUpload: true, athleteName: 'T' }));
        if (u === '/api/strava/uploads') return s.end(JSON.stringify({ uploads: {} }));
        if (u === '/api/strava/upload' && q.method === 'POST') {
          let id = 'x'; try { id = JSON.parse(b).clientId; } catch (e) {}
          return s.end(JSON.stringify({ ok: true, status: 'ready', activityId: 'act-' + id }));
        }
        if (u === '/api/me/sync') return s.end(JSON.stringify({ rides: [], store: {} }));
        if (u === '/api/me/rides') return s.end(JSON.stringify({ added: 1 }));
        if (u === '/api/feed') return s.end(JSON.stringify({ rides: [] }));
        if (u.indexOf('/api/leaderboard') === 0) return s.end(JSON.stringify({ rows: [] }));
        s.end(JSON.stringify({ ok: true }));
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
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const b = await launch(9593, { w: 390, h: 844 });
  const base = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1&auto=1';

  const seedCom = `(function(){
    localStorage.clear();
    localStorage.setItem('vt.com', JSON.stringify({url:'http://127.0.0.1:${PORT}', token:'devtok', user:{id:1,name:'Alex'}, sent:{}}));
    return true;
  })()`;

  try {
    console.log('== Happy path: endRide sendet Upload (auch Start vor Catch-up-Grenze) ==');
    await b.nav(base, 1600);
    await b.ev(seedCom);
    await b.nav(base, 1800);
    hits.length = 0;
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'alp', dur:45});
      /* Start vor 21:50 Zürich – Catch-up würde nicht nachholen, endRide schon */
      R.start=1798404600000-3600000;
      R.cd=0; R.t=120; R.dist=2000;
      for (var i=0;i<40;i++) R.samples.push([150,130,85,28,i*12,100,50]);
      endRide(true);
      return {id: window.lastRide && window.lastRide.id, start: window.lastRide && window.lastRide.start, screen: curScreen, R: !!R, min:STRAVA_CATCHUP_MIN_START};
    })()`);
    await sleep(1200);
    const uploads = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload');
    const rides = hits.filter(h => h.method === 'POST' && (h.url === '/api/me/rides' || h.url === '/api/rides'));
    ok(ended.screen === 'summary' && !ended.R && ended.id && ended.start < ended.min, 'Fahrt vor Grenze gespeichert, Summary sichtbar', ended);
    ok(uploads.length >= 1, 'POST /api/strava/upload nach endRide trotz Start vor Catch-up-Grenze', uploads.length);
    ok(rides.length >= 1, 'Community-Ride-Sync nach endRide', rides.map(h => h.url));

    console.log('== Summary wirft: Upload trotzdem ==');
    hits.length = 0;
    const thrown = await b.ev(`(function(){
      var _rs = renderSummary;
      renderSummary = function(){ throw new Error('sum-boom'); };
      startRide({mode:'free', route:'alp', dur:45});
      R.start=1798404600000-1800000;
      R.cd=0; R.t=180; R.dist=3000;
      for (var i=0;i<50;i++) R.samples.push([160,130,85,28,i*12,100,50]);
      var err=null;
      try { endRide(true); } catch(e) { err=e.message; }
      renderSummary = _rs;
      return {err:err, id: window.lastRide && window.lastRide.id, R:!!R, screen:curScreen};
    })()`);
    await sleep(1200);
    const up2 = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload');
    const sync2 = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides');
    ok(!thrown.err && thrown.id && !thrown.R, 'Summary-Fehler bricht endRide nicht ab', thrown);
    ok(up2.length >= 1, 'Upload trotz Summary-Fehler', up2.length);
    ok(sync2.length >= 1, 'Ride-Sync trotz Summary-Fehler', sync2.length);

    console.log('== Catch-up: 21:50-Grenze + ready/duplicate ==');
    hits.length = 0;
    const elig = await b.ev(`(function(){
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var before=1798404600000-600000; /* 27.12.2026 21:40 Zürich */
      var after=1798404600000; /* 27.12.2026 21:50 Zürich */
      var beforeR={id:'r-before',start:before,date:new Date(before).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      var afterR={id:'r-after',start:after,date:new Date(after).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[afterR,beforeR]);
      save('vt.ride.r-before',{s:samples});
      save('vt.ride.r-after',{s:samples});
      save('vt.stravaq',[]);
      STRAVA.uploads={}; STRAVA.loaded=false;
      return {min:STRAVA_CATCHUP_MIN_START, beforeOk:stravaRideEligible(beforeR), afterOk:stravaRideEligible(afterR)};
    })()`);
    ok(elig && elig.min === 1798404600000 && elig.beforeOk === false && elig.afterOk === true, 'Eligible: vor 21:50 nein, ab 21:50 ja', elig);
    await b.nav(base, 2000);
    await sleep(800);
    const upIds = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload').map(h => { try { return JSON.parse(h.body).clientId; } catch (e) { return '?'; } });
    ok(upIds.indexOf('r-before') < 0, 'Fahrt von heute vor 21:50 nicht nachgeholt', upIds);
    ok(upIds.indexOf('r-after') >= 0, 'Fahrt ab 21:50 nachgeholt', upIds);

    hits.length = 0;
    await b.ev(`(function(){
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var dupStart=1798404600000+600000;
      var dupR={id:'r-dup',start:dupStart,date:new Date(dupStart).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[dupR].concat(load('vt.rides',[])));
      save('vt.ride.r-dup',{s:samples});
      STRAVA.uploads['r-dup']={status:'duplicate',activityId:'act-r-dup'};
      STRAVA.uploads['r-after']={status:'ready',activityId:'act-r-after'};
      save('vt.stravaq',[]);
      stravaCatchUpAndFlush();
      return true;
    })()`);
    await sleep(800);
    const upSkip = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload');
    const skipIds = upSkip.map(h => { try { return JSON.parse(h.body).clientId; } catch (e) { return '?'; } });
    ok(skipIds.indexOf('r-dup') < 0 && skipIds.indexOf('r-after') < 0 && skipIds.indexOf('r-before') < 0, 'ready/duplicate und vor 21:50 nicht erneut', skipIds);

    console.log('== Ohne Community: Toast, kein Upload ==');
    hits.length = 0;
    await b.ev(`(function(){ localStorage.removeItem('vt.com'); STRAVA.noComHint=0; return true })()`);
    await b.nav(base, 1600);
    const noCom = await b.ev(`({toast:(document.getElementById('toast')||{}).textContent||'', com:comOn()})`);
    const up5 = hits.filter(h => h.url === '/api/strava/upload');
    ok(!noCom.com && /Community/i.test(noCom.toast), 'Ohne Anmeldung Toast', noCom);
    ok(up5.length === 0, 'Ohne Anmeldung kein Strava-POST', up5.length);

  } finally {
    try { await b.close(); } catch (e) {}
    web.close();
  }
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
