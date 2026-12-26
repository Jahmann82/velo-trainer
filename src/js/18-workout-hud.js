/* ===== v0.16.27: Zwift-Workout-HUD (Top-Center-Banner + Abschnittsliste) ===== */
var ZW1627={deskOpen:true,mobOpen:false,sig:'',actI:-1,ride:null};
function zw1627Wide(){return window.innerWidth>=900}
function zwEsc(s){return String(s==null?'':s).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})}
function zwStepW(st,frac){if(!st||st.p==null)return 0;var p=Array.isArray(st.p)?(frac==null?(st.p[0]+st.p[1])/2:st.p[0]+(st.p[1]-st.p[0])*frac):st.p;return Math.round(p*S.ftp*(R&&R.cfg.mode==='erg'?(R.int||1):1))}
function zwCadRange(st){if(!st)return null;if(Array.isArray(st.cad)&&st.cad.length===2)return st.cad;if(Array.isArray(st.c)&&st.c.length===2)return st.c;return null}
function zwCadTxt(st){var c=zwCadRange(st);if(!c)return '';return c[0]===c[1]?c[0]+' U/min':c[0]+'–'+c[1]+' U/min'}
function zwWattTxt(st){if(!st||st.p==null)return '';if(Array.isArray(st.p)&&Math.round(st.p[0]*1000)!==Math.round(st.p[1]*1000))return zwStepW(st,0)+'→'+zwStepW(st,1)+' W';return zwStepW(st)+' W'}
/* v0.16.61: Watt- und Kadenz-Ziel immer gemeinsam lesbar (Intervall-Feeling) */
function zwStepTxt(st,forList){if(!st)return '';var parts=[],w=zwWattTxt(st),c=zwCadTxt(st);
 if(R.cfg.mode==='cad'){if(c)parts.push(c);if(w)parts.push(w)}
 else{if(w)parts.push(w);if(c)parts.push(c)}
 return parts.join(' · ')}
/* Live-Ziel wie zbTgt/zbCad (Rampen: aktuelle Watt aus curTarget, nicht p0→p1-Spanne) */
function zwLiveTxt(st,tg){if(!st)return '';var parts=[],c=zwCadTxt(st),cad=R.cfg.mode==='cad';
 if(cad){if(tg&&tg.c)parts.push(tg.c[0]===tg.c[1]?tg.c[0]+' U/min':tg.c[0]+'–'+tg.c[1]+' U/min');else if(c)parts.push(c);if(tg&&tg.p!=null)parts.push(tg.p+' W');else{var w0=zwWattTxt(st);if(w0)parts.push(w0)}}
 else{if(tg&&tg.p!=null)parts.push(tg.p+' W');else{var w1=zwWattTxt(st);if(w1)parts.push(w1)}if(c)parts.push(c)}
 return parts.join(' · ')}
