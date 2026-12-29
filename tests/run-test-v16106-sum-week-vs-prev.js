// v0.16.106: Zusammenfassung (#sumWeekGoal) vergleicht Trainingszeit mit der Vorwoche
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8846;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const histCss = rd('src/css/08-workout-baukasten.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.106')), 'Version ≥0.16.106 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.106')), 'Startseiten-Version ≥0.16.106', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.106') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.106');
    ok(verGte('0.16.106', '0.16.105') && !verGte('0.16.105', '0.16.106'), 'Numerisch: 0.16.106 > 0.16.105');
    ok(/fmtWeekVsPrev16104/.test(home) && /sw-cmp/.test(home) && /renderSumWeekGoal1697/.test(home), 'Summary nutzt fmtWeekVsPrev16104 + sw-cmp');
    ok(/weekStats\(rides,Date\.now\(\)-7\*86400000\)/.test(home), 'weekStats für Vorwoche (−7 Tage) in Summary');
    ok(/prev\.cnt>0/.test(home) && /sw-cmp/.test(home), 'Summary: Zeile nur bei Vorwochen-Fahrt');
    ok(/#sumWeekGoal \.sw-cmp/.test(css), 'CSS für Summary-Vorwochen-Zeile');
    ok(/fmtWeekVsPrev16104/.test(home) && /hwg-cmp/.test(home), 'Startseiten-Vergleich aus v0.16.104 bleibt');
    ok(/fmtWeekVsPrev16104/.test(hist) && /hw-cmp/.test(hist) && /#histWeekBar \.hw-cmp/.test(histCss), 'Verlauf-Vergleich aus v0.16.105 bleibt');
    ok(/st\.leftMin/.test(home) && /sw-left/.test(home), 'Wochenziel-Rest in Summary bleibt');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home) && /hw-left/.test(hist), 'Startseite/Verlauf leftMin bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/sumSync/.test(srcIdx) && /sumStrava/.test(srcIdx) && /sumWeekGoal/.test(srcIdx), 'sumWeekGoal verdeckt Sync/Strava nicht');
    const block = home.slice(home.indexOf('renderSumWeekGoal1697'), home.indexOf('var _renderSummary1697'));
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Summary-Wochenzeile ohne Invite/Recovery');
    ok(!home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: mehr / weniger / gleich / ohne Vorwoche ==');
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
    const b = await launch(9600, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Diese Woche 80 min, Vorwoche 60 min → 20 min mehr */
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      var rg=weekRange(now), prevStart=rg.start-7*86400000;
      function mk(id,date,t,dist,elev,avgP,tss){
        return {
          id:id, date:date, t:t, dist:dist, elev:elev,
          avgP:avgP, maxP:avgP+50, np:avgP+10, avgHr:120, maxHr:140, avgCad:80, kj:Math.round(t/60), tss:tss,
          avgSpd:30, route:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[avgP,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[
        mk('r-this', new Date(rg.start+2*3600000).toISOString(), 80*60, 20000, 90, 150, 40),
        mk('r-prev', new Date(prevStart+3*3600000).toISOString(), 60*60, 15000, 60, 140, 30)
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);

    const more = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      var r=rides[0];
      window.lastRide=r;
      renderSummary(r,[150,155,160]);
      show('summary');
      renderWeekCard(rides);
      renderHistory();
      var st=weekStats(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      var el=document.getElementById('sumWeekGoal');
      var cmp=el&&el.querySelector('.sw-cmp');
      var left=el&&el.querySelector('.sw-left');
      var homeCmp=document.querySelector('#homeWeekGoal .hwg-cmp');
      var histCmp=document.querySelector('#histWeekBar .hw-cmp');
      var sync=document.getElementById('sumSync');
      var strava=document.getElementById('sumStrava');
      return {
        min:st.min, prevMin:prev.min, prevCnt:prev.cnt,
        cmpTxt:(cmp&&cmp.textContent)||'',
        hasCmp:!!cmp,
        hasLeft:!!left,
        hasTime:/Diese Woche/.test((el&&el.textContent)||''),
        homeCmpTxt:(homeCmp&&homeCmp.textContent)||'',
        histCmpTxt:(histCmp&&histCmp.textContent)||'',
        sameAsHome:!!(cmp&&homeCmp&&cmp.textContent===homeCmp.textContent),
        sameAsHist:!!(cmp&&histCmp&&cmp.textContent===histCmp.textContent),
        fmt:fmtWeekVsPrev16104(80,60),
        syncAlive:!!sync, stravaAlive:!!strava,
        weekBeforeSync:!!(el&&sync&&el.compareDocumentPosition(sync)&Node.DOCUMENT_POSITION_FOLLOWING)
      };
    })()`);
    await sleep(250);
    ok(more && more.prevCnt === 1 && more.min === 80 && more.prevMin === 60, 'weekStats diese/vorige Woche', more);
    ok(more && more.hasCmp && /Gegenüber Vorwoche:\s*20 min mehr/.test(more.cmpTxt),
      'UI Summary: 20 min mehr', more);
    ok(more && more.sameAsHome && more.sameAsHist && more.hasLeft && more.hasTime,
      'Gleicher Text wie Startseite/Verlauf; Rest bleibt', more);
    ok(more && more.fmt === 'Gegenüber Vorwoche: 20 min mehr', 'fmtWeekVsPrev16104 mehr', more);
    ok(more && more.syncAlive && more.stravaAlive && more.weekBeforeSync,
      'Sync/Strava bleiben nach Wochenzeile', more);

    /* Weniger: diese Woche 45, Vorwoche 60 → 15 min weniger */
    const less = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      function mk(id,date,t,dist,elev,avgP,tss){
        return {
          id:id, date:date, t:t, dist:dist, elev:elev,
          avgP:avgP, maxP:avgP+50, np:avgP+10, avgHr:120, maxHr:140, avgCad:80, kj:Math.round(t/60), tss:tss,
          avgSpd:30, route:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[avgP,120,70,25,0,90,45]]
        };
      }
      var rides=[
        mk('r-this2', new Date(rg.start+2*3600000).toISOString(), 45*60, 10000, 40, 130, 20),
        mk('r-prev2', new Date(prevStart+3*3600000).toISOString(), 60*60, 15000, 60, 140, 30)
      ];
      save('vt.rides',rides);
      window.lastRide=rides[0];
      renderSummary(rides[0],[130,135,140]);
      show('summary');
      var el=document.getElementById('sumWeekGoal');
      var cmp=el&&el.querySelector('.sw-cmp');
      return {
        cmpTxt:(cmp&&cmp.textContent)||'',
        fmt:fmtWeekVsPrev16104(45,60),
        left:!!(el&&el.querySelector('.sw-left')),
        syncAlive:document.getElementById('sumSync')!=null,
        stravaAlive:document.getElementById('sumStrava')!=null
      };
    })()`);
    await sleep(200);
    ok(less && /Gegenüber Vorwoche:\s*15 min weniger/.test(less.cmpTxt) && less.fmt === 'Gegenüber Vorwoche: 15 min weniger',
      'UI Summary: 15 min weniger', less);
    ok(less && less.left && less.syncAlive && less.stravaAlive, 'Rest/Sync/Strava bleiben bei weniger', less);

    /* Gleich */
    const same = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      function mk(id,date,t,dist,elev,avgP,tss){
        return {
          id:id, date:date, t:t, dist:dist, elev:elev,
          avgP:avgP, maxP:avgP+50, np:avgP+10, avgHr:120, maxHr:140, avgCad:80, kj:Math.round(t/60), tss:tss,
          avgSpd:30, route:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[avgP,120,70,25,0,90,45]]
        };
      }
      var rides=[
        mk('r-this3', new Date(rg.start+2*3600000).toISOString(), 50*60, 12000, 50, 140, 25),
        mk('r-prev3', new Date(prevStart+3*3600000).toISOString(), 50*60, 12000, 50, 140, 25)
      ];
      save('vt.rides',rides);
      window.lastRide=rides[0];
      renderSummary(rides[0],[140,145,150]);
      show('summary');
      var cmp=document.querySelector('#sumWeekGoal .sw-cmp');
      return {cmpTxt:(cmp&&cmp.textContent)||'', fmt:fmtWeekVsPrev16104(50,50)};
    })()`);
    await sleep(200);
    ok(same && /Gegenüber Vorwoche:\s*gleich/.test(same.cmpTxt) && same.fmt === 'Gegenüber Vorwoche: gleich',
      'UI Summary: gleich', same);

    /* Ohne Vorwochen-Fahrt: Zeile weglassen */
    const none = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now);
      var rides=[{
        id:'r-only', date:new Date(rg.start+2*3600000).toISOString(), t:40*60, dist:9000, elev:30,
        avgP:120, maxP:170, np:130, avgHr:110, maxHr:130, avgCad:75, kj:40, tss:18,
        avgSpd:28, route:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
        samples:[[120,100,60,18,0,70,30]]
      }];
      save('vt.rides',rides);
      window.lastRide=rides[0];
      renderSummary(rides[0],[120,125,130]);
      show('summary');
      var prev=weekStats(rides,Date.now()-7*86400000);
      var el=document.getElementById('sumWeekGoal');
      var cmp=el&&el.querySelector('.sw-cmp');
      var txt=(el&&el.textContent)||'';
      return {
        prevCnt:prev.cnt, hasCmp:!!cmp,
        hasVorwoche:/Vorwoche/.test(txt),
        hasLeft:!!(el&&el.querySelector('.sw-left')),
        hasTime:/Diese Woche/.test(txt),
        syncAlive:document.getElementById('sumSync')!=null,
        stravaAlive:document.getElementById('sumStrava')!=null
      };
    })()`);
    await sleep(200);
    ok(none && none.prevCnt === 0 && !none.hasCmp && !none.hasVorwoche,
      'Ohne Vorwoche: Zeile weglassen', none);
    ok(none && none.hasLeft && none.hasTime && none.syncAlive && none.stravaAlive,
      'Ohne Vorwoche: Rest/Sync/Strava bleiben', none);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        fmt:typeof fmtWeekVsPrev16104==='function',
        week:typeof weekStats==='function',
        sumWeek:typeof renderSumWeekGoal1697==='function',
        homeWeek:typeof renderWeekCard==='function',
        histWeek:typeof renderHistWeek1632==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.fmt && apis.week && apis.sumWeek && apis.histWeek,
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
