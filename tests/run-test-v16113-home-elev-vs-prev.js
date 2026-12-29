// v0.16.113: Startseiten-Wochenkarte zeigt Höhenmeter und vergleicht mit der Vorwoche
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8853;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.113')), 'Version ≥0.16.113 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.113')), 'Startseiten-Version ≥0.16.113', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.113') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.113');
    ok(verGte('0.16.113', '0.16.112') && !verGte('0.16.112', '0.16.113'), 'Numerisch: 0.16.113 > 0.16.112');
    ok(verGte('0.16.113', '0.16.100') && verGte('0.16.100', '0.16.99'), 'Numerisch: 0.16.113 > 0.16.100 > 0.16.99');
    ok(/fmtWeekElevVsPrev16113/.test(home) && /hwg-elev/.test(home) && /hwg-cmp-elev/.test(home), 'Höhenmeter-Helfer + Markup');
    ok(/Höhenmeter diese Woche:/.test(home) && /Höhenmeter gegenüber Vorwoche:/.test(home) && /Hm mehr/.test(home) && /Hm weniger/.test(home) && /Höhenmeter gegenüber Vorwoche: gleich/.test(home), 'Texte diese Woche / mehr / weniger / gleich');
    ok(/Math\.round/.test(home.slice(home.indexOf('fmtWeekElevVsPrev16113'), home.indexOf('var _renderWeekCard1643'))), 'Ganze Hm (Math.round)');
    ok(/weekStats\(all,Date\.now\(\)-7\*86400000\)/.test(home) || /weekStats\([^,]+,Date\.now\(\)-7\*86400000\)/.test(home), 'weekStats für Vorwoche (−7 Tage)');
    ok(/st\.elev/.test(home) && /prev\.elev/.test(home) && /elev:Math\.round\(elev\)/.test(hud.replace(/\s+/g, '')), 'elev aus weekStats');
    ok(/st\.cnt>0/.test(home) && /prev\.cnt>0/.test(home), 'Diese-Woche-Zeile bei Fahrt; Vergleich bei Vorwochen-Fahrt');
    ok(/fmtWeekVsPrev16104/.test(home) && /hwg-cmp/.test(home) && /fmtWeekDistVsPrev16110/.test(home) && /hwg-cmp-dist/.test(home), 'Minuten- und Distanz-Vergleich bleiben');
    ok(/#homeWeekGoal \.hwg-elev/.test(css) && /#homeWeekGoal \.hwg-cmp-elev/.test(css), 'CSS für Höhenmeter-Zeilen');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home) && /Wochenziel:/.test(home), 'Wochenziel/Rest bleiben');
    ok(/homeLastAgo/.test(home) && /fmtLastRideAgo16107/.test(home), 'Letzte Fahrt bleibt');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/homeSync/.test(srcIdx) && /weekCard/.test(srcIdx), 'Wochenkarte und Sync-Hinweis bleiben getrennt');
    const block = home.slice(home.indexOf('fmtWeekElevVsPrev16113'), home.indexOf('try{renderWeekCard') + 40);
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Höhenmeter-Vergleich ohne Invite/Recovery');
    ok(!home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: mehr / weniger / gleich / Rundung / ohne Vorwoche / leer ==');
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
    const b = await launch(9607, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Diese Woche 90 Hm, Vorwoche 60 Hm → 30 Hm mehr; Minuten/Distanz bleiben */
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
    await b.ev("show('home');true");
    await sleep(300);

    const more = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      renderWeekCard(rides);
      var st=weekStats(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      var cmpMin=document.querySelector('#homeWeekGoal .hwg-cmp:not(.hwg-cmp-dist):not(.hwg-cmp-elev)');
      var cmpDist=document.querySelector('#homeWeekGoal .hwg-cmp-dist');
      var elev=document.querySelector('#homeWeekGoal .hwg-elev');
      var cmpElev=document.querySelector('#homeWeekGoal .hwg-cmp-elev');
      var left=document.querySelector('#homeWeekGoal .hwg-left');
      var txt=(document.getElementById('homeWeekGoal')||{}).textContent||'';
      var ago=document.getElementById('homeLastAgo');
      var sync=document.getElementById('homeSync');
      var ridesEl=document.getElementById('homeRides');
      var chev=document.querySelector('#homeWeekGoal .hwg-chev');
      return {
        elev:st.elev, prevElev:prev.elev, prevCnt:prev.cnt, cnt:st.cnt,
        minTxt:(cmpMin&&cmpMin.textContent)||'',
        distTxt:(cmpDist&&cmpDist.textContent)||'',
        elevTxt:(elev&&elev.textContent)||'',
        cmpElevTxt:(cmpElev&&cmpElev.textContent)||'',
        hasMin:!!cmpMin, hasDist:!!cmpDist, hasElev:!!elev, hasCmpElev:!!cmpElev,
        hasLeft:!!left,
        hasGoal:/Wochenziel:/.test(txt),
        fmt:fmtWeekElevVsPrev16113(90,60),
        fmtMin:fmtWeekVsPrev16104(80,60),
        fmtDist:fmtWeekDistVsPrev16110(20,15),
        syncAlive:!!sync,
        agoAlive:!!ago,
        ridesAlive:!!ridesEl,
        chevAlive:!!chev,
        role:(document.getElementById('homeWeekGoal')||{}).getAttribute('role')
      };
    })()`);
    ok(more && more.cnt === 1 && more.prevCnt === 1 && more.elev === 90 && more.prevElev === 60,
      'weekStats elev diese/vorige Woche', more);
    ok(more && more.hasElev && /Höhenmeter diese Woche:\s*90 Hm/.test(more.elevTxt),
      'UI: Höhenmeter diese Woche 90 Hm', more);
    ok(more && more.hasCmpElev && /Höhenmeter gegenüber Vorwoche:\s*30 Hm mehr/.test(more.cmpElevTxt),
      'UI: 30 Hm mehr', more);
    ok(more && more.hasMin && /Gegenüber Vorwoche:\s*20 min mehr/.test(more.minTxt),
      'Minuten-Vergleich bleibt (20 min mehr)', more);
    ok(more && more.hasDist && /Distanz gegenüber Vorwoche:\s*5\.0 km mehr/.test(more.distTxt),
      'Distanz-Vergleich bleibt (5.0 km mehr)', more);
    ok(more && more.hasGoal && more.hasLeft && more.syncAlive && more.agoAlive && more.ridesAlive,
      'Wochenziel/Rest/Sync/Letzte Fahrt/Fahrtenliste bleiben', more);
    ok(more && more.chevAlive && more.role === 'button', 'Klickbare Wochenkarte/Chevron bleiben', more);
    ok(more && more.fmt === 'Höhenmeter gegenüber Vorwoche: 30 Hm mehr', 'fmtWeekElevVsPrev16113 mehr', more);
    ok(more && more.fmtMin === 'Gegenüber Vorwoche: 20 min mehr' && more.fmtDist === 'Distanz gegenüber Vorwoche: 5.0 km mehr',
      'fmt Minuten/Distanz bleiben', more);

    /* Weniger: diese Woche 40, Vorwoche 60 → 20 Hm weniger */
    const less = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this2', date:new Date(rg.start+2*3600000).toISOString(), t:45*60, dist:10000, elev:40, avgP:130, route:'coast', mode:'free', tss:20},
        {id:'r-prev2', date:new Date(prevStart+3*3600000).toISOString(), t:60*60, dist:15000, elev:60, avgP:140, route:'coast', mode:'free', tss:30}
      ];
      save('vt.rides',rides);
      renderWeekCard(rides);
      var elev=document.querySelector('#homeWeekGoal .hwg-elev');
      var cmpElev=document.querySelector('#homeWeekGoal .hwg-cmp-elev');
      var cmpMin=document.querySelector('#homeWeekGoal .hwg-cmp:not(.hwg-cmp-dist):not(.hwg-cmp-elev)');
      var cmpDist=document.querySelector('#homeWeekGoal .hwg-cmp-dist');
      return {
        elevTxt:(elev&&elev.textContent)||'',
        cmpElevTxt:(cmpElev&&cmpElev.textContent)||'',
        minTxt:(cmpMin&&cmpMin.textContent)||'',
        distTxt:(cmpDist&&cmpDist.textContent)||'',
        fmt:fmtWeekElevVsPrev16113(40,60),
        left:!!document.querySelector('#homeWeekGoal .hwg-left'),
        goal:/Wochenziel:/.test((document.getElementById('homeWeekGoal')||{}).textContent||'')
      };
    })()`);
    await sleep(200);
    ok(less && /Höhenmeter diese Woche:\s*40 Hm/.test(less.elevTxt) && /Höhenmeter gegenüber Vorwoche:\s*20 Hm weniger/.test(less.cmpElevTxt)
      && less.fmt === 'Höhenmeter gegenüber Vorwoche: 20 Hm weniger',
      'UI: 20 Hm weniger', less);
    ok(less && /Gegenüber Vorwoche:\s*15 min weniger/.test(less.minTxt) && /Distanz gegenüber Vorwoche:\s*5\.0 km weniger/.test(less.distTxt)
      && less.left && less.goal,
      'Minuten/Distanz/Rest/Wochenziel bleiben bei weniger', less);

    /* Gleich (gleiche Hm) */
    const same = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this3', date:new Date(rg.start+2*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25},
        {id:'r-prev3', date:new Date(prevStart+3*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25}
      ];
      save('vt.rides',rides);
      renderWeekCard(rides);
      var elev=document.querySelector('#homeWeekGoal .hwg-elev');
      var cmpElev=document.querySelector('#homeWeekGoal .hwg-cmp-elev');
      return {
        elevTxt:(elev&&elev.textContent)||'',
        cmpElevTxt:(cmpElev&&cmpElev.textContent)||'',
        fmt:fmtWeekElevVsPrev16113(50,50)
      };
    })()`);
    await sleep(200);
    ok(same && /Höhenmeter diese Woche:\s*50 Hm/.test(same.elevTxt)
      && /Höhenmeter gegenüber Vorwoche:\s*gleich/.test(same.cmpElevTxt)
      && same.fmt === 'Höhenmeter gegenüber Vorwoche: gleich',
      'UI: Höhenmeter gleich', same);

    /* Rundung: 90.4 vs 90 → gleich; 90.6 vs 90 → 1 Hm mehr */
    const round = await b.ev(`(function(){
      return {
        eq:fmtWeekElevVsPrev16113(90.4,90),
        more:fmtWeekElevVsPrev16113(90.6,90),
        less:fmtWeekElevVsPrev16113(89.4,90)
      };
    })()`);
    ok(round && round.eq === 'Höhenmeter gegenüber Vorwoche: gleich', 'Rundung: 90.4 vs 90 → gleich', round);
    ok(round && round.more === 'Höhenmeter gegenüber Vorwoche: 1 Hm mehr', 'Rundung: 90.6 vs 90 → 1 Hm mehr', round);
    ok(round && round.less === 'Höhenmeter gegenüber Vorwoche: 1 Hm weniger', 'Rundung: 89.4 vs 90 → 1 Hm weniger', round);

    /* Ohne Vorwochen-Fahrt: Vergleich weglassen, diese Woche zeigen */
    const none = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now);
      var rides=[
        {id:'r-only', date:new Date(rg.start+2*3600000).toISOString(), t:40*60, dist:9000, elev:30, avgP:120, route:'coast', mode:'free', tss:18}
      ];
      save('vt.rides',rides);
      renderWeekCard(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      var elev=document.querySelector('#homeWeekGoal .hwg-elev');
      var cmpElev=document.querySelector('#homeWeekGoal .hwg-cmp-elev');
      var cmp=document.querySelector('#homeWeekGoal .hwg-cmp');
      var cmpDist=document.querySelector('#homeWeekGoal .hwg-cmp-dist');
      var txt=(document.getElementById('homeWeekGoal')||{}).textContent||'';
      return {
        prevCnt:prev.cnt,
        elevTxt:(elev&&elev.textContent)||'',
        hasElev:!!elev, hasCmpElev:!!cmpElev, hasCmp:!!cmp, hasDist:!!cmpDist,
        hasVorwoche:/Vorwoche/.test(txt),
        hasGoal:/Wochenziel:/.test(txt),
        hasLeft:!!document.querySelector('#homeWeekGoal .hwg-left'),
        agoAlive:!!document.getElementById('homeLastAgo'),
        chevAlive:!!document.querySelector('#homeWeekGoal .hwg-chev')
      };
    })()`);
    await sleep(200);
    ok(none && none.prevCnt === 0 && none.hasElev && /Höhenmeter diese Woche:\s*30 Hm/.test(none.elevTxt)
      && !none.hasCmpElev && !none.hasCmp && !none.hasDist && !none.hasVorwoche,
      'Ohne Vorwoche: Höhenmeter diese Woche, kein Vergleich', none);
    ok(none && none.hasGoal && none.hasLeft && none.agoAlive && none.chevAlive,
      'Ohne Vorwoche: Wochenziel/Rest/Letzte Fahrt/Chevron bleiben', none);

    /* Keine Fahrten: keine Höhenmeter-Zeilen */
    const empty = await b.ev(`(function(){
      save('vt.rides',[]);
      renderWeekCard([]);
      var elev=document.querySelector('#homeWeekGoal .hwg-elev');
      var cmpElev=document.querySelector('#homeWeekGoal .hwg-cmp-elev');
      var txt=(document.getElementById('homeWeekGoal')||{}).textContent||'';
      return {
        hasElev:!!elev, hasCmpElev:!!cmpElev,
        hasHm:/Höhenmeter/.test(txt),
        hasGoal:/Wochenziel:/.test(txt)
      };
    })()`);
    await sleep(200);
    ok(empty && !empty.hasElev && !empty.hasCmpElev && !empty.hasHm && empty.hasGoal,
      'Ohne Fahrten: keine Höhenmeter-Zeilen, Wochenziel bleibt', empty);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        fmtMin:typeof fmtWeekVsPrev16104==='function',
        fmtDist:typeof fmtWeekDistVsPrev16110==='function',
        fmtElev:typeof fmtWeekElevVsPrev16113==='function',
        week:typeof weekStats==='function',
        ago:typeof fmtLastRideAgo16107==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup
      && apis.fmtMin && apis.fmtDist && apis.fmtElev && apis.week && apis.ago,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Minuten/Distanz/Elev/Ago bleiben', apis);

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
