/* ========== v0.9 Installation: QR-Code (eingebettet, offline) & App installieren ========== */
var QRC=(function(){
 // QR-Code-Generator, Byte-Modus, Fehlerkorrektur M, Version 1–10 (bis 213 Byte)
 var EC=[0,[10,1,16,0,0],[16,1,28,0,0],[26,1,44,0,0],[18,2,32,0,0],[24,2,43,0,0],[16,4,27,0,0],[18,4,31,0,0],[22,2,38,2,39],[22,3,36,2,37],[26,4,43,1,44]];
 var AL=[0,[],[6,18],[6,22],[6,26],[6,30],[6,34],[6,22,38],[6,24,42],[6,26,46],[6,28,50]];
 function gm(x,y){var z=0;for(var i=7;i>=0;i--){z=(z<<1)^((z>>>7)*0x11D);z^=((y>>>i)&1)*x}return z&255}
 function rsDiv(n){var r=[],i,j,root=1;for(i=0;i<n-1;i++)r.push(0);r.push(1);for(i=0;i<n;i++){for(j=0;j<n;j++){r[j]=gm(r[j],root);if(j+1<n)r[j]^=r[j+1]}root=gm(root,2)}return r}
 function rsRem(d,dv){var r=dv.map(function(){return 0});d.forEach(function(b){var f=b^r.shift();r.push(0);dv.forEach(function(c,i){r[i]^=gm(c,f)})});return r}
 function utf8(s){var o=[],t=unescape(encodeURIComponent(s));for(var i=0;i<t.length;i++)o.push(t.charCodeAt(i));return o}
 function make(text,forceMask){
  var d=utf8(text),v,e,cap,ccb;
  for(v=1;v<=10;v++){e=EC[v];cap=e[1]*e[2]+e[3]*e[4];ccb=v<10?8:16;if(4+ccb+8*d.length<=cap*8)break}
  if(v>10)throw new Error('Text zu lang für QR');
  var bits=[];function ab(val,n){for(var i=n-1;i>=0;i--)bits.push((val>>>i)&1)}
  ab(4,4);ab(d.length,ccb);d.forEach(function(b){ab(b,8)});ab(0,Math.min(4,cap*8-bits.length));while(bits.length%8)bits.push(0);
  var dat=[],i,j;for(i=0;i<bits.length;i+=8){var b=0;for(j=0;j<8;j++)b=(b<<1)|bits[i+j];dat.push(b)}
  for(i=0;dat.length<cap;i++)dat.push(i%2?0x11:0xEC);
  var blocks=[],ecs=[],dv=rsDiv(e[0]),k=0;
  for(i=0;i<e[1]+e[3];i++){var len=i<e[1]?e[2]:e[4],blk=dat.slice(k,k+len);k+=len;blocks.push(blk);ecs.push(rsRem(blk,dv))}
  var all=[],mx=Math.max(e[2],e[4]);for(i=0;i<mx;i++)blocks.forEach(function(bl){if(i<bl.length)all.push(bl[i])});
  for(i=0;i<e[0];i++)ecs.forEach(function(ec){all.push(ec[i])});
  var n=17+4*v,M=[],F=[];for(i=0;i<n;i++){M.push([]);F.push([]);for(j=0;j<n;j++){M[i].push(false);F[i].push(false)}}
  function set(x,y,dk){M[y][x]=dk;F[y][x]=true}
  for(i=0;i<n;i++){set(6,i,i%2===0);set(i,6,i%2===0)}
  [[3,3],[n-4,3],[3,n-4]].forEach(function(c){for(var dy=-4;dy<=4;dy++)for(var dx=-4;dx<=4;dx++){var x=c[0]+dx,y=c[1]+dy;if(x>=0&&x<n&&y>=0&&y<n){var ds=Math.max(Math.abs(dx),Math.abs(dy));set(x,y,ds!==2&&ds!==4)}}});
  var al=AL[v],L=al.length;for(i=0;i<L;i++)for(j=0;j<L;j++){if((i===0&&j===0)||(i===0&&j===L-1)||(i===L-1&&j===0))continue;for(var ay=-2;ay<=2;ay++)for(var ax=-2;ax<=2;ax++)set(al[i]+ax,al[j]+ay,Math.max(Math.abs(ax),Math.abs(ay))!==1)}
  function fmt(mask){var dd=(0<<3)|mask,r=dd;for(var q=0;q<10;q++)r=(r<<1)^((r>>>9)*0x537);var b=((dd<<10)|r)^0x5412,bt=function(q){return((b>>>q)&1)!==0};
   for(q=0;q<=5;q++)set(8,q,bt(q));set(8,7,bt(6));set(8,8,bt(7));set(7,8,bt(8));for(q=9;q<15;q++)set(14-q,8,bt(q));
   for(q=0;q<8;q++)set(n-1-q,8,bt(q));for(q=8;q<15;q++)set(8,n-15+q,bt(q));set(8,n-8,true)}
  fmt(0);
  if(v>=7){var r=v;for(i=0;i<12;i++)r=(r<<1)^((r>>>11)*0x1F25);var vb=(v<<12)|r;for(i=0;i<18;i++){var bt=((vb>>>i)&1)!==0,a=n-11+i%3,bb=Math.floor(i/3);set(a,bb,bt);set(bb,a,bt)}}
  var bi=0;for(var right=n-1;right>=1;right-=2){if(right===6)right=5;for(var vert=0;vert<n;vert++)for(j=0;j<2;j++){var x=right-j,up=((right+1)&2)===0,y=up?n-1-vert:vert;if(!F[y][x]&&bi<all.length*8){M[y][x]=((all[bi>>>3]>>>(7-(bi&7)))&1)!==0;bi++}}}
  function msk(m,x,y){switch(m){case 0:return(x+y)%2===0;case 1:return y%2===0;case 2:return x%3===0;case 3:return(x+y)%3===0;case 4:return(Math.floor(x/3)+Math.floor(y/2))%2===0;case 5:return x*y%2+x*y%3===0;case 6:return(x*y%2+x*y%3)%2===0;default:return((x+y)%2+x*y%3)%2===0}}
  function apply(m){for(var y=0;y<n;y++)for(var x=0;x<n;x++)if(!F[y][x]&&msk(m,x,y))M[y][x]=!M[y][x]}
  function pen(){var p=0,x,y,run,c,dk=0;
   for(var pass=0;pass<2;pass++)for(y=0;y<n;y++){run=1;for(x=1;x<=n;x++){var a=pass?M[x-1]&&M[x-1][y]:M[y][x-1],bq=x<n?(pass?M[x][y]:M[y][x]):null;if(bq===a)run++;else{if(run>=5)p+=run-2;run=1}}
    var line='';for(x=0;x<n;x++)line+=(pass?M[x][y]:M[y][x])?'1':'0';var s2='0000'+line+'0000',ix=-1;while((ix=s2.indexOf('1011101',ix+1))>=0){if(s2.substr(ix-4,4)==='0000'||s2.substr(ix+7,4)==='0000')p+=40}}
   for(y=0;y<n-1;y++)for(x=0;x<n-1;x++){c=M[y][x];if(c===M[y][x+1]&&c===M[y+1][x]&&c===M[y+1][x+1])p+=3}
   for(y=0;y<n;y++)for(x=0;x<n;x++)if(M[y][x])dk++;p+=Math.floor(Math.abs(dk*20-n*n*10)/(n*n))*10;return p}
  var best=forceMask,bp=1e9;if(best===undefined){for(var m=0;m<8;m++){apply(m);fmt(m);var pp=pen();if(pp<bp){bp=pp;best=m}apply(m)}}
  apply(best);fmt(best);return {size:n,version:v,mask:best,mod:M}}
 function draw(c,text,px){var q=make(text),qz=4,tot=q.size+qz*2,s=Math.max(2,Math.floor((px||c.clientWidth||300)/tot)),x=c.getContext('2d');c.width=c.height=s*tot;x.fillStyle='#fff';x.fillRect(0,0,c.width,c.height);x.fillStyle='#000';
  for(var y=0;y<q.size;y++)for(var xx=0;xx<q.size;xx++)if(q.mod[y][xx])x.fillRect((xx+qz)*s,(y+qz)*s,s,s);return q}
 return {make:make,draw:draw}})();
