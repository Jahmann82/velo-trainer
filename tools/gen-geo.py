#!/usr/bin/env python3
"""Erzeugt Heightmap- und Orthofoto-Kacheln für die eingebauten GPX-Strecken.

Quellen (Open Government Data, © swisstopo, https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices):
  swissALTI3D  – data.geo.admin.ch STAC ch.swisstopo.swissalti3d (2-m-GeoTIFF)
  SWISSIMAGE   – data.geo.admin.ch STAC ch.swisstopo.swissimage-dop10 (2-m-GeoTIFF),
                 für die grobe Aussenstufe über den WMS von geo.admin.ch (Layer ch.swisstopo.swissimage)

Aufruf (Python 3 mit numpy und Pillow):
  python3 tools/gen-geo.py            # lädt Rohdaten in ~/.cache/velo-geo und schreibt assets/geo/
  python3 tools/gen-geo.py gotthard   # nur eine Strecke
  python3 tools/gen-geo.py sky        # nur den Himmel
GEO_CACHE legt den Download-Zwischenspeicher fest (etwa 1 GB).

Ergebnis je Strecke: assets/geo/<strecke>/index.json, L<stufe>_<x>_<y>.png (Höhen) und .jpg (Orthofoto).
Kacheln liegen im lokalen Koordinatensystem der Strecke (dieselbe Projektion wie trackRoute in src/js/09-routen-plaene.js,
x nach Osten, y nach Norden). Detail nimmt mit dem Abstand zur Strecke ab, siehe LEVELS.
Höhen: 16 Bit in R (hoch) und G (tief), Einheit 0.1 m, Zeilen von Nord nach Süd, n+1 Stützpunkte je Kante.
Himmel: CC0-HDRI «kloofendal_48d_partly_cloudy_puresky» von Poly Haven. Obere Halbkugel log2-kodiert in assets/geo/sky.jpg,
Bereich, Sonnenrichtung und Umgebungslicht in sky.json.
"""
import io, json, math, os, re, sys, time, urllib.parse, urllib.request, shutil
from concurrent.futures import ThreadPoolExecutor
import numpy as np
from PIL import Image

REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(REPO, 'assets', 'geo')
CACHE = os.environ.get('GEO_CACHE', os.path.expanduser('~/.cache/velo-geo'))
STAC = 'https://data.geo.admin.ch/api/stac/v0.9/collections/'
# level: (Kantenlänge m, max. Abstand zur Strecke m, Höhenzellen, Ortho-Pixel, JPEG-Qualität)
LEVELS = [
    (1024, 350, 128, 512, 64),    # 0: fein, 8 m Höhen, 2 m Foto
    (4096, 2500, 128, 512, 62),   # 1: Korridor ±2.5 km, 32 m Höhen, 8 m Foto
    (16384, 7000, 128, 512, 55),  # 2: grob, Fernsicht, 128 m Höhen, 32 m Foto
]
ROUTES = ['gotthard', 'brienzersee', 'ruetschberg']


def get(url, tries=5):
    for t in range(tries):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'velo-trainer-geo/1.0'}), timeout=90) as r:
                return r.read()
        except Exception as e:
            if getattr(e, 'code', None) == 404 or t == tries - 1:
                raise
            time.sleep(2 ** t)


def post(url, data, tries=5):
    for t in range(tries):
        try:
            req = urllib.request.Request(url, data=urllib.parse.urlencode(data).encode(), headers={'User-Agent': 'velo-trainer-geo/1.0'})
            with urllib.request.urlopen(req, timeout=120) as r:
                return r.read()
        except Exception:
            if t == tries - 1:
                raise
            time.sleep(2 ** t)


def cached(name, fn):
    p = os.path.join(CACHE, name)
    if os.path.exists(p):
        return open(p, 'rb').read()
    d = fn()
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p + '.tmp', 'wb').write(d)
    os.replace(p + '.tmp', p)
    return d


def lv95(lat, lon):
    """Näherungsformel von swisstopo (WGS84 → LV95), Genauigkeit rund 1 m"""
    p = (lat * 3600 - 169028.66) / 10000
    l = (lon * 3600 - 26782.5) / 10000
    e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3
    n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
    return e, n


