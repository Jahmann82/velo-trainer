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
/* Farbe, die geoPropCol unverändert lässt (0.82 liegt ausserhalb der Holz-/Wandpfade).
   MAT_WOOD würde über mul([.101,.03,.004],…) fast schwarz – Scheunen und Türen deshalb nicht darüber. */
var RB_KEEP=.82;
/* Extrudierter Grundriss: Höhen swissBUILDINGS3D/OSM, Satteldach, lesbare Fassaden, eigene Scheunen, LOD */
function rbFootprintHouse(A,poly,y0,h,seed,lod,kind,road,Det,style){
 var n=poly.length;if(n<3)return;
 var i,j,cx=0,cz=0,minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
 for(i=0;i<n;i++){cx+=poly[i][0];cz+=poly[i][1];minX=Math.min(minX,poly[i][0]);maxX=Math.max(maxX,poly[i][0]);minZ=Math.min(minZ,poly[i][1]);maxZ=Math.max(maxZ,poly[i][1])}
 cx/=n;cz/=n;
 var spanX=maxX-minX,spanZ=maxZ-minZ,short=Math.min(spanX,spanZ),long=Math.max(spanX,spanZ);
 /* Unabhängige Hashes: Nachbarhäuser teilen weder Putz noch Laden, Dachfarbe oder Dachform.
    Thurgau behält die bisherigen Hashes, damit die Fassaden-Sichtprüfung dieselben Läden sieht. */
 var hsh=hash(seed*7.3+1),h2=hash(seed*3.1+9),h3=hash(seed*5.7+4);
 var hShut=hash(seed*11.9+2.4),hRoof=hash(seed*13.7+6.1),hShape=hash(seed*17.3+8.8),hWood=hash(seed*19.1+3.6);
 style=style||'thurgau';
 var alpine=style==='chalet'||style==='steinholz';
 if(!alpine){hShut=h3;hRoof=h3;hShape=h2;hWood=h2}
 /* building=yes ohne Typ: niedrige, sehr breite Grundrisse sind Scheunen, keine Wohnhäuser. */
 var barn=kind===1||(kind===0&&h<6.8&&long>=20),ind=kind===3&&!barn;
 /* kind 2 ist nur building=apartments. Wohnhäuser bleiben Häuser, auch wenn die Traufe hoch ist. */
 var apt=kind===2&&h>=11.5;
 /* Höfe als Vielzweckbau: Wohnteil und Scheune beide zur Strasse, Tor und Schalung sichtbar. */
 var mixed=barn&&h>=6.9&&long>=14;
 /* Putz und Schalung über RB_KEEP: der Wandpfad mischt Farben zu einem Grau, MAT_WOOD wird fast schwarz. */
 var plaster=(alpine
  ?[[.94,.88,.76],[.90,.70,.38],[.72,.78,.70],[.90,.74,.68],[.68,.76,.64],[.92,.80,.46],[.86,.62,.48],[.80,.72,.62],[.76,.58,.52],[.88,.84,.70],[.84,.78,.66],[.78,.70,.58],[.91,.82,.74],[.70,.74,.68],[.88,.76,.52],[.74,.66,.60]]
  :[[.94,.88,.76],[.90,.70,.38],[.72,.78,.70],[.90,.74,.68],[.68,.76,.64],[.92,.80,.46],[.86,.62,.48],[.80,.72,.62],[.76,.58,.52],[.88,.84,.70]])[Math.floor(hsh*(alpine?16:10))];
 var board=(alpine
  ?[[.42,.24,.11],[.28,.16,.08],[.55,.34,.16],[.22,.18,.14],[.48,.30,.14],[.34,.22,.12],[.62,.42,.20],[.18,.16,.13],[.50,.28,.12],[.30,.24,.18],[.40,.20,.10],[.58,.38,.18]]
  :[[.50,.28,.13],[.42,.24,.12],[.58,.34,.16],[.38,.26,.16],[.54,.30,.14]])[Math.floor(hWood*(alpine?12:5))];
 var roof=barn?(alpine?[[.36,.22,.12],[.22,.20,.18],[.44,.26,.14],[.18,.16,.14]]:[[.48,.26,.14],[.42,.24,.13],[.54,.30,.16]])[Math.floor(hRoof*(alpine?4:3))]
  :(alpine
   ?[[.34,.20,.11],[.22,.20,.18],[.46,.24,.12],[.16,.16,.15],[.40,.18,.10],[.28,.26,.22],[.52,.28,.14],[.20,.22,.20],[.38,.22,.12],[.26,.18,.12],[.44,.30,.16],[.18,.18,.16]]
   :[[.52,.24,.14],[.46,.22,.13],[.38,.22,.15],[.44,.28,.16],[.50,.26,.15],[.36,.28,.24],[.58,.32,.18]])[Math.floor(hRoof*(alpine?12:7))];
 var stone=[[.62,.56,.48],[.48,.46,.42],[.70,.62,.52],[.42,.40,.38],[.56,.50,.44],[.66,.58,.46]][Math.floor(h2*6)];
 /* Brienz: die meisten Häuser sind Chalets, ein Teil hat Putz im Erdgeschoss oder ganz. */
 var chaletWood=style==='chalet'&&hWood>.22,chaletMix=style==='chalet'&&hWood<=.22&&hWood>.08;
 var wallMat=RB_KEEP,roofMat=MAT_ROOF;
 var hh=Math.max(barn?4.2:2.8,Math.min(barn?(mixed?10.2:8.2):apt?14:11,h)),y1=y0+hh;
 /* Etagen über die ganze Traufhöhe, sonst bleibt unter dem Dach ein leeres Band. */
 var floors=barn&&!mixed?1:Math.max(1,Math.min(apt?5:4,Math.round(hh/2.7)));
 if((style==='chalet'||style==='steinholz')&&!apt&&!barn)floors=Math.max(1,Math.min(3,floors));
 var fh=hh/Math.max(1,floors);
 /* Scheune: hohes Satteldach. Überstand klein, sonst verdeckt die Traufe die Foto-Silhouette. */
 var rh=barn?Math.min(6.2,Math.max(3.6,short*.55)):ind?Math.min(2.2,Math.max(1.2,short*.2))
  :alpine?Math.min(3.6,Math.max(1.6,short*(hShape<.34?.26:hShape<.67?.34:.42)))
  :Math.min(3.4,Math.max(1.7,short*.32));
 if(style==='chalet'&&!barn&&!ind)rh=Math.min(3.8,Math.max(2.0,rh*1.12));
 var area=0;for(i=0;i<n;i++){j=(i+1)%n;area+=poly[i][0]*poly[j][1]-poly[j][0]*poly[i][1]}
 var out=area>0?-1:1;
 /* First entlang der längsten Kante, nicht der Weltachsen – sonst kippen gedrehte Scheunen zum Zeltdach. */
 var ax=1,az=0,bestE=0;
 for(i=0;i<n;i++){j=(i+1)%n;var eL=Math.hypot(poly[j][0]-poly[i][0],poly[j][1]-poly[i][1]);if(eL>bestE){bestE=eL;ax=(poly[j][0]-poly[i][0])/eL;az=(poly[j][1]-poly[i][1])/eL}}
 var px=-az,pz=ax,uMin=1e9,uMax=-1e9,vMin=1e9,vMax=-1e9;
 for(i=0;i<n;i++){var uu=(poly[i][0]-cx)*ax+(poly[i][1]-cz)*az,vv=(poly[i][0]-cx)*px+(poly[i][1]-cz)*pz;if(uu<uMin)uMin=uu;if(uu>uMax)uMax=uu;if(vv<vMin)vMin=vv;if(vv>vMax)vMax=vv}
 var rect=n===4,hip=alpine?!barn&&!ind&&(apt&&long>16||(!barn&&hShape>.72&&long>9)):!barn&&!rect&&apt&&long>16;
 var halfHip=alpine&&!hip&&!barn&&!ind&&hShape>.46&&hShape<=.72;
 var inset=hip?.32:halfHip?.24:.18,ov=barn?.28:ind?.16:(style==='chalet'?.26:.24);
 var plinth=barn?[.42,.32,.22]:[.46,.40,.34],plinthTop=y0+(barn&&!mixed?.38:.62);
 /* Sockel */
 for(i=0;i<n;i++){j=(i+1)%n;var a=poly[i],b=poly[j];
  qd(A,[a[0],y0-.65,a[1]],[b[0],y0-.65,b[1]],[b[0],plinthTop,b[1]],[a[0],plinthTop,a[1]],plinth,wallMat)}
 /* Strassenseite: Tür und Scheunentor zur Fahrbahn */
 var roadI=-1,roadD=1e9,longI=-1,longL=0;
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var el0=Math.hypot(b[0]-a[0],b[1]-a[1]);if(el0>longL){longL=el0;longI=i}
  if(road&&el0>2.4){var mx=(a[0]+b[0])*.5,mz=(a[1]+b[1])*.5,ux0=(b[0]-a[0])/el0,uz0=(b[1]-a[1])/el0;
   var nx0=out*-uz0,nz0=out*ux0,dx=road[0]-mx,dz=road[1]-mz,facing=dx*nx0+dz*nz0,dd=dx*dx+dz*dz;
   if(facing>0&&dd<roadD){roadD=dd;roadI=i}}}
 var faceI=roadI>=0?roadI:longI;
 /* Dunkles Blauglas: fast schwarze Scheiben wirken wie Löcher in der Fassade. */
 var glass=[.08,.14,.30],frame=[.98,.96,.91];
 var shutPal=alpine
  ?[[.10,.42,.16],[.74,.12,.08],[.10,.28,.64],[.58,.30,.06],[.16,.38,.22],[.42,.22,.10],[.62,.58,.48],[.22,.36,.48],[.70,.42,.12],[.28,.18,.14],[.18,.46,.38],[.55,.16,.28]]
  :[[.10,.42,.16],[.74,.12,.08],[.10,.28,.64],[.58,.30,.06],[.16,.38,.22],[.42,.22,.10],[.62,.58,.48]];
 var shut=shutPal[Math.floor(hShut*shutPal.length)%shutPal.length],shutD=0;
 for(i=0;i<shutPal.length;i++){var cand=shutPal[(Math.floor(hShut*shutPal.length)+i)%shutPal.length];
  var sd=(cand[0]-plaster[0])*(cand[0]-plaster[0])+(cand[1]-plaster[1])*(cand[1]-plaster[1])+(cand[2]-plaster[2])*(cand[2]-plaster[2]);
  if(sd>.08){shut=cand;break}if(sd>shutD){shutD=sd;shut=cand}}
 var warehouse=ind&&long>=22&&hh<9.2;
 var doorCol=barn?[.32,.16,.07]:[[.42,.18,.08],[.14,.34,.22],[.50,.22,.08],[.28,.18,.12]][Math.floor(h2*4)];
 /* Teilung entlang der Strassenkante, damit Wohnen und Scheune von der Fahrbahn beide lesbar sind. */
 var axI=faceI>=0?faceI:longI,ax0=poly[axI],ax1=poly[(axI+1)%n],axL=Math.hypot(ax1[0]-ax0[0],ax1[1]-ax0[1])||1;
 var axu=(ax1[0]-ax0[0])/axL,axz=(ax1[1]-ax0[1])/axL,pMin=1e9,pMax=-1e9;
 for(i=0;i<n;i++){var pr=(poly[i][0]-cx)*axu+(poly[i][1]-cz)*axz;if(pr<pMin)pMin=pr;if(pr>pMax)pMax=pr}
 var houseAtMin=h2<.5?1:0;
 var houseCut=houseAtMin?pMin+(pMax-pMin)*.36:pMax-(pMax-pMin)*.36;
 function proj(x,z){return (x-cx)*axu+(z-cz)*axz}
 function houseZone(x,z){if(!mixed)return !barn;var p=proj(x,z);return houseAtMin?p<=houseCut:p>=houseCut}
 var sink=A;
 function outQuad(ax,az,bx,bz,ya,yb,nx,nz,lift,col,mat){
  qd(sink,[ax+nx*lift,ya,az+nz*lift],[bx+nx*lift,ya,bz+nz*lift],[bx+nx*lift,yb,bz+nz*lift],[ax+nx*lift,yb,az+nz*lift],col,mat)}
 /* Rahmen als vier Leisten, Glas davor und dunkler. Läden bleiben schmal, damit zwischen den Feldern Putz sichtbar bleibt. */
 function opening(wx,wz,ux,uz,nx,nz,ya,hw,ht,withShut,nearFace){
  var fw=hw+.28,fy0=ya-.16,fy1=ya+ht+.16,lip=.22;
  /* Volle Leisten nur an der Strassenseite in der Nähe. Mittelweit: Glas und Rahmen. Sonst auch Läden. */
  if(lod<=1||!nearFace){
   outQuad(wx-ux*fw,wz-uz*fw,wx+ux*fw,wz+uz*fw,fy0,fy1,nx,nz,.055,frame,RB_KEEP);
   outQuad(wx-ux*hw,wz-uz*hw,wx+ux*hw,wz+uz*hw,ya,ya+ht,nx,nz,.080,glass,RB_KEEP);
   if(withShut&&lod>1)[-1,1].forEach(function(s){var sx=wx+ux*s*(hw+.52),sz=wz+uz*s*(hw+.52);
    outQuad(sx-ux*.38,sz-uz*.38,sx+ux*.38,sz+uz*.38,ya-.06,ya+ht+.06,nx,nz,.072,shut,RB_KEEP)});
   return}
  outQuad(wx-ux*(fw+.06),wz-uz*(fw+.06),wx+ux*(fw+.06),wz+uz*(fw+.06),fy0-.05,fy1+.05,nx,nz,.038,[.42,.38,.32],RB_KEEP);
  outQuad(wx-ux*fw,wz-uz*fw,wx+ux*fw,wz+uz*fw,fy0,fy0+lip,nx,nz,.055,frame,RB_KEEP);
  outQuad(wx-ux*fw,wz-uz*fw,wx+ux*fw,wz+uz*fw,fy1-lip,fy1,nx,nz,.055,frame,RB_KEEP);
  outQuad(wx-ux*fw,wz-uz*fw,wx-ux*(fw-lip),wz-uz*(fw-lip),fy0,fy1,nx,nz,.055,frame,RB_KEEP);
  outQuad(wx+ux*(fw-lip),wz+uz*(fw-lip),wx+ux*fw,wz+uz*fw,fy0,fy1,nx,nz,.055,frame,RB_KEEP);
  outQuad(wx-ux*(hw+.10),wz-uz*(hw+.10),wx+ux*(hw+.10),wz+uz*(hw+.10),ya-.12,ya,nx,nz,.068,[.62,.58,.50],RB_KEEP);
  outQuad(wx-ux*hw,wz-uz*hw,wx+ux*hw,wz+uz*hw,ya,ya+ht,nx,nz,.080,glass,RB_KEEP);
  var mid=ya+ht*.5;outQuad(wx-ux*.06,wz-uz*.06,wx+ux*.06,wz+uz*.06,ya,ya+ht,nx,nz,.092,frame,RB_KEEP);
  outQuad(wx-ux*hw,wz-uz*hw,wx+ux*hw,wz+uz*hw,mid-.055,mid+.055,nx,nz,.092,frame,RB_KEEP);
  if(withShut)[-1,1].forEach(function(s){var sx=wx+ux*s*(hw+.52),sz=wz+uz*s*(hw+.52);
   outQuad(sx-ux*.38,sz-uz*.38,sx+ux*.38,sz+uz*.38,ya-.06,ya+ht+.06,nx,nz,.072,shut,RB_KEEP);
   outQuad(sx-ux*.26,sz-uz*.26,sx+ux*.26,sz+uz*.26,ya+ht*.28,ya+ht*.40,nx,nz,.084,sh(shut,.55),RB_KEEP);
   outQuad(sx-ux*.26,sz-uz*.26,sx+ux*.26,sz+uz*.26,ya+ht*.56,ya+ht*.68,nx,nz,.084,sh(shut,.55),RB_KEEP)})}
 function houseDoor(a,ux,uz,nx,nz,doorU){
  var dwx=a[0]+ux*doorU,dwz=a[1]+uz*doorU;
  outQuad(dwx-ux*1.18,dwz-uz*1.18,dwx+ux*1.18,dwz+uz*1.18,y0,y0+2.85,nx,nz,.058,frame,RB_KEEP);
  outQuad(dwx-ux*.92,dwz-uz*.92,dwx+ux*.92,dwz+uz*.92,y0+.02,y0+2.58,nx,nz,.080,doorCol,RB_KEEP);
  outQuad(dwx-ux*.34,dwz-uz*.34,dwx+ux*.34,dwz+uz*.34,y0+1.42,y0+2.28,nx,nz,.092,glass,RB_KEEP);
  outQuad(dwx-ux*.94,dwz-uz*.94,dwx+ux*.94,dwz+uz*.94,y0,y0+.16,nx,nz,.100,[.48,.44,.38],RB_KEEP);
  if(lod>0)outQuad(dwx-ux*1.18,dwz-uz*1.18,dwx+ux*1.18,dwz+uz*1.18,y0+2.60,y0+2.80,nx,nz,.104,sh(plaster,.70),RB_KEEP)}
 function barnGate(a,ux,uz,nx,nz,uu,elen){
  var du=Math.min(3.9,Math.max(2.15,elen*.36)),dh=Math.min(5.6,Math.max(3.7,hh*.80));
  var dx0=a[0]+ux*uu,dz0=a[1]+uz*uu,gate=[.36,.11,.06],trim=[.95,.88,.68];
  outQuad(dx0-ux*(du+.34),dz0-uz*(du+.34),dx0+ux*(du+.34),dz0+uz*(du+.34),y0,y0+dh+.28,nx,nz,.055,trim,RB_KEEP);
  outQuad(dx0-ux*du,dz0-uz*du,dx0+ux*du,dz0+uz*du,y0+.02,y0+dh,nx,nz,.078,gate,RB_KEEP);
  outQuad(dx0-ux*.12,dz0-uz*.12,dx0+ux*.12,dz0+uz*.12,y0+.08,y0+dh-.08,nx,nz,.092,[.18,.06,.03],RB_KEEP);
  outQuad(dx0-ux*du*.94,dz0-uz*du*.94,dx0+ux*du*.94,dz0+uz*du*.94,y0+dh*.46,y0+dh*.58,nx,nz,.096,trim,RB_KEEP);
  outQuad(dx0-ux*du*.80,dz0-uz*du*.80,dx0-ux*du*.16,dz0-uz*du*.16,y0+.18,y0+dh-.18,nx,nz,.086,sh(gate,.78),RB_KEEP);
  outQuad(dx0+ux*du*.16,dz0+uz*du*.16,dx0+ux*du*.80,dz0+uz*du*.80,y0+.18,y0+dh-.18,nx,nz,.086,sh(gate,.78),RB_KEEP);
  if(lod>0){outQuad(dx0-ux*du*.62,dz0-uz*du*.62,dx0-ux*du*.28,dz0-uz*du*.28,y0+dh*.62,y0+dh*.74,nx,nz,.100,trim,RB_KEEP);
   outQuad(dx0+ux*du*.28,dz0+uz*du*.28,dx0+ux*du*.62,dz0+uz*du*.62,y0+dh*.62,y0+dh*.74,nx,nz,.100,trim,RB_KEEP)}}
 /* Wände in Feldern, Scheune mit senkrechter Schalung */
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var el=Math.hypot(b[0]-a[0],b[1]-a[1]);if(el<0.35)continue;
  var ux=(b[0]-a[0])/el,uz=(b[1]-a[1])/el,nx=out*-uz,nz=out*ux;
  var bay=barn&&!mixed?2.4:3.6;
  for(var u0=0;u0<el-0.04;u0+=bay){var u1=Math.min(el,u0+bay),odd=(Math.floor(u0/bay)+i)&1;
   var mx=a[0]+ux*(u0+u1)*.5,mz=a[1]+uz*(u0+u1)*.5,houseBay=!barn||houseZone(mx,mz);
   var wa=houseBay?sh(plaster,odd?.78:1.08):sh(board,odd?.78:1.0);
   if(houseBay&&style==='chalet'&&chaletWood)wa=sh(board,odd?.82:1.05);
   if(houseBay&&style==='chalet'&&chaletMix)wa=sh(hShape>.5?board:plaster,odd?.82:1.05);
   var p0=[a[0]+ux*u0,a[1]+uz*u0],p1=[a[0]+ux*u1,a[1]+uz*u1];
   var split=houseBay&&(style==='steinholz'||chaletMix)&&floors>=2?Math.min(y1-.4,plinthTop+fh):0;
   if(split>plinthTop+.3){
    qd(A,[p0[0],plinthTop,p0[1]],[p1[0],plinthTop,p1[1]],[p1[0],split,p1[1]],[p0[0],split,p0[1]],sh(chaletMix?plaster:stone,odd?.92:1.06),wallMat);
    qd(A,[p0[0],split,p0[1]],[p1[0],split,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]],sh(chaletMix&&hShape<=.5?plaster:board,odd?.84:1.04),wallMat);
   }else if(houseBay&&style==='steinholz')qd(A,[p0[0],plinthTop,p0[1]],[p1[0],plinthTop,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]],sh(stone,odd?.92:1.06),wallMat);
   else qd(A,[p0[0],plinthTop,p0[1]],[p1[0],plinthTop,p1[1]],[p1[0],y1,p1[1]],[p0[0],y1,p0[1]],wa,wallMat);
   if(lod>1&&houseBay&&floors>=2){sink=Det||A;for(var ff=1;ff<floors;ff++){var gy=y0+ff*fh;
    outQuad(p0[0],p0[1],p1[0],p1[1],gy-.08,gy+.08,nx,nz,.032,style==='steinholz'||style==='chalet'?sh(board,.62):sh(plaster,.64),RB_KEEP)}sink=A}
   if(lod>1&&u0>0.05){var px=a[0]+ux*u0,pz=a[1]+uz*u0;sink=Det||A;
    outQuad(px-ux*.28,pz-uz*.28,px+ux*.28,pz+uz*.28,plinthTop,y1,nx,nz,.05,houseBay?(style==='chalet'||style==='steinholz'?sh(board,.55):sh(plaster,.52)):sh(board,.58),RB_KEEP);sink=A}}
  if(lod>1){sink=Det||A;for(var bu=0.28;bu<el-0.16;bu+=0.56){
   var bx=a[0]+ux*bu,bz=a[1]+uz*bu;if(houseZone(bx,bz))continue;
   outQuad(bx-ux*.08,bz-uz*.08,bx+ux*.08,bz+uz*.08,plinthTop+.02,y1-.04,nx,nz,.036,sh(board,((bu*4)|0)&1?.48:1.02),RB_KEEP)}sink=A}
 }
 /* Satteldach: First auf der Mittelachse, Giebel an den Schmalseiten. Walm nur bei hohen Blöcken. */
 var eave=[],ridge=[],uRidge0=uMin+(uMax-uMin)*inset,uRidge1=uMax-(uMax-uMin)*inset;
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var el2=Math.hypot(b[0]-a[0],b[1]-a[1])||1;
  var nx2=out*-(b[1]-a[1])/el2,nz2=out*(b[0]-a[0])/el2;
  eave.push([a[0]+nx2*ov,y1-.04,a[1]+nz2*ov])}
 for(i=0;i<n;i++){
  var ui=(poly[i][0]-cx)*ax+(poly[i][1]-cz)*az,rx,rz;
  if(hip){rx=cx+(poly[i][0]-cx)*inset;rz=cz+(poly[i][1]-cz)*inset}
  else{var ur=Math.max(uRidge0,Math.min(uRidge1,ui));rx=cx+ax*ur;rz=cz+az*ur}
  ridge.push([rx,y1+rh,rz])}
 var gableCol=barn||style==='steinholz'||chaletWood||chaletMix?board:plaster;
 if(!hip){
  var peak0=[cx+ax*uRidge0,y1+rh,cz+az*uRidge0],peak1=[cx+ax*uRidge1,y1+rh,cz+az*uRidge1];
  for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];
   var ua=(a[0]-cx)*ax+(a[1]-cz)*az,ub=(b[0]-cx)*ax+(b[1]-cz)*az,um=(ua+ub)*.5,spanU=uMax-uMin||1;
   if(Math.abs(um-uMin)<spanU*.18||Math.abs(um-uMax)<spanU*.18){
    var pk=Math.abs(um-uMin)<Math.abs(um-uMax)?peak0:peak1;
    tri(A,[a[0],y1,a[1]],[b[0],y1,b[1]],pk,gableCol,wallMat)}}}
 for(i=0;i<n;i++){j=(i+1)%n;
  qd(A,[eave[i][0],eave[i][1],eave[i][2]],[eave[j][0],eave[j][1],eave[j][2]],[ridge[j][0],ridge[j][1],ridge[j][2]],[ridge[i][0],ridge[i][1],ridge[i][2]],sh(roof,i%2?.94:1.12),roofMat);
  if(lod>1){sink=Det||A;qd(sink,[eave[i][0],eave[i][1]-.2,eave[i][2]],[eave[j][0],eave[j][1]-.2,eave[j][2]],[eave[j][0],eave[j][1],eave[j][2]],[eave[i][0],eave[i][1],eave[i][2]],barn?sh(board,.92):[.92,.88,.80],RB_KEEP);
   qd(sink,[eave[i][0],eave[i][1]-.2,eave[i][2]],[eave[j][0],eave[j][1]-.2,eave[j][2]],[poly[j][0],y1-.02,poly[j][1]],[poly[i][0],y1-.02,poly[i][1]],barn?sh(board,.78):[.80,.74,.66],RB_KEEP);sink=A}}
 if(lod<=0)return;
 /* Tor auf jeder Scheunenwand zur Fahrbahn und auf den Giebeln, sonst sieht der Fahrer nur die Schalung. */
 var gates=[],houseDoorI=-1,doorU=0;
 if(barn){
  var toRx=road?road[0]-cx:1,toRz=road?road[1]-cz:0,toRl=Math.hypot(toRx,toRz)||1;toRx/=toRl;toRz/=toRl;
  for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var elg=Math.hypot(b[0]-a[0],b[1]-a[1]);if(elg<4.6)continue;
   var barnLen=0,barnMid=0,samples=0;
   for(var gsamp=1.4;gsamp<elg-1.4;gsamp+=0.7){if(!houseZone(a[0]+(b[0]-a[0])*gsamp/elg,a[1]+(b[1]-a[1])*gsamp/elg)){barnLen+=0.7;barnMid+=gsamp;samples++}}
   if(barnLen<2.6)continue;
   var mxg=(a[0]+b[0])*.5,mzg=(a[1]+b[1])*.5,uxg=(b[0]-a[0])/elg,uzg=(b[1]-a[1])/elg;
   var nxg=out*-uzg,nzg=out*uxg,faceG=road?((road[0]-mxg)*nxg+(road[1]-mzg)*nzg):1;
   var gable=Math.abs(nxg*toRx+nzg*toRz)<.48;
   if(faceG<=0&&!gable)continue;
   var gu=samples?barnMid/samples:elg*.5;
   gu=Math.max(Math.min(4.4,elg*.40),Math.min(elg-Math.min(4.4,elg*.40),gu));
   if(!houseZone(a[0]+uxg*gu,a[1]+uzg*gu))gates.push({i:i,u:gu})}
  if(!gates.length){
   for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var elg2=Math.hypot(b[0]-a[0],b[1]-a[1]);if(elg2<4.2)continue;
    var mx2=(a[0]+b[0])*.5,mz2=(a[1]+b[1])*.5,nx2=out*-(b[1]-a[1])/elg2,nz2=out*(b[0]-a[0])/elg2;
    if(road&&((road[0]-mx2)*nx2+(road[1]-mz2)*nz2)<=0)continue;
    gates.push({i:i,u:elg2*.5});break}}}
 if(!barn||mixed){
  var dBest=-1e9;
  for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var eld=Math.hypot(b[0]-a[0],b[1]-a[1]);if(eld<3.6)continue;
   var houseLen=0,houseMid=0,hsamp=0;
   for(var ds=1.2;ds<eld-1.2;ds+=0.6){if(houseZone(a[0]+(b[0]-a[0])*ds/eld,a[1]+(b[1]-a[1])*ds/eld)){houseLen+=0.6;houseMid+=ds;hsamp++}}
   if(houseLen<2.0)continue;
   var mxd=(a[0]+b[0])*.5,mzd=(a[1]+b[1])*.5,uxd=(b[0]-a[0])/eld,uzd=(b[1]-a[1])/eld;
   var faceD=road?((road[0]-mxd)*(out*-uzd)+(road[1]-mzd)*(out*uxd)):0;
   var dscore=houseLen+(faceD>0?48:0)+(i===faceI?28:0)+(i===roadI?20:0);
   if(dscore>dBest){dBest=dscore;houseDoorI=i;doorU=hsamp?houseMid/hsamp:eld*.5}}}
 for(i=0;i<n;i++){j=(i+1)%n;a=poly[i];b=poly[j];var elen=Math.hypot(b[0]-a[0],b[1]-a[1]);if(elen<2.4)continue;
  var ux=(b[0]-a[0])/elen,uz=(b[1]-a[1])/elen,nx=out*-uz,nz=out*ux;
  var gateU=-99;
  if(barn){for(var gi=0;gi<gates.length;gi++)if(gates[gi].i===i){gateU=gates[gi].u;barnGate(a,ux,uz,nx,nz,gateU,elen)}}
  if(i===houseDoorI){doorU=Math.max(1.45,Math.min(elen-1.45,doorU));houseDoor(a,ux,uz,nx,nz,doorU)}
  if(barn&&!mixed)continue;
  /* Rückwände sieht der Fahrer nicht. Lage zur Hausmitte, unabhängig von der Umlaufrichtung. */
  if(road){var mxw=(a[0]+b[0])*.5-cx,mzw=(a[1]+b[1])*.5-cz;if(mxw*(road[0]-cx)+mzw*(road[1]-cz)<0)continue}
  var stepW=warehouse?3.6:3.55,hw=warehouse?.68:.84,ht0=Math.min(warehouse?1.36:1.58,Math.max(1.28,fh-.62));
  if(style==='chalet'||style==='steinholz'){stepW=3.9+(hShape>.55?.7:0);hw=warehouse?.62:.72}
  /* Ein Fenster in der Feldmitte, mit Putz zwischen den Läden. */
  var spots=[],nBay=elen>=5.1?Math.max(1,Math.round(elen/stepW)):0;
  if(nBay){var gap=elen/nBay;for(var bi=0;bi<nBay;bi++)spots.push(gap*(bi+.5))}
  else if(elen>=2.6)spots.push(elen*.5);
  if(!spots.length)continue;
  for(var f2=0;f2<floors;f2++){var sill=f2===0?.86:.56,wy2=y0+f2*fh+sill,ht=ht0;
   if(wy2+ht>y1-.16)ht=y1-.16-wy2;if(ht<1.05)continue;
   for(var si=0;si<spots.length;si++){var u2=spots[si];
    if(u2<hw+.48||u2>elen-hw-.48)continue;
    if(mixed&&!houseZone(a[0]+ux*u2,a[1]+uz*u2))continue;
    if(f2===0&&i===houseDoorI&&Math.abs(u2-doorU)<1.85)continue;
    if(barn&&gateU>-90&&Math.abs(u2-gateU)<3.5)continue;
    if(alpine&&hash(seed*.17+i*3.1+f2*1.7+si*2.3)<.18)continue;
    sink=Det||A;opening(a[0]+ux*u2,a[1]+uz*u2,ux,uz,nx,nz,wy2,hw,ht,!warehouse&&(!alpine||hash(hShut*9+si+f2)>.12),i===faceI);sink=A}}}
}
/* Strassen-Sprites der Basisroute nicht als See-Chalet mit MAT_WOOD zeichnen.
   Ausserhalb von Eschlikon und Balterswil, und neben einem Hof, wird daraus ein Vielzweckbau. */
