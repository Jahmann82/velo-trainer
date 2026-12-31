// v0.17.6: Zielbereich Watt/Kadenz/Puls mit 3-s-Glättung, Distanz, Segmentliste unten links
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8876;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.17.6')), 'Version ≥0.17.6 synced', [mIdx && mIdx[1], mSw && mSw[1]]);

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://localhost:' + PORT + '/index.html?sim=1&auto=1&wiz=0';
  const b = await launch(9876, { w: 1280, h: 720 });
  await b.nav(U); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true"); await b.nav(U); await sleep(700);

  const hold = async (power, cad, hr, t0) => b.ev(`(function(){
    sim.power=${power};sim.eff=${power};sim.cad=${cad};sim.effCad=${cad};sim.hr=${hr};
    feed('power','sim',${power});feed('cad','sim',${cad});feed('hr','sim',${hr});
    R.pw=[${power},${power},${power}];
    rideHud176.range(${t0});
    for(var i=1;i<=8;i++)rideHud176.range(${t0}+i*400);
    var p=document.getElementById('tPow'),c=document.getElementById('tCad'),h=document.getElementById('tHr');
    return {p:p&&p.dataset.rng||'',c:c&&c.dataset.rng||'',h:h&&h.dataset.rng||'',pm:p&&p.querySelector('.rng-mark')?p.querySelector('.rng-mark').textContent:'',cm:c&&c.querySelector('.rng-mark')?c.querySelector('.rng-mark').textContent:'',hm:h&&h.querySelector('.rng-mark')?h.querySelector('.rng-mark').textContent:'',hrVis:h&&getComputedStyle(h).display!=='none',dist:(document.getElementById('hDist')||{}).textContent||'',distVis:getComputedStyle(document.getElementById('tDist')).display!=='none'};
  })()`);

  await b.size(1280, 720, 1, false);
  await b.ev("VT.S.ftp=200;VT.S.maxhr=185;VT.S.bots=2;SEL.int=1;VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;R.paused=true;R.wo.i=2;R.wo.t=10;R.dist=4321;updHUD();true");
  await sleep(200);
  const inr = await hold(120, 85, 120, 10000);
  ok(inr.p === 'ok' && inr.pm === '✓', 'Watt im Ziel: grün bzw. Haken', inr);
  ok(inr.c === 'ok' && inr.cm === '✓', 'Kadenz im Zielbereich des Segments', inr);
  ok(inr.distVis && inr.dist === '4.3', 'Distanz mit einer Nachkommastelle', inr);
  ok(!inr.hrVis, 'ERG-Segment ohne Pulsziel blendet die Puls-Kachel aus', inr);

  await b.ev("feed('power','sim',40);R.pw=[120,120,120,120,120,120,120,120,120,40];updHUD();true");
  const spike = await b.ev("(function(){return document.getElementById('tPow').dataset.rng||''})()");
  ok(spike === 'ok', 'Kurzer Watt-Ausreisser ändert die geglättete Warnung noch nicht', spike);

  const lo = await hold(40, 85, 120, 20000);
  ok(lo.p === 'lo' && lo.pm === '↓', 'Watt zu tief: blau/gelb und Pfeil nach unten', lo);
  const hi = await hold(190, 85, 120, 30000);
  ok(hi.p === 'hi' && hi.pm === '↑', 'Watt zu hoch: rot und Pfeil nach oben', hi);
  const cadLo = await hold(120, 60, 120, 40000);
  ok(cadLo.c === 'lo' && cadLo.cm === '↓', 'Kadenz zu tief wird markiert', cadLo);
  const cadHi = await hold(120, 110, 120, 50000);
  ok(cadHi.c === 'hi' && cadHi.cm === '↑', 'Kadenz zu hoch wird markiert', cadHi);

  await b.ev("VT.endRide(false);VT.startRide({mode:'free',route:'coast',hrz:2});R.cd=0;R.paused=true;R.hrz=2;R.dist=1500;updHUD();true");
  await sleep(200);
  const hrOk = await hold(140, 85, 120, 60000);
  ok(hrOk.hrVis && hrOk.h === 'ok' && hrOk.hm === '✓', 'Freie Fahrt mit Pulszone: Puls im Ziel', hrOk);
  const hrLo = await hold(140, 85, 90, 70000);
  ok(hrLo.h === 'lo' && hrLo.hm === '↓', 'Puls zu tief wird markiert', hrLo);
  const hrHi = await hold(140, 85, 160, 80000);
  ok(hrHi.h === 'hi' && hrHi.hm === '↑', 'Puls zu hoch wird markiert', hrHi);

  const zones = await b.ev(`(function(){
    VT.S.maxhr=185; VT.S.lthr=0; if(VT.S.hrBounds) delete VT.S.hrBounds;
    var b=hrMode176.bounds(), z2=hrMode176.zone(2), z1=hrMode176.zone(1), z5=hrMode176.zone(5);
    VT.S.lthr=170; var lb=hrMode176.bounds(), lz2=hrMode176.zone(2);
    VT.S.lthr=0;
    return {b:b,z2:z2,z1:z1,z5:z5,lb:lb,lz2:lz2};
  })()`);
  ok(zones.z2.lo === zones.b[0] && zones.z2.hi === zones.b[1] - 1 && zones.z2.z === 2, 'Z2 kommt aus den Pulsgrenzen von Max. Puls', zones);
  ok(zones.z1.hi === zones.b[0] - 1 && zones.z5.lo === zones.b[3], 'Z1 und Z5 schliessen an die Pulsgrenzen an', zones);
  ok(zones.lb[0] === Math.ceil(170 * 0.81) && zones.lz2.lo === zones.lb[0] && zones.lz2.hi === zones.lb[1] - 1, 'Mit Schwellenpuls kommen die Zonen aus dem Schwellenpuls', zones);

  const ctrl = await b.ev(`(function(){
    hrMode176.reset(140);
    var up=hrMode176.step(110,130,147,1000);
    var down=hrMode176.step(168,130,147,14000);
    var hold=hrMode176.step(138,130,147,27000);
    var seq=[hold], w=hold;
    for(var i=0;i<6;i++){ w=hrMode176.step(i%2?168:110,130,147,40000+i*13000); seq.push(w); }
    var span=Math.max.apply(null,seq)-Math.min.apply(null,seq);
    return {up:up,down:down,hold:hold,seq:seq,span:span,min:hrMode176.ctl.min,max:hrMode176.ctl.max};
  })()`);
  ok(ctrl.up > 140, 'Puls unter der Zone erhöht die Zielwatt', ctrl);
  ok(ctrl.down < ctrl.up, 'Puls über der Zone senkt die Zielwatt', ctrl);
  ok(ctrl.hold === ctrl.down, 'Puls in der Zone lässt die Zielwatt stehen', ctrl);
  ok(ctrl.span <= 24 && ctrl.seq.every(function(w){return w>=ctrl.min && w<=ctrl.max}), 'Wechsel über und unter der Zone schaukelt sich nicht auf', ctrl);

  await b.ev("show('setup');SEL.mode='free';renderSetup();true");
  await sleep(200);
  await b.ev("document.querySelector('[data-mode=hr]').click();true");
  await sleep(200);
  const ui = await b.ev(`(function(){
    var btn=document.querySelector('[data-mode=hr]');
    var z2=document.querySelector('[data-hrz="2"]');
    return {mode:SEL.mode,label:btn?btn.textContent:'',z2:!!(z2&&z2.classList.contains('sel')),wrap:document.getElementById('woWrap').style.display,custom:!!document.querySelector('[data-hrcustom]')};
  })()`);
  ok(ui.mode === 'hr' && /Herzfrequenz/.test(ui.label) && ui.z2 && ui.wrap !== 'none' && ui.custom, 'Modus Herzfrequenz-Bereich ist wählbar, Z2 ist vorausgewählt', ui);

  await b.ev("VT.S.ftp=200;VT.startRide({mode:'hr',route:'coast',hrz:2});R.cd=0;sim.on=true;sim.auto=0;sim.hr=120;feed('hr','sim',120);updHUD();true");
  await sleep(250);
  const hrRide = await b.ev(`(function(){
    var tile=document.getElementById('tHr'), rows=[].slice.call(document.querySelectorAll('#woList .wl-row .mt')).map(function(e){return e.textContent});
    return {vis:getComputedStyle(tile).display!=='none',sub:(document.getElementById('hHrZ')||{}).textContent||'',row:rows[0]||'',seg:(document.getElementById('hSegNow')||{}).textContent||'',mode:R.cfg.mode};
  })()`);
  ok(hrRide.mode === 'hr' && hrRide.vis && /Z2/.test(hrRide.sub) && /bpm/.test(hrRide.sub), 'Pulsfahrt zeigt die Puls-Kachel mit Zonenbereich', hrRide);
  ok(/Z2/.test(hrRide.row) && /bpm/.test(hrRide.row) && /Z2/.test(hrRide.seg), 'Segmentliste und Segment zeigen die Pulszone als Ziel', hrRide);

  await b.ev("VT.endRide(false);sim.on=false;SRC.hr={};VT.startRide({mode:'hr',route:'coast',hrz:2});R.cd=0;for(var i=0;i<90;i++)rideStep(0.1);updHUD();true");
  await sleep(200);
  const noHr = await b.ev("({fallback:!!R.hrFallback,sub:(document.getElementById('hHrZ')||{}).textContent||'',toast:(document.getElementById('toast')||{}).textContent||''})");
  ok(noHr.fallback && /Pulssensor/.test(noHr.sub + ' ' + noHr.toast), 'Ohne Pulssensor: Hinweis und Fahrt ohne Pulsregelung', noHr);
  await b.ev("sim.on=true;true");

  const overlapFn = `(function(){
    var hit=function(a,b){if(!a||!b)return false;var A=a.getBoundingClientRect(),B=b.getBoundingClientRect();if(A.width<2||B.width<2||getComputedStyle(a).display==='none'||getComputedStyle(b).display==='none')return false;return A.left<B.right-1&&B.left<A.right-1&&A.top<B.bottom-1&&B.top<A.bottom-1};
    var snd=document.getElementById('sndBtn'),list=document.getElementById('woList'),chip=document.getElementById('woListChip');
    var cad=document.getElementById('hCadSub'),marks=document.querySelectorAll('#tCad .rng-mark');
    var lr=list.getBoundingClientRect(),seg=document.getElementById('tSeg'),sr=seg.getBoundingClientRect(),sb=snd.getBoundingClientRect();
    var mt=document.querySelector('#woList .wl-row .mt'),demo=document.getElementById('demoBar');
    return {sndList:hit(snd,list),sndChip:hit(snd,chip),sndSeg:hit(snd,seg),gap:Math.round(sb.top-sr.bottom),listW:Math.round(lr.width),mtPx:mt?parseFloat(getComputedStyle(mt).fontSize):0,demoChip:hit(demo,chip),cad:cad?cad.textContent:'',marks:marks.length,mark:marks[0]?marks[0].textContent:'',chip:chip?chip.textContent:'',chipCut:chip&&chip.scrollWidth>chip.clientWidth+1};
  })()`;
  await b.ev("VT.endRide(false);VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;sim.cad=85;feed('cad','sim',85);R.wo.i=2;R.wo.t=10;updHUD();rideHud176.range();true");
  await sleep(200);
  const dsk = await b.ev(overlapFn);
  ok(!dsk.sndList && !dsk.sndChip && !dsk.sndSeg && dsk.gap >= 6, 'Desktop: Tonknopf überdeckt weder Segmentliste noch Chip und hält Abstand zur Segmentkachel', dsk);
  ok(dsk.cad === 'U/min' && dsk.marks === 1, 'Kadenz zeigt das Zielzeichen nur einmal', dsk);

  await b.ev("R.paused=true;true");
  await b.size(390, 844, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(200);
  const por = await b.ev(overlapFn);
  ok(!por.sndList && !por.sndChip && !por.chipCut && /Segmente/.test(por.chip), 'Hochformat: Tonknopf überdeckt Liste und Chip nicht, Chip bleibt lesbar', por);
  ok(por.listW >= 170 && por.listW <= 190 && por.mtPx >= 10, 'Hochformat: Segmentliste etwa 180 px breit, Detailtext mindestens 10 px', por);
  const demoCloseFn = `(function(){
    document.body.classList.add('demo');
    var bar=document.getElementById('demoBar'),btn=document.getElementById('demoEnd'),chip=document.getElementById('woListChip');
    if(bar)bar.style.display='flex';
    var r=btn.getBoundingClientRect(),c=chip.getBoundingClientRect();
    var cx=r.left+r.width/2,cy=r.top+r.height/2,hit=document.elementFromPoint(cx,cy);
    var overlap=!(r.right<=c.left||c.right<=r.left||r.bottom<=c.top||c.bottom<=r.top);
    return {w:innerWidth,left:r.left,right:r.right,top:r.top,bottom:r.bottom,inside:r.left>=0&&r.top>=0&&r.right<=innerWidth&&r.bottom<=innerHeight,hit:!!(hit&&(hit===btn||btn.contains(hit))),overlap:overlap,chip:chip.textContent};
  })()`;
  for (const w of [360, 390, 412]) {
    await b.size(w, w === 412 ? 891 : 844, 2, true);
    await sleep(200); await b.ev("updHUD();true"); await sleep(150);
    const dc = await b.ev(demoCloseFn);
    ok(dc.inside && dc.hit && !dc.overlap, 'Hochformat ' + w + ' px: Demo-Ende liegt im Bild, ist klickbar und überdeckt den Chip nicht', dc);
  }
  await b.ev("document.body.classList.remove('demo');var d=document.getElementById('demoBar');if(d)d.style.display='';true");

  await b.size(844, 390, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(200);
  const lan = await b.ev(overlapFn);
  ok(!lan.sndList && !lan.sndChip && !lan.sndSeg && lan.gap >= 6, 'Querformat: Tonknopf überdeckt weder Segmentliste noch Chip und hält Abstand zur Segmentkachel', lan);
  await b.ev("VT.endRide(false);VT.startRide({mode:'hr',route:'coast',hrz:2});R.cd=0;R.paused=true;updHUD();true"); await sleep(200);
  const lanHr = await b.ev(overlapFn);
  ok(!lanHr.sndSeg && lanHr.gap >= 6, 'Querformat Pulsfahrt: Tonknopf hält Abstand zur Segmentkachel', lanHr);
  await b.size(1280, 720, 1, false); await sleep(200); await b.ev("updHUD();true"); await sleep(150);
  const dskHr = await b.ev(overlapFn);
  ok(!dskHr.sndSeg && dskHr.gap >= 6, 'Desktop Pulsfahrt: Tonknopf hält Abstand zur Segmentkachel', dskHr);

  await b.size(1280, 720, 1, false);
  const layout = await b.ev(`(function(){
    var list=document.getElementById('woList'),pc=document.getElementById('prof');
    var lr=list.getBoundingClientRect(),pr=pc.getBoundingClientRect();
    return {left:lr.left,bottom:lr.bottom,profTop:pr.top,dist:(document.getElementById('hDist')||{}).textContent};
  })()`);
  ok(layout.left < 40 && layout.bottom <= layout.profTop + 4, 'Segmentliste sitzt unten links über dem Höhenprofil', layout);

  const errs = b.errors.filter(e => !/favicon|NetworkError|nicht erreichbar/.test(e));
  ok(errs.length === 0, 'keine JS-Fehler', errs);
  b.close(); web.close();
  console.log(fails ? 'FEHLER: ' + fails + '/' + n : 'ALLE OK ' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
