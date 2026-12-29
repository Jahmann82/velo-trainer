// v0.16.97: Zusammenfassung zeigt Wochenziel-Rest («noch …») aus weekStats().leftMin
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8837;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.97')), 'Version ≥0.16.97 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/sumWeekGoal/.test(srcIdx) && /renderSumWeekGoal1697/.test(home) && /st\.leftMin/.test(home), 'sumWeekGoal + leftMin in Summary');
    ok(/noch '\+fmt\(st\.leftMin\)/.test(home) || /noch '\+fmtHMCompact1643\(st\.leftMin\)/.test(home), 'Summary zeigt noch … aus leftMin');
    ok(/Wochenziel erreicht/.test(home) && /sumWeekGoal/.test(home), 'Erreicht-Text in Summary-Wochenzeile');
    ok(/#sumWeekGoal/.test(css) && /\.sw-left/.test(css), 'CSS für Summary-Wochenziel');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home) && /hw-left/.test(hist), 'Startseite/Verlauf leftMin bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/sumSync/.test(srcIdx) && /sumStrava/.test(srcIdx) && /sumWeekGoal/.test(srcIdx), 'sumWeekGoal verdeckt Sync/Strava nicht');
    ok(!/Einladung|Wiederherstellungscode/.test(home.match(/renderSumWeekGoal1697[\s\S]*?var _renderSummary1697/)[0] || ''), 'Summary-Wochenziel ohne Invite/Recovery');
    ok(!home.includes('ß') && !hud.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Summary Rest / erreicht ==');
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
    const b = await launch(9591, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      localStorage.setItem('vt.rides', JSON.stringify([{
        id:'r-sum-week-left', date:new Date(now-3600000).toISOString(), t:60*60, dist:18000, elev:80,
        avgP:150, maxP:200, np:160, avgHr:120, maxHr:140, avgCad:80, kj:50, tss:40,
        avgSpd:30, route:'Küste', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
        samples:[[150,120,70,25,0,90,45]]
      }]));
      return true;
    })()`);
    await b.nav(U, 1800);

    const partial = await b.ev(`(function(){
      try{
        var rides=load('vt.rides',[]);
        var r=rides[0];
        window.lastRide=r;
        renderSummary(r,[150,155,160]);
        show('summary');
        var st=weekStats(rides);
        var el=document.getElementById('sumWeekGoal');
        var left=el&&el.querySelector('.sw-left');
        var okEl=el&&el.querySelector('.sw-ok');
        var sync=document.getElementById('sumSync');
        var strava=document.getElementById('sumStrava');
        renderWeekCard(rides);
        var homeLeft=document.querySelector('#homeWeekGoal .hwg-left');
        return {
          leftMin:st.leftMin, done:st.done, pct:st.pct, goal:st.goalMin, min:st.min,
          hasEl:!!el, shown:el&&el.classList.contains('show'),
          hasLeft:!!left, leftTxt:(left&&left.textContent)||'',
          hasOk:!!okEl, txt:(el&&el.textContent)||'',
          hasNoch:/noch/.test((el&&el.textContent)||''),
          hasTime:/Diese Woche/.test((el&&el.textContent)||''),
          homeLeftTxt:(homeLeft&&homeLeft.textContent)||'',
          sameLeft:!!(left&&homeLeft&&left.textContent===homeLeft.textContent),
          syncExists:!!sync, stravaExists:!!strava,
          weekBeforeSync:!!(el&&sync&&el.compareDocumentPosition(sync)&Node.DOCUMENT_POSITION_FOLLOWING)
        };
      }catch(e){return {err:String(e&&e.message||e)}}
    })()`);
    await sleep(250);
    ok(partial && !partial.done && partial.leftMin === 120 && partial.hasLeft && /noch 2h/.test(partial.leftTxt) && !partial.hasOk,
      'Summary Teilfortschritt: noch 2h, kein Erreicht', partial);
    ok(partial && partial.sameLeft && /noch 2h/.test(partial.homeLeftTxt),
      'Summary und Startseite dieselbe Restangabe', partial);
    ok(partial && partial.hasTime && partial.shown && partial.syncExists && partial.stravaExists && partial.weekBeforeSync,
      'Zeile sichtbar, Sync/Strava bleiben danach', partial);

    /* Ziel erreichen */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      rides.push({
        id:'r-sum-week-done', date:new Date(Date.now()-1800000).toISOString(), t:2*60*60, dist:36000, elev:120,
        avgP:160, maxP:220, np:170, avgHr:125, maxHr:150, avgCad:85, kj:100, tss:80,
        avgSpd:30, route:'Küste', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
        samples:[[160,125,72,28,0,95,50]]
      });
      save('vt.rides',rides);
      var r=rides[0];
      window.lastRide=r;
      renderSummary(r,[160,165,170]);
      show('summary');
      return true;
    })()`);
    await sleep(250);

    const done = await b.ev(`(function(){
      var st=weekStats(load('vt.rides',[]));
      var el=document.getElementById('sumWeekGoal');
      var left=el&&el.querySelector('.sw-left');
      var okEl=el&&el.querySelector('.sw-ok');
      var txt=(el&&el.textContent)||'';
      return {
        leftMin:st.leftMin, done:st.done, pct:st.pct, min:st.min,
        hasLeft:!!left, hasOk:!!okEl,
        okTxt:(okEl&&okEl.textContent)||'',
        txt:txt, classDone:el&&el.classList.contains('done'),
        hasNochLeft:/noch \\d/.test(txt)||/noch \\d+h/.test(txt)||/noch \\d+m/.test(txt),
        syncAlive:document.getElementById('sumSync')!=null,
        stravaAlive:document.getElementById('sumStrava')!=null
      };
    })()`);
    ok(done && done.done && done.leftMin === 0 && done.hasOk && /Wochenziel erreicht/.test(done.okTxt) && !done.hasLeft,
      'Erreicht: ✓ Wochenziel erreicht, kein Rest', done);
    ok(done && done.classDone && !done.hasNochLeft && done.syncAlive && done.stravaAlive,
      'Erreicht: Sync/Strava bleiben, kein «noch …»', done);

    /* Ohne Fahrten-Kontext: leere Woche nach Clear – Summary mit 0 min + voller Rest */
    await b.ev(`(function(){
      S.weekGoalMin=90; saveS();
      save('vt.rides',[]);
      var r={id:'r-empty-week', date:new Date().toISOString(), t:0, dist:0, elev:0,
        avgP:0, maxP:0, np:0, avgHr:0, maxHr:0, avgCad:0, kj:0, tss:0,
        avgSpd:0, route:'Küste', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1};
      window.lastRide=r;
      renderSummary(r,[1]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const empty = await b.ev(`(function(){
      var st=weekStats(load('vt.rides',[]));
      var el=document.getElementById('sumWeekGoal');
      var left=el&&el.querySelector('.sw-left');
      return {
        leftMin:st.leftMin, done:st.done, min:st.min,
        leftTxt:(left&&left.textContent)||'',
        txt:(el&&el.textContent)||'',
        shown:el&&el.classList.contains('show')
      };
    })()`);
    ok(empty && !empty.done && empty.leftMin === 90 && empty.shown && /noch 1h 30m/.test(empty.leftTxt),
      'Ohne Fahrten: noch 1h 30m in Summary', empty);

    /* Bestehendes Verhalten grob */
    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        sumWeek:typeof renderSumWeekGoal1697==='function',
        homeLeft:!!document.querySelector('#homeWeekGoal')||typeof renderWeekCard==='function',
        histWeek:typeof renderHistWeek1632==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.sumWeek && apis.histWeek,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, sumWeek bleiben', apis);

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
