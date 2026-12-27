// M4-Test: Sensoren (Mock-Bluetooth + Mock-WebUSB), Auto-Verbinden, Speed, ANT+, Trainer, Diagnose
const { spawn, execSync } = require('child_process'); const fs = require('fs');
const OUT = __dirname + '/../tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const MOCK = fs.readFileSync(__dirname + '/../tests/bt-mock.js', 'utf8');
const errors = [], res = {};
(async () => {
  // CI-Shard b startet m4 als erste Suite auf frischem Runner: Debug-Port kann >10s brauchen.
  // Gleicher Sensor-Test; nur Warten/Retry, keine Abdeckung entfernt.
  let chrome, list, chromeErr = '';
  for (let attempt = 0; attempt < 2; attempt++) {
    chromeErr = '';
    chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=9338', '--user-data-dir=/tmp/vt-chrome-m4-' + Date.now() + '-' + attempt, '--window-size=1920,1080', 'about:blank'], { stdio: ['ignore', 'ignore', 'pipe'] });
    chrome.stderr.on('data', d => { chromeErr += d; if (chromeErr.length > 4000) chromeErr = chromeErr.slice(-4000); });
    list = undefined;
    for (let i = 0; i < 80; i++) { try { list = await (await fetch('http://127.0.0.1:9338/json')).json(); if (list && list.length) break; } catch (e) {} await sleep(250); }
    if (list && list.length) break;
    try { chrome.kill(); } catch (e) {}
    try { execSync('pkill -f vt-chrome[-]m4 || true'); } catch (e) {}
    await sleep(400);
  }
  if (!list || !list.length) throw new Error('Chrome Debug-Port 9338 nicht bereit' + (chromeErr ? ': ' + chromeErr.slice(0, 400) : ''));
  const page = list.find(p => p.type === 'page');
  if (!page) throw new Error('Chrome ohne page-Target: ' + JSON.stringify(list).slice(0, 240));
  const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const click = async (sel) => { await ev("document.querySelector('" + sel + "').click();true"); };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?mock=1' }); await sleep(1500);
  await ev('localStorage.clear();location.reload();true'); await sleep(1500);
  res.version = await ev("document.querySelector('#home p').textContent");
  await ev("VT.show('sensors');true"); await sleep(200);
  res.rows = await ev("document.querySelectorAll('#sensorRows .srow').length");
  await click('#bt-cp'); await sleep(1800);
  res.cp = await ev("({st:BT.cp.status,p:cur('power'),cad:Math.round(cur('cad').v),bal:cur('bal').v,bat:DG.cp.bat,info:DG.cp.info,saved:Object.keys(load('vt.devs',{}))})");
  await click('#bt-spd'); await sleep(2000);
  res.spd = await ev("({st:BT.spd.status,spd:+cur('spd').v.toFixed(1),src:cur('spd').src,vpow:SRC.power.vpow&&SRC.power.vpow.v,powerSrc:cur('power').src})");
  await click('#bt-hrm'); await click('#bt-ftms'); await sleep(1800);
  res.ftms = await ev("({st:BT.ftms.status,feat:DG.ftms.feat,ctl:BT.ftms.control,hr:cur('hr')})");
  await shot('m4-01-sensors');
  await ev("VT.startRide({mode:'free',route:'alp'});R.cd=0;R.s=R.dist=3000;true"); await sleep(2500);
  res.simWrite = await ev("__btlog.filter(x=>x[1][0]===0x11).length");
  await ev("S.tmode=1;S.res=40;true"); await sleep(1500);
  res.resWrite = await ev("JSON.stringify(__btlog.filter(x=>x[1][0]===0x04).slice(-1))");
  await ev("S.tmode=0;saveS();VT.endRide(false);VT.show('diag');true"); await sleep(1200);
  res.diag = await ev("({cards:document.querySelectorAll('#diagRows .dcard').length,txt:document.querySelector('#diagRows').innerText.slice(0,500)})");
  await shot('m4-02-diag');
  await click('#dgT-g5'); await sleep(200); res.testGrade = await ev("JSON.stringify(__btlog.slice(-1))");
  // Verbindungsabbruch -> automatisch neu
  await ev("__devs['dev-cp'].__drop(false);true"); await sleep(300); res.dropSt = await ev('BT.cp.status');
  await sleep(2600); res.afterDrop = await ev("({st:BT.cp.status,recon:DG.cp.recon})");
  // Längerer Ausfall -> watchAdvertisements
  await ev("__devs['dev-cp'].__drop(true);BT.cp.retries=5;true"); await sleep(33000+500);
  res.longDrop = await ev("({st:BT.cp.status,watch:window.__watch||0})");
  await ev("__devs['dev-cp'].offline=false;true"); await sleep(1500);
  res.longDropBack = await ev("BT.cp.status");
  // ANT+ (v0.9.1: kein eingebauter Schlüssel mehr -> Testschlüssel lokal eintragen)
  await ev("localStorage.setItem('vt.antkey','[1,2,3,4,5,6,7,8]');true");
  await ev("VT.show('sensors');true"); await click('#bt-ant'); await sleep(2800);
  res.ant = await ev("({st:ANT.status,run:ANT.running,p:SRC.power.ant&&SRC.power.ant.v,cad:SRC.cad.ant&&SRC.cad.ant.v,hr:SRC.hr.ant&&SRC.hr.ant.v,bal:SRC.bal.ant&&SRC.bal.ant.v,key:__antlog.some(a=>a[2]===0x46&&a[4]===0x01),open:__antlog.filter(a=>a[2]===0x4B).length,pkts:DG.ant.n})");
  await shot('m4-03-sensors-ant');
  // Neu laden -> automatisch verbinden
  await ev('location.reload();true'); await sleep(3500);
  res.auto = await ev("({bt:Object.keys(BT).map(k=>k+':'+BT[k].status).join(', '),watch:window.__watch||0,ant:ANT.running,p:cur('power').src,log:DLOG.filter(l=>/automatisch|gemerkt/.test(l)).length})");
  await ev("VT.show('diag');true"); await sleep(800); await shot('m4-04-diag-auto');
  // Manuell trennen -> vergessen
  await ev("VT.show('sensors');true"); await click('#bt-hrm'); await sleep(300);
  res.forget = await ev("Object.keys(load('vt.devs',{})).join(',')");
  // Fallback ohne getDevices
  await ev("localStorage.setItem('__nogetdev','1');location.reload();true"); await sleep(2000);
  await ev("VT.show('sensors');true"); await sleep(300);
  res.fallback = await ev("({auto:AUTO.bt,bt:Object.keys(BT).length,note:document.querySelector('#btNote').innerText.slice(0,90)})");
  await shot('m4-05-fallback');
  // Einstellungen
  await ev("VT.show('settings');true"); await sleep(200); await click('#s-wheel-p'); await click('#s-tmode-p');
  res.settings = await ev("({wheel:S.wheel,tmode:S.tmode,rows:document.querySelectorAll('#setRows .step').length})");
  await ev("S.tmode=0;saveS();localStorage.removeItem('__nogetdev');location.reload();true"); await sleep(3000);
  // Handy hoch: Diagnose
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }); await sleep(500);
  await ev("VT.show('diag');true"); await sleep(800); await shot('m4-06-phone-diag');
  res.phoneOverflow = await ev('document.documentElement.scrollWidth<=innerWidth');
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1));
  chrome.kill(); execSync('pkill -f vt-chrome[-]m4 || true'); process.exit(0);
})().catch(e => { console.log('FAIL', e.message, JSON.stringify(res), errors); try { execSync('pkill -f vt-chrome[-]m4 || true'); } catch (x) {} process.exit(1); });
