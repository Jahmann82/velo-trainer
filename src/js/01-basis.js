/* v0.16.47: zentrale HTML-Escape-Funktion für Text und Attribute (inkl. Anführungszeichen) */
function escHtml(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
/* ANT+-Netzwerkschlüssel: bewusst nicht im Code (öffentliches Repo). Wer ANT+ nutzt, trägt ihn unter Sensoren → Diagnose ein; er wird nur lokal gespeichert (vt.antkey). */
var ANT_NETWORK_KEY=null;

'use strict';
var $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
function clamp(v,a,b){return Math.max(a,Math.min(b,v))}
function mod(a,n){return ((a%n)+n)%n}
var Q=new URLSearchParams(location.search);
/* v0.17.14: TV-Empfänger (/tv oder ?view=tv). ?tv=1 bleibt der bestehende grosse Anzeigemodus. */
function tvCastIsRx(){try{var path=String(location.pathname||'').replace(/\/+$/,'');if(/\/tv$/i.test(path)||/\/tv\/index\.html$/i.test(path))return true;if(Q.get('view')==='tv')return true}catch(e){}return false}
var DPR=Math.min(2,window.devicePixelRatio||1);
var TS=parseFloat(Q.get('ts')||'1')||1; // Zeitraffer (nur Tests)

/* ---------- Speicher ---------- */
function load(k,d){try{var v=JSON.parse(localStorage.getItem(k));return v==null?d:v}catch(e){return d}}
function save(k,v){var s=JSON.stringify(v);for(var t=0;t<30;t++){try{localStorage.setItem(k,s);return true}catch(e){if(!(isQuota(e)&&freeSpace(k)))break}}if(typeof STORE!=='undefined'&&STORE){STORE.full=true;try{toast('⚠ Speicher voll – bitte Daten exportieren (Einstellungen → Daten)',4000);dlog('Speichern fehlgeschlagen: '+k)}catch(e2){}}return false}
var DEF={weight:75,bike:9,ftp:220,maxhr:185,lthr:0,weekGoalMin:180,pwAvg:3,drinkMin:15,autoPause:5,kit:'orange',diff:50,bots:5,botlvl:1,sound:1,ghost:1,roll:1};
var PRO_KITS=[{id:'orange',name:'Orange Pro',col:'#f97316'},{id:'swiss',name:'Swiss Red',col:'#dc2626'},{id:'alpine',name:'Alpine Blue',col:'#0284c7'},{id:'stealth',name:'Stealth Carbon',col:'#334155',acc:'#cbd5e1'},{id:'mint',name:'Mint Aero',col:'#10b981'}];
function normKit(v){for(var i=0;i<PRO_KITS.length;i++)if(PRO_KITS[i].id===v)return v;return 'orange'}
function kitDef(id){id=normKit(id!=null?id:S.kit);for(var i=0;i<PRO_KITS.length;i++)if(PRO_KITS[i].id===id)return PRO_KITS[i];return PRO_KITS[0]}
function myKitCol(){return kitDef().col}
var PW_AVG_OPTS=[1,3,10],DRINK_MIN_OPTS=[0,10,15,20],AUTO_PAUSE_OPTS=[0,5,10];
function normPwAvg(v){v=+v;return PW_AVG_OPTS.indexOf(v)>=0?v:3}
function normDrinkMin(v){v=+v;return DRINK_MIN_OPTS.indexOf(v)>=0?v:15}
function normAutoPause(v){v=+v;return AUTO_PAUSE_OPTS.indexOf(v)>=0?v:5}
function normWeekGoalMin(v){v=Math.round(+v);if(!isFinite(v)||v<60||v>900)return 180;return clamp(Math.round(v/30)*30,60,900)}
function fmtHM(min){min=Math.max(0,Math.round(min));var h=Math.floor(min/60),m=min%60;if(h&&m)return h+' h '+m+' min';if(h)return h+' h';return m+' min'}
var S=Object.assign({},DEF,load('vt.settings',{}));
S.pwAvg=normPwAvg(S.pwAvg);S.drinkMin=normDrinkMin(S.drinkMin);S.autoPause=normAutoPause(S.autoPause);S.weekGoalMin=normWeekGoalMin(S.weekGoalMin);S.kit=normKit(S.kit);
/* v0.16.114: optionale eigene Pulsgrenzen [Z2-Start,Z3-Start,Z4-Start,Z5-Start] in bpm; sonst 60/70/80/90 % von Max. Puls */
function hrBoundsFromMax(maxhr){var m=Math.max(100,Math.round(+maxhr||(S&&S.maxhr)||185));return[Math.ceil(0.60*m-1e-9),Math.ceil(0.70*m-1e-9),Math.ceil(0.80*m-1e-9),Math.ceil(0.90*m-1e-9)]}
function validHrBounds(b){if(!Array.isArray(b)||b.length!==4)return false;var prev=39;for(var i=0;i<4;i++){var n=Math.round(+b[i]);if(!isFinite(n)||n<40||n>240||n<=prev)return false;prev=n}return true}
function normHrBounds(b){if(!validHrBounds(b))return null;return[Math.round(+b[0]),Math.round(+b[1]),Math.round(+b[2]),Math.round(+b[3])]}
function hasCustomHrBounds(){return !!normHrBounds(S.hrBounds)}
function getHrBounds(maxhr){var c=normHrBounds(S.hrBounds);return c||hrBoundsFromMax(maxhr!=null?maxhr:S.maxhr)}
function clearHrBoundsCustom(){if(S.hrBounds==null)return;delete S.hrBounds;saveS()}
function trySetHrBound(i,delta){i=+i;delta=+delta;if(!(i>=0&&i<=3)||!delta)return false;var cur=hasCustomHrBounds()?normHrBounds(S.hrBounds).slice():hrBoundsFromMax(S.maxhr),next=cur.slice();next[i]=Math.round(next[i]+delta);var n=normHrBounds(next);if(!n)return false;S.hrBounds=n;saveS();return true}
S.hrBounds=normHrBounds(S.hrBounds);
/* v0.16.118: optionale eigene Wattgrenzen [Z2-Start,Z3-Start,Z4-Start,Z5-Start,Z6-Start] in W; sonst 55/76/91/106/121 % von FTP */
function powBoundsFromFtp(ftp){var f=Math.max(50,Math.round(+ftp||(S&&S.ftp)||220));return[Math.ceil(0.55*f-1e-9),Math.ceil(0.76*f-1e-9),Math.ceil(0.91*f-1e-9),Math.ceil(1.06*f-1e-9),Math.ceil(1.21*f-1e-9)]}
function validPowBounds(b){if(!Array.isArray(b)||b.length!==5)return false;var prev=19;for(var i=0;i<5;i++){var n=Math.round(+b[i]);if(!isFinite(n)||n<20||n>800||n<=prev)return false;prev=n}return true}
function normPowBounds(b){if(!validPowBounds(b))return null;return[Math.round(+b[0]),Math.round(+b[1]),Math.round(+b[2]),Math.round(+b[3]),Math.round(+b[4])]}
function hasCustomPowBounds(){return !!normPowBounds(S.powBounds)}
function getPowBounds(ftp){var c=normPowBounds(S.powBounds);return c||powBoundsFromFtp(ftp!=null?ftp:S.ftp)}
function clearPowBoundsCustom(){if(S.powBounds==null)return;delete S.powBounds;saveS()}
function trySetPowBound(i,delta){i=+i;delta=+delta;if(!(i>=0&&i<=4)||!delta)return false;var cur=hasCustomPowBounds()?normPowBounds(S.powBounds).slice():powBoundsFromFtp(S.ftp),next=cur.slice();next[i]=Math.round(next[i]+delta);var n=normPowBounds(next);if(!n)return false;S.powBounds=n;saveS();return true}
S.powBounds=normPowBounds(S.powBounds);
var LAST_CFG_KEY='vt_last_cfg_v1',VALID_MODES={free:1,erg:1,cad:1,ftp:1,hr:1};
function findWoExact(mode,id){if(!id)return null;var l=woList(mode);for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return null}
function normFreeTz(z){z=+z;return (z===2||z===3||z===4)?z:0}
var FREE_DUR_OPTS=[0,20,30,45,60,90];
function normFreeDur(m){m=Math.round(+m);return FREE_DUR_OPTS.indexOf(m)>=0?m:0}
function buildLastCfgLabel(c){var rn=(ROUTES[c.route]&&ROUTES[c.route].name)||c.route;if(c.mode==='free'){var tz=normFreeTz(c.tz),dur=normFreeDur(c.dur),parts=[rn];if(dur)parts.push(dur+' min');else if(!tz)parts.push('Freie Fahrt');if(tz)parts.push('Ziel Z'+tz);return parts.join(' · ')}if(c.mode==='hr'){var hrLab=c.hrCustom?('Puls '+Math.round(c.hrLo)+'–'+Math.round(c.hrHi)):'Puls Z'+(c.hrz||2);return rn+' · '+hrLab}if(c.mode==='ftp')return rn+' · FTP-Test';var w=findWoExact(c.mode,c.wo);return rn+' · '+(w?w.name:(c.mode==='cad'?'Kadenz-Training':'Workout'))}
function saveLastCfg(cfg){if(!cfg||cfg.demo||cfg.plan)return;if(typeof cfg.wo==='string'&&cfg.wo.indexOf('plan:')===0)return;var mode=cfg.ftp?'ftp':(VALID_MODES[cfg.mode]?cfg.mode:'free');var route=(typeof cfg.route==='string'&&ROUTES[cfg.route])?cfg.route:'coast';var wo='';if(mode==='ftp'){wo='ramp'}else if(mode==='erg'||mode==='cad'){var w=findWoExact(mode,cfg.wo||(SEL.wo&&SEL.wo[mode]));if(!w)return;wo=w.id}var tz=mode==='free'?normFreeTz(cfg.tz):0;var dur=mode==='free'?normFreeDur(cfg.dur!=null?cfg.dur:SEL.dur):0;var tod=(SEL.tod==='auto'||(typeof VALID_TOD!=='undefined'&&VALID_TOD[SEL.tod]))?SEL.tod:'auto';var wx=(SEL.wx==='zufall'||(typeof VALID_WX!=='undefined'&&VALID_WX[SEL.wx]))?SEL.wx:'klar';var hrz=mode==='hr'?(+cfg.hrz||2):0,hrCustom=mode==='hr'&&!!cfg.hrCustom,hrLo=hrCustom?Math.round(+cfg.hrLo||0):0,hrHi=hrCustom?Math.round(+cfg.hrHi||0):0;var rec={mode:mode,route:route,wo:wo,tz:tz,dur:dur,tod:tod,wx:wx,hrz:hrz,hrCustom:hrCustom,hrLo:hrLo,hrHi:hrHi,label:buildLastCfgLabel({mode:mode,route:route,wo:wo,tz:tz,dur:dur,hrz:hrz,hrCustom:hrCustom,hrLo:hrLo,hrHi:hrHi})};save(LAST_CFG_KEY,rec)}
function loadLastCfg(){var c=load(LAST_CFG_KEY,null);if(!c||typeof c!=='object'||Array.isArray(c))return null;if(!VALID_MODES[c.mode])return null;if(typeof c.route!=='string'||!ROUTES[c.route])return null;var wo='';if(c.mode==='ftp'){wo='ramp'}else if(c.mode==='erg'||c.mode==='cad'){if(typeof c.wo!=='string'||!findWoExact(c.mode,c.wo))return null;wo=c.wo}var tz=c.mode==='free'?normFreeTz(c.tz):0;var dur=c.mode==='free'?normFreeDur(c.dur):0;var tod=(c.tod==='auto'||(typeof VALID_TOD!=='undefined'&&VALID_TOD[c.tod]))?c.tod:'auto';var wx=(c.wx==='zufall'||(typeof VALID_WX!=='undefined'&&VALID_WX[c.wx]))?c.wx:'klar';var hrz=c.mode==='hr'?(+c.hrz||2):0,hrCustom=c.mode==='hr'&&!!c.hrCustom,hrLo=hrCustom?Math.round(+c.hrLo||0):0,hrHi=hrCustom?Math.round(+c.hrHi||0):0;return{mode:c.mode,route:c.route,wo:wo,tz:tz,dur:dur,tod:tod,wx:wx,hrz:hrz,hrCustom:hrCustom,hrLo:hrLo,hrHi:hrHi,label:buildLastCfgLabel({mode:c.mode,route:c.route,wo:wo,tz:tz,dur:dur,hrz:hrz,hrCustom:hrCustom,hrLo:hrLo,hrHi:hrHi})}}
function powAvg(sec){if(!R)return 0;sec=normPwAvg(sec!=null?sec:S.pwAvg);var b=R.pwBuf;if(b&&b.length){var cut=R.t-sec,sum=0,cnt=0;for(var i=b.length-1;i>=0;i--){if(b[i].t>cut||cnt===0){sum+=b[i].p;cnt++}else break}return cnt?sum/cnt:0}return R.pw&&R.pw.length?R.pw.reduce(function(a,b){return a+b},0)/R.pw.length:0}
function syncPwAvgUI(){var v=normPwAvg(S.pwAvg),el=$('#tPow'),bg=$('#hPowAvg');if(bg)bg.textContent=v+'s';if(el){el.classList.toggle('avg-1',v===1);el.classList.toggle('avg-3',v===3);el.classList.toggle('avg-10',v===10)}}
function cyclePwAvg(){var cur=normPwAvg(S.pwAvg);S.pwAvg=cur===3?10:(cur===10?1:3);saveS();syncPwAvgUI();if(R)updHUD();toast('Watt-Glättung: '+S.pwAvg+' s',1600);return S.pwAvg}
function drinkBeep(){if(!S.sound||(typeof AU!=='undefined'&&AU.mute))return;beep(740,.07);setTimeout(function(){if(S.sound&&!(typeof AU!=='undefined'&&AU.mute))beep(988,.09)},110)}
var SEL=Object.assign({mode:'free',route:'coast',wo:{erg:'ss',cad:'pyr'},tz:0,dur:0,int:1},load('vt.sel',{}));SEL.tz=normFreeTz(SEL.tz);SEL.dur=normFreeDur(SEL.dur);SEL.int=clamp(+SEL.int||1,.4,1.5);
function saveS(){save('vt.settings',S)}

/* ---------- Werkzeuge ---------- */
function fmtT(s){s=Math.max(0,Math.round(s));var h=Math.floor(s/3600),m=Math.floor(s%3600/60),x=s%60;return (h?h+':'+(m<10?'0':''):'')+m+':'+(x<10?'0':'')+x}
function hash(i){var x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)}
function hex(c){c=c.replace('#','');if(c.length===3)c=c[0]+c[0]+c[1]+c[1]+c[2]+c[2];return [parseInt(c.substr(0,2),16),parseInt(c.substr(2,2),16),parseInt(c.substr(4,2),16)]}
var mixCache={};
function mix(a,b,t){if(!isFinite(t))t=0;t=Math.round(clamp(t,0,1)*20)/20;var k=a+b+t;if(mixCache[k])return mixCache[k];var A=hex(a),B=hex(b);var r='rgb('+Math.round(A[0]+(B[0]-A[0])*t)+','+Math.round(A[1]+(B[1]-A[1])*t)+','+Math.round(A[2]+(B[2]-A[2])*t)+')';mixCache[k]=r;return r}
var toastT=0;
function toast(m,ms){var t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(toastT);toastT=setTimeout(function(){t.classList.remove('show')},ms||2600)}
var AC=null;
function beep(f,d){if(!S.sound)return;try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended')AC.resume();var o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f||880;g.gain.value=.08;o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+(d||.12))}catch(e){}}
function pZone(p,ftp){var b=getPowBounds(ftp!=null?ftp:S.ftp);if(p<b[0])return[1,'#8a96a8'];if(p<b[1])return[2,'#3ea6ff'];if(p<b[2])return[3,'#3ddc84'];if(p<b[3])return[4,'#ffc83d'];if(p<b[4])return[5,'#ff8a1f'];return[6,'#ff4d5e']}
function hZone(h){var b=getHrBounds(S.maxhr);if(h<b[0])return[1,'#8a96a8'];if(h<b[1])return[2,'#3ea6ff'];if(h<b[2])return[3,'#3ddc84'];if(h<b[3])return[4,'#ffc83d'];return[5,'#ff4d5e']}

/* ---------- Routen ---------- */
var SEG=5;
function catmull(p0,p1,p2,p3,t){var t2=t*t,t3=t2*t;return .5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t2+(-p0+3*p1-3*p2+p3)*t3)}
var ROUTES={
 coast:{id:'coast',name:'Küstenrunde Seewind',desc:'14 km · flach-wellig am Meer',len:14000,
  kp:[[0,6],[.06,14],[.12,5],[.2,9],[.27,24],[.33,8],[.42,4],[.5,12],[.56,3],[.64,19],[.7,34],[.76,16],[.84,7],[.92,11],[1,6]],
  noise:function(f){return 1.2*Math.sin(2*Math.PI*f*41)+.7*Math.sin(2*Math.PI*f*97+1)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.16*Math.cos(3*a+.7)+.05*Math.sin(8*a),.62*Math.sin(a)+.1*Math.sin(2*a+1.3)+.04*Math.cos(11*a)]},
  theme:{sky:['#3b8ee2','#c4e6ff'],fog:'#cfe5f4',grass:['#6aa84f','#62a048'],side:['#e6d39a','#dccb8f'],road:['#5d6066','#575a60'],rumble:['#f2f2f2','#d33a2c'],lane:'#f5f5f5',far:'#2c79b3',bg:'sea',sprites:['dune','grassy','pole','house','dune','fence','grassy','house','lighthouse']}},
 alp:{id:'alp',name:'Alpenpass Silberhorn',desc:'20 km · ca. 600 Hm · Pass bis 9 %',len:20000,
  kp:[[0,610],[.05,615],[.1,650],[.17,740],[.24,850],[.31,960],[.38,1070],[.43,1150],[.47,1180],[.5,1176],[.55,1110],[.62,980],[.7,840],[.78,730],[.86,660],[.93,625],[1,610]],
  noise:function(f){return 2*Math.sin(2*Math.PI*f*53)+Math.sin(2*Math.PI*f*131+2)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.3*Math.cos(2*a)+.03*Math.sin(23*a),.8*Math.sin(a)+.03*Math.cos(19*a)]},
  theme:{sky:['#2a6dd0','#d8edff'],fog:'#dfe9f2',grass:['#4f8b3b','#477f35'],side:['#7c7c6e','#727265'],road:['#4f5257','#4a4d52'],rumble:['#ffffff','#2d6bd8'],lane:'#ffffff',far:'#5f7f5a',bg:'alps',sprites:['pine','pine','rock','pine','chalet','snowpole','pine','cow']}}
};
function buildRoute(r){
 var N=Math.round(r.len/SEG);r.n=N;
 var K=r.kp.slice(0,-1),n=K.length,el=new Float32Array(N),i,j;
 for(i=0;i<N;i++){var f=i/N;j=0;while(j<n-1&&K[j+1][0]<=f)j++;
  var a=K[j],bF=j+1<n?K[j+1][0]:1,bE=K[(j+1)%n][1],t=(f-a[0])/(bF-a[0]);
  el[i]=catmull(K[(j-1+n)%n][1],a[1],bE,K[(j+2)%n][1],t)+r.noise(f)}
 r.el=el;
 var M=6000,pts=[],len=0,prev=r.shape(0),cum=[0];pts.push(prev);
 for(var k=1;k<=M;k++){var p=r.shape(k/M);len+=Math.hypot(p[0]-prev[0],p[1]-prev[1]);cum.push(len);pts.push(p);prev=p}
 var sc=r.len/len,mx=new Float32Array(N),my=new Float32Array(N);k=0;
 for(i=0;i<N;i++){var d=i*SEG/sc;while(k<M-1&&cum[k+1]<d)k++;var tt=(d-cum[k])/((cum[k+1]-cum[k])||1);mx[i]=(pts[k][0]+(pts[k+1][0]-pts[k][0])*tt)*sc;my[i]=(pts[k][1]+(pts[k+1][1]-pts[k][1])*tt)*sc}
 r.mx=mx;r.my=my;
 var hd=new Float32Array(N),cv=new Float32Array(N);
 for(i=0;i<N;i++){j=(i+1)%N;hd[i]=Math.atan2(my[j]-my[i],mx[j]-mx[i])}
 for(i=0;i<N;i++){var dd=hd[(i+1)%N]-hd[i];while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;cv[i]=dd}
 r.hd=hd;r.cv=cv;
 var gr=new Float32Array(N);
 for(i=0;i<N;i++){var s=0;for(var q=-4;q<=4;q++){var A=(i+q+N)%N;s+=(el[(A+1)%N]-el[A])/SEG}gr[i]=s/9}
 r.gr=gr;var mg=0;for(i=0;i<N;i++)mg=Math.max(mg,gr[i]);r.maxG=mg;r.desc=r.desc.replace(/bis \d+ %/,'bis '+Math.round(mg*100)+' %');
 var mn=1e9,mxE=-1e9,up=0;for(i=0;i<N;i++){mn=Math.min(mn,el[i]);mxE=Math.max(mxE,el[i]);var de=el[(i+1)%N]-el[i];if(de>0)up+=de}
 r.minE=mn;r.maxE=mxE;r.climb=up;
 var sp=[],types=r.theme.sprites;
 for(i=0;i<N;i++){var arr=[];if(hash(i)<.4){var ty=types[Math.floor(hash(i*7+3)*types.length)];if(ty==='lighthouse'&&hash(i*13+5)>.05)ty='dune';var side=hash(i*3+1)<.5?-1:1;arr.push({t:ty,x:side*(5.8+hash(i*5+2)*16)})}
  if(i%200===0&&i>0)arr.push({t:'km',x:-4.9,k:i*SEG/1000});
  if(i===0)arr.push({t:'start',x:0});
  sp.push(arr)}
 r.sp=sp;
}
Object.assign(ROUTES,{
 wald:{id:'wald',name:'Waldrunde Tannengrund',desc:'10 km · kurze, giftige Wellen im Wald',len:10000,
  kp:[[0,420],[.08,440],[.15,425],[.25,470],[.3,455],[.4,430],[.5,445],[.6,500],[.66,480],[.75,440],[.85,450],[.93,425],[1,420]],
  noise:function(f){return 1.5*Math.sin(2*Math.PI*f*37)+.8*Math.sin(2*Math.PI*f*89+2)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.2*Math.cos(3*a+1)+.06*Math.sin(13*a),.9*Math.sin(a)+.15*Math.sin(2*a)+.05*Math.cos(17*a)]},
  theme:{sky:['#4a90d9','#d0e8f5'],fog:'#c8dccf',grass:['#3f7a32','#39722d'],side:['#6b5a40','#625237'],road:['#55585e','#505359'],rumble:['#eeeeee','#33aa33'],lane:'#ffffff',far:'#2f5f2a',bg:'hills',sprites:['pine','tree','pine','tree','rock','pine','tree','chalet']}},
 see:{id:'see',name:'Seeufer Lago Azzurro',desc:'16 km · flach am See, eine steile Rampe',len:16000,
  kp:[[0,200],[.1,203],[.2,198],[.3,202],[.38,200],[.42,245],[.46,250],[.52,215],[.6,202],[.7,199],[.8,204],[.9,200],[1,200]],
  noise:function(f){return .6*Math.sin(2*Math.PI*f*43)+.4*Math.sin(2*Math.PI*f*101+1)},
  shape:function(t){var a=2*Math.PI*t;return[1.6*Math.cos(a)+.1*Math.cos(5*a),.5*Math.sin(a)+.05*Math.sin(7*a)]},
  theme:{sky:['#3e8ee0','#cfeaff'],fog:'#d5e6ee',grass:['#5e9e48','#579642'],side:['#bdb7a8','#b3ad9e'],road:['#5a5d63','#55585e'],rumble:['#ffffff','#e0a020'],lane:'#ffffff',far:'#3d7fae',bg:'lake',sprites:['tree','house','pole','tree','boat','tree','house','boat']}},
 canyon:{id:'canyon',name:'Canyon Rossa',desc:'24 km · lange, gleichmässige Anstiege',len:24000,
  kp:[[0,900],[.1,930],[.2,1010],[.3,1090],[.35,1100],[.45,1030],[.55,960],[.65,1000],[.72,1060],[.78,1065],[.88,960],[.95,910],[1,900]],
  noise:function(f){return 1.2*Math.sin(2*Math.PI*f*31)+.6*Math.sin(2*Math.PI*f*83+1)},
  shape:function(t){var a=2*Math.PI*t;return[Math.cos(a)+.25*Math.sin(2*a)+.04*Math.sin(15*a),.7*Math.sin(a)+.2*Math.cos(3*a)]},
  theme:{sky:['#3a7bd5','#f6d7a7'],fog:'#efd2a8',grass:['#c9874f','#c07f48'],side:['#a8633a','#9e5c35'],road:['#4d4a48','#484543'],rumble:['#ffffff','#cc3333'],lane:'#ffdd55',far:'#b9643a',bg:'desert',sprites:['cactus','rockred','cactus','bush','rockred','cactus','bush']}}
});
for(var rk in ROUTES)buildRoute(ROUTES[rk]);
function elevAt(r,s){s=mod(s,r.len);var f=s/SEG,i=Math.floor(f)%r.n,t=f-Math.floor(f);return r.el[i]+(r.el[(i+1)%r.n]-r.el[i])*t}
function gradeAt(r,s){return r.gr[Math.floor(mod(s,r.len)/SEG)%r.n]}
function headAt(r,s){return r.hd[Math.floor(mod(s,r.len)/SEG)%r.n]}

