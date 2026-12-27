/* v0.16.37: Live-TSS in ZEIT-Kachel, Routen-Mini-Höhenprofile & aufklappbare Workout-Abschnitte in #detail */
var _tssCache1637={r:null,len:-1,t:-1,ftp:0,lastP:-1,val:0};
function calcLiveTss1637(){
 if(!R)return 0;
 var sm=R.samples||[],len=sm.length,ti=Math.floor(R.t||0),ftp=S.ftp||0,lp=len?sm[len-1][0]:-1;
 if(_tssCache1637.r===R&&_tssCache1637.len===len&&_tssCache1637.t===ti&&_tssCache1637.ftp===ftp&&_tssCache1637.lastP===lp){
  return _tssCache1637.val;
 }
 var pw=sm.map(function(x){return x[0]});
 var NP=np(pw),IF=ftp>0?NP/ftp:0,tss=Math.round(IF*IF*((R.t||0)/3600)*100);
 if(!isFinite(tss)||tss<0)tss=0;
 _tssCache1637={r:R,len:len,t:ti,ftp:ftp,lastP:lp,val:tss};
 return tss;
}
var _updHUD1637=updHUD;
updHUD=function(){
 var res=_updHUD1637.apply(this,arguments);
 try{
  if(R){
   var el=document.getElementById('hLap');
   if(el){
    /* v0.16.80: Untertitel der Zeit-Kachel – Rest/Zeit + optional live TSS (keine Runden mehr) */
    var parts=[],rem=typeof rideRemainSec==='function'?rideRemainSec():null,showRem=R.timeMode==='remain'&&rem!=null;
    if(showRem)parts.push(R.durDone||rem<=0?'Zeit erreicht':'Restzeit');
    else parts.push('Zeit');
    var tss=calcLiveTss1637();
    if(tss>=1)parts.push(tss+' TSS');
    el.textContent=parts.join(' · ');
   }
  }
 }catch(e){}
 return res;
};
function routeGradeCol1637(gPct){
 if(gPct<1.5)return '#3ea6ff';
 if(gPct<4.5)return '#3ddc84';
 if(gPct<7.0)return '#e0c64a';
 if(gPct<10.0)return '#ff8a1f';
 return '#ff4d5e';
}
function routeMiniSvg1637(r){
 if(!r||!r.el||!r.el.length||!(r.len>0))return '';
 var effLen=(r.fin&&r.fin>0&&r.fin<r.len)?r.fin:r.len;
 var K=48,els=new Array(K+1),minE=1e9,maxE=-1e9,i;
 for(i=0;i<=K;i++){
  var s=Math.min(effLen,i/K*effLen);
  var e=elevAt(r,s);
  els[i]=e;
  if(e<minE)minE=e;
  if(e>maxE)maxE=e;
 }
 var rng=Math.max(25,maxE-minE),W=120,H=24;
 var yOf=function(e){return clamp(21.5-((e-minE)/rng)*18,2.5,21.5)};
 var ds=Math.min(50,Math.max(5,effLen/20));
 var polys='',pts=[];
 for(i=0;i<K;i++){
  var x0=i/K*W,x1=(i+1)/K*W;
  var y0=yOf(els[i]),y1=yOf(els[i+1]);
  var sm=(i+.5)/K*effLen;
  var gPct=((elevAt(r,Math.min(effLen,sm+ds))-elevAt(r,Math.max(0,sm-ds)))/(2*ds))*100;
  var col=routeGradeCol1637(gPct);
  var x1p=Math.min(W,x1+.25);
  polys+='<polygon points="'+x0.toFixed(1)+','+H+' '+x0.toFixed(1)+','+y0.toFixed(1)+' '+x1p.toFixed(1)+','+y1.toFixed(1)+' '+x1p.toFixed(1)+','+H+'" fill="'+col+'" fill-opacity="0.82"/>';
  if(i===0)pts.push(x0.toFixed(1)+','+y0.toFixed(1));
  pts.push(x1.toFixed(1)+','+y1.toFixed(1));
 }
 return '<svg class="rt-mini" data-rt-prof="1" viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="none" aria-hidden="true">'+polys+'<polyline points="'+pts.join(' ')+'" fill="none" stroke="rgba(255,255,255,.32)" stroke-width="0.9" stroke-linejoin="round"/></svg>';
}
function decorateRouteProfiles1637(){
 var row=document.getElementById('routeRow');if(!row)return;
 row.querySelectorAll('button[data-route]').forEach(function(btn){
  if(btn.querySelector('.rt-mini'))return;
  var id=btn.getAttribute('data-route'),r=ROUTES[id];
  if(!r)return;
  btn.insertAdjacentHTML('beforeend',routeMiniSvg1637(r));
 });
}
var _renderSetup1637=renderSetup;
renderSetup=function(){
 var res=_renderSetup1637.apply(this,arguments);
 try{decorateRouteProfiles1637()}catch(e){console.error(e)}
 return res;
};
function buildWoSegs1637(r){
 if(!r)return null;
 var lg=Array.isArray(r.woLog)?r.woLog:[];
 var ws=r.woStars&&Array.isArray(r.woStars.blocks)?r.woStars.blocks:[];
 if(!lg.length&&!ws.length)return null;
 var by={},seen={},out=[];
 ws.forEach(function(b){if(b&&b.i!=null)by[b.i]=b});
 lg.forEach(function(b){
  if(!b)return;
  seen[b.i]=1;
  var wb=by[b.i];
  var sk=wb?!!wb.skipped:!!b.skipped;
  var pct=sk?0:(wb&&!wb.skipped?wb.pct:(b.pct||0));
  var st=wb?(wb.skipped?0:wb.stars):(sk?0:starOf(pct));
  var item={i:b.i,name:b.l||('Abschnitt '+(b.i+1)),dur:Math.round(b.d||0),targetW:Math.round(b.tgtP||0),avgW:Math.round(b.avgP||0),pct:Math.round(pct||0),star:st};
  if(sk)item.skipped=true;
  if(b.partial)item.partial=true;
  if(b.isCad&&b.tgtC){item.cad=true;item.tgtC=b.tgtC;item.avgC=Math.round(b.avgC||0)}
  out.push(item);
 });
 ws.forEach(function(b){
  if(!b||seen[b.i])return;
  var sk=!!b.skipped,pct=sk?0:(b.pct||0);
  var item={i:b.i,name:b.name||('Abschnitt '+(b.i+1)),dur:0,targetW:Math.round(b.targetW||0),avgW:Math.round(b.avgW||0),pct:Math.round(pct||0),star:sk?0:(b.stars||0)};
  if(sk)item.skipped=true;
  out.push(item);
 });
 out.sort(function(a,b){return a.i-b.i});
 return out.length?out:null;
}
var _endRide1637=endRide;
endRide=function(keep){
 var res=_endRide1637.apply(this,arguments);
 try{
  if(keep&&window.lastRide){
   var segs=buildWoSegs1637(window.lastRide);
   if(segs&&segs.length){
    window.lastRide.woSegs=segs;
    var h=load('vt.rides',[]);
    for(var k=0;k<h.length;k++){
     if((window.lastRide.id&&h[k].id===window.lastRide.id)||h[k].date===window.lastRide.date){
      h[k].woSegs=segs;
      save('vt.rides',h);
      break;
     }
    }
   }
  }
 }catch(e){console.error(e)}
 return res;
};
function detWoSegHtml1637(r){
 var segs=r&&Array.isArray(r.woSegs)&&r.woSegs.length?r.woSegs:null;
 if(!segs)return '';
 var e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 var fmtS=function(n){var x=Math.round((+n||0)*2)/2;return x%1?x.toFixed(1).replace('.',','):String(x)};
 var earned=0;
 segs.forEach(function(s){if(!s.skipped)earned+=(+s.star||0)});
 var total=segs.length;
 if(r.woStars&&r.woStars.total>0){earned=+r.woStars.earned||earned;total=+r.woStars.total||total}
 var lbl='Workout-Abschnitte ('+fmtS(earned)+'/'+total+' ★)';
 var rows=segs.map(function(s,idx){
  var sk=!!s.skipped;
  var st=sk?0:(s.star!=null?+s.star:starOf(s.pct||0));
  var col=sk?'#59647a':st>=1?'#ffc83d':st>=.5?'#e0b44a':'#7a8599';
  var pc=sk?0:(s.pct!=null?Math.round(+s.pct):Math.round(st>=1?100:st>=.5?60:0));
  var val=s.cad&&s.tgtC
   ?((s.tgtC[0]===s.tgtC[1]?s.tgtC[0]:s.tgtC[0]+'–'+s.tgtC[1])+(sk?' U/min':' → Ø '+(s.avgC||0)+' U/min'))
   :(s.targetW?(sk?(s.targetW+' W'):(s.targetW+' W → Ø '+(s.avgW||0)+' W')):'');
  var bdg=sk?'<span class="wb wb-skip">übersprungen</span>':'<span class="wb '+(pc>=75?'wb-good':pc>=50?'wb-mid':'wb-low')+'">'+pc+' % im Ziel</span>';
  var num=(s.i!=null?s.i:idx)+1;
  return '<div class="we-row wu-row"><span class="we-name"><span class="ws-s" style="color:'+col+'">'+starSvg(st,sk)+'</span> '+e(num+'. '+(s.name||('Abschnitt '+num)))+(s.partial?' (teilw.)':'')+'</span><span class="we-dur">'+(s.dur>0?fmtT(s.dur):'')+'</span><span class="we-val">'+e(val)+'</span><span class="ws-bar"><i style="width:'+pc+'%;background:'+col+'"></i></span>'+bdg+'</div>';
 }).join('');
 return '<div class="card" id="detWoSegCard">'
  +'<button type="button" id="detWoSegBtn" aria-expanded="false" aria-controls="detWoSegList" data-lbl="'+e(lbl)+'">'
  +'<span class="dws-l"><span class="dws-star">★</span><span class="dws-txt">'+e(lbl)+' anzeigen</span></span>'
  +'<span class="dws-chv" aria-hidden="true">▾</span>'
  +'</button>'
  +'<div class="we-list" id="detWoSegList" hidden>'+rows+'</div>'
  +'</div>';
}
var _renderDetail1637=renderDetail;
renderDetail=function(){
 var res=_renderDetail1637.apply(this,arguments);
 try{
  var r=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];
  var el=document.getElementById('detail');
  if(!r||!el)return res;
  var oldCard=el.querySelector('#woEndCard');
  var html=detWoSegHtml1637(r);
  if(html){
   if(oldCard){
    oldCard.outerHTML=html;
   }else{
    var zc=el.querySelector('#detChart')||el.querySelector('#zoneCards');
    if(zc)zc.insertAdjacentHTML('afterend',html);
    else el.insertAdjacentHTML('beforeend',html);
   }
  }
 }catch(e){console.error(e)}
 return res;
};
document.addEventListener('click',function(e){
 var btn=e.target&&e.target.closest&&e.target.closest('#detWoSegBtn');
 if(!btn)return;
 var list=document.getElementById('detWoSegList');
 if(!list)return;
 var open=list.hidden;
 list.hidden=!open;
 btn.setAttribute('aria-expanded',open?'true':'false');
 var lbl=btn.getAttribute('data-lbl')||'Workout-Abschnitte';
 var txt=btn.querySelector('.dws-txt'),chv=btn.querySelector('.dws-chv');
 if(txt)txt.textContent=lbl+(open?' ausblenden':' anzeigen');
 if(chv)chv.textContent=open?'▴':'▾';
});

