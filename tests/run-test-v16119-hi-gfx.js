// v0.16.119: Hi-Gfx für see/coast/alp – Trottoir, Props, Version; übrige Strecken unverändert
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8859;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const srcIdx = rd('src/index.html');
    const hi = rd('src/js/30-hi-gfx.js');
    const fit = rd('src/js/06-workouts-fit.js');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.119')), 'Version ≥0.16.119 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.119')), 'Startseiten-Version ≥0.16.119', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.119') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.119');
    ok(verGte('0.16.119', '0.16.118') && !verGte('0.16.118', '0.16.119'), 'Numerisch: 0.16.119 > 0.16.118');
    ok(verGte('0.16.119', '0.16.100') && verGte('0.16.100', '0.16.99'), 'Numerisch: 0.16.119 > 0.16.100 > 0.16.99');
    ok(/@@include js\/30-hi-gfx\.js/.test(srcIdx), 'src/index.html bindet 30-hi-gfx.js ein');
    ok(/30-hi-gfx\.js/.test(idx) || /isHiGfx|HIGFX_IDS|hiGfxDecorate|car16119|lamp16119|rail16119/.test(idx), 'index.html enthält Hi-Gfx-Code');
    ok(/HIGFX_IDS=\{see:1,coast:1,alp:1\}/.test(hi), 'Hi-Gfx nur für see/coast/alp');
    ok(/Trottoir|walk0|rail16119|car16119|lamp16119|sign16119|wall16119|house16119|riderMeshHi16119/.test(hi), 'Trottoir/Häuser/Autos/Fahrer-Mesh');
    ok(/function isHiGfx/.test(hi) && /hiGfxDecorate/.test(hi) && /Satteldach|Dachüberstand|house16119/.test(hi), 'Hi-Gfx-Häuser mit Satteldach');
    ok(/11\.4|10\.5|house16119/.test(hi), 'Häuser-Abstand von der Fahrbahn');
    ok(!hi.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/serverdaten=1/.test(rd('src/js/29-serverdaten.js')) || /serverdaten/.test(rd('src/js/29-serverdaten.js')), 'Serverdaten-Zugang bleibt');
    ok(/getPowBounds/.test(rd('src/js/01-basis.js')) && /getHrBounds/.test(rd('src/js/01-basis.js')), 'Puls-/Wattzonen bleiben');

    console.log('== Runtime: Hi-Gfx-Flags + Props, andere Strecken ohne ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9619, { w: 1280, h: 720 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.wiz','1');
      localStorage.setItem('vt.guide',JSON.stringify({done:true}));
      return true;
    })()`);
    await b.nav(U, 2000);

    const flags = await b.ev(`(function(){
      function countT(r,t){var n=0;if(!r||!r.sp)return 0;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if(a[q].t===t)n++}return n}
      function minHouse(r){var m=1e9;if(!r||!r.sp)return m;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if(a[q].t==='house'||a[q].t==='chalet')m=Math.min(m,Math.abs(a[q].x||0))}return m}
      var ids=['see','coast','alp','wald','canyon','ch_gotthard'];
      var out={};
      ids.forEach(function(id){var r=ROUTES[id];out[id]=r?{hi:!!r.hiGfx,is:isHiGfx(r),house:countT(r,'house')+countT(r,'chalet'),lamp:countT(r,'lamp'),car:countT(r,'car'),rail:countT(r,'rail'),guard:countT(r,'guard'),sign:countT(r,'sign'),minH:minHouse(r)}:null});
      return out;
    })()`);
    ok(!!flags.see && flags.see.hi && flags.see.is, 'see ist Hi-Gfx', flags.see);
    ok(!!flags.coast && flags.coast.hi && flags.coast.is, 'coast ist Hi-Gfx', flags.coast);
    ok(!!flags.alp && flags.alp.hi && flags.alp.is, 'alp ist Hi-Gfx', flags.alp);
    ok(!!flags.wald && !flags.wald.hi && !flags.wald.is, 'wald bleibt ohne Hi-Gfx', flags.wald);
    ok(!!flags.canyon && !flags.canyon.hi, 'canyon bleibt ohne Hi-Gfx', flags.canyon);
    ok(flags.see.lamp > 10 && flags.see.car === 0, 'see: Laternen, keine Autos', flags.see);
    ok(flags.coast.lamp > 10 && flags.coast.house > 15, 'coast: Laternen + Häuser', flags.coast);
    ok((flags.alp.guard > 20 || flags.alp.rail > 50) && flags.alp.lamp > 5, 'alp: Leitplanken + Laternen', flags.alp);
    ok(flags.see.minH >= 9.0 && flags.coast.minH >= 9.0 && flags.alp.minH >= 9.0, 'Häuser ≥9 m abseits (Dorfzeile)', {see:flags.see.minH,coast:flags.coast.minH,alp:flags.alp.minH});

    console.log('== 3D-Ride Smoke (see) ==');
    await b.ev("S.v3d=1;S.q3d=2;true");
    await b.ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=4;VT.setTS(1);VT.startRide({mode:'free',route:'see'});R.cd=0;R.dist=2400;R.s=2400;R.prevS=2400;R.v=8;true");
    await sleep(2800);
    const ride = await b.ev(`(function(){
      return {
        ok:!!(G&&G.ok),
        inst:!!(G&&G.i11&&G.i11.bk),
        route:R&&R.route&&R.route.id,
        hi:R&&R.route&&!!R.route.hiGfx,
        fps:G&&G.fps,
        black:!(G&&G.ok)
      };
    })()`);
    ok(ride.ok && !ride.black && ride.route==='see' && ride.hi, '3D see läuft mit Hi-Gfx', ride);
    ok(ride.inst, 'Instancing/Landschaft geladen', ride);
    await b.ev('VT.endRide(false);true');
    await sleep(400);

    /* Bestehende Features nicht brechen */
    ok(typeof (await b.ev('typeof getPowBounds')) === 'string' && (await b.ev('typeof getPowBounds')) === 'function', 'getPowBounds bleibt');
    ok(typeof (await b.ev('typeof getHrBounds')) === 'string' && (await b.ev('typeof getHrBounds')) === 'function', 'getHrBounds bleibt');

    b.close();
    web.close();
    console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
