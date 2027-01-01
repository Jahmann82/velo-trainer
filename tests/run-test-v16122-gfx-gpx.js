// v0.16.130: GPX-Gfx Gotthard Artefakte/Leitplanke/Bäume – CC0-Texturen, Stahl-Leitplanke, keine Zäune
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8862;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const srcIdx = rd('src/index.html');
    const gpx = rd('src/js/32-gfx-gpx.js');
    const hi = rd('src/js/30-hi-gfx.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.142')), 'Version ≥0.16.142 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.142')), 'Startseiten-Version ≥0.16.142', mHome && mHome[1]);
    ok(/@@include js\/32-gfx-gpx\.js/.test(srcIdx), 'src/index.html bindet 32-gfx-gpx.js ein');
    ok(/isGfxGpx|gfxGpxDecorateGotthard|guardGpx123|gfxGpxLoadTex|MAT_ROAD/.test(idx), 'index.html enthält GPX-Realismus-Code');
    ok(/GFXGPX_IDS=\{ch_gotthard:1,ch_brienzersee:1,ch_ruetschberg:1\}/.test(gpx), 'GPX-Gfx Gotthard, Brienzersee und Rüetschberg');
    ok(/HIGFX_IDS=\{see:1,coast:1,alp:1\}/.test(hi), 'Hi-Gfx bleibt see/coast/alp');
    ok(/fence.*return|t==='fence'\|\|t==='rail'/.test(gpx), 'Zaun/Rail werden unterdrückt');
    ok(/guardGpx123|MAT_METAL|Stahl-Leitplanke/.test(gpx), 'Stahl-Leitplanke vorhanden');
    ok(/asphalt_diff|rock_boulder_dry|snow_diff|grass_diff/.test(gpx), 'CC0-Texturen referenziert');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/asphalt_diff_512.jpg')), 'Asphalt-Textur vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/rock_boulder_dry_diff_512.jpg')), 'Gotthard-Fels-Textur (boulder_dry)');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/snow_diff_512.jpg')), 'Schnee-Textur vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/LICENSE.md')), 'Textur-Lizenzhinweis');
    ok(fs.existsSync(path.join(REPO, 'assets/models/pine_quaternius_1.glb')), 'CC0-Nadelbaum-GLB Quaternius');
    ok(/GFXGPX_PINE_POS|pine_quaternius/.test(gpx), 'Nadelbaum-Mesh referenziert');
    ok(/Quaternius|PineTree|GFXGPX_PINE_WOOD|GFXGPX_PINE2/.test(gpx), 'Quaternius-CC0-Nadelbaum');
    ok(/GPX3_ENABLE\s*=\s*1/.test(gpx) && /gpx3Load|gpx3Draw|quaternius\/PineTree_1\.glb/.test(gpx), 'GLTF-Nadelbaum-Overlay aktiv');
    ok(fs.existsSync(path.join(REPO, 'assets/models/quaternius/PineTree_1.glb')), 'Quaternius PineTree_1.glb');
    ok(fs.existsSync(path.join(REPO, 'vendor/jsm/loaders/GLTFLoader.js')), 'GLTFLoader vorhanden');
    ok(/woodCap/.test(gpx) && /Kronenkegel/.test(gpx) && /leafMax\*/.test(gpx), 'Krone deckt Stammspitze (Fallback)');
    ok(/side\[i\]\*3\.9/.test(gpx) && /gfxGpxAlpH/.test(gpx) && /auch Over-Kehrern|auch auf Over-Kehrern/.test(gpx), 'Leitplanke talseitig auf gemeinsamer Geländefläche');
    ok(/gfxGpxSoft|_ringMesh_gpx/.test(gpx), 'Weiche Bergkulisse');
    ok(/x=\(x<0\?-1:1\)\*3\.9/.test(gpx) && /hgt\(x,i\)/.test(gpx), 'Leitplanke auf Bankett-Höhe');
    ok(/guardGpx123\(A,p,a-Math\.PI\/2\)/.test(gpx), 'Leitplanke parallel zur Fahrbahn (a-PI/2)');
    ok(/signGpx123\(A,p,a-Math\.PI\/2\)/.test(gpx), 'Passschild parallel (a-PI/2)');
    ok(/gfxTex\s*=\s*1/.test(gpx), 'GPX-Shader nur für Gelände-Chunks (gfxTex)');
    ok(/hz=2\.5|Segment/.test(gpx), 'Leitplanken-Segment ~5 m');
    ok(/assets\/tex\/asphalt_diff_512\.jpg/.test(sw) && /rock_boulder_dry/.test(sw), 'sw.js cached Texturen inkl. Gotthard');
    const srv = rd('server/server.js');
    ok(/STATIC_PREFIX/.test(srv) && /['"]assets\/['"]/.test(srv), 'server.js erlaubt assets/ (Prefix)');
    ok(!/r\.hiGfx\s*=\s*1/.test(gpx), 'Gotthard setzt kein hiGfx (kein Konflikt mit 30-hi-gfx)');
    ok(!gpx.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(!/Ronny|Jahmann/.test(gpx), 'Kein Personenname in GPX-Gfx');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(rd('src/js/26-strava.js')), 'Strava-Catch-up-Grenze unverändert');
    ok(/getPowBounds/.test(rd('src/js/01-basis.js')) && /getHrBounds/.test(rd('src/js/01-basis.js')), 'Puls-/Wattzonen bleiben');

    console.log('== Runtime: Gotthard GPX-Gfx, Fantasie ohne ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        const ext = path.extname(f);
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.md': 'text/markdown' }[ext] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9622, { w: 1280, h: 720 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.wiz','1');
      localStorage.setItem('vt.guide',JSON.stringify({done:true}));
      return true;
    })()`);
    await b.nav(U, 2000);
    await b.ev('GEO.on=0;true'); /* prüft die Ersatzgrafik; Geodaten prüft run-test-v16144-geo.js */

    const flags = await b.ev(`(function(){
      function countT(r,t){var n=0;if(!r||!r.sp)return 0;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if(a[q].t===t)n++}return n}
      function minHouse(r){var m=1e9;if(!r||!r.sp)return m;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if(a[q].t==='house'||a[q].t==='chalet')m=Math.min(m,Math.abs(a[q].x||0))}return m}
      function corridorOk(r){if(!r||!r.sp)return false;for(var i=0;i<r.n;i++){var a=r.sp[i]||[],corr=((r.roadHalf&&r.roadHalf[i])||3.15)+1;for(var q=0;q<a.length;q++){var s=a[q];if(s.t!=='house'&&s.t!=='chalet')continue;if(Math.abs(s.x)<corr)return false;if(s.poly){for(var k=0;k<s.poly.length;k++){if(nearestRoad1651(r,s.poly[k][0],s.poly[k][1]).d<corr)return false}}}}return true}
      function fenceNear(r){var n=0;if(!r||!r.sp)return 0;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if((a[q].t==='fence'||a[q].t==='rail')&&Math.abs(a[q].x||0)<8)n++}return n}
      var ids=['ch_gotthard','ch_brienzersee','see','coast','alp','wald'];
      var out={};
      ids.forEach(function(id){var r=ROUTES[id];out[id]=r?{
        gpx:!!r.gpx,gfx:!!r.gfxGpx,is:typeof isGfxGpx==='function'&&isGfxGpx(r),hi:!!r.hiGfx,
        rail:countT(r,'rail'),guard:countT(r,'guard'),snow:countT(r,'snowpole'),chalet:countT(r,'chalet')+countT(r,'house'),
        rock:countT(r,'rock'),sign:countT(r,'sign'),fence:fenceNear(r),minH:minHouse(r),corr:corridorOk(r),
        road:r.theme&&r.theme.road&&r.theme.road[0],maxE:Math.round(r.maxE||0),minE:Math.round(r.minE||0)
      }:null});
      return out;
    })()`);
    ok(!!flags.ch_gotthard && flags.ch_gotthard.gpx && flags.ch_gotthard.gfx && flags.ch_gotthard.is, 'Gotthard ist GPX-Gfx', flags.ch_gotthard);
    ok(!!flags.ch_gotthard && !flags.ch_gotthard.hi, 'Gotthard ohne hiGfx-Flag', flags.ch_gotthard);
    ok(flags.ch_gotthard.rail === 0 && flags.ch_gotthard.fence === 0, 'Gotthard: keine Zaun/Rail-Sprites', flags.ch_gotthard);
    ok(flags.ch_gotthard.guard > 40, 'Gotthard: Stahl-Leitplanken (guard)', flags.ch_gotthard);
    ok(flags.ch_gotthard.chalet > 10, 'Gotthard: Chalets im Tal', flags.ch_gotthard);
    ok(flags.ch_gotthard.sign >= 1, 'Gotthard: Passschild', flags.ch_gotthard);
    ok(flags.ch_gotthard.corr, 'Gotthard: Gebäude ausserhalb des Fahrbahnkorridors', flags.ch_gotthard.minH);
    ok(/^#[456789a][0-9a-f]{5}$/i.test(flags.ch_gotthard.road||''), 'Gotthard: grauer Asphalt-Theme', flags.ch_gotthard.road);
    ok(!!flags.see && flags.see.hi && !flags.see.gfx, 'see bleibt Hi-Gfx ohne GPX-Gfx', flags.see);
    ok(!!flags.alp && flags.alp.hi && !flags.alp.gfx, 'alp bleibt Hi-Gfx ohne GPX-Gfx', flags.alp);
    ok(!!flags.wald && !flags.wald.gfx && !flags.wald.hi, 'wald unverändert', flags.wald);
    ok(!!flags.ch_brienzersee && flags.ch_brienzersee.gpx && flags.ch_brienzersee.gfx, 'Brienzersee mit GPX-Gfx', flags.ch_brienzersee);

    console.log('== 3D-Ride Smoke (Gotthard Passhöhe + Texturen) ==');
    await b.ev("S.v3d=1;S.q3d=2;true");
    await b.ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=2;VT.setTS(1);VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist=12400;R.s=12400;R.prevS=12400;R.v=6;true");
    let ride = null;
    for (let i = 0; i < 24; i++) {
      await sleep(700);
      ride = await b.ev(`(function(){
        if(G&&G.ok&&typeof gfxGpxLoadTex==='function')gfxGpxLoadTex();
        var fenceN=0;
        if(G&&G.i11&&G.i11.bk){for(var c=0;c<G.i11.bk.length;c++){var b=G.i11.bk[c];if(b&&b.fence)fenceN+=b.fence.length}}
        return {
          ok:!!(G&&G.ok),
          inst:!!(G&&G.i11&&G.i11.bk),
          route:R&&R.route&&R.route.id,
          gfx:R&&R.route&&!!R.route.gfxGpx,
          hi:R&&R.route&&!!R.route.hiGfx,
          elev:R&&R.route&&Math.round(R.route.el[Math.floor(R.s/SEG)]||0),
          fps:G&&G.fps,
          tex:!!(GFXGPX&&GFXGPX.ready),
          mats:!!(GFXGPX&&GFXGPX.mats),
          fenceInst:fenceN,
          chunks:G&&G.chunks&&Object.keys(G.chunks).length
        };
      })()`);
      if (ride.ok && ride.tex && ride.mats) break;
    }
    ok(ride.ok && ride.route==='ch_gotthard' && ride.gfx && !ride.hi, '3D Gotthard läuft mit GPX-Gfx', ride);
    ok(ride.inst, 'Instancing/Landschaft geladen', ride);
    ok(ride.tex && ride.mats, 'Texturen/Material geladen', ride);
    ok(ride.fenceInst === 0, 'Keine Zaun-Instanzen im Gelände', ride.fenceInst);
    ok(ride.elev >= 2000, 'nahe Passhöhe', ride.elev);
    await b.ev('VT.endRide(false);true');
    await sleep(400);

    ok((await b.ev('typeof getPowBounds')) === 'function', 'getPowBounds bleibt');
    ok((await b.ev('typeof getHrBounds')) === 'function', 'getHrBounds bleibt');

    b.close();
    web.close();
    console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
