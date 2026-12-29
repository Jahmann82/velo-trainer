// v0.16.136: Hi-Gfx-Modelle stehen auf dem Gelände. Abstand Fuss (BBox-Min) zu Gelände > 0.2 m = FAIL.
const fs = require('fs'), path = require('path'), http = require('http');
const { launch, sleep } = require('./lib-cdp');
const REPO = path.resolve(__dirname, '..');
let fails = 0, n = 0;
const ok = (c, m, d) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 600))); };

const probe = function (id) {
  var r = ROUTES[id], kinds = {}, worst = 0, bad = [], total = 0, guardsOff = 0, minSink = 1, maxSink = 0;
  var nC = Math.ceil(r.n / CH);
  for (var c = 0; c < nC; c += 7) {
    var ch = buildChunk(r, c), buf = ch.buf, H = buf.hi;
    var A = buf.geo.attributes.aP.data.array;
    /* Eigene Rasterung der Geländedreiecke, unabhängig vom Platzierungscode */
    var grid = {}, cs = 16, tris = [];
    for (var t = 0; t < H.terrN; t += 3) {
      var o = t * 7, xs = [A[o], A[o + 7], A[o + 14]], zs = [A[o + 2], A[o + 9], A[o + 16]];
      tris.push(o);
      for (var gx = Math.floor(Math.min.apply(0, xs) / cs); gx <= Math.floor(Math.max.apply(0, xs) / cs); gx++)
        for (var gz = Math.floor(Math.min.apply(0, zs) / cs); gz <= Math.floor(Math.max.apply(0, zs) / cs); gz++) (grid[gx + ',' + gz] = grid[gx + ',' + gz] || []).push(o);
    }
    var ground = function (x, z) {
      var hit = [], L = grid[Math.floor(x / cs) + ',' + Math.floor(z / cs)] || [];
      for (var q = 0; q < L.length; q++) {
        var a = L[q], x0 = A[a], y0 = A[a + 1], z0 = A[a + 2], x1 = A[a + 7] - x0, z1 = A[a + 9] - z0, x2 = A[a + 14] - x0, z2 = A[a + 16] - z0;
        var den = x1 * z2 - x2 * z1; if (Math.abs(den) < 1e-6) continue;
        var px = x - x0, pz = z - z0, u = (px * z2 - x2 * pz) / den, v = (x1 * pz - px * z1) / den, e = 1e-3;
        if (u < -e || v < -e || u + v > 1 + e) continue;
        hit.push(y0 + u * (A[a + 8] - y0) + v * (A[a + 15] - y0));
      }
      return hit;
    };
    var I = H.imp ? H.imp.attributes.iA.data.array : null, quad = H.imp ? H.imp.attributes.aP.array : null, qMin = 1e9;
    if (quad) for (var k = 1; k < quad.length; k += 2) qMin = Math.min(qMin, quad[k]);
    var HG = H.houses.length ? hiRealHouseGeo(H.houses) : null, B = HG ? HG.attributes.aP.data.array : null;
    H.props.forEach(function (p) {
      var foot = 1e9, j;
      if (p.v1 != null) for (j = p.v0; j < p.v1; j++) foot = Math.min(foot, A[j * 7 + 1]);
      else if (p.ii != null) foot = I[p.ii * 12 + 1] + qMin * I[p.ii * 12 + 8];
      else if (p.h1 > 0) for (j = p.h0; j < p.h1; j++) foot = Math.min(foot, B[j * 9 + 1]);
      var g = ground(p.x, p.z), dy = Infinity;
      g.forEach(function (y) { if (Math.abs(foot - y) < Math.abs(dy)) dy = foot - y });
      kinds[p.t] = (kinds[p.t] || 0) + 1; total++;
      worst = Math.max(worst, g.length ? Math.abs(dy) : 99);
      if (!(Math.abs(dy) <= 0.2)) { if (bad.length < 5) bad.push({ c: c, t: p.t, dy: dy }); return; }
      minSink = Math.min(minSink, -dy); maxSink = Math.max(maxSink, -dy);
      if (p.t === 'guard') {
        var S = roadHash1651b(r), wx = p.x + ch.o[0], wz = p.z + ch.o[2], best = 1e9;
        for (var ax = -1; ax <= 1; ax++) for (var az = -1; az <= 1; az++) (S.map[(Math.floor(wx / S.cs) + ax) + ',' + (Math.floor(wz / S.cs) + az)] || []).forEach(function (i) {
          var i2 = (i + 1) % r.n; best = Math.min(best, distPtSeg(wx, wz, r.mx[i], -r.my[i], r.mx[i2], -r.my[i2]).d);
        });
        if (best < 4.3) guardsOff++;
      }
    });
    if (HG) HG.dispose();
    t3Free(buf);
  }
  return { kinds: kinds, total: total, worst: worst, bad: bad, minSink: minSink, maxSink: maxSink, guardsOff: guardsOff };
};

(async () => {
  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(8771, '127.0.0.1', r));
  const b = await launch(9376);
  await b.size(320, 240);
  await b.nav('http://127.0.0.1:8771/index.html?sim=1&auto=1&wiz=0', 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav('http://127.0.0.1:8771/index.html?sim=1&auto=1&wiz=0', 1800);
  await b.ev("S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.startRide({mode:'free',route:'alp'});R.cd=0;true");
  let ready = false;
  for (let i = 0; i < 60 && !ready; i++) { await sleep(500); ready = await b.ev('!!(G.ok&&HIREAL.gltfOk&&G.spr)'); }
  ok(ready, 'Hi-Gfx bereit');
  await b.ev('R.paused=true;true');
  const want = { see: ['tree', 'house', 'boat', 'rock'], coast: ['tree', 'house', 'rock'], alp: ['pine', 'chalet', 'guard', 'rock'] };
  for (const id of Object.keys(want)) {
    const res = await b.ev('(' + probe + ')(' + JSON.stringify(id) + ')');
    console.log(id, JSON.stringify(res));
    ok(res.total > 300 && !res.bad.length && res.worst <= 0.2, id + ': Fuss–Gelände ≤ 0.2 m (max ' + res.worst.toFixed(3) + ')', res.bad);
    ok(res.minSink >= 0.05 - 0.01 && res.maxSink <= 0.15 + 0.01, id + ': 5–15 cm eingesenkt', [res.minSink, res.maxSink]);
    ok(want[id].every(k => res.kinds[k] > 0), id + ': ' + want[id].join('/') + ' geprüft', res.kinds);
    ok(res.guardsOff === 0, id + ': keine Leitplanke auf der Fahrbahn', res.guardsOff);
  }
  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
