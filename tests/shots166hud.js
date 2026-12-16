// v0.16.6: Handybilder Ziel-Watt-Training (Soll/Ist, Segmentbalken) + freie Fahrt + Hinweis
const { launch, sleep } = require('./lib-cdp');
const OUT = '/workspace/velo-trainer/research/v166';
const TAG = process.env.TAG || 'hud';
(async () => {
  for (const m of ['2d', '3d']) {
    const b = await launch(9497); await b.size(412, 891, 2, true);
    const u = 'http://localhost:8765/index.html?wiz=0&sim=1&v3d=' + (m === '3d' ? 1 : 0);
    await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
    await b.ev("document.querySelector('[data-act=setup]').click();true"); await sleep(400);
    await b.ev("document.querySelector('[data-mode=erg]').click();true"); await sleep(300);
    await b.ev("var s=document.querySelector('[data-act=sim],#simChk');if(s)s.click();true");
    await b.ev("document.querySelector('[data-act=start]').click();true"); await sleep(9000);
    await b.ev("R.wo.i=2;sim.power=185;R.wo.t=R.wo.def.steps[2].d-95;true"); await sleep(1200);
    console.log(m, await b.ev("JSON.stringify({mode:R.cfg.mode,step:R.wo&&R.wo.i,soll:document.getElementById('woSoll').textContent,ist:document.getElementById('woIst').textContent,seg:document.getElementById('woSegL').textContent+' '+document.getElementById('woSegT').textContent,cls:document.getElementById('hWo').className,toast:document.getElementById('toast').className})"));
    await b.shot(OUT + '/' + TAG + '-erg-' + m + '.png');
    console.log(b.errors.slice(0, 3));
    b.close();
  }
  process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
