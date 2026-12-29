/* ========== v0.7: Härtung – Datensicherheit, Erste Fahrt; Canvas-Skalierung für Fail-Meldung ========== */
function amax(a){var m=-Infinity;for(var i=0;i<a.length;i++)if(a[i]>m)m=a[i];return m}
function amin(a){var m=Infinity;for(var i=0;i<a.length;i++)if(a[i]<m)m=a[i];return m}
var BDC={c:null,key:'',h0:0,n:0}; /* Stub: 2D-Hintergrund-Cache entfernt, V7API behält BDC */
/* --- Auto-Qualität (3D): Auflösung stufenweise, mit Gedächtnis gegen Pendeln --- */
function qAuto(o,dt,now,apply){if(S.q3d!==0||!R||R.cd>0||R.paused||dt<=0||dt>250)return;o.ema+=(dt-o.ema)*.08;var max=o.L.length-1;
 if(o.ema>21){o.slow+=dt;o.fast=0;if(o.slow>2500&&o.lvl<max){o.bad[o.lvl]=now;o.lvl++;o.slow=0;o.ema=16.7;apply(true)}}
 else if(o.ema<18){o.fast+=dt;o.slow=0;if(o.fast>15000&&o.lvl>0&&!(o.bad[o.lvl-1]>now-600000)){o.lvl--;o.fast=0;o.ema=16.7;apply(false)}}else{o.slow=0;o.fast=0}}
var Q2={lvl:0,ema:16.7,slow:0,fast:0,last:0,bad:{},L:[1,.9,.8,.72]};
function q2Scale(){var b=Math.min(DPR,1.5);if(S.q3d===1)return Math.min(DPR,1)*.6;if(S.q3d===3)return Math.min(DPR,2);if(S.q3d===2)return b;return b*Q2.L[Q2.lvl]}
function q2Resize(){var d=q2Scale(),w=Math.max(2,Math.round(innerWidth*d)),h=Math.max(2,Math.round(innerHeight*d));if(cv.width!==w||cv.height!==h){cv.width=w;cv.height=h}}
resize=function(){q2Resize();if(R)prepCanvases()};addEventListener('resize',function(){q2Resize()});
var _rFail=_renderFail;_renderFail=function(){q2Resize();_rFail()};
G.L=[0,1,2,3];G.bad={};q3Auto=function(dt){
 /* Ultra → Hoch bei anhaltend niedriger FPS */
 if(S.q3d===3){if(!R||R.cd>0||R.paused||dt<=0||dt>250)return;G.ema+=(dt-G.ema)*.08;if(G.ema>22){G.uSlow=(G.uSlow||0)+dt;if(G.uSlow>2000){S.q3d=2;G.uSlow=0;G.ema=16.7;try{saveS()}catch(e){}try{toast('3D-Qualität: Ultra → Hoch (Performance)',2800)}catch(e){}dlog('3D Ultra Fallback auf Hoch');q3Apply()}}else G.uSlow=0;return}
 qAuto(G,dt,performance.now(),function(d){dlog('3D-Qualität automatisch '+(d?'tiefer':'höher')+': Stufe '+G.lvl)})};

for(var si=0;si<SETS.length;si++)if(SETS[si].k==='q3d')SETS[si].l='Grafik-Qualität (3D)';
/* --- Speicher: nie still scheitern, bei Platzmangel alte Sekundendaten opfern statt Verlauf --- */
var STORE={full:false,persist:null,LIMIT:5000000};
function isQuota(e){return e&&(e.name==='QuotaExceededError'||e.name==='NS_ERROR_DOM_QUOTA_REACHED'||e.code===22||e.code===1014)}
function freeSpace(except){var ids=load('vt.rides',[]).map(function(r){return 'vt.ride.'+r.id}),det=[];for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k&&/^vt\.ride\./.test(k)&&k!==except)det.push(k)}
 if(!det.length)return false;det.sort(function(a,b){var ia=ids.indexOf(a),ib=ids.indexOf(b);return (ib<0?1e9:ib)-(ia<0?1e9:ia)});localStorage.removeItem(det[0]);STORE.pruned=(STORE.pruned||0)+1;dlog('Speicher knapp: Sekundendaten gelöscht ('+det[0]+')');return true}
