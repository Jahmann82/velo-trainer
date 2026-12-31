// v0.17.4: Fahrerlegende, Segmentliste mit Länge/Intensität/Dauer, höheres Höhenprofil
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8874;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.17.4')), 'Version ≥0.17.4 synced', [mIdx && mIdx[1], mSw && mSw[1]]);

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
  const b = await launch(9874, { w: 1280, h: 720 });
  await b.nav(U); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true"); await b.nav(U); await sleep(700);

  const snap = `(function(){
    var vis=function(el){if(!el)return false;var s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;var r=el.getBoundingClientRect();return r.width>1&&r.height>1};
    var hb=document.getElementById('hBots'),pc=document.getElementById('prof'),list=document.getElementById('woList'),tb=document.querySelector('#ride .topbar');
    var rows=[].slice.call(document.querySelectorAll('#woList .wl-row')).map(function(r){return {cls:r.className,w:+r.dataset.w||0,w0:+r.dataset.w0||0,w1:+r.dataset.w1||0,pct:+r.dataset.pct||0,pct0:+r.dataset.pct0||0,pct1:+r.dataset.pct1||0,len:+r.dataset.len||0,dur:+r.dataset.dur||0,txt:r.textContent,op:+getComputedStyle(r).opacity}});
    var body=document.getElementById('woListB'),act=document.querySelector('#woList .wl-row.act'),actVis=false;
    if(act&&body){var ar=act.getBoundingClientRect(),br=body.getBoundingClientRect();actVis=ar.top>=br.top-1&&ar.bottom<=br.bottom+1&&ar.height>4}
    var toast=document.getElementById('toast'),toastHit=false;
    if(act&&toast&&toast.classList.contains('show')){var tr=toast.getBoundingClientRect(),cr=act.getBoundingClientRect();toastHit=tr.left<cr.right-1&&cr.left<tr.right-1&&tr.top<cr.bottom-1&&cr.top<tr.bottom-1}
    var ghost=[].slice.call(document.querySelectorAll('#hBots .b')).find(function(r){return /Ghost/.test(r.textContent)});
    var ghostCut=false;if(ghost){var gn=ghost.children[1];ghostCut=gn&&gn.scrollWidth>gn.clientWidth+1}
    var pix=0,mark=0;
    if(pc&&pc.width>2){var x=pc.getContext('2d'),d=x.getImageData(0,0,pc.width,pc.height).data;for(var i=0;i<d.length;i+=16){if(d[i]+d[i+1]+d[i+2]>80)pix++}var px=+pc.dataset.pos||0;if(px>0&&px<pc.width){var col=x.getImageData(Math.max(0,Math.min(pc.width-1,px)),Math.floor(pc.height/2),1,1).data;mark=col[0]+col[1]+col[2]}}
    var lr=list?list.getBoundingClientRect():null,tr=tb?tb.getBoundingClientRect():null,chip=document.getElementById('woListChip'),cr=chip&&vis(chip)?chip.getBoundingClientRect():null,pr=pc?pc.getBoundingClientRect():null;
    return {bots:vis(hb),botRows:hb?hb.querySelectorAll('.b').length:0,botTxt:hb?hb.textContent:'',botW:hb?hb.getBoundingClientRect().width:0,list:vis(list),listBox:lr?{l:lr.left,t:lr.top,w:lr.width,h:lr.height,b:lr.bottom}:null,chipBox:cr?{l:cr.left,t:cr.top,b:cr.bottom}:null,profBox:pr?{t:pr.top,b:pr.bottom}:null,topB:tr?tr.bottom:0,vw:innerWidth,vh:innerHeight,rows:rows,actVis:actVis,toastHit:toastHit,ghostCut:ghostCut,prof:vis(pc),profH:pc?pc.clientHeight:0,graph:pc&&pc.dataset.graph,pix:pix,mark:mark,pos:pc&&pc.dataset.pos,axis:pc&&pc.dataset.axis,cura:pc&&+pc.dataset.cura,curb:pc&&+pc.dataset.curb,int:R&&R.int,cur:R&&R.wo?R.wo.i:-1};
  })()`;

  await b.size(1280, 720, 1, false);
  await b.ev("VT.S.ftp=200;VT.S.bots=4;SEL.int=1;VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;sim.power=180;sim.cad=88;for(var k=0;k<40;k++)rideStep(.1);R.wo.i=2;R.wo.t=10;updHUD();true");
  await sleep(400);
  const a = await b.ev(snap);
  ok(a.bots && a.botRows >= 5 && /W/.test(a.botTxt) && /W\/kg/.test(a.botTxt), 'Desktop: Fahrerlegende sichtbar mit Watt und W/kg', { rows: a.botRows, txt: a.botTxt.slice(0, 180) });
  ok(a.list && a.rows.length >= 8, 'Desktop: Segmentliste links zeigt alle Workout-Abschnitte', { n: a.rows.length });
  ok(a.rows.every(function(r){return r.w > 0 && r.pct > 0 && r.len > 0 && r.dur > 0 && /km| m/.test(r.txt) && /\d:\d\d/.test(r.txt) && /W/.test(r.txt) && /%/.test(r.txt)}), 'Desktop: jede Zeile hat Länge, Dauer, Zielwatt und % FTP', a.rows[2]);
  ok(a.rows[0] && a.rows[0].w0 !== a.rows[0].w1 && /–/.test(a.rows[0].txt) && /100–140 W/.test(a.rows[0].txt) && /50–70 %/.test(a.rows[0].txt), 'Desktop: Rampe zeigt Watt- und Prozentbereich', a.rows[0]);
  ok(a.axis === 's' && a.pos >= a.cura - 2 && a.pos <= a.curb + 2, 'Desktop: Positionsmarker liegt im aktuellen Segment', { pos: a.pos, a: a.cura, b: a.curb, axis: a.axis });
  ok(a.listBox && a.listBox.l < 40 && a.profBox && a.listBox.b <= a.profBox.t + 2 && a.listBox.t > a.vh * 0.35, 'Desktop: Segmentliste sitzt unten links über dem Höhenprofil', { box: a.listBox, prof: a.profBox });
  ok(a.rows.some(function(r){return /\bact\b/.test(r.cls)}) && a.rows.some(function(r){return /\bdone\b/.test(r.cls) && r.op < 0.8}) && a.rows.some(function(r){return /\btodo\b/.test(r.cls)}), 'Desktop: aktuell hervorgehoben, erledigt gedimmt, kommend sichtbar', a.rows.map(function(r){return r.cls}));
  ok(a.rows.some(function(r){return /\bact\b/.test(r.cls) && /noch/.test(r.txt)}), 'Desktop: Rest des aktuellen Segments in der Liste', a.rows.filter(function(r){return /\bact\b/.test(r.cls)})[0]);
  ok(a.prof && a.graph === 'elev' && a.profH >= 52 && a.pix > 20 && a.mark > 200, 'Desktop: Höhenprofil mit Position, höher als 0.17.2', { h: a.profH, pix: a.pix, mark: a.mark, pos: a.pos });
  const w100 = a.rows.map(function(r){return r.w});

  await b.ev("VT.adjEffort(-20);true"); await sleep(250);
  const b80 = await b.ev(snap);
  let scaled = b80.rows.length === w100.length && w100.length > 0;
  for (let i = 0; i < w100.length; i++) { if (w100[i] > 0 && Math.abs(b80.rows[i].w / w100[i] - 0.8) > 0.04) scaled = false; }
  ok(Math.abs(b80.int - 0.8) < 0.001 && scaled, 'Anstrengung 80 % skaliert die Zielwatt der Segmentliste', { w100: w100, w80: b80.rows.map(function(r){return r.w}) });
  ok(b80.rows[0] && /80–112 W/.test(b80.rows[0].txt) && /40–56 %/.test(b80.rows[0].txt), 'Anstrengung 80 % skaliert den Rampenbereich', b80.rows[0]);

  await b.ev("VT.S.ftp=200;SEL.int=1;R.int=1;R.wo.i=12;R.wo.t=8;R.ghost={d:[0,10,20],avgP:150,spd:8};updHUD();true"); await sleep(250);
  const d13 = await b.ev(snap);
  ok(d13.cur === 12 && d13.actVis, 'Desktop: Segment 13 ist in der Liste vollständig sichtbar', { cur: d13.cur, actVis: d13.actVis });
  ok(d13.pos >= d13.cura - 2 && d13.pos <= d13.curb + 2, 'Desktop: Marker bleibt nach Segmentsprung im aktuellen Block', { pos: d13.pos, a: d13.cura, b: d13.curb });

  await b.ev("VT.endRide(false);VT.startRide({mode:'free',route:'coast'});R.cd=0;R.s=4200;R.dist=4200;updHUD();true"); await sleep(300);
  const fr = await b.ev(snap);
  ok(fr.list && fr.rows.length >= 2 && fr.rows.every(function(r){return r.len > 0 && r.dur > 0 && /km| m/.test(r.txt) && /\d:\d\d/.test(r.txt) && /W/.test(r.txt) && /%/.test(r.txt)}), 'Freie Fahrt: Segmentliste zeigt Länge, Dauer, Zielwatt und % FTP', fr.rows[0]);
  ok(fr.prof && fr.graph === 'elev' && fr.pix > 20, 'Freie Fahrt: Höhenprofil sichtbar', { pix: fr.pix, h: fr.profH });

  await b.ev("VT.endRide(false);VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;sim.power=180;sim.cad=88;for(var k=0;k<30;k++)rideStep(.1);R.wo.i=12;R.wo.t=8;R.ghost={d:[0,10,20],avgP:150,spd:8};updHUD();true"); await sleep(250);
  await b.size(390, 844, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(250);
  const p = await b.ev(snap);
  ok(p.bots && p.list && p.rows.length >= 2 && p.profH >= 28, 'Handy hoch: Legende, Segmentliste und höheres Profil', { bots: p.bots, list: p.list, n: p.rows.length, h: p.profH });
  ok(p.listBox && p.listBox.l < 24 && p.profBox && p.listBox.b <= p.profBox.t + 4 && p.listBox.h < p.vh * 0.42 && p.listBox.t > p.topB, 'Handy hoch: Segmentliste kompakt unten links über dem Profil', { box: p.listBox, prof: p.profBox, topB: p.topB, vh: p.vh });
  ok(!p.chipBox || (p.chipBox.b <= (p.profBox ? p.profBox.t + 8 : p.vh) && p.chipBox.t > p.topB), 'Handy hoch: Segment-Chip liegt unten links über dem Profil', { chip: p.chipBox, prof: p.profBox });
  ok(p.rows.every(function(r){return r.len > 0 && r.dur > 0 && /W/.test(r.txt) && /%/.test(r.txt)}), 'Handy hoch: jede Segmentzeile hat Länge, Dauer und Intensität', p.rows[0]);
  ok(p.cur === 12 && p.actVis, 'Handy hoch: Segment 13 ist vollständig sichtbar', { cur: p.cur, actVis: p.actVis });
  await b.ev("VT.adjEffort(-20);true"); await sleep(200);
  const pt = await b.ev(snap);
  ok(!pt.toastHit, 'Handy hoch: Anstrengungs-Toast verdeckt die aktuelle Zeile nicht', { toastHit: pt.toastHit, actVis: pt.actVis });

  await b.size(844, 390, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(250);
  const l = await b.ev(snap);
  ok(l.bots && l.list && l.rows.length >= 2 && l.profH >= 36, 'Handy quer: Legende, Segmentliste und höheres Profil', { bots: l.bots, list: l.list, n: l.rows.length, h: l.profH });
  ok(l.listBox && l.listBox.l < 24 && l.profBox && l.listBox.b <= l.profBox.t + 8 && l.listBox.t > l.topB - 4 && l.rows.every(function(r){return r.len > 0 && r.dur > 0}), 'Handy quer: Segmentliste unten links mit Länge und Dauer', { box: l.listBox, prof: l.profBox, topB: l.topB, row: l.rows[0] });
  ok(l.cur === 12 && l.actVis, 'Handy quer: Segment 13 ist vollständig sichtbar', { cur: l.cur, actVis: l.actVis });
  ok(l.botW >= 200 && !l.ghostCut && /Ghost/.test(l.botTxt), 'Handy quer: Fahrerliste etwa 206 px, Ghost nicht abgeschnitten', { w: l.botW, cut: l.ghostCut, txt: l.botTxt.slice(0, 160) });

  const errs = b.errors.filter(e => !/favicon|NetworkError|nicht erreichbar/.test(e));
  ok(errs.length === 0, 'keine JS-Fehler', errs);
  b.close(); web.close();
  console.log(fails ? 'FEHLER: ' + fails + '/' + n : 'ALLE OK ' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
