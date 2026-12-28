/* ========== Server-Sync (Variante B) – kein Migrate, Server = Hauptablage ==========
 * Nutzertrennung: Beim Wechsel der Community-Nutzer-ID wird der lokale Zwischenspeicher
 * (Fahrten, Sekundendaten, Einstellungen, Queue) unter «u<userId>.*» abgelegt und der
 * Stand des neuen Nutzers wiederhergestellt. Die App liest weiter die unprefixed Keys.
 * Grenze: Ohne Anmeldung gelten die unprefixed Keys für dieses Gerät. IndexedDB der
 * laufenden Fahrt, vt.antkey, vt.devs, vt.stravaq und vt.com bleiben gerätebezogen
 * und werden nicht nach Nutzer getrennt.
 */
var SYNCQ_KEY='vt.syncq',SYNCMETA_KEY='vt.syncmeta',SYNCUID_KEY='vt.syncUid';
var SYNC_STORE_EXACT=['vt.settings','vt.sel','vt_last_cfg_v1','vt_custom_wo_v1','vt.wos','vt.wofav','vt.gpx','vt.plan','vt.ach','vt.ftpHist','vt.ftpDecl'];
var SYNC_SKIP_LS={'vt.com':1,'vt.antkey':1,'vt.devs':1,'vt.stravaq':1,'vt.syncq':1,'vt.syncmeta':1,'vt.syncUid':1};
var SYNC={flushing:false,pulling:false,muteTouch:false,needFlush:false,_flushP:null,sumRideId:null,sumErr:null};

function syncUid(){var u=(comCfg().user||{}).id;return u>0?u:0}
function syncPk(k){var id=syncUid();return id?'u'+id+'.'+k:k}
function syncIsStoreKey(k){if(!k||SYNC_SKIP_LS[k])return false;if(SYNC_STORE_EXACT.indexOf(k)>=0)return true;return k.indexOf('vt.best.')===0||k.indexOf('vt.lb.')===0||k.indexOf('vt.ghost.')===0}
function syncQ(){var q=load(SYNCQ_KEY,{rides:{},dels:[]});if(!q||typeof q!=='object')q={rides:{},dels:[]};if(!q.rides||typeof q.rides!=='object')q.rides={};if(!Array.isArray(q.dels))q.dels=[];return q}
function syncSaveQ(q){save(SYNCQ_KEY,q)}
function syncMeta(){return load(SYNCMETA_KEY,{store:{}})}
function syncSaveMeta(m){save(SYNCMETA_KEY,m)}
function syncTouchStore(k){if(SYNC.muteTouch||!syncIsStoreKey(k))return;var m=syncMeta();m.store=m.store||{};m.store[k]=Date.now();syncSaveMeta(m)}
function syncActiveKeys(){var keys=[],i,k;for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(!k||/^u\d+\./.test(k))continue;if(k==='vt.rides'||k==='vt.stats'||k===SYNCQ_KEY||k===SYNCMETA_KEY||k.indexOf('vt.ride.')===0||syncIsStoreKey(k))keys.push(k)}return keys}
function syncStashUser(uid){if(!uid)return;syncActiveKeys().forEach(function(k){try{localStorage.setItem('u'+uid+'.'+k,localStorage.getItem(k))}catch(e){}})}
function syncClearActive(){syncActiveKeys().forEach(function(k){localStorage.removeItem(k)})}
function syncRestoreUser(uid){if(!uid)return;var pref='u'+uid+'.',i,k,raw;for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(!k||k.indexOf(pref)!==0)continue;raw=localStorage.getItem(k);try{localStorage.setItem(k.slice(pref.length),raw)}catch(e){}}}
function syncHasUserStash(uid){if(!uid)return false;var pref='u'+uid+'.',i,k;for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(k&&k.indexOf(pref)===0)return true}return false}
/* Nach Logout/URL-Wechsel: stashierte Fahrten unter u<id>.* mit unprefixed zusammenführen */
function syncAdoptUserStash(uid){
 if(!uid||!syncHasUserStash(uid))return;
 var pref='u'+uid+'.',stashRides=null;
 try{stashRides=JSON.parse(localStorage.getItem(pref+'vt.rides')||'null')}catch(e){}
 var local=load('vt.rides',[]);if(!Array.isArray(local))local=[];
 if(Array.isArray(stashRides)&&stashRides.length){
  var byId={},order=[];
  stashRides.forEach(function(r){if(r&&r.id){byId[r.id]=r;order.push(r.id)}});
  local.forEach(function(r){if(r&&r.id){byId[r.id]=r;if(order.indexOf(r.id)<0)order.unshift(r.id)}});
  var out=order.map(function(id){return byId[id]}).filter(Boolean);
  out.sort(function(a,b){return (a.date||'')<(b.date||'')?1:-1});
  save('vt.rides',out.slice(0,500));
 }
 var keys=[],i,k;
 for(i=0;i<localStorage.length;i++){k=localStorage.key(i);if(k&&k.indexOf(pref)===0)keys.push(k)}
 keys.forEach(function(full){
  var bare=full.slice(pref.length);
  if(bare==='vt.rides'||bare===SYNCQ_KEY||bare===SYNCMETA_KEY||bare===SYNCUID_KEY)return;
  if(bare.indexOf('vt.ride.')===0){if(localStorage.getItem(bare)==null){try{localStorage.setItem(bare,localStorage.getItem(full))}catch(e){}}return}
  if(syncIsStoreKey(bare)&&localStorage.getItem(bare)==null){try{localStorage.setItem(bare,localStorage.getItem(full))}catch(e){}}
 });
 try{
  var sq=JSON.parse(localStorage.getItem(pref+SYNCQ_KEY)||'null');
  if(sq&&typeof sq==='object'){
   var q=syncQ();
   if(sq.rides&&typeof sq.rides==='object')Object.keys(sq.rides).forEach(function(id){if(!q.rides[id])q.rides[id]=sq.rides[id]});
   (Array.isArray(sq.dels)?sq.dels:[]).forEach(function(id){if(id&&q.dels.indexOf(id)<0)q.dels.push(id)});
   syncSaveQ(q);
  }
 }catch(e){}
 /* Stash verbrauchen, damit kein Doppel-Merge */
 keys.forEach(function(full){try{localStorage.removeItem(full)}catch(e){}});
}
function syncEnsureUserScope(){
 var uid=syncUid();if(!uid)return;
 var prev=+load(SYNCUID_KEY,0)||0;
 if(prev===uid)return;
 if(prev){syncStashUser(prev);syncClearActive();syncRestoreUser(uid)}
 else if(syncHasUserStash(uid))syncAdoptUserStash(uid);
 save(SYNCUID_KEY,uid);
}
function syncOnLogout(){var uid=+load(SYNCUID_KEY,0)||syncUid();if(uid){syncStashUser(uid);syncClearActive()}save(SYNCUID_KEY,0)}
function syncEnqueueRide(id){if(!id)return;var q=syncQ();q.rides[id]=Date.now();syncSaveQ(q)}
function syncEnqueueDel(id){if(!id)return;var q=syncQ();delete q.rides[id];if(q.dels.indexOf(id)<0)q.dels.push(id);syncSaveQ(q)}
function syncEnqueueDelMany(ids){var q=syncQ();(ids||[]).forEach(function(id){if(!id)return;delete q.rides[id];if(q.dels.indexOf(id)<0)q.dels.push(id)});syncSaveQ(q)}
function syncPendingN(){var q=syncQ();return Object.keys(q.rides).length+q.dels.length}

