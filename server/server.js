#!/usr/bin/env node
// Velo-Trainer Community-Server – Node.js ohne externe Abhängigkeiten (node:sqlite, Node >= 22.13 / 24)
// Start: node server.js   |  Admin: node server.js invite | users | remove <id> | backup [datei]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = +(process.env.PORT || 8787);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
const MAX_USERS = Math.min(5, +(process.env.MAX_USERS || 5));
const SERVE_APP = /^(1|true|yes)$/i.test(process.env.SERVE_APP || '');
const APP_DIR = process.env.APP_DIR || path.join(__dirname, '..');
const APP_URL = process.env.APP_URL || 'https://jahmann82.github.io/velo-trainer/';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://jahmann82.github.io,http://localhost:8765,http://localhost:8080,http://127.0.0.1:8765,http://127.0.0.1:8080').split(',').map(s => s.trim()).filter(Boolean);
const INVITE_TTL = +(process.env.INVITE_TTL_H || 72) * 3600e3;
const PAIR_TTL = 5 * 60e3;
const TRUST_PROXY = /^(1|true|yes)$/i.test(process.env.TRUST_PROXY || '');

fs.mkdirSync(DATA_DIR, { recursive: true });
const db = new DatabaseSync(path.join(DATA_DIR, 'community.db'));
db.exec("PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON;");
db.exec("CREATE TABLE IF NOT EXISTS meta(k TEXT PRIMARY KEY, v TEXT);");
db.exec("CREATE TABLE IF NOT EXISTS users(id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, created INTEGER NOT NULL, admin INTEGER DEFAULT 0);");
db.exec("CREATE TABLE IF NOT EXISTS devices(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, token_hash TEXT UNIQUE NOT NULL, label TEXT, created INTEGER NOT NULL, last_seen INTEGER);");
db.exec("CREATE TABLE IF NOT EXISTS invites(id INTEGER PRIMARY KEY AUTOINCREMENT, code_hash TEXT UNIQUE NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, used_by INTEGER, used_at INTEGER);");
db.exec("CREATE TABLE IF NOT EXISTS pairings(id INTEGER PRIMARY KEY AUTOINCREMENT, code_hash TEXT UNIQUE NOT NULL, secret_hash TEXT NOT NULL, created INTEGER NOT NULL, expires INTEGER NOT NULL, user_id INTEGER, token TEXT, label TEXT, claimed INTEGER DEFAULT 0);");
try { db.exec('ALTER TABLE pairings ADD COLUMN token_hash TEXT'); } catch (e) { /* Spalte existiert schon */ }
db.exec('UPDATE pairings SET token=NULL WHERE token IS NOT NULL');
db.exec("CREATE TABLE IF NOT EXISTS rides(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, client_id TEXT NOT NULL, date INTEGER NOT NULL, route TEXT, mode TEXT, t INTEGER, dist INTEGER, elev INTEGER, avg_p INTEGER, np INTEGER, tss INTEGER, avg_hr INTEGER, uploaded INTEGER NOT NULL, UNIQUE(user_id, client_id));");
db.exec("CREATE INDEX IF NOT EXISTS rides_date ON rides(date);");

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rnd = (n = 32) => crypto.randomBytes(n).toString('base64url');
const code8 = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (const b of crypto.randomBytes(8)) s += a[b % a.length]; return s; };
const now = () => Date.now();
const TOKFILE = path.join(DATA_DIR, 'admin-token.txt');

function adminToken() {
  if (db.prepare("SELECT v FROM meta WHERE k='admin_hash'").get()) return null;
  const tok = rnd(24);
  db.prepare("INSERT INTO meta(k,v) VALUES('admin_hash',?)").run(sha(tok));
  fs.writeFileSync(TOKFILE, tok + '\n', { mode: 0o600 });
  return tok;
}

