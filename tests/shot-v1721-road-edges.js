/* Screenshots v0.17.21: Tremola nah/fern, Rüetschberg Farm, Fahrbahnkante – Desktop + Phone dpr 2. */
const { launch, sleep } = require('./lib-cdp');
const http = require('http'), fs = require('fs'), path = require('path');
const REPO = path.resolve(__dirname, '..');
const OUT = process.env.SHOT_OUT || '/opt/cursor/artifacts';
fs.mkdirSync(OUT, { recursive: true });
const PORT = 8821;

function server() {
  return http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      const ext = path.extname(f);
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.css': 'text/css' }[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
}

async function prep(b, U) {
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2000);
}

async function waitGeo(b) {
  for (let i = 0; i < 180; i++) {
    const st = await b.ev('(function(){try{return {act:!!(GEO.W&&GEO.W.ready&&geoActive(R.route)),ahead:GEO.W?geoAheadM():0}}catch(e){return {act:false}}})()');
    if (st.act && st.ahead > 600) break;
    await sleep(300);
  }
}

async function settle(b, dist) {
  await b.ev('R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;GEO.W.at=-1e9;GEO.W.ready=true;geoPlan(GEO.W,true);true');
  for (let i = 0; i < 70; i++) {
    await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';geoWork(40);render3d();true');
    const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0,secs:W?W.secs.size:0}})()');
    if (st.ahead > 350 && st.jobs < 5 && st.secs > 2) break;
    await sleep(80);
  }
  await b.ev('pause(false);R.v=0;R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';G.cam=null;true');
  for (let s = 0; s < 20; s++) await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
}

async function shotPng(b, name) {
  const png = await b.ev('(function(){render3d();var gl=G.gl,cv=G.cv,w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);var c=document.createElement("canvas");c.width=w;c.height=h;var x=c.getContext("2d");var img=x.createImageData(w,h);for(var y=0;y<h;y++)img.data.set(buf.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);x.putImageData(img,0,0);return c.toDataURL("image/png")})()');
  const file = path.join(OUT, name);
  fs.writeFileSync(file, Buffer.from(png.split(',')[1], 'base64'));
  const meta = await b.ev('(function(){var r=R.route,i=Math.min(r.n-1,Math.floor((R.dist||0)/SEG));return {route:r.id,km:+((R.dist||0)/1000).toFixed(2),surf:typeof roadSurfAt==="function"?roadSurfAt(r,i):-1,mark:typeof roadMarkAt==="function"?roadMarkAt(r,i):-1,half:r.roadHalf?+r.roadHalf[i].toFixed(2):null,hw:r.roadHw?r.roadHw[i]:null,w:G.cv.width,h:G.cv.height,dpr:window.devicePixelRatio||1,ahead:Math.round(geoAheadM())}})()');
  console.log(name, JSON.stringify(meta));
  return { name, file, meta };
}

async function runViewport(label, w, h, dpr, mobile, views) {
  const web = server();
  await new Promise(r => web.listen(PORT + (label === 'phone' ? 1 : 0), '127.0.0.1', r));
  const port = PORT + (label === 'phone' ? 1 : 0);
  const b = await launch(9520 + (label === 'phone' ? 1 : 0), { w, h });
  const U = 'http://127.0.0.1:' + port + '/index.html?sim=1&auto=1&wiz=0';
  await prep(b, U);
  if (dpr !== 1 || mobile) {
    await b.size(w, h, dpr, mobile);
    await b.nav(U + '&_=' + Date.now(), 2000);
  }
  const out = [];
  for (const v of views) {
    await b.ev("pause(false);S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'" + v.route + "'});R.cd=0;R.v=0;true");
    await waitGeo(b);
    await settle(b, v.dist);
    if (v.look) {
      await b.ev(v.look);
      for (let s = 0; s < 12; s++) await b.ev('R.v=0;R.dist=' + v.dist + ';R.s=' + v.dist + ';render3d();true');
    }
    out.push(await shotPng(b, 'v1721-' + v.id + '-' + label + '.png'));
    if (v.after) await b.ev(v.after);
  }
  await b.close(); web.close();
  return out;
}

(async () => {
  const views = [
    { id: 'tremola-near', route: 'ch_gotthard', dist: 15000 },
    { id: 'tremola-far', route: 'ch_gotthard', dist: 17000 },
    { id: 'rb-farm', route: 'ch_ruetschberg', dist: 4100 },
    /* Seitlicher Versatz, Blick auf Bankett/Bord (CAMSIDE163 steuert Spurversatz der Verfolgerkamera). */
    { id: 'road-edge', route: 'ch_gotthard', dist: 15200, look: "window.__camSidePrev=typeof CAMSIDE163!=='undefined'?CAMSIDE163:0;CAMSIDE163=2.6;G.cam=null;true", after: "if(typeof window.__camSidePrev==='number')CAMSIDE163=window.__camSidePrev;true" }
  ];
  const desk = await runViewport('desktop', 1600, 900, 1, false, views);
  const phone = await runViewport('phone', 390, 844, 2, true, views);
  fs.writeFileSync(path.join(OUT, 'v1721-road-edges.json'), JSON.stringify({ desk, phone }, null, 2));
  console.log('OK shots', desk.length + phone.length);
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