function zwSegLine(name,dur,goal){var parts=[];if(name)parts.push(name);if(dur)parts.push(dur);if(goal)parts.push(goal);return parts.join(' · ')}
/* Chip-Zeile 2: Watt + Kadenz ohne «U/min» – volle Zahlen, kein Ellipsis-Schnitt */
function zwChipGoal(st,tg){var t=tg?zwLiveTxt(st,tg):zwStepTxt(st);return String(t||'').replace(/\s*U\/min/g,'')}
function zwZoneCol(st){if(R.cfg.mode==='cad'&&st.c&&st.p==null){var v=(st.c[0]+st.c[1])/2;return v>105?'#ff8a1f':v<65?'#9b5de5':'#3ea6ff'}var w=st.p==null?0:(Array.isArray(st.p)?Math.max(st.p[0],st.p[1]):st.p)*(R.cfg.mode==='erg'?(R.int||1):1);return pZone(w*S.ftp)[1]}
function zwHideAll(){var l=$('#woList'),c=$('#woListChip');if(l)l.classList.remove('show');if(c)c.classList.remove('show','on')}
function updZw1627(){
 var box=$('#hWo'),list=$('#woList'),chip=$('#woListChip');if(!box||!list||!chip)return;
 var w=R&&R.wo;
 var cdEl=$('#zbCd');if(!w||curScreen!=='ride'){zwHideAll();box.classList.remove('done');if(cdEl){cdEl.classList.remove('on');cdEl.textContent=''}return}
 if(ZW1627.ride!==R){ZW1627.ride=R;ZW1627.mobOpen=false;ZW1627.sig='';ZW1627.actI=-1}
 var steps=w.def.steps||[],n=steps.length,cad=R.cfg.mode==='cad';
 var skipped={};(w.log||[]).forEach(function(e){if(e&&e.skipped)skipped[e.i]=1});
 box.classList.toggle('done',!!w.done);
 var nameEl=$('#zbName'),progEl=$('#zbProg'),totEl=$('#zbTot'),tgtEl=$('#zbTgt'),cadEl=$('#zbCad'),dEl=$('#zbDelta'),remEl=$('#zbRem'),nxEl=$('#zbNext'),dot=$('#zbDot');
 var pairEl=$('#zbPair'),nowV=$('#zbNowV'),nextV=$('#zbNextV');
 var sk=$('#zbSkip');if(sk)sk.hidden=!canSkipWo();var pvB=$('#woPrevBtn');if(pvB)pvB.hidden=!canPrevWo();
 if(w.done||!steps[w.i]){
  dot.style.background='#3ddc84';nameEl.textContent=w.def.name;progEl.textContent='· '+n+'/'+n;totEl.textContent='';
  tgtEl.innerHTML='Geschafft 🎉';if(cadEl)cadEl.textContent='';dEl.className='zb-delta mut';dEl.textContent='Weiter in freier Fahrt';remEl.textContent='';
  $('#zbBarF').style.width='100%';$('#zbMark').style.left='50%';nxEl.className='zb-next';nxEl.textContent='Workout beendet';if(cdEl){cdEl.classList.remove('on');cdEl.textContent=''}
  if(pairEl){pairEl.classList.remove('soon');if(nowV)nowV.textContent='Fertig';if(nextV)nextV.textContent='Freie Fahrt'}
 }else{
  var st=steps[w.i],tg=curTarget(),rem=Math.max(0,st.d-w.t),col=zwZoneCol(st);
  var tot=rem;for(var k=w.i+1;k<n;k++)tot+=steps[k].d;
  var curNm=st.l||w.def.name,curGoal=zwLiveTxt(st,tg);
  dot.style.background=col;$('#zbBarF').style.background=col;
  nameEl.textContent=curNm;progEl.textContent='· Abschnitt '+(w.i+1)+'/'+n;
  totEl.textContent='Gesamt noch '+fmtT(tot);
  remEl.textContent=fmtT(rem);
  $('#zbBarF').style.width=(clamp(w.t/st.d,0,1)*100).toFixed(1)+'%';
  var paused=!!(R.paused||R.autoPaused),state='mut',val=0,tgt=0,tol=1,lo=0,hi=0;
  if(cad&&tg.c){
   var c=cur('cad').v||0;tgt=(tg.c[0]+tg.c[1])/2;lo=tg.c[0]-2;hi=tg.c[1]+2;tol=Math.max(1,(hi-lo)/2);val=c;
   tgtEl.innerHTML='Ziel '+zwEsc(tg.c[0]===tg.c[1]?tg.c[0]:tg.c[0]+'–'+tg.c[1])+'<small> U/min</small>';
   if(cadEl)cadEl.innerHTML=tg.p?('· '+tg.p+'<small>W</small>'):'';
   if(c>=lo&&c<=hi){state='ok';dEl.textContent='✓ im Ziel'}
   else if(c<lo){state='lo';dEl.textContent='−'+Math.round(lo-c)+' U/min · ↑ schneller'}
   else{state='hi';dEl.textContent='+'+Math.round(c-hi)+' U/min · ↓ ruhiger'}
  }else if(tg.p){
   var P=R.p3!=null&&isFinite(R.p3)?R.p3:0;P=normPwAvg(S.pwAvg)===3?P:(R.pwBuf&&R.pwBuf.length?powAvg(S.pwAvg):P);
   tgt=tg.p;tol=Math.max(10,tg.p*.1);lo=tgt-tol;hi=tgt+tol;val=P;
   tgtEl.innerHTML='Ziel '+tg.p+'<small>W</small>';
   if(cadEl){var ct=zwCadTxt(st);cadEl.innerHTML=ct?('· '+zwEsc(ct.replace(' U/min',''))+'<small> U/min</small>'):''}
   var d=Math.round(P-tgt);
   if(Math.abs(P-tgt)<=tol){state='ok';dEl.textContent='✓ im Ziel'}
   else{
    var cNow=cur('cad').v||0,hint=indoorBikeHint1641(P-tgt,tgt,cNow,st);
    if(P<tgt){state='lo';dEl.textContent='−'+Math.abs(d)+' W · '+hint}
    else{state='hi';dEl.textContent='+'+d+' W · '+hint}
   }
  }else{tgtEl.textContent=st.l||'';if(cadEl)cadEl.textContent='';dEl.textContent=''}
  if(paused){state='mut';dEl.textContent=R.autoPaused?'⏸ Auto-Pause':'⏸ Pause'}
  dEl.className='zb-delta '+state;
  /* Gauge: Ziel in der Mitte, Bereich ±2.5 Toleranzen */
  var span=Math.max(tol*2.5,1),half=(hi-lo)/2,mid=(hi+lo)/2;
  var bl=clamp(50-(mid-lo)/span*50,0,100),br=clamp(50+(hi-mid)/span*50,0,100);
  $('#zbBand').style.left=bl.toFixed(1)+'%';$('#zbBand').style.width=Math.max(2,br-bl).toFixed(1)+'%';
  var mk=$('#zbMark');mk.style.left=clamp(50+(val-mid)/span*50,1,99).toFixed(1)+'%';mk.className='zb-mark '+(state==='mut'?'':state);
  var last=w.i>=n-1,nx=last?null:steps[w.i+1],soon=rem<=15;
  var nxNm=nx?(nx.l||('Abschnitt '+(w.i+2))):'',nxGoal=nx?zwStepTxt(nx):'',nxLine=nx?zwSegLine(nxNm,fmtT(nx.d),nxGoal):'';
  if(cdEl){if(rem>0&&rem<=3){var sCd=Math.ceil(rem),cCd=nx?zwZoneCol(nx):'#ffc83d';cdEl.style.setProperty('--cd',cCd);cdEl.textContent=nx?String(sCd):('ZIEL '+sCd);cdEl.classList.add('on')}else{cdEl.classList.remove('on');cdEl.textContent=''}}
  /* Jetzt / Danach-Chips: volle Watt+Kadenz; zbNext nur Countdown/Ende – kein Duplikat der Chip-Zeile (v0.16.64) */
  nxEl.className='zb-next'+(soon?' soon':'');
  if(pairEl&&nowV&&nextV){
   pairEl.classList.toggle('soon',soon);
   /* Zwei Zeilen: Name·Dauer oben, Watt·Kadenz unten (ohne U/min) – voll lesbar */
   nowV.innerHTML='<span class="zb-l1">'+zwEsc(curNm)+(rem!=null?' · '+fmtT(rem):'')+'</span><span class="zb-l2">'+zwEsc(zwChipGoal(st,tg)||'Ziel')+'</span>';
   if(nx)nextV.innerHTML='<span class="zb-l1">'+zwEsc(nxNm)+' · '+fmtT(nx.d)+'</span><span class="zb-l2">'+zwEsc(zwChipGoal(nx))+'</span>';
   else nextV.textContent=soon?'Gleich fertig':'–';
   if(!nx)nxEl.innerHTML=(soon?'Gleich fertig in '+Math.max(1,Math.ceil(rem))+' s · ':'')+'<b>Letzter Abschnitt</b>';
   else if(soon)nxEl.innerHTML='Gleich in '+Math.max(1,Math.ceil(rem))+' s';
   else{nxEl.textContent='';nxEl.className='zb-next'}
  }else{
   if(!nx)nxEl.innerHTML=(soon?'Gleich fertig in '+Math.max(1,Math.ceil(rem))+' s · ':'')+'<b>Letzter Abschnitt</b>';
   else nxEl.innerHTML=(soon?'Gleich in '+Math.max(1,Math.ceil(rem))+' s · ':'Danach: ')+'<b>'+zwEsc(nxLine)+'</b>';
  }
 }
 /* Abschnittsliste */
 var wide=zw1627Wide(),open=wide?ZW1627.deskOpen:ZW1627.mobOpen;
 var sig=[w.i,w.done?1:0,R.int,S.ftp,n,wide?1:0,JSON.stringify(skipped)].join('|')+'|'+steps.map(function(s){return s.l+s.d}).join(',');
 if(sig!==ZW1627.sig){ZW1627.sig=sig;
  $('#woListT').textContent='Abschnitte · '+Math.min(w.i+1,n)+'/'+n;
  $('#woListB').innerHTML=steps.map(function(s,i){
   var cls=w.done||i<w.i?'done':i===w.i?'act':'todo';
   var stx=cls==='done'?(skipped[i]?'⏭':'✓'):cls==='act'?'▶':String(i+1);
   return '<div class="wl-row '+cls+'" data-i="'+i+'" style="--zc:'+zwZoneCol(s)+'"><span class="zc"></span><span class="st">'+stx+'</span><span class="tx"><span class="nm">'+zwEsc(s.l||('Abschnitt '+(i+1)))+'</span><span class="mt">'+fmtT(s.d)+' · '+zwEsc(zwStepTxt(s,true))+'</span></span></div>'}).join('');
  ZW1627.actI=-1;
 }
 if(!w.done&&steps[w.i]){var ar=list.querySelector('.wl-row.act .mt');if(ar)ar.textContent=fmtT(Math.max(0,steps[w.i].d-w.t))+' · '+zwStepTxt(steps[w.i],true);}
 list.classList.toggle('show',wide||ZW1627.mobOpen);
 list.classList.toggle('collapsed',wide&&!ZW1627.deskOpen);
 chip.classList.toggle('show',!wide);
 chip.classList.toggle('on',!wide&&ZW1627.mobOpen);
 chip.setAttribute('aria-expanded',(!wide&&ZW1627.mobOpen)?'true':'false');
 chip.textContent=(ZW1627.mobOpen?'✕ ':'☰ ')+'Abschnitte '+Math.min(w.i+1,n)+'/'+n;
 var xb=$('#woListX');if(xb){xb.textContent=wide?(ZW1627.deskOpen?'‹':'›'):'✕';xb.setAttribute('aria-label',open?'Abschnittsliste einklappen':'Abschnittsliste ausklappen')}
 /* Position unter dem Banner (schmale Bildschirme) */
 if(!wide){var top=Math.round(box.getBoundingClientRect().bottom+6);chip.style.top=top+'px';list.style.top=(top+chip.offsetHeight+6)+'px'}
 if(open&&ZW1627.actI!==w.i){ZW1627.actI=w.i;var act=list.querySelector('.wl-row.act'),body=$('#woListB');if(act&&body){var at=act.offsetTop-body.offsetTop;if(at<body.scrollTop||at+act.offsetHeight>body.scrollTop+body.clientHeight)body.scrollTop=Math.max(0,at-body.clientHeight/2+act.offsetHeight/2)}}
}
var _updHUD1627=updHUD;updHUD=function(){var r=_updHUD1627.apply(this,arguments);try{updZw1627()}catch(e){console.error(e)}return r};
var _show1627=show;show=function(id){var r=_show1627.apply(this,arguments);if(id!=='ride')zwHideAll();return r};
document.addEventListener('click',function(e){var t=e.target.closest&&e.target.closest('#woListChip,#woListX');if(!t)return;e.preventDefault();e.stopPropagation();
 if(zw1627Wide())ZW1627.deskOpen=!ZW1627.deskOpen;else ZW1627.mobOpen=!ZW1627.mobOpen;ZW1627.actI=-1;if(R)updHUD()},true);
