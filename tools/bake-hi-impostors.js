#!/usr/bin/env node
/* Backt vorbeleuchtete LOD-Impostor-Atlanten für see/coast/alp aus Poly-Haven-CC0-Modellen.
   Die grossen Originalmodelle werden in einen Cache geladen (HI_SRC, sonst <tmp>/hi-src) und nicht eingecheckt.
   Ausgabe: assets/tex/hi_imp_{a,b}_1024.webp und src/js/31a-hi-imp-data.js
   Aufruf: node tools/bake-hi-impostors.js   (braucht Chrome, python3 mit numpy, cv2, PIL) */
const fs = require('fs'), path = require('path'), http = require('http'), os = require('os');
const { execFileSync } = require('child_process');
const { launch } = require('../tests/lib-cdp');
const REPO = path.resolve(__dirname, '..');
const SRC = process.env.HI_SRC || path.join(os.tmpdir(), 'hi-src');

/* Zellen in 1/16 Atlas (64 px): [x, y, w, h] */
const I = (k, src, node, rot, a, r) => ({ k, src, node, rot, a, r });
const items = [
  I('tree', 'tree_small_02', '', 0.4, 0, [0, 0, 8, 8]),
  I('tree', 'island_tree_01', '', 0.6, 0, [8, 0, 4, 4]),
  I('tree', 'jacaranda_tree', '', 0.2, 0, [12, 0, 4, 4]),
  I('tree', 'island_tree_02', '', 0.3, 0, [12, 4, 4, 4]),
  I('tree', 'tree_small_02', '', 2.2, 0, [8, 4, 4, 4]),
  I('tree', 'jacaranda_tree', '', 1.9, 0, [0, 8, 4, 4]),
  I('tree', 'island_tree_01', '', 2.5, 0, [4, 8, 4, 4]),
  I('tree', 'island_tree_02', '', 2.0, 0, [8, 8, 4, 4]),
  I('tree', 'tree_small_02', '', 4.0, 0, [12, 8, 4, 4]),
  I('bush', 'searsia_lucida', 'searsia_lucida_a_LOD0', 0.5, 0, [0, 12, 4, 4]),
  I('bush', 'searsia_lucida', 'searsia_lucida_b_LOD0', 1.5, 0, [4, 12, 4, 4]),
  I('bush', 'searsia_lucida', 'searsia_lucida_c_LOD0', 2.5, 0, [8, 12, 4, 4]),
  I('bush', 'searsia_lucida', 'searsia_lucida_d_LOD0', 0.9, 0, [12, 12, 4, 4]),
  I('pine', 'fir_sapling_medium', 'fir_sapling_medium_a_LOD0', 0.3, 1, [0, 0, 4, 8]),
  I('pine', 'fir_sapling_medium', 'fir_sapling_medium_b_LOD0', 1.2, 1, [4, 0, 4, 8]),
  I('pine', 'fir_sapling_medium', 'fir_sapling_medium_c_LOD0', 2.0, 1, [8, 0, 4, 8]),
  I('pine', 'pine_sapling_medium', 'pine_sapling_medium_a_LOD0', 0.7, 1, [12, 0, 4, 8]),
  I('grass', 'grass_medium_01', 'cluster', 0.0, 1, [0, 8, 8, 4]),
  I('grass', 'grass_medium_01', 'cluster', 1.7, 1, [8, 8, 8, 4]),
  I('bush2', 'fir_sapling', 'fir_sapling_a', 0.4, 1, [0, 12, 2, 4]),
  I('grass2', 'grass_medium_01', 'tuft', 0.5, 1, [2, 12, 4, 4]),
  I('rock', 'boulder_01', '', 0.4, 1, [6, 12, 4, 4]),
  I('rock', 'boulder_01', '', 2.2, 1, [10, 12, 4, 4]),
  I('rock', 'boulder_01', '', 3.6, 1, [14, 12, 2, 2]),
  I('rock', 'boulder_01', '', 5.0, 1, [14, 14, 2, 2])
];