var APP_URL='https://indoorwatt.jahmann.ch/';
function appUrl(){var h=location.hostname;if(location.protocol==='https:'&&h!=='localhost'&&h!=='127.0.0.1')return location.origin+location.pathname.replace(/index\.html$/,'');return APP_URL}
var INST={ev:null,done:false,last:''};
function isStandalone(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function instUpd(){var h=document.getElementById('instHome');if(h)h.style.display=(INST.ev&&!isStandalone())?'':'none'}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();INST.ev=e;instUpd()});
addEventListener('appinstalled',function(){INST.ev=null;INST.done=true;instUpd();instMsg('✔ App installiert – du findest sie jetzt auf dem Startbildschirm bzw. im App-Menü.');toast('✔ App installiert')});
function instMsg(t){INST.last=t;var m=document.getElementById('instMsg');if(m)m.textContent=t}
function instHint(){var ua=navigator.userAgent||'',sec=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
 if(isStandalone()||INST.done)return '✔ Läuft bereits als installierte App.';
 if(!sec)return 'Installieren geht nur über https (Link '+APP_URL+') oder localhost.';
 if(/Android/i.test(ua))return 'Android-Chrome: Menü ⋮ oben rechts → «App installieren» bzw. «Zum Startbildschirm hinzufügen». Fehlt der Punkt: Seite einmal neu laden, kurz warten.';
 if(/iPhone|iPad/i.test(ua))return 'iPhone/iPad: Safari → Teilen ⬆ → «Zum Home-Bildschirm». (Bluetooth-Pedale gehen auf dem iPhone im Browser leider nicht.)';
 return 'Chrome am PC: Installieren-Symbol rechts in der Adressleiste (Bildschirm mit Pfeil) oder Menü ⋮ → «IndoorWatt installieren». Am TV-PC einfacher: install-tv-pc.sh (siehe INSTALL.md).'}
