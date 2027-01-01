/* ========== v0.12 Community (optional; URL oft die eigene Origin, wenn der Server die App ausliefert) ========== */
var COM={busy:false,feed:null,board:null,period:'week',pair:null,pairT:null,msg:'',selfProbe:null,selfChecked:false,serveApp:false};
function comCfg(){return load('vt.com',{})}
function comSave(c){save('vt.com',c)}
function comOn(){var c=comCfg();return !!(c.url&&c.token)}
function comEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function comNormUrl(u){u=String(u||'').trim().replace(/\/+$/,'');if(u&&!/^https?:\/\//i.test(u))u='https://'+u;return u}
function comMixed(u){return location.protocol==='https:'&&/^http:\/\//i.test(u)&&!/^http:\/\/(localhost|127\.)/.test(u)}
/* App vom Community-Server (SERVE_APP): Origin ist der Server – kein manuelles Eintragen nötig */
function comCanSelfHost(){try{return (location.protocol==='http:'||location.protocol==='https:')&&!!location.origin&&location.origin!=='null'}catch(e){return false}}
/* v0.16.116: Einladungspflicht, wenn die App vom Community-Server kommt (SERVE_APP) */
function comServeApp(){if(COM.serveApp)return true;var c=comCfg();if(c.serveApp){COM.serveApp=true;return true}return false}
function comNeedsGate(){if(typeof tvCastIsRx==='function'&&tvCastIsRx())return false;return comServeApp()&&!comOn()}
/* Bis Health-Probe: spekulativ sperren, wenn Origin Community sein könnte (kein kurzer Home-Flash) */
function comMaybeGate(){if(typeof tvCastIsRx==='function'&&tvCastIsRx())return false;if(comOn())return false;if(comNeedsGate())return true;var c=comCfg();return !!(!c.token&&!c.noSelf&&comCanSelfHost()&&!COM.selfChecked)}
function comGateBackBtn(){var b=document.querySelector('#community [data-act="back"]');if(b)b.style.display=(comNeedsGate()||comMaybeGate())?'none':''}
function comEnsureSelfUrl(){
 var c=comCfg();
 if(!comCanSelfHost()){COM.selfChecked=true;return Promise.resolve(!!(c&&c.url))}
 if(COM.selfProbe)return COM.selfProbe;
 var origin=comNormUrl(location.origin);
 /* Immer Origin-Health prüfen: SERVE_APP → Gate + URL; sonst URL nur wenn noch keine und nicht noSelf */
 COM.selfProbe=fetch(origin+'/api/health',{method:'GET',cache:'no-store'}).then(function(r){return r.json().catch(function(){return null})}).then(function(j){
  COM.selfProbe=null;COM.selfChecked=true;
  if(!(j&&j.ok&&j.app==='indoorwatt-community'))return !!(comCfg().url);
  c=comCfg();
  if(j.serveApp){COM.serveApp=true;c.serveApp=1;c.url=origin;delete c.noSelf}
  else{delete c.serveApp;if(COM.serveApp!==true)COM.serveApp=false;if(!c.url&&!c.noSelf){c.url=origin;delete c.noSelf}}
  comSave(c);return !!comCfg().url;
 },function(){COM.selfProbe=null;COM.selfChecked=true;return !!(comCfg().url)});
 return COM.selfProbe;
}
function comApi(p,opt){opt=opt||{};var c=comCfg();if(!c.url)return Promise.reject(new Error('Kein Server eingetragen'));
 var h={'Content-Type':'application/json'};if(c.token&&!opt.noAuth)h.Authorization='Bearer '+c.token;
 var ctl=typeof AbortController!=='undefined'?new AbortController():null,to=ctl?setTimeout(function(){ctl.abort()},opt.timeout||10000):null;
 return fetch(c.url+p,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined,signal:ctl?ctl.signal:undefined,cache:'no-store'}).then(function(r){if(to)clearTimeout(to);return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.error||('Fehler '+r.status));e.status=r.status;throw e}return j})},function(e){if(to)clearTimeout(to);var er=new Error(comMixed(c.url)?'Server nicht erreichbar: Die https-App kann keinen http-Server aufrufen (Mixed Content). Siehe Server-Anleitung.':'Server nicht erreichbar');er.net=true;throw er})}
