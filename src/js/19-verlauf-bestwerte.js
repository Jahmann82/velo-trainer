/* v0.16.31: Fokus-HUD, Verlauf-Filter + Sterne-Badge, Nochmal fahren aus Detail */
function setHudFocus(on){document.body.classList.toggle('hud-focus',!!on);var b=document.getElementById('hudFocusBtn');if(b)b.setAttribute('aria-pressed',on?'true':'false');try{lay1629()}catch(e){}}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#hudFocusBtn');if(!b)return;e.preventDefault();setHudFocus(!document.body.classList.contains('hud-focus'))});
document.addEventListener('keydown',function(e){if((e.key==='h'||e.key==='H')&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&curScreen==='ride'){var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.isContentEditable))return;e.preventDefault();setHudFocus(!document.body.classList.contains('hud-focus'))}});
var HF1631=load('vt.histFilter','all');
function histCat1631(r){var wo=!r.ftpTest&&r.mode==='free'?false:true;return {all:1,wo:wo||!!r.woStars||(!!r.wo&&r.mode!=='free'),tz:r.mode==='free'&&!!(r.tzSum&&typeof r.tzSum==='object'),free:r.mode==='free'&&!r.ftpTest}}
function wsBadge1631(r){var w=r&&r.woStars;if(!w||!w.total)return '';var e=Math.round((+w.earned||0)*2)/2;return '<span class="ws-hb" title="Workout-Sterne">★ '+e+'/'+w.total+'</span>'}
var _tzHB1631=tzHistBadgeHtml;tzHistBadgeHtml=function(r){var a='';try{a=wsBadge1631(r)}catch(e){}return a+_tzHB1631(r)};
var _renderHistory1631=renderHistory;renderHistory=function(){var all=load('vt.rides',[]),f=HF1631;
 var fr=all.filter(function(r){return r&&histCat1631(r)[f]});
 var orig=load;var res;
 try{load=function(k,d){return k==='vt.rides'?fr:orig(k,d)};res=_renderHistory1631.apply(this,arguments)}finally{load=orig}
 var hl=document.getElementById('histList');if(!hl)return res;
 if(all.length&&!fr.length)hl.innerHTML='<p id="histEmpty">Keine Fahrten in diesem Filter.</p>';
 var row=document.getElementById('histFilter');if(!row){row=document.createElement('div');row.id='histFilter';row.className='hf-row';row.setAttribute('role','group');row.setAttribute('aria-label','Verlauf filtern');hl.parentNode.insertBefore(row,hl)}
 row.style.display=all.length?'flex':'none';
 row.innerHTML=[['all','Alle'],['wo','Workouts'],['tz','Zielzone'],['free','Freie Fahrt']].map(function(x){return '<button type="button" data-hf="'+x[0]+'" class="'+(x[0]===f?'sel':'')+'" aria-pressed="'+(x[0]===f)+'">'+x[1]+'</button>'}).join('');
 return res};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-hf]');if(!b)return;e.preventDefault();HF1631=b.dataset.hf;save('vt.histFilter',HF1631);renderHistory()});
function repeatCfg1631(r){var rk=null;for(var k in ROUTES)if(ROUTES[k]&&ROUTES[k].name===r.route){rk=k;break}if(!rk)rk=ROUTES[r.routeKey]?r.routeKey:'coast';
 var mode=r.ftpTest?'ftp':(r.mode==='erg'||r.mode==='cad'?r.mode:'free');
 if(mode==='ftp')return {mode:'erg',route:rk,wo:'ramp',ftp:true};
 if(mode==='free')return {mode:'free',route:rk,tz:normFreeTz(r.tzSum&&r.tzSum.z),dur:normFreeDur(r.dur!=null?r.dur:SEL.dur)};
 var l=woList(mode),w=null;for(var i=0;i<l.length;i++)if(l[i].name===r.wo||l[i].id===r.woId){w=l[i];break}
 return {mode:mode,route:rk,wo:w?w.id:l[0].id}}
