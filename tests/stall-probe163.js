const { launch, sleep } = require('./lib-cdp');
(async () => {
  const V3 = process.env.V3D === '1';
  const b = await launch(9437); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (V3 ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(3000);
  const res = await b.ev(`new Promise(res=>{const out=[];let n=0;
   function f(ts){const t0=performance.now();const sv=visStep15();const vd=R.dist;const s15=SIM15.t;visBack15(sv);
    out.push([ts,t0,vd,R.paused?1:0,R.cd,s15,R.v]);
    if(++n<600)requestAnimationFrame(f);else res(JSON.stringify(out));}
   requestAnimationFrame(f);})`);
  const o=JSON.parse(res);
  for(let i=1;i<o.length;i++){const dd=o[i][2]-o[i-1][2];const dt=o[i][0]-o[i-1][0];
   if(dd<0.03||dd/dt*1000>0.5) console.log(i,'ts',o[i][0].toFixed(0),'dt',dt.toFixed(1),'dd',dd.toFixed(3),'paused',o[i][3],'cd',o[i][4].toFixed(2),'sim15',o[i][5].toFixed(0),'now',o[i][1].toFixed(0),'prevNow',o[i-1][1].toFixed(0), 'v',o[i][6].toFixed(2));}
  console.log('frames',o.length,'paused any',o.some(r=>r[3]), 'cd', o[0][4]);
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