/* v0.16.38: Live-Anstieg-Streifen (#climbHud) & Trainingsplan-Feinschliff */
function routeEffLen1638(r){
 return (r&&r.fin&&r.fin>0&&r.fin<r.len)?r.fin:(r?r.len:0);
}
function smoothGrade1638(r,s,effLen,loop){
 var w=40;
 var a=loop?s-w:Math.max(0,s-w),b=loop?s+w:Math.min(effLen,s+w);
 var dx=b-a;
 if(dx<1)return 0;
 return ((elevAt(r,b)-elevAt(r,a))/dx)*100;
}
function detectClimbs1638(r){
 if(!r||!r.len)return [];
 if(r._climbs1638)return r._climbs1638;
 var effLen=routeEffLen1638(r),loop=isLoop(r);
 var DS=20,N=Math.max(2,Math.floor(effLen/DS));
 var gr=new Float32Array(N+1),el=new Float32Array(N+1),k;
 for(k=0;k<=N;k++){
  var s=Math.min(effLen,k*DS);
  el[k]=elevAt(r,s);
  gr[k]=smoothGrade1638(r,s,effLen,loop);
 }
 var climbs=[],inC=false,upCnt=0,flatCnt=0,startK=0,peakK=0,peakE=-1e9;
 for(k=0;k<=N;k++){
  if(!inC){
   if(gr[k]>=2.8){
    upCnt++;
    if(upCnt>=3){
     inC=true;
     startK=Math.max(0,k-2);
     peakK=k;peakE=el[k];
     for(var j=startK;j<=k;j++)if(el[j]>peakE){peakE=el[j];peakK=j}
     flatCnt=0;
    }
   }else{upCnt=0}
  }else{
   if(el[k]>peakE){peakE=el[k];peakK=k}
   if(gr[k]<1.2){flatCnt++}else{flatCnt=0}
   if(flatCnt>=6||k===N){
    var s0=startK*DS,s1=Math.min(effLen,peakK*DS);
    var dist=s1-s0,gain=el[peakK]-el[startK];
    if(dist>=250&&gain>=20){
     climbs.push(buildClimbObj1638(r,s0,s1,effLen,loop));
    }
    inC=false;upCnt=0;flatCnt=0;
   }
  }
 }
 r._climbs1638=climbs;
 return climbs;
}
function buildClimbObj1638(r,s0,s1,effLen,loop){
 var K=36,W=180,H=18,els=new Array(K+1),minE=1e9,maxE=-1e9,i;
 for(i=0;i<=K;i++){
  var s=s0+(s1-s0)*(i/K);
  var e=elevAt(r,s);
  els[i]=e;
  if(e<minE)minE=e;
  if(e>maxE)maxE=e;
 }
 var rng=Math.max(12,maxE-minE);
 var yOf=function(e){return clamp((H-1.5)-((e-minE)/rng)*(H-4),2.2,H-1.5)};
 var polys='',pts=[];
 for(i=0;i<K;i++){
  var x0=i/K*W,x1=(i+1)/K*W;
  var y0=yOf(els[i]),y1=yOf(els[i+1]);
  var sm=s0+(s1-s0)*((i+.5)/K);
  var gPct=smoothGrade1638(r,sm,effLen,loop);
  var col=typeof routeGradeCol1637==='function'?routeGradeCol1637(gPct):'#ff8a1f';
  var x1p=Math.min(W,x1+.3);
  polys+='<polygon points="'+x0.toFixed(1)+','+H+' '+x0.toFixed(1)+','+y0.toFixed(1)+' '+x1p.toFixed(1)+','+y1.toFixed(1)+' '+x1p.toFixed(1)+','+H+'" fill="'+col+'" fill-opacity="0.88"/>';
  if(i===0)pts.push(x0.toFixed(1)+','+y0.toFixed(1));
  pts.push(x1.toFixed(1)+','+y1.toFixed(1));
 }
 return {
  id:r.id+':'+Math.round(s0)+':'+Math.round(s1),
  startS:s0,endS:s1,len:s1-s0,
  startE:elevAt(r,s0),endE:elevAt(r,s1),
  gain:Math.max(0,elevAt(r,s1)-elevAt(r,s0)),
  W:W,H:H,yOf:yOf,
  bg:polys+'<polyline points="'+pts.join(' ')+'" fill="none" stroke="rgba(255,255,255,.45)" stroke-width="1" stroke-linejoin="round"/>'
 };
}
function posClimbHud1638(el){
 var y=0;
 var tb=document.querySelector('#ride .hud.topbar');
 if(tb){var tr=tb.getBoundingClientRect();if(tr.height>0)y=Math.max(y,tr.bottom)}
 ['hTz','hDur','hNext'].forEach(function(id){
  var e=document.getElementById(id);
  if(!e)return;
  var cs=getComputedStyle(e);
  if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return;
  var r=e.getBoundingClientRect();
  if(r.height>0)y=Math.max(y,r.bottom);
 });
 var topPx=Math.round((y||96)+8)+'px';
 if(el.style.top!==topPx)el.style.top=topPx;
 /* v0.16.51: Querformat – Streifen links unter die Kopfzeile, damit er den Fahrer in der Mitte nicht verdeckt */
 var land=false;
 try{land=matchMedia('(orientation:landscape) and (max-height:500px)').matches&&!document.body.classList.contains('tv')}catch(e){}
 if(land){
  var leftPx='8px';
  if(el.style.left!==leftPx)el.style.left=leftPx;
  if(el.style.maxWidth!=='46vw')el.style.maxWidth='46vw';
  if(el.style.transform!=='none')el.style.transform='none';
  if(el.style.right)el.style.right='';
 }else{
  if(el.style.left)el.style.left='';
  if(el.style.transform)el.style.transform='';
  if(el.style.maxWidth)el.style.maxWidth='';
 }
}
function hideClimbHud1638(){
 var el=document.getElementById('climbHud');
 if(!el)return;
 if(el.classList.contains('show'))el.classList.remove('show','summit');
}
function updClimbHud1638(){
 var el=document.getElementById('climbHud');
 if(!el)return;
 if(curScreen!=='ride'||!R||!R.route||!R.cfg||R.cfg.mode!=='free'||document.body.classList.contains('wo166')||document.body.classList.contains('hud-focus')){
  hideClimbHud1638();
  return;
 }
 var r=R.route,effLen=routeEffLen1638(r),loop=isLoop(r);
 var s=loop?mod(R.s,effLen):clamp(R.s,0,effLen);
 var climbs=detectClimbs1638(r),now=performance.now();
 var active=null,i;
 for(i=0;i<climbs.length;i++){
  var c=climbs[i];
  if(s>=c.startS&&s<=c.endS){
   var remM=c.endS-s,remHm=Math.max(0,c.endE-elevAt(r,s));
   if(R._climbId1638===c.id||remM>=250||remHm>=20){
    active=c;
    break;
   }
  }
 }
 if(!active&&R._climbObj1638){
  var prev=R._climbObj1638;
  var past=s-prev.endS;
  if(past>0&&past<220){
   R._summitUntil1638=now+3000;
  }
  R._climbObj1638=null;
  R._climbId1638=null;
 }
 if(active){
  R._climbObj1638=active;
  R._climbId1638=active.id;
  R._summitUntil1638=0;
  var remM2=Math.max(0,active.endS-s);
  var curE=elevAt(r,s);
  var remHm2=Math.max(0,active.endE-curE);
  var avgRem=remM2>5?(remHm2/remM2)*100:(active.gain/Math.max(1,active.len)*100);
  var curG=gradeAt(r,R.s)*100;
  var col=typeof routeGradeCol1637==='function'?routeGradeCol1637(curG):'#ff8a1f';
  var frac=clamp((s-active.startS)/Math.max(1,active.len),0,1);
  var px=(frac*active.W).toFixed(1);
  var py=active.yOf(curE).toFixed(1);
  if(el.getAttribute('data-cid')!==active.id||el.classList.contains('summit')){
   el.setAttribute('data-cid',active.id);
   el.classList.remove('summit');
   el.innerHTML='<div class="ch-top"><span class="ch-meta" id="chMeta"></span><span class="ch-cur" id="chCur"></span></div>'
    +'<div class="ch-bar"><svg viewBox="0 0 '+active.W+' '+active.H+'" preserveAspectRatio="none" aria-hidden="true">'
    +active.bg
    +'<rect id="chMask" x="0" y="0" width="'+px+'" height="'+active.H+'" fill="rgba(5,9,18,0.42)"/>'
    +'<line id="chLine" x1="'+px+'" y1="0" x2="'+px+'" y2="'+active.H+'" stroke="#ffffff" stroke-width="1.4"/>'
    +'<circle id="chDot" cx="'+px+'" cy="'+py+'" r="2.7" fill="#ffffff" stroke="#0a101c" stroke-width="0.9"/>'
    +'</svg></div>';
  }
  var mt=document.getElementById('chMeta'),cu=document.getElementById('chCur');
  if(mt)mt.textContent='⛰ Anstieg · noch '+(remM2/1000).toFixed(2)+' km · +'+Math.round(remHm2)+' Hm · Ø '+avgRem.toFixed(1)+' %';
  if(cu){cu.textContent=(curG>=0?'+':'')+curG.toFixed(1)+' %';cu.style.color=col}
  var mk=document.getElementById('chMask'),ln=document.getElementById('chLine'),dt=document.getElementById('chDot');
  if(mk)mk.setAttribute('width',px);
  if(ln){ln.setAttribute('x1',px);ln.setAttribute('x2',px)}
  if(dt){dt.setAttribute('cx',px);dt.setAttribute('cy',py)}
  el.classList.add('show');
  posClimbHud1638(el);
  return;
 }
 if(R._summitUntil1638&&now<R._summitUntil1638){
  if(!el.classList.contains('summit')){
   el.setAttribute('data-cid','summit');
   el.classList.add('summit','show');
   el.innerHTML='<div class="ch-sum">⛰ Gipfel erreicht!</div>';
  }
  posClimbHud1638(el);
  return;
 }
 hideClimbHud1638();
}
var _updHUD1638=updHUD;
updHUD=function(){
 var res=_updHUD1638.apply(this,arguments);
 try{updClimbHud1638()}catch(e){console.error(e)}
 return res;
};
var _show1638=show;
show=function(id){
 var res=_show1638.apply(this,arguments);
 if(id!=='ride')hideClimbHud1638();
 return res;
};
if(typeof setHudFocus==='function'){
 var _setHudFocus1638=setHudFocus;
 setHudFocus=function(on){
  var res=_setHudFocus1638.apply(this,arguments);
  try{if(on)hideClimbHud1638();else if(R)updClimbHud1638()}catch(e){}
  return res;
 };
}