async function dl(url, file) {
  const r = await fetch(url, { headers: { 'User-Agent': 'indoorwatt-baker' } });
  if (!r.ok) throw new Error(url + ' ' + r.status);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, Buffer.from(await r.arrayBuffer()));
}
async function ensure(id) {
  const f = path.join(SRC, id, id + '.gltf');
  const af = path.join(SRC, id, 'alpha.jpg');
  const info = await (await fetch('https://api.polyhaven.com/files/' + id)).json();
  for (const [k, v] of Object.entries(info)) if (/alpha/i.test(k) && v['1k'] && v['1k'].jpg && !fs.existsSync(af)) await dl(v['1k'].jpg.url, af);
  if (fs.existsSync(f)) return;
  const g = info.gltf['1k'].gltf;
  await Promise.all(Object.entries(g.include).map(([k, v]) => dl(v.url, path.join(SRC, id, k))));
  await dl(g.url, f);
}

const PAGE = `<!doctype html><html><body><script type="importmap">{"imports":{"three":"./vendor/three.module.min.js"}}</script><script type="module">
import * as TH from 'three';
import { GLTFLoader } from './vendor/jsm/loaders/GLTFLoader.js';
const S = 1024, SS = 2;
const rd = new TH.WebGLRenderer({ canvas: document.createElement('canvas'), antialias: false, alpha: true });
rd.outputColorSpace = TH.LinearSRGBColorSpace;
rd.setClearColor(0x000000, 0);
rd.shadowMap.enabled = true; rd.shadowMap.type = TH.PCFSoftShadowMap;
const loader = new GLTFLoader();
let curId = null, cur = null;
async function model(id) {
  if (curId === id) return cur;
  if (cur) cur.traverse(o => { if (o.isMesh) { o.geometry.dispose(); for (const k of Object.keys(o.material)) { const t = o.material[k]; if (t && t.isTexture) t.dispose(); } o.material.dispose(); } });
  const url = id.startsWith('glb:') ? './assets/models/' + id.slice(4) + '.glb' : './src/' + id + '/' + id + '.gltf';
  cur = (await loader.loadAsync(url)).scene; curId = id;
  let alpha = null;
  if (!id.startsWith('glb:') && !/boulder/.test(id)) {
    alpha = await new TH.TextureLoader().loadAsync('./src/' + id + '/alpha.jpg');
    alpha.flipY = false; alpha.wrapS = alpha.wrapT = TH.RepeatWrapping;
  }
  cur.traverse(o => {
    if (!o.isMesh) return;
    const m = o.material, leaf = /leav|leaf|twig|grass/.test(m.name);
    m.side = TH.DoubleSide; m.metalness = 0; m.metalnessMap = null;
    m.aoMap = m.roughnessMap || null;
    if (leaf) {
      const wasBlend = m.transparent || m.alphaTest > 0 || /twig|leav/.test(m.name);
      m.alphaTest = 0; m.transparent = false; m.opacity = 1;
      if (alpha && wasBlend && !/fir|pine/.test(id)) { m.alphaMap = alpha; m.alphaTest = 0.3; }
      m.emissive = new TH.Color(0.22, 0.30, 0.12); m.emissiveMap = m.map; m.emissiveIntensity = 1.0;
    }
    if (/boulder/.test(id)) m.color.setRGB(.9, .9, .9);
    o.castShadow = true; o.receiveShadow = true;
  });
  return cur;
}
function rnd(i) { const s = Math.sin(i * 12.9898) * 43758.5453; return s - Math.floor(s); }
function pick(root, name) {
  const o = root.getObjectByName(name);
  if (!o) throw new Error('missing ' + name + ' in ' + root.children.map(c => c.name));
  const c = o.clone(true); c.position.set(0, 0, 0); return c;
}
const atlases = [0, 1].map(() => new Uint8ClampedArray(S * S * 4));
window.bakeOne = async (it) => {
  const src = await model(it.src);
  const sc = new TH.Scene(), g = new TH.Group();
  if (it.node === 'cluster' || it.node === 'tuft') {
    const names = src.children.map(c => c.name).filter(n => /mid|large|tall/.test(n));
    const wide = it.node === 'cluster', N = wide ? 140 : 40;
    for (let n = 0; n < N; n++) {
      const c = pick(src, names[Math.floor(rnd(n + 3) * names.length)]);
      const u = rnd(n * 1.7 + it.rot) * 2 - 1;
      c.position.set(u * (wide ? .62 : .24), 0, rnd(n * 3.1) * .2);
      c.rotation.y = rnd(n * 5.3) * 6.28;
      const s = (1.5 + rnd(n * 7.7 + it.rot) * 1.1) * (1 - Math.abs(u) * .35);
      c.scale.setScalar(s); g.add(c);
    }
  } else if (it.k === 'pine' || it.k === 'bush2') {
    // mehrere versetzte Exemplare ergeben eine dichtere Krone
    [[0, 1, 0], [1.9, .93, .12], [3.7, .86, -.1]].forEach(([a, s2, dx]) => {
      const c = pick(src, it.node); c.rotation.y += a; c.scale.set(s2 * 1.08, s2, s2 * 1.08); c.position.x = dx; g.add(c);
    });
  } else if (it.k === 'bush') {
    [[0, 0, 1], [0.32, -0.2, .72], [-0.3, 0.25, .66]].forEach(([x, z, s2], n) => {
      const c = pick(src, it.node); c.rotation.y += n * 2.1; c.scale.setScalar(s2);
      c.updateMatrixWorld(true); const bb = new TH.Box3().setFromObject(c);
      c.position.set(x, -bb.min.y, z); g.add(c);
    });
  } else g.add(it.node ? pick(src, it.node) : src.clone(true));
  g.rotation.y = it.k === 'grass' || it.k === 'grass2' ? 0 : it.rot;
  sc.add(g); g.updateMatrixWorld(true);
  const v = new TH.Vector3();
  const meshes = []; g.traverse(o => { if (o.isMesh) meshes.push(o); });
  const box = new TH.Box3().setFromObject(g, true);
  const minY = box.min.y, maxY = box.max.y, x0 = box.min.x, x1 = box.max.x;
  const H = maxY - minY;
  let ax = 0, n = 0;
  if (it.k === 'tree' || it.k === 'pine') for (const o of meshes) { const p = o.geometry.attributes.position;
    for (let i = 0; i < p.count; i += 1) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); if (v.y < minY + H * .015) { ax += v.x; n++; } } }
  ax = n ? ax / n : (x0 + x1) / 2;
  let halfW = Math.max(ax - x0, x1 - ax) * 1.01;
  let top = maxY + H * .005;
  const [rx, ry, rw, rh] = it.r.map(q => q * 64);
  const pad = 4, iw = rw - pad * 2, ih = rh - pad * 2;
  // Seitenverhältnis beibehalten, Fuss unten bündig
  if ((halfW * 2) / (top - minY) > iw / ih) top = minY + halfW * 2 * ih / iw; else halfW = (top - minY) * iw / ih / 2;
  const cam = new TH.OrthographicCamera(ax - halfW, ax + halfW, top, minY, -500, 500);
  cam.position.set(0, 0, 100); cam.updateMatrixWorld(true);
  const isRock = it.k === 'rock';
  sc.add(new TH.HemisphereLight(0xd4e6ff, 0x3c4426, isRock ? 1.1 : 1.7));
  const sun = new TH.DirectionalLight(0xfff0d8, isRock ? 2.6 : 3.2);
  const L = new TH.Vector3(-.55, .7, .45).normalize(), C = new TH.Vector3(ax, minY + H * .5, 0), R = Math.max(H, halfW * 2);
  sun.position.copy(C).addScaledVector(L, R * 2); sun.target.position.copy(C);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -R, right: R, top: R, bottom: -R, near: R * .5, far: R * 4 });
  sun.shadow.camera.updateProjectionMatrix(); sun.shadow.bias = -.0006; sun.shadow.normalBias = R * .004;
  sun.shadow.intensity = .75;
  sc.add(sun, sun.target);
  const W = iw * SS, Hh = ih * SS;
  const rt = new TH.WebGLRenderTarget(W, Hh);
  const buf = new Uint8Array(W * Hh * 4);
  rd.setRenderTarget(rt); rd.clear(); rd.render(sc, cam); rd.readRenderTargetPixels(rt, 0, 0, W, Hh, buf);
  rd.setRenderTarget(null); rt.dispose(); if (sun.shadow.map) sun.shadow.map.dispose();
  const A = atlases[it.a];
  for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) {
    let r = 0, gg = 0, b = 0, a = 0;
    for (let sy = 0; sy < SS; sy++) for (let sx = 0; sx < SS; sx++) {
      const q = ((y * SS + sy) * W + x * SS + sx) * 4; r += buf[q]; gg += buf[q + 1]; b += buf[q + 2]; a += buf[q + 3] / 255; }
    const o = ((ry + pad + (ih - 1 - y)) * S + rx + pad + x) * 4;
    if (a > 0) {
      const e = c => Math.min(255, Math.pow(Math.min(1, c / a / 255), 1 / 2.2) * 255);
      A[o] = e(r); A[o + 1] = e(gg); A[o + 2] = e(b); A[o + 3] = Math.min(255, Math.round(a / (SS * SS) * 255));
    }
  }
  // Sichtbare Unterkante als Fuss verwenden
  let ch = ih;
  while (ch > 1) { let any = false;
    for (let x = 0; x < iw && !any; x++) if (A[((ry + pad + ch - 1) * S + rx + pad + x) * 4 + 3] > 92) any = true;
    if (any) break; ch--; }
  const cellH = (top - minY) * ch / ih;
  return [it.k, it.a, +((rx + pad) / S).toFixed(5), +((ry + pad) / S).toFixed(5), +(iw / S).toFixed(5), +(ch / S).toFixed(5), +halfW.toFixed(3), +cellH.toFixed(3), +(H / cellH).toFixed(3)];
};
window.atlas = i => { const c = document.createElement('canvas'); c.width = c.height = S; c.getContext('2d').putImageData(new ImageData(atlases[i], S, S), 0, 0); return c.toDataURL('image/png').split(',')[1]; };
window.ready = true;
</script></body></html>`;

