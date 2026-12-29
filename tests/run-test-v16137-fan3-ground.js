// v0.16.145: Bodenkontakt, Ultra-PP, Prefetch 500 m Start, Dichte ≥ v0.16.136, kein Pop <300 m
const { launch, sleep, START, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8837;
const DATA = '/tmp/vt-v16145-fan3-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 520))); };

function get(p) {
  return new Promise((res, rej) => {
    http.get({ host: '127.0.0.1', port: PORT, path: p }, r => {
      r.resume();
      r.on('end', () => res(r.statusCode));
    }).on('error', rej);
  });
}

(async () => {
  const fan = fs.readFileSync(path.join(REPO, 'src/js/32-gfx-fantasie.js'), 'utf8');
  const a3d = fs.readFileSync(path.join(REPO, 'src/js/10-ansicht-3d.js'), 'utf8');
  const sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  const pp = fs.readFileSync(path.join(REPO, 'src/js/32c-fan-ultra-pp.js'), 'utf8');
  const mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
  ok(!!(mSw && verGte(mSw[1], '0.16.145')), 'Version ≥0.16.145', mSw && mSw[1]);
  ok(/fan3FootGaps/.test(fan) && /sink=\.05\+\.10/.test(fan), 'Bodenkontakt Sink 5–15 cm');
  ok(/wrap\.position\.y=-minY/.test(fan), 'Fuss = BoundingBox-Min (Wrapper)');
  ok(/grass_diff_1024\.webp|rock_boulder_dry_diff_1024\.webp|bark_brown_diff_1024\.webp/.test(fan), 'PBR 1024 WebP');
  ok(/rock_face_diff_1024\.webp|rockFaceD|asphalt_diff_1024\.webp/.test(fan), 'Asphalt/Canyon-PBR Ultra WebP');
  ok(/kloppenheim_06_puresky_1k\.hdr/.test(fan) && /fan3LoadHdr/.test(fan), 'HDRI Environment');
  ok(/ACESFilmicToneMapping/.test(fan), 'ACES-Tonemapping');
  ok(/fan3BurstM|fan3Upgrade|fan3Drain|protectM/.test(fan) && /burstM\|\|500/.test(fan), 'Prefetch 500 m Burst + Upgrade');
  ok(/N8AOPostPass|ToneMappingMode\.ACES_FILMIC|SMAAEffect/.test(pp), 'Ultra EffectComposer N8AO+ACES+SMAA');
  ok(/Ultra/.test(a3d) && /S\.q3d=2/.test(a3d), 'Qualität Ultra, Default Hoch');
  ok(fs.existsSync(path.join(REPO, 'CREDITS.md')), 'CREDITS.md vorhanden');
  ok(fs.existsSync(path.join(REPO, 'vendor/postprocessing/build/index.js')), 'vendor postprocessing ESM');
  ok(!fs.existsSync(path.join(REPO, 'vendor/postprocessing/build/postprocessing.min.js')), 'kein PP-Duplikat min.js');
  ok(!fs.existsSync(path.join(REPO, 'vendor/postprocessing/types')), 'keine PP .d.ts');
  ok(fs.existsSync(path.join(REPO, 'vendor/n8ao/dist/N8AO.js')), 'vendor n8ao');
  ok(/grass_diff_1024\.webp/.test(sw) && /asphalt_diff_1024\.webp/.test(sw) && /rock_face_diff_1024\.webp/.test(sw), 'SW Precache Fantasie-WebP');
  ok(/vendor\/postprocessing\/build\/index\.js/.test(sw) && /vendor\/n8ao\/dist\/N8AO\.js/.test(sw), 'SW Precache Ultra-Vendor');
  ok(/fanPineLodMesh/.test(fan) && /FAN_PINE_LOD/.test(fs.readFileSync(path.join(REPO, 'src/js/32b-fan-pine-lod.js'), 'utf8')), 'LOD-Nadelbäume vorhanden');

  const env = Object.assign({}, process.env, {
    PORT: String(PORT), DATA_DIR: DATA, SERVE_APP: '1',
    APP_DIR: REPO, ALLOWED_ORIGINS: 'http://127.0.0.1:' + PORT
  });
  const srv = spawn('node', ['server.js'], { cwd: path.join(REPO, 'server'), env, stdio: 'ignore' });
  process.on('exit', () => { try { srv.kill(); } catch (e) {} });

  let up = false;
  for (let i = 0; i < 50; i++) {
    try { if ((await get('/api/health')) === 200) { up = true; break; } } catch (e) {}
    await sleep(100);
  }
  ok(up, 'server.js health erreichbar');
  ok((await get('/assets/tex/grass_diff_1024.webp')) === 200, 'grass_diff_1024.webp über server.js');
  ok((await get('/assets/tex/asphalt_diff_1024.webp')) === 200, 'asphalt_diff_1024.webp über server.js');
  ok((await get('/assets/tex/rock_face_diff_1024.webp')) === 200, 'rock_face_diff_1024.webp über server.js');
  ok((await get('/assets/tex/kloppenheim_06_puresky_1k.hdr')) === 200, 'HDRI über server.js');
  ok((await get('/vendor/jsm/loaders/RGBELoader.js')) === 200, 'RGBELoader über server.js');
  ok((await get('/vendor/n8ao/dist/N8AO.js')) === 200, 'N8AO über server.js');
  ok((await get('/vendor/postprocessing/build/index.js')) === 200, 'postprocessing über server.js');

  const invOut = execSync('node server.js create-invite --admin --max-uses 2', {
    cwd: path.join(REPO, 'server'),
    env: Object.assign({}, process.env, { DATA_DIR: DATA })
  }).toString();
  const code = (invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || invOut.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/) || [])[1];
  ok(!!code, 'Admin-Einladung erzeugt');
  const joined = await (await fetch('http://127.0.0.1:' + PORT + '/api/join', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name: 'Fan3145', label: 'test' })
  })).json();
  ok(!!(joined && joined.token), 'Join liefert Token', joined && joined.error);

  const b = await launch(9537, { w: 1280, h: 720 });
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  await b.nav(U, 1500);
  await b.ev(`(async()=>{try{if(navigator.serviceWorker){var rs=await navigator.serviceWorker.getRegistrations();for(var i=0;i<rs.length;i++)await rs[i].unregister()}if(window.caches){var ks=await caches.keys();for(var j=0;j<ks.length;j++)await caches.delete(ks[j])}}catch(e){}localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com',JSON.stringify({url:'http://127.0.0.1:${PORT}',token:${JSON.stringify(joined.token)},user:${JSON.stringify(joined.user || { name: 'Fan3145' })},sent:{}}));return true})()`);
  await b.nav(U + '&_=' + Date.now(), 2500);

  const qOpts = await b.ev(`(()=>{try{var s=SETS.find(function(x){return x.k==='q3d'});return s&&s.opts}catch(e){return null}})()`);
  ok(!!(qOpts && qOpts.indexOf('Ultra') >= 0 && qOpts.indexOf('Hoch') >= 0), 'Einstellung enthält Ultra', qOpts);

  /* Burst: Uhr erst ab FAN3.st≥2 (GLTF fertig); dann ≥450 m in <5 s */
  await b.ev("S.v3d=1;S.q3d=2;true");
  await b.ev("if(window.FAN3){FAN3.rid=null;FAN3.lastI=-999;if(typeof fan3Clear==='function')fan3Clear()}true");
  await b.ev(START('wald', 'tag', 'klar', 2100));
  await b.ev("R.cd=0;R.cdDone=true;R.v=0;if(window.FAN3){FAN3.rid=null;FAN3.lastI=-999;FAN3.q=[];FAN3.readyM=0;FAN3._hot=0}true");
  for (let t = 0; t < 80; t++) {
    const st = await b.ev(`(()=>{try{return FAN3&&FAN3.st|0}catch(e){return 0}})()`);
    if (st >= 2) break;
    await sleep(100);
  }
  let burst = null, t0 = Date.now();
  await b.ev("if(window.FAN3){FAN3.q=[];FAN3.readyM=0;FAN3._hot=0;FAN3.byI={};if(typeof fan3Clear==='function'){var keep=FAN3.st;fan3Clear();FAN3.st=keep}}true");
  for (let t = 0; t < 45; t++) {
    await b.ev(`(()=>{try{
      if(!R||!R.route||FAN3.st<2)return false;
      var meI=Math.floor(((R.s||0)/SEG)%R.route.n);FAN3.lastI=meI;
      if(typeof fan3Enqueue==='function')fan3Enqueue(R.route,meI);
      if(typeof fan3Drain==='function')fan3Drain(R.route,18);
      if(typeof fan3MarkHot==='function')fan3MarkHot(R.route,meI);
      else FAN3.readyM=fan3ReadyAheadM(R.route,meI);
      return true;
    }catch(e){return false}})()`);
    burst = await b.ev(`(()=>{try{
      if(!FAN3||FAN3.st<2||!R||!R.route)return null;
      var st=fan3AheadStats(R.route,FAN3.lastI|0);
      return {ok:true,readyM:st.readyM|0,hot:st.hot|0,burstM:st.burstM|0,ms:Date.now()-${t0}};
    }catch(e){return {ok:false,err:String(e&&e.message||e)}}})()`);
    if (burst && burst.ok && burst.readyM >= 450) break;
    await sleep(80);
  }
  ok(!!(burst && burst.ok && burst.readyM >= 450 && burst.ms < 5000), 'Startpuffer ≥450 m in <5 s (ab GLTF-ready)', burst);

  for (const rt of ['wald', 'canyon']) {
    await b.ev("if(window.FAN3){FAN3.rid=null;FAN3.lastI=-999;if(typeof fan3Clear==='function')fan3Clear()}true");
    await b.ev(START(rt, 'tag', 'klar', rt === 'wald' ? 2100 : 2800));
    await b.ev("R.cd=0;R.cdDone=true;R.v=0;if(window.FAN3){FAN3.rid=null;FAN3.lastI=-999;FAN3.q=[];FAN3.readyM=0;FAN3._hot=0}true");
    let ride = null;
    for (let t = 0; t < 120; t++) {
      await sleep(250);
      await b.ev(`(()=>{try{
        if(!R||!R.route||FAN3.st<2)return false;
        var meI=Math.floor(((R.s||0)/SEG)%R.route.n);FAN3.lastI=meI;
        if(typeof fan3Upgrade==='function')fan3Upgrade(R.route,meI);
        if(typeof fan3Enqueue==='function')fan3Enqueue(R.route,meI);
        if(typeof fan3Drain==='function')fan3Drain(R.route,14);
        FAN3.readyM=fan3ReadyAheadM(R.route,meI);
        if(FAN3.readyM>=fan3BurstM()*.9)FAN3._hot=1;
        return true;
      }catch(e){return false}})()`);
      ride = await b.ev(`(()=>{
        try{
          if(!window.FAN3||FAN3.st<2||!(FAN3.placed&&FAN3.placed.length)||!R||!R.route||R.route.id!==${JSON.stringify(rt)})return null;
          if(FAN3.rid!==R.route.id)return null;
          const gaps=fan3FootGaps(R.route);
          let maxG=0,bad=0,sum=0;
          for(const g of gaps){sum+=g.gap;if(g.gap>maxG)maxG=g.gap;if(g.gap>0.2)bad++}
          const kinds={};
          for(const m of FAN3.placed){const k=(m.userData&&m.userData.kind)||'?';kinds[k]=(kinds[k]||0)+1}
          const desert=R.route.theme&&R.route.theme.bg==='desert';
          const meI=FAN3.lastI|0;
          const st=typeof fan3AheadStats==='function'?fan3AheadStats(R.route,meI):{readyM:FAN3.readyM|0};
          if(st.readyM<2000||(FAN3.q&&FAN3.q.length>20))return null;
          if(desert&&!(kinds.rockQ||kinds.rockQ2||kinds.bushQD||kinds.pineImp))return null;
          if(!desert&&!(kinds.pine||kinds.pine2||kinds.grassQ||kinds.pineImp))return null;
          return {
            ok:true,route:${JSON.stringify(rt)},n:gaps.length,maxGap:+maxG.toFixed(3),avgGap:+(sum/Math.max(1,gaps.length)).toFixed(3),
            bad,kinds,aces:G.R&&G.R.toneMapping===THREE.ACESFilmicToneMapping,
            hdr:FAN3.hdrSt|0,env:!!FAN3.envMap,readyM:st.readyM,placed:FAN3.placed.length,
            viewTrees:st.viewTrees|0,trees:st.trees|0,lod0:st.lod0|0
          };
        }catch(e){return {ok:false,err:String(e&&e.message||e)}}
      })()`);
      if (ride && ride.ok) break;
    }
    ok(!!(ride && ride.ok && ride.n > 10), 'Server-Fahrt ' + rt + ' Instanzen', ride);
    ok(!!(ride && ride.bad === 0 && ride.maxGap <= 0.2), 'Server-Fahrt ' + rt + ' Fuss–Terrain ≤0.2 m', ride && { maxGap: ride && ride.maxGap, bad: ride && ride.bad, avgGap: ride && ride.avgGap, n: ride && ride.n });
    ok(!!(ride && ride.aces), 'Server-Fahrt ' + rt + ' ACES aktiv', ride && { aces: ride && ride.aces });
    ok(!!(ride && (ride.env || ride.hdr >= 1)), 'Server-Fahrt ' + rt + ' HDRI geladen/aktiv', ride && { hdr: ride && ride.hdr, env: ride && ride.env });
    ok(!!(ride && ride.readyM >= 2000), 'Server-Fahrt ' + rt + ' Prefetch ≥2 km', ride && { readyM: ride && ride.readyM, placed: ride && ride.placed });
    if (rt === 'wald') {
      /* v0.16.136 Stichprobe: im Sichtfeld typisch ≥40 echte Bäume (nicht nur Impostor) */
      ok(!!(ride && ride.viewTrees >= 40), 'Wald km 2.1 Baumdichte Sichtfeld ≥40 (v0.16.136)', ride && { viewTrees: ride && ride.viewTrees, trees: ride && ride.trees, lod0: ride && ride.lod0, kinds: ride && ride.kinds });
    }

    const pop = await b.ev(`(()=>{
      try{
        const r=R.route;
        var me0=Math.floor(((R.s||0)/SEG)%r.n);FAN3.lastI=me0;
        FAN3.readyM=fan3ReadyAheadM(r,me0);
        if(FAN3.readyM>=fan3BurstM()*.9)FAN3._hot=1;
        const before=fan3AheadStats(r,me0);
        const allBefore={};
        (FAN3.placed||[]).forEach(function(m){allBefore[m.uuid]=1});
        const scrub=400;
        R.s=(R.s||0)+scrub;R.dist=(R.dist||0)+scrub;
        var me1=Math.floor(((R.s)/SEG)%r.n);FAN3.lastI=me1;
        if(typeof fan3Sync==='function')fan3Sync(r,null);
        if(typeof fan3Upgrade==='function')fan3Upgrade(r,me1);
        if(typeof fan3Drain==='function')fan3Drain(r,8);
        FAN3.readyM=fan3ReadyAheadM(r,me1);
        if(FAN3.readyM>=fan3BurstM()*.9)FAN3._hot=1;
        const after=fan3AheadStats(r,me1);
        let neu=0,neuIds=[];
        for(var i=0;i<after.nearIds.length;i++){var id=after.nearIds[i];if(!allBefore[id]){neu++;if(neuIds.length<5)neuIds.push(id)}}
        return {ok:true,readyBefore:before.readyM,readyAfter:after.readyM,nearBefore:before.nearIds.length,nearAfter:after.nearIds.length,neu,neuIds:neuIds,me0:me0,me1:me1,hot:FAN3._hot|0,placedBefore:Object.keys(allBefore).length,placedAfter:(FAN3.placed||[]).length};
      }catch(e){return {ok:false,err:String(e&&e.message||e)}}
    })()`);
    ok(!!(pop && pop.ok && pop.neu === 0), 'Server-Fahrt ' + rt + ' kein Pop <300 m nach Vorspulen', pop);
    /* Nach +400 m Scrub: Horizont bleibt ≥1.6 km (keine Upgrade-Löcher in readyM) */
    ok(!!(pop && pop.readyAfter >= 1600), 'Server-Fahrt ' + rt + ' nach Vorspulen weiter voraus', pop && { readyAfter: pop && pop.readyAfter, readyBefore: pop && pop.readyBefore });

    await b.ev('VT.endRide(false);true');
    await sleep(300);
  }

  await b.ev("S.v3d=1;S.q3d=3;if(typeof q3Apply==='function')q3Apply();true");
  await b.ev("if(window.FAN3){FAN3.rid=null;FAN3.lastI=-999;if(typeof fan3Clear==='function')fan3Clear()}true");
  await b.ev(START('wald', 'tag', 'klar', 2100));
  await b.ev("R.cd=0;R.cdDone=true;R.v=0;true");
  let ultra = null;
  for (let t = 0; t < 100; t++) {
    await sleep(250);
    await b.ev(`(()=>{try{if(R&&R.route&&FAN3.st>=2){var meI=Math.floor(((R.s||0)/SEG)%R.route.n);FAN3.lastI=meI;if(fan3Upgrade)fan3Upgrade(R.route,meI);fan3Enqueue(R.route,meI);fan3Drain(R.route,16);FAN3.readyM=fan3ReadyAheadM(R.route,meI);if(FAN3.readyM>=fan3BurstM()*.9)FAN3._hot=1}return true}catch(e){return false}})()`);
    ultra = await b.ev(`(()=>{try{
      if(!FAN3||FAN3.st<2||!R||!R.route||R.route.id!=='wald')return null;
      const st=fan3AheadStats(R.route,FAN3.lastI|0);
      if(st.readyM<2500)return null;
      return {ok:true,readyM:st.readyM,q3d:S.q3d,ahead:fan3AheadM(),ultra:fanIsUltra(),n:st.n,pp:typeof FANPP!=='undefined'?FANPP.st:0};
    }catch(e){return {ok:false,err:String(e&&e.message||e)}}})()`);
    if (ultra && ultra.ok) break;
  }
  ok(!!(ultra && ultra.ok && ultra.ultra && ultra.readyM >= 2500), 'Ultra Prefetch ≥2.5 km', ultra);

  const lod = await b.ev(`(()=>{
    try{
      const L=window.FAN_PINE_LOD||(typeof FAN_PINE_LOD!=='undefined'?FAN_PINE_LOD:null);
      if(!L)return {ok:false,err:'no-lod'};
      let minY=9,maxY=-9,n=0;
      for(const k of Object.keys(L)){
        const bark=L[k].bark; if(!bark)continue;
        for(let i=1;i<Math.min(bark.length,600);i+=3){const y=bark[i];if(y<minY)minY=y;if(y>maxY)maxY=y;n++}
      }
      return {ok:true,n,minY:+minY.toFixed(4),maxY:+maxY.toFixed(4)};
    }catch(e){return {ok:false,err:String(e&&e.message||e)}}
  })()`);
  ok(!!(lod && lod.ok && lod.minY >= -0.001), 'LOD-Nadelbaum Fuss ≥ 0', lod);

  const errs = await b.ev(`(()=>{try{return (window.__vtErrs||[]).slice(0,5)}catch(e){return []}})()`);
  ok(!(errs && errs.length), 'keine Seitenfehler', errs);

  try { b.close && b.close(); } catch (e) {}
  try { srv.kill(); } catch (e) {}
  console.log('== Ende == ' + (fails ? 'FAIL ' + fails + '/' + n : 'OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
