/* ========== v0.17.13: GPX-Gfx Rüetschberg-Runde ==========
   ch_ruetschberg. Gelände/Orthofoto über 34-gfx-geo.js (swissALTI3D/SWISSIMAGE © swisstopo).
   Bichelsee aus OSM (ODbL). Gebäude-Grundrisse OSM building=* (ODbL), Höhen swissBUILDINGS3D © swisstopo.
   Strassenbreite nach OSM-highway. Fassaden: Etagen/Fenster/Türen/Balkone, Scheunen eigen, Thurgauer Materialien. */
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
/* Extrudierter Grundriss: Höhen swissBUILDINGS3D/OSM, Sattel-/Walmdach, Thurgauer Fassaden, LOD */
function rbFootprintHouse(A,poly,y0,h,seed,lod,kind){
 var n=poly.length;if(n<3)return;
 var i,j,cx=0,cz=0,minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
 for(i=0;i<n;i++){cx+=poly[i][0];cz+=poly[i][1];minX=Math.min(minX,poly[i][0]);maxX=Math.max(maxX,poly[i][0]);minZ=Math.min(minZ,poly[i][1]);maxZ=Math.max(maxZ,poly[i][1])}
 cx/=n;cz/=n;
 var hsh=hash(seed*7.3+1),h2=hash(seed*3.1+9),h3=hash(seed*5.7+4),barn=kind===1,apt=kind===2,ind=kind===3;
 var plaster=[[.93,.90,.83],[.91,.84,.70],[.95,.93,.89],[.87,.79,.68],[.84,.86,.84],[.93,.82,.68],[.89,.86,.78],[.96,.91,.84]][Math.floor(hsh*8)];
 var timber=[[.46,.29,.17],[.38,.23,.13],[.56,.37,.21],[.30,.20,.13],[.42,.27,.16]][Math.floor(h2*5)];
 /* Thurgau: rote/braune Ziegel; Scheunen dunkler */
 var roof=barn?[[.42,.22,.16],[.36,.20,.14],[.30,.18,.12]][Math.floor(h3*3)]:[[.52,.24,.16],[.46,.22,.15],[.40,.20,.14],[.34,.26,.18],[.48,.26,.17]][Math.floor(h2*5)];
 var wall=barn?timber:sh(plaster,3.0),wallMat=barn?MAT_WOOD:MAT_WALL,roofMat=MAT_ROOF,woodMat=MAT_WOOD;
 var hh=Math.max(2.8,Math.min(barn?9:22,h)),y1=y0+hh,fh=barn?3.1:2.7;
 var floors=barn?1:Math.max(1,Math.min(apt?6:4,Math.round(hh/fh)));
 var rh=barn?Math.min(2.8,Math.max(1.4,hh*.22)):ind?Math.min(2.2,Math.max(1.2,hh*.18)):Math.min(3.8,Math.max(1.5,hh*.26+(maxX-minX+maxZ-minZ)*.02));
 var area=0;for(i=0;i<n;i++){j=(i+1)%n;area+=poly[i][0]*poly[j][1]-poly[j][0]*poly[i][1]}
 var out=area>0?-1:1;
 /* First entlang der langen Achse des Grundrisses (Sattel), bei grossen Wohnblocks eher Walm */
 var spanX=maxX-minX,spanZ=maxZ-minZ,ridgeAlongX=spanX>=spanZ,hip=apt&&Math.max(spanX,spanZ)>16;
 var inset=hip?.42:barn?.18:.22,ov=barn?.85:ind?.35:.55;
 /* Sockel */
 for(i=0;i<n;i++){j=(i+1)%n;var a=poly[i],b=poly[j];
  qd(A,[a[0],y0-.65,a[1]],[b[0],y0-.65,b[1]],[b[0],y0+.15,b[1]],[a[0],y0+.15,a[1]],[.50,.48,.45],wallMat)}
 /* Wände: lange Fassaden in Felder teilen (Pilaster / Farbwechsel) */
 var longI=-1,longL=0;
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var el=Math.hypot(b[0]-a[0],b[1]-a[1]);if(el>longL){longL=el;longI=i}
  var ux=(b[0]-a[0])/(el||1),uz=(b[1]-a[1])/(el||1),nx=out*-uz,nz=out*ux;
  var bay=barn?4.2:3.6,woodBand=!barn&&!ind&&h3>.55&&floors>=2;
  if(el<0.4)continue;
  for(var u0=0;u0<el-0.05;u0+=bay){var u1=Math.min(el,u0+bay),shade=.88+.12*((Math.floor(u0/bay)+i)&1);
   var wa=wall;if(barn)wa=sh(timber,.9+.15*((Math.floor(u0/bay))&1));else if((Math.floor(u0/bay)+i)%3===0)wa=sh(plaster,2.7+hsh*.6);
   var p0=[a[0]+ux*u0,a[1]+uz*u0],p1=[a[0]+ux*u1,a[1]+uz*u1];
   if(woodBand){qd(A,[p0[0],y0,p0[1]],[p1[0],y0,p1[1]],[p1[0],y0+fh,p1[1]],[p0[0],y0+fh,p0[1]],sh(wa,shade),wallMat);
    qd(A,[p0[0],y0+fh,p0[1]],[p1[0],y0+fh,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]],sh(timber,shade),woodMat)}
   else qd(A,[p0[0],y0,p0[1]],[p1[0],y0,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]],sh(wa,shade),wallMat);
   /* Pilaster an Feldgrenzen bei langen Wänden */
   if(lod>0&&el>10&&u0>0.1){var px=a[0]+ux*u0+nx*.04,pz=a[1]+uz*u0+nz*.04;
    qd(A,[px-ux*.12,y0,pz-uz*.12],[px+ux*.12,y0,pz+uz*.12],[px+ux*.12,y1,pz+uz*.12],[px-ux*.12,y1,pz-uz*.12],sh(barn?timber:plaster,.78),barn?woodMat:wallMat)}}
  /* Scheune: senkrechte Bretter-Andeutung */
  if(barn&&lod>0){for(var bu=1.1;bu<el-1.1;bu+=1.15){var bx=a[0]+ux*bu+nx*.03,bz=a[1]+uz*bu+nz*.03;
   qd(A,[bx-ux*.04,y0+.2,bz-uz*.04],[bx+ux*.04,y0+.2,bz+uz*.04],[bx+ux*.04,y1-.15,bz+uz*.04],[bx-ux*.04,y1-.15,bz-uz*.04],sh(timber,.72),woodMat)}}
 }
 /* Dach: Traufe mit Überstand, First/Walm, Untersicht */
 var eave=[],ridge=[];
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var el2=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  var nx2=out*-(b[1]-a[1])/el2,nz2=out*(b[0]-a[0])/el2;
  eave.push([a[0]+nx2*ov,y1-rh*(ov/(Math.max(spanX,spanZ)*.35+2.2)),a[1]+nz2*ov])}
 for(i=0;i<n;i++){
  var rx=cx+(poly[i][0]-cx)*inset,rz=cz+(poly[i][1]-cz)*inset;
  if(!hip){if(ridgeAlongX)rz=cz+(poly[i][1]-cz)*.08;else rx=cx+(poly[i][0]-cx)*.08}
  ridge.push([rx,y1+rh,rz])}
 for(i=0;i<n;i++){j=(i+1)%n;
  qd(A,[eave[i][0],eave[i][1],eave[i][2]],[eave[j][0],eave[j][1],eave[j][2]],[ridge[j][0],ridge[j][1],ridge[j][2]],[ridge[i][0],ridge[i][1],ridge[i][2]],sh(roof,i%2?.92:1.06),roofMat);
  if(lod>0)qd(A,[eave[i][0],eave[i][1]-.12,eave[i][2]],[eave[j][0],eave[j][1]-.12,eave[j][2]],[poly[j][0],y1-.05,poly[j][1]],[poly[i][0],y1-.05,poly[i][1]],sh(timber,1.15),woodMat)}
 /* Fenster / Türen / Balkone – aussen, Etagen nach Höhe */
 if(lod>0){var glass=[.19,.25,.33],frame=[.88,.87,.83],shut=[[.14,.30,.20],[.22,.34,.18],[.33,.28,.20],[.40,.22,.14]][Math.floor(hsh*4)],doorCol=[.34,.21,.13];
  for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var elen=Math.hypot(b[0]-a[0],b[1]-a[1]);if(elen<3.2)continue;
   var ux=(b[0]-a[0])/elen,uz=(b[1]-a[1])/elen,nx=out*-uz,nz=out*ux,isLong=i===longI;
   if(barn){
    var du=isLong?Math.min(elen*.45,3.2):0;
    if(isLong){var uu=elen*.5,wx=a[0]+ux*uu+nx*.08,wz=a[1]+uz*uu+nz*.08;
     qd(A,[wx-ux*du,y0,wz-uz*du],[wx+ux*du,y0,wz+uz*du],[wx+ux*du,y0+Math.min(3.4,hh*.72),wz+uz*du],[wx-ux*du,y0+Math.min(3.4,hh*.72),wz-uz*du],sh(timber,.55),woodMat);
     if(lod>1){qd(A,[wx-ux*.06,y0+.2,wz-uz*.06],[wx+ux*.06,y0+.2,wz+uz*.06],[wx+ux*.06,y0+Math.min(3.2,hh*.7),wz+uz*.06],[wx-ux*.06,y0+Math.min(3.2,hh*.7),wz-uz*.06],sh(timber,.4),woodMat)}}
    for(var bu2=1.6;bu2<elen-1.6;bu2+=3.4){if(isLong&&Math.abs(bu2-elen*.5)<du+0.8)continue;var wy=y0+hh*.55;if(wy+0.9>y1-.15)continue;
     var bx=a[0]+ux*bu2+nx*.07,bz=a[1]+uz*bu2+nz*.07;
     qd(A,[bx-ux*.35,wy,bz-uz*.35],[bx+ux*.35,wy,bz+uz*.35],[bx+ux*.35,wy+.85,bz+uz*.35],[bx-ux*.35,wy+.85,bz-uz*.35],glass,0)}
    continue}
   var step=apt?2.4:2.8,doorU=isLong?1.6+h2*(elen-3.2): -1;
   for(var f=0;f<floors;f++){var wy=y0+.85+f*fh;if(wy+1.15>y1-.15)continue;
    for(var u=1.3;u<elen-1.3;u+=step){
     var wx=a[0]+ux*u+nx*.07,wz=a[1]+uz*u+nz*.07;
     if(f===0&&doorU>0&&Math.abs(u-doorU)<step*.55){
      qd(A,[wx-ux*.55,y0,wz-uz*.55],[wx+ux*.55,y0,wz+uz*.55],[wx+ux*.55,y0+2.1,wz+uz*.55],[wx-ux*.55,y0+2.1,wz-uz*.55],doorCol,woodMat);
      if(lod>1)qd(A,[wx-ux*.62,y0-.02,wz-uz*.62],[wx+ux*.62,y0-.02,wz+uz*.62],[wx+ux*.62,y0+2.18,wz+uz*.62],[wx-ux*.62,y0+2.18,wz-uz*.62],frame,0);
      continue}
     qd(A,[wx-ux*.42,wy,wz-uz*.42],[wx+ux*.42,wy,wz+uz*.42],[wx+ux*.42,wy+1.05,wz+uz*.42],[wx-ux*.42,wy+1.05,wz-uz*.42],glass,0);
     if(lod>1){qd(A,[wx-ux*.5,wy-.06,wz-uz*.5],[wx+ux*.5,wy-.06,wz+uz*.5],[wx+ux*.5,wy+1.12,wz+uz*.5],[wx-ux*.5,wy+1.12,wz-uz*.5],frame,0);
      if(!ind&&h3<.75){[-.72,.72].forEach(function(s){var sx=wx+ux*s*.9+nx*.02,sz=wz+uz*s*.9+nz*.02;
       qd(A,[sx-ux*.16,wy,sz-uz*.16],[sx+ux*.16,wy,sz+uz*.16],[sx+ux*.16,wy+1.05,sz+uz*.16],[sx-ux*.16,wy+1.05,sz-uz*.16],shut,0)})}}
     /* Balkon: nur Wohnbauten, oberes Geschoss, lange Fassade */
     if(lod>1&&!ind&&f===floors-1&&floors>=2&&isLong&&elen>8&&(Math.floor(u/step)&1)===0){
      var by=wy-.2,bx0=wx-ux*.9,bz0=wz-uz*.9,bx1=wx+ux*.9,bz1=wz+uz*.9;
      qd(A,[bx0+nx*.15,by,bz0+nz*.15],[bx1+nx*.15,by,bz1+nz*.15],[bx1+nx*1.05,by,bz1+nz*1.05],[bx0+nx*1.05,by,bz0+nz*1.05],sh(timber,1.1),woodMat);
      qd(A,[bx0+nx*1.0,by,bz0+nz*1.0],[bx1+nx*1.0,by,bz1+nz*1.0],[bx1+nx*1.0,by+.85,bz1+nz*1.0],[bx0+nx*1.0,by+.85,bz0+nz*1.0],sh(timber,.95),woodMat)}}}}}
}
/* Gebäude und Strassenbreiten an GPX-Index nach dem Resampling mappen */
function rbDecorate(r){
 if(!isGfxGpxRuetschberg(r)||r._rbDecor)return;r._rbDecor=1;r.gfxGpx=1;
 rbTheme(r);
 if(r.desc.indexOf('swissBUILDINGS3D')<0)r.desc+=' · OSM/BRouter (ODbL) · © swisstopo · swissBUILDINGS3D';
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
