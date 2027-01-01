// v0.17.17: echte OSM/swissBUILDINGS3D-Grundrisse, getrennt von der 12-m-Regel für prozedurale Häuser.
// Dorfstrassen sind schmal, und die kartierte Fassade steht oft direkt hinter dem Bankett.
// Deshalb dürfen nur Gebäude mit source==='osm' 4–12 m von der Strassenmitte stehen.
// Prozedurale und ältere Häuser bleiben bei der unveränderten Prüfung Mitte ≥ 12 m.
// Für die echten Grundrisse gilt die strengere Kante: kein Polygon schneidet roadHalf+1.5 m,
// keines liegt im Wasser, der Sockel sitzt auf dem Gelände, und die Dorfzahlen fallen nicht unter den Stand dieser Runde.
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8937;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 800))); };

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
  const b = await launch(9687, { w: 800, h: 450 });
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
    booted = !!(await b.ev("typeof ROUTES!=='undefined'&&!!ROUTES.ch_gotthard&&!!ROUTES.ch_brienzersee&&typeof nearestRoad1651==='function'"));
    if (booted) break;
    await sleep(250);
  }
  ok(booted, 'Gotthard und Brienzersee geladen');

  const scan = await b.ev(`(function(){
    function villages(r, gpx, boxes){
      var p0=decPts(BUILTIN_GPX[gpx].d), lat0=p0[0][0], lon0=p0[0][1];
      var kx=Math.cos(lat0*Math.PI/180)*111320, ky=110540, out={};
      Object.keys(boxes).forEach(function(name){
        var box=boxes[name], cnt=0;
        (r.sp||[]).forEach(function(arr){(arr||[]).forEach(function(s){
          if(s.source!=='osm'||s.wx==null)return;
          var lat=lat0+(-s.wz)/ky, lon=lon0+s.wx/kx;
          if(box[0]<=lat&&lat<=box[2]&&box[1]<=lon&&lon<=box[3])cnt++;
        })});
        out[name]=cnt;
      });
      return out;
    }
    function edgeBad(r){
      var bad=[], checked=0, wet=0, unmarked=0;
      for(var i=0;i<r.n;i++)(r.sp[i]||[]).forEach(function(s){
        if(s.t!=='house'||!s.poly)return;
        if(s.source!=='osm'){unmarked++;return}
        checked++;
        var poly=s.poly, n=poly.length;
        for(var k=0;k<n;k++){
          var a=poly[k], c=poly[(k+1)%n], len=Math.hypot(c[0]-a[0],c[1]-a[1]), steps=Math.max(1,Math.ceil(len));
          for(var u=0;u<=steps;u++){
            var t=u/steps, x=a[0]+(c[0]-a[0])*t, z=a[1]+(c[1]-a[1])*t, nr=nearestRoad1651(r,x,z);
            var corr=((r.roadHalf&&r.roadHalf[nr.i])||3.15)+1.5;
            if(nr.d<corr){if(bad.length<6)bad.push({d:+nr.d.toFixed(2),corr:+corr.toFixed(2)});return}
          }
        }
        if(r.id==='ch_brienzersee'&&typeof bzWaterAt==='function'&&s.wx!=null){
          var nrw=nearestRoad1651(r,s.wx,s.wz), Cw=rpos(r,nrw.i), Rw=rright(r,nrw.i);
          var off=(s.wx-Cw[0])*Rw[0]+(s.wz-Cw[2])*Rw[2], w=bzWaterAt(nrw.i,off<0?-1:1);
          if(w&&Math.abs(off)>w.a&&Math.abs(off)<w.b)wet++;
        }
      });
      return {checked:checked,bad:bad,n:bad.length,wet:wet,unmarked:unmarked};
    }
    return {
      gotthard: edgeBad(ROUTES.ch_gotthard),
      brienzersee: edgeBad(ROUTES.ch_brienzersee),
      gv: villages(ROUTES.ch_gotthard,'gotthard',{andermatt:[46.630,8.586,46.642,8.604],hospental:[46.614,8.562,46.626,8.580],pass:[46.552,8.554,46.564,8.574],airolo:[46.524,8.598,46.536,8.618]}),
      bv: villages(ROUTES.ch_brienzersee,'brienzersee',{meiringen:[46.720,8.170,46.734,8.196],giessbach:[46.728,8.008,46.742,8.036],iseltwald:[46.702,7.952,46.718,7.978],bonigen:[46.680,7.886,46.696,7.912],unterseen:[46.678,7.838,46.694,7.860],faulensee:[46.666,7.692,46.682,7.716]})
    };
  })()`);

  ok(scan.gotthard.checked > 40 && scan.gotthard.unmarked === 0, 'Gotthard: nur source=osm Grundrisse', scan.gotthard);
  ok(scan.brienzersee.checked > 40 && scan.brienzersee.unmarked === 0, 'Brienzersee: nur source=osm Grundrisse', scan.brienzersee);
  ok(scan.gotthard.n === 0, 'Gotthard: keine Grundrisskante in roadHalf+1.5 m', scan.gotthard);
  ok(scan.brienzersee.n === 0, 'Brienzersee: keine Grundrisskante in roadHalf+1.5 m', scan.brienzersee);
  ok(scan.brienzersee.wet === 0, 'Brienzersee: kein Grundriss im Wasser', scan.brienzersee.wet);

  const floorG = { andermatt: 158, hospental: 102, pass: 15, airolo: 196 };
  const floorB = { meiringen: 142, giessbach: 25, iseltwald: 105, bonigen: 82, unterseen: 426, faulensee: 176 };
  Object.keys(floorG).forEach(function (name) {
    ok(scan.gv[name] >= floorG[name], 'Gotthard ' + name + ': mindestens ' + floorG[name], scan.gv[name]);
  });
  Object.keys(floorB).forEach(function (name) {
    ok(scan.bv[name] >= floorB[name], 'Brienzersee ' + name + ': mindestens ' + floorB[name], scan.bv[name]);
  });

  async function bases(route, dist) {
    await b.ev("BODEN_LOG=[];S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=0;VT.startRide({mode:'free',route:'" + route + "'});R.cd=0;R.dist=" + dist + ";R.s=" + dist + ";R.prevS=" + dist + ";R.v=0;true");
    let ready = null;
    for (let i = 0; i < 120; i++) {
      ready = await b.ev("(function(){var W=GEO.W;if(!W||!W.ready)return null;var houses=0;W.blocks.forEach(function(bl){if(bl.houses)houses++});return {houses:houses,ahead:geoAheadM()}})()");
      if (ready && ready.houses > 0 && ready.ahead > 400) break;
      await sleep(200);
    }
    const seat = await b.ev(`(function(){
      var L=BODEN_LOG||[], n=0, worst=0, bad=[];
      L.forEach(function(e){
        if(e.k!=='house'&&e.k!=='haus')return;
        var g=bodenY(e.B,e.x,e.z); n++;
        var gap=g===null?99:Math.abs(g-(e.y+BODEN_SINK));
        worst=Math.max(worst,gap);
        if(gap>0.2&&bad.length<4)bad.push(+gap.toFixed(3));
      });
      BODEN_LOG=null;
      return {ready:!!(GEO.W&&GEO.W.ready),houses:n,worst:worst,bad:bad};
    })()`);
    await b.ev('VT.endRide(false);true');
    return seat;
  }
  const gtSeat = await bases('ch_gotthard', 3280);
  ok(gtSeat && gtSeat.houses > 0 && gtSeat.worst <= 0.2 && !gtSeat.bad.length, 'Gotthard: Sockel auf dem Gelände (≤ 0.2 m)', gtSeat);
  const bzSeat = await bases('ch_brienzersee', 27600);
  ok(bzSeat && bzSeat.houses > 0 && bzSeat.worst <= 0.2 && !bzSeat.bad.length, 'Brienzersee: Sockel auf dem Gelände (≤ 0.2 m)', bzSeat);

  await b.close(); web.close();
  console.log(fails ? ('FEHLER ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
