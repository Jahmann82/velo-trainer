const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9496);await b.size(412,891,2,true);
for (const v of process.env.VS.split(';')){
 const u='http://localhost:8765/index.html?wiz=0&cx='+v;
 await b.nav(u);await b.ev("localStorage.clear();true");await b.nav(u);await sleep(800);
 await b.ev("document.getElementById('demoBtn').click();true");await sleep(6000);
 await b.shot('../research/v166/cx2d-'+v+'-full.png');
 const q=await b.send('Page.captureScreenshot',{format:'png',clip:{x:170,y:440,width:80,height:140,scale:4}});
 fs.writeFileSync('../research/v166/cx2d-'+v+'.png',Buffer.from(q.result.data,'base64'));
}
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
