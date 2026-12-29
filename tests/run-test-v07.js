// v0.7-Test: Härtung – 2D-Bilder, Speicher voll, Export/Import, Update behält Daten, Erste Fahrt, Sensor-Abbruch, Pause, Hintergrund, lange Fahrt, leerer Verlauf, Bestätigungen
const fs = require('fs');
const { openChrome } = require('./lib-cdp');
const OUT = __dirname + '/../tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const SW = __dirname + '/../sw.js'; const swOrig = fs.readFileSync(SW, 'utf8');
const errors = [], res = {}; const DL = '/tmp/vt-dl-' + Date.now(); fs.mkdirSync(DL);
(async () => {
  const { chrome, ws } = await openChrome(9344, {
    killPattern: 'vt-chrome[-]v07',
    args: (a) => ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=9344', '--user-data-dir=/tmp/vt-chrome-v07-' + Date.now() + '-' + a, '--window-size=1920,1080', 'about:blank']
  });
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const key = async (k) => { const vk = { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27 }[k]; await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: k, windowsVirtualKeyCode: vk, text: k === 'Enter' ? '\r' : undefined }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: k, windowsVirtualKeyCode: vk }); };
  const nav = async (q) => { await send('Page.navigate', { url: 'http://localhost:8765/index.html' + q }); await sleep(1800); };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Browser.setDownloadBehavior', { behavior: 'allow', downloadPath: DL }).catch(() => {});
  try {
  await nav('?sim=1&auto=1'); await ev('localStorage.clear();true'); await nav('?sim=1&auto=1');
  res.version = await ev("document.querySelector('#home p').textContent");
  // 2D-Bilder nach dem Umbau (Batching, Hintergrund-Cache)
  const START = (rt, tod, wx, pos, mode) => "SEL.tod='" + tod + "';SEL.wx='" + wx + "';VT.S.bots=8;VT.setTS(1);VT.startRide({mode:'" + (mode || 'free') + "',route:'" + rt + "'});R.cd=0;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";R.v=8;R.bots.forEach((b,i)=>{b.dist=" + pos + "+[-8,3,6,9,14,18,25,40][i];b.v=8});true";
  res.shots2d = [];
  for (const [rt, tod, wx, pos] of [['alp', 'tag', 'klar', 5200], ['coast', 'morgen', 'klar', 3000], ['see', 'abend', 'nebel', 6000], ['canyon', 'nacht', 'klar', 8000], ['wald', 'tag', 'regen', 2000], ['ch_gotthard', 'tag', 'klar', 15000]]) {
    await ev(START(rt, tod, wx, pos)); await sleep(1800); const k = 'v07-2d-' + rt + '-' + tod + '-' + wx; await shot(k);
    res.shots2d.push({ k, bdc: await ev('VT.BDC.n'), cv: await ev("cv.width+'x'+cv.height") }); await ev('VT.endRide(false);true'); await sleep(200); }
  // Pause / Fortsetzen
  await ev("sim.on=true;VT.startRide({mode:'erg',route:'coast'});R.cd=0;VT.setTS(10);true"); await sleep(1500);
  res.pause = await ev("new Promise(r=>{VT.pause(true);const a={t:R.t,wo:R.wo.t,i:R.wo.i};setTimeout(()=>{const b={t:R.t,wo:R.wo.t};VT.pause(false);setTimeout(()=>{r({frozen:a.t===b.t&&a.wo===b.wo,advances:R.t>b.t,woKept:R.wo.i>=a.i})},800)},1500)})");
  await ev('VT.setTS(1);VT.endRide(false);true');
  // Hintergrund: Lücke 30 s wird nachgerechnet, > 120 s pausiert
  await ev("VT.startRide({mode:'free',route:'coast'});R.cd=0;true"); await sleep(500);
  res.bgGap = await ev("new Promise(r=>{const t0=R.t,n0=R.samples.length;last=performance.now()-30000;setTimeout(()=>{const a={dt:+(R.t-t0).toFixed(1),samples:R.samples.length-n0};last=performance.now()-200000;setTimeout(()=>{a.pausedAfter200s=R.paused;r(a)},400)},400)})");
  await ev('VT.endRide(false);true');
  // Sensor-Abbruch mitten im Workout
  await ev("sim.on=false;window.__feed=setInterval(()=>{SRC.power.cp={v:200,t:performance.now()};SRC.cad.cp={v:88,t:performance.now()}},200);VT.startRide({mode:'erg',route:'coast'});R.cd=0;true"); await sleep(2000);
  res.drop = await ev("new Promise(r=>{const o={hadP:R.hadP};clearInterval(window.__feed);setTimeout(()=>{o.toast=document.getElementById('toast').textContent;setTimeout(()=>{o.autoPaused=R.paused&&R.autoP;o.msg=(document.getElementById('pauseMsg')||{}).textContent||'';const t=R.t;window.__feed=setInterval(()=>{SRC.power.cp={v:200,t:performance.now()}},200);setTimeout(()=>{o.resumed=!R.paused;o.tFrozenWhilePaused=Math.abs(t-R.t)<2.5;r(o)},1500)},4000)},5200)})");
  res.dropManual = await ev("new Promise(r=>{clearInterval(window.__feed);setTimeout(()=>{const a=R.paused&&R.autoP;VT.pause(false);setTimeout(()=>{r({autoPaused:a,staysRunningAfterManualResume:!R.paused,ack:R.dropAck})},8000)},8500)})");
  await ev('VT.endRide(false);sim.on=true;true');
  // Lange Fahrt: 4 h und 30 h Sekundendaten
  res.long = await ev("(()=>{const out={};for(const h of [4,30]){VT.startRide({mode:'free',route:'coast'});R.cd=0;const n=h*3600;R.samples=new Array(n);for(let i=0;i<n;i++)R.samples[i]=[180+(i%60),130,88,30,i*8,10,50];R.t=n;R.dist=n*8;const t0=performance.now();VT.endRide(true);const id=window.lastRide.id;const f=fitFor(id);out[h+'h']={ms:Math.round(performance.now()-t0),saved:load('vt.rides',[]).some(x=>x.id===id),detail:!!localStorage.getItem('vt.ride.'+id),detailKB:Math.round((localStorage.getItem('vt.ride.'+id)||'').length/1000),fitKB:f?Math.round(f.bytes.length/1000):null,maxP:window.lastRide.maxP,screen:curScreen}}return out})()");
  // Speicher voll: alte Sekundendaten werden geopfert, Verlauf bleibt
  res.quota = await ev("(()=>{const big='x'.repeat(100000);let k=0;const ids=[];try{for(;k<200;k++){localStorage.setItem('vt.ride.fake'+k,big);ids.push('fake'+k)}}catch(e){}const rides=load('vt.rides',[]);ids.forEach((id,i)=>rides.push({id,date:'2020-01-0'+(1+i%9)+'T00:00:00Z',route:'Alt',t:600,dist:5000,avgP:150,mode:'free'}));localStorage.setItem('vt.rides',JSON.stringify(rides));const before=load('vt.rides',[]).length,fakes=ids.length;"
    + "VT.startRide({mode:'free',route:'coast'});R.cd=0;const n=4*3600;R.samples=[];for(let i=0;i<n;i++)R.samples.push([200,130,88,30,i*8,10,50]);R.t=n;R.dist=n*8;VT.endRide(true);const id=window.lastRide.id;"
    + "return {fakes,before,after:load('vt.rides',[]).length,newSaved:load('vt.rides',[]).some(x=>x.id===id),newDetail:!!localStorage.getItem('vt.ride.'+id),pruned:VT.STORE.pruned||0,useMB:+(VT.storeUse()/1e6).toFixed(2)}})()");
  await ev("VT.show('home');true"); await sleep(300); res.quotaHomeWarn = await ev("document.getElementById('homeWarn').textContent");
  res.quotaFull = await ev("(()=>{Object.keys(localStorage).filter(k=>/^vt\\.ride\\.fake/.test(k)).forEach(k=>localStorage.removeItem(k));Object.keys(localStorage).filter(k=>/^vt\\.ride\\./.test(k)).forEach(k=>localStorage.removeItem(k));const big='y'.repeat(500000);let k=0;try{for(;k<40;k++)localStorage.setItem('zz.junk'+k,big)}catch(e){}try{for(let j=0;j<400;j++)localStorage.setItem('zz.small'+j,'y'.repeat(10000))}catch(e){}try{for(let j=0;j<400;j++)localStorage.setItem('zz.tiny'+j,'y'.repeat(500))}catch(e){}"
    + "let ok=true;try{ok=VT.save('vt.testkey','z'.repeat(200000))}catch(e){return 'throws '+e.message}const t=document.getElementById('toast').textContent;VT.startRide({mode:'free',route:'coast'});R.cd=0;R.t=120;R.samples=[[100,0,80,20,10,1,0]];let crash=null;try{VT.endRide(true)}catch(e){crash=e.message}"
    + "const r={saveReturned:ok,full:VT.STORE.full,toast:t,crash,screen:curScreen};Object.keys(localStorage).filter(k=>/^zz\\./.test(k)).forEach(k=>localStorage.removeItem(k));return r})()");
  // Leerer Verlauf und kurze Fahrt
  await ev("localStorage.removeItem('vt.rides');Object.keys(localStorage).filter(k=>/^vt\\.(ride\\.|stats)/.test(k)).forEach(k=>localStorage.removeItem(k));true");
  res.empty = {};
  for (const sc of ['home', 'history', 'boards', 'plan', 'badges', 'settings']) { await ev("VT.show('" + sc + "');true"); await sleep(200); res.empty[sc] = await ev("document.getElementById('" + sc + "').innerText.slice(0,60).replace(/\\n/g,' ')"); }
  await ev("VT.DET.id='gibtsnicht';VT.show('detail');true"); await sleep(200); res.empty.detail = await ev("document.getElementById('detail').innerText.slice(0,40)");
  res.zeroRide = await ev("(()=>{VT.startRide({mode:'free',route:'coast'});let e=null;try{VT.endRide(true)}catch(x){e=x.message}return {err:e,screen:curScreen,saved:load('vt.rides',[]).length}})()");
  // Bestätigung bei Verlauf löschen
  await ev("VT.show('settings');true"); await sleep(300);
  res.confirm = await ev("new Promise(r=>{const b=document.querySelector('[data-act=clearhist]');const n0=load('vt.rides',[]).length;b.click();const a=load('vt.rides',[]).length;const txt=b.textContent;b.click();setTimeout(()=>r({before:n0,afterOne:a,armedText:txt,afterTwo:load('vt.rides',[]).length}),200)})");
  // Verwerfen einer längeren Fahrt braucht 2× OK
  await ev("VT.startRide({mode:'free',route:'coast'});R.cd=0;R.t=300;VT.pause(true);true"); await sleep(300);
  res.discard = await ev("new Promise(r=>{const b=document.querySelector('[data-act=enddiscard]');b.click();const a=!!VT.R;b.click();setTimeout(()=>r({stillRidingAfterOne:a,endedAfterTwo:!VT.R}),300)})");
  // Export / Import
  await ev("localStorage.clear();true"); await nav('?sim=1&auto=1');
  await ev("VT.S.weight=81;saveS();localStorage.setItem('vt.plan',JSON.stringify({pid:'base4',start:'2026-12-01'}));VT.startRide({mode:'free',route:'coast'});R.cd=0;R.t=900;R.dist=8000;R.samples=Array.from({length:900},(_, i)=>[190,130,88,32,i*9,5,50]);VT.endRide(true);true"); await sleep(500);
  const before = await ev("({rides:load('vt.rides',[]).length,keys:Object.keys(localStorage).filter(k=>k.startsWith('vt.')).length})");
  await ev("VT.show('settings');true"); await sleep(300);
  res.dataUse = await ev("document.getElementById('dataUse').textContent");
  await ev("document.getElementById('dataExp').click();true"); await sleep(1500);
  const files = fs.readdirSync(DL); res.exportFile = files;
  let txt = files.length ? fs.readFileSync(DL + '/' + files[0], 'utf8') : await ev('VT.exportText()');
  res.exportKB = Math.round(txt.length / 1000);
  await ev("localStorage.clear();true"); await nav('?sim=1&auto=1&wiz=0');
  const doc = await send('DOM.getDocument'); const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#dataIn' });
  fs.writeFileSync('/tmp/vt-import.json', txt);
  await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: ['/tmp/vt-import.json'] }); await sleep(3500);
  res.afterImport = await ev("({rides:load('vt.rides',[]).length,keys:Object.keys(localStorage).filter(k=>k.startsWith('vt.')).length,weight:VT.S.weight,plan:!!localStorage.getItem('vt.plan')})");
  res.before = before;
  res.reimport = await ev("VT.importData(" + JSON.stringify(txt) + ")");
  res.ridesAfterReimport = await ev("load('vt.rides',[]).length");
  res.badImport = await ev("(()=>{try{VT.importData('{\"foo\":1}');return 'kein Fehler'}catch(e){return e.message}})()");
  // Update (neue Cache-Version) behält alle Daten
  await nav('?sim=1&auto=1'); await sleep(1500);
  const k1 = await ev("(async()=>{await navigator.serviceWorker.ready;return {caches:await caches.keys(),rides:load('vt.rides',[]).length,weight:VT.S.weight,keys:Object.keys(localStorage).length}})()");
  fs.writeFileSync(SW, swOrig.replace("const BUILD = 'dev';", "const BUILD = 'v07t" + Date.now() + "';"));
  await ev("navigator.serviceWorker.getRegistration().then(r=>r.update())"); await sleep(2500);
  await ev("navigator.serviceWorker.getRegistration().then(r=>{if(r.waiting)r.waiting.postMessage('skipWaiting');return true})"); await sleep(1500);
  await nav('?sim=1&auto=1'); await sleep(1500);
  const k2 = await ev("(async()=>({caches:await caches.keys(),rides:load('vt.rides',[]).length,weight:VT.S.weight,keys:Object.keys(localStorage).length}))()");
  res.update = { before: k1, after: k2, kept: k1.rides === k2.rides && k1.weight === k2.weight && k2.keys >= k1.keys && !k1.caches.some(c => c.includes('v07t')) && k2.caches.some(c => c.includes('v07t')) };
  fs.writeFileSync(SW, swOrig);
  await ev("navigator.serviceWorker.getRegistration().then(r=>r.update())"); await sleep(2500); await ev("navigator.serviceWorker.getRegistration().then(r=>{if(r.waiting)r.waiting.postMessage('skipWaiting');return true})"); await sleep(2500);
  // Erste Fahrt: erscheint beim allerersten Start (ohne ?sim)
  /* noSelf: sonst blockiert comMaybeGate den Wizard-Boot (Race mit /api/health) */
  await ev("localStorage.clear();localStorage.setItem('vt.com',JSON.stringify({noSelf:true}));true");
  await nav('');
  for (let i = 0; i < 50; i++) {
    const ready = await ev("curScreen==='wizard'&&!!document.querySelector('[data-wz=next]')&&(document.getElementById('wzStep')||{}).textContent==='Schritt 1 von 5'");
    if (ready) break;
    await sleep(100);
  }
  res.wizAuto = await ev('curScreen'); await shot('v07-wiz-1');
  res.wizDpad = [];
  res.wizDpad.push(await ev('VT.dpadCover()'));
  await ev("document.querySelector('[data-wz=next]').focus();true"); await key('Enter'); await sleep(300); res.wizStep2 = await ev("document.getElementById('wzStep').textContent"); res.wizDpad.push(await ev('VT.dpadCover()')); await shot('v07-wiz-2');
  await key('Escape'); await sleep(200); res.wizBack = await ev("document.getElementById('wzStep').textContent");
  await ev("document.querySelector('[data-wz=next]').click();document.querySelector('[data-wz=next]').click();document.querySelector('[data-wz=next]').click();true"); await sleep(200);
  await ev("VT.S.weight=80;document.getElementById('wzFtpEst').click();true"); await sleep(200); res.wizFtp = await ev('VT.S.ftp'); res.wizDpad.push(await ev('VT.dpadCover()')); await shot('v07-wiz-3');
  await ev("document.querySelector('[data-wz=next]').click();true"); await sleep(200); res.wizDpad.push(await ev('VT.dpadCover()')); await shot('v07-wiz-4');
  await ev("document.querySelector('[data-wz=trial]').click();true"); await sleep(800);
  res.wizTrial = await ev("({screen:curScreen,trial:!!(VT.R&&VT.R.cfg.trial),route:VT.R&&VT.R.route.id,wiz:!!load('vt.wiz',null)})");
  await ev('VT.endRide(false);true'); await nav(''); await sleep(400); res.wizSecondStart = await ev('curScreen');
  await ev("document.getElementById('wizOpen').click();true"); await sleep(300); res.wizReopen = await ev("curScreen+' / '+document.getElementById('wzStep').textContent");
  await ev("document.querySelector('[data-wz=skip]').click();true"); await sleep(200); res.wizSkip = await ev('curScreen');
  // Einstellungen: Daten-Bereich per D-Pad
  await ev("VT.show('settings');true"); await sleep(300); res.settingsDpad = await ev('VT.dpadCover()'); await shot('v07-settings-data');
  await ev("VT.show('home');true"); await sleep(300); res.homeDpad = await ev('VT.dpadCover()');
  } finally { fs.writeFileSync(SW, swOrig); }
  res.errors = errors;
  fs.writeFileSync(OUT + '/v07-result.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
  ws.close(); chrome.kill(); process.exit(0);
})().catch(e => { fs.writeFileSync(SW, swOrig); console.log('FEHLER', e.message, JSON.stringify(res).slice(0, 3000), errors); process.exit(1); });
