#!/usr/bin/env python3
"""Build Rüetschberg building footprints from OSM (ODbL) + swissBUILDINGS3D heights (© swisstopo).

Writes a compact payload into src/js/33-gfx-gpx-ruetschberg-daten.js (RB_GEO.fp / RB_GEO.vc).
"""
import base64, json, math, os, re, struct, zipfile
from pathlib import Path

REPO = str(Path(__file__).resolve().parents[1])
BUILD = os.environ.get('RB_BUILD', '/tmp/rb-build')

route = json.load(open(BUILD + '/route.json'))
lat0, lon0 = route['lat0'], route['lon0']
kx, ky = route['kx'], route['ky']
rx, ry = route['x'], route['y']

def lv95(lat, lon):
  p = (lat * 3600 - 169028.66) / 10000
  l = (lon * 3600 - 26782.5) / 10000
  e = 2600072.37 + 211455.93 * l - 10938.51 * l * p - 0.36 * l * p * p - 44.54 * l ** 3
  n = 1200147.07 + 308807.95 * p + 3745.25 * l * l + 76.63 * p * p - 194.56 * l * l * p + 119.79 * p ** 3
  return e, n

e0, n0 = lv95(lat0, lon0)

pat_mh = re.compile(rb'<[^>]*measuredHeight[^>]*>([^<]+)</[^>]*measuredHeight>')
pat_pos = re.compile(rb'<gml:posList[^>]*>([^<]+)</gml:posList>')
pat_end = re.compile(rb'</bldg:Building>')

def parse_zip(path):
  out = []
  z = zipfile.ZipFile(path)
  name = z.namelist()[0]
  f = z.open(name)
  carry = b''
  WINDOW = 4 * 1024 * 1024
  while True:
    data = f.read(WINDOW)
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
      nums = pm.group(1).split()
      try:
        coords = [float(x) for x in nums]
      except Exception:
        continue
      if len(coords) < 6:
        continue
      if len(coords) % 3 == 0:
        xs, ys = coords[0::3], coords[1::3]
      else:
        xs, ys = coords[0::2], coords[1::2]
      out.append((sum(xs) / len(xs), sum(ys) / len(ys), h))
  print(os.path.basename(path), len(out))
  return out

paths = sorted(p for p in os.listdir(BUILD) if p.startswith('swissbuildings3d_3_0_2019_') and p.endswith('.zip'))
# Prefer the properly named downloads; also accept t32.zip as 1073-32
heights = []
for p in paths:
  heights.extend(parse_zip(os.path.join(BUILD, p)))
if os.path.exists(BUILD + '/t32.zip') and not any('1073-32' in p for p in paths):
  heights.extend(parse_zip(BUILD + '/t32.zip'))
print('total sb3d', len(heights))

