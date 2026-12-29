// Screenshots GPX-Gfx v0.16.141: Gotthard Desktop + Handy (Tal, Serpentine, Pass)
// Über echten Community-Server (server/server.js) inkl. Einladungs-Gate.
const { launch, sleep, START } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const OUT = path.join(REPO, 'tests/shots');
const ART = '/opt/cursor/artifacts';
const PORT = 8772;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-gpx-shot-' + Date.now();
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });
fs.mkdirSync(DATA, { recursive: true });

function createInvite(dataDir) {
  const out = execSync('node server/server.js create-invite --max-uses 4', {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/) || out.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Invite: ' + out);
  return m[1];
}

(async () => {
  const env = Object.assign({}, process.env, {
    PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1', HOST: '127.0.0.1',
    STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '',
    ALLOWED_ORIGINS: SRV + ',http://localhost:8765'
  });
  const srv = spawn('node', ['server/server.js'], { cwd: REPO, env, stdio: 'ignore' });
  let ready = false;
  for (let i = 0; i < 50; i++) {
    try { await fetch(SRV + '/api/health'); ready = true; break; } catch (e) { await sleep(200); }
  }
  if (!ready) { console.error('server/server.js not healthy'); srv.kill(); process.exit(2); }

  const code = createInvite(DATA);
  const join = await (await fetch(SRV + '/api/join', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name: 'Shot', label: 'gfx-gpx' })
  })).json();
  if (!join.token) { console.error('join failed', join); srv.kill(); process.exit(2); }
  const comLs = JSON.stringify({ url: SRV, token: join.token, user: join.user, serveApp: 1, sent: {} });

  const BASE = SRV + '/';
  const b = await launch(9382);
  await b.send('Network.enable');
  await b.send('Network.setBypassServiceWorker', { bypass: true });
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.nav(BASE + '?sim=1&auto=1&wiz=0&v=16141', 1200);
  await b.ev("localStorage.clear();sessionStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com'," + JSON.stringify(comLs) + ");true");
  await b.nav(BASE + '?sim=1&auto=1&wiz=0&v=16141', 1800);
  await b.ev("S.v3d=1;S.q3d=2;var w=document.getElementById('wizard');if(w)w.classList.remove('show');if(typeof show==='function')show('home');true");
  await sleep(600);
  const gate = await b.ev("({scr:typeof curScreen!=='undefined'?curScreen:null,on:typeof comOn==='function'&&comOn(),gate:typeof comNeedsGate==='function'&&comNeedsGate()})");
  if (gate.gate || !gate.on) {
    console.error('invite gate still active', gate);
    srv.kill(); process.exit(2);
  }

  const texOk = await b.ev("(async()=>{try{var r=await fetch('assets/tex/rock_diff_512.jpg');return r.status}catch(e){return -1}})()");
  if (texOk !== 200) console.error('assets/tex/rock_diff_512.jpg status', texOk);

  /* Physik anhalten: Software-Rendering braucht lange pro Bild */
  await b.ev('var _rsShot=rideStep;rideStep=function(){_rsShot(0)};true');
  const scenes = [
    ['ch_gotthard', 2000, 'gotthard-tal'],
    /* ~5.5 km: Anstieg unter Waldgrenze – GLTF-Pines  */
    ['ch_gotthard', 5500, 'gotthard-mid'],
    /* 9200: Serpentine (Review-Punkt) */
    ['ch_gotthard', 9200, 'gotthard-serpentine'],
    /* 10400: weiterer Anstieg */
    ['ch_gotthard', 10400, 'gotthard-serp-ground'],
    ['ch_gotthard', 12400, 'gotthard-pass']
  ];
  const sizes = [
    [1920, 1080, false, 'desk'],
    [844, 390, true, 'phone']
  ];
  const meta = [];
  for (const [rt, pos, tag] of scenes) {
    for (const [w, h, mobile, lab] of sizes) {
      await b.size(w, h, mobile ? 2 : 1, mobile);
      await b.ev(START(rt, 'tag', 'klar', pos));
      for (let i = 0; i < 16; i++) {
        await sleep(500);
        const ok = await b.ev('!!(G&&G.ok&&GFXGPX&&GFXGPX.ready)');
        if (ok) break;
      }
      /* echte Quaternius-GLTF-Pines (GPX3) – sonst nur RawShader-Fallback */
      for (let i = 0; i < 40; i++) {
        await sleep(400);
        const st = await b.ev('typeof GPX3!=="undefined"?GPX3.st:0');
        if (st === 2) break;
      }
      await b.ev('if(typeof GPX3!=="undefined"){GPX3.lastI=-999;GPX3._proxyKey=null}true');
      await sleep(3200);
      await b.ev('if(typeof gpx3Sync==="function"&&R&&R.route){GPX3.lastI=-999;gpx3Sync(R.route,T3.U&&T3.U.uCam)}true');
      await sleep(800);
      await b.ev("R.cd=0;R.cdDone=true;['cd','countDown','countdown'].forEach(function(id){var el=document.getElementById(id);if(el){el.style.display='none';el.textContent='';el.innerHTML='';}});var st=document.querySelector('.cd,.countdown,#rideCd');if(st){st.style.display='none';st.textContent='';}true");
      await sleep(3500);
      await b.ev("(function(){var fix=performance.now();performance.now=function(){return fix};try{render3d()}finally{delete performance.now}return true})()");
      await sleep(1500);
      const name = 'v16141-' + tag + '-' + lab + '.png';
      const p1 = path.join(OUT, name);
      const p2 = path.join(ART, name);
      await b.shot(p1);
      fs.copyFileSync(p1, p2);
      const info = await b.ev("({ok:!!(G&&G.ok),route:R.route&&R.route.id,gfx:!!(R.route&&R.route.gfxGpx),tex:!!(GFXGPX&&GFXGPX.ready),gpx3:typeof GPX3!=='undefined'?GPX3.st:0,placed:typeof GPX3!=='undefined'&&GPX3.placed?GPX3.placed.length:0,elev:Math.round(R.route.el[Math.floor(R.s/SEG)]||0),scr:curScreen})");
      meta.push({ file: name, w, h, ...info });
      await b.ev('VT.endRide(false);true');
      await sleep(350);
    }
  }
  console.log(JSON.stringify({ meta, errors: b.errors, texHttp: texOk, gate }, null, 2));
  b.close();
  srv.kill();
  const bad = meta.some(m => !m.ok || m.scr === 'community');
  process.exit(bad || b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
