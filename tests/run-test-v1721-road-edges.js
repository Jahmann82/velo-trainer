// v0.17.21: Pflaster-Albedo, Bankette/Camber, OSM-Barrieren, keine Farm-Leitplanken.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8933;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 900))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html'), geo = rd('docs/GEODATEN.md');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.21')), 'Version ≥0.17.21 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/GT_BAR/.test(idx) && /barrier=guard_rail/.test(idx), 'GT_BAR OSM-Barrieren eingebunden');
  ok(/Tremola_Süd|Tremola-san-gottardo|IVS TI 6\.2\.2/.test(idx + geo), 'Pflaster-Albedo-Quellen dokumentiert');
  ok(/gfxGpxShoulderCol|roadStripTint|geoTremolaEdges|gtApplyGuards/.test(idx), 'Bankett-/Barrieren-Helfer eingebunden');
  ok(/antialias:S\.q3d!==1/.test(idx), 'MSAA-Qualitätspfad unverändert');
  ok(/fwidth\(uv\.x\)/.test(idx) && /uCobAvg/.test(idx), 'Anti-Moire-Fade auf uCobAvg erhalten');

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
  const b = await launch(9681, { w: 800, h: 450 });
  await b.nav(U, 1500);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1800);
  for (let i = 0; i < 40 && !(await b.ev("typeof ROUTES!=='undefined'&&ROUTES.ch_gotthard&&ROUTES.ch_ruetschberg&&typeof roadCobTex==='function'&&typeof hash==='function'&&typeof gfxGpxEdgeMarkO==='function'")); i++) await sleep(250);

  /* Textur-Albedo ohne THREE: dieselbe Prozedur wie roadCobTex, Mittelwert messen. */
  const cob = await b.ev(`(function(){
    var S=256,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d');
    x.fillStyle='#1e221c';x.fillRect(0,0,S,S);
    var rows=8,cols=8,rh=S/rows,cw=S/cols,ry,cx,h,h2,h3,px,py,w,ht,rr,gg,bb,rad;
    for(ry=0;ry<rows;ry++){var off=(ry&1)*cw*.5;
      for(cx=-1;cx<=cols;cx++){
        h=hash(ry*17.3+cx*9.1);h2=hash(ry*3.7+cx*2.1);h3=hash(cx*5.3+ry*1.9);
        px=cx*cw+off+(h-.5)*cw*.14;py=ry*rh+(h2-.5)*rh*.12;w=cw*(.78+h*.10);ht=rh*(.76+h3*.12);rad=Math.min(w,ht)*.15;
        gg=68+Math.floor(h*24);rr=gg+Math.floor((h2-.4)*12);bb=gg-5-Math.floor(h3*9);
        if(h3>.52){rr+=9;gg+=2;bb-=5} if(h<.25){rr-=14;gg-=12;bb-=10} if(h2>.78){rr-=8;gg-=4;bb-=3}
        rr=Math.max(42,Math.min(108,rr));gg=Math.max(40,Math.min(102,gg));bb=Math.max(36,Math.min(94,bb));
        x.fillStyle='rgb('+rr+','+gg+','+bb+')';
        x.beginPath();x.moveTo(px+rad,py);x.arcTo(px+w,py,px+w,py+ht,rad);x.arcTo(px+w,py+ht,px,py+ht,rad);
        x.arcTo(px,py+ht,px,py,rad);x.arcTo(px,py,px+w,py,rad);x.closePath();x.fill()}}
    x.globalCompositeOperation='multiply';x.fillStyle='rgba(62,58,54,0.55)';
    x.fillRect(S*.18,0,S*.13,S);x.fillRect(S*.69,0,S*.13,S);x.globalCompositeOperation='source-over';
    var d=x.getImageData(0,0,S,S).data,n=S*S,sr=0,sg=0,sb=0,i;
    for(i=0;i<n;i++){sr+=d[i*4];sg+=d[i*4+1];sb+=d[i*4+2]}
    var avg=[sr/n/255,sg/n/255,sb/n/255], lum=.3*avg[0]+.59*avg[1]+.11*avg[2];
    return {ok:true,avg:avg.map(function(v){return +v.toFixed(3)}),lum:+lum.toFixed(3),seed:ROAD_COB_AVG};
  })()`);
  console.log('cobble', JSON.stringify(cob));
  ok(cob.ok && cob.lum >= 0.18 && cob.lum <= 0.36, 'Pflaster-Mittel-Luminanz im realistischen Band 0.18–0.36 (vor Tonemap)', cob);
  ok(cob.ok && cob.avg[0] < 0.40 && cob.avg[1] < 0.38, 'Pflaster nicht zu hell (kein Weissgrau)', cob);

  const gt = await b.ev(`(function(){
    var r=ROUTES.ch_gotthard; if(!r.roadSurf)gtApplyRoad(r); if(!r._gtGuards)gtApplyGuards(r);
    var i15=Math.min(r.n-1,Math.round(15000/SEG)), i2=Math.min(r.n-1,Math.round(2000/SEG));
    var cam0=gfxGpxCamber(r,i15,1,0.2), camE=gfxGpxCamber(r,i15,1,(r.roadHalf[i15]||3.15));
    var row=gfxGpxAlpRow(r,i15,1), aRoad=row[1][3], aGravel=row[2][3], aGrass=row[3][3];
    var osmG=0, heuG=0, i, sp, q;
    for(i=0;i<r.n;i++){sp=r.sp[i]||[]; for(q=0;q<sp.length;q++) if(sp[q].t==='guard'){ if(sp[q].osm)osmG++; else heuG++; }}
    var barN=0; for(i=0;i<r.n;i++) if(roadBarAt(r,i).raw) barN++;
    return {surf15:roadSurfAt(r,i15), tint:roadTintAt(r,i15), cam0:+cam0.toFixed(4), camE:+camE.toFixed(4),
      aRoad:+aRoad.toFixed(2), aGravel:+aGravel.toFixed(2), aGrass:+aGrass.toFixed(2),
      osmG:osmG, heuG:heuG, barN:barN, hasBar:typeof GT_BAR!=='undefined'};
  })()`);
  console.log('gotthard', JSON.stringify(gt));
  ok(gt.surf15 === 1 && gt.tint[0] <= 0.36, 'Tremola-Tint dunkleres Granitgrau', gt);
  ok(gt.camE < gt.cam0 && gt.camE < -0.01, 'leichte Dachquerneigung (Rand tiefer)', gt);
  ok(gt.aGravel > gt.aRoad && gt.aGrass > gt.aGravel, 'Bankett: Fahrbahn → Kies → Gras', gt);
  ok(gt.hasBar && gt.barN > 50 && (gt.osmG > 0 || gt.heuG > 100), 'OSM-Barrieren gepackt, Leitplanken gesetzt', gt);

  const rb = await b.ev(`(function(){
    var r=ROUTES.ch_ruetschberg; if(!r.roadMark)rbApplyRoadMarks(r);
    var farmGuard=0, farm=0, mainGuard=0, i, sp, q, hw;
    for(i=0;i<r.n;i++){
      hw=r.roadHw[i]|0; sp=r.sp[i]||[];
      var g=0; for(q=0;q<sp.length;q++) if(sp[q].t==='guard') g++;
      if(hw>=4){farm++; farmGuard+=g}
      else if(hw<=2) mainGuard+=g;
    }
    /* Filter: synthetische Leitplanke auf Farm muss verschwinden */
    var iFarm=-1; for(i=0;i<r.n;i++) if((r.roadHw[i]|0)>=4){iFarm=i; break}
    if(iFarm>=0){(r.sp[iFarm]=r.sp[iFarm]||[]).push({t:'guard',x:3.9}); r._rbMark=0; rbApplyRoadMarks(r)}
    var left=0; if(iFarm>=0){sp=r.sp[iFarm]||[]; for(q=0;q<sp.length;q++) if(sp[q].t==='guard'&&!sp[q].osm) left++}
    var row=gfxGpxAlpRow(r, Math.min(r.n-1,80), 1);
    return {farm:farm, farmGuard:farmGuard, mainGuard:mainGuard, left:left, iFarm:iFarm,
      shoulder:row.length>=5 && row[3][3]>row[1][3], cam:gfxGpxCamber(r,80,1,row[1][3])};
  })()`);
  console.log('ruetschberg', JSON.stringify(rb));
  ok(rb.farm > 100 && rb.farmGuard === 0, 'keine Leitplanke auf Rüetschberg-Farmsegmenten', rb);
  ok(rb.left === 0, 'rbApplyRoadMarks entfernt Heuristik-Guards auf hw≥4', rb);
  ok(rb.shoulder && rb.cam < 0, 'Rüetschberg-Bankett und Camber', rb);

  const marks = await b.ev(`(function(){
    var ids=['ch_gotthard','ch_ruetschberg','ch_brienzersee'], out={routes:{},outside:0,checked:0,badInset:0,narrow:null,wide:null};
    ids.forEach(function(id){
      var r=ROUTES[id]; if(!r)return;
      if(id==='ch_gotthard'){if(!r.roadSurf)gtApplyRoad(r)}
      if(id==='ch_ruetschberg'&&!r.roadMark)rbApplyRoadMarks(r);
      var n=0, outN=0, bad=0, minIn=9, maxIn=0, minHalf=9, maxHalf=0, i, sd, mk, half, inn, outr, inset;
      for(i=0;i<r.n-1;i++){
        mk=typeof roadMarkAt==='function'?roadMarkAt(r,i):((r.roadHalf&&r.roadHalf[i]<2.5)?1:2);
        if(mk<1)continue;
        for(sd=-1;sd<=1;sd+=2){
          var row=gfxGpxAlpRow(r,i,sd);
          half=row&&row[2]?Math.abs(row[2][3]):gfxGpxRoadHalfAt(r,i,sd);
          inn=gfxGpxEdgeMarkWorld(r,i,sd,0);
          outr=gfxGpxEdgeMarkWorld(r,i,sd,1);
          inset=half-outr;
          n++;
          if(!(inn>0&&outr>inn&&outr<=half+1e-6&&inn<=half+1e-6)) outN++;
          if(half>=0.7){ if(inset<0.20||inset>0.30) bad++; }
          else { if(inset<0.08||inset>0.30) bad++; }
          if(inset<minIn)minIn=inset; if(inset>maxIn)maxIn=inset;
          if(half<minHalf)minHalf=half; if(half>maxHalf)maxHalf=half;
          var k=gfxGpxAlpK(r,i,sd), oOut=Math.abs(gfxGpxEdgeMarkO(r,i,sd,1))*k;
          if(Math.abs(oOut-outr)>1e-4) bad++;
        }
      }
      out.routes[id]={n:n,outside:outN,badInset:bad,minIn:+minIn.toFixed(3),maxIn:+maxIn.toFixed(3),minHalf:+minHalf.toFixed(2),maxHalf:+maxHalf.toFixed(2)};
      out.checked+=n; out.outside+=outN; out.badInset+=bad;
    });
    var rb=ROUTES.ch_ruetschberg, iN=-1,iW=-1,i;
    for(i=0;i<rb.n;i++){
      if(iN<0&&rb.roadHalf&&rb.roadHalf[i]<2.9&&roadMarkAt(rb,i)>=1)iN=i;
      if(iW<0&&rb.roadHalf&&rb.roadHalf[i]>3.4&&roadMarkAt(rb,i)>=1)iW=i;
    }
    function snap(r,i){if(i<0)return null;var sd=1,row=gfxGpxAlpRow(r,i,sd),half=row&&row[2]?Math.abs(row[2][3]):gfxGpxRoadHalfAt(r,i,sd);return {i:i,half:+half.toFixed(2),inner:+gfxGpxEdgeMarkWorld(r,i,sd,0).toFixed(2),outer:+gfxGpxEdgeMarkWorld(r,i,sd,1).toFixed(2),inset:+(half-gfxGpxEdgeMarkWorld(r,i,sd,1)).toFixed(2)}}
    out.narrow=snap(rb,iN); out.wide=snap(rb,iW);
    return out;
  })()`);
  console.log('marks', JSON.stringify(marks));
  ok(marks.checked > 1000 && marks.outside === 0, 'Randlinien auf allen Geo-Strecken innerhalb des Asphalts (0 aussen)', marks);
  ok(marks.badInset === 0, 'Randlinien mit plausiblem Abstand zur Asphaltkante', marks);
  ok(marks.narrow && marks.narrow.outer <= marks.narrow.half && marks.narrow.inset >= 0.20 && marks.narrow.inset <= 0.30, 'schmale Strasse: Randlinie innen mit ~0.2–0.3 m Abstand', marks.narrow);
  ok(marks.wide && marks.wide.outer <= marks.wide.half && marks.wide.inset >= 0.20 && marks.wide.inset <= 0.30, 'breite Strasse: Randlinie innen mit ~0.2–0.3 m Abstand', marks.wide);

  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
