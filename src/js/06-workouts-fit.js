/* ========== M2: Workouts, Import, Runden, Segmente, Zonen, FTP-Test, FIT ========== */
var VERSION='v0.16.144';
SRC.bal={};PRIO.bal=['cp','sim'];
function feedBal(raw,leftRef){var pct=raw/2;if(pct<=0||pct>=100)return;feed('bal','cp',Math.round(leftRef?pct:100-pct))}
function curBal(){var c=cur('bal');return c.src?Math.round(c.v):null}
function sum(a){var s=0;for(var i=0;i<a.length;i++)s+=a[i];return s}
function avgNZ(a){var b=a.filter(function(x){return x>0});return b.length?sum(b)/b.length:0}
/* --- eigene Workouts (v0.16.14 Baukasten + Legacy-Import) --- */
var CUSTOM_WO_KEY='vt_custom_wo_v1';
var WO_PRESETS={
 vo2:{name:'4×4 VO2max',warm:8,reps:4,workMin:4,workPct:112,restMin:3,restPct:55,cool:5},
 ss:{name:'3×10 Sweet Spot',warm:5,reps:3,workMin:10,workPct:90,restMin:3,restPct:55,cool:5},
 z2:{name:'60 min Grundlage Z2',warm:5,reps:1,workMin:50,workPct:68,restMin:0,restPct:55,cool:5},
 pyr:{name:'Pyramide 1-2-3-2-1',warm:8,reps:5,workMin:2,workPct:105,restMin:2,restPct:55,cool:5,workSeq:[1,2,3,2,1]}
};
var wbWorkSeq=null;
function estWoTss(steps){var tss=0;(steps||[]).forEach(function(s){var d=+s.d||0;if(d<=0)return;var iv;if(Array.isArray(s.p)){var a=+s.p[0]||0,b=+s.p[1]||0;iv=(a*a+a*b+b*b)/3}else{var p=+s.p||0;iv=p*p}tss+=(d/3600)*iv*100});return Math.round(tss)}
function woMiniSvg(w){var tot=woDur(w)||1,t0=0,out='<svg class="wo-mini" viewBox="0 0 100 22" preserveAspectRatio="none" aria-hidden="true">';
 (w.steps||[]).forEach(function(s){var a=Array.isArray(s.p)?s.p[0]:s.p,b=Array.isArray(s.p)?s.p[1]:s.p,x0=(t0/tot*100),ww=Math.max(.5,(s.d/tot*100)-.4),y1=22-Math.min(20,Math.max(2,a/1.5*20)),y2=22-Math.min(20,Math.max(2,b/1.5*20)),col=pZone(Math.max(a,b)*S.ftp)[1];
  out+='<polygon points="'+x0.toFixed(1)+',22 '+x0.toFixed(1)+','+y1.toFixed(1)+' '+(x0+ww).toFixed(1)+','+y2.toFixed(1)+' '+(x0+ww).toFixed(1)+',22" fill="'+col+'"/>';t0+=s.d});
 return out+'</svg>'}
function normBuilderCfg(c){c=c||{};
 var nm=String(c.name==null?'':c.name).trim().slice(0,48)||'Mein Intervall';
 var warm=clamp(Math.round((+c.warm||0)*2)/2,0,20);
 var reps=clamp(Math.round(+c.reps||1),1,12);
 var workMin=clamp(Math.round((+c.workMin||4)*2)/2,0.5,60);
 var workPct=clamp(Math.round(+c.workPct||95),50,150);
 var restMin=clamp(Math.round((+c.restMin||0)*2)/2,0,15);
 var restPct=clamp(Math.round(+c.restPct||55),40,85);
 var cool=clamp(Math.round((+c.cool||0)*2)/2,0,20);
 var workSeq=Array.isArray(c.workSeq)&&c.workSeq.length===reps?c.workSeq.map(function(v){return clamp(Math.round((+v||1)*2)/2,0.5,60)}):null;
 return {name:nm,warm:warm,reps:reps,workMin:workMin,workPct:workPct,restMin:restMin,restPct:restPct,cool:cool,workSeq:workSeq}}
