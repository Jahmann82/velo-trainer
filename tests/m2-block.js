
/* ========== M2: Workouts, Import, Runden, Segmente, Zonen, FTP-Test, FIT ========== */
var VERSION='v0.2 (M2)';
SRC.bal={};PRIO.bal=['cp','sim'];
function feedBal(raw,leftRef){var pct=raw/2;if(pct<=0||pct>=100)return;feed('bal','cp',Math.round(leftRef?pct:100-pct))}
function curBal(){var c=cur('bal');return c.src?Math.round(c.v):null}
function sum(a){var s=0;for(var i=0;i<a.length;i++)s+=a[i];return s}
function avgNZ(a){var b=a.filter(function(x){return x>0});return b.length?sum(b)/b.length:0}
/* --- eigene Workouts --- */
function customWos(){return load('vt.wos',[]).map(function(w){w.desc=Math.round(woDur(w)/60)+' min · '+(w.src||'eigenes');w.custom=true;return w})}
function woList(mode){return (WORKOUTS[mode]||[]).concat(mode==='erg'?customWos():[])}
function saveWo(w){var l=load('vt.wos',[]).filter(function(x){return x.id!==w.id});l.unshift({id:w.id,name:w.name,src:w.src||'eigenes',steps:w.steps});save('vt.wos',l.slice(0,30))}
function delWo(id){save('vt.wos',load('vt.wos',[]).filter(function(x){return x.id!==id}))}
function RAMP(){var w0=Math.max(80,Math.round(S.ftp*.45/5)*5),inc=Math.max(10,Math.round(S.ftp*.09/5)*5),st=[{d:300,p:w0*.9/S.ftp,l:'Einfahren'}];
 for(var i=0;i<35;i++){var w=w0+i*inc;st.push({d:60,p:w/S.ftp,l:'Stufe '+(i+1)+' · '+w+' W'})}
 return {id:'ramp',name:'FTP-Rampentest',desc:'+'+inc+' W pro Minute bis zur Erschöpfung',steps:st}}