/* ---------- Workouts ---------- */
function rep(n,a){var o=[];for(var i=0;i<n;i++)o=o.concat(JSON.parse(JSON.stringify(a)));return o}
var WORKOUTS={
 erg:[
  {id:'ss',name:'Sweet Spot 3×8',desc:'3 × 8 min bei 90 % FTP · 44 min',steps:[{d:300,p:[.45,.65],cad:[80,90],l:'Einfahren'},{d:120,p:.7,cad:[80,90],l:'Locker'}].concat(rep(3,[{d:480,p:.9,cad:[85,95],l:'Sweet Spot'},{d:180,p:.55,cad:[80,90],l:'Erholung'}])).concat([{d:240,p:[.6,.4],cad:[80,90],l:'Ausfahren'}])},
  {id:'vo2',name:'VO2max 5×3',desc:'5 × 3 min bei 115 % FTP · 45 min',steps:[{d:600,p:[.5,.75],cad:[80,90],l:'Einfahren'}].concat(rep(5,[{d:180,p:1.15,cad:[90,100],l:'VO2max'},{d:180,p:.5,cad:[80,90],l:'Erholung'}])).concat([{d:300,p:[.6,.4],cad:[80,90],l:'Ausfahren'}])},
  {id:'short',name:'Kurz & knackig',desc:'Kurze Intervalle · 18 min',steps:[{d:240,p:[.5,.7],cad:[80,90],l:'Einfahren'}].concat(rep(4,[{d:60,p:1.05,cad:[85,95],l:'Schwelle'},{d:60,p:.6,cad:[80,90],l:'Erholung'}])).concat(rep(3,[{d:30,p:1.3,cad:[90,100],l:'Sprint'},{d:30,p:.5,cad:[80,90],l:'Erholung'}])).concat([{d:180,p:.5,cad:[80,90],l:'Ausfahren'}])},
  {id:'z2',name:'Grundlage Z2',desc:'34 min ruhig bei 68 % FTP · 45 min',steps:[{d:360,p:[.45,.65],cad:[80,90],l:'Einfahren'},{d:2040,p:.68,cad:[80,90],l:'Grundlage Z2'},{d:300,p:[.6,.4],cad:[80,90],l:'Ausfahren'}]},
  {id:'thr2x12',name:'Schwelle 2×12',desc:'2 × 12 min bei 98 % FTP · 42 min',steps:[{d:360,p:[.45,.7],cad:[80,90],l:'Einfahren'},{d:720,p:.98,cad:[85,95],l:'Schwelle'},{d:300,p:.55,cad:[80,90],l:'Erholung'},{d:720,p:.98,cad:[85,95],l:'Schwelle'},{d:420,p:[.6,.4],cad:[80,90],l:'Ausfahren'}]},
  {id:'ou3x9',name:'Over-Unders 3×9',desc:'3 × 9 min 92/105 % FTP · 43 min',steps:[{d:360,p:[.45,.7],cad:[80,90],l:'Einfahren'}].concat(rep(3,[{d:180,p:.92,cad:[85,95],l:'Under'},{d:60,p:1.05,cad:[90,100],l:'Over'},{d:180,p:.92,cad:[85,95],l:'Under'},{d:120,p:1.05,cad:[90,100],l:'Over'},{d:180,p:.55,cad:[80,90],l:'Erholung'}]).slice(0,-1)).concat([{d:240,p:[.6,.4],cad:[80,90],l:'Ausfahren'}])}
 ],
 cad:[
  {id:'pyr',name:'Kadenz-Pyramide',desc:'85 → 110 → 90 U/min · 24 min',steps:[{d:240,c:[80,90],p:.55,l:'Einfahren'},{d:120,c:[85,90],p:.65,l:'85–90'},{d:120,c:[90,95],p:.65,l:'90–95'},{d:120,c:[95,100],p:.65,l:'95–100'},{d:120,c:[100,105],p:.65,l:'100–105'},{d:120,c:[105,115],p:.6,l:'105–115'},{d:120,c:[95,100],p:.65,l:'95–100'},{d:120,c:[85,90],p:.7,l:'85–90'},{d:240,c:[80,90],p:.5,l:'Ausfahren'}]},
  {id:'spin',name:'Spin-Ups',desc:'6 × 1 min sehr hohe Kadenz · 22 min',steps:[{d:240,c:[80,90],p:.55,l:'Einfahren'}].concat(rep(6,[{d:60,c:[110,120],p:.6,l:'Spin-Up'},{d:120,c:[80,90],p:.6,l:'Locker'}])).concat([{d:180,c:[80,90],p:.5,l:'Ausfahren'}])},
  {id:'low',name:'Kraftausdauer',desc:'4 × 4 min niedrige Kadenz · 30 min',steps:[{d:300,c:[85,95],p:.55,l:'Einfahren'}].concat(rep(4,[{d:240,c:[55,65],p:.85,l:'Kraft'},{d:180,c:[85,95],p:.55,l:'Locker'}])).concat([{d:240,c:[85,95],p:.5,l:'Ausfahren'}])}
 ]
};
function woDur(w){return w.steps.reduce(function(a,s){return a+s.d},0)}
function findWo(mode,id){if(id==='ramp')return RAMP();var l=woList(mode);for(var i=0;i<l.length;i++)if(l[i].id===id)return l[i];return l[0]}

