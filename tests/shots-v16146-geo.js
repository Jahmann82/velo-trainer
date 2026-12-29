// v0.16.146: Before/After-Screenshots Serpentine (Gotthard) und Brienzersee-Ufer mit Geodaten.
// Aufruf: PHASE=before|after node tests/shots-v16146-geo.js
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const ART = process.env.ART_DIR || '/opt/cursor/artifacts';
const PHASE = process.env.PHASE || 'after';
const PORT = 8891;
fs.mkdirSync(ART, { recursive: true });

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.webp': 'image/webp' }[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9651, { w: 1280, h: 720 });
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 2000);
  for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof geoActive==='function'")); i++) await sleep(300);
  await b.ev('rideStep=function(){};true');

  const spots = [
    ['ch_gotthard', 9200, 'serpentine'],
    ['ch_gotthard', 5500, 'gotthard-wald'],
    ['ch_brienzersee', 24150, 'brienzersee-ufer']
  ];
  const sizes = [[1280, 720, false, 'desk'], [844, 390, true, 'phone']];

  for (const [w, h, mobile, lab] of sizes) {
    await b.size(w, h, mobile ? 2 : 1, mobile);
    for (const [route, dist, tag] of spots) {
      await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'" + route + "'});R.cd=0;R.dist=R.s=R.prevS=" + dist + ";R.v=0;G.cam=null;true");
      let ready = null;
      for (let t = 0; t < 120; t++) {
        await sleep(250);
        ready = await b.ev('(function(){var W=GEO.W;if(W){geoPlan(W,true);geoWork(40);if(!W.jobs.length){W.ready=true;if(typeof geoVeil==="function")geoVeil(false)}}return {act:!!(R&&R.route&&geoActive(R.route)),ready:!!(W&&W.ready),ahead:W?Math.round(geoAheadM()):0,jobs:W?W.jobs.length:0}})()');
        if (ready.act && ready.ready && ready.ahead >= 1500 && !ready.jobs) break;
      }
      await b.ev('(function(){var fix=performance.now();performance.now=function(){return fix};try{render3d();render3d();render3d()}finally{delete performance.now}return true})()');
      await sleep(200);
      const name = 'v16146-' + tag + '-' + PHASE + '-' + lab + '.png';
      await b.shot(path.join(ART, name));
      console.log('OK', name, ready);
      await b.ev('VT.endRide(false);true');
    }
  }
  b.close(); web.close();
  console.log('done', PHASE);
})().catch(e => { console.error(e); process.exit(1); });
