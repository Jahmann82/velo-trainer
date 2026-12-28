// v0.12-Test: Community-Server (API) + Client (Beitritt per Einladungslink, Upload idempotent, Feed, Rangliste)
const { launch, sleep } = require('./lib-cdp');
const { spawn, execFileSync } = require('child_process'); const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
const PORT = 8798, SRV = 'http://127.0.0.1:' + PORT, DATA = '/tmp/vt-com-test-' + Date.now(), SDIR = __dirname + '/../server';
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, ALLOWED_ORIGINS: 'http://localhost:8765,https://jahmann82.github.io', CLI_URL: SRV, STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '' });
delete env.MAX_USERS;
async function api(p, o = {}) { const h = { 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token; if (o.origin) h.Origin = o.origin; const r = await fetch(SRV + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, h: r.headers, j: await r.json().catch(() => ({})) }; }
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
  const admin = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  ok('Admin-Token-Datei nur für Besitzer lesbar', (fs.statSync(DATA + '/admin-token.txt').mode & 0o077) === 0);
  ok('Admin ohne Token abgelehnt', (await api('/api/admin/users')).status === 403);
  const inv = [];
  for (let i = 0; i < 6; i++) inv.push(await api('/api/admin/invite', { token: admin, body: i === 0 ? { role: 'admin' } : {} }));
  ok('Einladungen erzeugt', inv[0].status === 200 && /^[A-Z2-9]{8}$/.test(inv[0].j.code), inv[0].j.code);
  ok('Einladungslink enthält Code und Server', /join=/.test(inv[0].j.link) && /srv=/.test(inv[0].j.link), inv[0].j.link);
  const names = ['Alex', 'Anna', 'Beat', 'Clara', 'Dario'];
  const users = [];
  for (let i = 0; i < 5; i++) { const r = await api('/api/join', { body: { code: inv[i].j.code, name: names[i] } }); users.push(r.j); ok('Beitritt ' + names[i], r.status === 200 && !!r.j.token, r.j); }
  ok('erster Nutzer ist Admin', users[0].user && users[0].user.admin === true);
  const sixth = await api('/api/join', { body: { code: inv[5].j.code, name: 'Sechs' } });
  ok('6. Nutzer angenommen (Limit 20)', sixth.status === 200 && !!sixth.j.token, sixth.status);
  const capInv = await api('/api/admin/invite', { token: admin, body: { maxUses: 2 } });
  // Weitere Nutzer direkt anlegen, damit die Begrenzung pro IP die Prüfung der Obergrenze nicht verdeckt
  {
    const { DatabaseSync } = require('node:sqlite');
    const db = new DatabaseSync(DATA + '/community.db');
    try {
      const add = db.prepare('INSERT INTO users(name,created,admin) VALUES(?,?,0)');
      for (let i = 7; i <= 19; i++) add.run('Mitglied ' + i, Date.now());
    } finally { db.close(); }
  }
  const twentieth = await api('/api/join', { body: { code: capInv.j.code, name: 'Zwanzig' } });
  ok('20. Nutzer angenommen (Limit 20)', twentieth.status === 200 && !!twentieth.j.token, twentieth.status);
  const over = await api('/api/join', { body: { code: capInv.j.code, name: 'Einundzwanzig' } });
  ok('21. Nutzer abgelehnt (Limit 20)', over.status === 409, over);
  const capHealth = await api('/api/health');
  ok('Server meldet 20 von 20 Nutzern', capHealth.j.users === 20 && capHealth.j.max === 20, capHealth.j);
  const fullInv = await api('/api/admin/invite', { token: admin, body: {} });
  ok('Keine weitere Einladung bei voller Community', fullInv.status === 409, fullInv.status);
  const reuse = await api('/api/join', { body: { code: inv[1].j.code, name: 'Nochmal' } });
  ok('Einladung nur einmal verwendbar', reuse.status === 403, reuse);
  const dbRaw = fs.readFileSync(DATA + '/community.db');
  ok('Tokens nur gehasht in der DB', !dbRaw.includes(Buffer.from(users[0].token)) && !dbRaw.includes(Buffer.from(inv[5].j.code)));
  // CORS
  const c1 = await api('/api/health', { origin: 'https://jahmann82.github.io' });
  const c2 = await api('/api/health', { origin: 'https://boese.example' });
  ok('CORS: Pages-Origin erlaubt', c1.h.get('access-control-allow-origin') === 'https://jahmann82.github.io');
  ok('CORS: fremder Origin abgelehnt', c2.status === 403, c2.status);
  // Fahrten idempotent
  const ride = (id, d) => ({ id, date: d, route: 'Gotthardpass', mode: 'free', t: 3600, dist: 28000, elev: 680, avgP: 190, np: 200, tss: 60 });
  const today = new Date().toISOString();
  let r = await api('/api/rides', { token: users[1].token, body: { rides: [ride('a1', today), ride('a2', today)] } });
  ok('Upload 2 Fahrten', r.j.added === 2, r.j);
  r = await api('/api/rides', { token: users[1].token, body: { rides: [ride('a1', today), ride('a2', today)] } });
  ok('erneuter Upload: Duplikate ignoriert', r.j.added === 0 && r.j.dup === 2, r.j);
  r = await api('/api/rides', { token: users[2].token, body: { rides: [ride('a1', today), { id: 'kurz', date: today, t: 5, dist: 10 }] } });
  ok('gleicher client_id bei anderem Nutzer erlaubt, ungültige Fahrt abgelehnt', r.j.added === 1 && r.j.bad === 1, r.j);
  ok('Feed ohne Anmeldung gesperrt', (await api('/api/feed')).status === 401);
  const feed = await api('/api/feed', { token: users[0].token });
  ok('Feed zeigt Fahrten mit Namen', feed.j.rides.length === 3 && feed.j.rides.some(x => x.name === 'Anna'), feed.j.rides.length);
  const lb = await api('/api/leaderboard?period=week', { token: users[0].token });
  ok('Wochenrangliste: Anna vorne mit 56 km', lb.j.rows[0].name === 'Anna' && lb.j.rows[0].dist === 56000 && lb.j.rows.length === 20, lb.j.rows.map(x => x.name + ':' + x.dist));
  const xss = await api('/api/join', { body: { code: 'XXXXXXXX', name: '<img src=x>' } });
  ok('ungültiger Code abgelehnt', xss.status === 403);
  // Rate limit join
  let got429 = false; for (let i = 0; i < 14; i++) { const x = await api('/api/join', { body: { code: 'ZZZZZZZZ', name: 'X' } }); if (x.status === 429) got429 = true; }
  ok('Rate-Limit beim Beitritt', got429);
  const bk = execFileSync('node', ['server.js', 'backup', DATA + '/bk.db'], { cwd: SDIR, env }).toString();
  ok('Backup erstellt', fs.existsSync(DATA + '/bk.db'), bk.trim());

  // Client
  const b = await launch(9381); await b.size(1280, 800);
  const U = 'http://localhost:8765/index.html';
  await b.nav(U); await b.ev('localStorage.clear();true'); await b.nav(U);
  await b.ev("show('community');true"); await sleep(300);
  ok('ohne Server: Hinweis, offline unverändert', /optional/.test(await b.ev("document.getElementById('comBody').textContent")));
  const inv2 = null;
  // neuer Server-Zustand: Limit erreicht -> für Client-Test eigenen Server neu mit leerer DB
  srv.kill(); await sleep(300);
  fs.rmSync(DATA, { recursive: true, force: true });
  const srv2 = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' });
  for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
  const admin2 = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  const code = (await api('/api/admin/invite', { token: admin2, body: { role: 'admin' } })).j.code;
  await b.ev("localStorage.setItem('vt.rides',JSON.stringify([{id:'r1',date:new Date().toISOString(),route:'Alpenpass',mode:'free',t:1800,dist:12000,elev:300,avgP:180,np:190,tss:30},{id:'r2',date:new Date(Date.now()-864e5).toISOString(),route:'Wald',mode:'free',t:2400,dist:15000,elev:200,avgP:170,np:175,tss:35}]));true");
  await b.nav(U + '?join=' + code + '&srv=' + encodeURIComponent(SRV)); await sleep(800);
  ok('Einladungslink öffnet Community', await b.ev("document.getElementById('community').classList.contains('active')"));
  ok('Code vorausgefüllt', (await b.ev("(document.getElementById('comCode')||{}).value")) === code);
  ok('Server-URL aus Link übernommen', await b.ev("JSON.parse(localStorage.getItem('vt.com')).url") === SRV);
  ok('URL bereinigt (kein Code in Adresszeile)', !(await b.ev('location.search')).includes('join'));
  await b.ev("document.getElementById('comName').value='Alex';document.getElementById('comJoin').click();true");
  for (let i = 0; i < 25; i++) { await sleep(200); if (await b.ev("comOn()")) break; }
  await b.ev("show('community');true");
  let txt = '';
  for (let i = 0; i < 25; i++) { await sleep(400); txt = await b.ev("document.getElementById('comBody').textContent"); if (/Angemeldet als Alex/.test(txt) && /Rangliste/.test(txt) && /Feed/.test(txt) && /Alpenpass/.test(txt)) break; }
  const cfg = await b.ev("JSON.parse(localStorage.getItem('vt.com'))");
  ok('Beitritt im Client: Token gespeichert', !!cfg.token && cfg.user && cfg.user.name === 'Alex', cfg.user);
  ok('Community-Seite zeigt Name, Rangliste, Feed', /Angemeldet als Alex/.test(txt) && /Rangliste/.test(txt) && /Feed/.test(txt) && /Alpenpass/.test(txt), txt.slice(0, 200));
  const srvRides = (await api('/api/feed', { token: cfg.token })).j.rides.length;
  ok('bestehende Fahrten automatisch hochgeladen', srvRides === 2, srvRides);
  await b.ev("document.getElementById('comSync').click();true"); await sleep(800);
  ok('erneuter Sync erzeugt keine Duplikate', (await api('/api/feed', { token: cfg.token })).j.rides.length === 2);
  await b.ev("document.getElementById('comInvite').click();true"); await sleep(800);
  ok('Admin erstellt Einladungs-QR in der App', await b.ev("!!document.getElementById('comInvQr') && document.getElementById('comInvQr').width>20"));
  await b.shot(__dirname + '/../tests/shots/v12-community.png');
  await b.nav(U); await sleep(800);
  ok('Anmeldung bleibt nach Neuladen', await b.ev("!!JSON.parse(localStorage.getItem('vt.com')).token"));
  ok('lokale Fahrten unverändert', await b.ev("JSON.parse(localStorage.getItem('vt.rides')).length") === 2);
  ok('keine JS-Fehler', b.errors.length === 0, b.errors);
  b.close(); srv2.kill();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