function syncRideSummary(r){return r&&typeof r==='object'?r:null}
function syncRideSamples(id){var d=load('vt.ride.'+id,null);if(!d)return null;if(d.s&&Array.isArray(d.s))return{s:d.s,gaps:d.gaps};if(Array.isArray(d))return{s:d};return null}
function syncRideBody(r){var p=comRidePayload(r);p.summary=syncRideSummary(r);var sm=syncRideSamples(r.id);if(sm)p.samples=sm;return p}

function syncServerRideToLocal(sr){
 var r=sr.summary&&typeof sr.summary==='object'?Object.assign({},sr.summary):{id:sr.id,date:sr.date,route:sr.route,mode:sr.mode,t:sr.t,dist:sr.dist,elev:sr.elev,avgP:sr.avgP,np:sr.np,tss:sr.tss,avgHr:sr.avgHr};
 if(!r.id)r.id=sr.id;
 if(typeof r.date==='number')r.date=new Date(r.date).toISOString();
 else if(!r.date&&sr.date)r.date=typeof sr.date==='number'?new Date(sr.date).toISOString():sr.date;
 return r;
}
function syncMergeRides(list){
 var local=load('vt.rides',[]);if(!Array.isArray(local))local=[];var byId={},order=[],waits=[];
 local.forEach(function(r){if(r&&r.id){byId[r.id]=r;order.push(r.id)}});
 (list||[]).forEach(function(sr){
  if(!sr||!sr.id)return;
  if(sr.deletedAt){if(byId[sr.id]){delete byId[sr.id];order=order.filter(function(x){return x!==sr.id})}if(window.lastRide&&window.lastRide.id===sr.id)delete window.lastRide._syncAt;localStorage.removeItem('vt.ride.'+sr.id);return}
  var nu=syncServerRideToLocal(sr),old=byId[sr.id];
  if(!old||(sr.updatedAt||0)>=(old._syncAt||0)){nu._syncAt=sr.updatedAt||Date.now();byId[sr.id]=nu;if(order.indexOf(sr.id)<0)order.unshift(sr.id)}
  if(sr.hasSamples)waits.push(syncFetchSamplesIfNeeded(sr.id));
 });
 var out=order.map(function(id){return byId[id]}).filter(Boolean);
 out.sort(function(a,b){return (a.date||'')<(b.date||'')?1:-1});
 save('vt.rides',out.slice(0,500));
 syncAlignLastRide();
 try{localStorage.removeItem('vt.stats')}catch(e){}
 return Promise.all(waits);
}
function syncFetchSamplesIfNeeded(id){
 if(!comOn()||!id)return Promise.resolve();
 var loc=load('vt.ride.'+id,null);if(loc&&loc.s&&loc.s.length)return Promise.resolve();
 return comApi('/api/me/rides/'+encodeURIComponent(id),{timeout:60000}).then(function(j){
  var sm=j&&(j.samples||(j.ride&&j.ride.samples));
  if(sm)save('vt.ride.'+id,sm);
 },function(){});
}
function syncApplyStore(items){
 if(!items||typeof items!=='object')return;
 Object.keys(items).forEach(function(k){
  if(!syncIsStoreKey(k))return;
  var ent=items[k],ts=ent&&ent.updatedAt||0,v=ent&&ent.v;
  var m=syncMeta(),locTs=(m.store||{})[k]||0;
  if(ts<locTs)return;
  try{
   var parsed=typeof v==='string'?JSON.parse(v):v;
   SYNC.muteTouch=true;save(k,parsed);SYNC.muteTouch=false;
   m.store=m.store||{};m.store[k]=ts;syncSaveMeta(m);
  }catch(e){SYNC.muteTouch=false}
 });
 try{var ns=load('vt.settings',null);if(ns&&typeof ns==='object'){Object.assign(S,ns);S.hrBounds=typeof normHrBounds==='function'?normHrBounds(S.hrBounds):null;if(!S.hrBounds)delete S.hrBounds;S.powBounds=typeof normPowBounds==='function'?normPowBounds(S.powBounds):null;if(!S.powBounds)delete S.powBounds}}catch(e){}
 try{var nsel=load('vt.sel',null);if(nsel&&typeof nsel==='object')Object.assign(SEL,nsel)}catch(e){}
}
function syncCollectStorePush(){
 var m=syncMeta(),items={},now=Date.now();
 for(var i=0;i<localStorage.length;i++){
  var k=localStorage.key(i);if(!syncIsStoreKey(k)||k.indexOf('u')===0&&/^u\d+\./.test(k))continue;
  var raw=localStorage.getItem(k);if(raw==null)continue;
  var ts=(m.store&&m.store[k])||now;
  items[k]={v:raw,updatedAt:ts};
 }
 return items;
}