const PY = `
import sys, numpy as np, cv2
from PIL import Image
a = np.asarray(Image.open(sys.argv[1]).convert('RGBA')).astype(np.float32)
al = a[..., 3:4] / 255
c = a[..., :3] * al
acc = np.zeros_like(c); w = np.zeros_like(al)
for k in (3, 9, 27, 81):
    cc = cv2.blur(c, (k, k)); ww = cv2.blur(al, (k, k))[..., None]
    m = (w < .5) & (ww > 1e-4)
    acc = np.where(m, cc / np.maximum(ww, 1e-6), acc); w = np.where(m, 1, w)
acc = np.where(w > 0, acc, c.sum((0, 1)) / max(al.sum(), 1))
rgb = np.where(al > .5, a[..., :3], a[..., :3] * al + acc * (1 - al))
out = np.concatenate([rgb, a[..., 3:4]], 2).clip(0, 255).astype(np.uint8)
Image.fromarray(out).save(sys.argv[2], 'WEBP', quality=90, method=6, exact=True)
`;

(async () => {
  for (const id of new Set(items.map(i => i.src))) if (!id.startsWith('glb:')) await ensure(id);
  const web = http.createServer((q, s) => {
    const f = decodeURIComponent(q.url.split('?')[0]);
    if (f === '/bake.html') { s.writeHead(200, { 'Content-Type': 'text/html' }); return s.end(PAGE); }
    const p = f.startsWith('/src/') ? path.join(SRC, f.slice(5)) : path.join(REPO, f);
    fs.readFile(p, (e, d) => { if (e) { s.writeHead(404); return s.end(); } s.writeHead(200, { 'Content-Type': f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); s.end(d); });
  });
  await new Promise(r => web.listen(8795, '127.0.0.1', r));
  const b = await launch(9795, { w: 300, h: 200 });
  await b.nav('http://127.0.0.1:8795/bake.html', 1500);
  if (!await b.ev('!!window.ready')) throw new Error('bake page: ' + b.errors.join(' '));
  const res = [];
  for (const it of [...items].sort((p, q) => p.src.localeCompare(q.src))) {
    const t = Date.now(); const o = await b.ev(`bakeOne(${JSON.stringify(it)})`); res.push(o);
    console.log(it.k, it.src, it.node, o.slice(6).join('x'), Date.now() - t + 'ms');
  }
  for (const [i, n] of ['a', 'b'].entries()) {
    const tmp = path.join(os.tmpdir(), 'hi_imp_' + n + '.png');
    fs.writeFileSync(tmp, Buffer.from(await b.ev('atlas(' + i + ')'), 'base64'));
    execFileSync('python3', ['-c', PY, tmp, path.join(REPO, 'assets/tex/hi_imp_' + n + '_1024.webp')]);
  }
  res.sort((p, q) => p[0].localeCompare(q[0]));
  fs.writeFileSync(path.join(REPO, 'src/js/31a-hi-imp-data.js'),
    '/* Automatisch erzeugt von tools/bake-hi-impostors.js (Poly Haven CC0). [Art, Atlas, u, v, du, dv, halbe Breite m, Höhe m, Füllgrad] */\nvar HI_IMP=' + JSON.stringify(res) + ';\n');
  b.close(); web.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
