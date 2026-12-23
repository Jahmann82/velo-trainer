/* ---------- HUD ---------- */
function setTile(id,col){$(id).style.borderBottomColor=col}
function updHUD(){if(!R)return;m2HUD();updNext1611();
 var p3=R.pw.length?R.pw.reduce(function(a,b){return a+b},0)/R.pw.length:0,pDisp=normPwAvg(S.pwAvg)===3?p3:powAvg(S.pwAvg),c=cur('cad').v,h=cur('hr').v;
 syncPwAvgUI();var pz=pZone(pDisp),zSec1623=(R.pZones&&R.pZones[pz[0]-1])||0,wkg1623=(pDisp/S.weight).toFixed(1),mob1623=typeof portraitPhone==='function'&&portraitPhone();$('#hPow').textContent=Math.round(pDisp);$('#hPowZ').textContent='Z'+pz[0]+' '+fmtT(zSec1623)+' · '+wkg1623+' W/kg'+(!mob1623&&curBal()!=null?' · L'+curBal()+'/R'+(100-curBal()):'');setTile('#tPow',pz[1]);updPowZBar();updTzHUD(pDisp);
 $('#hCad').textContent=Math.round(c);
 if(h>0){var hz=hZone(h);$('#hHr').textContent=Math.round(h);$('#hHrZ').textContent='Z'+hz[0]+' · bpm';setTile('#tHr',hz[1])}else{$('#hHr').textContent='–';$('#hHrZ').textContent='bpm';setTile('#tHr','transparent')}
 $('#hTime').textContent=fmtT(R.t);$('#hLap').textContent='Runde '+((R.laps?R.laps.length:0)+1);
 $('#hDist').textContent=(R.dist/1000).toFixed(2);$('#hSpd').textContent=(R.v*3.6).toFixed(1);
 var g=gradeAt(R.route,R.s)*100;$('#hGrade').textContent=(g>0?'+':'')+g.toFixed(1);
 $('#hElev').textContent=Math.round(R.elevGain);$('#hElevS').textContent='Hm · '+Math.round(R.lastElev)+' m ü. M.';
 $('#hDraft').style.display=R.draft>.05?'block':'none';
 var sm=$('#hSim');if(sim.on){sm.style.display='block';sm.textContent='SIMULATOR '+sim.eff+' W · '+sim.effCad+' U/min'+(sim.auto?' · AUTO':'')+(document.body.classList.contains('touch')?'':'  (↑↓ Watt · ←→ Kadenz · A Auto)')}else sm.style.display='none';
 // Bots
 var L=R.route.len,list=R.bots.map(function(b){return{n:b.name,c:b.col,g:b.dist-R.dist,p:b.p}});list.push({n:'Du',c:myKitCol(),g:0,p:pDisp,me:true});if(R.ghost)list.push({n:'👻 Ghost',c:'#bff4ff',g:ghostDist()-R.dist,p:R.ghost.avgP||0});
 list.sort(function(a,b){return b.g-a.g});var hb='<div class="mut" style="font-size:1rem;margin-bottom:.2rem">FAHRER'+groupTxt()+'</div>';
 list.forEach(function(e){var gs=e.me?'':(Math.abs(e.g)<1000?(e.g>0?'+':'−')+Math.round(Math.abs(e.g))+' m':(e.g>0?'+':'−')+(Math.abs(e.g)/1000).toFixed(1)+' km');
  hb+='<div class="b'+(e.me?' me':'')+'"><span class="dot" style="background:'+e.c+'"></span><span>'+escHtml(e.n)+'</span><span class="g">'+Math.round(e.p)+' W</span><span class="g">'+gs+'</span></div>'});
 $('#hBots').innerHTML=hb;$('#hBots').style.display=R.bots.length?'block':'none';
 // Workout
 var w=R.wo,box=$('#hWo');if(!w||w.done||R.cfg.mode!=='erg')cue(0,0);if(!w){box.style.display='none';document.body.classList.remove('wo166');return}document.body.classList.add('wo166');box.style.display='block';
 woHud166(w,pDisp);
 $('#woName').textContent=w.def.name;syncBiasUI();
 if(w.done){$('#woStep').textContent='Geschafft 🎉';$('#woRem').textContent='';$('#woTarget').textContent='Freie Fahrt';$('#woTarget').style.color='#3ddc84'}
 else{var st=w.def.steps[w.i],tg=curTarget();$('#woStep').textContent=(w.i+1)+'/'+w.def.steps.length+' · '+st.l;$('#woRem').textContent=fmtT(st.d-w.t);
  var ok,txt;if(R.cfg.mode==='erg'){txt=tg.p+' W';var d=pDisp-tg.p;ok=Math.abs(d)<=Math.max(10,tg.p*.1);txt+='  ('+(d>=0?'+':'−')+Math.abs(Math.round(d))+')';cue(ok?0:(d<0?1:-1),d)}
  else{txt=tg.c[0]+'–'+tg.c[1]+' U/min';ok=c>=tg.c[0]-2&&c<=tg.c[1]+2;txt+='  ('+Math.round(c)+')'}
  $('#woTarget').textContent=txt;$('#woTarget').style.color=ok?'#3ddc84':'#ffc83d'}
 $('#woCmp').textContent='Im Zielbereich: '+(w.n?Math.round(w.ok/w.n*100):100)+' %'+(R.cfg.mode==='cad'&&tg&&tg.p?' · Richtwert '+tg.p+' W':'');
 drawWoBar(w)}
