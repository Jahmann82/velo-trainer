// v0.16.5: Räder in einer Linie (2D+3D), Kurven ohne Sprung, runder, Demo ohne Speicherfrage bleibt
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
const PAGE = process.env.PAGE || 'index.html';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  if (PAGE === 'index.html') {
    ok(/VERSION='v0\.16\.\d+'/.test(src), 'Version v0.16.5');
    ok(/VERSION = '0\.16\.\d+'/.test(fs.readFileSync(__dirname + '/../sw.js', 'utf8')), 'sw.js 0.16.5');
    ok(/v0\.16\.\d+<\/b>/.test(src), 'Startseite zeigt v0.16.5');
    ok(/var CAMSIDE163=0;/.test(src), '3D: Kamera mittig hinter dem Fahrer (kein seitlicher Versatz)');
    ok(!/data-tc=\"v3d\"/.test(src), '2D/3D-Schalter entfernt');
    ok(/var ROCK163=0;/.test(src), 'Fahrer pendelt nicht (v0.16.3 bleibt)');
  }
  const b = await launch(9425);
  await b.size(412, 891, 1, true);
  const u = 'http://localhost:8765/' + PAGE + '?wiz=0';
  await b.nav(u + '&_=' + Date.now()); await b.ev("localStorage.clear();true"); await b.nav(u + '&_=' + Date.now()); await sleep(800);
  b.errors.length = 0;
  // 2) Kurven: Strecken-Krümmung bleibt stetig (ohne 2D-Projektion)
  const cj = JSON.parse(await b.ev(String.raw`(function(){VT.startRide({mode:'free',route:'coast'});R.cd=0;pause(true);var r=R.route,best=0,bi=0;
    for(var i=0;i<r.n-40;i++){var s=0;for(var j=0;j<12;j++)s+=Math.abs(r.cv[i+j]);if(s>best){best=s;bi=i}}
    var dd=[];for(var q=2;q<40;q++){var i=bi+q;dd.push(Math.abs(r.cv[i]-2*r.cv[i-1]+r.cv[i-2]))}
    var so=dd.slice().sort(function(a,b){return a-b});
    return JSON.stringify({cv:best,med:so[so.length>>1],max:so[so.length-1]})})()`));
  console.log('Kurve', JSON.stringify(cj));
  ok(cj.cv > 0.01 && cj.max < 0.5, 'Kurve: Streckenkrümmung ohne harte Sprünge (max Δ² ' + (cj.max||0).toFixed(3) + ')');
  await b.ev("endRide(false);true"); await sleep(400);
  // 3) Demo-Ende ohne Speicherfrage bleibt
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(2500);
  const dm = await b.ev("(function(){pause(true);var q=document.getElementById('demoQuit');var vis=q&&getComputedStyle(q).display!=='none';var es=document.querySelector('#pause [data-act=endsave]');return JSON.stringify({vis:vis,save:es?getComputedStyle(es).display:'none'})})()");
  console.log('Demo', dm); const dmo = JSON.parse(dm);
  ok(dmo.vis && dmo.save === 'none', 'Demo-Pause: nur «Demo beenden», keine Speicherfrage');
  ok(b.errors.length === 0, 'keine JS-Fehler ' + b.errors.slice(0, 2).join(' | '));
  b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