function storeUse(){var n=0;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);n+=k.length+(localStorage.getItem(k)||'').length}return n}
function kb(n){return n>900000?(n/1e6).toFixed(1)+' MB':Math.max(1,Math.round(n/1000))+' kB'}
function storeWarn(){var u=storeUse(),p=u/STORE.LIMIT;STORE.use=u;STORE.pct=Math.min(100,Math.round(p*100));return p>.8}
try{if(navigator.storage&&navigator.storage.persisted)navigator.storage.persisted().then(function(p){if(p){STORE.persist=true;return}return navigator.storage.persist().then(function(ok){STORE.persist=ok})}).catch(function(){})}catch(e){}
if(!load('vt.schema',0))save('vt.schema',1);
/* --- Sensor-Abbruch: Warnung, Auto-Pause, Auto-Weiter --- */
var DROP={t:0};
var _pause7=pause;pause=function(on){if(R&&!on&&R.autoP){R.autoP=false;if(!R.hadPnow)R.dropAck=true}var m=document.getElementById('pauseMsg');if(m&&!(on&&R&&R.autoP))m.textContent='';_pause7(on)};
setInterval(function(){if(!R||R.ended||R.cd>0)return;var p=cur('power');R.hadPnow=!!(p.src&&p.src!=='sim');
 if(R.hadPnow){R.hadP=p.src;DROP.t=0;R.dropAck=false;if(R.autoP&&R.paused){R.autoP=false;pause(false);toast('Signal wieder da – weiter geht’s',2000)}return}
 if(!R.hadP||(R.paused&&!R.autoP)||R.dropAck)return;DROP.t+=500;
 if(DROP.t===1500)toast('⚠ Leistungssignal weg – Verbindung wird wiederhergestellt …',2500);
 if(DROP.t>=4000&&!R.paused){R.autoP=true;dlog('Auto-Pause: Leistungssignal weg');pause(true);var c=$('#pause .card');if(c&&!document.getElementById('pauseMsg')){var d=document.createElement('p');d.id='pauseMsg';d.style.color='#ffb35c';c.insertBefore(d,c.firstChild)}document.getElementById('pauseMsg').textContent='⚠ Leistungssignal weg – automatisch pausiert. Geht von selbst weiter, sobald die Pedale wieder senden.'}},500);
/* --- Probefahrt-Ziel (10 min) --- */
setInterval(function(){if(R&&R.cfg&&R.cfg.trial&&!R.trialDone&&R.t>=600){R.trialDone=true;beep(990,.3);toast('Probefahrt geschafft 🎉 Weiterfahren oder per Pause beenden',4000)}},1000);
/* --- Gefährliche Knöpfe bestätigen (D-Pad: kein Verlust durch versehentliches OK) --- */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;var a=b.dataset.act;if(a!=='clearhist'&&a!=='ride-del'&&a!=='enddiscard'&&a!=='data-imp-ok'&&a!=='recdrop')return;if(a==='enddiscard'&&R&&(R.t<60||R.cfg.demo||DEMO.on))return; /* v0.16.3: Demo ohne Nachfrage */
 var now=Date.now();if(b._arm&&now-b._arm<4000){b._arm=0;if(b._txt)b.textContent=b._txt;return}b._arm=now;b._txt=b._txt||b.textContent;b.textContent='⚠ Nochmals = '+b._txt;e.stopImmediatePropagation();e.preventDefault();
 setTimeout(function(){if(b._arm&&Date.now()-b._arm>=3900){b._arm=0;b.textContent=b._txt}},4000)},true);
