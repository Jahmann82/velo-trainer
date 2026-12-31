/* ---------- Fahrt ---------- */
var BOTW50=[[70,100],[85,120],[120,160]],BOTCAP50=[115,150,250]; /* v0.16.50: Bot-Grundwatt je Stufe und harte Obergrenze (Antritte) */
var R=null,tc={lastP:-1,lastG:-99,tP:0,tG:0};
var BOTN=['Anna','Beat','Chiara','Dario','Elena','Fabio','Gian','Heidi','Ivo','Jana'],BOTC=['#e63946','#2a9df4','#ffd23f','#9b5de5','#06d6a0','#f15bb5','#ff9f1c','#8ecae6','#bc4749','#f4f1de'],LANES=[-1.9,1.7,-1.0,2.3,-2.6,1.0,-.3,2.8,-2.2,.4];
function startRide(cfg){
 var route=ROUTES[cfg.route]||ROUTES.coast;
 R={cfg:cfg,mode:cfg.mode,route:route,s:0,dist:0,v:0,t:0,elevGain:0,lastElev:elevAt(route,0),samples:[],sAcc:0,pZones:[0,0,0,0,0,0],hZones:[0,0,0,0,0],tz:(cfg.mode==='free'&&!cfg.demo)?normFreeTz(cfg.tz):0,tzIn:0,tzTot:0,tzOutSec:0,tzCueCd:0,tzCueCount:0,tzLastCueDir:null,durMin:(cfg.mode==='free'&&!cfg.demo)?normFreeDur(cfg.dur):0,durDone:false,paused:false,autoPaused:false,idleSec:0,hasPedaled:false,ended:false,draft:0,ph:0,pw:[],pwBuf:[],drinkNext:S.drinkMin>0?S.drinkMin*60:0,drinkCue:null,int:clamp(+(cfg.int!=null?cfg.int:(SEL&&SEL.int))||1,.4,1.5),timeMode:'elapsed',head:headAt(route,0),bots:[]};
 if(cfg.mode==='free'&&!cfg.demo){cfg.dur=R.durMin;cfg.tz=R.tz}
 if(!cfg.demo)saveLastCfg(cfg);
 /* v0.16.50: Bots in absoluten Trainingswatt (leicht 70–100, mittel 85–120, stark 120–160 W), unabhängig von der eigenen FTP. Gespeichertes botlvl 0/1/2 bleibt gültig. */
 var lv=BOTW50[S.botlvl]||BOTW50[1];
 for(var i=0;i<S.bots;i++){var f=S.bots>1?lv[0]+(lv[1]-lv[0])*i/(S.bots-1):(lv[0]+lv[1])/2;
  R.bots.push({name:BOTN[i],col:BOTC[i],base:f,mass:62+hash(i+9)*26+8.5,bw:62+hash(i+9)*26,dist:-12+i*7,v:0,lane:LANES[i],phase:hash(i*31)*6.28,ph:0,p:0})}
 if(cfg.mode!=='free'&&cfg.mode!=='hr'){var def=findWo(cfg.mode,cfg.wo);R.wo={def:def,i:0,t:0,ok:0,n:0,done:false,beeped:0,el:0,blk:newWoBlk(),fb:null,log:[]}}
 if(cfg.mode==='hr'&&typeof hrModeBegin176==='function')hrModeBegin176(cfg);
 tc={lastP:-1,lastG:-99,tP:0,tG:0};
 G1610.woI=-1;m2Init();m3Init();syncPwAvgUI();syncTzUI();updDurHUD();show('ride');if(typeof sync3dBtn==='function')sync3dBtn();resize();prepCanvases();
 toast(route.name,2000);
 try{if(navigator.wakeLock)navigator.wakeLock.request('screen').then(function(l){R&&(R.wl=l)}).catch(function(){})}catch(e){}
}
function curTarget(){if(!R||!R.wo||R.wo.done)return{};var st=R.wo.def.steps[R.wo.i],o={label:st.l,step:st};
 if(st.p!=null){var p=Array.isArray(st.p)?st.p[0]+(st.p[1]-st.p[0])*clamp(R.wo.t/st.d,0,1):st.p;o.pct=p;o.p=Math.round(p*S.ftp*(R.cfg.mode==='erg'?R.int:1))}
 if(st.c)o.c=st.c;if(R.cfg.mode==='cad')o.erg=false;return o}