var cueS={dir:0,since:0,lastBeep:0};
function cue(dir,d){var el=$('#hCue'),now=performance.now();if(R&&R.wo&&R.wo.t<5)dir=0;
 if(dir!==cueS.dir){cueS.dir=dir;cueS.since=now}
 el.className=dir>0?'hud up':dir<0?'hud down':'hud';
 if(dir>0)el.innerHTML='▲ Mehr Druck +'+Math.round(-d)+' W<div style="font-size:1.1rem;font-weight:600">schwerer schalten oder schneller treten</div>';else if(dir<0)el.innerHTML='▼ Weniger −'+Math.round(d)+' W<div style="font-size:1.1rem;font-weight:600">leichter schalten oder lockerer treten</div>';
 if(dir&&now-cueS.since>3000&&now-cueS.lastBeep>8000){cueS.lastBeep=now;if(S.cues)sfx(dir>0?'up':'down')}}
function woHud166(w,p3){var box=$('#hWo'),erg=R.cfg.mode==='erg',steps=w.def.steps||[];
 var tgS=erg?null:curTarget(),si=erg||(R.cfg.mode==='cad'&&!!tgS&&tgS.p>0); /* v0.16.7: Soll/Ist auch im Kadenz-Training (Soll = Richtwert-Watt) */
 box.classList.toggle('erg',erg);box.classList.toggle('si',si);var hasSeg=steps.length>1;box.classList.toggle('seg',hasSeg&&!w.done);
 if(si){var ist=Math.round(p3);if(w.done){$('#woSoll').innerHTML='–';$('#woIst').innerHTML=ist+'<small>W</small>'}
  else{var tg=curTarget(),soll=Math.round(tg.p),tol=Math.max(10,soll*.1),dd=Math.abs(p3-soll),col=dd<=tol?'#3ddc84':dd<=tol*2?'#ffc83d':'#ff5a5a';
   $('#woSoll').innerHTML=soll+'<small>W</small>';$('#woIst').innerHTML=ist+'<small>W</small>';$('#woIst').style.color=col;$('#woSI').children[1].style.borderBottomColor=col}
  if(!erg){var sollC=Math.round(tgS.p),tolC=Math.max(10,sollC*.1),ddC=Math.abs(p3-sollC),colC=ddC<=tolC?'#3ddc84':ddC<=tolC*2?'#ffc83d':'#ff5a5a';$('#woSoll').innerHTML=sollC+'<small>W</small>';$('#woIst').innerHTML=Math.round(p3)+'<small>W</small>';$('#woIst').style.color=colC;$('#woSI').children[1].style.borderBottomColor=colC}}
 if(hasSeg&&!w.done){var st=steps[w.i],rem=Math.max(0,st.d-w.t),last=w.i>=steps.length-1,nx=last?null:steps[w.i+1];
  $('#woSegL').textContent=last?'bis Ende des Workouts':'bis «'+nx.l+'»';
  $('#woSegT').textContent=fmtT(rem);$('#woSegF').style.width=(clamp(rem/st.d,0,1)*100).toFixed(1)+'%'} }
function drawWoBar(w){var c0=$('#woBar');if(Math.abs(c0.width-c0.clientWidth*DPR)>2)sizeC(c0);var c=c0,x=c.getContext('2d'),W=c.width,H=c.height,tot=woDur(w.def),t0=0,mxv=0;x.clearRect(0,0,W,H);
 w.def.steps.forEach(function(s){var v=s.c?s.c[1]/130:(Array.isArray(s.p)?Math.max(s.p[0],s.p[1]):s.p)/1.4;mxv=Math.max(mxv,v)});
 w.def.steps.forEach(function(s,i){var x0=t0/tot*W,ww=s.d/tot*W,v;if(s.c){v=(s.c[0]+s.c[1])/2/130;x.fillStyle=v>.8?'#ff8a1f':v<.5?'#9b5de5':'#3ea6ff';x.fillRect(x0,H*(1-v),ww-1,H*v)}
  else{var sc=R.cfg.mode==='erg'?(R.int||1):1,a=(Array.isArray(s.p)?s.p[0]:s.p)*sc,b=(Array.isArray(s.p)?s.p[1]:s.p)*sc;x.fillStyle=pZone(Math.max(a,b)*S.ftp)[1];x.globalAlpha=i<w.i?.45:1;x.beginPath();x.moveTo(x0,H);x.lineTo(x0,H*(1-Math.min(1.4,a)/1.4));x.lineTo(x0+ww-1,H*(1-Math.min(1.4,b)/1.4));x.lineTo(x0+ww-1,H);x.fill();x.globalAlpha=1}t0+=s.d});
 var pos=w.done?W:(w.def.steps.slice(0,w.i).reduce(function(a,s){return a+s.d},0)+w.t)/tot*W;x.fillStyle='#fff';x.fillRect(pos-1.5,0,3,H)}