var _renderDetail1631=renderDetail;renderDetail=function(){var res=_renderDetail1631.apply(this,arguments);try{var bk=document.getElementById('d-back');if(bk&&!document.getElementById('detRepeat'))bk.insertAdjacentHTML('beforebegin','<button type="button" class="go" id="detRepeat">↻ Nochmal fahren</button>')}catch(e){}return res};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#detRepeat');if(!b)return;e.preventDefault();var r=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];if(!r)return;var c=repeatCfg1631(r);
 SEL.mode=c.ftp?'ftp':c.mode;SEL.route=c.route;if(c.mode!=='free'&&!c.ftp)SEL.wo[c.mode]=c.wo;if(c.mode==='free'){SEL.tz=c.tz;SEL.dur=normFreeDur(c.dur)}save('vt.sel',SEL);setHudFocus(false);startRide(c)});
/* v0.16.32: Verlauf-Wochenzeile & Detail-Workout-Bestwert */
/* v0.16.96: Rest bis Wochenziel aus weekStats().leftMin («noch …»), wie Startseite */
/* v0.16.105: Vorwochen-Vergleich der Trainingszeit wie Startseite (fmtWeekVsPrev16104) */
/* v0.16.109: unter der Wochenzeile Kalendertage seit neuester gespeicherter Fahrt (#histLastAgo) */
/* v0.16.111: Distanz vs. Vorwoche wie Startseite (fmtWeekDistVsPrev16110) */
function renderHistLastAgo16109(all){var el=document.getElementById('histLastAgo');if(!el)return;
 var txt='';
 try{
  if(typeof newestRideMs16107==='function'&&typeof fmtLastRideAgo16107==='function')
   txt=fmtLastRideAgo16107(newestRideMs16107(all||[]))||'';
 }catch(e){}
 el.textContent=txt;el.style.display=txt?'':'none';
}
function renderHistWeek1632(all){var el=document.getElementById('histWeekBar');if(!el)return;
 var rides=all||[],st=weekStats(rides),rg=weekRange(),stars=0;
 rides.forEach(function(r){if(!r)return;var ts=r.date?Date.parse(r.date):NaN;if(!isFinite(ts)&&typeof r.start==='number')ts=r.start;if(!isFinite(ts)||ts<rg.start||ts>=rg.end)return;
  if(r.woStars&&isFinite(+r.woStars.earned))stars+=Math.max(0,+r.woStars.earned)});
 var fmtLeft=typeof fmtHMCompact1643==='function'?fmtHMCompact1643:fmtHM;
 var leftHtml=!st.done&&st.goalMin>0?' · <span class="hw-left">noch '+fmtLeft(st.leftMin)+'</span>':'';
 /* v0.16.105: kompakter Vorwochen-Vergleich (nur wenn Vorwoche ≥1 Fahrt) */
 /* v0.16.111: zusätzlich Distanz-Vergleich (weekStats.distKm) */
 var prev=weekStats(rides,Date.now()-7*86400000);
 var cmpHtml='';
 if(prev.cnt>0){
  if(typeof fmtWeekVsPrev16104==='function')
   cmpHtml+='<span class="hw-cmp">'+fmtWeekVsPrev16104(st.min,prev.min)+'</span>';
  if(typeof fmtWeekDistVsPrev16110==='function')
   cmpHtml+='<span class="hw-cmp hw-cmp-dist">'+fmtWeekDistVsPrev16110(st.distKm,prev.distKm)+'</span>';
 }
 /* v0.16.109: Letzte Fahrt unter Wochenzeile, vor Fahrtenliste */
 try{renderHistLastAgo16109(rides)}catch(e){}
 if(!st.cnt){el.className='empty';el.innerHTML='<span class="hw-lbl">Diese Woche:</span> noch keine Fahrt'+leftHtml+cmpHtml;return}
 el.className=st.done?'done':'';
 var stTxt=stars>0?' · <span class="hw-star">★ '+(Math.round(stars*10)/10).toFixed(1)+'</span>':'';
 var bar=st.goalMin>0?'<span class="hw-bar" title="'+st.pct+' % vom Wochenziel ('+fmtHM(st.goalMin)+')"><i style="width:'+Math.min(100,st.pct)+'%"></i></span>':'';
 el.innerHTML='<span class="hw-lbl">Diese Woche:</span> <span class="hw-val">'+fmtHM(st.min)+' · '+st.tss+' TSS'+stTxt+leftHtml+'</span>'+bar+cmpHtml}
