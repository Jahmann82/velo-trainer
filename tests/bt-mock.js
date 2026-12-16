(function(){
 if(!/mock=1/.test(location.search))return;
 var log=window.__btlog=[];window.__devs={};
 function DV(a){return new DataView(new Uint8Array(a).buffer)}
 function txt(s){return DV(Array.from(new TextEncoder().encode(s)))}
 var granted=JSON.parse(localStorage.getItem('__granted')||'[]');
 function mkChar(uuid,o,dev){var c=new EventTarget();c.uuid=uuid;c.value=null;
  c.startNotifications=function(){if(o.gen&&!c._iv){c._iv=setInterval(function(){if(!dev.gatt.connected)return;c.value=o.gen();c.dispatchEvent(new Event('characteristicvaluechanged'))},o.ms||250)}return Promise.resolve(c)};
  c.readValue=function(){return Promise.resolve(o.read?o.read():DV([0]))};
  c.writeValueWithResponse=function(d){var a=Array.from(new Uint8Array(d.buffer?d.buffer:d));log.push([uuid,a]);setTimeout(function(){c.value=DV([0x80,a[0],1]);c.dispatchEvent(new Event('characteristicvaluechanged'))},20);return Promise.resolve()};
  return c}
 function mkDev(id,name,svcs){var d=new EventTarget();d.id=id;d.name=name;var services={},server={connected:false,getPrimaryService:function(u){return services[u]?Promise.resolve(services[u]):Promise.reject(new DOMException('no service','NotFoundError'))}};
  d.gatt={get connected(){return server.connected},connect:function(){if(d.offline)return new Promise(function(_,rj){setTimeout(function(){rj(new DOMException('Gerät nicht erreichbar','NetworkError'))},150)});server.connected=true;window.__connects=(window.__connects||0)+1;return Promise.resolve(server)},disconnect:function(){server.connected=false;setTimeout(function(){d.dispatchEvent(new Event('gattserverdisconnected'))},0)}};
  Object.keys(svcs).forEach(function(su){var chars={},s={getCharacteristic:function(u){return chars[u]?Promise.resolve(chars[u]):Promise.reject(new DOMException('no char','NotFoundError'))}};Object.keys(svcs[su]).forEach(function(cu){chars[cu]=mkChar(+cu,svcs[su][cu],d)});services[su]=s});
  d.watchAdvertisements=function(o){window.__watch=(window.__watch||0)+1;clearInterval(d._wi);d._wi=setInterval(function(){if(o&&o.signal&&o.signal.aborted){clearInterval(d._wi);return}if(!d.offline){var ev=new Event('advertisementreceived');ev.rssi=-58;d.dispatchEvent(ev)}},300);return Promise.resolve()};
  d.__drop=function(off){d.offline=!!off;server.connected=false;d.dispatchEvent(new Event('gattserverdisconnected'))};
  window.__devs[id]=d;return d}
 var bat={0x180f:{0x2a19:{read:function(){return DV([87])}}},0x180a:{0x2a29:{read:function(){return txt('Garmin')}},0x2a24:{read:function(){return txt('Rally XC200')}},0x2a26:{read:function(){return txt('4.10')}}}};
 var cr={acc:0},wh={acc:0};
 function cpGen(){cr.acc+=.25*1.5;var n=Math.floor(cr.acc),t=Math.round(n/1.5*1024)&0xffff;return DV([0x23,0,205,0,98,n&255,(n>>8)&255,t&255,t>>8])}
 function spdGen(){wh.acc+=.25*3.959;var n=Math.floor(wh.acc),t=Math.round(n/3.959*1024)&0xffff;return DV([1,n&255,(n>>8)&255,0,0,t&255,t>>8])}
 function mk(kind){
  if(kind==='cp')return mkDev('dev-cp','Rally 200',Object.assign({0x1818:{0x2a63:{gen:cpGen}}},bat));
  if(kind==='spd')return mkDev('dev-spd','Speed Sensor 2',{0x1816:{0x2a5b:{gen:spdGen}},0x180f:bat[0x180f]});
  if(kind==='ftms')return mkDev('dev-ftms','KICKR CORE',{0x1826:{0x2ad2:{gen:function(){return DV([0x44,0,0xb8,0x0b,180,0,150,0])}},0x2ad9:{},0x2acc:{read:function(){return DV([0,0,0,0,14,32,0,0])}}}});
  if(kind==='hrm')return mkDev('dev-hrm','HRM-Pro',{0x180d:{0x2a37:{gen:function(){return DV([0,128])},ms:1000}}});
 }
 var bySvc={6168:'cp',6166:'spd',6182:'ftms',6157:'hrm'},byId={'dev-cp':'cp','dev-spd':'spd','dev-ftms':'ftms','dev-hrm':'hrm'};
 var bt={requestDevice:function(o){var k=bySvc[o.filters[0].services[0]];var d=mk(k);if(granted.indexOf(d.id)<0){granted.push(d.id);localStorage.setItem('__granted',JSON.stringify(granted))}return Promise.resolve(d)}};
 if(!localStorage.getItem('__nogetdev'))bt.getDevices=function(){return Promise.resolve(granted.map(function(id){return mk(byId[id])}))};
 Object.defineProperty(navigator,'bluetooth',{value:bt,configurable:true});
 var antLog=window.__antlog=[],cnt=0;
 function antM(id,d){var a=[0xA4,d.length,id].concat(d),cs=0;a.forEach(function(x){cs^=x});a.push(cs);return a}
 var usbDev={vendorId:0x0fcf,productId:0x1008,productName:'ANT USBStick2',configuration:null,
  open:function(){return Promise.resolve()},selectConfiguration:function(){this.configuration={interfaces:[{alternate:{endpoints:[{direction:'in',endpointNumber:1},{direction:'out',endpointNumber:1}]}}]};return Promise.resolve()},
  claimInterface:function(){return Promise.resolve()},close:function(){return Promise.resolve()},
  transferOut:function(ep,d){antLog.push(Array.from(d));return Promise.resolve({status:'ok'})},
  transferIn:function(){return new Promise(function(r){setTimeout(function(){cnt++;var b=[];if(antLog.some(function(a){return a[2]===0x4B})){if(cnt%3===0)b.push(0x11);b=b.concat(antM(0x4E,[0,0x10,cnt&255,0x80|52,88,0,0,0xDC,0x00]));if(cnt%2)b=b.concat(antM(0x4E,[1,0,0,0,0,0,0,0,142]))}r({status:'ok',data:new DataView(new Uint8Array(b).buffer)})},120)})}};
 Object.defineProperty(navigator,'usb',{value:{requestDevice:function(){localStorage.setItem('__usbg','1');return Promise.resolve(usbDev)},getDevices:function(){return Promise.resolve(localStorage.getItem('__usbg')?[usbDev]:[])}},configurable:true});
})();