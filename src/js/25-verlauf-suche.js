/* v0.16.45: Fokus-HUD-Feinschliff, Verlauf-Summenzeile + Suche, +5 min Ausfahren */
function lay1629(){
 var hn=document.getElementById('hNext'),d=document.getElementById('hDraft');if(!hn)return;
 var wo=!!(R&&R.wo&&curScreen==='ride'&&document.body.classList.contains('wo166'));
 if(!wo){if(hn.style.top){hn.style.removeProperty('top');hn.style.removeProperty('bottom')}return}
 var bx=function(id){var e=document.getElementById(id);if(!e)return null;var cs=getComputedStyle(e);if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0')return null;var r=e.getBoundingClientRect();return r.height>0?r:null};
 var b=bx('hWo'),c=bx('woListChip'),y=b?b.bottom:100,mob=matchMedia('(orientation:portrait) and (max-width:500px)').matches&&!document.body.classList.contains('tv');
 if(c&&mob)y=Math.max(y,c.bottom);
 var v=Math.round(y+8)+'px';if(hn.style.top!==v){hn.style.setProperty('top',v,'important');hn.style.setProperty('bottom','auto','important')}
 if(d&&mob){var h=bx('hNext'),y2=Math.max(y,h?h.bottom:0)+8,v2=Math.round(y2)+'px';if(d.style.top!==v2)d.style.setProperty('top',v2,'important')}
}
var HS1645='';
function histMatch1645(r,f,q){
 if(!r||!histCat1631(r)[f])return false;
 if(!q)return true;
 var hay=((r.route||'')+' '+(r.wo||'')).toLowerCase();
 return hay.indexOf(q)!==-1;
}
function fmtHistSum1645(fr){
 if(!fr||!fr.length)return {empty:true,txt:'Keine passenden Fahrten'};
 var cnt=fr.length,sec=0,km=0,pWsum=0,pWt=0,pSim=0,pSimN=0;
 for(var i=0;i<fr.length;i++){
  var r=fr[i];if(!r)continue;
  var t=Math.max(0,+r.t||0);sec+=t;
  km+=Math.max(0,(+r.dist||0)/1000);
  var p=+r.avgP||0;
  if(p>0){if(t>0){pWsum+=p*t;pWt+=t}pSim+=p;pSimN++}
 }
 var tTxt=sec>=60?fmtHMCompact1643(Math.round(sec/60)):(Math.round(sec)+' s');
 var kTxt=(km>=100?String(Math.round(km)):(Math.round(km*10)/10).toFixed(1).replace(/\.0$/,''))+' km';
 var avgW=pWt>0?Math.round(pWsum/pWt):(pSimN>0?Math.round(pSim/pSimN):0);
 return {empty:false,txt:(cnt===1?'1 Fahrt':cnt+' Fahrten')+' · '+tTxt+' · '+kTxt+(avgW>0?' · Ø '+avgW+' W':'')};
}
var _renderHistory1645=renderHistory;
renderHistory=function(){
 var allReal=load('vt.rides',[]);
 var showSearch=allReal.length>=5;
 if(!showSearch&&HS1645)HS1645='';
 var q=showSearch?HS1645.trim().toLowerCase():'';
 var fr=allReal.filter(function(r){return histMatch1645(r,HF1631,q)});
 var existingSearch=document.getElementById('histSearch');
 var hadFocus=!!(existingSearch&&document.activeElement===existingSearch);
 var sel0=hadFocus?existingSearch.selectionStart:null,sel1=hadFocus?existingSearch.selectionEnd:null;
 if(existingSearch&&existingSearch.parentNode)existingSearch.parentNode.removeChild(existingSearch);
 var orig=load,res;
 try{
  load=function(k,d){return k==='vt.rides'?fr:orig(k,d)};
  res=_renderHistory1645.apply(this,arguments);
 }finally{
  load=orig;
 }
 try{renderHistWeek1632(allReal)}catch(e){}
 var hl=document.getElementById('histList');
 if(!hl)return res;
 if(allReal.length&&!fr.length)hl.innerHTML='<p id="histEmpty">Keine passenden Fahrten.</p>';
 var row=document.getElementById('histFilter');
 if(row){
  row.style.display=allReal.length?'flex':'none';
  var pills=document.createElement('div');
  pills.className='hf-pills';
  pills.innerHTML=[['all','Alle'],['wo','Workouts'],['tz','Zielzone'],['free','Freie Fahrt']].map(function(x){
   return '<button type="button" data-hf="'+x[0]+'" class="'+(x[0]===HF1631?'sel':'')+'" aria-pressed="'+(x[0]===HF1631)+'">'+x[1]+'</button>';
  }).join('');
  row.innerHTML='';
  row.appendChild(pills);
  if(!existingSearch){
   existingSearch=document.createElement('input');
   existingSearch.id='histSearch';
   existingSearch.type='search';
   existingSearch.placeholder='Route oder Workout suchen…';
   existingSearch.setAttribute('aria-label','Route oder Workout suchen');
   existingSearch.autocomplete='off';
   existingSearch.addEventListener('input',function(){HS1645=existingSearch.value||'';renderHistory()});
  }
  if(existingSearch.value!==HS1645)existingSearch.value=HS1645;
  existingSearch.style.display=showSearch?'':'none';
  row.appendChild(existingSearch);
  if(hadFocus&&showSearch){
   existingSearch.focus();
   try{if(sel0!=null&&sel1!=null)existingSearch.setSelectionRange(sel0,sel1)}catch(e){}
  }
  var sumEl=document.getElementById('histFilterSum');
  if(!sumEl){
   sumEl=document.createElement('div');
   sumEl.id='histFilterSum';
   sumEl.setAttribute('aria-live','polite');
   row.parentNode.insertBefore(sumEl,hl);
  }
  if(allReal.length){
   var sInfo=fmtHistSum1645(fr);
   sumEl.style.display='block';
   sumEl.className=sInfo.empty?'empty':'';
   sumEl.textContent=sInfo.txt;
  }else{
   sumEl.style.display='none';
   sumEl.textContent='';
  }
 }
 return res;
};
var _updZw1645=updZw1627;
updZw1627=function(){
 var res=_updZw1645.apply(this,arguments);
 try{
  var btn=document.getElementById('woCooldownBtn');
  if(btn){
   var w=R&&R.wo;
   var show=!!(curScreen==='ride'&&R&&!R.ended&&w&&w.done&&!(R.cfg&&(R.cfg.ftp||R.cfg.demo)));
   btn.hidden=!show;
  }
 }catch(e){}
 return res;
};
function addWoCooldown1645(){
 if(!R||R.ended||!R.wo||!R.wo.done||(R.cfg&&(R.cfg.ftp||R.cfg.demo)))return false;
 var w=R.wo;
 if(!w._cloned1645){
  w.def=Object.assign({},w.def,{steps:(w.def.steps||[]).slice()});
  w._cloned1645=true;
 }
 var st={d:300,p:0.5,cad:[80,90],l:'Ausfahren'};
 if(R.cfg&&R.cfg.mode==='cad')st.c=[80,90];
 w.def.steps.push(st);
 w.i=w.def.steps.length-1;
 w.t=0;w.done=false;w.doneSaid=false;w.beeped=0;w.beepKey='';w.blk=newWoBlk();
 if(typeof ZW1627!=='undefined')ZW1627.sig='';
 try{syncBiasUI()}catch(e){}
 try{updHUD()}catch(e){}
 try{updZw1627()}catch(e){}
 try{mapsDraw()}catch(e){}
 try{trainerCtl()}catch(e){}
 toast('Ausfahren (+5 min · Z1) gestartet',2200);
 return true;
}
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest&&e.target.closest('#woCooldownBtn');
 if(!b)return;
 e.preventDefault();e.stopPropagation();
 addWoCooldown1645();
});
try{if(curScreen==='home')renderHome();else renderWeekCard()}catch(e){}