function instClick(){if(INST.ev){var ev=INST.ev;INST.ev=null;instUpd();try{ev.prompt();(ev.userChoice||Promise.resolve({})).then(function(c){if(c&&c.outcome==='accepted'){INST.done=true;instMsg('✔ Wird installiert …')}else instMsg('Nicht installiert. Später wieder über diesen Knopf oder das Chrome-Menü.')})}catch(e){instMsg(instHint())}return}
 instMsg(instHint())}
function renderPhone(){var u=appUrl(),c=document.getElementById('qrC');document.getElementById('qrUrl').textContent=u;
 var lo=u!==location.origin+location.pathname.replace(/index\.html$/,'');document.getElementById('qrNote').textContent=lo?'Hinweis: Hier läuft die App lokal – der QR-Code zeigt die öffentliche Adresse (Bluetooth am Handy braucht https).':'';
 c.style.width='';var w=c.clientWidth||300;QRC.draw(c,u,Math.round(w*(devicePixelRatio||1)));c.style.width=w+'px';instMsg(INST.ev?'Knopf drücken, dann im Chrome-Dialog «Installieren».':instHint());instUpd()}
var _show9=show;show=function(id){_show9(id);if(id==='phone')renderPhone();if(id==='home')instUpd()};
document.addEventListener('click',function(e){if(e.target.closest('#toPhone'))show('phone');else if(e.target.closest('#instBtn,#instHome'))instClick()});
setTimeout(instUpd,0);
var V9API={QRC:QRC,appUrl:appUrl,INST:INST,instClick:instClick,instHint:instHint,renderPhone:renderPhone};

/* ========== PWA (Offline + Updates) & Touch ========== */
function isTouch(){return matchMedia('(pointer:coarse)').matches||('ontouchstart' in window)}
if(isTouch())document.body.classList.add('touch');
addEventListener('touchstart',function(){document.body.classList.add('touch')},{once:true,passive:true});
/* v0.16.81: Touch-Menü nur nach Tippen in die freie Bildmitte – Fahrt läuft weiter, Pause erst per Knopf */
var _tbHideTm1680=null;
function hideTouchbar1680(){
 var tb=$('#touchbar');if(!tb)return;
 tb.classList.remove('show-tb');tb.hidden=true;
 if(_tbHideTm1680){clearTimeout(_tbHideTm1680);_tbHideTm1680=null}
}
function showTouchbar1680(){
 var tb=$('#touchbar');if(!tb||!R||R.ended)return;
 tb.hidden=false;tb.classList.add('show-tb');
 if(_tbHideTm1680)clearTimeout(_tbHideTm1680);
 _tbHideTm1680=setTimeout(hideTouchbar1680,6000);
}
function rideEmptyTap1680(e){
 if(curScreen!=='ride'||!R||R.ended)return;
 if($('#pause')&&$('#pause').classList.contains('show'))return;
 var t=e.target;if(!t)return;
 if(t.closest&&t.closest('button,a,input,select,textarea,label,.tile,#touchbar,#hWo,#woList,#woListChip,#hBots,#demoBar,#sensWarn,#hudFocusBtn,#sndBtn,#castBtn,#tvCastDlg,#tvRx,#profTg,#pause,#climbHud,#hTz,#hDur,#hNext,#prof,#mini'))return;
 /* Leere Mitte: Menü zeigen, Fahrt NICHT anhalten */
 if(t.id==='cv'||t.id==='ride'||(t.classList&&t.classList.contains('hud')&&!t.closest('.tile'))){
  var tb=$('#touchbar');
  if(tb&&tb.classList.contains('show-tb')&&!tb.hidden)hideTouchbar1680();
  else showTouchbar1680();
 }
}
document.addEventListener('click',rideEmptyTap1680);
document.addEventListener('click',function(e){var b=e.target.closest('[data-tc]');if(!b||!R)return;var k=b.dataset.tc;
 showTouchbar1680();
 if(k==='pause'){pause(true);return}
 if(k==='plus'||k==='minus'){
  if(typeof adjEffort==='function')adjEffort(k==='plus'?10:-10);
  else rideKey({key:k==='plus'?'ArrowUp':'ArrowDown',shiftKey:false,preventDefault:function(){}},false);
  return;
 }
 if(k==='wx')cycleEnv('wx');if(k==='fs')toggleFS()});
