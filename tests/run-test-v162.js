const { launch, sleep } = require('./lib-cdp');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const b = await launch(9412);
  await b.size(412, 891, 2, true);
  await b.nav('http://localhost:8765/index.html?wiz=0'); await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html?wiz=0');
  const J = async x => JSON.parse(await b.ev('JSON.stringify(' + x + ')'));
  const st = () => J("({built:SND.built,state:SND.state,acs:SND.ac&&SND.ac.state,mg:SND.master&&SND.master.gain.value,fx:SND.fx&&SND.fx.gain.value,mu:SND.mu&&SND.mu.gain.value,btn:(document.getElementById('sndBtn')||{}).textContent,AU:AU})");
  let s = await st(); ok(!s.built && s.state === 'aus', 'vor dem Tippen kein Ton aufgebaut ' + JSON.stringify(s));
  // Einstellungen: Ton-Regler vorhanden
  await b.ev("show('settings');true"); await sleep(400);
  const rows = await b.ev("document.getElementById('setRows').innerText");
  ok(/Fahrgeräusche/.test(rows) && /Lautstärke Geräusche/.test(rows) && /Hintergrundmusik/.test(rows) && /Lautstärke Musik/.test(rows), 'Einstellungen: Geräusche/Musik mit Lautstärke');
  await b.ev("document.getElementById('s-aumuv-m').click();true"); await sleep(200);
  await b.ev("document.getElementById('s-aufxv-p').click();true"); await sleep(200);
  let ls = await J("load('vt.audio',null)"); ok(ls && ls.muv === 4 && ls.fxv === 7, 'Lautstärken geändert und in vt.audio gespeichert ' + JSON.stringify(ls));
  await b.shot(__dirname + '/../tests/shots/v162-audio-412x891.png');
  await b.nav('http://localhost:8765/index.html?wiz=0'); await sleep(1200);
  ls = await J("AU"); ok(ls.muv === 4 && ls.fxv === 7, 'Lautstärken nach Neuladen gemerkt');
  // Demo starten (Tippen)
  await b.ev("demoStart();true"); await sleep(3500);
  s = await st(); console.log(JSON.stringify(s));
  ok(s.built && s.state === 'an' && s.acs === 'running', 'Demo: Ton startet nach Tippen');
  ok(s.mg > 0.8, 'Master hörbar (' + s.mg.toFixed(2) + ')');
  ok(Math.abs(s.fx - 0.7) < 0.05 && Math.abs(s.mu - 0.9 * 0.4) < 0.05, 'Lautstärken wirken (fx ' + s.fx.toFixed(2) + ', mu ' + s.mu.toFixed(2) + ')');
  const lv = await J("({w:SND.windG.gain.value,r:SND.rollG.gain.value,c:SND.chainG.gain.value,wat:SND.watG.gain.value,kind:sndAmbKind(),bar:SND.bar})");
  console.log(JSON.stringify(lv));
  ok(lv.w > 0.05 && lv.r > 0.02 && lv.c > 0.005 && lv.bar >= 1, 'Wind/Reifen/Kette aktiv, Musik plant Takte');
  ok(lv.kind === 'sea' && lv.wat > 0.1, 'Küste: Meeresrauschen');
  await b.shot(__dirname + '/../tests/shots/v162-ride-412x891.png');
  // Knopf verdeckt nichts
  const bx = await J("(()=>{var r=e=>{var q=e.getBoundingClientRect();return [q.left,q.top,q.right,q.bottom]};var o=(a,c)=>!(a[2]<=c[0]||c[2]<=a[0]||a[3]<=c[1]||c[3]<=a[1]);var s=r(document.getElementById('sndBtn'));var ids=['demoBar','prof','hBots','hSim','woList','woListChip','tSeg'];var hit=ids.filter(i=>{var e=document.getElementById(i);return e&&e.offsetParent!==null&&getComputedStyle(e).display!=='none'&&o(s,r(e))});var tb=r(document.querySelector('#ride .topbar'));return {s:s,hit:hit,belowTop:s[1]>tb[3]+4,right:s[0]>innerWidth/2&&s[2]<=innerWidth,W:innerWidth}})()");
  console.log(JSON.stringify(bx));
  ok(bx.hit.length === 0 && bx.right && bx.belowTop, 'Stummschalt-Knopf frei platziert');
  // Stumm
  await b.ev("document.getElementById('sndBtn').click();true"); await sleep(2200); /* Master-Fade tau=.5: nach 1.5 s liegt mg knapp unter .05 und kann auf langsamen Runnern knapp darüber bleiben */
  s = await st(); ok(s.state === 'stumm' && s.mg < 0.05 && s.btn === '🔇', 'Stumm per Knopf');
  ok((await J("load('vt.audio',null)")).mute === 1, 'Stumm gemerkt');
  await b.ev("document.getElementById('sndBtn').click();true"); await sleep(2000);
  s = await st(); ok(s.state === 'an' && s.mg > 0.8, 'Ton wieder an');
  // Pause
  await b.ev("document.getElementById('demoPause').click();true"); await sleep(1600);
  s = await st(); ok(s.state === 'pause' && s.mg < 0.05, 'Pause blendet Ton aus');
  await b.ev("document.getElementById('demoPause').click();true"); await sleep(2200);
  s = await st(); ok(s.state === 'an' && s.mg > 0.8, 'Weiter: Ton wieder da');
  // Hintergrund
  await b.send('Emulation.setPageVisibilityOverride', { visibility: 'hidden' }).catch(()=>{});
  await b.ev("SND.hidden=true;SND.apply();true"); await sleep(1600);
  s = await st(); ok(s.mg < 0.05, 'Hintergrund: Ton aus');
  await b.ev("SND.hidden=false;SND.apply();true"); await sleep(2200);
  // Ende
  await b.ev("document.getElementById('demoEnd').click();true"); await sleep(1600);
  s = await st(); ok(s.state === 'aus' && s.mg < 0.05 && (await b.ev("getComputedStyle(document.getElementById('sndBtn')).display")) === 'none', 'Ende: Ton aus, Knopf weg');
  // normale Fahrt (Simulator)
  await b.ev("sim.on=true;sim.power=200;startRide({mode:'free',route:'see'});R.cd=0;true"); await sleep(4000);
  s = await st(); ok(s.state === 'an' && s.mg > 0.8, 'normale Fahrt: Ton an');
  ok((await b.ev("sndAmbKind()")) === 'lake', 'See: Umgebung See');
  await b.ev("R.route=ROUTES.alp;true"); ok((await b.ev("sndAmbKind()")) === 'birds', 'Alpen: Vögel');
  // Musik aus per Einstellung während Fahrt
  await b.ev("AU.mu=0;SND.apply(true);true"); await sleep(500); s = await st(); ok(s.mu < 0.02 && s.fx > 0.5, 'Musik aus, Geräusche bleiben');
  await b.ev("endRide(false);true"); await sleep(300);
  ok(b.errors.length === 0, 'keine JS-Fehler ' + JSON.stringify(b.errors).slice(0, 300));
  b.close(); console.log(fails ? 'FAILED ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
