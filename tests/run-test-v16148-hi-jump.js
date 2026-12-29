// v0.16.148: Bei Sprüngen > Pufferlänge überblenden, Zielpuffer synchron vorbauen.
// Danach: auf 5 Positionen je Strecke springen – innerhalb 300 m erscheint kein Objekt neu.
const fs = require('fs'), path = require('path'), http = require('http');
const { launch, sleep, START } = require('./lib-cdp');
const REPO = path.resolve(__dirname, '..');
let fails = 0, n = 0;
const ok = (c, m, d) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || d === undefined ? '' : ' ' + JSON.stringify(d).slice(0, 700))); };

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

const drive = function (steps, step, snapSrc) {
  var snapF = new Function('return ' + snapSrc)();
  R.paused = true; render();
  var prev = snapF(), pops = [], checked = 0, ready0 = hiStreamReady(R.route);
  for (var i = 0; i < steps; i++) {
    R.dist += step; R.s = R.prevS = mod(R.dist, R.route.len); G.cam = null;
    render();
    var cur = snapF();
    Object.keys(cur).forEach(function (k) {
      var o = cur[k];
      if (o[0] < 300) {
        checked++;
        if (!prev[k] && pops.length < 8) pops.push({ t: o[1], d: Math.round(o[0]), at: Math.round(R.dist) });
      }
    });
    prev = cur;
  }
  return { pops: pops, checked: checked, ready0: ready0, ready1: hiStreamReady(R.route) };
};

const jumpTo = function (pos) {
  var before = HISTREAM.jumpShown || 0;
  R.paused = true;
  /* Laufende Einblendung beenden, sonst blockiert der nächste Sprung */
  HISTREAM.jump = null; if (typeof hiStreamJumpOverlay === 'function') hiStreamJumpOverlay(0);
  R.dist = pos; R.s = R.prevS = mod(pos, R.route.len); G.cam = null;
  /* Wie Demo-Seek: alte Stücke verwerfen; lastDist klar hinter dem Ziel, damit gap > ahead */
  G.chunks = {}; G.key = ''; HISTREAM.blocks = {};
  HISTREAM.lastDist = pos - HISTREAM.ahead - 500;
  render();
  var ready = hiStreamReady(R.route), shown = (HISTREAM.jumpShown || 0) > before, el = !!document.getElementById('hiJump');
  return { ready: ready, shown: shown, el: el, jumpShown: HISTREAM.jumpShown, ahead: HISTREAM.ahead, gap: Math.abs(pos - (pos - HISTREAM.ahead - 500)) };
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
  const b = await launch(9648, { w: 320, h: 200 });
  await b.size(320, 200);
  const U = 'http://127.0.0.1:' + web.address().port + '/index.html?sim=1&auto=1&wiz=0';
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1800);
  await b.ev('S.v3d=1;S.q3d=2;true');

  ok(await b.ev("typeof hiStreamJumpDo==='function'&&typeof hiStreamJumpNeeded==='function'"), 'Sprung-API vorhanden');

  const routes = {
    alp: [500, 3900, 6200, 9000, 12000],
    see: [400, 2500, 5000, 8000, 11000],
    coast: [600, 3500, 7000, 10500, 14000]
  };

  for (const rt of Object.keys(routes)) {
    const positions = routes[rt];
    await b.ev(START(rt, 'tag', 'klar', 200).replace('VT.S.bots=6', 'VT.S.bots=0'));
    await b.ev('R.paused=true;R.cd=0;R.cdDone=true;HISTREAM.jumpMs=300;true');
    /* Startpuffer stehen lassen, damit der erste Sprung klar als Lücke erkannt wird */
    for (let i = 0; i < 80; i++) {
      await sleep(100);
      if (await b.ev('!!(HISTREAM.mats&&HIREAL.gltfOk&&hiStreamReady(R.route)>=2200)')) break;
      await b.ev('render();true');
    }
    const baseReady = await b.ev('hiStreamReady(R.route)');
    ok(baseReady >= 2000, rt + ': Startpuffer bereit (' + Math.round(baseReady) + ' m)', baseReady);

    let jumpsOk = 0, popsAll = [];
    for (let p = 0; p < positions.length; p++) {
      const pos = positions[p];
      const j = await b.ev('(' + jumpTo + ')(' + pos + ')');
      console.log(rt, 'jump', pos, JSON.stringify(j));
      ok(j.shown, rt + ' @' + pos + ': Überblendung ausgelöst', j);
      ok(j.ready >= 2200, rt + ' @' + pos + ': Zielpuffer synchron ≥ 2.2 km (' + Math.round(j.ready) + ' m)', j);
      if (j.shown && j.ready >= 2200) jumpsOk++;
      /* Fade auslaufen lassen */
      for (let k = 0; k < 12; k++) { await b.ev('render();true'); await sleep(50); }
      await b.ev('HISTREAM.jump=null;hiStreamJumpOverlay(0);true');
      const res = await b.ev('(' + drive + ')(24,20,' + JSON.stringify(snap.toString()) + ')');
      console.log(rt, 'drive@' + pos, JSON.stringify(res));
      if (res.pops && res.pops.length) popsAll = popsAll.concat(res.pops.map(x => Object.assign({ pos: pos }, x)));
      ok(res.checked > 40 && !res.pops.length, rt + ' @' + pos + ': kein neues Objekt innerhalb 300 m', res.pops);
    }
    ok(jumpsOk === 5, rt + ': 5 Sprünge mit Fade + Vorladen', { jumpsOk: jumpsOk, pops: popsAll.slice(0, 5) });
    await b.ev('VT.endRide(false);true'); await sleep(150);
  }

  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
