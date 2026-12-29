const { launch, sleep } = require('./lib-cdp');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..'), OUT = '/opt/cursor/artifacts';
const web = http.createServer((q, s) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  fs.readFile(path.join(REPO, f), (e, d) => {
    if (e) { s.writeHead(404); return s.end(); }
    const ext = path.extname(f);
    s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[ext] || 'application/octet-stream' });
    s.end(d);
  });
});
const SHOTS = [
  { file: 'geo017-gotthard.png', id: 'ch_gotthard', dist: 2500 },
  { file: 'geo017-brienzersee.png', id: 'ch_brienzersee', dist: 8000 },
  { file: 'geo017-ruetschberg-bichelsee.png', id: 'ch_ruetschberg', dist: 6500 },
  { file: 'geo017-ruetschberg.png', id: 'ch_ruetschberg', dist: 8500 }
];
(async () => {
  await new Promise(r => web.listen(8791, '127.0.0.1', r));
  const b = await launch(9571, { w: 1600, h: 900 });
  await b.nav('http://localhost:8791/index.html?sim=1&auto=1&wiz=0', 1800);
  let last = null;
  for (const s of SHOTS) {
    if (last !== s.id) {
      await b.ev(`if(typeof R!=='undefined'&&R)VT.endRide(false);S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=1;VT.setTS(1);VT.startRide({mode:'free',route:'${s.id}'});R.cd=0;true`);
      for (let i = 0; i < 120; i++) {
        const st = await b.ev(`!!(GEO.W&&GEO.W.ready&&geoActive(R.route)&&GEO.hiImpPaint&&GEO.pmat)`);
        if (st) break; await sleep(250);
      }
      last = s.id;
    }
    await b.ev(`R.dist=${s.dist};R.s=${s.dist};R.prevS=${s.dist};R.v=0;G.cam=null;true`);
    for (let i = 0; i < 30; i++) {
      await b.ev('render3d();true');
      const st = await b.ev(`(function(){var W=GEO.W;return {ahead:geoAheadM(),jobs:W?W.jobs.length:0,pc:GEO.photoG&&GEO.photoG.cnt||0}})()`);
      if (st.ahead > 1200 && st.jobs < 5 && st.pc > 20) break;
      await sleep(150);
    }
    await sleep(300); await b.ev('render3d();true');
    const meta = await b.ev(`({pc:GEO.photoG&&GEO.photoG.cnt||0,photo:!!GEO.hiImpPaint,dist:R.dist,id:R.route.id})`);
    console.log(s.file, meta);
    await b.shot(path.join(OUT, s.file));
  }
  await b.close(); web.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
