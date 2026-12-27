/* v0.16.40: Handy-Querformat (844x390), Sensor-Warnung (#sensWarn) & .zwo-Export */
function isMobLand1640(){
 try{return matchMedia('(orientation:landscape) and (max-height:500px)').matches}catch(e){return false}
}
if(typeof zw1627Wide==='function'){
 var _zw1627Wide1640=zw1627Wide;
 zw1627Wide=function(){
  if(isMobLand1640())return false;
  return _zw1627Wide1640.apply(this,arguments);
 };
}
if(typeof updZw1627==='function'){
 var _updZw1640=updZw1627;
 updZw1627=function(){
  var r=_updZw1640.apply(this,arguments);
  if(isMobLand1640()){
   var chip=document.getElementById('woListChip'),list=document.getElementById('woList');
   if(chip)chip.style.removeProperty('top');
   if(list)list.style.removeProperty('top');
  }
  return r;
 };
}
if(typeof toastPos1630==='function'){
 var _toastPos1640=toastPos1630;
 toastPos1630=function(){
  var r=_toastPos1640.apply(this,arguments);
  try{
   var t=document.getElementById('toast');
   if(!t||curScreen!=='ride')return r;
   var y=0;
   ['hWo','hTz','hDur','climbHud'].forEach(function(id){
    var e=document.getElementById(id);if(!e)return;
    var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return;
    var rc=e.getBoundingClientRect();if(rc.width>0&&rc.height>0&&rc.top<innerHeight*.6)y=Math.max(y,rc.bottom);
   });
   if(y){
    var curTop=parseFloat(t.style.top)||0;
    if(y+6>curTop)t.style.setProperty('top',Math.round(y+6)+'px','important');
   }
  }catch(e){}
  return r;
 };
}

/* Ruhiger Sensor-Signal-Hinweis (#sensWarn) bei echten Sensoren (> 8 s kein Paket) */
var SENS1640={STALE_MS:8000,seen:{power:null,hr:null}};
function sensRealLatest1640(kind){
 var best=0,bestSrc='';
 var bucket=SRC&&SRC[kind];
 if(bucket){
  for(var k in bucket){
   if(k==='sim'||k==='vpow')continue;
   var e=bucket[k];
   if(e&&typeof e.t==='number'&&e.t>best){best=e.t;bestSrc=k}
  }
 }
 var s=SENS1640.seen[kind];
 if(s&&typeof s.t==='number'&&s.t>best){best=s.t;bestSrc=s.src}
 return best>0?{t:best,src:bestSrc}:null;
}
function hideSensWarn1640(){
 var el=document.getElementById('sensWarn');
 if(el&&el.classList.contains('show'))el.classList.remove('show');
}
function updSensWarn1640(nowOverride){
 var el=document.getElementById('sensWarn');
 if(!el)return;
 if(curScreen!=='ride'||!R||R.ended||sim.on||(R.cfg&&R.cfg.demo)){hideSensWarn1640();return}
 var now=typeof nowOverride==='number'?nowOverride:performance.now();
 var p=sensRealLatest1640('power'),h=sensRealLatest1640('hr');
 var pStale=!!(p&&(now-p.t)>SENS1640.STALE_MS);
 var hStale=!!(h&&(now-h.t)>SENS1640.STALE_MS);
 if(!pStale&&!hStale){hideSensWarn1640();return}
 var txt=pStale&&hStale?'⚠ Watt- & Puls-Signal fehlt · Neu verbinden':(pStale?'⚠ Watt-Signal fehlt · Neu verbinden':'⚠ Puls-Signal fehlt · Neu verbinden');
 if(el.textContent!==txt)el.textContent=txt;
 el.setAttribute('data-stale',(pStale?'power':'')+(pStale&&hStale?',':'')+(hStale?'hr':''));
 el.classList.add('show');
}
SENS1640.upd=updSensWarn1640;
var _feed1640=feed;
feed=function(kind,src,v){
 var res=_feed1640.apply(this,arguments);
 if(src&&src!=='sim'&&src!=='vpow'&&(kind==='power'||kind==='hr')){
  SENS1640.seen[kind]={src:src,t:performance.now()};
 }
 return res;
};
var _startRide1640=startRide;
startRide=function(){
 var now=performance.now();
 SENS1640.seen={power:null,hr:null};
 ['power','hr'].forEach(function(kind){
  var b=SRC&&SRC[kind];if(!b)return;
  for(var k in b){
   if(k==='sim'||k==='vpow')continue;
   if(b[k]&&now-b[k].t<30000){SENS1640.seen[kind]={src:k,t:b[k].t};break}
  }
 });
 return _startRide1640.apply(this,arguments);
};
var _updHUD1640=updHUD;
updHUD=function(){
 var res=_updHUD1640.apply(this,arguments);
 try{updSensWarn1640()}catch(e){}
 return res;
};
var _show1640=show;
show=function(id){
 var res=_show1640.apply(this,arguments);
 if(id!=='ride')hideSensWarn1640();
 return res;
};
document.addEventListener('click',function(e){
 var btn=e.target&&e.target.closest&&e.target.closest('#sensWarn');
 if(!btn)return;
 e.preventDefault();e.stopPropagation();
 var stale=(btn.getAttribute('data-stale')||'').split(',');
 var tried=false;
 if(typeof BT==='object'&&typeof reconnect==='function'){
  if(stale.indexOf('power')>=0){
   ['cp','ftms'].forEach(function(k){if(BT[k]&&BT[k].dev){BT[k].manual=false;reconnect(k);tried=true}});
  }
  if(stale.indexOf('hr')>=0&&BT.hrm&&BT.hrm.dev){BT.hrm.manual=false;reconnect('hrm');tried=true}
 }
 if(tried){toast('Verbinde Sensor neu …',2600)}
 else{if(R&&!R.paused)R.paused=true;show('sensors')}
});

