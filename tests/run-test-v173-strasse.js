// v0.17.3: Rüetschberg-Strasse über die ganze Runde.
// Höhe folgt swissALTI3D (leicht geglättet), keine Höhensprünge, keine Kehrtwenden,
// OSM-Breite entlang der Runde, Fahrbahn nicht im See und nicht durch Häuser.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8924;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 800))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.3')), 'Version ≥0.17.3 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/Math\.abs\(\(R\.dist\|\|0\)-\(PH163\.d\|\|0\)\)>25\)phys163\(\)/.test(idx), 'Seek zieht den Physikstand nach, bevor Geo plant');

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
  const b = await launch(9674, { w: 800, h: 450 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1800);
  for (let i = 0; i < 40 && !(await b.ev("typeof ROUTES!=='undefined'&&ROUTES.ch_ruetschberg&&typeof geoDem==='function'")); i++) await sleep(250);

  const line = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg,p=decPts(BUILTIN_GPX.ruetschberg.d);
    var kx=Math.cos(p[0][0]*Math.PI/180)*111320,P=[],cum=[0],i,c=0,worst=0,nan=0;
    p.forEach(function(q){var x=(q[1]-p[0][1])*kx,y=(q[0]-p[0][0])*110540,l=P[P.length-1];if(!l||Math.hypot(x-l[0],y-l[1])>.5)P.push([x,y])});
    for(i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    var N=Math.round(r.real/SEG);
    for(i=0;i<=N;i++){var d=i*SEG;while(c<P.length-2&&cum[c+1]<d)c++;var t=(d-cum[c])/((cum[c+1]-cum[c])||1),x=P[c][0]+(P[c+1][0]-P[c][0])*t,y=P[c][1]+(P[c+1][1]-P[c][1])*t;var w=Math.hypot(x-r.mx[i],y-r.my[i]);if(!isFinite(w))nan++;else worst=Math.max(worst,w)}
    var maxTurn=0,turnKm=0,maxStep=0,stepKm=0,wMin=9,wMax=0,wJump=0,wEarly=0,wLate=0;
    for(i=1;i<r.n;i++){var ds=Math.abs(r.el[i]-r.el[i-1]);if(ds>maxStep){maxStep=ds;stepKm=i*SEG/1000}}
    for(i=1;i<r.n-1;i++){
      var h0=Math.atan2(r.my[i]-r.my[i-1],r.mx[i]-r.mx[i-1]),h1=Math.atan2(r.my[i+1]-r.my[i],r.mx[i+1]-r.mx[i]),dd=h1-h0;
      while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;
      var deg=Math.abs(dd)*180/Math.PI;if(deg>maxTurn){maxTurn=deg;turnKm=i*SEG/1000}}
    var wSeen={};
    for(i=0;i<r.n;i++){var w=r.roadHalf[i];wMin=Math.min(wMin,w);wMax=Math.max(wMax,w);if(i)wJump=Math.max(wJump,Math.abs(w-r.roadHalf[i-1]));
      wSeen[w.toFixed(1)]=1;
      if(i<200)wEarly+=w; if(i>r.n-200)wLate+=w}
    return {km:+(r.real/1000).toFixed(2),loop:!!r.loop,worst:+worst.toFixed(3),nan:nan,maxTurn:+maxTurn.toFixed(1),turnKm:+turnKm.toFixed(2),
      maxStep:+maxStep.toFixed(3),stepKm:+stepKm.toFixed(2),wMin:+wMin.toFixed(2),wMax:+wMax.toFixed(2),wJump:+wJump.toFixed(3),
      wEarly:+(wEarly/200).toFixed(2),wLate:+(wLate/200).toFixed(2),wKinds:Object.keys(wSeen).length,rw:!!r.roadHalf};
  })()`);
  console.log('line', JSON.stringify(line));
  ok(line.loop && line.km > 19 && line.km < 22 && line.rw, 'Rüetschberg-Runde mit Strassenbreite', line);
  ok(line.nan === 0 && line.worst <= 1.05, 'Strasse folgt der GPX-Linie über die ganze Runde (≤ 1 m)', line);
  ok(line.maxTurn <= 120, 'keine Kehrtwende, Knick höchstens 120°', { maxTurn: line.maxTurn, km: line.turnKm });
  ok(line.maxStep <= 0.7, 'kein Höhensprung > 0,7 m auf 5 m', { maxStep: line.maxStep, km: line.stepKm });
  ok(line.wMin <= 1.7 && line.wMax >= 4 && line.wJump <= 0.051 && line.wKinds >= 4, 'OSM-Breite wechselt entlang der Runde und läuft aus', line);

  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;R.dist=200;R.s=200;R.prevS=200;R.v=0;true");
  let st = null;
  for (let i = 0; i < 160; i++) {
    await sleep(350);
    st = await b.ev("(function(){var D=GEO.D.ch_ruetschberg;return {st:D?D.st:0,err:D&&D.err,act:!!(R&&geoActive(R.route)),elev:!!(D&&D.elevDem)}})()");
    if (st.act && st.elev) break;
    if (st.st === 3) break;
  }
  ok(st && st.act && st.elev, 'DEM-Gelände für die Runde geladen', st);

  const dem = await b.ev(`(function(){
    var r=R.route,D=r._geo,n=r.n,i,h,raw=new Float32Array(n),miss=0;
    for(i=0;i<n;i++){h=geoDem(D,r.mx[i],-r.my[i]);if(h===null){raw[i]=r.el[i];miss++}else raw[i]=h}
    var ref=median5(raw,true);ref=smoothArr(smoothArr(ref,5,true),5,true);
    var maxRef=0,maxRaw=0,sum=0,over=0,worst=null,maxRoad=0;
    for(i=0;i<n;i++){
      var dr=Math.abs(r.el[i]-ref[i]), dd=Math.abs(r.el[i]-raw[i]);
      maxRef=Math.max(maxRef,dr); sum+=dd; if(dd>maxRaw){maxRaw=dd;worst={km:+(i*SEG/1000).toFixed(2),dh:+(r.el[i]-raw[i]).toFixed(2)}}
      if(dd>1)over++;
      var hy=geoRoadH(D,r.mx[i],-r.my[i]).y; maxRoad=Math.max(maxRoad,Math.abs(hy-(r.el[i]-.06)));
    }
    var houses=0,clip=0,lake=0;
    for(i=0;i<n;i++){var sp=r.sp[i]||[];for(var q=0;q<sp.length;q++){if(sp[q].t!=='house'&&sp[q].t!=='chalet')continue;houses++;if(Math.abs(sp[q].x)<r.roadHalf[i]+1)clip++}
      if(i%2===0&&geoLake(D,r.mx[i],-r.my[i],r.el[i]))lake++}
    var maxJump=0,bad=0,steps=Math.max(1,Math.round(10/SEG));
    for(i=0;i+steps<n;i++){var j=Math.abs(r.gr[i+steps]-r.gr[i]);maxJump=Math.max(maxJump,j);if(j>0.03)bad++}
    return {miss:miss,maxRef:+maxRef.toFixed(3),maxRaw:+maxRaw.toFixed(3),mean:+(sum/n).toFixed(3),over:over,worst:worst,
      maxRoad:+maxRoad.toFixed(3),houses:houses,clip:clip,lake:lake,climb:Math.round(r.climb),maxG:+(r.maxG*100).toFixed(2),
      maxJump:+(maxJump*100).toFixed(2),bad:bad};
  })()`);
  console.log('dem', JSON.stringify(dem));
  ok(dem.miss === 0 && dem.maxRef <= 0.05, 'Fahrbahnhöhe = swissALTI3D, Median5 und Fenster 5 zweimal', dem);
  /* km 11,17: swissALTI3D fällt unter der Fahrbahn um gut 4 m und kommt zurück. Die geglättete Strasse überbrückt die Senke. */
  ok(dem.mean <= 0.25 && dem.maxRaw <= 3.5, 'Fahrbahn bleibt an swissALTI3D (Mittel ≤ 0,25 m, lokal ≤ 3,5 m)', dem);
  ok(dem.maxRoad <= 0.2, 'gezeichnete Fahrbahn liegt auf der Strassenhöhe', { maxRoad: dem.maxRoad });
  ok(dem.bad === 0 && dem.maxJump <= 3, 'keine Steigungssprünge > 3 % auf 10 m', { maxJump: dem.maxJump, bad: dem.bad });
  ok(dem.climb > 280 && dem.climb < 360 && dem.maxG > 8 && dem.maxG <= 14, 'Hm und max. Steigung plausibel', { hm: dem.climb, maxG: dem.maxG });
  ok(dem.houses > 40 && dem.clip === 0, 'Häuser stehen neben der Fahrbahn', { houses: dem.houses, clip: dem.clip });
  ok(dem.lake === 0, 'Fahrbahnmitte liegt nicht im Bichelsee', { lake: dem.lake });
  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
