// Screenshots Fantasie-Gfx v0.16.131: Desktop + Handy für wald/canyon (JPEG, kein PNG-Hang)
const { launch, sleep, START } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const OUT = path.join(REPO, 'tests/shots');
const ART = '/opt/cursor/artifacts';
const PORT = 8771;
fs.mkdirSync(OUT, { recursive: true });
fs.mkdirSync(ART, { recursive: true });

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      const ext = path.extname(f);
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' }[ext] || 'text/plain', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const BASE = 'http://127.0.0.1:' + PORT + '/index.html';
  const b = await launch(9381);
  await b.nav(BASE + '?sim=1&auto=1', 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(BASE + '?sim=1&auto=1', 1800);
  await b.ev("S.v3d=1;S.q3d=2;true");

  const scenes = [
    ['wald', 2100, 'wald-lichtung'],
    ['wald', 5200, 'wald-welle'],
    ['canyon', 2800, 'canyon-anstieg'],
    ['canyon', 13200, 'canyon-station']
  ];
  const sizes = [
    [1920, 1080, false, 'desk'],
    [844, 390, true, 'phone']
  ];
  const meta = [];
  for (const [rt, pos, tag] of scenes) {
    for (const [w, h, mobile, lab] of sizes) {
      console.log('shot', tag, lab);
      await b.size(w, h, mobile ? 2 : 1, mobile);
      await b.ev(START(rt, 'tag', 'klar', pos));
      await sleep(2000);
      await b.ev("R.cd=0;R.cdDone=true;var el=document.getElementById('hCount');if(el)el.style.display='none';typeof syncRiderFan==='function'&&syncRiderFan();typeof fanLoadTex==='function'&&fanLoadTex();true");
      for (let t = 0; t < 48; t++) {
        const ready = await b.ev(`(function(){
          var leaf=0;try{var t=FAN3&&FAN3.tpl&&FAN3.tpl.pine;if(t)t.root.traverse(function(o){if(!o.isMesh)return;var mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(function(m){if(m&&/leav/i.test(m.name||'')&&m.map)leaf=1})})}catch(e){}
          return !!(FAN&&FAN.ready&&FAN.mats&&typeof FAN3!=='undefined'&&FAN3.st>=2&&leaf&&FAN3.placed&&FAN3.placed.length);
        })()`);
        if (ready) break;
        await sleep(250);
      }
      await sleep(900);
      const name = 'v16128-' + tag + '-' + lab + '.jpg';
      const p1 = path.join(OUT, name);
      const p2 = path.join(ART, name);
      const r = await b.send('Page.captureScreenshot', { format: 'jpeg', quality: 86 });
      fs.writeFileSync(p1, Buffer.from(r.result.data, 'base64'));
      fs.copyFileSync(p1, p2);
      const info = await b.ev("({ok:!!G.ok,route:R.route.id,fan:!!R.route.fanGfx,fps:G.fps||0,tex:!!(FAN&&FAN.ready),gltf:typeof FAN3!=='undefined'?FAN3.st:0})");
      meta.push({ file: name, w, h, ...info });
      console.log(' ok', name, info);
      await b.ev('VT.endRide(false);true');
      await sleep(250);
    }
  }
  console.log(JSON.stringify({ meta, errors: b.errors }, null, 2));
  b.close(); web.close();
  process.exit(b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
