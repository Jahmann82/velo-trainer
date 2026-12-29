/* Hintergrundarbeit für die Geodaten-Landschaft: Höhenkacheln und Farbwerte der Luftbilder dekodieren. */
var cache = {};
function grab(url, w, h, exact) {
  return fetch(url).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.blob(); })
    .then(function (b) { return createImageBitmap(b, exact ? { colorSpaceConversion: 'none', premultiplyAlpha: 'none' } : undefined); })
    .then(function (bm) {
      w = w || bm.width; h = h || bm.height;
      var key = w + 'x' + h, c = cache[key] || (cache[key] = new OffscreenCanvas(w, h));
      var x = c.getContext('2d', { willReadFrequently: true });
      x.clearRect(0, 0, w, h); x.drawImage(bm, 0, 0, w, h); bm.close && bm.close();
      return x.getImageData(0, 0, w, h).data;
    });
}
onmessage = function (e) {
  var m = e.data;
  var p = m.t === 'h' ? grab(m.url, 0, 0, true).then(function (px) {
    var out = new Float32Array(m.n);
    if (px.length < m.n * 4) throw new Error('Höhe unvollständig');
    for (var k = 0; k < m.n; k++) out[k] = (px[k * 4] * 256 + px[k * 4 + 1]) * .1;
    return out;
  }) : grab(m.url, m.n, m.n, false).then(function (px) {
    return new Uint8Array(px.buffer);
  });
  p.then(function (d) { postMessage({ id: m.id, d: d }, [d.buffer]); }, function (err) { postMessage({ id: m.id, err: String(err) }); });
};
