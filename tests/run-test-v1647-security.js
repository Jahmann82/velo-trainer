// v0.16.47: Security-Hardening – XSS bei Importen/Backups, Sicherheits-Header/CSP, Docker-Port, TV-Installer
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http'), { spawn, execSync } = require('child_process');
const REPO = process.env.REPO || require('path').resolve(__dirname, '..');
const APP_PORT = 8797;      // echter Community-Server (server/server.js) mit Sicherheits-Headern
const STATIC_PORT = 8796;   // statischer Server, der die Header aus server/Caddyfile nachbildet
let fails = 0, checks = 0;
const ok = (c, m) => { checks++; console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

const P_IMG = '<img src=x onerror="window.__xss=1">';
const P_SVG = '<svg/onload="window.__xss=1">';
const P_SCR = '"><script>window.__xss=1</script>';
const PAYLOADS = [P_IMG, P_SVG, P_SCR];

function parseCaddyHeaders() {
  const c = rd('server/Caddyfile'); const h = {};
  const blk = c.match(/header\s*\{([\s\S]*?)\}/);
  if (!blk) return h;
  blk[1].split('\n').forEach(l => { const m = l.trim().match(/^(-?[A-Za-z-]+)\s*(?:"([^"]*)")?$/); if (m) h[m[1]] = m[2] || ''; });
  return h;
}
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.gpx': 'application/gpx+xml', '.md': 'text/markdown; charset=utf-8' };
function startStatic(headers) {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname); if (p === '/') p = '/index.html';
    const f = path.join(REPO, p);
    fs.readFile(f, (e, d) => { const hh = Object.assign({}, headers); if (e) { res.writeHead(404, hh); return res.end('x'); } hh['Content-Type'] = MIME[path.extname(f)] || 'application/octet-stream'; res.writeHead(200, hh); res.end(d); });
  });
  return new Promise(r => srv.listen(STATIC_PORT, '127.0.0.1', () => r(srv)));
}
function get(port, p) { return new Promise((res, rej) => { http.get({ host: '127.0.0.1', port, path: p }, r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ status: r.statusCode, h: r.headers, b })); }).on('error', rej); }); }

// DOM-Prüfung: keine eingeschleusten Knoten, kein Handler-Attribut
const ENC_GPX = (() => { const pts = []; for (let i = 0; i < 40; i++) pts.push([46.63 + i * 0.001, 8.59 + i * 0.001, 1400 + i * 5]); const a = [], q = [0, 0, 0]; pts.forEach(x => { const r = [Math.round(x[0] * 1e5), Math.round(x[1] * 1e5), Math.round(x[2] * 10)]; a.push(r[0] - q[0], r[1] - q[1], r[2] - q[2]); q[0] = r[0]; q[1] = r[1]; q[2] = r[2]; }); return a.join(','); })();
const SCAN = `(function(){var bad=[];document.querySelectorAll('script,img,svg,iframe,object,embed').forEach(function(n){if(n.tagName==='SCRIPT'&&!n.textContent.includes('window.__xss'))return;var s=n.outerHTML||'';if(/__xss/.test(s)||(n.tagName==='IMG'&&/onerror/.test(s)))bad.push(n.tagName)});document.querySelectorAll('*').forEach(function(n){for(var i=0;i<n.attributes.length;i++){var a=n.attributes[i];if(/^on/i.test(a.name)&&/__xss/.test(a.value))bad.push(n.tagName+'@'+a.name)}});return JSON.stringify({xss:window.__xss,bad:bad})})()`;

async function scan(b, label) {
  await sleep(250);
  const r = JSON.parse(await b.ev(SCAN));
  ok(r.xss === undefined && r.bad.length === 0, label + ' – kein XSS (window.__xss=' + r.xss + ', Knoten: ' + (r.bad.join(',') || 'keine') + ')');
  return r;
}
async function setFiles(b, selector, files) {
  const doc = await b.send('DOM.getDocument', { depth: -1 });
  const q = await b.send('DOM.querySelector', { nodeId: doc.result.root.nodeId, selector });
  await b.send('DOM.setFileInputFiles', { nodeId: q.result.nodeId, files });
}