var _renderHistory1632=renderHistory;renderHistory=function(){var res=_renderHistory1632.apply(this,arguments);try{renderHistWeek1632(load('vt.rides',[]))}catch(e){}return res};
var _renderDetail1632=renderDetail;renderDetail=function(){var res=_renderDetail1632.apply(this,arguments);
 try{var r=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0],el=document.getElementById('detail');
  if(r&&el&&r.woStars&&r.woStars.total>0&&!document.getElementById('detWoBest')){
   var e=+r.woStars.earned||0,t=+r.woStars.total||0,b=r.wo?woBest1630(r.wo,r.date):null;
   var fS=function(v){var x=Math.round(v*2)/2;return x%1?x.toFixed(1):String(x)};
   var cmp=(!b||(e>0&&e>b.earned))?'<span class="ws-nb">★ Neuer Bestwert</span>':'<span class="db-cmp">· Bestwert ★ '+fS(b.earned)+'/'+b.total+'</span>';
   var mut=el.querySelector('.mut');if(mut)mut.insertAdjacentHTML('afterend','<div class="det-best" id="detWoBest"><span class="db-star">★ '+fS(e)+'/'+t+'</span>'+cmp+'</div>');
  }}catch(e){}return res};

/* v0.16.33: Kadenz-Ziel in KADENZ-Kachel, interaktives Block-Tooltip (#profTip) & Bestwerte (#statBestCard) */
function updCadTile1633(){
 var tile=document.getElementById('tCad'),sub=document.getElementById('hCadSub');
 if(!tile||!sub)return;
 var w=R&&R.wo,st=(w&&!w.done&&w.def&&w.def.steps)?w.def.steps[w.i]:null;
 var ct=st&&(Array.isArray(st.cad)&&st.cad.length===2?st.cad:(R&&R.cfg&&R.cfg.mode==='cad'&&Array.isArray(st.c)&&st.c.length===2?st.c:null));
 if(!ct){
  sub.textContent='U/min';
  tile.classList.remove('cad-ok','cad-warn');
  tile.style.borderBottomColor='';
  return;
 }
 var lo=ct[0],hi=ct[1],c=Math.round(cur('cad').v||0);
 sub.textContent='Ziel '+(lo===hi?lo:(lo+'–'+hi));
 var isOk=c>0&&c>=lo&&c<=hi;
 var isWarn=c>0&&(c<lo-5||c>hi+5);
 tile.classList.toggle('cad-ok',isOk);
 tile.classList.toggle('cad-warn',!isOk&&isWarn);
 tile.style.borderBottomColor=isOk?'#3ddc84':(isWarn?'#ffc83d':'');
}
var _updHUD1633=updHUD;
updHUD=function(){var res=_updHUD1633.apply(this,arguments);try{updCadTile1633()}catch(e){}return res};

