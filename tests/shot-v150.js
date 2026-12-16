const { launch, sleep } = require('./lib-cdp');
(async () => {
  const tag=process.env.TAG||'v150';
  const b = await launch(9398); await b.size(412, 891, 3, true);
  await b.nav('http://localhost:8765/index.html'); await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html');
  for (const [name,d3,rt] of [['3d',1,'alp'],['3d-see',1,'thunersee'],['2d',0,'alp']]) {
    await b.ev(`S.roll=0;S.q3d=2;sim.on=true;S.v3d=${d3};sim.auto=false;sim.power=200;sim.cad=85;VT.startRide({mode:'free',route:'${rt}'});R.cd=0;SEL.tod='tag';SEL.wx='klar';resolveEnv();true`);
    await sleep(7000);
    await b.shot(`/workspace/velo-trainer/tests/shots/${tag}-${name}-412x891.png`);
    console.log(name, await b.ev("JSON.stringify({fps:G.fps,lvl:G.lvl,scale:G.scale,fail:G.fail})"));
    await b.ev("try{endRide(false)}catch(e){};true"); await sleep(500);
  }
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
