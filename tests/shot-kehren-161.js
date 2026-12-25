// Gotthard-Kehren Screenshots vor/nach Vergleich (Desktop + Phone)
const { launch, sleep, START } = require('./lib-cdp');
const fs = require('fs');
const OUT = '/opt/cursor/artifacts/';
const PORT = 9371;
(async () => {
  const b = await launch(PORT);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1';
  await b.nav(u); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true"); await b.nav(u); await sleep(1200);
  await b.ev("VT.S.v3d=1;VT.S.q3d=2;VT.S.cam3d=0;true");
  const pts = [
    [14500, '14500'], [14600, '14600'], [14700, '14700'], [14800, '14800'], [15100, '15100'], [11380, '11380']
  ];
  // Desktop
  await b.size(1920, 1080, 1, false);
  const pin = (pos) => "SEL.tod='tag';SEL.wx='klar';S.autoPause=0;if(typeof sim!=='undefined'){sim.on=false;sim.power=0;sim.cad=0}VT.S.bots=6;VT.setTS(1);VT.startRide({mode:'free',route:'ch_gotthard'});R.cd=0;R.dist="+pos+";R.s="+pos+";R.prevS="+pos+";R.v=0;R.paused=false;R.autoPaused=false;R.idleSec=0;var po=document.getElementById('pause');if(po)po.classList.remove('show');var ap=document.getElementById('hNext');if(ap)ap.textContent='';R.bots.forEach((b,i)=>{b.dist="+pos+"+[-8,3,6,9,14,18][i];b.v=0});G.cam=null;G.chunks={};G.ring=null;G.key='';G.i11r=null;if(typeof T3!=='undefined'&&T3.mats)T3.mats.ring=null;true";
  await b.nav(u + '&_=' + Date.now()); await sleep(1500);
  await b.ev("VT.S.v3d=1;VT.S.q3d=2;VT.S.cam3d=0;true");
  for (const [pos, tag] of pts) {
    await b.ev(pin(pos)); await sleep(1600);
    await b.ev("R.dist="+pos+";R.s="+pos+";R.v=0;if(typeof sim!=='undefined'){sim.power=0}VT.render();true"); await sleep(500);
    await b.shot(OUT + 'after-desktop-km' + tag + '.png');
    await b.ev('VT.endRide(false);true'); await sleep(250);
  }
  // Phone portrait
  await b.size(390, 844, 2, true);
  for (const [pos, tag] of [[14600, '14600'], [15100, '15100'], [14500, '14500']]) {
    await b.ev(pin(pos)); await sleep(1600);
    await b.ev("R.dist="+pos+";R.s="+pos+";R.v=0;if(typeof sim!=='undefined'){sim.power=0}VT.render();true"); await sleep(500);
    await b.shot(OUT + 'after-phone-km' + tag + '.png');
    await b.ev('VT.endRide(false);true'); await sleep(250);
  }
  // Workout HUD segment targets
  await b.size(1280, 720, 1, false);
  await b.ev("VT.S.ftp=200;VT.startRide({mode:'erg',route:'ch_gotthard',wo:'short'});R.cd=0;R.dist=1000;R.s=1000;R.v=8;if(R.wo){R.wo.i=0;R.wo.t=Math.max(0,(R.wo.def.steps[0].d||60)-12)}true");
  await sleep(2000);
  const hud = await b.ev("({tgt:document.getElementById('zbTgt')&&document.getElementById('zbTgt').textContent,cad:document.getElementById('zbCad')&&document.getElementById('zbCad').textContent,now:document.getElementById('zbNowV')&&document.getElementById('zbNowV').textContent,next:document.getElementById('zbNextV')&&document.getElementById('zbNextV').textContent,nextLine:document.getElementById('zbNext')&&document.getElementById('zbNext').textContent,v3d:VT.S.v3d,ok:VT.G.ok,noSwitch:!document.querySelector('[data-tc=v3d]')})");
  await b.shot(OUT + 'after-workout-segment-hud.png');
  fs.writeFileSync(OUT + 'kehren-shot-meta.json', JSON.stringify({ hud, errors: b.errors }, null, 2));
  console.log(JSON.stringify({ hud, errors: b.errors }, null, 2));
  b.close(); process.exit(b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
