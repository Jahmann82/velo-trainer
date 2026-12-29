// v0.16.140: Alle 3D-Modelle (Bäume, Häuser, Leitplanken, Steine) stehen exakt auf dem Gelände.
// Abstand zwischen Fuss (BBox-Min) und Gelände darf höchstens 0.2 m betragen.
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8871;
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
  const b = await launch(9631, { w: 800, h: 450 });
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1800);
    await b.ev('GEO.on=0;true'); /* prüft die Ersatzgrafik; Geodaten prüft run-test-v16144-geo.js */
  for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof ROUTES!=='undefined'&&typeof bodenSetz==='function'")); i++) await sleep(300);

  const sink = await b.ev('BODEN_SINK');
  ok(sink >= 0.05 && sink <= 0.15, 'Modelle werden 5–15 cm eingesenkt', sink);

  /* Unabhängige Messung: Gelände-Dreiecke linear abtasten */
  const res = await b.ev(`(function(){
    var sample=function(B,x,z){var T=B.T,best=null;for(var k=0;k<T.length;k+=9){var a=[T[k],T[k+1],T[k+2]],b=[T[k+3],T[k+4],T[k+5]],c=[T[k+6],T[k+7],T[k+8]];
      if(Math.max(a[0],b[0],c[0])<x||Math.min(a[0],b[0],c[0])>x||Math.max(a[2],b[2],c[2])<z||Math.min(a[2],b[2],c[2])>z)continue;
      var d=(b[0]-a[0])*(c[2]-a[2])-(c[0]-a[0])*(b[2]-a[2]);if(Math.abs(d)<1e-9)continue;
      var u=((x-a[0])*(c[2]-a[2])-(c[0]-a[0])*(z-a[2]))/d,v=((b[0]-a[0])*(z-a[2])-(x-a[0])*(b[2]-a[2]))/d;
      if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;var y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);if(best===null||y>best)best=y}
      if(B.extra){var e=B.extra(x,z);if(e!==null&&(best===null||e>best))best=e}return best};
    var om=mkBuf,ol=gfxGpxLoadTex,osp=G.spr;mkBuf=function(A){return {n:A.length/7}};gfxGpxLoadTex=function(){};G.spr=true;
    var out={};
    /* Rüetschberg: Vegetation/Gebäude nur über Geodaten-Blöcke (v16144), nicht über buildChunk */
    var routes=Object.keys(GFXGPX_IDS).filter(function(id){return id==='ch_brienzersee'||id==='ch_gotthard'});
    routes.forEach(function(id){var r=ROUTES[id],nC=Math.floor(r.n/CH),st={n:0,kinds:{},worst:0,bad:[]};
      for(var q=0;q<16;q++){var c=q===0?0:Math.floor((q+.5)/16*(nC-1));BODEN_LOG=[];buildChunk(r,c);
        var L=BODEN_LOG;BODEN_LOG=null;
        if(typeof gfxGpxAlpProbe==='function')L=L.concat(gfxGpxAlpProbe(r,c));
        var seen={};
        L.forEach(function(e){st.kinds[e.k]=(st.kinds[e.k]||0)+1;seen[e.k]=(seen[e.k]||0)+1;if(seen[e.k]>12)return;
          var g=sample(e.B,e.x,e.z),gap=g===null?99:Math.abs(g-e.y);st.n++;st.worst=Math.max(st.worst,gap);
          if(gap>.2&&st.bad.length<5)st.bad.push({k:e.k,c:c,gap:gap})})}
      out[id]=st});
    mkBuf=om;gfxGpxLoadTex=ol;G.spr=osp;return out})()`);
  for (const id of Object.keys(res)) {
    const s = res[id];
    console.log(id, JSON.stringify(s.kinds), 'grösster Abstand', s.worst.toFixed(3));
    ok(s.n > 100, id + ': Modelle geprüft', s.n);
    ok(s.worst <= 0.2 && !s.bad.length, id + ': Abstand Fuss–Terrain ≤ 0.2 m', s.bad);
  }
  const bz = res.ch_brienzersee, gh = res.ch_gotthard;
  if (bz) ok(!!(bz.kinds.house && bz.kinds.tree && bz.kinds.guard && bz.kinds.bush), 'Brienzersee: Häuser, Bäume, Büsche, Leitplanken geprüft', bz.kinds);
  if (gh) ok(!!(gh.kinds.house && gh.kinds.tree && gh.kinds.guard && gh.kinds.rock && gh.kinds.bush), 'Gotthard: Häuser, Bäume, Steine, Büsche, Leitplanken geprüft', gh.kinds);
  ok(!!(bz || gh), 'Mindestens eine GPX-Strecke geprüft');

  if (gh) {
    /* GLTF-Bäume: Fuss aus der tatsächlichen BBox jedes gesetzten Modells */
    await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=2000;R.s=2000;R.prevS=2000;R.v=0;true");
    for (let i = 0; i < 80 && (await b.ev('GPX3.st')) !== 2; i++) { await b.ev('gpx3Kick();true'); await sleep(400); }
    const g3 = await b.ev(`(function(){if(GPX3.st!==2)return {st:GPX3.st};var r=ROUTES.ch_gotthard,n=0,worst=0;
      [400,2000,5500].forEach(function(p){R.dist=p;GPX3.lastI=-999;gpx3Sync(r,rpos(r,p/SEG));
        GPX3.placed.forEach(function(m){var f=gpx3Foot(m),g=gfxGpxWorldY(r,m.userData.gi,f[0],f[2]);worst=Math.max(worst,g===null?99:Math.abs(g-f[1]));n++})});
      return {st:2,n:n,worst:worst}})()`);
    ok(g3.st === 2 && g3.n > 10 && g3.worst <= 0.2, 'Gotthard: GLTF-Bäume mit BBox-Min auf dem Gelände (≤ 0.2 m)', g3);
    await b.ev('VT.endRide(false);true');
  }

  /* Gegenprobe: ein schwebender Baum würde erkannt */
  const neg = await b.ev(`(function(){var B=bodenRaster();bodenQuad(B,[-9,2,-9],[9,2,-9],[9,2,9],[-9,2,9]);var A=[];boxY(A,[0,6,0],.2,1,.2,0,[1,1,1],0);bodenSetz(A,0,B,'tree');
    var lo=1e9;for(var v=1;v<A.length;v+=7)lo=Math.min(lo,A[v]);var C=[];boxY(C,[50,6,0],.2,1,.2,0,[1,1,1],0);var placed=bodenSetz(C,0,B,'tree');return {lo:lo,placed:placed,left:C.length}})()`);
  ok(Math.abs(neg.lo - (2 - sink)) < 1e-6 && !neg.placed && neg.left === 0, 'Schwebendes Modell wird abgesetzt, ohne Gelände entfällt es', neg);

  ok(!b.errors.length, 'Keine Laufzeitfehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