function buildCustomWo(rawCfg,id){var c=normBuilderCfg(rawCfg),st=[];
 if(c.warm>0)st.push({d:Math.round(c.warm*60),p:[.5,.65],l:'Aufwärmen'});
 for(var i=0;i<c.reps;i++){
  var wm=c.workSeq?c.workSeq[i]:c.workMin;
  var lbl=c.workSeq?('Pyramide '+(i+1)+'/'+c.reps+' ('+wm+' min)'):(c.reps>1?('Intervall '+(i+1)+'/'+c.reps):(c.workPct<=75?'Grundlage Z2':'Belastung'));
  st.push({d:Math.round(wm*60),p:c.workPct/100,l:lbl});
  if(c.restMin>0&&i<c.reps-1)st.push({d:Math.round(c.restMin*60),p:c.restPct/100,l:'Pause'})}
 if(c.cool>0)st.push({d:Math.round(c.cool*60),p:[.6,.45],l:'Ausfahren'});
 if(!st.length)st.push({d:600,p:.7,l:'Belastung'});
 var durMin=Math.round(woDur({steps:st})/60),tss=estWoTss(st);
 var summary=c.workSeq?('Pyramide '+c.workSeq.join('-')+' min @ '+c.workPct+' %'):(c.reps>1?(c.reps+'×'+c.workMin+' min @ '+c.workPct+' %'):(c.workMin+' min @ '+c.workPct+' %'));
 return {id:id||('cw_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,5)),name:c.name,src:'eigenes',builder:true,custom:true,cfg:c,steps:st,desc:durMin+' min · '+summary+' · ~'+tss+' TSS'}}
function validWoObj(w){if(!w||typeof w!=='object'||!w.id||!Array.isArray(w.steps)||!w.steps.length)return false;
 for(var i=0;i<w.steps.length;i++){var s=w.steps[i];if(!s||typeof s.d!=='number'||s.d<=0)return false;
  if(Array.isArray(s.p)){if(typeof s.p[0]!=='number'||typeof s.p[1]!=='number')return false}else if(typeof s.p!=='number')return false}
 return true}
function loadBuilderWos(){try{var raw=localStorage.getItem(CUSTOM_WO_KEY);if(!raw)return [];var arr=JSON.parse(raw);if(!Array.isArray(arr))return [];
 return arr.filter(validWoObj).map(function(w){var durMin=Math.round(woDur(w)/60),tss=estWoTss(w.steps),desc=w.desc||(durMin+' min · ~'+tss+' TSS');return {id:String(w.id),name:String(w.name||'Mein Intervall').slice(0,48),src:'eigenes',builder:true,custom:true,cfg:w.cfg||null,steps:w.steps,desc:desc}})}catch(e){return []}}
function saveBuilderWos(list){save(CUSTOM_WO_KEY,list.slice(0,40))}
function customWos(){var bw=loadBuilderWos(),seen={};bw.forEach(function(w){seen[w.id]=1});
 var leg=load('vt.wos',[]).filter(function(w){return validWoObj(w)&&!seen[w.id]}).map(function(w){w.desc=Math.round(woDur(w)/60)+' min · '+(w.src||'eigenes');w.custom=true;return w});
 return bw.concat(leg)}
function woList(mode){return (WORKOUTS[mode]||[]).concat(mode==='erg'?customWos():[])}
function saveWo(w){var l=load('vt.wos',[]).filter(function(x){return x.id!==w.id});l.unshift({id:w.id,name:w.name,src:w.src||'eigenes',steps:w.steps});save('vt.wos',l.slice(0,30));var bw=loadBuilderWos().filter(function(x){return x.id!==w.id});if(bw.length!==loadBuilderWos().length)saveBuilderWos(bw)}
function delWo(id){saveBuilderWos(loadBuilderWos().filter(function(x){return x.id!==id}));save('vt.wos',load('vt.wos',[]).filter(function(x){return x.id!==id}))}
function delCustomWo(id){if(!id)return;var isBuiltIn=(WORKOUTS.erg||[]).some(function(w){return w.id===id});if(isBuiltIn)return;
 delWo(id);if(SEL.wo.erg===id){SEL.wo.erg=WORKOUTS.erg[0].id;save('vt.sel',SEL)}renderSetup();toast('Eigenes Workout gelöscht',1800)}
function readBuilderInputs(){return {
 name:$('#wbName').value,warm:$('#wbWarm').value,cool:$('#wbCool').value,
 reps:$('#wbReps').value,workMin:$('#wbWorkMin').value,workPct:$('#wbWorkPct').value,
 restMin:$('#wbRestMin').value,restPct:$('#wbRestPct').value,workSeq:wbWorkSeq
}}
function fillBuilderInputs(c){wbWorkSeq=Array.isArray(c.workSeq)?c.workSeq.slice():null;
 $('#wbName').value=c.name;$('#wbWarm').value=c.warm;$('#wbCool').value=c.cool;
 $('#wbReps').value=c.reps;$('#wbWorkMin').value=c.workMin;$('#wbWorkPct').value=c.workPct;
 $('#wbRestMin').value=c.restMin;$('#wbRestPct').value=c.restPct}
function setWbPresetOn(key){document.querySelectorAll('#woBuilder [data-wbpreset]').forEach(function(b){b.classList.toggle('on',!!key&&b.dataset.wbpreset===key)})}
function updateWoPreview(){var w=buildCustomWo(readBuilderInputs(),'preview'),c=w.cfg,totSec=woDur(w),totMin=Math.round(totSec/60);
 var workW=Math.round(S.ftp*c.workPct/100),restW=Math.round(S.ftp*c.restPct/100),hasRest=c.reps>1&&c.restMin>0;
 $('#wbDur').textContent=(totSec%60===0)?(totMin+' min'):fmtT(totSec);
 $('#wbWatt').textContent='Belastung: '+workW+' W'+(hasRest?' · Pause: '+restW+' W':' · ohne Pause');
 $('#wbTss').textContent='~'+estWoTss(w.steps)+' TSS';
 var kcEl=$('#wbKcal');if(kcEl){var kc=typeof woKcal1634==='function'?woKcal1634(w):Math.round(totSec*S.ftp*.7/1000);kcEl.textContent='~'+kc+' kcal'}
 var cv=$('#wbBar');if(cv){if(typeof drawPrev1629==='function')drawPrev1629(cv,w,'erg');else drawPlan(cv,w)}}
var wbEditId=null;
function openWoBuilder(editWo){var el=$('#woBuilder');if(!el)return;
 wbEditId=(editWo&&editWo.id)?editWo.id:null;
 var t=$('#wbTitle');if(t)t.textContent=wbEditId?'Workout bearbeiten':'Eigenes Workout erstellen';
 if(editWo&&editWo.cfg){fillBuilderInputs(Object.assign({},editWo.cfg,{name:editWo.name||editWo.cfg.name}))}
 else{fillBuilderInputs({name:'Mein Intervall',warm:5,reps:4,workMin:4,workPct:95,restMin:3,restPct:55,cool:5})}
 setWbPresetOn(null);
 el.classList.add('open');
 requestAnimationFrame(function(){updateWoPreview();var nm=$('#wbName');if(nm)nm.focus()})}
function closeWoBuilder(){wbEditId=null;var el=$('#woBuilder');if(el)el.classList.remove('open')}
function editCustomWo(id){var w=customWos().filter(function(x){return x.id===id})[0];if(!w)return;
 if(w.builder&&w.cfg){openWoBuilder(w);return}
 ED.cur=JSON.parse(JSON.stringify(w));show('editor')}
function saveWoBuilder(){var w=buildCustomWo(readBuilderInputs(),wbEditId||undefined);var list=loadBuilderWos();
 var ix=wbEditId?list.findIndex(function(x){return x.id===wbEditId}):-1;
 if(ix>=0)list[ix]=w;else list.unshift(w);
 saveBuilderWos(list);
 var wasEdit=!!wbEditId;
 SEL.mode='erg';SEL.wo.erg=w.id;save('vt.sel',SEL);closeWoBuilder();renderSetup();
 toast((wasEdit?'Workout aktualisiert: «':'Workout «')+w.name+(wasEdit?'»':'» gespeichert'),2200)}
document.addEventListener('click',function(e){
 var edBtn=e.target.closest('[data-woedit]');if(edBtn){e.preventDefault();e.stopPropagation();editCustomWo(edBtn.dataset.woedit);return}
 var del=e.target.closest('[data-wodel]');if(del){e.preventDefault();e.stopPropagation();
  if(del.classList.contains('arm')){clearTimeout(del._armT);delCustomWo(del.dataset.wodel);return}
  document.querySelectorAll('.wo-del.arm').forEach(function(o){clearTimeout(o._armT);o.classList.remove('arm');o.textContent='×'});
  del.classList.add('arm');del.textContent='Löschen?';
  del._armT=setTimeout(function(){del.classList.remove('arm');del.textContent='×'},3000);
  return}
 var nb=e.target.closest('#woNewBtn');if(nb){e.stopPropagation();openWoBuilder(null);return}
 var pr=e.target.closest('[data-wbpreset]');if(pr){var key=pr.dataset.wbpreset,p=WO_PRESETS[key];if(p){fillBuilderInputs(p);setWbPresetOn(key);updateWoPreview()}return}
 if(e.target.closest('#wbSave')){saveWoBuilder();return}
 if(e.target.closest('#wbCancel')||e.target.closest('#wbClose')){closeWoBuilder();return}
 if(e.target&&e.target.id==='woBuilder'){closeWoBuilder();return}
});
document.addEventListener('input',function(e){if(e.target&&e.target.closest('#woBuilder')){if(e.target.id==='wbReps'||e.target.id==='wbWorkMin')wbWorkSeq=null;setWbPresetOn(null);updateWoPreview()}});
document.addEventListener('change',function(e){if(e.target&&e.target.closest('#woBuilder')){if(e.target.id==='wbReps'||e.target.id==='wbWorkMin')wbWorkSeq=null;setWbPresetOn(null);updateWoPreview()}});
function RAMP(){var w0=Math.max(80,Math.round(S.ftp*.45/5)*5),inc=Math.max(10,Math.round(S.ftp*.09/5)*5),st=[{d:300,p:w0*.9/S.ftp,l:'Einfahren'}];
 for(var i=0;i<35;i++){var w=w0+i*inc;st.push({d:60,p:w/S.ftp,l:'Stufe '+(i+1)+' · '+w+' W'})}
 return {id:'ramp',name:'FTP-Rampentest',desc:'+'+inc+' W pro Minute bis zur Erschöpfung',steps:st}}
/* --- Import .zwo / .erg / .mrc --- */
function num(v,d){var n=parseFloat(v);return isFinite(n)?n:d}
function parseZWO(txt){var doc=new DOMParser().parseFromString(txt,'text/xml');if(doc.querySelector('parsererror'))throw new Error('XML ungültig');
 var nm=doc.querySelector('workout_file > name, name'),ds=doc.querySelector('workout_file > description, description'),wk=doc.querySelector('workout');if(!wk)throw new Error('kein <workout>');var st=[];
 function cadRange(e){var a=function(k,d){return num(e.getAttribute(k),d)},lo=a('CadenceLow',0),hi=a('CadenceHigh',0),cad=a('Cadence',0);
  if(lo>0&&hi>0)return [Math.round(Math.min(lo,hi)),Math.round(Math.max(lo,hi))];
  if(cad>0)return [Math.max(40,Math.round(cad-5)),Math.min(140,Math.round(cad+5))];
  if(lo>0)return [Math.round(lo),Math.min(140,Math.round(lo+10))];
  return null}
 Array.prototype.forEach.call(wk.children,function(e){var t=e.tagName,a=function(k,d){return num(e.getAttribute(k),d)},d=a('Duration',0),c=cadRange(e),s;
  if(t==='SteadyState'){s={d:d,p:a('Power',(a('PowerLow',.6)+a('PowerHigh',.6))/2),l:'Konstant'}}
  else if(t==='Warmup'||t==='Cooldown'||t==='Ramp'){s={d:d,p:[a('PowerLow',.5),a('PowerHigh',.7)],l:{Warmup:'Einfahren',Cooldown:'Ausfahren',Ramp:'Rampe'}[t]}}
  else if(t==='IntervalsT'){var n=Math.max(1,a('Repeat',1)),cr=a('CadenceResting',0),offC=cr>0?[Math.max(40,Math.round(cr-5)),Math.min(140,Math.round(cr+5))]:null;for(var i=0;i<n;i++){var on={d:a('OnDuration',60),p:a('OnPower',a('PowerOnHigh',1)),l:'Intervall '+(i+1)+'/'+n};if(c){on.cad=c.slice();on.c=c.slice()}st.push(on);var off={d:a('OffDuration',60),p:a('OffPower',a('PowerOffLow',.5)),l:'Erholung'};if(offC){off.cad=offC.slice();off.c=offC.slice()}st.push(off)}return}
  else if(t==='FreeRide'){s={d:d,p:.55,l:'Frei fahren'}}else if(t==='MaxEffort'){s={d:d,p:1.3,l:'Vollgas'}}else return;
  if(c){s.cad=c.slice();s.c=c.slice()}if(s.d>0)st.push(s)});
 return {name:nm?nm.textContent.trim():'',desc:ds?ds.textContent.trim():'',steps:st}}
function parseERG(txt){var lines=txt.split(/\r?\n/),inData=false,pct=false,ftp=S.ftp,name='',pts=[];
 lines.forEach(function(L){var l=L.trim();if(!l)return;var u=l.toUpperCase();
  if(u.indexOf('[COURSE DATA]')===0){inData=true;return}if(u.indexOf('[END COURSE DATA]')===0){inData=false;return}
  if(!inData){if(/^FTP\s*=/.test(u))ftp=num(l.split('=')[1],ftp);if(u.indexOf('PERCENT')>=0&&u.indexOf('MINUTES')>=0)pct=true;if(/^(DESCRIPTION|FILE NAME)\s*=/.test(u)&&!name)name=l.split('=').slice(1).join('=').trim();return}
  var p=l.split(/\s+/);if(p.length>=2&&isFinite(+p[0])&&isFinite(+p[1]))pts.push([+p[0],+p[1]])});
 var st=[];for(var i=0;i+1<pts.length;i++){var d=Math.round((pts[i+1][0]-pts[i][0])*60);if(d<=0)continue;var f=function(v){return pct?v/100:v/ftp},a=f(pts[i][1]),b=f(pts[i+1][1]);
  st.push({d:d,p:Math.abs(a-b)<.005?a:[a,b],l:Math.abs(a-b)<.005?(a>=.88?'Intervall':'Locker'):'Rampe'})}
 return {name:name,steps:st}}
function importWorkoutText(fname,txt){var isZ=/<workout_file|<workout/i.test(txt),r=isZ?parseZWO(txt):parseERG(txt);
 if(!r.steps.length)throw new Error('keine Schritte gefunden');
 r.steps.forEach(function(s){s.d=Math.round(clamp(s.d,5,7200));if(Array.isArray(s.p))s.p=[clamp(s.p[0],.1,3),clamp(s.p[1],.1,3)];else s.p=clamp(s.p,.1,3)});
 var w={id:'c'+Date.now().toString(36)+Math.floor(Math.random()*1e4),name:(r.name||fname.replace(/\.[^.]+$/,'')||'Import').slice(0,40),src:'Import '+(fname.split('.').pop()||'').toLowerCase(),steps:r.steps};saveWo(w);return w}
/* --- Workout-Editor --- */
var ED={cur:null};
function renderEditor(){var h='';
 if(!ED.cur){var l=customWos();
  h='<h1>Eigene Workouts</h1><p>Ziel-Watt in % deiner FTP ('+S.ftp+' W). Import: Zwift .zwo, .erg (Watt) und .mrc (Prozent).</p><div class="row">'+
   '<button class="go" data-m2="wo-new">＋ Neues Workout</button><button data-m2="wo-import">📂 Datei importieren</button><button data-act="back">Zurück</button></div><h2>Gespeichert</h2><div class="row">'+
   (l.length?l.map(function(w){return '<button class="opt" data-m2="wo-edit" data-id="'+escHtml(w.id)+'" id="we-'+escHtml(w.id)+'">'+escHtml(w.name)+'<small>'+escHtml(w.desc)+' · '+w.steps.length+' Schritte</small></button>'}).join(''):'<p>Noch keine eigenen Workouts.</p>')+'</div>';
 }else{var w=ED.cur;
  h='<h1>✎ '+escHtml(w.name)+'</h1><div class="mut">'+fmtT(woDur(w))+' · '+w.steps.length+' Schritte</div><canvas id="edBar" style="width:100%;height:6rem;display:block;margin:.6rem 0"></canvas><div id="edSteps" style="max-height:52vh;overflow:auto">'+
   w.steps.map(function(s,i){var ramp=Array.isArray(s.p),p1=ramp?s.p[0]:s.p,p2=ramp?s.p[1]:s.p,b=function(f,d,t){return '<button data-m2="st" data-i="'+i+'" data-f="'+f+'" data-d="'+d+'" id="st-'+i+'-'+f+'-'+d+'">'+t+'</button>'};
    return '<div class="step" style="grid-template-columns:3rem 9rem 3.5rem 7rem 3.5rem 3.5rem 6rem 3.5rem 3.5rem 6rem 3.5rem 4rem"><span>'+(i+1)+'.</span>'+b('type',0,ramp?'Rampe':'Konstant')+
     b('d',-1,'−')+'<span class="val">'+fmtT(s.d)+'</span>'+b('d',1,'+')+b('p1',-1,'−')+'<span class="val">'+Math.round(p1*100)+' %</span>'+b('p1',1,'+')+
     (ramp?b('p2',-1,'−')+'<span class="val">'+Math.round(p2*100)+' %</span>'+b('p2',1,'+'):'<span></span><span></span><span></span>')+b('del',0,'✖')+'</div>'}).join('')+'</div>'+
   '<div class="row" style="margin-top:.8rem"><button data-m2="st-add" id="ed-add">＋ Schritt</button><button data-m2="st-int" id="ed-int">＋ 4×(3 min 105 % / 2 min 55 %)</button><button data-m2="wo-name" id="ed-name">Name ändern</button><button class="go" data-m2="wo-save" id="ed-save">✔ Speichern</button><button data-m2="wo-zwo" id="ed-zwo">⬇ .zwo exportieren</button><button data-m2="wo-del" id="ed-del">🗑 Löschen</button><button data-act="back">Zurück</button></div>'}
 $('#editor').innerHTML=h;if(ED.cur)setTimeout(function(){drawPlan($('#edBar'),ED.cur)},0)}
function drawPlan(c,w){sizeC(c);var x=c.getContext('2d'),W=c.width,H=c.height,tot=woDur(w)||1,t0=0;x.clearRect(0,0,W,H);
 w.steps.forEach(function(s){var a=Array.isArray(s.p)?s.p[0]:s.p,b=Array.isArray(s.p)?s.p[1]:s.p,x0=t0/tot*W,ww=s.d/tot*W;x.fillStyle=pZone(Math.max(a,b)*S.ftp)[1];x.beginPath();x.moveTo(x0,H);x.lineTo(x0,H*(1-a/1.6));x.lineTo(x0+ww-1,H*(1-b/1.6));x.lineTo(x0+ww-1,H);x.fill();t0+=s.d})}
function edStep(i,f,d){var w=ED.cur,s=w.steps[i];if(!s)return;
 if(f==='del'){w.steps.splice(i,1);return}
 if(f==='type'){s.p=Array.isArray(s.p)?s.p[0]:[s.p,clamp(s.p+.2,.2,2)];return}
 if(f==='d'){var st=s.d<60?15:s.d<600?30:60;s.d=clamp(s.d+d*st,15,7200);return}
 var ramp=Array.isArray(s.p);if(f==='p1'){if(ramp)s.p[0]=clamp(Math.round((s.p[0]+d*.05)*100)/100,.2,2);else s.p=clamp(Math.round((s.p+d*.05)*100)/100,.2,2)}
 if(f==='p2'&&ramp)s.p[1]=clamp(Math.round((s.p[1]+d*.05)*100)/100,.2,2)}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||!b.dataset.m2)return;var a=b.dataset.m2,keep=b.id;
 if(a==='wo-new'){ED.cur={id:'c'+Date.now().toString(36),name:'Mein Workout '+(customWos().length+1),src:'eigenes',steps:[{d:300,p:[.45,.65],l:'Einfahren'},{d:600,p:.85,l:'Tempo'},{d:300,p:[.6,.4],l:'Ausfahren'}]};keep='ed-add'}
 else if(a==='wo-edit'){var w=customWos().filter(function(x){return x.id===b.dataset.id})[0];if(w)ED.cur=JSON.parse(JSON.stringify(w));keep='ed-save'}
 else if(a==='wo-import'){$('#fileIn').click();return}
 else if(a==='st'){edStep(+b.dataset.i,b.dataset.f,+b.dataset.d)}
 else if(a==='st-add'){var l=ED.cur.steps[ED.cur.steps.length-1];ED.cur.steps.push({d:300,p:l&&!Array.isArray(l.p)?l.p:.6,l:'Schritt'})}
 else if(a==='st-int'){for(var i=0;i<4;i++)ED.cur.steps.push({d:180,p:1.05,l:'Intervall'},{d:120,p:.55,l:'Erholung'})}
 else if(a==='wo-name'){var n=prompt('Name des Workouts',ED.cur.name);if(n)ED.cur.name=n.slice(0,40)}
 else if(a==='wo-save'){ED.cur.steps.forEach(function(s){if(!s.l||s.l==='Schritt')s.l=Array.isArray(s.p)?'Rampe':(s.p>=.88?'Intervall':'Locker')});saveWo(ED.cur);SEL.wo.erg=ED.cur.id;save('vt.sel',SEL);toast('Gespeichert: '+ED.cur.name);ED.cur=null;keep=''}
 else if(a==='wo-del'){delWo(ED.cur.id);toast('Workout gelöscht');ED.cur=null;keep=''}
 else if(a==='wo-zwo'){if(ED.cur&&typeof exportZWO==='function')exportZWO(ED.cur);return}
 else if(a==='hist'){DET.id=b.dataset.id;DET.from='history';show('detail');return}
 else if(a==='fit'){exportFIT(DET.id);return}
 else if(a==='tcx'){exportTCX(DET.id);return}
 else if(a==='sum-tcx'){if(window.lastRide&&window.lastRide.id)exportTCX(window.lastRide.id);else toast('Keine Daten für Export');return}
 else if(a==='ride-del'){var bk=(DET&&DET.from==='home')?'home':'history';DET.from='history';delRide(DET.id);show(bk);return}
 else if(a==='setftp'){var nf=+b.dataset.ftp;S.ftp=nf;saveS();toast('FTP jetzt '+nf+' W');b.disabled=true;b.textContent='✔ FTP '+nf+' W übernommen';return}
 if(curScreen==='editor'){renderEditor();var k=keep&&document.getElementById(keep);if(k)k.focus();else focusFirst($('#editor'))}});
