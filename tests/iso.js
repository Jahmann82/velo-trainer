const { launch, sleep } = require('./lib-cdp');const fs=require('fs');
(async()=>{const b=await launch(9497);await b.size(412,891,1,true);
await b.nav('http://localhost:8765/index.html?wiz=0'+(process.env.Q||''));await sleep(500);
const u=await b.ev(`(function(){var c=document.createElement('canvas');c.width=400;c.height=420;var x=c.getContext('2d');x.fillStyle='#777';x.fillRect(0,0,400,420);rider(x,200,400,200,'#ff8a1f',1,'',true,{lean:0,rock:0,bob:0,low:0});return c.toDataURL()})()`);
fs.writeFileSync('../research/v166/iso.png',Buffer.from(u.split(',')[1],'base64'));
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
