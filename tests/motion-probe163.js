// v0.16.3 Bewegungs-Probe: angezeigte Strecke, Kamera und Zeitstempel pro Frame
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const V3 = process.env.V3D === '1';
  const b = await launch(9432); await b.size(412, 891, 3, true);
  const url = (process.env.URL || 'http://localhost:8765/index.html?wiz=0') + (V3 ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  if (process.env.PRE) await b.ev(process.env.PRE);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
  if (process.env.KMH) { await b.ev("DEMO.kmh=" + process.env.KMH + ";true"); await sleep(3000); }
  console.log(await b.ev("JSON.stringify({v3d:S.v3d,ok:G.ok,scale:G.scale,lvl:G.lvl,v:+R.v.toFixed(2),route:R.route.id})"));
  const res = await b.ev(`new Promise(res=>{const out=[];let n=0;const N=${process.env.N||300};
   function f(ts){const now=performance.now();const sv=(typeof visStep15==='function')?visStep15():null;const vd=R.dist;const cam=(typeof G!=='undefined'&&G.cam)?[G.cam[0],G.cam[2]]:null;const rock=dyn152('me',R.dist,R.v,R.p3||0,R.ph,.016).rock;visBack15(sv);
    out.push([ts,now,vd,cam,rock,R.paused?1:0,SIM15&&SIM15.t]);
    if(++n<N)requestAnimationFrame(f);else res(JSON.stringify(out));}
   requestAnimationFrame(f);})`);
  const o = JSON.parse(res);
  const sp=[], dts=[];
  for (let i=1;i<o.length;i++){const dt=(o[i][1]-o[i-1][1])/1000; dts.push(dt*1000); sp.push((o[i][2]-o[i-1][2])/dt);}
  const st = a => { const s=[...a].sort((x,y)=>x-y); const m=a.reduce((p,q)=>p+q,0)/a.length; const sd=Math.sqrt(a.reduce((p,q)=>p+(q-m)**2,0)/a.length); return {mean:+m.toFixed(3),sd:+sd.toFixed(3),cv:+(sd/m).toFixed(3),min:+s[0].toFixed(3),p05:+s[Math.floor(s.length*.05)].toFixed(3),p95:+s[Math.floor(s.length*.95)].toFixed(3),max:+s[s.length-1].toFixed(3)}; };
  console.log('dt ms', JSON.stringify(st(dts)));
  console.log('angezeigte Geschw. m/s', JSON.stringify(st(sp)));
  // Rücksprünge / Stillstand
  let back=0, stall=0; for(let i=1;i<o.length;i++){const d=o[i][2]-o[i-1][2]; if(d< -0.001) back++; if(d<0.005) stall++;}
  console.log('Rücksprünge', back, 'Stillstand', stall);
  // Kamera-Bewegung
  if (o[0][3]) { const cs=[]; for(let i=1;i<o.length;i++){const dt=(o[i][1]-o[i-1][1])/1000; cs.push(Math.hypot(o[i][3][0]-o[i-1][3][0],o[i][3][1]-o[i-1][3][1])/dt);} console.log('Kamera m/s', JSON.stringify(st(cs))); }
  const rk=o.map(r=>r[4]); console.log('rock', Math.min(...rk).toFixed(4), Math.max(...rk).toFixed(4));
  console.log(sp.slice(0,60).map(v=>v.toFixed(2)).join(' '));
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
