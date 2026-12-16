
/* ========== PWA (Offline + Updates) & Touch ========== */
function isTouch(){return matchMedia('(pointer:coarse)').matches||('ontouchstart' in window)}
if(isTouch())document.body.classList.add('touch');
addEventListener('touchstart',function(){document.body.classList.add('touch')},{once:true,passive:true});
document.addEventListener('click',function(e){var b=e.target.closest('[data-tc]');if(!b||!R)return;var k=b.dataset.tc;
 if(k==='pause'){pause(true);return}
 if(k==='plus'||k==='minus'){rideKey({key:k==='plus'?'ArrowUp':'ArrowDown',shiftKey:false,preventDefault:function(){}},false);return}
 if(k==='lap')newLap('manuell');if(k==='wx')cycleEnv('wx');if(k==='fs')toggleFS()});
var SWR=null,updReady=false;
function showUpd(){updReady=true;$('#updBar').classList.add('show');if(curScreen==='home')renderHome()}
function doUpdate(){if(R&&!R.ended){toast('Bitte zuerst die Fahrt beenden');return}if(SWR&&SWR.waiting)SWR.waiting.postMessage('skipWaiting');else location.reload()}
document.addEventListener('click',function(e){if(e.target.closest('#updBtn,#updBtn2'))doUpdate()});
if('serviceWorker' in navigator&&(location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1')){
 navigator.serviceWorker.register('sw.js').then(function(reg){SWR=reg;
  function watch(w){w.addEventListener('statechange',function(){if(w.state==='installed'&&navigator.serviceWorker.controller)showUpd()})}
  if(reg.waiting&&navigator.serviceWorker.controller)showUpd();
  reg.addEventListener('updatefound',function(){if(reg.installing)watch(reg.installing)});
  setInterval(function(){reg.update().catch(function(){})},30*60000);
  document.addEventListener('visibilitychange',function(){if(!document.hidden)reg.update().catch(function(){})})}).catch(function(e){console.warn('SW',e&&e.message)});
 var swReloading=false;navigator.serviceWorker.addEventListener('controllerchange',function(){if(swReloading)return;swReloading=true;location.reload()});
}
