// Präsentationszeiten (VideoFrame via requestVideoFrameCallback) vs. rAF
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9435); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (process.env.V3D === '1' ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
  const ok = await b.ev("typeof HTMLVideoElement.prototype.requestVideoFrameCallback");
  const res = await b.ev(`new Promise(res=>{const c=S.v3d&&G.cv?G.cv:cv;const v=document.createElement('video');v.muted=true;v.playsInline=true;v.srcObject=c.captureStream(0);v.play();
   const out=[];let n=0;function f(now,m){const sv=visStep15();const vd=R.dist;visBack15(sv);out.push([m.presentationTime||now,m.expectedDisplayTime,vd,performance.now()]);if(++n<240)v.requestVideoFrameCallback(f);else res(JSON.stringify({id:c.id,out}));}
   v.requestVideoFrameCallback(f);setTimeout(()=>res(JSON.stringify({id:c.id,out,timeout:1})),20000);})`);
  const o = JSON.parse(res); console.log('canvas', o.id, 'timeout', !!o.timeout, 'rvfc', ok, 'frames', o.out.length);
  const sp=[], dts=[];
  for (let i=1;i<o.out.length;i++){const dt=(o.out[i][0]-o.out[i-1][0])/1000; dts.push(dt*1000); if(dt>0) sp.push((o.out[i][2]-o.out[i-1][2])/dt);}
  const st = a => { const s=[...a].sort((x,y)=>x-y); const m=a.reduce((p,q)=>p+q,0)/a.length; const sd=Math.sqrt(a.reduce((p,q)=>p+(q-m)**2,0)/a.length); return {mean:+m.toFixed(3),cv:+(sd/m).toFixed(3),min:+s[0].toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2),max:+s[s.length-1].toFixed(2)}; };
  console.log('präsentations-dt', JSON.stringify(st(dts)));
  console.log('geschw. je Präsentation', JSON.stringify(st(sp)));
  console.log(sp.slice(0,70).map(v=>v.toFixed(2)).join(' '));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
