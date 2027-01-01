/* ========== M4: Sensor-Robustheit, Speedsensor, ANT+, Smart-Trainer, Diagnose ========== */
if(S.wheel==null)S.wheel=2105;if(S.tmode==null)S.tmode=0;if(S.res==null)S.res=30;if(S.vpow==null)S.vpow=1;
SENS.spd={label:'Speedsensor (Hinterrad)',hint:'CSC · Radumdrehungen → Tempo',svc:0x1816};
SENS.csc.hint='CSC · Kurbelumdrehungen';
SENS={cp:SENS.cp,hrm:SENS.hrm,csc:SENS.csc,spd:SENS.spd,ftms:SENS.ftms};
SRCNAME.spd='Speedsensor';SRCNAME.ant='ANT+';SRCNAME.vpow='Tempo (geschätzt)';
SRC.spd={};PRIO.power=['tv','cp','ant','ftms','vpow','sim'];PRIO.cad=['tv','cp','ant','csc','spd','ftms','sim'];PRIO.hr=['tv','hrm','ant','ftms','sim'];PRIO.spd=['spd','csc','ftms'];PRIO.bal=['cp','ant','sim'];
SETS.push({k:'wheel',l:'Radumfang (Speedsensor)',u:'mm',min:1200,max:2400,st:5},{k:'vpow',l:'Leistung aus Tempo schätzen',opts:['aus','ein']},{k:'tmode',l:'Smart-Trainer-Modus',opts:['Steigung (Sim)','Widerstand fix']},{k:'res',l:'Trainer-Widerstand (fix)',u:'%',min:0,max:100,st:5});
var OPTSVC=[0x1826,0x1818,0x1816,0x180d,0x180a,0x180f];
var DG={},DLOG=[],wheel={};
function dgNew(){return{n:0,times:[],raw:'',bat:null,info:{},rssi:null,recon:0,lastDisc:null,feat:''}}
function dlog(m){var d=new Date(),t=('0'+d.getHours()).slice(-2)+':'+('0'+d.getMinutes()).slice(-2)+':'+('0'+d.getSeconds()).slice(-2);DLOG.push('['+t+'] '+m);if(DLOG.length>80)DLOG.shift();try{console.info('VT',m)}catch(e){}}
function dvHex(dv){var a=[];for(var i=0;i<dv.byteLength&&i<24;i++)a.push(('0'+dv.getUint8(i).toString(16)).slice(-2));return a.join(' ')}
function dgPkt(kind,dv){var d=DG[kind]=DG[kind]||dgNew(),now=performance.now();d.n++;d.times.push(now);while(d.times.length&&now-d.times[0]>5000)d.times.shift();d.raw=dvHex(dv)}
function dgRate(kind){var d=DG[kind];if(!d||!d.times.length)return 0;var now=performance.now();while(d.times.length&&now-d.times[0]>5000)d.times.shift();return d.times.length/5}
function subK(kind,svc,uuid,fn){return sub(svc,uuid,function(dv){dgPkt(kind,dv);fn(dv)}).then(function(c){if(BT[kind]){BT[kind].subs=BT[kind].subs||[];BT[kind].subs.push(c);BT[kind].chars=BT[kind].chars||[];BT[kind].chars.push(c)}return c})}
function remember(kind,dev){var m=load('vt.devs',{});m[kind]={id:dev.id,name:dev.name||'Gerät',t:Date.now()};save('vt.devs',m)}
function forget(kind){var m=load('vt.devs',{});delete m[kind];save('vt.devs',m)}

var LASTDEV={},BTDISC={}; /* v0.14.2: zuletzt benutztes Gerät je Sensor, Zeitpunkt der letzten Trennung */
var BT_CONNECT_MS=12000; /* v0.16.78: hängendes gatt.connect() auf Android nicht ewig auf «verbinde …» lassen */
function btWhy(e){var n=e&&e.name||'',m=e&&e.message||String(e||'');
 if(n==='NotFoundError')return 'Bluetooth-Dienst oder Merkmal nicht gefunden – unterstützen die Pedale Bluetooth (nicht nur ANT+)? ('+m+')';
 if(n==='NotAllowedError')return 'Nicht erlaubt ('+m+')';
 if(n==='AbortError')return 'Abgebrochen ('+m+')';
 if(n==='NetworkError')return /Zeitüberschreitung|Timeout/i.test(m)?'Zeitüberschreitung – Pedale drehen und nochmals verbinden ('+m+')':'Gerät nicht erreichbar – Pedale drehen, damit sie wach sind ('+m+')';
 if(n==='SecurityError')return 'Keine Berechtigung ('+m+')';
 if(n==='NotSupportedError')return 'Nicht unterstützt ('+m+')';
 if(/progress/i.test(m))return 'Bluetooth noch beschäftigt ('+m+')';
 return (n?n+': ':'')+m}
function btRaceTimeout(p,ms,msg){return new Promise(function(res,rej){var done=0,t=setTimeout(function(){if(done)return;done=1;rej(new DOMException(msg||'Zeitüberschreitung','NetworkError'))},ms);
  Promise.resolve(p).then(function(v){if(done)return;done=1;clearTimeout(t);res(v)},function(e){if(done)return;done=1;clearTimeout(t);rej(e)})})}
