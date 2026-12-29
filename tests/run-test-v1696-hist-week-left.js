// v0.16.96: Verlauf-Wochenzeile zeigt Restminuten («noch …») aus weekStats().leftMin
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8836;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const css = rd('src/css/08-workout-baukasten.css');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.96')), 'Version ≥0.16.96 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/weekStats\(rides\)/.test(hist) && /st\.leftMin/.test(hist) && /hw-left/.test(hist), 'histWeekBar nutzt weekStats().leftMin');
    ok(/noch '\+fmtLeft\(st\.leftMin\)/.test(hist) || /noch '\+fmtHMCompact1643\(st\.leftMin\)/.test(hist), 'Verlauf zeigt noch …');
    ok(/#histWeekBar \.hw-left/.test(css), 'CSS für Verlauf-Restminuten');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home), 'Startseite leftMin/hwg-left bleibt');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(!/Einladung|Wiederherstellungscode/.test(hist.match(/renderHistWeek1632[\s\S]*?var _renderHistory1632/)[0] || ''), 'Verlauf-Wochenzeile ohne Invite/Recovery');
    ok(!hist.includes('ß') && !home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Verlauf Rest / erreicht ==');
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
    const b = await launch(9590, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      localStorage.setItem('vt.rides', JSON.stringify([{
        id:'r-hist-week-left', date:new Date(now-3600000).toISOString(), t:60*60, dist:18000, elev:80,
        avgP:150, route:'coast', mode:'free', tss:40,
        samples:[[150,120,70,25,0,90,45]]
      }]));
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('history');true");
    await sleep(350);

    const partial = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      var st=weekStats(rides);
      var bar=document.getElementById('histWeekBar');
      var left=bar&&bar.querySelector('.hw-left');
      var homeLeft=document.querySelector('#homeWeekGoal .hwg-left');
      /* Startseite ebenfalls rendern und Rest vergleichen */
      renderWeekCard(rides);
      homeLeft=document.querySelector('#homeWeekGoal .hwg-left');
      var txt=(bar&&bar.textContent)||'';
      return {
        leftMin:st.leftMin, done:st.done, pct:st.pct, goal:st.goalMin, min:st.min,
        hasLeft:!!left, leftTxt:(left&&left.textContent)||'',
        txt:txt, hasNoch:/noch/.test(txt),
        homeLeftTxt:(homeLeft&&homeLeft.textContent)||'',
        sameLeft:!!(left&&homeLeft&&left.textContent===homeLeft.textContent),
        classDone:bar&&bar.classList.contains('done'),
        classEmpty:bar&&bar.classList.contains('empty')
      };
    })()`);
    ok(partial && !partial.done && partial.leftMin === 120 && partial.hasLeft && /noch 2h/.test(partial.leftTxt) && !partial.classDone,
      'Verlauf Teilfortschritt: noch 2h', partial);
    ok(partial && partial.sameLeft && /noch 2h/.test(partial.homeLeftTxt),
      'Verlauf und Startseite dieselbe Restangabe', partial);
    ok(partial && /TSS/.test(partial.txt) && !partial.classEmpty, 'Fahrzeit/TSS bleiben in der Wochenzeile', partial);

    /* Ziel erreichen */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      rides.push({
        id:'r-hist-week-done', date:new Date(Date.now()-1800000).toISOString(), t:2*60*60, dist:36000, elev:120,
        avgP:160, route:'coast', mode:'free', tss:80,
        samples:[[160,125,72,28,0,95,50]]
      });
      save('vt.rides',rides);
      renderHistory();
      show('history');
      return true;
    })()`);
    await sleep(300);

    const done = await b.ev(`(function(){
      var st=weekStats(load('vt.rides',[]));
      var bar=document.getElementById('histWeekBar');
      var left=bar&&bar.querySelector('.hw-left');
      var txt=(bar&&bar.textContent)||'';
      return {
        leftMin:st.leftMin, done:st.done, pct:st.pct, min:st.min,
        hasLeft:!!left, txt:txt,
        classDone:bar&&bar.classList.contains('done'),
        hasNochLeft:/noch \\d/.test(txt)||/noch \\d+h/.test(txt)||/noch \\d+m/.test(txt)
      };
    })()`);
    ok(done && done.done && done.leftMin === 0 && !done.hasLeft && done.classDone,
      'Erreicht: Stand ohne Rest in Verlauf', done);
    ok(done && done.pct >= 100 && /TSS/.test(done.txt) && !done.hasNochLeft,
      'Erreicht: Zeit/TSS sichtbar, kein «noch …»', done);

    /* Keine Fahrten: voller Rest */
    await b.ev(`(function(){
      S.weekGoalMin=90; saveS();
      save('vt.rides',[]);
      renderHistory();
      show('history');
      return true;
    })()`);
    await sleep(250);
    const empty = await b.ev(`(function(){
      var st=weekStats([]);
      var bar=document.getElementById('histWeekBar');
      var left=bar&&bar.querySelector('.hw-left');
      return {
        leftMin:st.leftMin, done:st.done,
        leftTxt:(left&&left.textContent)||'',
        txt:(bar&&bar.textContent)||'',
        empty:bar&&bar.classList.contains('empty')
      };
    })()`);
    ok(empty && !empty.done && empty.leftMin === 90 && empty.empty && /noch keine Fahrt/.test(empty.txt) && /noch 1h 30m/.test(empty.leftTxt),
      'Ohne Fahrten: noch keine Fahrt + noch 1h 30m', empty);

    /* Bestehendes Verhalten grob */
    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        histWeek:typeof renderHistWeek1632==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.histWeek,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, histWeek bleiben', apis);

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