function comRidePayload(r){return {id:r.id||('d'+Date.parse(r.date)),date:r.date,route:r.route,mode:r.mode,t:r.t,dist:r.dist,elev:r.elev,avgP:r.avgP,np:r.np,tss:r.tss,avgHr:r.avgHr}}
/* comSync / endRide-Sync: siehe 28-server-sync.js */
/* URL-Parameter: ?join= / ?pair= / ?recover=CODE&srv=URL (einmalige Konto-Wiederherstellung) */
/* Einladungs-/Recovery-Code überlebt ein Neuladen in diesem Tab (die URL wird bereinigt) */
function comKeepCode(){try{if(COM.joinCode)sessionStorage.setItem('iw.join',COM.joinCode);else sessionStorage.removeItem('iw.join')}catch(e){}}
function comKeepRecover(){try{if(COM.recoverCode)sessionStorage.setItem('iw.recover',COM.recoverCode);else sessionStorage.removeItem('iw.recover')}catch(e){}}
function comHandleUrl(){try{var kept=sessionStorage.getItem('iw.join');if(kept&&!Q.get('join')&&!Q.get('recover')&&comCfg().url&&!comCfg().token){COM.joinCode=kept;show('community')}}catch(e){}
 try{var rk=sessionStorage.getItem('iw.recover');if(rk&&!Q.get('recover')&&!comCfg().token){COM.recoverCode=rk;show('community')}}catch(e){}
 var join=Q.get('join'),pair=Q.get('pair'),recover=Q.get('recover'),srv=Q.get('srv');if(!join&&!pair&&!recover&&!srv)return;
 if(srv){var c=comCfg(),nu=comNormUrl(srv);if(c.token&&c.url&&nu!==c.url)COM.srvAsk=nu;else if(nu!==c.url){if(c.token&&c.user&&typeof syncOnLogout==='function')syncOnLogout();c.url=nu;delete c.token;delete c.user;delete c.noSelf;c.sent={};comSave(c)}}
 try{history.replaceState(null,'',location.pathname+(Q.get('tv')?'?tv=1':''))}catch(e){}
 if(recover){COM.recoverCode=String(recover).toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,20);comKeepRecover();show('community');comEnsureSelfUrl().then(function(){comRecover()});return}
 if(join){COM.joinCode=String(join).toUpperCase().slice(0,20);comKeepCode();show('community');return}
 if(pair){COM.pairCode=String(pair).toUpperCase().slice(0,20);show('community');return}}
function comDeviceLabel(){return navigator.userAgent.indexOf('Android')>=0?'Handy':'Browser'}
function comJoin(){var n=($('#comName')||{}).value||'',code=(($('#comCode')||{}).value||COM.joinCode||'').trim().toUpperCase();if(!/^[A-Z2-9]{8}$/.test(code)){toast('Beitritt nur mit Einladungscode (8 Zeichen) vom Admin',4000);return}if(!n.trim()){toast('Bitte einen Namen eingeben');return}
 comApi('/api/join',{method:'POST',noAuth:true,body:{code:code,name:n,label:comDeviceLabel()}}).then(function(j){var c=comCfg();c.token=j.token;c.user=j.user;c.sent={};delete c.noSelf;comSave(c);COM.joinCode=null;comKeepCode();toast('Willkommen, '+j.user.name+'!');comRender();comReloadAfterSync();if(comOn())show('home')},function(e){toast(e.message,4000)})}
