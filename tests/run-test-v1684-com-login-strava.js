// v0.16.84: Community-Login-Hinweis ohne Catch-up-Datum; Strava nach Login; SW updateViaCache
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8824;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js'), strava = rd('src/js/26-strava.js'), com = rd('src/js/15-community.js'), pwa = rd('src/js/13-installation-pwa.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.84')), 'Version ≥0.16.84 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Catch-up-Grenze bleibt 21:50 Zürich');
  ok(/function stravaRideHasFit/.test(strava), 'stravaRideHasFit vorhanden');
  ok(/some\(stravaRideHasFit\)/.test(strava), 'Login-Hinweis nutzt HasFit (ohne Datumsgrenze)');
  ok(/stravaCatchUpAndFlush/.test(com) && /comReloadAfterSync/.test(com), 'Nach Login: Strava-Catch-up');
  ok(/updateViaCache\s*:\s*['"]none['"]/.test(pwa) && /reg\.update\(/.test(pwa), 'SW updateViaCache none + sofortiges update');

  const hits = [];
  const web = http.createServer((q, s) => {
    const u = q.url.split('?')[0];
    if (u.startsWith('/api/')) {
      let b = ''; q.on('data', c => b += c); q.on('end', () => {
        hits.push({ method: q.method, url: u, body: b, auth: q.headers.authorization || '' });
        s.writeHead(200, { 'Content-Type': 'application/json' });
        if (u === '/api/join') return s.end(JSON.stringify({ token: 'tok-join', user: { id: 1, name: 'Alex' } }));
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
  const b = await launch(9594, { w: 390, h: 844 });
  const base = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1&auto=1';

  try {
    console.log('== Toast ohne Anmeldung auch vor Catch-up-Grenze ==');
    await b.nav(base, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      var before=1798404600000-3600000;
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var r={id:'r-early',start:before,date:new Date(before).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[r]);
      save('vt.ride.r-early',{s:samples});
      save('vt.com',{url:'http://127.0.0.1:${PORT}'}); /* URL ohne Token → !comOn */
      return true;
    })()`);
    await b.nav(base, 2000);
    const hint = await b.ev(`({toast:(document.getElementById('toast')||{}).textContent||'', com:comOn(), hasFit:stravaRideHasFit(load('vt.rides',[])[0]), elig:stravaRideEligible(load('vt.rides',[])[0])})`);
    ok(hint && !hint.com && hint.hasFit && !hint.elig, 'Vor 21:50: HasFit ja, Eligible nein, !comOn', hint);
    ok(/Community/i.test(hint.toast), 'Toast trotz Fahrt vor Catch-up-Grenze', hint.toast);

    console.log('== Nach Login: Catch-up ab 21:50, nicht davor ==');
    hits.length = 0;
    await b.ev(`(function(){
      var samples=[]; for(var i=0;i<40;i++) samples.push([150,130,85,28,i*12,100,50]);
      var before=1798404600000-600000;
      var after=1798404600000+60000;
      var r0={id:'r-pre',start:before,date:new Date(before).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      var r1={id:'r-post',start:after,date:new Date(after).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:900,dist:8000,avgP:150,tss:20};
      save('vt.rides',[r1,r0]);
      save('vt.ride.r-pre',{s:samples});
      save('vt.ride.r-post',{s:samples});
      save('vt.stravaq',[]);
      localStorage.setItem('vt.com', JSON.stringify({url:'http://127.0.0.1:${PORT}', token:'devtok', user:{id:1,name:'Alex'}, sent:{}}));
      STRAVA.uploads={}; STRAVA.loaded=false; STRAVA.loading=false;
      return true;
    })()`);
    await b.ev(`comReloadAfterSync()`);
    await sleep(1500);
    const upIds = hits.filter(h => h.method === 'POST' && h.url === '/api/strava/upload').map(h => { try { return JSON.parse(h.body).clientId; } catch (e) { return '?'; } });
    const syncHits = hits.filter(h => h.url === '/api/me/sync' || h.url === '/api/me/rides');
    ok(syncHits.length >= 1, 'Nach Login Community-Sync', syncHits.map(h => h.url));
    ok(upIds.indexOf('r-pre') < 0, 'Vor 21:50 nicht nachgeholt', upIds);
    ok(upIds.indexOf('r-post') >= 0, 'Ab 21:50 nach Login nachgeholt', upIds);

    console.log('== endRide ohne comOn: kein Upload, Toast ==');
    hits.length = 0;
    await b.ev(`(function(){ localStorage.removeItem('vt.com'); STRAVA.noComHint=0; return true })()`);
    await b.nav(base, 1600);
    await b.ev(`(function(){
      localStorage.setItem('vt.com', JSON.stringify({url:'http://127.0.0.1:${PORT}'}));
      return true;
    })()`);
    await b.nav(base, 1600);
    hits.length = 0;
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'alp', dur:45});
      R.start=1798404600000+120000;
      R.cd=0; R.t=120; R.dist=2000;
      for (var i=0;i<40;i++) R.samples.push([150,130,85,28,i*12,100,50]);
      endRide(true);
      return {id:window.lastRide&&window.lastRide.id, toast:(document.getElementById('toast')||{}).textContent||'', com:comOn()};
    })()`);
    await sleep(800);
    const upEnd = hits.filter(h => h.url === '/api/strava/upload');
    ok(ended && !ended.com && /Community/i.test(ended.toast), 'endRide ohne Token: Toast', ended);
    ok(upEnd.length === 0, 'Kein Upload ohne Anmeldung', upEnd.length);

  } finally {
    try { await b.close(); } catch (e) {}
    web.close();
  }
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