document.addEventListener('change',function(e){if(e.target.id!=='fileIn')return;var f=e.target.files[0];if(!f)return;var rd=new FileReader();
 rd.onload=function(){try{var w=importWorkoutText(f.name,String(rd.result));toast('Importiert: '+w.name+' ('+w.steps.length+' Schritte)');ED.cur=null;renderEditor();focusFirst($('#editor'))}catch(err){toast('Import fehlgeschlagen: '+err.message,4000)}e.target.value=''};rd.readAsText(f)});
/* --- Runden & Segmente --- */
var SEGS={coast:[{n:'Sprint Leuchtturm',a:4100,b:4500,k:'Sprint'},{n:'Dünen-Hügel',a:8960,b:9800,k:'Berg'}],alp:[{n:'KOM Silberhorn',a:1400,b:9400,k:'Berg'}]};
function m2Init(){R.start=Date.now();R.laps=[];R.lapStart={t:0,i:0,dist:0};R.lapN=0;R.lapFb=null;R.lastManualLap=0;R.segs=[];R.segOn={};R.gaps=[];R.gapAcc=0;R.prevS=0;R.fail=0;R.segCur=null}
function lapStats(from,to){var sm=R.samples.slice(from,to),pw=sm.map(function(x){return x[0]}),hr=sm.map(function(x){return x[1]});
 return {avgP:Math.round(pw.length?sum(pw)/pw.length:0),maxP:pw.length?amax(pw):0,avgHr:Math.round(avgNZ(hr)),maxHr:hr.length?amax(hr):0,avgCad:Math.round(avgNZ(sm.map(function(x){return x[2]})))}}
