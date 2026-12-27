/* Paused comparison shots for v0.16.66 */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const OUT = process.cwd();
const ART = '/opt/cursor/artifacts';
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
  const rid = await b.ev(`(function(){
    SEL.tod='tag';SEL.wx='klar';S.autoPause=0;S.v3d=1;S.q3d=2;S.cam3d=0;sim.on=false;VT.S.bots=6;VT.setTS(0);
    VT.startRide({mode:'free',route:'${route}'});
    R.cd=-1;R.cdDone=true;R.t=0;R.dist=${dist};R.s=${dist};R.prevS=${dist};R.v=0;R.paused=true;
    R.elevGain=0;R.lastElev=elevAt(R.route,R.s);
    var po=document.getElementById('pause');if(po){po.classList.remove('show');po.style.display='none'}
    var cd=document.getElementById('hCount');if(cd){cd.style.display='none';cd.textContent=''}
    if(R.bots)R.bots.forEach(function(b,i){b.dist=${dist}+[-8,3,6,9,14,18][i];b.v=0});
    G.cam=null;G.chunks={};G.ring=null;G.key='';G.skirt165=null;G.leftFill165=null;updHUD();
    return (R.route&&(R.route.id||R.route.name))||'?';
  })()`);
  await sleep(900);
  await b.ev('R.cd=-1;G.cam=null;VT.render();true');
  await sleep(350);
  await b.ev('VT.render();true');
  await sleep(200);
  return rid;
}
(async () => {
  const b = await launch(9430);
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
      const rid = await prep(b, p.route, p.dist);
      const name = `after-${mode}-${p.tag}.png`;
      await b.shot(OUT + '/' + name);
      fs.copyFileSync(OUT + '/' + name, ART + `/v01666-${mode}-${p.tag}.png`);
      console.log('saved', name, 'route', rid);
    }
  }
  await b.size(390, 844, 2, true);
  await prep(b, 'ch_gotthard', 15100);
  const ndc = await b.ev(`(function(){
    var cam=G.cam,me=sdist(R.route,R.dist),ln=.35;
    var md=me.d,mdl=Math.hypot(md[0],md[2])||1,fx=md[0]/mdl,fz=md[2]/mdl;
    var rx=me.p[0]+me.r[0]*ln,rz=me.p[2]+me.r[2]*ln;
    var pos=[rx-cam[0],me.p[1]-cam[1]+1.0,rz-cam[2]];
    var tgt=[rx+fx*4.5+me.r[0]*0.12,me.p[1]+1.12,rz+fz*4.5+me.r[2]*0.12];
    var V=mLook([0,0,0],[tgt[0]-cam[0],tgt[1]-cam[1],tgt[2]-cam[2]],[0,1,0]);
    var VP=mMul(mPersp(1.14,innerWidth/innerHeight,.7,3200),V);
    var cp=mXV(VP,pos); return {x:+(cp[0]/cp[3]).toFixed(3),y:+(cp[1]/cp[3]).toFixed(3)};
  })()`);
  console.log('phone15100 rider ndc', JSON.stringify(ndc));
  b.close();
})().catch(e => { console.error(e); process.exit(2); });