/* ---------- Bildschirme & Navigation ---------- */
var curScreen='home';
function show(id){$$('.screen').forEach(function(s){s.classList.toggle('active',s.id===id)});curScreen=id;document.body.dataset.scr=id;
 if(id==='home')renderHome();if(id==='setup'){renderSetup();renderEnv()}if(id==='sensors')renderSensors();if(id==='diag'){$('#diagTrainer').dataset.v='';renderDiag()}if(id==='settings')renderSettings();if(id==='history')renderHistory();if(id==='editor')renderEditor();if(id==='detail')renderDetail();if(id==='boards')renderBoards();
 if(id==='ride'){if(R&&R.paused)pause(true)}else focusFirst($('#'+id))}
function focusFirst(root){var f=root.querySelector('button.sel,button.go,button');if(f)f.focus()}
function focusables(){var root=(curScreen==='ride'&&$('#pause').classList.contains('show'))?$('#pause'):$('#'+curScreen);return Array.prototype.slice.call(root.querySelectorAll('button')).filter(function(b){return b.offsetParent!==null&&!b.disabled})}
function moveFocus(dir){var els=focusables();if(!els.length)return;var a=document.activeElement;if(els.indexOf(a)<0){els[0].focus();return}
 var r=a.getBoundingClientRect(),cx0=r.left+r.width/2,cy0=r.top+r.height/2,best=null,bs=1e9;
 els.forEach(function(e){if(e===a)return;var q=e.getBoundingClientRect(),cx1=q.left+q.width/2,cy1=q.top+q.height/2,dx=cx1-cx0,dy=cy1-cy0,pr,sc;
  var ox=Math.max(0,q.left-r.right,r.left-q.right),oy=Math.max(0,q.top-r.bottom,r.top-q.bottom);
  if(dir==='right'){if(q.left<r.right-4&&dx<=4)return;pr=dx;sc=oy}else if(dir==='left'){if(q.right>r.left+4&&dx>=-4)return;pr=-dx;sc=oy}
  else if(dir==='down'){if(q.top<r.bottom-4&&dy<=4)return;pr=dy;sc=ox}else{if(q.bottom>r.top+4&&dy>=-4)return;pr=-dy;sc=ox}
  if(pr<=0)return;var s=pr+sc*2.2;if(s<bs){bs=s;best=e}});
 if(best){best.focus();best.scrollIntoView({block:'nearest'});return}
 /* kein Knopf mehr in dieser Richtung: Inhalt scrollen, sonst sind z. B. die Diagramme der Statistik per Fernbedienung nicht erreichbar */
 if(dir==='down'||dir==='up'){var sc=a.closest('.screen');if(sc)sc.scrollBy({top:(dir==='down'?1:-1)*sc.clientHeight*.5,behavior:'smooth'})}}
function goBack(){if(curScreen==='ride'){if($('#pause').classList.contains('show'))pause(false);else pause(true);return}
 if(curScreen==='diag'){show('sensors');return}if(curScreen==='detail'){var bk=(typeof DET!=='undefined'&&DET&&DET.from==='home')?'home':'history';if(typeof DET!=='undefined'&&DET)DET.from='history';show(bk);return}if(curScreen==='boards'){show('history');return}if(curScreen==='editor'){if(ED.cur){ED.cur=null;renderEditor();focusFirst($('#editor'));return}show('setup');return}if(curScreen==='sensors'&&R&&!R.ended){show('ride');return}if(curScreen!=='home')show('home')}
function toggleFS(){try{if(document.fullscreenElement)document.exitFullscreen();else document.documentElement.requestFullscreen().catch(function(){})}catch(e){}}
document.addEventListener('keydown',function(e){var k=e.key,back=k==='Escape'||k==='Backspace'||k==='BrowserBack'||k==='GoBack'||e.keyCode===461||e.keyCode===10009;
 var wbEl=$('#woBuilder');if(wbEl&&wbEl.classList.contains('open')){if(k==='Escape'){e.preventDefault();closeWoBuilder()}return}
 var tg=(e.target&&e.target.tagName||'').toUpperCase();if(tg==='INPUT'||tg==='TEXTAREA'||tg==='SELECT')return;
 if(k==='f'||k==='F'){toggleFS();return}
 if(curScreen==='ride'&&R&&!$('#pause').classList.contains('show')){rideKey(e,back);return}
 if(back){e.preventDefault();goBack();return}
 if(k.indexOf('Arrow')===0){e.preventDefault();moveFocus(k.slice(5).toLowerCase())}});
