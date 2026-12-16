const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9493);await b.size(412,891,2,true);
for (const v of process.env.VS.split(';')){
 const u='http://localhost:8765/index.html?wiz=0&v3d=1&'+v;
 await b.nav(u);await b.ev("localStorage.clear();true");await b.nav(u);await sleep(800);
 await b.ev("document.getElementById('demoBtn').click();true");await sleep(6000);
 const q=await b.send('Page.captureScreenshot',{format:'png',clip:{x:150,y:380,width:130,height:230,scale:3}});
 fs.writeFileSync('../research/v166/w3-'+(v.replace(/[^a-z0-9.]/g,'_')||'def')+'.png',Buffer.from(q.result.data,'base64'));
}
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
