
/* ========== v0.12 Community (optional, nur wenn eine Server-URL eingetragen ist) ========== */
var COM={busy:false,feed:null,board:null,period:'week',pair:null,pairT:null,msg:''};
function comCfg(){return load('vt.com',{})}
function comSave(c){save('vt.com',c)}
function comOn(){var c=comCfg();return !!(c.url&&c.token)}
function comEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function comNormUrl(u){u=String(u||'').trim().replace(/\/+$/,'');if(u&&!/^https?:\/\//i.test(u))u='https://'+u;return u}
function comMixed(u){return location.protocol==='https:'&&/^http:\/\//i.test(u)&&!/^http:\/\/(localhost|127\.)/.test(u)}
function comApi(p,opt){opt=opt||{};var c=comCfg();if(!c.url)return Promise.reject(new Error('Kein Server eingetragen'));
 var h={'Content-Type':'application/json'};if(c.token&&!opt.noAuth)h.Authorization='Bearer '+c.token;
 var ctl=typeof AbortController!=='undefined'?new AbortController():null,to=ctl?setTimeout(function(){ctl.abort()},opt.timeout||10000):null;
 return fetch(c.url+p,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined,signal:ctl?ctl.signal:undefined,cache:'no-store'}).then(function(r){if(to)clearTimeout(to);return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.error||('Fehler '+r.status));e.status=r.status;throw e}return j})},function(e){if(to)clearTimeout(to);var er=new Error(comMixed(c.url)?'Server nicht erreichbar: Die https-App kann keinen http-Server aufrufen (Mixed Content). Siehe Server-Anleitung.':'Server nicht erreichbar');er.net=true;throw er})}
function comRidePayload(r){return {id:r.id||('d'+Date.parse(r.date)),date:r.date,route:r.route,mode:r.mode,t:r.t,dist:r.dist,elev:r.elev,avgP:r.avgP,np:r.np,tss:r.tss,avgHr:r.avgHr}}
function comSync(manual){var c=comCfg();if(!comOn())return Promise.resolve(null);var sent=c.sent||{},rides=load('vt.rides',[]).filter(function(r){return r.id&&!sent[r.id]});
 if(!rides.length){if(manual)toast('Alle Fahrten sind schon hochgeladen');return Promise.resolve({added:0})}
 return comApi('/api/rides',{body:{rides:rides.map(comRidePayload)}}).then(function(j){c=comCfg();c.sent=c.sent||{};rides.forEach(function(r){c.sent[r.id]=1});c.lastSync=Date.now();c.err='';comSave(c);if(manual)toast('Hochgeladen: '+j.added+' neu, '+j.dup+' schon vorhanden');return j},
 function(e){c=comCfg();c.err=e.message;comSave(c);if(manual||e.status===401)toast(e.status===401?'Community: Anmeldung ungültig – bitte neu anmelden':e.message,4000);if(e.status===401){c=comCfg();delete c.token;comSave(c)}return null})}
var _endRide12=endRide;endRide=function(keep){var had=!!R;var r=_endRide12.apply(this,arguments);if(had&&keep&&comOn())setTimeout(function(){comSync(false)},300);return r};
/* URL-Parameter: ?join=CODE&srv=URL (Einladung) bzw. ?pair=CODE&srv=URL (TV-Anmeldung bestätigen) */
function comHandleUrl(){var join=Q.get('join'),pair=Q.get('pair'),srv=Q.get('srv');if(!join&&!pair&&!srv)return;
 if(srv){var c=comCfg();c.url=comNormUrl(srv);comSave(c)}
 try{history.replaceState(null,'',location.pathname+(Q.get('tv')?'?tv=1':''))}catch(e){}
 if(join){COM.joinCode=String(join).toUpperCase().slice(0,20);show('community');return}
 if(pair){COM.pairCode=String(pair).toUpperCase().slice(0,20);show('community');return}}
function comJoin(){var n=($('#comName')||{}).value||'',code=(($('#comCode')||{}).value||COM.joinCode||'').trim();if(!n.trim()){toast('Bitte einen Namen eingeben');return}
 comApi('/api/join',{method:'POST',noAuth:true,body:{code:code,name:n,label:navigator.userAgent.indexOf('Android')>=0?'Handy':'Browser'}}).then(function(j){var c=comCfg();c.token=j.token;c.user=j.user;c.sent={};comSave(c);COM.joinCode=null;toast('Willkommen, '+j.user.name+'!');comSync(false).then(comRender);comRender()},function(e){toast(e.message,4000)})}
