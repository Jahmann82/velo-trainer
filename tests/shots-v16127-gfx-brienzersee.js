// Screenshots GPX-Gfx v0.16.129: Brienzersee/Thunersee Desktop + Handy (Höhenstrasse, Ufer, Dorf)
// Läuft über den echten server/server.js, damit fehlende Dateien (Allowlist) auffallen.
const { launch, sleep, START } = require('./lib-cdp');
const { spawn, execFileSync } = require('child_process');
const fs = require('fs'), os = require('os'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const OUT = path.join(__dirname, 'shots');
const ART = process.env.ART_DIR || '/opt/cursor/artifacts';
const PORT = 8776;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'vt-shots-bz-'));
const ENV = Object.assign({}, process.env, { DATA_DIR: DATA, PORT: String(PORT), SERVE_APP: '1', ALLOWED_ORIGINS: SRV, STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '' });
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

let server, b;
const cleanup = () => {
  if (b) b.close();
  if (server) server.kill();
  fs.rmSync(DATA, { recursive: true, force: true });
};

async function waitFor(expr, tries = 40) {
  for (let i = 0; i < tries; i++) {
    if (await b.ev(expr)) return true;
    await sleep(500);
  }
  throw new Error('Timeout: ' + expr);
}

(async () => {
  const invite = execFileSync('node', ['server/server.js', 'create-invite'], { cwd: REPO, env: ENV }).toString().match(/Einladung:\s*([A-Z2-9]{8})/)[1];
  server = spawn('node', ['server/server.js'], { cwd: REPO, env: ENV, stdio: 'ignore' });
  for (let i = 0; i < 50; i++) {
    try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(100); }
  }

  const U = SRV + '/?wiz=0&sim=1';
  const ready = "document.readyState==='complete'&&typeof ROUTES!=='undefined'";
  b = await launch(9386, { w: 1280, h: 720 });
  await b.nav(U, 1600);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 2000);
  await waitFor(ready);
  await b.ev("comEnsureSelfUrl().then(function(){show('community');return true})");
  await waitFor("!!document.getElementById('comJoin')");
  await b.ev("document.getElementById('comCode').value='" + invite + "';document.getElementById('comName').value='Test';document.getElementById('comJoin').click();true");
  await waitFor('comOn()');
  await b.ev('S.v3d=1;S.q3d=2;true');
  /* Physik anhalten: Software-Rendering braucht Sekunden pro Bild, die Fahrer sollen nicht davonfahren */
  await b.ev('rideStep=function(){};true');

  const spots = [['hoehenstrasse', 13500], ['ufer', 24150], ['dorf', 37650], ['haslital', 2900]];
  const sizes = [[1280, 720, false, 'desk'], [844, 390, true, 'phone']];
  for (const [w, h, mobile, lab] of sizes) {
    await b.size(w, h, mobile ? 2 : 1, mobile);
    for (const [tag, pos] of spots) {
      await b.ev(START('ch_brienzersee', 'tag', 'klar', pos));
      await waitFor('!!(G.ok&&GFXGPX.ready&&GFXGPX.mats&&G.bzFar)', 80);
      await b.ev("R.cd=0;R.cdDone=true;$('#hCount').style.display='none';true");
      await sleep(6000);
      const name = 'v16127-' + tag + '-' + lab + '.png', p = path.join(OUT, name);
      await b.shot(p);
      fs.copyFileSync(p, path.join(ART, name));
      console.log(JSON.stringify({ file: name, ...(await b.ev("({route:R.route.id,textures:Object.keys(GFXGPX.tex).length,elev:Math.round(R.route.el[Math.floor(R.s/SEG)]||0)})")) }));
      await b.ev('VT.endRide(false);true');
      await sleep(350);
    }
  }

  const missing = await b.ev("performance.getEntriesByType('resource').filter(e=>e.responseStatus>=400&&/\\/(assets|vendor|icons)\\//.test(e.name)).map(e=>e.responseStatus+' '+new URL(e.name).pathname)");
  const sw = await b.ev("Promise.race([navigator.serviceWorker.ready.then(r=>r.active.state),new Promise(r=>setTimeout(()=>r('nicht aktiv'),15000))])");
  console.log(JSON.stringify({ fehlendeDateien: missing, serviceWorker: sw, fehler: b.errors.slice(0, 5) }));
  cleanup();
  process.exit(missing.length || sw === 'nicht aktiv' ? 1 : 0);
})().catch(e => { console.error(e); cleanup(); process.exit(2); });
