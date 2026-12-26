/* Camera + demo picker shots for v0.16.67 */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const OUT = process.cwd();
const ART = '/opt/cursor/artifacts';
async function wait3d(b) {
  for (let i = 0; i < 50; i++) {
    try { if ((await b.ev('typeof T3!=="undefined"&&T3&&T3.st')) === 2) break; } catch (e) {}
    await sleep(250);
  }
}
async function prep(b, route, dist, cam3d) {
  await b.ev(`(function(){
    SEL.tod='tag';SEL.wx='klar';S.autoPause=0;S.v3d=1;S.q3d=2;S.cam3d=${cam3d || 0};sim.on=false;VT.S.bots=6;VT.setTS(0);
    VT.startRide({mode:'free',route:'${route}'});
    R.cd=-1;R.cdDone=true;R.t=0;R.dist=${dist};R.s=${dist};R.prevS=${dist};R.v=0;R.paused=true;
    R.elevGain=0;R.lastElev=elevAt(R.route,R.s);
    var po=document.getElementById('pause');if(po){po.classList.remove('show');po.style.display='none'}
    var cd=document.getElementById('hCount');if(cd){cd.style.display='none';cd.textContent=''}
    if(R.bots)R.bots.forEach(function(b,i){b.dist=${dist}+[-8,3,6,9,14,18][i];b.v=0});
    G.cam=null;G.chunks={};G.ring=null;G.key='';updHUD();
    return true;
  })()`);
  await sleep(900);
  await b.ev('R.cd=-1;G.cam=null;VT.render();true');
  await sleep(350);
  await b.ev('VT.render();true');
  await sleep(200);
}
async function saveShot(b, name) {
  await b.shot(OUT + '/' + name);
  fs.copyFileSync(OUT + '/' + name, ART + '/' + name);
  console.log('saved', name);
}
(async () => {
  const b = await launch(9431);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1&_=' + Date.now();
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u);
  await sleep(3500);
  await wait3d(b);

  // Demo picker – phone then desktop
  await b.size(390, 844, 2, true);
  await b.ev("show('home');true");
  await sleep(400);
  await b.ev("document.getElementById('demoBtn').click();true");
  await sleep(500);
  const pickPhone = await b.ev(`(function(){
    var el=document.getElementById('demoPick');
    var n=document.querySelectorAll('#demoPickList [data-demo-route]').length;
    var names=[].map.call(document.querySelectorAll('#demoPickList [data-demo-route]'),function(x){return x.getAttribute('data-demo-route')});
    return JSON.stringify({open:el&&el.classList.contains('open'),n:n,names:names});
  })()`);
  console.log('demoPick phone', pickPhone);
  await saveShot(b, 'v01667-demo-picker-phone.png');
  await b.ev("document.getElementById('demoPickClose').click();true");
  await sleep(200);

  await b.size(1920, 1080, 1, false);
  await b.ev("show('home');true");
  await sleep(300);
  await b.ev("document.getElementById('demoBtn').click();true");
  await sleep(400);
  await saveShot(b, 'v01667-demo-picker-desktop.png');
  await b.ev("document.getElementById('demoPickClose').click();true");
  await sleep(200);

  // Straight rear camera shots
  const shots = [
    {mode:'desktop', w:1920, h:1080, dpr:1, mob:false, route:'coast', dist:8000, cam:0, tag:'coast'},
    {mode:'desktop', w:1920, h:1080, dpr:1, mob:false, route:'ch_gotthard', dist:15100, cam:0, tag:'km15100'},
    {mode:'desktop', w:1920, h:1080, dpr:1, mob:false, route:'ch_gotthard', dist:15100, cam:1, tag:'km15100-high'},
    {mode:'phone', w:390, h:844, dpr:2, mob:true, route:'coast', dist:8000, cam:0, tag:'coast'},
    {mode:'phone', w:390, h:844, dpr:2, mob:true, route:'ch_gotthard', dist:15100, cam:0, tag:'km15100'},
    {mode:'phone', w:390, h:844, dpr:2, mob:true, route:'ch_gotthard', dist:14600, cam:0, tag:'km14600'},
  ];
  for (const s of shots) {
    await b.size(s.w, s.h, s.dpr, s.mob);
    await prep(b, s.route, s.dist, s.cam);
    const meta = await b.ev(`(function(){
      var me=sdist(R.route,R.dist),cam=G.cam,ln=.35;
      var sideDot=(cam[0]-(me.p[0]+me.r[0]*ln))*me.r[0]+(cam[2]-(me.p[2]+me.r[2]*ln))*me.r[2];
      var behind=-(cam[0]-me.p[0])*me.d[0]-(cam[2]-me.p[2])*me.d[2];
      return JSON.stringify({side:+sideDot.toFixed(3),behind:+behind.toFixed(2),cam3d:S.cam3d,phone:portraitPhone()});
    })()`);
    console.log(s.mode, s.tag, meta);
    await saveShot(b, `v01667-cam-${s.mode}-${s.tag}.png`);
    await b.ev('endRide(false);true');
    await sleep(300);
  }
  b.close();
})().catch(e => { console.error(e); process.exit(2); });
