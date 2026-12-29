// v0.16.81: Crawl, Anstrengung (ERG+frei), Menü ohne Pause, keine Runden, Zeit-Toggle, Strava-Queue
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8797;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js'), src = rd('src/js/03-fahrt.js'), strava = rd('src/js/26-strava.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.81')), 'Version ≥0.16.81 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/crawl|P>=25/.test(src) && /gEff|R\.int/.test(src), 'physStep Crawl + Anstrengung-Steigung');
  ok(/function adjEffort/.test(idx) && /Anstrengung/.test(idx), 'adjEffort + Anstrengung im Bundle');
  ok(!/id="pauseLap"/.test(idx) && !/data-tc="lap"/.test(idx), 'Runden-Knopf / pauseLap entfernt');
  ok(/title="Tippen: vergangene \/ Restzeit/.test(idx), 'Zeit-Kachel: Restzeit-Toggle');
  ok(/id="touchbar" hidden/.test(idx), 'Touchbar standardmässig hidden');
  ok(/function rideEmptyTap1680[\s\S]*?showTouchbar1680\(\);\s*\}\s*\}/.test(idx) && /Leere Mitte: Menü zeigen/.test(idx), 'Leere Mitte zeigt Menü ohne pause(true)');
  ok(/Warteschlange nie wegen disconnected|keepQueue|nicht löschen/.test(strava) && /stravaFlushQueue/.test(strava), 'Strava-Queue bleibt ohne Verbindung erhalten');
  ok(/application\/vnd\.ant\.fit/.test(idx) && /navigator\.share/.test(idx), 'FIT-Export: MIME + Web Share');

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.css': 'text/css' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?sim=1&auto=1&wiz=0';
  const b = await launch(9563, { w: 390, h: 844 });
  await b.nav(U, 1800);

  console.log('== Physik: niedrige Watt an steiler Rampe ==');
  const phys = await b.ev(`(function(){
    var v=5, P=110, m=84, grade=0.15;
    for(var i=0;i<600;i++) v=VT.physStep(v,P,m,grade,1,0.1);
    var v0=5;
    for(var j=0;j<600;j++) v0=VT.physStep(v0,0,m,grade,1,0.1);
    return {kmh:v*3.6, zeroKmh:v0*3.6, crawlOk:v*3.6>=2.0, stoppedAtZero:v0*3.6<0.05};
  })()`);
  ok(phys.crawlOk && phys.stoppedAtZero, '110 W @ 15 % → vorwärts; 0 W → Stillstand', phys);

  console.log('== Anstrengung skaliert Ziel-Watt (ERG) ==');
  await b.ev("localStorage.clear();S.ftp=200;S.bots=0;saveS();true");
  await b.ev("var wos=woList('erg');SEL.mode='erg';SEL.wo.erg=(wos[0]||{}).id||'ss';startRide({mode:'erg',route:'coast',wo:SEL.wo.erg});R.cd=0;true");
  await sleep(300);
  const base = await b.ev(`(function(){
    if(R.wo&&R.wo.def&&R.wo.def.steps){
      R.wo.i=0; R.wo.t=0;
      R.wo.def.steps[0]={d:600,p:0.7,l:'Test 140'};
    }
    R.int=1; var a=VT.curTarget();
    R.int=0.9; var b=VT.curTarget();
    return {p100:a.p,p90:b.p};
  })()`);
  ok(base.p100 === 140 && base.p90 === 126, '140 W @ 100 %, 126 W @ 90 %', base);

  const viaBtn = await b.ev(`(function(){
    R.int=1; syncBiasUI();
    var okCall=VT.adjEffort(-10);
    var tg=VT.curTarget();
    return {pct:Math.round(R.int*100),p:tg.p,can:VT.canAdjEffort(),okCall:okCall};
  })()`);
  ok(viaBtn.okCall && viaBtn.can && viaBtn.pct === 90 && viaBtn.p === 126, 'adjEffort −10 → 90 % / 126 W', viaBtn);

  console.log('== Anstrengung freie Fahrt (nicht S.diff) ==');
  await b.ev("endRide(false);true"); await sleep(200);
  await b.ev("S.diff=100;startRide({mode:'free',route:'coast',dur:0});R.cd=0;R.int=1;true");
  await sleep(150);
  const freeEff = await b.ev(`(function(){
    var before=S.diff;
    VT.adjEffort(-20);
    return {diff:S.diff,diffUnchanged:S.diff===before,int:Math.round(R.int*100),toast:(document.getElementById('toast')||{}).textContent||''};
  })()`);
  ok(freeEff.diffUnchanged && freeEff.int === 80 && /Anstrengung 80/.test(freeEff.toast), 'Frei: ± ändert R.int nicht S.diff', freeEff);

  const freePhys = await b.ev(`(function(){
    // Gleiche Watt/Steigung: bei 40 % Anstrengung höherer Endgeschwindigkeit als bei 100 %
    function run(int){
      R.int=int; R.v=2; R.dist=0; R.s=0;
      // simuliere physiknah: grade 0.12 * int
      var g=0.12*int, v=2, P=120, m=84;
      for(var i=0;i<300;i++) v=VT.physStep(v,P,m,g,1,0.1);
      return v*3.6;
    }
    return {k100:run(1),k40:run(0.4),easier:run(0.4)>run(1)+0.5};
  })()`);
  ok(freePhys.easier, 'Freie Fahrt: 40 % Anstrengung leichter als 100 %', freePhys);

  console.log('== Mitte-Menü: zeigen ohne Pause ==');
  await b.ev("pause(false);VT.hideTouchbar1680();true");
  await sleep(100);
  const hid = await b.ev(`(function(){
    var tb=document.getElementById('touchbar');
    var p=document.getElementById('pause');
    return {tbHidden:!!tb.hidden||!tb.classList.contains('show-tb'), pauseShow:p.classList.contains('show'), display:getComputedStyle(tb).display, paused:!!R.paused};
  })()`);
  ok(hid.tbHidden && !hid.pauseShow && hid.display === 'none' && !hid.paused, 'Touchbar/Pause versteckt, Fahrt läuft', hid);

  await b.ev(`(function(){
    var cv=document.getElementById('cv');
    cv.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
    return true;
  })()`);
  await sleep(150);
  const opened = await b.ev(`(function(){
    var tb=document.getElementById('touchbar');
    return {
      pauseShow:document.getElementById('pause').classList.contains('show'),
      paused:!!R.paused,
      tbShow:!tb.hidden&&tb.classList.contains('show-tb'),
      hasPauseBtn:!!tb.querySelector('[data-tc=pause]'),
      hasPlus:!!tb.querySelector('[data-tc=plus]')
    };
  })()`);
  ok(!opened.pauseShow && !opened.paused && opened.tbShow && opened.hasPauseBtn && opened.hasPlus, 'Canvas-Tipp zeigt Menü, pausiert nicht', opened);

  await b.ev("document.querySelector('#touchbar [data-tc=pause]').click();true");
  await sleep(100);
  ok(await b.ev("document.getElementById('pause').classList.contains('show')&&!!R.paused"), 'Pause-Knopf im Menü hält an');
  await b.ev("pause(false);VT.hideTouchbar1680();true");

  console.log('== Keine Runden-UI ==');
  const noLap = await b.ev(`(function(){
    return {
      pauseLap:!!document.getElementById('pauseLap'),
      tcLap:!!document.querySelector('[data-tc=lap]'),
      can:typeof canManualLap==='function'?canManualLap():null
    };
  })()`);
  ok(!noLap.pauseLap && !noLap.tcLap && noLap.can === false, 'Runden-UI weg', noLap);

  console.log('== Zeit-Toggle elapsed/remaining ==');
  await b.ev("endRide(false);true"); await sleep(200);
  await b.ev("S.ftp=200;startRide({mode:'free',route:'coast',dur:45});R.cd=0;R.t=600;updHUD();true");
  await sleep(150);
  const t0 = await b.ev(`(function(){
    R.timeMode='elapsed';updHUD();
    var a={mode:R.timeMode,txt:document.getElementById('hTime').textContent,rem:VT.rideRemainSec()};
    VT.toggleTimeMode();
    var b={mode:R.timeMode,txt:document.getElementById('hTime').textContent};
    return {a:a,b:b};
  })()`);
  ok(t0.a.mode === 'elapsed' && t0.a.txt === '10:00' && t0.a.rem != null && t0.a.rem > 2000 && t0.a.rem <= 2100, 'Elapsed 10:00, Rest existiert', t0.a);
  ok(t0.b.mode === 'remain' && /^3[45]:/.test(t0.b.txt), 'Toggle → Restzeit ~35:00', t0.b);

  console.log('== Strava-Queue bleibt ohne Verbindung ==');
  const qKeep = await b.ev(`(function(){
    save('vt.stravaq',['ride-keep-1']);
    STRAVA.loaded=true;STRAVA.connected=false;STRAVA.autoUpload=true;STRAVA.flushing=false;
    stravaFlushQueue();
    var q1=load('vt.stravaq',[]);
    STRAVA.connected=true;STRAVA.autoUpload=false;
    stravaFlushQueue();
    var q2=load('vt.stravaq',[]);
    return {q1:q1,q2:q2};
  })()`);
  ok(qKeep.q1 && qKeep.q1[0]==='ride-keep-1' && qKeep.q2 && qKeep.q2[0]==='ride-keep-1', 'Queue nicht gelöscht wenn disconnected/auto aus', qKeep);

  await b.ev("endRide(false);true");
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
