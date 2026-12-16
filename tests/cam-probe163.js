const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9434); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0&v3d=1';
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
  const res = await b.ev(`new Promise(res=>{const out=[];let n=0;
   function f(ts){const sv=visStep15();const cam=G.cam?G.cam.slice():[0,0,0];out.push([ts,performance.now(),R.dist,cam[0],cam[1],cam[2],G.lvl,G.scale,G.cv.width,G.cv.height,innerWidth,innerHeight]);visBack15(sv);
    if(++n<300)requestAnimationFrame(f);else res(JSON.stringify(out));}
   requestAnimationFrame(f);})`);
  const o=JSON.parse(res);
  for(let i=1;i<o.length;i++){const d=Math.hypot(o[i][3]-o[i-1][3],o[i][5]-o[i-1][5]);const dt=o[i][0]-o[i-1][0];
    if(d/dt*1000>12||d>1.5||dt<5) console.log(i,'dt',dt.toFixed(1),'dcam',d.toFixed(3),'dd',(o[i][2]-o[i-1][2]).toFixed(3),'lvl',o[i][6],'scale',o[i][7],'cv',o[i][8],o[i][9],'win',o[i][10],o[i][11]);}
  console.log('lvl', [...new Set(o.map(r=>r[6]))], 'scale',[...new Set(o.map(r=>r[7]))], 'cv', [...new Set(o.map(r=>r[8]+'x'+r[9]))]);
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
