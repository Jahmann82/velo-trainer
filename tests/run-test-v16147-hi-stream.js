// v0.16.147: Streaming für see/coast/alp. Kamera vorspulen: ≥ 2 km Landschaft voraus, kein Objekt erscheint innerhalb 300 m neu.
const fs = require('fs'), path = require('path'), http = require('http');
const { launch, sleep, START } = require('./lib-cdp');
const REPO = path.resolve(__dirname, '..');
let fails = 0, n = 0;
const ok = (c, m, d) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 700))); };

/* Sichtbare Objekte dieses Bildes aus den tatsächlich gezeichneten Stücken bestimmen */
const snap = function () {
  var cam = G.cam, now = G.last, out = {};
  Object.keys(G.chunks).forEach(function (k) {
    var ch = G.chunks[k], H = ch.buf.hi;
    if (!H || H.vis !== now || !(H.fade > 0)) return;
    var I = H.imp && H.imp.attributes.iA.data.array;
    H.props.forEach(function (p, j) {
      var x = ch.o[0] + p.x, z = ch.o[2] + p.z, d = Math.hypot(x - cam[0], z - cam[2]), vis;
      if (p.ii != null) {
        var lim = I[p.ii * 12 + 10], w = HIS_CLS[p.cls][4], g = H.veg;
        vis = d < lim && !!(g && g.sent === now) ? Math.min(1, (lim - d) / (lim * w)) : 0;
      } else if (p.h1 != null) {
        vis = H.hsent === now && H.hlod && d < HIS_H[5] ? 1 : 0;
      } else vis = H.drawn === now ? 1 : 0;
      if (vis > 0) out[H.uid + ':' + j] = [d, p.t];
    });
  });
  return out;
};

const ahead = function () {
  var r = R.route, s = mod(R.dist, r.len), nC = Math.ceil(r.n / CH), miss = [], far = 0, terr = 0, objs = 0;
  for (var m = 0; m <= 2000; m += HISTREAM.cl) {
    var c = Math.floor(mod(s + m, r.len) / (CH * SEG)) % nC, ch = G.chunks[c], H = ch && ch.buf.hi;
    if (!H || H.terrN <= 0) { miss.push(m); continue; }
    terr++; objs += H.props.length;
    if (m >= 1600 && H.drawn === G.last) far++;
  }
  return { miss: miss, terr: terr, objs: objs, far: far, ready: hiStreamReady(r) };
};

const drive = function (steps, step, snapSrc, aheadSrc) {
  var snapF = new Function('return ' + snapSrc)(), aheadF = new Function('return ' + aheadSrc)();
  R.paused = true; render();
  var prev = snapF(), res = { pops: [], bad: [], minReady: 1e9, maxAheadObj: 0, checked: 0, lod: [0, 0, 0], spent: 0, built0: HISTREAM.built };
  for (var i = 0; i < steps; i++) {
    R.dist += step; R.s = R.prevS = mod(R.dist, R.route.len); G.cam = null;
    render();
    res.spent = Math.max(res.spent, HISTREAM.spent);
    var cur = snapF(), a = aheadF();
    res.minReady = Math.min(res.minReady, a.ready);
    if (a.miss.length || !a.far || a.objs < 200) { if (res.bad.length < 3) res.bad.push({ d: R.dist, a: a }); }
    Object.keys(cur).forEach(function (k) {
      var o = cur[k];
      if (o[1] === 'tree' || o[1] === 'pine') res.maxAheadObj = Math.max(res.maxAheadObj, o[0]);
      if (o[0] < 300) { res.checked++; if (!prev[k] && res.pops.length < 5) res.pops.push({ t: o[1], d: Math.round(o[0]), at: Math.round(R.dist) }); }
    });
    for (var l = 0; l < 3; l++) res.lod[l] += HISTREAM.stats[l];
    prev = cur;
  }
  res.built = HISTREAM.built - res.built0;
  return res;
};

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json', '.glb': 'model/gltf-binary' }[path.extname(f)] || 'application/octet-stream' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(0, '127.0.0.1', r));
  const b = await launch(9633, { w: 320, h: 200 });
  await b.size(320, 200);
  const U = 'http://127.0.0.1:' + web.address().port + '/index.html?sim=1&auto=1&wiz=0';
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1800);
  await b.ev('S.v3d=1;S.q3d=2;true');

  /* Ladebildschirm beim regulären Start mit Countdown */
  await b.ev("SEL.tod='tag';SEL.wx='klar';VT.startRide({mode:'free',route:'alp'});render();true");
  let loading = null, seen = false;
  for (let i = 0; i < 200; i++) {
    loading = await b.ev('({on:!!HISTREAM.loading,shown:HISTREAM.loadingShown,el:!!document.getElementById("hiLoad"),ready:G.ok?hiStreamReady(R.route):0,mats:!!(HIREAL.mats&&HIREAL.gltfOk)})');
    if (loading.el || loading.on) seen = true;
    if (loading.shown && !loading.on && loading.mats && loading.ready >= 2000) break;
    await sleep(100);
  }
  ok(loading.shown >= 1 && !loading.on && !loading.el, 'Ladebildschirm beim Start gezeigt und wieder entfernt', loading);
  ok(loading.ready >= 2000, 'Startpuffer ≥ 2 km (' + Math.round(loading.ready) + ' m)', loading);
  await b.ev('VT.endRide(false);true');

  const src = await b.ev('(function(){var M=hiStreamMats();return !!(M&&/dith/.test(M.veg.fragmentShader)&&/dith/.test(M.house.fragmentShader))})()');
  ok(src, 'Dither-Überblendung in den Shadern');

  for (const [rt, pos] of [['alp', 5200], ['see', 765], ['coast', 3000]]) {
    await b.ev(START(rt, 'tag', 'klar', pos).replace('VT.S.bots=6', 'VT.S.bots=0'));
    await b.ev('R.paused=true;R.dist=' + pos + ';R.s=R.prevS=' + pos + ';G.cam=null;true');
    await b.ev('render();true');
    for (let i = 0; i < 60; i++) { await sleep(200); if (await b.ev('!!(HISTREAM.mats&&G.key===R.route.id+"|true"&&hiStreamReady(R.route)>=2800)')) break; }
    await b.ev('R.paused=true;R.dist=' + pos + ';R.s=R.prevS=' + pos + ';G.cam=null;render();render();true');
    const res = await b.ev('(' + drive + ')(30,25,' + JSON.stringify(snap.toString()) + ',' + JSON.stringify(ahead.toString()) + ')');
    console.log(rt, JSON.stringify(res));
    ok(!res.bad.length && res.minReady >= 2000, rt + ': Gelände und Objekte ≥ 2 km voraus (min ' + Math.round(res.minReady) + ' m)', res.bad);
    ok(res.maxAheadObj >= 1500, rt + ': Bäume bis weit in die Ferne sichtbar (' + Math.round(res.maxAheadObj) + ' m)', res);
    ok(res.checked > 100 && !res.pops.length, rt + ': kein Objekt erscheint innerhalb 300 m neu', res.pops);
    ok(res.lod.every(v => v > 0), rt + ': LOD-Kette nah/mittel/fern aktiv', res.lod);
    await b.ev('VT.endRide(false);true'); await sleep(150);
  }
  console.log('overlay beobachtet:', seen);
  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