function physStep(v,P,m,grade,cda,dt){var th=Math.atan(grade),g=9.81;
 var F=P/Math.max(v,1.5)-m*g*Math.sin(th)-m*g*Math.cos(th)*.004-.5*1.225*.32*cda*v*v;
 v+=F/(m*1.04)*dt;if(v<0)v=0;
 /* v0.16.80: bei pedallender Leistung immer etwas Vortrieb – auch an steilen Rampen (Brienz u. ä.), kein Stillstand bei 100–110 W */
 if(P>=25){var crawl=Math.min(1.65,0.35+P/250);if(v<crawl)v=crawl}
 return v}
function draftOf(my,others,L){var best=0;for(var i=0;i<others.length;i++){var gap=mod(others[i]-my,L);if(gap>.4&&gap<10){var f=gap<2.5?.3:.3*(10-gap)/7.5;if(f>best)best=f}}return best}
function rideStep(h){
 var P=cur('power').v,C=cur('cad').v,H=cur('hr').v,rt=R.route,L=rt.len;
 var apSec=normAutoPause(S.autoPause),isNorm=!(R.cfg&&R.cfg.demo)&&!R.demo&&!R.paused&&!R.ended;
 if(isNorm&&apSec>0){
  if(P>=15||C>=20){
   R.hasPedaled=true;R.idleSec=0;
   if(R.autoPaused){R.autoPaused=false;if(typeof updNext1611==='function')updNext1611()}
  }else if(P>0||C>0){
   R.hasPedaled=true;
   if(!R.autoPaused)R.idleSec=0;
  }else{
   if(R.autoPaused)return;
   if(R.hasPedaled||R.t>=3){
    R.idleSec=(R.idleSec||0)+h;
    if(R.idleSec>=apSec){R.autoPaused=true;if(typeof updNext1611==='function')updNext1611();return}
   }
  }
  if(R.autoPaused)return;
 }else if(R.autoPaused){
  R.autoPaused=false;R.idleSec=0;if(typeof updNext1611==='function')updNext1611();
 }
 var g=gradeAt(rt,R.s),bd=R.bots.map(function(b){return b.dist});
 /* v0.16.81: Anstrengung (R.int) skaliert die virtuelle Steigung in der freien Fahrt – tiefere % = leichter */
 var gEff=(R.cfg&&R.cfg.demo)?g:g*(R.int||1);
 R.pw.push(P);if(R.pw.length>Math.max(1,Math.round(3/h)))R.pw.shift();R.p3=R.pw.reduce(function(a,b){return a+b},0)/R.pw.length;
 R.pwBuf=R.pwBuf||[];R.pwBuf.push({t:R.t+h,p:P});while(R.pwBuf.length>1&&((R.t+h-R.pwBuf[0].t)>10.5||R.pwBuf.length>1200))R.pwBuf.shift();
 R.draft=draftOf(R.dist,bd,L);
 R.v=physStep(R.v,P,S.weight+S.bike,gEff,1-R.draft,h);
 if(R.cfg.demo){var dv=DEMO.kmh/3.6;R.v+=(dv-R.v)*Math.min(1,h*1.5)} /* v0.16.1: Demo-Tempo */
 R.dist+=R.v*h;R.s=mod(R.dist,L);
 var e=elevAt(rt,R.s);if(e>R.lastElev)R.elevGain+=e-R.lastElev;R.lastElev=e;
 R.t+=h;R.ph+=C/60*h*2*Math.PI;
 if(!R.paused&&!R.autoPaused&&!R.ended&&h>0){
  var pzi1621=pZone(isFinite(P)&&P>0?P:0)[0]-1;
  R.pZones[pzi1621]=(R.pZones[pzi1621]||0)+h;
  if(isFinite(H)&&H>0){var hzi1621=hZone(H)[0]-1;R.hZones[hzi1621]=(R.hZones[hzi1621]||0)+h;}
  if(R.tz&&R.cfg&&R.cfg.mode==='free'){
   var tb1623=tzBounds(R.tz);
   if(tb1623){
    var pChk1623=(R.p3!=null&&isFinite(R.p3))?R.p3:(isFinite(P)?P:0);
    R.tzTot=(R.tzTot||0)+h;
    var inTz1625=(pChk1623>=tb1623.loW&&pChk1623<=tb1623.hiW);
    if(inTz1625){
     R.tzIn=(R.tzIn||0)+h;
     R.tzOutSec=0;
     if(R.tzCueCd>0)R.tzCueCd=Math.max(0,R.tzCueCd-h);
    }else if(isFinite(P)&&P>0){
     if(R.tzCueCd>0)R.tzCueCd=Math.max(0,R.tzCueCd-h);
     R.tzOutSec=(R.tzOutSec||0)+h;
     if(R.tzOutSec>=10&&!(R.tzCueCd>0)){
      playTzCue(pChk1623<tb1623.loW?'low':'high');
      R.tzCueCd=20;
     }
    }
   }
  }
 }
 if(!(R.cfg&&R.cfg.demo)&&!R.paused&&!R.ended&&S.drinkMin>0){var dStep=S.drinkMin*60;if(!R.drinkNext||R.drinkNext<=0)R.drinkNext=(Math.floor(R.t/dStep)+1)*dStep;if(R.t>=R.drinkNext){var hitMin=Math.round(R.drinkNext/60);while(R.drinkNext<=R.t)R.drinkNext+=dStep;R.drinkCue={min:hitMin,born:performance.now(),shownAt:0,beeped:false}}}
 /* v0.16.77: feste Dauer bei Freier Fahrt – Restzeit im HUD, bei Erreichen Speichern/Beenden */
 if(R.durMin>0&&!R.durDone&&!R.ended&&!(R.cfg&&R.cfg.demo)&&R.cfg&&R.cfg.mode==='free'&&R.t>=R.durMin*60){
  R.durDone=true;beep(990,.5);toast('⏱ Zeit erreicht!',2500);updDurHUD();
  var rrDur=R;setTimeout(function(){if(R===rrDur&&!R.ended)endRide(true)},300);
 }
 for(var i=0;i<R.bots.length;i++){var b=R.bots[i],bg=gradeAt(rt,b.dist);
  var bp=botPower(b,i,bg);
  var oth=[R.dist];for(var j=0;j<R.bots.length;j++)if(j!==i)oth.push(R.bots[j].dist);
  b.v=physStep(b.v,bp,b.mass,bg,1-draftOf(b.dist,oth,L),h);b.dist+=b.v*h;b.p=bp;b.ph+=(80+b.base/20)/60*h*2*Math.PI}
 woStep(h,P,C);m2Step(h,P,C,H);
 R.sAcc+=h;if(R.sAcc>=1){R.sAcc-=1;if(R.gapAcc>=1){R.gaps.push([R.samples.length,Math.round(R.gapAcc)]);R.gapAcc=0}R.samples.push([Math.round(P),Math.round(H),Math.round(C),Math.round(R.v*36)/10,Math.round(R.dist),Math.round(e*10)/10,curBal()||0])}
}
function newWoBlk(){return {t:0,pSum:0,cSum:0,tgtSum:0,inT:0,totT:0,inAll:0}}
function canSkipWo(){return !!(R&&!R.ended&&!(R.cfg&&R.cfg.demo)&&R.wo&&!R.wo.done&&R.wo.def&&R.wo.def.steps&&R.wo.i<R.wo.def.steps.length)}
function canPrevWo(){return canSkipWo()}
function prevWoStep(){if(!canPrevWo())return false;var w=R.wo,S2=typeof ws1628==='function'?ws1628():null;
 if(w.blk){w.ok=Math.max(0,(w.ok||0)-(w.blk.inT||0));w.n=Math.max(0,(w.n||0)-(w.blk.totT||0))}
 if(w.t>5||w.i===0){
  w.t=0;w.beeped=0;w.beepKey='';w.blk=newWoBlk();
  if(S2){S2.cur=null;S2.blocks=S2.blocks.filter(function(x){return x.i!==w.i});var t0=typeof woStartT==='function'?woStartT(w.i):0;S2.trace=S2.trace.filter(function(pt){return pt[0]<t0});S2.accT=0;S2.accP=0}
  w.fb={txt:'⏮ Abschnitt neu gestartet',cls:'fb-skip',until:performance.now()+2200};
  toast('Abschnitt neu gestartet',1800);
 }else{
  var pi=w.i-1;
  w.log=(w.log||[]).filter(function(e){return e&&e.i<pi});
  if(S2){S2.blocks=S2.blocks.filter(function(x){return x.i<pi});S2.cur=null;var t1=typeof woStartT==='function'?woStartT(pi):0;S2.trace=S2.trace.filter(function(pt){return pt[0]<t1});S2.accT=0;S2.accP=0}
  w.i=pi;w.t=0;w.beeped=0;w.beepKey='';w.blk=newWoBlk();
  var ps=w.def.steps[pi],nm=(ps&&ps.l)||('Abschnitt '+(pi+1));
  w.fb={txt:'⏮ Zurück: '+nm,cls:'fb-skip',until:performance.now()+2200};
  toast('Zurück: '+nm,2000);
 }
 if(typeof G1610!=='undefined')G1610.woI=-1;cue(0,0);
 if(S.sound!==0&&S.snd!==0&&!(typeof AU!=='undefined'&&AU.mute))beep(660,.08);
 if(typeof zwPulse1629==='function')zwPulse1629();
 if(typeof ZW1627!=='undefined')ZW1627.sig='';
 if(R.paused)pause(false);syncBiasUI();updHUD();trainerCtl();return true}
