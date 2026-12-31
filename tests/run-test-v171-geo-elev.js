// v0.17.1: Höhenprofil und Steigung aus swissALTI3D (nicht GPX/BRouter).
// Hm-Abweichung zur DEM-Referenz < 5 %, keine Steigungs-Sprünge > 3 % auf 10 m.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8893;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 700))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const geo = rd('src/js/34-gfx-geo.js'), idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.1')), 'Version ≥0.17.1 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/function geoApplyDemElev\(/.test(geo) && /median5\(dem/.test(geo) && /smoothArr\(smoothArr\(dem,\s*5/.test(geo), 'geoApplyDemElev: Median5 + Fenster 5×2');
  ok(/geoApplyDemElev\(D\)/.test(geo) && /D\.elevDem\s*=\s*1/.test(geo), 'geoPrepare schreibt DEM-Höhenprofil');
  ok(/id="credits"[\s\S]*swissALTI3D[\s\S]*© swisstopo/.test(srcIdx), 'Credits: swissALTI3D / © swisstopo');
  ok(!/Ronny|Jahmann/.test(geo), 'kein Personenname in Geodaten-Schicht');

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9643, { w: 640, h: 360 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1800);

  async function ready(id) {
    for (let i = 0; i < 160; i++) {
      await sleep(350);
      const st = await b.ev(`(function(){var D=GEO.D['${id}'];return {st:D?D.st:0,err:D&&D.err,act:!!(R&&geoActive(R.route)),elev:D&&D.elevDem,miss:D&&D.elevMiss}})()`);
      if (st.act && st.elev) return st;
      if (st.st === 3) return st;
    }
    return b.ev(`(function(){var D=GEO.D['${id}'];return {st:D?D.st:0,err:D&&D.err,act:!!(R&&geoActive(R.route)),elev:D&&D.elevDem,miss:D&&D.elevMiss}})()`);
  }

  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;R.dist=8500;R.s=8500;R.prevS=8500;R.v=0;true");
  const st = await ready('ch_ruetschberg');
  ok(st.act && st.elev && !(st.miss > 40), 'Rüetschberg: DEM-Höhenprofil aktiv', st);

  const res = await b.ev(`(function(){
    var r=R.route,D=r._geo,n=r.n,loop=!!r.loop,NR=loop?n:Math.floor(r.fin/SEG)+1,i,h;
    var raw=new Float32Array(NR),miss=0;
    for(i=0;i<NR;i++){h=geoDem(D,r.mx[i],-r.my[i]);if(h===null){raw[i]=r.el[i];miss++}else raw[i]=h}
    var ref=median5(raw,loop);ref=smoothArr(smoothArr(ref,5,loop),5,loop);
    var climbRef=0;for(i=1;i<NR;i++)if(ref[i]>ref[i-1])climbRef+=ref[i]-ref[i-1];
    var maxOff=0,sumOff=0;for(i=0;i<NR;i++){var d=Math.abs(r.el[i]-raw[i]);maxOff=Math.max(maxOff,d);sumOff+=d}
    var maxJump=0,bad=0,steps=Math.max(1,Math.round(10/SEG));
    for(i=0;i+steps<NR;i++){var j=Math.abs(r.gr[i+steps]-r.gr[i]);maxJump=Math.max(maxJump,j);if(j>0.03)bad++}
    if(loop){for(i=NR-steps;i<NR;i++){var j2=Math.abs(r.gr[(i+steps)%NR]-r.gr[i]);maxJump=Math.max(maxJump,j2);if(j2>0.03)bad++}}
    var g0=gradeAt(r,8500),g1=r.gr[Math.floor(8500/SEG)%r.n];
    return {climb:r.climb,climbRef:climbRef,dev:climbRef?Math.abs(r.climb-climbRef)/climbRef:1,maxG:r.maxG,maxOff:maxOff,meanOff:sumOff/NR,maxJump:maxJump,badJumps:bad,miss:miss,elevDem:!!D.elevDem,
      gradeAt:g0,grSample:g1,sameGrade:Math.abs(g0-g1)<1e-9,minE:r.minE,maxE:r.maxE,km:r.real/1000,desc:r.desc};
  })()`);
  console.log('elev', JSON.stringify(res));
  ok(res.elevDem && res.dev < 0.05, 'Hm-Abweichung zur DEM-Referenz < 5 %', { climb: Math.round(res.climb), ref: Math.round(res.climbRef), devPct: +(res.dev * 100).toFixed(2) });
  ok(res.badJumps === 0 && res.maxJump <= 0.03, 'keine Steigungs-Sprünge > 3 % auf 10 m', { maxJumpPct: +(res.maxJump * 100).toFixed(2), bad: res.badJumps });
  ok(res.maxOff < 5 && res.meanOff < 2, 'Profil nahe am Roh-DEM (leichte Glättung)', { maxOff: +res.maxOff.toFixed(2), meanOff: +res.meanOff.toFixed(2) });
  ok(res.sameGrade, 'gradeAt = r.gr (Trainer/HUD)', { gradeAt: res.gradeAt, gr: res.grSample });
  ok(res.climb > 280 && res.climb < 360 && res.maxG > 0.08 && res.maxG < 0.2, 'Rüetschberg Hm/maxG plausibel (swissALTI3D)', { hm: Math.round(res.climb), maxG: +(res.maxG * 100).toFixed(1) });

  /* Gotthard kurz: gleiche Pipeline, kein GPX-Offset mehr dominant */
  await b.ev('VT.endRide(false);true');
  await sleep(200);
  await b.ev("VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=2000;R.s=2000;R.prevS=2000;R.v=0;true");
  const stG = await ready('ch_gotthard');
  ok(stG.act && stG.elev, 'Gotthard: DEM-Höhenprofil aktiv', stG);
  const gOff = await b.ev(`(function(){var r=R.route,D=r._geo,N=Math.min(r.n,Math.floor(r.fin/SEG)+1),off=[],i;
    for(i=0;i<N;i+=20){var h=geoDem(D,r.mx[i],-r.my[i]);if(h!==null)off.push(Math.abs(r.el[i]-h))}
    off.sort(function(a,b){return a-b});return {med:off[off.length>>1],p95:off[Math.floor(off.length*.95)],elevDem:!!D.elevDem}})()`);
  ok(gOff.elevDem && gOff.med < 2.5 && gOff.p95 < 5, 'Gotthard: el ≈ DEM nach Glättung', gOff);

  await b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