function btFailUI(kind,b,e,hint){if(!b||BT[kind]!==b||b.status==='verbunden')return;
 btGattCancel(b.dev,true);BTDISC[kind]=Date.now();b.subs=[];b.chars=[];if(b.cp)b.cp=null;
 b.status='Fehler';updSensorsUI();dlog(hint||(SENS[kind].label+': Verbinden fehlgeschlagen – '+btWhy(e)+' – nochmals «Verbinden» tippen, um ein Gerät zu wählen'))}
function btConnect(kind){
 if(!btOk()){toast(window.isSecureContext?'Web Bluetooth fehlt – siehe README':'Bitte über https oder http://localhost öffnen');return}
 var b=BT[kind];
 /* Hängender Zustand (Fehler/getrennt, aber Eintrag noch da): erst sauber aufräumen */
 if(b&&b.status!=='verbunden'){dlog(SENS[kind].label+': hängender Zustand «'+b.status+'» – setze zurück');btReset(kind,false)}
 else if(b){btDisconnect(kind);return}
 var dev=LASTDEV[kind];
 if(dev){ /* gemerktes Gerät: ohne neue Auswahl direkt verbinden (braucht keine Geräteauswahl) */
  dlog(SENS[kind].label+': verbinde gemerktes Gerät '+(dev.name||'')+' …');btAttach(kind,dev,false);
  return btSetup(kind).catch(function(e){btFailUI(kind,BT[kind],e,SENS[kind].label+': gemerktes Gerät nicht erreichbar – '+btWhy(e)+' – nochmals «Verbinden» tippen, um ein Gerät zu wählen')})}
 return btPick(kind)}
function btCancelConnect(kind){ /* Tippen während «verbinde …»: Abbruch, nicht nochmals denselben hängenden Versuch */
 var b=BT[kind];if(!b)return;var nm=b.name;
 dlog(SENS[kind].label+': Verbinden abgebrochen');
 btReset(kind,false);
 BT[kind]={dev:LASTDEV[kind],status:'Fehler',retries:0,name:nm||'Gerät',manual:true,subs:[],chars:[]};
 updSensorsUI();toast(SENS[kind].label+' abgebrochen – «Verbinden» öffnet die Geräteauswahl')}
function btPickAfterFail(kind){ /* nach Fehlschlag: Geräteauswahl öffnen (muss direkt im Klick passieren) */
 dlog(SENS[kind].label+': neuer Versuch mit Geräteauswahl');btReset(kind,false);btPick(kind)}
function btPick(kind){
 navigator.bluetooth.requestDevice({filters:[{services:[SENS[kind].svc]}],optionalServices:OPTSVC}).then(function(dev){btAttach(kind,dev,false);return btSetup(kind)})
 .catch(function(e){if(e&&e.name!=='NotFoundError'){toast('Verbindung fehlgeschlagen: '+btWhy(e));dlog(SENS[kind].label+': Verbindung fehlgeschlagen – '+btWhy(e))}else dlog(SENS[kind].label+': Geräteauswahl abgebrochen');if(BT[kind]&&BT[kind].status!=='verbunden'){BT[kind].status='Fehler';updSensorsUI()}});
}
function btAttach(kind,dev,auto){if(BT[kind]&&BT[kind].dev!==dev)btReset(kind,true);
 if(BT[kind]&&BT[kind].dev===dev){BT[kind].auto=auto;BT[kind].manual=false;return}
 BT[kind]={dev:dev,status:auto?'suche …':'verbinde …',retries:0,name:dev.name||'Gerät',auto:auto,subs:[],chars:[]};DG[kind]=DG[kind]||dgNew();LASTDEV[kind]=dev;
 if(!dev._vtL){dev._vtL=kind;dev.addEventListener('gattserverdisconnected',function(){
  /* Kombi-Sensor: ein Gerät kann mehrere Rollen haben, alle müssen neu verbinden */
  var ks=Object.keys(BT).filter(function(k){return BT[k]&&BT[k].dev===dev});(ks.length?ks:[dev._vtL]).forEach(function(k){onDisc(k,dev)})})}else dev._vtL=kind}
function btSetup(kind){var b=BT[kind];if(!b)return Promise.resolve();
 if(b.job)return b.job; /* läuft schon ein Verbindungsaufbau: nicht parallel starten */
 b.status='verbinde …';updSensorsUI();
 var wait=Math.max(0,1000-(Date.now()-(BTDISC[kind]||0))); /* Android: nach dem Trennen kurz warten (GATT freigeben) */
 var ms=typeof BT_CONNECT_MS==='number'&&BT_CONNECT_MS>0?BT_CONNECT_MS:12000;
 var job=(wait?sleepMs(wait):Promise.resolve()).then(function(){if(BT[kind]!==b||b.manual)return;return btRaceTimeout(btSetupNow(kind,b),ms,'Zeitüberschreitung – Gerät antwortet nicht')});
 b.job=job.then(function(x){b.job=null;return x},function(e){b.job=null;if(BT[kind]===b&&b.status!=='verbunden'){btGattCancel(b.dev,true);BTDISC[kind]=Date.now()}throw e});
 return b.job}