function newLap(kind){if(!R||(R.ended&&kind!=='Ende'))return false;if(kind==='manuell'&&!canManualLap())return false;var ls=R.lapStart,t=R.t-ls.t,now=performance.now();if(kind==='manuell'&&R.lastManualLap&&(now-R.lastManualLap)<3000)return false;if(t<(kind==='Ende'&&R.laps.length?1:3))return false;var st=lapStats(ls.i,R.samples.length);
 var lap=Object.assign({n:R.laps.length+1,kind:kind,startT:ls.t,t:t,dur:Math.round(t),dist:R.dist-ls.dist},st);R.laps.push(lap);R.lapStart={t:R.t,i:R.samples.length,dist:R.dist};
 var _prevLap=R.laps.length>=2?R.laps[R.laps.length-2]:null,_lapDelta='';
 if(_prevLap&&_prevLap.avgP>0){var _df=Math.round(st.avgP-_prevLap.avgP);_lapDelta=_df>0?(' (+'+_df+' W)'):(_df<0?(' (−'+Math.abs(_df)+' W)'):' (±0 W)');}
 if(kind==='manuell'){R.lastManualLap=now;R.lapFb={txt:'🏁 Runde '+lap.n+' · '+fmtT(t)+' · Ø '+st.avgP+' W'+_lapDelta+(st.avgHr>0?' · Ø '+st.avgHr+' bpm':''),until:now+4000};toast((lap.n>=2?'🏁 ':'')+'Runde '+lap.n+' · '+fmtT(t)+' · Ø '+st.avgP+' W'+_lapDelta,lap.n>=2?2800:2500)}
 if(kind==='Route'){R.laps[R.laps.length-1].rank=lbAdd('vt.lb.'+R.route.id+'.Runde',t)}if(kind!=='Ende'&&kind!=='manuell')toast('Runde '+R.laps.length+': '+fmtT(t)+' · Ø '+st.avgP+' W',2500);
 updHUD();updNext1611();return true}
function m2Step(h,P,C,H){var L=R.route.len,s=R.s,ps=R.prevS;R.prevS=s;
 /* v0.16.80: automatische Strecken-Runden entfernt (sinnlos auf einer Route) */
 if(s>=ps)(SEGS[R.route.id]||[]).forEach(function(g){
  if(ps<g.a&&s>=g.a){R.segOn[g.n]={t:R.t,i:R.samples.length};toast('▶ '+g.k+': '+g.n,1800);sfx('seg');say(g.k+' '+g.n)}
  if(ps<g.b&&s>=g.b&&R.segOn[g.n]){var on=R.segOn[g.n],tt=R.t-on.t,key='vt.best.'+R.route.id+'.'+g.n,best=load(key,0),pb=!best||tt<best;if(pb)save(key,Math.round(tt*10)/10);
   R.segs.push({n:g.n,k:g.k,t:tt,avgP:lapStats(on.i,R.samples.length).avgP,pb:pb,prev:best});delete R.segOn[g.n];var rk=lbAdd('vt.lb.'+R.route.id+'.'+g.n,tt);R.segs[R.segs.length-1].rank=rk;sfx(pb?'pb':'seg');if(pb)say('Neue Bestzeit: '+g.n);toast('🏁 '+g.n+': '+fmtT(tt)+' · Platz '+rk+(pb?' · Bestzeit! 🏆':' · Best '+fmtT(best)),3200)}});
 R.segCur=null;(SEGS[R.route.id]||[]).forEach(function(g){if(R.segOn[g.n])R.segCur={g:g,left:g.b-s,t:R.t-R.segOn[g.n].t,best:load('vt.best.'+R.route.id+'.'+g.n,0)}});
 var w=R.wo;if(R.cfg.ftp&&w&&!w.done&&w.i>=1){var tg=curTarget();if(R.p3<tg.p*.6&&w.t>3)R.fail+=h;else R.fail=0;
  if(R.fail>=10){w.done=true;beep(440,.5);setTimeout(function(){if(R&&!R.ended)endRide(true)},50)}}
 if(R.cfg.ftp&&w&&w.done&&!R.ended&&!R.fail){setTimeout(function(){if(R&&!R.ended)endRide(true)},50);R.fail=99}}
