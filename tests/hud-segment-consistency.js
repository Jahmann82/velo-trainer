// Verifies workout HUD current/next segment labels stay consistent
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
const OUT = '/opt/cursor/artifacts/';
const PORT = 9382;
(async () => {
  const b = await launch(PORT);
  const u = 'http://localhost:8765/index.html?sim=1&auto=1';
  await b.nav(u); await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');true"); await b.nav(u); await sleep(1000);
  await b.size(1280, 720, 1, false);
  // Steady mid-Schwelle (index 1): no transition race
  await b.ev("VT.S.ftp=200;VT.S.v3d=1;VT.startRide({mode:'erg',route:'ch_gotthard',wo:'short'});R.cd=0;R.dist=1000;R.s=1000;R.v=8;if(R.wo){R.wo.i=1;R.wo.t=12;R.wo.log=[{i:0,l:'Einfahren',skipped:false}];R.wo.fb=null}if(typeof updHUD==='function')updHUD();true");
  await sleep(400);
  const mid = await b.ev("({name:document.getElementById('zbName').textContent,tgt:document.getElementById('zbTgt').textContent,cad:document.getElementById('zbCad').textContent,now:document.getElementById('zbNowV').textContent,next:document.getElementById('zbNextV').textContent,nextLine:document.getElementById('zbNext').textContent,i:R.wo.i})");
  await b.shot(OUT + 'hud-segment-mid-schwelle.png');
  // Ramp near end of Einfahren: live watt must match zbTgt (not p0→p1 span alone)
  await b.ev("R.wo.i=0;R.wo.t=Math.max(0,R.wo.def.steps[0].d-8);R.wo.fb=null;R.wo.log=[];if(typeof updHUD==='function')updHUD();true");
  await sleep(300);
  const ramp = await b.ev("({name:document.getElementById('zbName').textContent,tgt:document.getElementById('zbTgt').textContent,cad:document.getElementById('zbCad').textContent,now:document.getElementById('zbNowV').textContent,next:document.getElementById('zbNextV').textContent,nextLine:document.getElementById('zbNext').textContent,liveP:curTarget().p})");
  await b.shot(OUT + 'hud-segment-ramp-einfahren.png');
  const fails = [];
  if (mid.name !== 'Schwelle') fails.push('mid name=' + mid.name);
  if (!mid.tgt.includes('210')) fails.push('mid tgt=' + mid.tgt);
  if (!mid.now.includes('Schwelle') || !mid.now.includes('210') || !mid.now.includes('85–95')) fails.push('mid now=' + mid.now);
  if (!mid.next.includes('Erholung') || !mid.next.includes('120') || !mid.next.includes('80–90')) fails.push('mid next=' + mid.next);
  if (!mid.nextLine.startsWith('Danach:') || !mid.nextLine.includes('Erholung')) fails.push('mid nextLine=' + mid.nextLine);
  {
    const stripped = mid.nextLine.replace(/^Danach:\s*/, '');
    if (stripped !== mid.next) fails.push('mid next vs nextLine: ' + mid.next + ' || ' + mid.nextLine);
  }
  if (ramp.name !== 'Einfahren') fails.push('ramp name=' + ramp.name);
  if (!ramp.now.includes('Einfahren')) fails.push('ramp now missing name: ' + ramp.now);
  {
    const mNow = (ramp.now || '').match(/(\d+)\s*W/);
    const mTgt = (ramp.tgt || '').match(/(\d+)/);
    const wNow = mNow ? +mNow[1] : null, wTgt = mTgt ? +mTgt[1] : null;
    if (wNow == null || Math.abs(wNow - ramp.liveP) > 1) fails.push('ramp now live watt mismatch: now=' + ramp.now + ' liveP=' + ramp.liveP);
    if (wTgt == null || Math.abs(wTgt - ramp.liveP) > 1) fails.push('ramp tgt live: ' + ramp.tgt + ' vs ' + ramp.liveP);
    if (wNow != null && wTgt != null && wNow !== wTgt) fails.push('ramp now vs tgt: ' + wNow + ' vs ' + wTgt);
  }
  if (!ramp.next.includes('Schwelle') || !ramp.next.includes('210')) fails.push('ramp next=' + ramp.next);
  if (!ramp.nextLine.includes('Danach:') && !ramp.nextLine.includes('Gleich in')) fails.push('ramp nextLine prefix: ' + ramp.nextLine);
  const out = { mid, ramp, fails, errors: b.errors };
  fs.writeFileSync(OUT + 'hud-segment-consistency.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  b.close();
  process.exit(fails.length || b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
