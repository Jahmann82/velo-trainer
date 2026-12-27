/* ========== v0.16.48: Multi-User Strava OAuth & automatischer .fit-Upload ========== */
var STRAVA={loaded:false,loading:false,configured:false,connected:false,athleteName:null,athleteId:null,autoUpload:true,uploads:{},pending:{},discConfirm:false,discTimer:null,sumRideId:null};
var STRAVA_SVG='<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M15.387 17.944l-2.089-4.116h-3.065L15.387 24l5.15-10.172h-3.066m-7.008-5.599l2.836 5.598h4.172L10.463 0l-7 13.828h4.169"/></svg>';
function stravaReset(){
 STRAVA.loaded=false;STRAVA.loading=false;STRAVA.configured=false;STRAVA.connected=false;
 STRAVA.athleteName=null;STRAVA.athleteId=null;STRAVA.autoUpload=true;STRAVA.uploads={};
 STRAVA.pending={};STRAVA.discConfirm=false;
 if(STRAVA.discTimer){clearTimeout(STRAVA.discTimer);STRAVA.discTimer=null}
}
function stravaLoadStatus(){
 if(!comOn()){stravaReset();stravaRenderCard();stravaRenderRideBars();return Promise.resolve(null)}
 if(STRAVA.loading)return STRAVA._p||Promise.resolve(null);
 STRAVA.loading=true;
 STRAVA._p=Promise.all([
  comApi('/api/strava/status'),
  comApi('/api/strava/uploads').catch(function(){return {uploads:{}}})
 ]).then(function(res){
  var st=res[0]||{},up=(res[1]&&res[1].uploads)||{};
  STRAVA.loaded=true;STRAVA.loading=false;
  STRAVA.configured=!!st.configured;
  STRAVA.connected=!!st.connected;
  STRAVA.athleteName=st.athleteName||null;
  STRAVA.athleteId=st.athleteId||null;
  STRAVA.autoUpload=st.autoUpload!==false;
  STRAVA.uploads=Object.assign({},STRAVA.uploads,up);
  stravaRenderCard();stravaRenderRideBars();
  Object.keys(up).forEach(function(id){if(up[id].status==='processing')stravaPollUpload(id,4)});
  stravaCatchUpLocal();
  stravaFlushQueue();
  return STRAVA;
 },function(e){
  STRAVA.loading=false;
  stravaRenderCard();stravaRenderRideBars();
  toast('Strava-Status: '+((e&&e.message)||'nicht erreichbar'),4000);
  return null;
 });
 return STRAVA._p;
}
function stravaEnsureLoaded(){return STRAVA.loaded?Promise.resolve(STRAVA):stravaLoadStatus()}
function stravaCardHtml(){
 if(!comOn())return '';
 var h='<div class="strava-card"><div class="strava-card-head"><span class="strava-card-title">'+STRAVA_SVG+' Strava</span><span class="strava-brand">Powered by Strava</span></div>';
 if(!STRAVA.loaded){
  h+='<p class="mut" style="margin:.2rem 0">Strava-Status wird geladen …</p>';
 }else if(!STRAVA.configured){
  h+='<p class="mut" style="margin:.2rem 0">Automatischer Strava-Upload braucht Server-Schlüssel (<code>STRAVA_CLIENT_ID</code> &amp; <code>STRAVA_CLIENT_SECRET</code> in <code>.env</code>). Bis dahin: FIT exportieren und auf strava.com hochladen bzw. per Teilen an die Strava-App.</p>';
 }else if(!STRAVA.connected){
  h+='<p class="mut" style="margin:.2rem 0 .65rem">Einmal mit Strava verbinden – danach können Fahrten automatisch als <code>.fit</code> ins eigene Konto.</p>';
  h+='<div class="row" style="margin:0"><button id="stravaConnectBtn" class="strava-btn">'+STRAVA_SVG+' Mit Strava verbinden</button></div>';
 }else{
  h+='<p style="margin:.2rem 0 .45rem">✓ Verbunden als <b>'+escHtml(STRAVA.athleteName||'Strava-Athlet')+'</b></p>';
  h+='<label class="strava-toggle"><input type="checkbox" id="stravaAutoToggle"'+(STRAVA.autoUpload?' checked':'')+'> Fahrten automatisch zu Strava hochladen</label>';
  h+='<div class="row" style="margin:.55rem 0 0"><button id="stravaDisconnectBtn">'+(STRAVA.discConfirm?'Wirklich trennen?':'Trennen')+'</button></div>';
 }
 return h+'</div>';
}
function stravaRenderCard(){
 var el=$('#stravaCard');
 if(!el)return;
 el.innerHTML=stravaCardHtml();
}
function stravaRideBarHtml(r){
 if(!r||!r.id||!comOn()||!STRAVA.connected)return '';
 if(!load('vt.ride.'+r.id,null))return '';
 var st=STRAVA.uploads[r.id]||null;
 if(STRAVA.pending[r.id]||(st&&(st.status==='uploading'||st.status==='processing'))){
  return '<span class="strava-chip">'+STRAVA_SVG+' Strava: Wird hochgeladen …</span>';
 }
 if(st&&(st.status==='ready'||st.status==='duplicate')&&st.activityId){
  var actUrl='https://www.strava.com/activities/'+encodeURIComponent(String(st.activityId));
  return '<span class="strava-chip ok">✓ Auf Strava</span><a class="strava-link" href="'+escHtml(actUrl)+'" target="_blank" rel="noopener noreferrer">Auf Strava öffnen ↗</a>';
 }
 var h='';
 if(st&&st.status==='error'){
  h+='<span class="strava-chip err">Strava: '+escHtml(st.error||'Upload fehlgeschlagen')+'</span>';
 }
 h+='<button type="button" class="strava-btn" data-strava-upload="'+escHtml(r.id)+'">'+STRAVA_SVG+' Zu Strava hochladen</button>';
 return h;
}
function stravaRenderRideBars(){
 var sumEl=$('#sumStrava');
 if(sumEl){
  var sr=STRAVA.sumRideId?load('vt.rides',[]).filter(function(x){return x.id===STRAVA.sumRideId})[0]:window.lastRide;
  sumEl.innerHTML=stravaRideBarHtml(sr);
 }
 var detEl=$('#detStrava');
 if(detEl&&typeof DET!=='undefined'&&DET.id){
  var dr=load('vt.rides',[]).filter(function(x){return x.id===DET.id})[0];
  detEl.innerHTML=stravaRideBarHtml(dr);
 }
}
function stravaBytesToBase64(bytes){
 var s='';for(var i=0;i<bytes.length;i++)s+=String.fromCharCode(bytes[i]);return btoa(s);
}
/* Warteschlange für automatische Uploads: war man am Fahrtende offline, wird beim nächsten Start bzw. sobald das Netz da ist nachgeholt */
function stravaQueue(){var q=load('vt.stravaq',[]);return Array.isArray(q)?q:[]}
function stravaEnqueue(id){var q=stravaQueue();if(q.indexOf(id)<0)q.push(id);save('vt.stravaq',q.slice(-40))}
function stravaDequeue(id){var q=stravaQueue();if(q.indexOf(id)>=0)save('vt.stravaq',q.filter(function(x){return x!==id}))}
/* Catch-up nur ab 27.12.2026 21:50 Europe/Zurich – manuell hochgeladene heutige Fahrt nicht nachholen.
   Direkter Upload nach endRide (stravaMaybeAutoAfterRide) ist davon unabhängig. */
