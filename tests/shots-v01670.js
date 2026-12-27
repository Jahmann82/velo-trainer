/* Landscape comparison shots for v0.16.70 iteration */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const OUT = process.cwd();
const ART = '/opt/cursor/artifacts';
const PREFIX = process.env.SHOT_PREFIX || 'v01670';
const points = [
  {route: 'ch_gotthard', dist: 14600, tag: 'km14600'},
  {route: 'ch_gotthard', dist: 14700, tag: 'km14700'},
  {route: 'ch_gotthard', dist: 14800, tag: 'km14800'},
  {route: 'ch_gotthard', dist: 15100, tag: 'km15100'},
  {route: 'ch_gotthard', dist: 11380, tag: 'km11380'},
  {route: 'coast', dist: 8000, tag: 'coast'},
  {route: 'wald', dist: 5000, tag: 'forest'},
];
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
  await sleep(900);
  await b.ev('R.cd=-1;G.cam=null;VT.render();true');
  await sleep(350);
  await b.ev('VT.render();true');
  await sleep(200);
}
(async () => {
  const b = await launch(9440);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1&_=' + Date.now();
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u);
  await sleep(3500);
  for (let i = 0; i < 50; i++) {
    try { if ((await b.ev('typeof T3!=="undefined"&&T3&&T3.st')) === 2) break; } catch (e) {}
    await sleep(250);
  }
  for (const mode of ['desktop', 'phone']) {
    if (mode === 'desktop') await b.size(1920, 1080, 1, false);
    else await b.size(390, 844, 2, true);
    for (const p of points) {
      await prep(b, p.route, p.dist);
      const name = `${PREFIX}-${mode}-${p.tag}.png`;
      const path = ART + '/' + name;
      await b.shot(path);
      fs.copyFileSync(path, OUT + '/' + name);
      console.log('saved', name);
    }
  }
  b.close();
})().catch(e => { console.error(e); process.exit(2); });
