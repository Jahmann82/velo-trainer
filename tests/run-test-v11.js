// v0.11-Test: WebGL-Kontextverlust und Wiederherstellung, Daten bleiben erhalten
const { launch, sleep, START } = require('./lib-cdp');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 200) : '')); if (!c) fail.push(n); };
(async () => {
  const b = await launch(9377); await b.size(1280, 720);
  const U = 'http://localhost:8765/index.html?sim=1&auto=1';
  await b.nav(U + '&_=' + Date.now()); await b.ev("localStorage.clear();localStorage.setItem('vt.rides',JSON.stringify([{id:'x1',date:new Date().toISOString(),route:'T',t:600,dist:5000}]));true"); await b.nav(U + '&_=' + Date.now()); await sleep(1200);
  await b.ev('VT.S.v3d=1;VT.S.q3d=2;true');
  await b.ev(START('alp', 'tag', 'klar', 5200)); await sleep(2000);
  await b.ev("new Promise(r=>{const t0=performance.now();(function w(){if((VT.G&&VT.G.ok&&VT.G.gl)||performance.now()-t0>10000)r(!!(VT.G&&VT.G.gl));else{try{VT.glInit();VT.render()}catch(e){}requestAnimationFrame(w)}})()})");
  const ext = await b.ev("(()=>{if(!VT.G||!VT.G.gl)return false;VT.G.__ext=VT.G.gl.getExtension('WEBGL_lose_context');if(!VT.G.__ext)return false;VT.G.__ext.loseContext();return true})()");
  ok('WEBGL_lose_context vorhanden', ext);
  await sleep(800);
  const lost = await b.ev('({fail:VT.G.fail,ride:!!R,glHidden:!VT.G.cv||getComputedStyle(VT.G.cv).display===\'none\'})');
  ok('nach Verlust: Fail-Meldung, Fahrt läuft weiter', lost.fail && lost.ride, lost);
  await b.ev('VT.G.__ext.restoreContext();true'); await sleep(1500);
  const rest = await b.ev('({ok:VT.G.ok,fail:VT.G.fail,shown:getComputedStyle(VT.G.cv).display,chunks:Object.keys(VT.G.chunks).length,i11:!!VT.G.i11,err:VT.G.gl.getError()})');
  ok('nach Wiederherstellung: 3D wieder aktiv', rest.ok === true && !rest.fail && rest.shown !== 'none' && rest.chunks > 0 && rest.err === 0, rest);
  await b.ev('VT.endRide(false);true');
  ok('gespeicherte Fahrten bleiben', await b.ev("JSON.parse(localStorage.getItem('vt.rides')).length") === 1);
  ok('keine JS-Fehler', b.errors.length === 0, b.errors);
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  b.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