def route(key):
    src = open(os.path.join(REPO, 'src/js/09-routen-plaene.js'), encoding='utf-8').read()
    B = json.loads(re.search(r'var BUILTIN_GPX=(\{.*?\});\n', src).group(1))
    a = list(map(int, B[key]['d'].split(',')))
    q = np.cumsum(np.array(a).reshape(-1, 3), axis=0)
    lat, lon = q[:, 0] / 1e5, q[:, 1] / 1e5
    kx = math.cos(math.radians(lat[0])) * 111320
    x, y = (lon - lon[0]) * kx, (lat - lat[0]) * 110540

    def to_lv(X, Y):
        return lv95(lat[0] + Y / 110540, lon[0] + X / kx)
    return x, y, to_lv, lat, lon


def stac_items(coll, bbox):
    url = STAC + coll + '/items?' + urllib.parse.urlencode({'bbox': ','.join('%.4f' % v for v in bbox), 'limit': 100})
    best = {}
    while url:
        d = json.loads(get(url))
        for f in d['features']:
            m = re.search(r'_(\d{4})_(\d{4})-(\d{4})$', f['id'])
            if not m:
                continue
            k, year = (int(m.group(2)), int(m.group(3))), int(m.group(1))
            href = [a['href'] for n, a in f['assets'].items() if '_2_2056' in n and n.endswith('.tif')]
            if href and (k not in best or year > best[k][0]):
                best[k] = (year, href[0])
        url = next((l['href'] for l in d['links'] if l['rel'] == 'next'), None)
    return best


