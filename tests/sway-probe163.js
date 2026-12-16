// v0.16.3 Probe: angezeigte Position pro Frame + Fahrer-Position auf dem Schirm
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9431); await b.size(412, 891, 3, true);
  const url = process.env.URL || 'http://localhost:8765/index.html?wiz=0';
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
  console.log(await b.ev("JSON.stringify({v3d:S.v3d,ok:G.ok,scale:G.scale,lvl:G.lvl,v:R.v})"));
  const res = await b.ev(`new Promise(res=>{const out=[];let n=0,last=performance.now();
   function f(){const now=performance.now();const sv=visStep15();const vd=R.dist,cam=G.cam?G.cam.slice():null;const me=sdist(R.route,R.dist);const dn=dyn152('me',R.dist,R.v,R.p3||0,R.ph,.016);visBack15(sv);
    out.push([+now.toFixed(1),+vd.toFixed(4),cam?cam.map(v=>+v.toFixed(3)):0,+dn.rock.toFixed(4),+dn.lean.toFixed(4),+me.r[0].toFixed(3),+me.r[2].toFixed(3)]);
    if(++n<240)requestAnimationFrame(f);else res(JSON.stringify(out));}
   requestAnimationFrame(f);})`);
  const o = JSON.parse(res);
  const steps=[];for(let i=1;i<o.length;i++){const dt=o[i][0]-o[i-1][0];steps.push([(o[i][1]-o[i-1][1]),dt]);}
  const adv=steps.map(s=>s[0]);const dts=steps.map(s=>s[1]).sort((a,b)=>a-b);
  const mean=adv.reduce((a,b)=>a+b,0)/adv.length;const sd=Math.sqrt(adv.reduce((a,b)=>a+(b-mean)**2,0)/adv.length);
  console.log('frames',o.length,'dt med',dts[Math.floor(dts.length/2)],'p95',dts[Math.floor(dts.length*.95)],'max',dts[dts.length-1]);
  console.log('advance mean',mean.toFixed(4),'sd',sd.toFixed(4),'cv',(sd/mean).toFixed(3),'min',Math.min(...adv).toFixed(4),'max',Math.max(...adv).toFixed(4),'zero/neg',adv.filter(a=>a<=0.0005).length);
  console.log(steps.slice(0,80).map(s=>s[0].toFixed(3)+'/'+s[1].toFixed(0)).join(' '));
  const rocks=o.map(r=>r[3]);console.log('rock range',Math.min(...rocks).toFixed(4),Math.max(...rocks).toFixed(4));
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