# Grid index for nearest height match (LV95 metres)
CELL = 40.0
grid = {}
for e, n, h in heights:
  key = (int(e // CELL), int(n // CELL))
  grid.setdefault(key, []).append((e, n, h))

def nearest_h(e, n, lim=35.0):
  best = None
  bi = lim * lim
  i0, j0 = int(e // CELL), int(n // CELL)
  for di in (-1, 0, 1):
    for dj in (-1, 0, 1):
      for ee, nn, hh in grid.get((i0 + di, j0 + dj), ()):
        d = (ee - e) ** 2 + (nn - n) ** 2
        if d < bi:
          bi = d
          best = hh
  return best

# OSM near-route buildings
near = json.load(open(BUILD + '/near.json'))
# Also rebuild from OSM with kind filter consistency
osm = json.load(open('/tmp/rb-osm.json'))
ways = [e for e in osm['elements'] if e.get('type') == 'way' and e.get('geometry') and len(e['geometry']) >= 3]
SKIP = {'roof', 'ruins', 'demolished', 'construction', 'no', 'bridge', 'garage', 'garages', 'carport', 'shed', 'greenhouse', 'container', 'kiosk'}

def nearest_route(x, y):
  best = 1e18
  bi = 0
  for i in range(len(rx)):
    d = (rx[i] - x) ** 2 + (ry[i] - y) ** 2
    if d < best:
      best = d
      bi = i
  return bi, math.sqrt(best)

def simplify(coords, tol=1.2):
  """Ramer-Douglas-Peucker lite for closed rings."""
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

buildings = []
matched = 0
for e in ways:
  tags = e.get('tags') or {}
  bt = tags.get('building', 'yes')
  if bt in SKIP:
    continue
  g = e['geometry']
  coords = []
  for p in g:
    x = (p['lon'] - lon0) * kx
    y = (p['lat'] - lat0) * ky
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
  area = 0
  for k in range(len(coords)):
    x1, y1 = coords[k]
    x2, y2 = coords[(k + 1) % len(coords)]
    area += x1 * y2 - x2 * y1
  area = abs(area) / 2
  if area < 15 or area > 3500:
    continue
  # corridor: reject if centroid or any vertex is inside ~road+1.2 m (runtime uses roadHalf)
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
    # keep every n-th
    step = math.ceil(len(coords) / 12)
    coords = [coords[k] for k in range(0, len(coords), step)][:12]
  # height
  lat = lat0 + cy / ky
  lon = lon0 + cx / kx
  ee, nn = lv95(lat, lon)
  h = nearest_h(ee, nn)
  src = 0  # estimated
  if h is not None:
    matched += 1
    src = 1  # swissBUILDINGS3D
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
      src = 2  # OSM levels
    else:
      # type defaults
      if bt in ('farm_auxiliary', 'barn', 'stable', 'cowshed'):
        h = 5.5
      elif bt in ('apartments',):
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
  elif bt in ('apartments', 'residential', 'terrace', 'semidetached_house'):
    kind = 2
  elif bt in ('industrial', 'commercial', 'retail', 'warehouse', 'school', 'church'):
    kind = 3
  buildings.append({
    'cx': cx, 'cy': cy, 'd': d, 'i': i, 'coords': coords, 'area': area,
    'h': h, 'kind': kind, 'src': src, 'bt': bt
  })

print('buildings', len(buildings), 'sb3d matched', matched, f'{100*matched/max(1,len(buildings)):.1f}%')

# Village boxes along the loop (WGS84), tuned to the settlements the route passes
villages = {
  'eschlikon': (47.455, 8.950, 47.470, 8.972),
  'balterswil': (47.448, 8.930, 47.460, 8.950),
  'bichelsee': (47.445, 8.905, 47.458, 8.930),
  'aadorf': (47.478, 8.890, 47.500, 8.920),
  'ruetschberg': (47.468, 8.920, 47.490, 8.950),
}
vc = {}
for name, box in villages.items():
  s, w, n, e = box
  c = 0
  for b in buildings:
    lat = lat0 + b['cy'] / ky
    lon = lon0 + b['cx'] / kx
    if s <= lat <= n and w <= lon <= e:
      c += 1
  vc[name] = c
  print('village', name, c)

# Encode: for each building
# int16 cx_m, cy_m (metres local, east/north), uint8 h/0.2m, uint8 (nverts | kind<<4),
# then int8 dx_m, dy_m relative to centroid. Local north becomes -z in 3D.
blob = bytearray()
for b in buildings:
  cx_m = int(round(b['cx']))
  cy_m = int(round(b['cy']))
  if not (-32768 <= cx_m <= 32767 and -32768 <= cy_m <= 32767):
    continue
  h_u = int(round(min(40.0, max(2.5, b['h'])) / 0.2))
  h_u = max(1, min(255, h_u))
  coords = b['coords']
  n = min(15, len(coords))
  kind = b['kind'] & 3
  blob += struct.pack('<hhBB', cx_m, cy_m, h_u, n | (kind << 4))
  for k in range(n):
    dx = int(round(coords[k][0] - b['cx']))
    dy = int(round(coords[k][1] - b['cy']))
    blob += struct.pack('<bb', max(-127, min(127, dx)), max(-127, min(127, dy)))

b64 = base64.b64encode(blob).decode('ascii')
print('blob bytes', len(blob), 'b64', len(b64))

# Rewrite RB_GEO keeping lake/rw/hw/lv
path = REPO + '/src/js/33-gfx-gpx-ruetschberg-daten.js'
txt = open(path).read()
lake = re.search(r'"lake":"([^"]+)"', txt).group(1)
rw = re.search(r'"rw":(\[[0-9,]+\])', txt).group(1)
hw = re.search(r'"hw":(\[[0-9,]+\])', txt).group(1)
header = (
  '/* ========== v0.17.9: Geodaten Rüetschberg-Runde (OSM ODbL + swissALTI3D/SWISSIMAGE/swissBUILDINGS3D © swisstopo) ==========\n'
  '   Route: BRouter/OSM (ODbL). Höhen und Orthofoto: © swisstopo.\n'
  '   Bichelsee-Ufer: OSM natural=water. Gebäude-Grundrisse: OSM building=* (ODbL).\n'
  '   Gebäudehöhen: swissBUILDINGS3D measuredHeight wo vorhanden (CC-BY swisstopo), sonst OSM building:levels. */\n'
  '/* lv = echte Seehöhe Bichelsee (~590 m ü. M., swissALTI3D-Median im OSM-Polygon), nicht Fahrbahnhöhe */\n'
)
obj = 'var RB_GEO={"lv":590.2,"fp":"%s","vc":%s,"lake":"%s","rw":%s,"hw":%s};\n' % (
  b64, json.dumps(vc, separators=(',', ':')), lake, rw, hw)
open(path, 'w').write(header + obj)
open(BUILD + '/vc.json', 'w').write(json.dumps(vc, indent=2))
open(BUILD + '/stats.json', 'w').write(json.dumps({
  'n': len(buildings), 'matched': matched, 'blob': len(blob), 'vc': vc
}, indent=2))
print('wrote', path)
print('stats', len(buildings), matched, vc)
