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
  await b.ev("VT.setTS(0);VT.S.ftp=200;VT.S.v3d=1;VT.startRide({mode:'erg',route:'ch_gotthard',wo:'short'});R.cd=0;R.dist=1000;R.s=1000;R.v=8;if(R.wo){R.wo.i=1;R.wo.t=12;R.wo.log=[{i:0,l:'Einfahren',skipped:false}];R.wo.fb=null}if(typeof updHUD==='function')updHUD();true");
  await sleep(400);
  const mid = await b.ev("({name:document.getElementById('zbName').textContent,tgt:document.getElementById('zbTgt').textContent,cad:document.getElementById('zbCad').textContent,nowL1:(document.querySelector('#zbNowV .zb-l1')||{}).textContent||'',nowL2:(document.querySelector('#zbNowV .zb-l2')||{}).textContent||'',nextL1:(document.querySelector('#zbNextV .zb-l1')||{}).textContent||'',nextL2:(document.querySelector('#zbNextV .zb-l2')||{}).textContent||'',nextLine:document.getElementById('zbNext').textContent,i:R.wo.i})");
  await b.shot(OUT + 'hud-segment-mid-schwelle.png');
  await b.ev("VT.setTS(0);R.wo.i=0;R.wo.t=Math.max(0,R.wo.def.steps[0].d-8);R.wo.fb=null;R.wo.log=[];if(typeof updHUD==='function')updHUD();true");
  await sleep(300);
  const ramp = await b.ev("({name:document.getElementById('zbName').textContent,tgt:document.getElementById('zbTgt').textContent,nowL1:(document.querySelector('#zbNowV .zb-l1')||{}).textContent||'',nowL2:(document.querySelector('#zbNowV .zb-l2')||{}).textContent||'',nextL1:(document.querySelector('#zbNextV .zb-l1')||{}).textContent||'',nextL2:(document.querySelector('#zbNextV .zb-l2')||{}).textContent||'',nextLine:document.getElementById('zbNext').textContent,liveP:curTarget().p})");
  await b.shot(OUT + 'hud-segment-ramp-einfahren.png');
  const fails = [];
  if (mid.name !== 'Schwelle') fails.push('mid name=' + mid.name);
  if (!mid.tgt.includes('210')) fails.push('mid tgt=' + mid.tgt);
  if (!mid.nowL1.includes('Schwelle')) fails.push('mid nowL1=' + mid.nowL1);
  if (!mid.nowL2.includes('210') || !mid.nowL2.includes('85–95') || /U\/min/.test(mid.nowL2)) fails.push('mid nowL2=' + mid.nowL2);
  if (!mid.nextL1.includes('Erholung')) fails.push('mid nextL1=' + mid.nextL1);
  if (!mid.nextL2.includes('120') || !mid.nextL2.includes('80–90') || mid.nextL2.includes('…') || /U\/min/.test(mid.nextL2)) fails.push('mid nextL2=' + mid.nextL2);
  if ((mid.nextLine || '').trim() !== '') fails.push('mid nextLine should be empty, got=' + mid.nextLine);
  if (ramp.name !== 'Einfahren') fails.push('ramp name=' + ramp.name);
  if (!ramp.nowL1.includes('Einfahren')) fails.push('ramp nowL1=' + ramp.nowL1);
  {
    const mNow = (ramp.nowL2 || '').match(/(\d+)\s*W/);
    const mTgt = (ramp.tgt || '').match(/(\d+)/);
    const wNow = mNow ? +mNow[1] : null, wTgt = mTgt ? +mTgt[1] : null;
    if (wNow == null || wTgt == null) fails.push('ramp watt missing: nowL2=' + ramp.nowL2 + ' tgt=' + ramp.tgt);
    else if (wNow !== wTgt) fails.push('ramp now vs tgt: ' + wNow + ' vs ' + wTgt);
  }
  if (!ramp.nextL1.includes('Schwelle') || !ramp.nextL2.includes('210')) fails.push('ramp next=' + ramp.nextL1 + ' / ' + ramp.nextL2);
  if ((ramp.nextLine || '').includes('Danach:')) fails.push('ramp nextLine duplicate: ' + ramp.nextLine);
  if (ramp.nextLine && !/^Gleich in \d+ s$/.test(ramp.nextLine.trim()) && (ramp.nextLine || '').trim() !== '') fails.push('ramp nextLine unexpected: ' + ramp.nextLine);
  const out = { mid, ramp, fails, errors: b.errors };
  fs.writeFileSync(OUT + 'hud-segment-consistency.json', JSON.stringify(out, null, 2));
  console.log(JSON.stringify(out, null, 2));
  b.close();
  process.exit(fails.length || b.errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