/* --- Import .zwo / .erg / .mrc --- */
function num(v,d){var n=parseFloat(v);return isFinite(n)?n:d}
function parseZWO(txt){var doc=new DOMParser().parseFromString(txt,'text/xml');if(doc.querySelector('parsererror'))throw new Error('XML ungültig');
 var nm=doc.querySelector('workout_file > name, name'),wk=doc.querySelector('workout');if(!wk)throw new Error('kein <workout>');var st=[];
 Array.prototype.forEach.call(wk.children,function(e){var t=e.tagName,a=function(k,d){return num(e.getAttribute(k),d)},d=a('Duration',0),cad=a('Cadence',0)||a('CadenceLow',0),c=cad?[cad-5,(a('CadenceHigh',0)||cad)+5]:null,s;
  if(t==='SteadyState'){s={d:d,p:a('Power',(a('PowerLow',.6)+a('PowerHigh',.6))/2),l:'Konstant'}}
  else if(t==='Warmup'||t==='Cooldown'||t==='Ramp'){s={d:d,p:[a('PowerLow',.5),a('PowerHigh',.7)],l:{Warmup:'Einfahren',Cooldown:'Ausfahren',Ramp:'Rampe'}[t]}}
  else if(t==='IntervalsT'){var n=Math.max(1,a('Repeat',1));for(var i=0;i<n;i++){st.push({d:a('OnDuration',60),p:a('OnPower',a('PowerOnHigh',1)),l:'Intervall '+(i+1)+'/'+n});st.push({d:a('OffDuration',60),p:a('OffPower',a('PowerOffLow',.5)),l:'Erholung'})}return}
  else if(t==='FreeRide'){s={d:d,p:.55,l:'Frei fahren'}}else if(t==='MaxEffort'){s={d:d,p:1.3,l:'Vollgas'}}else return;
  if(c)s.c=c;if(s.d>0)st.push(s)});
 return {name:nm?nm.textContent.trim():'',steps:st}}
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
   (l.length?l.map(function(w){return '<button class="opt" data-m2="wo-edit" data-id="'+w.id+'" id="we-'+w.id+'">'+w.name+'<small>'+w.desc+' · '+w.steps.length+' Schritte</small></button>'}).join(''):'<p>Noch keine eigenen Workouts.</p>')+'</div>';
 }else{var w=ED.cur;
  h='<h1>✎ '+w.name+'</h1><div class="mut">'+fmtT(woDur(w))+' · '+w.steps.length+' Schritte</div><canvas id="edBar" style="width:100%;height:6rem;display:block;margin:.6rem 0"></canvas><div id="edSteps" style="max-height:52vh;overflow:auto">'+
   w.steps.map(function(s,i){var ramp=Array.isArray(s.p),p1=ramp?s.p[0]:s.p,p2=ramp?s.p[1]:s.p,b=function(f,d,t){return '<button data-m2="st" data-i="'+i+'" data-f="'+f+'" data-d="'+d+'" id="st-'+i+'-'+f+'-'+d+'">'+t+'</button>'};
    return '<div class="step" style="grid-template-columns:3rem 9rem 3.5rem 7rem 3.5rem 3.5rem 6rem 3.5rem 3.5rem 6rem 3.5rem 4rem"><span>'+(i+1)+'.</span>'+b('type',0,ramp?'Rampe':'Konstant')+
     b('d',-1,'−')+'<span class="val">'+fmtT(s.d)+'</span>'+b('d',1,'+')+b('p1',-1,'−')+'<span class="val">'+Math.round(p1*100)+' %</span>'+b('p1',1,'+')+
     (ramp?b('p2',-1,'−')+'<span class="val">'+Math.round(p2*100)+' %</span>'+b('p2',1,'+'):'<span></span><span></span><span></span>')+b('del',0,'✖')+'</div>'}).join('')+'</div>'+
   '<div class="row" style="margin-top:.8rem"><button data-m2="st-add" id="ed-add">＋ Schritt</button><button data-m2="st-int" id="ed-int">＋ 4×(3 min 105 % / 2 min 55 %)</button><button data-m2="wo-name" id="ed-name">Name ändern</button><button class="go" data-m2="wo-save" id="ed-save">✔ Speichern</button><button data-m2="wo-del" id="ed-del">🗑 Löschen</button><button data-act="back">Zurück</button></div>'}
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
 else if(a==='hist'){DET.id=b.dataset.id;show('detail');return}
 else if(a==='fit'){exportFIT(DET.id);return}
 else if(a==='ride-del'){delRide(DET.id);show('history');return}
 else if(a==='setftp'){var nf=+b.dataset.ftp;S.ftp=nf;saveS();toast('FTP jetzt '+nf+' W');b.disabled=true;b.textContent='✔ FTP '+nf+' W übernommen';return}
 if(curScreen==='editor'){renderEditor();var k=keep&&document.getElementById(keep);if(k)k.focus();else focusFirst($('#editor'))}});
document.addEventListener('change',function(e){if(e.target.id!=='fileIn')return;var f=e.target.files[0];if(!f)return;var rd=new FileReader();
 rd.onload=function(){try{var w=importWorkoutText(f.name,String(rd.result));toast('Importiert: '+w.name+' ('+w.steps.length+' Schritte)');ED.cur=null;renderEditor();focusFirst($('#editor'))}catch(err){toast('Import fehlgeschlagen: '+err.message,4000)}e.target.value=''};rd.readAsText(f)});
/* --- Runden & Segmente --- */
var SEGS={coast:[{n:'Sprint Leuchtturm',a:4100,b:4500,k:'Sprint'},{n:'Dünen-Hügel',a:8960,b:9800,k:'Berg'}],alp:[{n:'KOM Silberhorn',a:1400,b:9400,k:'Berg'}]};
function m2Init(){R.start=Date.now();R.laps=[];R.lapStart={t:0,i:0,dist:0};R.lapN=0;R.segs=[];R.segOn={};R.prevS=0;R.fail=0;R.segCur=null}
function lapStats(from,to){var sm=R.samples.slice(from,to),pw=sm.map(function(x){return x[0]}),hr=sm.map(function(x){return x[1]});
 return {avgP:Math.round(pw.length?sum(pw)/pw.length:0),maxP:pw.length?Math.max.apply(null,pw):0,avgHr:Math.round(avgNZ(hr)),maxHr:hr.length?Math.max.apply(null,hr):0,avgCad:Math.round(avgNZ(sm.map(function(x){return x[2]})))}}
