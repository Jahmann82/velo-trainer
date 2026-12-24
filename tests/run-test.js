// CDP-Test für Velo-Trainer (headless Chrome, Simulator)
const { spawn } = require('child_process');
const fs = require('fs');
const OUT = __dirname + '/../tests/shots';
fs.mkdirSync(OUT, { recursive: true });
const errors = [], logs = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu-sandbox', '--remote-debugging-port=9333', '--user-data-dir=/tmp/vt-chrome-' + Date.now(), '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 80; i++) { try { list = await (await fetch('http://127.0.0.1:9333/json')).json(); if (list && list.length) break; } catch (e) {} await sleep(250); }
  if (!list || !list.length) throw new Error('Chrome DevTools nicht erreichbar auf Port 9333');
  const page = list.find(p => p.type === 'page');
  if (!page) throw new Error('Keine Chrome-Seite auf Port 9333');
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled') { const s = m.params.type + ' ' + m.params.args.map(a => a.value ?? a.description).join(' '); logs.push(s); if (m.params.type === 'error') errors.push(s); }
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text + ' ' + (m.params.entry.url||''));
  };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(expr + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + name + '.png', Buffer.from(r.result.data, 'base64')); };
  const key = async (k, code) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: code || k, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 }[k] || 0, text: k === 'Enter' ? '\r' : undefined }); await sleep(120); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' });
  await sleep(1500);
  const res = {}; globalThis.RES = res;
  res.href = await ev('location.href+" "+document.title'); res.secure = await ev('window.isSecureContext'); res.bt = await ev('!!navigator.bluetooth');
  await shot('01-home');
  // Tastatur-Navigation: Fokus auf "Fahrt starten" -> Enter
  res.focus0 = await ev('document.activeElement.textContent');
  await key('ArrowDown'); res.focus1 = await ev('document.activeElement.textContent');
  await key('ArrowUp'); await key('Enter'); res.afterEnter = await ev('curScreen');
  // Modus ERG wählen per Tastatur: ArrowRight vom fokussierten Modus
  await key('ArrowRight'); await key('Enter'); res.modeSel = await ev('SEL.mode');
  await key('ArrowDown'); await key('ArrowDown'); res.focusWo = await ev('document.activeElement.textContent');
  await ev("SEL.wo.erg='short';renderSetup();true");
  await shot('02-setup');
  await key('Escape'); res.afterEsc = await ev('curScreen');
  // ERG-Workout kurz, Zeitraffer
  await ev("VT.setTS(10);VT.startRide({mode:'erg',route:'coast',wo:'short'});true");
  await sleep(4000);
  res.erg1 = await ev('({t:Math.round(R.t),step:R.wo.i,dist:Math.round(R.dist),v:+(R.v*3.6).toFixed(1),bots:R.bots.map(b=>Math.round(b.dist)),p:VT.cur("power").v,cmpl:Math.round(R.wo.ok/R.wo.n*100)})');
  await ev('VT.setTS(1);true'); await sleep(1200);
  await shot('03-ride-erg-coast');
  await ev('VT.setTS(60);true'); await sleep(19000); await ev('VT.setTS(1);true');
  res.erg2 = await ev('({t:Math.round(R.t),done:R.wo.done,step:R.wo.i,steps:R.wo.def.steps.length,cmpl:Math.round(R.wo.ok/R.wo.n*100),dist:Math.round(R.dist),lap:Math.floor(R.dist/R.route.len)+1})');
  // Pause per Esc, dann Beenden & speichern per Tastatur
  await key('Escape'); res.paused = await ev('R.paused');
  await shot('04-pause');
  for (let i = 0; i < 12 && !/speichern/i.test(await ev('document.activeElement.textContent')); i++) await key('ArrowDown'); res.pauseFocus = await ev('document.activeElement.textContent'); await key('Enter');
  await sleep(500); res.afterEnd = await ev('curScreen'); res.summary = await ev('lastRide');
  await shot('05-summary');
  // Alpenpass freie Fahrt, an den Anstieg springen
  await ev("VT.startRide({mode:'free',route:'alp'});R.dist=5200;R.s=5200;R.bots.forEach((b,i)=>{b.dist=5200+[-6,14,25,40,60][i]});R.lastElev=VT.ROUTES.alp.el[1040];true");
  await sleep(2500);
  res.alp = await ev('({grade:+(VT.ROUTES.alp.gr[Math.floor(R.s/5)]*100).toFixed(1),v:+(R.v*3.6).toFixed(1),p:VT.cur("power").v,elev:Math.round(R.lastElev)})');
  await shot('06-ride-alp-free');
  // Kadenz-Training
  await ev("VT.endRide(false);VT.startRide({mode:'cad',route:'alp',wo:'pyr'});true"); await ev('VT.setTS(15);true'); await sleep(2500); await ev('VT.setTS(1);true'); await sleep(1000);
  res.cad = await ev('({t:Math.round(R.t),step:R.wo.i,cad:VT.cur("cad").v,cmpl:Math.round(R.wo.ok/R.wo.n*100)})');
  await shot('07-ride-cad');
  await ev('VT.endRide(false);true');
  // Grafik-Stresstest: alle Positionen beider Routen rendern
  res.renderAll = await ev("(()=>{let n=0;for(const k of ['coast','alp']){VT.startRide({mode:'free',route:k});const L=VT.ROUTES[k].len;for(let s=0;s<L;s+=37){R.dist=s;R.s=s;VT.render();n++}VT.endRide(false)}return n})()");
  // Sensoren & Einstellungen
  await ev("VT.show('sensors');true"); await sleep(300); await shot('08-sensors');
  await ev("VT.show('settings');true"); await sleep(300); await shot('09-settings');
  await ev("VT.show('history');true"); await sleep(300); await shot('10-history');
  res.rides = await ev("JSON.parse(localStorage.getItem('vt.rides')).length");
  // Performance: Frames pro Sekunde in der Fahrt
  await ev("VT.startRide({mode:'free',route:'coast'});true"); await sleep(800);
  res.fps = await ev("new Promise(r=>{let n=0,t0=performance.now();function f(){n++;if(performance.now()-t0<2000)requestAnimationFrame(f);else r(Math.round(n/2))}requestAnimationFrame(f)})");
  res.renderMs = await ev("(()=>{const t0=performance.now();for(let i=0;i<30;i++)VT.render();return +((performance.now()-t0)/30).toFixed(1)})()");
  // Garmin-Pedale: Cycling-Power-Parser (Kadenz aus Kurbelumdrehungen, Überlauf, 0 nach 3 s)
  const cpTest = () => { VT.sim.on = false; function mk(f, p, revs, time) { const o = f & 1 ? 1 : 0; const b = new DataView(new ArrayBuffer(8 + o)); b.setUint16(0, f, true); b.setInt16(2, p, true); if (o) b.setUint8(4, 50); b.setUint16(4 + o, revs, true); b.setUint16(6 + o, time, true); return b; }
    crank.cp = null; parseCPM(mk(0x20, 200, 65534, 64000)); parseCPM(mk(0x20, 205, 0, (64000 + 1365) % 65536)); const c1 = Math.round(VT.cur('cad').v), p1 = VT.cur('power').v;
    parseCPM(mk(0x21, 210, 1, (64000 + 1365 + 683) % 65536)); const c2 = Math.round(VT.cur('cad').v);
    parseCPM(mk(0x21, 0, 1, (64000 + 2048) % 65536)); const c3 = Math.round(VT.cur('cad').v);
    crank.cp.move -= 3500; parseCPM(mk(0x21, 0, 1, (64000 + 2048) % 65536)); const c4 = VT.cur('cad').v;
    VT.sim.on = true; return { rollover90: c1, power: p1, withBalance88: c2, holdLast: c3, zeroAfter3s: c4 }; };
  res.cp = await ev('(' + cpTest.toString() + ')()');
  // Ziel-Watt-Hinweis ohne Smart-Trainer
  await ev("VT.endRide(false);VT.sim.auto=false;VT.sim.power=60;VT.startRide({mode:'erg',route:'coast',wo:'ss'});VT.setTS(3);true");
  await sleep(4500); await ev('VT.setTS(1);true'); await sleep(800);
  res.cue = await ev("({cls:document.querySelector('#hCue').className,txt:document.querySelector('#hCue').textContent})");
  await shot('11-ride-zielwatt-hinweis');
  await ev('VT.endRide(false);VT.sim.auto=true;true');
  res.errors = errors; res.warnLogs = logs.filter(l => !l.startsWith('log')).slice(0, 10);
  console.log(JSON.stringify(res, null, 1));
  ws.close(); chrome.kill(); require('child_process').execSync('pkill -f vt-chrome[-] || true'); /*pkillOwn*/
  process.exit(0);
})().catch(e => { console.error("TESTFEHLER", JSON.stringify(globalThis.RES), e.message.slice(0,300), JSON.stringify(errors).slice(0,3000)); process.exit(1); });
