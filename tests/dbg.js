const { launch, sleep } = require('./lib-cdp');
(async()=>{const b=await launch(9497);await b.size(412,891,1,true);
await b.nav('http://localhost:8765/index.html?wiz=0');await sleep(500);
console.log(await b.ev(`(function(){var c=document.createElement('canvas');c.width=400;c.height=420;var x=c.getContext('2d');var log=[];var oe=x.ellipse;rider(x,200,400,200,'#ff8a1f',1,'',true,{lean:0,rock:0,bob:0,low:0});var d=x.getImageData(0,0,400,420).data;var rows=[];for(var y=0;y<420;y+=10){var s='';for(var xx=120;xx<300;xx+=3){var i=(y*400+xx)*4;s+=d[i+3]<50?'.':(d[i]<30?'#':(d[i]>150?'o':'+'))}rows.push(y+' '+s)}return rows.join('\\n')})()`));
b.close();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