function newLap(kind){var ls=R.lapStart,t=R.t-ls.t;if(t<3)return;var st=lapStats(ls.i,R.samples.length);
 R.laps.push(Object.assign({n:R.laps.length+1,kind:kind,startT:ls.t,t:t,dist:R.dist-ls.dist},st));R.lapStart={t:R.t,i:R.samples.length,dist:R.dist};
 if(kind!=='Ende')toast((kind==='manuell'?'Runde (manuell) ':'Runde ')+R.laps.length+': '+fmtT(t)+' · Ø '+st.avgP+' W',2500)}
function m2Step(h,P,C,H){var L=R.route.len,s=R.s,ps=R.prevS;R.prevS=s;
 var ln=Math.floor(R.dist/L);if(ln>R.lapN){R.lapN=ln;newLap('Route')}
 if(s>=ps)(SEGS[R.route.id]||[]).forEach(function(g){
  if(ps<g.a&&s>=g.a){R.segOn[g.n]={t:R.t,i:R.samples.length};toast('▶ '+g.k+': '+g.n,1800)}
  if(ps<g.b&&s>=g.b&&R.segOn[g.n]){var on=R.segOn[g.n],tt=R.t-on.t,key='vt.best.'+R.route.id+'.'+g.n,best=load(key,0),pb=!best||tt<best;if(pb)save(key,Math.round(tt*10)/10);
   R.segs.push({n:g.n,k:g.k,t:tt,avgP:lapStats(on.i,R.samples.length).avgP,pb:pb,prev:best});delete R.segOn[g.n];toast('🏁 '+g.n+': '+fmtT(tt)+(pb?' · Bestzeit! 🏆':' · Best '+fmtT(best)),3200)}});
 R.segCur=null;(SEGS[R.route.id]||[]).forEach(function(g){if(R.segOn[g.n])R.segCur={g:g,left:g.b-s,t:R.t-R.segOn[g.n].t,best:load('vt.best.'+R.route.id+'.'+g.n,0)}});
 var w=R.wo;if(R.cfg.ftp&&w&&!w.done&&w.i>=1){var tg=curTarget();if(R.p3<tg.p*.6&&w.t>3)R.fail+=h;else R.fail=0;
  if(R.fail>=10){w.done=true;beep(440,.5);setTimeout(function(){if(R&&!R.ended)endRide(true)},50)}}
 if(R.cfg.ftp&&w&&w.done&&!R.ended&&!R.fail){setTimeout(function(){if(R&&!R.ended)endRide(true)},50);R.fail=99}}