function rideKey(e,back){var k=e.key;
 if(back||k===' '||k==='p'||k==='P'||k==='Enter'){e.preventDefault();pause(true);return}
 if(k==='ArrowUp'||k==='ArrowDown'||k==='PageUp'||k==='PageDown'){e.preventDefault();var d=(k==='ArrowUp'||k==='PageUp')?1:-1;
  if(sim.on&&!sim.auto&&k.indexOf('Arrow')===0){sim.power=clamp(sim.power+d*(e.shiftKey?25:10),0,1500)}
  else if(canBiasWo()){adjWoBias(d*5);return}
  else{S.diff=clamp(S.diff+d*10,0,100);saveS();toast('Trainer-Schwierigkeit '+S.diff+' %',1200)}updHUD();return}
 if(k==='ArrowLeft'||k==='ArrowRight'){e.preventDefault();if(sim.on)sim.cad=clamp(sim.cad+(k==='ArrowRight'?5:-5),0,180);updHUD();return}
 if(k==='t'||k==='T'){cycleEnv('tod');return}if(k==='w'||k==='W'){cycleEnv('wx');return}if(k==='l'||k==='L'){newLap('manuell');return}if((k==='g'||k==='G')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){var tgG=(e.target&&e.target.tagName||'').toUpperCase();if(tgG!=='INPUT'&&tgG!=='TEXTAREA'&&tgG!=='SELECT'&&!(e.target&&e.target.isContentEditable)){e.preventDefault();cyclePwAvg();return}}if((k==='b'||k==='B')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){var tgB=(e.target&&e.target.tagName||'').toUpperCase();if(tgB!=='INPUT'&&tgB!=='TEXTAREA'&&tgB!=='SELECT'&&!(e.target&&e.target.isContentEditable)&&canPrevWo()){e.preventDefault();prevWoStep();return}}if((k==='n'||k==='N')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){var tg=(e.target&&e.target.tagName||'').toUpperCase();if(tg!=='INPUT'&&tg!=='TEXTAREA'&&tg!=='SELECT'&&!(e.target&&e.target.isContentEditable)&&canSkipWo()){e.preventDefault();skipWoStep();return}}if((k==='z'||k==='Z')&&!e.ctrlKey&&!e.metaKey&&!e.altKey){var tgZ=(e.target&&e.target.tagName||'').toUpperCase();if(tgZ!=='INPUT'&&tgZ!=='TEXTAREA'&&tgZ!=='SELECT'&&!(e.target&&e.target.isContentEditable)&&canFreeTz()){e.preventDefault();cycleFreeTz();return}}if(k==='a'||k==='A'){if(sim.on){sim.auto=!sim.auto;toast('Auto-Fahrer '+(sim.auto?'ein':'aus'),1200)}}}
document.addEventListener('click',function(e){var tp=e.target.closest&&e.target.closest('#tPow');if(tp&&curScreen==='ride'&&R){e.stopPropagation();cyclePwAvg();return}var tt=e.target.closest&&e.target.closest('#tTime');if(tt&&curScreen==='ride'&&R){e.stopPropagation();newLap('manuell');return}var hb=e.target.closest&&e.target.closest('#hBots');if(hb&&portraitPhone()){hb.classList.toggle('open');return}},true);
/* v0.16.7: Hochformat-Handy: Fahrerliste zu Beginn der Fahrt aufgeklappt, damit alle Fahrer sichtbar sind */
var _startRide167=startRide;startRide=function(cfg){var r=_startRide167.apply(this,arguments);if(portraitPhone())$('#hBots').classList.add('open');return r};
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;if(b.dataset.wobias!=null){e.stopPropagation();adjWoBias(+b.dataset.wobias);return}var a=b.dataset.act;
 if(a==='setup'||a==='sensors'||a==='settings'||a==='history'||a==='editor'||a==='boards'){if(a==='editor')ED.cur=null;show(a)}
 else if(a==='back'){goBack()}else if(a==='home'){show('home')}else if(a==='fs')toggleFS();
 else if(a==='start'){save('vt.sel',SEL);startRide(SEL.mode==='ftp'?{mode:'erg',route:SEL.route,wo:'ramp',ftp:true}:(SEL.mode==='free'?{mode:'free',route:SEL.route,tz:normFreeTz(SEL.tz)}:{mode:SEL.mode,route:SEL.route,wo:SEL.wo[SEL.mode]}))}
 else if(b.id==='homeRepeat'){var lc=loadLastCfg();if(!lc){renderHomeRepeat();return}SEL.mode=lc.mode;SEL.route=lc.route;SEL.tod=lc.tod;SEL.wx=lc.wx;if(lc.mode==='erg'||lc.mode==='cad')SEL.wo[lc.mode]=lc.wo;if(lc.mode==='free')SEL.tz=normFreeTz(lc.tz);save('vt.sel',SEL);startRide(lc.mode==='ftp'?{mode:'erg',route:lc.route,wo:'ramp',ftp:true}:(lc.mode==='free'?{mode:'free',route:lc.route,tz:normFreeTz(lc.tz)}:{mode:lc.mode,route:lc.route,wo:lc.wo}))}
 else if(a==='resume')pause(false);else if(a==='lap'){if(canManualLap()){newLap('manuell');pause(false)}}else if(a==='freetz'){cycleFreeTz()}else if(a==='woprev')prevWoStep();else if(a==='woskip')skipWoStep();else if(a==='endsave')endRide(true);else if(a==='enddiscard')endRide(false);
 else if(a==='clearhist'){Object.keys(localStorage).filter(function(k){return /^vt\.ride\./.test(k)}).forEach(function(k){localStorage.removeItem(k)});save('vt.rides',[]);toast('Verlauf gelöscht');if(curScreen==='settings')renderSettings()}
 else if(b.dataset.mode){SEL.mode=b.dataset.mode;renderSetup();$('[data-mode="'+SEL.mode+'"]').focus()}
 else if(b.dataset.route){SEL.route=b.dataset.route;renderSetup();$('[data-route="'+SEL.route+'"]').focus()}
 else if(b.dataset.wo){SEL.wo[SEL.mode]=b.dataset.wo;renderSetup();$('[data-wo="'+b.dataset.wo+'"]').focus()}
 else if(b.dataset.tz!=null){SEL.tz=normFreeTz(b.dataset.tz);save('vt.sel',SEL);renderSetup();var tzb=$('[data-tz="'+SEL.tz+'"]');if(tzb)tzb.focus()}
 else if(b.dataset.bt){var kd=b.dataset.bt;if(BT[kd]&&(BT[kd].status==='Fehler'||BT[kd].status==='getrennt')){btPickAfterFail(kd)}else btConnect(kd)}
 else if(b.dataset.sim){simAct(b.dataset.sim);var id=b.id;renderSensors();if(id)$('#'+id).focus()}
 else if(b.dataset.kit){S.kit=normKit(b.dataset.kit);saveS();if(typeof G!=='undefined'&&G&&G.ok){G.rider=mkBuf(riderMesh())}renderSettings();var kb=$('[data-kit="'+S.kit+'"]');if(kb)kb.focus();if(R&&typeof render==='function')render()}
 else if(b.dataset.k){var key=b.dataset.k,d=+b.dataset.d,it=SETS.filter(function(s){return s.k===key})[0];
  if(it.vals){var iv=it.vals.indexOf(S[key]);if(iv<0)iv=0;S[key]=it.vals[mod(iv+d,it.vals.length)]}else if(it.opts)S[key]=mod(S[key]+d,it.opts.length);else S[key]=Math.round(clamp(S[key]+d*it.st,it.min,it.max)*10)/10;saveS();if(key==='v3d'&&typeof sync3dBtn==='function')sync3dBtn();if(key==='pwAvg'){syncPwAvgUI();if(R)updHUD()}if(key==='drinkMin'&&R){R.drinkNext=S.drinkMin>0?(Math.floor(R.t/(S.drinkMin*60))+1)*S.drinkMin*60:0;if(!S.drinkMin)R.drinkCue=null}if(key==='autoPause'){S.autoPause=normAutoPause(S.autoPause);saveS();if(R&&S.autoPause===0){R.autoPaused=false;R.idleSec=0;if(typeof updNext1611==='function')updNext1611()}}if(key==='weekGoalMin'){S.weekGoalMin=normWeekGoalMin(S.weekGoalMin);saveS();renderWeekCard()}var bid=b.id;renderSettings();$('#'+bid).focus()}});
