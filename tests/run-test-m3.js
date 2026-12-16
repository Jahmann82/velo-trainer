// M3-Test: Routen, Wetter/Tageszeit, Countdown, Bot-Gruppen, Ghost, Bestenliste, Performance
const { spawn } = require('child_process');
const fs = require('fs');
const OUT = '/workspace/velo-trainer/tests/shots'; const FO = '/workspace/velo-trainer/tests/out';
fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(FO, { recursive: true });
const errors = [], logs = [];
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ZWO = '<workout_file><author>Test</author><name>Zwift Test 2x5</name><sportType>bike</sportType><workout><Warmup Duration="300" PowerLow="0.45" PowerHigh="0.70"/><IntervalsT Repeat="2" OnDuration="300" OffDuration="120" OnPower="0.95" OffPower="0.55" Cadence="90"/><SteadyState Duration="240" Power="0.80"/><FreeRide Duration="60"/><Cooldown Duration="180" PowerLow="0.60" PowerHigh="0.40"/></workout></workout_file>';
const ERG = '[COURSE HEADER]\nVERSION = 2\nUNITS = ENGLISH\nDESCRIPTION = ERG Test\nFTP = 250\nMINUTES WATTS\n[END COURSE HEADER]\n[COURSE DATA]\n0 125\n5 175\n5 250\n10 250\n10 125\n12 125\n[END COURSE DATA]\n';
const MRC = '[COURSE HEADER]\nVERSION = 2\nUNITS = ENGLISH\nDESCRIPTION = MRC Test\nMINUTES PERCENT\n[END COURSE HEADER]\n[COURSE DATA]\n0.00\t50\n5.00\t70\n5.00\t100\n10.00\t100\n10.00\t50\n12.00\t50\n[END COURSE DATA]\n';
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9335', '--user-data-dir=/tmp/vt-chrome-m3-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list;
  for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9335/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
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
  // Setup mit 5 Routen + Tageszeit/Wetter
  await ev("VT.show('setup');true"); await sleep(200);
  res.routes = await ev("document.querySelectorAll('#routeRow button').length+' Routen, env '+document.querySelectorAll('#envRow button').length");
  await ev("document.getElementById('env-tod-abend').click();true"); res.envSel = await ev("SEL.tod+'/'+document.activeElement.id");
  await shot('m3-01-setup');
  // Countdown
  await ev("VT.setTS(1);VT.startRide({mode:'free',route:'wald'});true"); await sleep(1200);
  res.countdown = await ev("({txt:document.querySelector('#hCount').textContent,shown:document.querySelector('#hCount').style.display,t:R.t,cd:+R.cd.toFixed(1)})");
  await shot('m3-02-countdown');
  await ev('VT.endRide(false);true');
  // Szenen: Route + Tageszeit + Wetter
  const scenes = [['wald','morgen','klar',5300],['see','abend','wolkig',6300],['canyon','tag','klar',3000],['alp','nacht','klar',3000],['coast','tag','regen',2000],['see','tag','nebel',11800]];
  for (const [rt, tod, wx, pos] of scenes) {
    await ev("SEL.tod='" + tod + "';SEL.wx='" + wx + "';VT.S.bots=8;VT.startRide({mode:'free',route:'" + rt + "'});R.cd=0;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";R.v=8;R.bots.forEach((b,i)=>{b.dist=" + pos + "+[-8,3,6,9,14,18,25,40][i];b.v=8});true");
    await sleep(1800); await shot('m3-sc-' + rt + '-' + tod + '-' + wx);
    res['scene_' + rt + '_' + tod + '_' + wx] = await ev("ENV.tod+'/'+ENV.wx+' roll '+R.roll.toFixed(3)");
    await ev('VT.endRide(false);true');
  }
  // Bot-Gruppen + Attacken: 10 Bots, 10 min Simzeit
  await ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=10;VT.setTS(30);VT.startRide({mode:'free',route:'coast'});true"); await sleep(20000); await ev('VT.setTS(1);true');
  res.pack = await ev("(()=>{const L=R.route.len,d=R.bots.map(b=>b.dist).sort((a,b)=>a-b);let grouped=0;for(let i=0;i<d.length;i++){if((i>0&&d[i]-d[i-1]<15)||(i<d.length-1&&d[i+1]-d[i]<15))grouped++}return {t:Math.round(R.t),attacks:R.attacks,grouped:grouped+'/'+d.length,spread:Math.round(d[d.length-1]-d[0]),group:groupTxt()}})()");
  await shot('m3-03-pack');
  await ev('VT.endRide(true);true'); await sleep(300);
  res.ghostSaved = await ev("(()=>{const g=JSON.parse(localStorage.getItem('vt.ghost.coast'));return g?{n:g.d.length,spd:+(g.spd*3.6).toFixed(1)}:null})()");
  // Ghost + Bestenliste (Segment und Runde je 2x)
  await ev("VT.S.bots=3;VT.startRide({mode:'free',route:'coast'});VT.setTS(10);true"); await sleep(4000);
  res.ghostRide = await ev("({ghost:!!R.ghost,gd:Math.round(ghostDist()),me:Math.round(R.dist),row:[...document.querySelectorAll('#hBots .b')].some(e=>e.textContent.includes('Ghost'))})");
  await ev('VT.setTS(1);true'); await sleep(600); await shot('m3-04-ghost');
  for (let k = 0; k < 2; k++) { await ev("R.dist=4000+R.route.len*" + k + ";R.s=4000;R.prevS=4000;VT.setTS(20);true"); await sleep(3500); }
  await ev("R.dist=27950;R.s=13950;R.prevS=13950;true"); await sleep(800); await ev("R.dist=41950;R.s=13950;R.prevS=13950;true"); await sleep(800); await ev('VT.setTS(1);true');
  res.lb = await ev("({sprint:JSON.parse(localStorage.getItem('vt.lb.coast.Sprint Leuchtturm')||'[]').length,lap:JSON.parse(localStorage.getItem('vt.lb.coast.Runde')||'[]').length,segs:R.segs.map(s=>[s.n,Math.round(s.t),s.rank]),laps:R.laps.map(l=>[l.kind,Math.round(l.t),l.rank])})");
  await ev('VT.endRide(true);true'); await sleep(300);
  await ev("VT.show('boards');true"); await sleep(300); await shot('m3-05-boards');
  await key('Escape'); res.boardsBack = await ev('curScreen');
  // Performance: Nacht + Regen, 10 Bots, Alpenpass Anstieg
  await ev("SEL.tod='nacht';SEL.wx='regen';VT.S.bots=10;VT.startRide({mode:'free',route:'alp'});R.cd=0;R.dist=5200;R.s=5200;R.prevS=5200;R.bots.forEach((b,i)=>b.dist=5200+i*6-10);true"); await sleep(6000); res.rollAfterGuard = await ev('VT.S.roll');
  res.perf = await ev("new Promise(r=>{const ts=[];let last=performance.now();function f(){const n=performance.now();ts.push(n-last);last=n;if(ts.length<120)requestAnimationFrame(f);else{ts.sort((a,b)=>a-b);const t0=performance.now();for(let i=0;i<60;i++)VT.render();r({fps:Math.round(1000/(ts.reduce((a,b)=>a+b,0)/ts.length)),p95frame:+ts[Math.floor(ts.length*.95)].toFixed(1),renderMs:+((performance.now()-t0)/60).toFixed(2)})}}requestAnimationFrame(f)})");
  await shot('m3-06-night-rain');
  await ev('VT.endRide(false);true');
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1)); ws.close(); chrome.kill(); require('child_process').execSync('pkill -f vt-chrome[-] || true'); /*pkillOwn*/ process.exit(0);
})().catch(e => { console.error('TESTFEHLER', JSON.stringify(globalThis.RES), e.message, JSON.stringify(errors)); process.exit(1); });