/* Trainingsplan-Feinschliff: sichere Route & Mini-Vorschau für nächste Einheit */
var _planRun1638=planRun;
planRun=function(key){
 if(!ROUTES[SEL.route])SEL.route='coast';
 return _planRun1638.apply(this,arguments);
};
var _renderPlan1638=renderPlan;
renderPlan=function(){
 var res=_renderPlan1638.apply(this,arguments);
 try{
  var pl=planGet();
  if(!pl)return res;
  var rName=(ROUTES[SEL.route]&&ROUTES[SEL.route].name)||(ROUTES.coast&&ROUTES.coast.name)||'';
  var ph=document.querySelector('#planBody .phead');
  if(ph&&rName&&!ph.querySelector('.phead-rt')){
   var bar=ph.querySelector('.pbar');
   var rtHtml='<span class="phead-rt">Route aus Setup: '+rName.replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})+'</span>';
   if(bar)bar.insertAdjacentHTML('beforebegin',rtHtml);else ph.insertAdjacentHTML('beforeend',rtHtml);
  }
  var btn=document.getElementById('planNextBtn');
  var nx=planNext(pl);
  if(btn&&nx&&!btn.closest('.plan-next-card')){
   var wDef=nx.s.k==='ftp'?RAMP():{id:'plan:'+pl.def.id+':'+nx.key,name:nx.s.n,steps:nx.s.steps};
   var svg=typeof miniSvg1629==='function'&&wDef&&wDef.steps?miniSvg1629(wDef,'erg'):'';
   var tss=typeof estWoTss==='function'&&wDef&&wDef.steps?Math.round(estWoTss(wDef.steps)):0;
   var wrap=document.createElement('div');
   wrap.className='plan-next-card';
   btn.parentNode.insertBefore(wrap,btn);
   wrap.appendChild(btn);
   if(svg||tss){
    var meta=document.createElement('div');
    meta.className='plan-next-meta';
    meta.innerHTML='<span>Woche '+(nx.w+1)+' · '+(nx.s.k==='ftp'?'Rampentest':(wDef.steps.length+' Abschnitte'))+'</span>'+(tss?'<span>~'+tss+' TSS</span>':'');
    wrap.appendChild(meta);
    if(svg)wrap.insertAdjacentHTML('beforeend',svg);
   }
  }
 }catch(e){console.error(e)}
 return res;
};

