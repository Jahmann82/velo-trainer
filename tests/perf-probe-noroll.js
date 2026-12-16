
const { spawn } = require('child_process'); const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9336', '--user-data-dir=/tmp/vt-chrome-p-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9336/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const ws = new WebSocket(list.find(p => p.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; } };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (e) => (await send('Runtime.evaluate', { expression: e, returnByValue: true, awaitPromise: true })).result.result.value;
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1500);
  const out = {};
  for (const [name, tod, wx, rt, pos] of [['coast-tag-klar','tag','klar','coast',2000],['alp-tag-klar','tag','klar','alp',5200],['alp-nacht-regen','nacht','regen','alp',5200],['alp-nacht-klar','nacht','klar','alp',5200],['alp-tag-regen','tag','regen','alp',5200]]) {
    await ev("SEL.tod='"+tod+"';SEL.wx='"+wx+"';VT.S.bots=10;VT.startRide({mode:'free',route:'"+rt+"'});R.cd=0;R.dist="+pos+";R.s="+pos+";R.bots.forEach((b,i)=>b.dist="+pos+"+i*6-10);VT.pause(true);VT.S.roll=0;document.getElementById('cv').style.transform='';true"); await sleep(300);
    out[name] = await ev("(async()=>{VT.pause(false);const fr=()=>new Promise(r=>{const ts=[];let last=performance.now();function f(){const n=performance.now();ts.push(n-last);last=n;if(ts.length<90)requestAnimationFrame(f);else r(Math.round(1000/(ts.slice(10).reduce((a,b)=>a+b,0)/80)))}requestAnimationFrame(f)});const P=CanvasRenderingContext2D.prototype,o={rot:P.rotate,sc:P.scale};const r={full:await fr()};const eo=window.envOverlay;window.envOverlay=function(){};r.noOverlay=await fr();window.envOverlay=eo;P.rotate=function(){};P.scale=function(){};r.noTransform=await fr();P.rotate=o.rot;P.scale=o.sc;window.VT.S.bots=0;return r})()");
    await ev('VT.endRide(false);true');
  }
  console.log(JSON.stringify(out)); chrome.kill(); process.exit(0);
})();
