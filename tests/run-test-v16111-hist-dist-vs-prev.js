// v0.16.111: Verlauf-Wochenzeile (#histWeekBar) vergleicht Distanz mit der Vorwoche
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8851;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const such = rd('src/js/25-verlauf-suche.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const css = rd('src/css/08-workout-baukasten.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.111')), 'Version ≥0.16.111 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.111')), 'Startseiten-Version ≥0.16.111', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.111') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.111');
    ok(verGte('0.16.111', '0.16.110') && !verGte('0.16.110', '0.16.111'), 'Numerisch: 0.16.111 > 0.16.110');
    ok(/fmtWeekDistVsPrev16110/.test(hist) && /hw-cmp-dist/.test(hist), 'Verlauf nutzt fmtWeekDistVsPrev16110 + hw-cmp-dist');
    ok(/Distanz gegenüber Vorwoche:/.test(home) && /km mehr/.test(home) && /km weniger/.test(home) && /Distanz gegenüber Vorwoche: gleich/.test(home), 'Texte mehr/weniger/gleich');
    ok(/toFixed\(1\)/.test(home.slice(home.indexOf('fmtWeekDistVsPrev16110'), home.indexOf('var _renderWeekCard1643'))), 'Eine Nachkommastelle (toFixed(1))');
    ok(/weekStats\(rides,Date\.now\(\)-7\*86400000\)/.test(hist), 'weekStats für Vorwoche (−7 Tage) im Verlauf');
    ok(/st\.distKm/.test(hist) && /prev\.distKm/.test(hist), 'Distanz aus weekStats.distKm im Verlauf');
    ok(/prev\.cnt>0/.test(hist), 'Verlauf: Zeile nur bei Vorwochen-Fahrt');
    ok(/fmtWeekVsPrev16104/.test(hist) && /hw-cmp/.test(hist), 'Minuten-Vergleich im Verlauf bleibt');
    ok(/#histWeekBar \.hw-cmp/.test(css) && /hw-cmp-dist/.test(css), 'CSS für Verlauf-Vergleich inkl. Distanz-Kommentar');
    ok(/fmtWeekDistVsPrev16110/.test(home) && /hwg-cmp-dist/.test(home), 'Startseiten-Distanzvergleich aus v0.16.110 bleibt');
    ok(/st\.leftMin/.test(hist) && /hw-left/.test(hist), 'Wochenziel-Rest in Verlauf bleibt');
    ok(/renderHistLastAgo16109/.test(hist) && /histLastAgo/.test(hist), 'Letzte Fahrt im Verlauf bleibt');
    ok(/renderHistWeek1632\(allReal\)/.test(such), 'Verlaufssuche: Wochenzeile nutzt allReal');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home), 'Startseite leftMin/hwg-left bleibt');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = hist.slice(hist.indexOf('renderHistWeek1632'), hist.indexOf('var _renderHistory1632'));
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Verlauf-Wochenzeile ohne Invite/Recovery');
    ok(!hist.includes('ß') && !home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: mehr / weniger / gleich / Rundung / ohne Vorwoche / Suche ==');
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
    const b = await launch(9605, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Diese Woche 20.0 km, Vorwoche 15.0 km → 5.0 km mehr; Minuten bleiben */
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      var rg=weekRange(now), prevStart=rg.start-7*86400000;
      save('vt.rides',[
        {
          id:'r-this', date:new Date(rg.start+2*3600000).toISOString(), t:80*60, dist:20000, elev:90,
          avgP:150, route:'coast', mode:'free', tss:40,
          samples:[[150,120,70,25,0,90,45]]
        },
        {
          id:'r-prev', date:new Date(prevStart+3*3600000).toISOString(), t:60*60, dist:15000, elev:60,
          avgP:140, route:'coast', mode:'free', tss:30,
          samples:[[140,115,68,22,0,85,40]]
        }
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('history');true");
    await sleep(350);

    const more = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      renderHistory();
      var st=weekStats(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      var bar=document.getElementById('histWeekBar');
      var cmpMin=bar&&bar.querySelector('.hw-cmp:not(.hw-cmp-dist)');
      var cmpDist=bar&&bar.querySelector('.hw-cmp-dist');
      var left=bar&&bar.querySelector('.hw-left');
      var ago=document.getElementById('histLastAgo');
      var list=document.getElementById('histList');
      var txt=(bar&&bar.textContent)||'';
      return {
        distKm:st.distKm, prevDist:prev.distKm, prevCnt:prev.cnt,
        minTxt:(cmpMin&&cmpMin.textContent)||'',
        distTxt:(cmpDist&&cmpDist.textContent)||'',
        hasMin:!!cmpMin, hasDist:!!cmpDist,
        hasLeft:!!left, hasTss:/TSS/.test(txt),
        agoAlive:!!ago && !!(ago.textContent||''),
        listAlive:!!list,
        fmt:fmtWeekDistVsPrev16110(20,15),
        fmtMin:fmtWeekVsPrev16104(80,60)
      };
    })()`);
    ok(more && more.prevCnt === 1 && Math.abs(more.distKm - 20) < 1e-9 && Math.abs(more.prevDist - 15) < 1e-9,
      'weekStats Distanz diese/vorige Woche', more);
    ok(more && more.hasDist && /Distanz gegenüber Vorwoche:\s*5\.0 km mehr/.test(more.distTxt),
      'UI Verlauf: 5.0 km mehr', more);
    ok(more && more.hasMin && /Gegenüber Vorwoche:\s*20 min mehr/.test(more.minTxt),
      'Minuten-Vergleich bleibt (20 min mehr)', more);
    ok(more && more.hasTss && more.hasLeft && more.agoAlive && more.listAlive,
      'TSS/Rest/Letzte Fahrt/Fahrtenliste bleiben', more);
    ok(more && more.fmt === 'Distanz gegenüber Vorwoche: 5.0 km mehr', 'fmtWeekDistVsPrev16110 mehr', more);
    ok(more && more.fmtMin === 'Gegenüber Vorwoche: 20 min mehr', 'fmtWeekVsPrev16104 bleibt', more);

    /* Weniger: diese Woche 10.0, Vorwoche 15.0 → 5.0 km weniger */
    const less = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this2', date:new Date(rg.start+2*3600000).toISOString(), t:45*60, dist:10000, elev:40, avgP:130, route:'coast', mode:'free', tss:20},
        {id:'r-prev2', date:new Date(prevStart+3*3600000).toISOString(), t:60*60, dist:15000, elev:60, avgP:140, route:'coast', mode:'free', tss:30}
      ];
      save('vt.rides',rides);
      renderHistory();
      show('history');
      var bar=document.getElementById('histWeekBar');
      var cmpDist=bar&&bar.querySelector('.hw-cmp-dist');
      var cmpMin=bar&&bar.querySelector('.hw-cmp:not(.hw-cmp-dist)');
      return {
        distTxt:(cmpDist&&cmpDist.textContent)||'',
        minTxt:(cmpMin&&cmpMin.textContent)||'',
        fmt:fmtWeekDistVsPrev16110(10,15),
        left:!!(bar&&bar.querySelector('.hw-left')),
        hasTss:/TSS/.test((bar&&bar.textContent)||''),
        agoAlive:!!document.getElementById('histLastAgo')
      };
    })()`);
    await sleep(200);
    ok(less && /Distanz gegenüber Vorwoche:\s*5\.0 km weniger/.test(less.distTxt) && less.fmt === 'Distanz gegenüber Vorwoche: 5.0 km weniger',
      'UI Verlauf: 5.0 km weniger', less);
    ok(less && /Gegenüber Vorwoche:\s*15 min weniger/.test(less.minTxt) && less.left && less.hasTss && less.agoAlive,
      'Minuten/Rest/TSS/Letzte Fahrt bleiben bei weniger', less);

    /* Gleich (gleiche Distanz) */
    const same = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this3', date:new Date(rg.start+2*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25},
        {id:'r-prev3', date:new Date(prevStart+3*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25}
      ];
      save('vt.rides',rides);
      renderHistory();
      show('history');
      var cmpDist=document.querySelector('#histWeekBar .hw-cmp-dist');
      return {distTxt:(cmpDist&&cmpDist.textContent)||'', fmt:fmtWeekDistVsPrev16110(12,12)};
    })()`);
    await sleep(200);
    ok(same && /Distanz gegenüber Vorwoche:\s*gleich/.test(same.distTxt) && same.fmt === 'Distanz gegenüber Vorwoche: gleich',
      'UI Verlauf: Distanz gleich', same);

    /* Rundung: 20.04 vs 20.0 → gleich; 20.06 vs 20.0 → 0.1 km mehr */
    const round = await b.ev(`(function(){
      return {
        eq:fmtWeekDistVsPrev16110(20.04,20.0),
        more:fmtWeekDistVsPrev16110(20.06,20.0),
        less:fmtWeekDistVsPrev16110(19.94,20.0)
      };
    })()`);
    ok(round && round.eq === 'Distanz gegenüber Vorwoche: gleich', 'Rundung: 20.04 vs 20.0 → gleich', round);
    ok(round && round.more === 'Distanz gegenüber Vorwoche: 0.1 km mehr', 'Rundung: 20.06 vs 20.0 → 0.1 km mehr', round);
    ok(round && round.less === 'Distanz gegenüber Vorwoche: 0.1 km weniger', 'Rundung: 19.94 vs 20.0 → 0.1 km weniger', round);

    /* Ohne Vorwochen-Fahrt: Distanz- und Minutenzeile weglassen */
    const none = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now);
      var rides=[
        {id:'r-only', date:new Date(rg.start+2*3600000).toISOString(), t:40*60, dist:9000, elev:30, avgP:120, route:'coast', mode:'free', tss:18}
      ];
      save('vt.rides',rides);
      renderHistory();
      show('history');
      var prev=weekStats(rides,Date.now()-7*86400000);
      var bar=document.getElementById('histWeekBar');
      var cmp=bar&&bar.querySelector('.hw-cmp');
      var cmpDist=bar&&bar.querySelector('.hw-cmp-dist');
      var txt=(bar&&bar.textContent)||'';
      return {
        prevCnt:prev.cnt, hasCmp:!!cmp, hasDist:!!cmpDist,
        hasVorwoche:/Vorwoche/.test(txt),
        hasLeft:!!(bar&&bar.querySelector('.hw-left')),
        hasTss:/TSS/.test(txt),
        agoAlive:!!document.getElementById('histLastAgo')
      };
    })()`);
    await sleep(200);
    ok(none && none.prevCnt === 0 && !none.hasCmp && !none.hasDist && !none.hasVorwoche,
      'Ohne Vorwoche: Distanz- und Minutenzeile weglassen', none);
    ok(none && none.hasLeft && none.hasTss && none.agoAlive, 'Ohne Vorwoche: Rest/TSS/Letzte Fahrt bleiben', none);

    /* Verlaufssuche filtert Liste, Vergleich bleibt auf allen Fahrten (allReal) */
    const filtered = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      function mk(id,date,t,dist,route,mode){
        return {
          id:id, date:date, t:t*60, dist:dist, elev:40, avgP:140, route:route, mode:mode||'free', tss:20,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      var rides=[
        mk('r-a', new Date(rg.start+2*3600000).toISOString(), 80, 20000, 'coast', 'free'),
        mk('r-b', new Date(rg.start+26*3600000).toISOString(), 30, 8000, 'alpine', 'free'),
        mk('r-c', new Date(prevStart+3*3600000).toISOString(), 60, 15000, 'coast', 'free'),
        mk('r-d', new Date(prevStart+30*3600000).toISOString(), 25, 5000, 'valley', 'free'),
        mk('r-e', new Date(prevStart+50*3600000).toISOString(), 20, 4000, 'forest', 'free')
      ];
      save('vt.rides',rides);
      HS1645='alpine';
      renderHistory();
      show('history');
      var bar=document.getElementById('histWeekBar');
      var cmpDist=bar&&bar.querySelector('.hw-cmp-dist');
      var cmpMin=bar&&bar.querySelector('.hw-cmp:not(.hw-cmp-dist)');
      var list=document.getElementById('histList');
      var listTxt=(list&&list.textContent)||'';
      var st=weekStats(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      return {
        distTxt:(cmpDist&&cmpDist.textContent)||'',
        minTxt:(cmpMin&&cmpMin.textContent)||'',
        distKm:st.distKm, prevDist:prev.distKm, prevCnt:prev.cnt,
        listHasAlpine:/alpine/i.test(listTxt),
        listHasCoast:/coast/i.test(listTxt),
        searchVal:(document.getElementById('histSearch')||{}).value||'',
        fmt:fmtWeekDistVsPrev16110(st.distKm,prev.distKm)
      };
    })()`);
    await sleep(250);
    ok(filtered && filtered.prevCnt === 3 && Math.abs(filtered.distKm - 28) < 1e-9 && Math.abs(filtered.prevDist - 24) < 1e-9,
      'Suche: weekStats weiterhin über alle Fahrten', filtered);
    ok(filtered && /Distanz gegenüber Vorwoche:\s*4\.0 km mehr/.test(filtered.distTxt),
      'Suche: Distanzvergleich bleibt auf allReal', filtered);
    ok(filtered && /Gegenüber Vorwoche:\s*5 min mehr/.test(filtered.minTxt),
      'Suche: Minutenvergleich bleibt auf allReal', filtered);
    ok(filtered && filtered.listHasAlpine && !filtered.listHasCoast && filtered.searchVal === 'alpine',
      'Suche filtert nur die Fahrtenliste', filtered);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        fmtMin:typeof fmtWeekVsPrev16104==='function',
        fmtDist:typeof fmtWeekDistVsPrev16110==='function',
        week:typeof weekStats==='function',
        histWeek:typeof renderHistWeek1632==='function',
        histAgo:typeof renderHistLastAgo16109==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.fmtMin && apis.fmtDist && apis.week && apis.histWeek && apis.histAgo,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Helper bleiben', apis);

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
