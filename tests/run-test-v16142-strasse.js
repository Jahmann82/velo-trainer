// v0.16.142: Jedes Strassen-Vertex der Gotthard-Strecke liegt auf GPX-Höhe und Terrain.
// Abweichung über 1 m = FAIL. Gezeichnet wird die Strasse nur dort, wo darunter Gelände steht.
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
  for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof ROUTES!=='undefined'&&typeof gfxGpxAlpFrame==='function'")); i++) await sleep(300);

  /* Prüf-Funktion: Strassen-Vertices eines Abschnitts gegen GPX- und Terrainhöhe */
  await b.ev(`window.__roadCheck=function(r,c,A,O,st){
    var i0=Math.max(0,c*CH-1),i1=Math.min(r.n-1,c*CH+CH+1),seen={};
    for(var v=0;v<A.length;v+=7){var m=A[v+6];
      var isRoad=Math.abs(m-MAT_ROAD)<1e-3,isGravel=Math.abs(m-MAT_GRAVEL)<1e-3,isLine=Math.abs(m-.99)<1e-3&&A[v+3]===1&&A[v+4]===1&&A[v+5]===1;
      if(!isRoad&&!isGravel&&!isLine)continue;
      var x=A[v]+O[0],y=A[v+1]+O[1],z=A[v+2]+O[2];st.n++;if(isRoad)st.road++;
      if(!(isFinite(x)&&isFinite(y)&&isFinite(z))){st.nan++;st.bad.push({km:c*CH*SEG/1000,nan:1});continue}
      var key=A[v]+','+A[v+1]+','+A[v+2];if(seen[key])continue;seen[key]=1;
      var bd=1e9,e=0;
      for(var i=i0;i<i1;i++){var ds=distPtSeg(x,z,r.mx[i],-r.my[i],r.mx[i+1],-r.my[i+1]);if(ds.d<bd){bd=ds.d;e=r.el[i]+(r.el[i+1]-r.el[i])*ds.t}}
      var g=Math.abs(y-e),t=Math.abs(y-gfxGpxAlpH(r,x,z).y);
      st.gpx=Math.max(st.gpx,g);st.ter=Math.max(st.ter,t);st.off=Math.max(st.off,bd);
      if((g>1||t>1||bd>4.5)&&st.bad.length<8)st.bad.push({km:+(c*CH*SEG/1000).toFixed(2),gpx:g,terrain:t,off:bd})}};
    true`);

  const total = await b.ev('Math.ceil(ROUTES.ch_gotthard.n/CH)');
  await b.ev('window.__st={n:0,road:0,nan:0,gpx:0,ter:0,off:0,bad:[],chunks:0,miss:[]};true');
  for (let c0 = 0; c0 < total; c0 += 100) {
    await b.ev(`(function(){var r=ROUTES.ch_gotthard,st=__st,om=mkBuf,ol=gfxGpxLoadTex,osp=G.spr,os=spr3;
      mkBuf=function(A){return {A:A}};gfxGpxLoadTex=function(){};G.spr=true;spr3=function(){};
      try{for(var c=${c0};c<Math.min(${total},${c0}+100);c++){var ch=buildChunk(r,c),before=st.road;
        __roadCheck(r,c,ch.buf.A,ch.o,st);st.chunks++;if(c*CH<r.n-1&&st.road===before)st.miss.push(c)}}
      finally{mkBuf=om;gfxGpxLoadTex=ol;G.spr=osp;spr3=os}
      return true})()`);
  }
  const st = await b.ev('__st');
  console.log('Gotthard', st.chunks, 'Abschnitte,', st.n, 'Vertices; max. Abweichung GPX', st.gpx.toFixed(3), 'm, Terrain', st.ter.toFixed(3), 'm');
  ok(st.chunks === total && st.road > 50000 && !st.miss.length, 'Alle Strassenabschnitte der ganzen Strecke geprüft', { total, chunks: st.chunks, road: st.road, miss: st.miss.slice(0, 5) });
  ok(st.nan === 0, 'Keine ungültigen Strassen-Vertices', st.nan);
  ok(st.gpx <= 1 && st.ter <= 1 && !st.bad.length, 'Jedes Strassen-Vertex höchstens 1 m von GPX- und Terrainhöhe', st.bad);

  /* Gegenprobe: ein um 1.5 m angehobenes Vertex fällt durch */
  const neg = await b.ev(`(function(){var r=ROUTES.ch_gotthard,c=Math.floor(10400/SEG/CH),O=rpos(r,c*CH),s={n:0,road:0,nan:0,gpx:0,ter:0,off:0,bad:[]};
    __roadCheck(r,c,[0,1.5,0,.5,.5,.5,MAT_ROAD],O,s);return s.bad.length})()`);
  ok(neg === 1, 'Schwebendes Strassen-Vertex wird erkannt', neg);

  /* Sichtprüfung: im Bild gezeichnete Strasse liegt immer über gezeichnetem Gelände */
  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=10400;R.s=10400;R.prevS=10400;R.v=0;true");
  for (let i = 0; i < 60 && !(await b.ev('!!(G&&G.ok&&GFXGPX.ready)')); i++) await sleep(400);
  await b.ev('var _rsRoad=rideStep;rideStep=function(){_rsRoad(0)};true');
  const view = await b.ev(`(function(){var r=R.route,out=[],op=t3Push,TS=GPXALP.cell*GPXALP.n;
    [2000,9200,10400,12400,14600].forEach(function(p){
      R.dist=R.s=R.prevS=p;G.cam=null;render3d();
      /* Aufbau-Budget für den Test aufheben, damit das ganze Bild fertig ist */
      var pn=performance.now.bind(performance),fix=pn();performance.now=function(){return fix};try{render3d()}finally{delete performance.now}
      var drawn=new Map();t3Push=function(geo,mat,u){if(!drawn.has(geo))drawn.set(geo,u.uM);return op.apply(this,arguments)};
      try{render3d()}finally{t3Push=op}
      var cam=T3.U.uCam,tiles={},roads=[],bad=[],far=0;
      [GPXALP.tiles,GPXALP.lo].forEach(function(L){for(var k in L){var tl=L[k];if(tl.geo&&drawn.has(tl.geo))tiles[k]=1}});
      for(var c in G.chunks){var ch=G.chunks[c];if(!drawn.has(ch.buf.geo))continue;c=+c;roads.push(c);
        /* tatsächliche Verschiebung aus der Zeichenmatrix */
        var M=drawn.get(ch.buf.geo),ox=M[12]+cam[0]-ch.o[0],oy=M[13]+cam[1]-ch.o[1],oz=M[14]+cam[2]-ch.o[2];
        if(Math.hypot(ox,oy,oz)>.01)bad.push({c:c,shift:[ox,oy,oz]});
        for(var i=c*CH;i<=Math.min(r.n-1,c*CH+CH);i++){var P=rpos(r,i),R0=rright(r,i);
          far=Math.max(far,Math.hypot(P[0]-cam[0],P[2]-cam[2]));
          for(var s=-1;s<=1;s+=2){var a=s*3.15*gfxGpxAlpK(r,i,s),k=Math.floor((P[0]+R0[0]*a)/TS)+','+Math.floor((P[2]+R0[2]*a)/TS);
            if(!tiles[k]&&bad.length<5)bad.push({c:c,i:i,tile:k})}}}
      var me=Math.floor(p/SEG/CH);
      out.push({km:p/1000,roads:roads.length,tiles:Object.keys(tiles).length,far:Math.round(far),here:roads.indexOf(me)>=0,bad:bad})});
    return out})()`);
  for (const v of view) {
    ok(v.here && v.roads > 3 && !v.bad.length, 'km ' + v.km + ': jede gezeichnete Strasse liegt auf gezeichnetem Gelände (' + v.roads + ' Abschnitte)', v);
    ok(v.far > 200 && v.far < 700, 'km ' + v.km + ': Strasse reicht bis in den Dunst und nicht darüber (' + v.far + ' m)', v.far);
  }
  await b.ev('VT.endRide(false);true');

  ok(!b.errors.length, 'Keine Laufzeitfehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
