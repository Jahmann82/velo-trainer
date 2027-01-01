// v0.16.144: Jedes Strassen-Vertex der Gotthard-Strecke liegt auf GPX-Höhe und Terrain.
// Asphalt (MAT_ROAD) und Pflaster (MAT_COBBLE) zählen beide als Fahrbahn.
// Abweichung über 1 m = FAIL. Gezeichnet wird die Strasse nur dort, wo darunter Gelände steht.
// v0.17.19: Tremola-Fernfeld (Phone dpr 2) darf nicht körniger sein als Asphalt.
// Mit Geodaten: Abschnitte aus GEO.W.secs; Terrain = DEM+GPX-Blend (wie geoRoadH), abschnittslokal gegen Kehren-Verwechslung.
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8873;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 600))); };

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9633, { w: 640, h: 360 });
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1800);
  for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof ROUTES!=='undefined'&&typeof geoActive==='function'")); i++) await sleep(300);

  await b.ev(`window.__terLocal=function(D,x,z,i0,i1){
    var r=D.r,dem=geoDem(D,x,z);if(dem===null)dem=r.el[Math.max(0,Math.min(r.n-1,i0))]-20;
    var d=1e9,e=r.el[i0],sw=0,so=0,RR=64*64;
    for(var i=Math.max(0,i0);i<=Math.min(r.n-1,i1);i++){
      var dx=x-r.mx[i],dz=z+r.my[i],d2=dx*dx+dz*dz;
      if(d2<RR){var f=1-d2/RR,w=f*f/((d2+80)*(d2+80));sw+=w;so+=w*D.off[i]}
      if(i<r.n-1){var ds=distPtSeg(x,z,r.mx[i],-r.my[i],r.mx[i+1],-r.my[i+1]);if(ds.d<d){d=ds.d;e=r.el[i]+(r.el[i+1]-r.el[i])*ds.t}}
    }
    if(!sw)return e-.06;
    var inf=clamp(1-(d-6)/52,0,1);inf=inf*inf*(3-2*inf);
    var base=dem+so/sw*inf,t=clamp((d-4.6)/9,0,1);t=t*t*(3-2*t);
    var y=(e-.06)*(1-t)+base*t,lim=Math.max(0,d-4.6)*.9;return clamp(y,e-.06-lim,e-.06+lim)};
  window.__roadCheck=function(r,i0,i1,A,O,st,label){
    var seen={};
    for(var v=0;v<A.length;v+=7){var m=A[v+6];
      var cobMat=(typeof MAT_COBBLE!=='undefined')?MAT_COBBLE:.15;
      var isRoad=Math.abs(m-MAT_ROAD)<1e-3||Math.abs(m-cobMat)<1e-3,isGravel=Math.abs(m-MAT_GRAVEL)<1e-3,isLine=Math.abs(m-.99)<1e-3&&A[v+3]===1&&A[v+4]===1&&A[v+5]===1;
      if(!isRoad&&!isGravel&&!isLine)continue;
      var x=A[v]+O[0],y=A[v+1]+O[1],z=A[v+2]+O[2];st.n++;if(isRoad)st.road++;
      if(!(isFinite(x)&&isFinite(y)&&isFinite(z))){st.nan++;st.bad.push({km:label,nan:1});continue}
      var key=A[v]+','+A[v+1]+','+A[v+2];if(seen[key])continue;seen[key]=1;
      var bd=1e9,e=0;
      for(var i=Math.max(0,i0);i<Math.min(r.n-1,i1);i++){var ds=distPtSeg(x,z,r.mx[i],-r.my[i],r.mx[i+1],-r.my[i+1]);if(ds.d<bd){bd=ds.d;e=r.el[i]+(r.el[i+1]-r.el[i])*ds.t}}
      /* Terrain: ohne Geodaten gfxGpxAlpH; mit Geodaten DEM+GPX-Blend nur entlang des Abschnitts */
      var terY=r._geo?__terLocal(r._geo,x,z,i0,i1):gfxGpxAlpH(r,x,z).y;
      var g=Math.abs(y-e),t=Math.abs(y-terY);
      st.gpx=Math.max(st.gpx,g);st.ter=Math.max(st.ter,t);st.off=Math.max(st.off,bd);
      /* Variable OSM-Halbbreite + Bankett/Soft-Shoulder in der Geo-Strasse */
      var limOff=4.5;if(r.roadHalf){for(var hi=Math.max(0,i0);hi<Math.min(r.n,i1);hi++)limOff=Math.max(limOff,r.roadHalf[hi]+1.8)}
      if((g>1||t>1||bd>limOff)&&st.bad.length<8)st.bad.push({km:label,gpx:+g.toFixed(3),terrain:+t.toFixed(3),off:+bd.toFixed(2)})}};
    true`);

  /* Rohvertices merken; fertige Abschnitte in __allSecs sichern (Welt verwirft ferne Abschnitte) */
  await b.ev(`(function(){
    window.__allSecs={};
    var _pb=geoPropBuf;window.__geoPropBuf=_pb;
    var cobMat=(typeof MAT_COBBLE!=='undefined')?MAT_COBBLE:.15;
    geoPropBuf=function(A,see){var o=_pb(A,see);if(A&&A.length>200){for(var i=6;i<A.length;i+=7)if(Math.abs(A[i]-MAT_ROAD)<1e-3||Math.abs(A[i]-cobMat)<1e-3){o._roadA=A.slice();break}}return o};
    window.__snapSecs=function(){var W=GEO.W;if(!W)return 0;var n=0;W.secs.forEach(function(sec,s){
      if(__allSecs[s]||!sec.buf||!sec.buf._roadA)return;
      __allSecs[s]={i0:sec.i0,i1:sec.i1,o:sec.o.slice?sec.o.slice():[sec.o[0],sec.o[1],sec.o[2]],A:sec.buf._roadA};n++});return n};
    return true})()`);

  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=0;R.s=0;R.prevS=0;R.v=0;rideStep=function(){};true");
  let ready = null;
  for (let i = 0; i < 100; i++) {
    await sleep(300);
    ready = await b.ev('({ok:!!(G&&G.ok),act:!!(R&&R.route&&geoActive(R.route)),ready:!!(GEO.W&&GEO.W.ready),ahead:GEO.W?Math.round(geoAheadM()):0})');
    if (ready.act && ready.ready && ready.ahead >= 2000) break;
  }
  ok(ready && ready.act && ready.ready, 'Geodaten für Gotthard bereit', ready);

  /* Entlang der Strecke: Jobs inkl. Orthofoto-Wartezeiten abarbeiten und Abschnitte sammeln */
  const ns = await b.ev('Math.ceil((R.route.n-1)/GEO.sec)');
  const fin = await b.ev('R.route.fin');
  for (let d = 0; d <= fin; d += 700) {
    await b.ev(`(function(){var W=GEO.W;R.dist=R.s=R.prevS=${d};W.ready=true;W.at=-1e9;geoPlan(W,true);return W.jobs.length})()`);
    for (let t = 0; t < 100; t++) {
      const left = await b.ev('(function(){var W=GEO.W;geoWork(40);__snapSecs();return W.jobs.length})()');
      if (!left) break;
      await sleep(35);
    }
    await b.ev('__snapSecs()');
  }
  /* Fehlende Abschnitte gezielt nachbauen */
  for (let round = 0; round < 5; round++) {
    const miss = await b.ev(`(function(){var r=R.route,ns=${ns},miss=[];
      for(var s=0;s<ns;s++)if(!__allSecs[s])miss.push(s);
      if(!miss.length)return miss;
      var mid=miss[0];R.dist=R.s=R.prevS=Math.min(r.fin,mid*GEO.sec*SEG+GEO.sec*SEG*.5);
      GEO.W.at=-1e9;GEO.W.ready=true;geoPlan(GEO.W,true);return miss})()`);
    if (!miss.length) break;
    for (let t = 0; t < 120; t++) {
      const left = await b.ev('(function(){var W=GEO.W;geoWork(40);__snapSecs();return W.jobs.length})()');
      if (!left) break;
      await sleep(35);
    }
    await b.ev('__snapSecs()');
  }

  const st = await b.ev(`(function(){
    var r=R.route,ns=${ns},st={n:0,road:0,nan:0,gpx:0,ter:0,off:0,bad:[],secs:0,miss:[],ns:ns};
    for(var s=0;s<ns;s++){var sec=__allSecs[s];
      if(!sec){st.miss.push(s);continue}
      st.secs++;__roadCheck(r,sec.i0,sec.i1,sec.A,sec.o,st,+(sec.i0*SEG/1000).toFixed(2))}
    return st})()`);
  console.log('Gotthard', st.secs, '/', st.ns, 'Abschnitte,', st.n, 'Vertices; max. Abweichung GPX', (+st.gpx).toFixed(3), 'm, Terrain', (+st.ter).toFixed(3), 'm');
  ok(st.secs === st.ns && st.road > 50000 && !st.miss.length, 'Alle Strassenabschnitte der ganzen Strecke geprüft', { ns: st.ns, secs: st.secs, road: st.road, miss: (st.miss || []).slice(0, 8) });
  ok(st.nan === 0, 'Keine ungültigen Strassen-Vertices', st.nan);
  ok(st.gpx <= 1 && st.ter <= 1 && !st.bad.length, 'Jedes Strassen-Vertex höchstens 1 m von GPX- und Terrainhöhe', st.bad);

  const neg = await b.ev(`(function(){var r=R.route,i=Math.floor(10400/SEG),O=rpos(r,i),s={n:0,road:0,nan:0,gpx:0,ter:0,off:0,bad:[]};
    __roadCheck(r,i-2,i+2,[0,1.5,0,.5,.5,.5,MAT_ROAD],O,s,10.4);return s.bad.length})()`);
  ok(neg === 1, 'Schwebendes Strassen-Vertex wird erkannt', neg);

  /* Sichtprüfung an den Review-Kilometern: nach Sprung Welt neu vorbereiten */
  const view = [];
  for (const p of [2000, 9200, 10400, 12400, 14600]) {
    await b.ev(`(function(){var W=GEO.W;R.dist=R.s=R.prevS=${p};G.cam=null;
      if(Math.abs(geoMeI(R.route)-W.at)>GEO_AHEAD/SEG*.4){W.ready=false;W.t0=performance.now();W.at=-1e9}
      geoPlan(W,true);return true})()`);
    for (let t = 0; t < 100; t++) {
      const st2 = await b.ev('(function(){var W=GEO.W;geoWork(40);if(!W.jobs.length){W.ready=true;geoVeil(false)}return {jobs:W.jobs.length,ready:W.ready,ahead:Math.round(geoAheadM()),act:geoActive(R.route)}})()');
      if (st2.ready && st2.act && st2.ahead >= 1500 && !st2.jobs) break;
      await sleep(50);
    }
    const v = await b.ev(`(function(){var r=R.route,W=GEO.W,B=geoBSize(),op=t3Push,p=${p};
      var fix=performance.now();performance.now=function(){return fix};try{render3d();render3d()}finally{delete performance.now}
      var drawnS=new Set(),drawnB=new Set(),drawnFar=0;
      t3Push=function(geo,mat,u){
        W.secs.forEach(function(sec){if((sec.buf&&sec.buf.geo===geo)||(sec.lo&&sec.lo.geo===geo))drawnS.add(sec.s)});
        W.blocks.forEach(function(bl,key){if(bl.m&&bl.m.geo===geo)drawnB.add(key)});
        r._geo.L.forEach(function(lv){lv.list.forEach(function(T){if(T.mesh&&T.mesh.geo===geo)drawnFar++})});
        return op.apply(this,arguments)};
      try{render3d()}finally{t3Push=op}
      var cam=T3.U.uCam,bad=[],far=0,here=false,me=Math.floor(p/SEG);
      drawnS.forEach(function(s){var sec=W.secs.get(s);if(!sec)return;
        if(sec.i0<=me&&me<=sec.i1)here=true;
        var cx=sec.c[0],cz=sec.c[2];far=Math.max(far,Math.hypot(cx-cam[0],cz-cam[2]));
        var covered=false;
        drawnB.forEach(function(key){var bl=W.blocks.get(key);if(!bl)return;
          if(cx>=bl.ox-8&&cx<=bl.ox+B+8&&cz>=bl.oz-8&&cz<=bl.oz+B+8)covered=true});
        if(!covered){var dCam=Math.hypot(cx-cam[0],cz-cam[2]);if(dCam>900&&drawnFar)covered=true}
        if(!covered&&bad.length<5)bad.push({s:s,i0:sec.i0,d:Math.round(Math.hypot(cx-cam[0],cz-cam[2]))})});
      return {km:p/1000,roads:drawnS.size,blocks:drawnB.size,far:Math.round(far),here:here,bad:bad,ahead:Math.round(geoAheadM())}})()`);
    view.push(v);
  }
  for (const v of view) {
    ok(v.here && v.roads > 3 && v.blocks > 0 && !v.bad.length, 'km ' + v.km + ': jede gezeichnete Strasse liegt auf gezeichnetem Gelände (' + v.roads + ' Abschnitte)', v);
    ok(v.far > 200 && v.far < 3200, 'km ' + v.km + ': Strasse reicht bis in den Dunst und nicht darüber (' + v.far + ' m)', v.far);
  }

  /* Fernfeld: Pflaster auf der Tremola darf nicht körniger sein als Asphalt (Phone dpr 2). */
  await b.size(390, 844, 2, true);
  await sleep(250);
  async function settleRoad(dist) {
    await b.ev('R.dist=' + dist + ';R.s=' + dist + ';R.prevS=' + dist + ';R.v=0;G.cam=null;if(GEO.W){GEO.W.at=-1e9;GEO.W.ready=true;geoPlan(GEO.W,true)}true');
    for (let i = 0; i < 40; i++) {
      await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';if(typeof geoWork==="function")geoWork(40);render3d();true');
      const st = await b.ev('(function(){var W=GEO.W;return {ahead:W?geoAheadM():0,jobs:W?W.jobs.length:0}})()');
      if (st.ahead > 280 && st.jobs < 6) break;
      await sleep(40);
    }
    for (let s = 0; s < 8; s++) await b.ev('R.v=0;R.dist=' + dist + ';R.s=' + dist + ';render3d();true');
  }
  const bandJs = `(function(){
    render3d();
    var gl=G.gl,cv=G.cv,w=cv.width,h=cv.height,buf=new Uint8Array(w*h*4);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    function lumAt(x,y){var i=((h-1-y)*w+x)*4;return (0.3*buf[i]+0.59*buf[i+1]+0.11*buf[i+2])/255}
    function roadish(x,y){var i=((h-1-y)*w+x)*4,r=buf[i],g=buf[i+1],b=buf[i+2],mx=Math.max(r,g,b),mn=Math.min(r,g,b),sat=mx?(mx-mn)/mx:0,lum=(0.3*r+0.59*g+0.11*b)/255;return sat<=0.28&&lum>=0.12&&lum<=0.82}
    var x0=Math.floor(w*0.36),x1=Math.floor(w*0.64),ya=Math.floor(h*0.46),yb=Math.floor(h*0.58);
    var n=0,hf=0,hn=0,x,y,lum;
    for(y=ya;y<yb;y++)for(x=x0;x<x1;x++){
      if(!roadish(x,y)) continue;
      lum=lumAt(x,y); n++;
      if(x+1<x1&&roadish(x+1,y)){hf+=Math.abs(lum-lumAt(x+1,y));hn++}
      if(y+1<yb&&roadish(x,y+1)){hf+=Math.abs(lum-lumAt(x,y+1));hn++}
    }
    var i=Math.min(R.route.n-1,Math.floor((R.dist||0)/SEG));
    return {w:w,h:h,dpr:window.devicePixelRatio||1,km:+((R.dist||0)/1000).toFixed(2),surf:roadSurfAt(R.route,i),
      n:n,hf:+(hn?hf/hn:0).toFixed(4),
      cob:!!(GEO.prop&&GEO.prop.main&&GEO.prop.main.uniforms&&GEO.prop.main.uniforms.uCob&&GEO.prop.main.uniforms.uCob.value&&GEO.prop.main.uniforms.uCob.value.generateMipmaps)};
  })()`;
  await settleRoad(17000);
  const cobFar = await b.ev(bandJs);
  await settleRoad(2000);
  const aspFar = await b.ev(bandJs);
  console.log('cobble far-field', JSON.stringify({ cobFar, aspFar }));
  ok(cobFar.surf === 1 && aspFar.surf === 0, 'Fernfeld-Proben: km 17 Pflaster, km 2 Asphalt', { cob: cobFar.surf, asp: aspFar.surf });
  ok(cobFar.dpr >= 2 && cobFar.w >= 780 && cobFar.cob, 'Phone dpr 2, Pflastertextur mit Mipmaps', cobFar);
  ok(cobFar.n > 80 && aspFar.n > 80, 'genug Fahrbahnpixel im Fernfeld', { cob: cobFar.n, asp: aspFar.n });
  ok(cobFar.hf <= aspFar.hf * 1.45 + 0.006, 'Tremola-Fernfeld nicht körniger als Asphalt', { cob: cobFar.hf, asp: aspFar.hf });
  await b.size(640, 360, 1, false);

  await b.ev('(function(){if(window.__geoPropBuf)geoPropBuf=window.__geoPropBuf;VT.endRide(false);return true})()');

  /* Rüetschberg-Runde: Strasse auf GPX und Terrain */
  await b.ev(`(function(){
    window.__allSecs={};
    var _pb=window.__geoPropBuf||geoPropBuf;window.__geoPropBuf=_pb;
    var cobMat=(typeof MAT_COBBLE!=='undefined')?MAT_COBBLE:.15;
    geoPropBuf=function(A,see){var o=_pb(A,see);if(A&&A.length>200){for(var i=6;i<A.length;i+=7)if(Math.abs(A[i]-MAT_ROAD)<1e-3||Math.abs(A[i]-cobMat)<1e-3){o._roadA=A.slice();break}}return o};
    window.__snapSecs=function(){var W=GEO.W;if(!W)return 0;var n=0;W.secs.forEach(function(sec,s){
      if(__allSecs[s]||!sec.buf||!sec.buf._roadA)return;
      __allSecs[s]={i0:sec.i0,i1:sec.i1,o:sec.o.slice?sec.o.slice():[sec.o[0],sec.o[1],sec.o[2]],A:sec.buf._roadA};n++});return n};
    return true})()`);
  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;R.dist=0;R.s=0;R.prevS=0;R.v=0;rideStep=function(){};true");
  ready = null;
  for (let i = 0; i < 100; i++) {
    await sleep(300);
    ready = await b.ev('({ok:!!(G&&G.ok),act:!!(R&&R.route&&geoActive(R.route)),ready:!!(GEO.W&&GEO.W.ready),ahead:GEO.W?Math.round(geoAheadM()):0})');
    if (ready.act && ready.ready && ready.ahead >= 2000) break;
  }
  ok(ready && ready.act && ready.ready, 'Geodaten für Rüetschberg bereit', ready);
  const nsRb = await b.ev('Math.ceil((R.route.n-1)/GEO.sec)');
  const finRb = await b.ev('R.route.real||R.route.fin');
  for (let d = 0; d <= finRb; d += 900) {
    await b.ev(`(function(){var W=GEO.W;R.dist=R.s=R.prevS=${d};W.ready=true;W.at=-1e9;geoPlan(W,true);return W.jobs.length})()`);
    for (let t = 0; t < 80; t++) {
      const left = await b.ev('(function(){var W=GEO.W;geoWork(40);__snapSecs();return W.jobs.length})()');
      if (!left) break;
      await sleep(30);
    }
    await b.ev('__snapSecs()');
  }
  for (let round = 0; round < 5; round++) {
    const miss = await b.ev(`(function(){var r=R.route,ns=${nsRb},miss=[];
      for(var s=0;s<ns;s++)if(!__allSecs[s])miss.push(s);
      if(!miss.length)return miss;
      var mid=miss[0];R.dist=R.s=R.prevS=Math.min(r.real||r.fin,mid*GEO.sec*SEG+GEO.sec*SEG*.5);
      GEO.W.at=-1e9;GEO.W.ready=true;geoPlan(GEO.W,true);return miss})()`);
    if (!miss.length) break;
    for (let t = 0; t < 100; t++) {
      const left = await b.ev('(function(){var W=GEO.W;geoWork(40);__snapSecs();return W.jobs.length})()');
      if (!left) break;
      await sleep(30);
    }
    await b.ev('__snapSecs()');
  }
  const stRb = await b.ev(`(function(){
    var r=R.route,ns=${nsRb},st={n:0,road:0,nan:0,gpx:0,ter:0,off:0,bad:[],secs:0,miss:[],ns:ns};
    for(var s=0;s<ns;s++){var sec=__allSecs[s];
      if(!sec){st.miss.push(s);continue}
      st.secs++;__roadCheck(r,sec.i0,sec.i1,sec.A,sec.o,st,+(sec.i0*SEG/1000).toFixed(2))}
    return st})()`);
  console.log('Rüetschberg', stRb.secs, '/', stRb.ns, 'Abschnitte,', stRb.n, 'Vertices; max. Abweichung GPX', (+stRb.gpx).toFixed(3), 'm, Terrain', (+stRb.ter).toFixed(3), 'm');
  ok(stRb.secs === stRb.ns && stRb.road > 20000 && !stRb.miss.length, 'Rüetschberg: alle Strassenabschnitte geprüft', { ns: stRb.ns, secs: stRb.secs, road: stRb.road, miss: (stRb.miss || []).slice(0, 8) });
  ok(stRb.nan === 0 && stRb.gpx <= 1 && stRb.ter <= 1 && !stRb.bad.length, 'Rüetschberg: Strassen-Vertices ≤ 1 m von GPX/Terrain', stRb.bad);

  await b.ev('(function(){if(window.__geoPropBuf)geoPropBuf=window.__geoPropBuf;VT.endRide(false);return true})()');
  ok(!b.errors.length, 'Keine Laufzeitfehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
