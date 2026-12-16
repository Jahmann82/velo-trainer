var APP_URL='https://ronny-wullschleger.github.io/velo-trainer/';
function appUrl(){var h=location.hostname;if(location.protocol==='https:'&&h!=='localhost'&&h!=='127.0.0.1')return location.origin+location.pathname.replace(/index\.html$/,'');return APP_URL}
var INST={ev:null,done:false,last:''};
function isStandalone(){try{return matchMedia('(display-mode: standalone)').matches||navigator.standalone===true}catch(e){return false}}
function instUpd(){var h=document.getElementById('instHome');if(h)h.style.display=(INST.ev&&!isStandalone())?'':'none'}
addEventListener('beforeinstallprompt',function(e){e.preventDefault();INST.ev=e;instUpd()});
addEventListener('appinstalled',function(){INST.ev=null;INST.done=true;instUpd();instMsg('✔ App installiert – du findest sie jetzt auf dem Startbildschirm bzw. im App-Menü.');toast('✔ App installiert')});
function instMsg(t){INST.last=t;var m=document.getElementById('instMsg');if(m)m.textContent=t}
function instHint(){var ua=navigator.userAgent||'',sec=location.protocol==='https:'||location.hostname==='localhost'||location.hostname==='127.0.0.1';
 if(isStandalone()||INST.done)return '✔ Läuft bereits als installierte App.';
 if(!sec)return 'Installieren geht nur über https (Link '+APP_URL+') oder localhost.';
 if(/Android/i.test(ua))return 'Android-Chrome: Menü ⋮ oben rechts → «App installieren» bzw. «Zum Startbildschirm hinzufügen». Fehlt der Punkt: Seite einmal neu laden, kurz warten.';
 if(/iPhone|iPad/i.test(ua))return 'iPhone/iPad: Safari → Teilen ⬆ → «Zum Home-Bildschirm». (Bluetooth-Pedale gehen auf dem iPhone im Browser leider nicht.)';
 return 'Chrome am PC: Installieren-Symbol rechts in der Adressleiste (Bildschirm mit Pfeil) oder Menü ⋮ → «Velo-Trainer installieren». Am TV-PC einfacher: install-tv-pc.sh (siehe INSTALL.md).'}
function instClick(){if(INST.ev){var ev=INST.ev;INST.ev=null;instUpd();try{ev.prompt();(ev.userChoice||Promise.resolve({})).then(function(c){if(c&&c.outcome==='accepted'){INST.done=true;instMsg('✔ Wird installiert …')}else instMsg('Nicht installiert. Später wieder über diesen Knopf oder das Chrome-Menü.')})}catch(e){instMsg(instHint())}return}
 instMsg(instHint())}
function renderPhone(){var u=appUrl(),c=document.getElementById('qrC');document.getElementById('qrUrl').textContent=u;
 var lo=u!==location.origin+location.pathname.replace(/index\.html$/,'');document.getElementById('qrNote').textContent=lo?'Hinweis: Hier läuft die App lokal – der QR-Code zeigt die öffentliche Adresse (Bluetooth am Handy braucht https).':'';
 c.style.width='';var w=c.clientWidth||300;QRC.draw(c,u,Math.round(w*(devicePixelRatio||1)));c.style.width=w+'px';instMsg(INST.ev?'Knopf drücken, dann im Chrome-Dialog «Installieren».':instHint());instUpd()}
var _show9=show;show=function(id){_show9(id);if(id==='phone')renderPhone();if(id==='home')instUpd()};
document.addEventListener('click',function(e){if(e.target.closest('#toPhone'))show('phone');else if(e.target.closest('#instBtn,#instHome'))instClick()});
setTimeout(instUpd,0);
var V9API={QRC:QRC,appUrl:appUrl,INST:INST,instClick:instClick,instHint:instHint,renderPhone:renderPhone};
