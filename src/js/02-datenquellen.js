/* ---------- Datenquellen ---------- */
var SRC={power:{},cad:{},hr:{}};
var PRIO={power:['cp','ftms','sim'],cad:['cp','csc','ftms','sim'],hr:['hrm','ftms','sim']};
var SRCNAME={cp:'Powermeter',ftms:'Trainer',sim:'Simulator',csc:'Kadenzsensor',hrm:'Pulsgurt'};
function feed(kind,src,v){SRC[kind][src]={v:v,t:performance.now()}}
function cur(kind){var now=performance.now(),l=PRIO[kind];for(var i=0;i<l.length;i++){var e=SRC[kind][l[i]];if(e&&now-e.t<3000)return{v:e.v,src:l[i]}}return{v:0,src:''}}

/* ---------- Simulator ---------- */
var sim={on:Q.get('sim')==='1',auto:Q.get('auto')==='1',power:150,cad:85,hr:70,eff:0,effCad:0};
function simFeed(dt){
 if(!sim.on)return;
 var p=sim.power,c=sim.cad;
 if(sim.auto&&R&&!R.paused&&!R.ended){var tg=curTarget();
  if(tg.p)p=tg.p;else p=S.ftp*(.68+clamp(gradeAt(R.route,R.s)*3,-.25,.25));
  if(tg.c)c=(tg.c[0]+tg.c[1])/2;
  p+=Math.sin(performance.now()/900)*6;c+=Math.sin(performance.now()/1300)*1.5}
 if(R&&R.paused)p=0;
 sim.eff=Math.max(0,Math.round(p));sim.effCad=p>0?Math.round(c):0;
 var th=60+(S.maxhr-60)*clamp(sim.eff/(S.ftp*1.25),0,1);
 sim.hr+=(th-sim.hr)*Math.min(1,dt/25);
 feed('power','sim',sim.eff);feed('cad','sim',sim.effCad);feed('hr','sim',Math.round(sim.hr));feed('bal','sim',49+Math.round(Math.sin(performance.now()/7000)*1.5));
}

/* ---------- Bluetooth ---------- */
var SENS={
 cp:{label:'Garmin-Pedale (Powermeter)',hint:'Rally / Vector · Leistung + Kadenz',svc:0x1818},
 ftms:{label:'Smart-Trainer (optional)',hint:'nur falls vorhanden · ERG/Steigung',svc:0x1826},
 csc:{label:'Kadenzsensor',hint:'Cycling Speed & Cadence',svc:0x1816},
 hrm:{label:'Pulsgurt',hint:'z. B. Garmin HRM, Polar',svc:0x180d}
};
var BT={},crank={};
function btOk(){return !!(navigator.bluetooth&&window.isSecureContext)}
function btConnect(kind){
 if(!btOk()){toast(window.isSecureContext?'Web Bluetooth fehlt – siehe README':'Bitte über http://localhost öffnen');return}
 navigator.bluetooth.requestDevice({filters:[{services:[SENS[kind].svc]}],optionalServices:[0x1826,0x1818,0x1816,0x180d,0x180a]}).then(function(dev){
  if(BT[kind]&&BT[kind].dev!==dev)btDisconnect(kind);
  BT[kind]={dev:dev,status:'verbinde …',retries:0,name:dev.name||'Gerät'};
  dev.addEventListener('gattserverdisconnected',function(){onDisc(kind)});
  return btSetup(kind);
 }).catch(function(e){if(e&&e.name!=='NotFoundError')toast('Verbindung fehlgeschlagen: '+e.message);if(BT[kind]&&BT[kind].status!=='verbunden')BT[kind].status='Fehler';updSensorsUI()});
}
function sub(svc,uuid,fn){return svc.getCharacteristic(uuid).then(function(c){
 if(c._vtH){try{c.removeEventListener('characteristicvaluechanged',c._vtH)}catch(e){}}
 c._vtH=function(e){try{fn(e.target.value)}catch(err){console.warn('Parse',err)}};
 c.addEventListener('characteristicvaluechanged',c._vtH);
 return c.startNotifications().then(function(){return c},function(e){if(c._vtN&&c.service&&c.service.device&&c.service.device.gatt.connected)return c;throw e}).then(function(c2){c._vtN=1;return c2})})}
