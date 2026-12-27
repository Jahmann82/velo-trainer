/* v0.16.76: smooth yaw in curves, demo start with riders, profile seek */
const {launch, sleep} = require('./lib-cdp');
const fs = require('fs');
const ART = '/opt/cursor/artifacts';
const OUT = process.cwd();

async function wait3d(b) {
  for (let i = 0; i < 60; i++) {
    try { if ((await b.ev('typeof T3!=="undefined"&&T3&&T3.st')) === 2) break; } catch (e) {}
    await sleep(250);
  }
}
async function saveShot(b, name) {
  const p = ART + '/' + name;
  await b.shot(p);
  fs.copyFileSync(p, OUT + '/' + name);
  console.log('saved', name);
}

(async () => {
  const b = await launch(9476);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1&_=' + Date.now();
  await b.nav(u);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true");
  await b.nav(u);
  await sleep(3500);
  await wait3d(b);

  const ver = await b.ev("VERSION+'|'+ (typeof DEMO!=='undefined'?1:0)");
  console.log('version', ver);

  // --- 1) Demo start frame: riders present, no countdown ---
  await b.size(1920, 1080, 1, false);
  await b.ev("SEL.tod='tag';SEL.wx='klar';S.v3d=1;S.q3d=2;S.cam3d=0;S.bots=5;demoStart('coast');true");
  await sleep(600);
  const start = JSON.parse(await b.ev(`(function(){
    var tags=document.querySelectorAll('#hBots .nm, #hBots div');
    var pc=document.getElementById('prof');
    return JSON.stringify({
      demo:!!DEMO.on, cd:R.cd, cdDone:!!R.cdDone, dist:+R.dist.toFixed(2), v:+R.v.toFixed(2),
      bots:(R.bots||[]).map(function(x){return +x.dist.toFixed(1)}),
      seekOn:pc&&pc.classList.contains('demo-seek-on'),
      hCount:document.getElementById('hCount').style.display,
      cam:!!G.cam, chunks:Object.keys(G.chunks||{}).length
    });
  })()`));
  console.log('demoStart', JSON.stringify(start));
  await b.ev('VT.render();true'); await sleep(250);
  await b.ev('VT.render();true'); await sleep(200);
  await saveShot(b, 'v01676-demo-start-riders-desktop.png');

  await b.size(390, 844, 2, true);
  await b.ev('G.cam=null;VT.render();true'); await sleep(300);
  await saveShot(b, 'v01676-demo-start-riders-phone.png');

  // --- 2) Profile seek ---
  await b.size(1920, 1080, 1, false);
  const seek = JSON.parse(await b.ev(`(function(){
    var L=R.route.len, target=0.55;
    var ok=demoSeekFrac(target);
    return JSON.stringify({ok:ok, dist:+R.dist.toFixed(1), expect:+(target*L).toFixed(1),
      bots:(R.bots||[]).map(function(x){return +x.dist.toFixed(1)}), paused:!!R.paused});
  })()`));
  console.log('seek', JSON.stringify(seek));
  await sleep(500);
  await b.ev('VT.render();true'); await sleep(250);
  await saveShot(b, 'v01676-demo-seek-55pct-desktop.png');

  // click-based seek via profile canvas
  const clickSeek = JSON.parse(await b.ev(`(function(){
    var pc=document.getElementById('prof'), rc=pc.getBoundingClientRect();
    var x=rc.left+rc.width*0.72;
    demoSeekFromClientX(x);
    return JSON.stringify({dist:+R.dist.toFixed(1), frac:+(R.dist/R.route.len).toFixed(3)});
  })()`));
  console.log('clickSeek', JSON.stringify(clickSeek));
  await sleep(400);
  await saveShot(b, 'v01676-demo-seek-72pct-desktop.png');

  await b.ev('endRide(false);true');
  await sleep(300);

  // --- 3) Smooth yaw in Gotthard hairpins vs stepwise baseline ---
  await b.ev(`(function(){
    SEL.tod='tag';SEL.wx='klar';S.v3d=1;S.q3d=2;S.cam3d=0;S.bots=5;
    VT.startRide({mode:'free',route:'ch_gotthard'});
    R.cd=-1;R.cdDone=true;R.paused=true;R.v=8;
    R.dist=14600;R.s=14600;R.prevS=14600;
    R.bots.forEach(function(b,i){b.dist=14600+[-8,3,6,9,14][i];b.v=8});
    G.cam=null;yawSmReset176();
    var el=document.getElementById('hCount');if(el)el.style.display='none';
    return true;
  })()`);
  await sleep(800);
  await b.ev('G.cam=null;VT.render();true'); await sleep(300);

  const yawSeries = JSON.parse(await b.ev(`(function(){
    yawSmReset176();
    var raw=[], sm=[], step=0.5;
    for(var d=14600; d<=14800; d+=step){
      var sd=sdist(R.route,d);
      var y0=Math.atan2(sd.d[0],sd.d[2]);
      var yp=yawSm176('probe', y0, 0, step/8); // pretend ~8 m/s
      raw.push(+y0.toFixed(5));
      sm.push(+yp.y.toFixed(5));
    }
    function maxJump(a){var m=0;for(var i=1;i<a.length;i++){var d=a[i]-a[i-1];while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;m=Math.max(m,Math.abs(d))}return m}
    // old stepwise: floor to SEG
    var old=[];
    for(var d2=14600; d2<=14800; d2+=step){
      var s=mod(d2,R.route.len),f=s/SEG,i=Math.floor(f)%R.route.n,j=isLoop(R.route)?(i+1)%R.route.n:Math.min(R.route.n-1,i+1);
      var a=rpos(R.route,i),b=rpos(R.route,j),y=Math.atan2(b[0]-a[0],b[2]-a[2]);
      old.push(y);
    }
    return JSON.stringify({
      maxJumpOld:+maxJump(old).toFixed(5),
      maxJumpNew:+maxJump(raw).toFixed(5),
      maxJumpSm:+maxJump(sm).toFixed(5),
      smoother: maxJump(raw) < maxJump(old) * 0.85
    });
  })()`));
  console.log('yawSmooth', JSON.stringify(yawSeries));

  // motion frames through hairpin
  await b.ev('R.paused=false;R.v=8;SIM15.t=performance.now();phys163();true');
  await sleep(200);
  for (let i = 0; i < 4; i++) {
    await b.ev('R.dist+=12;R.s=mod(R.dist,R.route.len);R.bots.forEach(function(b){b.dist+=12});G.cam=null;VT.render();true');
    await sleep(180);
    await saveShot(b, 'v01676-hairpin-frame-' + i + '.png');
  }

  // rider orientation / crank invariants
  const inv = JSON.parse(await b.ev(`(function(){
    var r3=''+render3d, legs=''+drawRiderLegs11;
    return JSON.stringify({
      codeHasWAng: r3.indexOf('wAng=(o.d||0)/.336')>=0,
      codeHasPhNeg: legs.indexOf('ph=-ph')>=0,
      noExtraYaw014: r3.indexOf('+0.14')<0 && r3.indexOf('0.14')<0
    });
  })()`));
  console.log('invariants', JSON.stringify(inv));

  // landscape smoke: Gotthard 14.60 / 14.80 / 11.38 / coast
  const shots = [
    {route:'ch_gotthard', dist:14600, tag:'km14600'},
    {route:'ch_gotthard', dist:14800, tag:'km14800'},
    {route:'ch_gotthard', dist:11380, tag:'km11380'},
    {route:'coast', dist:4000, tag:'coast'},
    {route:'wald', dist:3000, tag:'wald'},
  ];
  for (const s of shots) {
    await b.ev(`(function(){
      if(R)endRide(false);
      SEL.tod='tag';SEL.wx='klar';S.v3d=1;S.q3d=2;S.cam3d=0;S.bots=5;
      VT.startRide({mode:'free',route:'${s.route}'});
      R.cd=-1;R.cdDone=true;R.paused=true;R.v=0;
      R.dist=${s.dist};R.s=${s.dist};R.prevS=${s.dist};
      R.bots.forEach(function(b,i){b.dist=${s.dist}+[-8,3,6,9,14][i];b.v=0});
      G.cam=null;G.chunks={};G.key='';
      var el=document.getElementById('hCount');if(el)el.style.display='none';
      return true;
    })()`);
    await sleep(900);
    await b.ev('G.cam=null;VT.render();true'); await sleep(350);
    await saveShot(b, 'v01676-landscape-' + s.tag + '-desktop.png');
  }

  await b.size(390, 844, 2, true);
  await b.ev(`(function(){
    if(R)endRide(false);
    VT.startRide({mode:'free',route:'ch_gotthard'});
    R.cd=-1;R.cdDone=true;R.paused=true;R.dist=14600;R.s=14600;R.prevS=14600;R.v=0;
    R.bots.forEach(function(b,i){b.dist=14600+[-8,3,6,9,14][i]});
    G.cam=null;G.chunks={};G.key='';
    var el=document.getElementById('hCount');if(el)el.style.display='none';
    return true;
  })()`);
  await sleep(900);
  await b.ev('VT.render();true'); await sleep(350);
  await saveShot(b, 'v01676-landscape-km14600-phone.png');

  await b.ev('if(R)endRide(false);true');
  b.close();
  console.log('DONE');
})().catch(e => { console.error(e); process.exit(2); });
