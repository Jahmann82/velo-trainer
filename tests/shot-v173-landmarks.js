/* Landmark-Screenshots v0.17.3: Eschlikon, Balterswil, Bichelsee, Rüetschberg-Anstieg, Abfahrt Richtung Aadorf, Aadorf */
const { launch, sleep } = require('./lib-cdp');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const OUT = process.env.SHOT_OUT || '/opt/cursor/artifacts';
fs.mkdirSync(OUT, { recursive: true });
const web = http.createServer((q, s) => {
  let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  fs.readFile(path.join(REPO, f), (e, d) => {
    if (e) { s.writeHead(404); return s.end(); }
    const ext = path.extname(f);
    s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp' }[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    s.end(d);
  });
});

(async () => {
  await new Promise(r => web.listen(8802, '127.0.0.1', r));
  const b = await launch(9567, { w: 1600, h: 900 });
  const U = 'http://127.0.0.1:8802/index.html?sim=1&auto=1&wiz=0';
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2000);

  async function start(id, dist) {
    try { await b.ev('VT.endRide(false);true'); } catch (e) {}
    await sleep(250);
    await b.ev("pause(false);S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=1;VT.setTS(1);VT.startRide({mode:'free',route:'" + id + "'});R.cd=0;R.dist=" + dist + ";R.s=" + dist + ";R.prevS=" + dist + ";R.v=0;G.cam=null;true");
    for (let i = 0; i < 160; i++) {
      const st = await b.ev('(function(){try{return {act:!!(GEO.W&&GEO.W.ready&&geoActive(R.route)),elev:!!(R.route._geo&&R.route._geo.elevDem),ahead:GEO.W?geoAheadM():0}}catch(e){return {act:false}}})()');
      if (st.act && st.elev && st.ahead > 800) break;
      await sleep(300);
    }
    for (let i = 0; i < 40; i++) {
      await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
      const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0}})()');
      if (st.ahead > 1000 && st.jobs < 6) break;
      await sleep(100);
    }
    await b.ev('pause(true);R.v=0;R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';G.cam=null;true');
    for (let s = 0; s < 16; s++) await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
  }

  const shots = [
    ['v173-eschlikon.png', 'ch_ruetschberg', 180],
    ['v173-balterswil.png', 'ch_ruetschberg', 2640],
    ['v173-bichelsee.png', 'ch_ruetschberg', 5800],
    ['v173-ruetschberg-climb.png', 'ch_ruetschberg', 7150],
    ['v173-descent-aadorf.png', 'ch_ruetschberg', 8800],
    ['v173-aadorf.png', 'ch_ruetschberg', 15350]
  ];
  let cur = null;
  for (const [name, id, dist] of shots) {
    if (cur !== id) { await start(id, dist); cur = id; }
    else {
      await b.ev('R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;true');
      for (let i = 0; i < 50; i++) {
        await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
        const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0}})()');
        if (st.ahead > 1000 && st.jobs < 6) break;
        await sleep(100);
      }
      await b.ev('pause(true);R.v=0;R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';true');
      for (let s = 0; s < 16; s++) await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
    }
    const meta = await b.ev('(function(){var r=R.route,i=Math.floor(R.dist/SEG)%r.n;return {dist:R.dist,el:+r.el[i].toFixed(1),gr:+(r.gr[i]*100).toFixed(1),climb:Math.round(r.climb),elevDem:!!(r._geo&&r._geo.elevDem),act:geoActive(r),half:+r.roadHalf[i].toFixed(2)}})()');
    console.log(name, meta);
    const png = await b.ev('(function(){render3d();var gl=G.gl,cv=G.cv,w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");var img=x.createImageData(w,h);for(var y=0;y<h;y++)img.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);x.putImageData(img,0,0);return c.toDataURL("image/png")})()');
    fs.writeFileSync(path.join(OUT, name), Buffer.from(png.split(',')[1], 'base64'));
  }
  await b.close(); web.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