function m2HUD(){var e=$('#hSeg');if(!e)return;var c=R.segCur;if(c){e.style.display='block';e.innerHTML='<b>'+(c.g.k==='Berg'?'⛰ ':'⚡ ')+c.g.n+'</b><br>'+(c.left/1000).toFixed(2)+' km · '+fmtT(c.t)+(c.best?' · Best '+fmtT(c.best):'')}else e.style.display='none'}
/* --- Zonen, Bestwerte --- */
var PZN=['Z1 Erholung','Z2 Grundlage','Z3 Tempo','Z4 Schwelle','Z5 VO2max','Z6 Anaerob'],PZC=['#8a96a8','#3ea6ff','#3ddc84','#ffc83d','#ff8a1f','#ff4d5e'],HZN=['Z1','Z2','Z3','Z4','Z5'],HZC=['#8a96a8','#3ea6ff','#3ddc84','#ffc83d','#ff4d5e'];
function zones(sm,ftp,maxhr){var p=[0,0,0,0,0,0],h=[0,0,0,0,0];sm.forEach(function(x){var r=x[0]/ftp,z=r<.55?0:r<.76?1:r<.91?2:r<1.06?3:r<1.21?4:5;p[z]++;if(x[1]>0){var q=x[1]/maxhr;h[q<.6?0:q<.7?1:q<.8?2:q<.9?3:4]++}});return{p:p,h:h}}
function bestAvg(pw,n){if(pw.length<n)return 0;var s=0,b=0;for(var i=0;i<pw.length;i++){s+=pw[i];if(i>=n)s-=pw[i-n];if(i>=n-1&&s>b)b=s}return Math.round(b/n)}
function zoneHtml(arr,names,cols){var tot=sum(arr)||1;return arr.map(function(v,i){return '<div style="display:grid;grid-template-columns:9rem 1fr 5rem;gap:.6rem;align-items:center;margin:.2rem 0;font-size:1.05rem"><span>'+names[i]+'</span><div style="background:#1a2540;border-radius:.4rem;height:1.1rem"><div style="width:'+(v/tot*100).toFixed(1)+'%;height:100%;background:'+cols[i]+';border-radius:.4rem"></div></div><span class="mut">'+fmtT(v)+'</span></div>'}).join('')}
/* --- Abschluss, Speichern --- */
function m2Finish(res,sm){newLap('Ende');var pw=sm.map(function(x){return x[0]}),bal=sm.map(function(x){return x[6]}).filter(function(x){return x>0});
 res.id='r'+R.start.toString(36);res.start=R.start;res.ftpAt=S.ftp;res.zones=zones(sm,S.ftp,S.maxhr);res.laps=R.laps;res.segs=R.segs;res.bal=bal.length?Math.round(sum(bal)/bal.length):null;
 res.best={p5:bestAvg(pw,5),p60:bestAvg(pw,60),p300:bestAvg(pw,300),p1200:bestAvg(pw,1200)};
 if(R.cfg.ftp){res.ftpTest=true;res.ftpNew=Math.round(res.best.p60*.75);res.mode='ftp';res.woDone=false}
 save('vt.ride.'+res.id,{s:sm});var keep=[res.id].concat(load('vt.rides',[]).slice(0,14).map(function(x){return x.id}));
 for(var i=localStorage.length-1;i>=0;i--){var k=localStorage.key(i);if(k&&k.indexOf('vt.ride.')===0&&keep.indexOf(k.slice(8))<0)localStorage.removeItem(k)}}
function delRide(id){save('vt.rides',load('vt.rides',[]).filter(function(x){return x.id!==id}));localStorage.removeItem('vt.ride.'+id);toast('Fahrt gelöscht')}
function extrasHtml(r){var h='';
 if(r.ftpTest)h+='<div class="card" style="margin:.6rem 0;border-color:#ff8a1f"><div class="lab">FTP-Rampentest · bestes 1-min-Mittel '+r.best.p60+' W × 75 %</div><div class="v" style="font-size:2.6rem">Neue FTP: '+r.ftpNew+' W <span class="mut" style="font-size:1.2rem">(bisher '+r.ftpAt+' W · '+(r.ftpNew/S.weight).toFixed(2)+' W/kg)</span></div><button class="go" data-m2="setftp" data-ftp="'+r.ftpNew+'" id="setftp">✔ FTP übernehmen</button></div>';
 if(r.zones)h+='<div class="row" style="gap:2rem;flex-wrap:nowrap"><div style="flex:1"><h2 style="margin:.4rem 0">Zeit in Leistungszonen</h2>'+zoneHtml(r.zones.p,PZN,PZC)+'</div><div style="flex:1"><h2 style="margin:.4rem 0">Zeit in Pulszonen</h2>'+(sum(r.zones.h)?zoneHtml(r.zones.h,HZN,HZC):'<p>Kein Puls aufgezeichnet.</p>')+'</div></div>';
 return h}
