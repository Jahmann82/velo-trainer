// v0.17.11: Rüetschberg-Gebäude – Dorfzahlen ≈ OSM, kein Gebäude im Fahrbahnkorridor.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8927;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 800))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.11')), 'Version ≥0.17.11 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/swissBUILDINGS3D/.test(srcIdx) && /swissBUILDINGS3D/.test(idx), 'Credits: swissBUILDINGS3D');
  ok(/"fp":"/.test(idx) && /"vc":\{/.test(idx) && /rbFootprintHouse/.test(idx), 'Gebäude-Grundrisse und Extrusion eingebunden');
  ok(/GT_BLD/.test(idx) && /BZ_BLD/.test(idx) && /geoPlaceFootprints/.test(idx), 'Gotthard- und Brienzersee-Grundrisse eingebunden');

  let geoBytes = 0;
  for (const f of fs.readdirSync(path.join(REPO, 'assets/geo/ruetschberg'))) geoBytes += fs.statSync(path.join(REPO, 'assets/geo/ruetschberg', f)).size;
  ok(geoBytes < 10 * 1024 * 1024, 'Rüetschberg-Geodaten unter 10 MB', { mb: +(geoBytes / 1024 / 1024).toFixed(2) });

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
  const b = await launch(9677, { w: 800, h: 450 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1800);
  let booted = false;
  for (let i = 0; i < 80; i++) {
    booted = !!(await b.ev("typeof ROUTES!=='undefined'&&!!ROUTES.ch_ruetschberg&&typeof rbFootprints==='function'&&typeof nearestRoad1651==='function'"));
    if (booted) break;
    await sleep(250);
  }
  ok(booted, 'App und Rüetschberg-Route geladen');
  const routesReady = !!(await b.ev("!!(ROUTES.ch_gotthard&&ROUTES.ch_brienzersee&&typeof GT_BLD!=='undefined'&&typeof BZ_BLD!=='undefined'&&typeof geoPlaceFootprints==='function')"));
  ok(routesReady, 'Gotthard- und Brienzersee-Route geladen');

  const meta = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg,fps=rbFootprints();
    var houses=(r.sp||[]).reduce(function(n,a){return n+(a||[]).filter(function(s){return s.t==='house'||s.t==='chalet'}).length},0);
    return {houses:houses,fp:fps.length,vc:RB_GEO.vc,credit:/swissBUILDINGS3D/.test(r.desc||''),rb:r._rbHouses||0};
  })()`);
  ok(meta.houses > 200 && meta.fp > 200, 'viele Gebäude aus OSM-Grundrissen', meta);
  ok(meta.vc && meta.vc.eschlikon > 40 && meta.vc.bichelsee > 40 && meta.vc.aadorf > 40, 'Dorf-Referenzzahlen', meta.vc);
  ok(meta.credit, 'Strecken-Credits nennen swissBUILDINGS3D');

  const villages = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg,vc=RB_GEO.vc,out={},boxes={
      eschlikon:[47.455,8.950,47.470,8.972],
      balterswil:[47.448,8.930,47.460,8.950],
      bichelsee:[47.445,8.905,47.458,8.930],
      aadorf:[47.478,8.890,47.500,8.920],
      ruetschberg:[47.468,8.920,47.490,8.950]
    };
    var p0=decPts(BUILTIN_GPX.ruetschberg.d),lat0=p0[0][0],lon0=p0[0][1];
    var kx=Math.cos(lat0*Math.PI/180)*111320,ky=110540;
    Object.keys(boxes).forEach(function(name){
      var b=boxes[name],cnt=0;
      (r.sp||[]).forEach(function(arr){(arr||[]).forEach(function(s){
        if((s.t!=='house'&&s.t!=='chalet')||s.wx==null)return;
        var lat=lat0+(-s.wz)/ky,lon=lon0+s.wx/kx;
        if(b[0]<=lat&&lat<=b[2]&&b[1]<=lon&&lon<=b[3])cnt++;
      })});
      var ref=vc[name]||0;
      out[name]={n:cnt,ref:ref,ok:ref<10?cnt>=0:(cnt>=ref*0.55&&cnt<=ref*1.45&&cnt>10)};
    });
    return out;
  })()`);
  Object.keys(villages).forEach(function (name) {
    ok(villages[name].ok, name + ': Gebäudezahl ≈ OSM (±45 %)', villages[name]);
  });

  const corr = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg,bad=[],checked=0;
    for(var i=0;i<r.n;i++){
      var arr=r.sp[i]||[],corr=(r.roadHalf[i]||3.5)+1;
      for(var q=0;q<arr.length;q++){
        var s=arr[q];if(s.t!=='house'&&s.t!=='chalet')continue;
        checked++;
        if(Math.abs(s.x)<corr){bad.push({i:i,x:+s.x.toFixed(2),corr:+corr.toFixed(2)});continue}
        if(s.poly){
          for(var k=0;k<s.poly.length;k++){
            var nr=nearestRoad1651(r,s.poly[k][0],s.poly[k][1]);
            if(nr.d<corr){bad.push({i:i,d:+nr.d.toFixed(2),corr:+corr.toFixed(2),poly:1});break}
          }
        }
      }
    }
    return {checked:checked,bad:bad.slice(0,5),n:bad.length};
  })()`);
  ok(corr.checked > 200 && corr.n === 0, 'kein Gebäude schneidet den Fahrbahnkorridor', corr);

  const alpine = await b.ev(`(function(){
    function countRoute(id, gpx, pack, boxes){
      var r=ROUTES[id], p0=decPts(BUILTIN_GPX[gpx].d), lat0=p0[0][0], lon0=p0[0][1];
      var kx=Math.cos(lat0*Math.PI/180)*111320, ky=110540;
      var houses=(r.sp||[]).reduce(function(n,a){return n+(a||[]).filter(function(s){return s.t==='house'&&s.rb&&s.poly}).length},0);
      var villages={};
      Object.keys(boxes).forEach(function(name){
        var b=boxes[name], cnt=0;
        (r.sp||[]).forEach(function(arr){(arr||[]).forEach(function(s){
          if(s.t!=='house'||s.wx==null)return;
          var lat=lat0+(-s.wz)/ky, lon=lon0+s.wx/kx;
          if(b[0]<=lat&&lat<=b[2]&&b[1]<=lon&&lon<=b[3])cnt++;
        })});
        var ref=(pack.vc&&pack.vc[name])||0, osm=(pack.osm&&pack.osm[name])||0;
        villages[name]={n:cnt,ref:ref,osm:osm,ok:ref<10?cnt===ref||(ref===0&&cnt===0)||(cnt>=Math.max(0,ref-2)&&cnt<=ref+2):(cnt>=ref*0.55&&cnt<=ref*1.45&&cnt>10)};
      });
      var bad=[], checked=0;
      for(var i=0;i<r.n;i++){
        var arr=r.sp[i]||[], corr=((r.roadHalf&&r.roadHalf[i])||3.15)+1;
        for(var q=0;q<arr.length;q++){
          var s=arr[q]; if(s.t!=='house'&&s.t!=='chalet')continue;
          checked++;
          if(Math.abs(s.x)<corr){bad.push({i:i,x:+s.x.toFixed(2),corr:+corr.toFixed(2)});continue}
          if(s.poly){for(var k=0;k<s.poly.length;k++){var nr=nearestRoad1651(r,s.poly[k][0],s.poly[k][1]);
            if(nr.d<corr){bad.push({i:i,d:+nr.d.toFixed(2),corr:+corr.toFixed(2),poly:1});break}}}
        }
      }
      return {houses:houses,placed:r._fpHouses||0,vc:pack.vc,osm:pack.osm,villages:villages,checked:checked,bad:bad.slice(0,5),n:bad.length};
    }
    return {
      gotthard: countRoute('ch_gotthard','gotthard',GT_BLD,{
        andermatt:[46.630,8.586,46.642,8.604],
        hospental:[46.614,8.562,46.626,8.580],
        pass:[46.552,8.554,46.564,8.574],
        airolo:[46.524,8.598,46.536,8.618]
      }),
      brienzersee: countRoute('ch_brienzersee','brienzersee',BZ_BLD,{
        meiringen:[46.720,8.170,46.734,8.196],
        giessbach:[46.728,8.008,46.742,8.036],
        iseltwald:[46.702,7.952,46.718,7.978],
        bonigen:[46.680,7.886,46.696,7.912],
        unterseen:[46.678,7.838,46.694,7.860],
        faulensee:[46.666,7.692,46.682,7.716]
      })
    };
  })()`);
  ok(alpine.gotthard.houses > 40 && alpine.gotthard.placed > 40, 'Gotthard: Gebäude aus OSM-Grundrissen', { houses: alpine.gotthard.houses, placed: alpine.gotthard.placed, osm: alpine.gotthard.osm });
  ok(alpine.brienzersee.houses > 40 && alpine.brienzersee.placed > 40, 'Brienzersee: Gebäude aus OSM-Grundrissen', { houses: alpine.brienzersee.houses, placed: alpine.brienzersee.placed, osm: alpine.brienzersee.osm });
  Object.keys(alpine.gotthard.villages).forEach(function (name) {
    ok(alpine.gotthard.villages[name].ok, 'Gotthard ' + name + ': Gebäudezahl ≈ OSM (±45 %)', alpine.gotthard.villages[name]);
  });
  Object.keys(alpine.brienzersee.villages).forEach(function (name) {
    ok(alpine.brienzersee.villages[name].ok, 'Brienzersee ' + name + ': Gebäudezahl ≈ OSM (±45 %)', alpine.brienzersee.villages[name]);
  });
  ok(alpine.gotthard.checked > 40 && alpine.gotthard.n === 0, 'Gotthard: kein Gebäude schneidet den Fahrbahnkorridor', alpine.gotthard);
  ok(alpine.brienzersee.checked > 40 && alpine.brienzersee.n === 0, 'Brienzersee: kein Gebäude schneidet den Fahrbahnkorridor', alpine.brienzersee);

  async function meshHouses(route, dist) {
    await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=1;VT.startRide({mode:'free',route:'" + route + "'});R.cd=0;R.dist=" + dist + ";R.s=" + dist + ";R.prevS=" + dist + ";R.v=0;true");
    let ready = null;
    for (let i = 0; i < 100; i++) {
      ready = await b.ev("(function(){var W=GEO.W;if(!W||!W.ready)return null;var houses=0,det=0;W.blocks.forEach(function(bl){if(bl.houses)houses++;if(bl.houseDet)det++});return {houses:houses,det:det,blocks:W.blocks.size,ahead:geoAheadM()}})()");
      if (ready && ready.houses > 0 && ready.ahead > 400) break;
      await sleep(200);
    }
    await b.ev('VT.endRide(false);true');
    return ready;
  }
  const gtMesh = await meshHouses('ch_gotthard', 200);
  ok(gtMesh && gtMesh.houses > 0, 'Gotthard: Gebäude-Meshes in Geo-Blöcken', gtMesh);
  const bzMesh = await meshHouses('ch_brienzersee', 400);
  ok(bzMesh && bzMesh.houses > 0, 'Brienzersee: Gebäude-Meshes in Geo-Blöcken', bzMesh);

  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=1;VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;R.dist=1200;R.s=1200;R.prevS=1200;R.v=0;true");
  let ready = null;
  for (let i = 0; i < 100; i++) {
    ready = await b.ev("(function(){var W=GEO.W;if(!W||!W.ready)return null;var houses=0;W.blocks.forEach(function(bl){if(bl.houses)houses++});return {houses:houses,blocks:W.blocks.size,ahead:geoAheadM()}})()");
    if (ready && ready.houses > 0 && ready.ahead > 800) break;
    await sleep(200);
  }
  ok(ready && ready.houses > 0, 'Gebäude-Meshes in Geo-Blöcken', ready);

  await b.ev('VT.endRide(false);true');
  web.close();
  await b.close();
  console.log(fails ? ('FEHLER ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
