// v0.14-Test: Service Worker fasst die API nicht an (SERVE_APP-Modus), Version, Community im TV-Modus per D-Pad
const { launch, sleep } = require('./lib-cdp');
const { spawn } = require('child_process'); const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
const PORT = 8795, SRV = 'http://127.0.0.1:' + PORT, DATA = '/tmp/vt-v14-test-' + Date.now(), SDIR = '/workspace/velo-trainer/server';
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1', ALLOWED_ORIGINS: 'http://localhost:8765' });
async function api(p, o = {}) { const h = { 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token; const r = await fetch(SRV + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; }
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) {} });
  for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
  const admin = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  const u = [];
  for (const n of ['Ronny', 'Anna']) { const c = (await api('/api/admin/invite', { token: admin, body: n === 'Ronny' ? { role: 'admin' } : {} })).j.code; u.push((await api('/api/join', { body: { code: c, name: n } })).j); }
  const today = new Date().toISOString();
  const ride = (id) => ({ id, date: today, route: 'Gotthard', mode: 'free', t: 1800, dist: 12000, elev: 300, avgP: 180, np: 190, tss: 40 });
  await api('/api/rides', { token: u[1].token, body: { rides: [ride('a1')] } });

  const b = await launch(9389); await b.size(1920, 1080);
  await b.nav(SRV + '/?tv=1'); await b.ev("localStorage.setItem('vt.com',JSON.stringify({url:'" + SRV + "',token:'" + u[0].token + "',user:" + JSON.stringify(u[0].user) + ",sent:{}}));true");
  await b.ev("navigator.serviceWorker.ready.then(()=>true)"); await b.nav(SRV + '/?tv=1', 2000);
  ok('Service Worker steuert die Seite', await b.ev("!!navigator.serviceWorker.controller"));
  ok('Versionsanzeige v0.14', /v0\.14/.test(await b.ev("document.body.textContent")));
  const n1 = await b.ev("comApi('/api/feed').then(j=>j.rides.length)");
  await api('/api/rides', { token: u[1].token, body: { rides: [ride('a2')] } });
  const n2 = await b.ev("comApi('/api/feed').then(j=>j.rides.length)");
  ok('Feed nach neuer Fahrt aktuell (nicht aus dem SW-Cache)', n1 === 1 && n2 === 2, [n1, n2]);
  const cached = await b.ev("caches.keys().then(ks=>Promise.all(ks.map(k=>caches.open(k).then(c=>c.keys())))).then(a=>a.flat().map(r=>r.url))");
  ok('keine API-Antworten im Cache', !cached.some(x => x.includes('/api/')), cached);
  // TV: Community per D-Pad erreichbar und bedienbar
  await b.ev("show('community');true"); await sleep(1500);
  ok('TV: Rangliste und Feed sichtbar', await b.ev("/Rangliste/.test(document.getElementById('comBody').textContent)&&/Anna/.test(document.getElementById('comBody').textContent)"));
  await b.shot('/workspace/velo-trainer/tests/shots/v14-tv-community.png');
  const errs = b.errors;
  ok('keine JS-Fehler', errs.length === 0, errs);
  b.close(); srv.kill();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