/* Bestehendes Konto (z. B. Admin) wieder auf diesem Gerät – kein neuer Nutzer */
function comRecover(){
 var code=(COM.recoverCode||'').trim().toUpperCase();
 if(!/^[A-Z2-9]{16}$/.test(code)){COM.msg='Wiederherstellung ungültig oder abgelaufen';comRender();return}
 if(COM.recoverBusy)return;COM.recoverBusy=true;COM.msg='Konto wird wiederhergestellt …';comRender();
 comEnsureSelfUrl().then(function(){
  return comApi('/api/recover',{method:'POST',noAuth:true,body:{code:code,label:comDeviceLabel()}});
 }).then(function(j){
  COM.recoverBusy=false;COM.recoverCode=null;comKeepRecover();
  var c=comCfg();c.token=j.token;c.user=j.user;c.sent={};delete c.noSelf;comSave(c);
  toast('Wieder angemeldet als '+j.user.name,3500);comRender();comReloadAfterSync();if(comOn())show('home');
 },function(e){
  COM.recoverBusy=false;COM.msg=e.message||'Wiederherstellung fehlgeschlagen';
  toast(COM.msg,4000);comRender();
 });
}
function comPairStart(){var tok=comNewToken();comApi('/api/pair/start',{method:'POST',noAuth:true,body:{label:'TV/PC',token:tok}}).then(function(j){j.tok=tok;COM.pair=j;comRender();clearInterval(COM.pairT);
  COM.pairT=setInterval(function(){comApi('/api/pair/poll',{method:'POST',noAuth:true,body:{code:j.code,secret:j.secret}}).then(function(p){if(p.status==='ok'){clearInterval(COM.pairT);var c=comCfg();c.token=j.tok;c.user=p.user;c.sent={};delete c.noSelf;comSave(c);COM.pair=null;toast('Angemeldet als '+p.user.name);comRender();comReloadAfterSync();if(comOn())show('home')}else if(p.status==='expired'||p.status==='claimed'){clearInterval(COM.pairT);COM.pair=null;COM.msg='Code abgelaufen – bitte neu starten';comRender()}},function(){})},2000)},function(e){toast(e.message,4000)})}
var COM_ADM_WARN='⚠️ Du bist Admin. Das neue Gerät bekommt volle Admin-Rechte (Einladen, Nutzer entfernen).\n\nNur bestätigen, wenn genau dieser Code gerade auf DEINEM eigenen TV/PC angezeigt wird. Nie einen Code bestätigen, den dir jemand schickt.';
function comPairApprove(force){var code=(($('#comPairIn')||{}).value||COM.pairCode||'').trim().toUpperCase(),u=comCfg().user||{};if(!code){toast('Code fehlt');return}
 if(u.admin&&!force&&!confirm(COM_ADM_WARN))return;
 comApi('/api/pair/approve',{body:u.admin||force?{code:code,confirmAdmin:true}:{code:code}}).then(function(){COM.pairCode=null;COM.msg='✓ Bestätigt – das andere Gerät ist jetzt angemeldet.';toast('Gerät angemeldet');comRender()},function(e){if(e.status===409&&!force&&confirm(COM_ADM_WARN))return comPairApprove(true);toast(e.message,4000)})}
function comAdminLoad(){Promise.all([comApi('/api/admin/users'),comApi('/api/admin/invites'),comApi('/api/admin/devices')]).then(function(a){COM.adm={users:a[0].users,me:a[0].me,invites:a[1].invites,devices:a[2].devices,dev:a[2].me};comRender()},function(e){toast(e.message,4000)})}
function comAdminHtml(){var A=COM.adm,f=function(t){return new Date(t).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})},h='<div class="note" id="comAdm"><h2>Verwaltung (Admin)</h2><p><b>Mitglieder</b></p>';
 h+=A.users.map(function(x){return '<div class="row">'+comEsc(x.name)+(x.admin?' · Admin':'')+' · '+x.devices+' Geräte'+(x.id===A.me?' (du)':' <button data-adm="user" data-id="'+x.id+'">Entfernen</button>')+'</div>'}).join('');
 h+='<p><b>Geräte</b></p>'+A.devices.map(function(d){return '<div class="row">'+comEsc(d.name)+' · '+comEsc(d.label||'?')+' · zuletzt '+f(d.last_seen||d.created)+(d.id===A.dev?' (dieses)':' <button data-adm="dev" data-id="'+d.id+'">Abmelden</button>')+'</div>'}).join('');
 h+='<p><b>Offene Einladungen</b></p>'+(A.invites.length?A.invites.map(function(i){return '<div class="row">#'+i.id+' · '+(i.role==='admin'?'Admin · ':'')+i.uses+'/'+i.max_uses+' · bis '+f(i.expires)+' <button data-adm="inv" data-id="'+i.id+'">Widerrufen</button></div>'}).join(''):'<p class="mut">Keine.</p>');
 return h+'<button id="comAdmClose">Schliessen</button></div>'}
