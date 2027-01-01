/* ========== v0.17.17: OSM-Grundrisse Gotthard und Brienzersee ==========
   Gleiches Fassadensystem und dithered LOD wie die Rüetschberg-Runde.
   Uri/Tessin: Stein im Erdgeschoss, Holz oben. Brienzersee-Route: Chalets. */
function geoFootprintsOn(r){
 if(!r)return false;
 if(isGfxGpxRuetschberg(r))return true;
 if(r.id==='ch_gotthard')return typeof GT_BLD!=='undefined'&&!!GT_BLD.fp;
 if(r.id==='ch_brienzersee')return typeof BZ_BLD!=='undefined'&&!!BZ_BLD.fp;
 return false}
function geoHouseStyle(r,h){
 if(r&&r.id==='ch_gotthard')return 'steinholz';
 if(r&&r.id==='ch_brienzersee')return 'chalet';
 return 'thurgau'}
/* Dorf- und Weilerhäuser bleiben Stein und Holz; Scheunen behalten die Schalung. */
function geoDecodeFp32(blobB64){
 if(!blobB64)return [];
 function u8(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
 var buf=u8(blobB64),dv=new DataView(buf.buffer),o=0,out=[];
 while(o+10<=buf.length){
  var cx=dv.getInt32(o,true),cy=dv.getInt32(o+4,true),h=buf[o+8]*0.2,nk=buf[o+9];o+=10;
  var n=nk&15,kind=(nk>>4)&3,poly=[];
  for(var k=0;k<n&&o+2<=buf.length;k++,o+=2)poly.push([cx+dv.getInt8(o),-(cy+dv.getInt8(o+1))]);
  if(poly.length>=3)out.push({x:cx,z:-cy,h:h,kind:kind,poly:poly})}
 return out}
function geoPlaceFootprints(r,pack,gpxKey){
 if(!r||!pack||!pack.fp||r._fpDecor)return;r._fpDecor=1;
 var p0=decPts(BUILTIN_GPX[gpxKey].d);
 var fps=pack._fp||(pack._fp=geoDecodeFp32(pack.fp)),kept=0,i;
 for(i=0;i<fps.length;i++){var B=fps[i];
  var nr=nearestRoad1651(r,B.x,B.z);if(nr.d>90)continue;
  var corr=((r.roadHalf&&r.roadHalf[nr.i])||3.15)+1;
  var hit=0,p,q;
  for(q=0;q<B.poly.length;q++){p=B.poly[q];if(nearestRoad1651(r,p[0],p[1]).d<corr){hit=1;break}}
  if(hit||nr.d<corr)continue;
  var C=rpos(r,nr.i),R0=rright(r,nr.i),dx=B.x-C[0],dz=B.z-C[2],off=dx*R0[0]+dz*R0[2];
  if(Math.abs(off)<corr+0.5)continue;
  if(typeof houseOnOtherRoad1651==='function'&&houseOnOtherRoad1651(r,nr.i,off,Math.max(8,Math.sqrt(B.h)*2)))continue;
  if(r.id==='ch_brienzersee'&&typeof bzWaterAt==='function'){
   var wet=0,pts=[[B.x,B.z]].concat(B.poly);
   for(q=0;q<pts.length&&!wet;q++){
    var nrw=nearestRoad1651(r,pts[q][0],pts[q][1]),Cw=rpos(r,nrw.i),Rw=rright(r,nrw.i);
    var offw=(pts[q][0]-Cw[0])*Rw[0]+(pts[q][1]-Cw[2])*Rw[2],ww=bzWaterAt(nrw.i,offw<0?-1:1);
    if(ww&&Math.abs(offw)>ww.a&&Math.abs(offw)<ww.b)wet=1}
   if(wet)continue}
  var fl=Math.max(1,Math.round(B.h/2.85));
  var seed=((Math.round(B.x)*73856093)^(Math.round(B.z)*19349663)^(i*83492791))>>>0;
  (r.sp[nr.i]||(r.sp[nr.i]=[])).push({t:'house',x:off,w:Math.max(6,Math.min(18,Math.sqrt(B.h*40))),fl:fl,rb:1,poly:B.poly,hh:B.h,kind:B.kind,wx:B.x,wz:B.z,seed:seed});
  kept++}
 r._fpHouses=kept;
 if(r.id==='ch_brienzersee')r._bzSp=null;
 if(r.desc&&r.desc.indexOf('swissBUILDINGS3D')<0)r.desc+=' · OSM building (ODbL) · swissBUILDINGS3D'}
function geoDecorateRouteBuildings(r){
 if(!r)return;
 if(r.id==='ch_gotthard'&&typeof GT_BLD!=='undefined')geoPlaceFootprints(r,GT_BLD,'gotthard');
 if(r.id==='ch_brienzersee'&&typeof BZ_BLD!=='undefined')geoPlaceFootprints(r,BZ_BLD,'brienzersee')}
var _addTrack_fp=addTrack;
addTrack=function(def){var r=_addTrack_fp(def);geoDecorateRouteBuildings(r);return r};
if(typeof ROUTES!=='undefined'){
 if(ROUTES.ch_gotthard){ROUTES.ch_gotthard._fpDecor=0;geoDecorateRouteBuildings(ROUTES.ch_gotthard)}
 if(ROUTES.ch_brienzersee){ROUTES.ch_brienzersee._fpDecor=0;geoDecorateRouteBuildings(ROUTES.ch_brienzersee)}
}
