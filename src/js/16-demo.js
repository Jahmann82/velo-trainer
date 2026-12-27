/* ========== v0.16.1: Demo-Modus (fährt von selbst, ohne Sensoren, wird nicht gespeichert) ========== */
/* v0.16.67: eigene Demo-Route wählen (alle Setup-Routen), ohne echte Fahrt zu starten */
var DEMO={on:false,kmh:25,prev:null,route:null};
function demoRouteId(){
 var saved=load('vt.demoRoute',null);
 if(typeof saved==='string'&&ROUTES[saved])return saved;
 if(DEMO.route&&ROUTES[DEMO.route])return DEMO.route;
 if(SEL.route&&ROUTES[SEL.route])return SEL.route;
 return ROUTES.coast?'coast':Object.keys(ROUTES)[0];
}
function demoSetRoute(id){
 if(!id||!ROUTES[id])return;
 DEMO.route=id;save('vt.demoRoute',id);
}
function demoPickOpen(){
 var el=$('#demoPick');if(!el){demoStart();return}
 var cur=demoRouteId();
 $('#demoPickList').innerHTML=Object.keys(ROUTES).map(function(k){
  var r=ROUTES[k],sel=k===cur;
  return '<button type="button" class="opt'+(sel?' sel':'')+'" data-demo-route="'+escHtml(k)+'" aria-pressed="'+sel+'">'+escHtml(r.name)+'<small>'+escHtml(r.desc)+'</small></button>';
 }).join('');
 el.classList.add('open');el.setAttribute('aria-hidden','false');
 var go=$('#demoPickGo');if(go)go.focus();
}
function demoPickClose(){
 var el=$('#demoPick');if(!el)return;
 el.classList.remove('open');el.setAttribute('aria-hidden','true');
}
function demoFeed(){if(!DEMO.on)return;var paused=R&&R.paused,k=DEMO.kmh;
 var p=paused?0:Math.round(S.ftp*(.35+k/50));
 feed('power','sim',p);feed('cad','sim',paused?0:Math.round(68+k*.45));
 var th=95+k*1.1;sim.hr+=(th-sim.hr)*.04;feed('hr','sim',Math.round(sim.hr));feed('bal','sim',50)}
function demoStart(routeId){if(R)return;
 var rid=(typeof routeId==='string'&&ROUTES[routeId])?routeId:demoRouteId();
 demoSetRoute(rid);demoPickClose();
 DEMO.prev={on:sim.on,auto:sim.auto};DEMO.on=true;document.body.classList.add('demo');
 startRide({mode:'free',route:rid,demo:true});if(R)R.v=DEMO.kmh/3.6;demoSync()}
function demoLeave(){if(!DEMO.on)return;DEMO.on=false;document.body.classList.remove('demo');
 if(DEMO.prev){sim.on=DEMO.prev.on;sim.auto=DEMO.prev.auto;DEMO.prev=null}['power','cad','hr','bal'].forEach(function(k){delete SRC[k].sim})}
function demoSync(){var b=$('#demoPause');if(b&&R)b.textContent=R.paused?'▶':'⏸';$('#demoKmh').textContent=DEMO.kmh+' km/h'}
var _simFeed161=simFeed;simFeed=function(dt){if(DEMO.on){demoFeed();return}_simFeed161(dt)};
var _endRide161=endRide;endRide=function(keep){_endRide161(keep);if(!R)demoLeave()};
var _pause161=pause;pause=function(on){_pause161(on);if(DEMO.on)demoSync()};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;
 if(b.id==='demoBtn'){demoPickOpen();return}
 if(b.id==='demoPickClose'||b.id==='demoPickCancel'){demoPickClose();return}
 if(b.id==='demoPickGo'){demoStart(demoRouteId());return}
 if(b.hasAttribute('data-demo-route')){
  var rid=b.getAttribute('data-demo-route');
  demoSetRoute(rid);
  var list=$('#demoPickList');if(list)Array.prototype.forEach.call(list.querySelectorAll('[data-demo-route]'),function(x){
   var on=x.getAttribute('data-demo-route')===rid;x.classList.toggle('sel',on);x.setAttribute('aria-pressed',on?'true':'false');
  });
  return;
 }
 if(b.id==='demoPause'&&R){pause(!R.paused);return}
 if(b.id==='demoEnd'&&R){endRide(false);return}});
/* v0.16.3: Im Demo-Modus beendet jeder Endweg direkt ohne Speichern/Nachfrage */
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b||!R||!(DEMO.on||(R.cfg&&R.cfg.demo)))return;var a=b.dataset.act;
 if(a==='demoquit'||a==='endsave'||a==='enddiscard'){e.stopImmediatePropagation();e.preventDefault();endRide(false)}},true);
$('#demoSpd').addEventListener('input',function(){DEMO.kmh=clamp(+this.value,10,50);demoSync()});
document.addEventListener('keydown',function(e){
 if(e.key==='Escape'&&$('#demoPick')&&$('#demoPick').classList.contains('open')){e.preventDefault();demoPickClose()}
});
