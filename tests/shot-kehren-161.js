// Comparable frozen Gotthard / coast / forest shots (desktop + phone) + workout HUD
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
const OUT = '/opt/cursor/artifacts/';
const PORT = 9371;

function pin(route, pos) {
  return (
    "SEL.tod='tag';SEL.wx='klar';S.autoPause=0;S.v3d=1;S.q3d=2;S.cam3d=0;" +
    "if(typeof sim!=='undefined'){sim.on=false;sim.power=0;sim.cad=0;sim.auto=false}" +
    "VT.S.bots=6;VT.setTS(0);" +
    "VT.startRide({mode:'free',route:'" + route + "'});" +
    "R.cd=0;R.cdDone=true;R.t=0;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";" +
    "R.v=0;R.paused=true;R.autoPaused=false;R.idleSec=0;R.elevGain=0;" +
    "R.lastElev=(typeof elevAt==='function'?elevAt(R.route,R.s):R.lastElev);" +
    "var po=document.getElementById('pause');if(po){po.classList.remove('show');po.style.display='none'}" +
    "var ap=document.getElementById('hNext');if(ap)ap.textContent='';" +
    "var cd=document.getElementById('hCount');if(cd){cd.style.display='none';cd.textContent=''}" +
    "R.cd=-1;R.cdDone=true;" +
    "if(R.bots)R.bots.forEach(function(b,i){b.dist=" + pos + "+[-8,3,6,9,14,18][i];b.v=0});" +
    "G.cam=null;G.chunks={};G.ring=null;G.key='';G.i11r=null;" +
    "if(typeof T3!=='undefined'&&T3.mats)T3.mats.ring=null;" +
    "if(typeof updHUD==='function')updHUD();true"
  );
}

function freeze(pos) {
  return (
    "VT.setTS(0);R.paused=true;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";" +
    "R.v=0;R.t=0;R.elevGain=0;" +
    "R.lastElev=(typeof elevAt==='function'?elevAt(R.route,R.s):R.lastElev);" +
    "if(typeof sim!=='undefined'){sim.power=0;sim.cad=0}" +
    "if(R.bots)R.bots.forEach(function(b,i){b.dist=" + pos + "+[-8,3,6,9,14,18][i];b.v=0});" +
    "var po=document.getElementById('pause');if(po){po.classList.remove('show');po.style.display='none'}" +
    "var cd=document.getElementById('hCount');if(cd){cd.style.display='none';cd.textContent=''}" +
    "R.cd=-1;R.cdDone=true;G.cam=null;VT.render();if(typeof updHUD==='function')updHUD();true"
  );
}

(async () => {
  const b = await launch(PORT);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1';
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u + '&_=' + Date.now());
  await sleep(1400);
  await b.ev("VT.S.v3d=1;VT.S.q3d=2;VT.S.cam3d=0;true");

  const gotthard = [
    [14500, '14500'], [14600, '14600'], [14700, '14700'], [14800, '14800'],
    [15000, '15000'], [15100, '15100'], [11380, '11380']
  ];
  const extras = [
    ['coast', 3000, 'coast'],
    ['wald', 2400, 'forest']
  ];

  async function shoot(route, pos, path) {
    await b.ev(pin(route, pos)); await sleep(1200);
    await b.ev(freeze(pos)); await sleep(350);
    await b.ev(freeze(pos)); await sleep(200);
    const meta = await b.ev("({d:Math.round(R.dist),t:Math.round(R.t),v:+R.v.toFixed(2),paused:!!R.paused})");
    await b.shot(path);
    await b.ev('VT.setTS(1);VT.endRide(false);true'); await sleep(200);
    return meta;
  }

  const metas = {};

  await b.size(1920, 1080, 1, false);
  for (const [pos, tag] of gotthard) {
    metas['desktop-km' + tag] = await shoot('ch_gotthard', pos, OUT + 'after-desktop-km' + tag + '.png');
  }
  for (const [route, pos, tag] of extras) {
    metas['desktop-' + tag] = await shoot(route, pos, OUT + 'after-desktop-' + tag + '.png');
  }

  await b.size(390, 844, 2, true);
  for (const [pos, tag] of gotthard) {
    metas['phone-km' + tag] = await shoot('ch_gotthard', pos, OUT + 'after-phone-km' + tag + '.png');
  }
  for (const [route, pos, tag] of extras) {
    metas['phone-' + tag] = await shoot(route, pos, OUT + 'after-phone-' + tag + '.png');
  }

  await b.size(1280, 720, 1, false);
  await b.ev(
    "VT.setTS(1);VT.S.ftp=200;VT.S.v3d=1;VT.startRide({mode:'erg',route:'ch_gotthard',wo:'short'});" +
    "R.cd=0;R.dist=1000;R.s=1000;R.v=8;R.paused=false;" +
    "if(R.wo){R.wo.i=1;R.wo.t=12;R.wo.log=[{i:0,l:'Einfahren',skipped:false}];R.wo.fb=null}" +
    "if(typeof updHUD==='function')updHUD();true"
  );
  await sleep(800);
  const hud = await b.ev(
    "({name:document.getElementById('zbName')&&document.getElementById('zbName').textContent," +
    "tgt:document.getElementById('zbTgt')&&document.getElementById('zbTgt').textContent," +
    "cad:document.getElementById('zbCad')&&document.getElementById('zbCad').textContent," +
    "now:document.getElementById('zbNowV')&&document.getElementById('zbNowV').textContent," +
    "next:document.getElementById('zbNextV')&&document.getElementById('zbNextV').textContent," +
    "nextLine:document.getElementById('zbNext')&&document.getElementById('zbNext').textContent," +
    "i:R.wo&&R.wo.i,v3d:VT.S.v3d,ok:VT.G.ok," +
    "noSwitch:!document.querySelector('[data-tc=v3d]')," +
    "failFn:typeof _renderFail==='function',hasSPR:typeof SPR!=='undefined'})"
  );
  await b.shot(OUT + 'after-workout-segment-hud.png');
  fs.writeFileSync(OUT + 'kehren-shot-meta.json', JSON.stringify({ hud, metas, errors: b.errors }, null, 2));
  console.log(JSON.stringify({ hud, metas, errors: b.errors }, null, 2));
  b.close();
  process.exit(b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
