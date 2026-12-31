// M6-Test: 3D fps, Qualitätsstufen, WebGL-Notansicht, TV-Modus D-Pad, Wake Lock (v0.16.61: kein 2D mehr)
const fs = require('fs');
const { openChrome } = require('./lib-cdp');
try { process.stdout._handle && process.stdout._handle.setBlocking(true); process.stderr._handle && process.stderr._handle.setBlocking(true); } catch (e) {}
const OUT = __dirname + '/../tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], res = {};
const progress = (m) => { console.error('[m6] ' + m); };
(async () => {
  const { chrome, ws } = await openChrome(9340, {
    killPattern: 'vt-chrome[-]m6',
    args: (a) => ['--headless=new', '--no-sandbox', '--disable-dev-shm-usage', '--remote-debugging-port=9340', '--user-data-dir=/tmp/vt-chrome-m6-' + Date.now() + '-' + a, '--window-size=1920,1080', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', 'about:blank']
  });
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise((r, rej) => { const i = ++id; const t = setTimeout(() => { if (pend[i]) { delete pend[i]; rej(new Error('CDP timeout ' + method)); } }, 240000); pend[i] = (m) => { clearTimeout(t); r(m); }; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const key = async (k, code) => { await send('Input.dispatchKeyEvent', { type: 'keyDown', key: k, code: code || k, windowsVirtualKeyCode: { ArrowUp: 38, ArrowDown: 40, ArrowLeft: 37, ArrowRight: 39, Enter: 13, Escape: 27 }[k] || k.toUpperCase().charCodeAt(0) }); await send('Input.dispatchKeyEvent', { type: 'keyUp', key: k, code: code || k }); };
  // Volle FPS-Probe (24 rAF): nur wo p95/fps-Verteilung nützt. Übrige Szenen: Render-Snap (gleiche ok/chunks/shown-Abdeckung).
  // Früher 150 Frames × 9 Messungen ≈ 7–12 Min auf SwiftShader (~3 fps); Assertion hing nie an Frame-Anzahl.
  const FPS = "new Promise(r=>{const ts=[];let last=performance.now();function f(){const n=performance.now();ts.push(n-last);last=n;if(ts.length<24)requestAnimationFrame(f);else{ts.shift();ts.sort((a,b)=>a-b);const t0=performance.now();for(let i=0;i<40;i++)VT.render();const rc=(performance.now()-t0)/40;r({fps:Math.round(1000/(ts.reduce((a,b)=>a+b,0)/ts.length)),p95:+ts[Math.floor(ts.length*.95)].toFixed(1),renderMs:+rc.toFixed(2),lvl:VT.G.lvl,glFps:VT.G.fps,scale:+VT.G.scale.toFixed(2)})}}requestAnimationFrame(f)})";
  const SNAP = "new Promise(r=>{let n=0;function f(){if(++n<8)requestAnimationFrame(f);else{const t0=performance.now();for(let i=0;i<20;i++)VT.render();r({fps:VT.G.fps||0,p95:0,renderMs:+((performance.now()-t0)/20).toFixed(2),lvl:VT.G.lvl,glFps:VT.G.fps||0,scale:+VT.G.scale.toFixed(2)})}}requestAnimationFrame(f)})";
  // phone3d: Shader und Texturen in Aufwärmbildern, danach Median einzelner render()-Zeiten. Schwelle bleibt < 10 ms.
  const PHONE_MS = "new Promise(r=>{let warm=0;function w(){VT.G.lvl=0;q3Apply();VT.render();if(++warm<48)requestAnimationFrame(w);else{const ts=[];function f(){VT.G.lvl=0;q3Apply();const t0=performance.now();VT.render();ts.push(performance.now()-t0);if(ts.length<120)requestAnimationFrame(f);else{const ord=ts.slice().sort((a,b)=>a-b);r({fps:VT.G.fps||0,p95:+ord[Math.floor(ord.length*.95)].toFixed(2),renderMs:+ord[ord.length>>1].toFixed(2),lvl:VT.G.lvl,glFps:VT.G.fps||0,scale:+VT.G.scale.toFixed(2),n:ts.length,warm:warm})}}requestAnimationFrame(f)}}requestAnimationFrame(w)})";
  const START = (rt, tod, wx, pos) => "SEL.tod='" + tod + "';SEL.wx='" + wx + "';VT.S.bots=8;VT.setTS(1);VT.startRide({mode:'free',route:'" + rt + "'});R.cd=0;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";R.v=8;R.bots.forEach((b,i)=>{b.dist=" + pos + "+[-8,3,6,9,14,18,25,40][i];b.v=8});true";
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1200);
  await ev('localStorage.clear();location.reload();true'); await sleep(1200);
  res.version = await ev("document.querySelector('#home p').textContent");
  res.webgl = await ev("(()=>{const g=document.createElement('canvas').getContext('webgl');if(!g)return null;const d=g.getExtension('WEBGL_debug_renderer_info');return d?g.getParameter(d.UNMASKED_RENDERER_WEBGL):'ja'})()");
  res.defaultView = await ev('VT.S.v3d');
  res.noV3dSwitch = await ev("!document.querySelector('[data-tc=v3d]')&&!document.getElementById('desk3d')&&!document.getElementById('demo3d')");
  // Alte 2D-Einstellung muss nach Laden zu 3D werden
  await ev("VT.S.v3d=0;localStorage.setItem('vt.settings',JSON.stringify(Object.assign({},VT.S,{v3d:0})));true");
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1200);
  res.migratedView = await ev('VT.S.v3d');
  // 3D Auto – alle 6 Szenen starten/rendern/Screenshot; volle FPS nur auf alp
  await ev("VT.S.v3d=1;VT.S.q3d=0;true");
  const scenes = [['alp', 'tag', 'klar', 5200], ['coast', 'morgen', 'klar', 3000], ['see', 'abend', 'wolkig', 6000], ['canyon', 'tag', 'regen', 8000], ['wald', 'nacht', 'klar', 2000], ['ch_gotthard', 'tag', 'nebel', 9000]];
  res.scenes = [];
  for (const [rt, tod, wx, pos] of scenes) {
    await ev(START(rt, tod, wx, pos)); await sleep(400);
    const f = await ev(rt === 'alp' ? FPS : SNAP);
    const st = await ev("({ok:VT.G.ok,fail:VT.G.fail,shown:getComputedStyle(document.getElementById('gl')).display,chunks:Object.keys(VT.G.chunks).length})");
    res.scenes.push({ rt, tod, wx, ...f, ...st }); progress('3d ' + rt + ' fps=' + f.fps); await shot('m6-3d-' + rt + '-' + tod + '-' + wx);
    await ev('VT.endRide(false);true'); await sleep(200);
  }
  res.renderer = await ev('VT.G.renderer');
  // Qualitätsstufen (spr/range sind die eigentliche Prüfung; FPS-Snap reicht)
  res.q = {};
  for (const [q, n] of [[1, 'niedrig'], [2, 'hoch']]) { await ev('VT.S.q3d=' + q + ';true'); await ev(START('alp', 'tag', 'klar', 5200)); await sleep(400); res.q[n] = await ev(SNAP); res.q[n].spr = await ev('VT.G.spr'); res.q[n].range = await ev('VT.G.range'); progress('q ' + n + ' fps=' + res.q[n].fps); await ev('VT.endRide(false);true'); await sleep(200); }
  // Auto-Absenkung über qAuto (live: slow>2500). Direktaufruf – gleiche Logik wie im Render-Pfad, ohne SwiftShader-Wartezeit.
  await ev('VT.S.q3d=0;true'); await ev(START('alp', 'tag', 'klar', 5200)); await sleep(400);
  /* qWarmUntil=0: Absenkung bewusst ausserhalb der Aufwärmsperre prüfen */
  res.autoDown = await ev("(()=>{VT.G.lvl=0;VT.G.slow=0;VT.G.fast=0;VT.G.ema=30;VT.G.bad={};VT.G.qWarmUntil=0;const t0=performance.now();for(let i=0;i<220;i++)qAuto(VT.G,24,t0+i*24,function(){});q3Apply();return {lvl:VT.G.lvl,scale:+VT.G.scale.toFixed(2),spr:VT.G.spr}})()");
  progress('autoDown lvl=' + res.autoDown.lvl);
  // Kamera C; Taste V schaltet nicht mehr um
  await key('c'); await sleep(400); res.cam = await ev('VT.S.cam3d'); await shot('m6-3d-heli'); await key('c');
  await key('v'); await sleep(200); res.afterV = await ev('VT.S.v3d'); await sleep(300); res.glHiddenAfterV = await ev("getComputedStyle(document.getElementById('gl')).display");
  await key('v'); await sleep(200); res.afterV2 = await ev('VT.S.v3d');
  await ev('VT.endRide(false);true'); await sleep(200);
  // Wake Lock (echt in headless + Mock)
  res.wlReal = await ev("new Promise(r=>{VT.startRide({mode:'free',route:'wald'});setTimeout(()=>r({api:!!navigator.wakeLock,state:VT.WL.state}),800)})"); await ev('VT.endRide(false);true');
  res.wlMock = await ev("new Promise(r=>{let n=0,last=null;const fake={request:()=>{n++;const l=new EventTarget();l.released=false;l.release=()=>{if(l.released)return Promise.resolve();l.released=true;l.dispatchEvent(new Event('release'));return Promise.resolve()};last=l;return Promise.resolve(l)}};Object.defineProperty(navigator,'wakeLock',{value:fake,configurable:true});VT.startRide({mode:'free',route:'wald'});setTimeout(()=>{const a={n,state:VT.WL.state};last.release();const b={state:VT.WL.state};document.dispatchEvent(new Event('visibilitychange'));setTimeout(()=>{const c={n,state:VT.WL.state};VT.endRide(false);setTimeout(()=>r({start:a,afterRelease:b,afterVisible:c,afterEnd:{released:last.released,state:VT.WL.state}}),200)},300)},800)})");
  // TV-Modus + D-Pad-Abdeckung aller Menüs
  await ev("localStorage.setItem('vt.settings',JSON.stringify(VT.S));true");
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1&tv=1' }); await sleep(1200);
  res.tvClass = await ev("document.documentElement.classList.contains('tv')&&document.body.classList.contains('tv')");
  res.dpad = {};
  for (const sc of ['home', 'setup', 'sensors', 'diag', 'settings', 'history', 'plan', 'badges']) { await ev("VT.show('" + sc + "');true"); await sleep(150); res.dpad[sc] = await ev('VT.dpadCover()'); if (sc === 'home' || sc === 'settings' || sc === 'setup') await shot('m6-tv-' + sc); }
  await ev("VT.show('settings');true"); await sleep(150); await key('Escape'); await sleep(200); res.backFromSettings = await ev('curScreen');
  await ev("VT.show('home');true"); await sleep(150);
  res.focusVisible = await ev("(()=>{const b=document.activeElement;if(!b||b.tagName!=='BUTTON')return 'kein Fokus';const cs=getComputedStyle(b);return cs.outlineStyle+' '+cs.boxShadow.slice(0,40)})()");
  // D-Pad: Fahrt per Tasten starten
  await ev("VT.show('setup');true"); await sleep(150);
  await ev(START('alp', 'abend', 'klar', 5200)); await sleep(800);
  res.tvHud = await ev("(()=>{const t=[...document.querySelectorAll('#ride .tile')].filter(e=>e.offsetParent).map(e=>e.getBoundingClientRect());let ov=0,out=0;for(let i=0;i<t.length;i++){const a=t[i];if(a.left<innerWidth*.03||a.right>innerWidth*.97||a.top<innerHeight*.03||a.bottom>innerHeight*.97)out++;for(let j=i+1;j<t.length;j++){const b=t[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)ov++}}return {tiles:t.length,overlap:ov,outsideSafe:out,valPx:parseFloat(getComputedStyle(document.querySelector('#ride .tile .val')).fontSize)}})()");
  await shot('m6-tv-ride-3d');
  await key('Escape'); await sleep(200); res.pauseOnBack = await ev("document.getElementById('pause').classList.contains('show')");
  res.pauseDpad = await ev('VT.dpadCover()');
  await key('Escape'); await sleep(200); res.resumeOnBack = await ev("!document.getElementById('pause').classList.contains('show')");
  await ev('VT.endRide(false);VT.S.tv=0;true'); await sleep(200);
  progress('tv done');
  // Kein WebGL -> Fail-Meldung (kein schwarzer Bildschirm, keine 2D-Landschaft)
  const inj = await send('Page.addScriptToEvaluateOnNewDocument', { source: "(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,o){if(/webgl/.test(t))return null;return g.call(this,t,o)}})()" });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1200);
  await ev(START('coast', 'tag', 'klar', 3000)); await sleep(800);
  res.noGl = await ev("({ok:VT.G.ok,v3d:VT.S.v3d,glShown:!!document.getElementById('gl')&&getComputedStyle(document.getElementById('gl')).display!=='none',failMsg:GLFAIL_MSG,center:(()=>{const c=document.getElementById('cv'),x=c.getContext('2d'),d=x.getImageData(c.width/2,c.height*.45,1,1).data;return [d[0],d[1],d[2]]})()})");
  await key('v'); await sleep(200); res.noGlToggle = await ev("({v3d:VT.S.v3d})");
  await shot('m6-nogl-fail'); await ev('VT.endRide(false);true');
  await send('Page.removeScriptToEvaluateOnNewDocument', { identifier: inj.result.identifier });
  // Handy
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 891, deviceScaleFactor: 2.6, mobile: true });
  await send('Page.navigate', { url: 'http://localhost:8765/index.html?sim=1&auto=1' }); await sleep(1200);
  await ev('VT.S.q3d=0;true'); await ev(START('alp', 'tag', 'klar', 5200)); await sleep(400);
  await ev('VT.G.lvl=0;VT.G.slow=0;VT.G.fast=0;VT.G.ema=16.7;q3Apply();true');
  res.phone3d = await ev(PHONE_MS); res.phoneGl = await ev("({w:document.getElementById('gl').width,h:document.getElementById('gl').height,lvl:VT.G.lvl})"); progress('phone3d fps=' + res.phone3d.fps + ' lvl=' + res.phone3d.lvl + ' renderMs=' + res.phone3d.renderMs); await shot('m6-phone-3d');
  await ev('VT.endRide(false);true');
  res.errors = errors;
  fs.writeFileSync(OUT + '/m6-result.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1));
  ws.close(); chrome.kill();
  if (!(res.phone3d && res.phone3d.lvl === 0 && res.phone3d.renderMs < 10)) { console.error('phone3d Stufe 0 renderMs muss unter 10 ms liegen', res.phone3d); process.exit(1); }
  process.exit(0);
})().catch(e => { console.log('FEHLER', e.message, JSON.stringify(res).slice(0, 2000), errors); process.exit(1); });