var SWR=null,updReady=false;
function showUpd(){updReady=true;$('#updBar').classList.add('show');if(curScreen==='home')renderHome()}
function doUpdate(){if(R&&!R.ended){toast('Bitte zuerst die Fahrt beenden');return}if(SWR&&SWR.waiting)SWR.waiting.postMessage('skipWaiting');else location.reload()}
document.addEventListener('click',function(e){if(e.target.closest('#updBtn,#updBtn2'))doUpdate()});
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 function swSetup(reg){if(!reg||SWR)return;SWR=reg;
  function watch(w){w.addEventListener('statechange',function(){if(w.state==='installed'&&navigator.serviceWorker.controller)showUpd()})}
  if(reg.waiting&&navigator.serviceWorker.controller)showUpd();
  reg.addEventListener('updatefound',function(){if(reg.installing)watch(reg.installing)});
  setInterval(function(){reg.update().catch(function(){})},30*60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)reg.update().catch(function(){})})}
 navigator.serviceWorker.getRegistration().then(swSetup);
 /* updateViaCache:'none' + sofortiges update(): neue sw.js nicht aus HTTP-Cache; skipWaiting weiter nur per Tippen */
 navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).then(function(reg){
  swSetup(reg);
  reg.update().catch(function(){});
 }).catch(function(e){console.warn('SW offline/Fehler',e&&e.message);navigator.serviceWorker.getRegistration().then(swSetup)});
 /* Neu laden nur bei einem echten Versionswechsel, nie beim Erstbesuch und nie während einer Fahrt (z. B. Update aus einem anderen Tab) */
 var swReloading=false,swHad=!!navigator.serviceWorker.controller;navigator.serviceWorker.addEventListener('controllerchange',function(){if(swReloading)return;if(!swHad){swHad=true;return}
  if(R&&!R.ended){showUpd();return}swReloading=true;location.reload()});
}

/* ---------- Hauptschleifen ---------- */
var last=performance.now(),uiN=0;
setInterval(function(){var now=performance.now(),gap=(now-last)/1000,dt=Math.min(TS>1?.5:120,gap)*TS;last=now;if(R&&!R.ended&&(R.paused||R.cd>0)&&R.samples.length)R.gapAcc+=gap;if(gap>120&&R&&!R.ended&&!R.paused&&R.cd<=0){if(R.samples.length)R.gapAcc+=gap;pause(true);dt=0;toast('Pause – die App war länger im Hintergrund',3500)}simFeed(Math.min(dt,.5));
 if(R&&!R.ended){
  if(typeof TVCAST!=='undefined'&&TVCAST.rx){if(typeof tvCastApplyLatest==='function')tvCastApplyLatest()}
  else if(R.cd>0&&!R.paused){var c0=Math.ceil(R.cd);R.cd-=dt;var c1=Math.ceil(R.cd);if(c1!==c0)beep(c1>0?660:990,c1>0?.12:.35);cdShow()}else if(!R.paused){var n=Math.ceil(dt/.1-1e-9)||1,h=dt/n;for(var i=0;i<n;i++)rideStep(h);trainerCtl();SIM15.t=performance.now();phys163()}}
 if(++uiN%3===0){if(curScreen==='ride')updHUD();if(curScreen==='sensors')updSensorVals();if(uiN%15===0&&curScreen==='home')$('#homeChips').innerHTML=chips()}},100);
var lastF=0,emaF=16.7;function frame(ts){FTS163=ts;var d=ts-lastF;lastF=ts;if(d>0&&d<200)emaF+=(d-emaF)*.05;if(curScreen==='ride'&&R){try{render()}catch(e){console.error(e)}}requestAnimationFrame(frame)}
requestAnimationFrame(frame);
window.VT={get R(){return R},S:S,sim:sim,startRide:startRide,endRide:endRide,cur:cur,render:render,show:show,ROUTES:ROUTES,setTS:function(v){TS=v},pause:pause,importWorkoutText:importWorkoutText,fitBase64:fitBase64,customWos:customWos,ED:ED,DET:DET,physStep:physStep,curTarget:curTarget,adjWoBias:adjWoBias,adjEffort:adjEffort,canAdjEffort:canAdjEffort,toggleTimeMode:toggleTimeMode,rideRemainSec:rideRemainSec,showTouchbar1680:showTouchbar1680,hideTouchbar1680:hideTouchbar1680};