function lapsHtml(r){var h='';if(r.laps&&r.laps.length)h+='<h2>Runden</h2><table><tr><th>#</th><th>Art</th><th>Zeit</th><th>km</th><th>Ø W</th><th>Max W</th><th>Ø Puls</th><th>Ø Kadenz</th></tr>'+r.laps.map(function(l){return '<tr><td>'+l.n+'</td><td>'+l.kind+'</td><td>'+fmtT(l.t)+'</td><td>'+(l.dist/1000).toFixed(2)+'</td><td>'+l.avgP+'</td><td>'+l.maxP+'</td><td>'+(l.avgHr||'–')+'</td><td>'+(l.avgCad||'–')+'</td></tr>'}).join('')+'</table>';
 if(r.segs&&r.segs.length)h+='<h2>Segmente</h2><table><tr><th>Segment</th><th>Zeit</th><th>Ø W</th><th>Bestzeit</th></tr>'+r.segs.map(function(s){return '<tr><td>'+s.n+'</td><td>'+fmtT(s.t)+(s.pb?' 🏆':'')+'</td><td>'+s.avgP+'</td><td>'+(s.prev?fmtT(s.prev):'–')+'</td></tr>'}).join('')+'</table>';return h}
/* --- Verlauf & Detail --- */
var DET={id:null};
function renderHistory(){var h=load('vt.rides',[]);if(!h.length){$('#histList').innerHTML='<p>Noch keine Fahrten gespeichert.</p>';return}
 $('#histList').innerHTML='<div class="row" style="flex-direction:column;align-items:stretch">'+h.slice(0,15).map(function(r,i){var md=r.ftpTest?'FTP-Test':(r.wo||{free:'Freie Fahrt'}[r.mode]||r.mode);
  return '<button data-m2="hist" data-id="'+(r.id||'')+'" id="h-'+i+'" style="text-align:left;display:grid;grid-template-columns:11rem 16rem 13rem 6rem 6rem 6rem 6rem;gap:.6rem"'+(r.id?'':' disabled')+'><span>'+new Date(r.date).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+'</span><span>'+r.route+'</span><span>'+md+'</span><span>'+fmtT(r.t)+'</span><span>'+(r.dist/1000).toFixed(1)+' km</span><span>Ø '+r.avgP+' W</span><span>'+(r.tss||0)+' TSS</span></button>'}).join('')+'</div>'}
function renderDetail(){var r=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0],el=$('#detail');if(!r){el.innerHTML='<p>Fahrt nicht gefunden.</p><button data-act="back">Zurück</button>';return}
 var d=load('vt.ride.'+r.id,null),c=[['Zeit',fmtT(r.t)],['Distanz',(r.dist/1000).toFixed(2)+' km'],['Ø Leistung',r.avgP+' W'],['NP',r.np+' W'],['TSS',r.tss],['Ø Puls',r.avgHr?r.avgHr+' bpm':'–'],['Ø Kadenz',r.avgCad?r.avgCad+' U/min':'–'],['Höhenmeter',r.elev+' Hm'],['Beste 5 min',r.best&&r.best.p300?r.best.p300+' W':'–'],['Balance L/R',r.bal?r.bal+' / '+(100-r.bal):'–']];
 el.innerHTML='<h1 style="font-size:2.4rem">'+r.route+' · '+(r.ftpTest?'FTP-Test':(r.wo||'Freie Fahrt'))+'</h1><div class="mut">'+new Date(r.date).toLocaleString('de-CH')+'</div>'+
  '<div class="row" style="margin:.6rem 0"><button class="go" data-m2="fit" id="d-fit"'+(d?'':' disabled')+'>⬇ FIT exportieren</button><button data-act="back" id="d-back">Zurück</button><button data-m2="ride-del" id="d-del">🗑 Löschen</button></div>'+
  '<div class="sum">'+c.map(function(e){return '<div class="card"><div class="lab">'+e[0]+'</div><div class="v">'+e[1]+'</div></div>'}).join('')+'</div>'+
  (d?'<canvas id="detChart" style="width:100%;height:11rem;display:block;background:#111a2c;border-radius:1rem"></canvas>':'<p>Keine Sekundendaten (ältere Fahrt).</p>')+extrasHtml(Object.assign({},r,{ftpTest:false}))+lapsHtml(r);
 if(d)setTimeout(function(){drawRideChart($('#detChart'),d.s,r.ftpAt||S.ftp)},0)}