/* Interaktives Block-Tooltip im unteren Workout-Profil (#prof -> #profTip) */
var PT1633={tm:0,idx:-1,pinned:false};
function hideProfTip1633(){
 if(PT1633.tm){clearTimeout(PT1633.tm);PT1633.tm=0}
 PT1633.idx=-1;PT1633.pinned=false;
 var tip=document.getElementById('profTip');
 if(tip){tip.classList.remove('show');tip.setAttribute('aria-hidden','true')}
}
function profTipActive1633(){
 return curScreen==='ride'&&!!(R&&R.wo&&R.wo.def&&R.wo.def.steps&&R.wo.def.steps.length&&!(R.cfg&&R.cfg.demo))&&typeof W1628!=='undefined'&&W1628.view==='wo';
}
function showProfTip1633(clientX,isTap){
 var pc=document.getElementById('prof'),tip=document.getElementById('profTip');
 if(!pc||!tip||!profTipActive1633()){hideProfTip1633();return}
 var rc=pc.getBoundingClientRect();if(rc.width<=0||rc.height<=0)return;
 var steps=R.wo.def.steps,n=steps.length,tot=0,k;
 for(k=0;k<n;k++)tot+=steps[k].d;if(!tot)return;
 var frac=clamp((clientX-rc.left)/rc.width,0,0.99999),t=frac*tot,acc=0,idx=n-1,t0=0;
 for(k=0;k<n;k++){if(t<=acc+steps[k].d||k===n-1){idx=k;t0=acc;break}acc+=steps[k].d}
 if(isTap&&PT1633.pinned&&PT1633.idx===idx&&tip.classList.contains('show')){hideProfTip1633();return}
 var st=steps[idx],col=zwZoneCol(st),wt=zwStepTxt(st,false);
 var parts=[(idx+1)+'/'+n,st.l||'Abschnitt'];
 if(wt)parts.push(wt);
 parts.push(fmtT(st.d));
 if(Array.isArray(st.cad)&&st.cad.length===2&&!(R.cfg&&R.cfg.mode==='cad'))parts.push((st.cad[0]===st.cad[1]?st.cad[0]:(st.cad[0]+'–'+st.cad[1]))+' U/min');
 tip.innerHTML='<span class="pt-dot" style="background:'+col+'"></span>'+zwEsc(parts.join(' · '));
 tip.classList.add('show');tip.setAttribute('aria-hidden','false');
 var bx=rc.left+((t0+st.d/2)/tot)*rc.width;
 var tw=tip.offsetWidth||160,th=tip.offsetHeight||28;
 var left=clamp(Math.round(bx-tw/2),8,Math.max(8,innerWidth-tw-8));
 var top=Math.max(8,Math.round(rc.top-th-8));
 tip.style.left=left+'px';tip.style.top=top+'px';
 PT1633.idx=idx;
 if(PT1633.tm){clearTimeout(PT1633.tm);PT1633.tm=0}
 if(isTap){PT1633.pinned=true;PT1633.tm=setTimeout(hideProfTip1633,2800)}else{PT1633.pinned=false}
}
var _wb1633=wb1628;
wb1628=function(){
 var ok=_wb1633.apply(this,arguments);
 var pc=document.getElementById('prof');
 if(pc)pc.classList.toggle('wo-tip-on',!!ok);
 if(!ok)hideProfTip1633();
 return ok;
};
(function(){
 var pc=document.getElementById('prof');if(!pc)return;
 pc.addEventListener('pointermove',function(e){if(e.pointerType==='touch')return;if(!profTipActive1633())return;showProfTip1633(e.clientX,false)});
 pc.addEventListener('mousemove',function(e){if(!profTipActive1633())return;showProfTip1633(e.clientX,false)});
 pc.addEventListener('mouseleave',function(){if(!PT1633.pinned)hideProfTip1633()});
 pc.addEventListener('click',function(e){if(!profTipActive1633())return;e.stopPropagation();showProfTip1633(e.clientX,true)});
})();
var _show1633=show;show=function(id){if(id!=='ride')hideProfTip1633();return _show1633.apply(this,arguments)};

