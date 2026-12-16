const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9498);await b.size(412,891,2,true);
for (const v of process.env.VS.split(';')){
 const u='http://localhost:8765/index.html?wiz=0&v3d=1&cs='+v;
 await b.nav(u);await b.ev("localStorage.clear();true");await b.nav(u);await sleep(800);
 await b.ev("document.getElementById('demoBtn').click();true");await sleep(14000);
 await b.shot('../research/v166/cs3d-'+v+'-full.png');
}
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