function drawRideChart(c,sm,ftp){sizeC(c);var x=c.getContext('2d'),W=c.width,H=c.height,n=sm.length||1,mx=Math.max(ftp*1.5,Math.max.apply(null,sm.map(function(s){return s[0]}).concat([1])));
 var el=sm.map(function(s){return s[5]}),emin=Math.min.apply(null,el.concat([0])),emax=Math.max.apply(null,el.concat([1]));
 x.fillStyle='rgba(160,170,190,.25)';x.beginPath();x.moveTo(0,H);sm.forEach(function(s,i){x.lineTo(i/n*W,H-(s[5]-emin)/Math.max(10,emax-emin)*H*.5)});x.lineTo(W,H);x.fill();
 for(var i=0;i<n;i++){var p=sm[i][0];x.fillStyle=pZone(p*S.ftp/ftp)[1];x.globalAlpha=.85;x.fillRect(i/n*W,H-p/mx*H,Math.max(1,W/n+.5),p/mx*H)}x.globalAlpha=1;
 if(sm.some(function(s){return s[1]>0})){x.strokeStyle='#ff4d5e';x.lineWidth=Math.max(2,H*.012);x.beginPath();var st=false;sm.forEach(function(s,i){if(s[1]>0){var y=H-(s[1]-50)/(Math.max(S.maxhr,200)-50)*H;if(st)x.lineTo(i/n*W,y);else{x.moveTo(i/n*W,y);st=true}}});x.stroke()}
 x.strokeStyle='rgba(255,255,255,.5)';x.setLineDash([6,6]);var fy=H-ftp/mx*H;x.beginPath();x.moveTo(0,fy);x.lineTo(W,fy);x.stroke();x.setLineDash([]);x.fillStyle='#fff';x.font=Math.round(H*.09)+'px sans-serif';x.fillText('FTP '+ftp+' W · Puls rot · Höhe grau',8,fy-6)}
