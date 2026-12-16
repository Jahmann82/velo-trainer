const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9492);await b.size(412,891,2,true);
for (const yw of process.env.YWS.split(',')){
 const u='http://localhost:8765/index.html?wiz=0&v3d=1&wx='+yw;
 await b.nav(u);await b.ev("localStorage.clear();true");await b.nav(u);await sleep(800);
 await b.ev("document.getElementById('demoBtn').click();true");await sleep(6000);
 if(process.env.HI) {await b.ev("S.cam3d=1;true");await sleep(2500);}
 const q=await b.send('Page.captureScreenshot',{format:'png',clip:{x:150,y:380,width:130,height:230,scale:3}});
 fs.writeFileSync('../research/v166/wx-'+yw+(process.env.HI?'-hi':'')+'.png',Buffer.from(q.result.data,'base64'));
}
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
