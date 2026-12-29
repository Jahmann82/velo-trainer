/* ========== v0.16.49: Laufende Fahrt sichern und nach Absturz/Neuladen wiederherstellen ==========
   Alle 10 s (und beim Verlassen der Seite) kommt der Stand der Fahrt in die IndexedDB. endRide() räumt ihn weg.
   Findet die App beim Start einen Stand, bietet die Startseite Weiterfahren / Speichern / Verwerfen an. */
var RS={db:null,id:null,rel:null,saved:0,cur:null,MIN_T:60,EVERY:10};
/* Fortschritt der Fahrt. Alles andere (Strecke, Ghost, Anzeige) baut startRide() neu auf. */
var RS_KEYS=['s','dist','v','t','elevGain','lastElev','samples','sAcc','gaps','pZones','hZones','tz','tzIn','tzTot','durMin','durDone','hasPedaled','drinkNext','int','bots','start','laps','lapStart','lapN','segs','segOn','prevS','fail','attacks','finDone','finWarn','trialDone','ws1628'];
var RS_WO=['i','t','ok','n','done','beeped','el','blk','log'];
function rsOpen(){if(!RS.db)RS.db=new Promise(function(res,rej){var q=indexedDB.open('indoorwatt',1);q.onupgradeneeded=function(){q.result.createObjectStore('ride',{keyPath:'id'})};q.onsuccess=function(){res(q.result)};q.onerror=function(){rej(q.error)}});return RS.db}
function rsTx(mode,fn){return rsOpen().then(function(db){return new Promise(function(res,rej){var tx=db.transaction('ride',mode),q=fn(tx.objectStore('ride'));tx.oncomplete=function(){res(q&&q.result)};tx.onerror=tx.onabort=function(){rej(tx.error)}})})}
function rsDel(id){return rsTx('readwrite',function(o){return o.delete(id)}).catch(function(){})}
function rsLive(){return !!(R&&!R.ended&&R.start&&!(R.cfg&&R.cfg.demo))}
function rsPick(src,keys){var o={};keys.forEach(function(k){if(src[k]!==undefined)o[k]=src[k]});return o}
function rsSnapshot(){return {id:R.start,at:Date.now(),cfg:R.cfg,route:R.route.name,env:ENV,r:rsPick(R,RS_KEYS),wo:R.wo?Object.assign({name:R.wo.def.name},rsPick(R.wo,RS_WO)):null}}
function rsSave(){if(!rsLive()||R.samples.length===RS.saved)return Promise.resolve();RS.saved=R.samples.length;var snap;try{snap=JSON.parse(JSON.stringify(rsSnapshot()))}catch(e){dlog('Zwischenstand: '+e.message);return Promise.resolve()}
 return rsTx('readwrite',function(o){return o.put(snap)}).catch(function(e){if(!RS.err){RS.err=true;dlog('Zwischenstand nicht gespeichert: '+(e&&e.message))}})}
/* Web Lock zeigt anderen Tabs, dass diese Fahrt gerade läuft (Absturz gibt ihn von selbst frei) */
function rsLock(id){rsUnlock();RS.id=id;if(!navigator.locks||id==null)return;navigator.locks.request('iw-ride-'+id,{ifAvailable:true},function(l){if(l&&RS.id===id)return new Promise(function(r){RS.rel=r})}).catch(function(){})}
function rsUnlock(){RS.id=null;if(RS.rel){RS.rel();RS.rel=null}}
setInterval(function(){if(!rsLive())return;if(RS.id!==R.start){RS.saved=0;rsLock(R.start)}if(R.samples.length-RS.saved>=RS.EVERY)rsSave()},1000);
document.addEventListener('visibilitychange',function(){if(document.hidden)rsSave()});
/* Lock zuerst freigeben, damit rsFind nach Neuladen den Stand nicht als „fremd gehalten“ verwirft;
   Speichern fire-and-forget – rsCheck wartet auf IndexedDB. */
addEventListener('pagehide',function(){rsUnlock();rsSave()});
var _endRide1649=endRide;
endRide=function(keep){
 var id=rsLive()?R.start:null,res=_endRide1649.apply(this,arguments);
 /* erst löschen, wenn die Fahrt wirklich im Verlauf steht (Speicher voll) oder verworfen wurde */
 if(id&&!R){rsUnlock();if(!keep||load('vt.rides',[]).some(function(x){return x.start===id}))rsDel(id)}
 return res;
};
function rsFind(){
 var held=navigator.locks&&navigator.locks.query?navigator.locks.query().then(function(q){return q.held.map(function(l){return l.name})}).catch(function(){return []}):Promise.resolve([]);
 return Promise.all([rsTx('readonly',function(o){return o.getAll()}),held]).then(function(a){
  var done=load('vt.rides',[]).map(function(x){return x.start});
  return a[0].filter(function(s){if(a[1].indexOf('iw-ride-'+s.id)>=0)return false;
   if(done.indexOf(s.id)>=0||!s.r||!(s.r.t>=RS.MIN_T)){rsDel(s.id);return false}return true}).sort(function(x,y){return y.id-x.id})[0]||null}).catch(function(){return null})}