/* --- FIT-Export (Garmin FIT, Activity) --- */
var FCRC=[0x0000,0xCC01,0xD801,0x1400,0xF001,0x3C00,0x2800,0xE401,0xA001,0x6C00,0x7800,0xB401,0x5000,0x9C01,0x8801,0x4400];
function fitCrc(bytes,from,to){var crc=0;for(var i=from;i<to;i++){var b=bytes[i],t=FCRC[crc&0xF];crc=(crc>>4)&0x0FFF;crc=crc^t^FCRC[b&0xF];t=FCRC[crc&0xF];crc=(crc>>4)&0x0FFF;crc=crc^t^FCRC[(b>>4)&0xF]}return crc}
function buildFIT(r,sm){var out=[],defs={};
 function put(v,size){var inv=size===1?0xFF:size===2?0xFFFF:0xFFFFFFFF;if(v==null||!isFinite(v))v=inv;v=Math.round(v);if(v<0)v=0;if(v>inv)v=inv;for(var i=0;i<size;i++)out.push(Math.floor(v/Math.pow(256,i))&255)}
 function def(local,global,fields){defs[local]=fields;out.push(0x40|local,0,0,global&255,(global>>8)&255,fields.length);fields.forEach(function(f){out.push(f[0],f[1],f[2])})}
 function msg(local,vals){out.push(local);defs[local].forEach(function(f,i){put(vals[i],f[1])})}
 var t0=Math.floor(r.start/1000)-631065600,end=t0+sm.length,U8=2,U16=0x84,U32=0x86,EN=0;
 def(0,0,[[0,1,EN],[1,2,U16],[2,2,U16],[3,4,0x8C],[4,4,U32]]);msg(0,[4,255,1,(r.start%2147483647)||1,t0]);
 def(1,21,[[253,4,U32],[0,1,EN],[1,1,EN]]);msg(1,[t0,0,0]);
 def(2,20,[[253,4,U32],[2,2,U16],[3,1,U8],[4,1,U8],[5,4,U32],[6,2,U16],[7,2,U16],[30,1,U8]]);
 sm.forEach(function(s,i){msg(2,[t0+i+1,(s[5]+500)*5,s[1]>0?s[1]:null,s[2],s[4]*100,s[3]/3.6*1000,s[0],s[6]>0?((100-s[6])|0x80):null])});
 var laps=r.laps&&r.laps.length?r.laps:[{startT:0,t:r.t,dist:r.dist,avgP:r.avgP,maxP:r.maxP,avgHr:r.avgHr,maxHr:r.maxHr,avgCad:r.avgCad}];
 def(3,19,[[253,4,U32],[2,4,U32],[7,4,U32],[8,4,U32],[9,4,U32],[19,2,U16],[20,2,U16],[15,1,U8],[16,1,U8],[17,1,U8],[0,1,EN],[1,1,EN],[25,1,EN],[254,2,U16]]);
 laps.forEach(function(l,i){msg(3,[t0+Math.round(l.startT+l.t),t0+Math.round(l.startT),l.t*1000,l.t*1000,l.dist*100,l.avgP,l.maxP,l.avgHr||null,l.maxHr||null,l.avgCad||null,9,1,2,i])});
 msg(1,[end,0,4]);
 def(4,18,[[253,4,U32],[2,4,U32],[7,4,U32],[8,4,U32],[9,4,U32],[5,1,EN],[6,1,EN],[20,2,U16],[21,2,U16],[16,1,U8],[17,1,U8],[18,1,U8],[22,2,U16],[34,2,U16],[35,2,U16],[45,2,U16],[26,2,U16],[25,2,U16],[0,1,EN],[1,1,EN],[11,2,U16],[14,2,U16],[254,2,U16]]);
 msg(4,[end,t0,r.t*1000,r.t*1000,r.dist*100,2,58,r.avgP,r.maxP,r.avgHr||null,r.maxHr||null,r.avgCad||null,r.elev,r.np,(r.tss||0)*10,r.ftpAt||S.ftp,laps.length,0,8,1,r.kj,r.t?r.dist/r.t*1000:0,0]);
 def(5,34,[[253,4,U32],[0,4,U32],[1,2,U16],[2,1,EN],[3,1,EN],[4,1,EN],[5,4,U32]]);msg(5,[end,r.t*1000,1,0,26,1,end-new Date(r.start).getTimezoneOffset()*60]);
 var n=out.length,hd=[14,0x10,0x54,0x08,n&255,(n>>8)&255,(n>>16)&255,(n>>24)&255,46,70,73,84];var hc=fitCrc(hd,0,12);hd.push(hc&255,hc>>8);
 var all=new Uint8Array(14+n+2);all.set(hd,0);all.set(out,14);var fc=fitCrc(all,0,14+n);all[14+n]=fc&255;all[15+n]=fc>>8;return all}
function fitFor(id){var r=load('vt.rides',[]).filter(function(x){return x.id===id})[0],d=load('vt.ride.'+id,null);if(!r||!d)return null;return {r:r,bytes:buildFIT(r,d.s)}}
function exportFIT(id){var f=fitFor(id);if(!f){toast('Keine Daten für Export');return}var dt=new Date(f.r.start),p=function(v){return (v<10?'0':'')+v};
 var name='velo-trainer_'+dt.getFullYear()+p(dt.getMonth()+1)+p(dt.getDate())+'_'+p(dt.getHours())+p(dt.getMinutes())+'.fit';
 var url=URL.createObjectURL(new Blob([f.bytes],{type:'application/octet-stream'})),a=document.createElement('a');a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(url)},5000);
 toast('Gespeichert: '+name+' → in Garmin Connect / Strava hochladen',4000)}
function fitBase64(id){var f=fitFor(id);if(!f)return null;var s='';for(var i=0;i<f.bytes.length;i++)s+=String.fromCharCode(f.bytes[i]);return btoa(s)}
