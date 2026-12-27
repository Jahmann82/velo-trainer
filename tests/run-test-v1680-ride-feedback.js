// v0.16.80: Steigung-Crawl, Anstrengung→Ziel-Watt, Pause-Menü erst nach Mitte-Tipp, keine Runden, Zeit-Toggle
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8797;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js'), src = rd('src/js/03-fahrt.js');
  const mIdx = idx.match(/var VERSION='v(0\.16\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && mIdx[1] === '0.16.80'), 'Version 0.16.80 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/crawl|P>=25/.test(src) && /physStep/.test(src), 'physStep hat Crawl-Floor bei Leistung');
  ok(/Anstrengung/.test(idx) && /toggleTimeMode/.test(idx), 'Anstrengung + Zeit-Toggle im Bundle');
  ok(!/id="pauseLap"/.test(idx) && !/data-tc="lap"/.test(idx), 'Runden-Knopf / pauseLap entfernt');
  ok(/title="Tippen: vergangene \/ Restzeit/.test(idx), 'Zeit-Kachel: Restzeit-Toggle');
  ok(/touchbar[\s\S]*?hidden/.test(idx) || /id="touchbar" hidden/.test(idx), 'Touchbar standardmässig hidden');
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

  console.log('== Anstrengung skaliert Ziel-Watt ==');
  await b.ev("localStorage.clear();S.ftp=200;S.bots=0;saveS();true");
  await b.ev("var wos=woList('erg');SEL.mode='erg';SEL.wo.erg=(wos[0]||{}).id||'ss';startRide({mode:'erg',route:'coast',wo:SEL.wo.erg});R.cd=0;true");
  await sleep(300);
  const base = await b.ev(`(function(){
    R.int=1; var t=VT.curTarget();
    // Force a known step with p such that target is 140 at FTP 200 → p=0.7
    if(R.wo&&R.wo.def&&R.wo.def.steps){
      R.wo.i=0; R.wo.t=0;
      R.wo.def.steps[0]={d:600,p:0.7,l:'Test 140'};
    }
    var t100=VT.curTarget();
    VT.adjWoBias(0); // reset 100
    R.int=1; var a=VT.curTarget();
    R.int=0.9; var b=VT.curTarget();
    return {p100:a.p,p90:b.p,raw:t100.p};
  })()`);
  ok(base.p100 === 140 && base.p90 === 126, '140 W @ 100 %, 126 W @ 90 %', base);

  const ui = await b.ev(`(function(){
    R.int=1; syncBiasUI(); updHUD();
    var before=document.getElementById('zbTgt')&&document.getElementById('zbTgt').textContent;
    VT.adjWoBias(-10);
    updHUD();
    var after=document.getElementById('zbTgt')&&document.getElementById('zbTgt').textContent;
    var pct=Math.round((R.int||1)*100);
    var show=document.getElementById('woBias')&&document.getElementById('woBias').classList.contains('show');
    return {pct:pct,before:before,after:after,show:show,pe:getComputedStyle(document.getElementById('hWo')).pointerEvents};
  })()`);
  ok(ui.pct === 90 && ui.show && /126/.test(ui.after||''), 'UI Anstrengung 90 % zeigt 126 W', ui);

  console.log('== Mitte-Menü versteckt bis Canvas-Tipp ==');
  await b.ev("pause(false);VT.hideTouchbar1680();true");
  await sleep(100);
  const hid = await b.ev(`(function(){
    var tb=document.getElementById('touchbar');
    var p=document.getElementById('pause');
    return {tbHidden:!!tb.hidden||!tb.classList.contains('show-tb'), pauseShow:p.classList.contains('show'), display:getComputedStyle(tb).display};
  })()`);
  ok(hid.tbHidden && !hid.pauseShow && hid.display === 'none', 'Touchbar/Pause versteckt', hid);

  await b.ev(`(function(){
    var cv=document.getElementById('cv');
    cv.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}));
    return true;
  })()`);
  await sleep(150);
  const opened = await b.ev(`(function(){
    return {pauseShow:document.getElementById('pause').classList.contains('show')};
  })()`);
  ok(opened.pauseShow, 'Canvas-Tipp öffnet Pause-Menü', opened);
  await b.ev("pause(false);true");

  console.log('== Keine Runden-UI ==');
  const noLap = await b.ev(`(function(){
    return {
      pauseLap:!!document.getElementById('pauseLap'),
      tcLap:!!document.querySelector('[data-tc=lap]'),
      can:typeof canManualLap==='function'?canManualLap():null,
      hLap:(document.getElementById('hLap')||{}).textContent||''
    };
  })()`);
  ok(!noLap.pauseLap && !noLap.tcLap && noLap.can === false && !/Runde/.test(noLap.hLap), 'Runden-UI weg', noLap);

  console.log('== Zeit-Toggle elapsed/remaining ==');
  await b.ev("endRide(false);true");
  await sleep(200);
  await b.ev("S.ftp=200;startRide({mode:'free',route:'coast',dur:45});R.cd=0;R.t=600;updHUD();true");
  await sleep(150);
  const t0 = await b.ev(`(function(){
    R.timeMode='elapsed';updHUD();
    var a={mode:R.timeMode,txt:document.getElementById('hTime').textContent,sub:document.getElementById('hLap').textContent,rem:VT.rideRemainSec()};
    VT.toggleTimeMode();
    var b={mode:R.timeMode,txt:document.getElementById('hTime').textContent,sub:document.getElementById('hLap').textContent};
    return {a:a,b:b};
  })()`);
  ok(t0.a.mode === 'elapsed' && t0.a.txt === '10:00' && t0.a.rem != null && t0.a.rem > 2000 && t0.a.rem <= 2100, 'Elapsed 10:00, Rest existiert', t0.a);
  ok(t0.b.mode === 'remain' && /^3[45]:/.test(t0.b.txt), 'Toggle → Restzeit ~35:00', t0.b);

  await b.ev("endRide(false);true");
  console.log('== Fertig: ' + n + ' Checks, ' + fails + ' Fehler ==');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
