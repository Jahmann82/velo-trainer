/* v0.16.34: Empfehlung (#homePick), Pause-Status (#pauseStats), Workout-Favoriten (.wo-fav-btn), ~kcal & Handy-Toast */
var HP1634_WHY={
 z2:'Ruhiger Ausgleich nach harter Einheit',
 z2_base:'Lockere Grundlage für deine Ausdauer',
 ss:'Solider Grundstein für deine FTP',
 thr2x12:'Gezielte Schwellenarbeit für mehr Konstanz',
 ou3x9:'Laktat-Toleranz rund um deine Schwelle',
 vo2:'Frischer Reiz für deine maximale Leistung',
 short:'Kompakte Einheit mit knackigen Spitzen'
};
function pickTodayWo1634(rides,nowMs){
 var list=(WORKOUTS&&WORKOUTS.erg)?WORKOUTS.erg:[];
 if(!list.length)return null;
 var now=typeof nowMs==='number'?nowMs:Date.now();
 var byId={};for(var i=0;i<list.length;i++)byId[list[i].id]=list[i];
 var arr=Array.isArray(rides)?rides:[];
 var hard48=false;
 for(var j=0;j<arr.length;j++){
  var r=arr[j];if(!r)continue;
  var ts=r.date?Date.parse(r.date):NaN;
  if(!isFinite(ts)&&typeof r.start==='number')ts=r.start;
  if(!isFinite(ts)||now-ts>48*3600*1000||ts>now+3600*1000)continue;
  var tss=Number(r.tss)||0;
  var hiPct=0;
  if(Array.isArray(r.pZones)&&r.pZones.length>=5){
   var zTot=0,zHi=0;
   for(var z=0;z<r.pZones.length;z++){var v=Number(r.pZones[z])||0;zTot+=v;if(z>=3)zHi+=v}
   if(zTot>0)hiPct=zHi/zTot;
  }
  if(tss>=50||(hiPct>=0.30&&(Number(r.t)||0)>=600)){hard48=true;break}
 }
 if(hard48&&byId.z2){return {wo:byId.z2,why:HP1634_WHY.z2}}
 var pool=['ss','thr2x12','ou3x9','vo2','short'].filter(function(id){return !!byId[id]});
 if(!pool.length)return {wo:list[0],why:HP1634_WHY.ss};
 var recentCount={},lastName='';
 for(var k=0;k<arr.length;k++){
  var rd=arr[k];if(!rd)continue;
  var rts=rd.date?Date.parse(rd.date):NaN;
  if(!lastName&&rd.wo)lastName=String(rd.wo);
  if(isFinite(rts)&&now-rts<=14*86400*1000&&rd.wo){
   recentCount[rd.wo]=(recentCount[rd.wo]||0)+1;
  }
 }
 var dayIdx=Math.floor(now/86400000)%pool.length;
 var best=pool[dayIdx],bestScore=1e9;
 for(var m=0;m<pool.length;m++){
  var idx=(dayIdx+m)%pool.length,id=pool[idx],w=byId[id];
  var c=(recentCount[w.name]||0)*10+(lastName===w.name?25:0)+m;
  if(c<bestScore){bestScore=c;best=id}
 }
 var chosen=byId[best]||list[0];
 return {wo:chosen,why:HP1634_WHY[chosen.id]||HP1634_WHY.ss};
}
function renderHomePick1634(){
 var el=document.getElementById('homePick');if(!el)return;
 var pick=pickTodayWo1634(load('vt.rides',[]));
 if(!pick||!pick.wo){el.style.display='none';el.innerHTML='';return}
 var w=pick.wo,st=woStats1629(w);
 var e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 el.dataset.woid=w.id;
 el.style.display='flex';
 el.innerHTML='<div class="hp-top"><span class="hp-lbl">Empfehlung für heute</span><span class="hp-why" id="hpReason">'+e(pick.why)+'</span></div>'+
  '<div class="hp-body">'+
   '<div class="hp-svg">'+miniSvg1629(w,'erg')+'</div>'+
   '<div class="hp-info"><div class="hp-name" id="hpName">'+e(w.name)+'</div><div class="hp-meta" id="hpMeta">'+Math.round(st.T/60)+' min · ~'+st.tss+' TSS</div></div>'+
   '<button type="button" id="homePickGo" class="hp-go" data-pickwo="'+e(w.id)+'">Starten</button>'+
  '</div>';
}
var _renderHome1634=renderHome;
renderHome=function(){var res=_renderHome1634.apply(this,arguments);try{renderHomePick1634()}catch(e){console.error(e)}return res};
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('#homePickGo');if(!b)return;
 var id=b.dataset.pickwo;if(!id)return;
 var lc=typeof loadLastCfg==='function'?loadLastCfg():null;
 var rt=(lc&&lc.route&&ROUTES[lc.route])?lc.route:(ROUTES[SEL.route]?SEL.route:'coast');
 SEL.mode='erg';SEL.wo.erg=id;SEL.route=rt;save('vt.sel',SEL);
 startRide({mode:'erg',route:rt,wo:id,tod:SEL.tod,wx:SEL.wx});
});

