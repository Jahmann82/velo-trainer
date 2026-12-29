// v0.16.128: FAN3 über den echten Community-Server – Modelle 200, SW aktiv, GLTF in der Fahrt
const { launch, sleep, START } = require('./lib-cdp');
const { spawn, execSync } = require('child_process');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8828;
const DATA = '/tmp/vt-v16128-fan3-' + Date.now();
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

function walk(dir, out) {
  for (const name of fs.readdirSync(dir)) {
    const p = path.join(dir, name);
    const st = fs.statSync(p);
    if (st.isDirectory()) walk(p, out);
    else if (/\.(glb|gltf|bin|jpg|jpeg|png|webp)$/i.test(name)) out.push('/' + path.relative(REPO, p).split(path.sep).join('/'));
  }
  return out;
}

(async () => {
  const fan = fs.readFileSync(path.join(REPO, 'src/js/32-gfx-fantasie.js'), 'utf8');
  ok(/FAN3_ENABLE=1/.test(fan), 'FAN3_ENABLE=1');
  ok(/PineTree_1\.glb/.test(fan) && /rock_face_01/.test(fan), 'Wald-Kiefern und Canyon-Felswände im Overlay');

  const models = walk(path.join(REPO, 'assets/models'), []);
  ok(models.length >= 20, 'Modell-Dateien vorhanden', models.length);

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

  const missing = [];
  for (const p of models) {
    const st = await get(p);
    if (st !== 200) missing.push({ p, st });
  }
  ok(missing.length === 0, 'alle Modell-Dateien HTTP 200', missing.slice(0, 8));
  ok((await get('/vendor/jsm/loaders/GLTFLoader.js')) === 200, 'GLTFLoader über server.js');
  ok((await get('/assets/models/quaternius/PineTree_1.glb')) === 200, 'PineTree_1.glb über server.js');
  ok((await get('/assets/models/quaternius/PineTree_3.glb')) === 200, 'PineTree_3.glb über server.js');

  const invOut = execSync('node server.js create-invite --admin --max-uses 2', {
    cwd: path.join(REPO, 'server'),
    env: Object.assign({}, process.env, { DATA_DIR: DATA })
  }).toString();
  const code = (invOut.match(/Einladung:\s*([A-Z2-9]{8})/) || invOut.match(/ADMIN-Einladung:\s*([A-Z2-9]{8})/) || [])[1];
  ok(!!code, 'Admin-Einladung erzeugt', invOut.slice(0, 180));
  const joined = await (await fetch('http://127.0.0.1:' + PORT + '/api/join', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ code, name: 'Fan3Srv', label: 'test' })
  })).json();
  ok(!!(joined && joined.token), 'Join liefert Token', joined && joined.error);

  const b = await launch(9728, { w: 1280, h: 720 });
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  await b.nav(U, 1600);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));localStorage.setItem('vt.com',JSON.stringify({url:'http://127.0.0.1:" + PORT + "',token:" + JSON.stringify(joined.token) + ",user:" + JSON.stringify(joined.user || { name: 'Fan3Srv' }) + ",sent:{}}));true");
  await b.nav(U, 2200);

  let sw = null;
  for (let t = 0; t < 40; t++) {
    sw = await b.ev(`(async function(){
      if(!navigator.serviceWorker) return {sw:false};
      try{
        var reg=await Promise.race([navigator.serviceWorker.ready, new Promise(function(_,rej){setTimeout(function(){rej(new Error('sw timeout'))},8000)})]);
        return {sw:true, active:!!(reg&&reg.active), state:reg&&reg.active&&reg.active.state, ctrl:!!navigator.serviceWorker.controller, script:reg&&reg.active&&reg.active.scriptURL};
      }catch(e){ return {sw:false, err:String(e&&e.message||e)}; }
    })()`);
    if (sw && sw.sw && sw.active) break;
    await sleep(250);
  }
  ok(!!(sw && sw.sw && sw.active && sw.state === 'activated'), 'Service Worker aktiv', sw);

  await b.ev("S.v3d=1;S.q3d=2;true");
  for (const rt of ['wald', 'canyon']) {
    await b.ev(START(rt, 'tag', 'klar', rt === 'wald' ? 2100 : 2800));
    await b.ev("R.cd=0;R.cdDone=true;R.v=0;true");
    let ride = null;
    for (let t = 0; t < 70; t++) {
      await sleep(400);
      ride = await b.ev(`(function(){
        var cam=window.T3&&T3.U&&T3.U.uCam, VP=T3&&T3.U&&T3.U.uVP, inView=0;
        if(cam&&VP&&FAN3&&FAN3.placed){
          for(var i=0;i<FAN3.placed.length;i++){
            var m=FAN3.placed[i];
            var rel=[m.position.x-cam[0], m.position.y-cam[1], m.position.z-cam[2]];
            var clip=mXV(VP,rel);
            if(clip[3]>2){var nx=clip[0]/clip[3], ny=clip[1]/clip[3]; if(Math.abs(nx)<1.25&&Math.abs(ny)<1.25) inView++;}
          }
        }
        return {ok:!!(G&&G.ok), route:R&&R.route&&R.route.id, gltf:FAN3&&FAN3.st, placed:FAN3&&FAN3.placed?FAN3.placed.length:0, inView:inView, err:FAN3&&FAN3._err||0, gate:!!document.querySelector('#comGate')&&document.querySelector('#comGate').style.display!=='none'};
      })()`);
      if (ride.ok && ride.gltf >= 2 && ride.placed > 0 && ride.inView > 2) break;
    }
    ok(ride && ride.ok && ride.route === rt && !ride.gate, 'Server-Fahrt ' + rt + ' ohne Community-Gate', ride);
    ok(ride && ride.gltf >= 2 && ride.placed > 0 && ride.inView > 2 && ride.err === 0, 'Server-Fahrt ' + rt + ' FAN3 sichtbar', ride);
    await b.ev('VT.endRide(false);true');
    await sleep(300);
  }

  ok(!b.errors.length, 'keine Seitenfehler', b.errors.slice(0, 4));
  b.close();
  try { srv.kill(); } catch (e) {}
  console.log('== Ende == ' + (fails ? fails + ' FAIL von ' + n : 'OK ' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
