// v0.16.133: FAN3-Unterholz über server.js – Modelle 200, SW aktiv, Sträucher/Felsen sichtbar
const { launch, sleep, START, verGte } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8832;
const DATA = '/tmp/vt-v16131-fan3-' + Date.now();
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
  const mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mSw && verGte(mSw[1], '0.16.133')), 'Version ≥0.16.133', mSw && mSw[1]);
  ok(/FAN3_ENABLE=1/.test(fan), 'FAN3_ENABLE=1');
  ok(/Bush\.glb/.test(fan) && /Rock_1\.glb/.test(fan) && /Grass_Large\.glb/.test(fan), 'Unterholz-GLTF im Overlay');
  ok(/Math\.abs\(so\.x\|\|0\)<13/.test(fan), 'nahe RawShader-Büsche/Felsen ausgelassen');

  ok(/t3Flush\(fog\);if\(typeof fan3World==='function'\)fan3World\(\);G\.R\.autoClear=false;G\.R\.clearDepth\(\)/.test(fs.readFileSync(path.join(REPO, 'src/js/10-ansicht-3d.js'), 'utf8')), 'FAN3 nutzt den Tiefenpuffer der Welt');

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
  ok((await get('/assets/models/quaternius/Bush.glb')) === 200, 'Bush.glb über server.js');
  ok((await get('/assets/models/quaternius/Rock_1.glb')) === 200, 'Rock_1.glb über server.js');
  ok((await get('/assets/models/quaternius/Grass_Large.glb')) === 200, 'Grass_Large.glb über server.js');
  ok((await get('/vendor/jsm/loaders/GLTFLoader.js')) === 200, 'GLTFLoader über server.js');

  const invOut = execSync('node server.js create-invite --admin --max-uses 2', {
    cwd: path.join(REPO, 'server'),
    env: Object.assign({}, process.env, { DATA_DIR: DATA })
  }).toString();
  const code = (invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || invOut.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/) || [])[1];
  ok(!!code, 'Admin-Einladung erzeugt');
  const joined = await (await fetch('http://127.0.0.1:' + PORT + '/api/join', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name: 'Fan3Polish', label: 'test' })
  })).json();
  ok(!!(joined && joined.token), 'Join liefert Token', joined && joined.error);

  const b = await launch(9731, { w: 1280, h: 720 });
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  await b.nav(U, 1600);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com',JSON.stringify({url:'http://127.0.0.1:" + PORT + "',token:" + JSON.stringify(joined.token) + ",user:" + JSON.stringify(joined.user || { name: 'Fan3Polish' }) + ",sent:{}}));true");
  await b.nav(U, 2200);

  let swSt = null;
  for (let t = 0; t < 40; t++) {
    swSt = await b.ev(`(async function(){
      if(!navigator.serviceWorker) return {sw:false};
      try{
        var reg=await Promise.race([navigator.serviceWorker.ready, new Promise(function(_,rej){setTimeout(function(){rej(new Error('sw timeout'))},8000)})]);
        return {sw:true, active:!!(reg&&reg.active), state:reg&&reg.active&&reg.active.state, ctrl:!!navigator.serviceWorker.controller};
      }catch(e){ return {sw:false, err:String(e&&e.message||e)}; }
    })()`);
    if (swSt && swSt.sw && swSt.active) break;
    await sleep(250);
  }
  ok(!!(swSt && swSt.sw && swSt.active && swSt.state === 'activated'), 'Service Worker aktiv', swSt);

  await b.ev("S.v3d=1;S.q3d=2;true");
  for (const rt of ['wald', 'canyon']) {
    await b.ev(START(rt, 'tag', 'klar', rt === 'wald' ? 2100 : 2800));
    await b.ev("R.cd=0;R.cdDone=true;R.v=0;true");
    let ride = null;
    for (let t = 0; t < 70; t++) {
      await sleep(400);
      ride = await b.ev(`(function(){
        var cam=window.T3&&T3.U&&T3.U.uCam, VP=T3&&T3.U&&T3.U.uVP, inView=0, under=0, kinds={};
        function kindOf(m){
          if(m.userData&&m.userData.kind)return String(m.userData.kind).toLowerCase();
          var n='';
          try{m.traverse(function(o){if(o.isMesh&&!n)n=(o.name||'')+' '+((o.material&&o.material.name)||'')})}catch(e){}
          return n.toLowerCase();
        }
        if(cam&&VP&&FAN3&&FAN3.placed){
          for(var i=0;i<FAN3.placed.length;i++){
            var m=FAN3.placed[i];
            var rel=[m.position.x-cam[0], m.position.y-cam[1], m.position.z-cam[2]];
            var clip=mXV(VP,rel);
            if(clip[3]>2){
              var nx=clip[0]/clip[3], ny=clip[1]/clip[3];
              if(Math.abs(nx)<1.25&&Math.abs(ny)<1.25){
                inView++;
                var kn=kindOf(m);kinds[kn]=(kinds[kn]||0)+1;
                if(/bush|shrub|rock|grass|fern|plant/.test(kn)) under++;
              }
            }
          }
        }
        return {ok:!!(G&&G.ok), route:R&&R.route&&R.route.id, gltf:FAN3&&FAN3.st, placed:FAN3&&FAN3.placed?FAN3.placed.length:0, inView:inView, under:under, kinds:kinds, cars:R.route.sp.some(function(a){return a.some(function(o){return o.t==='car'})}), rockFlat:!!(FAN3.tpl.rock&&FAN3.tpl.rock.root.rotation.x===0), err:FAN3&&FAN3._err||0, fog:T3&&T3.U&&T3.U.uFogMax};
      })()`);
      var k0=ride.kinds||{};
      if (ride.ok && ride.gltf >= 2 && ride.placed > 0 && ride.inView > 2 && ride.under > 0 && ride.rockFlat && (rt==='wald'?(k0.grassq&&k0.fern&&k0.pine):(k0.rockq&&k0.bushqd))) break;
    }
    ok(ride && ride.ok && ride.route === rt, 'Server-Fahrt ' + rt, ride);
    ok(ride && ride.gltf >= 2 && ride.placed > 0 && ride.inView > 2 && ride.under > 0 && ride.err === 0, 'Server-Fahrt ' + rt + ' FAN3-Unterholz sichtbar', ride);
    const kk=ride.kinds||{};
    ok(!ride.cars,rt+': keine Autos am Waldrand/in der Schlucht');
    ok(ride.rockFlat,'Poly-Haven-Fels liegt flach', kk);
    if(rt==='wald')ok(kk.grassq>0&&kk.fern>0&&kk.pine>0,'wald: Bäume, Farne und Gras gleichzeitig im Bild',kk);
    else ok(kk.rockq>0&&(kk.bushqd||kk.bushsd),'canyon: Geröll und Wüstensträucher im Bild',kk);
    await b.ev('VT.endRide(false);true');
    await sleep(300);
  }

  ok(!b.errors.length, 'keine Seitenfehler', b.errors.slice(0, 4));
  b.close();
  try { srv.kill(); } catch (e) {}
  console.log('== Ende == ' + (fails ? fails + ' FAIL von ' + n : 'OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