/* v0.16.28: Zwift-Workout-Blockprofil (Live-Watt-Linie, FTP-Linie) + Intervall-Sterne */
var W1628={view:'wo',pend:null};
function ws1628(){if(!R||!R.wo)return null;if(!R.ws1628)R.ws1628={blocks:[],cur:null,trace:[],acc:0,accP:0,accT:0};return R.ws1628}
function starOf(p){return p>=75?1:p>=50?.5:0}
function starSym(s,skip){return skip?'⏭':s>=1?'★':s>=.5?'½★':'☆'}
function starSvg(val,skip){
 if(skip)return '<span class="star-skip" aria-label="übersprungen">⏭</span>';
 var v=+val||0;
 if(v>=1)return '<svg class="star-svg star-full" data-star="1" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2L15 8.3L21.7 9.3L16.85 14L18 20.7L12 17.5L6 20.7L7.15 14L2.3 9.3L9 8.3Z" fill="#ffc83d" stroke="#ffb300" stroke-width="0.9" stroke-linejoin="round"/></svg>';
 if(v>=.5)return '<svg class="star-svg star-half" data-star="0.5" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2L15 8.3L21.7 9.3L16.85 14L18 20.7L12 17.5Z" fill="#3a4559"/><path d="M12 2.2L9 8.3L2.3 9.3L7.15 14L6 20.7L12 17.5Z" fill="#ffc83d"/><path d="M12 2.2L15 8.3L21.7 9.3L16.85 14L18 20.7L12 17.5L6 20.7L7.15 14L2.3 9.3L9 8.3Z" fill="none" stroke="#e0b44a" stroke-width="1" stroke-linejoin="round"/></svg>';
 return '<svg class="star-svg star-empty" data-star="0" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.2L15 8.3L21.7 9.3L16.85 14L18 20.7L12 17.5L6 20.7L7.15 14L2.3 9.3L9 8.3Z" fill="none" stroke="#7a8599" stroke-width="1.6" stroke-linejoin="round"/></svg>';
}
function woStartT(i){var st=R.wo.def.steps,t=0;for(var k=0;k<i&&k<st.length;k++)t+=st[k].d;return t}
function ws1628Close(w,i,skipped){var S2=ws1628();if(!S2)return null;var c=S2.cur,st=w.def.steps[i];if(!st)return null;
 var tot=c&&c.i===i?c.tot:0,inS=c&&c.i===i?c.inS:0,pct=tot>0?Math.round(inS/tot*100):0;
 var tw=c&&c.i===i&&c.t>0?Math.round(c.tSum/c.t):zwStepW(st);
 var b={i:i,name:st.l||('Abschnitt '+(i+1)),targetW:tw,avgW:c&&c.i===i&&c.t>0?Math.round(c.pSum/c.t):0,pct:skipped?0:pct,stars:skipped?0:starOf(pct),skipped:!!skipped,cad:R.cfg.mode==='cad'&&!!st.c};
 S2.blocks=S2.blocks.filter(function(x){return x.i!==i});S2.blocks.push(b);S2.cur=null;return b}
