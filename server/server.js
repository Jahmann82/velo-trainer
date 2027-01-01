#!/usr/bin/env node
// IndoorWatt Community-Server – Node.js ohne externe Abhängigkeiten (node:sqlite, Node >= 22.13 / 24)
// Start: node server.js   |  Admin (im Container): node server.js create-invite [--admin] [--max-uses N] [--hours H]
//   | create-recovery [--user-id N] [--hours H] [--url URL]  | invites | revoke-invite <id>|--all
//   | users | remove <id> | devices | remove-device <id> | audit [n] | backup [datei]
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const { DatabaseSync } = require('node:sqlite');

const PORT = +(process.env.PORT || 8787);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
/* v0.16.116: kleine Community (Standard 20), Env kann bis 20 setzen – schützt den Server, reicht für Einladungen */
const MAX_USERS = Math.min(20, Math.max(1, +(process.env.MAX_USERS || 20)));
const SERVE_APP = /^(1|true|yes)$/i.test(process.env.SERVE_APP || '');
const APP_DIR = process.env.APP_DIR || path.join(__dirname, '..');
const APP_URL = process.env.APP_URL || 'https://jahmann82.github.io/velo-trainer/';
const PUBLIC_URL = (process.env.PUBLIC_URL || '').replace(/\/+$/, '');
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://jahmann82.github.io,http://localhost:8765,http://localhost:8080,http://127.0.0.1:8765,http://127.0.0.1:8080').split(',').map(s => s.trim()).filter(Boolean);
const INVITE_TTL = +(process.env.INVITE_TTL_H || 72) * 3600e3;
const PAIR_TTL = 5 * 60e3;
const TRUST_PROXY = /^(1|true|yes)$/i.test(process.env.TRUST_PROXY || '');
/* v0.16.117: Betreiber-Zugang zu Serverdaten – Passwort nur aus Env, nie im Repo */
const ADMIN_PASSWORD = String(process.env.ADMIN_PASSWORD || '');
const OPS_ENABLED = ADMIN_PASSWORD.length > 0;
const OPS_TTL = 2 * 3600e3;

// v0.16.48: Strava Multi-User OAuth & .fit-Upload (optional; ohne Keys gracefully deaktiviert)
const STRAVA_CLIENT_ID = (process.env.STRAVA_CLIENT_ID || '').trim();
const STRAVA_CLIENT_SECRET = (process.env.STRAVA_CLIENT_SECRET || '').trim();
const STRAVA_API_BASE = (process.env.STRAVA_API_BASE || 'https://www.strava.com').replace(/\/+$/, '');
const STRAVA_OAUTH_BASE = (process.env.STRAVA_OAUTH_BASE || 'https://www.strava.com').replace(/\/+$/, '');
const STRAVA_CONFIGURED = !!(STRAVA_CLIENT_ID && STRAVA_CLIENT_SECRET);
const STRAVA_STATE_TTL = 10 * 60e3;
const STRAVA_POLL_MS = Math.max(0, Math.min(5000, +(process.env.STRAVA_POLL_MS ?? 1200)));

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
for (const c of ["max_uses INTEGER DEFAULT 1", "uses INTEGER DEFAULT 0", "role TEXT DEFAULT 'member'", "revoked INTEGER DEFAULT 0", "created_by TEXT"]) { try { db.exec('ALTER TABLE invites ADD COLUMN ' + c); } catch (e) { /* existiert */ } }
db.exec("UPDATE invites SET uses=1 WHERE used_by IS NOT NULL AND COALESCE(uses,0)=0");
db.exec("CREATE TABLE IF NOT EXISTS audit(id INTEGER PRIMARY KEY AUTOINCREMENT, ts INTEGER NOT NULL, actor TEXT, action TEXT NOT NULL, detail TEXT, ip TEXT);");
db.exec("CREATE TABLE IF NOT EXISTS rides(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, client_id TEXT NOT NULL, date INTEGER NOT NULL, route TEXT, mode TEXT, t INTEGER, dist INTEGER, elev INTEGER, avg_p INTEGER, np INTEGER, tss INTEGER, avg_hr INTEGER, uploaded INTEGER NOT NULL, UNIQUE(user_id, client_id));");
db.exec("CREATE INDEX IF NOT EXISTS rides_date ON rides(date);");
db.exec("CREATE TABLE IF NOT EXISTS strava_tokens(user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE, athlete_id TEXT NOT NULL, athlete_name TEXT, access_token_enc TEXT NOT NULL, refresh_token_enc TEXT NOT NULL, expires_at INTEGER NOT NULL, scope TEXT, auto_upload INTEGER NOT NULL DEFAULT 1, connected_at INTEGER NOT NULL, updated_at INTEGER NOT NULL);");
db.exec("CREATE TABLE IF NOT EXISTS strava_states(state_hash TEXT PRIMARY KEY, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);");
try { db.exec("ALTER TABLE strava_states ADD COLUMN ret TEXT"); } catch (e) { /* Spalte existiert schon */ }
db.exec("CREATE TABLE IF NOT EXISTS strava_uploads(id INTEGER PRIMARY KEY AUTOINCREMENT, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, client_id TEXT NOT NULL, upload_id TEXT, activity_id TEXT, status TEXT NOT NULL, error TEXT, updated_at INTEGER NOT NULL, UNIQUE(user_id, client_id));");
for (const c of ['summary_json TEXT', 'samples_json TEXT', 'updated_at INTEGER', 'deleted_at INTEGER']) { try { db.exec('ALTER TABLE rides ADD COLUMN ' + c); } catch (e) { /* Spalte existiert schon */ } }
db.exec('CREATE TABLE IF NOT EXISTS user_kv(user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, k TEXT NOT NULL, v TEXT NOT NULL, updated_at INTEGER NOT NULL, PRIMARY KEY(user_id, k));');
db.exec('CREATE TABLE IF NOT EXISTS recoveries(id INTEGER PRIMARY KEY AUTOINCREMENT, code_hash TEXT UNIQUE NOT NULL, user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE, created INTEGER NOT NULL, expires INTEGER NOT NULL, used_at INTEGER, created_by TEXT);');
db.exec('CREATE INDEX IF NOT EXISTS recoveries_user ON recoveries(user_id);');

