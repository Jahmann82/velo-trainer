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
  ok(/function geoAlphaMips\(/.test(geo) && /LinearMipmapLinearFilter/.test(geo), 'Alpha-bewahrende Mipmaps für Fotoatlas');
  ok(/if\(t\.a<cut\)discard/.test(geo), 'Alpha-Schnitt discard auf Atlas-Alpha');
  ok(/Float32Array\(\[-1,0,1,0,1,1,-1,0,1,1,-1,1\]\)/.test(geo), 'Foto-Quad wie hi-gfx (−1…1), volle Atlas-UV');
  ok(!/a\*=smoothstep\(cut/.test(geo), 'kein Abdunkeln der Billboard-RGB über Alpha');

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
    for (let i = 0; i < 160; i++) {
      const st = await b.ev('(function(){try{var W=GEO.W;return !!(window.THREE&&G&&G.ok&&W&&W.ready&&geoActive(R.route)&&GEO.hiImpReady&&GEO.hiImpPaint&&GEO.pmat&&GEO.hiA&&GEO.hiB&&GEO.hiA.image&&GEO.hiB.image&&GEO.hiA.image.width>0&&GEO.hiB.image.width>0)}catch(e){return false}})()');
      if (st) break;
      if (i === 12) {
        const three = await b.ev('typeof THREE');
        if (three !== 'object') await b.ev("S.v3d=1;VT.startRide({mode:'free',route:'" + id + "'});R.cd=0;R.dist=" + dist + ";R.s=" + dist + ";R.prevS=" + dist + ";R.v=0;true");
      }
      await sleep(350);
    }
    await b.ev('pause(true);R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;window.__photoCam=null;window.__photoTgt=null;window.__photoD=' + dist + ';true');
    let prev = null, stable = 0;
    for (let i = 0; i < 90; i++) {
      await b.ev('R.v=0;R.dist=window.__photoD;R.s=R.dist;R.prevS=R.dist;if(GEO.W){geoPlan(GEO.W,true);for(var k=0;k<30&&GEO.W.jobs.length;k++)geoWork(20)}render3d();true');
      const st = await b.ev(`(function(){
        var W=GEO.W,now=performance.now()/1000,fade=!!W;
        if(W){W.blocks.forEach(function(bl){if(bl.born>0&&now-bl.born<1.35)fade=false});W.secs.forEach(function(sc){if(sc.born>0&&now-sc.born<1.35)fade=false})}
        var cam=G.cam;
        return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:-1,pc:GEO.photoG&&GEO.photoG.cnt||0,
          hi:!!(GEO.hiImpReady&&GEO.hiImpPaint&&GEO.pmat&&GEO.hiA&&GEO.hiB&&GEO.hiA.image&&GEO.hiB.image&&GEO.hiA.image.width>0&&GEO.hiB.image.width>0&&!GEO.hiA.needsUpdate&&!GEO.hiB.needsUpdate),
          fade:fade,cam:cam&&cam.slice()};
      })()`);
      const ready = st.ahead > 800 && st.jobs === 0 && st.pc > 15 && st.hi && st.fade && st.cam;
      if (ready && prev && Math.hypot(st.cam[0] - prev[0], st.cam[1] - prev[1], st.cam[2] - prev[2]) < 0.02) stable++;
      else stable = 0;
      prev = st.cam;
      if (ready && stable >= 4) break;
      await sleep(80);
    }
    await b.ev('window.__photoCam=G.cam&&G.cam.slice();window.__photoTgt=G.tgt&&G.tgt.slice();true');
  }

  const pinCam = 'R.v=0;R.dist=window.__photoD;R.s=R.dist;R.prevS=R.dist;if(window.__photoCam){G.cam=window.__photoCam.slice()}if(window.__photoTgt){G.tgt=window.__photoTgt.slice()}';

  const routes = [
    ['ch_gotthard', 2500],
    ['ch_brienzersee', 8000],
    ['ch_ruetschberg', 2500],
    ['ch_ruetschberg', 6500],
    ['ch_ruetschberg', 8500]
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
      ${pinCam};render3d();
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

    const cards = await b.ev(`(function(){
      var gl=G&&G.gl,cv=G&&G.cv; if(!gl||!cv)return {n:0,cards:0};
      ${pinCam};render3d();
      var w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);
      gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
      var sw=Math.floor(w/2),sh=Math.floor(h/2),dark=new Uint8Array(sw*sh),x,y,i,xx,yy;
      for(y=0;y<sh;y++)for(x=0;x<sw;x++){
        xx=x*2;yy=y*2; if(xx>w*0.34&&xx<w*0.66)continue;
        if(yy<h*0.22||yy>h*0.80)continue;
        i=(yy*w+xx)*4; var r=buf[i],g=buf[i+1],b=buf[i+2],v=Math.max(r,g,b),mn=Math.min(r,g,b);
        var sat=v>1?(v-mn)/v:0;
        if(v<78&&sat<0.42&&g<90)dark[y*sw+x]=1;
      }
      var seen=new Uint8Array(sw*sh),cards=0,checked=0,worst=null,stack,sx,sy,minx,maxx,miny,maxy,area,fill,vert,col,run,edge;
      for(y=1;y<sh-1;y++)for(x=1;x<sw-1;x++){
        if(!dark[y*sw+x]||seen[y*sw+x])continue;
        stack=[[x,y]];seen[y*sw+x]=1;minx=maxx=x;miny=maxy=y;area=0;
        while(stack.length){var p=stack.pop();area++;
          for(var k=0;k<4;k++){sx=p[0]+(k===0?1:k===1?-1:0);sy=p[1]+(k===2?1:k===3?-1:0);
            if(sx<0||sy<0||sx>=sw||sy>=sh||seen[sy*sw+sx]||!dark[sy*sw+sx])continue;
            seen[sy*sw+sx]=1;stack.push([sx,sy]);minx=Math.min(minx,sx);maxx=Math.max(maxx,sx);miny=Math.min(miny,sy);maxy=Math.max(maxy,sy)}}
        var bw=maxx-minx+1,bh=maxy-miny+1; if(bw<6||bh<12||bw>70||bh>120||area<40)continue;
        /* Baumkarten sind hochkant; Hauswände und Dächer sind breiter als hoch */
        if(bh<bw*0.92)continue;
        checked++; fill=area/(bw*bh); vert=0;
        for(col=minx;col<=maxx;col++){run=0;for(yy=miny;yy<=maxy;yy++)if(dark[yy*sw+col])run++; if(run>=bh*0.82)vert++}
        edge=vert/bw;
        if(fill>0.70&&edge>0.42){cards++; if(!worst||fill>worst.fill)worst={fill:+fill.toFixed(2),edge:+edge.toFixed(2),bw:bw,bh:bh,area:area}}
      }
      return {cards:cards,checked:checked,worst:worst,pc:GEO.photoG&&GEO.photoG.cnt||0};
    })()`);
    ok(cards.cards === 0, id + ': keine dunklen rechteckigen Baumkarten', cards);

    await b.ev('pause(true);' + pinCam + ';true');
    for (let s = 0; s < 36; s++) { await b.ev(pinCam + ';render3d();true'); await sleep(35); }
    const boxes = await b.ev(`(function(){
      pause(true);${pinCam};
      for(var s=0;s<12;s++){${pinCam};render3d()}
      function grab(){${pinCam};render3d();var gl=G.gl,cv=G.cv,w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);
        gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);return {w:w,h:h,buf:buf}}
      var A=grab(),A2=grab(),cnt=GEO.photoG.cnt,geo=GEO.photoG.geo,prev=geo.instanceCount;
      /* Ausblenden darf den Instanz-Cache nicht neu aufbauen, sonst sind die Bäume wieder da */
      var draw=geoDrawInst;geoDrawInst=function(){};geo.instanceCount=0;
      var B=grab();
      geoDrawInst=draw;geo.instanceCount=prev;GEO.photoG.cnt=cnt;${pinCam};render3d();
      var w=A.w,h=A.h,stable=0,diffN=0,i,k;
      var mask=new Uint8Array(w*h);
      for(i=0;i<w*h;i++){k=i*4;
        var ds=Math.abs(A.buf[k]-A2.buf[k])+Math.abs(A.buf[k+1]-A2.buf[k+1])+Math.abs(A.buf[k+2]-A2.buf[k+2]);
        if(ds>12)stable++;
        var d=Math.abs(A.buf[k]-B.buf[k])+Math.abs(A.buf[k+1]-B.buf[k+1])+Math.abs(A.buf[k+2]-B.buf[k+2]);
        if(d>28){mask[i]=1;diffN++}}
      var seen=new Uint8Array(w*h),cards=0,checked=0,worst=null,stack,x,y,minx,maxx,miny,maxy,area;
      for(y=0;y<h;y++)for(x=0;x<w;x++){
        if(!mask[y*w+x]||seen[y*w+x])continue;
        stack=[y*w+x];seen[y*w+x]=1;minx=maxx=x;miny=maxy=y;area=0;
        while(stack.length){var p=stack.pop(),cx=p%w,cy=(p/w)|0;area++;
          for(var oy=-1;oy<=1;oy++)for(var ox=-1;ox<=1;ox++){if(!ox&&!oy)continue;
            var nx=cx+ox,ny=cy+oy;if(nx<0||ny<0||nx>=w||ny>=h)continue;
            var ni=ny*w+nx;if(seen[ni]||!mask[ni])continue;seen[ni]=1;stack.push(ni);
            if(nx<minx)minx=nx;if(nx>maxx)maxx=nx;if(ny<miny)miny=ny;if(ny>maxy)maxy=ny}}
        var bw=maxx-minx+1,bh=maxy-miny+1;
        if(area<24||bw<6||bw>28||bh<16||bh<bw)continue;
        checked++;
        var fill=area/(bw*bh),prevL=null,prevR=null,runL=0,runR=0,bestL=0,bestR=0,yy,xx,lo,hi;
        for(yy=miny;yy<=maxy;yy++){lo=null;hi=null;
          for(xx=minx;xx<=maxx;xx++)if(mask[yy*w+xx]){if(lo===null)lo=xx;hi=xx}
          if(lo===null){prevL=prevR=null;runL=runR=0;continue}
          runL=prevL!==null&&Math.abs(lo-prevL)<=1?runL+1:1;
          runR=prevR!==null&&Math.abs(hi-prevR)<=1?runR+1:1;
          if(runL>bestL)bestL=runL;if(runR>bestR)bestR=runR;prevL=lo;prevR=hi}
        var sl=bestL/bh,sr=bestR/bh;
        /* Rechteckkarte: Bounding-Box weitgehend gefüllt und beide Seitenkanten gerade */
        if(fill>=0.70&&sl>=0.72&&sr>=0.72){
          cards++;
          if(!worst||fill>worst.fill)worst={fill:+fill.toFixed(2),sl:+sl.toFixed(2),sr:+sr.toFixed(2),bw:bw,bh:bh};
        }
      }
      return {cards:cards,checked:checked,worst:worst,stable:stable,diff:diffN,cnt:cnt};
    })()`);
    ok(boxes.stable < 120 && boxes.stable < boxes.diff * 0.02 && boxes.diff > 400 && boxes.checked > 0 && boxes.cards === 0, id + ' ' + dist + ' m: keine geraden Kartenkanten in der Billboard-Silhouette', boxes);
    await b.ev('VT.endRide(false);true'); await sleep(200);
  }

  await b.close(); web.close();
  console.log('Ergebnis: ' + (n - fails) + '/' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
