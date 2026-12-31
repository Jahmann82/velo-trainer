/* v0.17.2: schlankes Fahrt-HUD, Segmentleiste, Anstrengung skaliert Ziele und Balken */
function rideInt172(){if(R&&isFinite(R.int)&&R.int>0)return R.int;return clamp(+(SEL&&SEL.int)||1,.4,1.5)}
function setRideInt172(v){v=clamp(+v||1,.4,1.5);if(SEL){SEL.int=v;try{save('vt.sel',SEL)}catch(e){}}if(R&&!R.ended)R.int=v;return v}
function woIntScale172(mode){return (mode|| (R&&R.cfg&&R.cfg.mode) || (SEL&&SEL.mode))==='erg'?rideInt172():1}
function stepPct172(st,frac){if(typeof stepP1629==='function')return stepP1629(st,frac==null?.5:frac);if(!st)return .5;if(st.p!=null)return Array.isArray(st.p)?(frac==null?(st.p[0]+st.p[1])/2:st.p[0]+(st.p[1]-st.p[0])*frac):st.p;if(st.c){var v=(st.c[0]+st.c[1])/2;return v>105?.85:v<65?.7:.6}return .5}
function stepWatt172(st,frac,mode){if(!st||st.p==null)return 0;return Math.round(stepPct172(st,frac)*S.ftp*woIntScale172(mode))}
function barH172(p){return clamp((+p||0)/1.5,.12,1)}
function plannedSegs172(){
 var out=[],intn=rideInt172();
 if(R&&R.wo&&R.wo.def&&R.wo.def.steps&&R.wo.def.steps.length){
  var steps=R.wo.def.steps,t0=0,mode=R.cfg&&R.cfg.mode;
  for(var i=0;i<steps.length;i++){var st=steps[i],p0=stepPct172(st,0)*woIntScale172(mode),p1=stepPct172(st,1)*woIntScale172(mode),w=Math.max(stepWatt172(st,0,mode),stepWatt172(st,1,mode));
   out.push({i:i,n:st.l||('Abschnitt '+(i+1)),a:t0,b:t0+st.d,p0:p0,p1:p1,w:w,col:pZone(Math.max(w,1))[1],kind:'wo'});t0+=st.d}
  return {segs:out,tot:t0||1,pos:R.wo.done?t0:((typeof woStartT==='function'?woStartT(R.wo.i):0)+(R.wo.t||0)),cur:R.wo.done?-1:R.wo.i,unit:'t'}
 }
 var r=R&&R.route;if(!r)return {segs:[],tot:1,pos:0,cur:-1,unit:'s'};
 var L=(typeof routeEffLen1638==='function'?routeEffLen1638(r):r.len)||r.len||1,raw=[],seen={};
 (typeof SEGS!=='undefined'&&SEGS[r.id]||[]).forEach(function(g){raw.push({n:g.n,a:g.a,b:g.b,k:g.k||'Seg'})});
 if(typeof detectClimbs1638==='function')detectClimbs1638(r).forEach(function(c){raw.push({n:c.name||c.n||('Anstieg '+Math.round(c.gain||0)+' Hm'),a:c.startS,b:c.endS,k:'Berg'})});
 raw.sort(function(a,b){return a.a-b.a});
 raw.forEach(function(g,i){var key=Math.round(g.a)+':'+Math.round(g.b);if(seen[key])return;seen[key]=1;
  var mid=(g.a+g.b)/2,gr=Math.abs(gradeAt(r,mid))*100*intn,pct=clamp(.45+gr/18,.35,1.35);
  out.push({i:out.length,n:g.n,a:g.a,b:g.b,p0:pct,p1:pct,w:Math.round(pct*S.ftp),col:typeof routeGradeCol1637==='function'?routeGradeCol1637(gr):pZone(pct*S.ftp)[1],kind:g.k||'rt'})});
 if(!out.length){var n=8,ds=L/n;for(var k=0;k<n;k++){var a=k*ds,b=(k+1)*ds,g2=Math.abs(gradeAt(r,(a+b)/2))*100*intn,pct2=clamp(.45+g2/18,.35,1.35);out.push({i:k,n:'Abschnitt '+(k+1),a:a,b:b,p0:pct2,p1:pct2,w:Math.round(pct2*S.ftp),col:typeof routeGradeCol1637==='function'?routeGradeCol1637(g2):'#3ea6ff',kind:'rt'})}}
 var pos=r.loop?mod(R.s,L):clamp(R.s,0,L),cur=-1;for(var q=0;q<out.length;q++)if(pos>=out[q].a&&pos<=out[q].b){cur=q;break}
 return {segs:out,tot:L,pos:pos,cur:cur,unit:'s'}
}
function drawSegBar172(){
 var pc=document.getElementById('prof');if(!pc||!R)return;
 if(Math.abs(pc.width-pc.clientWidth*DPR)>2||Math.abs(pc.height-pc.clientHeight*DPR)>2)sizeC(pc);
 var x=pc.getContext('2d'),W=pc.width,H=pc.height,plan=plannedSegs172(),segs=plan.segs,tot=plan.tot||1;
 x.clearRect(0,0,W,H);x.fillStyle='rgba(9,14,26,.92)';x.fillRect(0,0,W,H);
 x.strokeStyle='rgba(255,255,255,.18)';x.lineWidth=Math.max(1,H*.04);x.strokeRect(.5,.5,W-1,H-1);
 var hs=[],ws=[];
 segs.forEach(function(s,i){var x0=s.a/tot*W,x1=s.b/tot*W,h0=H*barH172(s.p0),h1=H*barH172(s.p1);
  x.globalAlpha=i===plan.cur?1:.72;x.fillStyle=s.col;x.beginPath();x.moveTo(x0+.5,H);x.lineTo(x0+.5,H-h0);x.lineTo(x1-.5,H-h1);x.lineTo(x1-.5,H);x.closePath();x.fill();
  if(i===plan.cur){x.globalAlpha=1;x.strokeStyle='rgba(255,255,255,.95)';x.lineWidth=Math.max(1.5,H*.08);x.stroke()}
  hs.push(+(((h0+h1)/2)/Math.max(1,H)).toFixed(4));ws.push(s.w)});
 x.globalAlpha=1;var px=clamp(plan.pos/tot,0,1)*W;x.fillStyle='#fff';x.fillRect(px-1.5,0,3,H);
 pc.dataset.n=String(segs.length);pc.dataset.hs=hs.join(',');pc.dataset.ws=ws.join(',');pc.dataset.cur=String(plan.cur);pc.dataset.int=String(Math.round(rideInt172()*100));
 pc.setAttribute('aria-label','Geplante Segmente');
}
function curSegInfo172(){
 var plan=plannedSegs172(),s=plan.cur>=0?plan.segs[plan.cur]:null;
 if(R&&R.wo&&R.wo.def){
  if(R.wo.done)return {name:'Fertig',sub:'Freie Fahrt',w:0,rem:0};
  var st=R.wo.def.steps[R.wo.i],tg=typeof curTarget==='function'?curTarget():{},rem=Math.max(0,(st&&st.d||0)-(R.wo.t||0));
  var w=tg.p||stepWatt172(st,st&&st.d?clamp((R.wo.t||0)/st.d,0,1):.5,R.cfg.mode);
  return {name:(st&&st.l)||('Abschnitt '+(R.wo.i+1)),sub:(w?w+' W · ':'')+fmtT(rem),w:w,rem:rem}
 }
 if(s){var left=Math.max(0,s.b-plan.pos);return {name:s.n,sub:(s.w?s.w+' W · ':'')+(left>=1000?(left/1000).toFixed(1)+' km':Math.round(left)+' m'),w:s.w,rem:left}}
 return {name:(R&&R.route&&R.route.name)||'Freie Fahrt',sub:'unterwegs',w:0,rem:0}
}
function updSegHud172(){
 var nm=document.getElementById('hSegName'),sb=document.getElementById('hSegNow'),lab=document.getElementById('hSegLab');
 if(!nm||!R)return;var inf=curSegInfo172();
 if(lab)lab.textContent='Segment';nm.textContent=inf.name;if(sb)sb.textContent=inf.sub;
 var cad=document.getElementById('hCadSub');if(cad)cad.textContent='U/min';
}
function hideRideExtras172(){
 ['hBots','mini','hWo','woList','woListChip','hCue','hNext','hTz','hDur','climbHud','hSeg','hDraft','hSim','profTg','profTip','hudFocusBtn'].forEach(function(id){var e=document.getElementById(id);if(e){e.style.display='none';e.setAttribute('aria-hidden','true')}});
 ['tHr','tDist','tGrade','tElev'].forEach(function(id){var e=document.getElementById(id);if(e)e.style.display='none'});
}
var _mapsDraw172=mapsDraw;
mapsDraw=function(){var r=_mapsDraw172.apply(this,arguments);try{drawSegBar172()}catch(e){console.error(e)}return r};
var _updHUD172=updHUD;
updHUD=function(){var r=_updHUD172.apply(this,arguments);try{if(curScreen==='ride'){hideRideExtras172();updSegHud172();drawSegBar172()}}catch(e){console.error(e)}return r};
var _adjEffort172=adjEffort;
adjEffort=function(delta){var ok=_adjEffort172.apply(this,arguments);if(ok&&R){SEL.int=R.int;try{save('vt.sel',SEL)}catch(e){}try{drawSegBar172();updSegHud172()}catch(x){}}return ok};
function previewIntHtml172(){var pct=Math.round(rideInt172()*100);return '<div id="woPrevInt" role="group" aria-label="Anstrengung"><span class="wpi-lab">Anstrengung</span><button type="button" data-preint="-10" aria-label="Anstrengung minus 10 Prozent">−</button><span class="wpi-val" id="woPrevIntV">'+pct+' %</span><button type="button" data-preint="10" aria-label="Anstrengung plus 10 Prozent">+</button></div>'}
function applyPrevInt172(){
 var pv=document.getElementById('woPrev');if(!pv||pv.style.display==='none')return;
 if(!document.getElementById('woPrevInt')){var cv=document.getElementById('woPrevCv');if(cv)cv.insertAdjacentHTML('beforebegin',previewIntHtml172());else pv.insertAdjacentHTML('afterbegin',previewIntHtml172())}
 var v=document.getElementById('woPrevIntV');if(v)v.textContent=Math.round(rideInt172()*100)+' %';
 var w=typeof findWo==='function'?findWo(SEL.mode,SEL.wo[SEL.mode]):null;if(!w)return;
 var sc=woIntScale172(SEL.mode),avg=document.getElementById('wpW');
 if(avg&&typeof woStats1629==='function'){var s=woStats1629(w);avg.textContent=Math.round(s.avg*sc)+' / '+Math.round(s.max*sc)+' W'}
 if(prev1629.open){pv.querySelectorAll('.wp-row').forEach(function(row,i){var st=w.steps[i];if(!st)return;var a=stepWatt172(st,0,SEL.mode),b=stepWatt172(st,1,SEL.mode),sp=row.querySelector('.mut');if(sp&&st.p!=null)sp.textContent=fmtT(st.d)+' · '+(a===b?a:a+'→'+b)+' W'})}
 var cv2=document.getElementById('woPrevCv');if(cv2)drawPrevInt172(cv2,w,SEL.mode);
}
function drawPrevInt172(cv,w,mode){
 var dpr=window.devicePixelRatio||1,W=Math.max(50,cv.clientWidth)*dpr,H=Math.max(30,cv.clientHeight)*dpr;cv.width=W;cv.height=H;
 var x=cv.getContext('2d'),st=w.steps||[],tot=woDur(w)||1,sc=woIntScale172(mode),t0=0,hs=[],ws=[];
 x.clearRect(0,0,W,H);
 st.forEach(function(s){var x0=t0/tot*W,x1=(t0+s.d)/tot*W,p0=stepPct172(s,0)*sc,p1=stepPct172(s,1)*sc,w0=stepWatt172(s,0,mode),w1=stepWatt172(s,1,mode);
  x.fillStyle=(typeof stepCol1629==='function'&&mode!=='erg')?stepCol1629(s,mode):pZone(Math.max(w0,w1,1))[1];x.beginPath();x.moveTo(x0+.5*dpr,H);x.lineTo(x0+.5*dpr,H-H*barH172(p0));x.lineTo(x1-.5*dpr,H-H*barH172(p1));x.lineTo(x1-.5*dpr,H);x.closePath();x.fill();
  hs.push(+(((barH172(p0)+barH172(p1))/2)).toFixed(4));ws.push(Math.max(w0,w1));t0+=s.d});
 cv.dataset.n=String(st.length);cv.dataset.hs=hs.join(',');cv.dataset.ws=ws.join(',');cv.dataset.int=String(Math.round(rideInt172()*100));
}
if(typeof prev1629==='function'){var _prev172=prev1629;prev1629=function(){var r=_prev172.apply(this,arguments);try{applyPrevInt172()}catch(e){console.error(e)}return r}}
if(typeof drawPrev1629==='function'){var _drawPrev172=drawPrev1629;drawPrev1629=function(cv,w,mode){var r=_drawPrev172.apply(this,arguments);try{if(cv&&cv.id==='woPrevCv')drawPrevInt172(cv,w,mode)}catch(e){}return r}}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-preint]');if(!b)return;e.preventDefault();e.stopPropagation();
 var pct=Math.round(rideInt172()*100),d=+b.dataset.preint,next=d===0?100:clamp(Math.round((pct+d)/10)*10,40,150);setRideInt172(next/100);if(curScreen==='setup')try{prev1629()}catch(x){}if(R)try{updHUD()}catch(x2){}},true);