/* --- Export / Import aller Daten (v0.16.41: JSON-Backup & duplikatfreier Restore) --- */
var BACKUP_SKIP_KEYS={'vt.antkey':1,'vt.com':1,'vt.stravaq':1};
function isBackupKey1641(k){return !!k&&!BACKUP_SKIP_KEYS[k]&&(k.indexOf('vt.')===0||k===CUSTOM_WO_KEY)}
function allData(){var d={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(isBackupKey1641(k))d[k]=localStorage.getItem(k)}return d}
function buildBackup1641(){return {app:'IndoorWatt',schema:1,version:String(VERSION).replace(/^v/,''),exportedAt:new Date().toISOString(),data:allData()}}
function exportText(){return JSON.stringify(buildBackup1641(),null,2)}
function exportData(){var txt=exportText(),b=new Blob([txt],{type:'application/json'}),a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='indoorwatt-backup-'+new Date().toISOString().slice(0,10)+'.json';document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},3000);save('vt.lastExport',Date.now());toast('Backup gesichert',2400);renderData();return txt.length}
function mergeWoArr1641(mine,theirs){var out=[],seen={};
 (Array.isArray(mine)?mine:[]).forEach(function(w){if(w&&w.id&&!seen[w.id]){seen[w.id]=1;out.push(w)}});
 var added=0;
 (Array.isArray(theirs)?theirs:[]).forEach(function(w){if(w&&w.id&&!seen[w.id]){seen[w.id]=1;out.push(w);added++}});
 return {list:out,added:added}}
