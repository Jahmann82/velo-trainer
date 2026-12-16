// v0.16.5: Varianten-Messung 2D (welcher Teil kostet Bilder?)
const { launch, sleep } = require('./lib-cdp');
const PAGE = process.env.PAGE || 'index.html';
const FR = "new Promise(function(res){var fr=[],l=0;function f(t){if(l)fr.push(t-l);l=t;if(fr.length<240)requestAnimationFrame(f);else{fr.sort(function(a,b){return a-b});res({p50:+fr[120].toFixed(1),p90:+fr[216].toFixed(1),over25:fr.filter(function(x){return x>25}).length,cv:cv.width+'x'+cv.height,q2:Q2.lvl})}}requestAnimationFrame(f)})";
(async () => {
  const b = await launch(9471, { gl: process.env.GL !== '0' });
  await b.size(412, 891, 3.5, true);
  const u = 'http://localhost:8765/' + PAGE + '?wiz=0&v3d=0';
  await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
  console.log('home', JSON.stringify(await b.ev(FR.replace("cv:cv.width+'x'+cv.height,q2:Q2.lvl", "x:1"))));
  await b.ev("S.q3d=2;document.getElementById('demoBtn').click();true"); await sleep(3000);
  console.log('demo q=hoch', JSON.stringify(await b.ev(FR)));
  await b.ev("window._bd=backdrop;backdrop=function(x,W,H,hz){x.fillStyle='#9cf';x.fillRect(0,0,W,hz+2)};true"); await sleep(500);
  console.log('ohne backdrop', JSON.stringify(await b.ev(FR)));
  await b.ev("backdrop=_bd;S.roll=0;cv.style.transform='';true"); await sleep(500);
  console.log('ohne roll', JSON.stringify(await b.ev(FR)));
  await b.ev("S.q3d=1;true"); await sleep(500);
  console.log('q=tief', JSON.stringify(await b.ev(FR)));
  await b.ev("S.q3d=2;window._rd=rider;rider=function(){};true"); await sleep(500);
  console.log('ohne rider', JSON.stringify(await b.ev(FR)));
  await b.ev("rider=_rd;window._ud=updHUD;updHUD=function(){};document.getElementById('prof').style.display='none';document.getElementById('mini')&&(document.getElementById('mini').style.display='none');true"); await sleep(500);
  console.log('ohne HUD/prof', JSON.stringify(await b.ev(FR)));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