function m2HUD(){var e=$('#hSeg');if(!e)return;var c=R.segCur;if(c){e.style.display='block';e.innerHTML='<b>'+(c.g.k==='Berg'?'⛰ ':'⚡ ')+escHtml(c.g.n)+'</b><br>'+(c.left/1000).toFixed(2)+' km · '+fmtT(c.t)+(c.best?' · Best '+fmtT(c.best):'')}else e.style.display='none'}
/* v0.16.11: Intervall-Vorschau (<=15 s) & Segment-Ankündigung (15-250 m) */
function updNext1611(){
 var el=$('#hNext');if(!el)return;
 if(!R||R.ended){el.className='hud';el.innerHTML='';el.style.top='';document.body.classList.remove('hn1611');return}
 var w=R.wo,shown=false,cls='',htm='',woActive=!!(w&&!w.done&&w.def&&w.def.steps&&w.def.steps[w.i]);
 if(R.autoPaused&&!R.paused&&!(R.cfg&&R.cfg.demo)){
  cls='auto-pause';
  htm='⏸ Auto-Pause · Weiter treten zum Fortsetzen';
  shown=true;
 }
 if(!shown&&woActive){
  var st=w.def.steps[w.i],rem=st.d-w.t;
  if(rem>0&&rem<=15){
   var sec=Math.max(1,Math.ceil(rem)),nx=w.def.steps[w.i+1]||null;
   if(!nx){
    cls='wo-end';
    htm='Gleich in '+sec+' s: Workout fertig 🏁';
   }else{
    var curTg=curTarget(),curW=curTg.p||(st.p!=null?stepW(st):0),nxW=nx.p!=null?stepW(nx):0;
    if(R.cfg.mode==='cad'&&nx.c){
     var curC=st.c?(st.c[0]+st.c[1])/2:0,nxC=(nx.c[0]+nx.c[1])/2,dc=nxC-curC,dw=nxW-curW;
     var cadTxt=nx.c[0]===nx.c[1]?nx.c[0]+' U/min':nx.c[0]+'–'+nx.c[1]+' U/min';
     var hint='halten';cls='wo-hold';
     if(dc>=5){hint='leichter ↓';cls='wo-down'}
     else if(dc<=-5){hint='schwerer ↑';cls='wo-up'}
     else if(dw>=10){hint='Widerstand ↑';cls='wo-up'}
     else if(dw<=-10){hint='Widerstand ↓';cls='wo-down'}
     htm='Gleich in '+sec+' s: '+cadTxt+' · <span class="hn-hint">'+hint+'</span>'+(nxW?' · '+nxW+' W':'');
    }else{
     var dw2=nxW-curW,hint2='halten';cls='wo-hold';
     if(dw2>=10){hint2='Widerstand ↑';cls='wo-up'}
     else if(dw2<=-10){hint2='Widerstand ↓';cls='wo-down'}
     htm='Gleich in '+sec+' s: '+nxW+' W · <span class="hn-hint">'+hint2+'</span>';
    }
   }
   shown=true;
  }
 }
 if(!shown&&w&&w.fb){
  if(performance.now()<w.fb.until){cls=w.fb.cls;htm=w.fb.txt;shown=true}
  else w.fb=null;
 }
 if(!shown&&R.lapFb){
  if(performance.now()<R.lapFb.until){cls='lap-fb';htm=R.lapFb.txt;shown=true}
  else R.lapFb=null;
 }
 if(!shown&&!woActive&&!(R.cfg&&R.cfg.demo)&&!R.segCur&&R.route){
  var segs=(typeof SEGS!=='undefined'&&SEGS[R.route.id])||[],L=R.route.len,loop=!R.route.gpx||R.route.loop;
  var bestG=null,bestD=1e9;
  for(var i=0;i<segs.length;i++){
   var g=segs[i];if(R.segOn&&R.segOn[g.n])continue;
   var da=loop?mod(g.a-R.s,L):(g.a-R.dist);
   if(da>=15&&da<=250&&da<bestD){bestD=da;bestG=g}
  }
  if(bestG){
   var isKom=bestG.k==='Berg',nm=bestG.n;
   if(isKom)nm=(nm.slice(0,3).toUpperCase()==='KOM')?nm:'KOM '+nm;
   else nm=/sprint/i.test(nm)?nm:'Sprint '+nm;
   cls=isKom?'seg-kom':'seg-sprint';
   htm=(isKom?'⛰ ':'⚡ ')+escHtml(nm)+' in '+Math.round(bestD)+' m';
   shown=true;
  }
 }
 if(!shown&&R.drinkCue&&!(R.cfg&&R.cfg.demo)&&!R.paused){
  var dNow=performance.now();
  if(!R.drinkCue.shownAt){
   if(dNow-R.drinkCue.born>15000)R.drinkCue=null;
   else{R.drinkCue.shownAt=dNow;if(!R.drinkCue.beeped){R.drinkCue.beeped=true;drinkBeep()}}
  }
  if(R.drinkCue&&R.drinkCue.shownAt){
   if(dNow-R.drinkCue.shownAt<5000){cls='drink-rem';htm='💧 Kurz trinken · '+R.drinkCue.min+' min';shown=true}
   else R.drinkCue=null;
  }
 }
 if(shown){
  el.className='hud show '+cls;
  if(el.innerHTML!==htm)el.innerHTML=htm;
  document.body.classList.add('hn1611');
  if(window.innerWidth<=500&&window.innerHeight>window.innerWidth&&!document.body.classList.contains('tv')&&document.body.classList.contains('wo166')){
   var wb=$('#hWo');
   el.style.top=(wb&&wb.offsetHeight)?(wb.offsetTop+wb.offsetHeight+6)+'px':'';
  }else el.style.top='';
 }else{
  el.className='hud';el.innerHTML='';el.style.top='';
  document.body.classList.remove('hn1611');
 }
}
/* --- Zonen, Bestwerte --- */
var PZN=['Z1 Erholung','Z2 Grundlage','Z3 Tempo','Z4 Schwelle','Z5 VO2max','Z6 Anaerob'],PZC=['#8a96a8','#3ea6ff','#3ddc84','#ffc83d','#ff8a1f','#ff4d5e'],HZN=['Z1','Z2','Z3','Z4','Z5'],HZNL=['Z1 Erholung','Z2 Grundlage','Z3 Tempo','Z4 Schwelle','Z5 Maximum'],HZC=['#8a96a8','#3ea6ff','#3ddc84','#ffc83d','#ff4d5e'];
function zones(sm,ftp,maxhr){var p=[0,0,0,0,0,0],h=[0,0,0,0,0],f=ftp>0?ftp:S.ftp,m=maxhr>0?maxhr:S.maxhr,hb=getHrBounds(m),pb=getPowBounds(f);(sm||[]).forEach(function(x){var pv=isFinite(x[0])&&x[0]>0?x[0]:0,z=pv<pb[0]?0:pv<pb[1]?1:pv<pb[2]?2:pv<pb[3]?3:pv<pb[4]?4:5;p[z]++;if(isFinite(x[1])&&x[1]>0){var hr=x[1];h[hr<hb[0]?0:hr<hb[1]?1:hr<hb[2]?2:hr<hb[3]?3:4]++}});return{p:p,h:h}}
function roundZones(arr,targetSum){
 var n=arr.length,raw=[],totRaw=0;
 for(var i=0;i<n;i++){var v=Number(arr[i]);v=isFinite(v)&&v>0?v:0;raw.push(v);totRaw+=v;}
 var target=targetSum!=null?Math.max(0,Math.round(targetSum)):Math.round(totRaw);
 if(target<=0||totRaw<=0)return raw.map(function(){return 0});
 var scale=target/totRaw,out=[],rem=[],fSum=0;
 for(var i=0;i<n;i++){var sc=raw[i]*scale,fl=Math.floor(sc);out.push(fl);fSum+=fl;rem.push({i:i,r:sc-fl,has:raw[i]>0})}
 rem.sort(function(a,b){return b.r-a.r});
 var left=target-fSum;
 for(var k=0;k<rem.length&&left>0;k++){if(rem[k].has){out[rem[k].i]++;left--}}
 return out;
}
function normZoneArr(a,n){if(!Array.isArray(a)||a.length!==n)return null;var out=[];for(var i=0;i<n;i++){var v=Number(a[i]);out.push(isFinite(v)&&v>0?Math.round(v):0)}return out}
function rideZones(r,d){
 if(!r)return null;
 var pz=normZoneArr(r.pZones,6)||(r.zones&&normZoneArr(r.zones.p,6));
 var hz=normZoneArr(r.hZones,5)||normZoneArr(r.zHr,5)||(r.zones&&normZoneArr(r.zones.h,5));
 if(!pz&&d&&Array.isArray(d.s)&&d.s.length){var z=zones(d.s,r.ftpAt||S.ftp,r.maxhrAt||S.maxhr);pz=z.p;if(!hz)hz=z.h}
 if(!pz&&!hz)return null;
 return {p:pz||[0,0,0,0,0,0],h:hz||[0,0,0,0,0]};
}
function bestAvg(pw,n){if(pw.length<n)return 0;var s=0,b=0;for(var i=0;i<pw.length;i++){s+=pw[i];if(i>=n)s-=pw[i-n];if(i>=n-1&&s>b)b=s}return Math.round(b/n)}
function zoneHtml(arr,names,cols){
 var tot=sum(arr);
 return arr.map(function(v,i){
  v=isFinite(v)&&v>0?Math.round(v):0;
  var pctRaw=tot>0?(v/tot*100):0,pctInt=Math.round(pctRaw);
  var pctTxt=v>0&&pctInt===0?'&lt;1 %':(pctInt+' %');
  var parts=String(names[i]||('Z'+(i+1))).split(' '),tag=parts[0],lbl=parts.slice(1).join(' ');
  var fillW=tot>0?pctRaw.toFixed(1):'0.0';
  return '<div class="zc-row'+(v===0?' zero':'')+'" data-z="'+(i+1)+'">'
   +'<div class="zc-lbl"><span class="zc-tag" style="color:'+cols[i]+'">'+tag+'</span>'+(lbl?'<span class="zc-name">'+lbl+'</span>':'')+'</div>'
   +'<div class="zc-bar"><div class="zc-fill" style="width:'+fillW+'%;background:'+cols[i]+(v>0?';min-width:3px':'')+'"></div></div>'
   +'<span class="zc-time">'+fmtT(v)+'</span>'
   +'<span class="zc-pct">'+pctTxt+'</span>'
   +'</div>';
 }).join('');
}
function zoneCardsHtml(r,d){
 var z=rideZones(r,d);if(!z)return '';
 var pTot=sum(z.p),hTot=sum(z.h);
 if(pTot<=0&&hTot<=0)return '';
 var out='<div class="zc-stack" id="zoneCards">';
 if(pTot>0){
  var ftpTxt='FTP '+(r.ftpAt||S.ftp)+' W · '+fmtT(pTot);
  var segs='',chips='';
  for(var zi=0;zi<z.p.length;zi++){
   var zv=isFinite(z.p[zi])&&z.p[zi]>0?Math.round(z.p[zi]):0;
   if(zv<=0)continue;
   var zPctRaw=zv/pTot*100,zPctInt=Math.round(zPctRaw);
   var zPctTxt=zPctInt===0?'&lt;1 %':(zPctInt+' %');
   var zCol=PZC[zi]||'#8a96a8',zTag='Z'+(zi+1);
   segs+='<div class="zc-seg" data-z="'+(zi+1)+'" style="width:'+zPctRaw.toFixed(2)+'%;background:'+zCol+'" title="'+zTag+' '+fmtT(zv)+' ('+zPctTxt.replace('&lt;','<')+')"></div>';
   chips+='<span class="zc-chip" data-z="'+(zi+1)+'"><span class="zc-dot" style="background:'+zCol+'"></span><span class="zc-ctag">'+zTag+'</span><span class="zc-ctime">'+fmtT(zv)+'</span><span class="zc-cpct">('+zPctTxt+')</span></span>';
  }
  out+='<div class="card zc-card" id="pZoneCard" data-zone-card="power" data-zone-compact="1"><div class="zc-head"><h2>Leistungszonen</h2><span class="zc-sub">'+ftpTxt+'</span></div><div class="zc-stackbar" role="img" aria-label="Leistungszonen-Verteilung Z1 bis Z6">'+segs+'</div><div class="zc-chips">'+chips+'</div></div>';
 }
 if(hTot>0){
  var hrTxt='Max. '+(r.maxhrAt||S.maxhr)+' bpm · '+fmtT(hTot);
  var hSegs='',hChips='';
  for(var hi=0;hi<z.h.length;hi++){
   var hv=isFinite(z.h[hi])&&z.h[hi]>0?Math.round(z.h[hi]):0;
   if(hv<=0)continue;
   var hPctRaw=hv/hTot*100,hPctInt=Math.round(hPctRaw);
   var hPctTxt=hPctInt===0?'&lt;1 %':(hPctInt+' %');
   var hCol=HZC[hi]||'#8a96a8',hTag='Z'+(hi+1);
   hSegs+='<div class="zc-seg" data-z="'+(hi+1)+'" style="width:'+hPctRaw.toFixed(2)+'%;background:'+hCol+'" title="'+hTag+' '+fmtT(hv)+' ('+hPctTxt.replace('&lt;','<')+')"></div>';
   hChips+='<span class="zc-chip" data-z="'+(hi+1)+'"><span class="zc-dot" style="background:'+hCol+'"></span><span class="zc-ctag">'+hTag+'</span><span class="zc-ctime">'+fmtT(hv)+'</span><span class="zc-cpct">('+hPctTxt+')</span></span>';
  }
  out+='<div class="card zc-card" id="hZoneCard" data-zone-card="hr" data-zone-compact="1"><div class="zc-head"><h2>Pulszonen</h2><span class="zc-sub">'+hrTxt+'</span></div><div class="zc-stackbar" role="img" aria-label="Pulszonen-Verteilung Z1 bis Z5">'+hSegs+'</div><div class="zc-chips">'+hChips+'</div></div>';
 }
 out+='</div>';
 return out;
}
/* --- Abschluss, Speichern --- */
function m2Finish(res,sm){newLap('Ende');var pw=sm.map(function(x){return x[0]}),bal=sm.map(function(x){return x[6]}).filter(function(x){return x>0});
 res.id='r'+R.start.toString(36);res.start=R.start;res.ftpAt=S.ftp;res.maxhrAt=S.maxhr;
 var zFb=zones(sm,S.ftp,S.maxhr);
 var pZ=(R&&Array.isArray(R.pZones)&&sum(R.pZones)>0)?roundZones(R.pZones,res.t):zFb.p;
 var hZ=(R&&Array.isArray(R.hZones)&&sum(R.hZones)>0)?roundZones(R.hZones):zFb.h;
 res.pZones=pZ;res.hZones=hZ;res.zones={p:pZ,h:hZ};res.laps=R.laps;res.segs=R.segs;if(R.gaps&&R.gaps.length)res.gaps=R.gaps;res.bal=bal.length?Math.round(sum(bal)/bal.length):null;
 res.best={p5:bestAvg(pw,5),p60:bestAvg(pw,60),p300:bestAvg(pw,300),p1200:bestAvg(pw,1200)};if(pw.length>=60&&res.best.p60>0)res.best1=res.best.p60;if(pw.length>=300&&res.best.p300>0)res.best5=res.best.p300;if(pw.length>=1200&&res.best.p1200>0)res.best20=res.best.p1200;
 if(R.cfg.ftp){res.ftpTest=true;res.ftpNew=Math.round(res.best.p60*.75);res.mode='ftp';res.woDone=false}
 save('vt.ride.'+res.id,{s:sm});var keep=[res.id].concat(load('vt.rides',[]).slice(0,14).map(function(x){return x.id}));
 for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('vt.ride.')===0&&keep.indexOf(k.slice(8))<0)localStorage.removeItem(k)}}
