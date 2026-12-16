// v0.16.5: Screenshots 412x891 2D/3D + Ausschnitte der Velos
const { launch, sleep } = require('./lib-cdp');
const OUT = '/workspace/velo-trainer/research/v165';
require('fs').mkdirSync(OUT, { recursive: true });
(async () => {
  for (const m of ['2d', '3d']) {
    const b = await launch(m === '2d' ? 9481 : 9482);
    await b.size(412, 891, 2, true);
    const u = 'http://localhost:8765/'+(process.env.PAGE||'index.html')+'?wiz=0&v3d=' + (m === '3d' ? 1 : 0);
    await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
    await b.ev("document.getElementById('demoBtn').click();true"); await sleep(m === '3d' ? 9000 : 6000);
    await b.shot(OUT + '/'+(process.env.TAG||'v165')+'-' + m + '.png');
    const pos = await b.ev("JSON.stringify({w:innerWidth,h:innerHeight})");
    for (const [n, c] of Object.entries(process.env.CLIP ? JSON.parse(process.env.CLIP)[m] : {})) {
      const r = await b.send('Page.captureScreenshot', { format: 'png', clip: { x: c[0], y: c[1], width: c[2], height: c[3], scale: 3 } });
      require('fs').writeFileSync(OUT + '/'+(process.env.TAG||'v165')+'-' + m + '-' + n + '.png', Buffer.from(r.result.data, 'base64'));
    }
    console.log(m, pos, b.errors.slice(0, 2));
    b.close();
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