function btSetup(kind){
 var b=BT[kind];if(!b)return Promise.resolve();b.status='verbinde …';updSensorsUI();
 return b.dev.gatt.connect().then(function(server){return server.getPrimaryService(SENS[kind].svc)}).then(function(svc){
  if(kind==='ftms')return sub(svc,0x2ad2,parseIBD).then(function(){
    return sub(svc,0x2ad9,onCPResp).then(function(c){b.cp=c;b.control=true;ftmsWrite([0x00]);ftmsWrite([0x07]);tc.lastP=-1;tc.lastG=-99}).catch(function(){b.control=false})});
  if(kind==='cp')return sub(svc,0x2a63,parseCPM);
  if(kind==='csc')return sub(svc,0x2a5b,parseCSC);
  if(kind==='hrm')return sub(svc,0x2a37,parseHR);
 }).then(function(){b.status='verbunden';b.retries=0;updSensorsUI();toast(SENS[kind].label+' verbunden')});
}
function onDisc(kind){var b=BT[kind];if(!b||b.manual)return;b.status='getrennt – verbinde neu …';if(b.cp)b.cp=null;updSensorsUI();reconnect(kind)}
function reconnect(kind){var b=BT[kind];if(!b||b.manual)return;
 if(b.retries>=6){b.status='getrennt';updSensorsUI();toast(SENS[kind].label+' getrennt');return}
 b.retries++;setTimeout(function(){if(!BT[kind]||BT[kind]!==b)return;btSetup(kind).catch(function(){reconnect(kind)})},Math.min(15000,1000*Math.pow(2,b.retries)))}
function btDisconnect(kind){var b=BT[kind];if(!b)return;b.manual=true;try{b.dev.gatt.disconnect()}catch(e){}delete BT[kind];crank[kind]=null;updSensorsUI()}
var ftmsQ=Promise.resolve();
function ftmsWrite(bytes){var b=BT.ftms;if(!b||!b.cp)return ftmsQ;var c=b.cp,data=new Uint8Array(bytes);
 ftmsQ=ftmsQ.then(function(){return c.writeValueWithResponse?c.writeValueWithResponse(data):c.writeValue(data)}).catch(function(e){console.warn('FTMS',e&&e.message)});return ftmsQ}
function ftmsSetPower(w){w=Math.round(clamp(w,0,2000));ftmsWrite([0x05,w&255,(w>>8)&255])}
function ftmsSetGrade(g){var v=Math.round(clamp(g,-10,20)*100)&0xffff;ftmsWrite([0x11,0,0,v&255,(v>>8)&255,40,51])}
function onCPResp(dv){if(dv.getUint8(0)===0x80&&dv.byteLength>=3&&dv.getUint8(2)!==1)console.warn('FTMS Antwort',dv.getUint8(1),dv.getUint8(2))}
function parseIBD(dv){var o=0,f=dv.getUint16(o,true);o+=2;
 if(!(f&1))o+=2;if(f&2)o+=2;
 if(f&4){feed('cad','ftms',dv.getUint16(o,true)/2);o+=2}
 if(f&8)o+=2;if(f&16)o+=3;if(f&32)o+=2;
 if(f&64){feed('power','ftms',dv.getInt16(o,true));o+=2}
 if(f&128)o+=2;if(f&256)o+=5;
 if(f&512&&o<dv.byteLength){var h=dv.getUint8(o);if(h)feed('hr','ftms',h)}}
function parseCPM(dv){var f=dv.getUint16(0,true),o=4;feed('power','cp',dv.getInt16(2,true));
 if(f&1){feedBal(dv.getUint8(o),!!(f&2));o+=1}if(f&4)o+=2;if(f&16)o+=6;
 if(f&32)crankUpd('cp',dv.getUint16(o,true),dv.getUint16(o+2,true))}
function parseCSC(dv){var f=dv.getUint8(0),o=1;if(f&1)o+=6;if(f&2)crankUpd('csc',dv.getUint16(o,true),dv.getUint16(o+2,true))}
function parseHR(dv){var f=dv.getUint8(0);feed('hr','hrm',(f&1)?dv.getUint16(1,true):dv.getUint8(1))}
function crankUpd(src,revs,time){var now=performance.now(),c=crank[src];
 if(!c){crank[src]={revs:revs,time:time,move:now,rpm:0};return}
 var dr=(revs-c.revs+65536)%65536,dt=(time-c.time+65536)%65536;
 if(dr>0&&dt>0&&dr<=10){var rpm=dr*61440/dt;if(rpm<250)c.rpm=rpm;c.move=now;c.revs=revs;c.time=time}
 else if(dr>10){c.revs=revs;c.time=time;c.move=now}
 else if(now-c.move>3000)c.rpm=0;
 feed('cad',src,c.rpm)}