function rbVillageHouse(x,z){
 if(!RB_GEO._ll){var p0=decPts(BUILTIN_GPX.ruetschberg.d),lat0=p0[0][0],lon0=p0[0][1];
  RB_GEO._ll={lat0:lat0,lon0:lon0,kx:Math.cos(lat0*Math.PI/180)*111320,ky:110540}}
 var L=RB_GEO._ll,lat=L.lat0+(-z)/L.ky,lon=L.lon0+x/L.kx;
 return (lat>=47.455&&lat<=47.470&&lon>=8.950&&lon<=8.972)||(lat>=47.448&&lat<=47.460&&lon>=8.930&&lon<=8.950)}
function rbInPoly(x,z,poly){
 var c=0;for(var i=0,j=poly.length-1;i<poly.length;j=i++){var yi=poly[i][1],yj=poly[j][1];
  if((yi>z)!==(yj>z)&&x<(poly[j][0]-poly[i][0])*(z-yi)/((yj-yi)||1e-9)+poly[i][0])c=!c}
 return c}
function rbSpriteBarn(x,z){
 var fps=rbFootprints(),nearBarn=1e9,nearHouse=1e9;
 for(var i=0;i<fps.length;i++){var B=fps[i],d=Math.hypot(B.x-x,B.z-z);if(d>90)continue;
  var minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9;
  for(var k=0;k<B.poly.length;k++){minX=Math.min(minX,B.poly[k][0]);maxX=Math.max(maxX,B.poly[k][0]);minZ=Math.min(minZ,B.poly[k][1]);maxZ=Math.max(maxZ,B.poly[k][1])}
  var span=Math.max(maxX-minX,maxZ-minZ),barn=B.kind===1||(B.kind===0&&B.h<6.6&&span>=24);
  if(rbInPoly(x,z,B.poly)||d<8)return -1;
  if(barn&&d<nearBarn)nearBarn=d;
  if(!barn&&(B.kind===2||B.h>=7.2)&&d<nearHouse)nearHouse=d}
 if(rbVillageHouse(x,z))return 0;
 if(nearBarn<78&&nearBarn<=nearHouse+8)return 1;
 if(nearHouse>32)return 1;
 return 0}