function comPairStart(){comApi('/api/pair/start',{method:'POST',noAuth:true,body:{label:'TV/PC'}}).then(function(j){COM.pair=j;comRender();clearInterval(COM.pairT);
  COM.pairT=setInterval(function(){comApi('/api/pair/poll',{method:'POST',noAuth:true,body:{code:j.code,secret:j.secret}}).then(function(p){if(p.status==='ok'){clearInterval(COM.pairT);var c=comCfg();c.token=p.token;c.user=p.user;c.sent={};comSave(c);COM.pair=null;toast('Angemeldet als '+p.user.name);comSync(false).then(comRender);comRender()}else if(p.status==='expired'||p.status==='claimed'){clearInterval(COM.pairT);COM.pair=null;COM.msg='Code abgelaufen – bitte neu starten';comRender()}},function(){})},2000)},function(e){toast(e.message,4000)})}
function comPairApprove(){var code=(($('#comPairIn')||{}).value||COM.pairCode||'').trim();comApi('/api/pair/approve',{body:{code:code}}).then(function(){COM.pairCode=null;COM.msg='✓ Bestätigt – das andere Gerät ist jetzt angemeldet.';toast('Gerät angemeldet');comRender()},function(e){toast(e.message,4000)})}
function comLogout(){var c=comCfg();comApi('/api/logout',{method:'POST'}).catch(function(){});delete c.token;delete c.user;comSave(c);comRender()}
function comFmtD(m){return (m/1000).toFixed(1)+' km'}
function comRender(){var el=$('#comBody');if(!el)return;var c=comCfg(),h='';
 if(!c.url){h='<p>Die Community ist optional. Trag die Adresse deines Community-Servers ein oder scanne einen Einladungs-QR-Code. Ohne Server bleibt alles wie bisher offline.</p><div class="row"><input id="comUrl" placeholder="https://…" style="font-size:1.1rem;padding:.4rem;width:20rem"><button id="comUrlSave" class="go">Speichern</button></div>'}
 else if(COM.joinCode||(!c.token&&COM.joinCode)){h=comJoinHtml(c)}
 else if(!c.token){h='<p>Server: <b>'+comEsc(c.url)+'</b></p>';
  if(COM.pairCode)h+='<div class="note">Dieser Code ist für die Anmeldung eines anderen Geräts. Melde dich zuerst auf diesem Gerät mit einer Einladung an.</div>';
  if(comMixed(c.url))h+='<div class="note">Achtung: Diese Seite läuft über https, der Server über http. Der Browser blockiert das (Mixed Content). Lösung: Server per https erreichbar machen oder die App vom Server selbst laden (siehe server/README.md).</div>';
  h+='<h2>Neu hier? Mit Einladung beitreten</h2>'+comJoinHtml(c);
  h+='<h2>Schon angemeldet auf dem Handy? Per QR anmelden</h2>';
  if(!COM.pair)h+='<button id="comPairBtn" class="go">QR-Code zum Anmelden zeigen</button>';
  else h+='<div class="qrwrap"><canvas id="comQr"></canvas><div class="qrtxt"><p>Mit dem angemeldeten Handy scannen und bestätigen.</p><p>Oder in der Handy-App: Community → «Gerät anmelden» → Code <b style="font-size:1.6rem;letter-spacing:.15em">'+comEsc(COM.pair.code)+'</b></p><p class="mut">Gültig 5 Minuten. Warte auf Bestätigung …</p></div></div>';
  h+='<div class="row" style="margin-top:1rem"><button id="comUrlClear">Andere Server-Adresse</button></div>'}
 else{var u=c.user||{};h='<p>Angemeldet als <b>'+comEsc(u.name||'?')+'</b> · Server: <span class="mut">'+comEsc(c.url)+'</span>'+(c.err?' · <span style="color:#ffb35c">'+comEsc(c.err)+'</span>':'')+'</p>';
  if(COM.pairCode)h+='<div class="note" id="comPairAsk">Gerät mit Code <b>'+comEsc(COM.pairCode)+'</b> anmelden? <button id="comPairOk" class="go">Bestätigen</button></div>';
  h+='<div class="row"><button id="comSync" class="go">↻ Fahrten hochladen</button><button id="comRefresh">Aktualisieren</button>'+(u.admin?'<button id="comInvite">＋ Einladung (QR)</button>':'')+'</div>';
  h+='<div class="row"><span>Gerät anmelden (Code vom TV):</span><input id="comPairIn" maxlength="8" placeholder="CODE" style="font-size:1.2rem;padding:.4rem;width:9rem;text-transform:uppercase"><button id="comPairApprove">Bestätigen</button></div>';
  if(COM.invite)h+='<div class="qrwrap" id="comInvBox"><canvas id="comInvQr"></canvas><div class="qrtxt"><p>Einladung: Mit der Handy-Kamera scannen, Namen eingeben, fertig.</p><p>Code: <b>'+comEsc(COM.invite.code)+'</b></p><p class="qrurl">'+comEsc(COM.invite.link)+'</p></div></div>';
  if(COM.msg)h+='<p class="note">'+comEsc(COM.msg)+'</p>';
  h+='<h2>Rangliste <button data-comper="week" class="'+(COM.period==='week'?'go':'')+'">Woche</button> <button data-comper="month" class="'+(COM.period==='month'?'go':'')+'">Monat</button></h2>';
  h+=COM.board?'<table class="comtab"><tr><th>#</th><th>Name</th><th>Fahrten</th><th>km</th><th>Zeit</th><th>Hm</th><th>TSS</th></tr>'+COM.board.rows.map(function(r,i){return '<tr'+(u.id===r.user_id?' style="color:#ff8a1f;font-weight:700"':'')+'><td>'+(i+1)+'</td><td>'+comEsc(r.name)+'</td><td>'+r.rides+'</td><td>'+(r.dist/1000).toFixed(1)+'</td><td>'+fmtT(r.t)+'</td><td>'+r.elev+'</td><td>'+r.tss+'</td></tr>'}).join('')+'</table>':'<p class="mut">Lade …</p>';
  h+='<h2>Feed</h2>';
  h+=COM.feed?(COM.feed.rides.length?COM.feed.rides.map(function(r){return '<div class="comfeed"><b>'+comEsc(r.name)+'</b> · '+new Date(r.date).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})+' · '+comEsc(r.route||'')+'<br>'+comFmtD(r.dist)+' · '+fmtT(r.t)+' · '+r.elev+' Hm · Ø '+r.avg_p+' W'+(r.np?' · NP '+r.np+' W':'')+'</div>'}).join(''):'<p class="mut">Noch keine Fahrten.</p>'):'<p class="mut">Lade …</p>';
  h+='<div class="row" style="margin-top:1rem"><button id="comLogout">Auf diesem Gerät abmelden</button></div>'}
 el.innerHTML=h;
 if(COM.pair&&$('#comQr'))try{QRC.draw($('#comQr'),COM.pair.link)}catch(e){}
 if(COM.invite&&$('#comInvQr'))try{QRC.draw($('#comInvQr'),COM.invite.link)}catch(e){}
 if(c.token&&!COM.feed)comLoad()}