var _woStep1628=woStep;
woStep=function(h,P,C){var w=R&&R.wo;if(!w||w.done)return _woStep1628(h,P,C);
 var S2=ws1628(),i0=w.i,tg=curTarget(),pv=isFinite(P)?P:0,cv=isFinite(C)?C:0,P3=(R.p3!=null&&isFinite(R.p3))?R.p3:pv;
 if(!S2.cur||S2.cur.i!==i0)S2.cur={i:i0,inS:0,tot:0,pSum:0,tSum:0,t:0};
 var c=S2.cur,ok=(R.cfg.mode==='cad'&&tg.c)?(cv>=tg.c[0]-2&&cv<=tg.c[1]+2):(tg.p?Math.abs(P3-tg.p)<=Math.max(5,tg.p*.07):true);
 c.t+=h;c.pSum+=pv*h;c.tSum+=(tg.p||0)*h;c.tot+=h;if(ok)c.inS+=h;
 S2.accT+=h;S2.accP+=pv*h;if(S2.accT>=1){S2.trace.push([woStartT(i0)+w.t+h,Math.round(S2.accP/S2.accT)]);S2.accT=0;S2.accP=0;if(S2.trace.length>20000)S2.trace.shift()}
 _woStep1628(h,P,C);
 if(w.i!==i0){var b=ws1628Close(w,i0,false);if(b&&w.fb&&w.fb.txt)w.fb.txt+=' · '+starSym(b.stars)}};
var _skip1628=skipWoStep;
skipWoStep=function(){var w=R&&R.wo;if(!canSkipWo())return _skip1628();var i0=w.i,st=w.def.steps[i0],half=st&&w.t>=st.d*.5;
 var r=_skip1628();if(r&&w.i!==i0){var b=ws1628Close(w,i0,!half);if(b&&half&&w.fb)w.fb.txt+=' · '+starSym(b.stars)}return r};
function ws1628Sum(){var S2=R&&R.ws1628;if(!S2||!R.wo)return null;var bl=S2.blocks.slice().sort(function(a,b){return a.i-b.i});
 if(S2.cur&&S2.cur.tot>=5&&!bl.some(function(x){return x.i===S2.cur.i})){var st=R.wo.def.steps[S2.cur.i];if(st&&R.wo.t>=st.d*.5){var c=S2.cur,p=Math.round(c.inS/c.tot*100);bl.push({i:c.i,name:st.l||'Abschnitt',targetW:c.t?Math.round(c.tSum/c.t):0,avgW:c.t?Math.round(c.pSum/c.t):0,pct:p,stars:starOf(p),skipped:false,partial:true})}}
 var earned=bl.reduce(function(a,b){return a+b.stars},0),total=R.wo.def.steps.length;
 return {earned:earned,total:total,pct:Math.round(earned/Math.max(1,total)*100),blocks:bl.map(function(b){return {name:b.name,targetW:b.targetW,avgW:b.avgW,pct:b.pct,stars:b.stars,skipped:b.skipped,i:b.i}})}}
