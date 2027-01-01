#!/usr/bin/env python3
"""Build Gotthard and Brienzersee footprints from OSM (ODbL) + swissBUILDINGS3D heights (© swisstopo).

Writes src/js/33-gfx-gpx-bauten-daten.js (GT_BLD / BZ_BLD).
Coordinates are local metres from the GPX start, same frame as rbFootprints.
Centroids use int32 because the lake route is longer than the int16 range.
"""
import base64, json, math, os, re, struct, zipfile
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]
BUILD = Path(os.environ.get('BLD_BUILD', '/tmp/bld-build'))
SRC = (REPO / 'src/js/09-routen-plaene.js').read_text()

SKIP = {'roof', 'ruins', 'demolished', 'construction', 'no', 'bridge', 'garage', 'garages',
        'carport', 'shed', 'greenhouse', 'container', 'kiosk', 'toilets', 'bunker', 'military'}

VILLAGES = {
    'gotthard': {
        'andermatt': (46.630, 8.586, 46.642, 8.604),
        'hospental': (46.614, 8.562, 46.626, 8.580),
        'pass': (46.552, 8.554, 46.564, 8.574),
        'airolo': (46.524, 8.598, 46.536, 8.618),
    },
    'brienzersee': {
        'meiringen': (46.720, 8.170, 46.734, 8.196),
        'giessbach': (46.728, 8.008, 46.742, 8.036),
        'iseltwald': (46.702, 7.952, 46.718, 7.978),
        'bonigen': (46.680, 7.886, 46.696, 7.912),
        'unterseen': (46.678, 7.838, 46.694, 7.860),
        'faulensee': (46.666, 7.692, 46.682, 7.716),
    },
}

def dec(s):
    a = list(map(int, s.split(',')))
    p, q = [], [0, 0, 0]
    for i in range(0, len(a) - 2, 3):
        q = [q[0] + a[i], q[1] + a[i + 1], q[2] + a[i + 2]]
        p.append((q[0] / 1e5, q[1] / 1e5, q[2] / 10.0))
    return p

def route(rid):
    i = SRC.index('"%s":{"name":' % rid)
    d = SRC.index('"d":"', i)
    e = SRC.index('"', d + 5)
    return dec(SRC[d + 5:e])

def lv95(lat, lon):
    p = (lat * 3600 - 169028.66) / 10000
    l = (lon * 3600 - 26782.5) / 10000
    e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3
    n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
    return e, n

pat_mh = re.compile(rb'<[^>]*measuredHeight[^>]*>([^<]+)</[^>]*measuredHeight>')
pat_pos = re.compile(rb'<gml:posList[^>]*>([^<]+)</gml:posList>')
pat_end = re.compile(rb'</bldg:Building>')

def parse_zip(path):
    out = []
    z = zipfile.ZipFile(path)
    name = [n for n in z.namelist() if n.lower().endswith(('.gml', '.xml', '.citygml')) or True][0]
    f = z.open(name)
    carry = b''
    window = 4 * 1024 * 1024
    while True:
        data = f.read(window)
        if not data:
            break
        data = carry + data
        parts = pat_end.split(data)
        carry = parts[-1]
        for part in parts[:-1]:
            m = pat_mh.search(part)
            if not m:
                continue
            try:
                h = float(m.group(1))
            except Exception:
                continue
            pm = pat_pos.search(part)
            if not pm:
                continue
            try:
                coords = [float(x) for x in pm.group(1).split()]
            except Exception:
                continue
            if len(coords) < 6:
                continue
            if len(coords) % 3 == 0:
                xs, ys = coords[0::3], coords[1::3]
            else:
                xs, ys = coords[0::2], coords[1::2]
            out.append((sum(xs) / len(xs), sum(ys) / len(ys), h))
    print(' ', path.name, len(out))
    return out