const BODY_RIDE_MAX = 2500000;
const STORE_KEYS_EXACT = new Set(['vt.settings', 'vt.sel', 'vt_last_cfg_v1', 'vt_custom_wo_v1', 'vt.wos', 'vt.wofav', 'vt.gpx', 'vt.plan', 'vt.ach', 'vt.ftpHist', 'vt.ftpDecl']);
const STORE_KEY_PREF = ['vt.best.', 'vt.lb.', 'vt.ghost.'];
function storeKeyOk(k) { return typeof k === 'string' && k.length >= 3 && k.length <= 120 && (STORE_KEYS_EXACT.has(k) || STORE_KEY_PREF.some(p => k.startsWith(p))); }
function rideNum(v, max) { v = Math.round(+v); return Number.isFinite(v) && v >= 0 ? Math.min(v, max) : 0; }
// parseRideIn läuft vor main(); dort ist clean() noch nicht definiert
const cleanSync = (s, n) => String(s == null ? '' : s).replace(/[<>&"'\\\u0000-\u001f]/g, '').trim().slice(0, n);
function parseRideIn(r) {
  const cid = cleanSync(r && r.id, 64), d = Date.parse(r && r.date);
  if (!cid || !Number.isFinite(d) || d > now() + 864e5) return null;
  const t = rideNum(r.t, 86400), dist = rideNum(r.dist, 1000000);
  if (t < 30 || dist < 100) return null;
  let summaryJson = null; if (r.summary != null) { try { summaryJson = JSON.stringify(r.summary); } catch (e) { summaryJson = null; } }
  let samplesJson = null; if (r.samples != null) { try { samplesJson = JSON.stringify(r.samples); } catch (e) { samplesJson = null; } }
  const updatedAt = Number.isFinite(+r.updatedAt) ? +r.updatedAt : now();
  return { cid, d, route: cleanSync(r.route, 60), mode: cleanSync(r.mode, 20), t, dist, elev: rideNum(r.elev, 30000), avgP: rideNum(r.avgP, 2500), np: rideNum(r.np, 2500), tss: rideNum(r.tss, 2000), avgHr: rideNum(r.avgHr, 250), summaryJson, samplesJson, updatedAt };
}
function synthSummary(r) {
  if (r.summary_json) try { return JSON.parse(r.summary_json); } catch (e) { /* unten Fallback */ }
  return { id: r.client_id, date: new Date(r.date).toISOString(), route: r.route || '', mode: r.mode || '', t: r.t, dist: r.dist, elev: r.elev, avgP: r.avg_p, np: r.np, tss: r.tss, avgHr: r.avg_hr };
}
function rideListItem(r) {
  return { id: r.client_id, date: r.date, route: r.route, mode: r.mode, t: r.t, dist: r.dist, elev: r.elev, avgP: r.avg_p, np: r.np, tss: r.tss, avgHr: r.avg_hr, summary: synthSummary(r), hasSamples: !!(r.samples_json && r.samples_json.length > 2), updatedAt: r.updated_at || r.uploaded, deletedAt: r.deleted_at || null };
}
function storeItemsFor(uid) {
  const items = {};
  for (const row of db.prepare('SELECT k,v,updated_at FROM user_kv WHERE user_id=?').all(uid)) items[row.k] = { v: row.v, updatedAt: row.updated_at };
  return items;
}
function mergeStoreItems(uid, items, st) {
  if (!items || typeof items !== 'object' || Array.isArray(items)) return;
  const ups = db.prepare('INSERT INTO user_kv(user_id,k,v,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,k) DO UPDATE SET v=excluded.v, updated_at=excluded.updated_at WHERE excluded.updated_at>=user_kv.updated_at');
  const get = db.prepare('SELECT v,updated_at FROM user_kv WHERE user_id=? AND k=?');
  for (const k of Object.keys(items)) {
    if (!storeKeyOk(k)) { st.skipped++; continue; }
    const it = items[k]; if (!it || typeof it !== 'object') { st.skipped++; continue; }
    const v = it.v, ut = +it.updatedAt;
    if (typeof v !== 'string' || !Number.isFinite(ut)) { st.skipped++; continue; }
    const ex = get.get(uid, k);
    if (ex && ex.updated_at > ut) { st.skipped++; continue; }
    if (ex && ex.updated_at === ut && ex.v === v) { st.skipped++; continue; }
    const ch = ups.run(uid, k, v.slice(0, 4000000), ut).changes;
    if (ch) st.saved++; else st.skipped++;
  }
}
function upsertMeRides(uid, list, st) {
  const ins = db.prepare('INSERT INTO rides(user_id,client_id,date,route,mode,t,dist,elev,avg_p,np,tss,avg_hr,uploaded,summary_json,samples_json,updated_at,deleted_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,NULL)');
  const upd = db.prepare('UPDATE rides SET date=?,route=?,mode=?,t=?,dist=?,elev=?,avg_p=?,np=?,tss=?,avg_hr=?,summary_json=?,samples_json=?,updated_at=?,uploaded=? WHERE id=?');
  for (const raw of list) {
    const s = parseRideIn(raw); if (!s) { st.bad++; continue; }
    const ex = db.prepare('SELECT * FROM rides WHERE user_id=? AND client_id=?').get(uid, s.cid);
    if (ex && ex.deleted_at != null) { st.skippedDeleted = (st.skippedDeleted || 0) + 1; continue; }
    if (!ex) { ins.run(uid, s.cid, s.d, s.route, s.mode, s.t, s.dist, s.elev, s.avgP, s.np, s.tss, s.avgHr, now(), s.summaryJson, s.samplesJson, s.updatedAt); st.added++; continue; }
    const exUpd = ex.updated_at || ex.uploaded || 0;
    let summaryJson = ex.summary_json, samplesJson = ex.samples_json, changed = false;
    if (s.summaryJson && (!ex.summary_json || s.updatedAt >= exUpd)) { summaryJson = s.summaryJson; changed = true; }
    if (s.samplesJson && (!ex.samples_json || s.updatedAt >= exUpd)) { samplesJson = s.samplesJson; changed = true; }
    const scalarsNew = s.updatedAt > exUpd; if (scalarsNew) changed = true;
    if (!changed) { st.dup++; continue; }
    const newUpd = Math.max(exUpd, s.updatedAt);
    upd.run(scalarsNew ? s.d : ex.date, scalarsNew ? s.route : ex.route, scalarsNew ? s.mode : ex.mode, scalarsNew ? s.t : ex.t, scalarsNew ? s.dist : ex.dist, scalarsNew ? s.elev : ex.elev, scalarsNew ? s.avgP : ex.avg_p, scalarsNew ? s.np : ex.np, scalarsNew ? s.tss : ex.tss, scalarsNew ? s.avgHr : ex.avg_hr, summaryJson, samplesJson, newUpd, now(), ex.id);
    st.updated++;
  }
}
const RIDE_COUNT_SQL = '(SELECT COUNT(*) FROM rides r WHERE r.user_id=u.id AND r.deleted_at IS NULL)';

const sha = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const rnd = (n = 32) => crypto.randomBytes(n).toString('base64url');
const code8 = () => { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (const b of crypto.randomBytes(8)) s += a[b % a.length]; return s; };
const now = () => Date.now();
const TOKFILE = path.join(DATA_DIR, 'admin-token.txt');
const STRAVA_KEYFILE = path.join(DATA_DIR, '.strava.key');
let _stravaKey = null;
function getStravaKey() {
  if (_stravaKey) return _stravaKey;
  const envKey = (process.env.STRAVA_TOKEN_KEY || '').trim();
  if (/^[0-9a-fA-F]{64}$/.test(envKey)) { _stravaKey = Buffer.from(envKey, 'hex'); return _stravaKey; }
  if (fs.existsSync(STRAVA_KEYFILE)) {
    const raw = fs.readFileSync(STRAVA_KEYFILE, 'utf8').trim();
    if (/^[0-9a-fA-F]{64}$/.test(raw)) { _stravaKey = Buffer.from(raw, 'hex'); return _stravaKey; }
  }
  const k = crypto.randomBytes(32);
  fs.writeFileSync(STRAVA_KEYFILE, k.toString('hex') + '\n', { mode: 0o600 });
  _stravaKey = k;
  return _stravaKey;
}
function encToken(plain) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getStravaKey(), iv);
  const ct = Buffer.concat([cipher.update(String(plain), 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return iv.toString('base64') + ':' + tag.toString('base64') + ':' + ct.toString('base64');
}
function decToken(enc) {
  const parts = String(enc || '').split(':');
  if (parts.length !== 3) throw new Error('Token-Format ungültig');
  const dec = crypto.createDecipheriv('aes-256-gcm', getStravaKey(), Buffer.from(parts[0], 'base64'));
  dec.setAuthTag(Buffer.from(parts[1], 'base64'));
  return Buffer.concat([dec.update(Buffer.from(parts[2], 'base64')), dec.final()]).toString('utf8');
}
function audit(actor, action, detail, ip) { try { db.prepare('INSERT INTO audit(ts,actor,action,detail,ip) VALUES(?,?,?,?,?)').run(now(), String(actor || ''), action, detail == null ? '' : String(detail).slice(0, 300), String(ip || '')); db.prepare('DELETE FROM audit WHERE id <= (SELECT MAX(id) FROM audit) - 5000').run(); } catch (e) { /* Audit darf nie den Betrieb stoppen */ } }
function countUsers() { return db.prepare('SELECT COUNT(*) n FROM users').get().n; }
function createInvite(o) {
  const role = o.role === 'admin' ? 'admin' : 'member';
  const maxUses = Math.max(1, Math.min(MAX_USERS, Math.floor(+o.maxUses || 1)));
  const ttl = o.hours > 0 ? o.hours * 3600e3 : INVITE_TTL;
  const code = code8(), exp = now() + ttl;
  db.prepare('INSERT INTO invites(code_hash,created,expires,max_uses,uses,role,revoked,created_by) VALUES(?,?,?,?,0,?,0,?)').run(sha(code), now(), exp, maxUses, role, String(o.by || ''));
  audit(o.by, 'invite-create', role + ' max ' + maxUses + ' bis ' + new Date(exp).toISOString(), o.ip);
  return { code, expires: exp, role, maxUses };
}
function inviteLink(base, code) { const srv = PUBLIC_URL || base; const u = new URL(SERVE_APP && srv ? srv + '/' : APP_URL); u.searchParams.set('join', code); if (srv) u.searchParams.set('srv', srv); return u.toString(); }
function recoverLink(base, code) { const srv = PUBLIC_URL || base; const u = new URL(SERVE_APP && srv ? srv + '/' : APP_URL); u.searchParams.set('recover', code); if (srv) u.searchParams.set('srv', srv); return u.toString(); }
function createRecovery(o) {
  const uid = Math.floor(+o.userId);
  const usr = db.prepare('SELECT id,name,admin FROM users WHERE id=?').get(uid);
  if (!usr) throw new Error('Nutzer ' + uid + ' nicht gefunden');
  const hours = o.hours > 0 ? o.hours : 24;
  const code = code8() + code8();
  const exp = now() + hours * 3600e3;
  db.prepare('INSERT INTO recoveries(code_hash,user_id,created,expires,created_by) VALUES(?,?,?,?,?)').run(sha(code), uid, now(), exp, String(o.by || 'cli'));
  audit(o.by || 'cli', 'recovery-create', 'user ' + uid + ' bis ' + new Date(exp).toISOString(), o.ip);
  return { code, expires: exp, user: { id: usr.id, name: usr.name, admin: !!usr.admin } };
}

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
    const A = process.argv.slice(3), flag = f => A.includes(f), opt = (f, d) => { const k = A.indexOf(f); return k >= 0 && A[k + 1] !== undefined ? A[k + 1] : d; };
    const fmt = t => new Date(t).toLocaleString('de-CH', { timeZone: process.env.TZ || 'Europe/Zurich' });
    if (cmd === 'create-invite' || cmd === 'invite') {
      if (countUsers() >= MAX_USERS) { console.error('Alle ' + MAX_USERS + ' Plätze sind belegt'); process.exit(1); }
      const j = createInvite({ role: flag('--admin') ? 'admin' : 'member', maxUses: +opt('--max-uses', 1), hours: +opt('--hours', 0), by: 'cli' });
      console.log((j.role === 'admin' ? 'ADMIN-Einladung' : 'Einladung') + ': ' + j.code + '\nNutzungen: ' + j.maxUses + '\nGültig bis: ' + fmt(j.expires) + '\nLink (QR-Inhalt): ' + inviteLink(opt('--url', ''), j.code));
    }
    else if (cmd === 'create-recovery' || cmd === 'recovery') {
      let uid = +opt('--user-id', 0);
      if (!uid) {
        const adm = db.prepare('SELECT id FROM users WHERE admin=1 ORDER BY id LIMIT 1').get();
        if (!adm) { console.error('Kein Admin-Nutzer vorhanden'); process.exit(1); }
        uid = adm.id;
      }
      try {
        const j = createRecovery({ userId: uid, hours: +opt('--hours', 24), by: 'cli' });
        const link = recoverLink(opt('--url', ''), j.code);
        const outFile = path.join(DATA_DIR, 'recovery-link.txt');
        fs.writeFileSync(outFile, link + '\n', { mode: 0o600 });
        console.log('Wiederherstellung für ' + j.user.name + ' (id ' + j.user.id + (j.user.admin ? ', Admin' : '') + ')');
        console.log('Gültig bis: ' + fmt(j.expires) + ' (einmalig)');
        console.log('Link: ' + link);
        console.log('Auch in: ' + outFile);
      } catch (e) { console.error(e.message || e); process.exit(1); }
    }
    else if (cmd === 'invites') { const l = db.prepare('SELECT id,created,expires,uses,max_uses,role,revoked FROM invites ORDER BY id').all(); console.log(l.map(i => i.id + '\t' + i.role + '\t' + i.uses + '/' + i.max_uses + '\t' + (i.revoked ? 'widerrufen' : i.expires < now() ? 'abgelaufen' : i.uses >= i.max_uses ? 'verbraucht' : 'OFFEN bis ' + fmt(i.expires))).join('\n') || 'Keine Einladungen'); }
    else if (cmd === 'revoke-invite') { const r = flag('--all') ? db.prepare('UPDATE invites SET revoked=1 WHERE revoked=0 AND uses<max_uses').run() : db.prepare('UPDATE invites SET revoked=1 WHERE id=?').run(+A[0]); audit('cli', 'invite-revoke', flag('--all') ? 'alle offenen' : 'id ' + A[0]); console.log('Widerrufen: ' + r.changes); }
    else if (cmd === 'users') { const l = db.prepare('SELECT u.id,u.name,u.admin,(SELECT COUNT(*) FROM devices d WHERE d.user_id=u.id) devices,' + RIDE_COUNT_SQL + ' rides FROM users u ORDER BY u.id').all(); console.log(l.map(u => u.id + '\t' + u.name + (u.admin ? ' (Admin)' : '') + '\tGeräte: ' + u.devices + '\tFahrten: ' + u.rides).join('\n') || 'Keine Nutzer'); console.log('Plätze: ' + l.length + '/' + MAX_USERS); }
    else if (cmd === 'remove') { const r = db.prepare('DELETE FROM users WHERE id=?').run(+A[0]); audit('cli', 'user-remove', 'id ' + A[0]); console.log(r.changes ? 'Nutzer entfernt' : 'Nicht gefunden'); }
    else if (cmd === 'devices') { console.log(db.prepare('SELECT d.id,u.name,d.label,d.created,d.last_seen FROM devices d JOIN users u ON u.id=d.user_id ORDER BY d.id').all().map(d => d.id + '\t' + d.name + '\t' + (d.label || '') + '\tzuletzt ' + fmt(d.last_seen || d.created)).join('\n') || 'Keine Geräte'); }
    else if (cmd === 'remove-device') { const r = db.prepare('DELETE FROM devices WHERE id=?').run(+A[0]); audit('cli', 'device-remove', 'id ' + A[0]); console.log(r.changes ? 'Gerät entfernt' : 'Nicht gefunden'); }
    else if (cmd === 'audit') { console.log(db.prepare('SELECT * FROM (SELECT ts,actor,action,detail FROM audit ORDER BY id DESC LIMIT ?) ORDER BY ts').all(+A[0] || 30).map(a => fmt(a.ts) + '\t' + a.actor + '\t' + a.action + '\t' + a.detail).join('\n') || 'Leer'); }
    else console.log('Befehle: serve | create-invite [--admin] [--max-uses N] [--hours H] [--url URL] | create-recovery [--user-id N] [--hours H] [--url URL] | invites | revoke-invite <id>|--all | users | remove <id> | devices | remove-device <id> | audit [n] | backup [datei]');
    process.exit(0);
  })();
} else {
  main();
}

