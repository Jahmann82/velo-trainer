// M5-Test: GPX-Import, echte Routen, Ziel, Erfolge, Trainingsplan
const { spawn, execSync } = require('child_process'); const fs = require('fs');
const OUT = '/workspace/velo-trainer/tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], res = {};
function gpx(name, pts) { return '<?xml version="1.0"?><gpx version="1.1" xmlns="http://www.topografix.com/GPX/1/1"><trk><name>' + name + '</name><trkseg>' + pts.map(p => '<trkpt lat="' + p[0].toFixed(6) + '" lon="' + p[1].toFixed(6) + '"><ele>' + p[2].toFixed(1) + '</ele></trkpt>').join('') + '</trkseg></trk></gpx>'; }
// A->B: 8 km, 5 % Anstieg mit GPS-Rauschen, eine Spitzkehre
const ab = []; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (let i = 0; i <= 800; i++) { const d = i * 10; let x, y; if (d < 4000) { x = d; y = 0 } else if (d < 4100) { const a = (d - 4000) / 100 * Math.PI / 2; x = 4000 + 63.7 * Math.sin(a); y = 63.7 - 63.7 * Math.cos(a) } else { x = 4063.7; y = 63.7 + (d - 4100) }
  ab.push([46.6 + (y + (rnd() - .5) * 4) / 110540, 8.6 + (x + (rnd() - .5) * 4) / (111320 * Math.cos(46.6 * Math.PI / 180)), 1000 + d * .05 + (rnd() - .5) * 6]); }
