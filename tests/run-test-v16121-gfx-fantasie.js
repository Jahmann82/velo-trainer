// v0.16.137: Fantasie-Gfx wald/canyon – GLTF-Unterholz + Gras/Licht; see/coast/alp/GPX unberührt
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8861;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const srcIdx = rd('src/index.html');
    const fan = rd('src/js/32-gfx-fantasie.js');
    const lod = rd('src/js/32b-fan-pine-lod.js');
    const hi = rd('src/js/30-hi-gfx.js');
    const mIdx = idx.match(/var VERSION='v(0\.16\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.137')), 'Version ≥0.16.137 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.16\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.137')), 'Startseiten-Version ≥0.16.137', mHome && mHome[1]);
    ok(/@@include js\/32b-fan-pine-lod\.js/.test(srcIdx), 'src/index.html bindet 32b-fan-pine-lod.js ein');
    ok(/@@include js\/32-gfx-fantasie\.js/.test(srcIdx), 'src/index.html bindet 32-gfx-fantasie.js ein');
    ok(/@@include js\/32c-fan-ultra-pp\.js/.test(srcIdx), 'src/index.html bindet 32c-fan-ultra-pp.js ein');
    ok(/type="importmap"|imports.:.\{."three"/.test(srcIdx) || /importmap/.test(srcIdx), 'Import-Map für three');
    ok(/isFanGfx|FANGFX_IDS|fanDecorate|fanLoadTex|fanPineSimple|FAN3_ENABLE/.test(idx), 'index.html enthält Fantasie-Gfx + FAN3');
    ok(/FANGFX_IDS=\{wald:1,canyon:1\}/.test(fan), 'Fantasie-Gfx nur für wald/canyon');
    ok(/HIGFX_IDS=\{see:1,coast:1,alp:1\}/.test(hi), 'Hi-Gfx bleibt see/coast/alp');
    ok(/FAN_PINE_LOD=\{[\s\S]*pine1:[\s\S]*pine3:/.test(lod), 'Pine-LOD enthält pine1 und pine3');
    ok(/fanPineSimple|FAN3_ENABLE\s*=\s*1/.test(fan) && /PineTree_1\.glb/.test(fan), 'fanPine gestaffelt + Quaternius-GLTF Overlay aktiv');
    ok(/\/leav\|leaf\|/.test(fan) && /FAN_PINE_LOD/.test(fan), 'FAN3 matcht *_Leaves, Fallback nutzt Pine-LOD');
    ok(/rotation\.order='YXZ'/.test(fan) && (/for\(d=0;d<=ahead;d\+\+\)/.test(fan) || /for\(d=0;d<=lim;d\+\+\)/.test(fan)) && /Nah→fern/.test(fan), 'FAN3 setzt GLTF aufrecht und platziert zuerst die sichtbare Strecke');
    ok(/t==='bush'\|\|t==='fern'/.test(fan) && /t==='rock'\|\|t==='rockred'/.test(fan) && /FAN3\.st===2&&FAN3\._ok&&Math\.abs\(so\.x\|\|0\)<13/.test(fan), 'nahe Sträucher/Felsen aus FAN3 statt RawShader-Füllung');
    ok(/fan3ShadowRecv|ShadowMaterial|wantSh/.test(fan) && /zMid|zFront|zBack/.test(fan), 'FAN3-Schatten + Canyon-Tiefe');
    ok(/uFogMax\|\|0,\.78/.test(fan) && /Grass_Large\.glb/.test(fan), 'stärkerer Dunst + GLTF-Grasbüschel');
    ok(/asphalt_diff_512|rock_diff_512|pine_leaves_384|rocks_red_512/.test(sw), 'sw.js cached Texturen inkl. Quaternius');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/asphalt_diff_512.jpg')), 'Asphalt-Textur vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/rock_diff_512.jpg')), 'Fels-Textur vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/pine_leaves_384.png')), 'Quaternius pine_leaves in assets/tex');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/rocks_red_512.jpg')), 'Quaternius rocks_red in assets/tex');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/LICENSE.md')), 'Textur-Lizenz vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/models/fern_02/fern_02_1k.gltf')), 'GLTF Farn vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/models/rock_face_01/rock_face_01_1k.gltf')), 'GLTF Felswand vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/models/quaternius/PineTree_1.glb')), 'Quaternius-Kiefer vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/models/quaternius/textures/pine_leaves.png')), 'Quaternius-Texturen vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/models/LICENSE.md')), 'Modell-Lizenz vorhanden');
    ok(fs.existsSync(path.join(REPO, 'tools/gen-fan-pine-lod.js')), 'Pine-LOD-Generator vorhanden');
    ok(fs.existsSync(path.join(REPO, 'vendor/jsm/loaders/GLTFLoader.js')), 'GLTFLoader vorhanden');
    ok(fs.existsSync(path.join(REPO, 'vendor/jsm/utils/BufferGeometryUtils.js')), 'BufferGeometryUtils vorhanden');
    ok(fs.existsSync(path.join(REPO, 'vendor/jsm/utils/SkeletonUtils.js')), 'SkeletonUtils vorhanden');
    ok(/ACESFilmicToneMapping|fanApplyRenderer|FAN_MAT_ROAD|fanGuard|fanCliff|octaFan|NoToneMapping/.test(fan), 'Materialcodes + Cliff + kein Doppel-Tonemap');
    ok(/toneMapped\s*=\s*false/.test(fan), 'RawShader ohne Renderer-Tonemap');
    ok(/if\(mat<0\.05\)\{vec3 L=normalize\(uSun\)/.test(fan), 'Fahrer/AUTO deckend (kein Asphalt-Missklass)');
    ok(/t==='lamp'/.test(fan) && /return false/.test(fan), 'Laternen werden gefiltert');
    ok(!fan.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(!/Skeku|Armando|Sotoca|Ronny|Jahmann/.test(fan), 'Keine Personennamen im Modul');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(rd('src/js/26-strava.js')), 'Strava-Catch-up-Grenze unverändert');

    console.log('== Runtime: Fan-Gfx-Flags ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        const ext = path.extname(f);
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.gltf': 'model/gltf+json', '.glb': 'model/gltf-binary', '.bin': 'application/octet-stream' }[ext] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9621, { w: 1280, h: 720 });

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
      function hasFenceOnRoad(r){if(!r||!r.sp)return false;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++){var s=a[q];if((s.t==='fence'||s.t==='rail')&&Math.abs(s.x||0)<4.4)return true}}return false}
      var ids=['wald','canyon','see','coast','alp','ch_gotthard'];
      var out={};
      ids.forEach(function(id){var r=ROUTES[id];out[id]=r?{
        fan:!!r.fanGfx,isFan:typeof isFanGfx==='function'&&isFanGfx(r),
        hi:!!r.hiGfx,isHi:typeof isHiGfx==='function'&&isHiGfx(r),
        house:countT(r,'house')+countT(r,'chalet'),pine:countT(r,'pine'),tree:countT(r,'tree'),
        fern:countT(r,'fern'),bush:countT(r,'bush'),cliff:countT(r,'cliff'),
        cactus:countT(r,'cactus'),rock:countT(r,'rock')+countT(r,'rockred'),guard:countT(r,'guard'),
        lamp:countT(r,'lamp'),fence:countT(r,'fence'),rail:countT(r,'rail'),minH:minHouse(r),badFence:hasFenceOnRoad(r)
      }:null});
      return out;
    })()`);
    ok(!!flags.wald && flags.wald.fan && flags.wald.isFan, 'wald ist Fan-Gfx', flags.wald);
    ok(!!flags.canyon && flags.canyon.fan && flags.canyon.isFan, 'canyon ist Fan-Gfx', flags.canyon);
    ok(!!flags.see && !flags.see.fan, 'see bleibt ohne Fan-Gfx', flags.see);
    ok(!!flags.coast && !flags.coast.fan, 'coast bleibt ohne Fan-Gfx', flags.coast);
    ok(!!flags.alp && !flags.alp.fan, 'alp bleibt ohne Fan-Gfx', flags.alp);
    ok(!!flags.ch_gotthard && !flags.ch_gotthard.fan, 'Gotthard ohne Fan-Gfx', flags.ch_gotthard);
    ok(flags.wald.pine + flags.wald.tree > 120, 'wald: dichter Baumbestand (LOD-Nadel)', flags.wald);
    ok(flags.wald.pine > 60, 'wald: viele Nadelbäume', flags.wald);
    ok(flags.wald.fern + flags.wald.bush > 40, 'wald: Unterholz/Farne', flags.wald);
    ok(flags.wald.house > 5 && flags.wald.minH >= 10, 'wald: Chalets abseits ≥10 m', flags.wald);
    ok(flags.wald.lamp === 0, 'wald: keine Laternen', flags.wald);
    ok(flags.wald.guard === 0, 'wald: keine Guards/Brett-Geländer', flags.wald);
    ok(flags.canyon.cliff > 20, 'canyon: Felswände', flags.canyon);
    ok(flags.canyon.cactus + flags.canyon.rock > 20, 'canyon: Kakteen/Felsen', flags.canyon);
    ok(flags.canyon.bush > 10, 'canyon: Sträucher am Fuss', flags.canyon);
    ok(flags.canyon.guard === 0 && flags.canyon.lamp === 0, 'canyon: keine Leitplanken/Laternen', flags.canyon);
    ok(!flags.wald.badFence && !flags.canyon.badFence && flags.wald.fence === 0 && flags.canyon.fence === 0, 'keine Zäune auf/an Spur', {wald:flags.wald,canyon:flags.canyon});
    ok(flags.wald.rail === 0 && flags.canyon.rail === 0, 'keine Lattenzaun-Rails', {wald:flags.wald.rail,canyon:flags.canyon.rail});

    console.log('== 3D-Ride Smoke (wald + canyon) ==');
    await b.ev("S.v3d=1;S.q3d=2;typeof fanLoadTex==='function'&&fanLoadTex();true");
    for (const rt of ['wald', 'canyon']) {
      await b.ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=4;VT.setTS(1);VT.startRide({mode:'free',route:'" + rt + "'});R.cd=0;R.dist=1800;R.s=1800;R.prevS=1800;R.v=8;true");
      let ride = null;
      for (let t = 0; t < 70; t++) {
        await sleep(400);
        ride = await b.ev(`(function(){
          var cam=window.T3&&T3.U&&T3.U.uCam, VP=T3&&T3.U&&T3.U.uVP, inView=0, upright=0;
          if(cam&&VP&&FAN3&&FAN3.placed){
            for(var i=0;i<FAN3.placed.length;i++){
              var m=FAN3.placed[i];
              var rel=[m.position.x-cam[0], m.position.y-cam[1], m.position.z-cam[2]];
              var clip=mXV(VP,rel);
              if(clip[3]>2){var nx=clip[0]/clip[3], ny=clip[1]/clip[3]; if(Math.abs(nx)<1.25&&Math.abs(ny)<1.25) inView++;}
              if(m.rotation&&m.rotation.order==='YXZ') upright++;
            }
          }
          return {
            ok:!!(G&&G.ok),
            route:R&&R.route&&R.route.id,
            fan:R&&R.route&&!!R.route.fanGfx,
            fps:G&&G.fps,
            tex:!!(FAN&&FAN.ready),
            mats:!!(FAN&&FAN.mats),
            gltf:typeof FAN3!=='undefined'?FAN3.st:0,
            placed:typeof FAN3!=='undefined'&&FAN3.placed?FAN3.placed.length:0,
            inView:inView,
            upright:upright,
            leafMap:(function(){try{var t=FAN3&&FAN3.tpl&&FAN3.tpl.pine;if(!t)return 0;var ok=0;t.root.traverse(function(o){if(!o.isMesh)return;var mats=Array.isArray(o.material)?o.material:[o.material];mats.forEach(function(m){if(m&&/leav/i.test(m.name||'')&&m.map)ok=1})});return ok}catch(e){return 0}})(),
            tone:G&&G.R&&G.R.toneMapping
          };
        })()`);
        if (ride.ok && ride.tex && ride.mats && ride.gltf >= 2 && ride.leafMap && ride.placed > 0 && ride.inView > 2) break;
      }
      ok(ride.ok && ride.route === rt && ride.fan, '3D ' + rt + ' läuft mit Fan-Gfx', ride);
      ok(ride.tex && ride.mats, '3D ' + rt + ' Texturen/Mats geladen', ride);
      ok(ride.gltf >= 2 && ride.leafMap && ride.placed > 0 && ride.inView > 2 && ride.upright === ride.placed, '3D ' + rt + ' FAN3-GLTF sichtbar und aufrecht', ride);
      await b.ev('VT.endRide(false);true');
      await sleep(350);
    }

    ok(typeof (await b.ev('typeof getPowBounds')) === 'string' && (await b.ev('typeof getPowBounds')) === 'function', 'getPowBounds bleibt');
    ok((await b.ev('typeof getHrBounds')) === 'function', 'getHrBounds bleibt');

    b.close(); web.close();
    console.log('== Ende == ' + (fails ? fails + ' FAIL von ' + n : 'OK ' + n));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
