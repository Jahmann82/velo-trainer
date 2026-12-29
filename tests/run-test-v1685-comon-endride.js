// v0.16.85: comOn true – endRide muss Sync+Strava anstossen; Queue sofort; Flush-Race; Status-Refresh
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8825;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js'), strava = rd('src/js/26-strava.js'), sync = rd('src/js/28-server-sync.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.88')), 'Version ≥0.16.88 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Catch-up-Grenze bleibt 21:50');
  ok(/syncQueueLastRide/.test(sync) && /needFlush/.test(sync), 'Sync: sofortige Queue + needFlush');
  ok(/pagehide/.test(sync) && /syncKickOnHide/.test(sync), 'Sync: pagehide-Flush');
  ok(/pagehide/.test(strava) && /stravaKickOnHide/.test(strava), 'Strava: pagehide-Flush');
  ok(/STRAVA\.directId/.test(strava) && /stravaRideEligible\(lr\)\|\|STRAVA\.directId===lr\.id/.test(strava), 'pagehide enqueued lastRide nur mit Grenze/Direkt');
  ok(/STRAVA\.loaded\s*=\s*false/.test(strava), 'Nach endRide Strava-Status neu laden');

  const hits = [];
  let delayRidesMs = 0;
  const web = http.createServer((q, s) => {
    const u = q.url.split('?')[0];
    if (u.startsWith('/api/')) {
      let b = ''; q.on('data', c => b += c); q.on('end', () => {
        const rec = { method: q.method, url: u, body: b };
        const send = () => {
          hits.push(rec);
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
        };
        if (u === '/api/me/rides' && delayRidesMs) setTimeout(send, delayRidesMs);
        else send();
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
  const b = await launch(9595, { w: 390, h: 844 });
  const base = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1&auto=1';
  const seedCom = `(function(){
    localStorage.clear();
    localStorage.setItem('vt.com', JSON.stringify({url:'http://127.0.0.1:${PORT}', token:'devtok', user:{id:1,name:'Alex'}, sent:{}}));
    return true;
  })()`;

  try {
    console.log('== comOn: endRide POSTet Sync und Strava ==');
    await b.nav(base, 1600);
    await b.ev(seedCom);
    await b.nav(base, 2000);
    hits.length = 0;
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'alp', dur:45});
      R.start=1798404600000-1800000;
      R.cd=0; R.t=180; R.dist=4000;
      for (var i=0;i<50;i++) R.samples.push([160,130,85,28,i*12,100,50]);
      endRide(true);
      var id=window.lastRide&&window.lastRide.id;
      var q=syncQ();
      return {id:id, queued:!!(id&&q.rides[id]), com:comOn(), stravaQ:stravaQueue()};
    })()`);
    ok(ended && ended.com && ended.id && ended.queued, 'Sofort in Sync-Queue (vor 300ms-Flush)', ended);
    ok(ended.stravaQ && ended.stravaQ.indexOf(ended.id) >= 0, 'Sofort in Strava-Queue', ended.stravaQ);
    await sleep(1400);
    const rides = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides' && ended.id && (h.body || '').indexOf(ended.id) >= 0);
    const ups = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload' && ended.id && (h.body || '').indexOf(ended.id) >= 0);
    const st = hits.filter(h => h.url === '/api/strava/status');
    ok(rides.length >= 1, 'POST /api/me/rides trotz Start vor Catch-up-Grenze', rides.length);
    ok(ups.length >= 1, 'POST /api/strava/upload trotz Start vor Catch-up-Grenze', ups.length);
    ok(st.length >= 1, 'Strava-Status nach endRide neu geladen', st.length);

    console.log('== Flush-Race: zweiter Flush während laufendem ==');
    delayRidesMs = 700;
    hits.length = 0;
    await b.ev(`(function(){
      var id='r-race';
      var ride={id:id,start:Date.now(),date:new Date().toISOString(),route:'Alpenpass',mode:'free',wo:'',t:200,dist:3000,avgP:150,tss:20};
      save('vt.rides',[ride].concat(load('vt.rides',[])));
      save('vt.ride.'+id,{s:[[150,120,80,25,0,90,40],[155,122,82,26,12,95,42]]});
      syncEnqueueRide(id);
      syncFlushQueue();
      syncEnqueueRide(id);
      syncFlushQueue();
      return SYNC.flushing;
    })()`);
    await sleep(2000);
    delayRidesMs = 0;
    const race = hits.filter(h => h.method === 'POST' && h.url === '/api/me/rides' && /r-race/.test(h.body || ''));
    ok(race.length >= 1, 'Ride trotz parallelem Flush hochgeladen', race.length);

    console.log('== Stale connected=false wird nach Status-Reload korrigiert ==');
    hits.length = 0;
    await b.ev(`(function(){
      STRAVA.loaded=true; STRAVA.connected=false; STRAVA.autoUpload=true; STRAVA.configured=true;
      return true;
    })()`);
    const stale = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'alp', dur:45});
      R.start=Date.now();
      R.cd=0; R.t=150; R.dist=2500;
      for (var i=0;i<40;i++) R.samples.push([150,120,80,26,i*12,90,40]);
      endRide(true);
      return {id:window.lastRide&&window.lastRide.id};
    })()`);
    await sleep(1500);
    const staleUp = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload' && stale.id && (h.body || '').indexOf(stale.id) >= 0);
    ok(staleUp.length >= 1, 'Upload trotz zuvor stale connected=false', staleUp.length);

    console.log('== Catch-up holt Fahrt vor 21:50 nicht ==');
    hits.length = 0;
    await b.ev(`(function(){
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var before=1798404600000-60000;
      var r={id:'r-manual',start:before,date:new Date(before).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[r]);
      save('vt.ride.r-manual',{s:samples});
      save('vt.stravaq',[]);
      STRAVA.uploads={}; STRAVA.loaded=false;
      stravaCatchUpAndFlush();
      return stravaRideEligible(r);
    })()`);
    await sleep(900);
    const catchIds = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload').map(h => { try { return JSON.parse(h.body).clientId; } catch (e) { return '?'; } });
    ok(catchIds.indexOf('r-manual') < 0, 'Manuelle Fahrt vor 21:50 nicht nachgeholt', catchIds);

    console.log('== pagehide: lastRide vor 21:50 nicht einreihen ==');
    hits.length = 0;
    const hide = await b.ev(`(function(){
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var before=1798404600000-120000;
      var r={id:'r-hide-old',start:before,date:new Date(before).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[r]);
      save('vt.ride.r-hide-old',{s:samples});
      save('vt.stravaq',[]);
      window.lastRide=r;
      STRAVA.directId=null;
      STRAVA.uploads={}; STRAVA.loaded=true; STRAVA.connected=true; STRAVA.autoUpload=true;
      stravaKickOnHide();
      return {q:stravaQueue(), elig:stravaRideEligible(r), direct:STRAVA.directId};
    })()`);
    ok(hide && hide.q.indexOf('r-hide-old') < 0 && !hide.elig, 'pagehide enqueued alte lastRide nicht', hide);
    await sleep(800);
    const hideIds = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload').map(h => { try { return JSON.parse(h.body).clientId; } catch (e) { return '?'; } });
    ok(hideIds.indexOf('r-hide-old') < 0, 'Kein POST für lastRide vor 21:50 nach pagehide', hideIds);

    console.log('== pagehide: Direkt-Upload nach endRide bleibt ==');
    hits.length = 0;
    const direct = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'alp', dur:45});
      R.start=1798404600000-900000; /* vor 21:50, aber Direkt via endRide */
      R.cd=0; R.t=160; R.dist=2800;
      for (var i=0;i<45;i++) R.samples.push([150,120,80,26,i*12,90,40]);
      endRide(true);
      var id=window.lastRide&&window.lastRide.id;
      save('vt.stravaq',[]); /* Queue leeren, pagehide soll via directId wieder einreihen */
      STRAVA.uploads={};
      stravaKickOnHide();
      return {id:id, direct:STRAVA.directId, q:stravaQueue()};
    })()`);
    ok(direct && direct.id && direct.direct === direct.id && direct.q.indexOf(direct.id) >= 0, 'Direkt-markierte Fahrt bleibt nach pagehide in Queue', direct);
    await sleep(1400);
    const directUp = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload' && direct.id && (h.body || '').indexOf(direct.id) >= 0);
    ok(directUp.length >= 1, 'Direkt-Upload nach endRide trotz Start vor 21:50', directUp.length);

  } finally {
    try { await b.close(); } catch (e) {}
    web.close();
  }
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