function canBiasWo(){return !!(R&&!R.ended&&!(R.cfg&&R.cfg.demo)&&R.cfg.mode==='erg'&&R.wo&&!R.wo.done&&R.wo.def&&R.wo.def.steps&&R.wo.i<R.wo.def.steps.length)}
/* v0.16.81: Anstrengung in jeder echten Fahrt (nicht nur ERG) – Touch ± und Pfeiltasten */
function canAdjEffort(){return !!(R&&!R.ended&&!(R.cfg&&R.cfg.demo)&&!R.demo&&!(R.cd>0))}
function syncBiasUI(){
 var pct=Math.round(((R&&R.int)||1)*100),mod=pct!==100;
 var onWo=canBiasWo(),onAny=canAdjEffort();
 var wb=$('#woBias');
 if(wb){wb.classList.toggle('show',onWo);wb.classList.toggle('mod',onWo&&mod);wb.hidden=!onWo;
  var mv=$('#woBiasV'),mm=$('#woBiasM'),mp=$('#woBiasP');
  if(mv)mv.textContent=pct+' %';if(mm)mm.disabled=!onWo||pct<=40;if(mp)mp.disabled=!onWo||pct>=150;}
 var pb=$('#pauseBias');
 if(pb){pb.classList.toggle('show',onAny);pb.classList.toggle('mod',onAny&&mod);
  var pv=$('#pBiasV'),pm=$('#pBiasM'),pp=$('#pBiasP');
  if(pv)pv.textContent=pct+' %';if(pm)pm.disabled=!onAny||pct<=40;if(pp)pp.disabled=!onAny||pct>=150;}
}
function adjEffort(delta){
 if(!canAdjEffort())return false;
 var curPct=Math.round((R.int||1)*100);
 /* 10er-Schritte (100/90/80/…/40), Reset auf 100; ERG-HUD ±5 bleibt über adjWoBias */
 var step=Math.abs(delta)>=10?10:5;
 var nextPct=delta===0?100:clamp(Math.round((curPct+delta)/step)*step,40,150);
 R.int=nextPct/100;
 var tw='';
 if(canBiasWo()){var tg=curTarget();if(tg&&tg.p)tw=' · Ziel '+tg.p+' W'}
 else if(R.cfg&&R.cfg.mode==='free')tw=' · Steigung '+(Math.round(nextPct))+' %';
 toast('Anstrengung '+nextPct+' %'+tw,1400);
 syncBiasUI();updHUD();trainerCtl();return true;
}
function adjWoBias(delta){
 if(!canBiasWo())return false;
 return adjEffort(delta);
}
function woLogEntry(w,idx,skipped,partial,P,C){
 var st=w.def.steps[idx];if(!st)return null;
 var b=w.blk||newWoBlk(),bt=b.t>0?b.t:0;
 var isCad=R.cfg.mode==='cad'&&!!st.c;
 var tgtP=bt>0&&b.tgtSum>0?Math.round(b.tgtSum/bt):(st.p!=null?Math.round((Array.isArray(st.p)?(st.p[0]+st.p[1])/2:st.p)*S.ftp*(R.cfg.mode==='erg'?(R.int||1):1)):0);
 var avgP=bt>0?Math.round(b.pSum/bt):(isFinite(P)?Math.round(P):0);
 var avgC=bt>0?Math.round(b.cSum/bt):(isFinite(C)?Math.round(C):0);
 var pct=null;
 if(!skipped){
  var raw=b.totT>0?Math.round(b.inT/b.totT*100):(bt>0?Math.round(b.inAll/bt*100):100);
  pct=clamp(isFinite(raw)?raw:0,0,100);
 }
 return {i:idx,l:st.l||('Intervall '+(idx+1)),d:Math.round(skipped?bt:(bt>0?bt:st.d)),planD:Math.round(st.d),isCad:isCad,tgtP:tgtP,tgtC:st.c?[st.c[0],st.c[1]]:null,avgP:avgP,avgC:avgC,pct:pct,skipped:!!skipped,partial:!!partial};
}
function skipWoStep(){if(!canSkipWo())return false;var w=R.wo;if(!w.log)w.log=[];
 var ent=woLogEntry(w,w.i,true,false,R.p3,cur('cad').v);if(ent)w.log.push(ent);
 w.i++;w.t=0;w.beeped=0;w.beepKey='';w.blk=newWoBlk();if(typeof G1610!=='undefined')G1610.woI=-1;cue(0,0);
 w.fb={txt:'⏭ Intervall übersprungen',cls:'fb-skip',until:performance.now()+2500};
 if(w.i>=w.def.steps.length){w.done=true;w.doneSaid=true;if(!(typeof AU!=='undefined'&&AU.mute))beep(990,.4);toast('Workout beendet · Weiter in freier Fahrt',3000)}
 else{if(!(typeof AU!=='undefined'&&AU.mute))beep(820,.1);if(typeof zwPulse1629==='function')zwPulse1629()}
 if(R.paused)pause(false);syncBiasUI();updHUD();trainerCtl();return true}
