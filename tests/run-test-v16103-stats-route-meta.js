// v0.16.103: Statistik «Beste Ø je Strecke» – Fahrtenanzahl + Best-Datum
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8843;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const home = rd('src/js/24-zonen-kamera.js');
    const css = rd('src/css/08-workout-baukasten.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const verlauf = rd('src/js/19-verlauf-bestwerte.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.103')), 'Version ≥0.16.103 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.103')), 'Startseiten-Version ≥0.16.103', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.103') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.103');
    ok(verGte('0.16.103', '0.16.102') && !verGte('0.16.102', '0.16.103'), 'Numerisch: 0.16.103 > 0.16.102');
    ok(/fmtStatRouteBestDate16103/.test(home) && /rideDateMs16103/.test(home), 'Datum-Helfer für Strecken-Ø');
    ok(/statRouteBestData16102/.test(home) && /renderStatRouteBest16102/.test(home), 'Daten + Renderer bleiben');
    ok(/srb-meta/.test(home) && /#statRouteBestCard \.srb-meta/.test(css), 'Meta-Zeile Markup + CSS');
    ok(/Beste Ø je Strecke/.test(home) && /Noch kein Streckenvergleich möglich/.test(home), 'Kartentitel + Leermeldung bleiben');
    ok(/isHistRouteBestAvgP16101/.test(home) && /decorateHistRouteBest16101/.test(home), 'Verlauf-Best-Ø bleibt');
    ok(/statBestCard/.test(srcIdx) && /renderStatBest1633/.test(verlauf), 'Persönliche Bestwerte bleiben');
    ok(/statWeek8Card/.test(srcIdx) && /sumWeekGoal/.test(srcIdx), 'Wochenkarten bleiben');
    ok(/Gegenüber letzter Fahrt/.test(home) && /findPrevSameRoute1698/.test(home), 'Vergleichszeilen bleiben');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    const block = home.slice(home.indexOf('statRouteBestData16102'), home.indexOf('var _renderStats16102') + 200);
    ok(block.length > 200 && !/Einladung|Wiederherstellungscode/.test(block), 'Strecken-Ø ohne Invite/Recovery');
    ok(!home.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Meta / Datum / Gleichstand ==');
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
    const b = await launch(9597, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.weekGoalMin=180; saveS();
      var now=Date.now();
      save('vt.rides',[
        {
          id:'r-coast-best', date:new Date(now-600000).toISOString(), t:55*60, dist:20000, elev:90,
          avgP:220, maxP:260, np:230, avgHr:140, maxHr:160, avgCad:90, kj:70, tss:55,
          avgSpd:34, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-coast-weak', date:new Date(now-86400000).toISOString(), t:60*60, dist:18000, elev:80,
          avgP:150, maxP:220, np:160, avgHr:125, maxHr:145, avgCad:80, kj:50, tss:40,
          avgSpd:30, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-coast-mid', date:new Date(now-172800000).toISOString(), t:50*60, dist:17000, elev:70,
          avgP:180, maxP:230, np:185, avgHr:128, maxHr:148, avgCad:82, kj:48, tss:38,
          avgSpd:31, route:'Küstenrunde Seewind', rid:'coast', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-alps-old', date:'2026-01-10T10:00:00.000Z', t:40*60, dist:10000, elev:200,
          avgP:180, maxP:240, np:190, avgHr:130, maxHr:150, avgCad:85, kj:45, tss:35,
          avgSpd:22, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-alps-new', date:'2026-12-20T10:00:00.000Z', t:42*60, dist:10500, elev:210,
          avgP:180, maxP:250, np:195, avgHr:132, maxHr:152, avgCad:86, kj:48, tss:38,
          avgSpd:23, route:'Alpenpass', rid:'alps', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-berg-hi', date:'invalid-date', t:50*60, dist:12000, elev:400,
          avgP:190, maxP:280, np:190, avgHr:135, maxHr:155, avgCad:78, kj:55, tss:45,
          avgSpd:20, route:'Bergstrasse', rid:'berg', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-berg-lo', date:new Date(now-432000000).toISOString(), t:48*60, dist:11500, elev:380,
          avgP:160, maxP:240, np:170, avgHr:128, maxHr:148, avgCad:76, kj:50, tss:40,
          avgSpd:19, route:'Bergstrasse', rid:'berg', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-solo', date:new Date(now-518400000).toISOString(), t:30*60, dist:8000, elev:50,
          avgP:300, maxP:350, np:310, avgHr:145, maxHr:165, avgCad:80, kj:40, tss:30,
          avgSpd:28, route:'Solo-Strecke', rid:'solo', mode:'free', wo:'', woDone:null, cmp:null, rank:1, of:1
        },
        {
          id:'r-noroute', date:new Date(now-604800000).toISOString(), t:20*60, dist:5000, elev:20,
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

    await b.ev("show('stats');true");
    await sleep(500);

    const ui = await b.ev(`(function(){
      var card=document.getElementById('statRouteBestCard');
      var best=document.getElementById('statBestCard');
      var week=document.getElementById('statWeek8Card');
      var list=document.getElementById('srbList');
      var empty=document.getElementById('srbEmpty');
      var rows=list?Array.prototype.map.call(list.querySelectorAll('.srb-row'),function(li){
        return {
          name:(li.querySelector('.srb-name')||{}).textContent||'',
          val:(li.querySelector('.srb-val')||{}).textContent||'',
          meta:(li.querySelector('.srb-meta')||{}).textContent||''
        };
      }):[];
      var data=typeof statRouteBestData16102==='function'?statRouteBestData16102(load('vt.rides',[])):[];
      var coast=rows.find(function(r){return /Küstenrunde/.test(r.name)});
      var alps=rows.find(function(r){return /Alpenpass/.test(r.name)});
      var berg=rows.find(function(r){return /Bergstrasse/.test(r.name)});
      var coastDate=fmtStatRouteBestDate16103(data.find(function(x){return /Küstenrunde/.test(x.name)}).bestDate);
      return {
        cardAlive:!!card,
        title:/Beste Ø je Strecke/.test((card&&card.textContent)||''),
        empty:!!empty,
        rowN:rows.length,
        rows:rows,
        dataN:data.length,
        data:data.map(function(x){return {name:x.name,bestP:Math.round(x.bestP),n:x.n,date:fmtStatRouteBestDate16103(x.bestDate)}}),
        coastOk:!!(coast&&/220\\s*W/.test(coast.val)&&/3 Fahrten/.test(coast.meta)&&coast.meta.indexOf(coastDate)>=0),
        alpsOk:!!(alps&&/180\\s*W/.test(alps.val)&&/2 Fahrten/.test(alps.meta)&&/20\\.12\\.2026/.test(alps.meta)),
        bergOk:!!(berg&&/190\\s*W/.test(berg.val)&&/2 Fahrten/.test(berg.meta)&&!/\\d{2}\\.\\d{2}\\.\\d{4}/.test(berg.meta)),
        orderOk:rows.length>=3&&/Küstenrunde/.test(rows[0].name)&&/Bergstrasse/.test(rows[1].name)&&/Alpenpass/.test(rows[2].name),
        noSolo:!rows.some(function(r){return /Solo/.test(r.name)}),
        bestAlive:!!(best&&/Persönliche Bestwerte/.test(best.textContent||'')),
        weekAlive:!!week,
        fmtEmpty:fmtStatRouteBestDate16103('')===''&&fmtStatRouteBestDate16103('nope')===''&&fmtStatRouteBestDate16103(null)==='',
        apis:{
          adj:typeof adjEffort==='function',
          touch:typeof showTouchbar1680==='function',
          time:typeof toggleTimeMode==='function',
          goCom:typeof syncGoCommunity==='function',
          catchup:typeof STRAVA_CATCHUP_MIN_START!=='undefined'&&STRAVA_CATCHUP_MIN_START===1798404600000,
          histBest:typeof decorateHistRouteBest16101==='function',
          check:typeof isHistRouteBestAvgP16101==='function',
          routeBest:typeof renderStatRouteBest16102==='function',
          fmt:typeof fmtStatRouteBestDate16103==='function'
        }
      };
    })()`);

    ok(ui && ui.cardAlive && ui.title, 'Karte «Beste Ø je Strecke» sichtbar', ui && {alive:ui.cardAlive,title:ui.title});
    ok(ui && ui.rowN === 3 && ui.dataN === 3, 'Genau drei Strecken (≥2 Fahrten)', ui && {rowN:ui.rowN,data:ui.data});
    ok(ui && ui.coastOk, 'Küste: 3 Fahrten + Datum der besten Ø', ui && ui.rows && ui.rows[0]);
    ok(ui && ui.alpsOk, 'Alpenpass: Gleichstand → neuestes Datum 20.12.2026', ui && ui.rows);
    ok(ui && ui.bergOk, 'Bergstrasse: ungültiges Best-Datum weglassen, Zeile behalten', ui && ui.rows);
    ok(ui && ui.orderOk, 'Sortierung: höchste Ø zuerst (Küste, Berg, Alpen)', ui && ui.rows);
    ok(ui && ui.noSolo, 'Solo-Strecke fehlt weiterhin', ui);
    ok(ui && ui.fmtEmpty, 'fmtStatRouteBestDate16103: leer/ungültig → leerer String');
    ok(ui && !ui.empty, 'Mit Daten keine Leermeldung', ui && {empty:ui.empty});
    ok(ui && ui.bestAlive && ui.weekAlive, 'Persönliche Bestwerte / Wochen bleiben', ui);

    const emptyUi = await b.ev(`(function(){
      save('vt.rides',[
        {id:'solo2',date:new Date().toISOString(),t:1800,dist:5000,elev:10,avgP:200,route:'Nur einmal',rid:'once',mode:'free'},
        {id:'nr2',date:new Date().toISOString(),t:1200,dist:3000,elev:5,avgP:210,route:'',rid:'',mode:'free'}
      ]);
      renderStats();
      var empty=document.getElementById('srbEmpty');
      var list=document.getElementById('srbList');
      var best=document.getElementById('statBestCard');
      return {
        emptyTxt:(empty&&empty.textContent)||'',
        noList:!list||!list.querySelector('.srb-row'),
        bestAlive:!!(best&&/Persönliche Bestwerte/.test(best.textContent||''))
      };
    })()`);
    await sleep(200);
    ok(emptyUi && /Noch kein Streckenvergleich möglich/.test(emptyUi.emptyTxt) && emptyUi.noList,
      'Leerzustand unverändert', emptyUi);
    ok(emptyUi && emptyUi.bestAlive, 'Persönliche Bestwerte bleiben im Leerzustand', emptyUi);

    ok(ui && ui.apis && ui.apis.adj && ui.apis.touch && ui.apis.time && ui.apis.goCom && ui.apis.catchup &&
      ui.apis.histBest && ui.apis.check && ui.apis.routeBest && ui.apis.fmt,
      'Anstrengung, Mitte-Menü, Zeit-Toggle, Zur Community, Catch-up, Best-APIs bleiben', ui && ui.apis);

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
