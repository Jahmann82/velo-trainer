// v0.16.101: Verlauf – aktuelle Streckenbestwerte (Ø-Leistung) kompakt kennzeichnen
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8841;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const sync = rd('src/js/28-server-sync.js');
    const css = rd('src/css/07-zonen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.101')), 'Version ≥0.16.101 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.101')), 'Startseiten-Version ≥0.16.101', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.101') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.101');
    ok(verGte('0.16.101', '0.16.100') && !verGte('0.16.100', '0.16.101'), 'Numerisch: 0.16.101 > 0.16.100');
    ok(/isHistRouteBestAvgP16101/.test(home) && /decorateHistRouteBest16101/.test(home), 'Bestwert-Check + Verlauf-Dekorierer');
    ok(/hist-route-best/.test(home) && /\.hist-route-best/.test(css), 'Chip-Markup + CSS');
    ok(/decorateHistRouteBest16101/.test(sync), 'Sync-Pfad hängt Dekoration ein');
    ok(/findBestPrevAvgPSameRoute16100/.test(home) && /sumRouteBest/.test(srcIdx), 'Summary/Detail-Bestwert bleibt');
    ok(/Gegenüber letzter Fahrt/.test(home) && /findPrevSameRoute1698/.test(home), 'Vergleich zur letzten Fahrt bleibt');
    ok(/sumWeekGoal/.test(srcIdx) && /sumSync/.test(srcIdx) && /sumStrava/.test(srcIdx), 'Wochenziel/Sync/Strava bleiben im Markup');
    ok(/histSync/.test(srcIdx) && /hist-sync/.test(sync), 'Verlauf-Speicherchips bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = home.slice(home.indexOf('isHistRouteBestAvgP16101'), home.indexOf('function decorateHistRouteBest16101') + 400);
    ok(block.length > 200 && !/Einladung|Wiederherstellungscode/.test(block), 'Hist-Bestwert ohne Invite/Recovery');
    ok(!home.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: aktueller Bestwert / Gleichstand / Solo / ohne Strecke ==');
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
    const b = await launch(9595, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      save('vt.rides',[
        {
          id:'r-old-best', date:new Date(now-172800000).toISOString(), t:50*60, dist:19000, elev:85,
          avgP:200, maxP:280, np:210, avgHr:135, maxHr:155, avgCad:88, kj:65, tss:50,
          avgSpd:33, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-mid', date:new Date(now-86400000).toISOString(), t:60*60, dist:18000, elev:80,
          avgP:150, maxP:220, np:160, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
          avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-new-best', date:new Date(now-600000).toISOString(), t:55*60, dist:20000, elev:90,
          avgP:220, maxP:260, np:230, avgHr:140, maxHr:160, avgCad:90, kj:70, tss:55,
          avgSpd:34, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-tie-a', date:new Date(now-259200000).toISOString(), t:40*60, dist:10000, elev:200,
          avgP:180, maxP:240, np:190, avgHr:130, maxHr:150, avgCad:85, kj:45, tss:35,
          avgSpd:22, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-tie-b', date:new Date(now-172800000).toISOString(), t:42*60, dist:10500, elev:210,
          avgP:180, maxP:250, np:195, avgHr:132, maxHr:152, avgCad:86, kj:48, tss:38,
          avgSpd:23, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-solo', date:new Date(now-345600000).toISOString(), t:30*60, dist:8000, elev:50,
          avgP:300, maxP:350, np:310, avgHr:145, maxHr:165, avgCad:80, kj:40, tss:30,
          avgSpd:28, route:'Solo-Strecke', rid:'solo', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-noroute', date:new Date(now-432000000).toISOString(), t:20*60, dist:5000, elev:20,
          avgP:250, maxP:280, np:255, avgHr:120, maxHr:140, avgCad:75, kj:25, tss:20,
          avgSpd:24, route:'', rid:'', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-nan', date:new Date(now-100000).toISOString(), t:25*60, dist:6000, elev:30,
          avgP:null, maxP:200, np:0, avgHr:110, maxHr:130, avgCad:70, kj:20, tss:15,
          avgSpd:20, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        }
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);

    await b.ev("show('history');true");
    await sleep(400);

    const hist = await b.ev(`(function(){
      function chip(id){
        var row=document.querySelector('.hist-row[data-id="'+id+'"]');
        if(!row)return {missing:true};
        var best=row.querySelector('.hist-route-best');
        var sync=row.querySelector('.hist-sync');
        var mode=row.querySelector('.hist-mode');
        return {
          hasBest:!!best,
          bestTxt:(best&&best.textContent)||'',
          hasSync:!!sync,
          syncTxt:(sync&&sync.textContent)||'',
          modeTxt:(mode&&mode.textContent)||'',
          isBestFn:typeof isHistRouteBestAvgP16101==='function'&&isHistRouteBestAvgP16101(
            load('vt.rides',[]).filter(function(x){return x.id===id})[0], load('vt.rides',[])
          )
        };
      }
      var week=document.getElementById('histWeekBar');
      return {
        newBest:chip('r-new-best'),
        oldBest:chip('r-old-best'),
        mid:chip('r-mid'),
        tieA:chip('r-tie-a'),
        tieB:chip('r-tie-b'),
        solo:chip('r-solo'),
        noroute:chip('r-noroute'),
        nan:chip('r-nan'),
        weekAlive:!!week,
        weekTxt:(week&&week.textContent)||'',
        apis:{
          adj:typeof adjEffort==='function',
          touch:typeof showTouchbar1680==='function',
          time:typeof toggleTimeMode==='function',
          goCom:typeof syncGoCommunity==='function',
          catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
          sumBest:typeof renderSumRouteBest16100==='function',
          detBest:typeof renderDetRouteBest16100==='function',
          histBest:typeof decorateHistRouteBest16101==='function',
          check:typeof isHistRouteBestAvgP16101==='function'
        }
      };
    })()`);

    ok(hist && hist.newBest && hist.newBest.hasBest && /Best Ø/.test(hist.newBest.bestTxt) && hist.newBest.isBestFn,
      'Neuere Fahrt mit höherer Ø ist Streckenbest', hist && hist.newBest);
    ok(hist && hist.oldBest && !hist.oldBest.hasBest && !hist.oldBest.isBestFn,
      'Ältere 200-W-Fahrt nicht mehr Best (spätere 220 W zählt)', hist && hist.oldBest);
    ok(hist && hist.mid && !hist.mid.hasBest, 'Schwächere Zwischenfahrt ohne Kennzeichnung', hist && hist.mid);
    ok(hist && hist.tieA && hist.tieA.hasBest && hist.tieB && hist.tieB.hasBest,
      'Gleichstand: beide Alpenpass-Fahrten mit 180 W gekennzeichnet', {a:hist&&hist.tieA,b:hist&&hist.tieB});
    ok(hist && hist.solo && !hist.solo.hasBest && !hist.solo.isBestFn,
      'Solo-Strecke (nur 1 Fahrt) ohne Kennzeichnung', hist && hist.solo);
    ok(hist && hist.noroute && !hist.noroute.hasBest, 'Ohne Strecke keine Kennzeichnung', hist && hist.noroute);
    ok(hist && hist.nan && !hist.nan.hasBest, 'Ohne endliche Ø keine Kennzeichnung', hist && hist.nan);
    ok(hist && hist.newBest && hist.newBest.hasSync && /nur Gerät|Server|Upload/.test(hist.newBest.syncTxt || hist.newBest.modeTxt),
      'Best-Chip verdeckt Speicherchip nicht', hist && hist.newBest);
    ok(hist && hist.weekAlive, 'Wochenziel-Zeile im Verlauf bleibt', hist && {week:hist.weekAlive,txt:hist.weekTxt});

    /* Detail/Summary-Vergleichszeilen bleiben nutzbar */
    const sumDet = await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      var r=rides.filter(function(x){return x.id==='r-new-best'})[0];
      window.lastRide=r;
      renderSummary(r,[220]);
      show('summary');
      var sBest=document.getElementById('sumRouteBest');
      var sCmp=document.getElementById('sumRouteCmp');
      DET.id='r-new-best'; DET.from='history';
      show('detail');
      var dBest=document.getElementById('detRouteBest');
      var dCmp=document.getElementById('detRouteCmp');
      return {
        sumBest:!!(sBest&&sBest.classList.contains('show')&&/Bisher beste Ø-Leistung|Bestwert/.test(sBest.textContent||'')),
        sumCmp:!!(sCmp&&sCmp.classList.contains('show')&&/Gegenüber letzter Fahrt/.test(sCmp.textContent||'')),
        detBest:!!(dBest&&dBest.classList.contains('show')),
        detCmp:!!(dCmp&&dCmp.classList.contains('show')&&/Gegenüber letzter Fahrt/.test(dCmp.textContent||'')),
        sync:!!document.getElementById('sumSync'),
        strava:!!document.getElementById('sumStrava'),
        week:!!document.getElementById('sumWeekGoal')
      };
    })()`);
    await sleep(200);
    ok(sumDet && sumDet.sumBest && sumDet.sumCmp && sumDet.detBest && sumDet.detCmp,
      'Summary/Detail-Vergleichszeilen bleiben', sumDet);
    ok(sumDet && sumDet.sync && sumDet.strava && sumDet.week,
      'Summary Sync/Strava/Wochenziel bleiben', sumDet);

    ok(hist && hist.apis && hist.apis.adj && hist.apis.touch && hist.apis.time && hist.apis.goCom && hist.apis.catchup &&
      hist.apis.sumBest && hist.apis.detBest && hist.apis.histBest && hist.apis.check,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Best-APIs bleiben', hist && hist.apis);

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