function simAct(a){if(a==='on')sim.on=!sim.on;if(a==='auto')sim.auto=!sim.auto;if(a==='p-')sim.power=Math.max(0,sim.power-10);if(a==='p+')sim.power+=10;if(a==='c-')sim.cad=Math.max(0,sim.cad-5);if(a==='c+')sim.cad+=5}

function chips(){var h='';['power','cad','hr'].forEach(function(k){var c=cur(k),lab={power:'Leistung',cad:'Kadenz',hr:'Puls'}[k];h+='<span class="chip'+(c.src?' on':'')+'">'+lab+': '+(c.src?SRCNAME[c.src]:'–')+'</span>'});
 Object.keys(BT).forEach(function(k){h+='<span class="chip'+(BT[k].status==='verbunden'?' on':'')+'">'+escHtml(BT[k].name)+' · '+escHtml(BT[k].status)+'</span>'});return h}
function renderHome(){if(typeof updReady!=='undefined'&&updReady&&!$('#updBtn2')){var ub=document.createElement('button');ub.id='updBtn2';ub.className='big go';ub.textContent='⟳ Neue Version – Neu laden';$('#homeCp').after(ub)}$('#homeChips').innerHTML=chips();$('#homeCp').textContent=BT.cp?'🚲 Garmin-Pedale: '+BT.cp.status+' (trennen)':'🚲 Garmin-Pedale verbinden';
 $('#homeNote').innerHTML=!window.isSecureContext?'<div class="note">Bluetooth braucht https oder http://localhost – starte die App mit serve.sh.</div>':(!navigator.bluetooth?'<div class="note">Dieser Browser hat kein Web Bluetooth. Nimm Chrome/Chromium (siehe README). Der Simulator geht trotzdem.</div>':'');
 $('#homeProfile').textContent=S.weight+' kg · FTP '+S.ftp+' W ('+(S.ftp/S.weight).toFixed(1)+' W/kg) · Max-Puls '+S.maxhr+' · '+S.bots+' Bots';
 var h=load('vt.rides',[]);renderHomeRepeat();renderWeekCard(h);$('#homeRides').innerHTML=h.length?h.slice(0,4).map(function(r){return '<div style="margin:.3rem 0">'+new Date(r.date).toLocaleDateString('de-CH')+' · '+escHtml(r.route)+' · '+(r.dist/1000).toFixed(1)+' km · '+fmtT(r.t)+' · Ø '+r.avgP+' W</div>'}).join(''):'Noch keine Fahrten.'}
