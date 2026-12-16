// Profil 2D: fps-Varianten im selben Aufbau (Flags wie M6-Test oder wie M1-Test)
const { spawn } = require('child_process'); const fs = require('fs'); const sleep = ms => new Promise(r => setTimeout(r, ms));
const MODE = process.argv[2] || 'swift'; const PORT = MODE === 'swift' ? 9342 : 9343;
(async () => {
  const flags = ['--headless=new', '--no-sandbox', '--remote-debugging-port=' + PORT, '--user-data-dir=/tmp/vt-chrome-prof-' + MODE + Date.now(), '--window-size=1920,1080'];
  if (MODE === 'swift') flags.push('--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist');
  const chrome = spawn('google-chrome', flags.concat(['about:blank']), { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:' + PORT + '/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) return 'EXC ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300); return r.result.result.value; };
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/'+(process.env.PAGE||'index.html')+'?sim=1&auto=1' }); await sleep(1500);
  await ev('localStorage.clear();location.reload();true'); await sleep(1800);
  const FPS = "new Promise(r=>{const ts=[];let last=performance.now();function f(){const n=performance.now();ts.push(n-last);last=n;if(ts.length<150)requestAnimationFrame(f);else{ts.shift();ts.sort((a,b)=>a-b);r({fps:Math.round(1000/(ts.reduce((a,b)=>a+b,0)/ts.length)),p95:+ts[Math.floor(ts.length*.95)].toFixed(1),cv:cv.width+'x'+cv.height})}}requestAnimationFrame(f)})";
  const START = "SEL.tod='tag';SEL.wx='klar';VT.S.bots=8;VT.setTS(1);VT.startRide({mode:'free',route:'alp'});R.cd=0;R.dist=5200;R.s=5200;R.prevS=5200;R.v=8;R.bots.forEach((b,i)=>{b.dist=5200+[-8,3,6,9,14,18,25,40][i];b.v=8});true";
  const variants = process.argv[3] ? JSON.parse(process.argv[3]) : [['basis', ''], ['ohne Neigung', 'VT.S.roll=0;cv.style.transform=""'], ['ohne Clip', 'cx.clip=function(){}'], ['ohne Hintergrund', 'backdrop=function(x,W,H,hz,th){x.fillStyle=th.sky[0];x.fillRect(0,0,W,hz)}'], ['ohne Sprites', 'for(var k in SPR)SPR[k]=function(){}'], ['DRAW 150', 'DRAW=150'], ['ohne render', 'render=function(){}']];
  const out = {};
  for (const [n, js] of variants) { await send('Page.reload'); await sleep(1600); await ev(START); await ev(js + ';true'); await sleep(1500); out[n] = await ev(FPS); await ev('VT.endRide(false);true'); }
  console.log(MODE, JSON.stringify(out)); chrome.kill(); process.exit(0);
})();
