// v0.13-Sicherheitstest: Server-Härtung (Pairing ohne Klartext-Token, Proxy-Header, Eingaben) und Client-Schutz vor fremden Server-Links
const { launch, sleep } = require('./lib-cdp');
const { spawn } = require('child_process'); const fs = require('fs'); const crypto = require('crypto');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
const PORT = 8796, SRV = 'http://127.0.0.1:' + PORT, DATA = '/tmp/vt-v14-test-' + Date.now(), SDIR = '/workspace/velo-trainer/server';
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1', ALLOWED_ORIGINS: 'http://localhost:8765' });
delete env.TRUST_PROXY;
async function api(p, o = {}) { const h = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {}); if (o.token) h.Authorization = 'Bearer ' + o.token; const r = await fetch(SRV + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; }
const tok = () => crypto.randomBytes(32).toString('base64url');
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) {} });
  for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
  const admin = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  const inv = (await api('/api/admin/invite', { token: admin, body: { role: 'admin' } })).j.code;
  const u1 = (await api('/api/join', { body: { code: inv, name: 'Ronny' } })).j;
  ok('Beitritt per API', !!u1.token);

  // Pairing: TV bringt eigenes Token mit, Server speichert nur den Hash
  ok('pair/start ohne Geräte-Token abgelehnt', (await api('/api/pair/start', { body: { label: 'TV' } })).status === 400);
  ok('pair/start mit zu kurzem Token abgelehnt', (await api('/api/pair/start', { body: { label: 'TV', token: 'abc' } })).status === 400);
  const tvTok = tok();
  const st = (await api('/api/pair/start', { body: { label: 'TV', token: tvTok } })).j;
  ok('pair/start liefert Code und Secret', /^[A-Z2-9]{8}$/.test(st.code) && !!st.secret, st);
  ok('vor Bestätigung: TV-Token ungültig', (await api('/api/me', { token: tvTok })).status === 401);
  ok('poll vor Bestätigung: pending', (await api('/api/pair/poll', { body: { code: st.code, secret: st.secret } })).j.status === 'pending');
  ok('poll mit falschem Secret: 404', (await api('/api/pair/poll', { body: { code: st.code, secret: 'x' } })).status === 404);
  ok('approve bestätigt', (await api('/api/pair/approve', { token: u1.token, body: { code: st.code, confirmAdmin: true } })).status === 200);
  const pl = (await api('/api/pair/poll', { body: { code: st.code, secret: st.secret } })).j;
  ok('poll: ok, ohne Token in der Antwort', pl.status === 'ok' && !('token' in pl) && pl.user.name === 'Ronny', pl);
  ok('TV-Token jetzt gültig', (await api('/api/me', { token: tvTok })).status === 200);
  ok('zweites poll: claimed', (await api('/api/pair/poll', { body: { code: st.code, secret: st.secret } })).j.status === 'claimed');
  const st2 = (await api('/api/pair/start', { body: { label: 'TV2', token: tvTok } })).j;
  ok('schon benutztes Token nicht nochmals koppelbar', (await api('/api/pair/approve', { token: u1.token, body: { code: st2.code, confirmAdmin: true } })).status === 400);
  let raw = Buffer.concat(['community.db', 'community.db-wal'].filter(f => fs.existsSync(DATA + '/' + f)).map(f => fs.readFileSync(DATA + '/' + f)));
  ok('kein Klartext-Token in der DB', !raw.includes(Buffer.from(tvTok)) && !raw.includes(Buffer.from(u1.token)));

  // Eingaben
  ok('feed?limit=abc: 200', (await api('/api/feed?limit=abc', { token: u1.token })).status === 200);
  ok('leaderboard?at=xyz: 200', (await api('/api/leaderboard?period=month&at=xyz', { token: u1.token })).status === 200);
  ok('fremder Origin: 403', (await api('/api/health', { headers: { Origin: 'https://evil.example' } })).status === 403);
  ok('Body zu gross: 413', (await api('/api/join', { body: { code: 'x'.repeat(30000), name: 'a' } })).status === 413);

  // Rate-Limit lässt sich ohne TRUST_PROXY nicht per X-Forwarded-For umgehen
  let last = 0;
  for (let i = 0; i < 12; i++) last = (await api('/api/join', { headers: { 'X-Forwarded-For': '10.0.0.' + i }, body: { code: 'FALSCH' + i, name: 'x' } })).status;
  ok('Join-Rate-Limit trotz wechselndem X-Forwarded-For', last === 429, last);

  // Client: Link mit fremdem Server darf ein angemeldetes Gerät nicht umleiten
  const ph = await launch(9386); await ph.size(412, 891, 2.6, true);
  await ph.nav(SRV + '/'); await ph.ev("localStorage.setItem('vt.com',JSON.stringify({url:'" + SRV + "',token:'" + u1.token + "',user:{id:1,name:'Ronny',admin:true},sent:{}}));true");
  await ph.nav(SRV + '/?pair=ABCDEFGH&srv=' + encodeURIComponent('https://evil.example')); await sleep(800);
  let cfg = await ph.ev("JSON.parse(localStorage.getItem('vt.com'))");
  ok('fremder srv-Link: Server und Token unverändert', cfg.url === SRV && cfg.token === u1.token, cfg.url);
  ok('fremder srv-Link: Rückfrage sichtbar', await ph.ev("!!document.getElementById('comSrvAsk')"));
  ok('fremder srv-Link: keine Pairing-Bestätigung daneben', !(await ph.ev("!!document.getElementById('comPairOk')")));
  await ph.shot('/workspace/velo-trainer/tests/shots/v13-srv-ask.png');
  await ph.ev("document.getElementById('comSrvNo').click();true"); await sleep(300);
  ok('«Nein»: Rückfrage weg, Pairing-Code verworfen', !(await ph.ev("!!document.getElementById('comSrvAsk')")) && !(await ph.ev("!!document.getElementById('comPairOk')")));
  await ph.nav(SRV + '/?srv=' + encodeURIComponent(SRV)); await sleep(500);
  cfg = await ph.ev("JSON.parse(localStorage.getItem('vt.com'))");
  ok('gleicher Server im Link: bleibt angemeldet', cfg.token === u1.token);
  // anderes Gerät ohne Anmeldung: Server-Adresse per QR-Link übernehmen
  const p2 = await launch(9387); await p2.size(412, 891, 2.6, true);
  await p2.nav(SRV + '/'); await p2.ev('localStorage.clear();true');
  await p2.nav(SRV + '/?srv=' + encodeURIComponent(SRV + '/')); await sleep(500);
  ok('Server-Adresse per Link übernommen (ohne Anmeldung)', (await p2.ev("JSON.parse(localStorage.getItem('vt.com')||'{}').url")) === SRV);
  // Server-Adresse von Hand ändern meldet ab
  await ph.ev("var c=JSON.parse(localStorage.getItem('vt.com'));comSetUrl('https://andere.example');true");
  cfg = await ph.ev("JSON.parse(localStorage.getItem('vt.com'))");
  ok('Server wechseln löscht Token', cfg.url === 'https://andere.example' && !cfg.token);
  await ph.ev("localStorage.setItem('vt.com',JSON.stringify({url:'" + SRV + "',token:'" + u1.token + "',user:{id:1,name:'Ronny',admin:true},sent:{}}));true");
  await ph.nav(SRV + '/?pair=ABCDEFGH&srv=' + encodeURIComponent(SRV)); await sleep(600);
  ok('Pairing-Frage mit Warnhinweis', /eigenen TV/.test(await ph.ev("(document.getElementById('comPairAsk')||{}).textContent||''")));
  await ph.ev("document.getElementById('comPairNo').click();true"); await sleep(200);
  ok('Pairing abbrechen', !(await ph.ev("!!document.getElementById('comPairAsk')")));
  const errs = ph.errors.concat(p2.errors).filter(e => !/Failed to load resource|ERR_NAME_NOT_RESOLVED|evil\.example|andere\.example/.test(e));
  ok('keine JS-Fehler', errs.length === 0, errs);
  ph.close(); p2.close(); srv.kill();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
