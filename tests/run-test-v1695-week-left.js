// v0.16.95: Startseite Wochenziel zeigt Restminuten («noch …»), bis erreicht
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8835;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.95')), 'Version ≥0.16.95 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/leftMin/.test(hud) && /noch '\+fmtHM\(st\.leftMin\)/.test(hud), 'weekStats/leftMin + Badge Rest');
    ok(/hwg-left/.test(home) && /noch '\+fmtHMCompact1643/.test(home), 'homeWeekGoal zeigt noch …');
    ok(/\.hwg-ok,\.hwg-left/.test(home) || /hwg-ok,\.hwg-left/.test(home), 'Chevron-Wrapper nimmt Rest/Erreicht');
    ok(/#homeWeekGoal \.hwg-left/.test(css), 'CSS für Restminuten');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(!/Einladung|Wiederherstellungscode/.test(home.match(/renderWeekCard[\s\S]*?try\{renderWeekCard/)[0] || ''), 'Wochenziel ohne Invite/Recovery');
    ok(!hud.includes('ß') && !home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Rest / erreicht ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9589, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      localStorage.setItem('vt.rides', JSON.stringify([{
        id:'r-week-left', date:new Date(now-3600000).toISOString(), t:60*60, dist:18000, elev:80,
        avgP:150, route:'coast', mode:'free', tss:40,
        samples:[[150,120,70,25,0,90,45]]
      }]));
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('home');true");
    await sleep(300);

    const partial = await b.ev(`(function(){
      var st=weekStats(load('vt.rides',[]));
      var wg=document.getElementById('homeWeekGoal');
      var left=wg&&wg.querySelector('.hwg-left');
      var ok=wg&&wg.querySelector('.hwg-ok');
      var txt=(wg&&wg.textContent)||'';
      return {
        leftMin:st.leftMin, done:st.done, pct:st.pct, goal:st.goalMin, min:st.min,
        hasLeft:!!left, leftTxt:(left&&left.textContent)||'',
        hasOk:!!ok, txt:txt, hasNoch:/noch/.test(txt),
        chev:!!(wg&&wg.querySelector('.hwg-chev'))
      };
    })()`);
    ok(partial && !partial.done && partial.leftMin === 120 && partial.hasLeft && /noch 2h/.test(partial.leftTxt) && !partial.hasOk,
      'Teilfortschritt: noch 2h, kein Erreicht', partial);
    ok(partial && partial.hasNoch && /Wochenziel:/.test(partial.txt) && partial.chev, 'Wochenziel-Text + Chevron bleiben', partial);

    /* Ziel erreichen */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      rides.push({
        id:'r-week-done', date:new Date(Date.now()-1800000).toISOString(), t:2*60*60, dist:36000, elev:120,
        avgP:160, route:'coast', mode:'free', tss:80,
        samples:[[160,125,72,28,0,95,50]]
      });
      save('vt.rides',rides);
      renderWeekCard(rides);
      show('home');
      return true;
    })()`);
    await sleep(250);

    const done = await b.ev(`(function(){
      var st=weekStats(load('vt.rides',[]));
      var wg=document.getElementById('homeWeekGoal');
      var left=wg&&wg.querySelector('.hwg-left');
      var okEl=wg&&wg.querySelector('.hwg-ok');
      var txt=(wg&&wg.textContent)||'';
      return {
        leftMin:st.leftMin, done:st.done, pct:st.pct, min:st.min,
        hasLeft:!!left, hasOk:!!okEl,
        okTxt:(okEl&&okEl.textContent)||'',
        txt:txt, cardDone:document.getElementById('weekCard').classList.contains('done')
      };
    })()`);
    ok(done && done.done && done.leftMin === 0 && done.hasOk && /Wochenziel erreicht/.test(done.okTxt) && !done.hasLeft,
      'Erreicht: Stand zeigen, kein Rest', done);
    ok(done && done.cardDone && done.pct >= 100, 'Karte done + ≥100 %', done);

    /* Keine Fahrten: voller Rest */
    await b.ev(`(function(){
      S.weekGoalMin=90; saveS();
      save('vt.rides',[]);
      renderWeekCard([]);
      show('home');
      return true;
    })()`);
    await sleep(200);
    const empty = await b.ev(`(function(){
      var st=weekStats([]);
      var left=document.querySelector('#homeWeekGoal .hwg-left');
      return {leftMin:st.leftMin, done:st.done, leftTxt:(left&&left.textContent)||''};
    })()`);
    ok(empty && !empty.done && empty.leftMin === 90 && /noch 1h 30m/.test(empty.leftTxt),
      'Ohne Fahrten: noch 1h 30m', empty);

    /* Bestehendes Verhalten grob: Sensoren/Anstrengung/Menü/Zeit-Toggle APIs */
    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up bleiben', apis);

    ok(!b.errors.length, 'Keine JS-Fehler', b.errors.slice(0, 3));
    b.close();
    web.close();
    console.log('Ergebnis: ' + (n - fails) + '/' + n);
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