def load_heights():
    heights = []
    for p in sorted((BUILD / 'sb').glob('*.citygml.zip')):
        heights.extend(parse_zip(p))
    print('sb3d', len(heights))
    cell = 40.0
    grid = {}
    for e, n, h in heights:
        grid.setdefault((int(e // cell), int(n // cell)), []).append((e, n, h))
    return grid, cell

def nearest_h(grid, cell, e, n, lim=35.0):
    best = None
    bi = lim * lim
    i0, j0 = int(e // cell), int(n // cell)
    for di in (-1, 0, 1):
        for dj in (-1, 0, 1):
            for ee, nn, hh in grid.get((i0 + di, j0 + dj), ()):
                d = (ee - e) ** 2 + (nn - n) ** 2
                if d < bi:
                    bi = d
                    best = hh
    return best

def simplify(coords, tol=1.2):
    if len(coords) <= 4:
        return coords
    def perp(a, b, p):
        ax, ay = a
        bx, by = b
        px, py = p
        dx, dy = bx - ax, by - ay
        L = dx * dx + dy * dy
        if L < 1e-9:
            return math.hypot(px - ax, py - ay)
        t = max(0, min(1, ((px - ax) * dx + (py - ay) * dy) / L))
        return math.hypot(px - (ax + t * dx), py - (ay + t * dy))
    def rdp(pts):
        if len(pts) < 3:
            return pts
        a, b = pts[0], pts[-1]
        mid = max(range(1, len(pts) - 1), key=lambda i: perp(a, b, pts[i]))
        if perp(a, b, pts[mid]) <= tol:
            return [a, b]
        return rdp(pts[: mid + 1])[:-1] + rdp(pts[mid:])
    ring = coords + [coords[0]]
    out = rdp(ring)[:-1]
    return out if len(out) >= 3 else coords[: min(8, len(coords))]

def build_route(rid, grid, cell):
    pts = route(rid)
    lat0, lon0 = pts[0][0], pts[0][1]
    kx = math.cos(lat0 * math.pi / 180) * 111320
    ky = 110540.0
    rx = [(lon - lon0) * kx for lat, lon, z in pts]
    ry = [(lat - lat0) * ky for lat, lon, z in pts]

    # route grid for nearest point
    rcell = 80.0
    rgrid = {}
    for i, (x, y) in enumerate(zip(rx, ry)):
        rgrid.setdefault((int(x // rcell), int(y // rcell)), []).append(i)

    def nearest_route(x, y):
        best, bi = 1e18, 0
        i0, j0 = int(x // rcell), int(y // rcell)
        found = False
        for rad in range(0, 6):
            for di in range(-rad, rad + 1):
                for dj in range(-rad, rad + 1):
                    if max(abs(di), abs(dj)) != rad:
                        continue
                    for i in rgrid.get((i0 + di, j0 + dj), ()):
                        d = (rx[i] - x) ** 2 + (ry[i] - y) ** 2
                        if d < best:
                            best, bi, found = d, i, True
            if found and (rad - 1) * rcell > math.sqrt(best) and rad > 0:
                break
        if not found:
            for i in range(len(rx)):
                d = (rx[i] - x) ** 2 + (ry[i] - y) ** 2
                if d < best:
                    best, bi = d, i
        return bi, math.sqrt(best)

    osm = json.loads((BUILD / (rid + '-osm-buildings.json')).read_text())
    buildings = []
    matched = 0
    raw_near = 0
    for e in osm:
        tags = e.get('tags') or {}
        bt = tags.get('building', 'yes')
        if bt in SKIP:
            continue
        coords = []
        for lat, lon in e['ring']:
            x = (lon - lon0) * kx
            y = (lat - lat0) * ky
            if not coords or math.hypot(x - coords[-1][0], y - coords[-1][1]) > 0.3:
                coords.append([x, y])
        if len(coords) >= 2 and math.hypot(coords[0][0] - coords[-1][0], coords[0][1] - coords[-1][1]) < 0.5:
            coords = coords[:-1]
        if len(coords) < 3:
            continue
        cx = sum(c[0] for c in coords) / len(coords)
        cy = sum(c[1] for c in coords) / len(coords)
        i, d = nearest_route(cx, cy)
        if d > 85:
            continue
        raw_near += 1
        area = 0
        for k in range(len(coords)):
            x1, y1 = coords[k]
            x2, y2 = coords[(k + 1) % len(coords)]
            area += x1 * y2 - x2 * y1
        area = abs(area) / 2
        if area < 15 or area > 3500:
            continue
        if d < 5.5:
            continue
        hit = False
        for c in coords:
            best = 1e18
            for j in range(max(0, i - 40), min(len(rx), i + 41)):
                dd = (c[0] - rx[j]) ** 2 + (c[1] - ry[j]) ** 2
                if dd < best:
                    best = dd
            if best < 5.5 * 5.5:
                hit = True
                break
        if hit:
            continue
        coords = simplify(coords, 1.4 if area > 120 else 0.9)
        if len(coords) > 12:
            step = math.ceil(len(coords) / 12)
            coords = [coords[k] for k in range(0, len(coords), step)][:12]
        lat = lat0 + cy / ky
        lon = lon0 + cx / kx
        ee, nn = lv95(lat, lon)
        h = nearest_h(grid, cell, ee, nn)
        src = 0
        if h is not None:
            matched += 1
            src = 1
        else:
            fl = None
            for key in ('building:levels', 'levels'):
                if tags.get(key):
                    try:
                        fl = float(str(tags[key]).split(';')[0])
                        break
                    except Exception:
                        pass
            if fl is not None:
                h = max(3.0, min(28.0, fl * 2.85))
                src = 2
            elif bt in ('farm_auxiliary', 'barn', 'stable', 'cowshed'):
                h = 5.5
            elif bt in ('apartments', 'hotel'):
                h = 10.0
            elif bt in ('industrial', 'warehouse'):
                h = 8.0
            elif bt in ('church',):
                h = 12.0
            else:
                h = 6.5 if area > 100 else 5.5
        kind = 0
        if bt in ('farm_auxiliary', 'barn', 'stable', 'cowshed', 'farm'):
            kind = 1
        elif bt in ('apartments', 'hotel'):
            kind = 2
        elif bt in ('industrial', 'commercial', 'retail', 'warehouse', 'school', 'church'):
            kind = 3
        elif bt in ('residential', 'terrace', 'semidetached_house', 'detached', 'house', 'farm', 'cabin', 'hut'):
            kind = 0
        buildings.append({'cx': cx, 'cy': cy, 'coords': coords, 'h': h, 'kind': kind, 'lat': lat, 'lon': lon, 'src': src})

    vc = {}
    osm_box = {}
    for name, box in VILLAGES[rid].items():
        s, w, n, e = box
        c = 0
        raw = 0
        for b in buildings:
            if s <= b['lat'] <= n and w <= b['lon'] <= e:
                c += 1
        # OSM reference: every downloaded footprint whose centroid falls in the box
        # and within 85 m of the route, before corridor rejection. The placed count
        # is compared with the kept count; the raw box count is for the report.
        for e2 in osm:
            tags = e2.get('tags') or {}
            if tags.get('building', 'yes') in SKIP:
                continue
            ring = e2['ring']
            lat = sum(p[0] for p in ring) / len(ring)
            lon = sum(p[1] for p in ring) / len(ring)
            if not (s <= lat <= n and w <= lon <= e):
                continue
            x = (lon - lon0) * kx
            y = (lat - lat0) * ky
            _, d = nearest_route(x, y)
            if d <= 85:
                raw += 1
        vc[name] = c
        osm_box[name] = raw
        print(rid, 'village', name, 'kept', c, 'osm85', raw)

    blob = bytearray()
    skipped = 0
    for b in buildings:
        cx_m = int(round(b['cx']))
        cy_m = int(round(b['cy']))
        h_u = max(1, min(255, int(round(min(40.0, max(2.5, b['h'])) / 0.2))))
        coords = b['coords']
        n = min(15, len(coords))
        kind = b['kind'] & 3
        blob += struct.pack('<iiBB', cx_m, cy_m, h_u, n | (kind << 4))
        for k in range(n):
            dx = int(round(coords[k][0] - b['cx']))
            dy = int(round(coords[k][1] - b['cy']))
            if abs(dx) > 127 or abs(dy) > 127:
                skipped += 1
            blob += struct.pack('<bb', max(-127, min(127, dx)), max(-127, min(127, dy)))
    print(rid, 'buildings', len(buildings), 'near', raw_near, 'sb3d', matched,
          'blob', len(blob), 'clamped-verts', skipped)
    return {
        'fp': base64.b64encode(blob).decode('ascii'),
        'vc': vc,
        'osm': osm_box,
        'n': len(buildings),
        'matched': matched,
        'near': raw_near,
    }

def main():
    grid, cell = load_heights()
    gt = build_route('gotthard', grid, cell)
    bz = build_route('brienzersee', grid, cell)
    header = (
        '/* ========== v0.17.17: Gebäude Gotthard und Brienzersee/Thunersee ==========\n'
        '   Grundrisse: OSM building=* (ODbL). Höhen: swissBUILDINGS3D measuredHeight\n'
        '   wo vorhanden (© swisstopo, CC-BY), sonst OSM building:levels.\n'
        '   cx/cy als int32-Meter ab GPX-Start. */\n'
    )
    def obj(name, rec):
        return 'var %s={"f":32,"fp":"%s","vc":%s,"osm":%s};\n' % (
            name, rec['fp'], json.dumps(rec['vc'], separators=(',', ':')),
            json.dumps(rec['osm'], separators=(',', ':')))
    path = REPO / 'src/js/33-gfx-gpx-bauten-daten.js'
    path.write_text(header + obj('GT_BLD', gt) + obj('BZ_BLD', bz))
    stats = {'gotthard': {k: gt[k] for k in ('n', 'matched', 'near', 'vc', 'osm')},
             'brienzersee': {k: bz[k] for k in ('n', 'matched', 'near', 'vc', 'osm')}}
    (BUILD / 'stats.json').write_text(json.dumps(stats, indent=2))
    print('wrote', path, 'bytes', path.stat().st_size)

if __name__ == '__main__':
    main()
