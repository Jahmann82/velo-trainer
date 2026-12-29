// Screenshots Hi-Gfx Realismus v0.16.120: Desktop + Handy quer für see/coast/alp
const { launch, sleep, START } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const OUT = path.join(REPO, 'tests/shots');
const ART = '/opt/cursor/artifacts';
const PORT = 8781;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      const ext = path.extname(f);
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.glb': 'model/gltf-binary' }[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + PORT + '/index.html';
  const b = await launch(9391);
  await b.nav(BASE + '?sim=1&auto=1', 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(BASE + '?sim=1&auto=1', 2000);
  await b.ev('S.v3d=1;S.q3d=2;true');

  const scenes = [
    ['see', 765, 'see-dorf'],
    ['coast', 545, 'coast-kueste'],
    ['alp', 19045, 'alp-pass']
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
      await sleep(3500);
      await b.ev("R.cd=0;R.cdDone=true;R.paused=true;R.v=0;S.q3d=2;typeof hiRealLoadTex==='function'&&hiRealLoadTex();true");
      /* Texturen und GLB laden, max ~20s warten */
      for (let w = 0; w < 40; w++) {
        await sleep(500);
        const st = await b.ev("!!(HIREAL&&HIREAL.ready&&HIREAL.gltfOk&&G&&G.ok)");
        if (st) break;
      }
      await b.ev("R.paused=true;R.v=0;true");
      await sleep(4200);
      const name = 'v16120-' + tag + '-' + lab + '.png';
      const p1 = path.join(OUT, name);
      const p2 = path.join(ART, name);
      await b.shot(p1);
      fs.copyFileSync(p1, p2);
      const info = await b.ev("({ok:!!G.ok,route:R.route.id,hi:!!R.route.hiGfx,tex:!!(HIREAL&&HIREAL.ready),fps:G.fps||0})");
      meta.push({ file: name, w, h, ...info });
      await b.ev('VT.endRide(false);true');
      await sleep(400);
    }
  }
  console.log(JSON.stringify({ meta, errors: b.errors }, null, 2));
  b.close(); web.close();
  process.exit(b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