function comJoinHtml(c){return '<div class="row"><input id="comCode" maxlength="8" placeholder="Einladungscode" value="'+comEsc(COM.joinCode||'')+'" style="font-size:1.1rem;padding:.4rem;width:12rem;text-transform:uppercase"><input id="comName" maxlength="24" placeholder="Dein Name" style="font-size:1.1rem;padding:.4rem;width:12rem"><button id="comJoin" class="go">Beitreten</button></div>'}
function comLoad(){if(!comOn())return;Promise.all([comApi('/api/feed'),comApi('/api/leaderboard?period='+COM.period)]).then(function(a){COM.feed=a[0];COM.board=a[1];var c=comCfg();c.err='';comSave(c);if(curScreen==='community')comRender()},function(e){if(e.status===401){var c=comCfg();delete c.token;comSave(c)}COM.msg=e.message;if(curScreen==='community'){COM.feed={rides:[]};COM.board={rows:[]};comRender();COM.feed=null;COM.board=null}})}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var id=b.id;
 if(id==='toCom'){COM.feed=null;COM.msg='';show('community');return}
 if(id==='comUrlSave'){var c=comCfg();c.url=comNormUrl($('#comUrl').value);comSave(c);comRender();return}
 if(id==='comUrlClear'){var c2=comCfg();delete c2.url;comSave(c2);comRender();return}
 if(id==='comJoin'){comJoin();return}
 if(id==='comPairBtn'){comPairStart();return}
 if(id==='comPairApprove'||id==='comPairOk'){comPairApprove();return}
 if(id==='comSync'){comSync(true).then(function(){COM.feed=null;comLoad()});return}
 if(id==='comRefresh'){COM.feed=null;comLoad();return}
 if(id==='comLogout'){comLogout();return}
 if(id==='comInvite'){comApi('/api/admin/invite',{method:'POST',body:{}}).then(function(j){COM.invite=j;comRender()},function(e){toast(e.message,4000)});return}
 if(b.dataset.comper){COM.period=b.dataset.comper;COM.board=null;comApi('/api/leaderboard?period='+COM.period).then(function(j){COM.board=j;comRender()},function(){});return}});
var _show12=show;show=function(id){_show12(id);if(id==='community')comRender()};