function rsRender(){var el=$('#rideRecover');if(!el)return;var s=RS.cur;el.style.display=s?'':'none';if(!s){el.innerHTML='';return}
 el.innerHTML='<h2>Unterbrochene Fahrt gefunden</h2><p>'+escHtml(s.route)+' · '+new Date(s.id).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+' · '+fmtT(s.r.t)+' · '+(s.r.dist/1000).toFixed(1)+' km</p>'
  +'<div class="row"><button class="go" id="rsResume">▶ Weiterfahren</button><button id="rsKeep">Speichern</button><button data-act="recdrop" id="rsDrop">Verwerfen</button></div>'}
function rsHeldRide(){if(!navigator.locks||!navigator.locks.query)return Promise.resolve(false);return navigator.locks.query().then(function(q){return (q.held||[]).some(function(l){return /^iw-ride-/.test(l.name)})}).catch(function(){return false})}
function rsCheck(retry){if(R)return Promise.resolve(null);return rsFind().then(function(s){if(R)return null;
 /* Nach Neuladen: Web-Lock des alten Dokuments und/oder noch laufendes IndexedDB-put vom pagehide.
    Länger nachziehen (bis ~4 s), sonst bleibt die Wiederherstellen-Karte leer obwohl der Stand kommt. */
 if(!s&&retry&&(rsCheck._n||0)<80){return rsHeldRide().then(function(held){
  /* Verwerfen ruft ohne retry. Ohne Lock und ohne Stand: IDB kann noch schreiben – nicht nach 300 ms aufgeben. */
  if(!held&&(rsCheck._n||0)>=50){rsCheck._n=0;RS.cur=null;rsRender();return null}
  rsCheck._n=(rsCheck._n||0)+1;return new Promise(function(res){setTimeout(function(){res(rsCheck(true))},50)})})}
 rsCheck._n=0;RS.cur=s;rsRender();if(s&&curScreen==='home'){var b=$('#rsResume');if(b)b.focus()}return s})}
function rsRestore(){var s=RS.cur;if(!s||R)return false;RS.cur=null;rsRender();
 startRide(s.cfg);if(s.env)ENV=s.env;Object.assign(R,s.r);
 /* v0.16.50: gesicherte Bots aus älteren Versionen auf die neuen Trainingswatt umstellen und Körpergewicht ergänzen */
 (function(){var lv=BOTW50[S.botlvl]||BOTW50[1],n=(R.bots||[]).length;R.bots.forEach(function(b,i){b.base=n>1?lv[0]+(lv[1]-lv[0])*i/(n-1):(lv[0]+lv[1])/2;if(b.bw==null)b.bw=botKg50(b)})})();
 if(R.wo&&s.wo){if(s.wo.name===R.wo.def.name&&(s.wo.done||s.wo.i<R.wo.def.steps.length))Object.assign(R.wo,rsPick(s.wo,RS_WO));else R.wo.done=true}
 R.head=headAt(R.route,R.dist);R.cd=0;R.cdDone=true;$('#hCount').style.display='none';
 R.gapAcc=Math.max(0,(Date.now()-s.at)/1000);RS.saved=R.samples.length;rsLock(R.start);return s}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#rideRecover button');if(!b)return;
 if(b.id==='rsResume'){if(rsRestore()){pause(true);toast('Fahrt wiederhergestellt – «Weiter», wenn du bereit bist',3500)}}
 else if(b.id==='rsKeep'){var s=rsRestore();if(s){R.endAt=s.at;endRide(true)}}
 else if(b.id==='rsDrop'&&RS.cur){rsDel(RS.cur.id).then(function(){return rsCheck(false)}).then(function(){if(!RS.cur)focusFirst($('#home'))})}});
var _show1649=show;
show=function(id){var r=_show1649.apply(this,arguments);if(id==='home'&&!R)rsCheck(!RS.cur);return r};
rsCheck(true);
window.VT.recover={RS:RS,save:rsSave,check:rsCheck};
