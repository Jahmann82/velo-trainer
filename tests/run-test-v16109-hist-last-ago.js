// v0.16.109: Verlauf (#histLastAgo unter #histWeekBar) zeigt Kalendertage seit neuester gespeicherter Fahrt
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8849;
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
    const homeCss = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.109')), 'Version ≥0.16.109 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.109')), 'Startseiten-Version ≥0.16.109', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.109') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.109');
    ok(verGte('0.16.109', '0.16.108') && !verGte('0.16.108', '0.16.109'), 'Numerisch: 0.16.109 > 0.16.108');
    ok(/renderHistLastAgo16109/.test(hist) && /histLastAgo/.test(hist) && /histLastAgo/.test(srcIdx), 'Helper + #histLastAgo im Verlauf/HTML');
    ok(/newestRideMs16107/.test(home) && /fmtLastRideAgo16107/.test(home) && /homeLastAgo/.test(home), 'Startseiten-Helper + #homeLastAgo bleiben');
    ok(/Letzte Fahrt: heute/.test(home) && /Letzte Fahrt: gestern/.test(home) && /vor '\+days\+' Tagen/.test(home), 'Texte heute/gestern/vor N Tagen');
    ok(/dayDiff\(isoDay\(ms\),isoDay\(/.test(home), 'Kalendertage via isoDay/dayDiff (lokal)');
    ok(/#histLastAgo/.test(css), 'CSS für #histLastAgo');
    ok(/#homeRides \.hr-ago/.test(homeCss), 'CSS für Startseiten-hr-ago bleibt');
    ok(/fmtWeekVsPrev16104/.test(hist) && /hw-cmp/.test(hist) && /#histWeekBar \.hw-cmp/.test(css), 'Vorwochen-Vergleich im Verlauf bleibt');
    ok(/st\.leftMin/.test(hist) && /hw-left/.test(hist), 'Wochenziel-Rest in Verlauf bleibt');
    ok(/leftMin/.test(hud) && /hwg-left/.test(home) && /homeLastAgo/.test(home), 'Startseite Wochenziel + Letzte Fahrt bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = hist.slice(hist.indexOf('renderHistLastAgo16109'), hist.indexOf('var _renderHistory1632'));
    ok(block.length > 100 && !/Einladung|Wiederherstellungscode/.test(block), 'Verlauf-Ago ohne Invite/Recovery');
    ok(!hist.includes('ß') && !home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: heute / gestern / vor N / neuestes Datum / leer ==');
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
    const b = await launch(9603, { w: 390, h: 844 });

    await b.nav(U, 1600);
    /* Heute */
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      function mk(id,date,t){
        return {
          id:id, date:date, t:t*60, dist:10000, elev:40,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80,
          kj:t, tss:20, avgSpd:30, route:'coast', mode:'free',
          wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      var todayStart=new Date(now);todayStart.setHours(0,0,0,0);
      save('vt.rides',[mk('r-today', todayStart.toISOString(), 45)]);
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('history');true");
    await sleep(350);

    const today = await b.ev(`(function(){
      var ago=document.getElementById('histLastAgo');
      var bar=document.getElementById('histWeekBar');
      var list=document.getElementById('histList');
      var sync=document.getElementById('histSync');
      var homeAgo=document.getElementById('homeLastAgo');
      var ms=newestRideMs16107(load('vt.rides',[]));
      var orderOk=false;
      if(bar&&ago&&list){
        var p=bar.parentNode;
        orderOk=p&&ago.previousElementSibling===bar&&!!list;
      }
      return {
        txt:(ago&&ago.textContent)||'',
        hasAgo:!!(ago&&ago.textContent),
        display:(ago&&ago.style.display)||'',
        fmt:fmtLastRideAgo16107(ms),
        barAlive:!!bar,
        listAlive:!!list,
        syncAlive:!!sync,
        cmpAlive:!!(bar&&bar.querySelector('.hw-cmp')),
        listTxt:(list&&list.textContent)||'',
        orderOk:orderOk,
        homeHelper:typeof fmtLastRideAgo16107==='function'
      };
    })()`);
    ok(today && today.hasAgo && today.txt === 'Letzte Fahrt: heute' && today.fmt === 'Letzte Fahrt: heute',
      'UI Verlauf: heute', today);
    ok(today && today.barAlive && today.listAlive && today.syncAlive && /coast/.test(today.listTxt) && today.orderOk,
      'Wochenzeile, Sync, Fahrtenliste und Reihenfolge bleiben', today);

    /* Gestern */
    const yday = await b.ev(`(function(){
      var d=new Date(); d.setDate(d.getDate()-1); d.setHours(15,0,0,0);
      function mk(id,date,t){
        return {
          id:id, date:date, t:t*60, dist:10000, elev:40,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80,
          kj:t, tss:20, avgSpd:30, route:'coast', mode:'free',
          wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[mk('r-yday', d.toISOString(), 40)]);
      renderHistory();
      var ago=document.getElementById('histLastAgo');
      var ms=newestRideMs16107(load('vt.rides',[]));
      return {
        txt:(ago&&ago.textContent)||'',
        fmt:fmtLastRideAgo16107(ms),
        barAlive:!!document.getElementById('histWeekBar'),
        rows:document.querySelectorAll('#histList .hist-row, #histList button').length
      };
    })()`);
    await sleep(150);
    ok(yday && yday.txt === 'Letzte Fahrt: gestern' && yday.fmt === 'Letzte Fahrt: gestern' && yday.barAlive,
      'UI Verlauf: gestern', yday);

    /* Vor 3 Tagen */
    const ago3 = await b.ev(`(function(){
      var d=new Date(); d.setDate(d.getDate()-3); d.setHours(10,30,0,0);
      function mk(id,date,t){
        return {
          id:id, date:date, t:t*60, dist:10000, elev:40,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80,
          kj:t, tss:20, avgSpd:30, route:'coast', mode:'free',
          wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[mk('r-3', d.toISOString(), 50)]);
      renderHistory();
      var ago=document.getElementById('histLastAgo');
      return {txt:(ago&&ago.textContent)||'', fmt:fmtLastRideAgo16107(newestRideMs16107(load('vt.rides',[])))};
    })()`);
    await sleep(150);
    ok(ago3 && ago3.txt === 'Letzte Fahrt: vor 3 Tagen' && ago3.fmt === 'Letzte Fahrt: vor 3 Tagen',
      'UI Verlauf: vor 3 Tagen', ago3);

    /* Neueste = spätestes Datum, nicht Array-Position (älteres zuerst) */
    const newest = await b.ev(`(function(){
      var old=new Date(); old.setDate(old.getDate()-5); old.setHours(12,0,0,0);
      var neu=new Date(); neu.setDate(neu.getDate()-1); neu.setHours(18,0,0,0);
      function mk(id,date,t,route){
        return {
          id:id, date:date, t:t*60, dist:10000, elev:40,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80,
          kj:t, tss:20, avgSpd:30, route:route||'coast', mode:'free',
          wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[
        mk('r-old', old.toISOString(), 30, 'alpine'),
        mk('r-new', neu.toISOString(), 45, 'coast')
      ]);
      renderHistory();
      var ago=document.getElementById('histLastAgo');
      var ms=newestRideMs16107(load('vt.rides',[]));
      return {
        txt:(ago&&ago.textContent)||'',
        fmt:fmtLastRideAgo16107(ms),
        msOk:isFinite(ms)&&Math.abs(ms-neu.getTime())<1000,
        barAlive:!!document.getElementById('histWeekBar'),
        listAlive:!!document.getElementById('histList')
      };
    })()`);
    await sleep(150);
    ok(newest && newest.txt === 'Letzte Fahrt: gestern' && newest.msOk && newest.barAlive && newest.listAlive,
      'Neueste nach Datum, nicht Array-Index', newest);

    /* Kalendertag vs. 24h-Blöcke: gestern 23:30 und heute 00:30 → 1 Kalendertag */
    const cal = await b.ev(`(function(){
      var y=new Date(); y.setDate(y.getDate()-1); y.setHours(23,30,0,0);
      var now=new Date(); now.setHours(0,30,0,0);
      var days=dayDiff(isoDay(y.getTime()),isoDay(now.getTime()));
      var fmt=fmtLastRideAgo16107(y.getTime(),now.getTime());
      var hours=(now.getTime()-y.getTime())/3600000;
      return {days:days, fmt:fmt, hours:hours};
    })()`);
    ok(cal && cal.days === 1 && cal.fmt === 'Letzte Fahrt: gestern' && cal.hours < 24,
      'Kalendertage, nicht 24h-Blöcke', cal);

    /* Ohne Fahrten: keine Zeile */
    const empty = await b.ev(`(function(){
      save('vt.rides',[]);
      renderHistory();
      var ago=document.getElementById('histLastAgo');
      var bar=document.getElementById('histWeekBar');
      var list=document.getElementById('histList');
      return {
        txt:(ago&&ago.textContent)||'',
        display:(ago&&ago.style.display)||'',
        barTxt:(bar&&bar.textContent)||'',
        listTxt:(list&&list.textContent)||''
      };
    })()`);
    await sleep(150);
    ok(empty && !empty.txt && empty.display === 'none' && /noch keine Fahrt/i.test(empty.barTxt + empty.listTxt),
      'Ohne Fahrt: keine Ago-Zeile', empty);

    /* Ungültiges Datum: keine Zeile, kein Fehler */
    const bad = await b.ev(`(function(){
      save('vt.rides',[{
        id:'r-bad', date:'not-a-date', t:40*60, dist:9000, elev:20,
        avgP:100, route:'coast', mode:'free', tss:10,
        samples:[[100,100,60,18,0,70,30]]
      }]);
      renderHistory();
      var ago=document.getElementById('histLastAgo');
      var ms=newestRideMs16107(load('vt.rides',[]));
      return {
        txt:(ago&&ago.textContent)||'',
        display:(ago&&ago.style.display)||'',
        msFinite:isFinite(ms),
        fmt:fmtLastRideAgo16107(ms),
        listAlive:!!document.getElementById('histList')
      };
    })()`);
    await sleep(150);
    ok(bad && !bad.txt && bad.display === 'none' && !bad.msFinite && bad.fmt === '' && bad.listAlive,
      'Ungültiges Datum: keine Ago-Zeile', bad);

    /* Startseiten-Zeile bleibt erreichbar */
    const homeKeep = await b.ev(`(function(){
      var d=new Date(); d.setHours(10,0,0,0);
      function mk(id,date,t){
        return {
          id:id, date:date, t:t*60, dist:10000, elev:40,
          avgP:140, maxP:190, np:150, avgHr:120, maxHr:140, avgCad:80,
          kj:t, tss:20, avgSpd:30, route:'coast', mode:'free',
          wo:'', woDone:null, cmp:null, rank:1, of:1,
          samples:[[140,120,70,25,0,90,45]]
        };
      }
      save('vt.rides',[mk('r-home', d.toISOString(), 35)]);
      renderHome();
      renderHistory();
      var homeAgo=document.getElementById('homeLastAgo');
      var histAgo=document.getElementById('histLastAgo');
      return {
        homeTxt:(homeAgo&&homeAgo.textContent)||'',
        histTxt:(histAgo&&histAgo.textContent)||'',
        weekAlive:!!document.getElementById('homeWeekGoal'),
        histBar:!!document.getElementById('histWeekBar')
      };
    })()`);
    await sleep(150);
    ok(homeKeep && homeKeep.homeTxt === 'Letzte Fahrt: heute' && homeKeep.histTxt === 'Letzte Fahrt: heute' && homeKeep.weekAlive && homeKeep.histBar,
      'Startseiten- und Verlauf-Ago parallel', homeKeep);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        newest:typeof newestRideMs16107==='function',
        fmt:typeof fmtLastRideAgo16107==='function',
        histAgo:typeof renderHistLastAgo16109==='function',
        weekFmt:typeof fmtWeekVsPrev16104==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.newest && apis.fmt && apis.histAgo && apis.weekFmt,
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