function woStep(h,P,C){var w=R.wo;if(!w||w.done)return;var st=w.def.steps[w.i];w.t+=h;w.el+=h;
 if(!w.blk)w.blk=newWoBlk();if(!w.log)w.log=[];
 var pVal=isFinite(P)?P:0,cVal=isFinite(C)?C:0;
 var tg=curTarget();
 w.blk.t+=h;w.blk.pSum+=pVal*h;w.blk.cSum+=cVal*h;w.blk.tgtSum+=(tg.p||0)*h;
 var P3=(R.p3!=null&&isFinite(R.p3))?R.p3:pVal;
 var ok=R.cfg.mode==='erg'?(tg.p?Math.abs(P3-tg.p)<=Math.max(10,tg.p*.1):true):(tg.c?(cVal>=tg.c[0]-2&&cVal<=tg.c[1]+2):true);
 if(ok)w.blk.inAll+=h;
 if(w.t>5){w.n+=h;w.blk.totT+=h;if(ok){w.ok+=h;w.blk.inT+=h}}
 var sec=Math.ceil(st.d-w.t);if(sec<=3&&sec>=1){var ck=w.i+':'+sec;if(w.beepKey!==ck){w.beepKey=ck;w.beeped=sec;if(S.sound!==0&&S.snd!==0&&!(typeof AU!=='undefined'&&AU.mute))beep(sec===1?880:660,.07)}}
 if(w.t>=st.d){
  var ent=woLogEntry(w,w.i,false,false,P3,cVal);if(ent)w.log.push(ent);
  var pct=ent?ent.pct:100,avgP=ent?ent.avgP:Math.round(P3),avgC=ent?ent.avgC:Math.round(cVal);
  var fbCls=pct>=80?'fb-good':pct>=50?'fb-mid':'fb-low';
  var lbl=(st.l||'Intervall').replace(/[<>&]/g,'');
  var isCad=R.cfg.mode==='cad'&&!!st.c;
  var fbTxt=isCad?('✓ '+lbl+' · Ø '+avgC+' U/min · '+pct+' % im Ziel'):('✓ '+lbl+' · Ø '+avgP+' W · '+pct+' % im Ziel');
  w.fb={txt:fbTxt,cls:fbCls,until:performance.now()+4000};
  w.blk=newWoBlk();w.i++;w.t=0;w.beeped=0;w.beepKey='';
  if(w.i>=w.def.steps.length){w.done=true;if(!(typeof AU!=='undefined'&&AU.mute))beep(990,.4);toast('Workout geschafft! 🎉 Weiter in freier Fahrt',3500)}
  else{if(!(typeof AU!=='undefined'&&AU.mute))beep(990,.18);if(typeof zwPulse1629==='function')zwPulse1629();else{var n=curTarget();toast(n.label+(n.c?' · '+n.c[0]+'–'+n.c[1]+' U/min':(n.p?' · '+n.p+' W':'')))}}}}
