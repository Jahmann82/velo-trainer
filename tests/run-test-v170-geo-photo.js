// v0.17.0: Geo-Fotobäume – Farbe wie Atlas (nicht milchig), keine Mesh-Kegel, Foto aktiv
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8891;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 500))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const geo = rd('src/js/34-gfx-geo.js');
  ok(/vec3 lin\(vec3 c\)\{return c\*c;\}/.test(geo), 'geoPhoto: lin() vorhanden');
  ok(/vec3 c=lin\(a\)\*\(uAmb/.test(geo) || /c=lin\(a\)\*/.test(geo), 'geoPhoto: lin(albedo) vor Beleuchtung');
  ok(/GEO_PHOTO_MAX\s*=\s*(\d+)/.test(geo) && +RegExp.$1 <= 80, 'GEO_PHOTO_MAX ≤ 80', RegExp.$1);
  ok(/usePhoto&&k===3\)continue/.test(geo), 'Foto an: keine Mesh-Büsche (kind 3)');
  ok(/r\._geo\|\|geoPending\(r\)\)return/.test(geo) && /drawInst11/.test(geo), 'drawInst11 aus bei Geo');
  ok(!/if\(lakeGap&&d<55\)kind=3/.test(geo), 'kein kind=3-Zwang am Seeufer');

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      const ct = { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream';
      s.writeHead(200, { 'Content-Type': ct, 'Cache-Control': 'no-cache' }); s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9641, { w: 960, h: 540 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2000);
  ok(await b.ev('typeof GEO==="object"&&typeof GEO_IDS==="object"&&typeof geoActive==="function"'), 'GEO geladen');

  /* Atlas-Referenz: mittlere Sättigung/Helligkeit der grünen Baum-Pixel */
  const atlas = await b.ev(`(async function(){
    function load(src){return new Promise(function(res,rej){var im=new Image();im.onload=function(){res(im)};im.onerror=rej;im.src=src})}
    var A=await load('./assets/tex/hi_imp_a_1024.webp'),B=await load('./assets/tex/hi_imp_b_1024.webp');
    var c=document.createElement('canvas');c.width=A.width;c.height=A.height;var x=c.getContext('2d');
    function sample(im){x.clearRect(0,0,c.width,c.height);x.drawImage(im,0,0);var d=x.getImageData(0,0,c.width,c.height).data,sumS=0,sumV=0,n=0;
      for(var i=0;i<d.length;i+=16){var a=d[i+3];if(a<40)continue;var r=d[i]/255,g=d[i+1]/255,bl=d[i+2]/255;
       var mx=Math.max(r,g,bl),mn=Math.min(r,g,bl),s=mx>1e-4?(mx-mn)/mx:0,v=mx;
       if(g>r*1.05&&g>bl*1.05&&v>0.08&&v<0.95){sumS+=s;sumV+=v;n++}}
      return n?{s:sumS/n,v:sumV/n,n:n}:{s:0,v:0,n:0}}
    var sa=sample(A),sb=sample(B),n=sa.n+sb.n;
    return {s:(sa.s*sa.n+sb.s*sb.n)/n,v:(sa.v*sa.n+sb.v*sb.n)/n,n:n};
  })()`);
  ok(atlas.n > 1000 && atlas.s > 0.12, 'Atlas hat gesättigte Grün-Pixel', atlas);

  async function ride(id, dist) {
    await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=1;VT.setTS(1);VT.startRide({mode:'free',route:'" + id + "'});R.cd=0;R.dist=" + dist + ";R.s=" + dist + ";R.prevS=" + dist + ";R.v=0;true");
    for (let i = 0; i < 120; i++) {
      const st = await b.ev('(function(){try{var W=GEO.W;return !!(W&&W.ready&&geoActive(R.route)&&GEO.hiImpPaint&&GEO.pmat)}catch(e){return false}})()');
      if (st) break; await sleep(350);
    }
    await b.ev('pause(true);R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;true');
    for (let i = 0; i < 60; i++) {
      await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
      const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0,pc:GEO.photoG&&GEO.photoG.cnt||0,hi:!!GEO.hiImpPaint}})()');
      if (st.ahead > 800 && st.jobs < 8 && st.pc > 15 && st.hi) break;
      await sleep(120);
    }
  }

  const routes = [
    ['ch_gotthard', 2500],
    ['ch_brienzersee', 8000],
    ['ch_ruetschberg', 6500]
  ];
  for (const [id, dist] of routes) {
    await ride(id, dist);
    const meta = await b.ev(`(function(){
      var C=rpos(R.route,R.s), kinds={0:0,1:0,2:0,3:0,4:0,5:0};
      if(GEO.W&&GEO.W.blocks)GEO.W.blocks.forEach(function(bl){if(!bl.o)return;for(var j=0;j<bl.o.length;j+=8){
        if(Math.hypot(bl.o[j]-C[0],bl.o[j+2]-C[2])<200)kinds[bl.o[j+7]]=(kinds[bl.o[j+7]]||0)+1}});
      return {pc:GEO.photoG&&GEO.photoG.cnt||0,photo:!!GEO.hiImpPaint,kinds:kinds,meshTrees:(GEO.tpl||[]).slice(0,3).reduce(function(n,m){return n+(m.cnt||0)},0)};
    })()`);
    ok(meta.photo && meta.pc > 10, id + ': Fotobäume sichtbar (pc>10)', meta);
    ok((meta.kinds[3] || 0) === 0, id + ': keine kind-3-Büsche im Umkreis', meta.kinds);
    ok(meta.meshTrees === 0, id + ': keine Mesh-Nadel/Laub-Instanzen', meta);

    const pix = await b.ev(`(function(){
      var gl=G&&G.gl,cv=G&&G.cv; if(!gl||!cv)return {n:0};
      render3d();
      var w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      var sumS=0,sumV=0,n=0,pale=0;
      /* WebGL: y=0 unten. Seitenstreifen = Baumzone, Fahrbahnmitte auslassen */
      for(var y=(h*0.25)|0;y<(h*0.78)|0;y+=2)for(var xx=0;xx<w;xx+=2){
        if(xx>w*0.36&&xx<w*0.64)continue;
        var i=(y*w+xx)*4,r=buf[i]/255,g=buf[i+1]/255,b=buf[i+2]/255;
        var mx=Math.max(r,g,b),mn=Math.min(r,g,b),s=mx>1e-4?(mx-mn)/mx:0,v=mx;
        if(g>r*1.05&&g>b*1.02&&v>0.10&&v<0.88&&s>0.06){sumS+=s;sumV+=v;n++;if(v>0.62&&s<0.22)pale++}
      }
      return n?{s:sumS/n,v:sumV/n,n:n,pale:pale,paleR:pale/n}:{s:0,v:0,n:0,pale:0,paleR:0};
    })()`);
    /* Milchig = hohe Helligkeit bei niedriger Sättigung (helle Kartenkanten / doppeltes srgb). */
    const sMin = atlas.s * 0.50;
    ok(pix.n > 80, id + ': genug Baum-Pixel gefunden', pix);
    ok(pix.s >= sMin, id + ': Grünsättigung nicht ausgewaschen (s≥' + sMin.toFixed(3) + ')', { pix, atlas });
    ok(pix.paleR < 0.18 && !(pix.v > 0.70 && pix.s < atlas.s * 0.55), id + ': Grün nicht milchig/blass', { pix, atlas });
    await b.ev('VT.endRide(false);true'); await sleep(200);
  }

  await b.close(); web.close();
  console.log('Ergebnis: ' + (n - fails) + '/' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
