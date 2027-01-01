// v0.17.19: Fahrbahnbelag und Markierung je Segment (Gotthard sett, Rüetschberg OSM).
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8931;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 900))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.19')), 'Version ≥0.17.19 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/GT_ROAD/.test(idx) && /surface=sett/.test(idx), 'GT_ROAD und OSM-surface dokumentiert');
  ok(/roadMarkDecide|MAT_COBBLE|roadSurfAt/.test(idx), 'Markierungs-/Belag-Helfer eingebunden');
  ok(/antialias:S\.q3d!==1/.test(idx), 'MSAA-Qualitätspfad unverändert');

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
  const b = await launch(9679, { w: 800, h: 450 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1800);
  for (let i = 0; i < 40 && !(await b.ev("typeof ROUTES!=='undefined'&&ROUTES.ch_gotthard&&ROUTES.ch_ruetschberg&&typeof roadMarkDecide==='function'")); i++) await sleep(250);

  const gt = await b.ev(`(function(){
    var r=ROUTES.ch_gotthard; if(!r.roadSurf)gtApplyRoad(r);
    var sett=0,asp=0,conc=0,mkEdge=0,mkCentre=0,i,s,m,halfMin=9,halfMax=0;
    for(i=0;i<r.n;i++){s=roadSurfAt(r,i);m=roadMarkAt(r,i); if(s===1)sett++; else if(s===2)conc++; else asp++;
      if(m===1)mkEdge++; if(m===2)mkCentre++; halfMin=Math.min(halfMin,r.roadHalf[i]); halfMax=Math.max(halfMax,r.roadHalf[i])}
    var iSett=Math.round(15*1000/SEG), iAsp=Math.round(2*1000/SEG);
    return {n:r.n,sett:sett,asp:asp,conc:conc,settPct:+(100*sett/r.n).toFixed(1),
      mkEdge:mkEdge,mkCentre:mkCentre,halfMin:+halfMin.toFixed(2),halfMax:+halfMax.toFixed(2),
      at15:{surf:roadSurfAt(r,iSett),mark:roadMarkAt(r,iSett),mat:roadMatAt(r,iSett),half:+r.roadHalf[iSett].toFixed(2)},
      at2:{surf:roadSurfAt(r,iAsp),mark:roadMarkAt(r,iAsp),mat:roadMatAt(r,iAsp)},
      decide:roadMarkDecide(2.0,4)===1&&roadMarkDecide(3.2,1)===2&&roadMarkDecide(1.6,6)===0};
  })()`);
  console.log('gotthard', JSON.stringify(gt));
  ok(gt.sett > 1000 && gt.settPct > 25 && gt.settPct < 55, 'Tremola-Pflasteranteil aus OSM surface=sett', gt);
  ok(gt.at15.surf === 1 && gt.at15.mat === 0.15 && gt.at15.mark === 1, 'km 15 Tremola: sett, Pflaster-Mat, nur Kante', gt.at15);
  ok(gt.at2.surf === 0 && gt.at2.mark === 2, 'km 2 Asphalt mit Mittellinie', gt.at2);
  ok(gt.halfMin >= 2.3 && gt.halfMax <= 4.3 && gt.decide, 'Gotthard-Breite im Korridor, Markierungsregeln', gt);

  const rb = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg; if(!r.roadMark)rbApplyRoadMarks(r);
    var none=0,edge=0,centre=0,wear=0,i,m,bad=0,samples=[];
    for(i=0;i<r.n;i++){m=roadMarkAt(r,i); if(m===0)none++; else if(m===1)edge++; else if(m===2)centre++; else bad++;
      if(roadWearAt(r,i))wear++;
      if(r.roadHw[i]>=4 && m===2)bad++;
      if(r.roadHalf[i]*2<5 && m===2)bad++}
    function atKm(km){var i=Math.min(r.n-1,Math.round(km*1000/SEG));return {km:km,i:i,half:+r.roadHalf[i].toFixed(2),hw:r.roadHw[i],mark:roadMarkAt(r,i),wear:roadWearAt(r,i),surf:roadSurfAt(r,i)}}
    return {n:r.n,none:none,edge:edge,centre:centre,wear:wear,bad:bad,
      farm:atKm(4.1), main:atKm(0.2), unc:atKm(11.95),
      decideNarrow:roadMarkDecide(2.2,3), decideUnc:roadMarkDecide(2.9,4), decidePri:roadMarkDecide(4.2,1)};
  })()`);
  console.log('ruetschberg', JSON.stringify(rb));
  ok(rb.centre > 500 && rb.edge > 200 && rb.none > 50, 'Rüetschberg hat Haupt-, Kanten- und unmarkierte Abschnitte', rb);
  ok(rb.bad === 0, 'keine Mittellinie auf schmal/unclassified', rb);
  ok(rb.farm.hw === 6 && rb.farm.mark <= 1, 'Bauernweg/Track ohne Mittellinie', rb.farm);
  ok(rb.main.hw <= 2 && rb.main.mark === 2, 'Hauptstrasse mit Mittellinie', rb.main);
  ok(rb.unc.hw === 4 && rb.unc.mark === 1 && rb.unc.wear === 1, 'unclassified: Kante + Verschleiss', rb.unc);
  ok(rb.decideNarrow === 1 && rb.decideUnc === 1 && rb.decidePri === 2, 'roadMarkDecide-Fälle', rb);

  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