var STRAVA_CATCHUP_MIN_START=1798404600000;
function stravaRideStartMs(r){
 if(!r)return 0;
 if(typeof r.start==='number'&&isFinite(r.start)&&r.start>0)return r.start;
 var t=Date.parse(r.date||'');
 return isFinite(t)?t:0;
}
/* Samples + Dauer – ohne Catch-up-Datum (für Login-Hinweis) */
function stravaRideHasFit(r){
 if(!r||!r.id)return false;
 if(!((r.t>=60)||(r.t>=30&&r.dist>=100)))return false;
 var d=load('vt.ride.'+r.id,null);
 return !!(d&&(d.s||Array.isArray(d)));
}
function stravaRideEligible(r){
 if(!stravaRideHasFit(r))return false;
 return stravaRideStartMs(r)>=STRAVA_CATCHUP_MIN_START;
}
function stravaAlreadyUploaded(id){
 var st=STRAVA.uploads[id];
 return !!(st&&(st.status==='ready'||st.status==='duplicate')&&st.activityId);
}
/* Upload läuft gerade oder Strava verarbeitet noch – nicht erneut POSTEN */
function stravaUploadInFlight(id){
 if(STRAVA.pending[id])return true;
 var st=STRAVA.uploads[id];
 return !!(st&&(st.status==='uploading'||st.status==='processing'));
}
/* Lokale Fahrten ab Catch-up-Datum mit Samples, die noch nie ready/duplicate sind */
function stravaCatchUpLocal(){
 if(!comOn())return 0;
 var n=0;
 load('vt.rides',[]).forEach(function(r){
  if(!stravaRideEligible(r)||stravaAlreadyUploaded(r.id)||stravaUploadInFlight(r.id))return;
  stravaEnqueue(r.id);n++;
 });
 return n;
}
function stravaCatchUpAndFlush(){
 if(!comOn()){
  var pending=load('vt.rides',[]).some(stravaRideHasFit);
  if(pending&&!STRAVA.noComHint){STRAVA.noComHint=1;toast('Strava Auto-Upload: Community auf diesem Gerät anmelden',4500)}
  return Promise.resolve(null);
 }
 return stravaEnsureLoaded().then(function(){
  if(!STRAVA.loaded)return null;
  stravaCatchUpLocal();
  if(!STRAVA.connected){
   if(STRAVA.configured&&stravaQueue().length)toast('Strava: Konto unter Community verbinden für Auto-Upload',4500);
   return null;
  }
  if(!STRAVA.autoUpload)return null;
  if(stravaQueue().length)stravaFlushQueue();
  return STRAVA;
 });
}
function stravaFlushQueue(){
 if(STRAVA.flushing||!comOn()||!STRAVA.loaded)return;
 /* Warteschlange nie wegen disconnected/auto=aus löschen – sonst gehen Auto-Uploads verloren */
 if(!STRAVA.connected)return;
 if(!STRAVA.autoUpload)return;
 STRAVA.flushing=true;
 stravaQueue().reduce(function(p,id){return p.then(function(stop){
  if(stop)return true;
  return uploadRideToStrava(id,true).then(function(j){
   var u=STRAVA.uploads[id];
   /* Nur erfolgreiche Uploads aus der Queue nehmen. Auth-/Netz-/FIT-Fehler bleiben für Retry. */
   if(j&&(j.status==='ready'||j.status==='duplicate'||j.status==='processing'))stravaDequeue(id);
   if(u&&u.keepQueue)return !!u.stopFlush;
   return false;
  });
 })},Promise.resolve(false)).then(function(){STRAVA.flushing=false},function(){STRAVA.flushing=false});
}
addEventListener('online',function(){if(!comOn())return;if(STRAVA.loaded)stravaFlushQueue();else stravaLoadStatus()});
document.addEventListener('visibilitychange',function(){if(document.hidden)stravaKickOnHide()});
addEventListener('pagehide',stravaKickOnHide);
function stravaPollUpload(rideId,tries){
 if(!tries||tries<=0||!comOn())return;
 setTimeout(function(){
  comApi('/api/strava/upload?clientId='+encodeURIComponent(rideId)).then(function(j){
   if(j&&j.status&&j.status!=='none'){
    STRAVA.uploads[rideId]=j;
    stravaRenderRideBars();
    if(j.status==='processing')stravaPollUpload(rideId,tries-1);
   }
  },function(){});
 },Math.max(2500,(9-tries)*2000));
}
function stravaResolveRide(rideOrId){
 var id=typeof rideOrId==='string'?rideOrId:(rideOrId&&rideOrId.id);
 var r=typeof rideOrId==='object'&&rideOrId&&rideOrId.id?rideOrId:null;
 if(!r)r=load('vt.rides',[]).filter(function(x){return x.id===id})[0];
 if(!r&&window.lastRide&&window.lastRide.id===id)r=window.lastRide;
 return r||null;
}
function stravaFitBytesFor(r){
 if(!r||!r.id)return null;
 var bytes=typeof buildFitBytes==='function'?buildFitBytes(r):null;
 if(bytes)return bytes;
 /* Fallback: Samples direkt aus lastRide-Speicherpfad nochmals lesen */
 var d=load('vt.ride.'+r.id,null);
 if(d&&d.s&&typeof buildFIT==='function')try{return buildFIT(r,d.s)}catch(e){return null}
 return null;
}
function uploadRideToStrava(rideOrId,isAuto,fitAttempt){
 var id=typeof rideOrId==='string'?rideOrId:(rideOrId&&rideOrId.id);
 var r=stravaResolveRide(rideOrId);
 if(!comOn())return Promise.resolve(null);
 if(!r||!r.id){
  if(isAuto)return Promise.resolve(null);
  toast('Fahrt nicht gefunden');return Promise.resolve(null);
 }
 if(!STRAVA.connected){
  if(!isAuto)toast('Nicht mit Strava verbunden – unter Community verbinden',4000);
  return Promise.resolve(null);
 }
 if(STRAVA.pending[r.id])return Promise.resolve(null);
 var ex=STRAVA.uploads[r.id];
 if(ex&&(ex.status==='ready'||ex.status==='duplicate')&&ex.activityId){stravaDequeue(r.id);return Promise.resolve(ex)}
 /* processing/uploading: kein zweiter POST – Status weiter pollen, Queue freihalten */
 if(ex&&(ex.status==='uploading'||ex.status==='processing')){
  stravaDequeue(r.id);
  if(ex.status==='processing')stravaPollUpload(r.id,8);
  return Promise.resolve(ex);
 }
 var attempt=(fitAttempt|0)||0;
 var bytes=stravaFitBytesFor(r);
 if(!bytes){
  /* Samples evtl. noch nicht lesbar – mehrmals nachholen, Queue behalten */
  if(isAuto&&attempt<5){
   return new Promise(function(res){setTimeout(function(){res(uploadRideToStrava(id,true,attempt+1))},400+attempt*300)});
  }
  if(!isAuto)toast('Keine FIT-Daten für diese Fahrt');
  STRAVA.uploads[r.id]={status:'error',error:'Keine FIT-Daten',retry:true,keepQueue:true};
  stravaRenderRideBars();
  return Promise.resolve(null);
 }
 STRAVA.pending[r.id]=true;
 STRAVA.uploads[r.id]={status:'uploading'};
 stravaRenderRideBars();
 var title='IndoorWatt · '+(r.route||'Indoor')+(r.ftpTest?' · FTP-Test':(r.wo?' · '+r.wo:''));
 var desc='IndoorWatt '+(r.avgP?'· Ø '+r.avgP+' W':'')+(r.tss?' · '+r.tss+' TSS':'');
 return comApi('/api/strava/upload',{
  method:'POST',timeout:60000,
  body:{clientId:r.id,fitBase64:stravaBytesToBase64(bytes),name:title.slice(0,120),description:desc.trim(),trainer:true}
 }).then(function(j){
  delete STRAVA.pending[r.id];
  STRAVA.uploads[r.id]=j||{status:'ready'};
  stravaRenderRideBars();
  if(j&&(j.status==='ready'||j.status==='duplicate')){
   toast(j.status==='duplicate'?'Fahrt war bereits auf Strava':'✓ Fahrt auf Strava hochgeladen',3000);
  }else if(j&&j.status==='processing'){
   toast('Strava verarbeitet die Fahrt …',2500);
   stravaPollUpload(r.id,8);
  }
  return j;
 },function(e){
  delete STRAVA.pending[r.id];
  var msg=(e&&e.message)||'Upload fehlgeschlagen';
  var needReauth=!!(e&&(e.status===401||/neu verbinden|abgelaufen/i.test(msg)));
  var transient=!!(e&&(e.net||e.status===429||e.status>=500));
  /* Auth-Fehler: Queue behalten, Flush stoppen bis neu verbunden */
  STRAVA.uploads[r.id]={status:'error',error:msg,retry:transient||needReauth,keepQueue:true,stopFlush:needReauth};
  if(needReauth)STRAVA.connected=false;
  stravaRenderRideBars();
  toast('Strava: '+msg+(needReauth?' – unter Community neu verbinden':''),4500);
  return null;
 });
}
/* Rückkehr von Strava: erst dieses angemeldete Gerät schliesst die Verbindung ab */
function stravaConfirm(code){
 show('community');
 if(!code||!comOn()){toast('Strava: Bitte auf dem Gerät verbinden, auf dem du angemeldet bist',5000);return}
 comApi('/api/strava/confirm',{body:{code:code}}).then(function(j){toast('✓ Mit Strava verbunden'+(j.athleteName?' als '+j.athleteName:''),3500)},function(e){toast('Strava: '+e.message,5000)})
 .then(function(){return STRAVA._p}).then(function(){STRAVA.loaded=false;return stravaLoadStatus()});
}
function stravaHandleUrl(){
 var st=Q.get('strava');
 if(!st)return;
 try{
  var u=new URL(location.href);
  u.searchParams.delete('strava');u.searchParams.delete('sc');
  history.replaceState(null,'',u.pathname+(u.search||'')+(u.hash||'#community'));
 }catch(e){}
 if(st==='confirm'){stravaConfirm(Q.get('sc'));return}
 if(st==='connected')toast('✓ Mit Strava verbunden',3500);
 else if(st==='cancelled')toast('Strava-Verbindung abgebrochen',3000);
 else toast('Strava-Verbindung fehlgeschlagen – bitte nochmals versuchen',4000);
 show('community');
 stravaLoadStatus();
}
var _comRender1648=comRender;
comRender=function(){
 _comRender1648.apply(this,arguments);
 stravaRenderCard();
 if(comOn()&&!STRAVA.loaded&&!STRAVA.loading)stravaLoadStatus();
};
var _comLogout1648=comLogout;
comLogout=function(){
 stravaReset();save('vt.stravaq',[]);
 return _comLogout1648.apply(this,arguments);
};
var _renderSummary1648=renderSummary;
renderSummary=function(r,pw){
 STRAVA.sumRideId=r&&r.id||null;
 var res=_renderSummary1648.apply(this,arguments);
 stravaRenderRideBars();
 stravaCatchUpAndFlush().then(function(){stravaRenderRideBars()});
 return res;
};
var _renderDetail1648=renderDetail;
renderDetail=function(){
 var res=_renderDetail1648.apply(this,arguments);
 var det=$('#detail');
 if(det&&!$('#detStrava')){
  var row=det.querySelector('.row');
  if(row)row.insertAdjacentHTML('afterend','<div id="detStrava" class="strava-bar" aria-live="polite"></div>');
 }
 stravaRenderRideBars();
 stravaCatchUpAndFlush();
 return res;
};
function stravaMaybeAutoAfterRide(lr){
 if(!lr||!lr.id)return;
 if(!((lr.t>=60)||(lr.t>=30&&lr.dist>=100)))return;
 if(!comOn()){
  toast('Strava Auto-Upload: bitte in Community anmelden',4500);
  return;
 }
 /* Markiert für direkten Upload in dieser Sitzung (pagehide darf dann flushen) */
 STRAVA.directId=lr.id;
 stravaEnqueue(lr.id);
 /* Status neu laden: connected/autoUpload nicht aus altem Cache vom App-Start */
 STRAVA.loaded=false;
 /* Sofort anstossen und nach kurzer Pause nochmals – Samples sind dann sicher lesbar */
 stravaCatchUpAndFlush().then(function(){
  if(STRAVA.connected&&STRAVA.autoUpload)toast('Strava: Upload startet …',2200);
  else if(STRAVA.loaded&&!STRAVA.autoUpload)toast('Strava Auto-Upload ist aus – unter Community einschalten',3500);
 });
 setTimeout(function(){stravaCatchUpAndFlush()},500);
}
function stravaKickOnHide(){
 if(!comOn())return;
 try{
  var lr=window.lastRide;
  /* Nur einreihen wenn Catch-up-Grenze ok ODER gerade per endRide für Direkt-Upload markiert */
  if(lr&&lr.id&&(stravaRideEligible(lr)||STRAVA.directId===lr.id))stravaEnqueue(lr.id);
 }catch(e){}
 stravaCatchUpAndFlush();
}
var _endRide1648=endRide;
endRide=function(keep){
 var wasDemo=!!(R&&R.cfg&&R.cfg.demo);
 var saved=null;
 try{
  var res=_endRide1648.apply(this,arguments);
  saved=window.lastRide;
  return res;
 }finally{
  /* Auch wenn Summary wirft: gespeicherte Fahrt trotzdem zu Strava */
  if(keep&&!wasDemo){
   var lr=saved||window.lastRide;
   if(lr&&lr.id)stravaMaybeAutoAfterRide(lr);
  }
 }
};
var _renderHistory1648=typeof renderHistory==='function'?renderHistory:null;
if(_renderHistory1648){
 renderHistory=function(){
  var res=_renderHistory1648.apply(this,arguments);
  stravaCatchUpAndFlush();
  return res;
 };
}
document.addEventListener('click',function(e){
 var b=e.target&&e.target.closest&&e.target.closest('button');
 if(!b)return;
 if(b.id==='stravaConnectBtn'){
  b.disabled=true;
  comApi('/api/strava/connect',{method:'POST'}).then(function(j){
   if(j&&j.url)location.href=j.url;
   else{b.disabled=false;toast('Strava-Link fehlt',3500)}
  },function(err){b.disabled=false;toast((err&&err.message)||'Strava-Verbindung fehlgeschlagen',4000)});
  return;
 }
 if(b.id==='stravaDisconnectBtn'){
  if(!STRAVA.discConfirm){
   STRAVA.discConfirm=true;
   stravaRenderCard();
   if(STRAVA.discTimer)clearTimeout(STRAVA.discTimer);
   STRAVA.discTimer=setTimeout(function(){STRAVA.discConfirm=false;stravaRenderCard()},6000);
   return;
  }
  STRAVA.discConfirm=false;
  if(STRAVA.discTimer){clearTimeout(STRAVA.discTimer);STRAVA.discTimer=null}
  comApi('/api/strava/disconnect',{method:'POST'}).then(function(j){
   STRAVA.connected=false;STRAVA.athleteName=null;STRAVA.athleteId=null;
   if(j&&j.revoked===false)toast('Hier getrennt. Bitte den Zugriff auch unter strava.com/settings/apps entfernen',6000);else toast('Strava-Verbindung getrennt',2500);
   stravaRenderCard();stravaRenderRideBars();
  },function(err){toast((err&&err.message)||'Trennen fehlgeschlagen',4000)});
  return;
 }
 if(b.dataset&&b.dataset.stravaUpload){
  uploadRideToStrava(b.dataset.stravaUpload,false);
  return;
 }
});
document.addEventListener('change',function(e){
 var t=e.target;
 if(!t||t.id!=='stravaAutoToggle')return;
 var want=!!t.checked;
 t.disabled=true;
 comApi('/api/strava/settings',{method:'POST',body:{autoUpload:want}}).then(function(j){
  STRAVA.autoUpload=j&&typeof j.autoUpload==='boolean'?j.autoUpload:want;
  t.disabled=false;
  toast(STRAVA.autoUpload?'Auto-Upload zu Strava aktiviert':'Auto-Upload zu Strava pausiert',2200);
 },function(err){
  t.checked=STRAVA.autoUpload;t.disabled=false;
  toast((err&&err.message)||'Einstellung konnte nicht gespeichert werden',4000);
 });
});
if(window.VT)window.VT.strava={state:STRAVA,load:stravaLoadStatus,upload:uploadRideToStrava,render:function(){stravaRenderCard();stravaRenderRideBars()}};
stravaHandleUrl();
if(comOn()&&!STRAVA.loaded&&!STRAVA.loading)stravaLoadStatus();
else if(!comOn()&&load('vt.rides',[]).some(stravaRideHasFit)&&!STRAVA.noComHint){
 /* Hinweis auch für Fahrten vor Catch-up-Grenze – sonst bleibt fehlende Anmeldung unsichtbar */
 STRAVA.noComHint=1;
 toast('Strava Auto-Upload: Community auf diesem Gerät anmelden',4500);
}
