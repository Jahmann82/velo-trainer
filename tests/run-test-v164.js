// v0.16.4: 2D zwei Räder klar sichtbar, Fahrer und Velo bleiben eine zusammenhängende Figur
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
(async () => {
  const src = fs.readFileSync(__dirname + '/../index.html', 'utf8');
  ok(/VERSION='v0\.16\.[4-9]'/.test(src), 'Version ab v0.16.4');
  ok(/VERSION = '0\.16\.[4-9]'/.test(fs.readFileSync(__dirname + '/../sw.js', 'utf8')), 'sw.js 0.16.4');
  ok(/v0\.16\.[4-9]<\/b>/.test(src), 'Startseite zeigt ab v0.16.4');
  ok(/sg\*\.1\*k,py\);/.test(src) && /x\.ellipse\(0,hipY,\.19\*k,\.12\*k/.test(src), '2D: Beine enden auf den Pedalen, Sattel unter den Hüften (Geometrie wie v0.16.3)');
  const b = await launch(9416);
  await b.size(412, 891, 1, true);
  const u = 'http://localhost:8765/index.html?wiz=0';
  await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(7000);
  // Pixel prüfen: direktes Rendern in eine Kopie des Canvas, Fahrer in der Bildmitte
  const res = JSON.parse(await b.ev(`(function(){
    pause(true);
    var out=[];
    [0,0.8,1.57,2.4,3.14,4.0].forEach(function(p){ R.ph=p; render();
      var c=cv, W=c.width, H=c.height, d=c.getContext('2d').getImageData(0,0,W,H).data;
      var dpr=W/412;
      // Fahrer steht etwa in der Bildmitte; Bereich um das Velo
      var x0=Math.round(150*dpr), x1=Math.round(270*dpr), y0=Math.round(440*dpr), y1=Math.round(560*dpr);
      var light=0, blue=0, cx=0;
      for(var y=y0;y<y1;y++)for(var x=x0;x<x1;x++){var i=(y*W+x)*4,r=d[i],g=d[i+1],bb=d[i+2];
        if(r>140&&g>140&&bb>140&&Math.abs(r-g)<25&&Math.abs(g-bb)<25){light++;cx+=x;}
        if(bb>r+50&&bb>120&&g>r+20){blue++;}}
      out.push({p:p,light:light,blue:blue});
    });
    return JSON.stringify(out);
  })()`));
  console.log(JSON.stringify(res));
  ok(res.every(r => r.light >= 40), '2D: helles Vorderrad (Felge) in allen Kurbelstellungen sichtbar ' + res.map(r => r.light).join(','));
  // v0.16.5: blauer Querrahmen zum versetzten Vorderrad bewusst entfernt (Räder jetzt in einer Linie, geprüft in run-test-v165.js)
  await b.ev("document.getElementById('toast').classList.remove('show');document.getElementById('pause').classList.remove('show');R.ph=1.2;render();true"); await sleep(500);
  await b.shot('/workspace/velo-trainer/tests/shots/v164-raeder-2d-412x891.png');
  b.close();
  console.log(fails ? 'FAILS ' + fails : 'ALL PASS');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