var FREE_TZ={0:{id:0,short:'Aus',name:'Aus',lo:0,hi:0},2:{id:2,short:'Z2',name:'Z2 Grundlage',lo:.56,hi:.75},3:{id:3,short:'Z3',name:'Z3 Tempo',lo:.76,hi:.90},4:{id:4,short:'Z4',name:'Z4 Schwelle',lo:.91,hi:1.05}};
var FREE_TZ_ORD=[0,2,3,4];
function canFreeTz(){return !!(R&&!R.ended&&!(R.cfg&&R.cfg.demo)&&!R.demo&&R.cfg&&R.cfg.mode==='free')}
function tzBounds(z){var d=FREE_TZ[z];if(!d||!d.id)return null;return {d:d,loW:Math.round(S.ftp*d.lo),hiW:Math.round(S.ftp*d.hi)}}
function syncTzUI(){
 var b=$('#pauseTz');
 if(b){
  var ok=canFreeTz();
  b.style.display=ok?'block':'none';
  if(ok){
   var tb=tzBounds(R.tz||0);
   b.textContent=tb?('🎯 Zielzone: '+tb.d.name+' ('+tb.loW+'–'+tb.hiW+' W)'):'🎯 Zielzone: Aus';
  }
 }
 updTzHUD();
}
function setFreeTz(z){
 if(!canFreeTz())return false;
 if(!FREE_TZ[z])z=0;
 R.tz=z;R.tzIn=0;R.tzTot=0;R.tzOutSec=0;R.tzCueCd=0;
 if(R.cfg&&R.cfg.mode==='free'&&!R.cfg.demo){R.cfg.tz=z;saveLastCfg(R.cfg)}
 syncTzUI();
 var tb=tzBounds(z);
 toast(tb?('🎯 Zielzone: '+tb.d.name+' ('+tb.loW+'–'+tb.hiW+' W)'):'🎯 Zielzone: Aus',1800);
 return true;
}
function cycleFreeTz(){
 if(!canFreeTz())return false;
 var idx=FREE_TZ_ORD.indexOf(R.tz||0);
 var next=FREE_TZ_ORD[(idx+1)%FREE_TZ_ORD.length];
 return setFreeTz(next);
}
function rideDurLeft(){if(!R||!(R.durMin>0))return null;return Math.max(0,R.durMin*60-R.t)}
/* v0.16.80: Restzeit für Zeit-Kachel (feste Dauer oder Workout-Rest) */
function rideRemainSec(){
 if(!R||R.ended||(R.cfg&&R.cfg.demo))return null;
 var left=rideDurLeft();
 if(left!=null&&R.cfg&&R.cfg.mode==='free')return left;
 if(R.wo&&!R.wo.done&&R.wo.def&&R.wo.def.steps&&R.wo.i<R.wo.def.steps.length){
  var st=R.wo.def.steps,rem=Math.max(0,(st[R.wo.i].d||0)-(R.wo.t||0));
  for(var i=R.wo.i+1;i<st.length;i++)rem+=(st[i].d||0);
  return rem;
 }
 return null;
}
function toggleTimeMode(){
 if(!R||R.ended)return false;
 var rem=rideRemainSec();
 if(rem==null){R.timeMode='elapsed';toast('Keine Restzeit für diese Fahrt',1400);updHUD();return false}
 R.timeMode=(R.timeMode==='remain')?'elapsed':'remain';
 toast(R.timeMode==='remain'?'Restzeit':'Vergangene Zeit',1200);
 updHUD();return true;
}
function updDurHUD(){
 var el=$('#hDur');if(!el)return;
 var left=rideDurLeft();
 if(left==null||!R||R.ended||(R.cfg&&R.cfg.demo)||!(R.cfg&&R.cfg.mode==='free')){
  el.classList.remove('show','dur-done');el.textContent='';
  document.body.classList.remove('dur1677');
  return;
 }
 var done=!!R.durDone||left<=0;
 el.textContent=done?'⏱ Zeit erreicht':'⏱ noch '+fmtT(left);
 el.className='hud show'+(done?' dur-done':'');
 document.body.classList.add('dur1677');
}
function updTzHUD(pDisp){
 var el=$('#hTz');if(!el)return;
 if(!canFreeTz()||!R.tz){
  el.classList.remove('show','tz-ok','tz-low','tz-high');
  document.body.classList.remove('tz1623');
  return;
 }
 var tb=tzBounds(R.tz);if(!tb){el.classList.remove('show');document.body.classList.remove('tz1623');return}
 if(pDisp==null){var p3=R.pw&&R.pw.length?R.pw.reduce(function(a,b){return a+b},0)/R.pw.length:0;pDisp=normPwAvg(S.pwAvg)===3?p3:powAvg(S.pwAvg)}
 var stCls,stTxt;
 if(pDisp<tb.loW){stCls='tz-low';stTxt='↑ etwas mehr'}
 else if(pDisp>tb.hiW){stCls='tz-high';stTxt='↓ etwas ruhiger'}
 else{stCls='tz-ok';stTxt='✓ im Ziel'}
 var pct=R.tzTot>0?Math.round(R.tzIn/R.tzTot*100):0;
 el.textContent='🎯 Ziel '+tb.d.short+' · '+tb.loW+'–'+tb.hiW+' W · '+stTxt+' · '+pct+' %';
 el.className='hud show '+stCls+(tzPulseUntil1625>performance.now()?' tz-pulse':'');
 document.body.classList.add('tz1623');
}
function updPowZBar(){
 var bar=$('#powZBar');if(!bar||!R||!R.pZones)return;
 var tot=sum(R.pZones),sp=bar.children;
 for(var i=0;i<6&&i<sp.length;i++){
  var w=tot>0?(R.pZones[i]/tot*100):0;
  sp[i].style.width=w.toFixed(1)+'%';
  sp[i].style.background=PZC[i];
 }
}
function canManualLap(){return false} /* v0.16.80: manuelle Runden entfernt */
var tzPulseTm1625=null,tzPulseUntil1625=0;
function playTzCue(dir){
 if(!R)return;
 R.tzCueCount=(R.tzCueCount||0)+1;
 R.tzLastCueDir=dir;
 tzPulseUntil1625=performance.now()+1050;
 var el=$('#hTz');
 if(el){
  el.classList.remove('tz-pulse');
  void el.offsetWidth;
  el.classList.add('tz-pulse');
  clearTimeout(tzPulseTm1625);
  tzPulseTm1625=setTimeout(function(){var e=$('#hTz');if(e&&tzPulseUntil1625<=performance.now())e.classList.remove('tz-pulse')},1100);
 }
 var sndOn=(typeof aOn==='function')?aOn():!!S.sound;
 if(typeof AUD!=='undefined'&&AUD&&AUD.log)AUD.log.push({tzCue:dir,on:sndOn});
 if(!sndOn)return;
 if(typeof tone==='function'){
  if(dir==='low'){tone(440,.085,0);tone(554,.11,.10)}
  else{tone(660,.085,0);tone(523,.11,.10)}
 }else if(typeof beep==='function'){
  beep(dir==='low'?440:660,.085);
 }
}
function pause(on){if(!R)return;R.paused=on;R.autoPaused=false;R.idleSec=0;if(on)R.tzOutSec=0;var sk=$('#woSkip');if(sk)sk.style.display=canSkipWo()?'block':'none';var pl=$('#pauseLap');if(pl)pl.style.display='none';syncBiasUI();syncTzUI();if(typeof updNext1611==='function')updNext1611();$('#pause').classList.toggle('show',on);if(on){if(typeof hideTouchbar1680==='function')hideTouchbar1680();focusFirst($('#pause'))}}
function np(a){if(a.length<30){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:0}var s=0,acc=0,n=0;for(var i=0;i<a.length;i++){s+=a[i];if(i>=30)s-=a[i-30];if(i>=29){acc+=Math.pow(s/30,4);n++}}return Math.pow(acc/n,.25)}
function endRide(keep){if(!R)return;$('#toast').classList.remove('show');R.ended=true;pause(false);updTzHUD();updDurHUD();if(BT.ftms&&BT.ftms.control)ftmsSetGrade(0);try{R.wl&&R.wl.release()}catch(e){}
 if(R.cfg.demo)keep=false; /* v0.16.1: Demo-Fahrten nie speichern */
 if(!keep){R=null;show('home');return}
 var sm=Array.isArray(R.samples)?R.samples:[],pw=sm.map(function(x){return Array.isArray(x)?+x[0]:+(x&&x.p)}).filter(function(v){return isFinite(v)&&v>=0}),hr=sm.map(function(x){return Array.isArray(x)?+x[1]:+(x&&x.hr)}).filter(function(v){return isFinite(v)&&v>0}),cd=sm.map(function(x){return Array.isArray(x)?+x[2]:+(x&&x.cad)}).filter(function(v){return isFinite(v)&&v>0});
 function avg(a){return a.length?a.reduce(function(x,y){return x+y},0)/a.length:0}
 var NP=np(pw),IF=NP/S.ftp,rank=1+R.bots.filter(function(b){return b.dist>R.dist}).length;
 var woLog=null;
 if(R.wo){
  var lg=(R.wo.log||[]).slice();
  if(!R.wo.done&&R.wo.def&&R.wo.def.steps&&R.wo.i<R.wo.def.steps.length&&R.wo.blk&&R.wo.blk.t>=5){
   var pe=woLogEntry(R.wo,R.wo.i,false,true,R.p3,cur('cad').v);if(pe)lg.push(pe);
  }
  if(lg.length)woLog=lg;
 }
 var tzSum=null;
 if(R.cfg&&R.cfg.mode==='free'&&R.tz>0&&R.tzTot>0){
  var tbEnd=tzBounds(R.tz);
  if(tbEnd){
   var tzTotSec=Math.max(1,Math.round(R.tzTot));
   var tzInSec=clamp(Math.round(R.tzIn||0),0,tzTotSec);
   tzSum={z:R.tz,name:tbEnd.d.name,lo:tbEnd.loW,hi:tbEnd.hiW,inSec:tzInSec,totSec:tzTotSec,pct:Math.round(tzInSec/tzTotSec*100)};
  }
 }
 var res={date:new Date(R.endAt||Date.now()).toISOString(),route:R.route.name,mode:R.cfg.mode,wo:R.wo?R.wo.def.name:'',t:Math.round(R.t),dist:Math.round(R.dist),avgSpd:R.t?R.dist/R.t*3.6:0,avgP:Math.round(avg(pw)),maxP:pw.length?amax(pw):0,np:Math.round(NP),avgHr:Math.round(avg(hr)),maxHr:hr.length?amax(hr):0,avgCad:Math.round(avg(cd)),elev:Math.round(R.elevGain),kj:Math.round(pw.reduce(function(x,y){return x+y},0)/1000),tss:Math.round(R.t*NP*IF/(S.ftp*3600)*100),cmp:R.wo&&R.wo.n?Math.round(R.wo.ok/R.wo.n*100):null,woDone:R.wo?R.wo.done:null,woLog:woLog,rank:rank,of:R.bots.length+1};
 if(tzSum)res.tzSum=tzSum;
 if(R.cfg&&R.cfg.mode==='free'&&R.durMin>0)res.dur=R.durMin;
 m2Finish(res,sm);m3Finish(res,sm);var h=load('vt.rides',[]);h.unshift(res);save('vt.rides',h.slice(0,500));
 window.lastRide=res;
 /* Summary-Fehler darf Speichern, Community-Sync und Strava-Upload nicht abbrechen */
 try{renderSummary(res,pw)}catch(e){try{dlog('Summary: '+(e&&e.message||e))}catch(e2){}}
 R=null;show('summary')}

