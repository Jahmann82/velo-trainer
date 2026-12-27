/* Landscape comparison shots for v0.16.75 — wait for instancing + spr11k + chunks */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const OUT = process.env.SHOT_OUT || '/opt/cursor/artifacts';
const PREFIX = process.env.SHOT_PREFIX || 'v01675';
const MODES = (process.env.SHOT_MODES || 'desktop,phone').split(',');
const points = [
  {route: 'ch_gotthard', dist: 14600, tag: 'km14600'},
  {route: 'ch_gotthard', dist: 14800, tag: 'km14800'},
  {route: 'ch_gotthard', dist: 15100, tag: 'km15100'},
  {route: 'ch_gotthard', dist: 11380, tag: 'km11380'},
  {route: 'coast', dist: 8000, tag: 'coast'},
  {route: 'wald', dist: 5000, tag: 'forest'},
];
async function waitReady(b) {
  for (let i = 0; i < 80; i++) {
    try {
      const st = await b.ev('typeof T3!=="undefined"&&T3?T3.st:-1');
      if (st === 2) break;
    } catch (e) {}
    await sleep(250);
  }
}
async function prep(b, route, dist) {
  await b.ev(`(function(){
    SEL.tod='tag';SEL.wx='klar';S.autoPause=0;S.v3d=1;S.q3d=2;S.cam3d=0;sim.on=false;VT.S.bots=6;VT.setTS(0);
    VT.startRide({mode:'free',route:'${route}'});
    R.cd=-1;R.cdDone=true;R.t=0;R.dist=${dist};R.s=${dist};R.prevS=${dist};R.v=0;R.paused=true;
    R.elevGain=0;R.lastElev=elevAt(R.route,R.s);
    var po=document.getElementById('pause');if(po){po.classList.remove('show');po.style.display='none'}
    var cd=document.getElementById('hCount');if(cd){cd.style.display='none';cd.textContent=''}
    if(R.bots)R.bots.forEach(function(b,i){b.dist=${dist}+[-8,3,6,9,14,18][i];b.v=0});
    G.cam=null;G.chunks={};G.ring=null;G.key='';G.skirt165=null;G.leftFill165=null;if(T3&&T3.mats)T3.mats.ring=null;updHUD();
    return true;
  })()`);
  for (let i = 0; i < 40; i++) {
    await b.ev('R.cd=-1;VT.render();true');
    const st = await b.ev(`(function(){
      return {
        ver:typeof VERSION!=='undefined'?VERSION:null,
        t3:typeof T3!=='undefined'&&T3?T3.st:-1,
        i11:!!(G&&G.i11),
        spr:G&&G.spr11k,
        chunks:G&&G.chunks?Object.keys(G.chunks).length:0,
        crest:G&&G.crestGate?G.crestGate:null
      };
    })()`);
    if (st.t3 === 2 && st.i11 && st.spr === '1' && st.chunks > 0) {
      await sleep(250);
      await b.ev('VT.render();true');
      await sleep(150);
      return st;
    }
    await sleep(200);
  }
  return await b.ev(`({ver:VERSION,t3:T3&&T3.st,i11:!!G.i11,spr:G.spr11k,chunks:Object.keys(G.chunks||{}).length,crest:G.crestGate||null})`);
}
(async () => {
  fs.mkdirSync(OUT, {recursive: true});
  const b = await launch(9445);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1&_=' + Date.now();
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u);
  await sleep(2500);
  await waitReady(b);
  const ver = await b.ev('VERSION');
  console.log('VERSION', ver, 'T3.st', await b.ev('T3.st'));
  for (const mode of MODES) {
    if (mode === 'desktop') await b.size(1920, 1080, 1, false);
    else await b.size(390, 844, 2, true);
    for (const p of points) {
      const st = await prep(b, p.route, p.dist);
      const name = `${PREFIX}-${mode}-${p.tag}.png`;
      const path = OUT + '/' + name;
      await b.shot(path);
      console.log('saved', name, JSON.stringify(st));
    }
  }
  b.close();
})().catch(e => { console.error(e); process.exit(2); });
