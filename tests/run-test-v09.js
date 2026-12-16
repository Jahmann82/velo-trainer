// v0.9-Test: «Aufs Handy» (QR-Code offline, dekodiert mit OpenCV), «App installieren» (beforeinstallprompt), Layout TV/Handy
const { spawn, execFileSync } = require('child_process'); const fs = require('fs');
const OUT = '/workspace/velo-trainer/tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], res = {}, fail = [];
const ok = (name, cond, info) => { if (!cond) fail.push(name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 300) : '')); };
const decode = (pngs) => JSON.parse(execFileSync('python3', ['-c', [
  'import sys,json,cv2,numpy as np', 'out=[]',
  'for p in json.loads(sys.argv[1]):',
  '  im=cv2.imread(p); t=cv2.QRCodeDetector().detectAndDecode(im)[0]',
  '  if not t:',
  '    try: t=cv2.QRCodeDetectorAruco().detectAndDecode(im)[0]',
  '    except Exception: pass',
  '  out.append(t)', 'print(json.dumps(out))'].join('\n'), JSON.stringify(pngs)]).toString());
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9348', '--user-data-dir=/tmp/vt-chrome-v09-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9348/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const nav = async (q) => { await send('Page.navigate', { url: 'http://localhost:8765/index.html' + q }); await sleep(1800); };
  const savePng = (dataUrl, n) => { const f = OUT + '/' + n + '.png'; fs.writeFileSync(f, Buffer.from(dataUrl.split(',')[1], 'base64')); return f; };
  await send('Runtime.enable'); await send('Page.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await nav('?sim=1'); await ev('localStorage.clear();true'); await nav('?sim=1');
  res.version = await ev("document.querySelector('#home p').textContent"); ok('version', /v0\.(9|1[0-9])/.test(res.version), res.version);
  await sleep(1500); res.realPrompt = await ev('!!VT.INST.ev'); res.realBtn = await ev("getComputedStyle(document.getElementById('instHome')).display!=='none'");
  ok('echtes beforeinstallprompt zeigt Knopf', !res.realPrompt || res.realBtn, [res.realPrompt, res.realBtn]);
  await ev("VT.INST.ev=null;VT.show('home');true");
  res.home = await ev("({phone:!!document.getElementById('toPhone'),instHidden:getComputedStyle(document.getElementById('instHome')).display==='none'})"); ok('Start: Knöpfe', res.home.phone && res.home.instHidden, res.home);
  res.homeFit = await ev("(()=>{const f=document.querySelector('#home .foot').getBoundingClientRect(),bs=[...document.querySelectorAll('#home button')].filter(b=>b.offsetParent);const lb=Math.max(...bs.map(b=>b.getBoundingClientRect().bottom));return {lastBtn:Math.round(lb),foot:Math.round(f.top),h:innerHeight,scroll:document.getElementById('home').scrollHeight,client:document.getElementById('home').clientHeight}})()"); ok('Start passt (1080p)', res.homeFit.lastBtn <= res.homeFit.foot && res.homeFit.scroll <= res.homeFit.client + 4, res.homeFit);
  res.homeDpad = await ev('VT.dpadCover()'); ok('D-Pad Start', res.homeDpad.reached === res.homeDpad.n, res.homeDpad);
  // Aufs Handy
  await ev("document.getElementById('toPhone').click();true"); await sleep(500); await shot('v09-phone-tv');
  res.phone = await ev("({scr:document.querySelector('.screen.active,.screen.show')&&document.querySelector('.screen.active,.screen.show').id,url:document.getElementById('qrUrl').textContent,note:document.getElementById('qrNote').textContent,msg:document.getElementById('instMsg').textContent,w:document.getElementById('qrC').width,cw:document.getElementById('qrC').clientWidth})");
  ok('App-URL', res.phone.url === 'https://jahmann82.github.io/velo-trainer/', res.phone); ok('Hinweis lokal', /lokal/.test(res.phone.note), res.phone.note); ok('Install-Hinweis PC', /Adressleiste/.test(res.phone.msg), res.phone.msg);
  const qrPng = savePng(await ev("document.getElementById('qrC').toDataURL('image/png')"), 'v09-qr-app');
  res.qrDecoded = decode([qrPng])[0]; ok('QR dekodiert = App-URL', res.qrDecoded === res.phone.url, res.qrDecoded);
  const scr = savePng('data:,' + (await send('Page.captureScreenshot', { format: 'png' })).result.data, 'v09-qr-screen');
  res.qrFromScreen = decode([scr])[0]; ok('QR vom Bildschirm lesbar', res.qrFromScreen === res.phone.url, res.qrFromScreen);
  res.phoneFit = await ev("(()=>{const s=document.getElementById('phone');return {scroll:s.scrollHeight,client:s.clientHeight}})()"); ok('Aufs Handy passt (1080p)', res.phoneFit.scroll <= res.phoneFit.client + 4, res.phoneFit);
  res.phoneDpad = await ev('VT.dpadCover()'); ok('D-Pad Aufs Handy', res.phoneDpad.reached === res.phoneDpad.n && res.phoneDpad.n >= 2, res.phoneDpad);
  res.ext = await ev("performance.getEntriesByType('resource').map(e=>e.name).filter(u=>!u.startsWith(location.origin)&&!u.startsWith('data:'))"); ok('keine externen Abrufe', !res.ext.length, res.ext);
  // Encoder-Fälle (Längen, Umlaute, alle Masken, Version 1–10)
  const cases = ['A', 'https://jahmann82.github.io/velo-trainer/?tv=1', 'Grüezi Velo-Trainer äöü €', 'http://192.168.1.20:8080/', 'x'.repeat(42), 'x'.repeat(43), 'https://example.com/' + 'y'.repeat(90), 'z'.repeat(150), 'q'.repeat(213)];
  const files = []; const meta = [];
  for (let i = 0; i < cases.length; i++) for (const m of [null, i % 8, (i + 3) % 8]) {
    const r = await ev("(()=>{const c=document.createElement('canvas');const q=VT.QRC.draw(c," + JSON.stringify(cases[i]) + ",400);" + (m === null ? '' : "const q2=VT.QRC.make(" + JSON.stringify(cases[i]) + "," + m + ");const x=c.getContext('2d'),s=c.width/(q2.size+8);x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';for(let y=0;y<q2.size;y++)for(let k=0;k<q2.size;k++)if(q2.mod[y][k])x.fillRect((k+4)*s,(y+4)*s,s,s);") + "return {d:c.toDataURL(),v:q.version}})()");
    files.push(savePng(r.d, 'qrcase-' + files.length)); meta.push({ t: cases[i], m, v: r.v }); }
  const dec = decode(files); res.qrCases = meta.map((x, i) => x.v + '/' + (x.m === null ? 'a' : x.m) + ':' + (dec[i] === x.t ? 'ok' : 'FEHLER'));
  ok('QR-Encoder alle Fälle', dec.every((d, i) => d === meta[i].t), res.qrCases); ok('bis Version 10', meta.some(x => x.v === 10));
  files.forEach(f => fs.unlinkSync(f));
  res.tooLong = await ev("(()=>{try{VT.QRC.make('w'.repeat(300));return 'kein Fehler'}catch(e){return e.message}})()"); ok('zu lang → Fehler', /zu lang/.test(res.tooLong), res.tooLong);
  // beforeinstallprompt
  await ev("(()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>Promise.resolve();e.userChoice=new Promise(()=>{});dispatchEvent(e);VT.show('home');return true})()"); await sleep(300); await shot('v09-home');
  res.inst = await ev("(async()=>{window.__pr=0;const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>{window.__pr++;return Promise.resolve()};e.userChoice=Promise.resolve({outcome:'accepted'});dispatchEvent(e);VT.show('home');await new Promise(r=>setTimeout(r,200));const vis=getComputedStyle(document.getElementById('instHome')).display!=='none';const dp=VT.dpadCover();document.getElementById('instHome').click();await new Promise(r=>setTimeout(r,200));return {prevented:e.defaultPrevented,vis,dpad:dp.reached+'/'+dp.n,prompted:window.__pr,msg:VT.INST.last,hiddenAfter:getComputedStyle(document.getElementById('instHome')).display==='none'}})()");
  ok('Install-Knopf erscheint', res.inst.vis && res.inst.prevented, res.inst); ok('Install-Dialog', res.inst.prompted === 1 && /installiert/.test(res.inst.msg) && res.inst.hiddenAfter, res.inst);
  res.inst2 = await ev("(async()=>{const e=new Event('beforeinstallprompt',{cancelable:true});e.prompt=()=>Promise.resolve();e.userChoice=Promise.resolve({outcome:'dismissed'});dispatchEvent(e);VT.show('phone');document.getElementById('instBtn').click();await new Promise(r=>setTimeout(r,200));const a=VT.INST.last;dispatchEvent(new Event('appinstalled'));await new Promise(r=>setTimeout(r,100));return {dismiss:a,after:VT.INST.last,toast:document.getElementById('toast').textContent}})()");
  ok('Abgelehnt', /Nicht installiert/.test(res.inst2.dismiss), res.inst2); ok('appinstalled', /App installiert/.test(res.inst2.after) && /installiert/.test(res.inst2.toast), res.inst2);
  // TV-Modus
  await nav('?sim=1&tv=1'); await ev("VT.INST.ev=null;VT.show('home');true"); await sleep(300); res.homeFitTv = await ev("(()=>{const f=document.querySelector('#home .foot').getBoundingClientRect(),bs=[...document.querySelectorAll('#home button')].filter(b=>b.offsetParent);const lb=Math.max(...bs.map(b=>b.getBoundingClientRect().bottom));return {lastBtn:Math.round(lb),foot:Math.round(f.top),h:innerHeight,scroll:document.getElementById('home').scrollHeight,client:document.getElementById('home').clientHeight}})()"); ok('Start passt (TV-Modus)', res.homeFitTv.lastBtn <= res.homeFitTv.foot && res.homeFitTv.scroll <= res.homeFitTv.client + 4, res.homeFitTv); await shot('v09-home-tvmode');
  await ev("VT.show('phone');true"); await sleep(500); await shot('v09-phone-tvmode');
  res.tvFit = await ev("(()=>{const s=document.getElementById('phone');return {scroll:s.scrollHeight,client:s.clientHeight}})()"); ok('TV-Modus passt', res.tvFit.scroll <= res.tvFit.client + 4, res.tvFit);
  // Handy (Android-UA)
  await send('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (Linux; Android 15; SM-S937B) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Mobile Safari/537.36' });
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 891, deviceScaleFactor: 2.6, mobile: true });
  await nav('?sim=1'); await sleep(1200); await ev("VT.INST.ev=null;VT.show('phone');true"); await sleep(500); await shot('v09-phone-mobile');
  res.mobile = await ev("({msg:document.getElementById('instMsg').textContent,over:document.documentElement.scrollWidth>innerWidth+2,qr:document.getElementById('qrC').getBoundingClientRect().width})");
  ok('Android-Hinweis', /Android-Chrome: Menü ⋮/.test(res.mobile.msg), res.mobile.msg); ok('Handy ohne Querscrollen', !res.mobile.over); ok('QR gross genug', res.mobile.qr >= 250, res.mobile.qr);
  const mPng = savePng(await ev("document.getElementById('qrC').toDataURL('image/png')"), 'v09-qr-mobile'); res.qrMobile = decode([mPng])[0]; ok('QR Handy dekodiert', res.qrMobile === 'https://jahmann82.github.io/velo-trainer/', res.qrMobile);
  res.errors = errors; ok('keine JS-Fehler', !errors.length, errors); res.fail = fail;
  fs.writeFileSync(OUT + '/v09-result.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); console.log(fail.length ? 'FEHLGESCHLAGEN: ' + fail.join(' | ') : 'ALLE OK');
  ws.close(); chrome.kill(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FEHLER', e.message, JSON.stringify(res).slice(0, 3000), errors); process.exit(1); });
