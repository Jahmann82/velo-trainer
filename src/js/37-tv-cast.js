/* v0.17.14: TV-Cast – Handy sendet Fahrtzustand, TV zeichnet 3D lokal */
var CAST_RECEIVER_APP_ID=''; /* leer bis zur Cast-Console-Registrierung; siehe docs/CAST.md */
var TVCAST={rx:typeof tvCastIsRx==='function'&&tvCastIsRx(),hostTok:'',viewTok:'',code:'',seq:0,timer:null,pollT:null,last:null,base:'',present:null,alive:0,viewers:0};
function tvCastBaseGuess(){
 var c=typeof comCfg==='function'?comCfg():{};
 if(c&&c.url)return String(c.url).replace(/\/+$/,'');
 try{if(location.origin&&location.origin!=='null')return location.origin}catch(e){}
 return 'https://indoorwatt.jahmann.ch';
}
function tvCastPageUrl(code){
 var origin='https://indoorwatt.jahmann.ch';
 try{if(location.origin&&location.origin!=='null'&&/^https?:/.test(location.origin))origin=location.origin}catch(e){}
 var u=origin.replace(/\/+$/,'')+'/tv';
 if(code)u+='?code='+encodeURIComponent(code);
 return u;
}
function tvCastApi(path,opt){
 opt=opt||{};var h={'Content-Type':'application/json'};
 if(opt.token)h.Authorization='Bearer '+opt.token;
 var ctl=typeof AbortController!=='undefined'?new AbortController():null,to=ctl?setTimeout(function(){ctl.abort()},opt.timeout||8000):null;
 return fetch(tvCastBaseGuess()+path,{method:opt.method||(opt.body?'POST':'GET'),headers:h,body:opt.body?JSON.stringify(opt.body):undefined,signal:ctl?ctl.signal:undefined,cache:'no-store'}).then(function(r){
  if(to)clearTimeout(to);
  return r.json().catch(function(){return {}}).then(function(j){if(!r.ok){var e=new Error(j.error||('Fehler '+r.status));e.status=r.status;throw e}return j});
 },function(e){if(to)clearTimeout(to);throw e});
}
function tvCastState(){
 if(!R)return null;
 var tg=typeof curTarget==='function'?curTarget():{};
 var bots=(R.bots||[]).map(function(b){return {n:b.name,c:b.col,dist:b.dist,p:b.p,v:b.v}});
 return {route:(R.route&&R.route.id)||'coast',mode:(R.cfg&&R.cfg.mode)||'free',wo:(R.wo&&R.wo.def&&(R.wo.def.id||R.wo.def.name))||'',
  s:R.s,dist:R.dist,t:R.t,v:R.v,power:cur('power').v,cad:cur('cad').v,hr:cur('hr').v,paused:!!R.paused,ended:!!R.ended,
  seg:($('#hSegName')&&$('#hSegName').textContent)||'',target:tg.p||0,woI:R.wo?R.wo.i:0,woT:R.wo?R.wo.t:0,
  tod:SEL&&SEL.tod||'',wx:SEL&&SEL.wx||'',bots:bots};
}
function tvCastWake(){try{if(typeof wlGet==='function')wlGet()}catch(e){}}
function tvCastStopTimers(){if(TVCAST.timer){clearInterval(TVCAST.timer);TVCAST.timer=null}if(TVCAST.pollT){clearInterval(TVCAST.pollT);TVCAST.pollT=null}}
function tvCastHostPush(){
 if(!TVCAST.hostTok)return;
 var st=tvCastState();
 if(!st){tvCastApi('/api/tv/beat',{method:'POST',token:TVCAST.hostTok,body:{}}).then(function(j){TVCAST.viewers=j.viewers||0;tvCastStat()}).catch(function(){tvCastStat('Verbindung unterbrochen – neuer Versuch')});return}
 tvCastApi('/api/tv/push',{method:'POST',token:TVCAST.hostTok,body:{state:st}}).then(function(j){TVCAST.viewers=j.viewers||0;TVCAST.alive=Date.now();tvCastStat()}).catch(function(){tvCastStat('Verbindung unterbrochen – neuer Versuch')});
}
function tvCastStat(msg){
 var el=$('#tvCastStat');if(!el)return;
 if(msg){el.textContent=msg;return}
 el.textContent=TVCAST.viewers?'Fernseher verbunden.':'Warte auf den Fernseher …';
}
function tvCastShowDlg(){
 var d=$('#tvCastDlg');if(!d)return;d.hidden=false;
 $('#tvCastCode').textContent=TVCAST.code||'······';
 var url=tvCastPageUrl(TVCAST.code);$('#tvCastUrl').textContent=url;
 try{if(typeof QRC!=='undefined'&&QRC.draw)$('#tvCastQr')&&QRC.draw($('#tvCastQr'),url,220)}catch(e){}
 tvCastStat();
}
function tvCastHideDlg(){var d=$('#tvCastDlg');if(d)d.hidden=true}
function tvCastEnsureHost(){
 if(TVCAST.hostTok&&TVCAST.code)return Promise.resolve(TVCAST);
 return tvCastApi('/api/tv/create',{method:'POST',body:{}}).then(function(j){
  TVCAST.hostTok=j.hostToken;TVCAST.code=j.code;TVCAST.seq=0;
  try{sessionStorage.setItem('iw.tv.host',JSON.stringify({tok:TVCAST.hostTok,code:TVCAST.code}))}catch(e){}
  if(!TVCAST.timer)TVCAST.timer=setInterval(tvCastHostPush,250);
  tvCastHostPush();tvCastWake();return TVCAST;
 });
}
function tvCastEndHost(){
 var tok=TVCAST.hostTok;tvCastStopTimers();TVCAST.hostTok='';TVCAST.code='';TVCAST.viewers=0;
 try{sessionStorage.removeItem('iw.tv.host')}catch(e){}
 if(tok)tvCastApi('/api/tv/end',{method:'POST',token:tok,body:{}}).catch(function(){});
 tvCastHideDlg();
}
function tvCastTryPresent(){
 var url=tvCastPageUrl(TVCAST.code);
 var tryCast=function(){
  if(CAST_RECEIVER_APP_ID&&window.cast&&cast.framework){
   try{
    cast.framework.CastContext.getInstance().setOptions({receiverApplicationId:CAST_RECEIVER_APP_ID,autoJoinPolicy:chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED});
    return cast.framework.CastContext.getInstance().requestSession().then(function(){return true},function(){return false});
   }catch(e){return Promise.resolve(false)}
  }
  return Promise.resolve(false);
 };
 var tryPres=function(){
  if(!window.PresentationRequest||!navigator.presentation)return Promise.resolve(false);
  var urls=[url];if(CAST_RECEIVER_APP_ID)urls.unshift('cast:'+CAST_RECEIVER_APP_ID);
  try{var req=new PresentationRequest(urls);return req.start().then(function(conn){TVCAST.present=conn;return true},function(){return false})}catch(e){return Promise.resolve(false)}
 };
 return tryCast().then(function(ok){return ok?true:tryPres()});
}
function tvCastLoadSdk(){
 if(!CAST_RECEIVER_APP_ID||window.__onGCastApiAvailable)return;
 window.__onGCastApiAvailable=function(ok){if(!ok)return};
 var s=document.createElement('script');s.src='https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1';s.async=true;document.head.appendChild(s);
}
function tvCastOpen(){
 if(TVCAST.rx)return;
 tvCastEnsureHost().then(function(){
  tvCastShowDlg();
  tvCastTryPresent().then(function(ok){if(ok)tvCastStat('Präsentation gestartet. Falls der TV den Code braucht, steht er oben.')});
 }).catch(function(e){toast((e&&e.message)||'TV-Server nicht erreichbar',3500)});
}
function tvCastApplyLatest(){
 var st=TVCAST.last;if(!st)return;
 if(!R||R.ended||(R.route&&R.route.id)!==st.route){
  var cfg={mode:st.mode||'free',route:ROUTES[st.route]?st.route:'coast',demo:true};
  if(st.wo)cfg.wo=st.wo;
  startRide(cfg);if(R){R.cd=0;R.paused=!!st.paused}
 }
 if(!R)return;
 R.s=st.s;R.dist=st.dist;R.t=st.t;R.v=st.v;R.paused=!!st.paused;
 if(st.tod&&SEL)SEL.tod=st.tod;if(st.wx&&SEL)SEL.wx=st.wx;
 feed('power','tv',st.power);feed('cad','tv',st.cad);if(st.hr>0)feed('hr','tv',st.hr);
 R.pw=R.pw||[];R.pw.push(st.power);if(R.pw.length>30)R.pw.shift();
 if(R.wo&&st.woI!=null){R.wo.i=st.woI;R.wo.t=st.woT||0}
 if(st.bots&&st.bots.length){
  if(!R.bots||R.bots.length!==st.bots.length){
   R.bots=st.bots.map(function(b,i){return {name:b.n||('Fahrer '+(i+1)),col:b.c||'#fff',base:b.p||100,mass:75,bw:70,dist:b.dist,v:b.v||0,lane:0,phase:0,ph:0,p:b.p||0}});
  }else st.bots.forEach(function(b,i){var o=R.bots[i];if(!o)return;o.dist=b.dist;o.p=b.p;o.v=b.v;if(b.n)o.name=b.n;if(b.c)o.col=b.c});
 }
 if(st.ended){TVCAST.last=null;tvCastRxIdle('Fahrt beendet. Neuen Code eingeben.');}
}
function tvCastRxIdle(msg){
 TVCAST.last=null;if(R){try{endRide(false)}catch(e){R=null}}
 var rx=$('#tvRx');if(rx)rx.hidden=false;
 var lead=$('#tvRxLead');if(lead)lead.textContent=msg||'Code vom Handy eingeben oder QR scannen.';
 document.body.classList.add('tvcast');
}
function tvCastRxBanner(msg){var b=$('#tvRxBanner');if(!b)return;if(!msg){b.hidden=true;return}b.hidden=false;b.textContent=msg}
function tvCastPoll(){
 if(!TVCAST.viewTok)return;
 tvCastApi('/api/tv/poll?since='+TVCAST.seq,{token:TVCAST.viewTok,timeout:6000}).then(function(j){
  TVCAST.alive=Date.now();
  if(j.ended){tvCastRxIdle('Sitzung beendet. Neuen Code eingeben.');TVCAST.viewTok='';try{sessionStorage.removeItem('iw.tv.view')}catch(e){}return}
  if(!j.hostAlive)tvCastRxBanner('Handy kurz nicht erreichbar – warte auf Verbindung …');
  else tvCastRxBanner('');
  if(j.state){TVCAST.seq=j.seq;TVCAST.last=j.state;var rx=$('#tvRx');if(rx)rx.hidden=true;tvCastApplyLatest();if(typeof updHUD==='function')updHUD()}
 }).catch(function(e){
  if(e&&e.status===401){TVCAST.viewTok='';tvCastRxIdle('Kopplung abgelaufen. Code erneut eingeben.');return}
  tvCastRxBanner('Verbindung unterbrochen – neuer Versuch …');
 });
}
function tvCastJoin(code){
 code=String(code||'').toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,8);
 if(code.length<4){$('#tvRxStat').textContent='Bitte den Code vom Handy eingeben.';return}
 $('#tvRxStat').textContent='Verbinde …';
 tvCastApi('/api/tv/join',{method:'POST',body:{code:code}}).then(function(j){
  TVCAST.viewTok=j.viewToken;TVCAST.seq=0;TVCAST.code=code;
  try{sessionStorage.setItem('iw.tv.view',JSON.stringify({tok:TVCAST.viewTok,code:code}))}catch(e){}
  $('#tvRxStat').textContent='Verbunden. Warte auf die Fahrt …';
  if(TVCAST.pollT)clearInterval(TVCAST.pollT);
  TVCAST.pollT=setInterval(tvCastPoll,250);tvCastPoll();tvCastWake();
 }).catch(function(e){$('#tvRxStat').textContent=(e&&e.message)||'Code ungültig'});
}
function tvCastBootRx(){
 document.body.classList.add('tvcast');document.documentElement.classList.add('tv');document.body.classList.add('tv');
 S.tv=1;if(typeof tvApply==='function')tvApply();
 var rx=$('#tvRx');if(rx)rx.hidden=false;
 show('home');
 var kept=null;try{kept=JSON.parse(sessionStorage.getItem('iw.tv.view')||'null')}catch(e){}
 var code=Q.get('code')||Q.get('tvcode')||'';
 if(kept&&kept.tok){TVCAST.viewTok=kept.tok;TVCAST.code=kept.code||'';if(!TVCAST.pollT)TVCAST.pollT=setInterval(tvCastPoll,250);tvCastPoll()}
 else if(code)tvCastJoin(code);
 var form=$('#tvRxForm');if(form)form.addEventListener('submit',function(e){e.preventDefault();tvCastJoin($('#tvRxCode').value)});
 document.addEventListener('visibilitychange',function(){if(!document.hidden){tvCastWake();if(TVCAST.viewTok)tvCastPoll()}});
}
function tvCastBootHost(){
 tvCastLoadSdk();
 try{var kept=JSON.parse(sessionStorage.getItem('iw.tv.host')||'null');if(kept&&kept.tok){TVCAST.hostTok=kept.tok;TVCAST.code=kept.code||'';if(!TVCAST.timer)TVCAST.timer=setInterval(tvCastHostPush,250)}}catch(e){}
 var btn=$('#castBtn');if(btn)btn.addEventListener('click',function(e){e.preventDefault();e.stopPropagation();tvCastOpen()});
 var pc=$('#pauseCast');if(pc)pc.addEventListener('click',function(e){e.preventDefault();tvCastOpen()});
 var cl=$('#tvCastClose');if(cl)cl.addEventListener('click',tvCastHideDlg);
 var en=$('#tvCastEnd');if(en)en.addEventListener('click',tvCastEndHost);
 var pr=$('#tvCastPresent');if(pr)pr.addEventListener('click',function(){tvCastTryPresent().then(function(ok){if(!ok)tvCastStat('Präsentation hier nicht verfügbar. Code oder QR nutzen.')})});
 document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-act="tvcast"]');if(!b)return;e.preventDefault();tvCastOpen()});
 document.addEventListener('visibilitychange',function(){if(!document.hidden&&TVCAST.hostTok){tvCastWake();tvCastHostPush()}});
}
var _pauseTv=pause;pause=function(on){if(TVCAST.rx)return;_pauseTv(on)};
var _endRideTv=endRide;endRide=function(keep){if(!TVCAST.rx&&TVCAST.hostTok)tvCastEndHost();_endRideTv(keep)};
var _startRideTv=startRide;startRide=function(cfg){var r=_startRideTv(cfg);if(!TVCAST.rx&&TVCAST.hostTok){tvCastWake();tvCastHostPush()}return r};

if(TVCAST.rx)tvCastBootRx();else tvCastBootHost();
window.VT.tvCast={open:tvCastOpen,join:tvCastJoin,end:tvCastEndHost,state:function(){return TVCAST},apply:tvCastApplyLatest,isRx:function(){return TVCAST.rx}};