class Mosaic:
    def __init__(self, coll, items, kind):
        self.coll, self.items, self.kind, self.mem = coll, items, kind, {}

    def fetch(self, k):
        href = self.items[k][1]
        return cached(href.rsplit('/', 2)[1] + '_' + os.path.basename(href), lambda: get(href))

    def load(self, keys):
        keys = [k for k in keys if k in self.items and k not in self.mem]

        def one(k):
            a = np.asarray(Image.open(io.BytesIO(self.fetch(k))))
            return k, a.copy()
        with ThreadPoolExecutor(24) as ex:
            for k, a in ex.map(one, keys):
                self.mem[k] = a

    def sample(self, E, N, step=2):
        """Bilinear bzw. flächengemittelt abtasten. step > 2 mittelt über Blöcke."""
        shape = E.shape
        out = np.full(shape + ((3,) if self.kind == 'o' else ()), np.nan, np.float32)
        ki, kj = np.floor(E / 1000).astype(int), np.floor(N / 1000).astype(int)
        keys = sorted(set(zip(ki.ravel().tolist(), kj.ravel().tolist())))
        self.load(keys)
        for k in keys:
            if k not in self.mem:
                continue
            m = (ki == k[0]) & (kj == k[1])
            img = self.mem[k]
            f = max(1, int(step // 2))
            if f > 1:
                n = 500 // f
                img = img[:n * f, :n * f].astype(np.float32).reshape((n, f, n, f) + img.shape[2:]).mean(axis=(1, 3))
            n = img.shape[0]
            px = np.clip((E[m] - k[0] * 1000) / 1000 * n - .5, 0, n - 1)
            py = np.clip(((k[1] + 1) * 1000 - N[m]) / 1000 * n - .5, 0, n - 1)
            x0, y0 = np.floor(px).astype(int), np.floor(py).astype(int)
            x1, y1 = np.minimum(x0 + 1, n - 1), np.minimum(y0 + 1, n - 1)
            fx, fy = px - x0, py - y0
            if img.ndim == 3:
                fx, fy = fx[:, None], fy[:, None]
            out[m] = (img[y0, x0] * (1 - fx) + img[y0, x1] * fx) * (1 - fy) + (img[y1, x0] * (1 - fx) + img[y1, x1] * fx) * fy
        return out

    def drop(self):
        self.mem.clear()


def tiles_for(x, y, size, reach):
    res = []
    for i in range(int((x.min() - reach) // size), int((x.max() + reach) // size) + 1):
        for j in range(int((y.min() - reach) // size), int((y.max() + reach) // size) + 1):
            dx = np.maximum(0, np.maximum(i * size - x, x - (i + 1) * size))
            dy = np.maximum(0, np.maximum(j * size - y, y - (j + 1) * size))
            if (dx * dx + dy * dy).min() <= reach * reach:
                res.append((i, j))
    return res


def grid(i, j, size, n, centers):
    c = (np.arange(n) + .5) / n if centers else np.arange(n + 1) / n
    X, Y = np.meshgrid((i + c) * size, (j + 1 - c) * size)
    return X, Y


def profile_heights(E, N):
    """Grobe Höhen für die Fernstufe über den Höhendienst von geo.admin.ch"""
    def row(r):
        a = [float(E[r, 0]), float(N[r, 0])]
        b = [float(E[r, -1]), float(N[r, -1])]
        g = json.dumps({'type': 'LineString', 'coordinates': [a, b]})
        d = json.loads(post('https://api3.geo.admin.ch/rest/services/profile.json', {'sr': 2056, 'geom': g, 'nb_points': E.shape[1]}))
        v = [p['alts'].get('COMB', p['alts'].get('DTM2', p['alts'].get('DTM25'))) for p in d]
        e = [p['dist'] for p in d]
        return r, np.interp(np.linspace(0, e[-1], E.shape[1]), e, np.array(v, np.float32))
    res = np.zeros(E.shape, np.float32)
    with ThreadPoolExecutor(8) as ex:
        for r, v in ex.map(row, range(E.shape[0])):
            res[r] = v
    return res


def fill(a):
    m = np.isnan(a if a.ndim == 2 else a[..., 0])
    if m.any():
        a[m] = np.nanmean(a, axis=tuple(range(2))) if a.ndim == 3 else np.nanmean(a)
    return a


def save_height(path, h):
    v = np.clip(np.round(h * 10), 0, 65535).astype(np.uint16)
    rgb = np.zeros(h.shape + (3,), np.uint8)
    rgb[..., 0] = v >> 8
    rgb[..., 1] = v & 255
    Image.fromarray(rgb, 'RGB').save(path, optimize=True)


def tile_wms_profile(key, L, i, j, E, N, Eo, No, nh, no):
    """Fallback ohne STAC: Höhen über profile.json, Orthofoto über WMS (beides © swisstopo)."""
    ck = '%s-L%d-%d-%d' % (key, L, i, j)
    sub = slice(None, None, 2)
    hc = np.load(io.BytesIO(cached(ck + '.npy', lambda: npy(profile_heights(E[sub, sub], N[sub, sub])))))
    h = np.asarray(Image.fromarray(hc, 'F').resize((nh + 1, nh + 1), Image.BILINEAR))
    e0, n0, e1, n1 = Eo.min() - 50, No.min() - 50, Eo.max() + 50, No.max() + 50
    wms = 'https://wms.geo.admin.ch/?' + urllib.parse.urlencode({'SERVICE': 'WMS', 'REQUEST': 'GetMap', 'VERSION': '1.3.0',
          'LAYERS': 'ch.swisstopo.swissimage', 'STYLES': '', 'CRS': 'EPSG:2056', 'BBOX': '%.0f,%.0f,%.0f,%.0f' % (e0, n0, e1, n1),
          'WIDTH': 1024, 'HEIGHT': 1024, 'FORMAT': 'image/jpeg'})
    img = np.asarray(Image.open(io.BytesIO(cached(ck + '.jpg', lambda: get(wms)))).convert('RGB'))
    e0, n0, e1, n1 = [round(v) for v in (e0, n0, e1, n1)]
    px = np.clip(((Eo - e0) / (e1 - e0) * 1024).astype(int), 0, 1023)
    py = np.clip(((n1 - No) / (n1 - n0) * 1024).astype(int), 0, 1023)
    return h, img[py, px]


def build(key):
    x, y, to_lv, lat, lon = route(key)
    dst = os.path.join(OUT, key)
    shutil.rmtree(dst, ignore_errors=True)
    os.makedirs(dst)
    pad = 0.06
    bbox = [lon.min() - pad * 1.3, lat.min() - pad, lon.max() + pad * 1.3, lat.max() + pad]
    dem = ort = None
    try:
        dem = Mosaic('dem', json_cache(key + '-dem.json', lambda: stac_items('ch.swisstopo.swissalti3d', bbox)), 'h')
        ort = Mosaic('ort', json_cache(key + '-ort.json', lambda: stac_items('ch.swisstopo.swissimage-dop10', bbox)), 'o')
        if not dem.items or not ort.items:
            raise RuntimeError('STAC lieferte keine Kacheln')
    except Exception as e:
        print(key, 'STAC nicht verfügbar, nutze profile.json/WMS:', e, flush=True)
        dem = ort = None
    index = {'route': 'ch_' + key, 'lat0': float(lat[0]), 'lon0': float(lon[0]), 'credit': '© swisstopo', 'levels': []}
    xs, ys = x[::3], y[::3]
    for L, (size, reach, nh, no, q) in enumerate(LEVELS):
        T = tiles_for(xs, ys, size, reach)
        index['levels'].append({'size': size, 'n': nh, 'px': no, 'reach': reach, 'tiles': [list(t) for t in T]})
        for (i, j) in T:
            X, Y = grid(i, j, size, nh, False)
            E, N = to_lv(X, Y)
            Xo, Yo = grid(i, j, size, no, True)
            Eo, No = to_lv(Xo, Yo)
            if L < 2 and dem and ort:
                h = fill(dem.sample(E, N, size / nh))
                o = fill(ort.sample(Eo, No, size / no))
            else:
                h, o = tile_wms_profile(key, L, i, j, E, N, Eo, No, nh, no)
            base = os.path.join(dst, 'L%d_%d_%d' % (L, i, j))
            save_height(base + '.png', h)
            Image.fromarray(np.clip(o, 0, 255).astype(np.uint8), 'RGB').save(base + '.jpg', quality=q, optimize=True, progressive=True)
            if dem and len(dem.mem) > 160:
                dem.drop(); ort.drop()
        print(key, 'Stufe', L, len(T), 'Kacheln', flush=True)
    json.dump(index, open(os.path.join(dst, 'index.json'), 'w'), separators=(',', ':'), ensure_ascii=False)


def npy(a):
    b = io.BytesIO(); np.save(b, a); return b.getvalue()


def json_cache(name, fn):
    d = json.loads(cached(name, lambda: json.dumps([[k[0], k[1], v[0], v[1]] for k, v in fn().items()]).encode()))
    return {(a, b): (c, d_) for a, b, c, d_ in d}


SKY_URL = 'https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/2k/kloofendal_48d_partly_cloudy_puresky_2k.hdr'


def read_hdr(b):
    """Radiance-HDR (RGBE, RLE) nach Float"""
    i = b.index(b'\n\n') + 2
    j = b.index(b'\n', i)
    _, h, _, w = b[i:j].decode().split()
    h, w, i = int(h), int(w), j + 1
    img = np.zeros((h, w, 4), np.uint8)
    for y in range(h):
        if b[i] != 2 or b[i + 1] != 2:
            raise ValueError('nur RLE-HDR unterstützt')
        i += 4
        for c in range(4):
            x = 0
            while x < w:
                n = b[i]; i += 1
                if n > 128:
                    n -= 128; img[y, x:x + n, c] = b[i]; i += 1
                else:
                    img[y, x:x + n, c] = np.frombuffer(b, np.uint8, n, i); i += n
                x += n
    return img[..., :3] * np.ldexp(1.0, img[..., 3:4].astype(int) - 136).astype(np.float32)


def build_sky():
    os.makedirs(OUT, exist_ok=True)
    a = read_hdr(cached('sky.hdr', lambda: get(SKY_URL)))
    h, w = a.shape[:2]
    top = a[:h // 2]
    sy, sx = np.unravel_index(np.argmax(top.sum(-1)), top.shape[:2])
    top = np.minimum(top, 16.0)
    lo, span = -4.0, 8.0
    enc = np.clip((np.log2(np.maximum(top, 1e-4)) - lo) / span, 0, 1)
    amb = top.reshape(-1, 3).mean(0)
    amb = amb / amb.mean()
    hz = top[-40:].reshape(-1, 3).mean(0)
    Image.fromarray(np.round(enc * 255).astype(np.uint8), 'RGB').save(os.path.join(OUT, 'sky.jpg'), quality=88, subsampling=0)
    meta = {'credit': 'Poly Haven kloofendal_48d_partly_cloudy_puresky (CC0)', 'range': [lo, span],
            'sunAz': float(sx / w * 2 * math.pi), 'sunEl': float((1 - sy / (h // 2)) * math.pi / 2),
            'amb': [round(float(v), 3) for v in amb], 'horizon': [round(float(v), 3) for v in hz]}
    json.dump(meta, open(os.path.join(OUT, 'sky.json'), 'w'), separators=(',', ':'))
    print('Himmel geschrieben', meta)


if __name__ == '__main__':
    for k in (sys.argv[1:] or ROUTES + ['sky']):
        build_sky() if k == 'sky' else build(k)
    tot = sum(os.path.getsize(os.path.join(d, f)) for d, _, fs in os.walk(OUT) for f in fs)
    print('Gesamt %.1f MB' % (tot / 1e6))
