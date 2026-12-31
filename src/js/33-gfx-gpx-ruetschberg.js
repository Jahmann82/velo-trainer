/* ========== v0.17.9: GPX-Gfx Rüetschberg-Runde ==========
   ch_ruetschberg. Gelände/Orthofoto über 34-gfx-geo.js (swissALTI3D/SWISSIMAGE © swisstopo).
   Bichelsee aus OSM (ODbL). Gebäude-Grundrisse OSM building=* (ODbL), Höhen swissBUILDINGS3D © swisstopo.
   Strassenbreite nach OSM-highway. */
function isGfxGpxRuetschberg(r){return !!(r&&r.id==='ch_ruetschberg'&&typeof RB_GEO!=='undefined')}
function rbLakePts(){
 if(RB_GEO._lp)return RB_GEO._lp;
 function u8(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
 var v=new Int16Array(u8(RB_GEO.lake).buffer),p=[];
 for(var i=0;i+1<v.length;i+=2)p.push([v[i]*2,v[i+1]*2]);
 return RB_GEO._lp=p}
/* Gebäude-Grundrisse: lokale Ost/Nord-Meter → Welt (x, −Nord als z) */
function rbFootprints(){
 if(RB_GEO._fpDecoded)return RB_GEO._fpDecoded;
 if(!RB_GEO.fp)return RB_GEO._fpDecoded=[];
 function u8(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
 var buf=u8(RB_GEO.fp),dv=new DataView(buf.buffer),o=0,out=[];
 while(o+6<=buf.length){
  var cx=dv.getInt16(o,true),cy=dv.getInt16(o+2,true),h=buf[o+4]*0.2,nk=buf[o+5];o+=6;
  var n=nk&15,kind=(nk>>4)&3,poly=[];
  for(var k=0;k<n&&o+2<=buf.length;k++,o+=2)poly.push([cx+dv.getInt8(o),-(cy+dv.getInt8(o+1))]);
  if(poly.length>=3)out.push({x:cx,z:-cy,h:h,kind:kind,poly:poly})}
 return RB_GEO._fpDecoded=out}
function rbTheme(r){
 if(!r||!r.theme||r._rbTheme)return;r._rbTheme=1;
 var th=r.theme;delete th._k;delete th._e;
 th.sky=['#6b9fd4','#d7e8f5'];th.fog='#c4d4e2';
 th.grass=['#5a8a3c','#4f7e34'];th.side=['#7a7a5e','#6e6e54'];
 th.road=['#5c6066','#54585e'];th.rumble=['#9a9688','#8e8a7c'];
 th.lane='#f7f7f4';th.far='#6a7a5a';th.gfxGpxSoft=1;
 /* Vegetation nur als Geo-Fotobillboards – keine Sprite-Pines/Büsche */
 th.sprites=['house','grass','rock','house','grass','rock','house','grass'];
}
/* Extrudierter Grundriss mit Satteldach (Swiss-plausible Farben, LOD ohne Fenster in der Ferne) */
function rbFootprintHouse(A,poly,y0,h,seed,lod,kind){
 var n=poly.length;if(n<3)return;
 var i,j,cx=0,cz=0;for(i=0;i<n;i++){cx+=poly[i][0];cz+=poly[i][1]}cx/=n;cz/=n;
 var hsh=hash(seed*7.3+1),h2=hash(seed*3.1+9),h3=hash(seed*5.7+4);
 var plaster=[[.93,.90,.83],[.91,.84,.70],[.95,.93,.89],[.87,.79,.68],[.84,.86,.84],[.93,.82,.68]][Math.floor(hsh*6)];
 var timber=[[.46,.29,.17],[.38,.23,.13],[.56,.37,.21],[.30,.20,.13]][Math.floor(h2*4)];
 var roof=kind===1?[[.33,.26,.20],[.36,.28,.22],[.27,.25,.24]][Math.floor(h3*3)]:[[.38,.30,.24],[.34,.28,.24],[.30,.29,.30],[.42,.32,.26]][Math.floor(h2*4)];
 var wall=kind===1?timber:sh(plaster,3.0),wallMat=kind===1?MAT_WOOD:MAT_WALL,roofMat=MAT_ROOF;
 var y1=y0+Math.max(2.8,Math.min(22,h)),rh=Math.min(3.2,Math.max(1.2,h*.22));
 /* Sockel wie bzHouse/bzSeatHouse: −0,65 … +0,15, damit der Fuss 10 cm im Gelände sitzt */
 for(i=0;i<n;i++){j=(i+1)%n;var a=poly[i],b=poly[j];
  qd(A,[a[0],y0-.65,a[1]],[b[0],y0-.65,b[1]],[b[0],y0+.15,b[1]],[a[0],y0+.15,a[1]],[.50,.48,.45],wallMat)}
 /* Wände */
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];
  qd(A,[a[0],y0,a[1]],[b[0],y0,b[1]],[b[0],y1,b[1]],[a[0],y1,a[1]],sh(wall,.92+.08*(i%2)),wallMat)}
 /* First entlang der längsten Kante */
 var best=0,bi=0;for(i=0;i<n;i++){j=(i+1)%n;var L=Math.hypot(poly[j][0]-poly[i][0],poly[j][1]-poly[i][1]);if(L>best){best=L;bi=i}}
 var a0=poly[bi],a1=poly[(bi+1)%n],dx=a1[0]-a0[0],dz=a1[1]-a0[1],ll=Math.hypot(dx,dz)||1;
 var tx=dx/ll,tz=dz/ll,px=-tz,pz=tx;
 /* Dachflächen: First in der Mitte, Traufe an den Seiten */
 var ridge=[];
 for(i=0;i<n;i++){var q=poly[i],sx=(q[0]-cx)*px+(q[1]-cz)*pz;ridge.push([cx+px*sx*.15,y1+rh,cz+pz*sx*.15])}
 for(i=0;i<n;i++){j=(i+1)%n;
  qd(A,[poly[i][0],y1,poly[i][1]],[poly[j][0],y1,poly[j][1]],[ridge[j][0],ridge[j][1],ridge[j][2]],[ridge[i][0],ridge[i][1],ridge[i][2]],sh(roof,i%2?.9:1.05),roofMat)}
 /* Einfache Fenster nur nah */
 if(lod>0){var glass=[[.19,.25,.33]],frame=[[.88,.87,.83]];
  for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var elen=Math.hypot(b[0]-a[0],b[1]-a[1]);if(elen<4)continue;
   var ux=(b[0]-a[0])/elen,uz=(b[1]-a[1])/elen,nx=-uz,nz=ux,floors=Math.max(1,Math.floor((y1-y0)/2.7));
   for(var f=0;f<floors;f++){var wy=y0+.9+f*2.7;if(wy+1.1>y1-.2)continue;
    for(var u=1.4;u<elen-1.4;u+=2.6){var wx=a[0]+ux*u+nx*.04,wz=a[1]+uz*u+nz*.04;
     qd(A,[wx-ux*.45,wy,wz-uz*.45],[wx+ux*.45,wy,wz+uz*.45],[wx+ux*.45,wy+1.1,wz+uz*.45],[wx-ux*.45,wy+1.1,wz-uz*.45],glass[0],0);
     if(lod>1)qd(A,[wx-ux*.52,wy-.05,wz-uz*.52],[wx+ux*.52,wy-.05,wz+uz*.52],[wx+ux*.52,wy+1.15,wz+uz*.52],[wx-ux*.52,wy+1.15,wz-uz*.52],frame[0],0)}}}}
}
/* Gebäude und Strassenbreiten an GPX-Index nach dem Resampling mappen */
function rbDecorate(r){
 if(!isGfxGpxRuetschberg(r)||r._rbDecor)return;r._rbDecor=1;r.gfxGpx=1;
 rbTheme(r);
 r.desc+=' · OSM/BRouter (ODbL) · © swisstopo · swissBUILDINGS3D';
 var p0=decPts(BUILTIN_GPX.ruetschberg.d),lat0=p0[0][0],lon0=p0[0][1];
 var kx=Math.cos(lat0*Math.PI/180)*111320,ky=110540;
 /* Strassen-Halbbreite je Streckenindex (m), nach Streckenanteil der GPX-Rohpunkte.
    Index-Schritt wäre 1, sobald die Route mehr Samples als Rohpunkte hat – dann bliebe
    ab ~km 2 die letzte Breite stehen. Wechsel an Kreuzungen über ~40 m auslaufen. */
 var rw=new Float32Array(r.n),hw=RB_GEO.rw,i,k=0;
 var gcum=[0];
 for(i=1;i<p0.length;i++){var gdx=(p0[i][1]-p0[i-1][1])*kx,gdy=(p0[i][0]-p0[i-1][0])*ky;gcum.push(gcum[i-1]+Math.hypot(gdx,gdy))}
 var gL=gcum[gcum.length-1]||1,rL=r.real||gL;
 for(i=0;i<r.n;i++){
  var d=Math.min(gL,r.loop?((i*SEG)%(r.len||rL||1)):Math.min(rL,i*SEG));
  if(d>gL)d=gL;
  while(k<gcum.length-2&&gcum[k+1]<d)k++;
  var gt=(d-gcum[k])/((gcum[k+1]-gcum[k])||1);
  var wa=hw[Math.min(hw.length-1,k)]||30,wb=hw[Math.min(hw.length-1,k+1)]||30;
  rw[i]=(wa+(wb-wa)*gt)*.1}
 var lim=.05,pass,prev;
 for(pass=0;pass<4;pass++){
  for(i=1;i<r.n;i++){prev=rw[i-1];if(rw[i]>prev+lim)rw[i]=prev+lim;if(rw[i]<prev-lim)rw[i]=prev-lim}
  for(i=r.n-2;i>=0;i--){prev=rw[i+1];if(rw[i]>prev+lim)rw[i]=prev+lim;if(rw[i]<prev-lim)rw[i]=prev-lim}
  if(r.loop){prev=rw[r.n-1];if(rw[0]>prev+lim)rw[0]=prev+lim;if(rw[0]<prev-lim)rw[0]=prev-lim;
   prev=rw[0];if(rw[r.n-1]>prev+lim)rw[r.n-1]=prev+lim;if(rw[r.n-1]<prev-lim)rw[r.n-1]=prev-lim}}
 r.roadHalf=rw;
 /* Gebäude-Grundrisse an echte Positionen; Marker in sp für Zählprüfungen */
 var fps=rbFootprints(),kept=0;
 for(i=0;i<fps.length;i++){var B=fps[i];
  var nr=nearestRoad1651(r,B.x,B.z);if(nr.d>90)continue;
  var corr=(r.roadHalf[nr.i]||3.5)+1;
  /* Kein Grundriss-Punkt im Fahrbahnkorridor */
  var hit=0,p;
  for(var q=0;q<B.poly.length;q++){p=B.poly[q];if(nearestRoad1651(r,p[0],p[1]).d<corr){hit=1;break}}
  if(hit||nr.d<corr)continue;
  var C=rpos(r,nr.i),R0=rright(r,nr.i),dx=B.x-C[0],dz=B.z-C[2],off=dx*R0[0]+dz*R0[2];
  if(Math.abs(off)<corr+0.5)continue;
  if(houseOnOtherRoad1651(r,nr.i,off,Math.max(8,Math.sqrt(B.h)*2)))continue;
  var fl=Math.max(1,Math.round(B.h/2.85));
  (r.sp[nr.i]||(r.sp[nr.i]=[])).push({t:'house',x:off,w:Math.max(6,Math.min(18,Math.sqrt(B.h*40))),fl:fl,rb:1,poly:B.poly,hh:B.h,kind:B.kind,wx:B.x,wz:B.z,seed:i*17+nr.i});
  kept++}
 r._rbHouses=kept}