function btSetupNow(kind,b){var srv;
 return Promise.resolve().then(function(){return b.dev.gatt.connect()}).then(function(server){srv=server;if(!server||BT[kind]!==b||b.manual){try{b.dev.gatt.disconnect()}catch(e){}return null}return server.getPrimaryService(SENS[kind].svc)}).then(function(svc){
  if(!svc||BT[kind]!==b||b.manual)return null;b.subs=[];b.chars=[];
  if(kind==='ftms')return subK(kind,svc,0x2ad2,parseIBD).then(function(){
    svc.getCharacteristic(0x2acc).then(function(c){return c.readValue()}).then(ftmsFeat).catch(function(){});
    svc.getCharacteristic(0x2ad6).then(function(c){return c.readValue()}).then(function(dv){if(dv.byteLength>=6)b.resRange=[dv.getInt16(0,true),dv.getInt16(2,true)]}).catch(function(){});
    return subK(kind,svc,0x2ad9,onCPResp).then(function(c){b.cp=c;b.control=true;ftmsWrite([0x00]);ftmsWrite([0x07]);tc.lastP=-1;tc.lastG=-99;tc.lastR=-1}).catch(function(){b.control=false;dlog('Trainer: keine Steuerung (nur Daten)')})});
  if(kind==='cp')return subK(kind,svc,0x2a63,parseCPM);
  if(kind==='csc'||kind==='spd')return subK(kind,svc,0x2a5b,function(dv){parseCSCk(kind,dv)});
  if(kind==='hrm')return subK(kind,svc,0x2a37,parseHR);
 }).then(function(r){if(r===null||BT[kind]!==b||b.manual)return;b.status='verbunden';b.retries=0;b.since=Date.now();b.connAt=Date.now();b.dev._vtExpectDisc=0;remember(kind,b.dev);dlog(SENS[kind].label+' verbunden ('+b.name+(b.auto?', automatisch':'')+')');updSensorsUI();toast(SENS[kind].label+' verbunden');readExtras(kind,srv)})
 .catch(function(e){if(BT[kind]===b){dlog(SENS[kind].label+': Verbinden fehlgeschlagen – '+btWhy(e));btGattCancel(b.dev,true);BTDISC[kind]=Date.now()}throw e})}
function readExtras(kind,srv){var d=DG[kind];if(!srv||!d)return;
 srv.getPrimaryService(0x180f).then(function(s){return s.getCharacteristic(0x2a19)}).then(function(c){if(c._vtB){try{c.removeEventListener('characteristicvaluechanged',c._vtB)}catch(e){}}c._vtB=function(e){d.bat=e.target.value.getUint8(0)};c.addEventListener('characteristicvaluechanged',c._vtB);
   return c.readValue().then(function(v){d.bat=v.getUint8(0);dlog(SENS[kind].label+': Batterie '+d.bat+' %')}).then(function(){return c.startNotifications().catch(function(){})})}).catch(function(){if(d.bat==null)d.bat='–'});
 srv.getPrimaryService(0x180a).then(function(s){[[0x2a29,'Hersteller'],[0x2a24,'Modell'],[0x2a26,'Firmware']].forEach(function(x){s.getCharacteristic(x[0]).then(function(c){return c.readValue()}).then(function(v){d.info[x[1]]=new TextDecoder().decode(v).replace(/\0/g,'').trim()}).catch(function(){})})}).catch(function(){})}
function onDisc(kind,dev){var b=BT[kind];
 if(dev&&dev._vtExpectDisc&&Date.now()-(dev._vtExpectAt||0)>8000)dev._vtExpectDisc=0;
 if(dev&&dev._vtExpectDisc){dev._vtExpectDisc--;if(!b||b.dev!==dev||b.status!=='verbunden'||!dev.gatt.connected){dlog(SENS[kind].label+': Trennung abgeschlossen');return}}
 if(!b||b.manual)return;
 if(dev&&b.dev!==dev)return;
 if(b.status==='verbunden'&&b.dev.gatt.connected){dlog(SENS[kind].label+': verspätetes Trenn-Ereignis ignoriert (wieder verbunden)');return}
 if(DG[kind])DG[kind].lastDisc=Date.now();BTDISC[kind]=Date.now();dlog(SENS[kind].label+' getrennt');b.status='getrennt – verbinde neu …';if(b.cp)b.cp=null;b.subs=[];updSensorsUI();reconnect(kind)}
function reconnect(kind){var b=BT[kind];if(!b||b.manual)return;
 if(b.rt){return}
 if(b.retries>=6){if(b.dev.watchAdvertisements){b.status='wartet auf Signal …';b.retries=0;dlog(SENS[kind].label+': warte auf Funksignal (watchAdvertisements)');updSensorsUI();tryAuto(kind);return}
  b.status='getrennt';dlog(SENS[kind].label+': Neu verbinden aufgegeben – «Verbinden» tippen');updSensorsUI();toast(SENS[kind].label+' getrennt');return}
 b.retries++;if(DG[kind])DG[kind].recon++;
 b.rt=setTimeout(function(){b.rt=null;if(!BT[kind]||BT[kind]!==b||b.manual)return;btSetup(kind).catch(function(e){if(BT[kind]===b&&b.status!=='verbunden'){b.status='getrennt – verbinde neu …';updSensorsUI()}reconnect(kind)})},Math.min(15000,1000*Math.pow(2,b.retries)))}
function stopWatch(b){try{b.ac&&b.ac.abort()}catch(e){}b.ac=null}
function btGattCancel(dev,expect){if(!dev||!dev.gatt)return;
 try{if(expect){dev._vtExpectDisc=(dev._vtExpectDisc||0)+1;dev._vtExpectAt=Date.now()}
  dev.gatt.disconnect()}catch(e){}}