function delRide(id){save('vt.rides',load('vt.rides',[]).filter(function(x){return x.id!==id}));localStorage.removeItem('vt.ride.'+id);if(comOn()&&typeof syncEnqueueDel==='function')syncEnqueueDel(id);if(comOn()&&typeof syncFlushQueue==='function')syncFlushQueue().catch(function(){});toast('Fahrt gelöscht')}
function woLogHtml(r){if(!r||!r.woLog||!r.woLog.length)return '';
 var esc=function(s){return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')};
 var rows=r.woLog.map(function(b){
  var nm=(b.i+1)+'. '+esc(b.l)+(b.partial?' (teilw.)':'');
  var val;
  if(b.isCad&&b.tgtC){var cT=b.tgtC[0]===b.tgtC[1]?b.tgtC[0]:(b.tgtC[0]+'–'+b.tgtC[1]);val=b.skipped?(cT+' U/min'):(cT+' → Ø '+b.avgC+' U/min')}
  else{val=b.skipped?(b.tgtP+' W'):(b.tgtP+' W → Ø '+b.avgP+' W')}
  var bdg;
  if(b.skipped)bdg='<span class="wb wb-skip">übersprungen</span>';
  else{var cls=b.pct>=80?'wb-good':b.pct>=50?'wb-mid':'wb-low';bdg='<span class="wb '+cls+'">'+b.pct+' % im Ziel</span>'}
  return '<div class="we-row"><span class="we-name">'+nm+'</span><span class="we-dur">'+fmtT(b.d)+'</span><span class="we-val">'+val+'</span>'+bdg+'</div>';
 }).join('');
 var doneN=r.woLog.filter(function(b){return !b.skipped}).length,skipN=r.woLog.length-doneN;
 var sub=doneN+' '+(doneN===1?'Block':'Blöcke')+(skipN?' · '+skipN+' übersprungen':'');
 return '<div class="card" id="woEndCard"><div class="we-head"><h2>Workout-Intervalle</h2><span class="mut">'+sub+'</span></div><div class="we-list">'+rows+'</div></div>';
}
function tzSummaryHtml(r){
 if(!r||!r.tzSum||typeof r.tzSum!=='object')return '';
 var ts=r.tzSum,tot=Math.round(+ts.totSec||0);
 if(!(tot>0))return '';
 var inS=clamp(Math.round(+ts.inSec||0),0,tot);
 var pct=ts.pct!=null&&isFinite(+ts.pct)?clamp(Math.round(+ts.pct),0,100):Math.round(inS/tot*100);
 var cls=pct>=80?'tz-good':(pct>=60?'tz-mid':'tz-low');
 var nm=ts.name||('Z'+(ts.z||''));
 var rng=(ts.lo!=null&&ts.hi!=null)?(' ('+Math.round(ts.lo)+'–'+Math.round(ts.hi)+' W)'):'';
 return '<div class="card tz-sum-card" id="tzSumCard" data-tz-sum="1">'
  +'<div class="tz-sum-head"><h2>🎯 Zielzone '+esc(nm)+rng+'</h2><span class="tz-badge '+cls+'">'+pct+' % im Ziel</span></div>'
  +'<div class="tz-sum-meta">Zeit im Ziel: <b>'+fmtT(inS)+'</b> von '+fmtT(tot)+'</div>'
  +'<div class="tz-sum-bar"><div class="tz-sum-fill '+cls+'" style="width:'+pct+'%"></div></div>'
  +'</div>';
}
function extrasHtml(r,d){var h='';
 if(r.ftpTest)h+='<div class="card" style="margin:.6rem 0;border-color:#ff8a1f"><div class="lab">FTP-Rampentest · bestes 1-min-Mittel '+r.best.p60+' W × 75 %</div><div class="v" style="font-size:2.6rem">Neue FTP: '+r.ftpNew+' W <span class="mut" style="font-size:1.2rem">(bisher '+r.ftpAt+' W · '+(r.ftpNew/S.weight).toFixed(2)+' W/kg)</span></div>'+(r.ftpNew<r.ftpAt*.8?'<p style="color:#ffc83d">⚠ Deutlich tiefer als bisher – Test vielleicht zu früh beendet. Nur übernehmen, wenn du wirklich am Limit warst.</p>':'')+'<button class="go" data-m2="setftp" data-ftp="'+r.ftpNew+'" id="setftp">✔ FTP übernehmen</button></div>';
 h+=tzSummaryHtml(r)+zoneCardsHtml(r,d);
 return h}
function lapsHtml(r,ctx){var h='',pfx=ctx==='sum'?'sum':'det';
 if(r&&r.laps&&r.laps.length>=2){
  var lbl='🏁 Runden ('+r.laps.length+')';
  var rows=r.laps.map(function(l,idx){
   var n=(l&&l.n!=null)?l.n:(idx+1),dur=(l&&l.dur!=null)?l.dur:(l&&l.t!=null?l.t:0),dist=(l&&l.dist!=null)?l.dist:0,avgP=(l&&l.avgP!=null)?Math.round(l.avgP):0,avgHr=(l&&l.avgHr>0)?(Math.round(l.avgHr)+' bpm'):'–';
   return '<tr><td>'+n+'</td><td>'+fmtT(dur)+'</td><td>'+(dist/1000).toFixed(2)+' km</td><td>'+avgP+' W</td><td>'+avgHr+'</td></tr>';
  }).join('');
  h+='<div class="card laps-card" id="'+pfx+'LapsCard">'
   +'<button type="button" class="laps-btn" id="'+pfx+'LapsBtn" aria-expanded="false" aria-controls="'+pfx+'LapsList" data-lbl="'+lbl+'">'
   +'<span class="laps-l">'+lbl+' anzeigen</span><span class="laps-chv" aria-hidden="true">▾</span></button>'
   +'<div class="laps-list" id="'+pfx+'LapsList" hidden><table class="laps-tbl"><tr><th>Runde</th><th>Zeit</th><th>Distanz</th><th>Ø Watt</th><th>Ø Puls</th></tr>'+rows+'</table></div>'
   +'</div>';
 }
 if(r&&r.segs&&r.segs.length)h+='<h2>Segmente</h2><table><tr><th>Segment</th><th>Zeit</th><th>Ø W</th><th>Bestzeit</th></tr>'+r.segs.map(function(s){return '<tr><td>'+escHtml(s.n)+'</td><td>'+fmtT(s.t)+(s.pb?' 🏆':'')+'</td><td>'+s.avgP+'</td><td>'+(s.prev?fmtT(s.prev):'–')+'</td></tr>'}).join('')+'</table>';
 return h}
/* --- Verlauf & Detail --- */
var DET={id:null};
function tzHistBadgeHtml(r){
 if(!r||!r.tzSum||typeof r.tzSum!=='object')return '';
 var ts=r.tzSum,tot=Math.round(+ts.totSec||0);
 if(!(tot>0))return '';
 var inS=clamp(Math.round(+ts.inSec||0),0,tot);
 var pct=ts.pct!=null&&isFinite(+ts.pct)?clamp(Math.round(+ts.pct),0,100):Math.round(inS/tot*100);
 var cls=pct>=80?'tz-good':(pct>=60?'tz-mid':'tz-low');
 var zTag='Z'+(ts.z||'');
 return '<span class="tz-badge hist-tz '+cls+'" data-hist-tz="1">🎯 '+esc(zTag)+' · '+pct+' %</span>';
}
function renderHistory(){var h=load('vt.rides',[]);if(!h.length){$('#histList').innerHTML='<p>Noch keine Fahrten gespeichert.</p>';return}
 $('#histList').innerHTML='<div class="row" style="flex-direction:column;align-items:stretch">'+h.slice(0,15).map(function(r,i){var md=r.ftpTest?'FTP-Test':(r.wo||{free:'Freie Fahrt'}[r.mode]||r.mode),tzB=tzHistBadgeHtml(r);
  return '<button class="hist-row" data-m2="hist" data-id="'+escHtml(r.id||'')+'" id="h-'+i+'"'+(r.id?'':' disabled')+'><span class="hist-date">'+new Date(r.date).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+'</span><span class="hist-route">'+esc(r.route)+'</span><span class="hist-mode"><span>'+esc(md)+'</span>'+tzB+'</span><span class="hist-stat">'+fmtT(r.t)+'</span><span class="hist-stat">'+(r.dist/1000).toFixed(1)+' km</span><span class="hist-stat">Ø '+r.avgP+' W</span><span class="hist-stat">'+(r.tss||0)+' TSS</span></button>'}).join('')+'</div>'}
function renderDetail(){var r=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0],el=$('#detail');if(!r){el.innerHTML='<p>Fahrt nicht gefunden.</p><button data-act="back">Zurück</button>';return}
 var fN=function(v){return v!=null&&v!==''&&isFinite(+v)},d=load('vt.ride.'+r.id,null),c=[['Zeit',fN(r.t)?fmtT(+r.t):'–'],['Distanz',fN(r.dist)?(+r.dist/1000).toFixed(2)+' km':'–'],['Ø Leistung',fN(r.avgP)?Math.round(+r.avgP)+' W':'–'],['NP',fN(r.np)&&+r.np>0?Math.round(+r.np)+' W':'–'],['TSS',fN(r.tss)?Math.round(+r.tss):'–'],['Ø Puls',fN(r.avgHr)&&+r.avgHr>0?Math.round(+r.avgHr)+' bpm':'–'],['Ø Kadenz',fN(r.avgCad)&&+r.avgCad>0?Math.round(+r.avgCad)+' U/min':'–'],['Höhenmeter',fN(r.elev)?Math.round(+r.elev)+' Hm':'–'],['Beste 5 min',r.best&&fN(r.best.p300)&&+r.best.p300>0?Math.round(+r.best.p300)+' W':'–'],['Balance L/R',fN(r.bal)&&+r.bal>0?Math.round(+r.bal)+' / '+(100-Math.round(+r.bal)):'–']];
 el.innerHTML='<h1 style="font-size:2.4rem">'+escHtml(r.route)+' · '+(r.ftpTest?'FTP-Test':escHtml(r.wo||'Freie Fahrt'))+'</h1><div class="mut">'+new Date(r.date).toLocaleString('de-CH')+'</div>'+
  '<div class="row" style="margin:.6rem 0"><button class="go" data-m2="fit" id="d-fit"'+(d?'':' disabled')+'>⬇ FIT exportieren</button><button data-m2="tcx" id="d-tcx"'+(d?'':' disabled')+'>⬇ TCX exportieren</button><button data-act="back" id="d-back">Zurück</button><button data-m2="ride-del" id="d-del">🗑 Löschen</button></div>'+
  '<div class="sum">'+c.map(function(e){return '<div class="card"><div class="lab">'+e[0]+'</div><div class="v">'+e[1]+'</div></div>'}).join('')+'</div>'+
  (hasChartData1639(d)?'<canvas id="detChart" style="width:100%;height:11rem;display:block;background:#111a2c;border-radius:1rem"></canvas>':(d?'':'<p class="mut">Keine Sekundendaten (ältere Fahrt).</p>'))+woLogHtml(r)+extrasHtml(Object.assign({},r,{ftpTest:false}),d)+lapsHtml(r,'det');
 if(hasChartData1639(d))setTimeout(function(){drawRideChart($('#detChart'),d.s,r.ftpAt||S.ftp)},0)}