/* Fremde Backup-Dateien: Zeichen für HTML/Attribute aus allen Texten entfernen, ausser aus Namensfeldern (die Anzeige escaped sie) */
var IMP_NAME={route:1,wo:1,name:1,desc:1,title:1,n:1,l:1};
function cleanImport(v,key){if(typeof v==='string')return IMP_NAME[key]?v:v.replace(/[<>&"'`]/g,'');
 if(Array.isArray(v))return v.map(function(x){return cleanImport(x,key)});
 if(v&&typeof v==='object'){var o={};Object.keys(v).forEach(function(k){if(k!=='__proto__')o[k.replace(/[<>&"'`]/g,'')]=cleanImport(v[k],k)});return o}
 return v}
function cleanSettings(o){if(o&&typeof o==='object'){Object.keys(o).forEach(function(k){if(typeof DEF[k]==='number'){var n=typeof o[k]==='string'?parseFloat(o[k]):+o[k];if(isFinite(n))o[k]=n;else delete o[k]}});
 /* v0.16.114: eigene Pulsgrenzen behalten, wenn gültig */
 if(o.hrBounds!=null){var hb=typeof normHrBounds==='function'?normHrBounds(o.hrBounds):null;if(hb)o.hrBounds=hb;else delete o.hrBounds}
 /* v0.16.118: eigene Wattgrenzen behalten, wenn gültig */
 if(o.powBounds!=null){var pb=typeof normPowBounds==='function'?normPowBounds(o.powBounds):null;if(pb)o.powBounds=pb;else delete o.powBounds}}return o}
/* Zahlenfelder einer Fahrt sind immer Zahlen (oder leer) */
var RIDE_NUM=['start','t','dist','avgSpd','avgP','maxP','np','avgHr','maxHr','avgCad','elev','kj','tss','cmp','rank','of','ftpAt','maxhrAt','bal'];
function cleanRide(r){if(r&&typeof r==='object')RIDE_NUM.forEach(function(k){if(r[k]!=null&&typeof r[k]!=='number'){var n=+r[k];r[k]=isFinite(n)?n:0}});return r}
function importData(txt){var o;try{o=JSON.parse(txt)}catch(e){throw new Error('Keine gültige JSON-Datei')}
 var okApp=o&&(o.app==='IndoorWatt'||o.app==='velo-trainer');
 if(!okApp||!o.data||typeof o.data!=='object'||Array.isArray(o.data))throw new Error('Keine IndoorWatt-Sicherung');
 if(o.app==='IndoorWatt'&&o.schema!==1)throw new Error('Unbekanntes Backup-Format');
 var n=0,addedRides=0,addedWos=0,skipped=0;
 Object.keys(o.data).forEach(function(k){
  if(!isBackupKey1641(k))return;
  var raw=o.data[k];
  var v=typeof raw==='string'?raw:(raw!==undefined&&raw!==null?JSON.stringify(raw):null);
  if(typeof v!=='string')return;
  try{v=cleanImport(JSON.parse(v));if(k==='vt.settings')v=cleanSettings(v);if(k==='vt.rides'&&Array.isArray(v))v=v.map(cleanRide);v=JSON.stringify(v)}catch(e){skipped++;return}
  if(k==='vt.rides'){
   var mine=load('vt.rides',[]),theirs=[];try{theirs=JSON.parse(v)||[]}catch(e){theirs=[]}
   if(!Array.isArray(mine))mine=[];if(!Array.isArray(theirs))theirs=[];
   var ids={};mine.forEach(function(r){if(r)ids[r.id||r.date]=1});
   theirs.forEach(function(r){var rid=r&&(r.id||r.date);if(rid&&!ids[rid]){ids[rid]=1;mine.push(r);addedRides++}});
   mine.sort(function(a,b){return (a.date||'')<(b.date||'')?1:-1});
   if(save('vt.rides',mine))n++;return;
  }
  if(k===CUSTOM_WO_KEY||k==='vt.wos'){
   var mw=load(k,[]),tw=[];try{tw=JSON.parse(v)||[]}catch(e){tw=[]}
   var mrg=mergeWoArr1641(mw,tw);addedWos+=mrg.added;
   if(save(k,mrg.list.slice(0,k===CUSTOM_WO_KEY?40:30)))n++;return;
  }
  if(k==='vt.wofav'){
   var mf=load('vt.wofav',[]),tf=[];try{tf=JSON.parse(v)||[]}catch(e){tf=[]}
   var fs={},fl=[];(Array.isArray(mf)?mf:[]).concat(Array.isArray(tf)?tf:[]).forEach(function(id){var s=String(id);if(s&&!fs[s]){fs[s]=1;fl.push(s)}});
   if(save('vt.wofav',fl))n++;return;
  }
  if(/^vt\.ride\./.test(k)&&localStorage.getItem(k)!==null){skipped++;return}
  for(var t=0;t<20;t++){try{localStorage.setItem(k,v);n++;return}catch(e){if(!isQuota(e)||!freeSpace(k))break}}STORE.full=true;
 });
 if(addedRides)localStorage.removeItem('vt.stats');
 try{var ns=load('vt.settings',null);if(ns&&typeof ns==='object'){Object.assign(S,ns);S.hrBounds=typeof normHrBounds==='function'?normHrBounds(S.hrBounds):null;if(!S.hrBounds)delete S.hrBounds;S.powBounds=typeof normPowBounds==='function'?normPowBounds(S.powBounds):null;if(!S.powBounds)delete S.powBounds}}catch(e){}
 try{var nsel=load('vt.sel',null);if(nsel&&typeof nsel==='object')Object.assign(SEL,nsel)}catch(e){}
 var totRides=load('vt.rides',[]).length,totWos=customWos().length;
 try{renderSettings()}catch(e){}
 try{renderSetup()}catch(e){}
 try{renderHome()}catch(e){}
 try{if(typeof renderHistory==='function')renderHistory()}catch(e){}
 return {keys:n,rides:addedRides,totalRides:totRides,workouts:addedWos,totalWorkouts:totWos,skipped:skipped,full:STORE.full}}
function renderData(){var el=document.getElementById('dataBox');if(!el)return;storeWarn();var le=load('vt.lastExport',0),rN=load('vt.rides',[]).length,wN=customWos().length;
 el.className='bak-card';
 /* v0.16.93: #dataSync = bestätigter Speicherstand (_syncAt), gefüllt von syncRenderDataBar */
 el.innerHTML='<h2>Datensicherung</h2><p class="bak-meta" id="dataUse">Fahrten: '+rN+' · Eigene Workouts: '+wN+' · Speicher: '+kb(STORE.use)+' ('+STORE.pct+' %) · Letzte Sicherung: '+(le?new Date(le).toLocaleDateString('de-CH'):'noch nie')+'</p><div id="dataSync" class="strava-bar" aria-live="polite"></div>'+(STORE.pct>80||STORE.full?'<p class="bak-warn">⚠ Speicher fast voll – bitte Backup sichern.</p>':'')+
 '<div class="row"><button type="button" id="dataExp">↓ Backup sichern</button><button type="button" id="dataImp">↑ Backup laden</button><button type="button" id="dataDlMe">↓ Meine Daten herunterladen</button><button type="button" id="wizOpen2">🧭 Erste Fahrt</button></div>';
 if(typeof syncRenderDataBar==='function')try{syncRenderDataBar()}catch(e){}}
(function(){var st=document.getElementById('settings');if(!st)return;var d=document.createElement('div');d.id='dataBox';var rows=document.getElementById('setRows');rows.parentNode.insertBefore(d,rows.nextSibling);
 var inp=document.createElement('input');inp.type='file';inp.id='dataIn';inp.accept='.json,application/json';inp.style.display='none';document.body.appendChild(inp);
 inp.addEventListener('change',function(){var f=inp.files&&inp.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){try{var r=importData(String(rd.result));toast('Backup geladen: '+r.totalRides+' Fahrten, '+r.totalWorkouts+' Workouts'+(r.full?' · Speicher voll!':''),3400)}catch(e){toast('Backup ungültig: '+e.message,3800)}inp.value=''};rd.readAsText(f)})})();
var _renderSettings7=renderSettings;renderSettings=function(){_renderSettings7();renderData()};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.id==='dataExp')exportData();else if(b.id==='dataImp')document.getElementById('dataIn').click();else if(b.id==='dataDlMe'){if(typeof syncDownloadMyData==='function')syncDownloadMyData();else exportData()}else if(b.id==='wizOpen'||b.id==='wizOpen2'){WZ.step=0;show('wizard')}});
var _renderHome7=renderHome;renderHome=function(){_renderHome7();var w=document.getElementById('homeWarn');if(!w){w=document.createElement('p');w.id='homeWarn';w.style.cssText='color:#ffb35c;margin:.3rem 0';var g=$('#home .hgrid');g.parentNode.insertBefore(w,g)}
 var n=load('vt.rides',[]).length,le=load('vt.lastExport',0),msg='';if(storeWarn()||STORE.full)msg='⚠ Speicher fast voll ('+STORE.pct+' %) – Einstellungen → Daten exportieren';else if(n>=5&&(!le||Date.now()-le>30*864e5))msg='Tipp: Daten sichern (Einstellungen → Daten exportieren)';w.textContent=msg;w.style.display=msg?'block':'none'};
/* --- Erste Fahrt: Assistent in 5 Schritten (v0.15.0: Pedale und Pulsgurt getrennt) --- */
var WZ={step:0,N:5,timer:0};
function yn7(b){return b?'<b style="color:#5fd38d">✔ ja</b>':'<b style="color:#ffb35c">✖ nein</b>'}
function renderWizard(){var el=document.getElementById('wzBody');if(!el)return;var s=WZ.step,h='',nav='';$('#wzStep').textContent='Schritt '+(s+1)+' von '+WZ.N;
 if(s===0){var chrome=/Chrome|Chromium/.test(navigator.userAgent),gl=false;try{gl=!!document.createElement('canvas').getContext('webgl')}catch(e){}
  h='<h2>1 · Browser-Check</h2><div class="dgrid"><span>Chrome / Chromium</span>'+yn7(chrome)+'<span>Sichere Verbindung (https/localhost)</span>'+yn7(window.isSecureContext)+'<span>Web Bluetooth (Pedale, Puls)</span>'+yn7(!!navigator.bluetooth)+'<span>Bluetooth am Gerät</span><b id="wzBtAv">wird geprüft …</b><span>3D-Grafik (WebGL, optional)</span>'+yn7(gl)+'<span>Bildschirm wach halten</span>'+yn7(!!navigator.wakeLock)+'</div>'+
   (navigator.bluetooth?'':'<p style="color:#ffb35c">Ohne Web Bluetooth gehen keine Sensoren. Linux: chrome://flags → «Experimental Web Platform features» aktivieren, Chrome neu starten (Details im README). Android: Chrome verwenden, Bluetooth und Standort einschalten.</p>')+(window.isSecureContext?'':'<p style="color:#ffb35c">Bluetooth braucht https oder localhost – bitte die GitHub-Pages-Adresse nutzen.</p>');
  nav='<button class="go" data-wz="next">Weiter ▶</button><button data-wz="skip">Überspringen</button>';
  if(navigator.bluetooth&&navigator.bluetooth.getAvailability)navigator.bluetooth.getAvailability().then(function(a){var e=document.getElementById('wzBtAv');if(e)e.outerHTML=yn7(a)}).catch(function(){});else setTimeout(function(){var e=document.getElementById('wzBtAv');if(e)e.outerHTML=yn7(false)},0)}
 else if(s===1){var b=BT.cp,p=cur('power');h='<h2>2 · Pedale verbinden</h2><p>Kurbel ein paar Mal drehen (weckt die Garmin-Pedale), dann verbinden und im Chrome-Fenster das Gerät wählen.</p>'+
  '<div class="row"><button class="big" data-bt="cp" id="wzCp">🚲 '+(b?'Garmin-Pedale: '+b.status:'Garmin-Pedale verbinden')+'</button></div><p id="wzLive" class="mut">'+(p.src&&p.src!=='sim'?'Leistung: <b>'+Math.round(p.v)+' W</b> ('+p.src+') ✔':'Noch kein Leistungssignal.')+'</p>';
  nav='<button data-wz="prev">◀ Zurück</button><button data-wz="next" id="wzNext">Ohne Pedale weiter ▶</button><button data-wz="skip">Überspringen</button>'}
 else if(s===2){var hb=BT.hrm,hp=cur('hr');h='<h2>3 · Pulsgurt verbinden (optional)</h2><p>Gurt anlegen und leicht befeuchten, damit er sendet. Dann verbinden und im Chrome-Fenster das Gerät wählen.</p>'+
  '<div class="row"><button class="big" data-bt="hrm" id="wzHr">❤ '+(hb?'Pulsgurt: '+hb.status:'Pulsgurt verbinden')+'</button></div><p id="wzHrLive" class="mut">'+(hp&&hp.src&&hp.src!=='sim'&&hp.v?'Puls: <b>'+Math.round(hp.v)+' bpm</b> ✔':'Noch kein Pulssignal.')+'</p>';
  nav='<button data-wz="prev">◀ Zurück</button><button data-wz="next" id="wzNext">Ohne Pulsgurt weiter ▶</button><button data-wz="skip">Überspringen</button>'}
 else if(s===3){h='<h2>4 · Gewicht und FTP</h2><p>Das Gewicht braucht die Physik (Tempo am Berg), die FTP die Workouts und Zonen.</p>'+
  '<div class="step"><span>Körpergewicht</span><button id="wzW-m" data-wzs="weight" data-d="-1">−</button><span class="val">'+S.weight+' kg</span><button id="wzW-p" data-wzs="weight" data-d="1">+</button></div>'+
  '<div class="step"><span>FTP</span><button id="wzF-m" data-wzs="ftp" data-d="-5">−</button><span class="val">'+S.ftp+' W ('+(S.ftp/S.weight).toFixed(1)+' W/kg)</span><button id="wzF-p" data-wzs="ftp" data-d="5">+</button></div>'+
  '<div class="row"><button id="wzFtpEst" data-wzs="est">FTP unbekannt → Schätzung 2.5 W/kg</button></div><p class="mut">Später genauer: Fahrt starten → Modus «FTP-Test».</p>';
  nav='<button data-wz="prev">◀ Zurück</button><button class="go" data-wz="next">Weiter ▶</button><button data-wz="skip">Überspringen</button>'}
 else{h='<h2>5 · Probefahrt</h2><p>10 Minuten locker auf der flachen Küstenrunde: Pedale, Anzeige und Tasten ausprobieren. ↑/↓ = Trainer-Schwierigkeit (bzw. Intensität im Workout), Esc/Zurück = Pause.</p>';
  nav='<button data-wz="prev">◀ Zurück</button><button class="go" data-wz="trial">▶ Probefahrt starten</button><button data-wz="skip">Fertig – zum Start</button>'}
 el.innerHTML=h;$('#wzNav').innerHTML=nav;wzNav143()}
/* v0.15.0: Weiter-Knopf im Schritt «Pedale» folgt live dem Verbindungsstatus */
function wzSt143(ks,ant){var on=false,busy='';ks.forEach(function(k){var b=BT[k];if(!b)return;if(b.status==='verbunden')on=true;else if(/verbinde|suche|wartet/.test(b.status||''))busy=b.status});
 try{if(ant&&typeof ANT!=='undefined'&&ANT&&ANT.seen&&ANT.seen[ant]&&/empfängt/.test(ANT.status||''))on=true}catch(e){}return on?{on:true}:busy?{busy:busy}:{}}
function wzNav143(){var n=document.getElementById('wzNext');if(!n||curScreen!=='wizard'||(WZ.step!==1&&WZ.step!==2))return;var hr=WZ.step===2,w=hr?wzSt143(['hrm'],'hr'):wzSt143(['cp','ftms'],'pwr'),nm=hr?'Pulsgurt':'Pedale';
 var t=w.on?'Weiter ▶':w.busy?'⏳ '+nm+': '+String(w.busy).replace(/\s*…\s*$/,'')+' … (ohne weiter ▶)':'Ohne '+nm+' weiter ▶';
 if(n.textContent!==t)n.textContent=t;n.classList.toggle('go',!!w.on);n.dataset.conn=w.on?'on':w.busy?'busy':'off'}
var _upd143=updSensorsUI;updSensorsUI=function(){_upd143.apply(this,arguments);wzNav143()};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b||curScreen!=='wizard')return;var a=b.dataset.wz,k=b.dataset.wzs,id=b.id;
 if(a==='next'){WZ.step=Math.min(WZ.N-1,WZ.step+1);renderWizard();focusFirst($('#wizard'))}else if(a==='prev'){WZ.step=Math.max(0,WZ.step-1);renderWizard();focusFirst($('#wizard'))}
 else if(a==='skip'){save('vt.wiz',{done:Date.now(),step:WZ.step});show('home')}
 else if(a==='trial'){save('vt.wiz',{done:Date.now(),step:4});SEL.route='coast';startRide({mode:'free',route:'coast',trial:true})}
 else if(k){if(k==='est')S.ftp=Math.round(S.weight*2.5/5)*5;else{var it=SETS.filter(function(x){return x.k===k})[0];S[k]=Math.round(clamp(S[k]+(+b.dataset.d),it.min,it.max)*10)/10}saveS();renderWizard();var f=document.getElementById(id);if(f)f.focus()}});
setInterval(function(){if(curScreen==='wizard'&&WZ.step===2){var he=document.getElementById('wzHrLive'),hp=cur('hr'),hc=document.getElementById('wzHr');if(he)he.innerHTML=hp&&hp.src&&hp.src!=='sim'&&hp.v?'Puls: <b>'+Math.round(hp.v)+' bpm</b> ✔':'Noch kein Pulssignal.';if(hc)hc.textContent='❤ '+(BT.hrm?'Pulsgurt: '+BT.hrm.status:'Pulsgurt verbinden');wzNav143()}
 if(curScreen==='wizard'&&WZ.step===1){var e=document.getElementById('wzLive'),p=cur('power'),c=document.getElementById('wzCp');if(e)e.innerHTML=p.src&&p.src!=='sim'?'Leistung: <b>'+Math.round(p.v)+' W</b> ('+p.src+') ✔':'Noch kein Leistungssignal.';if(c)c.textContent='🚲 '+(BT.cp?'Garmin-Pedale: '+BT.cp.status:'Garmin-Pedale verbinden');wzNav143()}},500);
var _show7=show;show=function(id){if(id==='wizard')renderWizard();_show7(id)};
var _goBack7=goBack;goBack=function(){if(curScreen==='wizard'){if(WZ.step>0){WZ.step--;renderWizard();focusFirst($('#wizard'))}else{save('vt.wiz',{done:Date.now(),step:0});show('home')}return}_goBack7()};
function wzMaybeOpen(){if(curScreen==='wizard'||curScreen==='ride')return;if(typeof comNeedsGate==='function'&&comNeedsGate())return;if(typeof comMaybeGate==='function'&&comMaybeGate())return;if(Q.get('wiz')==='1'||(!load('vt.wiz',null)&&!load('vt.rides',[]).length&&!Q.get('sim')&&Q.get('wiz')!=='0'&&curScreen==='home')){WZ.step=0;show('wizard')}}
setTimeout(wzMaybeOpen,50);
var V7API={amax:amax,exportText:exportText,importData:importData,storeUse:storeUse,STORE:STORE,Q2:Q2,BDC:BDC,WZ:WZ,freeSpace:freeSpace,save:function(k,v){return save(k,v)}};