/* Persönliche Bestwerte (1 / 5 / 20 min) & automatischer FTP-Vorschlag in #stats */
var SB1633={appliedFtp:0};
function fmtBestDate1633(d){
 if(!d)return '';
 var dt=new Date(d);if(isNaN(dt.getTime()))return '';
 var dd=('0'+dt.getDate()).slice(-2),mm=('0'+(dt.getMonth()+1)).slice(-2);
 return dd+'.'+mm+'.'+dt.getFullYear();
}
function bestFromSamples1633(sm,sec){
 if(!Array.isArray(sm)||sm.length<sec)return 0;
 var pw=sm.map(function(x){return Array.isArray(x)?(+x[0]||0):(+x||0)});
 return bestAvg(pw,sec);
}
function statBestData1633(rides){
 var list=Array.isArray(rides)?rides:load('vt.rides',[]);
 var out={b1:{w:0,date:''},b5:{w:0,date:''},b20:{w:0,date:''}};
 var defs=[
  {k:'b1',f:'best1',bk:'p60',sec:60},
  {k:'b5',f:'best5',bk:'p300',sec:300},
  {k:'b20',f:'best20',bk:'p1200',sec:1200}
 ];
 for(var i=0;i<list.length;i++){
  var r=list[i];if(!r)continue;
  var detSamples=null,detLoaded=false;
  for(var j=0;j<defs.length;j++){
   var df=defs[j],v=0;
   if(isFinite(+r[df.f])&&+r[df.f]>0)v=Math.round(+r[df.f]);
   else if(r.best&&isFinite(+r.best[df.bk])&&+r.best[df.bk]>0)v=Math.round(+r.best[df.bk]);
   else if(Array.isArray(r.samples)&&r.samples.length>=df.sec)v=bestFromSamples1633(r.samples,df.sec);
   else if(r.id&&(r.t||0)>=df.sec){
    if(!detLoaded){detLoaded=true;var dd=load('vt.ride.'+r.id,null);detSamples=dd&&Array.isArray(dd.samples)?dd.samples:null}
    if(detSamples&&detSamples.length>=df.sec)v=bestFromSamples1633(detSamples,df.sec);
   }
   if(!v&&(r.t||0)>=df.sec&&isFinite(+r.avgP)&&+r.avgP>0)v=Math.round(+r.avgP);
   if(v>out[df.k].w){out[df.k]={w:v,date:r.date||''}}
  }
 }
 out.ftpSug=out.b20.w>0?Math.round(out.b20.w*0.95):0;
 return out;
}
function renderStatBest1633(){
 var el=document.getElementById('statBestCard');if(!el)return;
 var d=statBestData1633(load('vt.rides',[])),wt=Math.max(30,+S.weight||75);
 var items=[
  {lbl:'1 min',v:d.b1},
  {lbl:'5 min',v:d.b5},
  {lbl:'20 min',v:d.b20}
 ];
 var html='<div class="sb-top"><h2>Persönliche Bestwerte</h2><span class="zc-sub">Alle Fahrten · Bestleistungen</span></div><div class="sb-grid">';
 for(var i=0;i<items.length;i++){
  var it=items[i],w=it.v.w,wkg=w>0?(w/wt).toFixed(2)+' W/kg':'',dt=w>0?fmtBestDate1633(it.v.date):'';
  var meta=w>0?(wkg+(dt?' · '+dt:'')):'Noch kein Wert';
  html+='<div class="sb-item" data-sb="'+it.lbl+'"><div class="sb-dur">'+it.lbl+'</div><div class="sb-val">'+(w>0?(w+' W'):'–')+'</div><div class="sb-meta">'+meta+'</div></div>';
 }
 html+='</div>';
 if(d.ftpSug>=S.ftp+3){
  html+='<div class="sb-sug" id="sbFtpSug"><span>FTP-Vorschlag: <b>'+d.ftpSug+' W</b> <span class="mut">(aus 20 min Bestwert)</span></span><button type="button" id="sbFtpApply" class="sb-btn" data-sbftp="'+d.ftpSug+'">Übernehmen</button></div>';
 }else if(SB1633.appliedFtp&&SB1633.appliedFtp===S.ftp){
  html+='<div class="sb-done" id="sbFtpDone">✓ FTP '+S.ftp+' W übernommen</div>';
 }
 el.innerHTML=html;
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('#sbFtpApply');if(!b)return;
 var nf=+b.dataset.sbftp;if(!isFinite(nf)||nf<50)return;
 if(typeof FTPSRC!=='undefined')FTPSRC='20-min';
 S.ftp=Math.round(nf);saveS();SB1633.appliedFtp=S.ftp;
 toast('FTP auf '+S.ftp+' W aktualisiert');
 renderStats();
});
var _renderStats1633=renderStats;
renderStats=function(){var res=_renderStats1633.apply(this,arguments);try{renderStatBest1633()}catch(e){}return res};

