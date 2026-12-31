// v0.17.9: Handy dpr≥2 → Canvas mindestens 1.0× devicePixelRatio, MSAA an; Version synchron.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8941;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 400))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html'), ans = rd('src/js/10-ansicht-3d.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.9')), 'Version ≥0.17.9 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(!/phoneHi/.test(ans) && !/cap=phoneHi/.test(ans), 'kein phoneHi-0.8×-Pfad mehr');
  ok(/antialias:S\.q3d!==1/.test(ans) || /antialias:S\.q3d!==1/.test(idx), 'MSAA an wenn Qualität nicht niedrig');
  ok(/Math\.min\(raw,\s*2\)|Math\.min\(window\.devicePixelRatio\|\|1,\s*2\)/.test(ans) && /floor=raw>1\?1/.test(ans), 'Auto: volle dpr≤2, Floor 1.0 bei dpr>1');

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
  const b = await launch(9681, { w: 390, h: 844 });
  await b.nav(U, 1200);
  await b.ev(`(async function(){
    if(navigator.serviceWorker){var regs=await navigator.serviceWorker.getRegistrations();
      for(var i=0;i<regs.length;i++)await regs[i].unregister()}
    if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}
    localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));
    return true})()`);
  await b.size(390, 844, 2, true);
  await b.nav(U + '&_=' + Date.now(), 1800);
  await b.ev("S.v3d=1;S.q3d=0;localStorage.setItem('vt.q3d','0');SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);true");
  await b.ev("VT.startRide({mode:'free',route:'alp'});R.cd=0;R.cdDone=true;R.dist=5200;R.s=5200;R.prevS=5200;R.v=0;G.lvl=0;q3Apply();true");
  await sleep(800);
  for (let i = 0; i < 12; i++) await b.ev('G.lvl=0;q3Apply();VT.render();true');
  const gl = await b.ev(`(function(){
    var c=document.getElementById('gl'),ctx=c&&c.getContext('webgl2');
    var dpr=window.devicePixelRatio||1;
    return {w:c.width,h:c.height,dpr:dpr,scale:+G.scale.toFixed(3),lvl:G.lvl,
      aa:!!(ctx&&ctx.getContextAttributes().antialias),
      cssW:innerWidth,cssH:innerHeight};
  })()`);
  ok(gl.dpr >= 2, 'Emulation dpr ≥ 2', gl);
  ok(gl.aa === true, 'antialias/MSAA aktiv', gl);
  ok(gl.scale >= 1.0, 'scale ≥ 1.0× bei dpr>1', gl);
  ok(gl.w >= Math.floor(gl.cssW * 1.0) && gl.h >= Math.floor(gl.cssH * 1.0), 'Canvas mindestens 1.0× CSS (devicePixelRatio-Backing)', gl);
  ok(gl.w >= Math.floor(gl.cssW * Math.min(gl.dpr, 2) * 0.98), 'Canvas nahe min(dpr,2) Backing', gl);

  // Median renderMs Stufe 0 wie m6 – Schwelle bleibt < 10
  const phone = await b.ev(`new Promise(r=>{let warm=0;function w(){G.lvl=0;q3Apply();VT.render();if(++warm<48)requestAnimationFrame(w);else{const ts=[];function f(){G.lvl=0;q3Apply();const t0=performance.now();VT.render();ts.push(performance.now()-t0);if(ts.length<120)requestAnimationFrame(f);else{const ord=ts.slice().sort((a,b)=>a-b);r({renderMs:+ord[ord.length>>1].toFixed(2),scale:+G.scale.toFixed(2),w:document.getElementById('gl').width,h:document.getElementById('gl').height})}}requestAnimationFrame(f)}}requestAnimationFrame(w)})`);
  ok(phone.renderMs < 10, 'phone3d Stufe 0 renderMs < 10', phone);

  // Adaptive Floor: Stufe 3 darf bei dpr>1 nicht unter 1.0
  const lo = await b.ev('(()=>{G.lvl=3;q3Apply();return {lvl:G.lvl,scale:+G.scale.toFixed(3)}})()');
  ok(lo.scale >= 1.0, 'Auto Stufe 3: scale ≥ 1.0 bei dpr>1', lo);

  await b.close(); web.close();
  console.log(fails ? fails + ' FAIL(s) von ' + n : 'OK ' + n + '/' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
