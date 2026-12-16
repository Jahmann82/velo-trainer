// PWA + Touch Test
const { spawn } = require('child_process'); const fs = require('fs');
const OUT = '/workspace/velo-trainer/tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = []; const res = {};
const SW = '/workspace/velo-trainer/sw.js'; const swOrig = fs.readFileSync(SW, 'utf8');
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9337', '--user-data-dir=/tmp/vt-chrome-pwa-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9337/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const tap = async (sel) => { const p = await ev("(()=>{const r=document.querySelector('" + sel + "').getBoundingClientRect();return {x:r.x+r.width/2,y:r.y+r.height/2}})()");
    await send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: p.x, y: p.y }] }); await send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(250); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1' }); await sleep(1500);
  res.swReady = await ev("navigator.serviceWorker.ready.then(r=>r.active&&r.active.state)");
  await ev('location.reload();true'); await sleep(1500);
  res.controlled = await ev('!!navigator.serviceWorker.controller');
  res.caches = await ev('caches.keys()');
  const man = await send('Page.getAppManifest'); res.manifestErrors = man.result.errors; res.manifestUrl = man.result.url;
  res.manifestName = JSON.parse(man.result.data || '{}').name;
  res.icons = await ev("Promise.all(['icons/icon-192.png','icons/icon-512.png'].map(u=>fetch(u).then(r=>r.status+' '+r.headers.get('content-type'))))");
  res.version = await ev("document.querySelector('#home p').textContent");
  // Offline
  await send('Network.enable'); await send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  await ev('location.reload();true'); await sleep(1500);
  res.offline = await ev("document.querySelectorAll('#home button').length+' buttons, '+document.title");
  await send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  // Update-Banner
  await ev('location.reload();true'); await sleep(1500);
  fs.writeFileSync(SW, swOrig.replace("const BUILD = 'dev';", "const BUILD = 'test2';"));
  res.dbg = await ev("navigator.serviceWorker.getRegistration().then(r=>({reg:!!r,SWR:!!SWR,online:navigator.onLine,proto:location.protocol}))");
  await ev('SWR.update().then(()=>true)'); await sleep(2500);
  res.updBanner = await ev("document.querySelector('#updBar').classList.contains('show')+' / home-btn '+!!document.querySelector('#updBtn2')");
  await shot('pwa-01-update');
  await ev("document.querySelector('#updBtn').click();true"); await sleep(2500);
  res.afterUpdate = await ev('caches.keys()');
  res.bannerAfter = await ev("document.querySelector('#updBar').classList.contains('show')");
  fs.writeFileSync(SW, swOrig);
  // Handy quer
  await send('Emulation.setDeviceMetricsOverride', { width: 915, height: 412, deviceScaleFactor: 2, mobile: true });
  await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await ev('location.reload();true'); await sleep(1500);
  res.touchClass = await ev("document.body.classList.contains('touch')");
  await shot('pwa-02-phone-land-home');
  await tap('#home button.big'); res.tapHome = await ev('curScreen');
  await ev("VT.setTS(1);VT.startRide({mode:'free',route:'coast'});R.cd=0;true"); await sleep(1500);
  res.touchbar = await ev("getComputedStyle(document.querySelector('#touchbar')).display");
  const w0 = await ev('JSON.stringify(VT.sim)'); await tap('[data-tc=plus]'); await tap('[data-tc=plus]'); const w1 = await ev('JSON.stringify(VT.sim)');
  res.plus = [w0.slice(0, 120), w1.slice(0, 120)];
  res.overflowLand = await ev('document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll(".tile")].every(t=>t.getBoundingClientRect().right<=innerWidth&&t.getBoundingClientRect().bottom<=innerHeight)');
  await shot('pwa-03-phone-land-ride');
  await tap('[data-tc=pause]'); res.paused = await ev('R.paused'); await shot('pwa-04-phone-land-pause');
  // Handy hoch
  await ev('VT.endRide(false);VT.show("home");true');
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }); await sleep(600);
  await shot('pwa-05-phone-port-home');
  await ev("VT.startRide({mode:'free',route:'alp'});R.cd=0;true"); await sleep(1500);
  res.overflowPort = await ev('document.documentElement.scrollWidth<=innerWidth&&[...document.querySelectorAll(".tile")].every(t=>t.getBoundingClientRect().right<=innerWidth+1)');
  await shot('pwa-06-phone-port-ride');
  await ev('VT.endRide(false);VT.show("settings");true'); await sleep(300); await shot('pwa-07-phone-port-settings');
  res.overflowSettings = await ev('document.documentElement.scrollWidth<=innerWidth');
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1));
  chrome.kill(); require('child_process').execSync('pkill -f vt-chrome[-] || true'); /*pkillOwn*/ process.exit(0);
})().catch(e => { fs.writeFileSync(SW, swOrig); console.log('FAIL', e.message, JSON.stringify(res), errors); process.exit(1); });