function btReset(kind,disc){var b=BT[kind];if(!b)return;b.manual=true;stopWatch(b);if(b.rt){clearTimeout(b.rt);b.rt=null}
 (b.chars||[]).forEach(function(c){try{c.stopNotifications&&c.service&&c.service.device.gatt.connected&&c.stopNotifications().catch(function(){})}catch(e){}});
 /* Auch bei !connected disconnect(): bricht hängendes gatt.connect() auf Chrome/Android ab */
 if(b.dev&&b.dev.gatt){btGattCancel(b.dev,true);BTDISC[kind]=Date.now()}
 b.job=null;LASTDEV[kind]=b.dev;delete BT[kind];crank[kind]=null;wheel[kind]=null}
function btDisconnect(kind){var b=BT[kind];if(!b)return;var nm=b.name;btReset(kind,true);
 var m=load('vt.devs',{});if(m[kind]&&m[kind].id===LASTDEV[kind].id)forget(kind);dlog(SENS[kind].label+' getrennt (manuell) – «Verbinden» verbindet '+nm+' wieder');updSensorsUI()}
var AUTO={bt:!!(navigator.bluetooth&&navigator.bluetooth.getDevices),adv:false,usb:!!navigator.usb};
function autoReconnect(){if(!btOk())return;var m=load('vt.devs',{}),kinds=Object.keys(m).filter(function(k){return SENS[k]});if(!kinds.length)return;
 if(!navigator.bluetooth.getDevices){AUTO.bt=false;dlog('Auto-Verbinden nicht möglich (getDevices fehlt) – bitte einmal pro Sensor «Verbinden» tippen');updSensorsUI();return}
 navigator.bluetooth.getDevices().then(function(devs){kinds.forEach(function(k){if(BT[k])return;var d=devs.filter(function(x){return x.id===m[k].id})[0];
   if(!d){dlog(m[k].name+': keine Freigabe mehr – bitte neu verbinden');return}
   AUTO.adv=AUTO.adv||!!d.watchAdvertisements;btAttach(k,d,true);dlog(m[k].name+': gemerkt, verbinde automatisch …');tryAuto(k)});updSensorsUI()})
 .catch(function(e){dlog('getDevices: '+e.message)})}
function tryAuto(k){var b=BT[k];if(!b)return;var d=b.dev;
 function direct(){btSetup(k).catch(function(e){dlog(SENS[k].label+': '+(e&&e.message));reconnect(k)})}
 if(!d.watchAdvertisements){direct();return}
 if(!d._vtAdv){d._vtAdv=1;d.addEventListener('advertisementreceived',function(ev){var kk=d._vtL,bb=BT[kk];if(DG[kk])DG[kk].rssi=ev.rssi;
   if(bb&&bb.dev===d&&bb.status!=='verbunden'&&bb.status!=='verbinde …'){stopWatch(bb);btSetup(kk).catch(function(e){dlog(SENS[kk].label+': '+(e&&e.message));reconnect(kk)})}})}
 try{stopWatch(b);b.ac=new AbortController();d.watchAdvertisements({signal:b.ac.signal}).catch(function(e){dlog('watchAdvertisements: '+(e&&e.message)+' – verbinde direkt');direct()})}catch(e){direct()}}

function parseCSCk(kind,dv){var f=dv.getUint8(0),o=1;
 if(f&1){wheelUpd(kind,dv.getUint32(o,true),dv.getUint16(o+4,true));o+=6}
 if(f&2)crankUpd(kind,dv.getUint16(o,true),dv.getUint16(o+2,true))}
function parseCSC(dv){parseCSCk('csc',dv)}
function wheelUpd(src,revs,time){var now=performance.now(),w=wheel[src];
 if(!w){wheel[src]={revs:revs,time:time,move:now,kmh:0};feed('spd',src,0);return}
 var dr=revs-w.revs,dt=(time-w.time+65536)%65536;
 if(dr<0||dr>60){w.revs=revs;w.time=time;w.move=now}
 else if(dr>0&&dt>0){var kmh=dr*S.wheel/1000/(dt/1024)*3.6;if(kmh<120)w.kmh=w.kmh?w.kmh*.4+kmh*.6:kmh;w.revs=revs;w.time=time;w.move=now}
 else if(now-w.move>3000)w.kmh=0;
 feed('spd',src,w.kmh)}
function vpowFeed(){var s=cur('spd');if(!S.vpow||!s.src||s.src==='ftms')return;var v=s.v/3.6;
 feed('power','vpow',Math.round((S.weight+S.bike)*9.81*.004*v+.5*1.225*.32*v*v*v))}
function parseIBD(dv){var o=0,f=dv.getUint16(o,true);o+=2;
 if(!(f&1)){feed('spd','ftms',dv.getUint16(o,true)/100);o+=2}if(f&2)o+=2;
 if(f&4){feed('cad','ftms',dv.getUint16(o,true)/2);o+=2}
 if(f&8)o+=2;if(f&16)o+=3;if(f&32)o+=2;
 if(f&64){feed('power','ftms',dv.getInt16(o,true));o+=2}
 if(f&128)o+=2;if(f&256)o+=5;
 if(f&512&&o<dv.byteLength){var h=dv.getUint8(o);if(h)feed('hr','ftms',h)}}
