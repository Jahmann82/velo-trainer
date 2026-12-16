// v0.14.2: Hochformat-Screenshot 412×891 (Galaxy S25 Edge), Simulator + Sweet-Spot-Workout
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9392); await b.size(412, 891, 2, true); await b.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
  await b.nav('http://localhost:8765/index.html'+(process.env.D3?'?v3d=1':'')); await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html'+(process.env.D3?'?v3d=1':''));
  await b.ev("S.roll=0;sim.on=true;if(location.search.indexOf('v3d=1')>=0)S.v3d=1;sim.auto=false;sim.power=52;sim.cad=58;VT.startRide({mode:'erg',route:'thunersee',wo:'ss'});R.cd=0;true");
  await sleep(1500);
  await b.ev("R.wo.t=370;R.t=62;true"); await sleep(9000);
  console.log(await b.ev("JSON.stringify({wo:R.wo&&R.wo.def.name,cue:document.getElementById('hCue').textContent,gl:!!window.G&&!!G.gl, port:portraitPhone()})"));
  const box = await b.ev("JSON.stringify(['hWo','hCue','hBots','touchbar','prof'].concat([]).map(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();return [id,Math.round(r.top),Math.round(r.bottom),getComputedStyle(e).display]}).concat([['topbar',...(()=>{const r=document.querySelector('#ride .topbar').getBoundingClientRect();return [Math.round(r.top),Math.round(r.bottom)]})()]]))");
  console.log(box);
  await b.shot('/workspace/velo-trainer/tests/shots/v142-portrait-412x891.png');
  await b.ev("document.getElementById('hBots').click();true"); await sleep(500);
  await b.shot('/workspace/velo-trainer/tests/shots/v142-portrait-412x891-fahrer-offen.png');
  console.log('errors', b.errors);
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
