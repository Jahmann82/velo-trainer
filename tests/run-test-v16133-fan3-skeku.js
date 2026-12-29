// v0.16.137: FAN3 Skeku-Lücken – Schatten, Dichte, Canyon-Tiefe, Dunst über server.js
const { launch, sleep, START, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8834;
const DATA = '/tmp/vt-v16133-fan3-' + Date.now();
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };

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
  const sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  const mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
  ok(!!(mSw && verGte(mSw[1], '0.16.137')), 'Version ≥0.16.137', mSw && mSw[1]);
  ok(/FAN3_ENABLE=1/.test(fan), 'FAN3_ENABLE=1');
  ok(/fan3ShadowRecv/.test(fan) && /ShadowMaterial/.test(fan), 'ShadowMaterial-Empfänger');
  ok(/im\.castShadow=!!cast/.test(fan) || /castShadow=!!cast/.test(fan), 'Instanced castShadow');
  ok(/wantSh/.test(fan) && /shadow\.camera/.test(fan), 'Shadow-Map nur Fahrernähe');
  ok(/zMid/.test(fan) && /zFront/.test(fan) && /zBack/.test(fan), 'Canyon-Wand mit Tiefenprofil');
  ok(/fan3AheadM|cap=low\?4:\(lod>=2\?2/.test(fan), 'dichtere Vegetation (Prefetch/LOD-Budget)');
  ok(/uFogMax\|\|0,\.78/.test(fan) && /fd-8\.0\)\/240\.0\)\)\*0\.88/.test(fan), 'stärkerer Ferndunst');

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
  ok((await get('/assets/models/quaternius/PineTree_1.glb')) === 200, 'PineTree_1.glb über server.js');
  ok((await get('/vendor/jsm/loaders/GLTFLoader.js')) === 200, 'GLTFLoader über server.js');

  const invOut = execSync('node server.js create-invite --admin --max-uses 2', {
    cwd: path.join(REPO, 'server'),
    env: Object.assign({}, process.env, { DATA_DIR: DATA })
  }).toString();
  const code = (invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || invOut.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/) || [])[1];
  ok(!!code, 'Admin-Einladung erzeugt');
  const joined = await (await fetch('http://127.0.0.1:' + PORT + '/api/join', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name: 'Fan3133', label: 'test' })
  })).json();
  ok(!!(joined && joined.token), 'Join liefert Token', joined && joined.error);

  const b = await launch(9534, { w: 1280, h: 720 });
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com',JSON.stringify({url:'http://127.0.0.1:" + PORT + "',token:" + JSON.stringify(joined.token) + ",user:" + JSON.stringify(joined.user || { name: 'Fan3133' }) + ",sent:{}}));true");
  await b.nav(U, 2000);

  const swSt = await b.ev(`(async function(){
    if(!('serviceWorker' in navigator))return {sw:false};
    const regs=await navigator.serviceWorker.getRegistrations();
    const r=regs[0];
    return {sw:!!regs.length, active:!!(r&&r.active), state:r&&r.active&&r.active.state};
  })()`);
  ok(!!(swSt && swSt.sw && swSt.active && swSt.state === 'activated'), 'Service Worker aktiv', swSt);

  await b.ev("S.v3d=1;S.q3d=2;true");
  for (const rt of ['wald', 'canyon']) {
    await b.ev(START(rt, 'tag', 'klar', rt === 'wald' ? 2100 : 2800));
    await b.ev("R.cd=0;R.cdDone=true;R.v=0;true");
    let ride = null;
    for (let t = 0; t < 80; t++) {
      await sleep(400);
      ride = await b.ev(`(function(){
        var cam=window.T3&&T3.U&&T3.U.uCam, VP=T3&&T3.U&&T3.U.uVP, inView=0, under=0, kinds={};
        function kindOf(m){return (m.userData&&m.userData.kind)||'';}
        if(cam&&VP&&FAN3&&FAN3.placed){
          for(var i=0;i<FAN3.placed.length;i++){
            var m=FAN3.placed[i];
            var rel=[m.position.x-cam[0], m.position.y-cam[1], m.position.z-cam[2]];
            var clip=mXV(VP,rel);
            if(clip[3]>2){
              var nx=clip[0]/clip[3], ny=clip[1]/clip[3];
              if(Math.abs(nx)<1.25&&Math.abs(ny)<1.25){
                inView++;
                var kn=String(kindOf(m)).toLowerCase();kinds[kn]=(kinds[kn]||0)+1;
                if(/bush|shrub|rock|grass|fern|plant/.test(kn)) under++;
              }
            }
          }
        }
        var cast=0,recv=0;
        try{Object.keys(FAN3.tpl||{}).forEach(function(k){(FAN3.tpl[k].inst||[]).forEach(function(im){if(im.castShadow)cast++;if(im.receiveShadow)recv++})})}catch(e){}
        return {ok:!!(G&&G.ok), route:R&&R.route&&R.route.id, gltf:FAN3&&FAN3.st, placed:FAN3&&FAN3.placed?FAN3.placed.length:0, inView:inView, under:under, kinds:kinds, cast:cast, recv:recv, recvN:FAN3.recvRoot?FAN3.recvRoot.children.length:0, fog:T3&&T3.U&&T3.U.uFogMax, sh:!!FAN3.shadow, err:FAN3&&FAN3._err||0};
      })()`);
      var k0=ride.kinds||{};
      if (ride.ok && ride.gltf >= 2 && ride.placed > 0 && ride.inView > 2 && ride.under > 0 && ride.cast > 0 && (rt==='wald'?(k0.grassq&&k0.fern&&k0.pine):(k0.rockq&&k0.bushqd))) break;
    }
    ok(ride && ride.ok && ride.route === rt, 'Server-Fahrt ' + rt, ride);
    ok(ride && ride.gltf >= 2 && ride.placed > 40 && ride.inView > 2 && ride.under > 0 && ride.err === 0, 'Server-Fahrt ' + rt + ' dichteres FAN3', ride);
    ok(ride.cast > 0 && ride.recv > 0, 'Server-Fahrt ' + rt + ' Instanced-Schatten aktiv', {cast:ride.cast,recv:ride.recv,recvN:ride.recvN,sh:ride.sh});
    ok(ride.fog >= .78, 'Server-Fahrt ' + rt + ' stärkerer Dunst', ride.fog);
    await b.ev('VT.endRide(false);true');
    await sleep(300);
  }

  ok(!b.errors.length, 'keine Seitenfehler', b.errors.slice(0, 4));
  try { srv.kill(); } catch (e) {}
  console.log('== Ende == ' + (fails ? 'FAIL ' + fails + '/' + n : 'OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