function rbSpriteHouse(A,h,r,ox,oz,gy,lod,roadPt,Det){
 var barn=rbSpriteBarn(h.x,h.z);if(barn<0)return 0;
 var R0=rright(r,h.i),tx=-R0[2],tz=R0[0],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
 var len=barn?17.2:Math.max(8.2,Math.min(12.5,h.w||10)),dep=barn?8.4:Math.max(6.4,(h.w||10)*.68);
 var hx=tx*len*.5,hz=tz*len*.5,dx=R0[0]*dep*.5,dz=R0[2]*dep*.5;
 var poly=[[h.x-hx-dx,h.z-hz-dz],[h.x+hx-dx,h.z+hz-dz],[h.x+hx+dx,h.z+hz+dz],[h.x-hx+dx,h.z-hz+dz]];
 var corr=(r.roadHalf&&r.roadHalf[Math.min(r.n-1,Math.max(0,h.i))]||3.5)+1.2;
 for(var q=0;q<4;q++)if(nearestRoad1651(r,poly[q][0],poly[q][1]).d<corr){dep*=.72;dx=R0[0]*dep*.5;dz=R0[2]*dep*.5;
  poly=[[h.x-hx-dx,h.z-hz-dz],[h.x+hx-dx,h.z+hz-dz],[h.x+hx+dx,h.z+hz+dz],[h.x-hx+dx,h.z-hz+dz]];break}
 for(q=0;q<4;q++)if(nearestRoad1651(r,poly[q][0],poly[q][1]).d<corr)return 0;
 var local=poly.map(function(p){return [p[0]-ox,p[1]-oz]});
 rbFootprintHouse(A,local,gy,barn?8.1:Math.max(5.6,(h.fl||2)*2.8),h.seed,lod,barn?1:0,roadPt,Det);
 return 1}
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
