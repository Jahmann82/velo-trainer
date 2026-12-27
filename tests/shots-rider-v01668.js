/* v0.16.68: player yaw straight + wheel rotation direction (two moving frames) */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const ART = '/opt/cursor/artifacts';

async function wait3d(b) {
  for (let i = 0; i < 50; i++) {
    try { if ((await b.ev('typeof T3!=="undefined"&&T3&&T3.st')) === 2) break; } catch (e) {}
    await sleep(250);
  }
}

(async () => {
  const b = await launch(9434);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1&_=' + Date.now();
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u);
  await sleep(3000);
  await wait3d(b);

  // Start demo on coast, then pause for still alignment shots
  await b.ev("SEL.tod='tag';SEL.wx='klar';S.v3d=1;S.q3d=2;S.cam3d=0;demoStart('coast');true");
  await sleep(2500);
  await b.ev("pause(true);R.cd=-1;R.cdDone=true;G.cam=null;true");
  await sleep(400);

  await b.size(1920, 1080, 1, false);
  await b.ev('VT.render();true'); await sleep(200);
  await b.shot(ART + '/v01668-rider-straight-desktop.png');
  console.log('desktop still', await b.ev(`(function(){
    var me=sdist(R.route,R.dist), yaw=Math.atan2(me.d[0],me.d[2]);
    return JSON.stringify({yaw:+yaw.toFixed(4),dist:+R.dist.toFixed(1),ph:+R.ph.toFixed(3)});
  })()`));

  await b.size(390, 844, 2, true);
  await b.ev('G.cam=null;VT.render();true'); await sleep(250);
  await b.shot(ART + '/v01668-rider-straight-phone.png');
  console.log('phone still ok');

  // Motion: two frames while moving forward — check wheel angle sign vs distance
  await b.size(1920, 1080, 1, false);
  await b.ev("pause(false);R.v=DEMO.kmh/3.6;true");
  await sleep(200);
  const f1 = JSON.parse(await b.ev(`(function(){
    var d=R.dist, a=-(d||0)/.336, topTowardFwd=-Math.sin(a);
    return JSON.stringify({d:d, a:a, topFwd:topTowardFwd, ph:R.ph});
  })()`));
  await b.shot(ART + '/v01668-wheel-motion-t0.png');
  await sleep(450);
  const f2 = JSON.parse(await b.ev(`(function(){
    var d=R.dist, a=-(d||0)/.336, topTowardFwd=-Math.sin(a);
    return JSON.stringify({d:d, a:a, topFwd:topTowardFwd, ph:R.ph});
  })()`));
  await b.shot(ART + '/v01668-wheel-motion-t1.png');
  const dd = f2.d - f1.d;
  const da = f2.a - f1.a;
  console.log('motion', JSON.stringify({f1, f2, dd, da, wheelAdvancesWithDist: dd > 0.5 && da < 0, note: 'a decreases as d increases; topFwd=-sin(a)>0 means forward'}));

  const wrong = JSON.parse(await b.ev(`(function(){
    var d=R.dist, aWrong=+(d||0)/.336, topTowardFwdWrong=-Math.sin(aWrong);
    return JSON.stringify({aWrong:aWrong, topFwdWrong:topTowardFwdWrong, wouldBeBackward: topTowardFwdWrong<0 && d>1});
  })()`));
  console.log('old sign check', JSON.stringify(wrong));

  await b.ev('endRide(false);true');
  b.close();
})().catch(e => { console.error(e); process.exit(2); });