function drawRideChart(c,sm,ftp){if(!c)return;sizeC(c);var x=c.getContext('2d'),W=c.width,H=c.height,n=sm.length||1,mx=Math.max(ftp*1.5,amax(sm.map(function(s){return s[0]}).concat([1])));
 var el=sm.map(function(s){return s[5]}),emin=amin(el.concat([0])),emax=amax(el.concat([1]));
 x.fillStyle='rgba(160,170,190,.25)';x.beginPath();x.moveTo(0,H);sm.forEach(function(s,i){x.lineTo(i/n*W,H-(s[5]-emin)/Math.max(10,emax-emin)*H*.5)});x.lineTo(W,H);x.fill();
 for(var i=0;i<n;i++){var p=sm[i][0];x.fillStyle=pZone(p,ftp)[1];x.globalAlpha=.85;x.fillRect(i/n*W,H-p/mx*H,Math.max(1,W/n+.5),p/mx*H)}x.globalAlpha=1;
 if(sm.some(function(s){return s[1]>0})){x.strokeStyle='#ff4d5e';x.lineWidth=Math.max(2,H*.012);x.beginPath();var st=false;sm.forEach(function(s,i){if(s[1]>0){var y=H-(s[1]-50)/(Math.max(S.maxhr,200)-50)*H;if(st)x.lineTo(i/n*W,y);else{x.moveTo(i/n*W,y);st=true}}});x.stroke()}
 x.strokeStyle='rgba(255,255,255,.5)';x.setLineDash([6,6]);var fy=H-ftp/mx*H;x.beginPath();x.moveTo(0,fy);x.lineTo(W,fy);x.stroke();x.setLineDash([]);x.fillStyle='#fff';x.font=Math.round(H*.09)+'px sans-serif';x.fillText('FTP '+ftp+' W · Puls rot · Höhe grau',8,fy-6)}