function weekRange(nowMs){var d=new Date(nowMs||Date.now()),day=(d.getDay()+6)%7;return{start:new Date(d.getFullYear(),d.getMonth(),d.getDate()-day,0,0,0,0).getTime(),end:new Date(d.getFullYear(),d.getMonth(),d.getDate()-day+7,0,0,0,0).getTime()}}
function weekStats(rides,nowMs){var rg=weekRange(nowMs),cnt=0,sec=0,dist=0,tss=0;(rides||[]).forEach(function(r){if(!r)return;var ts=r.date?Date.parse(r.date):NaN;if(!isFinite(ts)&&typeof r.start==='number')ts=r.start;if(!isFinite(ts)||ts<rg.start||ts>=rg.end)return;cnt++;sec+=Math.max(0,+r.t||0);dist+=Math.max(0,+r.dist||0);tss+=Math.max(0,+r.tss||0)});var min=Math.round(sec/60),goal=normWeekGoalMin(S.weekGoalMin),pct=goal>0?Math.round(sec/(goal*60)*100):0;return{cnt:cnt,sec:sec,min:min,distKm:dist/1000,tss:Math.round(tss),goalMin:goal,pct:pct,done:pct>=100}}
function renderHomeRepeat(){var b=$('#homeRepeat');if(!b)return;var c=loadLastCfg();if(!c){b.style.display='none';b.textContent='';b.title='';return}var txt='↻ Nochmal: '+c.label;b.textContent=txt;b.title=txt;b.style.display=''}
function renderWeekCard(rides){var el=$('#weekCard');if(!el)return;var st=weekStats(rides||load('vt.rides',[]));el.classList.toggle('done',st.done);var badge=st.done?('✓ Wochenziel erreicht! ('+st.pct+' %)'):(st.pct+' % von '+fmtHM(st.goalMin));var meta=st.cnt===0?('Noch keine Fahrt diese Woche · Ziel: '+fmtHM(st.goalMin)):((st.cnt===1?'1 Fahrt':st.cnt+' Fahrten')+' · '+fmtHM(st.min)+' · '+st.distKm.toFixed(1)+' km'+(st.tss>0?' · '+st.tss+' TSS':''));el.innerHTML='<div class="wk-top"><span class="wk-title">Diese Woche · Mo–So</span><span class="wk-badge">'+badge+'</span></div><div class="wk-meta">'+meta+'</div><div class="wk-bar"><div class="wk-fill" style="width:'+Math.min(100,st.pct)+'%"></div></div>'}
var MODES=[{id:'free',l:'Freie Fahrt',d:'Steigung wirkt aufs virtuelle Tempo'},{id:'erg',l:'Ziel-Watt-Training',d:'Intervalle: du hältst die Watt (Gang/Widerstand)'},{id:'cad',l:'Kadenz-Training',d:'Trittfrequenz-Bereiche halten'},{id:'ftp',l:'FTP-Test',d:'Rampentest, bestimmt deine FTP'}];
function renderTzSetup(){
 var wrap=$('#tzWrap'),row=$('#tzRow');if(!wrap||!row)return;
 var showTz=SEL.mode==='free';
 wrap.style.display=showTz?'block':'none';
 if(!showTz)return;
 var curTz=normFreeTz(SEL.tz);
 row.innerHTML=FREE_TZ_ORD.map(function(z){
  var sel=curTz===z;
  if(!z)return '<button type="button" class="tz-pill'+(sel?' sel':'')+'" data-tz="0" id="tz-opt-0" aria-pressed="'+sel+'"><span class="tz-pill-top">Ohne</span><small>Frei ohne Vorgabe</small></button>';
  var tb=tzBounds(z),dotCol=PZC[z-1]||'#ff8a1f';
  return '<button type="button" class="tz-pill'+(sel?' sel':'')+'" data-tz="'+z+'" id="tz-opt-'+z+'" aria-pressed="'+sel+'"><span class="tz-pill-top"><span class="tz-pill-dot" style="background:'+dotCol+'"></span>'+tb.d.name+'</span><small>'+tb.loW+'–'+tb.hiW+' W</small></button>';
 }).join('');
}
function renderSetup(){
 $('#modeRow').innerHTML=MODES.map(function(m){return '<button class="opt'+(SEL.mode===m.id?' sel':'')+'" data-mode="'+m.id+'">'+m.l+'<small>'+m.d+'</small></button>'}).join('');
 $('#routeRow').innerHTML=Object.keys(ROUTES).map(function(k){var r=ROUTES[k];return '<button class="opt'+(SEL.route===k?' sel':'')+'" data-route="'+escHtml(k)+'">'+escHtml(r.name)+'<small>'+escHtml(r.desc)+'</small></button>'}).join('');
 var l=SEL.mode==='erg'||SEL.mode==='cad'?woList(SEL.mode):null;$('#woWrap').style.display=l||SEL.mode==='ftp'?'block':'none';if(SEL.mode==='ftp'){$('#woTitle').textContent='FTP-Rampentest';$('#woRow').innerHTML='<p>5 min einfahren, dann jede Minute +'+Math.max(10,Math.round(S.ftp*.09/5)*5)+' W, bis du die Vorgabe nicht mehr halten kannst (10 s unter 60 %). Neue FTP = 75 % deiner besten Minute. Mit deinen Pedalen: Gang/Widerstand so wählen, dass du die Ziel-Watt triffst.</p>'}
 if(l){$('#woTitle').textContent=SEL.mode==='erg'?'Workout (Ziel-Watt in % deiner FTP '+S.ftp+' W)':'Kadenz-Workout';var cw=findWo(SEL.mode,SEL.wo[SEL.mode]).id;
  $('#woRow').innerHTML=l.map(function(w){var badge=w.custom?'<span class="wo-badge">Eigenes</span>':'',mini=SEL.mode==='erg'?woMiniSvg(w):'',btn='<button type="button" class="opt'+(cw===w.id?' sel':'')+'" data-wo="'+esc(w.id)+'">'+esc(w.name)+badge+'<small>'+esc(w.desc)+'</small>'+mini+'</button>';return w.custom?'<div class="wo-item">'+btn+'<button type="button" class="wo-edit" data-woedit="'+esc(w.id)+'" title="Workout bearbeiten" aria-label="Workout bearbeiten">✎</button><button type="button" class="wo-del" data-wodel="'+esc(w.id)+'" title="Eigenes Workout löschen" aria-label="Eigenes Workout löschen">×</button></div>':btn}).join('')+(SEL.mode==='erg'?'<button type="button" class="opt" id="woNewBtn">+ Eigenes Workout<small>Intervalle oder Z2-Block zusammenstellen</small></button><button type="button" class="opt" data-act="editor">📂 Import / Editor<small>Import .zwo/.erg/.mrc · Schritte</small></button>':'')}
 renderTzSetup()}
