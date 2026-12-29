// v0.16.100: Zusammenfassung + Detail – beste frühere Ø-Leistung auf derselben Strecke
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8840;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const verlauf = rd('src/js/19-verlauf-bestwerte.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.100')), 'Version ≥0.16.100 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.100')), 'Startseiten-Version ≥0.16.100', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.100') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.100');
    ok(verGte('0.16.100', '0.16.99') && !verGte('0.16.99', '0.16.100'), 'Numerisch: 0.16.100 > 0.16.99');
    ok(/findBestPrevAvgPSameRoute16100/.test(home) && /fmtRouteBest16100/.test(home), 'Bestwert-Finder + Format');
    ok(/renderSumRouteBest16100/.test(home) && /renderDetRouteBest16100/.test(home), 'Summary- und Detail-Renderer');
    ok(/sumRouteBest/.test(srcIdx) && /#sumRouteBest/.test(css) && /#detRouteBest/.test(css), 'Markup/CSS für Bestwert-Zeile');
    ok(/Gegenüber letzter Fahrt/.test(home) && /findPrevSameRoute1698/.test(home), 'Vergleich zur letzten Fahrt bleibt');
    ok(/Bisher beste Ø-Leistung|unter bester früherer Leistung/.test(home), 'Bestwert-Texte vorhanden');
    ok(/sumWeekGoal/.test(srcIdx) && /sumSync/.test(srcIdx) && /sumStrava/.test(srcIdx), 'Wochenziel/Sync/Strava bleiben im Markup');
    ok(/detRepeat/.test(verlauf) && /detSync/.test(sync) && /detStrava/.test(strava), 'Nochmal fahren / Sync / Strava bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const bestBlock = home.slice(home.indexOf('findBestPrevAvgPSameRoute16100'), home.indexOf('var _renderSummary16100'));
    ok(bestBlock.length > 200 && !/Einladung|Wiederherstellungscode/.test(bestBlock), 'Bestwert ohne Invite/Recovery');
    ok(!home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Bestwert unter / beste / keine Zeile ==');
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
    const b = await launch(9594, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      save('vt.rides',[
        {
          id:'r-cur-coast', date:new Date(now-600000).toISOString(), t:55*60, dist:20000, elev:90,
          avgP:180, maxP:240, np:190, avgHr:130, maxHr:150, avgCad:85, kj:60, tss:45,
          avgSpd:32, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-last-coast', date:new Date(now-86400000).toISOString(), t:60*60, dist:18000, elev:80,
          avgP:150, maxP:220, np:160, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
          avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-best-coast', date:new Date(now-172800000).toISOString(), t:50*60, dist:19000, elev:85,
          avgP:200, maxP:280, np:210, avgHr:135, maxHr:155, avgCad:88, kj:65, tss:50,
          avgSpd:33, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-other-alps', date:new Date(now-259200000).toISOString(), t:45*60, dist:12000, elev:400,
          avgP:250, maxP:300, np:260, avgHr:140, maxHr:160, avgCad:78, kj:70, tss:55,
          avgSpd:25, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        }
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);

    const sumBelow = await b.ev(`(function(){
      try{
        var rides=load('vt.rides',[]);
        var r=rides.filter(function(x){return x.id==='r-cur-coast'})[0];
        window.lastRide=r;
        renderSummary(r,[180,185,190]);
        show('summary');
        var lastEl=document.getElementById('sumRouteCmp');
        var bestEl=document.getElementById('sumRouteBest');
        var week=document.getElementById('sumWeekGoal');
        var sync=document.getElementById('sumSync');
        var strava=document.getElementById('sumStrava');
        var prev=findPrevSameRoute1698(r,rides);
        var best=findBestPrevAvgPSameRoute16100(r,rides);
        var lastTxt=(lastEl&&lastEl.textContent)||'';
        var bestTxt=(bestEl&&bestEl.textContent)||'';
        return {
          prevId:prev&&prev.id, bestId:best&&best.id, bestAvg:best&&best.avgP,
          lastShown:lastEl&&lastEl.classList.contains('show'),
          bestShown:bestEl&&bestEl.classList.contains('show'),
          hasLast:/Gegenüber letzter Fahrt/.test(lastTxt),
          lastPow:/stärker/.test(lastTxt)&&/30 W/.test(lastTxt),
          hasBestLabel:/Gegenüber Bestwert/.test(bestTxt),
          bestDelta:/20 W/.test(bestTxt)&&/unter/.test(bestTxt),
          notUsingSelf:best&&best.id!=='r-cur-coast',
          weekAlive:!!week, syncAlive:!!sync, stravaAlive:!!strava,
          lastBeforeBest:!!(lastEl&&bestEl&&lastEl.compareDocumentPosition(bestEl)&Node.DOCUMENT_POSITION_FOLLOWING),
          bestBeforeWeek:!!(bestEl&&week&&bestEl.compareDocumentPosition(week)&Node.DOCUMENT_POSITION_FOLLOWING)
        };
      }catch(e){return {err:String(e&&e.message||e)}}
    })()`);
    await sleep(250);
    ok(sumBelow && !sumBelow.err && sumBelow.prevId === 'r-last-coast' && sumBelow.bestId === 'r-best-coast',
      'Summary: letzte Fahrt ≠ Bestwert (last 150 W, best 200 W)', sumBelow);
    ok(sumBelow && sumBelow.lastShown && sumBelow.hasLast && sumBelow.lastPow,
      'Summary: «Gegenüber letzter Fahrt» bleibt (30 W stärker)', sumBelow);
    ok(sumBelow && sumBelow.bestShown && sumBelow.hasBestLabel && sumBelow.bestDelta && sumBelow.notUsingSelf,
      'Summary: 20 W unter bester früherer Ø-Leistung', sumBelow);
    ok(sumBelow && sumBelow.weekAlive && sumBelow.syncAlive && sumBelow.stravaAlive && sumBelow.lastBeforeBest && sumBelow.bestBeforeWeek,
      'Summary: Bestwert verdeckt Wochenziel/Sync/Strava nicht', sumBelow);

    const detBelow = await b.ev(`(function(){
      try{
        DET.id='r-cur-coast'; DET.from='history';
        show('detail');
        var lastEl=document.getElementById('detRouteCmp');
        var bestEl=document.getElementById('detRouteBest');
        var lastTxt=(lastEl&&lastEl.textContent)||'';
        var bestTxt=(bestEl&&bestEl.textContent)||'';
        var repeat=document.getElementById('detRepeat');
        var sync=document.getElementById('detSync');
        var strava=document.getElementById('detStrava');
        return {
          lastShown:lastEl&&lastEl.classList.contains('show'),
          bestShown:bestEl&&bestEl.classList.contains('show'),
          hasLast:/Gegenüber letzter Fahrt/.test(lastTxt),
          lastPow:/30 W/.test(lastTxt),
          hasBest:/Gegenüber Bestwert/.test(bestTxt)&&/20 W/.test(bestTxt),
          repeatAlive:!!repeat, syncAlive:!!sync, stravaAlive:!!strava,
          lastBeforeBest:!!(lastEl&&bestEl&&lastEl.compareDocumentPosition(bestEl)&Node.DOCUMENT_POSITION_FOLLOWING)
        };
      }catch(e){return {err:String(e&&e.message||e)}}
    })()`);
    await sleep(250);
    ok(detBelow && !detBelow.err && detBelow.lastShown && detBelow.hasLast && detBelow.lastPow,
      'Detail: letzte-Fahrt-Zeile bleibt', detBelow);
    ok(detBelow && detBelow.bestShown && detBelow.hasBest,
      'Detail: Bestwert-Zeile 20 W darunter', detBelow);
    ok(detBelow && detBelow.repeatAlive && detBelow.syncAlive && detBelow.stravaAlive && detBelow.lastBeforeBest,
      'Detail: Bestwert verdeckt Nochmal/Sync/Strava nicht', detBelow);

    /* Aktuelle Fahrt ist bisher beste Ø-Leistung */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      for(var i=0;i<rides.length;i++)if(rides[i].id==='r-cur-coast')rides[i].avgP=220;
      save('vt.rides',rides);
      var r=rides.filter(function(x){return x.id==='r-cur-coast'})[0];
      window.lastRide=r;
      renderSummary(r,[220]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const sumBest = await b.ev(`(function(){
      var bestEl=document.getElementById('sumRouteBest');
      var lastEl=document.getElementById('sumRouteCmp');
      var bestTxt=(bestEl&&bestEl.textContent)||'';
      var lastTxt=(lastEl&&lastEl.textContent)||'';
      var best=findBestPrevAvgPSameRoute16100(load('vt.rides',[]).filter(function(x){return x.id==='r-cur-coast'})[0], load('vt.rides',[]));
      return {
        bestId:best&&best.id,
        bestShown:bestEl&&bestEl.classList.contains('show'),
        isBest:/Bisher beste Ø-Leistung/.test(bestTxt),
        lastStill:/Gegenüber letzter Fahrt/.test(lastTxt)
      };
    })()`);
    ok(sumBest && sumBest.bestId === 'r-best-coast' && sumBest.bestShown && sumBest.isBest && sumBest.lastStill,
      'Summary: aktuelle Fahrt = bisher beste Ø, letzte-Zeile bleibt', sumBest);

    await b.ev(`(function(){
      DET.id='r-cur-coast'; DET.from='history';
      show('detail');
      return true;
    })()`);
    await sleep(200);
    const detBest = await b.ev(`(function(){
      var bestEl=document.getElementById('detRouteBest');
      var lastEl=document.getElementById('detRouteCmp');
      var bestTxt=(bestEl&&bestEl.textContent)||'';
      return {
        bestShown:bestEl&&bestEl.classList.contains('show'),
        isBest:/Bisher beste Ø-Leistung/.test(bestTxt),
        lastStill:lastEl&&lastEl.classList.contains('show')&&/Gegenüber letzter Fahrt/.test((lastEl.textContent)||'')
      };
    })()`);
    ok(detBest && detBest.bestShown && detBest.isBest && detBest.lastStill,
      'Detail: bisher beste Ø-Leistung + letzte-Zeile', detBest);

    /* Keine frühere Fahrt auf derselben Strecke → keine Bestwert-Zeile */
    await b.ev(`(function(){
      DET.id='r-other-alps'; DET.from='history';
      show('detail');
      var r=load('vt.rides',[]).filter(function(x){return x.id==='r-other-alps'})[0];
      window.lastRide=r;
      renderSummary(r,[250]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const noPrev = await b.ev(`(function(){
      var sBest=document.getElementById('sumRouteBest');
      var dBest=document.getElementById('detRouteBest');
      var sLast=document.getElementById('sumRouteCmp');
      return {
        sumBest:!sBest||!sBest.classList.contains('show')||!((sBest.textContent||'').trim()),
        detBest:!dBest||!dBest.classList.contains('show')||!((dBest.textContent||'').trim()),
        sumLast:!sLast||!sLast.classList.contains('show')||!((sLast.textContent||'').trim()),
        weekAlive:!!document.getElementById('sumWeekGoal'),
        syncAlive:!!document.getElementById('sumSync')
      };
    })()`);
    ok(noPrev && noPrev.sumBest && noPrev.detBest && noPrev.sumLast,
      'Ohne frühere Strecken-Fahrt: keine Bestwert- und keine letzte-Zeile', noPrev);
    ok(noPrev && noPrev.weekAlive && noPrev.syncAlive,
      'Ohne Bestwert bleiben Wochenziel/Sync erhalten', noPrev);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        sumCmp:typeof renderSumRouteCmp1698==='function',
        sumBest:typeof renderSumRouteBest16100==='function',
        detCmp:typeof renderDetRouteCmp1699==='function',
        detBest:typeof renderDetRouteBest16100==='function',
        findBest:typeof findBestPrevAvgPSameRoute16100==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.sumCmp && apis.sumBest && apis.detCmp && apis.detBest && apis.findBest,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Cmp/Best bleiben', apis);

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
