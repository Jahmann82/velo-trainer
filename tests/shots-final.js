// Sammel-Screenshot v0.14.1
const { launch, sleep, START } = require('./lib-cdp');
const { spawn } = require('child_process'); const fs = require('fs');
const PORT = 8787, SRV = 'http://127.0.0.1:' + PORT, DATA = '/tmp/vt-final-shot-' + Date.now(), OUT = '/workspace/velo-trainer/tests/shots/';
const env = Object.assign({}, process.env, { PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1', HOST: '127.0.0.1' });
async function api(p, o = {}) { const h = { 'Content-Type': 'application/json' }; if (o.token) h.Authorization = 'Bearer ' + o.token; const r = await fetch(SRV + p, { method: o.method || (o.body ? 'POST' : 'GET'), headers: h, body: o.body ? JSON.stringify(o.body) : undefined }); return { status: r.status, j: await r.json().catch(() => ({})) }; }
(async () => {
  const srv = spawn('node', ['server.js'], { cwd: '/workspace/velo-trainer/server', env, stdio: 'ignore' });
  try {
    for (let i = 0; i < 40; i++) { try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(200); } }
    const admin = fs.readFileSync(DATA + '/admin-token.txt', 'utf8').trim();
    // 3D
    const b = await launch(9391); await b.size(1920, 1080);
    await b.nav(SRV + '/?sim=1&auto=1'); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true"); await b.nav(SRV + '/?sim=1&auto=1');
    await b.ev("var w=document.getElementById('wizard');if(w)w.classList.remove('show');VT.S.v3d=1;VT.S.q3d=2;true");
    await b.ev(START('alp', 'tag', 'klar', 5200)); await sleep(3500); await b.shot(OUT + 'final-1-alp.png');
    console.log('alp', JSON.stringify(await b.ev("({ok:VT.G.ok,route:R.route.id})")));
    await b.ev('VT.endRide(false);true'); await sleep(400);
    await b.ev(START('ch_gotthard', 'tag', 'klar', 9000)); await sleep(3500); await b.shot(OUT + 'final-2-gotthard.png');
    console.log('gotthard', JSON.stringify(await b.ev("({ok:VT.G.ok,route:R.route.id})")));
    await b.ev('VT.endRide(false);true'); await sleep(400);

    // Community: 3 Testnutzer mit Fahrten
    const u = [];
    for (const n of ['Ronny', 'Anna', 'Beat']) { const c = (await api('/api/admin/invite', { token: admin, body: n === 'Ronny' ? { role: 'admin' } : {} })).j.code; u.push((await api('/api/join', { body: { code: c, name: n } })).j); }
    const rides = [
      [0, 'Gotthard Andermatt–Airolo', 5400, 26100, 681, 172, 3], [1, 'Alpenpass Silberhorn', 3120, 18400, 420, 158, 1],
      [2, 'Meiringen–Spiez', 6300, 47200, 511, 181, 2], [0, 'Waldrunde Tannengrund', 2400, 15100, 140, 165, 0],
      [1, 'Gotthard Andermatt–Airolo', 5700, 26000, 675, 150, 4], [2, 'Seeufer Lago Azzurro', 2700, 17200, 95, 176, 1],
      [0, 'Meiringen–Spiez', 6600, 47000, 508, 168, 5]];
    for (let i = 0; i < rides.length; i++) { const [k, route, t, dist, elev, avgP, ago] = rides[i];
      const d = new Date(Date.now() - ago * 86400e3 - i * 1800e3).toISOString();
      const r = await api('/api/rides', { token: u[k].token, body: { rides: [{ id: 'f' + i, date: d, route, mode: 'free', t, dist, elev, avgP, np: avgP + 8, tss: Math.round(t / 60) }] } });
      if (r.status !== 200) console.log('ride', i, r.status, JSON.stringify(r.j)); }
    const tv = await launch(9392); await tv.size(1920, 1080);
    await tv.nav(SRV + '/?tv=1'); await tv.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com',JSON.stringify({url:'" + SRV + "',token:'" + u[0].token + "',user:" + JSON.stringify(u[0].user) + ",sent:{}}));true");
    await tv.nav(SRV + '/?tv=1', 2200); await tv.ev("var w=document.getElementById('wizard');if(w)w.classList.remove('show');show('community');true"); await sleep(2000);
    await tv.shot(OUT + 'final-3-community.png');
    console.log('community', (await tv.ev("document.getElementById('comBody').textContent")).replace(/\s+/g, ' ').slice(0, 300));

    // TV-Pairing-QR (TV nicht angemeldet, nur Server-Adresse)
    await tv.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true"); await tv.nav(SRV + '/?tv=1', 2000);
    await tv.ev("var c=JSON.parse(localStorage.getItem('vt.com')||'{}');c.url='" + SRV + "';localStorage.setItem('vt.com',JSON.stringify(c));var w=document.getElementById('wizard');if(w)w.classList.remove('show');show('community');true"); await sleep(400);
    await tv.ev("document.getElementById('comPairBtn').click();true"); await sleep(1500);
    await tv.shot(OUT + 'final-4-tv-pair.png');
    const link = await tv.ev("COM.pair && COM.pair.link");
    console.log('pair link', link);

    // Handy-Bestätigung
    const phone = await launch(9393); await phone.size(412, 891, 2.6, true);
    const code = (await api('/api/admin/invite', { token: admin, body: {} })).j.code;
    await phone.nav(SRV + '/'); await phone.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
    await phone.nav(SRV + '/?join=' + code + '&srv=' + encodeURIComponent(SRV)); await sleep(800);
    await phone.ev("document.getElementById('comName').value='Clara';document.getElementById('comJoin').click();true"); await sleep(1200);
    await phone.nav(link); await sleep(1500);
    await phone.ev("var w=document.getElementById('wizard');if(w)w.classList.remove('show');true"); await sleep(300);
    await phone.shot(OUT + 'final-5-phone-confirm.png');
    console.log('phone', (await phone.ev("document.getElementById('comBody').textContent")).replace(/\s+/g, ' ').slice(0, 300));
    console.log('errors', JSON.stringify([b.errors, tv.errors, phone.errors]));
    b.close(); tv.close(); phone.close();
  } finally { srv.kill(); }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
