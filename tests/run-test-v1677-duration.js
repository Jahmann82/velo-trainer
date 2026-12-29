// v0.16.77: Trainingsdauer bei Freier Fahrt – Setup-Auswahl, Restzeit, Zeit erreicht
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8798;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  console.log('== Statisch ==');
  const idx = rd('index.html'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.77')), 'Version ≥0.16.77 synced in index.html & sw.js', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/id="durWrap"/.test(idx) && /id="durRow"/.test(idx), 'Setup hat #durWrap / #durRow');
  ok(/id="hDur"/.test(idx), 'Ride-HUD hat #hDur');
  ok(/function normFreeDur/.test(idx) && /FREE_DUR_OPTS\s*=\s*\[0,20,30,45,60,90\]/.test(idx), 'normFreeDur + Optionen 20–90');
  ok(/Zeit erreicht/.test(idx) && /updDurHUD/.test(idx), 'Zeit-erreicht-Logik vorhanden');
  ok(/Keine feste Dauer/.test(idx) && /Trainingsdauer/.test(idx), 'Deutsche UI-Texte (Schweizer ss)');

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
  const b = await launch(9562, { w: 390, h: 844 });
  await b.nav(U, 1800);

  console.log('== Setup Dauer ==');
  await b.ev("localStorage.clear();SEL=Object.assign({mode:'free',route:'coast',wo:{erg:'ss',cad:'pyr'},tz:0,dur:0},{});true");
  await b.ev("show('setup');true"); await sleep(300);
  let ui = await b.ev("({wrap:getComputedStyle(document.getElementById('durWrap')).display,n:document.querySelectorAll('#durRow [data-dur]').length,labs:[...document.querySelectorAll('#durRow [data-dur]')].map(e=>e.dataset.dur),sel:document.querySelector('#durRow .sel')&&document.querySelector('#durRow .sel').dataset.dur})");
  ok(ui.wrap !== 'none' && ui.n === 6 && ui.labs.join() === '0,20,30,45,60,90' && ui.sel === '0', 'Freie Fahrt: Dauer sichtbar mit 6 Optionen', ui);

  await b.ev("document.querySelector('[data-mode=erg]').click();true"); await sleep(200);
  ok(await b.ev("getComputedStyle(document.getElementById('durWrap')).display==='none'"), 'Ziel-Watt: Dauer ausgeblendet');

  await b.ev("document.querySelector('[data-mode=free]').click();true"); await sleep(200);
  await b.ev("document.querySelector('[data-dur=\"45\"]').click();true"); await sleep(200);
  const saved = await b.ev("({sel:SEL.dur,ls:JSON.parse(localStorage.getItem('vt.sel')||'{}').dur,btn:document.querySelector('#durRow .sel').dataset.dur})");
  ok(saved.sel === 45 && saved.ls === 45 && saved.btn === '45', '45 min merken in SEL + localStorage', saved);

  console.log('== Fahrt Restzeit & Ende ==');
  await b.ev("document.querySelector('[data-act=start]').click();true"); await sleep(400);
  await b.ev("R.cd=0;R.cdDone=true;updHUD();true"); await sleep(150);
  let ride = await b.ev("({dur:R.durMin,mode:R.cfg.mode,timeMode:R.timeMode,hDur:document.getElementById('hDur').textContent,show:document.getElementById('hDur').classList.contains('show'),lap:document.getElementById('hLap').textContent,hTime:document.getElementById('hTime').textContent})");
  ok(ride.dur === 45 && ride.mode === 'free' && ride.show && /noch/.test(ride.hDur) && ride.timeMode === 'elapsed' && ride.lap === 'Zeit', 'Dauer-HUD nach Start: #hDur noch, #hLap Zeit (elapsed)', ride);

  // Tippen auf Zeit: elapsed ↔ Restzeit (Standard ist elapsed, nicht Rundenzeit)
  const tog = await b.ev(`(function(){
    VT.toggleTimeMode();
    var a={mode:R.timeMode,lap:document.getElementById('hLap').textContent,hTime:document.getElementById('hTime').textContent,rem:VT.rideRemainSec()};
    VT.toggleTimeMode();
    var b={mode:R.timeMode,lap:document.getElementById('hLap').textContent};
    return {a:a,b:b};
  })()`);
  ok(tog.a.mode === 'remain' && /^Restzeit/.test(tog.a.lap) && tog.a.rem != null && /^4[45]:/.test(tog.a.hTime), 'Toggle → Restzeit: #hLap Restzeit + Rest in #hTime', tog.a);
  ok(tog.b.mode === 'elapsed' && /^Zeit/.test(tog.b.lap), 'Erneutes Tippen → zurück auf Zeit (elapsed)', tog.b);

  await b.ev("R.t=45*60-5;updHUD();true"); await sleep(100);
  ok(await b.ev("/noch 0:0[0-5]/.test(document.getElementById('hDur').textContent)"), 'Restzeit nahe 0');

  await b.ev("for(var i=0;i<80;i++)rideStep(.1);true"); await sleep(500);
  const ended = await b.ev("({done:!!(window.lastRide||curScreen==='summary'),scr:curScreen,toast:(document.getElementById('toast')||{}).textContent||'',rides:load('vt.rides',[]).length,dur:(load('vt.rides',[])[0]||{}).dur})");
  // endRide is async via setTimeout 300ms – wait a bit more if needed
  if (!ended.done) {
    await sleep(800);
  }
  const fin = await b.ev("({scr:curScreen,n:load('vt.rides',[]).length,r:load('vt.rides',[])[0],toast:document.getElementById('toast').textContent})");
  ok(fin.scr === 'summary' && fin.n >= 1 && fin.r && fin.r.dur === 45 && fin.r.t >= 45 * 60 - 2, 'Zeit erreicht → Fahrt gespeichert mit dur=45', fin);

  console.log('== Offen + Persistence ==');
  await b.ev("show('setup');true"); await sleep(200);
  ok(await b.ev("SEL.dur===45&&document.querySelector('#durRow .sel').dataset.dur==='45'"), 'Letzte Dauer 45 nach Fahrt noch gewählt');
  await b.ev("document.querySelector('[data-dur=\"0\"]').click();true"); await sleep(150);
  await b.ev("save('vt.sel',SEL);startRide({mode:'free',route:'coast',dur:0});R.cd=0;true"); await sleep(300);
  ok(await b.ev("R.durMin===0&&!document.getElementById('hDur').classList.contains('show')"), 'Offen: kein Dauer-HUD');
  await b.ev("endRide(false);true");

  // Workout darf Dauer-Setup nicht brauchen / nicht brechen
  await b.ev("SEL.mode='erg';SEL.wo.erg=(woList('erg')[0]||{}).id;show('setup');true"); await sleep(200);
  ok(await b.ev("getComputedStyle(document.getElementById('durWrap')).display==='none'"), 'Workout-Setup ohne Dauer');
  await b.ev("startRide({mode:'erg',route:'coast',wo:SEL.wo.erg});R.cd=0;true"); await sleep(300);
  ok(await b.ev("R.durMin===0&&R.wo&&R.wo.def&&R.wo.def.steps.length>0"), 'Workout startet normal ohne Dauer');
  await b.ev("endRide(false);true");

  ok(!b.errors.length, 'Keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('Ergebnis: ' + (n - fails) + '/' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