function renderSensors(){
 $('#btNote').innerHTML=!window.isSecureContext?'<div class="note">Bluetooth braucht http://localhost oder https. Starte die App mit ./serve.sh und öffne http://localhost:8080.</div>':(!navigator.bluetooth?'<div class="note">Kein Web Bluetooth in diesem Browser. Unter Ubuntu: Chrome oder Chromium, ggf. chrome://flags → «Experimental Web Platform features» aktivieren (README).</div>':'');
 $('#sensorRows').innerHTML='<p>Für ein normales Indoor-Bike reichen die Garmin-Pedale (Leistung + Kadenz) und optional ein Pulsgurt. Ein Smart-Trainer ist nicht nötig.</p>'+Object.keys(SENS).map(function(k){var b=BT[k],st=b?b.status:'nicht verbunden',cls=b?(b.status==='verbunden'?'ok':'warn'):'';
  return '<div class="srow"><div>'+SENS[k].label+'<div class="mut" style="font-size:1rem">'+SENS[k].hint+'</div></div><div class="st '+cls+'" id="st-'+k+'">'+(b?escHtml(b.name)+': ':'')+st+'</div><div class="v" id="sv-'+k+'"></div><div><button data-bt="'+k+'" id="bt-'+k+'">'+(b?(b.status==='verbunden'||/verbinde|suche|wartet/.test(b.status)?'Trennen':'Verbinden'):'Verbinden')+'</button></div></div>'}).join('');
 $('#simRows').innerHTML='<div class="step"><span>Simulator</span><span></span><button data-sim="on" id="sim-on">'+(sim.on?'Ein ✓':'Aus')+'</button><span></span></div>'+
  '<div class="step"><span>Leistung</span><button data-sim="p-" id="sim-p-">−</button><span class="val">'+sim.power+' W</span><button data-sim="p+" id="sim-p+">+</button></div>'+
  '<div class="step"><span>Kadenz</span><button data-sim="c-" id="sim-c-">−</button><span class="val">'+sim.cad+' U/min</span><button data-sim="c+" id="sim-c+">+</button></div>'+
  '<div class="step"><span>Auto-Fahrer (folgt Workout)</span><span></span><button data-sim="auto" id="sim-auto">'+(sim.auto?'Ein ✓':'Aus')+'</button><span></span></div>';
 updSensorVals()}
function updSensorVals(){if(curScreen!=='sensors')return;var v={ftms:[],cp:[],csc:[],hrm:[]};
 if(SRC.power.ftms)v.ftms.push(Math.round(SRC.power.ftms.v)+' W');if(SRC.cad.ftms)v.ftms.push(Math.round(SRC.cad.ftms.v)+' rpm');
 if(SRC.power.cp)v.cp.push(Math.round(SRC.power.cp.v)+' W');if(SRC.cad.cp)v.cp.push(Math.round(SRC.cad.cp.v)+' rpm');
 if(SRC.cad.csc)v.csc.push(Math.round(SRC.cad.csc.v)+' rpm');if(SRC.hr.hrm)v.hrm.push(SRC.hr.hrm.v+' bpm');
 Object.keys(v).forEach(function(k){var e=$('#sv-'+k);if(e)e.textContent=BT[k]?v[k].join(' · '):''})}
