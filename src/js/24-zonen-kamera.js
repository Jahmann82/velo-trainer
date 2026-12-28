/* v0.16.43: Live-Zonen-Vorschau in #settings (#setPowZones / #setHrZones) & kompakter Wochenziel-Fortschritt (#homeWeekGoal) */
/* v0.16.118: Leistungszonen-Vorschau mit festen oder %-Grenzen (getPowBounds) */
function calcPowZoneBounds1643(ftp){
 var b=getPowBounds(ftp),b1=b[0],b2=b[1],b3=b[2],b4=b[3],b5=b[4];
 return [
  {z:'Z1',c:PZC[0],t:'unter '+b1},
  {z:'Z2',c:PZC[1],t:b1+'–'+(b2-1)},
  {z:'Z3',c:PZC[2],t:b2+'–'+(b3-1)},
  {z:'Z4',c:PZC[3],t:b3+'–'+(b4-1)},
  {z:'Z5',c:PZC[4],t:b4+'–'+(b5-1)},
  {z:'Z6',c:PZC[5],t:'ab '+b5+' W'}
 ];
}
function fmtPowZoneRanges16118(b){
 b=b||getPowBounds(S.ftp);
 return 'Z1 unter '+b[0]+' · Z2 '+b[0]+'–'+(b[1]-1)+' · Z3 '+b[1]+'–'+(b[2]-1)+' · Z4 '+b[2]+'–'+(b[3]-1)+' · Z5 '+b[3]+'–'+(b[4]-1)+' · Z6 ab '+b[4];
}
function renderPowBoundsEditor16118(afterEl){
 var ed=document.getElementById('setPowEdit');
 if(!ed){
  ed=document.createElement('div');
  ed.id='setPowEdit';
  ed.className='set-pow-edit';
  ed.setAttribute('aria-label','Leistungszonen bearbeiten');
  afterEl.insertAdjacentElement('afterend',ed);
 }
 var b=getPowBounds(S.ftp),custom=hasCustomPowBounds();
 var rows=[{i:0,l:'Z2 ab'},{i:1,l:'Z3 ab'},{i:2,l:'Z4 ab'},{i:3,l:'Z5 ab'},{i:4,l:'Z6 ab'}];
 ed.innerHTML='<div class="set-pow-ranges" id="setPowRanges">'+fmtPowZoneRanges16118(b)+'</div>'+
  rows.map(function(r){
   return '<div class="step set-pow-bound"><span>'+r.l+'</span>'+
    '<button type="button" data-pwb="'+r.i+'" data-d="-1" id="pwb-'+r.i+'-m" aria-label="'+r.l+' verringern">−</button>'+
    '<span class="val" id="pwb-'+r.i+'-v">'+b[r.i]+'</span>'+
    '<button type="button" data-pwb="'+r.i+'" data-d="1" id="pwb-'+r.i+'-p" aria-label="'+r.l+' erhöhen">+</button></div>';
  }).join('')+
  '<div class="set-pow-actions"><button type="button" id="powBoundsReset"'+(custom?'':' disabled')+'>Aus FTP berechnen</button>'+
  (custom?'<span class="set-pow-mode">eigene Grenzen</span>':'<span class="set-pow-mode">aus FTP (55/76/91/106/121 %)</span>')+'</div>';
}
/* v0.16.114: Pulszonen-Vorschau mit festen oder %-Grenzen (getHrBounds) */
function calcHrZoneBounds1643(maxhr){
 var b=getHrBounds(maxhr),b1=b[0],b2=b[1],b3=b[2],b4=b[3];
 return [
  {z:'Z1',c:HZC[0],t:'unter '+b1},
  {z:'Z2',c:HZC[1],t:b1+'–'+(b2-1)},
  {z:'Z3',c:HZC[2],t:b2+'–'+(b3-1)},
  {z:'Z4',c:HZC[3],t:b3+'–'+(b4-1)},
  {z:'Z5',c:HZC[4],t:'ab '+b4+' bpm'}
 ];
}
function fmtHrZoneRanges16114(b){
 b=b||getHrBounds(S.maxhr);
 return 'Z1 unter '+b[0]+' · Z2 '+b[0]+'–'+(b[1]-1)+' · Z3 '+b[1]+'–'+(b[2]-1)+' · Z4 '+b[2]+'–'+(b[3]-1)+' · Z5 ab '+b[3];
}
function renderHrBoundsEditor16114(afterEl){
 var ed=document.getElementById('setHrEdit');
 if(!ed){
  ed=document.createElement('div');
  ed.id='setHrEdit';
  ed.className='set-hr-edit';
  ed.setAttribute('aria-label','Pulszonen bearbeiten');
  afterEl.insertAdjacentElement('afterend',ed);
 }
 var b=getHrBounds(S.maxhr),custom=hasCustomHrBounds();
 var rows=[{i:0,l:'Z2 ab'},{i:1,l:'Z3 ab'},{i:2,l:'Z4 ab'},{i:3,l:'Z5 ab'}];
 ed.innerHTML='<div class="set-hr-ranges" id="setHrRanges">'+fmtHrZoneRanges16114(b)+'</div>'+
  rows.map(function(r){
   return '<div class="step set-hr-bound"><span>'+r.l+'</span>'+
    '<button type="button" data-hrb="'+r.i+'" data-d="-1" id="hrb-'+r.i+'-m" aria-label="'+r.l+' verringern">−</button>'+
    '<span class="val" id="hrb-'+r.i+'-v">'+b[r.i]+'</span>'+
    '<button type="button" data-hrb="'+r.i+'" data-d="1" id="hrb-'+r.i+'-p" aria-label="'+r.l+' erhöhen">+</button></div>';
  }).join('')+
  '<div class="set-hr-actions"><button type="button" id="hrBoundsReset"'+(custom?'':' disabled')+'>Aus Max-Puls berechnen</button>'+
  (custom?'<span class="set-hr-mode">eigene Grenzen</span>':'<span class="set-hr-mode">aus Max. Puls (60/70/80/90 %)</span>')+'</div>';
}
function renderSettingsZones1643(){
 var ftpBtn=document.getElementById('s-ftp-m');
 if(ftpBtn){
  var ftpRow=ftpBtn.closest('.step');
  if(ftpRow){
   var pzEl=document.getElementById('setPowZones');
   if(!pzEl){
    pzEl=document.createElement('div');
    pzEl.id='setPowZones';
    pzEl.className='set-zones';
    pzEl.setAttribute('aria-label','Leistungszonen Z1 bis Z6');
    ftpRow.insertAdjacentElement('afterend',pzEl);
   }
   pzEl.innerHTML=calcPowZoneBounds1643(S.ftp).map(function(b){
    return '<span class="sz-chip" style="--zc:'+b.c+'"><b class="sz-z">'+b.z+'</b> '+b.t+'</span>';
   }).join('');
   renderPowBoundsEditor16118(pzEl);
  }
 }
 var hrBtn=document.getElementById('s-maxhr-m');
 if(hrBtn){
  var hrRow=hrBtn.closest('.step');
  if(hrRow){
   var hzEl=document.getElementById('setHrZones');
   if(!hzEl){
    hzEl=document.createElement('div');
    hzEl.id='setHrZones';
    hzEl.className='set-zones';
    hzEl.setAttribute('aria-label','Pulszonen Z1 bis Z5');
    hrRow.insertAdjacentElement('afterend',hzEl);
   }
   hzEl.innerHTML=calcHrZoneBounds1643(S.maxhr).map(function(b){
    return '<span class="sz-chip" style="--zc:'+b.c+'"><b class="sz-z">'+b.z+'</b> '+b.t+'</span>';
   }).join('');
   renderHrBoundsEditor16114(hzEl);
  }
 }
}
/* v0.16.114: Stepper / Reset für eigene Pulsgrenzen */
/* v0.16.118: Stepper / Reset für eigene Wattgrenzen */
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');if(!b)return;
 if(b.id==='powBoundsReset'){
  if(!hasCustomPowBounds())return;
  clearPowBoundsCustom();
  try{renderSettings()}catch(err){}
  toast('Leistungszonen aus FTP berechnet',2000);
  return;
 }
 if(b.dataset.pwb!=null){
  var okP=trySetPowBound(+b.dataset.pwb,+b.dataset.d);
  if(!okP){toast('Grenze ungültig (20–800 W, streng steigend)',2200);return}
  var pid=b.id;try{renderSettings()}catch(err){}
  if(pid){var np=document.getElementById(pid);if(np)np.focus()}
  return;
 }
 if(b.id==='hrBoundsReset'){
  if(!hasCustomHrBounds())return;
  clearHrBoundsCustom();
  try{renderSettings()}catch(err){}
  toast('Pulszonen aus Max. Puls berechnet',2000);
  return;
 }
 if(b.dataset.hrb!=null){
  var ok=trySetHrBound(+b.dataset.hrb,+b.dataset.d);
  if(!ok){toast('Grenze ungültig (40–240, streng steigend)',2200);return}
  var bid=b.id;try{renderSettings()}catch(err){}
  if(bid){var nb=document.getElementById(bid);if(nb)nb.focus()}
 }
});
var _renderSettings1643=renderSettings;
renderSettings=function(){
 var res=_renderSettings1643.apply(this,arguments);
 try{renderSettingsZones1643()}catch(e){console.error(e)}
 return res;
};