function ftmsFeat(dv){var t=dv.byteLength>=8?dv.getUint32(4,true):0,d=DG.ftms=DG.ftms||dgNew(),l=[];
 if(t&2)l.push('Neigung');if(t&4)l.push('Widerstand');if(t&8)l.push('Watt (ERG)');if(t&8192)l.push('Simulation');d.feat=l.join(', ')||'keine Angabe';if(BT.ftms)BT.ftms.feat=t;dlog('Trainer kann: '+d.feat)}
function onCPResp(dv){if(dv.getUint8(0)===0x80&&dv.byteLength>=3){var ok=dv.getUint8(2)===1;if(DG.ftms)DG.ftms.last='Befehl 0x'+('0'+dv.getUint8(1).toString(16)).slice(-2)+': '+(ok?'OK':'Fehler '+dv.getUint8(2));if(!ok)console.warn('FTMS Antwort',dv.getUint8(1),dv.getUint8(2))}}
function ftmsSetRes(pct){var b=BT.ftms,rg=b&&b.resRange||[0,200],v=Math.round(rg[0]+(rg[1]-rg[0])*clamp(pct,0,100)/100);ftmsWrite([0x04,clamp(v,0,255)])}
function trainerCtl(){var b=BT.ftms;if(!R||!b||!b.control||b.status!=='verbunden'||R.paused||R.autoPaused)return;var now=performance.now(),tg=curTarget();
 if(R.cfg.mode==='erg'&&tg.p){if((Math.abs(tg.p-tc.lastP)>=3&&now-tc.tP>1000)||now-tc.tP>10000){ftmsSetPower(tg.p);tc.lastP=tg.p;tc.tP=now;tc.lastG=-99;tc.lastR=-1}}
 else if(S.tmode===1){if(tc.lastR!==S.res||now-(tc.tR||0)>10000){ftmsSetRes(S.res);tc.lastR=S.res;tc.tR=now;tc.lastP=-1;tc.lastG=-99}}
 else{var eg=gradeAt(R.route,R.s)*100*(S.diff/100)*(R.int||1);if((Math.abs(eg-tc.lastG)>=.2&&now-tc.tG>1000)||now-tc.tG>10000){ftmsSetGrade(eg);tc.lastG=eg;tc.tG=now;tc.lastP=-1;tc.lastR=-1}}}

/* ANT+ über USB-Stick (WebUSB) – Garmin/Dynastream ANT+ Stick 0x0fcf:0x1008/0x1009 */
var ANT={dev:null,status:'',running:false,buf:[],epIn:1,epOut:1,seen:{}};
function antKey(){var k=ANT_NETWORK_KEY||load('vt.antkey',null);return k&&k.length===8?k:null}
function antMsg(id,data){var a=[0xA4,data.length,id].concat(data),cs=0;for(var i=0;i<a.length;i++)cs^=a[i];a.push(cs);return new Uint8Array(a)}
function antSend(id,data){return ANT.dev.transferOut(ANT.epOut,antMsg(id,data))}
function sleepMs(ms){return new Promise(function(r){setTimeout(r,ms)})}
function usbOk(){return !!(navigator.usb&&window.isSecureContext)}
function antConnect(){if(ANT.dev){antDisconnect();return}if(!antKey()){toast('ANT+-Netzwerkschlüssel fehlt – in der Diagnose eintragen',4000);return}if(!usbOk()){toast('WebUSB fehlt (Chrome, https oder localhost nötig)');return}
 navigator.usb.requestDevice({filters:[{vendorId:0x0fcf}]}).then(antOpen).catch(function(e){if(e&&e.name!=='NotFoundError'){ANT.status='Fehler: '+e.message;dlog('ANT+: '+e.message);toast('ANT+: '+e.message)}updSensorsUI()})}
function antOpen(dev){ANT.dev=dev;ANT.status='öffne …';ANT.buf=[];updSensorsUI();
 return dev.open().then(function(){return dev.configuration?null:dev.selectConfiguration(1)}).then(function(){return dev.claimInterface(0)}).then(function(){
  dev.configuration.interfaces[0].alternate.endpoints.forEach(function(e){if(e.direction==='in')ANT.epIn=e.endpointNumber;else ANT.epOut=e.endpointNumber});
  ANT.running=true;antRead();
  var seq=[[0x4A,[0]],[0x46,[0].concat(antKey())]];
  [[0,11,8182],[1,120,8070]].forEach(function(c){var ch=c[0];seq.push([0x42,[ch,0x00,0]],[0x51,[ch,0,0,c[1],0]],[0x44,[ch,0xFF]],[0x43,[ch,c[2]&255,c[2]>>8]],[0x45,[ch,57]],[0x4B,[ch]])});
  return seq.reduce(function(p,m,i){return p.then(function(){return antSend(m[0],m[1])}).then(function(){return sleepMs(i===0?600:50)})},Promise.resolve());
 }).then(function(){if(ANT.seen.pwr||ANT.seen.hr)antSt();else ANT.status='bereit – sucht Pedale/Puls';var m=load('vt.devs',{});m.ant={id:'usb',name:dev.productName||'ANT+ Stick'};save('vt.devs',m);dlog('ANT+-Stick bereit: '+(dev.productName||'0fcf:'+dev.productId.toString(16)));updSensorsUI();toast('ANT+-Stick bereit')})
 .catch(function(e){ANT.running=false;ANT.status='Fehler: '+e.message;try{dev.close()}catch(x){}ANT.dev=null;dlog('ANT+: '+e.message+(/claim|access|denied|busy/i.test(e.message)?' – unter Linux: udev-Regel und Kernel-Treiber, siehe README':''));updSensorsUI();toast('ANT+: '+e.message)})}
