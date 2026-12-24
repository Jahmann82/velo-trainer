
const { launch, sleep } = require('./lib-cdp');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(9399);
  await b.size(412, 891, 2, true);
  await b.nav('http://localhost:8765/index.html?wiz=0'); await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html?wiz=0');
  await b.ev("window.__bt=0;if(navigator.bluetooth)navigator.bluetooth.requestDevice=function(){window.__bt++;return Promise.reject(new Error('x'))};true");
  ok(await b.ev("(()=>{var e=document.getElementById('demoBtn');if(!e)return false;var r=e.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(e).display!=='none'})()"), 'Demo-Knopf auf Start sichtbar');
  await b.ev("document.getElementById('demoBtn').click();true");
  // 3 s Countdown + ~3 s Fahrt bei 25 km/h ≈ 21 m; auf langsamen Runnern knapp unter der Schwelle dist>20.
  for (let i = 0; i < 40; i++) { await sleep(250); if (await b.ev("!!(R&&R.dist>20)")) break; }
  const st = JSON.parse(await b.ev("JSON.stringify({scr:curScreen,demo:!!(R&&R.cfg.demo),dist:R&&R.dist,v:R&&R.v*3.6,bt:window.__bt,bar:getComputedStyle(document.getElementById('demoBar')).display,sim:sim.on,body:document.body.className})"));
  console.log(JSON.stringify(st));
  ok(st.scr === 'ride' && st.demo, 'Demo startet direkt in die Fahrt');
  ok(st.bt === 0, 'kein Bluetooth-Dialog');
  ok(st.dist > 20, 'Fahrer fährt von selbst (dist=' + Math.round(st.dist) + ')');
  ok(Math.abs(st.v - 25) < 2, 'Tempo normal ~25 km/h (' + st.v.toFixed(1) + ')');
  ok(st.bar === 'flex', 'Demo-Leiste sichtbar');
  // Leiste verdeckt weder Fahrer noch Daten?
  const box = JSON.parse(await b.ev("(()=>{var r=e=>e.getBoundingClientRect();var d=r(document.getElementById('demoBar')),p=r(document.getElementById('prof')),tb=r(document.querySelector('#ride .topbar'));return JSON.stringify({d:[d.left,d.top,d.right,d.bottom],p:[p.top],tb:[tb.bottom],W:innerWidth,H:innerHeight})})()"));
  console.log(JSON.stringify(box));
  ok(box.d[0] >= 0 && box.d[2] <= box.W && box.d[3] <= box.p[0] + 1 && box.d[1] > box.H * 0.55, 'Leiste unten, über dem Profil, nicht über Fahrer/Daten');
  await b.shot(__dirname + '/../tests/shots/v161-demo-412x891.png');
  // Tempo-Regler
  await b.ev("(()=>{var s=document.getElementById('demoSpd');s.value=45;s.dispatchEvent(new Event('input'))})();true"); await sleep(3000);
  const fast = JSON.parse(await b.ev("JSON.stringify({v:R.v*3.6,lbl:document.getElementById('demoKmh').textContent})"));
  ok(Math.abs(fast.v - 45) < 3 && fast.lbl === '45 km/h', 'Regler schnell (' + fast.v.toFixed(1) + ' km/h, ' + fast.lbl + ')');
  await b.ev("(()=>{var s=document.getElementById('demoSpd');s.value=12;s.dispatchEvent(new Event('input'))})();true"); await sleep(3000);
  const slow = +await b.ev("R.v*3.6"); ok(Math.abs(slow - 12) < 2, 'Regler langsam (' + slow.toFixed(1) + ' km/h)');
  // Pause
  await b.ev("document.getElementById('demoPause').click();true"); await sleep(300);
  const d0 = +await b.ev("R.dist"); await sleep(1500); const d1 = +await b.ev("R.dist");
  ok(await b.ev("R.paused") && Math.abs(d1 - d0) < 0.01, 'Pause hält an');
  await b.ev("document.getElementById('demoPause').click();true"); await sleep(1500);
  ok(!(await b.ev("R.paused")) && (+await b.ev("R.dist")) > d1 + 1, 'Weiter nach Pause');
  // Beenden über ✕: nichts gespeichert
  await b.ev("endRide(true);true"); await sleep(500); // auch «speichern» darf bei Demo nicht speichern
  const after = JSON.parse(await b.ev("JSON.stringify({scr:curScreen,rides:load('vt.rides',[]).length,keys:Object.keys(localStorage).filter(k=>/^vt\\.ride\\./.test(k)).length,demo:DEMO.on,cls:document.body.classList.contains('demo'),sim:sim.on,bar:getComputedStyle(document.getElementById('demoBar')).display})"));
  console.log(JSON.stringify(after));
  ok(after.rides === 0 && after.keys === 0, 'Demo nicht gespeichert');
  ok(after.scr === 'home' && !after.demo && !after.cls && after.bar === 'none', 'zurück zum Start, Demo aus');
  ok(after.sim === false, 'Simulator unverändert aus');
  // zweite Demo, Beenden über ✕
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(2500);
  await b.ev("document.getElementById('demoEnd').click();true"); await sleep(400);
  ok(await b.ev("curScreen==='home'&&load('vt.rides',[]).length===0&&!DEMO.on"), '✕ beendet ohne Speichern');
  // normale Simulator-Fahrt speichert weiterhin
  await b.ev("sim.on=true;sim.power=200;VT.startRide({mode:'free',route:'coast'});R.cd=0;true"); await sleep(3000);
  await b.ev("endRide(true);true"); await sleep(400);
  ok(await b.ev("load('vt.rides',[]).length===1"), 'normale Fahrt wird weiterhin gespeichert');
  ok(b.errors.length === 0, 'keine JS-Fehler ' + JSON.stringify(b.errors).slice(0, 300));
  b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