const cmd = process.argv[2];
if (cmd && cmd !== 'serve') {
  (async () => {
    if (cmd === 'backup') {
      const dst = process.argv[3] || path.join(DATA_DIR, 'backup-' + new Date().toISOString().replace(/[:.]/g, '-') + '.db');
      db.exec("VACUUM INTO '" + dst.replace(/'/g, "''") + "'");
      console.log('Backup: ' + dst); process.exit(0);
    }
    const base = process.env.CLI_URL || ('http://127.0.0.1:' + PORT);
    const admin = process.env.ADMIN_TOKEN || (fs.existsSync(TOKFILE) ? fs.readFileSync(TOKFILE, 'utf8').trim() : '');
    const call = async (p, body) => { const r = await fetch(base + p, { method: body ? 'POST' : 'GET', headers: { 'Authorization': 'Bearer ' + admin, 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined }); const j = await r.json().catch(() => ({})); if (!r.ok) { console.error('Fehler', r.status, j.error || ''); process.exit(1); } return j; };
    if (cmd === 'invite') { const j = await call('/api/admin/invite', {}); console.log('Einladungscode: ' + j.code + '\nGültig bis: ' + new Date(j.expires).toLocaleString('de-CH') + '\nLink (QR-Inhalt): ' + j.link); }
    else if (cmd === 'users') { const j = await call('/api/admin/users'); console.log(j.users.map(u => u.id + '\t' + u.name + '\tGeräte: ' + u.devices + '\tFahrten: ' + u.rides).join('\n') || 'Keine Nutzer'); console.log('Plätze: ' + j.users.length + '/' + j.max); }
    else if (cmd === 'remove') { await call('/api/admin/remove', { id: +process.argv[3] }); console.log('Nutzer entfernt'); }
    else console.log('Befehle: serve | invite | users | remove <id> | backup [datei]');
    process.exit(0);
  })();
} else {
  main();
}

function main() {
const fresh = adminToken();
const RL = new Map();
function limited(ip, key, max, win) { const k = ip + '|' + key, t = now(); let a = (RL.get(k) || []).filter(x => t - x < win); if (a.length >= max) { RL.set(k, a); return true; } a.push(t); RL.set(k, a); return false; }
setInterval(() => { const t = now(); for (const [k, a] of RL) if (!a.length || t - a[a.length - 1] > 3600e3) RL.delete(k); db.prepare('DELETE FROM pairings WHERE expires < ?').run(t - 3600e3); }, 600e3).unref();

function send(res, status, obj) { res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' }); res.end(JSON.stringify(obj)); }
function cors(req, res) {
  const o = req.headers.origin; if (!o) return true;
  const host = req.headers.host;
  if (o === 'http://' + host || o === 'https://' + host || ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS'); res.setHeader('Access-Control-Max-Age', '600'); return true; }
  return false;
}
function body(req, max = 20000) { return new Promise((ok, bad) => { if (+(req.headers['content-length'] || 0) > max) { req.resume(); return bad(new Error('zu gross')); } let n = 0, over = false; const a = []; req.on('data', c => { if (over) return; n += c.length; if (n > max) { over = true; a.length = 0; bad(new Error('zu gross')); } else a.push(c); }); req.on('end', () => { if (over) return; try { ok(a.length ? JSON.parse(Buffer.concat(a).toString('utf8')) : {}); } catch (e) { bad(new Error('JSON ungültig')); } }); req.on('error', bad); }); }
function bearer(req) { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7).trim() : ''; }
function device(req) { const t = bearer(req); if (!t) return null; const d = db.prepare('SELECT d.id did, u.* FROM devices d JOIN users u ON u.id=d.user_id WHERE d.token_hash=?').get(sha(t)); if (d) db.prepare('UPDATE devices SET last_seen=? WHERE id=?').run(now(), d.did); return d || null; }
function isAdmin(req) { const t = bearer(req); const h = db.prepare("SELECT v FROM meta WHERE k='admin_hash'").get(); return !!(t && h && crypto.timingSafeEqual(Buffer.from(sha(t)), Buffer.from(h.v))); }
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'\\\u0000-\u001f]/g, '').trim().slice(0, n);
function newDevice(uid, label, tokenHash) { const tok = tokenHash ? null : rnd(32); db.prepare('INSERT INTO devices(user_id,token_hash,label,created,last_seen) VALUES(?,?,?,?,?)').run(uid, tokenHash || sha(tok), clean(label, 40), now(), now()); return tok; }
function userCount() { return db.prepare('SELECT COUNT(*) n FROM users').get().n; }
function serverUrlFor(req) { if (PUBLIC_URL) return PUBLIC_URL; const proto = (TRUST_PROXY && req.headers['x-forwarded-proto']) || 'http'; return proto + '://' + req.headers.host; }
function appLink(req, params) { const u = new URL(SERVE_APP ? serverUrlFor(req) + '/' : APP_URL); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); return u.toString(); }

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.md': 'text/markdown; charset=utf-8', '.sh': 'text/plain; charset=utf-8' };
const STATIC = new Set(['index.html', 'sw.js', 'manifest.json', 'INSTALL.md', 'README.md', 'CHANGELOG.md', 'icons/icon-192.png', 'icons/icon-512.png']);
function serveStatic(req, res, p) {
  let f = decodeURIComponent(p); if (f === '/' || f === '') f = '/index.html'; f = f.replace(/^\//, '');
  if (!STATIC.has(f)) { res.writeHead(404); return res.end('Nicht gefunden'); }
  fs.readFile(path.join(APP_DIR, f), (e, d) => { if (e) { res.writeHead(404); return res.end('Nicht gefunden'); } res.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' }); res.end(d); });
}

const server = http.createServer(async (req, res) => {
  const ip = ((TRUST_PROXY && req.headers['x-forwarded-for']) || req.socket.remoteAddress || '').toString().split(',')[0].trim();
  const url = new URL(req.url, 'http://x'); const p = url.pathname;
  try {
    if (!p.startsWith('/api/')) { if (SERVE_APP && req.method === 'GET') return serveStatic(req, res, p); res.writeHead(404); return res.end('Nicht gefunden'); }
    if (!cors(req, res)) return send(res, 403, { error: 'Origin nicht erlaubt' });
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    if (limited(ip, 'all', 600, 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });

    if (p === '/api/health') return send(res, 200, { ok: true, app: 'velo-trainer-community', users: userCount(), max: MAX_USERS, serveApp: SERVE_APP });

    if (p.startsWith('/api/admin/')) {
      if (limited(ip, 'admin', 30, 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const du = device(req);
      if (!isAdmin(req) && !(du && du.admin)) return send(res, 401, { error: 'Nur für den Admin' });
      if (p === '/api/admin/invite' && req.method === 'POST') {
        if (userCount() >= MAX_USERS) return send(res, 409, { error: 'Alle ' + MAX_USERS + ' Plätze sind belegt' });
        const code = code8(); const exp = now() + INVITE_TTL;
        db.prepare('INSERT INTO invites(code_hash,created,expires) VALUES(?,?,?)').run(sha(code), now(), exp);
        return send(res, 200, { code, expires: exp, link: appLink(req, { join: code, srv: serverUrlFor(req) }) });
      }
      if (p === '/api/admin/users') { const users = db.prepare('SELECT u.id,u.name,u.created,u.admin,(SELECT COUNT(*) FROM devices d WHERE d.user_id=u.id) devices,(SELECT COUNT(*) FROM rides r WHERE r.user_id=u.id) rides FROM users u ORDER BY u.id').all(); return send(res, 200, { users, max: MAX_USERS }); }
      if (p === '/api/admin/remove' && req.method === 'POST') { const b = await body(req); const r = db.prepare('DELETE FROM users WHERE id=?').run(+b.id); return send(res, 200, { ok: r.changes > 0 }); }
      return send(res, 404, { error: 'Unbekannt' });
    }

    if (p === '/api/join' && req.method === 'POST') {
      if (limited(ip, 'join', 10, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche, bitte später nochmals' });
      const b = await body(req); const code = clean(b.code, 20).toUpperCase(); const name = clean(b.name, 24);
      if (!name) return send(res, 400, { error: 'Bitte einen Namen eingeben' });
      const inv = db.prepare('SELECT * FROM invites WHERE code_hash=?').get(sha(code));
      if (!inv || inv.used_by || inv.expires < now()) return send(res, 400, { error: 'Einladung ungültig oder abgelaufen' });
      if (userCount() >= MAX_USERS) return send(res, 409, { error: 'Die Community ist voll (' + MAX_USERS + ' Nutzer)' });
      const admin = userCount() === 0 ? 1 : 0;
      const uid = Number(db.prepare('INSERT INTO users(name,created,admin) VALUES(?,?,?)').run(name, now(), admin).lastInsertRowid);
      db.prepare('UPDATE invites SET used_by=?, used_at=? WHERE id=?').run(uid, now(), inv.id);
      return send(res, 200, { token: newDevice(uid, b.label), user: { id: uid, name, admin: !!admin } });
    }

    if (p === '/api/pair/start' && req.method === 'POST') {
      if (limited(ip, 'pair', 20, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const b = await body(req); const code = code8(), secret = rnd(24);
      const tvTok = String(b.token || ''); if (!/^[A-Za-z0-9_-]{32,128}$/.test(tvTok)) return send(res, 400, { error: 'Geräte-Token fehlt (App aktualisieren)' });
      db.prepare('INSERT INTO pairings(code_hash,secret_hash,created,expires,label,token_hash) VALUES(?,?,?,?,?,?)').run(sha(code), sha(secret), now(), now() + PAIR_TTL, clean(b.label, 40), sha(tvTok));
      return send(res, 200, { code, secret, expires: now() + PAIR_TTL, link: appLink(req, { pair: code, srv: serverUrlFor(req) }) });
    }
    if (p === '/api/pair/approve' && req.method === 'POST') {
      if (limited(ip, 'approve', 15, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const u = device(req); if (!u) return send(res, 401, { error: 'Nicht angemeldet' });
      const b = await body(req); const pr = db.prepare('SELECT * FROM pairings WHERE code_hash=?').get(sha(clean(b.code, 20).toUpperCase()));
      if (!pr || pr.expires < now() || pr.user_id) return send(res, 400, { error: 'Code ungültig, abgelaufen oder schon benutzt' });
      if (!pr.token_hash || db.prepare('SELECT 1 FROM devices WHERE token_hash=?').get(pr.token_hash)) return send(res, 400, { error: 'Code ungültig, abgelaufen oder schon benutzt' });
      newDevice(u.id, pr.label || 'TV', pr.token_hash); db.prepare('UPDATE pairings SET user_id=? WHERE id=?').run(u.id, pr.id);
      return send(res, 200, { ok: true, name: u.name, label: pr.label });
    }
    if (p === '/api/pair/poll' && req.method === 'POST') {
      if (limited(ip, 'poll', 300, 5 * 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const b = await body(req); const pr = db.prepare('SELECT * FROM pairings WHERE code_hash=?').get(sha(clean(b.code, 20).toUpperCase()));
      if (!pr || pr.secret_hash !== sha(String(b.secret || ''))) return send(res, 404, { error: 'Unbekannt' });
      if (!pr.user_id) return send(res, 200, { status: pr.expires < now() ? 'expired' : 'pending' });
      if (pr.claimed) return send(res, 200, { status: 'claimed' });
      const usr = db.prepare('SELECT id,name,admin FROM users WHERE id=?').get(pr.user_id);
      db.prepare('UPDATE pairings SET claimed=1 WHERE id=?').run(pr.id);
      return send(res, 200, { status: 'ok', user: { id: usr.id, name: usr.name, admin: !!usr.admin } });
    }

    const u = device(req);
    if (p === '/api/me') { if (!u) return send(res, 401, { error: 'Nicht angemeldet' }); return send(res, 200, { user: { id: u.id, name: u.name, admin: !!u.admin }, devices: db.prepare('SELECT COUNT(*) n FROM devices WHERE user_id=?').get(u.id).n }); }
    if (!u) return send(res, 401, { error: 'Nicht angemeldet' });

    if (p === '/api/logout' && req.method === 'POST') { db.prepare('DELETE FROM devices WHERE id=?').run(u.did); return send(res, 200, { ok: true }); }
    if (p === '/api/name' && req.method === 'POST') { const b = await body(req); const n = clean(b.name, 24); if (!n) return send(res, 400, { error: 'Name fehlt' }); db.prepare('UPDATE users SET name=? WHERE id=?').run(n, u.id); return send(res, 200, { ok: true, name: n }); }

    if (p === '/api/rides' && req.method === 'POST') {
      if (limited('u' + u.id, 'rides', 120, 3600e3)) return send(res, 429, { error: 'Zu viele Uploads' });
      const b = await body(req, 200000); const list = Array.isArray(b.rides) ? b.rides.slice(0, 500) : [b];
      let added = 0, dup = 0, bad = 0;
      const ins = db.prepare('INSERT OR IGNORE INTO rides(user_id,client_id,date,route,mode,t,dist,elev,avg_p,np,tss,avg_hr,uploaded) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?)');
      const num = (v, max) => { v = Math.round(+v); return Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0; };
      for (const r of list) {
        const cid = clean(r && r.id, 64); const d = Date.parse(r && r.date);
        if (!cid || !Number.isFinite(d) || d > now() + 864e5) { bad++; continue; }
        const t = num(r.t, 86400), dist = num(r.dist, 1000000);
        if (t < 30 || dist < 100) { bad++; continue; }
        const c = ins.run(u.id, cid, d, clean(r.route, 60), clean(r.mode, 20), t, dist, num(r.elev, 30000), num(r.avgP, 2500), num(r.np, 2500), num(r.tss, 2000), num(r.avgHr, 250), now());
        if (c.changes) added++; else dup++;
      }
      return send(res, 200, { added, dup, bad });
    }
    if (p === '/api/feed') {
      const lim = Math.max(1, Math.min(100, Math.floor(+(url.searchParams.get('limit')) || 30)));
      return send(res, 200, { rides: db.prepare('SELECT r.id, r.user_id, u.name, r.date, r.route, r.mode, r.t, r.dist, r.elev, r.avg_p, r.np, r.tss FROM rides r JOIN users u ON u.id=r.user_id ORDER BY r.date DESC LIMIT ?').all(lim) });
    }
    if (p === '/api/leaderboard') {
      const per = url.searchParams.get('period') === 'month' ? 'month' : 'week';
      const atq = +(url.searchParams.get('at') || now()); const ref = new Date(Number.isFinite(atq) ? atq : now());
      let start;
      if (per === 'month') start = new Date(ref.getFullYear(), ref.getMonth(), 1);
      else { start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()); start.setDate(start.getDate() - (start.getDay() + 6) % 7); }
      const end = per === 'month' ? new Date(start.getFullYear(), start.getMonth() + 1, 1) : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      const rows = db.prepare('SELECT u.id user_id, u.name, COUNT(r.id) rides, COALESCE(SUM(r.dist),0) dist, COALESCE(SUM(r.t),0) t, COALESCE(SUM(r.elev),0) elev, COALESCE(SUM(r.tss),0) tss FROM users u LEFT JOIN rides r ON r.user_id=u.id AND r.date>=? AND r.date<? GROUP BY u.id ORDER BY dist DESC, t ASC').all(+start, +end);
      return send(res, 200, { period: per, start: +start, end: +end, rows });
    }
    if (p === '/api/members') return send(res, 200, { users: db.prepare('SELECT id,name FROM users ORDER BY name').all(), max: MAX_USERS });
    return send(res, 404, { error: 'Unbekannt' });
  } catch (e) { if (e && e.message === 'zu gross') { res.setHeader('Connection', 'close'); return send(res, 413, { error: 'Anfrage zu gross' }); } return send(res, 400, { error: 'Ungültige Anfrage' }); }
});
server.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  console.log('Velo-Trainer Community-Server auf Port ' + PORT + (SERVE_APP ? ' (liefert auch die App aus)' : ''));
  if (fresh) console.log('Admin-Token neu erzeugt und gespeichert in ' + TOKFILE);
});
}