function updSensorsUI(){if(curScreen==='sensors'){var a=document.activeElement&&document.activeElement.id;renderSensors();if(a&&document.getElementById(a))document.getElementById(a).focus()}if(curScreen==='home')renderHome()}
var SETS=[{k:'weight',l:'Körpergewicht',u:'kg',min:35,max:160,st:1},{k:'bike',l:'Velogewicht',u:'kg',min:5,max:25,st:.5},{k:'ftp',l:'FTP',u:'W',min:80,max:500,st:5},{k:'maxhr',l:'Max. Puls',u:'bpm',min:120,max:220,st:1},{k:'weekGoalMin',l:'Wochenziel',min:60,max:900,st:30,fmt:function(v){return fmtHM(v)}},{k:'pwAvg',l:'Watt-Glättung',vals:[1,3,10],opts:['1 s','3 s','10 s']},{k:'drinkMin',l:'Trink-Erinnerung',vals:[0,10,15,20],opts:['Aus','10 min','15 min','20 min']},{k:'autoPause',l:'Auto-Pause',vals:[0,5,10],opts:['Aus','5 s','10 s']},{k:'diff',l:'Trainer-Schwierigkeit',u:'%',min:0,max:100,st:10},{k:'bots',l:'Anzahl Bots',u:'',min:0,max:10,st:1},{k:'botlvl',l:'Bot-Stärke',opts:['leicht','mittel','stark']},{k:'sound',l:'Töne',opts:['aus','ein']},{k:'ghost',l:'Ghost (eigene Bestfahrt)',opts:['aus','ein']},{k:'roll',l:'Kamera-Neigung in Kurven',opts:['aus','ein']}];
function renderSettings(){var kitHtml='<div class="kit-row" id="kitRow"><span class="kit-lbl">Pro-Team-Kit</span><div class="kit-pills">'+PRO_KITS.map(function(kt){return '<button class="kit-pill'+(S.kit===kt.id?' sel':'')+'" data-kit="'+kt.id+'" aria-pressed="'+(S.kit===kt.id)+'" id="kit-'+kt.id+'"><span class="kit-dot" style="background:'+kt.col+'"></span>'+kt.name+'</button>'}).join('')+'</div></div>';$('#setRows').innerHTML=kitHtml+SETS.map(function(s){var v=s.fmt?s.fmt(S[s.k]):(s.vals?(s.opts[Math.max(0,s.vals.indexOf(S[s.k]))]):(s.opts?s.opts[S[s.k]]:S[s.k]+' '+s.u));return '<div class="step"><span>'+s.l+'</span><button data-k="'+s.k+'" data-d="-1" id="s-'+s.k+'-m">−</button><span class="val">'+v+'</span><button data-k="'+s.k+'" data-d="1" id="s-'+s.k+'-p">+</button></div>'}).join('')+'<p>Trainer-Schwierigkeit: wie stark Steigungen an den Smart-Trainer gehen (50 % = halbe Steigung, wie bei Zwift).</p>'}
function renderHistory(){var h=load('vt.rides',[]);if(!h.length){$('#histList').innerHTML='<p>Noch keine Fahrten gespeichert.</p>';return}
 $('#histList').innerHTML='<table><tr><th>Datum</th><th>Route</th><th>Modus</th><th>Zeit</th><th>km</th><th>Ø W</th><th>NP</th><th>Ø Puls</th><th>Hm</th><th>TSS</th></tr>'+h.slice(0,15).map(function(r){return '<tr><td>'+new Date(r.date).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+'</td><td>'+escHtml(r.route)+'</td><td>'+escHtml(r.wo||{free:'Freie Fahrt'}[r.mode]||r.mode)+'</td><td>'+fmtT(r.t)+'</td><td>'+(r.dist/1000).toFixed(1)+'</td><td>'+r.avgP+'</td><td>'+r.np+'</td><td>'+(r.avgHr||'–')+'</td><td>'+r.elev+'</td><td>'+r.tss+'</td></tr>'}).join('')+'</table>'}
function renderSummary(r,pw){$('#sumTitle').textContent=r.woDone?'Workout geschafft! 🎉':'Fahrt beendet';
 $('#sumSub').textContent=r.route+(r.wo?' · '+r.wo:'')+' · Platz '+r.rank+' von '+r.of;
 var c=[['Zeit',fmtT(r.t)],['Distanz',(r.dist/1000).toFixed(2)+' km'],['Ø Tempo',r.avgSpd.toFixed(1)+' km/h'],['Höhenmeter',r.elev+' Hm'],['Ø Leistung',r.avgP+' W'],['Max. Leistung',r.maxP+' W'],['Normalized Power',r.np+' W'],['TSS',r.tss],['Ø Puls',r.avgHr?r.avgHr+' bpm':'–'],['Max. Puls',r.maxHr?r.maxHr+' bpm':'–'],['Ø Kadenz',r.avgCad?r.avgCad+' U/min':'–'],['Arbeit',r.kj+' kJ']];
 if(r.cmp!=null)c.push(['Im Zielbereich',r.cmp+' %']);
 $('#sumExtra').innerHTML=woLogHtml(r)+extrasHtml(r)+lapsHtml(r,'sum');if(r.ftpTest)$('#sumTitle').textContent='FTP-Test abgeschlossen 💪';$('#sumGrid').innerHTML=c.map(function(e){return '<div class="card"><div class="lab">'+e[0]+'</div><div class="v">'+e[1]+'</div></div>'}).join('');
 setTimeout(function(){var cc=$('#sumChart');sizeC(cc);var x=cc.getContext('2d'),W=cc.width,H=cc.height,mxp=Math.max(S.ftp*1.5,amax(pw.concat([1])));x.clearRect(0,0,W,H);
  for(var i=0;i<pw.length;i++){var X=i/pw.length*W,h=pw[i]/mxp*H;x.fillStyle=pZone(pw[i])[1];x.fillRect(X,H-h,Math.max(1,W/pw.length+.5),h)}
  x.strokeStyle='rgba(255,255,255,.5)';x.setLineDash([6,6]);var fy=H-S.ftp/mxp*H;x.beginPath();x.moveTo(0,fy);x.lineTo(W,fy);x.stroke();x.setLineDash([]);x.fillStyle='#fff';x.font=Math.round(H*.1)+'px sans-serif';x.fillText('FTP',6,fy-6)},30)}