function antRead(){if(!ANT.running||!ANT.dev)return;ANT.dev.transferIn(ANT.epIn,64).then(function(r){
  if(r.data&&r.data.byteLength){var u=new Uint8Array(r.data.buffer,r.data.byteOffset,r.data.byteLength);for(var i=0;i<u.length;i++)ANT.buf.push(u[i]);antParseBuf()}antRead()})
 .catch(function(e){if(!ANT.running)return;ANT.running=false;ANT.status='getrennt';dlog('ANT+ getrennt: '+(e&&e.message));updSensorsUI()})}
function antParseBuf(){var b=ANT.buf;while(b.length>=4){if(b[0]!==0xA4){b.shift();continue}var len=b[1];if(b.length<len+4)return;var m=b.splice(0,len+4),cs=0;for(var i=0;i<m.length-1;i++)cs^=m[i];if(cs!==m[m.length-1])continue;antHandle(m[2],m.slice(3,3+len))}}
function antHandle(id,d){
 if((id===0x4E||id===0x4F)&&d.length>=9){var ch=d[0],p=d.slice(1,9);dgPkt('ant',new DataView(new Uint8Array(d).buffer));
  if(ch===0){if(!ANT.seen.pwr){ANT.seen.pwr=1;dlog('ANT+ Powermeter gefunden');antSt()}if(p[0]===0x10){feed('power','ant',p[6]|(p[7]<<8));if(p[3]!==0xFF)feed('cad','ant',p[3]);var pc=p[2]&0x7F;if(p[2]!==0xFF&&pc>0&&pc<100)feed('bal','ant',(p[2]&0x80)?100-pc:pc)}}
  if(ch===1){if(!ANT.seen.hr){ANT.seen.hr=1;dlog('ANT+ Pulsgurt gefunden');antSt()}if(p[7])feed('hr','ant',p[7])}}
 else if(id===0x40&&d[1]===1&&d[2]===8)dlog('ANT+ Kanal '+d[0]+': Suche abgelaufen')}
function antSt(){ANT.status='empfängt: '+[ANT.seen.pwr?'Powermeter':'',ANT.seen.hr?'Puls':''].filter(Boolean).join(' + ');updSensorsUI()}
function antDisconnect(){ANT.running=false;var d=ANT.dev;ANT.dev=null;ANT.status='';ANT.seen={};forget('ant');if(d){try{d.close()}catch(e){}}dlog('ANT+-Stick getrennt');updSensorsUI()}
function antAuto(){if(!usbOk()||!load('vt.devs',{}).ant)return;navigator.usb.getDevices().then(function(l){var d=l.filter(function(x){return x.vendorId===0x0fcf})[0];if(d&&!ANT.dev){dlog('ANT+-Stick gemerkt, öffne automatisch');antOpen(d)}}).catch(function(){})}

/* Sensoren-Bildschirm */
function renderSensors(){
 var m=load('vt.devs',{});
 $('#btNote').innerHTML=!window.isSecureContext?'<div class="note">Bluetooth braucht https oder http://localhost.</div>':(!navigator.bluetooth?'<div class="note">Kein Web Bluetooth in diesem Browser. Nimm Chrome (Handy oder Ubuntu), unter Ubuntu ggf. chrome://flags → «Experimental Web Platform features» (README).</div>':
  (AUTO.bt?'<p class="mut">✓ Gekoppelte Sensoren verbinden sich nach dem Neuladen automatisch.</p>':'<div class="note">Automatisch wieder verbinden geht in diesem Chrome noch nicht. Einschalten: chrome://flags/#enable-web-bluetooth-new-permissions-backend → Enabled. Sonst nach dem Neuladen einmal pro Sensor «Verbinden» tippen.</div>'));
 $('#sensorRows').innerHTML='<p>Für dein Indoor-Bike reichen die Garmin-Pedale (Leistung + Kadenz), optional ein Pulsgurt. Ein Smart-Trainer ist nicht nötig.</p>'+Object.keys(SENS).map(function(k){var b=BT[k],st=b?b.status:(m[k]?'gemerkt: '+escHtml(m[k].name):'nicht verbunden'),cls=b?(b.status==='verbunden'?'ok':'warn'):'';
  return '<div class="srow"><div>'+SENS[k].label+'<div class="mut" style="font-size:1rem">'+SENS[k].hint+'</div></div><div class="st '+cls+'" id="st-'+k+'">'+(b?escHtml(b.name)+': ':'')+st+'</div><div class="v" id="sv-'+k+'"></div><div><button data-bt="'+k+'" id="bt-'+k+'">'+(b?(b.status==='verbunden'||/verbinde|suche|wartet/.test(b.status)?'Trennen':'Verbinden'):'Verbinden')+'</button></div></div>'}).join('')+
  '<div class="srow"><div>ANT+ USB-Stick<div class="mut" style="font-size:1rem">Garmin/Dynastream · Leistung, Kadenz, Puls</div></div><div class="st '+(ANT.dev?(ANT.running?'ok':'warn'):'')+'" id="st-ant">'+(ANT.dev?ANT.status:(usbOk()?(m.ant?'gemerkt':'nicht verbunden'):'WebUSB fehlt'))+'</div><div class="v" id="sv-ant"></div><div><button id="bt-ant" data-antbtn="1">'+(ANT.dev?'Trennen':'Verbinden')+'</button></div></div>'+
  (!antKey()?'<div class="note" id="antKeyHint">ANT+: Der Netzwerkschlüssel ist nicht hinterlegt. Bitte unter Sensoren → 🔬 Diagnose eintragen (wird nur auf diesem Gerät gespeichert).</div>':'')+
  '<div class="row" style="margin-top:.8rem"><button id="toDiag">🔬 Diagnose (Rohdaten, Batterie, Paketrate)</button></div>';
 $('#simRows').innerHTML='<div class="step"><span>Simulator</span><span></span><button data-sim="on" id="sim-on">'+(sim.on?'Ein ✓':'Aus')+'</button><span></span></div>'+
  '<div class="step"><span>Leistung</span><button data-sim="p-" id="sim-p-">−</button><span class="val">'+sim.power+' W</span><button data-sim="p+" id="sim-p+">+</button></div>'+
  '<div class="step"><span>Kadenz</span><button data-sim="c-" id="sim-c-">−</button><span class="val">'+sim.cad+' U/min</span><button data-sim="c+" id="sim-c+">+</button></div>'+
  '<div class="step"><span>Auto-Fahrer (folgt Workout)</span><span></span><button data-sim="auto" id="sim-auto">'+(sim.auto?'Ein ✓':'Aus')+'</button><span></span></div>';
 updSensorVals()}
