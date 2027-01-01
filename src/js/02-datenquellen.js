/* ---------- Datenquellen ---------- */
var SRC={power:{},cad:{},hr:{}};
var PRIO={power:['tv','cp','ftms','sim'],cad:['tv','cp','csc','ftms','sim'],hr:['tv','hrm','ftms','sim']};
var SRCNAME={cp:'Powermeter',ftms:'Trainer',sim:'Simulator',csc:'Kadenzsensor',hrm:'Pulsgurt',tv:'TV'};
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
function sub(svc,uuid,fn){return svc.getCharacteristic(uuid).then(function(c){
 if(c._vtH){try{c.removeEventListener('characteristicvaluechanged',c._vtH)}catch(e){}}
 c._vtH=function(e){try{fn(e.target.value)}catch(err){console.warn('Parse',err)}};
 c.addEventListener('characteristicvaluechanged',c._vtH);
 return c.startNotifications().then(function(){return c},function(e){if(c._vtN&&c.service&&c.service.device&&c.service.device.gatt.connected)return c;throw e}).then(function(c2){c._vtN=1;return c2})})}
var ftmsQ=Promise.resolve();
function ftmsWrite(bytes){var b=BT.ftms;if(!b||!b.cp)return ftmsQ;var c=b.cp,data=new Uint8Array(bytes);
 ftmsQ=ftmsQ.then(function(){return c.writeValueWithResponse?c.writeValueWithResponse(data):c.writeValue(data)}).catch(function(e){console.warn('FTMS',e&&e.message)});return ftmsQ}
function ftmsSetPower(w){w=Math.round(clamp(w,0,2000));ftmsWrite([0x05,w&255,(w>>8)&255])}
function ftmsSetGrade(g){var v=Math.round(clamp(g,-10,20)*100)&0xffff;ftmsWrite([0x11,0,0,v&255,(v>>8)&255,40,51])}
function parseCPM(dv){var f=dv.getUint16(0,true),o=4;feed('power','cp',dv.getInt16(2,true));
 if(f&1){feedBal(dv.getUint8(o),!!(f&2));o+=1}if(f&4)o+=2;if(f&16)o+=6;
 if(f&32)crankUpd('cp',dv.getUint16(o,true),dv.getUint16(o+2,true))}
function parseHR(dv){var f=dv.getUint8(0);feed('hr','hrm',(f&1)?dv.getUint16(1,true):dv.getUint8(1))}
function crankUpd(src,revs,time){var now=performance.now(),c=crank[src];
 if(!c){crank[src]={revs:revs,time:time,move:now,rpm:0};return}
 var dr=(revs-c.revs+65536)%65536,dt=(time-c.time+65536)%65536;
 if(dr>0&&dt>0&&dr<=10){var rpm=dr*61440/dt;if(rpm<250)c.rpm=rpm;c.move=now;c.revs=revs;c.time=time}
 else if(dr>10){c.revs=revs;c.time=time;c.move=now}
 else if(now-c.move>3000)c.rpm=0;
 feed('cad',src,c.rpm)}

