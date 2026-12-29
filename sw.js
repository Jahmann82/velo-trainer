// IndoorWatt Service Worker – Offline-Cache mit Versionsnamen
const VERSION = '0.16.145';
const BUILD = 'dev';
const CACHE = 'indoorwatt-' + VERSION + '-' + BUILD;
/* Kern muss per addAll klappen – sonst aktiviert der SW nie (CI: run-test-v14). */
const CORE = ['./', './index.html', './manifest.json', './icons/icon-192.png', './icons/icon-512.png', './vendor/three.module.min.js'];
/* Gfx-Texturen einzeln; 404 darf die Aktivierung nicht blockieren.
   Fantasie-1024 als WebP; Asphalt/Rock-Face + Vendor-Ultra im Precache. */
const GFX = [
  './assets/tex/asphalt_diff_512.jpg', './assets/tex/asphalt_nor_512.jpg', './assets/tex/asphalt_rough_512.jpg',
  './assets/tex/grass_diff_512.jpg', './assets/tex/grass_nor_512.jpg', './assets/tex/roof_diff_512.jpg',
  './assets/tex/plaster_diff_512.jpg', './assets/tex/wood_diff_512.jpg', './assets/tex/leaf_diff_256.jpg',
  './assets/tex/rock_diff_512.jpg', './assets/tex/rock_nor_512.jpg', './assets/tex/sand_diff_512.jpg',
  './assets/tex/pine_leaves_384.png', './assets/tex/pine_bark_512.jpg', './assets/tex/tree_leaves_384.png',
  './assets/tex/bush_leaves_384.png', './assets/tex/rocks_red_512.jpg', './assets/tex/grass_tuft_384.png',
  './assets/tex/rock_boulder_dry_diff_512.jpg', './assets/tex/rock_boulder_dry_nor_512.jpg',
  './assets/tex/snow_diff_512.jpg', './assets/tex/pine_twig_diff_512.jpg',
  './assets/tex/grass_diff_1024.webp', './assets/tex/grass_nor_1024.webp', './assets/tex/grass_rough_1024.webp',
  './assets/tex/forest_leaves_diff_1024.webp', './assets/tex/forest_leaves_nor_1024.webp', './assets/tex/forest_leaves_rough_1024.webp',
  './assets/tex/rock_boulder_dry_diff_1024.webp', './assets/tex/rock_boulder_dry_nor_1024.webp', './assets/tex/rock_boulder_dry_rough_1024.webp',
  './assets/tex/bark_brown_diff_1024.webp', './assets/tex/bark_brown_nor_1024.webp', './assets/tex/bark_brown_rough_1024.webp',
  './assets/tex/asphalt_diff_1024.webp', './assets/tex/asphalt_nor_1024.webp', './assets/tex/asphalt_rough_1024.webp',
  './assets/tex/rock_face_diff_1024.webp', './assets/tex/rock_face_nor_1024.webp', './assets/tex/rock_face_rough_1024.webp', './assets/tex/rock_face_disp_1024.webp',
  './assets/tex/kloppenheim_06_puresky_1k.hdr',
  './assets/tex/water_nor_512.jpg', './assets/tex/hi_grass_diff_512.jpg', './assets/tex/hi_grass_nor_512.jpg',
  './assets/tex/hi_rock_diff_512.jpg',
  './assets/tex/hi_sand_diff_512.jpg', './assets/tex/hi_hill_diff_1024.webp', './assets/tex/hi_cliff_diff_1024.webp',
  './assets/tex/hi_sky_1024.webp', './assets/tex/hi_imp_a_1024.webp', './assets/tex/hi_imp_b_1024.webp',
  /* Ultra-Vendor (lazy geladen, aber offline im Cache) */
  './vendor/postprocessing/build/index.js', './vendor/n8ao/dist/N8AO.js',
  './vendor/jsm/loaders/RGBELoader.js', './vendor/jsm/postprocessing/Pass.js'
];
const ASSETS = CORE.concat(GFX);
self.addEventListener('install', e => {
  // cache: 'reload' umgeht den HTTP-Cache, sonst landet nach zwei schnellen Releases die alte App unter der neuen Version
  e.waitUntil(caches.open(CACHE).then(function (c) {
    return c.addAll(CORE.map(function (u) { return new Request(u, { cache: 'reload' }); })).then(function () {
      return Promise.all(GFX.map(function (u) {
        return c.add(new Request(u, { cache: 'reload' })).catch(function () { /* optional */ });
      }));
    });
  }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => (k.startsWith('indoorwatt-') || k.startsWith('velo-trainer-')) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skipWaiting') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const r = e.request;
  const u = new URL(r.url);
  // API-Aufrufe (Community-Server mit SERVE_APP) nie cachen: immer aktuell, Tokens nicht im Cache
  if (r.method !== 'GET' || u.origin !== location.origin || u.pathname.includes('/api/')) return;
  e.respondWith(caches.match(r, { ignoreSearch: r.mode === 'navigate' }).then(hit => hit || fetch(r).then(res => {
    if (res.ok && res.type === 'basic') { const cp = res.clone(); caches.open(CACHE).then(c => c.put(r, cp)); }
    return res;
  }).catch(() => r.mode === 'navigate' ? caches.match('./index.html') : Response.error())));
});