function srcVals(k){var v=[];if(SRC.power[k])v.push(Math.round(SRC.power[k].v)+' W');if(SRC.cad[k])v.push(Math.round(SRC.cad[k].v)+' rpm');if(SRC.spd[k])v.push(SRC.spd[k].v.toFixed(1)+' km/h');if(SRC.hr[k])v.push(SRC.hr[k].v+' bpm');if(SRC.bal[k]&&k!=='sim')v.push('L'+SRC.bal[k].v+'/R'+(100-SRC.bal[k].v));return v.join(' · ')}
function updSensorVals(){if(curScreen!=='sensors')return;Object.keys(SENS).concat(['ant']).forEach(function(k){var e=$('#sv-'+k);if(e)e.textContent=(BT[k]||(k==='ant'&&ANT.dev))?srcVals(k):''})}
function updSensorsUI(){if(curScreen==='sensors'){var a=document.activeElement&&document.activeElement.id;renderSensors();if(a&&document.getElementById(a))document.getElementById(a).focus()}if(curScreen==='home')renderHome();if(curScreen==='diag')renderDiag()}

/* Diagnose */
function yn(b){return b?'<span class="ok">ja</span>':'<span class="warn">nein</span>'}
function renderDiag(){
 var standalone=matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches;
 $('#diagTop').innerHTML='<div class="dgrid"><span>Sicherer Kontext (https)</span><b>'+yn(window.isSecureContext)+'</b><span>Web Bluetooth</span><b>'+yn(!!navigator.bluetooth)+'</b><span>Auto-Verbinden (getDevices)</span><b>'+yn(AUTO.bt)+'</b><span>Funksignal beobachten (watchAdvertisements)</span><b>'+yn(AUTO.adv||!!(window.BluetoothDevice&&BluetoothDevice.prototype.watchAdvertisements))+'</b><span>WebUSB (ANT+)</span><b>'+yn(usbOk())+'</b><span>Bildschirm wach (Wake Lock)</span><b>'+yn(!!navigator.wakeLock)+'</b><span>Als App installiert</span><b>'+yn(standalone)+'</b><span>Browser</span><b class="mut">'+(navigator.userAgent.match(/(Android [\d.]+|Linux|Windows NT [\d.]+|Mac OS X [\d_]+)/)||[''])[0]+' · '+(navigator.userAgent.match(/Chrome\/[\d]+/)||['?'])[0]+'</b></div>';
 renderDiagRows();renderDiagTrainer();setDiagLog()}
function renderDiagRows(){var ks=Object.keys(BT);if(ANT.dev)ks.push('ant');var e=$('#diagRows');if(!e)return;
 if(!ks.length){e.innerHTML='<p>Kein Sensor verbunden. Unter «Sensoren» verbinden – hier siehst du dann Rohdaten, Paketrate und Batterie.</p>';return}
 e.innerHTML=ks.map(function(k){var b=BT[k],d=DG[k]||dgNew(),r=dgRate(k),nm=k==='ant'?'ANT+ Stick':SENS[k].label,inf=Object.keys(d.info).map(function(x){return x+': '+d.info[x]}).join(' · ');
  return '<div class="dcard"><div class="dh"><b>'+nm+'</b> <span class="'+((b?b.status==='verbunden':ANT.running)?'ok':'warn')+'">'+(b?escHtml(b.name)+' · '+b.status:ANT.status)+'</span></div><div class="dgrid">'+
   '<span>Werte</span><b>'+(srcVals(k)||'–')+'</b><span>Pakete</span><b class="'+(r>=.5?'ok':'warn')+'">'+d.n+' gesamt · '+r.toFixed(1)+' /s</b><span>Rohdaten</span><b class="mono">'+(d.raw||'–')+'</b>'+
   (k!=='ant'?'<span>Batterie</span><b>'+(d.bat==null?'…':(typeof d.bat==='number'?d.bat+' %':'nicht verfügbar'))+'</b><span>Signal (RSSI)</span><b>'+(d.rssi!=null?d.rssi+' dBm':'–')+'</b>':'')+
   (inf?'<span>Gerät</span><b>'+inf+'</b>':'')+(d.feat?'<span>Trainer kann</span><b>'+d.feat+'</b>':'')+(d.last?'<span>Letzte Antwort</span><b>'+d.last+'</b>':'')+
   '<span>Neu verbunden</span><b>'+d.recon+'×'+(d.lastDisc?' · zuletzt getrennt '+new Date(d.lastDisc).toLocaleTimeString('de-CH'):'')+'</b></div></div>'}).join('')}