(async () => {
  const procs = [];
  const idx = rd('index.html');
  // ---------- Statische Prüfungen ----------
  console.log('\n== Statisch ==');
  ok(/var ANT_NETWORK_KEY\s*=\s*null\s*;/.test(idx), 'ANT_NETWORK_KEY=null');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = rd('sw.js').match(/const VERSION = '(0\.1[6-9]\.\d+)'/); ok(!!(mIdx && mSw && mIdx[1] === mSw[1]), 'Version synchron in index.html & sw.js (' + (mIdx && mIdx[1]) + ')');
  ok(/function escHtml\(s\)/.test(idx) && /&#39;/.test(idx), 'zentrale Escape-Funktion escHtml vorhanden');
  const meta = (idx.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/) || [])[1] || '';
  ok(/default-src 'self'/.test(meta) && /object-src 'none'/.test(meta), 'CSP als Meta-Tag in index.html');
  ok(!/new Function\(/.test(idx), 'kein new Function (CSP ohne unsafe-eval möglich)');

  const srvJs = rd('server/server.js'), cad = parseCaddyHeaders();
  const cspSrv = (srvJs.match(/const CSP = "([^"]+)"/) || [])[1] || '';
  for (const [n, csp] of [['server.js', cspSrv], ['Caddyfile', cad['Content-Security-Policy'] || '']]) {
    ok(/default-src 'self'/.test(csp) && /frame-ancestors 'none'/.test(csp) && /object-src 'none'/.test(csp) && /base-uri 'self'/.test(csp) && /form-action 'self'/.test(csp) && !/unsafe-eval/.test(csp), 'CSP in ' + n + ' restriktiv inkl. frame-ancestors \'none\'');
  }
  ok(cad['X-Frame-Options'] === 'DENY' && cad['X-Content-Type-Options'] === 'nosniff' && /strict-origin|no-referrer/.test(cad['Referrer-Policy'] || ''), 'Caddyfile: X-Frame-Options DENY, nosniff, Referrer-Policy');
  ok(/camera=\(\)/.test(cad['Permissions-Policy'] || '') && /bluetooth=\(self\)/.test(cad['Permissions-Policy'] || '') && /usb=\(self\)/.test(cad['Permissions-Policy'] || ''), 'Caddyfile: Permissions-Policy (Kamera aus, Bluetooth/USB erlaubt)');

  const dc = rd('docker-compose.yml');
  const portLines = dc.split('\n').filter(l => /^\s*-\s*"?[^"]*:8787"?\s*$/.test(l) && !/^\s*#/.test(l));
  ok(portLines.length === 1 && /127\.0\.0\.1/.test(portLines[0]) && !/0\.0\.0\.0/.test(portLines[0]), 'docker-compose.yml: 8787 an 127.0.0.1 gebunden (' + portLines.map(s => s.trim()).join(' ') + ')');
  ok(!/"?8787:8787"?/.test(dc.replace(/^\s*#.*$/gm, '')), 'docker-compose.yml: kein nacktes 8787:8787');
  try { const y = JSON.parse(execSync('python3 -c "import yaml,json;print(json.dumps(yaml.safe_load(open(\'docker-compose.yml\'))))"', { cwd: REPO }).toString()); const pp = y.services.community.ports[0]; ok(/^\$\{BIND:-127\.0\.0\.1\}:/.test(pp), 'docker-compose.yml YAML gültig, Port-Mapping ' + pp); } catch (e) { ok(false, 'docker-compose.yml YAML: ' + e.message); }

  const files = execSync("git ls-files", { cwd: REPO }).toString().split('\n').filter(Boolean);
  const badCurl = [];
  for (const f of files) { if (/\.(png|gpx|gz|zip)$/.test(f) || f.startsWith('vendor/')) continue; const t = rd(f); t.split('\n').forEach((l, i) => { if (/curl[^|\n]*\|\s*(sudo\s+)?(bash|sh)\b/.test(l)) badCurl.push(f + ':' + (i + 1)); }); }
  ok(badCurl.length === 0, 'keine ungeprüfte Pipe-Installation per curl mehr im Repo ' + (badCurl.join(', ') || ''));
  let shaOk = false; try { execSync('sha256sum -c install-tv-pc.sh.sha256', { cwd: REPO }); shaOk = true; } catch (e) {}
  ok(shaOk, 'install-tv-pc.sh.sha256 passt zu install-tv-pc.sh');
  ok(/sha256sum -c install-tv-pc\.sh\.sha256/.test(rd('INSTALL.md')) && /raw\.githubusercontent\.com\/Jahmann82\/velo-trainer\/\$REF\//.test(rd('INSTALL.md')), 'INSTALL.md: gepinnter Download + sha256sum -c dokumentiert');

  // ---------- Server starten ----------
  const dataDir = fs.mkdtempSync('/tmp/iw1647-');
  let up = false; try { up = (await get(APP_PORT, '/api/health')).status === 200; } catch (e) {}
  if (!up) { const p = spawn('node', ['server/server.js'], { cwd: REPO, env: Object.assign({}, process.env, { DATA_DIR: dataDir, PORT: String(APP_PORT), SERVE_APP: '1', STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '' }), stdio: 'ignore' }); procs.push(p); await sleep(1200); }
  const caddyH = {}; Object.keys(cad).forEach(k => { if (!k.startsWith('-')) caddyH[k] = cad[k]; });
  const st = await startStatic(caddyH);

  console.log('\n== Header ==');
  for (const p of ['/', '/index.html', '/sw.js', '/api/health', '/gibtsnicht']) {
    const r = await get(APP_PORT, p); const h = r.h;
    ok(/frame-ancestors 'none'/.test(h['content-security-policy'] || '') && h['x-frame-options'] === 'DENY' && h['x-content-type-options'] === 'nosniff' && h['referrer-policy'] === 'strict-origin-when-cross-origin' && /bluetooth=\(self\)/.test(h['permissions-policy'] || ''), 'server.js ' + p + ' (' + r.status + '): CSP+frame-ancestors, XFO, nosniff, Referrer, Permissions');
  }

  // ---------- Browser ----------
  const b = await launch(9537, { w: 1280, h: 720 });
  const cspViol = [], logs = [];
  try {
    await b.send('DOM.enable');
    await b.send('Log.enable');
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: "window.__csp=[];document.addEventListener('securitypolicyviolation',function(e){window.__csp.push(e.violatedDirective+' '+e.blockedURI)});" });
    const base = 'http://127.0.0.1:' + APP_PORT + '/index.html';
    await b.nav(base + '?wiz=0&sim=1&auto=0', 2200);
    await b.ev("localStorage.clear();true");
    await b.nav(base + '?wiz=0&sim=1&auto=0', 2200);
    const v = JSON.parse(await b.ev("JSON.stringify({v:VERSION,ant:ANT_NETWORK_KEY})"));
    ok(/^v0\.1[6-9]\.\d+$/.test(v.v) && v.ant === null, 'App geladen: ' + v.v + ', ANT_NETWORK_KEY=' + v.ant);

    // XSS- und CSP-Prüfungen als eingeladenes Mitglied ausführen; die Einladungspflicht bleibt aktiv
    ok(await b.ev("show('home');curScreen==='community'&&!!document.getElementById('comGate')&&!comOn()"), 'Ohne Einladung bleibt die App gesperrt');
    const appSrv = 'http://127.0.0.1:' + APP_PORT;
    const adminToken = fs.readFileSync(path.join(dataDir, 'admin-token.txt'), 'utf8').trim();
    const post = async (p, body, token) => {
      const r = await fetch(appSrv + p, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json' }, token ? { Authorization: 'Bearer ' + token } : {}), body: JSON.stringify(body) });
      if (!r.ok) throw new Error(p + ': HTTP ' + r.status);
      return r.json();
    };
    const invite = await post('/api/admin/invite', {}, adminToken);
    const member = await post('/api/join', { code: invite.code, name: 'Sicherheitstest', label: 'Test' });
    const login = async () => {
      await b.ev("comSave({url:" + JSON.stringify(appSrv) + ",token:" + JSON.stringify(member.token) + ",user:" + JSON.stringify(member.user) + ",sent:{},serveApp:1});save('vt.syncUid'," + Number(member.user.id) + ");true");
      await b.nav(base + '?wiz=0&sim=1&auto=0', 2200);
    };
    await login();
    ok(await b.ev("comOn()&&curScreen==='home'"), 'Eingeladenes Mitglied erreicht die Startseite');

    console.log('\n== XSS: Datei-Importe ==');
    const tmp = fs.mkdtempSync('/tmp/iw1647f-');
    const zwo = n => '<?xml version="1.0"?><workout_file><name>' + n.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;') + '</name><workout><SteadyState Duration="300" Power="0.7"/></workout></workout_file>';
    const erg = n => '[COURSE HEADER]\nDESCRIPTION = ' + n + '\nFTP = 250\nMINUTES WATTS\n[END COURSE HEADER]\n[COURSE DATA]\n0 150\n5 200\n10 150\n[END COURSE DATA]\n';
    const filesToImport = [];
    PAYLOADS.forEach((p, i) => {
      const z = path.join(tmp, 'z' + i + '.zwo'); fs.writeFileSync(z, zwo(p)); filesToImport.push(z);
      const e = path.join(tmp, (i ? 'm' : 'e') + i + (i ? '.mrc' : '.erg')); fs.writeFileSync(e, erg(p)); filesToImport.push(e);
    });
    // legitime Namen
    const lz = path.join(tmp, 'legit.zwo'); fs.writeFileSync(lz, zwo('Sweet Spot 3×8')); filesToImport.push(lz);
    const le = path.join(tmp, 'legit.erg'); fs.writeFileSync(le, erg('Kurz & knackig')); filesToImport.push(le);
    for (const f of filesToImport) { await setFiles(b, '#fileIn', [f]); await sleep(500); }
    const woNames = JSON.parse(await b.ev("JSON.stringify(customWos().map(function(w){return w.name}))"));
    ok(woNames.length >= 8, 'Workouts importiert: ' + woNames.length + ' → ' + JSON.stringify(woNames));
    await b.ev("ED.cur=null;show('editor')");
    await scan(b, 'Editor-Liste (#editor)');
    const edTxt = await b.ev("document.getElementById('editor').textContent");
    ok(edTxt.includes(P_SVG) && edTxt.includes('Sweet Spot 3×8') && edTxt.includes('Kurz & knackig'), 'Editor-Liste zeigt Payload als Text & legitime Namen exakt');
    for (const id of woNames.length ? JSON.parse(await b.ev("JSON.stringify(customWos().map(function(w){return w.id}))")) : []) {
      await b.ev("ED.cur=customWos().filter(function(w){return w.id===" + JSON.stringify(id) + "})[0];renderEditor()");
      await scan(b, 'Editor-Detail ' + id);
    }
    await b.ev("ED.cur=null;SEL.mode='erg';show('setup')");
    await scan(b, 'Setup (#setup) mit importierten Workouts');
    const setupTxt = await b.ev("document.getElementById('woRow').textContent");
    ok(setupTxt.includes('Sweet Spot 3×8'), 'Setup zeigt «Sweet Spot 3×8» korrekt');

    // GPX-Import (Name wird beim Import bereinigt) + GPX aus Backup (unbereinigt)
    const g = path.join(tmp, 'x.gpx'); fs.writeFileSync(g, rd('routes/gotthardpass-andermatt-airolo.gpx').replace(/<name>[^<]*<\/name>/g, '<name>' + P_SVG.replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;') + '</name>'));
    await setFiles(b, '#gpxIn', [g]); await sleep(900);

    // Backup mit bösartigen Namen: Workouts, Fahrten, GPX, Builder-Workouts, Geräte
    const now = new Date().toISOString();
    const evilRide = (p, i) => ({ id: 'evil' + i, date: now, route: p, wo: p, mode: 'erg', t: 1200, dist: 10000, avgP: 200, np: 210, avgHr: 140, elev: 100, tss: 40, segs: [{ n: p, t: 60, avgP: 200 }] });
    const backup = { app: 'IndoorWatt', schema: 1, version: '0.16.47', exportedAt: now, data: {
      'vt.rides': JSON.stringify(PAYLOADS.map(evilRide)),
      'vt.wos': JSON.stringify(PAYLOADS.map((p, i) => ({ id: 'bk' + i + '"><img src=x onerror=window.__xss=1>', name: p, src: p, steps: [{ d: 300, p: 0.7 }] }))),
      'vt_custom_wo_v1': JSON.stringify([{ id: 'bkw0', name: P_IMG, desc: P_SVG, steps: [{ d: 300, p: 0.7 }] }]),
      'vt.gpx': JSON.stringify(PAYLOADS.map((p, i) => ({ id: i === 2 ? 'gpx_x" onmouseover="window.__xss=1' : 'gpx_evil' + i, name: p, d: ENC_GPX, t: Date.now() }))),
      'vt.devs': JSON.stringify({ cp: { id: 'd1', name: P_IMG } })
    } };
    const imp = await b.ev("(function(){try{var r=VT.importData(" + JSON.stringify(JSON.stringify(backup)) + ");return 'ok '+JSON.stringify(r).slice(0,120)}catch(e){return 'ERR '+e.message}})()");
    ok(String(imp).startsWith('ok'), 'Backup mit Payloads geladen: ' + imp);
    await b.nav(base + '?wiz=0&sim=1&auto=0', 2200); // Neuladen, damit vt.gpx aus dem Speicher gelesen wird
    const gpxIds = JSON.parse(await b.ev("JSON.stringify(Object.keys(ROUTES).filter(function(k){return /^gpx_/.test(k)}))"));
    ok(!gpxIds.some(k => /["'<>\s]/.test(k)), 'GPX-IDs aus Backup geprüft: ' + JSON.stringify(gpxIds));

    await b.ev("show('home')"); await scan(b, 'Startseite (#home)');
    const homeTxt = await b.ev("document.getElementById('home').textContent");
    ok(/<svg|<img|">/.test(homeTxt), 'Startseite zeigt Payload als sichtbaren Text');
    await b.ev("show('setup')"); await scan(b, 'Setup (#setup) Routen');
    const routeTxt = await b.ev("document.getElementById('routeRow').textContent");
    ok(routeTxt.includes('Gotthardpass (Andermatt – Airolo)'), 'Routen-Auswahl zeigt «Gotthardpass (Andermatt – Airolo)» korrekt');
    for (const gid of gpxIds) {
      await b.ev("SEL.route=" + JSON.stringify(gid) + ";renderSetup()");
      await scan(b, 'Setup mit GPX-Route ' + gid + ' (Löschknopf)');
    }
    await b.ev("SEL.route='coast';ED.cur=null;show('editor')"); await scan(b, 'Editor nach Backup');
    await b.ev("show('history')"); await scan(b, 'Verlauf (#history)');
    await b.ev("show('boards')"); await scan(b, 'Bestenliste (#boards)');
    await b.ev("show('sensors')"); await scan(b, 'Sensoren (#sensors, gemerkte Geräte)');
    for (let i = 0; i < 3; i++) {
      await b.ev("DET.id='evil" + i + "';show('detail')"); await scan(b, 'Detail (#detail) evil' + i);
    }
    const detTxt = await b.ev("document.getElementById('detail').textContent");
    ok(/<svg|<img|">/.test(detTxt), 'Detail zeigt Payload als sichtbaren Text');
    // Ride + Summary mit bösartiger Route / Workout
    if (gpxIds.length) {
      await b.ev("VT.startRide({mode:'free',route:" + JSON.stringify(gpxIds[0]) + "});R.cd=0;true");
      await sleep(1500); await scan(b, 'Fahrt (#ride) auf GPX-Route aus Backup');
      await b.ev("VT.endRide(true);true"); await sleep(1200);
      await scan(b, 'Abschluss (#summary)');
    }
    const evilWo = await b.ev("(function(){var l=woList('erg');for(var i=0;i<l.length;i++)if(/[<>]/.test(l[i].name))return l[i].id;return ''})()");
    if (evilWo) {
      await b.ev("VT.startRide({mode:'erg',route:'coast',wo:" + JSON.stringify(evilWo) + "});R.cd=0;true");
      await sleep(1500); await scan(b, 'Fahrt (#ride) mit importiertem Workout');
      await b.ev("VT.endRide(true);true"); await sleep(1200);
      await scan(b, 'Abschluss (#summary) Workout');
    } else ok(false, 'bösartiges Workout für Fahrt gefunden');

    // ---------- CSP / 3D / Downloads ----------
    console.log('\n== CSP & Header im Browser ==');
    await b.ev("localStorage.clear();true");
    for (const [nm, port] of [['server.js-Header', APP_PORT], ['Caddy-Header', STATIC_PORT]]) {
      const u = 'http://127.0.0.1:' + port + '/index.html';
      await b.nav(u + '?wiz=0&sim=1&auto=0', 2200);
      await b.ev("localStorage.clear();true");
      await b.nav(u + '?wiz=0&sim=1&auto=0', 2500);
      if (port === APP_PORT) await login();
      const sw = await b.ev("navigator.serviceWorker ? navigator.serviceWorker.getRegistration().then(function(r){return r?'registered':'none'}) : 'unsupported'");
      // 2D freie Fahrt
      await b.ev("VT.startRide({mode:'free',route:'coast'});R.cd=0;true"); await sleep(2500);
      // Downloads
      const dl = await b.ev("(function(){try{var r={id:'t1',date:new Date().toISOString(),route:'Küste',mode:'free',t:600,dist:5000,avgP:180,np:190,tss:20};return 'ok'}catch(e){return 'ERR '+e.message}})()");
      await b.ev("VT.endRide(true);true"); await sleep(1200);
      const exp = await b.ev("(function(){try{var n=0;var oc=HTMLAnchorElement.prototype.click;HTMLAnchorElement.prototype.click=function(){if(this.download)n++;};try{if(typeof VT.exportData==='function')VT.exportData()}catch(e){}try{var bs=document.querySelectorAll('#summary button');bs.forEach(function(x){if(/TCX|FIT/.test(x.textContent))x.click()})}catch(e){}HTMLAnchorElement.prototype.click=oc;return 'downloads '+n}catch(e){return 'ERR '+e.message}})()");
      // Workout 2D
      await b.ev("show('setup');VT.startRide({mode:'erg',route:'alp',wo:(woList('erg')[0]||{}).id});R.cd=0;true"); await sleep(2500);
      await b.ev("VT.endRide(true);true"); await sleep(800);
      // 3D
      await b.ev("show('setup');S.v3d=1;VT.startRide({mode:'free',route:'alp'});R.cd=0;true");
      let t3 = 0; for (let i = 0; i < 30; i++) { t3 = await b.ev("T3.st"); if (t3 >= 2) break; await sleep(300); }
      await sleep(2500);
      const gl = await b.ev("(function(){var c=document.getElementById('gl');return c&&c.style.display!=='none'?'sichtbar':'nein'})()");
      ok(t3 === 2, nm + ': Three.js per dynamischem import() geladen (T3.st=' + t3 + ', 3D-Canvas ' + gl + ')');
      await b.ev("VT.endRide(true);true"); await sleep(800);
      for (const s of ['home', 'setup', 'history', 'stats', 'settings', 'sensors']) { await b.ev("show('" + s + "')"); await sleep(300); }
      const cv = JSON.parse(await b.ev("JSON.stringify(window.__csp||[])"));
      ok(cv.length === 0, nm + ': 0 CSP-Verletzungen ' + JSON.stringify(cv) + ' · SW: ' + sw + ' · ' + exp);
    }
    const errs = b.errors.filter(e => !/favicon/.test(e));
    ok(errs.length === 0, '0 JS-/Console-Fehler (' + errs.length + ')');
    if (errs.length) console.log(errs.slice(0, 10));
  } catch (e) { ok(false, 'Ausnahme: ' + (e && e.stack || e)); }
  finally { await b.close(); st.close(); procs.forEach(p => { try { p.kill(); } catch (e) {} }); }
  console.log('\nSECURITY SUMMARY: checks=' + checks + ' fails=' + fails);
  process.exit(fails ? 1 : 0);
})();

// GPX-Punkte aus einer vorhandenen gespeicherten Route ableiten: einfache Punktliste im Format von encPts