function syncPullMerge(){
 if(!comOn()||SYNC.pulling)return Promise.resolve(null);
 SYNC.pulling=true;
 return comApi('/api/me/sync',{timeout:60000}).then(function(j){
  var merged=j&&Array.isArray(j.rides)?syncMergeRides(j.rides):Promise.resolve();
  return Promise.resolve(merged).then(function(){
   if(j&&j.store)syncApplyStore(j.store);
   var c=comCfg();c.lastSync=Date.now();c.err='';comSave(c);return j;
  });
 }).then(function(j){return j;},function(j){throw j}).then(function(j){
  return j;
 },function(e){
  var c=comCfg();c.err=e.message;comSave(c);if(e.status===401){delete c.token;comSave(c)}throw e;
 }).finally(function(){SYNC.pulling=false;syncRenderRideBar()});
}
function syncStoredRide(id){
 var h=load('vt.rides',[]);if(!Array.isArray(h))return null;
 for(var i=0;i<h.length;i++)if(h[i]&&h[i].id===id)return h[i];
 return null;
}
/* vt.rides ist massgebend für den bestätigten Speicherstand */
function syncAlignLastRide(){
 var lr=window.lastRide;if(!lr||!lr.id)return;
 var stored=syncStoredRide(lr.id);
 if(stored&&stored._syncAt){
  lr._syncAt=stored._syncAt;
  if(SYNC.sumRideId===lr.id)SYNC.sumErr=null;
 }else if(stored)delete lr._syncAt;
}
function syncMarkUploaded(ids){
 if(!ids||!ids.length)return;
 var now=Date.now(),h=load('vt.rides',[]),ch=false,i;
 for(i=0;i<h.length;i++){if(h[i]&&ids.indexOf(h[i].id)>=0){h[i]._syncAt=now;ch=true}}
 if(ch)save('vt.rides',h);
 if(window.lastRide&&ids.indexOf(window.lastRide.id)>=0)window.lastRide._syncAt=now;
 if(SYNC.sumRideId&&ids.indexOf(SYNC.sumRideId)>=0)SYNC.sumErr=null;
}
function syncFlushUploads(){
 if(!comOn())return Promise.resolve(null);
 var q=syncQ(),ids=Object.keys(q.rides);
 if(!ids.length&&!q.dels.length){
  var items0=syncCollectStorePush();
  if(!Object.keys(items0).length)return Promise.resolve({ok:true});
  return comApi('/api/me/store',{body:{items:items0}}).catch(function(e){var c=comCfg();c.err=e.message;comSave(c);throw e});
 }
 var rides=ids.map(function(id){var r=load('vt.rides',[]).filter(function(x){return x.id===id})[0];return r||null}).filter(Boolean).map(syncRideBody);
 var chain=Promise.resolve();
 if(rides.length){
  var batch=rides.slice(0,50);
  chain=chain.then(function(){return comApi('/api/me/rides',{body:{rides:batch},timeout:120000}).then(function(){
   q=syncQ();var done=batch.map(function(r){return r.id});batch.forEach(function(r){delete q.rides[r.id]});syncSaveQ(q);syncMarkUploaded(done);
   return comApi('/api/rides',{body:{rides:batch.map(comRidePayload)}}).catch(function(){return null});
  })});
 }
 if(q.dels.length){
  var dels=q.dels.slice(0,100);
  chain=chain.then(function(){return comApi('/api/me/rides/delete',{body:{ids:dels}}).then(function(){
   q=syncQ();q.dels=q.dels.filter(function(id){return dels.indexOf(id)<0});syncSaveQ(q);
  })});
 }
 return chain.then(function(){
  var items=syncCollectStorePush();
  if(Object.keys(items).length)return comApi('/api/me/store',{body:{items:items}}).catch(function(){return null});
 }).catch(function(e){var c=comCfg();c.err=e.message;comSave(c);throw e});
}
function syncFlushQueue(){
 if(!comOn())return Promise.resolve(null);
 /* Läuft schon ein Flush: neue Queue-Einträge danach nachziehen, nicht still verwerfen */
 if(SYNC.flushing){SYNC.needFlush=true;return SYNC._flushP||Promise.resolve(null)}
 SYNC.flushing=true;
 SYNC._flushP=syncFlushUploads().finally(function(){
  SYNC.flushing=false;
  if(SYNC.needFlush){SYNC.needFlush=false;syncFlushQueue()}
  syncRenderRideBar();
 });
 syncRenderRideBar();
 return SYNC._flushP;
}
function syncEnqueueLocalRides(serverRides){
 var onSrv={};(serverRides||[]).forEach(function(sr){if(sr&&sr.id)onSrv[sr.id]=1});
 load('vt.rides',[]).forEach(function(r){if(r&&r.id&&!onSrv[r.id]&&r.t>=30&&r.dist>=100)syncEnqueueRide(r.id)});
}
function syncFull(manual){
 if(!comOn()){if(manual)toast('Nicht angemeldet');return Promise.resolve(null)}
 syncEnsureUserScope();
 return syncFlushQueue().then(function(){return syncPullMerge()}).then(function(j){
  syncEnqueueLocalRides(j&&j.rides);
  return syncFlushQueue();
 }).then(function(){
  var c=comCfg();c.lastSync=Date.now();c.err='';comSave(c);
  if(manual){var n=syncPendingN();toast(n?'Abgleich fertig ('+n+' ausstehend)':'Abgleich fertig',3000)}
  if(typeof renderHome==='function')try{renderHome()}catch(e){}
  try{syncRefreshHistory()}catch(e){}
  syncRenderRideBar();
  return true;
 },function(e){
  syncRenderRideBar();
  if(manual||e.status===401)toast(e.status===401?'Community: Anmeldung ungültig – bitte neu anmelden':e.message,4000);
  return null;
 });
}
function syncRideEligible(r){return !!(r&&r.id&&r.t>=30&&r.dist>=100)}
function syncQueueLastRide(){
 if(!comOn()||!window.lastRide||!window.lastRide.id)return false;
 var lr=window.lastRide;
 if(!syncRideEligible(lr))return false;
 syncEnqueueRide(lr.id);
 return true;
}
function syncRideForSum(){
 var id=SYNC.sumRideId||(window.lastRide&&window.lastRide.id)||null;
 if(!id)return null;
 if(window.lastRide&&window.lastRide.id===id)return window.lastRide;
 return load('vt.rides',[]).filter(function(x){return x.id===id})[0]||null;
}
/* Zustand für die Zusammenfassung: ok / pending / error / missing / local – nie «Server» vortäuschen */
function syncRideBarState(r){
 r=r||syncRideForSum();
 if(!r||!r.id)return {kind:'none'};
 if(!comOn()){
  var c=comCfg();
  return {kind:'local', needLogin:!!c.url};
 }
 if(!syncRideEligible(r))return {kind:'local', short:true};
 var stored=syncStoredRide(r.id);
 var synced=!!(stored&&stored._syncAt);
 if(synced&&window.lastRide&&window.lastRide.id===r.id)window.lastRide._syncAt=stored._syncAt;
 var q=syncQ();
 /* Beim Start kann die Startseite gezeichnet werden, bevor SYNC initialisiert ist */
 var sy=SYNC||{};
 if(q.rides[r.id]&&(sy.flushing||(sy.scheduled&&sy.scheduled[r.id])))return {kind:'pending'};
 if(synced)return {kind:'ok'};
 if(sy.sumErr&&sy.sumRideId===r.id)return {kind:'error', err:sy.sumErr};
 return {kind:'missing'};
}
/* Klarer Weg zur bestehenden Community-Ansicht – kein Einladungs-/Recovery-CTA, kein Upload */
function syncGoComBtn(){
 return '<button type="button" class="go syncGoCom">Zur Community</button>';
}
function syncGoCommunity(){
 if(typeof COM!=='undefined'){COM.feed=null;COM.msg=''}
 show('community');
}
function syncRideBarHtml(r,retryId){
 var st=syncRideBarState(r),btn=retryId||'sumSyncRetry';
 if(st.kind==='none')return '';
 if(st.kind==='ok')return '<span class="strava-chip ok">✓ Auf dem Server gespeichert</span>';
 if(st.kind==='pending')return '<span class="strava-chip">☁ Wird auf den Server hochgeladen …</span>';
 if(st.kind==='error'){
  return '<span class="strava-chip err">Server-Upload fehlgeschlagen'+(st.err?': '+comEsc(st.err):'')+'</span>'+
   '<button type="button" class="go" id="'+btn+'">Erneut versuchen</button>';
 }
 if(st.kind==='missing'){
  return '<span class="strava-chip err">Noch nicht auf dem Server gespeichert – nur auf diesem Gerät</span>'+
   '<button type="button" class="go" id="'+btn+'">Erneut versuchen</button>';
 }
 if(st.needLogin)return '<span class="strava-chip">Nur auf diesem Gerät – Community-Anmeldung fehlt</span>'+syncGoComBtn();
 if(st.short)return '<span class="strava-chip">Nur auf diesem Gerät</span>';
 return '<span class="strava-chip">Nur auf diesem Gerät</span>';
}
function syncRideForDet(){
 if(typeof DET==='undefined'||!DET||!DET.id)return null;
 return syncStoredRide(DET.id)||null;
}
/* Detail: #detSync vor #detStrava, gleicher Stand wie Zusammenfassung (_syncAt) */
function syncEnsureDetBar(){
 var det=$('#detail');if(!det)return null;
 var el=$('#detSync');
 if(!el){
  var strava=$('#detStrava'),row=det.querySelector('.row');
  if(strava)strava.insertAdjacentHTML('beforebegin','<div id="detSync" class="strava-bar" aria-live="polite"></div>');
  else if(row)row.insertAdjacentHTML('afterend','<div id="detSync" class="strava-bar" aria-live="polite"></div>');
  else det.insertAdjacentHTML('beforeend','<div id="detSync" class="strava-bar" aria-live="polite"></div>');
  el=$('#detSync');
 }
 return el;
}
function syncRenderDetBar(){
 if(typeof curScreen!=='undefined'&&curScreen!=='detail')return;
 var el=syncEnsureDetBar();if(!el)return;
 el.innerHTML=syncRideBarHtml(syncRideForDet(),'detSyncRetry');
}
function syncRenderRideBar(){
 var el=$('#sumSync');
 if(el)el.innerHTML=syncRideBarHtml(syncRideForSum());
 syncRenderHistBar();
 syncRenderDetBar();
 syncRenderHomeBar();
 syncRenderDataBar();
}
/* Datensicherung: bestätigter Stand (_syncAt) – Server vs. nur Gerät, kein vorgetäuschter Erfolg */
function syncDataCounts(){
 var rides=load('vt.rides',[]),server=0,local=0,i,r,stored;
 if(!Array.isArray(rides))rides=[];
 if(!comOn())return {total:rides.length,server:0,local:rides.length,needLogin:!!(comCfg().url),miss:rides.length};
 for(i=0;i<rides.length;i++){
  r=rides[i];if(!r||!r.id){local++;continue}
  stored=syncStoredRide(r.id);
  if(stored&&stored._syncAt)server++;else local++;
 }
 return {total:rides.length,server:server,local:local,needLogin:false,miss:syncHistMissingN()};
}
function syncDataBarHtml(){
 var rides=load('vt.rides',[]);
 if(!rides||!rides.length)return '';
 if(!comOn()){
  var c=comCfg();
  if(c.url)return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät – Community-Anmeldung fehlt</span>'+syncGoComBtn();
  return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät</span>';
 }
 if(SYNC.flushing)return '<span class="strava-chip">☁ Abgleich läuft …</span>';
 var cnt=syncDataCounts(),html='<span class="strava-chip'+(cnt.local?'':' ok')+'">'+cnt.server+' auf dem Server · '+cnt.local+' nur auf diesem Gerät</span>';
 if(cnt.miss)html+='<button type="button" class="go" id="dataSyncGo">Abgleichen</button>';
 return html;
}
function syncRenderDataBar(){
 var el=$('#dataSync');if(!el)return;
 var html=syncDataBarHtml();
 if(el.innerHTML!==html)el.innerHTML=html;
}
/* Abgleich aus Datensicherung: bestehendes syncFull, kein zusätzlicher Strava-Catch-up */
function syncRetryData(){
 if(!comOn()){toast('Bitte zuerst in Community anmelden',4000);return}
 syncFull(true).then(function(){
  if(typeof renderData==='function')try{renderData()}catch(e){syncRenderDataBar()}
  else syncRenderDataBar();
 });
}
/* Startseite: Hinweis wenn Fahrten nur lokal (Anmeldung fehlt) – kein Einladungs-CTA */
function syncHomeBarHtml(){
 var rides=load('vt.rides',[]);
 if(!rides||!rides.length)return '';
 if(!comOn()){
  var c=comCfg();
  if(c.url)return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät – Community-Anmeldung fehlt</span>'+syncGoComBtn();
  return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät</span>';
 }
 return '';
}
function syncDecorateHomeRows(){
 var el=$('#homeRides');if(!el)return;
 var rows=el.querySelectorAll('.hr-row[data-hrid]');
 if(!rows.length)return;
 var h=load('vt.rides',[]);if(!Array.isArray(h))h=[];
 for(var i=0;i<rows.length;i++){
  var row=rows[i],id=row.getAttribute('data-hrid');if(!id)continue;
  var end=row.querySelector('.hr-end');if(!end)continue;
  var r=null;
  for(var j=0;j<h.length;j++){if(h[j]&&h[j].id!=null&&String(h[j].id)===id){r=h[j];break}}
  var chip=r?syncHistChipHtml(r):'';
  var old=end.querySelector('.hist-sync');
  if(old&&old.outerHTML===chip)continue;
  if(old)old.remove();
  if(chip)end.insertAdjacentHTML('afterbegin',chip);
 }
}
/* Startseite auch aktualisieren, wenn sie gerade ausgeblendet ist */
function syncRenderHomeBar(){
 var el=$('#homeSync');
 if(el){
  var html=syncHomeBarHtml();
  if(el.innerHTML!==html)el.innerHTML=html;
 }
 syncDecorateHomeRows();
}
/* Verlauf: gleicher bestätigter Stand (_syncAt) wie die Zusammenfassung – nie Server vortäuschen */
function syncHistChipHtml(r){
 var st=syncRideBarState(r);
 if(st.kind==='none')return '';
 if(st.kind==='ok')return '<span class="hist-sync ok" title="Auf dem Server gespeichert">✓ Server</span>';
 if(st.kind==='pending')return '<span class="hist-sync" title="Wird auf den Server hochgeladen">☁ Upload</span>';
 if(st.kind==='error'||st.kind==='missing')return '<span class="hist-sync err" title="Noch nicht auf dem Server – nur auf diesem Gerät">nur Gerät</span>';
 if(st.needLogin)return '<span class="hist-sync" title="Nur auf diesem Gerät – Community-Anmeldung fehlt">nur Gerät</span>';
 return '<span class="hist-sync" title="Nur auf diesem Gerät">nur Gerät</span>';
}
function syncHistMissingN(){
 var n=0;
 load('vt.rides',[]).forEach(function(r){
  if(!syncRideEligible(r))return;
  var stored=syncStoredRide(r.id);
  if(!(stored&&stored._syncAt))n++;
 });
 return n;
}
function syncHistBarHtml(){
 var rides=load('vt.rides',[]);
 if(!rides||!rides.length)return '';
 if(!comOn()){
  var c=comCfg();
  if(c.url)return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät – Community-Anmeldung fehlt</span>'+syncGoComBtn();
  return '<span class="strava-chip">Fahrten liegen nur auf diesem Gerät</span>';
 }
 var miss=syncHistMissingN();
 if(!miss)return '';
 if(SYNC.flushing)return '<span class="strava-chip">☁ Abgleich läuft …</span>';
 return '<span class="strava-chip err">'+(miss===1?'1 Fahrt noch nicht auf dem Server':miss+' Fahrten noch nicht auf dem Server')+' – nur auf diesem Gerät</span>'+
  '<button type="button" class="go" id="histSyncGo">Abgleichen</button>';
}
function syncDecorateHistRows(){
 var hl=$('#histList');if(!hl)return;
 var rows=hl.querySelectorAll('.hist-row[data-id]');
 for(var i=0;i<rows.length;i++){
  var btn=rows[i],id=btn.getAttribute('data-id');if(!id)continue;
  var r=syncStoredRide(id);if(!r)continue;
  var mode=btn.querySelector('.hist-mode');if(!mode)continue;
  var old=mode.querySelector('.hist-sync');if(old)old.remove();
  var chip=syncHistChipHtml(r);if(chip)mode.insertAdjacentHTML('beforeend',chip);
 }
}
function syncRenderHistBar(){
 var el=$('#histSync');if(!el)return;
 if(curScreen!=='history'){el.innerHTML='';return}
 el.innerHTML=syncHistBarHtml();
 syncDecorateHistRows();
 /* Streckenbest Ø nach Sync-Chips – speichert/ersetzt Sync- und Strava-Status nicht */
 try{if(typeof decorateHistRouteBest16101==='function')decorateHistRouteBest16101()}catch(e){}
}
/* Verlauf nach Abgleich neu zeichnen, ohne zusätzlichen Strava-Abgleich auszulösen */
function syncRefreshHistory(){
 if(curScreen!=='history')return;
 if(typeof _renderHistory1648==='function'){
  _renderHistory1648();
  syncRenderHistBar();
 }else syncRenderHistBar();
}
function syncRetryHist(){
 if(!comOn()){toast('Bitte zuerst in Community anmelden',4000);return}
 syncFull(true).then(function(result){
  if(!result)syncRenderHistBar();
 });
}
function syncRetryRide(r){
 if(!r||!r.id){toast('Keine Fahrt zum Hochladen');return}
 if(!comOn()){toast('Bitte zuerst in Community anmelden',4000);return}
 if(!syncRideEligible(r)){toast('Fahrt zu kurz für Server-Sync',3000);return}
 SYNC.sumErr=null;SYNC.sumRideId=r.id;syncEnqueueRide(r.id);syncRenderRideBar();
 syncFlushQueue().then(function(){
  syncRenderRideBar();
  var st=syncRideBarState(r);
  if(st.kind==='ok')toast('✓ Auf dem Server gespeichert',2500);
 },function(e){
  SYNC.sumErr=(e&&e.message)||'fehlgeschlagen';
  toast('Community-Sync: '+SYNC.sumErr,4000);
  syncRenderRideBar();
 });
}
function syncRetrySum(){syncRetryRide(syncRideForSum())}
function syncRetryDet(){syncRetryRide(syncRideForDet())}
function syncAfterEndRide(){
 syncRenderRideBar();
 if(!comOn())return;
 if(!syncQueueLastRide()&&!syncPendingN()){syncRenderRideBar();return}
 syncRenderRideBar();
 syncFlushQueue().then(function(){
  syncRenderRideBar();
 },function(e){
  SYNC.sumErr=(e&&e.message)||'fehlgeschlagen';
  toast('Community-Sync: '+SYNC.sumErr+' – bitte erneut versuchen',4000);
  syncRenderRideBar();
 });
}
function syncKickOnHide(){
 if(!comOn())return;
 try{if(window.lastRide)syncQueueLastRide()}catch(e){}
 syncFlushQueue().catch(function(){});
}
function syncStatusLine(){
 var c=comCfg(),p=syncPendingN(),bits=[];
 if(c.lastSync)bits.push('Zuletzt abgeglichen: '+new Date(c.lastSync).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'}));
 if(p)bits.push(p+' ausstehend');
 if(c.err)bits.push(c.err);
 return bits.join(' · ');
}
function syncDownloadMyData(){
 if(comOn()){
  return comApi('/api/me/download',{timeout:120000}).then(function(o){
   var txt=JSON.stringify(o,null,2),b=new Blob([txt],{type:'application/json'}),a=document.createElement('a');
   a.href=URL.createObjectURL(b);a.download='indoorwatt-meine-daten-'+new Date().toISOString().slice(0,10)+'.json';
   document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(a.href);a.remove()},3000);
   save('vt.lastExport',Date.now());toast('Daten heruntergeladen',2400);if(typeof renderData==='function')renderData();
  },function(e){toast(e.message,4000)});
 }
 return Promise.resolve(exportData());
}

