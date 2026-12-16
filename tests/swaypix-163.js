// Seitliche Bewegung des Fahrers (oranges Trikot) über eine Pedalumdrehung, Szene steht still
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const V3 = process.env.V3D === '1';
  const b = await launch(9440); await b.size(412, 891, 2, true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (V3 ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(6000);
  await b.ev("pause(true);document.getElementById('pause').classList.remove('show');document.getElementById('toast').classList.remove('show');true"); await sleep(300);
  const res = await b.ev(`(async()=>{const src=(S.v3d&&G.cv&&G.cv.style.display!=='none')?G.cv:cv;const c=document.createElement('canvas');c.width=src.width;c.height=src.height;const x=c.getContext('2d',{willReadFrequently:true});
   R.bots.forEach(b=>{b.dist=R.dist-60});if(R.ghost)R.ghost=null;R.ph=0;DYN152.st={};render();x.drawImage(src,0,0);
   const out=[];let imgs=[];
   for(let k=0;k<24;k++){R.ph=k/24*Math.PI*2;for(let w=0;w<8;w++){DYN152.dt=.016;render()}x.drawImage(src,0,0);const d=x.getImageData(0,0,c.width,c.height).data;
    let sx=0,sy=0,n=0,minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9;
    for(let y=Math.floor(c.height*.3);y<c.height;y++)for(let xx=0;xx<c.width;xx++){const i=(y*c.width+xx)*4;const r=d[i],g=d[i+1],bb=d[i+2];
     if(r>200&&g>100&&g<175&&bb<80&&r-g>70){sx+=xx;sy+=y;n++;if(xx<minx)minx=xx;if(xx>maxx)maxx=xx;if(y<miny)miny=y;if(y>maxy)maxy=y}}
    out.push([+(sx/n).toFixed(2),+(sy/n).toFixed(2),n,minx,maxx,miny,maxy]);imgs.push(c.toDataURL())}
   window.__imgs=imgs;return JSON.stringify({w:c.width,h:c.height,id:src.id,out});})()`);
  const o = JSON.parse(res);
  const cx = o.out.map(r=>r[0]);
  console.log(V3?'3D':'2D', o.id, o.w, o.h, 'Trikot-Schwerpunkt x:', cx.join(' '), 'Spanne', (Math.max(...cx)-Math.min(...cx)).toFixed(2), 'px');
  console.log('bbox', JSON.stringify(o.out.map(r=>r.slice(2))));
  if (process.env.SAVE) { const imgs = JSON.parse(await b.ev("JSON.stringify([__imgs[6],__imgs[18]])")); const fs=require('fs'); imgs.forEach((u,i)=>fs.writeFileSync(process.env.SAVE+'-'+(i?'rechts':'links')+'.png', Buffer.from(u.split(',')[1],'base64'))); }
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
