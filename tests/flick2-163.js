// Bildunterschiede zwischen aufeinanderfolgenden Frames, normiert auf die Zeit
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const V3 = process.env.V3D === '1';
  const b = await launch(9436); await b.size(412, 891, +(process.env.D||3), true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (V3 ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  if (process.env.PRE) await b.ev(process.env.PRE);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(+(process.env.WARM||7000));
  const res = await b.ev(`new Promise(res=>{const src=(S.v3d&&G.cv&&G.cv.style.display!=='none')?G.cv:cv;const c=document.createElement('canvas');const x=c.getContext('2d',{willReadFrequently:true});
   let prev=null,out=[],n=0,pt=0,pd=0;const N=${process.env.N||90};
   function f(ts){const now=performance.now();c.width=src.width;c.height=src.height;x.drawImage(src,0,0);
    const H=c.height,W=c.width;const y0=Math.floor(H*.25),hh=Math.floor(H*.45);
    const d=x.getImageData(0,y0,W,hh).data;
    const sv=visStep15();const vd=R.dist;visBack15(sv);
    if(prev){let s=0;for(let i=0;i<d.length;i+=4){s+=Math.abs(d[i]-prev[i])+Math.abs(d[i+1]-prev[i+1])+Math.abs(d[i+2]-prev[i+2]);}
     out.push([ts,now,s/(d.length/4),vd]);}
    prev=new Uint8ClampedArray(d);if(++n<N)requestAnimationFrame(f);else res(JSON.stringify({id:src.id,w:W,h:H,lvl:S.v3d?G.lvl:Q2.lvl,out}));}
   requestAnimationFrame(f);})`);
  const o = JSON.parse(res);
  const rate=[], dts=[];
  for (let i=1;i<o.out.length;i++){const dt=o.out[i][0]-o.out[i-1][0]; dts.push(dt); rate.push(o.out[i][2]/dt*16.7);}
  const st = a => { const s=[...a].sort((x,y)=>x-y); const m=a.reduce((p,q)=>p+q,0)/a.length; const sd=Math.sqrt(a.reduce((p,q)=>p+(q-m)**2,0)/a.length); return {mean:+m.toFixed(3),cv:+(sd/Math.abs(m)).toFixed(3),min:+s[0].toFixed(2),p95:+s[Math.floor(s.length*.95)].toFixed(2),max:+s[s.length-1].toFixed(2)}; };
  console.log(V3?'3D':'2D','canvas',o.id,o.w,o.h,'lvl',o.lvl);
  console.log('frame dt', JSON.stringify(st(dts)));
  console.log('Bildänderung je 16.7ms', JSON.stringify(st(rate)));
  console.log(o.out.slice(1).map((v,i)=>v[0].toFixed(0)+"|"+(v[0]-o.out[i][0]).toFixed(0)+"|"+rate[i].toFixed(1)+"|"+(v[3]-o.out[i][3]).toFixed(2)).join(" "));
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
