// Flacker-Probe: aufeinanderfolgende Frames vergleichen
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const W=+(process.env.W||412),H=+(process.env.H||891),D=+(process.env.D||3);
  const b = await launch(9395); await b.size(W, H, D, W<600);
  await b.nav('http://localhost:8765/index.html?v3d=1'); await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html?v3d=1');
  await b.ev("S.roll=0;sim.on=true;S.v3d=1;sim.auto=false;sim.power=200;sim.cad=85;VT.startRide({mode:'free',route:'"+(process.env.RT||'alp')+"'});R.cd=0;"+(process.env.PAUSE?"R.paused=true;":"")+"true");
  await sleep(6000);console.log(await b.ev("JSON.stringify({ok:G.ok,gl:!!G.gl,scr:curScreen,R:!!R,v3d:S.v3d,dl:DLOG.slice(-8)})"));
  const res = await b.ev(`new Promise(res=>{const gl=G.gl;const c=document.createElement('canvas');const x=c.getContext('2d',{willReadFrequently:true});let prev=null,out=[],n=0,last=performance.now();const db=gl.getParameter(gl.DEPTH_BITS);
   function f(){const now=performance.now();c.width=G.cv.width;c.height=G.cv.height;x.drawImage(G.cv,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
    if(prev){let s=0,cnt=0;for(let i=0;i<d.length;i+=4){const df=Math.abs(d[i]-prev[i])+Math.abs(d[i+1]-prev[i+1])+Math.abs(d[i+2]-prev[i+2]);s+=df;if(df>60)cnt++;}
     var sv=visStep15(),vd=R.dist;visBack15(sv);out.push([+vd.toFixed(3),+(now-last).toFixed(1),+(s/(d.length/4)).toFixed(2),cnt,+R.dist.toFixed(3)]);}
    prev=new Uint8ClampedArray(d);last=now;if(++n<45)requestAnimationFrame(f);else res(JSON.stringify({db,w:c.width,h:c.height,scale:G.scale,lvl:G.lvl,fps:G.fps,out}));}
   requestAnimationFrame(f);})`);
  const o=JSON.parse(res); console.log(W,H,D,'depth',o.db,'canvas',o.w,o.h,'scale',o.scale,'lvl',o.lvl,'fps',o.fps);
  console.log(o.out.map(r=>r.join(' ')).join('\n'));
  console.log('errors', b.errors); b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
