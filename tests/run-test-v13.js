// v0.13-Test: QR-Pairing TV <-> Handy mit 3 simulierten Nutzern, SERVE_APP-Modus
const { launch, sleep } = require('./lib-cdp');
const { spawn } = require('child_process'); const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
const PORT = 8797, SRV = 'http://127.0.0.1:' + PORT, DATA = '/tmp/vt-pair-test-' + Date.now(), SDIR = __dirname + '/../server';
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1', CLI_URL: SRV, ALLOWED_ORIGINS: 'http://localhost:8765' });
async function api(p, o = {}) { const h = { 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token; const r = await fetch(SRV + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})), text: null }; }
const cv2decode = (f) => { try { return execPy(f); } catch (e) { return ''; } };
function execPy(f) { return require('child_process').execFileSync('python3', ['-c', "import sys,cv2;im=cv2.imread(sys.argv[1]);print(cv2.QRCodeDetector().detectAndDecode(im)[0])", f]).toString().trim(); }
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
  const page = await fetch(SRV + '/'); const html = await page.text();
  ok('SERVE_APP: Server liefert index.html', page.status === 200 && /IndoorWatt/.test(html));
  ok('SERVE_APP: sw.js und manifest', (await fetch(SRV + '/sw.js')).status === 200 && (await fetch(SRV + '/manifest.json')).status === 200);
  ok('SERVE_APP: keine fremden Dateien', (await fetch(SRV + '/server/server.js')).status === 404 && (await fetch(SRV + '/../etc/passwd')).status !== 200);
  const admin = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  // Nutzer 1 (Admin) tritt im Handy bei
  const phone = await launch(9382); await phone.size(412, 891, 2.6, true);
  const code = (await api('/api/admin/invite', { token: admin, body: { role: 'admin' } })).j.code;
  await phone.nav(SRV + '/'); await phone.ev('localStorage.clear();true');
  await phone.nav(SRV + '/?join=' + code + '&srv=' + encodeURIComponent(SRV)); await sleep(800);
  await phone.ev("document.getElementById('comName').value='Ronny';document.getElementById('comJoin').click();true"); await sleep(1200);
  ok('Handy per Einladung angemeldet (App vom Server geladen)', await phone.ev("!!JSON.parse(localStorage.getItem('vt.com')||'{}').token"));

  // TV zeigt QR
  const tv = await launch(9383); await tv.size(1920, 1080);
  await tv.nav(SRV + '/?tv=1'); await tv.ev("localStorage.clear();true"); await tv.nav(SRV + '/?tv=1');
  await tv.ev("show('community');true"); await sleep(300);
  await tv.ev("var c=JSON.parse(localStorage.getItem('vt.com')||'{}');c.url='" + SRV + "';localStorage.setItem('vt.com',JSON.stringify(c));show('community');true"); await sleep(300);
  await tv.ev("document.getElementById('comPairBtn').click();true"); await sleep(1200);
  ok('TV zeigt Pairing-QR', await tv.ev("!!document.getElementById('comQr')"));
  await tv.shot(__dirname + '/../tests/shots/v13-tv-pair-qr.png');
  const qrPng = await tv.ev("document.getElementById('comQr').toDataURL('image/png')");
  fs.writeFileSync('/tmp/v13-qr.png', Buffer.from(qrPng.split(',')[1], 'base64'));
  const decoded = cv2decode('/tmp/v13-qr.png');
  ok('QR dekodiert zu Pairing-Link', /[?&]pair=[A-Z2-9]{8}/.test(decoded) && decoded.startsWith(SRV), decoded || '(leer – fehlt python3-cv2/opencv?)');
  const pairCode = (decoded.match(/pair=([A-Z2-9]{8})/) || [])[1];
  if (!pairCode) { phone.close(); tv.close(); srv.kill(); console.log('FEHLER: ' + fail.join(', ')); process.exit(1); }

  // Handy scannt (öffnet Link) und bestätigt
  await phone.nav(decoded); await sleep(1000);
  ok('Handy sieht Bestätigungsfrage', await phone.ev("!!document.getElementById('comPairOk')"));
  await phone.shot(__dirname + '/../tests/shots/v13-phone-confirm.png');
  await phone.ev("window.confirm=function(){return true};document.getElementById('comPairOk').click();true"); await sleep(800);
  ok('Handy bestätigt', /Bestätigt/.test(await phone.ev("document.getElementById('comBody').textContent")));
  await sleep(3000);
  const tvCfg = await tv.ev("JSON.parse(localStorage.getItem('vt.com')||'{}')");
  ok('TV ist danach als Ronny angemeldet', tvCfg.user && tvCfg.user.name === 'Ronny' && !!tvCfg.token, tvCfg.user);
  ok('TV hat eigenes Geräte-Token (nicht das vom Handy)', tvCfg.token !== (await phone.ev("JSON.parse(localStorage.getItem('vt.com')).token")));
  await tv.shot(__dirname + '/../tests/shots/v13-tv-paired.png');
  const me = await api('/api/me', { token: tvCfg.token });
  ok('Server: 2 Geräte für Ronny', me.j.devices === 2, me.j);

  // Nutzer 2 und 3 per Einladung, dann Code-Eingabe statt Scan
  const p2 = await launch(9384); await p2.size(412, 891, 2.6, true);
  for (const [nm, pg] of [['Anna', p2]]) {
    const c2 = (await api('/api/admin/invite', { token: admin, body: {} })).j.code;
    await pg.nav(SRV + '/'); await pg.ev('localStorage.clear();true');
    await pg.nav(SRV + '/?join=' + c2 + '&srv=' + encodeURIComponent(SRV)); await sleep(800);
    await pg.ev("document.getElementById('comName').value='" + nm + "';document.getElementById('comJoin').click();true"); await sleep(1200);
    ok(nm + ' beigetreten', await pg.ev("JSON.parse(localStorage.getItem('vt.com')).user.name") === nm);
  }
  // Replay: gleicher Pairing-Code nochmals
  const again = await api('/api/pair/approve', { token: (await phone.ev("JSON.parse(localStorage.getItem('vt.com')).token")), body: { code: pairCode } });
  ok('Pairing-Code nicht wiederverwendbar', again.status === 400, again.j);
  // Abmelden auf TV löscht nur dieses Gerät
  await tv.ev("document.getElementById('comLogout').click();true"); await sleep(600);
  ok('TV abgemeldet', !(await tv.ev("JSON.parse(localStorage.getItem('vt.com')||'{}').token")));
  ok('Handy bleibt angemeldet', (await api('/api/me', { token: await phone.ev("JSON.parse(localStorage.getItem('vt.com')).token") })).status === 200);
  const errs = phone.errors.concat(tv.errors, p2.errors);
  ok('keine JS-Fehler', errs.length === 0, errs);
  phone.close(); tv.close(); p2.close(); srv.kill();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
