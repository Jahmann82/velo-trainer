// v0.16.99: Detailansicht zeigt dieselbe Strecken-Vergleichszeile wie die Zusammenfassung
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8839;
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
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.99')), 'Version ≥0.16.99 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.99')), 'Startseiten-Version ≥0.16.99', mHome && mHome[1]);
    ok(/renderDetRouteCmp1699/.test(home) && /ensureDetRouteCmpEl1699/.test(home) && /detRouteCmp/.test(home), 'detRouteCmp + Renderer in Detail');
    ok(/findPrevSameRoute1698/.test(home) && /fmtRouteCmp1698/.test(home), 'Dieselbe Finder-/Format-Logik wie Summary');
    ok(/Gegenüber letzter Fahrt/.test(home) && !/Vs\. letzte Fahrt/.test(home), 'Deutsches Label ohne Vs.');
    ok(/#detRouteCmp/.test(css) && /#sumRouteCmp/.test(css), 'CSS für Summary und Detail');
    ok(/detRepeat/.test(verlauf) && /detSync/.test(sync) && /detStrava/.test(strava), 'Nochmal fahren / Sync / Strava bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const detBlock = home.slice(home.indexOf('ensureDetRouteCmpEl1699'), home.indexOf('var _renderDetail1699'));
    ok(detBlock.length > 100 && !/Einladung|Wiederherstellungscode/.test(detBlock), 'Detail-Vergleich ohne Invite/Recovery');
    ok(!home.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Detail-Vergleich / keine Zeile / Summary-Label ==');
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
    const b = await launch(9593, { w: 390, h: 844 });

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

    const detWithPrev = await b.ev(`(function(){
      try{
        DET.id='r-cur-coast'; DET.from='history';
        show('detail');
        var el=document.getElementById('detRouteCmp');
        var rides=load('vt.rides',[]);
        var r=rides.filter(function(x){return x.id==='r-cur-coast'})[0];
        var prev=findPrevSameRoute1698(r,rides);
        var txt=(el&&el.textContent)||'';
        var sumHtml=fmtRouteCmp1698(r,prev);
        var repeat=document.getElementById('detRepeat');
        var sync=document.getElementById('detSync');
        var strava=document.getElementById('detStrava');
        var row=document.querySelector('#detail .row');
        return {
          prevId:prev&&prev.id,
          hasEl:!!el, shown:el&&el.classList.contains('show'),
          txt:txt,
          hasLabel:/Gegenüber letzter Fahrt/.test(txt),
          noVs:!/Vs\\./.test(txt),
          hasTime:/kürzer/.test(txt)&&/Zeit/.test(txt),
          hasDist:/weiter/.test(txt)&&/Distanz/.test(txt),
          hasPow:/stärker/.test(txt),
          timeVal:/5:00/.test(txt),
          distVal:/2\\.0 km/.test(txt),
          powVal:/20 W/.test(txt),
          sameAsFmt:!!(sumHtml&&txt&&txt.indexOf('Gegenüber letzter Fahrt')>=0&&sumHtml.indexOf('Gegenüber letzter Fahrt')>=0&&
            /5:00/.test(sumHtml)===/5:00/.test(txt)&&/2\\.0 km/.test(sumHtml)===/2\\.0 km/.test(txt)&&/20 W/.test(sumHtml)===/20 W/.test(txt)),
          repeatAlive:!!repeat, syncAlive:!!sync, stravaAlive:!!strava, rowAlive:!!row,
          cmpBeforeRow:!!(el&&row&&el.compareDocumentPosition(row)&Node.DOCUMENT_POSITION_FOLLOWING)
        };
      }catch(e){return {err:String(e&&e.message||e)}}
    })()`);
    await sleep(250);
    ok(detWithPrev && !detWithPrev.err && detWithPrev.prevId === 'r-prev-coast',
      'Detail findet letzte frühere Fahrt auf derselben Strecke', detWithPrev);
    ok(detWithPrev && detWithPrev.shown && detWithPrev.hasLabel && detWithPrev.noVs && detWithPrev.hasTime && detWithPrev.hasDist && detWithPrev.hasPow,
      'Detail-Vergleichszeile sichtbar mit deutschem Label', detWithPrev);
    ok(detWithPrev && detWithPrev.timeVal && detWithPrev.distVal && detWithPrev.powVal && detWithPrev.sameAsFmt,
      'Detail-Zahlen gleich wie fmtRouteCmp1698 (5:00 / 2.0 km / 20 W)', detWithPrev);
    ok(detWithPrev && detWithPrev.repeatAlive && detWithPrev.syncAlive && detWithPrev.stravaAlive && detWithPrev.cmpBeforeRow,
      'Vergleich verdeckt Nochmal fahren / Sync / Strava nicht', detWithPrev);

    /* Andere Strecke ohne Vorgänger: keine Zeile */
    const detNoPrev = await b.ev(`(function(){
      DET.id='r-other-alps'; DET.from='history';
      show('detail');
      var el=document.getElementById('detRouteCmp');
      return {
        shown:el&&el.classList.contains('show'),
        txt:(el&&el.textContent)||'',
        empty:!el||!el.classList.contains('show')||!((el.textContent||'').trim()),
        repeatAlive:!!document.getElementById('detRepeat'),
        syncAlive:!!document.getElementById('detSync'),
        stravaAlive:!!document.getElementById('detStrava')
      };
    })()`);
    await sleep(200);
    ok(detNoPrev && detNoPrev.empty && !detNoPrev.shown,
      'Detail ohne frühere Fahrt auf Strecke: keine Vergleichszeile', detNoPrev);
    ok(detNoPrev && detNoPrev.repeatAlive && detNoPrev.syncAlive && detNoPrev.stravaAlive,
      'Ohne Vergleich bleiben Nochmal/Sync/Strava erhalten', detNoPrev);

    /* Erste Fahrt auf Strecke: keine Zeile */
    await b.ev(`(function(){
      save('vt.rides',load('vt.rides',[]).filter(function(x){return x.id==='r-cur-coast'}));
      DET.id='r-cur-coast'; DET.from='history';
      show('detail');
      return true;
    })()`);
    await sleep(200);
    const onlyOne = await b.ev(`(function(){
      var el=document.getElementById('detRouteCmp');
      return {shown:el&&el.classList.contains('show'), txt:(el&&el.textContent)||''};
    })()`);
    ok(onlyOne && !onlyOne.shown && !((onlyOne.txt||'').trim()),
      'Detail erste Fahrt auf Strecke: keine Vergleichszeile', onlyOne);

    /* Summary-Label ebenfalls deutsch; gleiche Zahlen wie Detail */
    await b.ev(`(function(){
      var now=Date.now();
      save('vt.rides',[
        {
          id:'r-cur-coast', date:new Date(now-600000).toISOString(), t:55*60, dist:20000, elev:90,
          avgP:180, maxP:240, np:190, avgHr:130, maxHr:150, avgCad:85, kj:60, tss:45,
          avgSpd:32, route:'Küstenrunde Seewind', rid:'coast', mode:'free'
        },
        {
          id:'r-prev-coast', date:new Date(now-86400000).toISOString(), t:60*60, dist:18000, elev:80,
          avgP:160, maxP:220, np:170, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
          avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free'
        }
      ]);
      var r=load('vt.rides',[])[0];
      window.lastRide=r;
      renderSummary(r,[180]);
      show('summary');
      return true;
    })()`);
    await sleep(200);
    const sumLabel = await b.ev(`(function(){
      var el=document.getElementById('sumRouteCmp');
      var txt=(el&&el.textContent)||'';
      return {
        shown:el&&el.classList.contains('show'),
        hasLabel:/Gegenüber letzter Fahrt/.test(txt),
        noVs:!/Vs\\./.test(txt),
        timeVal:/5:00/.test(txt),
        distVal:/2\\.0 km/.test(txt),
        powVal:/20 W/.test(txt)
      };
    })()`);
    ok(sumLabel && sumLabel.shown && sumLabel.hasLabel && sumLabel.noVs && sumLabel.timeVal && sumLabel.distVal && sumLabel.powVal,
      'Zusammenfassung ebenfalls «Gegenüber letzter Fahrt» mit gleichen Zahlen', sumLabel);

    const apis = await b.ev(`(function(){
      return {
        adj:typeof adjEffort==='function',
        touch:typeof showTouchbar1680==='function',
        time:typeof toggleTimeMode==='function',
        goCom:typeof syncGoCommunity==='function',
        catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
        sumCmp:typeof renderSumRouteCmp1698==='function',
        detCmp:typeof renderDetRouteCmp1699==='function',
        findPrev:typeof findPrevSameRoute1698==='function',
        fmt:typeof fmtRouteCmp1698==='function'
      };
    })()`);
    ok(apis && apis.adj && apis.touch && apis.time && apis.goCom && apis.catchup && apis.sumCmp && apis.detCmp && apis.findPrev && apis.fmt,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Sum/Det-Cmp bleiben', apis);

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