function renderDiagTrainer(){var e=$('#diagTrainer');if(!e||e.dataset.v===S.tmode+'/'+S.diff+'/'+S.res+'/'+!!BT.ftms)return;e.dataset.v=S.tmode+'/'+S.diff+'/'+S.res+'/'+!!BT.ftms;
 var a=document.activeElement&&document.activeElement.id;
 e.innerHTML=(BT.ftms?'':'<p class="mut">Kein Smart-Trainer verbunden (für die Garmin-Pedale nicht nötig).</p>')+
  '<div class="step"><span>Modus</span><span></span><button id="dgT-mode">'+['Steigung (Sim)','Widerstand fix'][S.tmode]+'</button><span></span></div>'+
  '<div class="step"><span>Trainer-Schwierigkeit</span><button id="dgT-diff-m">−</button><span class="val">'+S.diff+' %</span><button id="dgT-diff-p">+</button></div>'+
  '<div class="step"><span>Widerstand (fix)</span><button id="dgT-res-m">−</button><span class="val">'+S.res+' %</span><button id="dgT-res-p">+</button></div>'+
  '<div class="row"><button id="dgT-g0">Test: 0 %</button><button id="dgT-g5">Test: 5 % Steigung</button><button id="dgT-p150">Test: 150 W (ERG)</button><button id="dgT-res">Test: Widerstand</button></div>';
 if(a&&document.getElementById(a))document.getElementById(a).focus()}
function diagClick(id){var ok=BT.ftms&&BT.ftms.cp;
 if(id==='dgT-mode'){S.tmode=S.tmode?0:1;saveS()}
 else if(id==='dgT-diff-m'||id==='dgT-diff-p'){S.diff=clamp(S.diff+(id==='dgT-diff-p'?10:-10),0,100);saveS()}
 else if(id==='dgT-res-m'||id==='dgT-res-p'){S.res=clamp(S.res+(id==='dgT-res-p'?5:-5),0,100);saveS()}
 else if(id.indexOf('dgT-')===0){if(!ok){toast('Kein steuerbarer Trainer verbunden');return}
  if(id==='dgT-g0')ftmsSetGrade(0);if(id==='dgT-g5')ftmsSetGrade(5*S.diff/100);if(id==='dgT-p150')ftmsSetPower(150);if(id==='dgT-res')ftmsSetRes(S.res);dlog('Trainer-Test: '+id.slice(4))}
 renderDiagTrainer()}
function diagLogText(){return DLOG.slice(-25).join('\n')||'Noch keine Ereignisse.'}
function setDiagLog(){var e=$('#diagLog');if(!e)return;var t=diagLogText();if(e.textContent!==t)e.textContent=t}
function logText(){return 'IndoorWatt '+VERSION+' Diagnose\n'+navigator.userAgent+'\n'+Object.keys(BT).map(function(k){var d=DG[k]||{};return SENS[k].label+': '+BT[k].name+' · '+BT[k].status+' · '+(d.n||0)+' Pakete · roh '+(d.raw||'')+' · Batt '+d.bat}).join('\n')+'\n'+DLOG.join('\n')}
function copyFallback(t){var ta=document.createElement('textarea');ta.value=t;ta.setAttribute('readonly','');ta.style.cssText='position:fixed;top:0;left:0;width:2px;height:2px;opacity:0;user-select:text;-webkit-user-select:text';
 document.body.appendChild(ta);var ok=false;try{ta.focus();ta.select();ta.setSelectionRange(0,t.length);ok=document.execCommand('copy')}catch(e){ok=false}
 document.body.removeChild(ta);return ok}
function selectLog(){var e=$('#diagLog');if(!e)return;try{var r=document.createRange();r.selectNodeContents(e);var s=getSelection();s.removeAllRanges();s.addRange(r)}catch(x){}}
function copyLog(){var t=logText();
 function fb(){if(copyFallback(t)){toast('Protokoll kopiert');dlog('Protokoll kopiert')}else{selectLog();toast('Kopieren nicht möglich – Text ist markiert: lange drücken → Kopieren',4000)}}
 if(navigator.clipboard&&navigator.clipboard.writeText&&window.isSecureContext){navigator.clipboard.writeText(t).then(function(){toast('Protokoll kopiert')},fb)}else fb()}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;
 if(b.id==='toDiag'){show('diag');return}if(b.dataset.antbtn){antConnect();return}if(b.id==='dgCopy'){copyLog();return}if(b.id.indexOf('dgT-')===0)diagClick(b.id)});
setInterval(function(){vpowFeed();if(curScreen==='diag'){renderDiagRows();setDiagLog()}},500);
dlog('IndoorWatt '+VERSION+' gestartet');
setTimeout(function(){autoReconnect();antAuto()},300);