var _endRide1628=endRide;
endRide=function(keep){W1628.pend=(R&&!R.ended&&keep&&R.wo&&!(R.cfg&&R.cfg.demo))?ws1628Sum():null;_endRide1628(keep);
 var p=W1628.pend;W1628.pend=null;if(!p||!window.lastRide)return;window.lastRide.woStars=p;
 try{var h=load('vt.rides',[]);for(var k=0;k<h.length;k++)if(h[k].date===window.lastRide.date){h[k].woStars=p;save('vt.rides',h);break}}catch(e){}};
function starsHtml1628(r){var s=r&&r.woStars;if(!s||!s.blocks||!s.total)return '';
 var e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 var fmt=function(n){return (Math.round(n*2)/2).toString().replace('.',',')};
 var rows=s.blocks.map(function(b){var col=b.skipped?'#59647a':b.stars>=1?'#ffc83d':b.stars>=.5?'#e0b44a':'#7a8599';
  var bdg=b.skipped?'<span class="wb wb-skip">übersprungen</span>':'<span class="wb '+(b.pct>=75?'wb-good':b.pct>=50?'wb-mid':'wb-low')+'">'+b.pct+' %</span>';
  return '<div class="we-row ws-row"><span class="we-name"><span class="ws-s" style="color:'+col+'">'+starSvg(b.stars,b.skipped)+'</span> '+e((b.i+1)+'. '+b.name)+'</span><span class="ws-bar"><i style="width:'+(b.skipped?0:b.pct)+'%;background:'+col+'"></i></span><span class="we-val">'+(b.targetW?b.targetW+' W → Ø '+b.avgW+' W':'')+'</span>'+bdg+'</div>'}).join('');
 return '<div class="card" id="wsBox"><div class="we-head"><h2>★ Workout-Sterne</h2><span class="ws-tot">'+fmt(s.earned)+' / '+s.total+' ★</span></div><div class="we-list">'+rows+'</div></div>'}
var _woLogHtml1628=woLogHtml;
woLogHtml=function(r){var p=W1628.pend;if(r&&p&&!r.woStars)r.woStars=p;var out='';try{out=starsHtml1628(r)}catch(e){out=''}return out+_woLogHtml1628(r)};
/* Blockprofil */
function draft1628(){var d=document.getElementById('hDraft');if(!d)return;var mob=matchMedia('(orientation:portrait) and (max-width:500px)').matches&&!document.body.classList.contains('tv')&&document.body.classList.contains('wo166');
 if(!mob){if(d.style.top)d.style.removeProperty('top');return}var y=0;['hWo','woListChip'].forEach(function(id){var e=document.getElementById(id);if(!e)return;var r=e.getBoundingClientRect();if(r.height>0&&getComputedStyle(e).display!=='none')y=Math.max(y,r.bottom)});
 var v=Math.round((y||120)+8)+'px';if(d.style.top!==v)d.style.setProperty('top',v,'important')}