/* --- FIT-Export (Garmin FIT, Activity) --- */
var FCRC=[0x0000,0xCC01,0xD801,0x1400,0xF001,0x3C00,0x2800,0xE401,0xA001,0x6C00,0x7800,0xB401,0x5000,0x9C01,0x8801,0x4400];
function fitCrc(bytes,from,to){var crc=0;for(var i=from;i<to;i++){var b=bytes[i],t=FCRC[crc&0xF];crc=(crc>>4)&0x0FFF;crc=crc^t^FCRC[b&0xF];t=FCRC[crc&0xF];crc=(crc>>4)&0x0FFF;crc=crc^t^FCRC[(b>>4)&0xF]}return crc}
/* Pausen: r.gaps=[[Index des ersten Messwerts nach der Pause, Sekunden], …]. Liefert die Pausensekunden bis und mit Messwert i. */
function gapsUpTo(r,i){var g=r&&Array.isArray(r.gaps)?r.gaps:[],n=0;for(var k=0;k<g.length;k++)if(g[k][0]<=i)n+=+g[k][1]||0;return n}
function buildFIT(r,sm){var out=[],defs={};
 function put(v,size){var inv=size===1?0xFF:size===2?0xFFFF:0xFFFFFFFF;if(v==null||!isFinite(v))v=inv;v=Math.round(v);if(v<0)v=0;if(v>inv)v=inv;for(var i=0;i<size;i++)out.push(Math.floor(v/Math.pow(256,i))&255)}
 function def(local,global,fields){defs[local]=fields;out.push(0x40|local,0,0,global&255,(global>>8)&255,fields.length);fields.forEach(function(f){out.push(f[0],f[1],f[2])})}
 function msg(local,vals){out.push(local);defs[local].forEach(function(f,i){put(vals[i],f[1])})}
 var t0=Math.floor(r.start/1000)-631065600,end=t0+sm.length+gapsUpTo(r,sm.length-1),U8=2,U16=0x84,U32=0x86,EN=0;
 def(0,0,[[0,1,EN],[1,2,U16],[2,2,U16],[3,4,0x8C],[4,4,U32]]);msg(0,[4,255,1,(r.start%2147483647)||1,t0]);
 def(1,21,[[253,4,U32],[0,1,EN],[1,1,EN]]);msg(1,[t0,0,0]);
 def(2,20,[[253,4,U32],[2,2,U16],[3,1,U8],[4,1,U8],[5,4,U32],[6,2,U16],[7,2,U16],[30,1,U8]]);
 sm.forEach(function(s,i){var ts=t0+i+1+gapsUpTo(r,i);if(i>0&&gapsUpTo(r,i)>gapsUpTo(r,i-1)){msg(1,[t0+i+gapsUpTo(r,i-1),0,4]);msg(1,[ts-1,0,0])}
  msg(2,[ts,(s[5]+500)*5,s[1]>0?s[1]:null,s[2],s[4]*100,s[3]/3.6*1000,s[0],s[6]>0?((100-s[6])|0x80):null])});
 var laps=r.laps&&r.laps.length?r.laps:[{startT:0,t:r.t,dist:r.dist,avgP:r.avgP,maxP:r.maxP,avgHr:r.avgHr,maxHr:r.maxHr,avgCad:r.avgCad}];
 def(3,19,[[253,4,U32],[2,4,U32],[7,4,U32],[8,4,U32],[9,4,U32],[19,2,U16],[20,2,U16],[15,1,U8],[16,1,U8],[17,1,U8],[0,1,EN],[1,1,EN],[25,1,EN],[254,2,U16]]);
 laps.forEach(function(l,i){var a=Math.round(l.startT),z=Math.round(l.startT+l.t),ls=t0+a+gapsUpTo(r,a),le=Math.max(ls,t0+z+gapsUpTo(r,z-1));msg(3,[le,ls,(l.t+(le-ls)-(z-a))*1000,l.t*1000,l.dist*100,l.avgP,l.maxP,l.avgHr||null,l.maxHr||null,l.avgCad||null,9,1,2,i])});
 msg(1,[end,0,4]);
 def(4,18,[[253,4,U32],[2,4,U32],[7,4,U32],[8,4,U32],[9,4,U32],[5,1,EN],[6,1,EN],[20,2,U16],[21,2,U16],[16,1,U8],[17,1,U8],[18,1,U8],[22,2,U16],[34,2,U16],[35,2,U16],[45,2,U16],[26,2,U16],[25,2,U16],[0,1,EN],[1,1,EN],[11,2,U16],[14,2,U16],[254,2,U16]]);
 msg(4,[end,t0,(r.t+gapsUpTo(r,sm.length-1))*1000,r.t*1000,r.dist*100,2,58,r.avgP,r.maxP,r.avgHr||null,r.maxHr||null,r.avgCad||null,r.elev,r.np,(r.tss||0)*10,r.ftpAt||S.ftp,laps.length,0,8,1,r.kj,r.t?r.dist/r.t*1000:0,0]);
 def(5,34,[[253,4,U32],[0,4,U32],[1,2,U16],[2,1,EN],[3,1,EN],[4,1,EN],[5,4,U32]]);msg(5,[end,r.t*1000,1,0,26,1,end-new Date(r.start).getTimezoneOffset()*60]);
 var n=out.length,hd=[14,0x10,0x54,0x08,n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255,46,70,73,84];var hc=fitCrc(hd,0,12);hd.push(hc&255,hc>>8);
 var all=new Uint8Array(14+n+2);all.set(hd,0);all.set(out,14);var fc=fitCrc(all,0,14+n);all[14+n]=fc&255;all[15+n]=fc>>8;return all}
function buildFitBytes(rideOrId){var id=typeof rideOrId==='string'?rideOrId:(rideOrId&&rideOrId.id);var r=typeof rideOrId==='object'&&rideOrId?rideOrId:load('vt.rides',[]).filter(function(x){return x.id===id})[0];if(!r||!r.id)return null;var d=load('vt.ride.'+r.id,null);if(!d||!d.s)return null;return buildFIT(r,d.s)}
function fitFor(id){var r=load('vt.rides',[]).filter(function(x){return x.id===id})[0],bytes=r?buildFitBytes(r):null;if(!r||!bytes)return null;return {r:r,bytes:bytes}}
function exportFIT(id){var f=fitFor(id);if(!f){toast('Keine Daten für Export');return}var dt=new Date(f.r.start),p=function(v){return (v<10?'0':'')+v};
 var name='indoorwatt_'+dt.getFullYear()+p(dt.getMonth()+1)+p(dt.getDate())+'_'+p(dt.getHours())+p(dt.getMinutes())+'.fit';
 /* v0.16.80: MIME + Web Share, damit Android die FIT-Datei an Strava weiterreichen kann */
 var blob=new Blob([f.bytes],{type:'application/vnd.ant.fit'}),file=null;
 try{file=new File([blob],name,{type:'application/vnd.ant.fit'})}catch(e){file=null}
 function dl(){var url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},5000)}
 if(file&&navigator.share&&(!navigator.canShare||navigator.canShare({files:[file]}))){
  navigator.share({files:[file],title:name,text:'IndoorWatt Fahrt'}).then(function(){
   toast('FIT geteilt – in der Strava-App öffnen oder speichern',4000);
  }).catch(function(err){
   if(err&&err.name==='AbortError')return;
   dl();toast('FIT gespeichert: '+name+' → in Strava hochladen',4000);
  });
  return;
 }
 dl();toast('Gespeichert: '+name+' → in Garmin Connect / Strava hochladen',4000)}
function fitBase64(id){var f=fitFor(id);if(!f)return null;var s='';for(var i=0;i<f.bytes.length;i++)s+=String.fromCharCode(f.bytes[i]);return btoa(s)}


