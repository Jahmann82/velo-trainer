// 3D-Screenshots: node tests/shots3d.js <präfix> [port] [basis-url]
const { launch, sleep, START } = require('./lib-cdp');
const P = process.argv[2] || 'x', PORT = +(process.argv[3] || 9360), BASE = process.argv[4] || 'http://localhost:8765/index.html';
const OUT = '/workspace/velo-trainer/tests/shots/';
(async () => {
  const b = await launch(PORT); await b.size(1920, 1080);
  await b.nav(BASE + '?sim=1&auto=1'); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true"); await b.nav(BASE + '?sim=1&auto=1');
  await b.ev("document.querySelectorAll('.screen').forEach(s=>{});var w=document.getElementById('wizard');if(w)w.classList.remove('show');true");
  await b.ev("VT.S.v3d=1;VT.S.q3d=2;true");
  const scenes = [['alp', 'tag', 'klar', 5200, 'alp'], ['ch_gotthard', 'tag', 'klar', 9000, 'gotthard'], ['see', 'abend', 'wolkig', 6000, 'see'], ['wald', 'morgen', 'nebel', 2000, 'wald']];
  const out = {};
  for (const [rt, tod, wx, pos, n] of scenes) {
    await b.ev(START(rt, tod, wx, pos)); await sleep(3000);
    await b.shot(OUT + P + '-' + n + '.png');
    out[n] = await b.ev("({ok:VT.G.ok,chunks:Object.keys(VT.G.chunks).length,fps:VT.G.fps,route:R.route.id})");
    await b.ev('VT.endRide(false);true'); await sleep(400);
  }
  console.log(JSON.stringify({ out, errors: b.errors }));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
