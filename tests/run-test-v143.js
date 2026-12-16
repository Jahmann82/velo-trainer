// v0.14.3: Sicherheit – Beitritt nur mit Einladung, Admin-Härtung
'use strict';
const { spawn, execFileSync } = require('child_process'), fs = require('fs'), os = require('os'), path = require('path');
const SDIR = path.join(__dirname, '..', 'server');
const DATA = fs.mkdtempSync(path.join(os.tmpdir(), 'vt143-'));
const PORT = 18000 + Math.floor(Math.random() * 1000), SRV = 'http://127.0.0.1:' + PORT;
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, TRUST_PROXY: '1', HOST: '0.0.0.0', PUBLIC_URL: 'https://example.test' });
let fails = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) fails++; console.log((c ? 'OK   ' : 'FAIL ') + name + (c ? '' : ' ' + JSON.stringify(x || '').slice(0, 300))); };
let ipN = 1; const fresh = () => '10.9.0.' + (ipN++);
async function api(p, o = {}) { const h = Object.assign({ 'Content-Type': 'application/json' }, o.headers || {}); if (o.token) h.Authorization = 'Bearer ' + o.token; const r = await fetch((o.base || SRV) + p, { method: o.body ? 'POST' : 'GET', headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; }
const cli = (...a) => execFileSync('node', ['server.js', ...a], { cwd: SDIR, env }).toString();
const codeOf = s => (s.match(/Einladung: ([A-Z2-9]{8})/) || [])[1];
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: SDIR, env, stdio: 'ignore' }); process.on('exit', () => { try { srv.kill(); } catch (e) {} });
  for (let i = 0; i < 50; i++) { try { if ((await fetch(SRV + '/api/health')).ok) break; } catch (e) {} await sleep(100); }
  const tok = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
  const X = () => ({ 'X-Forwarded-For': fresh() });
  // 1) Offener Beitritt bei leerer DB
  ok('leere DB: Beitritt ohne Code → 403', (await api('/api/join', { headers: X(), body: { name: 'Fremd' } })).status === 403);
  ok('leere DB: leerer Code → 403', (await api('/api/join', { headers: X(), body: { code: '', name: 'Fremd' } })).status === 403);
  ok('leere DB: geratener Code → 403', (await api('/api/join', { headers: X(), body: { code: 'ABCDEFGH', name: 'Fremd' } })).status === 403);
  const hl = (await api('/api/health')).j;
  ok('noch 0 Nutzer, App-Name indoorwatt-community', hl.users === 0 && hl.app === 'indoorwatt-community', hl);
  // 2) Admin-Token nur lokal
  ok('Admin-Token mit Proxy-Header (öffentlich) → 403', (await api('/api/admin/users', { token: tok, headers: { 'X-Forwarded-For': '203.0.113.5' } })).status === 403);
  ok('Admin-Token mit X-Forwarded-Proto → 403', (await api('/api/admin/invite', { token: tok, headers: { 'X-Forwarded-Proto': 'https' }, body: {} })).status === 403);
  const lan = Object.values(os.networkInterfaces()).flat().find(a => a && a.family === 'IPv4' && !a.internal);
  if (lan) ok('Admin-Token über Netzwerk-IP ' + '(nicht loopback) → 403', (await api('/api/admin/users', { base: 'http://' + lan.address + ':' + PORT, token: tok })).status === 403);
  ok('falsches Token → 403', (await api('/api/admin/users', { token: 'x'.repeat(32) })).status === 403);
  ok('Admin-Token lokal ohne Proxy → 200', (await api('/api/admin/users', { token: tok })).status === 200);
  // 3) Erster Admin nur über ausdrückliche Admin-Einladung (CLI)
  const out = cli('create-invite', '--admin'); const ac = codeOf(out);
  ok('CLI create-invite --admin', /ADMIN-Einladung/.test(out) && !!ac && /join=/.test(out) && /srv=https%3A%2F%2Fexample\.test/.test(out), out);
  ok('Rollen-Eskalation beim Beitritt (admin:1) → 403', (await api('/api/join', { headers: X(), body: { code: ac, name: 'Ronny', admin: 1 } })).status === 403);
  ok('Rollen-Eskalation (role:admin) → 403', (await api('/api/join', { headers: X(), body: { code: ac, name: 'Ronny', role: 'admin' } })).status === 403);
  const ad = await api('/api/join', { headers: X(), body: { code: ac, name: 'Ronny', label: 'Handy' } });
  ok('Beitritt mit gültiger Admin-Einladung → 200, Admin', ad.status === 200 && ad.j.user.admin === true && !!ad.j.token, ad.j);
  ok('benutzte Einladung → 403', (await api('/api/join', { headers: X(), body: { code: ac, name: 'Zwei' } })).status === 403);
  // 4) Admin-Gerät: Mitglieder-Einladung ja, Admin-Einladung nein
  const A = ad.j.token;
  ok('Admin-Gerät: Admin-Einladung per HTTP → 403', (await api('/api/admin/invite', { token: A, headers: X(), body: { role: 'admin' } })).status === 403);
  const mi = await api('/api/admin/invite', { token: A, headers: X(), body: {} });
  ok('Admin-Gerät: Mitglieder-Einladung → 200', mi.status === 200 && mi.j.role === 'member' && /join=/.test(mi.j.link), mi.j);
  const m = await api('/api/join', { headers: X(), body: { code: mi.j.code.toLowerCase(), name: 'Anna' } });
  ok('normaler Beitritt mit gültiger Einladung → 200, kein Admin', m.status === 200 && m.j.user.admin === false, m.j);
  const M = m.j.token;
  ok('Mitglied: Admin-Endpunkt → 403', (await api('/api/admin/users', { token: M, headers: X() })).status === 403);
  ok('Mitglied: Einladung erstellen → 403', (await api('/api/admin/invite', { token: M, headers: X(), body: {} })).status === 403);
  ok('Mitglied: Rolle über /api/name → 403', (await api('/api/name', { token: M, headers: X(), body: { name: 'Anna', admin: 1 } })).status === 403);
  ok('Mitglied: Name ändern → 200', (await api('/api/name', { token: M, headers: X(), body: { name: 'Anna B' } })).status === 200);
  ok('Mitglied bleibt ohne Admin', (await api('/api/me', { token: M })).j.user.admin === false);
  // 5) Abgelaufen, widerrufen, max_uses
  const ex = codeOf(cli('create-invite', '--hours', '0.0002')); await sleep(1200);
  ok('abgelaufene Einladung → 403', (await api('/api/join', { headers: X(), body: { code: ex, name: 'Spät' } })).status === 403);
  const rv = await api('/api/admin/invite', { token: A, headers: X(), body: {} });
  const open1 = (await api('/api/admin/invites', { token: A })).j.invites;
  const rid = open1[open1.length - 1].id;
  ok('Widerrufen → 200', (await api('/api/admin/revoke', { token: A, headers: X(), body: { id: rid } })).j.ok === true);
  ok('widerrufene Einladung → 403', (await api('/api/join', { headers: X(), body: { code: rv.j.code, name: 'Weg' } })).status === 403);
  const mu = codeOf(cli('create-invite', '--max-uses', '2'));
  ok('max_uses 2: 1. Beitritt', (await api('/api/join', { headers: X(), body: { code: mu, name: 'Beat' } })).status === 200);
  const c2 = await api('/api/join', { headers: X(), body: { code: mu, name: 'Cla' } });
  ok('max_uses 2: 2. Beitritt', c2.status === 200);
  ok('max_uses 2: 3. Beitritt → 403', (await api('/api/join', { headers: X(), body: { code: mu, name: 'Dora' } })).status === 403);
  // 6) Admin-Gerät per Pairing nur mit ausdrücklicher Bestätigung, Rechte bleiben
  const tvTok = require('crypto').randomBytes(32).toString('base64url');
  const ps = await api('/api/pair/start', { headers: X(), body: { label: 'TV', token: tvTok } });
  ok('Admin-Pairing ohne Bestätigung → 409', (await api('/api/pair/approve', { token: A, headers: X(), body: { code: ps.j.code } })).status === 409);
  ok('Admin-Pairing mit Bestätigung → 200', (await api('/api/pair/approve', { token: A, headers: X(), body: { code: ps.j.code, confirmAdmin: true } })).status === 200);
  const pl = await api('/api/pair/poll', { headers: X(), body: { code: ps.j.code, secret: ps.j.secret } });
  ok('TV angemeldet als Admin', pl.j.status === 'ok' && pl.j.user.admin === true, pl.j);
  ok('falsches Pairing-Geheimnis → 404', (await api('/api/pair/poll', { headers: X(), body: { code: ps.j.code, secret: 'nope' } })).status === 404);
  ok('Admin-Rechte nach Einladungen/Pairing erhalten', (await api('/api/me', { token: A })).j.user.admin === true);
  // 7) Verwalten
  const users = (await api('/api/admin/users', { token: A })).j;
  ok('Admin kann sich nicht selbst entfernen', (await api('/api/admin/remove', { token: A, headers: X(), body: { id: users.me } })).status === 400);
  const devs = (await api('/api/admin/devices', { token: A })).j;
  const tvDev = devs.devices.find(d => d.label === 'TV');
  ok('Admin: Gerät abmelden', (await api('/api/admin/remove-device', { token: A, headers: X(), body: { id: tvDev.id } })).j.ok === true);
  ok('abgemeldetes TV hat keinen Zugang', (await api('/api/me', { token: tvTok })).status === 401);
  const cla = users.users.find(u => u.name === 'Cla');
  ok('Admin: Mitglied entfernen', (await api('/api/admin/remove', { token: A, headers: X(), body: { id: cla.id } })).j.ok === true);
  const au = (await api('/api/admin/audit', { token: A })).j.audit.map(a => a.action);
  ok('Audit-Log', ['invite-create', 'invite-revoke', 'join-admin', 'pair-admin-device', 'device-remove', 'user-remove', 'admin-denied'].every(a => au.includes(a)), au);
  ok('CLI audit/users/invites', /join-admin/.test(cli('audit')) && /Ronny \(Admin\)/.test(cli('users')) && /widerrufen/.test(cli('invites')));
  // 8) Rate-Limit Beitritt (gleiche IP)
  let st = []; for (let i = 0; i < 7; i++) st.push((await api('/api/join', { headers: { 'X-Forwarded-For': '10.8.8.8' }, body: { code: 'ZZZZZZZZ', name: 'x' } })).status);
  ok('Beitritt: nach 5 Fehlversuchen 429', st.slice(0, 5).every(s => s === 403) && st[5] === 429, st);
  let ad429 = false; for (let i = 0; i < 12; i++) if ((await api('/api/admin/users', { token: 'y'.repeat(40), headers: { 'X-Forwarded-For': '10.7.7.7' } })).status === 429) ad429 = true;
  ok('Admin: nach 10 Fehlversuchen 429', ad429);
  ok('Token-Datei nur Besitzer', (fs.statSync(DATA + '/admin-token.txt').mode & 0o077) === 0);
  srv.kill(); console.log((fails ? 'FEHLER ' : 'ALLE OK ') + (n - fails) + '/' + n); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
