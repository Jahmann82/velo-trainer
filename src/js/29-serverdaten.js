/* ========== v0.16.117 Serverdaten-Zugang (Betreiber, getrennt von Community-Admin) ========== */
/* Route: /?serverdaten=1 – Passwort nur serverseitig (ADMIN_PASSWORD), Sitzung als Bearer */
var IWSD={tok:null,users:null,msg:'',busy:false,enabled:null};
function sdEsc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
function sdTokGet(){try{return sessionStorage.getItem('iw.ops')||IWSD.tok||null}catch(e){return IWSD.tok}}
function sdTokSet(t){IWSD.tok=t||null;try{if(t)sessionStorage.setItem('iw.ops',t);else sessionStorage.removeItem('iw.ops')}catch(e){}}
function sdBase(){try{return comNormUrl(location.origin)}catch(e){return ''}}
function sdApi(p,opt){
 opt=opt||{};
 var h={'Content-Type':'application/json'},tok=sdTokGet();
 if(tok&&!opt.noAuth)h.Authorization='Bearer '+tok;
 var ctl=typeof AbortController!=='undefined'?new AbortController():null,to=ctl?setTimeout(function(){ctl.abort()},opt.timeout||12000):null;
 return fetch(sdBase()+p,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined,signal:ctl?ctl.signal:undefined,cache:'no-store'}).then(function(r){
  if(to)clearTimeout(to);
  return r.json().catch(function(){return {}}).then(function(j){
   if(!r.ok){var e=new Error(j.error||('Fehler '+r.status));e.status=r.status;throw e}
   return j;
  });
 },function(){if(to)clearTimeout(to);throw new Error('Server nicht erreichbar')});
}
function sdFmtDate(ms){try{return new Date(ms).toLocaleString('de-CH',{dateStyle:'short',timeStyle:'short'})}catch(e){return '–'}}
function sdFmtKm(m){return ((+m||0)/1000).toFixed(1)+' km'}
function sdFmtT(s){return typeof fmtT==='function'?fmtT(+s||0):((+s||0)+' s')}
function sdProbe(){
 return fetch(sdBase()+'/api/health',{cache:'no-store'}).then(function(r){return r.json().catch(function(){return null})}).then(function(j){
  IWSD.enabled=!!(j&&j.ok&&j.serverdaten);
  return IWSD.enabled;
 },function(){IWSD.enabled=false;return false});
}
function sdLoad(){
 if(!sdTokGet()){IWSD.users=null;sdRender();return}
 IWSD.busy=true;sdRender();
 sdApi('/api/serverdaten/rides').then(function(j){
  IWSD.busy=false;IWSD.users=j.users||[];IWSD.msg='';sdRender();
 },function(e){
  IWSD.busy=false;
  if(e.status===401||e.status===403){sdTokSet(null);IWSD.users=null;IWSD.msg='Sitzung abgelaufen – bitte erneut anmelden'}
  else if(e.status===503){IWSD.enabled=false;IWSD.msg=e.message;sdTokSet(null)}
  else IWSD.msg=e.message||'Laden fehlgeschlagen';
  sdRender();
 });
}
function sdLogin(){
 var inp=$('#sdPw'),pw=inp?String(inp.value||''):'';
 if(!pw){toast('Passwort eingeben');return}
 if(IWSD.busy)return;IWSD.busy=true;IWSD.msg='';sdRender();
 sdApi('/api/serverdaten/login',{method:'POST',noAuth:true,body:{password:pw}}).then(function(j){
  IWSD.busy=false;
  if(inp)inp.value='';
  sdTokSet(j.token);toast('Angemeldet');sdLoad();
 },function(e){
  IWSD.busy=false;IWSD.msg=e.message||'Anmeldung fehlgeschlagen';
  if(inp){inp.value='';inp.focus()}
  sdRender();
 });
}
function sdLogout(){
 var t=sdTokGet();
 if(t)sdApi('/api/serverdaten/logout',{method:'POST'}).catch(function(){});
 sdTokSet(null);IWSD.users=null;IWSD.msg='';sdRender();
}
function sdDelete(uid,rid){
 if(!confirm('Diese Fahrt auf dem Server löschen?\n\nSie erscheint danach als gelöscht und wird beim Sync nicht wiederhergestellt.'))return;
 if(IWSD.busy)return;IWSD.busy=true;sdRender();
 sdApi('/api/serverdaten/rides/delete',{method:'POST',body:{userId:uid,id:rid}}).then(function(j){
  IWSD.busy=false;
  toast(j.deleted?'Gelöscht':'Bereits gelöscht');
  sdLoad();
 },function(e){
  IWSD.busy=false;toast(e.message||'Löschen fehlgeschlagen',4000);sdRender();
 });
}
function sdRender(){
 if(!IWSD)return;
 var el=$('#sdBody');if(!el)return;
 var h='';
 if(IWSD.enabled===false){
  h='<p class="note">Der Serverdaten-Zugang ist auf diesem Server nicht eingerichtet (Umgebungsvariable fehlt).</p>';
  h+='<div class="row"><button type="button" data-act="back">Zurück</button></div>';
  el.innerHTML=h;return;
 }
 if(!sdTokGet()){
  h='<p class="mut">Nur für den Betreiber. Community-Login reicht hier nicht – separates Passwort nötig.</p>';
  if(IWSD.msg)h+='<p class="note">'+sdEsc(IWSD.msg)+'</p>';
  h+='<div class="row sd-login"><input id="sdPw" type="password" autocomplete="current-password" placeholder="Admin-Passwort" '+(IWSD.busy?'disabled ':'')+'style="font-size:1.15rem;padding:.55rem;width:min(18rem,70vw);min-height:44px"><button id="sdLogin" class="go"'+(IWSD.busy?' disabled':'')+'>Anmelden</button></div>';
  h+='<div class="row" style="margin-top:1rem"><button type="button" data-act="back">Zurück</button></div>';
  el.innerHTML=h;
  var pw=$('#sdPw');if(pw){pw.focus();pw.onkeydown=function(ev){if(ev.key==='Enter'){ev.preventDefault();sdLogin()}}}
  return;
 }
 h='<div class="row" style="justify-content:space-between;flex-wrap:wrap;gap:.5rem"><p class="mut" style="margin:0">Angemeldet · Fahrten nach Nutzer</p><button id="sdLogout" type="button">Abmelden</button></div>';
 if(IWSD.msg)h+='<p class="note">'+sdEsc(IWSD.msg)+'</p>';
 if(IWSD.busy&&!IWSD.users)h+='<p class="mut">Lade …</p>';
 else if(!IWSD.users||!IWSD.users.length)h+='<p class="mut">Keine Nutzer auf dem Server.</p>';
 else{
  IWSD.users.forEach(function(u){
   var active=(u.rides||[]).filter(function(r){return !r.deletedAt}).length;
   var del=(u.rides||[]).length-active;
   h+='<div class="sd-user"><h2>'+sdEsc(u.name)+(u.admin?' · Admin':'')+' <span class="mut">#'+u.id+' · '+active+' aktiv'+(del?' · '+del+' gelöscht':'')+'</span></h2>';
   if(!(u.rides&&u.rides.length))h+='<p class="mut">Keine Fahrten.</p>';
   else (u.rides||[]).forEach(function(r){
    var gone=!!r.deletedAt;
    h+='<div class="sd-ride'+(gone?' sd-gone':'')+'">';
    h+='<div class="sd-ride-main"><b>'+sdEsc(r.route||'Ohne Strecke')+'</b> · '+sdFmtDate(r.date);
    if(gone)h+=' <span class="sd-badge">gelöscht</span>';
    h+='<br>'+sdFmtKm(r.dist)+' · '+sdFmtT(r.t)+' · '+(+r.elev||0)+' Hm';
    if(r.avgP!=null)h+=' · Ø '+(+r.avgP||0)+' W';
    if(r.np)h+=' · NP '+(+r.np)+' W';
    if(r.tss)h+=' · TSS '+(+r.tss);
    if(r.avgHr)h+=' · Puls '+(+r.avgHr);
    h+='</div>';
    if(!gone)h+='<button type="button" class="sd-del" data-sd-uid="'+u.id+'" data-sd-rid="'+sdEsc(r.id)+'"'+(IWSD.busy?' disabled':'')+'>Löschen</button>';
    h+='</div>';
   });
   h+='</div>';
  });
 }
 h+='<div class="row" style="margin-top:1.2rem"><button id="sdRefresh" type="button"'+(IWSD.busy?' disabled':'')+'>Aktualisieren</button><button type="button" data-act="back">Zurück</button></div>';
 el.innerHTML=h;
}
function sdBootUi(){
 if(sdTokGet())sdLoad();
 else{
  sdRender();
  sdProbe().then(function(){if(IWSD.enabled===false)sdRender();else if(sdTokGet())sdLoad()});
 }
}
function sdHandleUrl(){
 var v=Q.get('serverdaten');
 if(v==='1'||v==='true'){
  try{history.replaceState(null,'',location.pathname+(Q.get('tv')?'?tv=1':''))}catch(e){}
  show('serverdaten');
  sdBootUi();
 }
}
document.addEventListener('click',function(e){
 var b=e.target.closest('button');if(!b)return;
 if(b.id==='sdLogin'){sdLogin();return}
 if(b.id==='sdLogout'){sdLogout();return}
 if(b.id==='sdRefresh'){sdLoad();return}
 if(b.classList.contains('sd-del')){sdDelete(+b.dataset.sdUid,b.dataset.sdRid);return}
});
var _showSd=show;show=function(id){
 _showSd(id);
 if(id==='serverdaten')sdBootUi();
};
/* Nach Community-Boot: URL öffnen bzw. UI, wenn schon auf dem Screen */
if(curScreen==='serverdaten')sdBootUi();
else sdHandleUrl();