function comSync(manual){return syncFull(manual)}

var _saveSync28=save;
save=function(k,v){
 var r=_saveSync28(k,v);
 if(r&&comOn()&&syncIsStoreKey(k))syncTouchStore(k);
 if(r&&(k==='vt.com'||k==='vt.rides')){
  try{syncRenderHomeBar()}catch(e){console.error(e)}
  try{syncRenderDataBar()}catch(e){console.error(e)}
 }
 return r;
};
var _renderSummarySync28=typeof renderSummary==='function'?renderSummary:null;
if(_renderSummarySync28){
 renderSummary=function(r,pw){
  SYNC.sumRideId=r&&r.id||null;SYNC.sumErr=null;
  var res=_renderSummarySync28.apply(this,arguments);
  syncRenderRideBar();
  return res;
 };
}
var _endRideSync28=endRide;
endRide=function(keep){
 var r;
 try{r=_endRideSync28.apply(this,arguments)}
 finally{
  if(keep){
   SYNC.sumRideId=(window.lastRide&&window.lastRide.id)||SYNC.sumRideId;
   SYNC.sumErr=null;
   /* Sofort in die Sync-Queue (überlebt pagehide); Flush kurz danach */
   if(comOn()){
    var queued=syncQueueLastRide(),sid=queued&&window.lastRide.id;
    if(sid){SYNC.scheduled=SYNC.scheduled||{};SYNC.scheduled[sid]=(SYNC.scheduled[sid]||0)+1}
    syncRenderRideBar();
    setTimeout(function(){
     if(sid&&SYNC.scheduled[sid]){SYNC.scheduled[sid]--;if(!SYNC.scheduled[sid])delete SYNC.scheduled[sid]}
     syncAfterEndRide();
    },300);
   }
   else syncRenderRideBar();
  }
 }
 return r;
};
var _showSync28=show;
show=function(id){
 var res=_showSync28.apply(this,arguments);
 if(id==='summary')syncRenderRideBar();
 if(id==='history')syncRenderHistBar();
 if(id==='detail')syncRenderDetBar();
 syncRenderHomeBar();
 return res;
};
var _renderHomeSync28=typeof renderHome==='function'?renderHome:null;
if(_renderHomeSync28){
 renderHome=function(){
  var res=_renderHomeSync28.apply(this,arguments);
  syncRenderHomeBar();
  return res;
 };
}
var _renderHistorySync28=typeof renderHistory==='function'?renderHistory:null;
if(_renderHistorySync28){
 renderHistory=function(){
  var res=_renderHistorySync28.apply(this,arguments);
  syncRenderHistBar();
  try{if(typeof decorateHistRouteBest16101==='function')decorateHistRouteBest16101()}catch(e){}
  return res;
 };
}
var _renderDetailSync28=typeof renderDetail==='function'?renderDetail:null;
if(_renderDetailSync28){
 renderDetail=function(){
  var res=_renderDetailSync28.apply(this,arguments);
  syncRenderDetBar();
  return res;
 };
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('button');
 if(b&&b.id==='sumSyncRetry'){e.preventDefault();syncRetrySum()}
 if(b&&b.id==='detSyncRetry'){e.preventDefault();syncRetryDet()}
 if(b&&b.id==='histSyncGo'){e.preventDefault();e.stopPropagation();syncRetryHist()}
 if(b&&b.id==='dataSyncGo'){e.preventDefault();e.stopPropagation();syncRetryData()}
 if(b&&b.classList&&b.classList.contains('syncGoCom')){e.preventDefault();e.stopPropagation();syncGoCommunity()}
});
var _renderDataSync28=typeof renderData==='function'?renderData:null;
if(_renderDataSync28){
 renderData=function(){
  var res=_renderDataSync28.apply(this,arguments);
  syncRenderDataBar();
  return res;
 };
}

addEventListener('online',function(){
 if(!comOn())return;
 /* Offline gespeicherte Fahrten nachziehen (Queue + lokale, die noch fehlen) */
 syncFull(false).catch(function(){syncFlushQueue().catch(function(){})});
});
document.addEventListener('visibilitychange',function(){if(document.hidden)syncKickOnHide()});
addEventListener('pagehide',syncKickOnHide);
/* Nach Origin-Vorbelegung: Token+URL → Sync inkl. lokaler Fahrten, die noch fehlen */
function syncBoot(){
 if(typeof comEnsureSelfUrl==='function'){
  return comEnsureSelfUrl().then(function(){if(comOn())return syncFull(false)});
 }
 if(comOn())return syncFull(false);
 return Promise.resolve(null);
}
syncBoot();