/* .zwo-Export (Zwift-kompatibles XML inkl. Warmup/SteadyState/Ramp/Cooldown & Cadence) */
function xmlEsc1640(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')}
function workoutToZWO(w){
 if(!w||!Array.isArray(w.steps)||!w.steps.length)throw new Error('Workout hat keine Schritte');
 var lines=['<?xml version="1.0" encoding="UTF-8"?>','<workout_file>','  <author>IndoorWatt</author>','  <name>'+xmlEsc1640(w.name||'IndoorWatt Workout')+'</name>','  <description>'+xmlEsc1640(w.desc||'Erstellt mit IndoorWatt')+'</description>','  <sportType>bike</sportType>','  <workout>'];
 var n=w.steps.length;
 w.steps.forEach(function(s,i){
  var d=Math.max(5,Math.round(+s.d||60));
  var cad=Array.isArray(s.cad)&&s.cad.length===2?s.cad:(Array.isArray(s.c)&&s.c.length===2?s.c:null);
  var cadAttr=cad?(' Cadence="'+Math.round((cad[0]+cad[1])/2)+'" CadenceLow="'+Math.round(cad[0])+'" CadenceHigh="'+Math.round(cad[1])+'"'):'';
  if(Array.isArray(s.p)){
   var p1=clamp(+s.p[0]||.5,.1,3).toFixed(3),p2=clamp(+s.p[1]||.7,.1,3).toFixed(3);
   var tag=(i===0&&+p2>+p1)?'Warmup':((i===n-1&&+p2<+p1)?'Cooldown':'Ramp');
   lines.push('    <'+tag+' Duration="'+d+'" PowerLow="'+p1+'" PowerHigh="'+p2+'"'+cadAttr+'/>');
  }else{
   var pw=clamp(s.p!=null?+s.p:.6,.1,3).toFixed(3);
   lines.push('    <SteadyState Duration="'+d+'" Power="'+pw+'"'+cadAttr+'/>');
  }
 });
 lines.push('  </workout>','</workout_file>');
 return lines.join('\n');
}
function exportZWO(w){
 try{
  var xml=workoutToZWO(w);
  var slug=String((w&&w.name)||'workout').toLowerCase().replace(/[^a-z0-9äöü]+/g,'-').replace(/^-|-$/g,'')||'workout';
  var blob=new Blob([xml],{type:'application/xml;charset=utf-8'});
  var url=URL.createObjectURL(blob);
  var a=document.createElement('a');
  a.href=url;a.download=slug+'.zwo';
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(function(){URL.revokeObjectURL(url)},1500);
  toast('Exportiert: '+slug+'.zwo',2400);
  return xml;
 }catch(err){toast('Export fehlgeschlagen: '+(err&&err.message||err),3500);return null}
}
if(typeof prev1629==='function'){
 var _prev1640=prev1629;
 prev1629=function(){
  var r=_prev1640.apply(this,arguments);
  try{
   var pv=document.getElementById('woPrev');
   if(!pv||pv.style.display==='none')return r;
   var hd=pv.querySelector('.wp-head');
   if(hd&&!document.getElementById('wpZwoExport')){
    var mut=hd.querySelector('.mut');
    var btnHtml='<button type="button" class="wp-zwo" id="wpZwoExport" title="Workout als Zwift-.zwo herunterladen">⬇ .zwo exportieren</button>';
    if(mut)mut.insertAdjacentHTML('afterend',btnHtml);else hd.insertAdjacentHTML('beforeend',btnHtml);
   }
  }catch(e){}
  return r;
 };
}
document.addEventListener('click',function(e){
 var btn=e.target&&e.target.closest&&e.target.closest('#wpZwoExport');
 if(!btn)return;
 e.preventDefault();e.stopPropagation();
 var w=findWo(SEL.mode,SEL.wo[SEL.mode]);
 if(w)exportZWO(w);
});

/* v0.16.41: Intelligenter Indoor-Bike-Hinweis (Widerstand vs. Trittfrequenz) */
function indoorBikeHint1641(diff,target,cadVal,step){
 var cLo=80,cHi=95;
 if(step&&Array.isArray(step.cad)&&step.cad.length>=2&&step.cad[0]>0&&step.cad[1]>0){
  cLo=Math.min(step.cad[0],step.cad[1]);cHi=Math.max(step.cad[0],step.cad[1]);
 }
 var strong=Math.abs(diff)>Math.max(15,(target||0)*0.12);
 if(cadVal>0&&strong){
  if(diff<0)return cadVal<cLo?'↑ schneller treten':'↑ Widerstand +';
  return cadVal>cHi?'↓ ruhiger treten':'↓ Widerstand −';
 }
 return diff<0?'↑ etwas mehr':'↓ etwas ruhiger';
}

