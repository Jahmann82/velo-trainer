const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9438); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0';
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  const J = async x => JSON.parse(await b.ev('JSON.stringify(' + x + ')'));
  const state = () => J("({scr:curScreen,R:!!R,demo:DEMO.on,paused:R&&R.paused,pauseShown:document.getElementById('pause').classList.contains('show'),pauseTxt:document.getElementById('pause').innerText.replace(/\\s+/g,' ').slice(0,200),toast:document.getElementById('toast').innerText,rides:load('vt.rides',[]).length})");
  for (const path of ['end', 'pauseEnd', 'pauseDiscard', 'back', 'backBack']) {
    await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
    console.log(path, 'start', JSON.stringify(await state()));
    if (path === 'end') await b.ev("document.getElementById('demoEnd').click();true");
    if (path === 'pauseEnd' || path === 'pauseDiscard') { await b.ev("document.getElementById('demoPause').click();true"); await sleep(500); console.log(path, 'pausemenu', JSON.stringify(await state()));
      await b.shot('/workspace/velo-trainer/tests/shots/v163-before-pausemenu-' + path + '.png');
      await b.ev("document.querySelector('#pause [data-act=" + (path === 'pauseEnd' ? 'endsave' : 'enddiscard') + "]').click();true"); await sleep(300);
      console.log(path, 'nach 1. Klick', JSON.stringify(await state()));
      await b.ev("document.querySelector('#pause [data-act=" + (path === 'pauseEnd' ? 'endsave' : 'enddiscard') + "]').click();true"); }
    if (path === 'back' || path === 'backBack') { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' }); await sleep(400); console.log(path, 'nach Zurück', JSON.stringify(await state()));
      if (path === 'backBack') { await b.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Escape', code: 'Escape' }); await b.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Escape', code: 'Escape' }); } }
    await sleep(800);
    console.log(path, 'ende', JSON.stringify(await state()));
    if (await b.ev("!!R")) await b.ev("endRide(false);true");
    await sleep(300);
  }
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
