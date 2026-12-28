/* v0.16.42: .tcx-Export (Runden & Notiz), 8-Wochen-Trainingsbalken (#statWeek8Card) & ruhiger Menü-Toast */
function xmlEsc1642(s){
 return String(s==null?'':s)
  .replace(/&/g,'&amp;')
  .replace(/</g,'&lt;')
  .replace(/>/g,'&gt;')
  .replace(/"/g,'&quot;')
  .replace(/'/g,'&apos;');
}
function tcxNotes1642(r){
 var parts=['IndoorWatt'];
 if(r&&r.route)parts.push(String(r.route));
 if(r&&r.ftpTest){
  parts.push('FTP-Test');
 }else if(r&&r.wo){
  var wTxt=String(r.wo);
  if(r.cmp!=null&&isFinite(+r.cmp))wTxt+=' ('+Math.round(+r.cmp)+' %)';
  else if(r.woStars&&r.woStars.total>0){
   var e=Math.round((+r.woStars.earned||0)*2)/2;
   wTxt+=' ('+e+'/'+r.woStars.total+' ★)';
  }
  parts.push(wTxt);
 }
 return parts.join(' · ');
}
function buildTCX(r,sm){
 var samples=Array.isArray(sm)?sm:[];
 var startMs=(r&&r.start&&isFinite(+r.start))?+r.start:((r&&r.date)?new Date(r.date).getTime():Date.now());
 if(!isFinite(startMs))startMs=Date.now();
 var actIso=new Date(startMs).toISOString();
 var hasMultiLaps=!!(r&&Array.isArray(r.laps)&&r.laps.length>=2);
 var lapList=[];
 if(hasMultiLaps){
  var accT=0;
  for(var i=0;i<r.laps.length;i++){
   var l=r.laps[i]||{};
   var st=(l.startT!=null&&isFinite(+l.startT))?Math.max(0,+l.startT):accT;
   var dur=(l.t!=null&&isFinite(+l.t)&&+l.t>0)?+l.t:((l.dur!=null&&isFinite(+l.dur)&&+l.dur>0)?+l.dur:0);
   accT=st+dur;
   lapList.push({
    startT:st,dur:dur,dist:(l.dist!=null&&isFinite(+l.dist))?Math.max(0,+l.dist):null,
    avgP:(l.avgP!=null&&isFinite(+l.avgP))?+l.avgP:null,
    maxP:(l.maxP!=null&&isFinite(+l.maxP))?+l.maxP:null,
    avgHr:(l.avgHr!=null&&isFinite(+l.avgHr))?+l.avgHr:null,
    maxHr:(l.maxHr!=null&&isFinite(+l.maxHr))?+l.maxHr:null,
    avgCad:(l.avgCad!=null&&isFinite(+l.avgCad))?+l.avgCad:null,
    trigger:'Manual'
   });
  }
 }else{
  lapList.push({
   startT:0,
   dur:(r&&r.t!=null&&isFinite(+r.t)&&+r.t>0)?+r.t:samples.length,
   dist:(r&&r.dist!=null&&isFinite(+r.dist))?Math.max(0,+r.dist):null,
   avgP:(r&&r.avgP!=null&&isFinite(+r.avgP))?+r.avgP:null,
   maxP:(r&&r.maxP!=null&&isFinite(+r.maxP))?+r.maxP:null,
   avgHr:(r&&r.avgHr!=null&&isFinite(+r.avgHr))?+r.avgHr:null,
   maxHr:(r&&r.maxHr!=null&&isFinite(+r.maxHr))?+r.maxHr:null,
   avgCad:(r&&r.avgCad!=null&&isFinite(+r.avgCad))?+r.avgCad:null,
   trigger:'Time'
  });
 }
 var xml=[];
 xml.push('<?xml version="1.0" encoding="UTF-8"?>');
 xml.push('<TrainingCenterDatabase xmlns="http://www.garmin.com/xmlschemas/TrainingCenterDatabase/v2" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">');
 xml.push('  <Activities>');
 xml.push('    <Activity Sport="Biking">');
 xml.push('      <Id>'+actIso+'</Id>');
 for(var li=0;li<lapList.length;li++){
  var lp=lapList[li];
  var iFrom=Math.max(0,Math.min(samples.length,Math.round(lp.startT)));
  var iTo=(li===lapList.length-1)?samples.length:Math.max(iFrom,Math.min(samples.length,Math.round(lp.startT+lp.dur)));
  var lsm=samples.slice(iFrom,iTo);
  var pwArr=lsm.map(function(s){return Math.max(0,+s[0]||0)});
  var hrArr=lsm.map(function(s){return Math.max(0,+s[1]||0)});
  var cdArr=lsm.map(function(s){return Math.max(0,+s[2]||0)});
  var spArr=lsm.map(function(s){return Math.max(0,(+s[3]||0)/3.6)});
  var totSec=lp.dur>0?lp.dur:lsm.length;
  var distM=lp.dist!=null?lp.dist:(lsm.length>=2?Math.max(0,(+lsm[lsm.length-1][4]||0)-(+lsm[0][4]||0)):(lsm.length===1?Math.max(0,+lsm[0][4]||0):0));
  var avgP=Math.round((lp.avgP!=null&&lp.avgP>0)?lp.avgP:(pwArr.length?sum(pwArr)/pwArr.length:0));
  var maxP=Math.round((lp.maxP!=null&&lp.maxP>0)?lp.maxP:(pwArr.length?amax(pwArr):0));
  var avgHr=Math.round((lp.avgHr!=null&&lp.avgHr>0)?lp.avgHr:avgNZ(hrArr));
  var maxHr=Math.round((lp.maxHr!=null&&lp.maxHr>0)?lp.maxHr:(hrArr.length?amax(hrArr):0));
  var avgCad=Math.round((lp.avgCad!=null&&lp.avgCad>0)?lp.avgCad:avgNZ(cdArr));
  var maxSpd=spArr.length?amax(spArr):0;
  var kcal=Math.max(0,Math.round((avgP*totSec)/1000));
  var lapIso=new Date(startMs+Math.round(lp.startT*1000)+gapsUpTo(r,iFrom)*1000).toISOString();
  xml.push('      <Lap StartTime="'+lapIso+'">');
  xml.push('        <TotalTimeSeconds>'+Number(totSec).toFixed(1)+'</TotalTimeSeconds>');
  xml.push('        <DistanceMeters>'+Number(distM).toFixed(1)+'</DistanceMeters>');
  if(maxSpd>0)xml.push('        <MaximumSpeed>'+maxSpd.toFixed(2)+'</MaximumSpeed>');
  xml.push('        <Calories>'+kcal+'</Calories>');
  if(avgHr>0)xml.push('        <AverageHeartRateBpm><Value>'+avgHr+'</Value></AverageHeartRateBpm>');
  if(maxHr>0)xml.push('        <MaximumHeartRateBpm><Value>'+maxHr+'</Value></MaximumHeartRateBpm>');
  xml.push('        <Intensity>Active</Intensity>');
  if(avgCad>0)xml.push('        <Cadence>'+avgCad+'</Cadence>');
  xml.push('        <TriggerMethod>'+lp.trigger+'</TriggerMethod>');
  xml.push('        <Track>');
  for(var k=0;k<lsm.length;k++){
   var s=lsm[k],gi=iFrom+k;
   var tpIso=new Date(startMs+(gi+1+gapsUpTo(r,gi))*1000).toISOString();
   var tpAlt=(+s[5]||0).toFixed(1);
   var tpDist=Math.max(0,+s[4]||0).toFixed(1);
   var tpHr=Math.round(+s[1]||0);
   var tpCad=Math.round(+s[2]||0);
   var tpSpd=Math.max(0,(+s[3]||0)/3.6).toFixed(2);
   var tpW=Math.max(0,Math.round(+s[0]||0));
   var tp='          <Trackpoint><Time>'+tpIso+'</Time><AltitudeMeters>'+tpAlt+'</AltitudeMeters><DistanceMeters>'+tpDist+'</DistanceMeters>';
   if(tpHr>0)tp+='<HeartRateBpm><Value>'+tpHr+'</Value></HeartRateBpm>';
   if(tpCad>0)tp+='<Cadence>'+tpCad+'</Cadence>';
   tp+='<Extensions><TPX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><Speed>'+tpSpd+'</Speed><Watts>'+tpW+'</Watts></TPX></Extensions></Trackpoint>';
   xml.push(tp);
  }
  xml.push('        </Track>');
  xml.push('        <Extensions><LX xmlns="http://www.garmin.com/xmlschemas/ActivityExtension/v2"><AvgWatts>'+avgP+'</AvgWatts>'+(maxP>0?'<MaxWatts>'+maxP+'</MaxWatts>':'')+'</LX></Extensions>');
  xml.push('      </Lap>');
 }
 xml.push('      <Notes>'+xmlEsc1642(tcxNotes1642(r))+'</Notes>');
 xml.push('      <Creator xsi:type="Device_t"><Name>IndoorWatt</Name></Creator>');
 xml.push('    </Activity>');
 xml.push('  </Activities>');
 xml.push('</TrainingCenterDatabase>');
 return xml.join('\n');
}
function tcxFor(id){
 var rides=load('vt.rides',[]);
 var r=rides.filter(function(x){return x&&x.id===id})[0];
 if(!r&&window.lastRide&&window.lastRide.id===id)r=window.lastRide;
 var d=id?load('vt.ride.'+id,null):null;
 if(!r||!d)return null;
 return {r:r,xml:buildTCX(r,d.s)};
}
function exportTCX(id){
 var f=tcxFor(id);
 if(!f){toast('Keine Daten für Export');return false}
 var dt=new Date(f.r.start||f.r.date||Date.now()),p=function(v){return (v<10?'0':'')+v};
 var name='indoorwatt_'+dt.getFullYear()+p(dt.getMonth()+1)+p(dt.getDate())+'_'+p(dt.getHours())+p(dt.getMinutes())+'.tcx';
 var url=URL.createObjectURL(new Blob([f.xml],{type:'application/vnd.garmin.tcx+xml'}));
 var a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();
 setTimeout(function(){URL.revokeObjectURL(url)},5000);
 toast('Gespeichert: '+name+' → in Garmin Connect / Strava hochladen',4000);
 return true;
}
var _renderSummary1642=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary1642.apply(this,arguments);
 try{
  var b=document.getElementById('sumTcx');
  if(b){
   var hasD=!!(r&&r.id&&load('vt.ride.'+r.id,null));
   b.disabled=!hasD;
  }
 }catch(e){}
 return res;
};

/* 8-Wochen-Trainingsbalken (#statWeek8Card) */
function isoWeek1642(d){
 var dt=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate()));
 var dn=dt.getUTCDay()||7;
 dt.setUTCDate(dt.getUTCDate()+4-dn);
 var ys=new Date(Date.UTC(dt.getUTCFullYear(),0,1));
 return Math.ceil((((dt-ys)/864e5)+1)/7);
}
var W8_MODE1642=load('vt.w8mode','min')==='tss'?'tss':'min';
function statWeek8Data(now){
 var ref=now?new Date(now):new Date();
 var d0=new Date(ref.getFullYear(),ref.getMonth(),ref.getDate());
 var dow=(d0.getDay()+6)%7;
 var curMon=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()-dow);
 var weeks=[];
 for(var i=0;i<8;i++){
  var ws=new Date(curMon.getFullYear(),curMon.getMonth(),curMon.getDate()-(7-i)*7);
  var we=new Date(ws.getFullYear(),ws.getMonth(),ws.getDate()+7);
  var sun=new Date(we.getTime()-864e5);
  var kw=isoWeek1642(ws);
  weeks.push({
   i:i,kw:kw,label:'KW '+kw,
   range:ws.getDate()+'.'+(ws.getMonth()+1)+'.–'+sun.getDate()+'.'+(sun.getMonth()+1)+'.',
   startMs:ws.getTime(),endMs:we.getTime(),
   min:0,tss:0,rides:0,isCur:i===7
  });
 }
 var rides=load('vt.rides',[]);
 var totalRides=0;
 rides.forEach(function(r){
  if(!r)return;
  var t=r.date?new Date(r.date).getTime():(r.start?+r.start:NaN);
  if(!isFinite(t))return;
  for(var i=0;i<8;i++){
   if(t>=weeks[i].startMs&&t<weeks[i].endMs){
    weeks[i].min+=(+r.t||0)/60;
    weeks[i].tss+=(+r.tss||0);
    weeks[i].rides++;
    totalRides++;
    break;
   }
  }
 });
 weeks.forEach(function(w){w.min=Math.round(w.min);w.tss=Math.round(w.tss)});
 return {weeks:weeks,cur:weeks[7],totalRides:totalRides,mode:W8_MODE1642};
}
/* v0.16.108: Kennzahl dieser Woche vs. Vorwoche (min oder TSS) */
function fmtWeekVsPrev16108(cur,prev,unit){
 var u=unit||'min';
 var d=(+cur||0)-(+prev||0);
 if(d===0)return 'Gegenüber Vorwoche: gleich';
 if(d>0)return 'Gegenüber Vorwoche: '+d+' '+u+' mehr';
 return 'Gegenüber Vorwoche: '+(-d)+' '+u+' weniger';
}
function renderStatWeek8(now){
 var el=document.getElementById('statWeek8Card');if(!el)return;
 var d=statWeek8Data(now);
 var isTss=d.mode==='tss';
 var curVal=isTss?d.cur.tss:d.cur.min;
 var curUnit=isTss?'TSS':'min';
 var fLbl=d.cur.rides===1?'1 Fahrt':(d.cur.rides+' Fahrten');
 var curTxt='Diese Woche: '+curVal+' '+curUnit+' · '+fLbl;
 /* Vorwoche = weeks[6] (8 Balken: Index 0 älteste, 7 aktuelle KW) */
 var prev=d.weeks[6]||{rides:0,min:0,tss:0};
 var cmpHtml=prev.rides>0
  ?('<div class="w8-cmp" id="w8Cmp">'+fmtWeekVsPrev16108(curVal,isTss?prev.tss:prev.min,curUnit)+'</div>')
  :'';
 var html='<div class="w8-top">'
  +'<div class="w8-title"><h2>Letzte 8 Wochen</h2><span class="zc-sub">Kalenderwochen (Mo–So)</span></div>'
  +'<div class="w8-right">'
  +'<span class="w8-cur" id="w8Cur">'+curTxt+'</span>'
  +'<div class="w8-tabs" role="group" aria-label="Wochen-Kennzahl">'
  +'<button type="button" class="w8-tab'+(!isTss?' sel':'')+'" id="w8Min" data-w8mode="min" aria-pressed="'+(!isTss)+'">Minuten</button>'
  +'<button type="button" class="w8-tab'+(isTss?' sel':'')+'" id="w8Tss" data-w8mode="tss" aria-pressed="'+(isTss)+'">TSS</button>'
  +'</div></div></div>'+cmpHtml;
 if(d.totalRides<=0){
  html+='<p class="w8-empty" id="w8Empty">Noch keine Fahrten in den letzten 8 Wochen</p>';
 }else{
  var vals=d.weeks.map(function(w){return isTss?w.tss:w.min});
  var mx=Math.max(1,amax(vals));
  html+='<div class="w8-bars" id="w8Bars">';
  d.weeks.forEach(function(w){
   var v=isTss?w.tss:w.min;
   var pct=v>0?Math.max(6,Math.round(v/mx*100)):0;
   var cls='w8-col'+(w.isCur?' cur':'')+(v<=0?' zero':'');
   var tip=w.label+' ('+w.range+'): '+w.min+' min · '+w.tss+' TSS · '+w.rides+' '+(w.rides===1?'Fahrt':'Fahrten');
   html+='<div class="'+cls+'" title="'+tip+'">'
    +'<span class="w8-val">'+(v>0?v:'·')+'</span>'
    +'<div class="w8-track">'+(v>0?'<div class="w8-bar" style="height:'+pct+'%"></div>':'')+'</div>'
    +'<span class="w8-lbl">'+w.label+'</span>'
    +'</div>';
  });
  html+='</div>';
 }
 el.innerHTML=html;
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-w8mode]');if(!b)return;
 e.preventDefault();
 W8_MODE1642=b.dataset.w8mode==='tss'?'tss':'min';
 save('vt.w8mode',W8_MODE1642);
 renderStatWeek8();
});
var _renderStats1642=renderStats;
renderStats=function(){
 var res=_renderStats1642.apply(this,arguments);
 try{renderStatWeek8()}catch(e){console.error(e)}
 return res;
};

/* Ruhige #toast-Position in Menüs (unten am Bildschirmrand), unverändert im Ride-HUD */
if(typeof toastPos1630==='function'){
 var _toastPos1642=toastPos1630;
 toastPos1630=function(){
  var t=document.getElementById('toast');
  if(!t)return;
  if(curScreen!=='ride'){
   t.classList.add('toast-menu');
   t.style.removeProperty('top');
   return;
  }
  t.classList.remove('toast-menu');
  t.style.removeProperty('bottom');
  return _toastPos1642.apply(this,arguments);
 };
}
var _show1642=show;
show=function(id){
 var res=_show1642.apply(this,arguments);
 try{
  var t=document.getElementById('toast');
  if(t&&typeof toastPos1630==='function')toastPos1630();
 }catch(e){}
 return res;
};