function comLogout(){var c=comCfg();if(typeof syncOnLogout==='function')syncOnLogout();comApi('/api/logout',{method:'POST'}).catch(function(){});delete c.token;delete c.user;comSave(c);try{renderHome()}catch(e){}if(comNeedsGate())show('community');else{comRender();try{renderHome()}catch(e2){}}}
function comFmtD(m){return (m/1000).toFixed(1)+' km'}
function comSetUrl(u){var c=comCfg();u=comNormUrl(u);if(u!==c.url){if(c.token&&c.user&&typeof syncOnLogout==='function')syncOnLogout();delete c.token;delete c.user;c.sent={};COM.feed=null;COM.board=null}if(u){c.url=u;delete c.noSelf}else{delete c.url;c.noSelf=1}comSave(c)}
function comNewToken(){var b=new Uint8Array(32);crypto.getRandomValues(b);return btoa(String.fromCharCode.apply(null,b)).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')}
/* v0.16.115: Community-Codes/Links auf dem Handy kopieren (Clipboard + Fallback wie copyLog) */
function comSelectTxt(id){var e=typeof id==='string'?document.getElementById(id):id;if(!e)return;try{var r=document.createRange();r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r)}catch(x){}}
function comCopyText(t,kind,selId){
 t=String(t==null?'':t);if(!t){toast('Nichts zu kopieren');return}
 var okMsg=kind==='link'?'Link kopiert':'Code kopiert';
 function fb(){if(typeof copyFallback==='function'&&copyFallback(t))toast(okMsg);else{comSelectTxt(selId);toast('Kopieren nicht möglich – Text ist markiert: lange drücken → Kopieren',4000)}}
 if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){toast(okMsg)},fb)}else fb()
}
function comCopyClick(b){var kind=b.dataset.comcopy||'code',sel=b.dataset.comsel,el=sel?document.getElementById(sel):null,t=el?(el.textContent||'').trim():'';comCopyText(t,kind,sel)}
function comCopyBtn(kind,selId){return '<button type="button" class="comCopy" data-comcopy="'+kind+'" data-comsel="'+selId+'">Kopieren</button>'}
function comPairWaitHtml(){
 if(!COM.pair)return '<button id="comPairBtn" class="go">QR-Code zum Anmelden zeigen</button>';
 return '<div class="qrwrap"><canvas id="comQr"></canvas><div class="qrtxt"><p>Mit dem angemeldeten Handy scannen und bestätigen.</p><p>Oder in der Handy-App: Community → «Gerät anmelden» → Code <b id="comPairWaitCode" style="font-size:1.6rem;letter-spacing:.15em">'+comEsc(COM.pair.code)+'</b> '+comCopyBtn('code','comPairWaitCode')+'</p><p class="mut">Gültig 5 Minuten. Warte auf Bestätigung …</p></div></div>';
}
/* Einfacher Einstieg auf SERVE_APP: Code + Name, kein Server-Adressfeld */
function comEntryHtml(c){
 var h='<div id="comGate"><h2>Community beitreten</h2>';
 h+='<p class="mut">Nur mit Einladungscode vom Admin. Ohne Code geht es nicht.</p>';
 if(COM.pairCode)h+='<div class="note">Dieser Code ist für die Anmeldung eines anderen Geräts. Melde dich zuerst mit einer Einladung an – oder nutze unten «Schon Mitglied».</div>';
 if(comMixed(c.url))h+='<div class="note">Achtung: Diese Seite läuft über https, der Server über http. Der Browser blockiert das (Mixed Content).</div>';
 h+=comJoinHtml(c);
 h+='<h2>Schon Mitglied?</h2><p class="mut">Anderes Gerät schon angemeldet? Hier per QR verbinden. Eine neue Einladung erstellt immer ein neues Konto.</p>';
 h+=comPairWaitHtml();
 h+='</div>';
 return h;
}
function comRender(){var el=$('#comBody');if(!el)return;var c=comCfg(),h='',gate=comServeApp();
 comGateBackBtn();
 if(!c.url){
  /* Self-Host: Origin prüfen, bevor ein Adress-Feld erscheint (indoorwatt.jahmann.ch) */
  if(!c.noSelf&&comCanSelfHost()&&(COM.selfProbe||!COM.selfChecked)){
   if(!COM.selfProbe)comEnsureSelfUrl().then(function(){if(comNeedsGate())show('community');else if(curScreen==='community')comRender()});
   h='<p class="mut">Community wird erkannt …</p>';
  }
  else if(gate){
   /* SERVE_APP ohne URL (sollte selten sein): trotzdem Gate-Text, Probe erneut */
   if(!COM.selfChecked)comEnsureSelfUrl().then(function(){show('community')});
   h='<p class="mut">Community wird erkannt …</p>';
  }
  else{
   h='<p>Die Community ist optional. Trag die Adresse deines Community-Servers ein oder scanne einen Einladungs-QR-Code. Ohne Server bleibt alles wie bisher offline.</p>';
   if(comCanSelfHost()&&c.noSelf)h+='<p class="mut">Oder den Server dieser Seite nutzen, wenn die App vom Community-Server kommt.</p><div class="row"><button id="comUrlSelf" class="go">Diesen Server verwenden</button></div>';
   h+='<div class="row"><input id="comUrl" placeholder="https://…" style="font-size:1.1rem;padding:.4rem;width:20rem"><button id="comUrlSave" class="go">Speichern</button></div>';
  }
 }
 else if(COM.recoverCode&&!c.token){
  h=gate?'':'<p>Server: <b>'+comEsc(c.url)+'</b></p>';
  h+='<p class="note">'+(COM.msg||'Konto wird wiederhergestellt …')+'</p>';
  if(!COM.recoverBusy)h+='<div class="row"><button id="comRecoverGo" class="go">Wiederanmelden</button></div>';
 }
 else if(!c.token){
  if(gate)h=comEntryHtml(c);
  else{
   h='<p>Server: <b>'+comEsc(c.url)+'</b></p>';
   h+='<div class="note" id="comLoginNote">Anmeldung fehlt – Fahrten liegen nur auf diesem Gerät. Für ein bestehendes Konto dieses Gerät über ein bereits angemeldetes Gerät per QR-Code verbinden oder den einmaligen Wiederherstellungslink öffnen. Eine Einladung erstellt ein neues Konto.</div>';
   if(COM.pairCode)h+='<div class="note">Dieser Code ist für die Anmeldung eines anderen Geräts. Melde dich zuerst auf diesem Gerät mit einer Einladung an.</div>';
   if(comMixed(c.url))h+='<div class="note">Achtung: Diese Seite läuft über https, der Server über http. Der Browser blockiert das (Mixed Content). Lösung: Server per https erreichbar machen oder die App vom Server selbst laden (siehe server/README.md).</div>';
   h+='<h2>Neu hier? Nur mit Einladung</h2><p class="mut">Beitreten geht nur mit einem Einladungscode oder QR vom Admin. Jeder Code gilt einmal und läuft ab.</p>'+comJoinHtml(c);
   h+='<h2>Schon angemeldet auf dem Handy? Per QR anmelden</h2>'+comPairWaitHtml();
   h+='<div class="row" style="margin-top:1rem"><button id="comUrlClear">Andere Server-Adresse</button></div>';
  }
 }
 else{var u=c.user||{},stl=typeof syncStatusLine==='function'?syncStatusLine():'';h='<p>Angemeldet als <b>'+comEsc(u.name||'?')+'</b>'+(gate?'':' · Server: <span class="mut">'+comEsc(c.url)+'</span>')+(c.err?' · <span style="color:#ffb35c">'+comEsc(c.err)+'</span>':'')+(stl?' · <span class="mut">'+comEsc(stl)+'</span>':'')+'</p>';
  if(COM.pairCode&&!COM.srvAsk)h+='<div class="note" id="comPairAsk">Gerät mit Code <b id="comPairAskCode">'+comEsc(COM.pairCode)+'</b> '+comCopyBtn('code','comPairAskCode')+' mit deinem Konto anmelden? Nur bestätigen, wenn genau dieser Code gerade auf deinem eigenen TV/PC angezeigt wird. <button id="comPairOk" class="go">Bestätigen</button> <button id="comPairNo">Abbrechen</button></div>';
  h+='<div class="row"><button id="comSync" class="go">↻ Abgleichen</button><button id="comRefresh">Aktualisieren</button>'+(u.admin?'<button id="comInvite">＋ Einladung (QR)</button><button id="comAdmin">🔒 Verwaltung</button>':'')+'</div>';
  h+='<div class="row"><span>Gerät anmelden (Code vom TV):</span><input id="comPairIn" maxlength="8" placeholder="CODE" style="font-size:1.2rem;padding:.4rem;width:9rem;text-transform:uppercase"><button id="comPairApprove">Bestätigen</button></div>';
  if(COM.invite)h+='<div class="qrwrap" id="comInvBox"><canvas id="comInvQr"></canvas><div class="qrtxt"><p>Einladung: Mit der Handy-Kamera scannen, Namen eingeben, fertig.</p><p>Code: <b id="comInvCodeTxt">'+comEsc(COM.invite.code)+'</b> '+comCopyBtn('code','comInvCodeTxt')+'</p><p class="qrurl"><span id="comInvLinkTxt">'+comEsc(COM.invite.link)+'</span></p><p>'+comCopyBtn('link','comInvLinkTxt')+'</p></div></div>';
  if(COM.adm&&u.admin)h+=comAdminHtml();
  if(COM.msg)h+='<p class="note">'+comEsc(COM.msg)+'</p>';
  h+='<div id="stravaCard"></div>';
  h+='<h2>Rangliste <button data-comper="week" class="'+(COM.period==='week'?'go':'')+'">Woche</button> <button data-comper="month" class="'+(COM.period==='month'?'go':'')+'">Monat</button></h2>';
  h+=COM.board?'<table class="comtab"><tr><th>#</th><th>Name</th><th>Fahrten</th><th>km</th><th>Zeit</th><th>Hm</th><th>TSS</th></tr>'+COM.board.rows.map(function(r,i){return '<tr'+(u.id===r.user_id?' style="color:#ff8a1f;font-weight:700"':'')+'><td>'+(i+1)+'</td><td>'+comEsc(r.name)+'</td><td>'+r.rides+'</td><td>'+(r.dist/1000).toFixed(1)+'</td><td>'+fmtT(r.t)+'</td><td>'+r.elev+'</td><td>'+r.tss+'</td></tr>'}).join('')+'</table>':'<p class="mut">Lade …</p>';
  h+='<h2>Feed</h2>';
  h+=COM.feed?(COM.feed.rides.length?COM.feed.rides.map(function(r){return '<div class="comfeed"><b>'+comEsc(r.name)+'</b> · '+new Date(r.date).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+' · '+comEsc(r.route||'')+'<br>'+comFmtD(r.dist)+' · '+fmtT(r.t)+' · '+r.elev+' Hm · Ø '+r.avg_p+' W'+(r.np?' · NP '+r.np+' W':'')+'</div>'}).join(''):'<p class="mut">Noch keine Fahrten.</p>'):'<p class="mut">Lade …</p>';
  h+='<div class="row" style="margin-top:1rem"><button id="comLogout">Auf diesem Gerät abmelden</button></div>'}
 if(COM.srvAsk)h='<div class="note" id="comSrvAsk">Der Link verweist auf einen anderen Server: <b>'+comEsc(COM.srvAsk)+'</b><br>Nur wechseln, wenn du diesem Server vertraust. Du wirst hier abgemeldet. <button id="comSrvYes" class="go">Wechseln</button> <button id="comSrvNo">Nein</button></div>'+h;
 el.innerHTML=h;
 if(COM.pair&&$('#comQr'))try{QRC.draw($('#comQr'),COM.pair.link)}catch(e){}
 if(COM.invite&&$('#comInvQr'))try{QRC.draw($('#comInvQr'),COM.invite.link)}catch(e){}
 if(c.token&&!COM.feed)comLoad()}
