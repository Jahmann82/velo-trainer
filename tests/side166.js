const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9494);await b.size(412,891,2,true);
const u='http://localhost:8765/index.html?wiz=0&v3d=1';
await b.nav(u);await b.ev("localStorage.clear();true");await b.nav(u);await sleep(800);
await b.ev("document.getElementById('demoBtn').click();true");await sleep(7000);
for (const v of process.env.VS.split(';')){
 const [side,cam]=v.split(',');
 await b.ev("CAMSIDE163="+side+";S.cam3d="+(cam||0)+";true");await sleep(2500);
 const q=await b.send('Page.captureScreenshot',{format:'png',clip:{x:140,y:370,width:140,height:230,scale:3}});
 fs.writeFileSync('../research/v166/side-'+v.replace(',','_')+'.png',Buffer.from(q.result.data,'base64'));
}
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
