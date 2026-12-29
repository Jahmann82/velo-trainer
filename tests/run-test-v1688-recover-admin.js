// v0.16.88: Origin ohne Token; Wiederherstellung auf bestehenden Admin; Invite; u1.*-Sync
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8828;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1688-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 320))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function cli(args) {
  return execSync('node server/server.js ' + args, {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: DATA, CLI_URL: SRV })
  }).toString();
}

(async () => {
  const procs = [];
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const com = rd('src/js/15-community.js'), sync = rd('src/js/28-server-sync.js'), srv = rd('server/server.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.88')), 'Version ≥0.16.88 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/create-recovery/.test(srv) && /\/api\/recover/.test(srv) && /recoveries/.test(srv), 'Server: create-recovery + /api/recover');
    ok(/comRecover/.test(com) && /recoverCode/.test(com), 'Client: comRecover');
    ok(/syncAdoptUserStash/.test(sync) && /syncHasUserStash/.test(sync), 'Sync: uN.* übernehmen');
    ok(/syncOnLogout/.test(com) && /comSetUrl/.test(com), 'comSetUrl stashiert bei Auth-Verlust');
    ok(!com.includes('ß') && !sync.includes('ß') && !/ß/.test(srv.slice(0, 5000)), 'Schweizer Rechtschreibung');

    fs.mkdirSync(DATA, { recursive: true });
    const pApp = spawn('node', ['server/server.js'], {
      cwd: REPO,
      env: Object.assign({}, process.env, {
        DATA_DIR: DATA, PORT: String(PORT), SERVE_APP: '1',
        STRAVA_CLIENT_ID: '', STRAVA_CLIENT_SECRET: '',
        ALLOWED_ORIGINS: SRV + ',http://localhost:8765'
      }),
      stdio: 'ignore'
    });
    procs.push(pApp);
    for (let i = 0; i < 50; i++) {
      try { await fetch(SRV + '/api/health'); break; } catch (e) { await sleep(100); }
    }

    console.log('== Admin anlegen, dann Session verlieren ==');
    const invOut = cli('create-invite --admin --max-uses 1');
    const joinCode = (invOut.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/) || invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || [])[1];
    ok(!!joinCode, 'Admin-Einladung erzeugt', joinCode);

    const b = await launch(9598, { w: 390, h: 844 });
    await b.nav(SRV + '/?wiz=0', 1000);
    await b.ev('localStorage.clear();true');
    await b.nav(SRV + '/?join=' + joinCode + '&srv=' + encodeURIComponent(SRV) + '&wiz=0', 1600);
    await b.ev("document.getElementById('comName').value='alex';document.getElementById('comJoin').click();true");
    await sleep(1400);
    const before = await b.ev("var c=comCfg();({on:comOn(),id:c.user&&c.user.id,admin:!!(c.user&&c.user.admin),name:c.user&&c.user.name})");
    ok(before && before.on && before.id === 1 && before.admin && /alex/i.test(before.name || ''), 'Admin alex id 1', before);

    const rideId = 'r-stash-' + Date.now().toString(36);
    /* Start vor Catch-up-Grenze = manuell zu Strava, nicht erneut einreihen */
    await b.ev(`(function(){
      var id=${JSON.stringify(rideId)};
      var start=1798404600000-7200e3;
      var ride={id:id,start:start,date:new Date(start).toISOString(),route:'Alpenpass',mode:'free',wo:'',t:500,dist:9000,avgP:200,tss:40,elev:120};
      save('vt.rides',[ride]);
      save('vt.ride.'+id,{s:[[200,140,85,30,0,110,50],[205,141,86,30.2,15,112,51]]});
      /* Session verlieren wie «Andere Server-Adresse»: stash + Token/URL weg */
      comSetUrl('');
      return {uid:load('vt.syncUid',0), hasStash:!!localStorage.getItem('u1.vt.rides'), com:comCfg(), activeRides:(load('vt.rides',[])||[]).length};
    })()`);
    const lost = await b.ev("({url:comCfg().url||null,token:!!comCfg().token,noSelf:!!comCfg().noSelf,syncUid:load('vt.syncUid',0),stash:!!localStorage.getItem('u1.vt.rides'),active:(load('vt.rides',[])||[]).length})");
    ok(lost && !lost.url && !lost.token && lost.noSelf && lost.syncUid === 0 && lost.stash && lost.active === 0, 'URL+Token weg, Fahrt unter u1.*', lost);

    console.log('== Origin ohne Token: kein Admin-UI ==');
    await b.ev("var c=comCfg();delete c.noSelf;comSave(c);true");
    await b.nav(SRV + '/?wiz=0', 1800);
    const auto = await b.ev(`(async function(){
      await comEnsureSelfUrl();
      show('community');
      await new Promise(r=>setTimeout(r,400));
      var t=(document.getElementById('comBody')||{}).textContent||'';
      return {url:comCfg().url,token:!!comCfg().token,hasInviteBtn:!!document.getElementById('comInvite'),neu:/Einladungscode|Community beitreten|Nur mit Einladung/.test(t),adr:/Trag die Adresse/.test(t),gate:!!document.getElementById('comGate')};
    })()`);
    ok(auto && auto.url === SRV && !auto.token && !auto.hasInviteBtn && auto.neu && !auto.adr, 'Origin gesetzt, nur Beitritt, kein Adressfeld', auto);

    console.log('== Wiederherstellung auf bestehendes Konto ==');
    const recOut = cli('create-recovery --user-id 1 --hours 6 --url ' + SRV);
    const recCode = (recOut.match(/recover=([A-Z2-9]{16})/) || [])[1];
    ok(!!recCode && /Wiederherstellung für/.test(recOut), 'create-recovery Link erzeugt');
    ok(fs.existsSync(path.join(DATA, 'recovery-link.txt')), 'recovery-link.txt geschrieben');

    /* Fremder ohne Code darf nicht Admin werden */
    const bad = await fetch(SRV + '/api/recover', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: 'AAAAAAAAAAAAAAAAB', label: 'X' })
    });
    ok(bad.status === 403, 'Ungültiger Recovery-Code abgelehnt', bad.status);

    await b.nav(SRV + '/?recover=' + recCode + '&srv=' + encodeURIComponent(SRV) + '&wiz=0', 2500);
    await sleep(800);
    const restored = await b.ev("var c=comCfg();({on:comOn(),id:c.user&&c.user.id,admin:!!(c.user&&c.user.admin),name:c.user&&c.user.name,hasInvite:!!document.getElementById('comInvite'),rides:(load('vt.rides',[])||[]).map(function(r){return r.id}),stashGone:!localStorage.getItem('u1.vt.rides')})");
    ok(restored && restored.on && restored.id === 1 && restored.admin, 'Wieder auf Admin id 1', restored);
    ok(restored && restored.rides && restored.rides.indexOf(rideId) >= 0 && restored.stashGone, 'u1.*-Fahrt wieder aktiv', restored);

    console.log('== Einladung nach Restore ==');
    await b.ev("show('community');true");
    await sleep(400);
    await b.ev("document.getElementById('comInvite').click();true");
    await sleep(900);
    const inv = await b.ev('COM.invite||null');
    ok(inv && /^[A-Z2-9]{8}$/.test(inv.code), 'Admin kann wieder einladen', inv && inv.code);

    console.log('== Sync: stashierte Fahrt auf Server ==');
    await b.ev('syncFull(false)');
    await sleep(2000);
    const db = new DatabaseSync(path.join(DATA, 'community.db'));
    let onSrv = false, userCount = 0;
    try {
      onSrv = !!db.prepare('SELECT 1 FROM rides WHERE user_id=1 AND client_id=? AND deleted_at IS NULL').get(rideId);
      userCount = db.prepare('SELECT COUNT(*) n FROM users').get().n;
    } finally { db.close(); }
    ok(onSrv, 'Fahrt auf Server bei user_id=1', { rideId, onSrv });
    ok(userCount === 1, 'Kein zweiter Nutzer angelegt', userCount);

    const strava = await b.ev(`({q:stravaQueue(), elig:stravaRideEligible(load('vt.rides',[]).filter(function(r){return r.id===${JSON.stringify(rideId)}})[0]), hasFit:stravaRideHasFit(load('vt.rides',[]).filter(function(r){return r.id===${JSON.stringify(rideId)}})[0])})`);
    ok(strava && strava.hasFit && !strava.elig && (!strava.q || strava.q.indexOf(rideId) < 0), 'Manuelle Fahrt vor Catch-up-Grenze nicht in Strava-Queue', strava);

    /* Recovery-Code nur einmal */
    const reuse = await fetch(SRV + '/api/recover', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: recCode, label: 'Again' })
    });
    ok(reuse.status === 403, 'Recovery-Code nicht wiederverwendbar', reuse.status);

    b.close();
  } catch (e) {
    console.error(e);
    fails++;
  } finally {
    procs.forEach(p => { try { p.kill(); } catch (e) {} });
    try { fs.rmSync(DATA, { recursive: true, force: true }); } catch (e) {}
  }
  console.log('DONE checks=' + n + ' fail=' + fails);
  process.exit(fails ? 1 : 0);
})();
