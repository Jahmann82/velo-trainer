// v0.17.1: Rüetschberg-Höhe aus swissALTI3D; erste Fahrt zeigt DEM-Hm im Profil.
// Gotthard/Brienzersee behalten GPX-Höhe. Alle Geo-Strecken: keine Sprünge >3 pp/10 m,
// maxG Gotthard ≤12 %, Brienzersee ≤14 %, Rüetschberg plausibel.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8893;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 800))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const geo = rd('src/js/34-gfx-geo.js'), idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.1')), 'Version ≥0.17.1 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/function geoApplyDemElev\(/.test(geo) && /isGfxGpxRuetschberg\(r\)/.test(geo) && /median5\(dem/.test(geo), 'geoApplyDemElev nur Rüetschberg + Median5');
  ok(/function geoElevRefresh\(/.test(geo) && /prepCanvases/.test(geo) && /vt-elev-ready/.test(geo), 'nach DEM: Profil neu + vt-elev-ready');
  ok(/OSM\/BRouter \(ODbL\) · © swisstopo/.test(geo) && /Landschaft: © swisstopo, BAFU, BFS/.test(geo), 'Credits in geoElevCredit');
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
  const b = await launch(9643, { w: 960, h: 540 });
  /* Frischer Seitenaufruf – erste Fahrt */
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2000);

  const gpxHm = await b.ev('Math.round(ROUTES.ch_ruetschberg.climb)');
  ok(gpxHm > 250 && gpxHm < 300, 'vor DEM: GPX-Hm (~286)', gpxHm);

  await b.ev(`(function(){
    window.__profLog=[];window.__elevEv=[];
    document.addEventListener('vt-elev-ready',function(ev){__elevEv.push(ev.detail||{})});
    var _p=prepCanvases;prepCanvases=function(){
      var r=R&&R.route;_p.apply(this,arguments);
      if(r)__profLog.push({climb:Math.round(r.climb),elevDem:!!(r.elevDem||(r._geo&&r._geo.elevDem)),minE:r.minE,maxE:r.maxE,t:performance.now()});
    };
    return true})()`);

  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;R.dist=200;R.s=200;R.prevS=200;R.v=0;true");

  let st = null;
  for (let i = 0; i < 160; i++) {
    await sleep(350);
    st = await b.ev("(function(){var D=GEO.D.ch_ruetschberg;return {st:D?D.st:0,act:!!(R&&geoActive(R.route)),elev:!!(D&&D.elevDem),climb:R&&R.route?Math.round(R.route.climb):0}})()");
    if (st.act && st.elev) break;
    if (st.st === 3) break;
  }
  ok(st && st.act && st.elev, 'erste Fahrt: DEM-Höhenprofil aktiv', st);

  const first = await b.ev(`(function(){
    var r=R.route,D=r._geo,NR=r.n,i,h;
    var raw=new Float32Array(NR);
    for(i=0;i<NR;i++){h=geoDem(D,r.mx[i],-r.my[i]);raw[i]=h===null?r.el[i]:h}
    var ref=median5(raw,true);ref=smoothArr(smoothArr(ref,5,true),5,true);
    var climbRef=0;for(i=1;i<NR;i++)if(ref[i]>ref[i-1])climbRef+=ref[i]-ref[i-1];
    var maxJump=0,bad=0,steps=Math.max(1,Math.round(10/SEG));
    for(i=0;i+steps<NR;i++){var j=Math.abs(r.gr[i+steps]-r.gr[i]);maxJump=Math.max(maxJump,j);if(j>0.03)bad++}
    var last=__profLog.length?__profLog[__profLog.length-1]:null;
    var img=R.prof&&R.prof.img,profOk=0,profN=0;
    if(img&&R.prof.y){var x=img.getContext('2d'),W=img.width,H=img.height;
      for(var px=4;px<W-4;px+=Math.max(8,(W/30)|0)){var s=px/W*r.len,e=elevAt(r,s),yy=Math.round(R.prof.y(e));
        var d=x.getImageData(px,Math.max(0,Math.min(H-1,yy+1)),1,1).data;profN++;
        if(d[3]>20||d[0]+d[1]+d[2]>30)profOk++}}
    return {climb:r.climb,climbRef:climbRef,dev:climbRef?Math.abs(r.climb-climbRef)/climbRef:1,maxG:r.maxG,maxJump:maxJump,badJumps:bad,
      desc:r.desc,credit:/OSM\\/BRouter \\(ODbL\\) · © swisstopo/.test(r.desc),
      lastProf:last,elevEv:__elevEv.slice(-1)[0]||null,profOk:profOk,profN:profN,
      gradeAt:gradeAt(r,200),gr:r.gr[Math.floor(200/SEG)%r.n]};
  })()`);
  console.log('first', JSON.stringify(first));
  ok(first.dev < 0.05 && Math.round(first.climb) !== gpxHm, 'erste Fahrt: Hm = DEM (nicht GPX)', { climb: Math.round(first.climb), gpxHm: gpxHm, ref: Math.round(first.climbRef) });
  const demProf = await b.ev('(function(){return __profLog.filter(function(p){return p.elevDem&&p.climb===Math.round(ROUTES.ch_ruetschberg.climb)}).length})()');
  ok(first.lastProf && first.lastProf.climb === Math.round(first.climb) && first.lastProf.climb !== gpxHm && demProf > 0, 'Profil nach DEM neu gezeichnet (prepCanvases)', { last: first.lastProf, demProf: demProf });
  ok(first.profN > 5 && first.profOk >= first.profN - 2, 'gezeichnetes Profil folgt r.el', { ok: first.profOk, n: first.profN });
  ok(first.credit && first.elevEv && first.elevEv.id === 'ch_ruetschberg', 'Credits + vt-elev-ready', { desc: first.desc, ev: first.elevEv });
  ok(first.badJumps === 0 && first.maxJump <= 0.03, 'Rüetschberg: keine Sprünge >3 pp/10 m', { maxJumpPct: +(first.maxJump * 100).toFixed(2) });
  ok(first.climb > 280 && first.climb < 360 && first.maxG > 0.08 && first.maxG <= 0.14, 'Rüetschberg Hm/maxG plausibel', { hm: Math.round(first.climb), maxG: +(first.maxG * 100).toFixed(2) });
  ok(Math.abs(first.gradeAt - first.gr) < 1e-9, 'gradeAt = r.gr');

  async function checkRoute(id, lim) {
    await b.ev('VT.endRide(false);true');
    await sleep(250);
    await b.ev("VT.startRide({mode:'free',route:'" + id + "'});R.cd=0;R.dist=" + lim.dist + ";R.s=" + lim.dist + ";R.prevS=" + lim.dist + ";R.v=0;true");
    let ready = null;
    for (let i = 0; i < 140; i++) {
      await sleep(300);
      ready = await b.ev("(function(){var D=GEO.D['" + id + "'];return {st:D?D.st:0,act:!!(R&&geoActive(R.route)),elev:!!(D&&D.elevDem)}})()");
      if (ready.act) break;
      if (ready.st === 3) break;
    }
    const stats = await b.ev(`(function(){
      var r=R.route,NR=r.loop?r.n:Math.min(r.n,Math.floor(r.fin/SEG)+1),i;
      var maxJump=0,bad=0,steps=Math.max(1,Math.round(10/SEG)),mg=0,mnG=0;
      for(i=0;i<NR;i++){mg=Math.max(mg,r.gr[i]);mnG=Math.min(mnG,r.gr[i]);
        if(i+steps<NR){var j=Math.abs(r.gr[i+steps]-r.gr[i]);maxJump=Math.max(maxJump,j);if(j>0.03)bad++}}
      return {id:r.id,climb:Math.round(r.climb),maxG:r.maxG,minG:mnG,maxJump:maxJump,badJumps:bad,elevDem:!!(r._geo&&r._geo.elevDem),desc:r.desc};
    })()`);
    return { ready: ready, stats: stats };
  }

  const gt = await checkRoute('ch_gotthard', { dist: 2000 });
  console.log('gotthard', JSON.stringify(gt.stats));
  ok(gt.ready && gt.ready.act && !gt.stats.elevDem, 'Gotthard: Geo aktiv, kein DEM-Höhenprofil', gt);
  ok(gt.stats.badJumps === 0 && gt.stats.maxJump <= 0.03, 'Gotthard: keine Sprünge >3 pp/10 m', { maxJumpPct: +(gt.stats.maxJump * 100).toFixed(2), bad: gt.stats.badJumps });
  ok(gt.stats.maxG <= 0.12, 'Gotthard maxG ≤ 12 %', { maxG: +(gt.stats.maxG * 100).toFixed(2) });

  const bz = await checkRoute('ch_brienzersee', { dist: 8000 });
  console.log('brienzersee', JSON.stringify(bz.stats));
  ok(bz.ready && bz.ready.act && !bz.stats.elevDem, 'Brienzersee: Geo aktiv, kein DEM-Höhenprofil', bz);
  ok(bz.stats.badJumps === 0 && bz.stats.maxJump <= 0.03, 'Brienzersee: keine Sprünge >3 pp/10 m', { maxJumpPct: +(bz.stats.maxJump * 100).toFixed(2), bad: bz.stats.badJumps });
  ok(bz.stats.maxG <= 0.14, 'Brienzersee maxG ≤ 14 %', { maxG: +(bz.stats.maxG * 100).toFixed(2) });
  ok(/Landschaft: © swisstopo, BAFU, BFS/.test(bz.stats.desc), 'Brienzersee-Credits in desc', bz.stats.desc);

  await b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