function comJoinHtml(c){return '<div class="row" id="comJoinRow"><input id="comCode" maxlength="8" placeholder="Einladungscode" value="'+comEsc(COM.joinCode||'')+'" style="font-size:1.1rem;padding:.4rem;width:12rem;text-transform:uppercase"><input id="comName" maxlength="24" placeholder="Dein Name" style="font-size:1.1rem;padding:.4rem;width:12rem"><button id="comJoin" class="go">Beitreten</button></div>'}
var COMLOAD=0;
function comReloadAfterSync(){
 /* Nach Login: Community-Sync und Strava-Catch-up sofort anstossen (Catch-up-Grenze bleibt) */
 syncFull(false).then(function(){
  COM.feed=null;COM.board=null;
  if(typeof STRAVA!=='undefined'){STRAVA.loaded=false;STRAVA.loading=false}
  if(typeof stravaCatchUpAndFlush==='function')stravaCatchUpAndFlush();
  else if(typeof stravaLoadStatus==='function')stravaLoadStatus();
  if(curScreen==='community')comRender();
 });
}
function comLoad(){if(!comOn())return;var seq=++COMLOAD;Promise.all([comApi('/api/feed'),comApi('/api/leaderboard?period='+COM.period)]).then(function(a){if(seq!==COMLOAD)return;COM.feed=a[0];COM.board=a[1];var c=comCfg();c.err='';comSave(c);if(curScreen==='community')comRender()},function(e){if(seq!==COMLOAD)return;if(e.status===401){var c=comCfg();delete c.token;comSave(c);if(comNeedsGate())show('community')}COM.msg=e.message;if(curScreen==='community'){COM.feed={rides:[]};COM.board={rows:[]};comRender();COM.feed=null;COM.board=null}})}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var id=b.id;
 if(b.dataset.comcopy){comCopyClick(b);return}
 if(id==='toCom'){COM.feed=null;COM.msg='';show('community');return}
 if(id==='comUrlSave'){comSetUrl($('#comUrl').value);comRender();return}
 if(id==='comUrlSelf'){var c=comCfg();delete c.noSelf;comSave(c);COM.selfChecked=false;comEnsureSelfUrl().then(function(){comRender()});return}
 if(id==='comUrlClear'){if(comServeApp()){toast('Auf diesem Server brauchst du eine Einladung',3500);return}comSetUrl('');COM.selfChecked=true;comRender();return}
 if(id==='comSrvYes'){comSetUrl(COM.srvAsk);COM.srvAsk=null;comRender();return}
 if(id==='comPairNo'){COM.pairCode=null;comRender();return}
 if(id==='comSrvNo'){COM.srvAsk=null;COM.joinCode=null;COM.pairCode=null;comRender();return}
 if(id==='comJoin'){comJoin();return}
 if(id==='comRecoverGo'){comRecover();return}
 if(id==='comAdmin'){comAdminLoad();return}
 if(id==='comAdmClose'){COM.adm=null;comRender();return}
 if(b.dataset.adm){var k=b.dataset.adm,bid=+b.dataset.id,q={user:['Dieses Mitglied samt Fahrten entfernen?','/api/admin/remove'],dev:['Dieses Gerät abmelden?','/api/admin/remove-device'],inv:['Diese Einladung widerrufen?','/api/admin/revoke']}[k];if(!q||!confirm(q[0]))return;comApi(q[1],{body:{id:bid}}).then(function(){toast('Erledigt');comAdminLoad()},function(e){toast(e.message,4000)});return}
 if(id==='comPairBtn'){comPairStart();return}
 if(id==='comPairApprove'||id==='comPairOk'){comPairApprove(false);return}
 if(id==='comSync'){comSync(true).then(function(){COM.feed=null;comLoad()});return}
 if(id==='comRefresh'){COM.feed=null;comLoad();return}
 if(id==='comLogout'){comLogout();return}
 if(id==='comInvite'){comApi('/api/admin/invite',{method:'POST',body:{}}).then(function(j){COM.invite=j;comRender()},function(e){toast(e.message,4000)});return}
 if(b.dataset.comper){COM.period=b.dataset.comper;COM.board=null;comApi('/api/leaderboard?period='+COM.period).then(function(j){COM.board=j;comRender()},function(){});return}});
