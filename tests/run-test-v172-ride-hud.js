// v0.17.2: schlankes Fahrt-HUD (Watt, Kadenz, Tempo, Zeit, Segment), Segmentleiste statt Höhenprofil, Anstrengung skaliert Ziele
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8872;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.17.2')), 'Version ≥0.17.2 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/id="tSeg"/.test(idx) && /id="hSegName"/.test(idx), 'Segment-Kachel im Markup');
  ok(/35-ride-hud\.js/.test(rd('src/index.html')) && /11-ride-hud\.css/.test(rd('src/index.html')), 'HUD-Quellen eingebunden');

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
  const b = await launch(9872, { w: 1280, h: 720 });
  await b.nav(U); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true"); await b.nav(U); await sleep(700);

  const visFn = `(function(){
    var vis=function(el){if(!el)return false;var s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;var r=el.getBoundingClientRect();return r.width>1&&r.height>1};
    var ids=['tPow','tCad','tSpd','tTime','tSeg','tHr','tDist','tGrade','tElev','hBots','mini','hWo','woList','climbHud','hSeg','prof','profTg'];
    var o={};ids.forEach(function(id){o[id]=vis(document.getElementById(id))});
    o.pow=document.getElementById('hPow').textContent;o.cad=document.getElementById('hCad').textContent;o.spd=document.getElementById('hSpd').textContent;o.time=document.getElementById('hTime').textContent;
    o.seg=document.getElementById('hSegName').textContent;o.segSub=document.getElementById('hSegNow').textContent;o.segSubVis=vis(document.getElementById('hSegNow'));o.cadSub=(document.getElementById('hCadSub')||{}).textContent||'';
    var pc=document.getElementById('prof');o.profH=pc?pc.clientHeight:0;o.n=pc?+pc.dataset.n||0:0;o.hs=pc&&pc.dataset.hs?pc.dataset.hs.split(',').map(Number):[];o.ws=pc&&pc.dataset.ws?pc.dataset.ws.split(',').map(Number):[];
    o.tgt=typeof curTarget==='function'?curTarget().p:0;o.int=R&&R.int;o.steps=R&&R.wo&&R.wo.def.steps.length;
    return o;
  })()`;

  await b.size(1280, 720, 1, false);
  await b.ev("VT.S.ftp=200;VT.S.bots=4;SEL.int=1;VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;sim.power=180;sim.cad=88;R.wo.i=2;R.wo.t=10;updHUD();true");
  await sleep(400);
  const a = await b.ev(visFn);
  ok(a.tPow && a.tCad && a.tSpd && a.tTime && a.tSeg, 'Desktop: die fünf HUD-Werte sind sichtbar', a);
  ok(!a.tHr && a.tDist && !a.tGrade && !a.tElev && a.hBots && !a.mini && !a.hWo && !a.climbHud && !a.profTg, 'Desktop: Fahrer und Distanz sichtbar, übrige Zusatzkacheln ausgeblendet', a);
  ok(a.prof && a.profH >= 52, 'Desktop: Höhenprofil ist höher als die schlanke Leiste aus 0.17.2', a.profH);
  ok(a.n === a.steps && a.n >= 8, 'Desktop: Profil markiert die geplanten Workout-Abschnitte', { n: a.n, steps: a.steps });
  ok(/Schwelle|Erholung|Sprint|Einfahren|Ausfahren/.test(a.seg) && /W/.test(a.segSub) && a.segSubVis, 'Desktop: aktuelles Segment mit Zielwatt und Rest', { seg: a.seg, sub: a.segSub });
  ok(/U\/min/.test(a.cadSub), 'Desktop: Kadenz zeigt den Wert in U/min', a.cadSub);
  const tgt100 = a.tgt, hs100 = a.hs.slice(), ws100 = a.ws.slice();

  await b.ev("VT.adjEffort(-20);true"); await sleep(250);
  const b80 = await b.ev(visFn);
  ok(Math.abs(b80.int - 0.8) < 0.001, 'Anstrengung 80 % gesetzt', b80.int);
  ok(tgt100 > 0 && Math.abs(b80.tgt / tgt100 - 0.8) < 0.03, 'Zielwatt skalieren proportional mit der Anstrengung', { tgt100: tgt100, tgt80: b80.tgt });
  let hOk = hs100.length === b80.hs.length && hs100.length > 0, wOk = ws100.length === b80.ws.length && ws100.length > 0;
  for (let i = 0; i < hs100.length; i++) { if (hs100[i] > 0.05 && Math.abs(b80.hs[i] / hs100[i] - 0.8) > 0.08) hOk = false; }
  for (let i = 0; i < ws100.length; i++) { if (ws100[i] > 0 && Math.abs(b80.ws[i] / ws100[i] - 0.8) > 0.04) wOk = false; }
  ok(hOk, 'Balkenhöhen skalieren proportional mit der Anstrengung', { hs100: hs100, hs80: b80.hs });
  ok(wOk, 'Segment-Watt der Leiste skalieren proportional', { ws100: ws100, ws80: b80.ws });

  await b.size(390, 844, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(200);
  const p = await b.ev(visFn);
  ok(p.tPow && p.tCad && p.tSpd && p.tTime && p.tSeg && p.tDist && !p.tHr && p.hBots && !p.mini, 'Handy hoch: HUD-Werte, Distanz und Fahrerliste', p);
  ok(p.segSubVis && /W/.test(p.segSub), 'Handy hoch: Segment zeigt Zielwatt und Rest', { sub: p.segSub, vis: p.segSubVis });
  ok(p.profH >= 28 && p.n === p.steps, 'Handy hoch: höheres Höhenprofil', p);

  await b.size(844, 390, 2, true);
  await sleep(250); await b.ev("updHUD();true"); await sleep(200);
  const l = await b.ev(visFn);
  ok(l.tPow && l.tCad && l.tSpd && l.tTime && l.tSeg && l.tDist && !l.tHr && !l.mini, 'Handy quer: HUD-Werte und Distanz', l);
  ok(l.profH >= 36 && l.n === l.steps, 'Handy quer: höheres Höhenprofil', l);

  await b.size(1280, 720, 1, false);
  await b.ev("VT.endRide(false);SEL.mode='erg';SEL.wo.erg='short';SEL.int=1;show('setup');true"); await sleep(400);
  const prev = await b.ev("(function(){var cv=document.getElementById('woPrevCv');return {n:cv?+cv.dataset.n||0:0,hs:cv&&cv.dataset.hs?cv.dataset.hs.split(',').map(Number):[],ws:cv&&cv.dataset.ws?cv.dataset.ws.split(',').map(Number):[],wp:(document.getElementById('wpW')||{}).textContent||'',int:(document.getElementById('woPrevIntV')||{}).textContent||''}})()");
  ok(prev.n >= 8 && /100/.test(prev.int), 'Vorschau zeigt Segmente und 100 % Anstrengung', prev);
  await b.ev("document.querySelector('#woPrevInt [data-preint=\"-10\"]').click();document.querySelector('#woPrevInt [data-preint=\"-10\"]').click();true"); await sleep(250);
  const prev80 = await b.ev("(function(){var cv=document.getElementById('woPrevCv');return {n:cv?+cv.dataset.n||0:0,hs:cv&&cv.dataset.hs?cv.dataset.hs.split(',').map(Number):[],ws:cv&&cv.dataset.ws?cv.dataset.ws.split(',').map(Number):[],wp:(document.getElementById('wpW')||{}).textContent||'',int:(document.getElementById('woPrevIntV')||{}).textContent||'',sel:SEL.int}})()");
  ok(Math.abs(prev80.sel - 0.8) < 0.001 && /80/.test(prev80.int), 'Vorschau: Anstrengung auf 80 %', prev80);
  let ph = prev.hs.length === prev80.hs.length && prev.hs.length > 0, pw = prev.ws.length === prev80.ws.length;
  for (let i = 0; i < prev.hs.length; i++) { if (prev.hs[i] > 0.05 && Math.abs(prev80.hs[i] / prev.hs[i] - 0.8) > 0.08) ph = false; }
  for (let i = 0; i < prev.ws.length; i++) { if (prev.ws[i] > 0 && Math.abs(prev80.ws[i] / prev.ws[i] - 0.8) > 0.04) pw = false; }
  ok(ph && pw, 'Vorschau: Zielwatt und Balkenhöhen skalieren proportional', { prev: prev, prev80: prev80 });

  await b.ev("VT.startRide({mode:'free',route:'coast'});R.cd=0;R.s=4200;R.dist=4200;updHUD();true"); await sleep(300);
  const fr = await b.ev(visFn);
  ok(fr.n >= 2 && fr.profH >= 52, 'Freie Fahrt: Höhenprofil zeigt geplante Streckenabschnitte', fr);
  const elev = await b.ev("(function(){var pc=document.getElementById('prof');pc.dataset.n='0';document.dispatchEvent(new CustomEvent('vt-elev-ready',{detail:{id:R.route.id}}));return {n:+pc.dataset.n||0,h:pc.clientHeight,graph:pc.dataset.graph}})()");
  ok(elev.n >= 2 && elev.h >= 52 && elev.graph === 'elev', 'vt-elev-ready zeichnet Höhenprofil und Segmente neu', elev);
  ok(/vt-elev-ready/.test(rd('src/js/35-ride-hud.js')), 'Segmentleiste hört auf vt-elev-ready');

  const errs = b.errors.filter(e => !/favicon|NetworkError|nicht erreichbar/.test(e));
  ok(errs.length === 0, 'keine JS-Fehler', errs);
  b.close(); web.close();
  console.log(fails ? 'FEHLER: ' + fails + '/' + n : 'ALLE OK ' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
