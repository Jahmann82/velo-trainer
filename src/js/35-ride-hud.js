/* v0.17.2: schlankes Fahrt-HUD, Segmentleiste, Anstrengung skaliert Ziele und Balken */
function rideInt172(){if(R&&isFinite(R.int)&&R.int>0)return R.int;return clamp(+(SEL&&SEL.int)||1,.4,1.5)}
function setRideInt172(v){v=clamp(+v||1,.4,1.5);if(SEL){SEL.int=v;try{save('vt.sel',SEL)}catch(e){}}if(R&&!R.ended)R.int=v;return v}
function woIntScale172(mode){return (mode|| (R&&R.cfg&&R.cfg.mode) || (SEL&&SEL.mode))==='erg'?rideInt172():1}
function stepPct172(st,frac){if(typeof stepP1629==='function')return stepP1629(st,frac==null?.5:frac);if(!st)return .5;if(st.p!=null)return Array.isArray(st.p)?(frac==null?(st.p[0]+st.p[1])/2:st.p[0]+(st.p[1]-st.p[0])*frac):st.p;if(st.c){var v=(st.c[0]+st.c[1])/2;return v>105?.85:v<65?.7:.6}return .5}
function stepWatt172(st,frac,mode){if(!st||st.p==null)return 0;return Math.round(stepPct172(st,frac)*S.ftp*woIntScale172(mode))}
function barH172(p){return clamp((+p||0)/1.5,.12,1)}
var PLANC={key:'',segs:null,tot:1,unit:'s',elev:0},SPDC={};
function planKey172(){return [R&&R.route&&R.route.id,R&&R.wo&&R.wo.def&&(R.wo.def.id||R.wo.def.name),R&&R.cfg&&R.cfg.mode,Math.round(rideInt172()*100),typeof S!=='undefined'?S.ftp:0,R&&R.wo&&R.wo.def&&R.wo.def.steps?R.wo.def.steps.length:0,PLANC.elev].join('|')}
function plannedSegs172(){
 var out=[],intn=rideInt172(),key=planKey172();
 if(PLANC.key===key&&PLANC.segs){
  if(PLANC.unit==='t')return {segs:PLANC.segs,tot:PLANC.tot,pos:R.wo.done?PLANC.tot:((typeof woStartT==='function'?woStartT(R.wo.i):0)+(R.wo.t||0)),cur:R.wo.done?-1:R.wo.i,unit:'t'};
  var rc=R.route,Lc=PLANC.tot,posc=rc.loop?mod(R.s,Lc):clamp(R.s,0,Lc),curc=-1;for(var qc=0;qc<PLANC.segs.length;qc++)if(posc>=PLANC.segs[qc].a&&posc<=PLANC.segs[qc].b){curc=qc;break}
  return {segs:PLANC.segs,tot:Lc,pos:posc,cur:curc,unit:'s'}
 }
 if(R&&R.wo&&R.wo.def&&R.wo.def.steps&&R.wo.def.steps.length){
  var steps=R.wo.def.steps,t0=0,mode=R.cfg&&R.cfg.mode;
  for(var i=0;i<steps.length;i++){var st=steps[i],p0=stepPct172(st,0)*woIntScale172(mode),p1=stepPct172(st,1)*woIntScale172(mode),w=Math.max(stepWatt172(st,0,mode),stepWatt172(st,1,mode));
   var dur=st.d,len=estSpeed174(w,0)*dur,w0=stepWatt172(st,0,mode),w1=stepWatt172(st,1,mode);
   out.push({i:i,n:st.l||('Abschnitt '+(i+1)),a:t0,b:t0+st.d,p0:p0,p1:p1,w:w,w0:w0,w1:w1,len:len,dur:dur,col:pZone(Math.max(w,1))[1],kind:'wo'});t0+=st.d}
  PLANC.key=key;PLANC.segs=out;PLANC.tot=t0||1;PLANC.unit='t';
  return {segs:out,tot:t0||1,pos:R.wo.done?t0:((typeof woStartT==='function'?woStartT(R.wo.i):0)+(R.wo.t||0)),cur:R.wo.done?-1:R.wo.i,unit:'t'}
 }
 var r=R&&R.route;if(!r)return {segs:[],tot:1,pos:0,cur:-1,unit:'s'};
 var L=(typeof routeEffLen1638==='function'?routeEffLen1638(r):r.len)||r.len||1,raw=[],seen={};
 (typeof SEGS!=='undefined'&&SEGS[r.id]||[]).forEach(function(g){raw.push({n:g.n,a:g.a,b:g.b,k:g.k||'Seg'})});
 if(typeof detectClimbs1638==='function')detectClimbs1638(r).forEach(function(c){raw.push({n:c.name||c.n||('Anstieg '+Math.round(c.gain||0)+' Hm'),a:c.startS,b:c.endS,k:'Berg'})});
 raw.sort(function(a,b){return a.a-b.a});
 raw.forEach(function(g,i){var key2=Math.round(g.a)+':'+Math.round(g.b);if(seen[key2])return;seen[key2]=1;
  var mid=(g.a+g.b)/2,gr=Math.abs(gradeAt(r,mid))*100*intn,pct=clamp(.45+gr/18,.35,1.35);
  var w=Math.round(pct*S.ftp),len=Math.max(0,g.b-g.a),dur=len/estSpeed174(w,gradeAt(r,mid)*intn);
  out.push({i:out.length,n:g.n,a:g.a,b:g.b,p0:pct,p1:pct,w:w,len:len,dur:dur,col:typeof routeGradeCol1637==='function'?routeGradeCol1637(gr):pZone(pct*S.ftp)[1],kind:g.k||'rt'})});
 if(!out.length){var n=8,ds=L/n;for(var k=0;k<n;k++){var a=k*ds,b=(k+1)*ds,g2=Math.abs(gradeAt(r,(a+b)/2))*100*intn,pct2=clamp(.45+g2/18,.35,1.35),w2=Math.round(pct2*S.ftp),len2=b-a;out.push({i:k,n:'Abschnitt '+(k+1),a:a,b:b,p0:pct2,p1:pct2,w:w2,len:len2,dur:len2/estSpeed174(w2,gradeAt(r,(a+b)/2)*intn),col:typeof routeGradeCol1637==='function'?routeGradeCol1637(g2):'#3ea6ff',kind:'rt'})}}
 var pos=r.loop?mod(R.s,L):clamp(R.s,0,L),cur=-1;for(var q=0;q<out.length;q++)if(pos>=out[q].a&&pos<=out[q].b){cur=q;break}
 PLANC.key=key;PLANC.segs=out;PLANC.tot=L;PLANC.unit='s';
 return {segs:out,tot:L,pos:pos,cur:cur,unit:'s'}
}
function fmtSegLen174(m){m=Math.max(0,+m||0);return m>=1000?(m/1000).toFixed(m>=10000?1:2)+' km':Math.round(m)+' m'}
function estSpeed174(P,grade){var m=((typeof S!=='undefined'&&S.weight)||75)+((typeof S!=='undefined'&&S.bike)||8),v=7,i,g=isFinite(grade)?grade:0;P=Math.max(+P||0,25);var ck=Math.round(P*2)+'|'+Math.round(g*2000)+'|'+Math.round(m);if(SPDC[ck]!=null)return SPDC[ck];if(typeof physStep!=='function')return 7;for(i=0;i<36;i++)v=physStep(v,P,m,g,1,.3);SPDC[ck]=Math.max(v,1.2);return SPDC[ck]}
function segMeta174(s,unit){var len=s.len,dur=s.dur;if(unit==='t'){dur=s.b-s.a;if(!(len>0))len=estSpeed174(s.w,0)*dur}else{len=s.b-s.a;if(!(dur>0))dur=len/estSpeed174(s.w,0)}return {len:len,dur:dur,lenTxt:fmtSegLen174(len),durTxt:fmtT(dur)}}
function segIntTxt174(s){if(R&&R.cfg&&R.cfg.mode==='hr'&&typeof hrModeTarget176==='function'){var ht=hrModeTarget176();if(ht)return (ht.z?('Z'+ht.z+' · '):'')+Math.round(ht.lo)+'–'+Math.round(ht.hi)+' bpm'}var w0=s.w0!=null?s.w0:s.w,w1=s.w1!=null?s.w1:s.w,p0=Math.round((s.p0||0)*100),p1=Math.round((s.p1||0)*100);if(w0!==w1||p0!==p1)return (w0===w1?w0:Math.min(w0,w1)+'–'+Math.max(w0,w1))+' W · '+(p0===p1?p0:Math.min(p0,p1)+'–'+Math.max(p0,p1))+' %';return s.w+' W · '+p0+' %'}
function noteWoSegS174(){if(!R||!R.wo||!R.wo.def)return;var ss=R.wo.segS||(R.wo.segS=[]);var i=R.wo.done?R.wo.def.steps.length:R.wo.i;if(ss[i]==null)ss[i]=+(R.s||0)}
function graphPlan172(){
 var plan=plannedSegs172(),route=R&&R.route;
 if(plan.unit==='t'&&route){
  noteWoSegS174();
  var L=(typeof routeEffLen1638==='function'?routeEffLen1638(route):route.len)||route.len||1;
  var pos=route.loop?mod(R.s,L):clamp(R.s,0,L),segs=plan.segs,cur=plan.cur,starts=R.wo.segS||[];
  var est=segs.map(function(s){return Math.max(8,s.len||estSpeed174(s.w,0)*(s.dur||1))});
  var mapped=[],i,k,acc=0,doneEst=0,curStart=0,curEnd=L,frac=0;
  if(cur>=0&&segs[cur]){frac=clamp((R.wo.t||0)/(segs[cur].dur||1),0,1);curStart=starts[cur]!=null?starts[cur]:Math.max(0,pos-est[cur]*frac);if(curStart>pos)curStart=pos;curEnd=Math.min(L,Math.max(pos,curStart+est[cur]*(1-frac)));if(curEnd<=pos)curEnd=Math.min(L,pos+1)}
  for(i=0;i<cur;i++)doneEst+=est[i];
  for(i=0;i<segs.length;i++){var s=segs[i],a,b;
   if(cur>=0&&i<cur){
    if(starts[i]!=null&&(starts[i+1]!=null||i+1===cur)){a=starts[i];b=starts[i+1]!=null?starts[i+1]:curStart}
    else{a=doneEst?curStart*(acc/doneEst):0;acc+=est[i];b=doneEst?curStart*(acc/doneEst):0}
   }else if(i===cur){a=curStart;b=curEnd}
   else if(cur<0){a=i?mapped[i-1].b:0;b=Math.min(L,a+est[i])}
   else{var before=0,rest=0;for(k=cur+1;k<i;k++)before+=est[k];for(k=cur+1;k<segs.length;k++)rest+=est[k];
    if(rest>0&&curEnd+rest>L){a=curEnd+(L-curEnd)*(before/rest);b=curEnd+(L-curEnd)*((before+est[i])/rest)}
    else{a=curEnd+before;b=a+est[i]}
   }
   a=clamp(a,0,L);b=clamp(Math.max(a+.5,b),0,L);mapped.push({i:s.i,n:s.n,a:a,b:b,p0:s.p0,p1:s.p1,w:s.w,col:s.col,kind:s.kind})}
  return {segs:mapped,tot:L,pos:pos,cur:cur,unit:'s',axis:'s'}
 }
 if(plan.unit==='t')return {segs:plan.segs,tot:plan.tot,pos:plan.pos,cur:plan.cur,unit:'t',axis:'t'};
 return {segs:plan.segs,tot:plan.tot,pos:plan.pos,cur:plan.cur,unit:'s',axis:'s'}
}
function drawSegBar172(){
 var pc=document.getElementById('prof');if(!pc||!R)return;
 if(!R.prof||!R.prof.img||Math.abs(pc.width-pc.clientWidth*DPR)>2||Math.abs(pc.height-pc.clientHeight*DPR)>2){if(typeof prepCanvases==='function')prepCanvases();else sizeC(pc)}
 if(Math.abs(pc.width-pc.clientWidth*DPR)>2||Math.abs(pc.height-pc.clientHeight*DPR)>2)sizeC(pc);
 var x=pc.getContext('2d'),W=pc.width,H=pc.height,plan=graphPlan172(),segs=plan.segs,tot=plan.tot||1;
 x.clearRect(0,0,W,H);x.fillStyle='rgba(9,14,26,.88)';x.fillRect(0,0,W,H);
 var hs=[],ws=[],cura=0,curb=0;
 segs.forEach(function(s,i){var x0=s.a/tot*W,x1=Math.max(x0+1,s.b/tot*W);
  x.globalAlpha=i===plan.cur?.42:i<plan.cur?.16:.28;x.fillStyle=s.col;x.fillRect(x0,0,x1-x0,H);
  hs.push(+barH172((s.p0+s.p1)/2).toFixed(4));ws.push(s.w);if(i===plan.cur){cura=x0;curb=x1}});
 x.globalAlpha=1;
 var route=R.route,L=route&&((typeof routeEffLen1638==='function'?routeEffLen1638(route):route.len)||route.len)||1;
 if(plan.axis==='s'&&route&&R.prof&&R.prof.y){
  x.beginPath();x.moveTo(0,H);
  for(var px0=0;px0<=W;px0+=Math.max(1,Math.round(W/180))){var ss=px0/W*L;x.lineTo(px0,R.prof.y(elevAt(route,ss)))}
  x.lineTo(W,H);x.closePath();x.fillStyle='rgba(62,166,255,.55)';x.fill();
  x.beginPath();
  for(var px1=0;px1<=W;px1+=Math.max(1,Math.round(W/180))){var ss1=px1/W*L,yy=R.prof.y(elevAt(route,ss1));if(px1)x.lineTo(px1,yy);else x.moveTo(px1,yy)}
  x.strokeStyle='rgba(238,243,255,.92)';x.lineWidth=Math.max(1.5,H*.035);x.stroke();
 }
 var px=clamp((plan.pos||0)/tot,0,1)*W;
 x.fillStyle='#fff';x.fillRect(px-1.5,0,3,H);
 if(plan.axis==='s'&&route&&R.prof&&R.prof.y){x.beginPath();x.arc(px,R.prof.y(elevAt(route,R.s)),Math.max(3,H*.08),0,7);x.fillStyle=myKitCol();x.fill();x.strokeStyle='#fff';x.lineWidth=1.5;x.stroke()}
 pc.dataset.n=String(segs.length);pc.dataset.hs=hs.join(',');pc.dataset.ws=ws.join(',');pc.dataset.cur=String(plan.cur);pc.dataset.int=String(Math.round(rideInt172()*100));
 pc.dataset.graph='elev';pc.dataset.pos=String(Math.round(px));pc.dataset.axis=plan.axis;pc.dataset.cura=String(Math.round(cura));pc.dataset.curb=String(Math.round(curb));
 pc.setAttribute('aria-label','Höhenprofil mit Segmenten');
}
 var SEG174={sig:'',portraitOpen:true,scrollI:-2};
