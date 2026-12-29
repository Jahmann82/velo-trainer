// v0.16.87: Community-Origin vorbelegen (SERVE_APP), Einladung, Sync nach endRide + Nachholen
const { launch, sleep, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');
const { DatabaseSync } = require('node:sqlite');

const REPO = path.resolve(__dirname, '..');
const PORT = 8827;
const SRV = 'http://127.0.0.1:' + PORT;
const DATA = '/tmp/vt-v1687-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 280))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

function createInvite(dataDir, admin) {
  const args = ['server/server.js', 'create-invite', '--max-uses', '3'];
  if (admin) args.push('--admin');
  const out = execSync('node ' + args.join(' '), {
    cwd: REPO,
    env: Object.assign({}, process.env, { DATA_DIR: dataDir })
  }).toString();
  const m = out.match(/Einladung:\s*([A-Z2-9]{8})/) || out.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/);
  if (!m) throw new Error('Kein Code: ' + out);
  return m[1];
}

function rideCount(dbPath, userId) {
  const db = new DatabaseSync(dbPath);
  try {
    return db.prepare('SELECT COUNT(*) n FROM rides WHERE user_id=? AND deleted_at IS NULL').get(userId).n;
  } finally { db.close(); }
}

(async () => {
  const procs = [];
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const com = rd('src/js/15-community.js'), sync = rd('src/js/28-server-sync.js'), strava = rd('src/js/26-strava.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.87')), 'Version ≥0.16.87 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(/comEnsureSelfUrl/.test(com) && /indoorwatt-community/.test(com), 'comEnsureSelfUrl + health-Probe');
    ok(/noSelf/.test(com) && /comUrlSelf/.test(com), 'noSelf + Diesen Server verwenden');
    ok(/syncBoot/.test(sync) && /comEnsureSelfUrl/.test(sync), 'syncBoot nach Origin-Vorbelegung');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/stravaAlreadyUploaded/.test(strava) && /status==='ready'/.test(strava) && /status==='duplicate'/.test(strava), 'Bereits hochgeladene Strava-Fahrten nicht erneut');
    ok(!com.includes('ß') && !sync.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== SERVE_APP: Origin ohne manuelle URL ==');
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
    const health = await (await fetch(SRV + '/api/health')).json();
    ok(health && health.app === 'indoorwatt-community' && health.serveApp === true, 'Health serveApp', health);

    const code = createInvite(DATA, true);
    const b = await launch(9597, { w: 390, h: 844 });
    await b.nav(SRV + '/?wiz=0', 1200);
    await b.ev('localStorage.clear();true');
    await b.nav(SRV + '/?wiz=0', 1800);

    const autoUrl = await b.ev(`(async function(){
      await comEnsureSelfUrl();
      var c=comCfg();
      return {url:c.url, noSelf:!!c.noSelf, origin:location.origin};
    })()`);
    ok(autoUrl && autoUrl.url === SRV && !autoUrl.noSelf, 'Origin automatisch als Server-URL', autoUrl);

    await b.ev("show('community');true");
    await sleep(600);
    const body1 = await b.ev("(document.getElementById('comBody')||{}).textContent||''");
    ok(!/Trag die Adresse/.test(body1) && /Einladung/.test(body1), 'Kein Adress-Feld nach Auto-URL', body1.slice(0, 160));

    await b.ev("document.getElementById('comCode').value='" + code + "';document.getElementById('comName').value='Alex';document.getElementById('comJoin').click();true");
    await sleep(1500);
    const logged = await b.ev("var c=comCfg();({on:comOn(),admin:!!(c.user&&c.user.admin),name:c.user&&c.user.name,url:c.url})");
    ok(logged && logged.on && logged.admin && logged.name === 'Alex', 'Admin angemeldet', logged);

    console.log('== Einladung erzeugen ==');
    await b.ev("show('community');true");
    await sleep(400);
    await b.ev("document.getElementById('comInvite').click();true");
    await sleep(900);
    const inv = await b.ev("COM.invite||null");
    ok(inv && /^[A-Z2-9]{8}$/.test(inv.code) && /join=/.test(inv.link), 'Admin-Einladung inkl. Link', inv && { code: inv.code, link: inv.link });

    console.log('== endRide → Server ==');
    const uid = await b.ev('(comCfg().user||{}).id');
    const before = rideCount(path.join(DATA, 'community.db'), uid);
    const ended = await b.ev(`(function(){
      S.bots=0; startRide({mode:'free', route:'coast', dur:30});
      R.cd=0; R.t=200; R.dist=3500;
      for (var i=0;i<40;i++) R.samples.push([180,125,80,27,i*10,95,48]);
      endRide(true);
      var id=window.lastRide&&window.lastRide.id;
      return {id:id, queued:!!(id&&syncQ().rides[id]), com:comOn()};
    })()`);
    ok(ended && ended.com && ended.id && ended.queued, 'Fahrt in Sync-Queue', ended);
    await sleep(1800);
    const afterEnd = rideCount(path.join(DATA, 'community.db'), uid);
    ok(afterEnd >= before + 1, 'Fahrt auf Server nach endRide', { before, afterEnd, uid });

    console.log('== Lokale Alt-Fahrt nachholen, Strava nicht erneut ==');
    const catchId = 'r-local-only-' + Date.now().toString(36);
    await b.ev(`(function(){
      var id=${JSON.stringify(catchId)};
      var t0=STRAVA_CATCHUP_MIN_START-3*864e5; /* klar vor Catch-up-Grenze */
      var ride={id:id,start:t0,date:new Date(t0).toISOString(),route:'Küstenrunde',mode:'free',wo:'',t:400,dist:8000,avgP:190,tss:35,elev:40};
      save('vt.rides',[ride].concat(load('vt.rides',[])));
      save('vt.ride.'+id,{s:[[190,130,82,28,0,100,50],[195,131,84,28.2,14,102,51]]});
      STRAVA.uploads[id]={status:'ready',activityId:'manual-123'};
      return true;
    })()`);
    const catchUp = await b.ev(`(async function(){
      var id=${JSON.stringify(catchId)};
      await syncFull(false);
      var q=syncQ();
      var enq=!!q.rides[id];
      /* Flush kann schon fertig sein – dann fehlt die ID in der Queue, aber Server hat sie */
      return {enq:enq, pending:syncPendingN(), already:stravaAlreadyUploaded(id), catchElig:stravaRideEligible(load('vt.rides',[]).filter(function(r){return r.id===id})[0])};
    })()`);
    await sleep(1200);
    const dbHas = (() => {
      const db = new DatabaseSync(path.join(DATA, 'community.db'));
      try {
        return !!db.prepare('SELECT 1 FROM rides WHERE user_id=? AND client_id=? AND deleted_at IS NULL').get(uid, catchId);
      } finally { db.close(); }
    })();
    ok(dbHas, 'Lokale Fahrt auf Server nachgeholt', { catchUp, dbHas });
    ok(catchUp && catchUp.already === true, 'Manuell bei Strava: alreadyUploaded', catchUp);
    ok(catchUp && catchUp.catchElig === false, 'Alte Fahrt vor Catch-up-Grenze: kein Strava-Catch-up', catchUp);

    const stravaQ = await b.ev('stravaQueue()');
    ok(!stravaQ || stravaQ.indexOf(catchId) < 0, 'Keine Strava-Queue für manuell/ready Fahrt', stravaQ);

    console.log('== SERVE_APP: kein Adress-Bypass nach Abmelden ==');
    await b.ev("comSetUrl('');true");
    await sleep(200);
    const cleared = await b.ev(`(async function(){
      await comEnsureSelfUrl();
      show('community');
      await new Promise(r=>setTimeout(r,300));
      var c=comCfg();
      return {
        url:c.url||null,
        serveApp:typeof comServeApp==='function'&&comServeApp(),
        gate:typeof comNeedsGate==='function'&&comNeedsGate(),
        hasField:!!document.getElementById('comUrl'),
        hasGate:!!document.getElementById('comGate'),
        on:comOn()
      };
    })()`);
    ok(cleared && cleared.serveApp && cleared.gate && cleared.url === SRV && !cleared.hasField && cleared.hasGate && !cleared.on,
      'SERVE_APP: Origin + Gate, kein Adressfeld', cleared);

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
