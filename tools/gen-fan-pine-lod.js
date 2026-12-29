#!/usr/bin/env node
/* Generates src/js/32b-fan-pine-lod.js from Quaternius PineTree_*.glb (CC0). */
const fs = require('fs');
const path = require('path');
const REPO = path.resolve(__dirname, '..');

function readGlb(file) {
  const buf = fs.readFileSync(file);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.slice(20, 20 + jsonLen).toString('utf8'));
  const chunk2Len = buf.readUInt32LE(20 + jsonLen);
  const bin = buf.slice(20 + jsonLen + 8, 20 + jsonLen + 8 + chunk2Len);
  function acc(i) {
    const a = json.accessors[i];
    const bv = json.bufferViews[a.bufferView];
    const start = (bv.byteOffset || 0) + (a.byteOffset || 0);
    const n = a.count;
    const comps = { 5126: 4, 5123: 2, 5125: 4 }[a.componentType];
    const els = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[a.type];
    const stride = bv.byteStride || comps * els;
    const out = [];
    for (let k = 0; k < n; k++) {
      const p = start + k * stride;
      if (a.componentType === 5126) for (let c = 0; c < els; c++) out.push(bin.readFloatLE(p + c * 4));
      else if (a.componentType === 5123) out.push(bin.readUInt16LE(p));
      else if (a.componentType === 5125) out.push(bin.readUInt32LE(p));
    }
    return { out, n };
  }
  return { json, acc };
}

function extractParts(file, leafEvery, barkEvery) {
  const { json, acc } = readGlb(file);
  const parts = { bark: [], leaf: [] };
  json.meshes[0].primitives.forEach(function (pr) {
    const mat = json.materials[pr.material];
    const isLeaf = /leav/i.test(mat.name);
    const every = isLeaf ? leafEvery : barkEvery;
    const pos = acc(pr.attributes.POSITION);
    const idx = acc(pr.indices);
    const out = [];
    const nTri = idx.n / 3;
    for (let t = 0; t < nTri; t++) {
      if (t % every !== 0) continue;
      const i = t * 3;
      const i0 = idx.out[i], i1 = idx.out[i + 1], i2 = idx.out[i + 2];
      out.push(
        pos.out[i0 * 3], pos.out[i0 * 3 + 1], pos.out[i0 * 3 + 2],
        pos.out[i1 * 3], pos.out[i1 * 3 + 1], pos.out[i1 * 3 + 2],
        pos.out[i2 * 3], pos.out[i2 * 3 + 1], pos.out[i2 * 3 + 2]
      );
    }
    if (isLeaf) parts.leaf = out; else parts.bark = out;
  });
  let minY = 1e9, maxY = -1e9, maxR = 0;
  [parts.bark, parts.leaf].forEach(function (arr) {
    for (let i = 0; i < arr.length; i += 3) {
      minY = Math.min(minY, arr[i + 1]); maxY = Math.max(maxY, arr[i + 1]);
      maxR = Math.max(maxR, Math.hypot(arr[i], arr[i + 2]));
    }
  });
  const h = Math.max(0.001, maxY - minY);
  function norm(arr) {
    const o = new Float32Array(arr.length);
    for (let i = 0; i < arr.length; i += 3) {
      o[i] = +(arr[i] / h).toFixed(5);
      o[i + 1] = +((arr[i + 1] - minY) / h).toFixed(5);
      o[i + 2] = +(arr[i + 2] / h).toFixed(5);
    }
    return o;
  }
  return { bark: norm(parts.bark), leaf: norm(parts.leaf), maxR: maxR / h };
}

const q = path.join(REPO, 'assets/models/quaternius');
const pines = {
  pine1: extractParts(path.join(q, 'PineTree_1.glb'), 12, 22),
  pine3: extractParts(path.join(q, 'PineTree_3.glb'), 10, 22)
};
function lit(f32) { const a = []; for (let i = 0; i < f32.length; i++) a.push(f32[i]); return a.join(','); }
let js = '/* Auto-generated from Quaternius PineTree_1/3.glb (CC0). Decimated LOD for Fantasie RawShader. Do not edit – run node tools/gen-fan-pine-lod.js */\n';
js += 'var FAN_PINE_LOD={\n';
js += ' pine1:{maxR:' + (+pines.pine1.maxR.toFixed(4)) + ',bark:new Float32Array([' + lit(pines.pine1.bark) + ']),leaf:new Float32Array([' + lit(pines.pine1.leaf) + '])},\n';
js += ' pine3:{maxR:' + (+pines.pine3.maxR.toFixed(4)) + ',bark:new Float32Array([' + lit(pines.pine3.bark) + ']),leaf:new Float32Array([' + lit(pines.pine3.leaf) + '])}\n';
js += '};\n';
const out = path.join(REPO, 'src/js/32b-fan-pine-lod.js');
fs.writeFileSync(out, js);
console.log('wrote', out, (js.length / 1024).toFixed(1) + 'KB',
  'pine1', pines.pine1.bark.length / 9, '+', pines.pine1.leaf.length / 9,
  'pine3', pines.pine3.bark.length / 9, '+', pines.pine3.leaf.length / 9);
