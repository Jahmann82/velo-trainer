/* v0.17.6: Herzfrequenz-Bereich – Zone oder eigener Pulsbereich, PI-Regler für ERG */
function rideCfgFromSel176(sel){
 sel=sel||SEL;
 if(sel.mode==='ftp')return {mode:'erg',route:sel.route,wo:'ramp',ftp:true};
 if(sel.mode==='free')return {mode:'free',route:sel.route,tz:normFreeTz(sel.tz),dur:normFreeDur(sel.dur)};
 if(sel.mode==='hr')return {mode:'hr',route:sel.route,hrz:normHrZone176(sel.hrz),hrCustom:!!sel.hrCustom,hrLo:Math.round(+sel.hrLo||0),hrHi:Math.round(+sel.hrHi||0)};
 return {mode:sel.mode,route:sel.route,wo:sel.wo[sel.mode]};
}
function normHrZone176(z){z=+z||0;return z>=1&&z<=5?z:2}
function hrModeBounds176(){
 if(typeof hasCustomHrBounds==='function'&&hasCustomHrBounds())return getHrBounds(S.maxhr);
 var lthr=Math.round(+S.lthr||0);
 if(lthr>=100)return [Math.ceil(lthr*0.81-1e-9),Math.ceil(lthr*0.90-1e-9),Math.ceil(lthr*0.94-1e-9),Math.ceil(lthr*1.00-1e-9)];
 return typeof hrBoundsFromMax==='function'?hrBoundsFromMax(S.maxhr):getHrBounds(S.maxhr);
}
function hrZoneRange176(z){
 z=normHrZone176(z);
 var b=hrModeBounds176(),max=Math.max(S.maxhr||185,b[3]+8);
 var lo=z===1?Math.max(40,Math.round((b[0]||100)*0.85)):b[z-2];
 var hi=z===5?max:b[z-1]-1;
 if(!(hi>lo))hi=lo+1;
 return {lo:lo,hi:hi,z:z,label:'Z'+z};
}
function hrModeTarget176(){
 if(!R||!R.cfg||R.cfg.mode!=='hr'||R.hrFallback)return null;
 if(R.hrCustom&&R.hrHi>R.hrLo)return {lo:R.hrLo,hi:R.hrHi,z:0,label:R.hrLo+'–'+R.hrHi+' bpm'};
 return hrZoneRange176(R.hrz||R.cfg.hrz||2);
}
var HRCTL176={w:0,integ:0,lastT:0,lastDir:0,min:60,max:280,miss:0,noted:false};
function hrCtrlReset176(w){
 var ftp=S.ftp||220;
 HRCTL176.min=Math.max(40,Math.round(ftp*0.35));
 HRCTL176.max=Math.max(HRCTL176.min+20,Math.round(ftp*1.2));
 HRCTL176.w=clamp(Math.round(w||ftp*0.62),HRCTL176.min,HRCTL176.max);
 HRCTL176.integ=0;HRCTL176.lastT=0;HRCTL176.lastDir=0;HRCTL176.miss=0;HRCTL176.noted=false;
 if(R)R.hrW=HRCTL176.w;
 return HRCTL176.w;
}
function hrCtrlStep176(hr,lo,hi,now){
 now=now||0;hr=+hr||0;
 if(HRCTL176.lastT&&now-HRCTL176.lastT<12000)return HRCTL176.w;
 var step=0;
 if(hr>0&&hr<lo){
  HRCTL176.integ=clamp(HRCTL176.integ+(lo-hr),-24,24);
  step=Math.min(10,Math.max(3,Math.round((lo-hr)*0.35+Math.max(0,HRCTL176.integ)*0.12)));
 }else if(hr>hi){
  HRCTL176.integ=clamp(HRCTL176.integ-(hr-hi),-24,24);
  step=-Math.min(10,Math.max(3,Math.round((hr-hi)*0.35+Math.max(0,-HRCTL176.integ)*0.12)));
 }else{
  HRCTL176.integ*=0.4;
 }
 var dir=step>0?1:step<0?-1:0;
 if(dir&&HRCTL176.lastDir&&dir!==HRCTL176.lastDir)step=dir*Math.max(2,Math.round(Math.abs(step)/2));
 if(dir)HRCTL176.lastDir=dir;
 HRCTL176.w=clamp(HRCTL176.w+step,HRCTL176.min,HRCTL176.max);
 HRCTL176.lastT=now||1;
 if(R)R.hrW=HRCTL176.w;
 return HRCTL176.w;
}
function trainerErgReady176(){var b=typeof BT!=='undefined'&&BT.ftms;return !!(b&&b.control&&b.status==='verbunden')}
function hrHint176(hr,band){
 if(!band||!(hr>0))return '';
 if(hr<band.lo)return 'kräftiger';
 if(hr>band.hi)return 'lockerer';
 return 'halten';
}
function hrModeBegin176(cfg){
 if(!R)return;
 R.hrz=cfg.hrCustom?0:normHrZone176(cfg.hrz);
 R.hrCustom=!!cfg.hrCustom;
 R.hrLo=Math.round(+cfg.hrLo||0);
 R.hrHi=Math.round(+cfg.hrHi||0);
 R.hrFallback=false;
 hrCtrlReset176(Math.round((S.ftp||220)*0.62));
}
function hrModeTick176(dt){
 if(!R||R.ended||!R.cfg||R.cfg.mode!=='hr'||R.paused)return;
 HRCTL176.acc=(HRCTL176.acc||0)+(dt||0.1);
 if(HRCTL176.acc<0.25)return;
 dt=HRCTL176.acc;HRCTL176.acc=0;
 var hr=typeof cur==='function'?cur('hr'):{v:0,src:''};
 if(!(hr.v>0)||!hr.src){
  HRCTL176.miss=(HRCTL176.miss||0)+(dt||0.1);
  if(HRCTL176.miss>=8&&!R.hrFallback){
   R.hrFallback=true;
   if(!HRCTL176.noted){HRCTL176.noted=true;toast('Kein Pulssensor – Pulsregelung aus, freie Fahrt',4200)}
  }
  return;
 }
 HRCTL176.miss=0;
 if(R.hrFallback)return;
 var band=hrModeTarget176();if(!band)return;
 hrCtrlStep176(hr.v,band.lo,band.hi,performance.now());
}
function updHrModeHud176(){
 if(!R||!R.cfg||R.cfg.mode!=='hr')return;
 var band=hrModeTarget176(),sub=document.getElementById('hHrZ'),seg=document.getElementById('hSegNow');
 if(R.hrFallback){
  if(sub&&sub.textContent!=='Kein Pulssensor')sub.textContent='Kein Pulssensor';
  return;
 }
 if(band&&sub){var hrTxt=(band.z?('Z'+band.z+' · '):'')+Math.round(band.lo)+'–'+Math.round(band.hi)+' bpm';if(sub.textContent!==hrTxt)sub.textContent=hrTxt}
 if(!trainerErgReady176()&&band){
  var hr=cur('hr').v,hint=hrHint176(hr,band);
  if(seg&&hint){var base=(seg.textContent||'').replace(/ · (halten|kräftiger|lockerer).*$/,'');var next=base+' · '+hint+(R.hrW?(' · Ziel '+R.hrW+' W'):'');if(seg.textContent!==next)seg.textContent=next}
 }
}
function renderHrSetup176(){
 var wrap=document.getElementById('woWrap'),title=document.getElementById('woTitle'),row=document.getElementById('woRow');
 if(!wrap||!row||SEL.mode!=='hr')return;
 wrap.style.display='block';
 if(title)title.textContent='Herzfrequenz-Bereich';
 if(SEL.hrz==null)SEL.hrz=2;
 var custom=!!SEL.hrCustom,html='';
 for(var z=1;z<=5;z++){
  var rg=hrZoneRange176(z),sel=!custom&&normHrZone176(SEL.hrz)===z;
  html+='<button type="button" class="opt'+(sel?' sel':'')+'" data-hrz="'+z+'" aria-pressed="'+sel+'">Z'+z+(z===2?' · Vorschlag':'')+'<small>'+rg.lo+'–'+rg.hi+' bpm</small></button>';
 }
 var lo=Math.round(+SEL.hrLo||hrZoneRange176(2).lo),hi=Math.round(+SEL.hrHi||hrZoneRange176(2).hi);
 html+='<button type="button" class="opt'+(custom?' sel':'')+'" data-hrcustom="1" aria-pressed="'+custom+'">Eigener Bereich<small>'+lo+'–'+hi+' bpm</small></button>';
 html+='<div class="hr-custom" id="hrCustomBox"'+(custom?'':' hidden')+'><label>von <input id="hrLoIn" type="number" min="60" max="220" value="'+lo+'"></label> <label>bis <input id="hrHiIn" type="number" min="61" max="230" value="'+hi+'"></label></div>';
 row.innerHTML=html;
}
var _renderSetupHr176=renderSetup;
renderSetup=function(){var r=_renderSetupHr176.apply(this,arguments);try{renderHrSetup176()}catch(e){console.error(e)}return r};
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-hrz],[data-hrcustom]');
 if(!b||SEL.mode!=='hr')return;
 e.preventDefault();
 if(b.dataset.hrcustom){SEL.hrCustom=true;var rg=hrZoneRange176(SEL.hrz||2);if(!(SEL.hrHi>SEL.hrLo)){SEL.hrLo=rg.lo;SEL.hrHi=rg.hi}}
 else{SEL.hrCustom=false;SEL.hrz=normHrZone176(b.dataset.hrz)}
 save('vt.sel',SEL);renderSetup();
},true);
document.addEventListener('change',function(e){
 if(!e.target|| (e.target.id!=='hrLoIn'&&e.target.id!=='hrHiIn'))return;
 var lo=Math.round(+document.getElementById('hrLoIn').value||0),hi=Math.round(+document.getElementById('hrHiIn').value||0);
 if(hi>lo&&lo>=60){SEL.hrCustom=true;SEL.hrLo=lo;SEL.hrHi=hi;save('vt.sel',SEL)}
});
var _rideStepHr176=rideStep;
rideStep=function(h){var r=_rideStepHr176.apply(this,arguments);try{hrModeTick176(h)}catch(e){}return r};
var _trainerCtlHr176=trainerCtl;
trainerCtl=function(){
 if(R&&R.cfg&&R.cfg.mode==='hr'&&!R.hrFallback&&R.hrW&&trainerErgReady176()&&!R.paused&&!R.autoPaused){
  var now=performance.now();
  if(Math.abs(R.hrW-tc.lastP)>=3||now-tc.tP>10000){ftmsSetPower(R.hrW);tc.lastP=R.hrW;tc.tP=now;tc.lastG=-99}
  return;
 }
 return _trainerCtlHr176.apply(this,arguments);
};
var _updHudHr176=updHUD;
updHUD=function(){var r=_updHudHr176.apply(this,arguments);try{if(curScreen==='ride')updHrModeHud176()}catch(e){console.error(e)}return r};
window.hrMode176={bounds:hrModeBounds176,zone:hrZoneRange176,target:hrModeTarget176,step:hrCtrlStep176,reset:hrCtrlReset176,ctl:HRCTL176,hint:hrHint176,cfg:rideCfgFromSel176};