function fmtHMCompact1643(min){
 min=Math.max(0,Math.round(min));
 var h=Math.floor(min/60),m=min%60;
 if(h&&m)return h+'h '+m+'m';
 if(h)return h+'h';
 return m+'m';
}
/* v0.16.104: Trainingszeit diese Woche vs. Vorwoche (nur wenn Vorwoche ≥1 Fahrt) */
function fmtWeekVsPrev16104(curMin,prevMin){
 var d=(+curMin||0)-(+prevMin||0);
 if(d===0)return 'Gegenüber Vorwoche: gleich';
 if(d>0)return 'Gegenüber Vorwoche: '+d+' min mehr';
 return 'Gegenüber Vorwoche: '+(-d)+' min weniger';
}
/* v0.16.110: Distanz diese Woche vs. Vorwoche (nur wenn Vorwoche ≥1 Fahrt; 1 Nachkommastelle) */
function fmtWeekDistVsPrev16110(curKm,prevKm){
 var a=(+curKm||0).toFixed(1),b=(+prevKm||0).toFixed(1);
 if(a===b)return 'Distanz gegenüber Vorwoche: gleich';
 var d=(+a)-(+b);
 if(d>0)return 'Distanz gegenüber Vorwoche: '+d.toFixed(1)+' km mehr';
 return 'Distanz gegenüber Vorwoche: '+(-d).toFixed(1)+' km weniger';
}
/* v0.16.113: Höhenmeter diese Woche vs. Vorwoche (ganze Hm; gleich bei gleichen gerundeten Werten) */
function fmtWeekElevVsPrev16113(curHm,prevHm){
 var a=Math.round(+curHm||0),b=Math.round(+prevHm||0);
 if(a===b)return 'Höhenmeter gegenüber Vorwoche: gleich';
 var d=a-b;
 if(d>0)return 'Höhenmeter gegenüber Vorwoche: '+d+' Hm mehr';
 return 'Höhenmeter gegenüber Vorwoche: '+(-d)+' Hm weniger';
}
var _renderWeekCard1643=renderWeekCard;
renderWeekCard=function(rides){
 var el=document.getElementById('weekCard');
 if(!el)return;
 var all=rides||load('vt.rides',[]);
 var st=weekStats(all);
 el.classList.toggle('done',st.done);
 var doneStr=fmtHMCompact1643(st.min),goalStr=fmtHMCompact1643(st.goalMin);
 var ridesPart=st.cnt>0?(' · '+(st.cnt===1?'1 Fahrt':st.cnt+' Fahrten')):'';
 var txt='Wochenziel: '+doneStr+' / '+goalStr+' · '+st.pct+' %'+ridesPart;
 /* v0.16.95: Rest bis Wochenziel, solange nicht erreicht */
 var leftMin=st.leftMin!=null?st.leftMin:Math.max(0,st.goalMin-st.min);
 var statusHtml=st.done
  ?'<span class="hwg-ok">✓ Wochenziel erreicht</span>'
  :'<span class="hwg-left">noch '+fmtHMCompact1643(leftMin)+'</span>';
 /* v0.16.104: kompakter Vorwochen-Vergleich der Trainingszeit (Mo–So) */
 /* v0.16.110: zusätzlich Distanz-Vergleich (weekStats.distKm) */
 /* v0.16.113: Höhenmeter diese Woche + optional vs. Vorwoche (weekStats.elev) */
 var prev=weekStats(all,Date.now()-7*86400000);
 var cmpHtml=prev.cnt>0
  ?('<div class="hwg-cmp">'+fmtWeekVsPrev16104(st.min,prev.min)+'</div>'
    +'<div class="hwg-cmp hwg-cmp-dist">'+fmtWeekDistVsPrev16110(st.distKm,prev.distKm)+'</div>')
  :'';
 var elevHtml='';
 if(st.cnt>0)elevHtml+='<div class="hwg-elev">Höhenmeter diese Woche: '+st.elev+' Hm</div>';
 if(prev.cnt>0)elevHtml+='<div class="hwg-cmp hwg-cmp-elev">'+fmtWeekElevVsPrev16113(st.elev,prev.elev)+'</div>';
 el.innerHTML='<div id="homeWeekGoal"'+(st.done?' class="done"':'')+'>'
  +'<div class="hwg-row"><span class="hwg-txt">'+txt+'</span>'+statusHtml+'</div>'
  +'<div class="hwg-bar"><div class="hwg-fill" style="width:'+Math.min(100,st.pct)+'%"></div></div>'
  +cmpHtml
  +elevHtml
  +'</div>';
};
try{renderWeekCard()}catch(e){}
/* v0.16.44: Klickbare Home-Quicklinks (#homeRides / #homeWeekGoal), 3D-Kamera (Taste C & Pause-Button) & ruhige Summary-Einordnung (#sumNote) */
function cam3dName1644(){return S.cam3d===1?'Hoch hinten':'Verfolger'}
function syncPauseCam1644(){
 var b=document.getElementById('pauseCam');
 if(!b)return;
 var on3d=!(typeof G!=='undefined'&&G&&G.fail);
 b.style.display=on3d?'block':'none';
 b.textContent='📷 Kamera: '+cam3dName1644();
}
function cycleCam3d1644(){
 if(typeof G!=='undefined'&&G&&G.fail){
  toast('3D-Kamera erst wenn 3D läuft',1800);
  return false;
 }
 S.cam3d=S.cam3d?0:1;
 if(typeof G!=='undefined'&&G)G.cam=null;
 saveS();
 syncPauseCam1644();
 if(R&&typeof render==='function'){try{render()}catch(e){}}
 toast('📷 Kamera: '+cam3dName1644(),1500);
 return true;
}
var _pause1644=pause;
pause=function(on){var res=_pause1644.apply(this,arguments);syncPauseCam1644();return res};
var _rideKey1644=rideKey;
rideKey=function(e,back){
 if(!back&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&(e.key==='c'||e.key==='C')){
  var tg=(e.target&&e.target.tagName||'').toUpperCase();
  if(tg!=='INPUT'&&tg!=='TEXTAREA'&&tg!=='SELECT'&&!(e.target&&e.target.isContentEditable)){
   e.preventDefault();
   cycleCam3d1644();
   return;
  }
 }
 return _rideKey1644(e,back);
};
document.addEventListener('click',function(e){
 var cb=e.target.closest&&e.target.closest('#pauseCam,[data-act="cam3d"]');
 if(cb){e.preventDefault();cycleCam3d1644();return}
 var hr=e.target.closest&&e.target.closest('#homeRides .hr-row[data-hrid]');
 if(hr&&curScreen==='home'){
  e.preventDefault();
  DET.id=hr.dataset.hrid;
  DET.from='home';
  show('detail');
  return;
 }
 var wg=e.target.closest&&e.target.closest('#weekCard,#homeWeekGoal');
 if(wg&&curScreen==='home'){
  e.preventDefault();
  show('stats');
  return;
 }
});
document.addEventListener('keydown',function(e){
 if(curScreen!=='home')return;
 if(e.key!=='Enter'&&e.key!==' ')return;
 var t=e.target;
 if(!t)return;
 var hr=t.closest&&t.closest('#homeRides .hr-row[data-hrid]');
 if(hr){e.preventDefault();DET.id=hr.dataset.hrid;DET.from='home';show('detail');return}
 var wg=t.closest&&t.closest('#homeWeekGoal');
 if(wg){e.preventDefault();show('stats');return}
});
/* v0.16.107: Neueste gespeicherte Fahrt (spätestes gültiges Datum) → Kalendertage her */
function newestRideMs16107(rides){
 var best=NaN,i,r,t;
 for(i=0;i<(rides||[]).length;i++){
  r=rides[i];if(!r)continue;
  t=typeof r.date==='number'?r.date:(typeof r.date==='string'&&r.date?Date.parse(r.date):NaN);
  if(!isFinite(t)&&typeof r.start==='number')t=+r.start;
  if(!isFinite(t))continue;
  if(!isFinite(best)||t>best)best=t;
 }
 return best;
}
function fmtLastRideAgo16107(ms,nowMs){
 if(!isFinite(ms))return '';
 var days=dayDiff(isoDay(ms),isoDay(nowMs!=null?nowMs:Date.now()));
 if(days<0)days=0;
 if(days===0)return 'Letzte Fahrt: heute';
 if(days===1)return 'Letzte Fahrt: gestern';
 return 'Letzte Fahrt: vor '+days+' Tagen';
}
var _renderHome1644=renderHome;
renderHome=function(){
 var res=_renderHome1644.apply(this,arguments);
 try{
  var h=load('vt.rides',[]),el=document.getElementById('homeRides');
  if(el){
   /* v0.16.107: kompakt, wie viele Kalendertage die neueste gespeicherte Fahrt her ist */
   var agoTxt='';
   try{agoTxt=fmtLastRideAgo16107(newestRideMs16107(h))}catch(e){}
   var agoHtml=agoTxt?('<div class="hr-ago" id="homeLastAgo">'+agoTxt+'</div>'):'';
   /* v0.16.92: Speicherstand pro Zeile wie Verlauf (_syncAt via syncHistChipHtml) */
   el.innerHTML=h.length?agoHtml+h.slice(0,4).map(function(r){
    var line=new Date(r.date).toLocaleDateString('de-CH')+' · '+escHtml(r.route)+' · '+(r.dist/1000).toFixed(1)+' km · '+fmtT(r.t)+' · Ø '+r.avgP+' W';
    var chip=(typeof syncHistChipHtml==='function')?syncHistChipHtml(r):'';
    return '<div class="hr-row" role="button" tabindex="0" data-hrid="'+escHtml(r.id)+'" title="Fahrt-Details öffnen"><span class="hr-txt">'+line+'</span><span class="hr-end">'+chip+'<span class="hr-chev" aria-hidden="true">›</span></span></div>';
   }).join(''):'Noch keine Fahrten.';
  }
 }catch(e){console.error(e)}
 return res;
};
var _renderWeekCard1644=renderWeekCard;
renderWeekCard=function(rides){
 var res=_renderWeekCard1644.apply(this,arguments);
 try{
  var wg=document.getElementById('homeWeekGoal');
  if(wg){
   wg.setAttribute('role','button');
   wg.setAttribute('tabindex','0');
   wg.setAttribute('title','Statistik öffnen');
   wg.setAttribute('aria-label','Wochenziel – Statistik öffnen');
   var row=wg.querySelector('.hwg-row');
   if(row&&!row.querySelector('.hwg-chev')){
    var statusEl=row.querySelector('.hwg-ok,.hwg-left');
    var right=document.createElement('span');
    right.className='hwg-right';
    if(statusEl)right.appendChild(statusEl);
    var ch=document.createElement('span');
    ch.className='hwg-chev';
    ch.setAttribute('aria-hidden','true');
    ch.textContent='›';
    right.appendChild(ch);
    row.appendChild(right);
   }
  }
 }catch(e){console.error(e)}
 return res;
};
function summaryNote1644(r){
 if(!r||(+r.t||0)<60)return null;
 var tss=Math.round(Math.max(0,+r.tss||0));
 var ftp=Math.max(50,+S.ftp||200);
 var refP=(+r.np>0?+r.np:+r.avgP)||0;
 var ifv=refP>0?refP/ftp:0;
 if(tss>60||ifv>=0.85){
  return {cls:'hard',txt:'Intensive Belastung ('+tss+' TSS) · morgen ideal für lockere Z2-Fahrt oder Ruhetag.'};
 }
 if(tss<25||ifv<0.68){
  return {cls:'easy',txt:'Lockere Einheit · gut für aktive Erholung, morgen bereit für Intervalle.'};
 }
 return {cls:'base',txt:'Solide Grundlage · nachhaltiger Ausdauerreiz ohne hohe Ermüdung.'};
}
var _renderSummary1644=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary1644.apply(this,arguments);
 try{
  var el=document.getElementById('sumNote');
  if(el){
   var n=summaryNote1644(r);
   el.classList.remove('show','easy','base','hard');
   if(n){
    el.textContent=n.txt;
    el.classList.add('show',n.cls);
   }else{
    el.textContent='';
   }
  }
 }catch(e){console.error(e)}
 return res;
};
/* v0.16.97: Wochenziel-Rest in #summary – dieselbe Zahl wie Startseite/Verlauf (weekStats().leftMin) */
/* v0.16.106: Vorwochen-Vergleich der Trainingszeit wie Startseite/Verlauf (fmtWeekVsPrev16104) */
/* v0.16.112: Distanz vs. Vorwoche wie Startseite/Verlauf (fmtWeekDistVsPrev16110) */
function renderSumWeekGoal1697(){
 var el=document.getElementById('sumWeekGoal');
 if(!el){
  var sync=document.getElementById('sumSync');
  var extra=document.getElementById('sumExtra');
  el=document.createElement('div');
  el.id='sumWeekGoal';
  el.className='sum-week';
  el.setAttribute('aria-live','polite');
  if(sync&&sync.parentNode)sync.parentNode.insertBefore(el,sync);
  else if(extra&&extra.parentNode)extra.parentNode.insertBefore(el,extra.nextSibling);
  else return;
 }
 var rides=load('vt.rides',[]);
 var st=weekStats(rides);
 var fmt=typeof fmtHMCompact1643==='function'?fmtHMCompact1643:fmtHM;
 var timeHtml='<span class="sw-val">'+fmt(st.min)+'</span>';
 var statusHtml=st.done
  ?'<span class="sw-ok">✓ Wochenziel erreicht</span>'
  :'<span class="sw-left">noch '+fmt(st.leftMin)+'</span>';
 /* v0.16.106: kompakter Vorwochen-Vergleich (nur wenn Vorwoche ≥1 Fahrt) */
 /* v0.16.112: zusätzlich Distanz-Vergleich (weekStats.distKm) */
 var prev=weekStats(rides,Date.now()-7*86400000);
 var cmpHtml='';
 if(prev.cnt>0){
  if(typeof fmtWeekVsPrev16104==='function')
   cmpHtml+='<span class="sw-cmp">'+fmtWeekVsPrev16104(st.min,prev.min)+'</span>';
  if(typeof fmtWeekDistVsPrev16110==='function')
   cmpHtml+='<span class="sw-cmp sw-cmp-dist">'+fmtWeekDistVsPrev16110(st.distKm,prev.distKm)+'</span>';
 }
 el.className='sum-week show'+(st.done?' done':'');
 el.innerHTML='<span class="sw-lbl">Diese Woche:</span> '+timeHtml+' · '+statusHtml+cmpHtml;
}
var _renderSummary1697=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary1697.apply(this,arguments);
 try{renderSumWeekGoal1697()}catch(e){console.error(e)}
 return res;
};
/* v0.16.98: Nach gespeicherter Fahrt – kompakter Vergleich zur letzten früheren Fahrt auf derselben Strecke */
function sameRoute1698(a,b){
 if(!a||!b)return false;
 if(a.rid&&b.rid)return String(a.rid)===String(b.rid);
 var an=String(a.route||''),bn=String(b.route||'');
 return !!an&&an===bn;
}
function isSameRide1698(a,b){
 if(!a||!b)return false;
 if(a.id&&b.id)return a.id===b.id;
 return !!(a.date&&b.date&&a.date===b.date&&sameRoute1698(a,b));
}
function findPrevSameRoute1698(cur,rides){
 if(!cur||!(cur.rid||cur.route)||!Array.isArray(rides)||!rides.length)return null;
 var curT=Date.parse(cur.date)||0,best=null,bestT=-Infinity,i,x,t;
 for(i=0;i<rides.length;i++){
  x=rides[i];
  if(!x||isSameRide1698(cur,x)||!sameRoute1698(cur,x))continue;
  t=Date.parse(x.date)||0;
  if(curT&&t&&t>curT)continue;
  if(t>=bestT){bestT=t;best=x}
 }
 return best;
}
function srcPart1698(cls,txt){return '<span class="src-part '+cls+'">'+txt+'</span>'}
function fmtRouteCmp1698(cur,prev){
 if(!cur||!prev)return '';
 var dt=(+cur.t||0)-(+prev.t||0);
 var dd=(+cur.dist||0)-(+prev.dist||0);
 var dp=Math.round((+cur.avgP||0)-(+prev.avgP||0));
 var tPart,dPart,pPart;
 if(!dt)tPart=srcPart1698('src-eq','Zeit gleich');
 else if(dt>0)tPart=srcPart1698('src-dn','Zeit '+fmtT(dt)+' länger');
 else tPart=srcPart1698('src-up','Zeit '+fmtT(-dt)+' kürzer');
 if(!dd)dPart=srcPart1698('src-eq','Distanz gleich');
 else if(dd>0)dPart=srcPart1698('src-up','Distanz '+(dd/1000).toFixed(1)+' km weiter');
 else dPart=srcPart1698('src-dn','Distanz '+((-dd)/1000).toFixed(1)+' km kürzer');
 if(!dp)pPart=srcPart1698('src-eq','Ø Leistung gleich');
 else if(dp>0)pPart=srcPart1698('src-up','Ø '+dp+' W stärker');
 else pPart=srcPart1698('src-dn','Ø '+(-dp)+' W schwächer');
 return '<span class="src-lbl">Gegenüber letzter Fahrt:</span> '+tPart+' · '+dPart+' · '+pPart;
}
function ensureSumRouteCmpEl1698(){
 var el=document.getElementById('sumRouteCmp');
 if(el)return el;
 var week=document.getElementById('sumWeekGoal');
 var sync=document.getElementById('sumSync');
 var extra=document.getElementById('sumExtra');
 el=document.createElement('div');
 el.id='sumRouteCmp';
 el.className='sum-route-cmp';
 el.setAttribute('aria-live','polite');
 if(week&&week.parentNode)week.parentNode.insertBefore(el,week);
 else if(sync&&sync.parentNode)sync.parentNode.insertBefore(el,sync);
 else if(extra&&extra.parentNode)extra.parentNode.insertBefore(el,extra.nextSibling);
 else return null;
 return el;
}
function renderSumRouteCmp1698(r){
 var el=ensureSumRouteCmpEl1698();
 if(!el)return;
 el.classList.remove('show');
 el.innerHTML='';
 if(!r||!(r.rid||r.route))return;
 var rides=load('vt.rides',[]);
 if(!Array.isArray(rides)||!rides.length)return;
 /* Nur gespeicherte Fahrten vergleichen – Demo speichert nicht und landet nicht in vt.rides */
 var inStore=rides.some(function(x){return isSameRide1698(r,x)});
 if(!inStore)return;
 var prev=findPrevSameRoute1698(r,rides);
 if(!prev)return;
 var html=fmtRouteCmp1698(r,prev);
 if(!html)return;
 el.innerHTML=html;
 el.classList.add('show');
}
var _renderSummary1698=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary1698.apply(this,arguments);
 try{renderSumRouteCmp1698(r)}catch(e){console.error(e)}
 return res;
};
/* v0.16.99: Dieselbe Strecken-Vergleichszeile in der Detailansicht einer gespeicherten Fahrt */
function ensureDetRouteCmpEl1699(){
 var det=document.getElementById('detail');
 if(!det)return null;
 var el=document.getElementById('detRouteCmp');
 if(el)return el;
 el=document.createElement('div');
 el.id='detRouteCmp';
 el.className='sum-route-cmp';
 el.setAttribute('aria-live','polite');
 var row=det.querySelector('.row');
 var best=document.getElementById('detWoBest');
 var mut=det.querySelector('.mut');
 if(row&&row.parentNode)row.parentNode.insertBefore(el,row);
 else if(best&&best.parentNode)best.parentNode.insertBefore(el,best.nextSibling);
 else if(mut&&mut.parentNode)mut.parentNode.insertBefore(el,mut.nextSibling);
 else{det.insertAdjacentElement('afterbegin',el)}
 return el;
}
function renderDetRouteCmp1699(){
 var el=ensureDetRouteCmpEl1699();
 if(!el)return;
 el.classList.remove('show');
 el.innerHTML='';
 if(typeof DET==='undefined'||!DET||!DET.id)return;
 var rides=load('vt.rides',[]);
 if(!Array.isArray(rides)||!rides.length)return;
 var r=null,i;
 for(i=0;i<rides.length;i++){if(rides[i]&&rides[i].id===DET.id){r=rides[i];break}}
 if(!r||!(r.rid||r.route))return;
 var prev=findPrevSameRoute1698(r,rides);
 if(!prev)return;
 var html=fmtRouteCmp1698(r,prev);
 if(!html)return;
 el.innerHTML=html;
 el.classList.add('show');
}
var _renderDetail1699=renderDetail;
renderDetail=function(){
 var res=_renderDetail1699.apply(this,arguments);
 try{renderDetRouteCmp1699()}catch(e){console.error(e)}
 try{renderDetRouteBest16100()}catch(e){console.error(e)}
 return res;
};
/* v0.16.100: Kompakt – beste frühere Ø-Leistung auf derselben Strecke (Summary + Detail) */
function findBestPrevAvgPSameRoute16100(cur,rides){
 if(!cur||!(cur.rid||cur.route)||!Array.isArray(rides)||!rides.length)return null;
 var curT=Date.parse(cur.date)||0,best=null,bestP=-Infinity,i,x,t,p;
 for(i=0;i<rides.length;i++){
  x=rides[i];
  if(!x||isSameRide1698(cur,x)||!sameRoute1698(cur,x))continue;
  t=Date.parse(x.date)||0;
  if(curT&&t&&t>curT)continue;
  p=+x.avgP;
  if(!isFinite(p))continue;
  if(p>bestP){bestP=p;best=x}
 }
 return best;
}
function fmtRouteBest16100(cur,best){
 if(!cur||!best)return '';
 var cp=Math.round(+cur.avgP||0),bp=Math.round(+best.avgP||0),dp=cp-bp;
 if(dp>=0)return '<span class="src-lbl">Bisher beste Ø-Leistung:</span> '+srcPart1698('src-up','auf dieser Strecke');
 return '<span class="src-lbl">Gegenüber Bestwert:</span> '+srcPart1698('src-dn','Ø '+(-dp)+' W unter bester früherer Leistung');
}
function ensureSumRouteBestEl16100(){
 var el=document.getElementById('sumRouteBest');
 if(el)return el;
 var cmp=document.getElementById('sumRouteCmp');
 var week=document.getElementById('sumWeekGoal');
 var sync=document.getElementById('sumSync');
 el=document.createElement('div');
 el.id='sumRouteBest';
 el.className='sum-route-cmp';
 el.setAttribute('aria-live','polite');
 if(cmp&&cmp.parentNode){
  if(cmp.nextSibling)cmp.parentNode.insertBefore(el,cmp.nextSibling);
  else cmp.parentNode.appendChild(el);
 }else if(week&&week.parentNode)week.parentNode.insertBefore(el,week);
 else if(sync&&sync.parentNode)sync.parentNode.insertBefore(el,sync);
 else return null;
 return el;
}
function renderSumRouteBest16100(r){
 var el=ensureSumRouteBestEl16100();
 if(!el)return;
 el.classList.remove('show');
 el.innerHTML='';
 if(!r||!(r.rid||r.route))return;
 var rides=load('vt.rides',[]);
 if(!Array.isArray(rides)||!rides.length)return;
 var inStore=rides.some(function(x){return isSameRide1698(r,x)});
 if(!inStore)return;
 var best=findBestPrevAvgPSameRoute16100(r,rides);
 if(!best)return;
 var html=fmtRouteBest16100(r,best);
 if(!html)return;
 el.innerHTML=html;
 el.classList.add('show');
}
function ensureDetRouteBestEl16100(){
 var det=document.getElementById('detail');
 if(!det)return null;
 var el=document.getElementById('detRouteBest');
 if(el)return el;
 el=document.createElement('div');
 el.id='detRouteBest';
 el.className='sum-route-cmp';
 el.setAttribute('aria-live','polite');
 var cmp=document.getElementById('detRouteCmp');
 var row=det.querySelector('.row');
 if(cmp&&cmp.parentNode){
  if(cmp.nextSibling)cmp.parentNode.insertBefore(el,cmp.nextSibling);
  else cmp.parentNode.appendChild(el);
 }else if(row&&row.parentNode)row.parentNode.insertBefore(el,row);
 else{det.insertAdjacentElement('afterbegin',el)}
 return el;
}
function renderDetRouteBest16100(){
 var el=ensureDetRouteBestEl16100();
 if(!el)return;
 el.classList.remove('show');
 el.innerHTML='';
 if(typeof DET==='undefined'||!DET||!DET.id)return;
 var rides=load('vt.rides',[]);
 if(!Array.isArray(rides)||!rides.length)return;
 var r=null,i;
 for(i=0;i<rides.length;i++){if(rides[i]&&rides[i].id===DET.id){r=rides[i];break}}
 if(!r||!(r.rid||r.route))return;
 var best=findBestPrevAvgPSameRoute16100(r,rides);
 if(!best)return;
 var html=fmtRouteBest16100(r,best);
 if(!html)return;
 el.innerHTML=html;
 el.classList.add('show');
}
var _renderSummary16100=renderSummary;
renderSummary=function(r,pw){
 var res=_renderSummary16100.apply(this,arguments);
 try{renderSumRouteBest16100(r)}catch(e){console.error(e)}
 return res;
};
/* v0.16.101: Verlauf – aktuelle Streckenbestwerte (Ø-Leistung) kompakt kennzeichnen */
function finiteAvgP16101(r){
 if(!r||r.avgP==null||r.avgP==='')return NaN;
 var p=+r.avgP;return isFinite(p)?p:NaN;
}
function isHistRouteBestAvgP16101(r,rides){
 if(!r||!(r.rid||r.route)||!Array.isArray(rides)||!rides.length)return false;
 var p=finiteAvgP16101(r);if(!isFinite(p))return false;
 var n=0,maxP=-Infinity,i,x,xp;
 for(i=0;i<rides.length;i++){
  x=rides[i];
  if(!x||!(x.rid||x.route)||!sameRoute1698(r,x))continue;
  xp=finiteAvgP16101(x);if(!isFinite(xp))continue;
  n++;
  if(xp>maxP)maxP=xp;
 }
 if(n<2)return false;
 return p===maxP;
}
function histRouteBestChipHtml16101(){
 return '<span class="hist-route-best" title="Beste Ø-Leistung auf dieser Strecke">Best Ø</span>';
}
function decorateHistRouteBest16101(){
 var hl=document.getElementById('histList');if(!hl)return;
 var rides=load('vt.rides',[]);
 if(!Array.isArray(rides)||!rides.length)return;
 var rows=hl.querySelectorAll('.hist-row[data-id]'),i,btn,id,mode,r,old,j;
 for(i=0;i<rows.length;i++){
  btn=rows[i];id=btn.getAttribute('data-id');if(!id)continue;
  mode=btn.querySelector('.hist-mode');if(!mode)continue;
  old=mode.querySelector('.hist-route-best');if(old)old.remove();
  r=null;
  for(j=0;j<rides.length;j++){if(rides[j]&&rides[j].id!=null&&String(rides[j].id)===String(id)){r=rides[j];break}}
  if(r&&isHistRouteBestAvgP16101(r,rides))mode.insertAdjacentHTML('beforeend',histRouteBestChipHtml16101());
 }
}
/* v0.16.102: Statistik – Beste Ø-Leistung je Strecke (nur Strecken mit ≥2 Fahrten, wie Verlauf «Best Ø») */
/* v0.16.103: zusätzlich Anzahl Fahrten + Datum der besten Ø (bei Gleichstand die neueste) */
function routeGroupKey16102(r){
 if(!r)return '';
 if(r.rid)return 'r:'+String(r.rid);
 var n=String(r.route||'');
 return n?'n:'+n:'';
}
function routeLabel16102(r){
 if(!r)return 'Strecke';
 var n=String(r.route||'').trim();
 return n||(r.rid?'Strecke '+r.rid:'Strecke');
}
function escRouteLbl16102(s){
 return String(s==null?'':s).replace(/[<>&]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;'}[c]});
}
function rideDateMs16103(d){
 if(d==null||d==='')return NaN;
 var t=new Date(d).getTime();
 return t;
}
function fmtStatRouteBestDate16103(d){
 if(!d)return '';
 var dt=new Date(d);if(isNaN(dt.getTime()))return '';
 var dd=('0'+dt.getDate()).slice(-2),mm=('0'+(dt.getMonth()+1)).slice(-2);
 return dd+'.'+mm+'.'+dt.getFullYear();
}
function statRouteBestData16102(rides){
 var list=Array.isArray(rides)?rides:load('vt.rides',[]);
 var map={},i,r,key,p,g,out,a,b,dt,t;
 for(i=0;i<list.length;i++){
  r=list[i];
  if(!r||!(r.rid||r.route))continue;
  p=finiteAvgP16101(r);if(!isFinite(p))continue;
  key=routeGroupKey16102(r);if(!key)continue;
  dt=r.date||'';t=rideDateMs16103(dt);
  g=map[key];
  if(!g){map[key]={key:key,name:routeLabel16102(r),n:0,bestP:p,bestDate:dt,bestAt:t};g=map[key]}
  else{
   if(!g.name||g.name==='Strecke')g.name=routeLabel16102(r);
   if(p>g.bestP){g.bestP=p;g.bestDate=dt;g.bestAt=t}
   else if(p===g.bestP&&isFinite(t)&&(!isFinite(g.bestAt)||t>g.bestAt)){g.bestDate=dt;g.bestAt=t}
  }
  g.n++;
 }
 out=[];
 for(key in map){if(Object.prototype.hasOwnProperty.call(map,key)&&map[key].n>=2)out.push(map[key])}
 out.sort(function(x,y){
  if(y.bestP!==x.bestP)return y.bestP-x.bestP;
  a=String(x.name||'');b=String(y.name||'');
  return a.localeCompare(b,'de');
 });
 return out;
}
function renderStatRouteBest16102(){
 var el=document.getElementById('statRouteBestCard');if(!el)return;
 var rows=statRouteBestData16102(load('vt.rides',[])),html,i,it,meta,dt;
 html='<div class="srb-top"><h2>Beste Ø je Strecke</h2><span class="zc-sub">Mindestens zwei Fahrten</span></div>';
 if(!rows.length){
  html+='<p class="srb-empty" id="srbEmpty">Noch kein Streckenvergleich möglich</p>';
  el.innerHTML=html;
  el.classList.add('show');
  return;
 }
 html+='<ul class="srb-list" id="srbList">';
 for(i=0;i<rows.length;i++){
  it=rows[i];
  meta=it.n+' Fahrten';
  dt=fmtStatRouteBestDate16103(it.bestDate);
  if(dt)meta+=' · '+dt;
  html+='<li class="srb-row"><span class="srb-left"><span class="srb-name">'+escRouteLbl16102(it.name)+'</span><span class="srb-meta">'+meta+'</span></span><span class="srb-val">'+Math.round(it.bestP)+' W</span></li>';
 }
 html+='</ul>';
 el.innerHTML=html;
 el.classList.add('show');
}
var _renderStats16102=renderStats;
renderStats=function(){
 var res=_renderStats16102.apply(this,arguments);
 try{renderStatRouteBest16102()}catch(e){console.error(e)}
 return res;
};
