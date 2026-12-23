// M2-Test: Import, Editor, Runden/Segmente, FTP-Test, Verlauf/Detail, FIT-Export
const { spawn } = require('child_process');
const fs = require('fs');
const OUT = __dirname + '/../tests/shots'; const FO = __dirname + '/../tests/out';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(FO, { recursive: true });
const errors = [], logs = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ZWO = '<workout_file><author>Test</author><name>Zwift Test 2x5</name><sportType>bike</sportType><workout><Warmup Duration="300" PowerLow="0.45" PowerHigh="0.70"/><IntervalsT Repeat="2" OnDuration="300" OffDuration="120" OnPower="0.95" OffPower="0.55" Cadence="90"/><SteadyState Duration="240" Power="0.80"/><FreeRide Duration="60"/><Cooldown Duration="180" PowerLow="0.60" PowerHigh="0.40"/></workout></workout_file>';
const ERG = '[COURSE HEADER]\nVERSION = 2\nUNITS = ENGLISH\nDESCRIPTION = ERG Test\nFTP = 250\nMINUTES WATTS\n[END COURSE HEADER]\n[COURSE DATA]\n0 125\n5 175\n5 250\n10 250\n10 125\n12 125\n[END COURSE DATA]\n';
const MRC = '[COURSE HEADER]\nVERSION = 2\nUNITS = ENGLISH\nDESCRIPTION = MRC Test\nMINUTES PERCENT\n[END COURSE HEADER]\n[COURSE DATA]\n0.00\t50\n5.00\t70\n5.00\t100\n10.00\t100\n10.00\t50\n12.00\t50\n[END COURSE DATA]\n';
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9334', '--user-data-dir=/tmp/vt-chrome-m2-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9334/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page');
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') errors.push('LOG ' + m.params.entry.text); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (expr) => { const r = await send('Runtime.evaluate', { expression: expr, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(expr.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (name) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + name + '.png', Buffer.from(r.result.data, 'base64')); };
  const key = async (k) => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key: k, code: k.length === 1 ? 'Key' + k.toUpperCase() : k, windowsVirtualKeyCode: { Enter: 13, Escape: 27, ArrowDown: 40, ArrowUp: 38, ArrowLeft: 37, ArrowRight: 39 }[k] || k.toUpperCase().charCodeAt(0), text: k === 'Enter' ? '\r' : (k.length === 1 ? k : undefined) }); await sleep(120); };
  await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1200);
  await ev('localStorage.clear();location.reload();true'); await sleep(1500);
  const res = {}; globalThis.RES = res;
  res.version = await ev("document.querySelector('#home p').textContent");
  // Import
  res.zwo = await ev('(()=>{const w=VT.importWorkoutText("test.zwo",' + JSON.stringify(ZWO) + ');return {name:w.name,n:w.steps.length,dur:w.steps.reduce((a,s)=>a+s.d,0),cad:w.steps[1].c}})()');
  res.erg = await ev('(()=>{const w=VT.importWorkoutText("test.erg",' + JSON.stringify(ERG) + ');return {name:w.name,steps:w.steps.map(s=>[s.d,s.p])}})()');
  res.mrc = await ev('(()=>{const w=VT.importWorkoutText("test.mrc",' + JSON.stringify(MRC) + ');return {name:w.name,steps:w.steps.map(s=>[s.d,s.p])}})()');
  res.bad = await ev('(()=>{try{VT.importWorkoutText("x.erg","hallo");return "kein Fehler"}catch(e){return e.message}})()');
  // Editor
  await ev("VT.show('setup');document.querySelector('[data-mode=erg]').click();true"); await sleep(200);
  res.setupCustom = await ev("document.querySelectorAll('#woRow button').length");
  await shot('m2-01-setup');
  await ev("document.querySelector('[data-act=editor]').click();true"); await sleep(200); await shot('m2-02-editor-list');
  await ev("document.querySelector('[data-m2=wo-edit]').click();true"); await sleep(300);
  const d0 = await ev('VT.ED.cur.steps[0].d');
  await ev("document.getElementById('st-0-d-1').focus();true"); await key('Enter'); await key('Enter');
  res.editDur = [d0, await ev('VT.ED.cur.steps[0].d')];
  await key('ArrowRight'); res.editNavFocus = await ev('document.activeElement.id');
  await shot('m2-03-editor-edit');
  await ev("document.getElementById('ed-save').click();true"); await sleep(200);
  res.savedDur = await ev('VT.customWos()[0].steps[0].d');
  await key('Escape'); res.backFromEditor = await ev('curScreen');
  // Freie Fahrt mit Segmenten, Runden
  await ev("VT.setTS(30);VT.startRide({mode:'free',route:'coast'});true"); await sleep(6000);
  await key('l'); await sleep(9000);
  await ev("R.dist=8900;R.s=8900;R.prevS=8900;R.bots.forEach((b,i)=>b.dist=8900+i*8-10);true"); await sleep(1500);
  await ev('VT.setTS(1);true'); await sleep(700); await shot('m2-04-ride-segment');
  res.segOn = await ev("document.querySelector('#hSeg').style.display+' | '+document.querySelector('#hSeg').textContent");
  res.balHud = await ev("document.querySelector('#hPowZ').textContent");
  await ev('VT.setTS(30);true'); await sleep(3500);
  await ev("R.dist=13950;R.s=13950;R.prevS=13950;true"); await sleep(1500); await ev('VT.setTS(1);true');
  res.ride = await ev('({laps:R.laps.map(l=>[l.kind,Math.round(l.t)]),segs:R.segs.map(s=>[s.n,Math.round(s.t),s.pb])})');
  await ev('VT.endRide(true);true'); await sleep(400); await shot('m2-05-summary-free');
  res.free = await ev('({id:lastRide.id,laps:lastRide.laps.length,segs:lastRide.segs.length,zonesP:lastRide.zones.p,bal:lastRide.bal,best:lastRide.best})');
  // FTP-Rampentest
  await ev("VT.startRide({mode:'erg',route:'alp',wo:'ramp',ftp:true});VT.setTS(30);true"); await sleep(14000); await ev('VT.setTS(1);true'); await sleep(1500);
  res.ftpMid = await ev('({step:R.wo.i,label:R.wo.def.steps[R.wo.i].l,target:document.querySelector("#woTarget").textContent})');
  await shot('m2-06-ftp-ramp');
  await ev('VT.sim.auto=false;VT.sim.power=40;VT.setTS(10);true'); await sleep(3000); await ev('VT.setTS(1);VT.sim.auto=true;true');
  res.ftpEnd = await ev('({screen:curScreen,ftpNew:lastRide&&lastRide.ftpNew,p60:lastRide&&lastRide.best.p60,focus:document.activeElement.id,title:document.querySelector("#sumTitle").textContent})');
  await shot('m2-07-ftp-summary');
  await key('Enter'); res.ftpAfter = await ev('VT.S.ftp');
  // Verlauf + Detail
  await ev("VT.show('history');true"); await sleep(300); await shot('m2-08-history');
  res.histButtons = await ev("document.querySelectorAll('#histList button').length");
  for (let i = 0; i < 12 && !(await ev("!!document.activeElement.closest('.hist-row')")); i++) await key('ArrowDown'); await key('Enter'); await sleep(400);
  res.detail = await ev("curScreen+' | '+document.querySelector('#detail h1').textContent");
  await shot('m2-09-detail');
  // FIT
  const rides = await ev("JSON.parse(localStorage.getItem('vt.rides')).map(r=>[r.id,r.mode])");
  for (const [rid, mode] of rides) { const b64 = await ev('VT.fitBase64(' + JSON.stringify(rid) + ')'); if (b64) fs.writeFileSync(FO + '/' + mode + '.fit', Buffer.from(b64, 'base64')); }
  res.fitFiles = fs.readdirSync(FO);
  res.exportClick = await ev("(()=>{document.getElementById('d-fit').click();return document.querySelector('#toast').textContent})()");
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1)); ws.close(); chrome.kill(); require('child_process').execSync('pkill -f vt-chrome[-] || true'); /*pkillOwn*/ process.exit(0);
})().catch(e => { console.error('TESTFEHLER', JSON.stringify(globalThis.RES), e.message, JSON.stringify(errors)); process.exit(1); });
