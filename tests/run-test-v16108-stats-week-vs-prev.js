// v0.16.108: Statistik «Letzte 8 Wochen» vergleicht aktuelle KW mit Vorwoche (min/TSS)
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8848;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const w8 = rd('src/js/23-tcx-wochen.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const hist = rd('src/js/19-verlauf-bestwerte.js');
    const hud = rd('src/js/05-hud-navigation.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const histCss = rd('src/css/08-workout-baukasten.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.108')), 'Version ≥0.16.108 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.108')), 'Startseiten-Version ≥0.16.108', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.108') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.108');
    ok(verGte('0.16.108', '0.16.107') && !verGte('0.16.107', '0.16.108'), 'Numerisch: 0.16.108 > 0.16.107');
    ok(/fmtWeekVsPrev16108/.test(w8) && /renderStatWeek8/.test(w8) && /w8-cmp/.test(w8), 'Helper + Markup in 8-Wochen-Karte');
    ok(/Gegenüber Vorwoche:/.test(w8) && /\+u\+' mehr'/.test(w8) && /\+u\+' weniger'/.test(w8) && /gleich/.test(w8), 'Texte mehr/weniger/gleich mit Einheit');
    ok(/curUnit=isTss\?'TSS':'min'/.test(w8) || /isTss\?'TSS':'min'/.test(w8), 'Einheit min oder TSS je nach Tab');
    ok(/prev\.rides>0/.test(w8) && /weeks\[6\]/.test(w8), 'Zeile nur bei Vorwochen-Fahrt (weeks[6])');
    ok(/#statWeek8Card \.w8-cmp/.test(css), 'CSS für w8-cmp');
    ok(/statWeek8Card/.test(srcIdx) && /w8-tabs/.test(w8) && /data-w8mode/.test(w8), 'Tabs Minuten/TSS bleiben');
    ok(/fmtWeekVsPrev16104/.test(home) && /hwg-cmp/.test(home), 'Startseiten-Vergleich bleibt');
    ok(/fmtWeekVsPrev16104/.test(hist) && /hw-cmp/.test(hist) && /#histWeekBar \.hw-cmp/.test(histCss), 'Verlauf-Vergleich bleibt');
    ok(/sw-cmp/.test(home) && /#sumWeekGoal \.sw-cmp/.test(css), 'Summary-Vergleich bleibt');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home) && /homeLastAgo/.test(home), 'Wochenziel + Letzte Fahrt bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = w8.slice(w8.indexOf('fmtWeekVsPrev16108'), w8.indexOf('document.addEventListener(\'click\''));
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Week8-Vergleich ohne Invite/Recovery');
    ok(!w8.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: min mehr/weniger/gleich, TSS-Tab, ohne Vorwoche ==');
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
    const b = await launch(9602, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Diese Woche 80 min / 40 TSS, Vorwoche 60 min / 30 TSS → 20 min / 10 TSS mehr */
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      save('vt.w8mode','min');
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      function mk(id,date,t,tss){
        return {
          id:id, date:date, t:t, dist:15000, elev:60,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80, kj:Math.round(t/60), tss:tss,
          avgSpd:30, route:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[
        mk('r-this', new Date(rg.start+2*3600000).toISOString(), 80*60, 40),
        mk('r-prev', new Date(prevStart+3*3600000).toISOString(), 60*60, 30)
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('stats');true");
    await sleep(400);

    const more = await b.ev(`(function(){
      W8_MODE1642='min'; save('vt.w8mode','min');
      renderStatWeek8();
      var d=statWeek8Data();
      var cmp=document.getElementById('w8Cmp');
      var cur=document.getElementById('w8Cur');
      var bars=document.getElementById('w8Bars');
      var card=(document.getElementById('statWeek8Card')||{}).textContent||'';
      return {
        prevRides:d.weeks[6].rides, curMin:d.cur.min, prevMin:d.weeks[6].min,
        curTss:d.cur.tss, prevTss:d.weeks[6].tss,
        cmpTxt:(cmp&&cmp.textContent)||'',
        hasCmp:!!cmp,
        curTxt:(cur&&cur.textContent)||'',
        hasBars:!!bars,
        hasTitle:/Letzte 8 Wochen/.test(card),
        fmt:fmtWeekVsPrev16108(80,60,'min'),
        fmtTss:fmtWeekVsPrev16108(40,30,'TSS')
      };
    })()`);
    ok(more && more.prevRides === 1 && more.curMin === 80 && more.prevMin === 60,
      'week8 Daten diese/vorige Woche (min)', more);
    ok(more && more.hasCmp && /Gegenüber Vorwoche:\s*20 min mehr/.test(more.cmpTxt),
      'UI: 20 min mehr', more);
    ok(more && more.hasBars && more.hasTitle && /Diese Woche:/.test(more.curTxt),
      'Balken + Titel + Diese Woche bleiben', more);
    ok(more && more.fmt === 'Gegenüber Vorwoche: 20 min mehr' && more.fmtTss === 'Gegenüber Vorwoche: 10 TSS mehr',
      'fmtWeekVsPrev16108 min/TSS mehr', more);

    /* TSS-Tab: gleiche Fahrten → 10 TSS mehr */
    const tssMore = await b.ev(`(function(){
      W8_MODE1642='tss'; save('vt.w8mode','tss');
      renderStatWeek8();
      var cmp=document.getElementById('w8Cmp');
      var cur=document.getElementById('w8Cur');
      var tab=document.getElementById('w8Tss');
      return {
        cmpTxt:(cmp&&cmp.textContent)||'',
        curTxt:(cur&&cur.textContent)||'',
        tabSel:!!(tab&&tab.classList.contains('sel')),
        hasMinTab:!!document.getElementById('w8Min')
      };
    })()`);
    await sleep(200);
    ok(tssMore && /Gegenüber Vorwoche:\s*10 TSS mehr/.test(tssMore.cmpTxt),
      'UI TSS: 10 TSS mehr', tssMore);
    ok(tssMore && tssMore.tabSel && /TSS/.test(tssMore.curTxt) && tssMore.hasMinTab,
      'TSS-Tab aktiv, Minuten-Tab bleibt', tssMore);

    /* Weniger (Minuten): 45 vs 60 → 15 min weniger */
    const less = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this2', date:new Date(rg.start+2*3600000).toISOString(), t:45*60, dist:10000, elev:40, avgP:130, route:'coast', mode:'free', tss:20},
        {id:'r-prev2', date:new Date(prevStart+3*3600000).toISOString(), t:60*60, dist:15000, elev:60, avgP:140, route:'coast', mode:'free', tss:30}
      ];
      save('vt.rides',rides);
      W8_MODE1642='min'; save('vt.w8mode','min');
      renderStatWeek8();
      var cmp=document.getElementById('w8Cmp');
      return {
        cmpTxt:(cmp&&cmp.textContent)||'',
        fmt:fmtWeekVsPrev16108(45,60,'min'),
        hasBars:!!document.getElementById('w8Bars'),
        hasCur:!!document.getElementById('w8Cur')
      };
    })()`);
    await sleep(200);
    ok(less && /Gegenüber Vorwoche:\s*15 min weniger/.test(less.cmpTxt) && less.fmt === 'Gegenüber Vorwoche: 15 min weniger',
      'UI: 15 min weniger', less);
    ok(less && less.hasBars && less.hasCur, 'Balken/Diese Woche bleiben bei weniger', less);

    /* Gleich */
    const same = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now), prevStart=rg.start-7*86400000;
      var rides=[
        {id:'r-this3', date:new Date(rg.start+2*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25},
        {id:'r-prev3', date:new Date(prevStart+3*3600000).toISOString(), t:50*60, dist:12000, elev:50, avgP:140, route:'coast', mode:'free', tss:25}
      ];
      save('vt.rides',rides);
      W8_MODE1642='min'; save('vt.w8mode','min');
      renderStatWeek8();
      var cmp=document.getElementById('w8Cmp');
      return {cmpTxt:(cmp&&cmp.textContent)||'', fmt:fmtWeekVsPrev16108(50,50,'min')};
    })()`);
    await sleep(200);
    ok(same && /Gegenüber Vorwoche:\s*gleich/.test(same.cmpTxt) && same.fmt === 'Gegenüber Vorwoche: gleich',
      'UI: gleich', same);

    /* Ohne Vorwochen-Fahrt: Zeile weglassen */
    const none = await b.ev(`(function(){
      var now=Date.now(), rg=weekRange(now);
      var rides=[
        {id:'r-only', date:new Date(rg.start+2*3600000).toISOString(), t:40*60, dist:9000, elev:30, avgP:120, route:'coast', mode:'free', tss:18}
      ];
      save('vt.rides',rides);
      W8_MODE1642='min'; save('vt.w8mode','min');
      renderStatWeek8();
      var d=statWeek8Data();
      var cmp=document.getElementById('w8Cmp');
      var txt=(document.getElementById('statWeek8Card')||{}).textContent||'';
      return {
        prevRides:d.weeks[6].rides, hasCmp:!!cmp,
        hasVorwoche:/Vorwoche/.test(txt),
        hasBars:!!document.getElementById('w8Bars'),
        hasCur:!!document.getElementById('w8Cur'),
        hasTabs:!!document.getElementById('w8Min')
      };
    })()`);
    await sleep(200);
    ok(none && none.prevRides === 0 && !none.hasCmp && !none.hasVorwoche,
      'Ohne Vorwoche: Zeile weglassen', none);
    ok(none && none.hasBars && none.hasCur && none.hasTabs,
      'Ohne Vorwoche: Balken/Tabs/Diese Woche bleiben', none);

    /* Startseiten-Vergleich und Letzte Fahrt bleiben erreichbar */
    const keep = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      renderWeekCard(rides);
      var homeCmp=document.querySelector('#homeWeekGoal .hwg-cmp');
      return {
        fmtHome:typeof fmtWeekVsPrev16104==='function',
        fmtW8:typeof fmtWeekVsPrev16108==='function',
        homeAgo:typeof fmtLastRideAgo16107==='function',
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000
      };
    })()`);
    ok(keep && keep.fmtHome && keep.fmtW8 && keep.homeAgo && keep.adj && keep.touch && keep.time && keep.goCom && keep.catchup,
      'Startseiten-Vergleich, Letzte Fahrt, Anstrengung, Menü, Zeit-Toggle, Community, Catch-up bleiben', keep);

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
