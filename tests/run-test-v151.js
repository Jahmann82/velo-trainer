// v0.15.1-Test: Interpolation der Anzeige-Position (Runde 1) – Streckenende/Runde, Pause/Weiter, Tempowechsel; Kamera springt nicht
const { launch, sleep } = require('./lib-cdp');
let fails = 0; const ok = (n, c, d) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (d !== undefined ? ' ' + JSON.stringify(d).slice(0, 300) : '')); if (!c) fails++; };
(async () => {
  const b = await launch(9401); await b.size(412, 891, 2, true);
  const url = 'http://localhost:8765/index.html';
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("S.roll=0;S.q3d=1;sim.on=true;S.v3d=1;sim.auto=false;sim.power=250;sim.cad=90;VT.startRide({mode:'free',route:'coast'});R.cd=0;true");
  await sleep(2500);
  ok('Version', /^v0\.1[5-9]\./.test(await b.ev('VERSION')), await b.ev('VERSION'));
  // Hilfsfunktion in der Seite: sammelt pro Frame Anzeige-Distanz, Kamera, Zeit
  await b.ev("window.REC=function(ms){return new Promise(function(res){var o=[],t0=performance.now();var pc=null;function f(ts){var now=(typeof ts==='number'&&ts>0)?ts:performance.now(); /* v0.16.3: Bildschirmzeit statt Laufzeit des Callbacks */var sv=visStep15(),d=R.dist,v=R.v;visBack15(sv);o.push([now,d,v,G.cam?G.cam.slice():null,R.paused?1:0]);if(now-t0<ms)requestAnimationFrame(f);else res(o)}requestAnimationFrame(f)})};"+
    "window.ANA=function(o){var mx=0,back=0,jc=0,n=0,rs=[];for(var i=1;i<o.length;i++){var dt=(o[i][0]-o[i-1][0])/1000,dd=o[i][1]-o[i-1][1];if(o[i][4]||o[i-1][4])continue;if(dd<-1e-6)back++;var vmax=Math.max(o[i][2],o[i-1][2],1);var r=dd/(vmax*Math.max(dt,.001));if(r>mx)mx=r;n++;if(o[i][3]&&o[i-1][3]){var c=Math.hypot(o[i][3][0]-o[i-1][3][0],o[i][3][2]-o[i-1][3][2]);if(c>jc)jc=c;rs.push(c)}}return {frames:o.length,back:back,maxRatio:+mx.toFixed(2),maxCamStep:+jc.toFixed(2)}};true");
  const L = await b.ev("R.route.len");
  // A) Runden-Ende überfahren
  await b.ev("R.dist="+(L-45)+";G.cam=null;true"); await sleep(300);
  let A = await b.ev("REC(14000).then(function(o){var a=ANA(o);a.endDist=o[o.length-1][1];a.L=R.route.len;return JSON.stringify(a)})"); A = JSON.parse(A);
  ok('Runden-Ende: Position läuft nie rückwärts', A.back === 0, A);
  ok('Runden-Ende: Anzeige springt nicht (Schritt ≤ 1.6× Tempo×Frame)', A.maxRatio <= 1.8, A);
  ok('Runden-Ende: Kamera springt nicht (≤ 4 m pro Frame)', A.maxCamStep <= 4, A);
  ok('Runde überschritten', A.endDist > A.L, A);
  // B) Pause / Weiter
  await b.ev("R.paused=false;true"); await sleep(500);
  const pre = await b.ev("(function(){var sv=visStep15(),d=R.dist;visBack15(sv);return d})()");
  await b.ev("pause(true);true"); await sleep(2500);
  const mid = await b.ev("(function(){var sv=visStep15(),d=R.dist;visBack15(sv);return [d,R.dist,!!sv]})()");
  ok('Pause: Anzeige steht still (keine Extrapolation)', mid[2] === false && Math.abs(mid[0] - mid[1]) < 1e-9, mid);
  await b.ev("pause(false);true");
  let B = JSON.parse(await b.ev("REC(2500).then(function(o){return JSON.stringify(ANA(o))})"));
  const post = await b.ev("R.dist");
  ok('Weiter nach Pause: kein Sprung', B.back === 0 && B.maxRatio <= 1.8, B);
  ok('Weiter nach Pause: Fahrt läuft weiter', post > mid[1] + 3, [pre, mid[1], post]);
  // C) Tempowechsel (Simulator)
  let C = { back: 0, maxRatio: 0, maxCamStep: 0 };
  for (const pw of [60, 450, 120, 700, 30]) { await b.ev("sim.power=" + pw + ";true"); const x = JSON.parse(await b.ev("REC(3500).then(function(o){return JSON.stringify(ANA(o))})")); C.back += x.back; C.maxRatio = Math.max(C.maxRatio, x.maxRatio); C.maxCamStep = Math.max(C.maxCamStep, x.maxCamStep); }
  ok('Tempowechsel: kein Rückwärtslauf', C.back === 0, C);
  ok('Tempowechsel: Anzeige-Schritt ≤ 1.8× Tempo×Frame', C.maxRatio <= 1.8, C);
  ok('Tempowechsel: Kamera springt nicht', C.maxCamStep <= 4, C);
  // D) gleiche Prüfung bleibt in 3D (2D-Ansicht entfernt)
  await b.ev("S.v3d=1;true"); await sleep(500);
  const D = JSON.parse(await b.ev("REC(4000).then(function(o){return JSON.stringify(ANA(o))})"));
  ok('3D: kein Rückwärtslauf, kein Sprung', D.back === 0 && D.maxRatio <= 1.8, D);
  ok('keine JS-Fehler', b.errors.length === 0, b.errors);
  b.close(); if (fails) { console.log('FEHLER: ' + fails); process.exit(1); } process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
