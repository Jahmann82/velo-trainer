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
    ok(!/var fx=\.24\*k/.test(src), '2D: kein seitlich versetztes Vorderrad mehr');
    ok(/var ROCK163=0;/.test(src), 'Fahrer pendelt nicht (v0.16.3 bleibt)');
  }
  const b = await launch(9425);
  await b.size(412, 891, 1, true);
  const u = 'http://localhost:8765/' + PAGE + '?wiz=0';
  await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
  // 2) Kurven: seitliche Strassenlage in 40 m darf an Segmentgrenzen nicht springen
  const cj = JSON.parse(await b.ev(String.raw`(function(){VT.startRide({mode:'free',route:'coast'});R.cd=0;pause(true);var r=R.route,best=0,bi=0;
    for(var i=0;i<r.n-40;i++){var s=0;for(var j=0;j<12;j++)s+=Math.abs(r.cv[i+j]);if(s>best){best=s;bi=i}}
    var d0=bi*SEG,xs=[];for(var q=0;q<120;q++){R.dist=d0+q*.25;R.s=mod(R.dist,r.len);render();xs.push(RD165.x40)}
    var dd=[];for(var q=2;q<xs.length;q++)dd.push(Math.abs(xs[q]-2*xs[q-1]+xs[q-2]));var so=dd.slice().sort(function(a,b){return a-b});
    return JSON.stringify({cv:best,med:so[so.length>>1],max:so[so.length-1],ratio:so[so.length-1]/(so[so.length>>1]||1e-9)})})()`));
  console.log('Kurve', JSON.stringify(cj));
  ok(cj.cv > 0.01 && cj.max < 0.25, '2D: Kurve läuft ohne seitlichen Sprung an Segmentgrenzen (grösster Knick ' + (cj.max||0).toFixed(3) + ' m, Median ' + (cj.med||0).toFixed(3) + ' m)');
  await b.ev("endRide(false);true"); await sleep(400);
  // 3) Demo-Ende ohne Speicherfrage bleibt
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(2500);
  const dm = await b.ev("(function(){pause(true);var q=document.getElementById('demoQuit');var vis=q&&getComputedStyle(q).display!=='none';var es=document.querySelector('#pause [data-act=endsave]');return JSON.stringify({vis:vis,save:es?getComputedStyle(es).display:'none'})})()");
  console.log('Demo', dm); const dmo = JSON.parse(dm);
  ok(dmo.vis && dmo.save === 'none', 'Demo-Pause: nur «Demo beenden», keine Speicherfrage');
  ok(b.errors.length === 0, 'keine JS-Fehler ' + b.errors.slice(0, 2).join(' | '));
  b.close(); console.log(fails ? 'FAILS ' + fails : 'ALL PASS'); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