function main() {
const fresh = adminToken();
const RL = new Map();
function limited(ip, key, max, win, peek) { const k = ip + '|' + key, t = now(); let a = (RL.get(k) || []).filter(x => t - x < win); if (a.length >= max) { RL.set(k, a); return true; } if (!peek) a.push(t); RL.set(k, a); return false; }
/* v0.17.14: TV-Sitzungen nur im RAM – kein Schema, keine Fahrten anderer Nutzer */
const TV_TTL = 8 * 3600e3, TV_IDLE = 30 * 60e3, TV_STALE = 8e3, TV_MAX = 80;
const tvByHost = new Map(), tvCodes = new Map();
function tvCode6() { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = ''; for (const b of crypto.randomBytes(6)) s += a[b % a.length]; return s; }
function tvNum(v, lo, hi) { v = +v; if (!Number.isFinite(v)) return lo; return Math.min(hi, Math.max(lo, v)); }
function tvCleanState(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  const bots = [];
  if (Array.isArray(raw.bots)) for (const b of raw.bots.slice(0, 12)) {
    if (!b || typeof b !== 'object') continue;
    bots.push({ n: clean(b.n, 16), c: clean(b.c, 16), dist: tvNum(b.dist, -1e6, 1e6), p: tvNum(b.p, 0, 2500), v: tvNum(b.v, 0, 40) });
  }
  return {
    route: clean(raw.route, 40) || 'coast',
    mode: clean(raw.mode, 16) || 'free',
    wo: clean(raw.wo, 40),
    s: tvNum(raw.s, 0, 1e6), dist: tvNum(raw.dist, 0, 1e6), t: tvNum(raw.t, 0, 86400),
    v: tvNum(raw.v, 0, 40), power: tvNum(raw.power, 0, 2500), cad: tvNum(raw.cad, 0, 250),
    hr: tvNum(raw.hr, 0, 250), paused: !!raw.paused, ended: !!raw.ended,
    seg: clean(raw.seg, 48), target: tvNum(raw.target, 0, 2500),
    woI: Math.round(tvNum(raw.woI, 0, 80)), woT: tvNum(raw.woT, 0, 86400),
    tod: clean(raw.tod, 16), wx: clean(raw.wx, 16), bots
  };
}
function tvSweep(t) {
  for (const [h, s] of tvByHost) {
    if (!s || s.exp < t || (s.ended && t - s.hostSeen > 60e3) || t - s.hostSeen > TV_IDLE) {
      tvByHost.delete(h); if (s && s.code) tvCodes.delete(s.code);
    }
  }
}
function tvCreate() {
  tvSweep(now());
  if (tvByHost.size >= TV_MAX) { const first = tvByHost.keys().next().value; const old = tvByHost.get(first); tvByHost.delete(first); if (old) tvCodes.delete(old.code); }
  let code = tvCode6(); for (let i = 0; i < 8 && tvCodes.has(code); i++) code = tvCode6();
  const hostTok = rnd(32), sess = { code, hostHash: sha(hostTok), viewHash: '', state: null, seq: 0, created: now(), exp: now() + TV_TTL, hostSeen: now(), viewSeen: 0, ended: false, hostTok };
  tvByHost.set(sess.hostHash, sess); tvCodes.set(code, sess.hostHash);
  return sess;
}
function tvByCode(code) { const h = tvCodes.get(code); return h ? tvByHost.get(h) : null; }
function tvHost(req) { const t = bearer(req); if (!t || t.length < 16 || t.length > 200) return null; const s = tvByHost.get(sha(t)); if (!s || s.exp < now()) return null; return s; }
function tvView(req) {
  const t = bearer(req); if (!t || t.length < 16 || t.length > 200) return null;
  const h = sha(t);
  for (const s of tvByHost.values()) if (s.viewHash && eqHash(s.viewHash, h) && s.exp >= now()) return s;
  return null;
}
setInterval(() => {
  const t = now();
  for (const [k, a] of RL) if (!a.length || t - a[a.length - 1] > 3600e3) RL.delete(k);
  for (const [h, s] of opsSessions) if (!s || s.exp < t) opsSessions.delete(h);
  db.prepare('DELETE FROM pairings WHERE expires < ?').run(t - 3600e3);
  tvSweep(t);
  db.prepare('DELETE FROM recoveries WHERE (used_at IS NOT NULL AND used_at < ?) OR expires < ?').run(t - 7 * 864e5, t - 7 * 864e5);
  db.prepare('DELETE FROM strava_states WHERE expires < ?').run(t);
  for (const [k, v] of stravaPending) if (v.expires < t) stravaPending.delete(k);
}, 600e3).unref();

// v0.16.47: Sicherheits-Header für alle Antworten (App, API, 404)
const CSP = "default-src 'self'; script-src 'self' 'unsafe-inline' https://www.gstatic.com; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; connect-src 'self' https: wss: http:; font-src 'self' data:; media-src 'self' blob: data:; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'";
const SEC_HEADERS = { 'Content-Security-Policy': CSP, 'X-Frame-Options': 'DENY', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'strict-origin-when-cross-origin', 'Permissions-Policy': 'camera=(), microphone=(), geolocation=(), payment=(), usb=(self), bluetooth=(self)' };
function send(res, status, obj) { res.writeHead(status, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SEC_HEADERS)); res.end(JSON.stringify(obj)); }
function redirect(res, loc) { res.writeHead(302, Object.assign({ Location: loc, 'Cache-Control': 'no-store' }, SEC_HEADERS)); res.end(); }
function cors(req, res) {
  const o = req.headers.origin; if (!o) return true;
  const host = req.headers.host;
  if (o === 'http://' + host || o === 'https://' + host || ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type'); res.setHeader('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS'); res.setHeader('Access-Control-Max-Age', '600'); return true; }
  return false;
}
function body(req, max = 20000) { return new Promise((ok, bad) => { if (+(req.headers['content-length'] || 0) > max) { req.resume(); return bad(new Error('zu gross')); } let n = 0, over = false; const a = []; req.on('data', c => { if (over) return; n += c.length; if (n > max) { over = true; a.length = 0; bad(new Error('zu gross')); } else a.push(c); }); req.on('end', () => { if (over) return; try { ok(a.length ? JSON.parse(Buffer.concat(a).toString('utf8')) : {}); } catch (e) { bad(new Error('JSON ungültig')); } }); req.on('error', bad); }); }
function bearer(req) { const h = req.headers.authorization || ''; return h.startsWith('Bearer ') ? h.slice(7).trim() : ''; }
function device(req) { const t = bearer(req); if (!t) return null; const d = db.prepare('SELECT d.id did, u.* FROM devices d JOIN users u ON u.id=d.user_id WHERE d.token_hash=?').get(sha(t)); if (d) db.prepare('UPDATE devices SET last_seen=? WHERE id=?').run(now(), d.did); return d || null; }
function isLocal(req) { const a = req.socket.remoteAddress || ''; if (!(a === '127.0.0.1' || a === '::1' || a === '::ffff:127.0.0.1')) return false; return !['x-forwarded-for', 'x-forwarded-proto', 'x-forwarded-host', 'forwarded', 'x-real-ip', 'via', 'cf-connecting-ip'].some(h => req.headers[h] !== undefined); }
function isAdminToken(req) { if (!isLocal(req)) return false; const t = bearer(req); const h = db.prepare("SELECT v FROM meta WHERE k='admin_hash'").get(); return !!(t && h && crypto.timingSafeEqual(Buffer.from(sha(t)), Buffer.from(h.v))); }
const eqHash = (a, b) => typeof a === 'string' && typeof b === 'string' && a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
const onlyKeys = (b, keys) => b && typeof b === 'object' && !Array.isArray(b) && Object.keys(b).every(k => keys.includes(k));
const clean = (s, n) => String(s == null ? '' : s).replace(/[<>&"'\\\u0000-\u001f]/g, '').trim().slice(0, n);
const cleanText = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f]/g, '').trim().slice(0, n);
function newDevice(uid, label, tokenHash) { const tok = tokenHash ? null : rnd(32); db.prepare('INSERT INTO devices(user_id,token_hash,label,created,last_seen) VALUES(?,?,?,?,?)').run(uid, tokenHash || sha(tok), clean(label, 40), now(), now()); return tok; }
const userCount = countUsers;
/* Betreiber-Sitzungen nur im Speicher; Token-Hash, nie Klartext-Passwort */
const opsSessions = new Map();
function opsPasswordOk(pw) {
  if (!OPS_ENABLED) return false;
  const a = Buffer.from(sha(String(pw == null ? '' : pw)));
  const b = Buffer.from(sha(ADMIN_PASSWORD));
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
function opsSessionOk(req) {
  const t = bearer(req);
  if (!t || t.length < 16 || t.length > 200) return false;
  const h = sha(t);
  const s = opsSessions.get(h);
  if (!s || s.exp < now()) { opsSessions.delete(h); return false; }
  s.exp = now() + OPS_TTL;
  return true;
}
function opsRideRow(r) {
  return {
    id: r.client_id, date: r.date, route: r.route || '', mode: r.mode || '',
    t: r.t, dist: r.dist, elev: r.elev, avgP: r.avg_p, np: r.np, tss: r.tss, avgHr: r.avg_hr,
    uploaded: r.uploaded, updatedAt: r.updated_at || r.uploaded, deletedAt: r.deleted_at || null
  };
}
function opsUsersWithRides() {
  const users = db.prepare('SELECT id,name,created,admin FROM users ORDER BY id').all();
  const rides = db.prepare('SELECT user_id,client_id,date,route,mode,t,dist,elev,avg_p,np,tss,avg_hr,uploaded,updated_at,deleted_at FROM rides ORDER BY date DESC').all();
  const by = new Map();
  for (const u of users) by.set(u.id, { id: u.id, name: u.name, admin: !!u.admin, created: u.created, rides: [] });
  for (const r of rides) {
    const u = by.get(r.user_id);
    if (u) u.rides.push(opsRideRow(r));
  }
  return Array.from(by.values());
}
// Strava-Freigaben, die das angemeldete Gerät noch bestätigen muss (nur im Speicher, 10 min)
const stravaPending = new Map();
function serverUrlFor(req) { if (PUBLIC_URL) return PUBLIC_URL; const proto = (TRUST_PROXY && req.headers['x-forwarded-proto']) || 'http'; return proto + '://' + req.headers.host; }
function appLink(req, params) { const u = new URL(SERVE_APP ? serverUrlFor(req) + '/' : APP_URL); for (const [k, v] of Object.entries(params)) u.searchParams.set(k, v); return u.toString(); }
// Rücksprung zur App, von der aus verbunden wurde (GitHub Pages oder eigener Server)
function stravaReturn(req) { const o = req.headers.origin; if (!o || !ORIGINS.includes(o)) return ''; return new URL(APP_URL).origin === o ? APP_URL : o + '/'; }
function stravaDest(req, status, ret, code) { const u = new URL(ret || (SERVE_APP ? serverUrlFor(req) + '/' : APP_URL)); u.searchParams.set('strava', status); if (code) u.searchParams.set('sc', code); u.hash = 'community'; return u.toString(); }
const stravaActUrl = id => id ? 'https://www.strava.com/activities/' + encodeURIComponent(String(id)) : null;

async function getValidStravaToken(userId) {
  const row = db.prepare('SELECT access_token_enc, refresh_token_enc, expires_at FROM strava_tokens WHERE user_id=?').get(userId);
  if (!row) return null;
  const nowSec = Math.floor(now() / 1000);
  if (row.expires_at > nowSec + 120) return decToken(row.access_token_enc);
  const refreshTok = decToken(row.refresh_token_enc);
  const r = await fetch(STRAVA_OAUTH_BASE + '/oauth/token', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ client_id: STRAVA_CLIENT_ID, client_secret: STRAVA_CLIENT_SECRET, grant_type: 'refresh_token', refresh_token: refreshTok }),
    signal: AbortSignal.timeout(15000)
  });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!r.ok || !j || !j.access_token) {
    const err = new Error('Strava-Token konnte nicht erneuert werden');
    err.stravaStatus = r.status;
    throw err;
  }
  const newAccessEnc = encToken(j.access_token);
  const newRefreshEnc = encToken(j.refresh_token || refreshTok);
  const newExp = Math.floor(+j.expires_at || (nowSec + 3600));
  db.prepare('UPDATE strava_tokens SET access_token_enc=?, refresh_token_enc=?, expires_at=?, updated_at=? WHERE user_id=?').run(newAccessEnc, newRefreshEnc, newExp, now(), userId);
  return j.access_token;
}

