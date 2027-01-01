// v0.17.14: TV-Cast – Kopplung, Live-Sync Distanz/Watt, Layout 1080p und 4K
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8874;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1714-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function req(method, p, body, token) {
  return new Promise((res, rej) => {
    const data = body !== undefined ? JSON.stringify(body) : null;
    const headers = {};
    if (data !== null) { headers['Content-Type'] = 'application/json'; headers['Content-Length'] = Buffer.byteLength(data); }
    if (token) headers.Authorization = 'Bearer ' + token;
    const r = http.request({ host: '127.0.0.1', port: PORT, method, path: p, headers }, resp => {
      let b = ''; resp.on('data', c => b += c);
      resp.on('end', () => { let j = null; try { j = JSON.parse(b); } catch (e) {} res({ status: resp.statusCode, json: j, text: b }); });
    });
    r.on('error', rej); if (data !== null) r.write(data); r.end();
  });
}

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.14')), 'Version ≥0.17.14 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(/CAST_RECEIVER_APP_ID=''/.test(rd('src/js/37-tv-cast.js')), 'Cast-App-ID bleibt leer bis zur Registrierung');
  ok(/indoorwatt\.jahmann\.ch\/tv/.test(rd('docs/CAST.md')), 'Cast-Doku nennt die Receiver-URL');
  ok(/\/api\/tv\/create/.test(rd('server/server.js')) && !/CREATE TABLE IF NOT EXISTS tv_/.test(rd('server/server.js')), 'TV-API ohne neues DB-Schema');

  const srv = spawn('node', ['server/server.js'], { cwd: REPO, env: Object.assign({}, process.env, { DATA_DIR: DATA, PORT: String(PORT), SERVE_APP: '1', HOST: '127.0.0.1' }), stdio: 'ignore' });
  const stop = () => { try { srv.kill(); } catch (e) {} };
  process.on('exit', stop);
  for (let i = 0; i < 40; i++) { try { const h = await req('GET', '/api/health'); if (h.status === 200) break; } catch (e) {} await sleep(150); }
  const { execSync } = require('child_process');
  const invOut = execSync('node server/server.js create-invite --max-uses 2', { cwd: REPO, env: Object.assign({}, process.env, { DATA_DIR: DATA }) }).toString();
  const inv = (invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || [])[1];
  const joined = inv ? await req('POST', '/api/join', { code: inv, name: 'CastPhone' }) : { json: {} };
  ok(!!(joined.json && joined.json.token), 'Teshandy ist am Community-Server angemeldet', joined.json);

  const health = await req('GET', '/api/health');
  ok(health.json && health.json.tv === true, 'Health meldet TV-Cast', health.json);
  const page = await new Promise((res, rej) => { http.get(SRV + '/tv', r => { let b = ''; r.on('data', c => b += c); r.on('end', () => res({ status: r.statusCode, b })); }).on('error', rej); });
  ok(page.status === 200 && /IndoorWatt/.test(page.b) && /tvCastIsRx/.test(page.b), '/tv liefert die App');

  const created = await req('POST', '/api/tv/create', {});
  ok(created.status === 200 && created.json && /^[A-Z2-9]{6}$/.test(created.json.code) && created.json.hostToken, 'Create liefert Code und Host-Token', created.json);
  const pollNo = await req('GET', '/api/tv/poll');
  ok(pollNo.status === 401, 'Poll ohne Token ist gesperrt');
  const pushNo = await req('POST', '/api/tv/push', { state: { dist: 1 } });
  ok(pushNo.status === 401, 'Push ohne Token ist gesperrt');
  const badJoin = await req('POST', '/api/tv/join', { code: 'ZZZZZZ' });
  ok(badJoin.status === 404, 'Unbekannter Code gibt keinen Zustand');

  const other = await req('POST', '/api/tv/create', {});
  const joinA = await req('POST', '/api/tv/join', { code: created.json.code });
  ok(joinA.status === 200 && joinA.json.viewToken, 'Join mit gültigem Code', joinA.json);
  await req('POST', '/api/tv/push', { state: { route: 'coast', dist: 1234, power: 199, cad: 88, hr: 140, t: 12, v: 8, s: 1234 } }, created.json.hostToken);
  const leak = await req('GET', '/api/tv/poll?since=0', undefined, other.json.hostToken);
  ok(leak.status === 401, 'Host-Token einer anderen Sitzung liest keinen TV-Zustand');
  const pollA = await req('GET', '/api/tv/poll?since=0', undefined, joinA.json.viewToken);
  ok(pollA.status === 200 && pollA.json.state && pollA.json.state.dist === 1234 && pollA.json.state.power === 199, 'View-Token sieht nur den eigenen Zustand', pollA.json);
  const feed = await req('GET', '/api/feed', undefined, joined.json.token);
  ok(feed.status === 200 && Array.isArray(feed.json.rides) && !JSON.stringify(feed.json).includes(created.json.hostToken), 'Community-Feed bleibt getrennt und ohne TV-Token');

  const phone = await launch(9714, { w: 390, h: 844 });
  const tv = await launch(9715, { w: 1920, h: 1080 });
  await phone.size(390, 844, 2, true);
  await tv.size(1920, 1080, 1, false);
  const bust = Date.now();
  await phone.nav(SRV + '/index.html?wiz=0&sim=1&_=' + bust, 1600);
  await phone.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.com',JSON.stringify({url:'" + SRV + "',serveApp:1,token:" + JSON.stringify(joined.json.token) + ",user:" + JSON.stringify(joined.json.user || { name: 'CastPhone' }) + "}));true");
  await phone.nav(SRV + '/index.html?wiz=0&sim=1&_=' + bust, 1600);
  await tv.nav(SRV + '/tv?_=' + bust, 1600);
  await tv.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await tv.nav(SRV + '/tv?_=' + Date.now(), 1800);

  const rxUi = await tv.ev("({rx:!!(window.VT&&VT.tvCast&&VT.tvCast.isRx()),pair:!document.getElementById('tvRx').hidden,cast:document.body.classList.contains('tvcast')})");
  ok(rxUi.rx && rxUi.pair && rxUi.cast, 'TV startet im Empfänger mit Code-Eingabe', rxUi);

  await phone.ev("VT.S.bots=2;VT.setTS(0);VT.startRide({mode:'free',route:'coast'});R.cd=0;R.paused=false;sim.power=187;sim.eff=187;sim.cad=91;sim.effCad=91;feed('power','sim',187);feed('cad','sim',91);R.dist=2468;R.s=2468;R.v=0;updHUD();true");
  await phone.ev("VT.tvCast.open()");
  let code = '';
  for (let i = 0; i < 20; i++) { code = await phone.ev("(VT.tvCast.state()||{}).code||''"); if (code) break; await sleep(150); }
  ok(/^[A-Z2-9]{6}$/.test(code), 'Handy zeigt Kopplungscode', code);
  const dlg = await phone.ev("({open:!document.getElementById('tvCastDlg').hidden,code:document.getElementById('tvCastCode').textContent,note:document.getElementById('tvCastDlg').textContent})");
  ok(dlg.open && dlg.code === code && /Bildschirm streamen/.test(dlg.note) && /indoorwatt\.jahmann\.ch\/tv/.test(dlg.note), 'Dialog zeigt Code, TV-URL und Spiegelungs-Hinweis', dlg);

  await tv.ev("VT.tvCast.join('" + code + "')");
  for (let i = 0; i < 40; i++) {
    const ready = await tv.ev("!!(R&&!R.ended)");
    if (ready) break;
    await phone.ev("feed('power','sim',187);feed('cad','sim',91);R.dist=2468;R.s=2468;R.v=0;updHUD();true");
    await sleep(100);
  }
  await phone.ev("feed('power','sim',187);feed('cad','sim',91);R.dist=2468;R.s=2468;R.v=0;updHUD();true");
  const t0 = Date.now();
  let mirrored = null;
  while (Date.now() - t0 < 1000) {
    mirrored = await tv.ev("({dist:R&&R.dist,pow:document.getElementById('hPow')&&document.getElementById('hPow').textContent,cad:document.getElementById('hCad')&&document.getElementById('hCad').textContent,hd:document.getElementById('hDist')&&document.getElementById('hDist').textContent,ride:!!R,scr:document.body.dataset.scr})");
    if (mirrored && mirrored.ride && Math.abs((mirrored.dist || 0) - 2468) < 2 && String(mirrored.pow) === '187' && String(mirrored.cad) === '91') break;
    await phone.ev("feed('power','sim',187);feed('cad','sim',91);R.dist=2468;R.s=2468;R.v=0;updHUD();true");
    await sleep(80);
  }
  const dt = Date.now() - t0;
  ok(mirrored && mirrored.ride && Math.abs((mirrored.dist || 0) - 2468) < 2, 'TV spiegelt die Distanz', mirrored);
  ok(mirrored && String(mirrored.pow) === '187', 'TV spiegelt die Watt', mirrored);
  ok(mirrored && String(mirrored.cad) === '91', 'TV spiegelt die Kadenz', mirrored);
  ok(dt <= 1000, 'Sync unter etwa 1 s', { dt, mirrored });

  async function layout(label, w, h) {
    await tv.size(w, h, 1, false);
    await tv.ev("window.dispatchEvent(new Event('resize'));if(typeof resize==='function')resize();true");
    await sleep(400);
    return tv.ev(`(function(){
      var ride=document.getElementById('ride'), gl=document.getElementById('gl')||document.getElementById('cv');
      var tiles=['tPow','tCad','tSpd','tTime','tDist'].map(function(id){var e=document.getElementById(id);var r=e.getBoundingClientRect();return {id:id,w:Math.round(r.width),h:Math.round(r.height),fs:parseFloat(getComputedStyle(e.querySelector('.val')).fontSize)}});
      var prof=document.getElementById('prof').getBoundingClientRect();
      var list=document.getElementById('woList'), bots=document.getElementById('hBots');
      var tb=document.getElementById('touchbar');
      return {w:innerWidth,h:innerHeight,ride:ride.getBoundingClientRect(),gl:gl?{w:gl.clientWidth,h:gl.clientHeight}:null,tiles:tiles,prof:{w:Math.round(prof.width),h:Math.round(prof.height)},list:list&&getComputedStyle(list).display!=='none',bots:bots&&getComputedStyle(bots).display!=='none',touch:tb&&!tb.hidden&&getComputedStyle(tb).display!=='none',cast:document.body.classList.contains('tvcast')};
    })()`);
  }
  const lay1080 = await layout('1080', 1920, 1080);
  ok(lay1080.cast && lay1080.w === 1920 && lay1080.h === 1080, 'TV-Layout 1920×1080 aktiv', lay1080);
  ok(lay1080.gl && lay1080.gl.w >= 1800 && lay1080.gl.h >= 1000, '3D-Fläche füllt 1080p', lay1080.gl);
  ok(lay1080.tiles.every(t => t.fs >= 48), 'HUD-Werte auf 1080p aus 2–3 m lesbar', lay1080.tiles);
  ok(lay1080.prof.w > 1600 && lay1080.prof.h >= 40, 'Höhenprofil auf 1080p sichtbar', lay1080.prof);
  ok(!lay1080.touch, 'keine Touch-Leiste auf dem TV', lay1080);

  const lay4k = await layout('4k', 3840, 2160);
  ok(lay4k.cast && lay4k.w === 3840 && lay4k.h === 2160, 'TV-Layout 3840×2160 aktiv', lay4k);
  ok(lay4k.gl && lay4k.gl.w >= 3600 && lay4k.gl.h >= 2000, '3D-Fläche füllt 4K', lay4k.gl);
  ok(lay4k.tiles.every(t => t.fs >= 56), 'HUD-Werte auf 4K weiter skaliert', lay4k.tiles);
  ok(!lay4k.touch, 'keine Touch-Leiste auf 4K', lay4k);

  const hit = (a, b) => a && b && a.w > 1 && a.h > 1 && b.w > 1 && b.h > 1 && a.x < b.x + b.w - 0.5 && b.x < a.x + a.w - 0.5 && a.y < b.y + b.h - 0.5 && b.y < a.y + a.h - 0.5;
  const boxJs = `(function(){
    var ids=['castBtn','sndBtn','woListChip','demoBar','hBots','tSeg'];
    var o={w:innerWidth,h:innerHeight};
    ids.forEach(function(id){var e=document.getElementById(id);if(!e){o[id]=null;return}var r=e.getBoundingClientRect();var cs=getComputedStyle(e);o[id]={x:r.left,y:r.top,w:r.width,h:r.height,vis:cs.display!=='none'&&cs.visibility!=='hidden'&&r.width>1&&r.height>1}});
    var snd=document.getElementById('sndBtn'),cast=document.getElementById('castBtn');
    var sr=snd.getBoundingClientRect();
    var el=document.elementFromPoint(sr.left+sr.width/2,sr.top+sr.height/2);
    o.sndHit=el&&(el.id|| (el.closest&&el.closest('button')&&el.closest('button').id))||'';
    var cr=cast.getBoundingClientRect();
    var el2=document.elementFromPoint(cr.left+cr.width/2,cr.top+cr.height/2);
    o.castHit=el2&&(el2.id|| (el2.closest&&el2.closest('button')&&el2.closest('button').id))||'';
    return o;
  })()`;
  async function checkPhoneLayout(label, w, h, mobile) {
    await phone.size(w, h, 2, mobile);
    await phone.ev("window.dispatchEvent(new Event('resize'));if(typeof resize==='function')resize();updHUD();true");
    await sleep(250);
    const box = await phone.ev(boxJs);
    const cast = box.castBtn, snd = box.sndBtn;
    ok(cast && cast.vis && cast.w >= 44 && cast.h >= 44, label + ': TV-Knopf mindestens 44 px', box);
    ok(snd && snd.vis && !hit(cast, snd), label + ': TV-Knopf überlappt den Ton-Knopf nicht', box);
    ok(cast.x + cast.w <= snd.x - 6, label + ': TV-Knopf und Ton-Knopf in einer Zeile mit Abstand', { cast, snd });
    ok(!hit(cast, box.woListChip) && !hit(cast, box.demoBar) && !hit(cast, box.hBots) && !hit(cast, box.tSeg), label + ': TV-Knopf überdeckt weder Segment-Chip, Demo-Leiste, Fahrerliste noch Segmentkachel', box);
    ok(box.sndHit === 'sndBtn' && box.castHit === 'castBtn', label + ': Ton und TV bleiben getrennt antippbar', { sndHit: box.sndHit, castHit: box.castHit });
    return box;
  }
  await phone.ev("VT.tvCast.end();if(R)VT.endRide(false);true");
  await sleep(200);
  const modes = [
    { name: 'ERG', js: "VT.startRide({mode:'erg',route:'coast',wo:'short'});R.cd=0;updHUD();true" },
    { name: 'HR', js: "VT.startRide({mode:'hr',route:'coast',hrz:2});R.cd=0;updHUD();true" },
    { name: 'Demo', js: "document.body.classList.add('demo');VT.startRide({mode:'free',route:'coast',demo:true});R.cd=0;var db=document.getElementById('demoBar');if(db)db.style.display='flex';updHUD();true" }
  ];
  for (const mode of modes) {
    await phone.ev("if(R)VT.endRide(false);document.body.classList.remove('demo');true");
    await phone.ev(mode.js);
    await sleep(500);
    for (const w of [360, 390, 412]) await checkPhoneLayout(mode.name + ' Hoch ' + w, w, 844, true);
    await checkPhoneLayout(mode.name + ' Quer 844', 844, 390, true);
  }
  await phone.ev("if(R)VT.endRide(false);document.body.classList.remove('demo');true");

  await req('POST', '/api/tv/end', {}, created.json.hostToken);
  const ended = await req('GET', '/api/tv/poll?since=0', undefined, joinA.json.viewToken);
  ok(ended.status === 200 && ended.json && ended.json.ended === true && ended.json.state == null, 'Sitzungsende liefert keinen Fahrzustand mehr', ended);
  await phone.ev("VT.tvCast.end()");

  const perr = phone.errors.filter(e => !/wakeLock|Wake Lock|presentation|Presentation|NotAllowedError/i.test(e));
  const terr = tv.errors.filter(e => !/wakeLock|Wake Lock/i.test(e));
  ok(perr.length === 0, 'keine JS-Fehler auf dem Handy', perr);
  ok(terr.length === 0, 'keine JS-Fehler auf dem TV', terr);

  phone.close(); tv.close(); stop();
  console.log(fails ? 'FEHLER ' + fails + '/' + n : 'ALLE OK ' + n);
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