var _addTrack_rb=addTrack;
addTrack=function(def){var r=_addTrack_rb(def);if(r&&isGfxGpxRuetschberg(r))rbDecorate(r);return r};
if(typeof ROUTES!=='undefined'&&ROUTES.ch_ruetschberg){ROUTES.ch_ruetschberg._rbDecor=0;rbDecorate(ROUTES.ch_ruetschberg)}
/* Strassenbreite nach Typ (primary breiter, Radweg schmaler) */
var _rbAlpK=gfxGpxAlpK;
gfxGpxAlpK=function(r,i,sd){var k=_rbAlpK(r,i,sd);return r.roadHalf?k*(r.roadHalf[Math.min(r.n-1,i)]/3.15):k};
/* Texturen + Geodaten-Vegetation (wie Gotthard/Brienzersee) */
var _rbTextured=gfxGpxTextured;
gfxGpxTextured=function(r){return _rbTextured(r)||isGfxGpxRuetschberg(r)};
var _rbBuildInst=buildInst11;
buildInst11=function(r){_rbBuildInst(r);if(!isGfxGpxRuetschberg(r)||!G.i11||!G.i11.bk)return;
 G.i11.bk.forEach(function(b){if(!b)return;['pine','tree','bush','fence'].forEach(function(k){if(b[k])b[k].length=0})});
 G.i11.visKey=null;if(G.i11.mesh)['pine','tree','bush','fence'].forEach(function(k){if(G.i11.mesh[k])G.i11.mesh[k].cnt=0})};
var _rbStart=startRide;startRide=function(cfg){var o=_rbStart.apply(this,arguments);if(R&&isGfxGpxRuetschberg(R.route))gfxGpxLoadTex();return o};