function interpretStravaUpload(up) {
  const uploadId = up && (up.id_str || (up.id != null ? String(up.id) : null)) || null;
  const activityId = up && (up.activity_id_str || (up.activity_id != null ? String(up.activity_id) : null)) || null;
  const err = up && up.error ? String(up.error) : null;
  const dupMatch = err && err.match(/duplicate of activity\s+(\d+)/i);
  if (dupMatch) return { status: 'duplicate', uploadId, activityId: dupMatch[1], error: null };
  if (activityId) return { status: 'ready', uploadId, activityId, error: null };
  if (err) return { status: 'error', uploadId, activityId: null, error: err.slice(0, 200) };
  return { status: 'processing', uploadId, activityId: null, error: null };
}

async function pollStravaUploadOnce(accessToken, uploadId) {
  const r = await fetch(STRAVA_API_BASE + '/api/v3/uploads/' + encodeURIComponent(uploadId), {
    headers: { Authorization: 'Bearer ' + accessToken },
    signal: AbortSignal.timeout(15000)
  });
  let j = null;
  try { j = await r.json(); } catch (e) { j = null; }
  if (!j) return null;
  return interpretStravaUpload(j);
}

// Offene Uploads nachführen, damit in der App nichts dauerhaft auf «Wird hochgeladen» steht
async function refreshStravaUploads(userId) {
  const t = now(), fail = db.prepare("UPDATE strava_uploads SET status='error', error=?, updated_at=? WHERE user_id=? AND client_id=?");
  for (const r of db.prepare("SELECT client_id, upload_id, status, updated_at FROM strava_uploads WHERE user_id=? AND status IN ('uploading','processing') ORDER BY updated_at DESC LIMIT 5").all(userId)) {
    if (r.status === 'uploading' || !r.upload_id) { if (t - r.updated_at > 120e3) fail.run('Upload unterbrochen – bitte nochmals', t, userId, r.client_id); continue; }
    let polled = null;
    try { const tok = STRAVA_CONFIGURED && await getValidStravaToken(userId); if (tok) polled = await pollStravaUploadOnce(tok, r.upload_id); } catch (e) { /* unten: Zeitlimit */ }
    if (polled && polled.status !== 'processing') db.prepare('UPDATE strava_uploads SET activity_id=?, status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run(polled.activityId, polled.status, polled.error, t, userId, r.client_id);
    else if (t - r.updated_at > 3600e3) fail.run('Strava hat nicht geantwortet – bitte nochmals', t, userId, r.client_id);
  }
}

const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'application/javascript; charset=utf-8', '.mjs': 'application/javascript; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.webp': 'image/webp',
  '.ktx2': 'application/octet-stream', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream',
  '.md': 'text/markdown; charset=utf-8', '.sh': 'text/plain; charset=utf-8'
};
const STATIC = new Set(['index.html', 'sw.js', 'manifest.json', 'INSTALL.md', 'README.md', 'CHANGELOG.md', 'icons/icon-192.png', 'icons/icon-512.png', 'vendor/three.module.min.js', 'tv/index.html']);
/* Gfx-Assets / Three.js-Addons: Prefix + sichere Endung, kein freies Dateisystem */
const STATIC_PREFIX = ['assets/', 'vendor/jsm/'];
const STATIC_EXT = new Set(['.js', '.mjs', '.json', '.png', '.jpg', '.jpeg', '.webp', '.ktx2', '.gltf', '.glb', '.bin']);
function serveStatic(req, res, p) {
  let f; try { f = decodeURIComponent(p); } catch (e) { return send(res, 400, { error: 'Ungültige Anfrage' }); }
  if (f === '/' || f === '') f = '/index.html';
  /* v0.17.14: TV-Empfänger – gleiche App, Client erkennt /tv */
  if (f === '/tv' || f === '/tv/') f = '/index.html';
  f = f.replace(/^\//, '');
  if (!f || f.includes('\0') || /\\/.test(f)) { res.writeHead(404, SEC_HEADERS); return res.end('Nicht gefunden'); }
  /* Nur POSIX-Normalisierung; Traversal und absolute Pfade ablehnen */
  const norm = path.posix.normalize(f);
  if (norm !== f || norm.startsWith('..') || norm.includes('/../') || path.posix.isAbsolute(norm)) {
    res.writeHead(404, SEC_HEADERS); return res.end('Nicht gefunden');
  }
  f = norm;
  const ext = path.posix.extname(f).toLowerCase();
  const allowExact = STATIC.has(f);
  const allowPref = STATIC_PREFIX.some(function (pre) { return f.startsWith(pre); }) && STATIC_EXT.has(ext);
  if (!allowExact && !allowPref) { res.writeHead(404, SEC_HEADERS); return res.end('Nicht gefunden'); }
  const root = path.resolve(APP_DIR);
  const abs = path.resolve(root, f);
  if (abs !== root && !abs.startsWith(root + path.sep)) { res.writeHead(404, SEC_HEADERS); return res.end('Nicht gefunden'); }
  fs.readFile(abs, (e, d) => {
    if (e) { res.writeHead(404, SEC_HEADERS); return res.end('Nicht gefunden'); }
    res.writeHead(200, Object.assign({ 'Content-Type': MIME[ext] || 'application/octet-stream', 'Cache-Control': 'no-cache' }, SEC_HEADERS));
    res.end(d);
  });
}

const server = http.createServer(async (req, res) => {
  const ip = ((TRUST_PROXY && req.headers['x-forwarded-for']) || req.socket.remoteAddress || '').toString().split(',')[0].trim();
  try {
    let url; try { url = new URL(req.url, 'http://x'); } catch (e) { return send(res, 400, { error: 'Ungültige Anfrage' }); }
    const p = url.pathname;
    if (!p.startsWith('/api/')) { if (SERVE_APP && req.method === 'GET') return serveStatic(req, res, p); res.writeHead(404); return res.end('Nicht gefunden'); }
    if (!cors(req, res)) return send(res, 403, { error: 'Origin nicht erlaubt' });
    if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }
    /* TV-Sync läuft mehrmals pro Sekunde – eigenes Limit, nicht das Community-Kontingent */
    if (p.startsWith('/api/tv/')) {
      if (p === '/api/tv/push' || p === '/api/tv/poll' || p === '/api/tv/beat') {
        if (limited(ip, 'tvlive', 1800, 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      } else if (limited(ip, 'all', 600, 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
    } else if (limited(ip, 'all', 600, 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });

    if (p === '/api/health') return send(res, 200, { ok: true, app: 'indoorwatt-community', users: userCount(), max: MAX_USERS, serveApp: SERVE_APP, serverdaten: OPS_ENABLED, tv: true });

    /* v0.17.14: ephemere TV-Kopplung – nur im Speicher, keine Nutzerdaten, Token-Hashes */
    if (p === '/api/tv/create' && req.method === 'POST') {
      if (limited(ip, 'tvcreate', 20, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const b = await body(req); if (!onlyKeys(b, [])) return send(res, 403, { error: 'Unzulässige Felder' });
      const sess = tvCreate(), hostToken = sess.hostTok; delete sess.hostTok;
      return send(res, 200, { code: sess.code, hostToken, expiresIn: TV_TTL, pollMs: 250 });
    }
    if (p === '/api/tv/join' && req.method === 'POST') {
      if (limited(ip, 'tvjoin', 30, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const b = await body(req); if (!onlyKeys(b, ['code'])) return send(res, 403, { error: 'Unzulässige Felder' });
      const code = String(b.code == null ? '' : b.code).trim().toUpperCase().replace(/[^A-Z2-9]/g, '').slice(0, 8);
      const sess = tvByCode(code);
      if (!sess || sess.ended || sess.exp < now()) return send(res, 404, { error: 'Code ungültig oder abgelaufen' });
      const viewTok = rnd(32);
      sess.viewHash = sha(viewTok); sess.viewSeen = now();
      return send(res, 200, { viewToken: viewTok, expiresIn: Math.max(0, sess.exp - now()), pollMs: 250 });
    }
    if (p === '/api/tv/push' && req.method === 'POST') {
      const sess = tvHost(req); if (!sess) return send(res, 401, { error: 'Nicht angemeldet' });
      const b = await body(req, 16000); if (!onlyKeys(b, ['state'])) return send(res, 403, { error: 'Unzulässige Felder' });
      const st = tvCleanState(b.state); if (!st) return send(res, 400, { error: 'Ungültiger Zustand' });
      sess.state = st; sess.seq++; sess.hostSeen = now(); sess.exp = Math.max(sess.exp, now() + TV_IDLE);
      return send(res, 200, { ok: true, seq: sess.seq, viewers: sess.viewHash ? 1 : 0 });
    }
    if (p === '/api/tv/poll' && req.method === 'GET') {
      const sess = tvView(req); if (!sess) return send(res, 401, { error: 'Nicht angemeldet' });
      sess.viewSeen = now();
      const since = Math.max(0, Math.floor(+url.searchParams.get('since') || 0));
      const hostAlive = now() - sess.hostSeen < TV_STALE;
      if (sess.ended) return send(res, 200, { seq: sess.seq, ended: true, hostAlive: false, state: null });
      if (sess.seq <= since) return send(res, 200, { seq: sess.seq, ended: false, hostAlive, state: null });
      return send(res, 200, { seq: sess.seq, ended: false, hostAlive, state: sess.state });
    }
    if (p === '/api/tv/beat' && req.method === 'POST') {
      const host = tvHost(req), view = host ? null : tvView(req);
      const sess = host || view; if (!sess) return send(res, 401, { error: 'Nicht angemeldet' });
      if (host) sess.hostSeen = now(); else sess.viewSeen = now();
      sess.exp = Math.max(sess.exp, now() + TV_IDLE);
      return send(res, 200, { ok: true, ended: !!sess.ended, hostAlive: now() - sess.hostSeen < TV_STALE, viewers: sess.viewHash ? 1 : 0 });
    }
    if (p === '/api/tv/end' && req.method === 'POST') {
      const sess = tvHost(req); if (!sess) return send(res, 401, { error: 'Nicht angemeldet' });
      sess.ended = true; sess.state = null; sess.seq++; sess.hostSeen = now();
      return send(res, 200, { ok: true });
    }

    /* v0.16.117: Betreiber-Zugang Serverdaten – getrennt von Community-Admin (/api/admin) */
    if (p.startsWith('/api/serverdaten')) {
      if (!OPS_ENABLED) return send(res, 503, { error: 'Serverdaten-Zugang nicht eingerichtet' });
      if (limited(ip, 'ops', 60, 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      if (p === '/api/serverdaten/login' && req.method === 'POST') {
        if (limited(ip, 'opsfail', 8, 15 * 60e3, true)) return send(res, 429, { error: 'Zu viele Fehlversuche, bitte später nochmals' });
        const b = await body(req);
        if (!onlyKeys(b, ['password'])) { limited(ip, 'opsfail', 8, 15 * 60e3); audit('anon', 'ops-denied', 'unzulässige Felder', ip); return send(res, 403, { error: 'Unzulässige Felder' }); }
        const pw = b.password;
        if (typeof pw !== 'string' || pw.length < 1 || pw.length > 200 || !opsPasswordOk(pw)) {
          limited(ip, 'opsfail', 8, 15 * 60e3);
          audit('anon', 'ops-login-fail', 'falsches Passwort', ip);
          return send(res, 403, { error: 'Passwort ungültig' });
        }
        const tok = rnd(32);
        opsSessions.set(sha(tok), { exp: now() + OPS_TTL });
        audit('ops', 'ops-login', 'ok', ip);
        return send(res, 200, { ok: true, token: tok, expiresIn: OPS_TTL });
      }
      if (!opsSessionOk(req)) {
        if (p !== '/api/serverdaten/login') audit('anon', 'ops-denied', req.method + ' ' + p, ip);
        return send(res, 401, { error: 'Nicht angemeldet' });
      }
      if (p === '/api/serverdaten/logout' && req.method === 'POST') {
        const t = bearer(req); if (t) opsSessions.delete(sha(t));
        audit('ops', 'ops-logout', '', ip);
        return send(res, 200, { ok: true });
      }
      if (p === '/api/serverdaten/rides' && req.method === 'GET') {
        return send(res, 200, { users: opsUsersWithRides() });
      }
      if (p === '/api/serverdaten/rides/delete' && req.method === 'POST') {
        if (limited(ip, 'ops-del', 60, 3600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
        const b = await body(req);
        if (!onlyKeys(b, ['userId', 'id'])) return send(res, 403, { error: 'Unzulässige Felder' });
        const uid = Math.floor(+b.userId);
        const cid = clean(b.id, 64);
        if (!Number.isFinite(uid) || uid < 1 || !cid) return send(res, 400, { error: 'Ungültige Anfrage' });
        const ts = now();
        const r = db.prepare('UPDATE rides SET deleted_at=?, updated_at=? WHERE user_id=? AND client_id=? AND deleted_at IS NULL').run(ts, ts, uid, cid);
        audit('ops', 'ops-ride-delete', 'user ' + uid + ' ride ' + cid, ip);
        return send(res, 200, { ok: true, deleted: r.changes });
      }
      return send(res, 404, { error: 'Unbekannt' });
    }

    // v0.16.48: Strava OAuth Callback (Browser-Redirect von Strava; kein Bearer-Token, strikte One-Time-State-Prüfung)
    if (p === '/api/strava/callback' && req.method === 'GET') {
      if (limited(ip, 'strava-cb', 30, 600e3)) return redirect(res, stravaDest(req, 'error'));
      const state = url.searchParams.get('state') || '';
      const errParam = url.searchParams.get('error') || '';
      const code = url.searchParams.get('code') || '';
      if (!state || state.length < 16 || state.length > 128) return redirect(res, stravaDest(req, 'error'));
      let stRow = null;
      db.exec('BEGIN IMMEDIATE');
      try {
        const sh = sha(state);
        stRow = db.prepare('SELECT user_id, expires, ret FROM strava_states WHERE state_hash=?').get(sh);
        if (stRow) db.prepare('DELETE FROM strava_states WHERE state_hash=?').run(sh);
        db.exec('COMMIT');
      } catch (e) { try { db.exec('ROLLBACK'); } catch (e2) { /* schon zu */ } throw e; }
      if (!stRow || stRow.expires < now()) return redirect(res, stravaDest(req, 'error'));
      if (errParam === 'access_denied') return redirect(res, stravaDest(req, 'cancelled', stRow.ret));
      if (errParam || !code || !STRAVA_CONFIGURED) return redirect(res, stravaDest(req, 'error', stRow.ret));
      try {
        const tr = await fetch(STRAVA_OAUTH_BASE + '/oauth/token', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ client_id: STRAVA_CLIENT_ID, client_secret: STRAVA_CLIENT_SECRET, code, grant_type: 'authorization_code' }),
          signal: AbortSignal.timeout(15000)
        });
        const tj = await tr.json();
        if (!tr.ok || !tj || !tj.access_token || !tj.refresh_token) return redirect(res, stravaDest(req, 'error', stRow.ret));
        const ath = tj.athlete || {};
        const athleteId = String(ath.id || '');
        const rawName = [ath.firstname, ath.lastname].filter(Boolean).join(' ') || ath.username || ('Athlet ' + athleteId);
        const athleteName = cleanText(rawName, 80);
        const expAt = Math.floor(+tj.expires_at || (Math.floor(now() / 1000) + 3600));
        const scope = cleanText(url.searchParams.get('scope') || tj.scope || 'activity:write', 120);
        // Noch nicht verbinden: erst muss sich das Gerät melden, das den Vorgang gestartet hat. So kann niemand
        // sein Strava-Konto über einen zugeschickten Link an ein fremdes Community-Konto hängen.
        const confirm = rnd(32);
        stravaPending.set(sha(confirm), { userId: stRow.user_id, athleteId, athleteName, access: encToken(tj.access_token), refresh: encToken(tj.refresh_token), expAt, scope, expires: now() + STRAVA_STATE_TTL });
        return redirect(res, stravaDest(req, 'confirm', stRow.ret, confirm));
      } catch (e) {
        return redirect(res, stravaDest(req, 'error', stRow.ret));
      }
    }

    if (p.startsWith('/api/admin/')) {
      const du = device(req), local = isAdminToken(req);
      // Sperre nur für Unberechtigte: fremde Fehlversuche mit derselben IP sperren den echten Admin nicht aus
      if (!(du && du.admin) && !local && limited(ip, 'adminfail', 10, 3600e3, true)) return send(res, 429, { error: 'Zu viele Fehlversuche' });
      if (limited(du ? 'u' + du.id : ip, 'admin', 20, 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      if (!(du && du.admin) && !local) { limited(ip, 'adminfail', 10, 3600e3); audit(du ? 'user:' + du.id : 'anon', 'admin-denied', req.method + ' ' + p, ip); return send(res, 403, { error: 'Nur für den Admin' }); }
      const actor = du && du.admin ? 'user:' + du.id + '/dev:' + du.did : 'local-token';
      if (p === '/api/admin/invite' && req.method === 'POST') {
        const b = await body(req);
        if (!onlyKeys(b, ['maxUses', 'role'])) return send(res, 403, { error: 'Unzulässige Felder' });
        if (b.role !== undefined && b.role !== 'member' && !(b.role === 'admin' && local)) { audit(actor, 'admin-denied', 'Admin-Einladung per HTTP', ip); return send(res, 403, { error: 'Admin-Einladungen nur lokal (CLI im Container)' }); }
        if (userCount() >= MAX_USERS) return send(res, 409, { error: 'Alle ' + MAX_USERS + ' Plätze sind belegt' });
        const j = createInvite({ role: b.role, maxUses: b.maxUses, by: actor, ip });
        return send(res, 200, { code: j.code, expires: j.expires, maxUses: j.maxUses, role: j.role, link: appLink(req, { join: j.code, srv: serverUrlFor(req) }) });
      }
      if (p === '/api/admin/users') { const users = db.prepare('SELECT u.id,u.name,u.created,u.admin,(SELECT COUNT(*) FROM devices d WHERE d.user_id=u.id) devices,' + RIDE_COUNT_SQL + ' rides FROM users u ORDER BY u.id').all(); return send(res, 200, { users, max: MAX_USERS, me: du ? du.id : null }); }
      if (p === '/api/admin/invites') return send(res, 200, { invites: db.prepare('SELECT id,created,expires,uses,max_uses,role,revoked FROM invites WHERE revoked=0 AND uses<max_uses AND expires>? ORDER BY id').all(now()) });
      if (p === '/api/admin/devices') return send(res, 200, { devices: db.prepare('SELECT d.id,d.user_id,u.name,d.label,d.created,d.last_seen FROM devices d JOIN users u ON u.id=d.user_id ORDER BY d.id').all(), me: du ? du.did : null });
      if (p === '/api/admin/audit') return send(res, 200, { audit: db.prepare('SELECT ts,actor,action,detail FROM audit ORDER BY id DESC LIMIT 50').all() });
      if (req.method === 'POST' && ['/api/admin/remove', '/api/admin/remove-device', '/api/admin/revoke'].includes(p)) {
        const b = await body(req); const id = Math.floor(+b.id);
        if (p === '/api/admin/revoke') { const r = b.all === true ? db.prepare('UPDATE invites SET revoked=1 WHERE revoked=0 AND uses<max_uses').run() : db.prepare('UPDATE invites SET revoked=1 WHERE id=?').run(id); audit(actor, 'invite-revoke', b.all === true ? 'alle offenen' : 'id ' + id, ip); return send(res, 200, { ok: true, revoked: r.changes }); }
        if (p === '/api/admin/remove') {
          if (du && id === du.id) return send(res, 400, { error: 'Du kannst dich nicht selbst entfernen' });
          const t = db.prepare('SELECT admin FROM users WHERE id=?').get(id);
          if (t && t.admin && db.prepare('SELECT COUNT(*) n FROM users WHERE admin=1').get().n <= 1) return send(res, 400, { error: 'Der letzte Admin kann nicht entfernt werden' });
          const r = db.prepare('DELETE FROM users WHERE id=?').run(id); audit(actor, 'user-remove', 'id ' + id, ip); return send(res, 200, { ok: r.changes > 0 });
        }
        if (du && id === du.did) return send(res, 400, { error: 'Dieses Gerät meldest du über «Abmelden» ab' });
        const r = db.prepare('DELETE FROM devices WHERE id=?').run(id); audit(actor, 'device-remove', 'id ' + id, ip); return send(res, 200, { ok: r.changes > 0 });
      }
      return send(res, 404, { error: 'Unbekannt' });
    }

    if (p === '/api/join' && req.method === 'POST') {
      // Zuerst pro IP, damit abgewiesene Anfragen eines Einzelnen das gemeinsame Limit nicht aufbrauchen
      if (limited(ip, 'joinfail', 5, 15 * 60e3, true) || limited(ip, 'join', 10, 15 * 60e3) || limited('*', 'joinall', 300, 3600e3)) return send(res, 429, { error: 'Zu viele Versuche, bitte später nochmals' });
      const fail = (st, msg) => { limited(ip, 'joinfail', 5, 15 * 60e3); return send(res, st, { error: msg }); };
      const b = await body(req);
      if (!onlyKeys(b, ['code', 'name', 'label'])) { audit('anon', 'join-denied', 'unzulässige Felder', ip); return fail(403, 'Unzulässige Felder'); }
      const code = String(b.code == null ? '' : b.code).trim().toUpperCase(); const name = clean(b.name, 24);
      if (!/^[A-Z2-9]{8}$/.test(code)) return fail(403, 'Beitritt nur mit gültiger Einladung');
      if (!name) return send(res, 400, { error: 'Bitte einen Namen eingeben' });
      let out;
      db.exec('BEGIN IMMEDIATE');
      try {
        const inv = db.prepare('SELECT * FROM invites WHERE code_hash=?').get(sha(code));
        if (!inv || inv.revoked || inv.expires < now() || (inv.uses || 0) >= (inv.max_uses || 1)) { db.exec('ROLLBACK'); return fail(403, 'Einladung ungültig, abgelaufen oder schon benutzt'); }
        if (userCount() >= MAX_USERS) { db.exec('ROLLBACK'); return send(res, 409, { error: 'Die Community ist voll (' + MAX_USERS + ' Nutzer)' }); }
        const admin = inv.role === 'admin' ? 1 : 0;
        const uid = Number(db.prepare('INSERT INTO users(name,created,admin) VALUES(?,?,?)').run(name, now(), admin).lastInsertRowid);
        db.prepare('UPDATE invites SET uses=COALESCE(uses,0)+1, used_by=COALESCE(used_by,?), used_at=? WHERE id=?').run(uid, now(), inv.id);
        out = { token: newDevice(uid, b.label), user: { id: uid, name, admin: !!admin } };
        db.exec('COMMIT');
        audit('user:' + uid, admin ? 'join-admin' : 'join', 'Einladung ' + inv.id, ip);
      } catch (e) { try { db.exec('ROLLBACK'); } catch (e2) { /* schon zu */ } throw e; }
      return send(res, 200, out);
    }

    if (p === '/api/pair/start' && req.method === 'POST') {
      if (limited(ip, 'pair', 10, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const b = await body(req); const code = code8(), secret = rnd(24);
      const tvTok = String(b.token || ''); if (!/^[A-Za-z0-9_-]{32,128}$/.test(tvTok)) return send(res, 400, { error: 'Geräte-Token fehlt (App aktualisieren)' });
      db.prepare('INSERT INTO pairings(code_hash,secret_hash,created,expires,label,token_hash) VALUES(?,?,?,?,?,?)').run(sha(code), sha(secret), now(), now() + PAIR_TTL, clean(b.label, 40), sha(tvTok));
      return send(res, 200, { code, secret, expires: now() + PAIR_TTL, link: appLink(req, { pair: code, srv: serverUrlFor(req) }) });
    }
    if (p === '/api/pair/approve' && req.method === 'POST') {
      if (limited(ip, 'approve', 10, 10 * 60e3)) return send(res, 429, { error: 'Zu viele Versuche' });
      const u = device(req); if (!u) return send(res, 401, { error: 'Nicht angemeldet' });
      const b = await body(req); const pr = db.prepare('SELECT * FROM pairings WHERE code_hash=?').get(sha(clean(b.code, 20).toUpperCase()));
      if (!pr || pr.expires < now() || pr.user_id) return send(res, 400, { error: 'Code ungültig, abgelaufen oder schon benutzt' });
      if (!pr.token_hash || db.prepare('SELECT 1 FROM devices WHERE token_hash=?').get(pr.token_hash)) return send(res, 400, { error: 'Code ungültig, abgelaufen oder schon benutzt' });
      if (u.admin && b.confirmAdmin !== true) return send(res, 409, { error: 'Achtung: Das neue Gerät bekommt Admin-Rechte. Bitte ausdrücklich bestätigen.', needAdminConfirm: true });
      newDevice(u.id, pr.label || 'TV', pr.token_hash); db.prepare('UPDATE pairings SET user_id=? WHERE id=?').run(u.id, pr.id);
      audit('user:' + u.id + '/dev:' + u.did, u.admin ? 'pair-admin-device' : 'pair-device', pr.label || 'TV', ip);
      return send(res, 200, { ok: true, name: u.name, label: pr.label });
    }
    if (p === '/api/pair/poll' && req.method === 'POST') {
      if (limited(ip, 'poll', 300, 5 * 60e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const b = await body(req); const pr = db.prepare('SELECT * FROM pairings WHERE code_hash=?').get(sha(clean(b.code, 20).toUpperCase()));
      if (!pr || !eqHash(pr.secret_hash, sha(String(b.secret || '')))) return send(res, 404, { error: 'Unbekannt' });
      if (!pr.user_id) return send(res, 200, { status: pr.expires < now() ? 'expired' : 'pending' });
      if (pr.claimed) return send(res, 200, { status: 'claimed' });
      const usr = db.prepare('SELECT id,name,admin FROM users WHERE id=?').get(pr.user_id);
      db.prepare('UPDATE pairings SET claimed=1 WHERE id=?').run(pr.id);
      return send(res, 200, { status: 'ok', user: { id: usr.id, name: usr.name, admin: !!usr.admin } });
    }

    /* Einmalige Konto-Wiederherstellung: neues Gerät am bestehenden Nutzer, kein neuer User */
    if (p === '/api/recover' && req.method === 'POST') {
      if (limited(ip, 'recoverfail', 5, 15 * 60e3, true) || limited(ip, 'recover', 8, 15 * 60e3) || limited('*', 'recoverall', 100, 3600e3)) return send(res, 429, { error: 'Zu viele Versuche, bitte später nochmals' });
      const fail = (st, msg) => { limited(ip, 'recoverfail', 5, 15 * 60e3); return send(res, st, { error: msg }); };
      const b = await body(req);
      if (!onlyKeys(b, ['code', 'label'])) { audit('anon', 'recover-denied', 'unzulässige Felder', ip); return fail(403, 'Unzulässige Felder'); }
      const code = String(b.code == null ? '' : b.code).trim().toUpperCase();
      if (!/^[A-Z2-9]{16}$/.test(code)) return fail(403, 'Wiederherstellung ungültig oder abgelaufen');
      let out;
      db.exec('BEGIN IMMEDIATE');
      try {
        const row = db.prepare('SELECT * FROM recoveries WHERE code_hash=?').get(sha(code));
        if (!row || row.used_at || row.expires < now()) { db.exec('ROLLBACK'); return fail(403, 'Wiederherstellung ungültig oder abgelaufen'); }
        const usr = db.prepare('SELECT id,name,admin FROM users WHERE id=?').get(row.user_id);
        if (!usr) { db.exec('ROLLBACK'); return fail(403, 'Wiederherstellung ungültig oder abgelaufen'); }
        const tok = newDevice(usr.id, b.label);
        db.prepare('UPDATE recoveries SET used_at=? WHERE id=?').run(now(), row.id);
        out = { token: tok, user: { id: usr.id, name: usr.name, admin: !!usr.admin } };
        db.exec('COMMIT');
        audit('user:' + usr.id, 'recover-device', 'recovery ' + row.id, ip);
      } catch (e) { try { db.exec('ROLLBACK'); } catch (e2) { /* schon zu */ } throw e; }
      return send(res, 200, out);
    }

    const u = device(req);
    if (p === '/api/me') { if (!u) return send(res, 401, { error: 'Nicht angemeldet' }); return send(res, 200, { user: { id: u.id, name: u.name, admin: !!u.admin }, devices: db.prepare('SELECT COUNT(*) n FROM devices WHERE user_id=?').get(u.id).n }); }
    if (!u) return send(res, 401, { error: 'Nicht angemeldet' });

    // v0.16.48: Authentifizierte Strava-Endpunkte (pro Community-Nutzer getrennt)
    if (p === '/api/strava/status' && req.method === 'GET') {
      const row = db.prepare('SELECT athlete_id, athlete_name, auto_upload, connected_at, expires_at, refresh_token_enc FROM strava_tokens WHERE user_id=?').get(u.id);
      // Schlüssel verloren (z. B. Backup ohne .strava.key): als getrennt melden, damit man neu verbinden kann
      let usable = !!row; if (row) { try { decToken(row.refresh_token_enc); } catch (e) { usable = false; } }
      const nowSec = Math.floor(now() / 1000);
      return send(res, 200, {
        configured: STRAVA_CONFIGURED,
        connected: usable,
        athleteName: row ? row.athlete_name : null,
        athleteId: row ? row.athlete_id : null,
        autoUpload: row ? !!row.auto_upload : true,
        connectedAt: row ? row.connected_at : null,
        /* Access-Token kann abgelaufen sein – Erneuerung läuft über Refresh beim Upload */
        accessExpiresAt: row ? row.expires_at : null,
        accessExpired: !!(row && row.expires_at <= nowSec)
      });
    }
    if (p === '/api/strava/connect' && req.method === 'POST') {
      if (limited('u' + u.id, 'strava-connect', 20, 600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      if (!STRAVA_CONFIGURED) return send(res, 503, { error: 'Strava ist auf diesem Server noch nicht eingerichtet' });
      const state = rnd(32);
      const exp = now() + STRAVA_STATE_TTL;
      db.prepare('DELETE FROM strava_states WHERE expires < ?').run(now());
      db.prepare('INSERT INTO strava_states(state_hash, user_id, expires, ret) VALUES(?,?,?,?)').run(sha(state), u.id, exp, stravaReturn(req));
      const redirectUri = serverUrlFor(req) + '/api/strava/callback';
      const authUrl = new URL(STRAVA_OAUTH_BASE + '/oauth/authorize');
      authUrl.searchParams.set('client_id', STRAVA_CLIENT_ID);
      authUrl.searchParams.set('response_type', 'code');
      authUrl.searchParams.set('redirect_uri', redirectUri);
      authUrl.searchParams.set('approval_prompt', 'auto');
      authUrl.searchParams.set('scope', 'activity:write');
      authUrl.searchParams.set('state', state);
      return send(res, 200, { url: authUrl.toString() });
    }
    if (p === '/api/strava/confirm' && req.method === 'POST') {
      if (limited('u' + u.id, 'strava-confirm', 20, 600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const b = await body(req);
      if (!onlyKeys(b, ['code']) || typeof b.code !== 'string') return send(res, 400, { error: 'Ungültige Bestätigung' });
      const key = sha(b.code), pend = stravaPending.get(key);
      stravaPending.delete(key);
      if (!pend || pend.expires < now()) return send(res, 410, { error: 'Bestätigung abgelaufen – bitte nochmals verbinden' });
      if (pend.userId !== u.id) { audit('user:' + u.id, 'strava-confirm-denied', 'gehört zu user:' + pend.userId, ip); return send(res, 403, { error: 'Diese Strava-Freigabe gehört zu einem anderen Konto' }); }
      const ts = now();
      db.prepare(`INSERT INTO strava_tokens(user_id,athlete_id,athlete_name,access_token_enc,refresh_token_enc,expires_at,scope,auto_upload,connected_at,updated_at)
        VALUES(?,?,?,?,?,?,?,1,?,?)
        ON CONFLICT(user_id) DO UPDATE SET
          athlete_id=excluded.athlete_id,
          athlete_name=excluded.athlete_name,
          access_token_enc=excluded.access_token_enc,
          refresh_token_enc=excluded.refresh_token_enc,
          expires_at=excluded.expires_at,
          scope=excluded.scope,
          updated_at=excluded.updated_at`).run(u.id, pend.athleteId, pend.athleteName, pend.access, pend.refresh, pend.expAt, pend.scope, ts, ts);
      audit('user:' + u.id, 'strava-connect', 'athlete:' + pend.athleteId, ip);
      return send(res, 200, { ok: true, athleteName: pend.athleteName });
    }
    if (p === '/api/strava/settings' && req.method === 'POST') {
      const b = await body(req);
      if (!onlyKeys(b, ['autoUpload']) || typeof b.autoUpload !== 'boolean') return send(res, 400, { error: 'Ungültige Einstellung' });
      const r = db.prepare('UPDATE strava_tokens SET auto_upload=?, updated_at=? WHERE user_id=?').run(b.autoUpload ? 1 : 0, now(), u.id);
      if (!r.changes) return send(res, 404, { error: 'Nicht mit Strava verbunden' });
      return send(res, 200, { ok: true, autoUpload: b.autoUpload });
    }
    if (p === '/api/strava/disconnect' && req.method === 'POST') {
      const row = db.prepare('SELECT athlete_id FROM strava_tokens WHERE user_id=?').get(u.id);
      let revoked = !row;
      if (row && STRAVA_CONFIGURED) {
        try {
          const tok = await getValidStravaToken(u.id); // erneuert ein abgelaufenes Token, sonst lehnt Strava den Widerruf ab
          const dr = await fetch(STRAVA_OAUTH_BASE + '/oauth/deauthorize', {
            method: 'POST',
            headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
            body: 'access_token=' + encodeURIComponent(tok),
            signal: AbortSignal.timeout(5000)
          });
          revoked = dr.ok;
        } catch (e) { /* Best-Effort: lokales Trennen nicht blockieren */ }
      }
      db.prepare('DELETE FROM strava_tokens WHERE user_id=?').run(u.id);
      db.prepare('DELETE FROM strava_states WHERE user_id=?').run(u.id);
      audit('user:' + u.id, 'strava-disconnect', row ? 'athlete:' + row.athlete_id + (revoked ? '' : ' (Widerruf bei Strava fehlgeschlagen)') : '', ip);
      return send(res, 200, { ok: true, revoked });
    }
    if (p === '/api/strava/upload' && req.method === 'POST') {
      if (limited('u' + u.id, 'strava-upload', 30, 3600e3)) return send(res, 429, { error: 'Zu viele Strava-Uploads' });
      if (!STRAVA_CONFIGURED) return send(res, 503, { error: 'Strava ist auf diesem Server noch nicht eingerichtet' });
      const b = await body(req, 3 * 1024 * 1024);
      if (!onlyKeys(b, ['clientId', 'fitBase64', 'name', 'description', 'trainer'])) return send(res, 400, { error: 'Unzulässige Felder' });
      const clientId = clean(b.clientId, 64);
      if (!clientId) return send(res, 400, { error: 'clientId fehlt' });
      const existing = db.prepare('SELECT upload_id, activity_id, status FROM strava_uploads WHERE user_id=? AND client_id=?').get(u.id, clientId);
      if (existing && (existing.status === 'ready' || existing.status === 'duplicate') && existing.activity_id) {
        return send(res, 200, { ok: true, status: existing.status, uploadId: existing.upload_id, activityId: existing.activity_id, url: stravaActUrl(existing.activity_id) });
      }
      if (typeof b.fitBase64 !== 'string' || !b.fitBase64 || !/^[A-Za-z0-9+/=\s]+$/.test(b.fitBase64)) return send(res, 400, { error: 'FIT-Daten ungültig' });
      const buf = Buffer.from(b.fitBase64, 'base64');
      if (buf.length < 16 || buf.length > 2 * 1024 * 1024 || buf.subarray(8, 12).toString('ascii') !== '.FIT') return send(res, 400, { error: 'Ungültige FIT-Datei' });
      /* Versuch sofort speichern – sonst bleiben Token-/Netzfehler unsichtbar (0 Zeilen in strava_uploads) */
      db.prepare('INSERT INTO strava_uploads(user_id,client_id,status,updated_at) VALUES(?,?,?,?) ON CONFLICT(user_id,client_id) DO UPDATE SET status=excluded.status, error=NULL, upload_id=NULL, activity_id=NULL, updated_at=excluded.updated_at').run(u.id, clientId, 'uploading', now());
      let accessToken;
      try { accessToken = await getValidStravaToken(u.id); } catch (e) {
        const msg = 'Strava-Verbindung abgelaufen – bitte neu verbinden';
        db.prepare('UPDATE strava_uploads SET status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run('error', msg, now(), u.id, clientId);
        audit('user:' + u.id, 'strava-upload-auth', clientId + ' refresh fail ' + (e.stravaStatus || ''), ip);
        return send(res, e.stravaStatus === 400 || e.stravaStatus === 401 ? 401 : 502, { error: msg });
      }
      if (!accessToken) {
        db.prepare('UPDATE strava_uploads SET status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run('error', 'Nicht mit Strava verbunden', now(), u.id, clientId);
        audit('user:' + u.id, 'strava-upload-auth', clientId + ' not connected', ip);
        return send(res, 400, { error: 'Nicht mit Strava verbunden' });
      }
      const fd = new FormData();
      fd.append('file', new Blob([buf], { type: 'application/octet-stream' }), 'indoorwatt_' + clientId + '.fit');
      fd.append('data_type', 'fit');
      fd.append('trainer', b.trainer === false ? '0' : '1');
      fd.append('commute', '0');
      fd.append('external_id', 'indoorwatt-' + clientId);
      if (b.name) fd.append('name', cleanText(b.name, 120));
      if (b.description) fd.append('description', cleanText(b.description, 500));
      let upRes, upJson = null;
      try {
        upRes = await fetch(STRAVA_API_BASE + '/api/v3/uploads', {
          method: 'POST',
          headers: { Authorization: 'Bearer ' + accessToken },
          body: fd,
          signal: AbortSignal.timeout(20000)
        });
        try { upJson = await upRes.json(); } catch (e) { upJson = null; }
      } catch (e) {
        db.prepare('UPDATE strava_uploads SET status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run('error', 'Strava nicht erreichbar', now(), u.id, clientId);
        return send(res, 502, { error: 'Strava nicht erreichbar' });
      }
      let st = interpretStravaUpload(upJson);
      if (!upRes.ok && st.status !== 'duplicate') {
        const msg = st.error || (upRes.status === 401 ? 'Strava-Verbindung abgelaufen – bitte neu verbinden' : 'Strava-Upload fehlgeschlagen (' + upRes.status + ')');
        db.prepare('UPDATE strava_uploads SET upload_id=?, status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run(st.uploadId, 'error', msg.slice(0, 200), now(), u.id, clientId);
        return send(res, upRes.status === 401 ? 401 : 502, { error: msg });
      }
      if (st.status === 'processing' && st.uploadId && STRAVA_POLL_MS > 0) {
        await new Promise(r => setTimeout(r, STRAVA_POLL_MS));
        try { const polled = await pollStravaUploadOnce(accessToken, st.uploadId); if (polled) st = polled; } catch (e) { /* später abfragen */ }
      }
      db.prepare('UPDATE strava_uploads SET upload_id=?, activity_id=?, status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run(st.uploadId, st.activityId, st.status, st.error, now(), u.id, clientId);
      if (st.status === 'ready' || st.status === 'duplicate') audit('user:' + u.id, 'strava-upload', clientId + ' -> ' + st.activityId, ip);
      return send(res, 200, { ok: st.status !== 'error', status: st.status, uploadId: st.uploadId, activityId: st.activityId, url: stravaActUrl(st.activityId), error: st.error || undefined });
    }
    if (p === '/api/strava/upload' && req.method === 'GET') {
      const clientId = clean(url.searchParams.get('clientId'), 64);
      if (!clientId) return send(res, 400, { error: 'clientId fehlt' });
      const row = db.prepare('SELECT upload_id, activity_id, status, error FROM strava_uploads WHERE user_id=? AND client_id=?').get(u.id, clientId);
      if (!row) return send(res, 200, { status: 'none' });
      if (row.status === 'processing' && row.upload_id && STRAVA_CONFIGURED) {
        try {
          const accessToken = await getValidStravaToken(u.id);
          if (accessToken) {
            const polled = await pollStravaUploadOnce(accessToken, row.upload_id);
            if (polled) {
              db.prepare('UPDATE strava_uploads SET upload_id=?, activity_id=?, status=?, error=?, updated_at=? WHERE user_id=? AND client_id=?').run(polled.uploadId || row.upload_id, polled.activityId, polled.status, polled.error, now(), u.id, clientId);
              return send(res, 200, { status: polled.status, uploadId: polled.uploadId || row.upload_id, activityId: polled.activityId, url: stravaActUrl(polled.activityId), error: polled.error || undefined });
            }
          }
        } catch (e) { /* bestehenden Stand liefern */ }
      }
      return send(res, 200, { status: row.status, uploadId: row.upload_id, activityId: row.activity_id, url: stravaActUrl(row.activity_id), error: row.error || undefined });
    }
    if (p === '/api/strava/uploads' && req.method === 'GET') {
      await refreshStravaUploads(u.id);
      const rows = db.prepare('SELECT client_id, upload_id, activity_id, status, error FROM strava_uploads WHERE user_id=? ORDER BY updated_at DESC LIMIT 200').all(u.id);
      const uploads = {};
      for (const r of rows) uploads[r.client_id] = { status: r.status, uploadId: r.upload_id, activityId: r.activity_id, url: stravaActUrl(r.activity_id), error: r.error || undefined };
      return send(res, 200, { uploads });
    }

    if (p === '/api/logout' && req.method === 'POST') { db.prepare('DELETE FROM devices WHERE id=?').run(u.did); return send(res, 200, { ok: true }); }
    if (p === '/api/name' && req.method === 'POST') { const b = await body(req); if (!onlyKeys(b, ['name'])) { audit('user:' + u.id, 'role-escalation-denied', '/api/name', ip); return send(res, 403, { error: 'Unzulässige Felder' }); } const n = clean(b.name, 24); if (!n) return send(res, 400, { error: 'Name fehlt' }); db.prepare('UPDATE users SET name=? WHERE id=?').run(n, u.id); return send(res, 200, { ok: true, name: n }); }

    if (p === '/api/rides' && req.method === 'POST') {
      if (limited('u' + u.id, 'rides', 120, 3600e3)) return send(res, 429, { error: 'Zu viele Uploads' });
      const b = await body(req, BODY_RIDE_MAX); const list = Array.isArray(b.rides) ? b.rides.slice(0, 500) : [b];
      let added = 0, dup = 0, bad = 0;
      const ins = db.prepare('INSERT OR IGNORE INTO rides(user_id,client_id,date,route,mode,t,dist,elev,avg_p,np,tss,avg_hr,uploaded,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)');
      const fillSummary = db.prepare('UPDATE rides SET summary_json=?, updated_at=? WHERE user_id=? AND client_id=? AND deleted_at IS NULL AND (summary_json IS NULL OR summary_json=\'\')');
      const getEx = db.prepare('SELECT deleted_at, summary_json FROM rides WHERE user_id=? AND client_id=?');
      for (const r of list) {
        const s = parseRideIn(r); if (!s) { bad++; continue; }
        const ex = getEx.get(u.id, s.cid);
        if (ex && ex.deleted_at != null) { bad++; continue; }
        const ts = now();
        const c = ins.run(u.id, s.cid, s.d, s.route, s.mode, s.t, s.dist, s.elev, s.avgP, s.np, s.tss, s.avgHr, ts, ts);
        if (c.changes) {
          added++;
          if (s.summaryJson) db.prepare('UPDATE rides SET summary_json=?, updated_at=? WHERE user_id=? AND client_id=?').run(s.summaryJson, ts, u.id, s.cid);
        } else {
          dup++;
          if (s.summaryJson && ex && !ex.summary_json) fillSummary.run(s.summaryJson, ts, u.id, s.cid);
        }
      }
      return send(res, 200, { added, dup, bad });
    }

    if (p === '/api/me/rides/delete' && req.method === 'POST') {
      if (limited('u' + u.id, 'me-del', 60, 3600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const b = await body(req);
      if (!b || typeof b !== 'object' || !Array.isArray(b.ids)) return send(res, 400, { error: 'Ungültige Anfrage' });
      const ts = now(), mark = db.prepare('UPDATE rides SET deleted_at=?, updated_at=? WHERE user_id=? AND client_id=? AND deleted_at IS NULL');
      let deleted = 0;
      for (const raw of b.ids.slice(0, 500)) {
        const cid = clean(raw, 64); if (!cid) continue;
        deleted += mark.run(ts, ts, u.id, cid).changes;
      }
      return send(res, 200, { deleted });
    }
    if (p === '/api/me/rides' && req.method === 'POST') {
      if (limited('u' + u.id, 'me-rides', 120, 3600e3)) return send(res, 429, { error: 'Zu viele Uploads' });
      const b = await body(req, BODY_RIDE_MAX);
      if (!b || typeof b !== 'object' || !Array.isArray(b.rides)) return send(res, 400, { error: 'Ungültige Anfrage' });
      const st = { added: 0, updated: 0, dup: 0, bad: 0, skippedDeleted: 0 };
      upsertMeRides(u.id, b.rides.slice(0, 500), st);
      return send(res, 200, st);
    }
    if (p === '/api/me/rides' && req.method === 'GET') {
      const since = +(url.searchParams.get('since') || 0);
      const lim = Math.max(1, Math.min(500, Math.floor(+(url.searchParams.get('limit')) || 500)));
      const sinceOk = Number.isFinite(since) && since > 0 ? since : 0;
      const rows = sinceOk
        ? db.prepare('SELECT * FROM rides WHERE user_id=? AND COALESCE(updated_at,uploaded)>=? ORDER BY date DESC LIMIT ?').all(u.id, sinceOk, lim)
        : db.prepare('SELECT * FROM rides WHERE user_id=? ORDER BY date DESC LIMIT ?').all(u.id, lim);
      return send(res, 200, { rides: rows.map(rideListItem) });
    }
    if (p.startsWith('/api/me/rides/') && req.method === 'GET') {
      const cid = clean(decodeURIComponent(p.slice('/api/me/rides/'.length)), 64);
      if (!cid || cid === 'delete') return send(res, 400, { error: 'Ungültige Anfrage' });
      const row = db.prepare('SELECT * FROM rides WHERE user_id=? AND client_id=?').get(u.id, cid);
      if (!row) return send(res, 404, { error: 'Nicht gefunden' });
      const out = rideListItem(row);
      let samples = null;
      if (row.samples_json) try { samples = JSON.parse(row.samples_json); } catch (e) { samples = null; }
      out.samples = samples;
      return send(res, 200, Object.assign({ ride: out, samples }, out));
    }
    if (p === '/api/me/store' && req.method === 'GET') return send(res, 200, { items: storeItemsFor(u.id) });
    if (p === '/api/me/store' && req.method === 'POST') {
      if (limited('u' + u.id, 'me-store', 120, 3600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const b = await body(req, BODY_RIDE_MAX);
      if (!b || typeof b !== 'object' || !b.items || typeof b.items !== 'object' || Array.isArray(b.items)) return send(res, 400, { error: 'Ungültige Anfrage' });
      const st = { saved: 0, skipped: 0 };
      mergeStoreItems(u.id, b.items, st);
      return send(res, 200, st);
    }
    if (p === '/api/me/sync' && req.method === 'GET') {
      const includeDeleted = url.searchParams.get('includeDeleted') !== '0';
      const rows = includeDeleted
        ? db.prepare('SELECT * FROM rides WHERE user_id=? ORDER BY date DESC LIMIT 500').all(u.id)
        : db.prepare('SELECT * FROM rides WHERE user_id=? AND deleted_at IS NULL ORDER BY date DESC LIMIT 500').all(u.id);
      return send(res, 200, { rides: rows.map(rideListItem), store: storeItemsFor(u.id), serverTime: now() });
    }
    if (p === '/api/me/download' && req.method === 'GET') {
      if (limited('u' + u.id, 'me-dl', 30, 3600e3)) return send(res, 429, { error: 'Zu viele Anfragen' });
      const data = {};
      for (const [k, it] of Object.entries(storeItemsFor(u.id))) data[k] = it.v;
      const summaries = [];
      for (const row of db.prepare('SELECT * FROM rides WHERE user_id=? AND deleted_at IS NULL ORDER BY date DESC').all(u.id)) {
        const sum = synthSummary(row);
        summaries.push(sum);
        if (row.samples_json) data['vt.ride.' + row.client_id] = row.samples_json;
      }
      data['vt.rides'] = JSON.stringify(summaries);
      return send(res, 200, { app: 'IndoorWatt', schema: 1, version: '0.16.53', exportedAt: new Date().toISOString(), data });
    }

    if (p === '/api/feed') {
      const lim = Math.max(1, Math.min(100, Math.floor(+(url.searchParams.get('limit')) || 30)));
      return send(res, 200, { rides: db.prepare('SELECT r.id, r.user_id, u.name, r.date, r.route, r.mode, r.t, r.dist, r.elev, r.avg_p, r.np, r.tss FROM rides r JOIN users u ON u.id=r.user_id WHERE r.deleted_at IS NULL ORDER BY r.date DESC LIMIT ?').all(lim) });
    }
    if (p === '/api/leaderboard') {
      const per = url.searchParams.get('period') === 'month' ? 'month' : 'week';
      const atq = +(url.searchParams.get('at') || now()); const ref = new Date(Number.isFinite(atq) ? atq : now());
      let start;
      if (per === 'month') start = new Date(ref.getFullYear(), ref.getMonth(), 1);
      else { start = new Date(ref.getFullYear(), ref.getMonth(), ref.getDate()); start.setDate(start.getDate() - (start.getDay() + 6) % 7); }
      const end = per === 'month' ? new Date(start.getFullYear(), start.getMonth() + 1, 1) : new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7);
      const rows = db.prepare('SELECT u.id user_id, u.name, COUNT(r.id) rides, COALESCE(SUM(r.dist),0) dist, COALESCE(SUM(r.t),0) t, COALESCE(SUM(r.elev),0) elev, COALESCE(SUM(r.tss),0) tss FROM users u LEFT JOIN rides r ON r.user_id=u.id AND r.deleted_at IS NULL AND r.date>=? AND r.date<? GROUP BY u.id ORDER BY dist DESC, t ASC').all(+start, +end);
      return send(res, 200, { period: per, start: +start, end: +end, rows });
    }
    if (p === '/api/members') return send(res, 200, { users: db.prepare('SELECT id,name FROM users ORDER BY name').all(), max: MAX_USERS });
    return send(res, 404, { error: 'Unbekannt' });
  } catch (e) { if (e && e.message === 'zu gross') { res.setHeader('Connection', 'close'); return send(res, 413, { error: 'Anfrage zu gross' }); }
    if (e && e.message === 'JSON ungültig') return send(res, 400, { error: 'Ungültige Anfrage' });
    console.error(new Date().toISOString(), req.method, String(req.url).split('?')[0], e);
    if (res.headersSent) return res.end();
    return send(res, 500, { error: 'Interner Fehler' }); }
});
// Ein einzelner Fehler darf den Server nie beenden
process.on('unhandledRejection', e => console.error(new Date().toISOString(), 'unhandledRejection', e));
// Sauber beenden (docker compose down/restart): SQLite schreibt das WAL zurück, sonst überlebt es ein Backup-Restore
let stopping = false;
function shutdown() {
  if (stopping) return; stopping = true;
  const done = () => { try { db.close(); } catch (e) { /* schon zu */ } process.exit(0); };
  server.close(done); server.closeIdleConnections(); setTimeout(done, 5000).unref();
}
process.on('SIGTERM', shutdown); process.on('SIGINT', shutdown);
server.listen(PORT, process.env.HOST || '0.0.0.0', () => {
  console.log('IndoorWatt Community-Server auf Port ' + PORT + (SERVE_APP ? ' (liefert auch die App aus)' : ''));
  if (fresh) console.log('Admin-Token neu erzeugt und gespeichert in ' + TOKFILE);
});
}
