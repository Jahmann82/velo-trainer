// v0.16.105: Verlauf-Wochenzeile (#histWeekBar) vergleicht Trainingszeit mit der Vorwoche
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8845;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const css = rd('src/css/08-workout-baukasten.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.105')), 'Version ≥0.16.105 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.105')), 'Startseiten-Version ≥0.16.105', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.105') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.105');
    ok(verGte('0.16.105', '0.16.104') && !verGte('0.16.104', '0.16.105'), 'Numerisch: 0.16.105 > 0.16.104');
    ok(/fmtWeekVsPrev16104/.test(hist) && /hw-cmp/.test(hist), 'Verlauf nutzt fmtWeekVsPrev16104 + hw-cmp');
    ok(/weekStats\(rides,Date\.now\(\)-7\*86400000\)/.test(hist), 'weekStats für Vorwoche (−7 Tage) im Verlauf');
    ok(/prev\.cnt>0/.test(hist), 'Verlauf: Zeile nur bei Vorwochen-Fahrt');
    ok(/#histWeekBar \.hw-cmp/.test(css), 'CSS für Verlauf-Vorwochen-Zeile');
    ok(/fmtWeekVsPrev16104/.test(home) && /hwg-cmp/.test(home), 'Startseiten-Vergleich aus v0.16.104 bleibt');
    ok(/st\.leftMin/.test(hist) && /hw-left/.test(hist), 'Wochenziel-Rest in Verlauf bleibt');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home), 'Startseite leftMin/hwg-left bleibt');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = hist.slice(hist.indexOf('renderHistWeek1632'), hist.indexOf('var _renderHistory1632'));
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Verlauf-Wochenzeile ohne Invite/Recovery');
    ok(!hist.includes('ß') && !home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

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
    const b = await launch(9599, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Diese Woche 80 min, Vorwoche 60 min → 20 min mehr */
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
      renderWeekCard(rides);
      var st=weekStats(rides);
      var prev=weekStats(rides,Date.now()-7*86400000);
      var bar=document.getElementById('histWeekBar');
      var cmp=bar&&bar.querySelector('.hw-cmp');
      var left=bar&&bar.querySelector('.hw-left');
      var homeCmp=document.querySelector('#homeWeekGoal .hwg-cmp');
      var txt=(bar&&bar.textContent)||'';
      return {
        min:st.min, prevMin:prev.min, prevCnt:prev.cnt,
        cmpTxt:(cmp&&cmp.textContent)||'',
        hasCmp:!!cmp,
        hasLeft:!!left,
        hasTss:/TSS/.test(txt),
        homeCmpTxt:(homeCmp&&homeCmp.textContent)||'',
        fmt:fmtWeekVsPrev16104(80,60),
        sameAsHome:!!(cmp&&homeCmp&&cmp.textContent===homeCmp.textContent)
      };
    })()`);
    ok(more && more.prevCnt === 1 && more.min === 80 && more.prevMin === 60, 'weekStats diese/vorige Woche', more);
    ok(more && more.hasCmp && /Gegenüber Vorwoche:\s*20 min mehr/.test(more.cmpTxt),
      'UI Verlauf: 20 min mehr', more);
    ok(more && more.sameAsHome && more.hasTss && more.hasLeft, 'Gleicher Text wie Startseite; TSS/Rest bleiben', more);
    ok(more && more.fmt === 'Gegenüber Vorwoche: 20 min mehr', 'fmtWeekVsPrev16104 mehr', more);

    /* Weniger: diese Woche 45, Vorwoche 60 → 15 min weniger */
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
      var cmp=bar&&bar.querySelector('.hw-cmp');
      return {
        cmpTxt:(cmp&&cmp.textContent)||'',
        fmt:fmtWeekVsPrev16104(45,60),
        left:!!(bar&&bar.querySelector('.hw-left')),
        hasTss:/TSS/.test((bar&&bar.textContent)||'')
      };
    })()`);
    await sleep(200);
    ok(less && /Gegenüber Vorwoche:\s*15 min weniger/.test(less.cmpTxt) && less.fmt === 'Gegenüber Vorwoche: 15 min weniger',
      'UI Verlauf: 15 min weniger', less);
    ok(less && less.left && less.hasTss, 'Rest/TSS bleiben bei weniger', less);

    /* Gleich */
    const same = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this3', date:new Date(rg.start+2*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25},
        {id:'r-prev3', date:new Date(prevStart+3*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25}
      ];
      save('vt.rides',rides);
      renderHistory();
      show('history');
      var cmp=document.querySelector('#histWeekBar .hw-cmp');
      return {cmpTxt:(cmp&&cmp.textContent)||'', fmt:fmtWeekVsPrev16104(50,50)};
    })()`);
    await sleep(200);
    ok(same && /Gegenüber Vorwoche:\s*gleich/.test(same.cmpTxt) && same.fmt === 'Gegenüber Vorwoche: gleich',
      'UI Verlauf: gleich', same);

    /* Ohne Vorwochen-Fahrt: Zeile weglassen */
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
      var txt=(bar&&bar.textContent)||'';
      return {
        prevCnt:prev.cnt, hasCmp:!!cmp,
        hasVorwoche:/Vorwoche/.test(txt),
        hasLeft:!!(bar&&bar.querySelector('.hw-left')),
        hasTss:/TSS/.test(txt)
      };
    })()`);
    await sleep(200);
    ok(none && none.prevCnt === 0 && !none.hasCmp && !none.hasVorwoche,
      'Ohne Vorwoche: Zeile weglassen', none);
    ok(none && none.hasLeft && none.hasTss, 'Ohne Vorwoche: Rest/TSS bleiben', none);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        fmt:typeof fmtWeekVsPrev16104==='function',
        week:typeof weekStats==='function',
        histWeek:typeof renderHistWeek1632==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.fmt && apis.week && apis.histWeek,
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