function scrollActSeg174(){
 var body=document.getElementById('woListB'),act=body&&body.querySelector('.wl-row.act');
 if(!body||!act)return;
 var top=act.offsetTop-body.offsetTop,h=act.offsetHeight,view=body.clientHeight;
 if(top<body.scrollTop)body.scrollTop=Math.max(0,top);
 else if(top+h>body.scrollTop+view)body.scrollTop=Math.max(0,top+h-view);
}
function renderSegList174(){
 var list=document.getElementById('woList'),body=document.getElementById('woListB'),chip=document.getElementById('woListChip'),title=document.getElementById('woListT');
 if(!list||!body||!R)return;
 var plan=plannedSegs172(),segs=plan.segs,portrait=typeof portraitPhone==='function'&&portraitPhone();
 var hrSig=R.cfg&&R.cfg.mode==='hr'&&typeof hrModeTarget176==='function'?(function(){var t=hrModeTarget176();return t?('hr'+t.z+':'+t.lo+':'+t.hi):'hr'})():'';
 var sig=[plan.cur,Math.round(rideInt172()*100),S.ftp,segs.length,plan.unit,portrait?1:0,SEG174.portraitOpen?1:0,hrSig,segs.map(function(s){var m=segMeta174(s,plan.unit);return s.n+':'+Math.round(s.w)+':'+Math.round(m.len)+':'+Math.round(m.dur)}).join('|')].join('/');
 if(sig!==SEG174.sig||!body.querySelector('.wl-row[data-w][data-len][data-dur]')){SEG174.sig=sig;
  if(title)title.textContent='Segmente · '+(plan.cur>=0?plan.cur+1:segs.length)+'/'+segs.length;
  body.innerHTML=segs.map(function(s,i){
   var cls=plan.cur<0||i<plan.cur?'done':i===plan.cur?'act':'todo';
   var meta=segMeta174(s,plan.unit);
   var pct=Math.round(((s.p0+s.p1)/2)*100);
   var rem='';
   if(i===plan.cur){var left=Math.max(0,s.b-plan.pos);rem=plan.unit==='t'?(' · noch '+fmtT(left)+' · '+fmtSegLen174(estSpeed174(s.w,0)*left)):(' · noch '+fmtSegLen174(left)+' · '+fmtT(left/estSpeed174(s.w,0)))}
   return '<div class="wl-row '+cls+'" data-i="'+i+'" data-w="'+s.w+'" data-w0="'+(s.w0!=null?s.w0:s.w)+'" data-w1="'+(s.w1!=null?s.w1:s.w)+'" data-pct="'+pct+'" data-pct0="'+Math.round((s.p0||0)*100)+'" data-pct1="'+Math.round((s.p1||0)*100)+'" data-len="'+Math.round(meta.len)+'" data-dur="'+Math.round(meta.dur)+'" style="--zc:'+s.col+'"><span class="zc"></span><span class="st">'+(cls==='done'?'✓':cls==='act'?'▶':String(i+1))+'</span><span class="tx"><span class="nm">'+escHtml(s.n)+'</span><span class="mt">'+meta.lenTxt+' · '+meta.durTxt+' · '+segIntTxt174(s)+rem+'</span></span></div>'}).join('');
 }
 if(plan.cur>=0&&segs[plan.cur]){var ar=list.querySelector('.wl-row.act .mt');if(ar){var s=segs[plan.cur],meta=segMeta174(s,plan.unit),left=Math.max(0,s.b-plan.pos);ar.textContent=meta.lenTxt+' · '+meta.durTxt+' · '+segIntTxt174(s)+' · noch '+(plan.unit==='t'?fmtT(left)+' · '+fmtSegLen174(estSpeed174(s.w,0)*left):fmtSegLen174(left)+' · '+fmtT(left/estSpeed174(s.w,0)))}}
 var open=!portrait||SEG174.portraitOpen;
 list.classList.toggle('show',open||!portrait);
 list.classList.toggle('collapsed',portrait&&!SEG174.portraitOpen);
 if(chip){chip.classList.toggle('show',portrait);chip.classList.toggle('on',portrait&&SEG174.portraitOpen);chip.setAttribute('aria-expanded',portrait&&SEG174.portraitOpen?'true':'false');chip.textContent=(SEG174.portraitOpen?'✕ ':'☰ ')+'Segmente'}
 list.style.top='';list.style.bottom='';list.style.left='';list.style.right='';list.style.width='';list.style.maxHeight='';list.style.display='';list.removeAttribute('aria-hidden');
 if(chip){chip.style.top='';chip.style.bottom='';chip.style.left=''}
 if(open){var actRow=body.querySelector('.wl-row.act');if(actRow){var top=actRow.offsetTop-body.offsetTop,h=actRow.offsetHeight;if(SEG174.scrollI!==plan.cur||top<body.scrollTop-1||top+h>body.scrollTop+body.clientHeight+1){SEG174.scrollI=plan.cur;scrollActSeg174()}}}
}
function curSegInfo172(){
 var plan=plannedSegs172(),s=plan.cur>=0?plan.segs[plan.cur]:null;
 if(R&&R.wo&&R.wo.def){
  if(R.wo.done)return {name:'Fertig',sub:'Freie Fahrt',w:0,rem:0};
  var st=R.wo.def.steps[R.wo.i],tg=typeof curTarget==='function'?curTarget():{},rem=Math.max(0,(st&&st.d||0)-(R.wo.t||0));
  var w=tg.p||stepWatt172(st,st&&st.d?clamp((R.wo.t||0)/st.d,0,1):.5,R.cfg.mode);
  return {name:(st&&st.l)||('Abschnitt '+(R.wo.i+1)),sub:(w?w+' W · ':'')+fmtT(rem),w:w,rem:rem}
 }
 if(s){var left=Math.max(0,s.b-plan.pos),hrSub='';if(R&&R.cfg&&R.cfg.mode==='hr'&&typeof hrModeTarget176==='function'){var ht=hrModeTarget176();if(ht)hrSub=(ht.z?('Z'+ht.z+' · '):'')+Math.round(ht.lo)+'–'+Math.round(ht.hi)+' bpm · '}return {name:s.n,sub:hrSub+(left>=1000?(left/1000).toFixed(1)+' km':Math.round(left)+' m'),w:s.w,rem:left}}
 if(R&&R.cfg&&R.cfg.mode==='hr'&&typeof hrModeTarget176==='function'){var ht0=hrModeTarget176();if(ht0)return {name:(R.route&&R.route.name)||'Pulsfahrt',sub:(ht0.z?('Z'+ht0.z+' · '):'')+Math.round(ht0.lo)+'–'+Math.round(ht0.hi)+' bpm',w:0,rem:0}}
 return {name:(R&&R.route&&R.route.name)||'Freie Fahrt',sub:'unterwegs',w:0,rem:0}
}
function updSegHud172(){
 var nm=document.getElementById('hSegName'),sb=document.getElementById('hSegNow'),lab=document.getElementById('hSegLab');
 if(!nm||!R)return;var inf=curSegInfo172();
 if(lab)lab.textContent='Segment';nm.textContent=inf.name;if(sb)sb.textContent=inf.sub;
 var cad=document.getElementById('hCadSub');if(cad&&!cad.dataset.rng)cad.textContent='U/min';
}
var RNG176={p:[],c:[],h:[],ride:null};
function resetRng176(){RNG176.p=[];RNG176.c=[];RNG176.h=[];RNG176.ride=R}
function smooth176(buf,v,now){buf.push({t:now,v:+v||0});while(buf.length&&now-buf[0].t>3000)buf.shift();var s=0,n=0;for(var i=0;i<buf.length;i++){s+=buf[i].v;n++}return n?s/n:(+v||0)}
function state176(v,lo,hi){if(!(hi>lo))return '';if(v<lo)return 'lo';if(v>hi)return 'hi';return 'ok'}
function markTile176(id,st,sym){var el=document.getElementById(id);if(!el)return;var mk=el.querySelector('.rng-mark');if(!mk){mk=document.createElement('span');mk.className='rng-mark';el.appendChild(mk)}var txt=st==='lo'?'↓':st==='hi'?'↑':st==='ok'?'✓':'';if((el.dataset.rng||'')===(st||'')&&mk.textContent===txt)return;el.classList.remove('rng-ok','rng-lo','rng-hi');if(st){el.classList.add('rng-'+st);el.dataset.rng=st}else{delete el.dataset.rng}mk.textContent=txt;mk.setAttribute('aria-label',st==='lo'?'zu tief':st==='hi'?'zu hoch':st==='ok'?'im Ziel':'');if(sym)mk.title=sym}
function hrZoneBounds176(z){z=+z||0;if(z<1||z>5)return null;var b=typeof getHrBounds==='function'?getHrBounds(S.maxhr):[111,130,148,167];var lo=z===1?0:b[z-2],hi=z===5?(S.maxhr||185)+20:b[z-1]-1;return {lo:lo,hi:hi,z:z}}
function hrTarget176(){
 if(!R)return null;
 var st=R.wo&&!R.wo.done&&R.wo.def&&R.wo.def.steps?R.wo.def.steps[R.wo.i]:null;
 if(st&&st.hr){var hr=st.hr;if(Array.isArray(hr)&&hr.length===2)return {lo:+hr[0],hi:+hr[1]};if(typeof hr==='number')return hrZoneBounds176(hr)}
 if(R.cfg&&R.cfg.mode==='hr'&&!R.hrFallback&&typeof hrModeTarget176==='function')return hrModeTarget176();
 var z=R.hrz||(R.cfg&&R.cfg.hrz)||0;if(R.cfg&&R.cfg.mode==='free'&&z)return hrZoneBounds176(z);
 return null
}
function wattBand176(){
 if(!R||!R.wo||R.wo.done||!R.wo.def)return null;
 if(hrTarget176()&&!(R.wo.def.steps[R.wo.i]&&R.wo.def.steps[R.wo.i].p!=null))return null;
 var st=R.wo.def.steps[R.wo.i];if(!st||st.p==null)return null;
 if(R.cfg&&R.cfg.mode==='cad')return null;
 var mode=R.cfg&&R.cfg.mode,w0=stepWatt172(st,0,mode),w1=stepWatt172(st,1,mode);
 if(w0!==w1){var lo=Math.min(w0,w1),hi=Math.max(w0,w1),pad=Math.max(8,Math.round((lo+hi)/2*0.05));return {lo:lo-pad,hi:hi+pad}}
 var tgt=typeof curTarget==='function'&&curTarget().p||w0,tol=Math.max(10,Math.round(tgt*0.08));
 return {lo:tgt-tol,hi:tgt+tol}
}
function cadBand176(){
 if(!R||!R.wo||R.wo.done||!R.wo.def)return null;
 var st=R.wo.def.steps[R.wo.i];if(!st)return null;
 var c=Array.isArray(st.c)&&st.c.length===2?st.c:(Array.isArray(st.cad)&&st.cad.length===2?st.cad:null);
 if(!c)return null;
 return {lo:c[0]-2,hi:c[1]+2}
}
function updRangeHud176(now){
 if(!R)return;
 if(RNG176.ride!==R)resetRng176();
 now=now||performance.now();
 var hrT=hrTarget176(),wB=wattBand176(),cB=cadBand176();
 var p=typeof cur==='function'?cur('power').v:0,c=typeof cur==='function'?cur('cad').v:0,h=typeof cur==='function'?cur('hr').v:0;
 if(R.pw&&R.pw.length)p=R.pw.reduce(function(a,b){return a+b},0)/R.pw.length;
 var ps=p,cs=smooth176(RNG176.c,c,now),hs=smooth176(RNG176.h,h,now);
 if(!(R.pw&&R.pw.length))ps=smooth176(RNG176.p,p,now);
 if(hrT){markTile176('tPow','');markTile176('tHr',h>0?state176(hs,hrT.lo,hrT.hi):'','Puls')}
 else{markTile176('tPow',wB&&p>0?state176(ps,wB.lo,wB.hi):'','Watt');markTile176('tHr','')}
 markTile176('tCad',cB&&c>0?state176(cs,cB.lo,cB.hi):'','Kadenz');
 var cad=document.getElementById('hCadSub');if(cad&&cad.textContent!=='U/min'){cad.dataset.rng='';cad.textContent='U/min'}
}
function updDistHud176(){
 var tile=document.getElementById('tDist'),val=document.getElementById('hDist');if(!tile||!val||!R)return;
 tile.style.display='';tile.removeAttribute('aria-hidden');
 var distTxt=(R.dist/1000).toFixed(1);if(val.textContent!==distTxt)val.textContent=distTxt;
 var sub=tile.querySelector('.sub');if(!sub)return;
 var r=R.route,left=null;
 if(r){var L=(typeof routeEffLen1638==='function'?routeEffLen1638(r):r.len)||r.len||0;if(L>0)left=r.loop?Math.max(0,L-(typeof mod==='function'?mod(R.s,L):R.s)):Math.max(0,L-R.s)}
 var subTxt=left!=null?('km · noch '+(left/1000).toFixed(1)):'km';if(sub.textContent!==subTxt)sub.textContent=subTxt;
}
function hideRideExtras172(){
 ['mini','hWo','hCue','hNext','hTz','hDur','climbHud','hSeg','hDraft','hSim','profTg','profTip','hudFocusBtn'].forEach(function(id){var e=document.getElementById(id);if(e){e.style.display='none';e.setAttribute('aria-hidden','true')}});
 var hb=document.getElementById('hBots');if(hb){hb.removeAttribute('aria-hidden');if(R&&R.bots&&R.bots.length)hb.style.display='block'}
 ['tGrade','tElev'].forEach(function(id){var e=document.getElementById(id);if(e)e.style.display='none'});
 var hr=document.getElementById('tHr');if(hr){if(hrTarget176()){hr.style.display='';hr.removeAttribute('aria-hidden')}else{hr.style.display='none';hr.setAttribute('aria-hidden','true')}}
 updDistHud176();
}
var _mapsDraw172=mapsDraw;
mapsDraw=function(){var r=_mapsDraw172.apply(this,arguments);try{drawSegBar172()}catch(e){console.error(e)}return r};
function placeRideToast174(){
 var t=document.getElementById('toast');if(!t||curScreen!=='ride')return;
 t.style.setProperty('top','auto','important');
 t.style.setProperty('bottom',(typeof portraitPhone==='function'&&portraitPhone()?'4.5rem':'5.4rem'),'important');
 t.style.removeProperty('height');
}
if(typeof toastPos1630==='function'){var _toastPos174=toastPos1630;toastPos1630=function(){if(curScreen==='ride'){placeRideToast174();return}return _toastPos174.apply(this,arguments)}}
var _updHUD172=updHUD;
var HUDT176=0;
updHUD=function(){var r=_updHUD172.apply(this,arguments);try{if(curScreen==='ride'){var now=performance.now();hideRideExtras172();updSegHud172();if(now-HUDT176>=250){HUDT176=now;updRangeHud176(now)}drawSegBar172();renderSegList174();placeRideToast174()}}catch(e){console.error(e)}return r};
var _adjEffort172=adjEffort;
adjEffort=function(delta){var ok=_adjEffort172.apply(this,arguments);if(ok&&R){SEL.int=R.int;try{save('vt.sel',SEL)}catch(e){}try{SEG174.sig='';drawSegBar172();updSegHud172();renderSegList174()}catch(x){}}return ok};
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
var _startRide172=startRide;startRide=function(cfg){var r=_startRide172.apply(this,arguments);try{if(R&&cfg&&cfg.hrz)R.hrz=+cfg.hrz||0;PLANC.key='';PLANC.segs=null;SEG174.sig='';SEG174.portraitOpen=true;SEG174.scrollI=-2;resetRng176();if(R&&R.wo)R.wo.segS=[+(R.s||0)];hideRideExtras172();updSegHud172();updRangeHud176();drawSegBar172();renderSegList174()}catch(e){}return r};
window.rideHud176={range:updRangeHud176,wattBand:wattBand176,cadBand:cadBand176,hrTarget:hrTarget176,smooth:RNG176};
document.addEventListener('vt-elev-ready',function(ev){
 if(!R||R.ended||curScreen!=='ride')return;
 var id=ev&&ev.detail&&ev.detail.id;
 if(id&&R.route&&R.route.id!==id)return;
 try{PLANC.elev=(PLANC.elev||0)+1;PLANC.key='';PLANC.segs=null;SPDC={};if(typeof prepCanvases==='function')prepCanvases();SEG174.sig='';drawSegBar172();updSegHud172();renderSegList174()}catch(e){console.error(e)}
});
if(typeof updZw1627==='function'){var _updZw174=updZw1627;updZw1627=function(){var r=_updZw174.apply(this,arguments);try{if(curScreen==='ride'&&R)renderSegList174()}catch(e){console.error(e)}return r}}
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('#woListChip,#woListX');if(!t||curScreen!=='ride')return;e.preventDefault();e.stopPropagation();if(typeof e.stopImmediatePropagation==='function')e.stopImmediatePropagation();if(typeof portraitPhone==='function'&&portraitPhone())SEG174.portraitOpen=!SEG174.portraitOpen;SEG174.sig='';renderSegList174()},true);
window.rideHud172={plannedSegs:plannedSegs172,draw:drawSegBar172,info:curSegInfo172,int:rideInt172,setInt:setRideInt172};