/* Pause-Menü: kompakte Statuszeile (#pauseStats) */
function updPauseStats1634(){
 var el=document.getElementById('pauseStats');if(!el)return;
 if(!R){el.innerHTML='';return}
 var sm=R.samples||[];
 var pw=sm.map(function(x){return x[0]});
 var avgP=pw.length?Math.round(pw.reduce(function(a,b){return a+b},0)/pw.length):Math.round(R.p3||0);
 var NP=np(pw),IF=S.ftp>0?NP/S.ftp:0,tss=Math.round(IF*IF*((R.t||0)/3600)*100);
 var hrCur=cur('hr').v||0;
 if(!(hrCur>0)){
  var hrs=sm.map(function(x){return x[1]}).filter(function(v){return v>0});
  if(hrs.length)hrCur=Math.round(hrs.reduce(function(a,b){return a+b},0)/hrs.length);
 }
 var r1='Gefahren '+fmtT(R.t||0)+' · Ø '+avgP+' W · '+tss+' TSS'+(hrCur>0?(' · ♥ '+Math.round(hrCur)+' bpm'):'');
 var e=function(t){return String(t==null?'':t).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]})};
 var html='<div class="ps-row1" id="psRow1">'+e(r1)+'</div>';
 if(R.wo&&R.wo.def&&Array.isArray(R.wo.def.steps)&&R.wo.def.steps.length){
  var steps=R.wo.def.steps,n=steps.length,idx=Math.min(R.wo.i,n-1),st=steps[idx];
  var remTot=0;
  if(!R.wo.done){
   remTot=Math.max(0,(st.d||0)-(R.wo.t||0));
   for(var k=idx+1;k<n;k++)remTot+=(steps[k].d||0);
  }
  var ws=typeof ws1628Sum==='function'?ws1628Sum():null;
  var stars=ws&&isFinite(+ws.earned)?(+ws.earned):0;
  var stTxt=(Math.round(stars*10)/10).toFixed(1);
  var r2=R.wo.done
   ?('Workout abgeschlossen · <span class="ps-star">★ '+stTxt+'</span>')
   :(e('Abschnitt '+(idx+1)+'/'+n+' ('+(st.l||('Block '+(idx+1)))+') · Noch '+fmtT(remTot)+' · ')+'<span class="ps-star">★ '+stTxt+'</span>');
  html+='<div class="ps-row2" id="psRow2">'+r2+'</div>';
 }
 el.innerHTML=html;
}
var _pause1634=pause;
pause=function(on){var res=_pause1634.apply(this,arguments);if(on){try{updPauseStats1634()}catch(e){console.error(e)}}return res};

/* Workout-Favoriten (.wo-fav-btn, vt.wofav) & ~kcal in #woPrev */
function loadWoFavs1634(){var a=load('vt.wofav',[]);return Array.isArray(a)?a.map(String):[]}
function saveWoFavs1634(a){save('vt.wofav',Array.isArray(a)?a:[])}
function isWoFav1634(id){return loadWoFavs1634().indexOf(String(id))>=0}
function toggleWoFav1634(id){
 id=String(id||'');if(!id)return;
 var favs=loadWoFavs1634(),ix=favs.indexOf(id);
 if(ix>=0)favs.splice(ix,1);else favs.push(id);
 saveWoFavs1634(favs);
 renderSetup();
}
function decorateWoFavs1634(){
 var row=document.getElementById('woRow');if(!row)return;
 if(SEL.mode!=='erg'&&SEL.mode!=='cad')return;
 var favs=loadWoFavs1634();
 var favSet={};for(var i=0;i<favs.length;i++)favSet[favs[i]]=true;
 var btns=Array.prototype.slice.call(row.querySelectorAll('button[data-wo]'));
 if(!btns.length)return;
 var items=[];
 btns.forEach(function(btn){
  var id=btn.dataset.wo;
  var wrap=btn.parentNode&&btn.parentNode.classList&&btn.parentNode.classList.contains('wo-item')?btn.parentNode:null;
  if(!wrap){
   wrap=document.createElement('div');wrap.className='wo-item';
   btn.parentNode.insertBefore(wrap,btn);wrap.appendChild(btn);
  }
  if(wrap.querySelector('.wo-del'))wrap.classList.add('wo-has-del');
  var fb=wrap.querySelector('.wo-fav-btn');
  if(!fb){
   fb=document.createElement('button');fb.type='button';fb.className='wo-fav-btn';
   fb.textContent='★';wrap.appendChild(fb);
  }
  var on=!!favSet[id];
  fb.dataset.wofav=id;
  fb.classList.toggle('on',on);
  fb.setAttribute('aria-pressed',on?'true':'false');
  fb.setAttribute('aria-label',on?'Favorit entfernen':'Als Favorit merken');
  fb.title=on?'Favorit entfernen':'Als Favorit merken';
  items.push({el:wrap,fav:on});
 });
 var extras=[];
 Array.prototype.slice.call(row.children).forEach(function(ch){
  if(!ch.classList||!ch.classList.contains('wo-item'))extras.push(ch);
 });
 var ordered=items.filter(function(x){return x.fav}).concat(items.filter(function(x){return !x.fav}));
 ordered.forEach(function(x){row.appendChild(x.el)});
 extras.forEach(function(x){row.appendChild(x)});
}
document.addEventListener('click',function(e){
 var fb=e.target.closest&&e.target.closest('.wo-fav-btn');if(!fb)return;
 e.preventDefault();e.stopPropagation();if(e.stopImmediatePropagation)e.stopImmediatePropagation();
 toggleWoFav1634(fb.dataset.wofav);
},true);
var _renderSetup1634=renderSetup;
renderSetup=function(){var res=_renderSetup1634.apply(this,arguments);try{decorateWoFavs1634()}catch(e){console.error(e)}return res};

