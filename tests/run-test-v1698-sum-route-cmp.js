// v0.16.98: Zusammenfassung vergleicht Zeit/Distanz/Ø Leistung mit letzter früherer Fahrt auf derselben Strecke
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8838;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const fahrt = rd('src/js/03-fahrt.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.98')), 'Version ≥0.16.98 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/sumRouteCmp/.test(srcIdx) && /renderSumRouteCmp1698/.test(home) && /findPrevSameRoute1698/.test(home), 'sumRouteCmp + Finder in Summary');
    ok(/länger|kürzer/.test(home) && /weiter/.test(home) && /stärker|schwächer/.test(home), 'Vergleichstexte Zeit/Distanz/Leistung');
    ok(/#sumRouteCmp/.test(css) && /\.src-lbl/.test(css), 'CSS für Strecken-Vergleich');
    ok(/sumWeekGoal/.test(srcIdx) && /sumSync/.test(srcIdx) && /sumStrava/.test(srcIdx), 'Wochenziel/Sync/Strava bleiben im Markup');
    ok(/cfg\.demo\)keep=false/.test(fahrt) || /cfg\.demo\)\s*keep=false/.test(fahrt), 'Demo-Fahrten werden nicht gespeichert');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const cmpBlock = home.slice(home.indexOf('sameRoute1698'), home.indexOf('var _renderSummary1698'));
    ok(cmpBlock.length > 200 && !/Einladung|Wiederherstellungscode/.test(cmpBlock), 'Vergleich ohne Invite/Recovery');
    ok(!home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Vergleich / keine Zeile / Demo ==');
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
    const b = await launch(9592, { w: 390, h: 844 });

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
          id:'r-prev-coast', date:new Date(now-86400000).toISOString(), t:60*60, dist:18000, elev:80,
          avgP:160, maxP:220, np:170, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
          avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-other-alps', date:new Date(now-172800000).toISOString(), t:45*60, dist:12000, elev:400,
          avgP:200, maxP:300, np:210, avgHr:140, maxHr:160, avgCad:78, kj:70, tss:55,
          avgSpd:25, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        }
      ]);
      return true;
    })()`);
    await b.nav(U, 1800);

    const withPrev = await b.ev(`(function(){
      try{
        var rides=load('vt.rides',[]);
        var r=rides[0];
        window.lastRide=r;
        renderSummary(r,[180,185,190]);
        show('summary');
        var el=document.getElementById('sumRouteCmp');
        var week=document.getElementById('sumWeekGoal');
        var sync=document.getElementById('sumSync');
        var strava=document.getElementById('sumStrava');
        var prev=findPrevSameRoute1698(r,rides);
        var txt=(el&&el.textContent)||'';
        return {
          prevId:prev&&prev.id, prevRoute:prev&&prev.route, prevRid:prev&&prev.rid,
          hasEl:!!el, shown:el&&el.classList.contains('show'),
          txt:txt,
          hasVs:/Gegenüber letzter Fahrt/.test(txt),
          hasTime:/kürzer/.test(txt)&&/Zeit/.test(txt),
          hasDist:/weiter/.test(txt)&&/Distanz/.test(txt),
          hasPow:/stärker/.test(txt),
          timeVal:/5:00/.test(txt),
          distVal:/2\\.0 km/.test(txt),
          powVal:/20 W/.test(txt),
          weekExists:!!week, weekShown:week&&week.classList.contains('show'),
          syncExists:!!sync, stravaExists:!!strava,
          cmpBeforeWeek:!!(el&&week&&el.compareDocumentPosition(week)&Node.DOCUMENT_POSITION_FOLLOWING),
          weekBeforeSync:!!(week&&sync&&week.compareDocumentPosition(sync)&Node.DOCUMENT_POSITION_FOLLOWING)
        };
      }catch(e){return {err:String(e&&e.message||e)}}
    })()`);
    await sleep(250);
    ok(withPrev && !withPrev.err && withPrev.prevId === 'r-prev-coast',
      'Findet letzte frühere Fahrt auf derselben Strecke (nicht Alpen)', withPrev);
    ok(withPrev && withPrev.shown && withPrev.hasVs && withPrev.hasTime && withPrev.hasDist && withPrev.hasPow,
      'Vergleichszeile sichtbar mit Zeit/Distanz/Leistung', withPrev);
    ok(withPrev && withPrev.timeVal && withPrev.distVal && withPrev.powVal,
      'Differenzen: 5:00 kürzer · 2.0 km weiter · 20 W stärker', withPrev);
    ok(withPrev && withPrev.weekExists && withPrev.syncExists && withPrev.stravaExists && withPrev.cmpBeforeWeek && withPrev.weekBeforeSync,
      'Vergleich verdeckt Wochenziel/Sync/Strava nicht', withPrev);

    /* Andere Strecke ohne Vorgänger: keine Zeile */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]);
      var r=rides.filter(function(x){return x.id==='r-other-alps'})[0];
      window.lastRide=r;
      renderSummary(r,[200]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const noPrev = await b.ev(`(function(){
      var el=document.getElementById('sumRouteCmp');
      return {
        shown:el&&el.classList.contains('show'),
        txt:(el&&el.textContent)||'',
        empty:!el||!el.classList.contains('show')||!((el.textContent||'').trim()),
        weekAlive:document.getElementById('sumWeekGoal')!=null,
        syncAlive:document.getElementById('sumSync')!=null
      };
    })()`);
    ok(noPrev && noPrev.empty && !noPrev.shown,
      'Ohne frühere Fahrt auf derselben Strecke: keine Vergleichszeile', noPrev);
    ok(noPrev && noPrev.weekAlive && noPrev.syncAlive,
      'Ohne Vergleich bleiben Wochenziel/Sync erhalten', noPrev);

    /* Nur eine Fahrt (aktuell): keine Zeile */
    await b.ev(`(function(){
      var rides=load('vt.rides',[]).filter(function(x){return x.id==='r-cur-coast'});
      save('vt.rides',rides);
      var r=rides[0];
      window.lastRide=r;
      renderSummary(r,[180]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const onlyOne = await b.ev(`(function(){
      var el=document.getElementById('sumRouteCmp');
      return {shown:el&&el.classList.contains('show'), txt:(el&&el.textContent)||''};
    })()`);
    ok(onlyOne && !onlyOne.shown && !((onlyOne.txt||'').trim()),
      'Erste Fahrt auf Strecke: keine Vergleichszeile', onlyOne);

    /* Unsaved / Demo-ähnlicher Kontext: Ride nicht in vt.rides → keine Zeile */
    await b.ev(`(function(){
      save('vt.rides',[{
        id:'r-prev-coast', date:new Date(Date.now()-86400000).toISOString(), t:60*60, dist:18000, elev:80,
        avgP:160, maxP:220, np:170, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
        avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free'
      }]);
      var fake={
        id:'r-demo-unsaved', date:new Date().toISOString(), t:50*60, dist:19000, elev:70,
        avgP:170, maxP:210, np:175, avgHr:120, maxHr:140, avgCad:82, kj:55, tss:42,
        avgSpd:31, route:'Küstenrunde Seewind', rid:'coast', mode:'free'
      };
      window.lastRide=fake;
      renderSummary(fake,[170]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const unsaved = await b.ev(`(function(){
      var el=document.getElementById('sumRouteCmp');
      var demoKeep=false;
      try{
        /* endRide setzt bei Demo keep=false – Symbol bleibt im Source */
        demoKeep=/cfg\\.demo\\)keep=false/.test(String(endRide));
      }catch(e){}
      return {
        shown:el&&el.classList.contains('show'),
        txt:(el&&el.textContent)||'',
        demoGate:typeof endRide==='function'
      };
    })()`);
    ok(unsaved && !unsaved.shown && !((unsaved.txt||'').trim()),
      'Nicht gespeicherte (Demo-)Fahrt erzeugt keinen Vergleich', unsaved);

    /* Name-Match ohne rid (ältere Fahrten) */
    await b.ev(`(function(){
      var now=Date.now();
      save('vt.rides',[
        {
          id:'r-name-cur', date:new Date(now-300000).toISOString(), t:40*60, dist:15000,
          avgP:150, route:'Küstenrunde Seewind', mode:'free', avgSpd:28, elev:50, maxP:200, np:155, avgHr:0, maxHr:0, avgCad:0, kj:40, tss:30
        },
        {
          id:'r-name-prev', date:new Date(now-90000000).toISOString(), t:35*60, dist:16000,
          avgP:170, route:'Küstenrunde Seewind', mode:'free', avgSpd:29, elev:55, maxP:210, np:175, avgHr:0, maxHr:0, avgCad:0, kj:42, tss:32
        }
      ]);
      var r=load('vt.rides',[])[0];
      window.lastRide=r;
      renderSummary(r,[150]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const byName = await b.ev(`(function(){
      var el=document.getElementById('sumRouteCmp');
      var txt=(el&&el.textContent)||'';
      var prev=findPrevSameRoute1698(load('vt.rides',[])[0], load('vt.rides',[]));
      return {
        prevId:prev&&prev.id,
        shown:el&&el.classList.contains('show'),
        hasLonger:/länger/.test(txt),
        hasShorterDist:/kürzer/.test(txt)&&/Distanz/.test(txt),
        hasWeaker:/schwächer/.test(txt)
      };
    })()`);
    ok(byName && byName.prevId === 'r-name-prev' && byName.shown && byName.hasLonger && byName.hasShorterDist && byName.hasWeaker,
      'Match über Routenname: länger / Distanz kürzer / schwächer', byName);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        sumWeek:typeof renderSumWeekGoal1697==='function',
        sumCmp:typeof renderSumRouteCmp1698==='function',
        findPrev:typeof findPrevSameRoute1698==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.sumWeek && apis.sumCmp && apis.findPrev,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Week/Cmp bleiben', apis);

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