var _show12=show;show=function(id){
 /* v0.16.117: Serverdaten-Zugang bleibt trotz Einladungspflicht erreichbar (UI erst in 29-serverdaten.js) */
 if((comNeedsGate()||(comMaybeGate()&&!COM.selfChecked))&&id!=='community'&&id!=='serverdaten'){id='community'}
 _show12(id);
 if(id==='community'){comRender();comEnsureSelfUrl().then(function(got){if(comNeedsGate()){if(curScreen!=='community')_show12('community');comRender()}else if(got||comCfg().url)comRender()})}
};
var _goBackCom=goBack;goBack=function(){if(comNeedsGate()&&curScreen==='community')return;if(curScreen==='serverdaten'){if(comNeedsGate())show('community');else show('home');return}_goBackCom()};

Object.assign(window.VT,M5API);if(typeof M6API!=='undefined')Object.assign(window.VT,M6API);Object.assign(window.VT,V7API);Object.assign(window.VT,V8API);Object.assign(window.VT,V9API);
/* Boot: bei SERVE_APP / spekulativ zuerst Einstieg, sonst Startseite – Serverdaten-URL ausnehmen */
var sdBoot=!!(typeof Q!=='undefined'&&Q.get&&(Q.get('serverdaten')==='1'||Q.get('serverdaten')==='true'));
show(sdBoot?'serverdaten':(comMaybeGate()?'community':'home'));
comHandleUrl();
comEnsureSelfUrl().then(function(){
 if(curScreen==='serverdaten')return;
 if(comNeedsGate())show('community');
 else if(curScreen==='community'&&!COM.joinCode&&!COM.recoverCode&&!COM.pairCode&&!comOn()){
  /* Statische App / kein SERVE_APP: nach Fehlprobe zur Startseite */
  if(!comCfg().url)show('home');else comRender();
 }else if(curScreen==='community')comRender();
 /* Assistent erst nach der Health-Probe: der 50-ms-Start kann noch in der spekulativen Sperre liegen */
 if(typeof wzMaybeOpen==='function')wzMaybeOpen();
});
if(Q.get('start')&&!comNeedsGate()&&!comMaybeGate()&&!sdBoot){var a=Q.get('start').split(':');startRide({mode:a[0],route:a[2]||'coast',wo:a[1]})}

