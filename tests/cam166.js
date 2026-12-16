const { launch, sleep } = require('./lib-cdp');
const fs=require('fs');
(async()=>{
 const b=await launch(9491); await b.size(412,891,2,true);
 const u='http://localhost:8765/index.html?wiz=0&v3d=1';
 await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
 await b.ev("document.getElementById('demoBtn').click();true"); await sleep(7000);
 const vs=JSON.parse(process.env.VARS);
 for (const [n,code] of Object.entries(vs)){
   await b.ev(code+';true'); await sleep(2500);
   const r=await b.send('Page.captureScreenshot',{format:'png',clip:{x:+(process.env.CX||150),y:+(process.env.CY||380),width:110,height:260,scale:3}});
   fs.writeFileSync('../research/v166/exp-'+n+'.png',Buffer.from(r.result.data,'base64'));
 }
 b.close(); process.exit(0);
})().catch(e=>{console.error(e);process.exit(1)});