function wb1628(){try{draft1628()}catch(e){}var tg=document.getElementById('profTg');var isWo=!!(R&&R.wo&&R.wo.def&&R.wo.def.steps&&R.wo.def.steps.length&&!(R.cfg&&R.cfg.demo));
 var pc=document.getElementById('prof');
 if(tg){tg.style.display=isWo&&curScreen==='ride'?'flex':'none';if(isWo){var rc=pc.getBoundingClientRect();tg.style.top=(rc.top+4)+'px';tg.style.left=(rc.right-tg.offsetWidth-6)+'px';
  tg.querySelector('[data-v=wo]').classList.toggle('on',W1628.view==='wo');tg.querySelector('[data-v=rt]').classList.toggle('on',W1628.view!=='wo')}}
 if(!isWo||W1628.view!=='wo')return false;
 var x=pc.getContext('2d'),W=pc.width,H=pc.height,w=R.wo,st=w.def.steps,tot=0,k;for(k=0;k<st.length;k++)tot+=st[k].d;if(!tot)return false;
 x.clearRect(0,0,W,H);x.fillStyle='rgba(9,14,26,.55)';x.fillRect(0,0,W,H);
 var S2=R.ws1628,tr=S2?S2.trace:[],mx=S.ftp*1.25;
 for(k=0;k<st.length;k++){var a=st[k].p;if(a!=null)mx=Math.max(mx,zwStepW(st[k],0),zwStepW(st[k],1))}
 for(k=0;k<tr.length;k++)mx=Math.max(mx,tr[k][1]);mx*=1.08;
 var top=H*.14,bot=H*.97,yy=function(p){return bot-(bot-top)*clamp(p/mx,0,1)},xx=function(t){return t/tot*W};
 var t0=0,cur=w.done?-1:w.i,nowT=w.done?tot:woStartT(w.i)+w.t;
 for(k=0;k<st.length;k++){var s=st[k],x0=xx(t0),x1=xx(t0+s.d),p0,p1;
  if(s.p==null){p0=p1=S.ftp*.5}else{p0=zwStepW(s,0);p1=zwStepW(s,1)}
  var col=pZone(Math.max(p0,p1))[1];if(R.cfg.mode==='cad'&&s.p==null)col=zwZoneCol(s);
  x.globalAlpha=k===cur?1:k===cur+1?.85:.7;x.fillStyle=col;x.beginPath();x.moveTo(x0+.5,bot);x.lineTo(x0+.5,yy(p0));x.lineTo(x1-.5,yy(p1));x.lineTo(x1-.5,bot);x.closePath();x.fill();
  if(k===cur){x.globalAlpha=1;x.strokeStyle='rgba(255,255,255,.9)';x.lineWidth=Math.max(1.5,H*.018);x.stroke()}
  t0+=s.d}
 x.globalAlpha=1;var px=xx(nowT);x.fillStyle='rgba(5,8,16,.45)';x.fillRect(0,0,px,H);
 var fy=yy(S.ftp);x.save();x.setLineDash([Math.max(4,W*.006),Math.max(4,W*.006)]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=Math.max(1,H*.012);x.beginPath();x.moveTo(0,fy);x.lineTo(W,fy);x.stroke();x.restore();
 x.font='700 '+Math.round(H*.13)+'px system-ui,sans-serif';x.fillStyle='rgba(255,255,255,.7)';x.textBaseline='bottom';x.fillText('FTP',W*.006,fy-2);
 if(tr.length>1){x.save();x.strokeStyle='rgba(0,0,0,.45)';x.lineWidth=Math.max(3,H*.045);x.lineJoin='round';x.lineCap='round';
  var path=function(){x.beginPath();var sm=tr[0][1];for(var q=0;q<tr.length;q++){sm=sm+(tr[q][1]-sm)*.35;var X=xx(tr[q][0]),Y=yy(sm);if(q)x.lineTo(X,Y);else x.moveTo(X,Y)}};
  path();x.stroke();x.strokeStyle='#ffffff';x.lineWidth=Math.max(1.6,H*.022);path();x.stroke();x.restore()}
 x.fillStyle='#fff';x.fillRect(px-1,0,2,H);x.beginPath();x.arc(px,H*.06,Math.max(3,H*.045),0,7);x.fill();x.textBaseline='alphabetic';return true}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#profTg button');if(!b)return;e.preventDefault();e.stopPropagation();W1628.view=b.getAttribute('data-v');try{mapsDraw()}catch(x){}},true);
/* Sterne in #woList */
var _updZw1628=updZw1627;
updZw1627=function(){_updZw1628.apply(this,arguments);try{var w=R&&R.wo,S2=R&&R.ws1628;if(!w||!S2||!S2.blocks.length)return;var by={};S2.blocks.forEach(function(b){by[b.i]=b});
 var rows=document.querySelectorAll('#woListB .wl-row');rows.forEach(function(r,i){var b=by[i],el=r.querySelector('.st');if(!b||!el)return;var skKey=b.skipped?'sk':b.stars>=1?'1':b.stars>=.5?'0.5':'0';if(el.getAttribute('data-star')!==skKey){el.setAttribute('data-star',skKey);el.innerHTML=starSvg(b.stars,b.skipped)}el.className='st wl-star '+(b.skipped?'sk':b.stars>=1?'full':b.stars>=.5?'half':'none');el.title=b.skipped?'übersprungen':b.pct+' % im Ziel'});
 var e=S2.blocks.reduce(function(a,b){return a+b.stars},0),t=document.getElementById('woListT');if(t){var v=Math.min(w.i+1,w.def.steps.length)+'/'+w.def.steps.length+' · ★ '+String(e).replace('.',',')+' / '+w.def.steps.length;if(t.textContent!==v)t.textContent=v}}catch(x){}};

/* v0.16.29: UI-Entschlackung (Toasts), einheitliche Workout-Abschnitte-Karte, Workout-Vorschau im Setup */
function zwPulse1629(){var b=document.getElementById('hWo');if(!b)return;try{var st=R&&R.wo&&R.wo.def.steps[R.wo.i];if(st)b.style.setProperty('--pz',zwZoneCol(st))}catch(e){}b.classList.remove('zb-pulse');void b.offsetWidth;b.classList.add('zb-pulse');clearTimeout(zwPulse1629.t);zwPulse1629.t=setTimeout(function(){b.classList.remove('zb-pulse')},850)}
var _wb1629=wb1628;wb1628=function(){var r=_wb1629.apply(this,arguments);try{lay1629()}catch(e){}return r};
/* einheitliche Karte */
woLogHtml=function(r){var p=W1628.pend;if(r&&p&&!r.woStars)r.woStars=p;try{return woCard1629(r)}catch(e){return _woLogHtml1628(r)}};
function woCard1629(r){if(!r)return '';var lg=Array.isArray(r.woLog)?r.woLog:[],ws=r.woStars&&Array.isArray(r.woStars.blocks)?r.woStars:null;if(!lg.length&&!(ws&&ws.blocks.length))return '';
 var e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 var by={};if(ws)ws.blocks.forEach(function(b){by[b.i]=b});var rows=[],seen={};
 lg.forEach(function(b){seen[b.i]=1;rows.push({i:b.i,name:b.l,partial:b.partial,d:b.d,skipped:b.skipped,val:b.isCad&&b.tgtC?((b.tgtC[0]===b.tgtC[1]?b.tgtC[0]:b.tgtC[0]+'–'+b.tgtC[1])+(b.skipped?' U/min':' → Ø '+b.avgC+' U/min')):(b.skipped?b.tgtP+' W':b.tgtP+' W → Ø '+b.avgP+' W'),pct:by[b.i]&&!by[b.i].skipped?by[b.i].pct:b.pct,star:by[b.i]?by[b.i].stars:null,sk:by[b.i]?by[b.i].skipped:b.skipped})});
 if(ws)ws.blocks.forEach(function(b){if(seen[b.i])return;rows.push({i:b.i,name:b.name,partial:b.partial,d:null,skipped:b.skipped,val:b.targetW?b.targetW+' W → Ø '+b.avgW+' W':'',pct:b.pct,star:b.stars,sk:b.skipped})});
 rows.sort(function(a,b){return a.i-b.i});
 var fmt=function(n){return (Math.round(n*2)/2).toString().replace('.',',')};
 var head=(ws?'★ '+fmt(ws.earned)+' / '+ws.total+' · ':'')+rows.length+' '+(rows.length===1?'Block':'Blöcke');
 var html=rows.map(function(x){var st=x.star==null?(x.sk?0:starOf(x.pct||0)):x.star,col=x.sk?'#59647a':st>=1?'#ffc83d':st>=.5?'#e0b44a':'#7a8599',pc=x.sk?0:(x.pct||0);
  var bdg=x.sk?'<span class="wb wb-skip">übersprungen</span>':'<span class="wb '+(pc>=75?'wb-good':pc>=50?'wb-mid':'wb-low')+'">'+pc+' % im Ziel</span>';
  return '<div class="we-row wu-row"><span class="we-name"><span class="ws-s" style="color:'+col+'">'+starSvg(st,x.sk)+'</span> '+e((x.i+1)+'. '+x.name)+(x.partial?' (teilw.)':'')+'</span><span class="we-dur">'+(x.d!=null?fmtT(x.d):'')+'</span><span class="we-val">'+e(x.val)+'</span><span class="ws-bar"><i style="width:'+pc+'%;background:'+col+'"></i></span>'+bdg+'</div>'}).join('');
 return '<div class="card" id="woEndCard" data-unified="1"><div class="we-head"><h2>★ Workout-Abschnitte</h2><span class="ws-tot">'+head+'</span></div><div class="we-list">'+html+'</div></div>'}
/* Setup-Vorschau */
function stepP1629(s,f){if(s.p!=null)return Array.isArray(s.p)?s.p[0]+(s.p[1]-s.p[0])*f:s.p;if(s.c){var v=(s.c[0]+s.c[1])/2;return v>105?.85:v<65?.7:.6}return .5}
function stepCol1629(s,mode){if(mode==='cad'&&s.p==null&&s.c){var v=(s.c[0]+s.c[1])/2;return v>105?'#ff8a1f':v<65?'#9b5de5':'#3ea6ff'}return pZone(Math.max(stepP1629(s,0),stepP1629(s,1))*S.ftp)[1]}
function miniSvg1629(w,mode){var tot=woDur(w)||1,t0=0,out='<svg class="wo-mini" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">';
 (w.steps||[]).forEach(function(s){var a=stepP1629(s,0),b=stepP1629(s,1),x0=t0/tot*100,ww=Math.max(.5,s.d/tot*100-.4),y1=22-Math.min(20,Math.max(2,a/1.5*20)),y2=22-Math.min(20,Math.max(2,b/1.5*20));
  out+='<polygon points="'+x0.toFixed(1)+',22 '+x0.toFixed(1)+','+y1.toFixed(1)+' '+(x0+ww).toFixed(1)+','+y2.toFixed(1)+' '+(x0+ww).toFixed(1)+',22" fill="'+stepCol1629(s,mode)+'"/>';t0+=s.d});return out+'</svg>'}
function woStats1629(w){var T=0,sp=0,s4=0,mx=0;(w.steps||[]).forEach(function(s){var n=Math.max(1,Math.round(s.d/10));for(var k=0;k<n;k++){var p=stepP1629(s,(k+.5)/n),dt=s.d/n;T+=dt;sp+=p*dt;s4+=Math.pow(p,4)*dt;mx=Math.max(mx,p)}});
 var IF=T?Math.pow(s4/T,.25):0;return {T:T,avg:T?Math.round(sp/T*S.ftp):0,max:Math.round(mx*S.ftp),tss:Math.round(IF*IF*T/3600*100),n:(w.steps||[]).length,IF:IF}}
function drawPrev1629(cv,w,mode){var dpr=window.devicePixelRatio||1,W=Math.max(50,cv.clientWidth)*dpr,H=Math.max(30,cv.clientHeight)*dpr;cv.width=W;cv.height=H;var x=cv.getContext('2d'),st=w.steps||[],tot=woDur(w)||1,mx=1.25;
 st.forEach(function(s){mx=Math.max(mx,stepP1629(s,0),stepP1629(s,1))});mx*=1.08;var top=H*.08,bot=H,yy=function(p){return bot-(bot-top)*Math.min(1,p/mx)},t0=0;
 x.clearRect(0,0,W,H);st.forEach(function(s){var x0=t0/tot*W,x1=(t0+s.d)/tot*W;x.fillStyle=stepCol1629(s,mode);x.beginPath();x.moveTo(x0+.5*dpr,bot);x.lineTo(x0+.5*dpr,yy(stepP1629(s,0)));x.lineTo(x1-.5*dpr,yy(stepP1629(s,1)));x.lineTo(x1-.5*dpr,bot);x.closePath();x.fill();t0+=s.d});
 var fy=yy(1);x.setLineDash([4*dpr,4*dpr]);x.strokeStyle='rgba(255,255,255,.55)';x.lineWidth=1*dpr;x.beginPath();x.moveTo(0,fy);x.lineTo(W,fy);x.stroke();x.setLineDash([]);x.font='700 '+Math.round(10*dpr)+'px system-ui,sans-serif';x.fillStyle='rgba(255,255,255,.75)';x.textBaseline='bottom';x.fillText('FTP',3*dpr,fy-2*dpr)}
var _renderSetup1629=renderSetup;
renderSetup=function(){var r=_renderSetup1629.apply(this,arguments);try{prev1629()}catch(e){console.error(e)}return r};
function prev1629(){var mode=SEL.mode,go=document.querySelector('#setup [data-act=start]')||document.querySelector('[data-act=start]');var pv=document.getElementById('woPrev');
 if(!pv&&go){pv=document.createElement('div');pv.id='woPrev';pv.className='wp-card';var row=go.parentNode;row.parentNode.insertBefore(pv,row)}
 if(!pv)return;if(mode!=='erg'&&mode!=='cad'){pv.style.display='none';return}
 if(mode==='cad')document.querySelectorAll('#woRow button[data-wo]').forEach(function(b){if(b.querySelector('.wo-mini'))return;var w=findWo(mode,b.dataset.wo);if(w&&w.steps)b.insertAdjacentHTML('beforeend',miniSvg1629(w,mode))});
 var w=findWo(mode,SEL.wo[mode]);if(!w||!w.steps||!w.steps.length){pv.style.display='none';return}
 var s=woStats1629(w),open=!!prev1629.open,e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 pv.style.display='block';
 pv.innerHTML='<div class="wp-head"><b>'+e(w.name)+'</b><span class="mut">Vorschau</span></div><canvas id="woPrevCv"></canvas>'+
  '<div class="wp-stats"><div><b id="wpDur">'+Math.round(s.T/60)+' min</b><small>Dauer</small></div><div><b id="wpTss">'+s.tss+'</b><small>TSS (geschätzt)</small></div><div><b id="wpW">'+s.avg+' / '+s.max+' W</b><small>Ø / Max Ziel</small></div><div><b id="wpN">'+s.n+' Blöcke</b><small>Abschnitte</small></div></div>'+
  '<button type="button" class="wp-tg" id="wpTg" aria-expanded="'+open+'">'+(open?'Abschnitte ausblenden ▴':'Abschnitte anzeigen ▾')+'</button>'+
  (open?'<div class="wp-list">'+w.steps.map(function(st,i){var a=Math.round(stepP1629(st,0)*S.ftp),b=Math.round(stepP1629(st,1)*S.ftp);return '<div class="wp-row"><i style="background:'+stepCol1629(st,mode)+'"></i><span>'+(i+1)+'. '+e(st.l||'Abschnitt')+'</span><span class="mut">'+fmtT(st.d)+' · '+(st.p==null&&st.c?st.c[0]+'–'+st.c[1]+' U/min':(a===b?a:a+'→'+b)+' W')+'</span></div>'}).join('')+'</div>':'');
 drawPrev1629(document.getElementById('woPrevCv'),w,mode)}
document.addEventListener('click',function(ev){var t=ev.target.closest&&ev.target.closest('#wpTg');if(!t)return;ev.preventDefault();prev1629.open=!prev1629.open;prev1629()},true);
window.addEventListener('resize',function(){if(curScreen==='setup')try{prev1629()}catch(e){}});
/* v0.16.30: Sterne-Bestwert, ruhige System-Toasts */
function woBest1630(name,exclDate){var h=[];try{h=load('vt.rides',[])}catch(e){}var b=null;
 h.forEach(function(r){if(!r||r.wo!==name||!r.woStars||!r.woStars.total||(exclDate&&r.date===exclDate))return;var e=+r.woStars.earned||0;if(!b||e>b.earned)b={earned:e,total:r.woStars.total,date:r.date}});return b}
function fmtBest1630(n){return (Math.round(n*2)/2+'').replace('.5','½')}
var _prev1630=prev1629;prev1629=function(){_prev1630();try{var pv=document.getElementById('woPrev');if(!pv||pv.style.display==='none')return;var w=findWo(SEL.mode,SEL.wo[SEL.mode]);var b=w&&woBest1630(w.name);var hd=pv.querySelector('.wp-head');if(b&&hd&&!hd.querySelector('.wp-best')){var d=new Date(b.date);hd.querySelector('.mut').insertAdjacentHTML('beforebegin','<span class="wp-best" id="wpBest" title="Persönlicher Bestwert vom '+d.toLocaleDateString('de-CH')+'">Bestwert ★ '+fmtBest1630(b.earned)+' / '+b.total+'</span>')}}catch(e){console.error(e)}};
var _woCard1630=woCard1629;woCard1629=function(r){var h=_woCard1630(r);try{var ws=r&&r.woStars;if(h&&ws&&ws.earned>0&&r.wo){var b=woBest1630(r.wo,r.date);if(!b||ws.earned>b.earned)h=h.replace('<h2>★ Workout-Abschnitte</h2>','<h2>★ Workout-Abschnitte<span class="ws-nb" id="wsNewBest">★ Neuer Bestwert</span></h2>')}}catch(e){}return h};
function toastPos1630(){var t=document.getElementById('toast');if(!t)return;if(curScreen!=='ride'){t.style.removeProperty('top');return}var y=0;
 ['tPow','tHr','tCad','tTime','hWo','woListChip','topbar'].forEach(function(id){var e=document.getElementById(id);if(!e)return;var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden')return;var r=e.getBoundingClientRect();if(r.width>0&&r.height>0&&r.top<innerHeight*.5)y=Math.max(y,r.bottom)});
 if(y)t.style.setProperty('top',Math.round(y+8)+'px','important')}
var _toast1630=toast;toast=function(m,ms){try{toastPos1630()}catch(e){}return _toast1630(m,ms)};
