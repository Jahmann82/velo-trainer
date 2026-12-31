/* Kehren-Screenshots v0.17.5: die drei engsten Gotthard-Bögen auf der gefahrenen Linie. */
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
  await new Promise(r => web.listen(8805, '127.0.0.1', r));
  const b = await launch(9568, { w: 1600, h: 900 });
  const U = 'http://127.0.0.1:8805/index.html?sim=1&auto=1&wiz=0';
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2000);

  await b.ev("pause(false);S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.v=0;true");
  for (let i = 0; i < 160; i++) {
    const st = await b.ev('(function(){try{return {act:!!(GEO.W&&GEO.W.ready&&geoActive(R.route)),ahead:GEO.W?geoAheadM():0}}catch(e){return {act:false}}})()');
    if (st.act && st.ahead > 800) break;
    await sleep(300);
  }

  const curves = await b.ev(`(function(){
    var r=R.route, n=Math.round(r.fin/SEG), cands=[];
    function rad(i,span){var a=rpos(r,Math.max(0,i-span)),b=rpos(r,i),c=rpos(r,Math.min(r.n-1,i+span));
      var ab=Math.hypot(b[0]-a[0],b[2]-a[2]),bc=Math.hypot(c[0]-b[0],c[2]-b[2]),ac=Math.hypot(c[0]-a[0],c[2]-a[2]);
      var area=Math.abs((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]))/2; if(area<1e-3)return 1e9; return ab*bc*ac/(4*area)}
    for(var i=4;i<n-4;i++){var radM=rad(i,3); if(radM<16) cands.push({R:radM,i:i,km:i*SEG/1000})}
    cands.sort(function(a,b){return a.R-b.R});
    var picked=[];
    cands.forEach(function(c){ if(picked.every(function(p){return Math.abs(p.km-c.km)>0.08})) picked.push(c)});
    return picked.slice(0,3).map(function(c){
      var i=c.i, lat=null, lon=null;
      return {km:+c.km.toFixed(2), R:+c.R.toFixed(1), el:+r.el[i].toFixed(0), dist:i*SEG, i:i};
    });
  })()`);

  const shots = [];
  for (let n = 0; n < curves.length; n++) {
    const c = curves[n];
    const dist = Math.max(0, c.dist - 18);
    await b.ev('R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;GEO.W.at=-1e9;GEO.W.ready=true;geoPlan(GEO.W,true);true');
    for (let i = 0; i < 60; i++) {
      await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';geoWork(40);render3d();true');
      const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0,secs:W?W.secs.size:0}})()');
      if (st.ahead > 400 && st.jobs < 4 && st.secs > 2) break;
      await sleep(80);
    }
    await b.ev('pause(false);R.v=0;R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';G.cam=null;true');
    for (let s = 0; s < 18; s++) await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
    const name = 'v175-gotthard-kehre-' + String(n + 1) + '-km' + String(c.km).replace('.', '') + '.png';
    const png = await b.ev('(function(){render3d();var gl=G.gl,cv=G.cv,w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");var img=x.createImageData(w,h);for(var y=0;y<h;y++)img.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);x.putImageData(img,0,0);return c.toDataURL("image/png")})()');
    fs.writeFileSync(path.join(OUT, name), Buffer.from(png.split(',')[1], 'base64'));
    const meta = await b.ev('(function(){var r=R.route,i=' + c.i + ';return {km:' + c.km + ',R:' + c.R + ',el:+r.el[i].toFixed(0),ahead:Math.round(geoAheadM()),secs:GEO.W.secs.size,blocks:GEO.W.blocks.size}})()');
    console.log(name, JSON.stringify(meta));
    shots.push({ name, meta });
  }
  fs.writeFileSync(path.join(OUT, 'v175-gotthard-kehren.json'), JSON.stringify({ curves, shots }, null, 2));
  await b.close(); web.close();
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