var _pauseStats172=typeof updPauseStats1634==='function'?updPauseStats1634:null;
if(_pauseStats172){updPauseStats1634=function(){_pauseStats172();try{var el=document.getElementById('pauseStats');if(!el||!R)return;
 var extra='Distanz '+(R.dist/1000).toFixed(2)+' km · Höhe '+Math.round(R.lastElev||0)+' m · '+Math.round(R.elevGain||0)+' Hm · Steigung '+((gradeAt(R.route,R.s)*100).toFixed(1))+' %';
 var hr=cur('hr').v;if(hr>0)extra+=' · Puls '+Math.round(hr)+' bpm';
 el.insertAdjacentHTML('beforeend','<div class="ps-row2" id="psHudExtra">'+extra+'</div>');
 if(R.bots&&R.bots.length){var rows=R.bots.map(function(b){return escHtml(b.name)+' '+Math.round(b.p)+' W'}).join(' · ');el.insertAdjacentHTML('beforeend','<div class="ps-row2" id="psBots">Fahrer: '+rows+'</div>')}
}catch(e){}}}
var _startRide172=startRide;startRide=function(cfg){var r=_startRide172.apply(this,arguments);try{hideRideExtras172();updSegHud172();drawSegBar172()}catch(e){}return r};
document.addEventListener('vt-elev-ready',function(ev){
 if(!R||R.ended||curScreen!=='ride')return;
 var id=ev&&ev.detail&&ev.detail.id;
 if(id&&R.route&&R.route.id!==id)return;
 try{drawSegBar172();updSegHud172()}catch(e){console.error(e)}
});
window.rideHud172={plannedSegs:plannedSegs172,draw:drawSegBar172,info:curSegInfo172,int:rideInt172,setInt:setRideInt172};
