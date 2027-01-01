// v0.17.15: Fassadendetail am LOD-Übergang darf nicht springen.
// Handy-Hochformat, Rüetschberg: zählt Detailpixel der mittleren Fassaden
// über aufeinanderfolgende Meter um 100 m und um 390 m.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8965;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 900))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), src = rd('src/js/34-gfx-geo.js'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.17.15')), 'Version ≥0.17.15 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/houseDet\)geoProp\(b\.houseDet,M,GEO\.prop\.lod,f,geoLod\(\)\)/.test(src) && /houseDet\)geoProp\(b\.houseDet,M,GEO\.prop\.lod,f,geoLod\(\)\)/.test(idx), 'Fassadendetail folgt dem weichen LOD, nicht dem 170-m-Blockschnitt');
  ok(!/houseDet&&e\[0\]<geoLod\(\)\[0\]/.test(src) && !/houseDet&&e\[0\]<geoLod\(\)\[0\]/.test(idx), 'kein harter Detail-Cutoff am Blockabstand');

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
  const b = await launch(9695, { w: 390, h: 844 });
  await b.size(390, 844, 1, true);
  await b.nav(U, 1200);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.nav(U + '&_=' + Date.now(), 1500);
  let booted = false;
  for (let i = 0; i < 80; i++) {
    booted = !!(await b.ev("typeof ROUTES!=='undefined'&&!!ROUTES.ch_ruetschberg&&typeof geoDrawWorld==='function'"));
    if (booted) break;
    await sleep(150);
  }
  ok(booted, 'Rüetschberg geladen');

  await b.ev("S.v3d=1;S.q3d=2;S.cam3d=0;SEL.tod='tag';SEL.wx='klar';sim.auto=0;VT.S.bots=0;VT.startRide({mode:'free',route:'ch_ruetschberg'});R.cd=0;pause(true);true");
  let glReady = false;
  for (let i = 0; i < 100; i++) {
    glReady = !!(await b.ev("!!(G&&G.ok&&G.gl)"));
    if (glReady) break;
    await sleep(150);
  }
  ok(glReady, 'WebGL bereit');
  ok(await b.ev('portraitPhone()'), 'Handy-Hochformat, gleiche Kamera wie die Sichtprüfung');

  const settle = async (dist, budget) => {
    let st = null;
    for (let i = 0; i < budget; i++) {
      st = await b.ev(`(function(){
        pause(true);R.v=0;R.dist=${dist};R.s=${dist};R.prevS=${dist};
        if(GEO.W){geoPlan(GEO.W,true);for(var k=0;k<24&&GEO.W.jobs.length;k++)geoWork(12)}
        G.cam=null;
        if(G&&G.ok)render3d();
        var p=document.getElementById('pause');if(p)p.classList.remove('show');
        if(!GEO.W||!GEO.W.ready||!G||!G.cam)return null;
        var now=performance.now()/1000,fade=true;
        GEO.W.blocks.forEach(function(bl){if(bl.born>0&&now-bl.born<1.35)fade=false});
        return {ahead:geoAheadM(),jobs:GEO.W.jobs.length,fade:fade,cam:G.cam.slice()};
      })()`);
      if (st && st.ahead > 400 && st.jobs === 0 && st.fade) return st;
      await sleep(20);
    }
    return st;
  };

  // Detailpixel der Fassade: grüne Läden in der Bildmitte, rote Läden am rechten Haus.
  // Der harte 170-m-Schnitt ändert diese Zahl zwischen zwei Metern um mehrere hundert Pixel.
  const sample = async (dist) => b.ev(`(function(){
    R.v=0;R.dist=${dist};R.s=${dist};R.prevS=${dist};G.cam=null;render3d();
    var gl=G.gl,cv=G.cv,W=cv.width,H=cv.height,buf=new Uint8Array(W*H*4);
    gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,buf);
    function band(x0,x1,y0,y1){
      var green=0,red=0,sum=0,cnt=0;
      for(var y=y0;y<y1;y++)for(var x=x0;x<x1;x++){
        var i=((H-1-y)*W+x)*4,r=buf[i],g=buf[i+1],bl=buf[i+2];
        sum+=r+g+bl;cnt++;
        if(g>70&&g>r+18&&g>bl+8&&r<160)green++;
        if(r>90&&r>g+25&&r>bl+25&&g<150)red++;
      }
      return {green:green,red:red,mean:cnt?+(sum/(cnt*3)).toFixed(2):0};
    }
    return {dist:R.dist,w:W,h:H,
      mid:band(Math.round(W*0.22),Math.round(W*0.78),Math.round(H*0.32),Math.round(H*0.50)),
      right:band(Math.round(W*0.68),W,Math.round(H*0.28),Math.round(H*0.55))};
  })()`);

  const windows = [
    { name: 'Dorf 100 m', from: 96, to: 108, key: 'mid', field: 'green', jump: 250, minAt: { dist: 100, min: 1800 } },
    // Am rechten Haus kommen die roten Läden ins Bild, die Zahl steigt. Ein Cutoff würde sie schlagartig löschen.
    { name: 'Dorf 390 m', from: 390, to: 400, key: 'right', field: 'red', drop: 180, minAt: { dist: 400, min: 400 } }
  ];

  for (const win of windows) {
    const warm = await settle(win.from, 160);
    ok(warm && warm.ahead > 400 && warm.jobs === 0, win.name + ': Geo-Blöcke bereit', warm && { ahead: warm.ahead, jobs: warm.jobs });
    let prev = null, worst = null;
    const jumps = [];
    const series = [];
    for (let dist = win.from; dist <= win.to; dist++) {
      const st = await settle(dist, 40);
      ok(st && st.cam, win.name + ' @' + dist + ' m: Kamera steht', st && { ahead: st.ahead, jobs: st.jobs });
      const cur = await sample(dist);
      const val = cur[win.key][win.field];
      series.push({ dist, val, mean: cur[win.key].mean });
      if (win.minAt && dist === win.minAt.dist) {
        ok(val >= win.minAt.min, win.name + ': Detailpixel bei ' + win.minAt.dist + ' m schon sichtbar', { val, min: win.minAt.min });
      }
      if (prev) {
        const d = Math.abs(val - prev.val);
        if (!worst || d > worst.d) worst = { d, from: prev.dist, to: dist, a: prev.val, b: val };
        if (win.jump && d > win.jump) jumps.push({ d, from: prev.dist, to: dist, a: prev.val, b: val });
        if (win.drop && prev.val - val > win.drop) jumps.push({ drop: prev.val - val, from: prev.dist, to: dist, a: prev.val, b: val });
      }
      prev = { dist, val };
    }
    ok(series.length === win.to - win.from + 1, win.name + ': Fassade über die Meter gelesen', { n: series.length });
    ok(jumps.length === 0, win.name + ': kein Sprung der Fassadenpixel' + (win.jump ? ' (Δ ≤ ' + win.jump + ')' : ' (Abfall ≤ ' + win.drop + ')'), { worst, jumps: jumps.slice(0, 6), series });
    console.log(win.name, 'worst', JSON.stringify(worst));
  }

  await b.ev('VT.endRide(false);true');
  web.close();
  await b.close();
  console.log(fails ? ('FEHLER ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