function woKcal1634(w){
 if(!w||!Array.isArray(w.steps))return 0;
 var joules=0;
 w.steps.forEach(function(s){
  var n=Math.max(1,Math.round((s.d||0)/10)),dt=(s.d||0)/n;
  for(var k=0;k<n;k++)joules+=stepP1629(s,(k+.5)/n)*S.ftp*dt;
 });
 return Math.round(joules/1000);
}
var _prev1634=prev1629;
prev1629=function(){
 _prev1634();
 try{
  var pv=document.getElementById('woPrev');if(!pv||pv.style.display==='none')return;
  var stRow=pv.querySelector('.wp-stats');if(!stRow)return;
  var w=findWo(SEL.mode,SEL.wo[SEL.mode]);if(!w||!w.steps)return;
  var kcal=woKcal1634(w);
  var existing=document.getElementById('wpKcal');
  if(!existing){
   stRow.insertAdjacentHTML('beforeend','<div><b id="wpKcal">~'+kcal+' kcal</b><small>Energie</small></div>');
  }else{
   existing.textContent='~'+kcal+' kcal';
  }
  stRow.classList.add('has-kcal');
 }catch(e){console.error(e)}
};

/* Handy-Portrait Toast-Position Fix: #toast immer sauber unterhalb .hud.topbar & #hWo */
toastPos1630=function(){
 var t=document.getElementById('toast');if(!t)return;
 if(curScreen!=='ride'){t.style.removeProperty('top');return}
 var y=0;
 var addEl=function(e){
  if(!e)return;
  var cs=getComputedStyle(e);
  if(cs.display==='none'||cs.visibility==='hidden'||parseFloat(cs.opacity)===0)return;
  var r=e.getBoundingClientRect();
  if(r.width>0&&r.height>0&&r.top<innerHeight*0.55)y=Math.max(y,r.bottom);
 };
 addEl(document.querySelector('#ride .hud.topbar'));
 document.querySelectorAll('#ride .hud.topbar .tile').forEach(addEl);
 ['hWo','woListChip','hTz','hNext','climbHud'].forEach(function(id){addEl(document.getElementById(id))});
 if(y>0)t.style.setProperty('top',Math.round(y+8)+'px','important');
};
var _toast1634=toast;
toast=function(m,ms){
 var res=_toast1634(m,ms);
 try{toastPos1630();requestAnimationFrame(function(){try{toastPos1630()}catch(e){}})}catch(e){}
 return res;
};
var _updHUD1634=updHUD;
updHUD=function(){
 var res=_updHUD1634.apply(this,arguments);
 var t=document.getElementById('toast');
 if(t&&t.classList.contains('show')){try{toastPos1630()}catch(e){}}
 return res;
};
window.addEventListener('resize',function(){
 var t=document.getElementById('toast');
 if(t&&t.classList.contains('show')){try{toastPos1630()}catch(e){}}
});
if(curScreen==='home'){try{renderHomePick1634()}catch(e){}}
/* v0.16.35: Workout-Abschluss-Hinweis in #summary & Einstellungen-Sync für Watt-Glättung */
var _renderSummary1635=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary1635.apply(this,arguments);
 try{
  var wd=document.getElementById('sumWoDone');
  if(wd){
   if(r&&r.woDone&&!r.ftpTest){
    var ws=r.woStars||(typeof W1628!=='undefined'&&W1628.pend)||null;
    var parts=['<span class="swd-ok">✓</span><span>Workout abgeschlossen</span>'];
    if(ws&&ws.total>0){
     var e=Math.round((+ws.earned||0)*2)/2;
     parts.push('<span class="swd-star">★ '+e+'/'+ws.total+'</span>');
    }
    parts.push('<span>Gesamtzeit '+fmtT(r.t||0)+'</span>');
    wd.innerHTML=parts.join('<span class="mut">·</span>');
    wd.classList.add('show');
   }else{
    wd.innerHTML='';
    wd.classList.remove('show');
   }
  }
 }catch(e){console.error(e)}
 return res;
};
var _renderSettings1635=renderSettings;
renderSettings=function(){
 var res=_renderSettings1635.apply(this,arguments);
 try{syncPwAvgUI()}catch(e){}
 return res;
};