/* v0.16.39: KOM-Box & Toast kollisionsfrei, Detail-Chart-Fix & aufklappbare Runden-Tabelle */
function hasChartData1639(d){
 if(!d||!Array.isArray(d.s)||!d.s.length)return false;
 for(var i=0;i<d.s.length;i++){
  var s=d.s[i];
  if(Array.isArray(s)&&((+s[0]>0)||(+s[1]>0)))return true;
 }
 return false;
}
function posToast1639(){
 var c=document.getElementById('climbHud');
 var on=!!(c&&c.classList.contains('show'));
 document.body.classList.toggle('climb-on',on);
 if(typeof toastPos1630==='function'){try{toastPos1630()}catch(e){}}
}
if(typeof posClimbHud1638==='function'){
 var _posClimbHud1639=posClimbHud1638;
 posClimbHud1638=function(el){
  var res=_posClimbHud1639.apply(this,arguments);
  try{posToast1639()}catch(e){}
  return res;
 };
}
if(typeof hideClimbHud1638==='function'){
 var _hideClimbHud1639=hideClimbHud1638;
 hideClimbHud1638=function(){
  var res=_hideClimbHud1639.apply(this,arguments);
  try{posToast1639()}catch(e){}
  return res;
 };
}
var _toast1639=toast;
toast=function(m,ms){
 var res=_toast1639.apply(this,arguments);
 try{posToast1639()}catch(e){}
 return res;
};
window.addEventListener('resize',function(){try{posToast1639()}catch(e){}});
document.addEventListener('click',function(e){
 var btn=e.target&&e.target.closest&&e.target.closest('#sumLapsBtn,#detLapsBtn');
 if(!btn)return;
 var listId=btn.getAttribute('aria-controls');
 var list=listId&&document.getElementById(listId);
 if(!list)return;
 var open=btn.getAttribute('aria-expanded')!=='true';
 btn.setAttribute('aria-expanded',open?'true':'false');
 list.hidden=!open;
 var lbl=btn.getAttribute('data-lbl')||'🏁 Runden';
 var sp=btn.querySelector('.laps-l'),chv=btn.querySelector('.laps-chv');
 if(sp)sp.textContent=lbl+(open?' ausblenden':' anzeigen');
 if(chv)chv.textContent=open?'▴':'▾';
});
document.addEventListener('keydown',function(e){
 if(e.key!=='Enter'&&e.key!==' ')return;
 var tt=e.target&&e.target.closest&&e.target.closest('#tTime');
 if(tt&&curScreen==='ride'&&R){e.preventDefault();e.stopPropagation();toggleTimeMode()}
});

