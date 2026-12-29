// v0.16.124: Community-Server liefert SW-Precache-Assets; SW aktiviert trotz optionaler Gfx-Dateien
const { launch, sleep } = require('./lib-cdp');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8814;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v16124-sw-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 360))); };

function parseSwAssets(swSrc) {
  const core = [], gfx = [], all = [];
  const grab = (name, into) => {
    const re = new RegExp('const ' + name + '\\s*=\\s*\\[([\\s\\S]*?)\\];');
    const m = swSrc.match(re);
    if (!m) return;
    const reU = /'(\.\/[^']+)'/g; let x;
    while ((x = reU.exec(m[1]))) into.push(x[1].replace(/^\.\//, ''));
  };
  grab('CORE', core); grab('GFX', gfx); grab('ASSETS', all);
  const paths = all.length ? all : core.concat(gfx);
  return { core, gfx, paths: paths.filter((p, i, a) => a.indexOf(p) === i && p !== '') };
}

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p.startsWith('/') ? p : '/' + p }, r => {
      r.resume();
      r.on('end', () => res(r.statusCode));
    }).on('error', rej);
  });
}

(async () => {
  const sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  const srvJs = fs.readFileSync(path.join(REPO, 'server/server.js'), 'utf8');
  const docker = fs.readFileSync(path.join(REPO, 'Dockerfile'), 'utf8');
  const { core, gfx, paths } = parseSwAssets(sw);

  console.log('== Statisch ==');
  ok(/STATIC_PREFIX|assets\/'|vendor\/jsm\//.test(srvJs), 'server.js erlaubt assets/ und vendor/jsm/');
  ok(/\.jpg['"]:\s*['"]image\/jpeg/.test(srvJs) || /'\.jpg':\s*'image\/jpeg'/.test(srvJs), 'MIME .jpg = image/jpeg');
  ok(/model\/gltf\+json/.test(srvJs) && /model\/gltf-binary/.test(srvJs), 'MIME gltf/glb gesetzt');
  ok(/normalize|Traversal|startsWith\(root/.test(srvJs), 'Pfad-Normalisierung / Traversal-Schutz');
  ok(/COPY assets/.test(docker), 'Dockerfile kopiert assets/');
  ok(/const CORE\s*=/.test(sw) && /const GFX\s*=/.test(sw), 'sw.js trennt CORE und GFX');
  ok(/c\.addAll\(CORE/.test(sw) || /addAll\(CORE\.map/.test(sw), 'sw.js CORE per addAll');
  ok(/GFX\.map/.test(sw) && /\.catch\(/.test(sw), 'sw.js GFX einzeln mit catch');
  ok(core.length >= 5 && gfx.length >= 10, 'CORE/GFX Listen gefüllt', { core: core.length, gfx: gfx.length });

  const env = Object.assign({}, process.env, {
    PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1',
    APP_DIR: REPO, ALLOWED_ORIGINS: 'http://127.0.0.1:' + PORT
  });
  const srv = spawn('node', ['server.js'], { cwd: path.join(REPO, 'server'), env, stdio: 'ignore' });
  process.on('exit', () => { try { srv.kill(); } catch (e) {} });

  console.log('== Server GET Precache ==');
  let up = false;
  for (let i = 0; i < 50; i++) {
    try { const h = await get('/api/health'); if (h === 200) { up = true; break; } } catch (e) {}
    await sleep(100);
  }
  ok(up, 'server.js health erreichbar');

  const missing = [];
  for (const p of paths) {
    if (p === './' || p === '') {
      const st = await get('/');
      if (st !== 200) missing.push({ p: '/', st });
      continue;
    }
    const st = await get('/' + p);
    if (st !== 200) missing.push({ p, st });
  }
  ok(missing.length === 0, 'alle SW-Precache-Pfade HTTP 200', missing.slice(0, 8));

  /* Traversal darf nicht durchrutschen */
  const trav = await get('/assets/tex/../../server/server.js');
  ok(trav === 404, 'Traversal assets/../server → 404', trav);
  const trav2 = await get('/vendor/jsm/../../../etc/passwd');
  ok(trav2 === 404, 'Traversal vendor/jsm → 404', trav2);

  /* vendor/jsm muss für Fantasie-GLTF erreichbar sein */
  const gltfLoader = await get('/vendor/jsm/loaders/GLTFLoader.js');
  ok(gltfLoader === 200, 'vendor/jsm/loaders/GLTFLoader.js = 200', gltfLoader);

  console.log('== SW Aktivierung ==');
  const b = await launch(9430);
  await b.nav(SRV + '/?wiz=0', 1500);
  let ready = false, err = null;
  try {
    ready = await Promise.race([
      b.ev('navigator.serviceWorker.ready.then(function(){return true})'),
      sleep(15000).then(() => { throw new Error('serviceWorker.ready timeout 15s'); })
    ]);
  } catch (e) { err = String(e && e.message || e); }
  ok(!!ready && !err, 'serviceWorker.ready innerhalb 15s', err || ready);

  b.close();
  try { srv.kill(); } catch (e) {}
  console.log('== Ende == ' + (fails ? fails + ' FAIL von ' + n : 'OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