const loop = []; for (let i = 0; i <= 500; i++) { const a = i / 500 * 2 * Math.PI; loop.push([47 + 800 * Math.sin(a) / 110540, 8 + 800 * Math.cos(a) / 76000, 450 + 20 * Math.sin(2 * a)]); }
const ABGPX = gpx('Testpass &amp; Co', ab), LOOPGPX = gpx('Testrunde', loop);
fs.writeFileSync('/tmp/vt-test-loop.gpx', LOOPGPX);
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9339', '--user-data-dir=/tmp/vt-chrome-m5-' + Date.now(), '--window-size=1920,1080', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9339/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1500);
  await ev('localStorage.clear();location.reload();true'); await sleep(1800);
  res.version = await ev("document.querySelector('#home p').textContent");
  res.builtin = await ev("['ch_gotthard','ch_brienzersee'].map(k=>{const r=VT.ROUTES[k];return r&&{name:r.name,desc:r.desc,len:r.len,fin:r.fin,climb:Math.round(r.climb),maxG:+(r.maxG*100).toFixed(1),minE:Math.round(r.minE),maxE:Math.round(r.maxE),segs:VT.SEGS[k]}})");
  res.badGpx = await ev("(()=>{try{VT.importGpx('<gpx><trk><trkpt lat=1','bad.gpx');return 'kein Fehler'}catch(e){return e.message}})()");
  res.dbg = await ev("['ch_gotthard','ch_brienzersee'].map(k=>{const r=VT.ROUTES[k];let mi=0;for(let i=0;i<r.n;i++)if(r.gr[i]>r.gr[mi])mi=i;const o=[];for(let d=-600;d<=600;d+=60)o.push(Math.round(elevAt(r,mi*5+d)));const all=[];for(const kk in VT.ROUTES){if(VT.ROUTES[kk].gpx)continue;Array.from(VT.ROUTES[kk].cv).forEach(v=>all.push(Math.abs(v)))}all.sort((a,b)=>a-b);return {at:mi*5,prof:o.join(' '),p99:all[Math.floor(all.length*.99)],p999:all[Math.floor(all.length*.999)],max:all[all.length-1]}})");
  res.cvmax = await ev("[CVMAX,Math.max(...Array.from(VT.ROUTES.ch_gotthard.cv).map(Math.abs))]");
  // Import per API
  res.ab = await ev("(()=>{const r=VT.importGpx(" + JSON.stringify(ABGPX) + ",'x.gpx');return {id:r.id,name:r.name,real:Math.round(r.real),loop:r.loop,climb:Math.round(r.climb),maxG:+(r.maxG*100).toFixed(1),segs:VT.SEGS[r.id],desc:r.desc}})()");
  // Import über die echte Dateiauswahl
  await ev("VT.show('setup');true"); await sleep(300);
  const doc = await send('DOM.getDocument'); const q = await send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector: '#gpxIn' });
  await send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files: ['/tmp/vt-test-loop.gpx'] }); await sleep(800);
  res.fileImport = await ev("(()=>{const r=VT.ROUTES[SEL.route];return {sel:SEL.route,name:r.name,loop:r.loop,real:Math.round(r.real),fin:r.fin,toast:document.querySelector('#toast').textContent}})()");
  res.setupBtns = await ev("({routes:document.querySelectorAll('#routeRow [data-route]').length,load:!!document.querySelector('#gpxLoad'),del:!!document.querySelector('#gpxDel')})");
  await shot('m5-01-setup');
  await ev('location.reload();true'); await sleep(1800);
  res.persist = await ev("Object.keys(VT.ROUTES).filter(k=>k.indexOf('gpx_')===0).length");
  // Fahrt auf A->B bis ins Ziel
  const abId = res.ab.id;
  await ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=5;VT.setTS(25);VT.startRide({mode:'free',route:'" + abId + "'});true"); await sleep(1500);
  await shot('m5-02-gpx-ride');
  let scr = ''; for (let i = 0; i < 90; i++) { await sleep(1000); scr = await ev('curScreen'); if (scr === 'summary') break; }
  res.finish = await ev("(()=>{const r=JSON.parse(localStorage.getItem('vt.rides'))[0];return {scr:curScreen,dist:r.dist,fin:r.fin,real:r.real,rid:r.rid,t:r.t,ach:r.ach,ghost:!!localStorage.getItem('vt.ghost.'+r.rid),lb:JSON.parse(localStorage.getItem('vt.lb.'+r.rid+'.Zielsprint')||'[]').length}})()");
  await sleep(700); await shot('m5-03-summary');
  res.pop = await ev("document.querySelector('#achPop').textContent+' | '+((document.querySelector('#sumAch')||{}).textContent||'')");
  // Echte Strecken rendern
  await ev("VT.setTS(1);SEL.tod='tag';SEL.wx='klar';VT.S.bots=4;VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=R.s=R.prevS=9000;R.bots.forEach((b,i)=>b.dist=9000+i*7+5);true"); await sleep(2000);
  res.gotthardRide = await ev("({grade:+(gradeAt(R.route,R.s)*100).toFixed(1),elev:Math.round(elevAt(R.route,R.s))})");
  await shot('m5-04-gotthard');
  await ev("VT.endRide(false);SEL.tod='abend';VT.startRide({mode:'free',route:'ch_brienzersee'});R.cd=0;R.dist=R.s=R.prevS=15000;R.bots.forEach((b,i)=>b.dist=15000+i*7+5);true"); await sleep(2000);
  await shot('m5-05-brienzersee'); await ev('VT.endRide(false);true');
  // Erfolge
  await ev("VT.show('home');true"); await sleep(300); await ev("document.getElementById('toBadges').click();true"); await sleep(400);
  res.badges = await ev("({scr:curScreen,got:document.querySelectorAll('.badge.got').length,all:document.querySelectorAll('.badge').length,top:document.querySelector('#badgeTop').innerText.replace(/\\n/g,' ')})");
  await shot('m5-06-badges');
  // Trainingsplan
  await ev("document.querySelector('[data-act=back]:not([style])') ;VT.show('home');document.getElementById('toPlan').click();true"); await sleep(300);
  res.planChoose = await ev("document.querySelectorAll('#planBody [data-plan]').length");
  await ev("document.getElementById('plan-ftp6').click();true"); await sleep(400);
  res.plan = await ev("({cells:document.querySelectorAll('.cal button.c').length,next:(document.querySelector('#planNextBtn')||{}).textContent,today:document.querySelectorAll('.cal .today').length})");
  await shot('m5-07-plan');
  await ev("document.getElementById('pc-0-1').click();true"); await sleep(800);
  res.planRide = await ev("({scr:curScreen,wo:R.wo&&R.wo.def.name,plan:R.cfg.plan,steps:R.wo.def.steps.length})");
  await ev("R.cd=0;R.t=2700;R.wo.done=true;R.dist=20000;VT.endRide(true);true"); await sleep(1500);
  res.planDone = await ev("({done:Object.keys(JSON.parse(localStorage.getItem('vt.plan')).done),sumPlan:(document.querySelector('#sumPlan')||{}).textContent})");
  await ev("VT.show('home');true"); await sleep(300);
  res.homeNext = await ev("(()=>{const b=document.getElementById('homePlanNext');return b.style.display+'|'+b.textContent})()");
  await ev("VT.show('plan');true"); await sleep(300);
  res.planCell = await ev("document.getElementById('pc-0-1').className");
  await shot('m5-08-plan-done');
  await ev("document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));true"); await sleep(200); res.escPlan = await ev('curScreen');
  // FTP-Session startet Rampentest
  await ev("VT.planRun('0-0');true"); await sleep(500); res.ftpSess = await ev("({ftp:!!R.cfg.ftp,wo:R.wo.def.name})"); await ev('VT.endRide(false);true');
  // Handy hoch
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 915, deviceScaleFactor: 2, mobile: true }); await sleep(400);
  await ev("VT.show('plan');true"); await sleep(400); await shot('m5-09-phone-plan');
  res.phoneOverflowPlan = await ev('document.documentElement.scrollWidth<=innerWidth');
  await ev("VT.show('badges');true"); await sleep(400); await shot('m5-10-phone-badges');
  await ev("VT.show('home');true"); await sleep(400); await shot('m5-11-phone-home');
  res.phoneOverflow = await ev('document.documentElement.scrollWidth<=innerWidth');
  res.errors = errors;
  console.log(JSON.stringify(res, null, 1));
  chrome.kill(); execSync('pkill -f vt-chrome[-]m5 || true'); process.exit(0);
})().catch(e => { console.log('FAIL', e.message, JSON.stringify(res), errors); try { execSync('pkill -f vt-chrome[-]m5 || true'); } catch (x) {} process.exit(1); });
