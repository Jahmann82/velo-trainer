/* ========== v0.10 Grafik: Gelände passend zum Höhenprofil, Sonnenlicht, Strassendetails, Himmel mit Wolken/Dunst, Bergkulisse ========== */
var SUN10=(function(){var v=[-.45,.8,.4],l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l]})();
function n2a(x,z){var ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);
 var a=hash(ix*1.13+iz*57.7),b=hash((ix+1)*1.13+iz*57.7),c=hash(ix*1.13+(iz+1)*57.7),d=hash((ix+1)*1.13+(iz+1)*57.7);
 return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz}
function fbm2(x,z){return n2a(x,z)*.55+n2a(x*2.1+5.2,z*2.1+1.3)*.28+n2a(x*4.3+9.1,z*4.3+3.7)*.17}
function vn2(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub3(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
/* Dreieck mit Sonnenlicht (Flächennormale) und gebackener Umgebungsverdeckung (ao je Ecke) */
function triL(A,a,b,c,col,ao,lit){var f=1;if(lit!==false){var n=vn2(sub3(b,a),sub3(c,a)),l=Math.hypot(n[0],n[1],n[2])||1;if(n[1]<0)l=-l;var d=Math.max(0,(n[0]*SUN10[0]+n[1]*SUN10[1]+n[2]*SUN10[2])/l);f=.84+.18*d}
 for(var k=0;k<3;k++){var p=k===0?a:k===1?b:c,o=ao?ao[k]:1,g=f*o;A.push(p[0],p[1],p[2],col[0]*g,col[1]*g,col[2]*g,0)}}
function qdL(A,a,b,c,d,col,ao,lit){triL(A,a,b,c,col,ao?[ao[0],ao[1],ao[2]]:null,lit);triL(A,a,c,d,col,ao?[ao[0],ao[2],ao[3]]:null,lit)}
/* Gelände-Rauschen in Weltkoordinaten (wiederholbar) */
var TAMP={alps:26,hills:9,desert:7,sea:3,lake:8};
function terrOff(C,a,bg){var amp=(TAMP[bg]||9)*Math.min(1,Math.max(0,(a-10)/70));if(amp<=0)return 0;var x=C[0]*.011,z=C[2]*.011;return (fbm2(x,z)-.42)*amp*1.6+(fbm2(x*3.1+20,z*3.1+7)-.5)*amp*.35}
/* v0.16.51: Gelände-Streifen nicht mehr über Nachbarspuren legen (Kehren) und nicht über den Kurvenmittelpunkt falten.
   Pro Streckenpunkt und Seite wird die seitliche Reichweite begrenzt: innen auf < Kurvenradius, seitlich auf die Mitte zur nächsten anderen Spur. */
function terrLim1651(r){if(r._tl1651&&r._tl1651.n===r.n)return r._tl1651;var n=r.n,loop=isLoop(r),Lm=new Float32Array(n),Rm=new Float32Array(n),i,j;
 var idx=function(k){return loop?((k%n)+n)%n:Math.max(0,Math.min(n-1,k))};
 for(i=0;i<n;i++){var limL=400,limR=400;
  var a=idx(i-3),c=idx(i+3),m0=idx(i-1),m1=idx(i+1);
  var h1=Math.atan2(-(r.my[m0]-r.my[a]),r.mx[m0]-r.mx[a]),h2=Math.atan2(-(r.my[c]-r.my[m1]),r.mx[c]-r.mx[m1]);
  var d=h2-h1;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;
  var len=(Math.hypot(r.mx[m0]-r.mx[a],r.my[m0]-r.my[a])+Math.hypot(r.mx[c]-r.mx[m1],r.my[c]-r.my[m1]))/2||1;
  var kap=d/len;
  if(Math.abs(kap)>1e-4){var rad=1/Math.abs(kap),inLim=Math.max(6.5,rad*.72);/* Vorzeichen unten geprüft */
   if(kap>0)limL=Math.min(limL,inLim);else limR=Math.min(limR,inLim)}
  var R0=rright(r,i),cx=r.mx[i],cz=-r.my[i];
  for(j=0;j<n;j+=2){var dj=Math.abs(j-i);if(loop)dj=Math.min(dj,n-dj);if(dj<22)continue;
   var dx=r.mx[j]-cx,dz=-r.my[j]-cz,dd=dx*dx+dz*dz;if(dd>800*800||dd<1)continue;
   var side=dx*R0[0]+dz*R0[2];
   if(side>2){var t=dd/(2*side);if(t<limR)limR=t}else if(side<-2){var t2=dd/(2*-side);if(t2<limL)limL=t2}}
  Lm[i]=Math.max(6.5,limL*.94);Rm[i]=Math.max(6.5,limR*.94)}
 /* kleine Reichweiten gleichmässig über Nachbarpunkte ausbreiten, damit keine schmalen Finger oder Überhänge entstehen */
 var L2=new Float32Array(Lm),R2=new Float32Array(Rm),step=SEG*.45,pass;
 for(pass=0;pass<2;pass++){
  for(i=0;i<n;i++){var pr=idx(i-1);if(loop||i>0){L2[i]=Math.min(L2[i],L2[pr]+step);R2[i]=Math.min(R2[i],R2[pr]+step)}}
  for(i=n-1;i>=0;i--){var nx=idx(i+1);if(loop||i<n-1){L2[i]=Math.min(L2[i],L2[nx]+step);R2[i]=Math.min(R2[i],R2[nx]+step)}}
 }
 r._tl1651={n:n,L:L2,R:R2};return r._tl1651}
function terrClamp1651(r,i,o){var T=terrLim1651(r),ii=((i%r.n)+r.n)%r.n,lim=o<0?T.L[ii]:T.R[ii];return Math.abs(o)>lim?(o<0?-lim:lim):o}
/* v0.16.51: Häuser/Chalets, die in einer Kehre auf einer anderen Strassenspur stehen, nicht zeichnen */
function houseOnOtherRoad1651(r,i,x,minD){
 var md=minD||12.5,H=roadHash1651b(r),cs=H.cs,n=r.n,loop=isLoop(r),C=rpos(r,i),R0=rright(r,i);
 var px=C[0]+R0[0]*x,pz=C[2]+R0[2]*x,md2=md*md;
 for(var gx=Math.floor((px-md)/cs);gx<=Math.floor((px+md)/cs);gx++)for(var gz=Math.floor((pz-md)/cs);gz<=Math.floor((pz+md)/cs);gz++){
  var arr=H.map[gx+','+gz];if(!arr)continue;
  for(var q=0;q<arr.length;q++){var j=arr[q],dj=Math.abs(j-i);if(loop)dj=Math.min(dj,n-dj);if(dj<6)continue;
   var k=j+1;if(k>=n){if(!loop)continue;k=0}
   var ds=distPtSeg(px,pz,r.mx[j],-r.my[j],r.mx[k],-r.my[k]);if(ds.d*ds.d<md2)return true}
 }
 return false;
}
/* v0.16.51: gemeinsame Geländehöhe für Stücke und Instanzen, bei engen Kehren sanft gegen 0 auslaufend */
function terrHgt1651(r,o,i){var bg=r.theme.bg,T=TERR[bg]||TERR.hills,water=(bg==='sea'||bg==='lake'),s=o<0?-1:1,a=Math.abs(o),ii=((i%r.n)+r.n)%r.n;
 if(water&&s>0&&a>=14)return -1.4;if(a<=6)return 0;
 var nz=.65+.35*Math.sin(ii*.021+s*1.7)+.25*Math.sin(ii*.093+s*4.1);
 var Ta=bg==='alps'?[0,.6,6,28,0]:T,h=0;
 if(a>=OUT[OUT.length-1])h=Ta[Ta.length-1]*nz;
 else{for(var k=1;k<OUT.length;k++)if(a<=OUT[k]){var t=(a-OUT[k-1])/(OUT[k]-OUT[k-1]);h=(Ta[k-1]+(Ta[k]-Ta[k-1])*t)*(k>1?nz:1);break}}
 var R0=rright(r,ii),C=[r.mx[ii]+R0[0]*o,0,-r.my[ii]+R0[2]*o];
 h+=terrOff(C,a,bg);
 var TL=terrLim1651(r),lim=s<0?TL.L[ii]:TL.R[ii];
 /* v0.16.64: enge Kehren – nahe linke Böschung/grünes Dreieck dämpfen, Fernhang behalten
    v0.16.67: nur den Strassenrand stark dämpfen; Mittelband behält eine niedrige Stufe (Staffelung, keine Wand)
    v0.16.72: v0.16.70-Mittelband-Erhöhung zurück – Anstieg/Kehren-Terrainhöhe wieder wie v0.16.69 */
 if(lim<220&&h>0){
  var kL=clamp((lim-14)/180,0,1),eT=clamp((lim-a)/Math.max(12,lim*.35),0,1);eT=eT*eT*(3-2*eT);h*=kL*eT;
  if(s<0&&lim<170&&a>6){
   var gate=clamp((170-lim)/120,0,1);
   var steep=clamp((a-6)/(Math.max(14,lim*.40)),0,1);steep=steep*steep*(3-2*steep);
   var roadside=clamp((26-a)/18,0,1);roadside=roadside*roadside*(3-2*roadside);
   h*=1-.80*steep*roadside*gate;
   if(bg==='alps'&&a>24&&a<72){
    var mid=clamp((a-24)/16,0,1)*clamp((68-a)/26,0,1);mid=mid*mid*(3-2*mid);
    h+=mid*gate*(1.35+1.1*n2a(ii*.17+a*.05,a*.09));
   }
  }
 }
 return h}

/* v0.16.51: Gelände-Dreiecke, die über einer Strasse liegen und höher als diese sind, nicht zeichnen.
   In Kehren liegen sonst Streifen der oberen Spur oder das Welt-Raster über der Fahrbahn. */
function roadHash1651b(r){if(r._rhb1651&&r._rhb1651.n===r.n)return r._rhb1651;var cs=40,map={},n=r.n,loop=isLoop(r);
 for(var i=0;i<n;i++){var j=i+1;if(j>=n){if(!loop)break;j=0}
  var x1=r.mx[i],z1=-r.my[i],x2=r.mx[j],z2=-r.my[j];
  var gx0=Math.floor(Math.min(x1,x2)/cs),gx1=Math.floor(Math.max(x1,x2)/cs),gz0=Math.floor(Math.min(z1,z2)/cs),gz1=Math.floor(Math.max(z1,z2)/cs);
  for(var gx=gx0;gx<=gx1;gx++)for(var gz=gz0;gz<=gz1;gz++){var key=gx+','+gz;(map[key]||(map[key]=[])).push(i)}}
 r._rhb1651={n:n,cs:cs,map:map};return r._rhb1651}
function ptInTriXZ(px,pz,a,b,c){function s(p1x,p1z,p2x,p2z,p3x,p3z){return (p1x-p3x)*(p2z-p3z)-(p2x-p3x)*(p1z-p3z)}
 var d1=s(px,pz,a[0],a[2],b[0],b[2]),d2=s(px,pz,b[0],b[2],c[0],c[2]),d3=s(px,pz,c[0],c[2],a[0],a[2]);
 var neg=(d1<0)||(d2<0)||(d3<0),pos=(d1>0)||(d2>0)||(d3>0);return !(neg&&pos)}
function baryY(px,pz,a,b,c){var v0x=b[0]-a[0],v0z=b[2]-a[2],v1x=c[0]-a[0],v1z=c[2]-a[2],v2x=px-a[0],v2z=pz-a[2];
 var den=v0x*v1z-v1x*v0z;if(Math.abs(den)<1e-8)return Math.min(a[1],b[1],c[1]);
 var v=(v2x*v1z-v1x*v2z)/den,w=(v0x*v2z-v2x*v0z)/den,u=1-v-w;return u*a[1]+v*b[1]+w*c[1]}
function distPtSeg(px,pz,ax,az,bx,bz){var dx=bx-ax,dz=bz-az,l2=dx*dx+dz*dz,t=l2?((px-ax)*dx+(pz-az)*dz)/l2:0;t=Math.max(0,Math.min(1,t));var qx=ax+dx*t,qz=az+dz*t;return {d:Math.hypot(px-qx,pz-qz),t:t,x:qx,z:qz}}
function segHitsTri(ax,az,bx,bz,p0,p1,p2){if(ptInTriXZ(ax,az,p0,p1,p2)||ptInTriXZ(bx,bz,p0,p1,p2))return true;
 function cross(x1,z1,x2,z2,x3,z3,x4,z4){function o(ax,az,bx,bz,cx,cz){return (bx-ax)*(cz-az)-(bz-az)*(cx-ax)}var o1=o(x1,z1,x2,z2,x3,z3),o2=o(x1,z1,x2,z2,x4,z4),o3=o(x3,z3,x4,z4,x1,z1),o4=o(x3,z3,x4,z4,x2,z2);return o1*o2<0&&o3*o4<0}
 var e=[[p0,p1],[p1,p2],[p2,p0]];for(var k=0;k<3;k++)if(cross(ax,az,bx,bz,e[k][0][0],e[k][0][2],e[k][1][0],e[k][1][2]))return true;return false}
function triCoversRoad1651(r,p0,p1,p2,ox,oy,oz){var H=roadHash1651b(r),cs=H.cs,loop=isLoop(r);
 var ax=p0[0]+ox,ay=p0[1]+oy,az=p0[2]+oz,bx=p1[0]+ox,by=p1[1]+oy,bz=p1[2]+oz,cx=p2[0]+ox,cy=p2[1]+oy,cz=p2[2]+oz;
 var A=[ax,ay,az],B=[bx,by,bz],C=[cx,cy,cz];
 var minx=Math.min(ax,bx,cx)-5,maxx=Math.max(ax,bx,cx)+5,minz=Math.min(az,bz,cz)-5,maxz=Math.max(az,bz,cz)+5;
 var seen={};
 for(var gx=Math.floor(minx/cs);gx<=Math.floor(maxx/cs);gx++)for(var gz=Math.floor(minz/cs);gz<=Math.floor(maxz/cs);gz++){var arr=H.map[gx+','+gz];if(!arr)continue;
  for(var q=0;q<arr.length;q++){var i=arr[q];if(seen[i])continue;seen[i]=1;
   var j=i+1;if(j>=r.n){if(!loop)continue;j=0}
   var x1=r.mx[i],z1=-r.my[i],x2=r.mx[j],z2=-r.my[j];
   var hit=segHitsTri(x1,z1,x2,z2,A,B,C);
   if(!hit){var dmin=1e9,best=null;
    var cand=[[ax,az],[bx,bz],[cx,cz]];
    for(var v=0;v<3;v++){var ds=distPtSeg(cand[v][0],cand[v][1],x1,z1,x2,z2);if(ds.d<dmin){dmin=ds.d;best=ds}}
    var ends=[[x1,z1],[x2,z2]];
    for(var e=0;e<2;e++){if(ptInTriXZ(ends[e][0],ends[e][1],A,B,C)){dmin=0;best={x:ends[e][0],z:ends[e][1],t:e}}}
    if(dmin>4.4)continue;hit=true;
    var ty=baryY(best.x,best.z,A,B,C),ry=r.el[i]+(r.el[j]-r.el[i])*(best.t||0);
    if(ty>ry+0.28)return true;continue}
   var mx=(x1+x2)/2,mz=(z1+z2)/2;
   var sx=mx,sz=mz;if(!ptInTriXZ(sx,sz,A,B,C)){sx=x1;sz=z1;if(!ptInTriXZ(sx,sz,A,B,C)){sx=x2;sz=z2}}
   var ty2=baryY(sx,sz,A,B,C);
   var tt=Math.hypot(sx-x1,sz-z1)/(Math.hypot(x2-x1,z2-z1)||1);
   var ry2=r.el[i]+(r.el[j]-r.el[i])*tt;
   if(ty2>ry2+0.28)return true}}
 return false}

buildChunk=function(r,c){var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,T=TERR[bg]||TERR.hills,water=(bg==='sea'||bg==='lake'),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3),snow=bg==='alps';
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
  rd[1]=cmix(rd[0],rd[1],.35);rb[1]=cmix(rb[0],rb[1],.6);
 var edge=cmix(ln,[1,1,1],.1),det=G.spr!==false;
 function hgt(o,i){return terrHgt1651(r,o,i)}
 var XS=det?[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,6,10,14,20,28,40,60,85,120,180,260,400]:[-400,-120,-40,-14,-6,-4.1,-3.7,-3.45,3.45,3.7,4.1,6,14,40,120,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function aoOf(o){var a=Math.abs(o);return a<=4.1?1:a<6?.8:a<10?.9:.97}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=det?(hash(i*3.7)*.06-.03):0;
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,lit=true,dy=0;
   if(am<3.45){col=rd[alt];col=[col[0]+grain,col[1]+grain,col[2]+grain];lit=false;dy=.006}
   else if(am<3.62){col=edge;lit=false;dy=.014}
   else if(am<3.7){col=rd[alt];lit=false}
   else if(am<4.1)col=rb[alt];else if(am<6){col=sd[alt];if(bg==='alps')col=cmix(col,gr[alt],.92)}else if(water&&m>0&&am>=14){col=wcol;lit=false}else if(water&&m>0)col=sd[alt];
   else if(am<14){col=gr[alt];var v=det?(fbm2(i*.08,m*.08)-.5)*.16:0;col=[col[0]+v*.6,col[1]+v,col[2]+v*.5];if(bg==='alps'&&m<0){var pN=clamp((fbm2(i*.11+m*.09,m*.07)-.35)/.37,0,1);pN=pN*pN*(3-2*pN);col=cmix(col,[.18,.36,.14],pN*.28)}} /* v0.16.67: linke Nahwiese mit dunkleren Flecken für Tiefe */
   else{var t=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,t);if(bg==='alps'&&am>28){col=cmix(col,[.16,.34,.16],(function(t){t=clamp(t,0,1);return t*t*(3-2*t)})((am-28)/(110-28))*.55)} /* v0.16.55: äusserer Wiesenrand an die dunklere Bergbasis angleichen */ if(bg==='alps'&&m<0&&am<55){var midP=clamp((fbm2(i*.07+2.1,m*.05)-.28)/.40,0,1);midP=midP*midP*(3-2*midP);col=cmix(col,[.14,.32,.15],midP*.22)} if(det){var v2=(fbm2(i*.05,m*.03)-.5)*.14;col=[col[0]+v2,col[1]+v2,col[2]+v2]}}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   if(lit)qdL(A,p0,p1,p2,p3,col,[aoOf(a),aoOf(b),aoOf(b),aoOf(a)]);else qd(A,p0,p1,p2,p3,col);
   return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  if(alt)qd(A,XP(i,-.07,.012),XP(i,.07,.012),XP(j,.07,.012),XP(j,-.07,.012),ln);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x;if(sx!=null){var asx=Math.abs(sx),limS=sx<0?cutL:cutR;if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01||asx>limS-1)continue;var md=(sp[q].t==='house'||sp[q].t==='chalet')?12.5:8;if(houseOnOtherRoad1651(r,i,sx,md))continue}spr3(A,r,i,sp[q],O,water,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};
/* Bergkulisse (v0.16.54): durchgehendes 3D-Höhenfeld mit tiefem Alpental, markanten 3D-Hügeln/Tälern, Felsflanken & Schneegipfeln – echte 3D-Sonnen-/Schattenmodellierung ohne waagrechte Bänder */
ringMesh=function(th){
 var A=[],bg=th.bg,far=c3(th.far),gr=c3(th.grass[0]),gr2=c3(th.grass[1]);
 var rockLit=bg==='desert'?c3(th.far):[.64,.55,.42],rockDk=[.42,.35,.28]; /* v0.16.55: warmer Fels statt grau-blauem Dunst */
 var forest=bg==='desert'?sh(gr,.80):[.09,.28,.13],meadow=cmix(gr,[.48,.68,.24],.62),snowC=[.97,.97,.94];
 var NR=38,NA=240,rMin=190,rMax=2950;
 var rads=new Float32Array(NR),ang=new Float32Array(NA),ca=new Float32Array(NA),sa=new Float32Array(NA);
 for(var ir=0;ir<NR;ir++)rads[ir]=rMin*Math.pow(rMax/rMin,ir/(NR-1));
 for(var ia=0;ia<NA;ia++){var a=ia/NA*Math.PI*2;ang[ia]=a;ca[ia]=Math.cos(a);sa[ia]=Math.sin(a)}
 function sm(e0,e1,x){var t=clamp((x-e0)/(e1-e0),0,1);return t*t*(3-2*t)}
 function ridge2(x,z){var n=fbm2(x,z)*2-1;var r=1-Math.abs(n);return r*r}
 function hField(x,z,r,a){
  var sx=x*.00095,sz=z*.00095;
  /* Grosse & mittlere 2D-Täler, diagonale Bergsporne & Grate */
  var n0=fbm2(sx+3.7,sz+1.9);
  var n1=fbm2(sx*2.35+11.3,sz*2.35+7.1);
  var rd1=ridge2(sx*1.12+5.2,sz*1.12+2.8);
  var rd2=ridge2(sx*2.45+14.7,sz*2.45+9.4);
  var rd3=ridge2(sx*4.6+2.1,sz*4.6+19.3);
  if(bg==='sea'){
   var cs=Math.cos(a);
   if(cs>.08)return -420;
   var land=sm(.08,-.28,cs);
   var hill=(n0*.6+n1*.4)*125*sm(380,2200,r);
   return -35+land*(hill+16);
  }
  if(bg==='alps'){
   /* 1. Tiefes, stark gegliedertes Alpental (r=190..1350): klar unter der Passstrasse mit deutlichen 3D-Hügelspornen & Quertälern */
   var valleyBase=-430+85*sm(190,620,r)-35*sm(620,1300,r);
   var valleyHills=((n0-.45)*155+(n1-.5)*110+(rd2-.38)*145+(rd3-.38)*65)*sm(230,780,r)*(1-.35*sm(1500,2600,r));
   /* 2. Gestaffelte Alpen-Massivkette (r=1250..2950): hohe Fels- & Schneegipfel (auch bei +11.3% Anstieg km 11.38 sichtbar!) + tiefe Sättel dazwischen für viel blauen Himmel */
   var uMid=sm(1050,2150,r);
   var uHigh=sm(1650,2900,r);
   var sharp=Math.pow(clamp(rd1*.58+rd2*.30+rd3*.12,0,1),1.22);
   var passMod=.16+.84*sm(.20,.80,n0); /* tiefe Pässe & hohe Einzelgipfel */
   var mtnH=uMid*(190+270*sharp*passMod)+uHigh*(140+390*Math.pow(rd1,1.35)*passMod+95*rd2);
    /* v0.16.55: unregelmässige Vorberge vor dem Massiv, damit die Kulisse gestaffelt wirkt
       v0.16.72: Vorberge wieder wie v0.16.69 (70er näher/höher zurück) */
    var uFore=sm(580,1020,r)*(1-sm(1320,1760,r));
    var foreN=ridge2(sx*1.7+8.4,sz*1.7+3.6);
    /* v0.16.67: etwas mehr Vorberg-Masse für Staffelung vor dem Massiv (kein Fill-Mesh) */
    var fore=uFore*(88+235*Math.pow(foreN,1.12)*(.22+.78*sm(.16,.74,n1))+95*Math.pow(rd3,1.18));
    var rel=valleyHills+mtnH+fore;
    /* v0.16.57: keine festen Weltrichtungen mehr. Die ferne Kulisse wird im Shader nur bei Abfahrt abgesenkt (siehe drawRing1626). */
    return valleyBase+rel;
  }
  if(bg==='hills'){
   var uH=sm(320,2500,r);
   return -270+95*sm(180,650,r)+uH*(150+(n0*.55+n1*.45)*195+(rd2-.3)*85);
  }
  if(bg==='desert'){
   var uD=sm(320,2500,r);
   return -270+95*sm(180,650,r)+uD*(135+Math.pow(rd1,1.3)*235+(n1-.5)*70);
  }
  var uL=sm(350,2550,r);
  return -290+95*sm(180,650,r)+uL*(180+(rd1*.6+n0*.4)*300);
 }
 /* 1. 3D-Positionsgitter */
 var P=new Float32Array(NR*NA*3);
 for(ir=0;ir<NR;ir++){var rr=rads[ir];
  for(ia=0;ia<NA;ia++){var x=ca[ia]*rr,z=sa[ia]*rr,y=hField(x,z,rr,ang[ia]);
   var idx=(ir*NA+ia)*3;P[idx]=x;P[idx+1]=y;P[idx+2]=z}}
 /* 2. Echte 3D-Normalen (mit verstärktem Relief-Kontrast) + kontrastreiche Sonnen-/Schatten- & Biom-Farben */
 var C=new Float32Array(NR*NA*3);
 var sun=[.76,.36,-.54],sL=Math.hypot(sun[0],sun[1],sun[2]);sun[0]/=sL;sun[1]/=sL;sun[2]/=sL;
 var skyAmb=[.34,.52,.78];
 for(ir=0;ir<NR;ir++){var rr=rads[ir];
  var ir0=Math.max(0,ir-1),ir1=Math.min(NR-1,ir+1);
  for(ia=0;ia<NA;ia++){
   var ia0=(ia-1+NA)%NA,ia1=(ia+1)%NA;
   var iR0=(ir0*NA+ia)*3,iR1=(ir1*NA+ia)*3,iA0=(ir*NA+ia0)*3,iA1=(ir*NA+ia1)*3,iC=(ir*NA+ia)*3;
   var drx=P[iR1]-P[iR0],dry=P[iR1+1]-P[iR0+1],drz=P[iR1+2]-P[iR0+2];
   var dax=P[iA1]-P[iA0],day=P[iA1+1]-P[iA0+1],daz=P[iA1+2]-P[iA0+2];
   var nx=day*drz-daz*dry,ny=daz*drx-dax*drz,nz=dax*dry-day*drx;
   if(ny<0){nx=-nx;ny=-ny;nz=-nz}
   /* Relief-Normalen leicht betonen, damit Hügelsporne, Täler & Grate klar 3D lesbar sind */
   nx*=2.1;nz*=2.1;
   var nl=Math.hypot(nx,ny,nz)||1;nx/=nl;ny/=nl;nz/=nl;
   var x=P[iC],y=P[iC+1],z=P[iC+2];
   var steep=clamp(1-ny,0,1);
   var pN=fbm2(x*.0026+4.1,z*.0026+8.3);
   var pN2=fbm2(x*.0068+1.2,z*.0068+3.7);
   var col;
   if(bg==='desert'){
    col=cmix(gr,gr2,pN);
    col=cmix(col,rockLit,sm(0,150,y)*.55+sm(.18,.48,steep)*.45);
   }else{
    /* Kräftiger Kontrast zwischen sonnigen Alpweiden & dunklen Nadelwald-Hängen (2D-organisch) */
    var fPatch=sm(.26,.64,pN*.62+pN2*.38+steep*.52);
    col=cmix(cmix(meadow,gr2,pN2),forest,fPatch*.88);
    /* Markante alpine Granit-/Schiefer-Felsflanken an steilen Hängen und oberen Bergflanken */
     var rCol=cmix(rockDk,rockLit,pN2*.65+.35*sm(.25,.7,steep));
     var rAmt=clamp(sm(.20,.52,steep)*.88+(pN*.55+pN2*.45-.40)*.42+sm(190,320,y)*.28,0,1); /* v0.16.55: Fels fleckig an steilen Flanken, keine höhenabhängige graue Wand */
     col=cmix(col,rCol,rAmt*(bg==='alps'?.90:.42));
     if(bg==='alps')col=cmix(col,forest,sm(10,-120,y)*.62); /* v0.16.55: tiefere Lagen dunkler bewaldet, damit kein heller Querstreifen bleibt */
    /* Klare weisse Schneegipfel & Schneegrate auf den hohen Alpen */
    if(bg==='alps'||bg==='lake'){
      var snLine=bg==='alps'?(175+pN*55):(195+pN*55);
      var snAmt=sm(snLine,snLine+80,y)*sm(.62,.18,steep);
     col=cmix(col,snowC,snAmt*.95);
    }
   }
   /* Starke, klare 3D-Sonnen- und Schattenmodellierung */
   var ndl=clamp(nx*sun[0]+ny*sun[1]+nz*sun[2],0,1);
    var sunLit=.50+.92*ndl;
    var shCol=cmix(sh(col,sunLit),cmix(col,[.30,.38,.34],.22),.30*(1-ndl)); /* v0.16.55: Schatten nicht blau-grau vernebeln */
   /* Kontinuierliche bläuliche Luftperspektive nach 3D-Distanz (trennt Vorder-, Mittel- & Hintergrund organisch) */
    var aer=sm(1500,3600,rr)*(bg==='alps'?.16:.26);
    var aerCol=bg==='desert'?far:cmix(far,[.42,.62,.86],.45);
   var fin=cmix(shCol,aerCol,aer);
   C[iC]=clamp(fin[0],0,1);C[iC+1]=clamp(fin[1],0,1);C[iC+2]=clamp(fin[2],0,1);
  }
 }
 /* 3. Von aussen nach innen zeichnen (exakte Painter-Reihenfolge) */
 function V(idx){A.push(P[idx],P[idx+1],P[idx+2],C[idx],C[idx+1],C[idx+2],0)}
 for(ir=NR-2;ir>=0;ir--){
  for(ia=0;ia<NA;ia++){
   var ia1=(ia+1)%NA;
   var i00=(ir*NA+ia)*3,i01=(ir*NA+ia1)*3,i10=((ir+1)*NA+ia)*3,i11=((ir+1)*NA+ia1)*3;
   if(bg==='sea'&&P[i00+1]<-200&&P[i01+1]<-200&&P[i10+1]<-200&&P[i11+1]<-200)continue;
   V(i00);V(i01);V(i11);V(i00);V(i11);V(i10);
  }
 }
 return A};

/* v0.16.54: Kontinuierliche 3D-Landschaft ohne waagrechte Dunstbänder
   v0.16.64: In Kehren wie km 11.38 – Himmel + gestaffelte Kulisse links.
   Ferne Kette tiefer; links Vorberg/Wand absenken (kein edgeFill-Hochziehen);
   Mittelband staffeln; nah-links grünes Dreieck dämpfen – keine Wand, keine leere Wiese.
   v0.16.67: nah-links weniger abflachen, Mittelband freier – Staffelung statt leerer Wiese.
   v0.16.72: Ring-VS wieder wie v0.16.69 (70er Mittelband-Grate zurück).
   v0.16.73: Vorgrat nur um Gotthard ~km 14.60–14.80 (uCrestK×kmW); Face-Probe rr≈1000–1350/rel≈260–400;
             Grat vor den Gipfeln, geschwungene Kontur – kein Spike bei 15.10, kein nah-links Klumpen.
   v0.16.74: Zwei km-gegate Staffel-Grate (nah + Mittel) + leichte Fern-Absenkung für Himmel;
             Lappen-Kontur statt glatte Wand – kein Band, kein Spike bei 15.10. */
var RING_VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform float uFarK;uniform float uAlps;uniform float uSideK;uniform float uEdgeK;uniform float uCrestK;uniform float uHi;uniform vec2 uEye;uniform vec2 uFwd;varying vec3 vC;varying vec3 vW;varying float vD;varying float vEl;varying float vCrest;varying float vLayer;void main(){vec3 p=aP;float rr=length(p.xz);float farW=smoothstep(1450.0,2050.0,rr);float base=-430.0+85.0*smoothstep(190.0,620.0,rr)-35.0*smoothstep(620.0,1300.0,rr);float rel=p.y-base;vCrest=0.0;vLayer=uCrestK;if(uHi>0.5&&rel>8.0){float jag=sin(p.x*0.021+p.z*0.017)*sin(p.z*0.019-p.x*0.011)+0.45*sin(p.x*0.047-p.z*0.033)+0.28*sin(p.x*0.091+p.z*0.073);p.y+=jag*smoothstep(8.0,90.0,rel)*52.0;p.x+=jag*smoothstep(12.0,80.0,rel)*16.0;rel=p.y-base;}if(uAlps>0.5&&rel>0.0){p.y=base+rel*(1.0-uFarK*farW);vec4 cp=uVP*uM*vec4(p,1.0);float sx=cp.x/max(cp.w,0.001);float gate=clamp(uSideK/0.70,0.0,1.0);float ridge=smoothstep(12.0,140.0,rel);float leftWall=smoothstep(0.05,-0.85,sx)*smoothstep(200.0,560.0,rr)*smoothstep(1600.0,700.0,rr)*smoothstep(8.0,120.0,rel);p.y=base+(p.y-base)*(1.0-gate*leftWall*0.62);float nearL=smoothstep(0.08,-0.55,sx)*smoothstep(120.0,300.0,rr)*smoothstep(520.0,220.0,rr)*smoothstep(3.0,40.0,rel);p.y=base+(p.y-base)*(1.0-uEdgeK*nearL*0.38);float midL=smoothstep(0.22,-0.02,sx)*smoothstep(-0.90,-0.22,sx)*smoothstep(240.0,520.0,rr)*smoothstep(1100.0,620.0,rr)*ridge;p.y=base+(p.y-base)*(1.0-uEdgeK*midL*0.26);float edgeR=smoothstep(0.70,1.12,max(sx,0.0));p.y=base+(p.y-base)*(1.0-uEdgeK*edgeR*0.85);float ang=atan(p.z,p.x);float nearR=exp(-pow((rr-930.0)/90.0,2.0));float nearH=exp(-pow((rel-265.0)/72.0,2.0));float nearAcross=smoothstep(-0.38,-0.02,sx)*smoothstep(1.05,0.40,sx);float nearLobes=max(0.0,sin(ang*6.2+p.x*0.007)*cos(ang*2.4));nearLobes=pow(nearLobes,1.35);float nearC=uCrestK*nearR*nearH*nearAcross*(0.22+0.78*nearLobes);p.y+=nearC*(320.0+160.0*ridge);float valleyR=exp(-pow((rr-1150.0)/105.0,2.0));float valleyH=smoothstep(40.0,220.0,rel)*smoothstep(480.0,280.0,rel);float valleyAcross=smoothstep(-0.52,0.04,sx)*smoothstep(1.10,0.34,sx);p.y-=uCrestK*valleyR*valleyH*valleyAcross*(140.0+80.0*ridge);float midR2=exp(-pow((rr-1450.0)/155.0,2.0));float midH2=exp(-pow((rel-480.0)/120.0,2.0));float midAcross=smoothstep(-0.62,0.12,sx)*smoothstep(1.18,0.28,sx);float midLobes=max(0.0,sin(ang*3.6+2.4)*cos(ang*1.8+p.z*0.004));midLobes=pow(midLobes,1.25);float midC=uCrestK*midR2*midH2*midAcross*(0.18+0.82*midLobes);p.y+=midC*(240.0+140.0*ridge);float notch=pow(max(0.0,sin(ang*4.1+0.7)*cos(ang*2.7)),1.6);float skyGap=(0.35+0.65*(1.0-ridge))*exp(-pow((rr-1680.0)/300.0,2.0))*smoothstep(0.08,0.72,farW);p.y-=uCrestK*skyGap*(0.55+0.45*notch)*rel*0.28;vCrest=max(nearC,midC*0.70);}vec4 w=uM*vec4(p,1.0);vC=aC.rgb;vW=w.xyz;vEl=w.y/max(length(w.xz),1.0);vD=length(w.xyz);gl_Position=uVP*w;}';
var RING_FS='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vC;varying vec3 vW;varying float vD;varying float vEl;varying float vCrest;varying float vLayer;uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uA;uniform float uDark;uniform vec3 uHzC;uniform float uHi;uniform sampler2D uRock;'+
 'float rh(vec2 p){return fract(sin(dot(mod(p,256.0),vec2(127.1,311.7)))*43758.5453);}'+
 'float rn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(rh(i),rh(i+vec2(1.0,0.0)),f.x),mix(rh(i+vec2(0.0,1.0)),rh(i+vec2(1.0,1.0)),f.x),f.y);}'+
 'float rf(vec2 p){return rn(p)*0.55+rn(p*2.07+3.1)*0.28+rn(p*4.13+1.7)*0.17;}'+
 'void main(){vec3 c=vC;'+
 ' if(uHi>0.5){float n=rf(vW.xz*0.008);float n2=rf(vW.xz*0.028+vW.y*0.012);float n3=rf(vW.xz*0.09);'+
 '  float h=clamp(vEl*3.1+vW.y*0.0022,0.0,1.5);'+
 '  vec3 rockT=texture2D(uRock,vW.xz*0.012).rgb;'+
 '  vec3 rockT2=texture2D(uRock,vec2(vW.x*0.7+vW.z*0.4,vW.y)*0.016).rgb;'+
 '  vec3 rockT3=texture2D(uRock,vec2(vW.z,vW.y)*0.018).rgb;'+
 '  vec3 rock=mix(mix(rockT,rockT2,0.45),rockT3,0.4)*vec3(1.08,1.02,0.94);'+
 '  rock*=0.78+0.62*rf(vW.xz*0.21+vW.y*0.04);'+
 '  rock=mix(rock,rock*vec3(0.72,0.70,0.66),smoothstep(0.55,0.9,n3));'+
 '  float canopy=rf(vW.xz*0.045);'+
 '  vec3 forest=mix(vec3(0.07,0.18,0.05),vec3(0.14,0.32,0.08),canopy);'+
 '  forest=mix(forest,vec3(0.12,0.24,0.07),n3*0.45);'+
 '  forest*=0.72+0.42*rf(vW.xz*0.16);'+
 '  float slope=clamp(1.0-vEl*1.15,0.0,1.0);'+
 '  float treeLine=smoothstep(0.62,0.96,h+n*0.1);'+
 '  float cliff=smoothstep(0.22,0.55,slope)+smoothstep(0.62,0.92,n2)*0.55;'+
 '  c=mix(forest,rock,clamp(treeLine*0.7+cliff*0.85,0.0,1.0));'+
 '  float ridge=smoothstep(0.12,0.58,n2);c*=0.55+0.85*ridge;'+
 '  c*=0.74+0.42*rf(vW.xy*0.05+vW.z*0.03);'+
 '  float snow=smoothstep(0.78,1.08,h+n*0.1)*smoothstep(0.15,0.55,1.0-slope);'+
 '  c=mix(c,vec3(0.90,0.93,0.96),snow*0.92);'+
 '  vec3 sunL=normalize(vec3(-0.55,0.62,0.42));'+
 '  float nd=clamp(0.28+0.82*vEl+0.32*n2,0.0,1.0);'+
 '  float lit=0.38+0.82*nd;c*=lit;'+
 '  c=mix(c,vec3(0.55,0.64,0.74),smoothstep(900.0,2300.0,vD)*0.16);}'+
 ' float f=clamp((vD-uFogR.x*0.55)/(uFogR.y-uFogR.x),0.0,1.0);f=f*f*(3.0-2.0*f)*uFogMax*(uHi>0.5?0.34:0.28);c=mix(c*uDark,uFog,f);'+
 ' float edge=smoothstep(0.04,0.36,vCrest)*smoothstep(0.95,0.26,vCrest);c*=1.0-edge*0.50;c=mix(c,c*vec3(0.72,0.86,0.78),edge*0.42);'+
 ' if(vLayer>0.01){float nearDk=smoothstep(1500.0,650.0,vD)*vLayer;c*=1.0-nearDk*0.16;float farLift=smoothstep(900.0,2300.0,vD)*vLayer;c=mix(c,mix(c,uHzC,0.42),farLift*0.20);}'+
 ' c=mix(c,c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14),0.26);'+
 ' gl_FragColor=vec4(clamp(c,0.0,1.0),uA);}';
function ringRockTex1626(){if(typeof HIREAL!=='undefined'&&HIREAL.tex&&HIREAL.tex.rock)return HIREAL.tex.rock;if(T3._ringRock)return T3._ringRock;if(!window.THREE)return null;var d=new Uint8Array([120,110,96,255]);T3._ringRock=new window.THREE.DataTexture(d,1,1);T3._ringRock.needsUpdate=true;return T3._ringRock}
function ringMat1626(){if(!T3.mats.ring){var I=m4(),z=[0,0,0];T3.mats.ring=t3Mat(RING_VS,RING_FS,t3Uni([['uM',I],['uVP',I],['uFog',z],['uFogR',[0,1]],['uFogMax',1],['uA',1],['uDark',1],['uHzC',z],['uHi',0],['uRock',ringRockTex1626()],['uFarK',0],['uAlps',0],['uSideK',0],['uEdgeK',0],['uCrestK',0],['uEye',[0,0]],['uFwd',[0,1]]]),{blend:1});T3.mats.ring.depthWrite=false}
 var u=t3U();u.uHzC=G.hzC||[.8,.88,.95];return u}
function drawRing1626(o,M){var u=ringMat1626();u.uM=M;
 /* v0.16.57: Absenkung folgt der Streckensteigung, nicht festen Weltrichtungen. Abfahrt (Kehren, auch Alpenpass-Abfahrt): ferne Gipfel tiefer, mehr Himmel. Anstieg (km 11.38) und flacher Wald: unverändert. */
 var gdn=0,alps=0;
 if(typeof R!=='undefined'&&R&&R.route&&R.route.el){var rr=R.route;alps=rr.theme&&rr.theme.bg==='alps'?1:0;var ii=Math.max(0,Math.min(rr.n-1,Math.round(R.dist/SEG))),ja=Math.min(rr.n-1,ii+8),ka=Math.max(0,ii-8);var grd=(rr.el[ja]-rr.el[ka])/Math.max(1,(ja-ka)*SEG);var t=clamp((-grd-0.030)/0.025,0,1);gdn=t*t*(3-2*t)}
 /* v0.16.59: nur in gestapelten Kehren absenken. Die Abfahrt allein senkt sonst die fernen Berge der Alpenpass-Abfahrt. */
 var stack=0;
 if(typeof R!=='undefined'&&R&&R.route&&R.route.mx){var rs=R.route,si=Math.max(0,Math.min(rs.n-1,Math.round(R.dist/SEG))),cnt=0;for(var sj=0;sj<rs.n;sj++){if(Math.abs(sj-si)<30)continue;var ddx=rs.mx[sj]-rs.mx[si],ddz=rs.my[sj]-rs.my[si];if(ddx*ddx+ddz*ddz<180*180)cnt++}var st=clamp((cnt-42)/20,0,1);stack=st*st*(3-2*st)}
 /* v0.16.73/74: Vorgrat+Mittelgrat nur ~km 14.60–14.80 (kmW). Extra Fern-Himmel nur mit crestK. */
 var kmW=0;
 if(typeof R!=='undefined'&&R&&R.dist!=null){var dkm=R.dist;var a=clamp((dkm-14350)/200,0,1);a=a*a*(3-2*a);var b=clamp((15000-dkm)/150,0,1);b=b*b*(3-2*b);kmW=a*b}
 var crestK=gdn*stack*alps*kmW;
 if(typeof G!=='undefined'&&G)G.crestGate={gdn:gdn,stack:stack,alps:alps,kmW:kmW,crestK:crestK,dist:typeof R!=='undefined'&&R?R.dist:null};
 u.uHi=(typeof isHiGfx==='function'&&typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route))?1:0;
 u.uRock=ringRockTex1626();
 u.uFarK=0.42*gdn*stack+0.30*crestK;u.uAlps=alps;u.uSideK=1.15*gdn*stack*alps;u.uEdgeK=0.72*gdn*stack*alps;u.uCrestK=crestK;var eye=[0,0],fwd=[0,1];if(typeof G!=='undefined'&&G&&G.cam&&typeof R!=='undefined'&&R&&R.route){eye=[G.cam[0],G.cam[2]];var ah=sdist(R.route,R.dist+6);var dx=ah.p[0]-G.cam[0],dz=ah.p[2]-G.cam[2],dl=Math.hypot(dx,dz)||1;fwd=[dx/dl,dz/dl];}u.uEye=eye;u.uFwd=fwd;
 t3Push(o.geo,T3.mats.ring,u)}
/* Himmel: klarer blauer Verlauf, Sonne, weiche Wolken ohne harte Horizont-Kante, dezenter Horizontdunst (v0.16.53) */
var SKY_VS='attribute vec2 aS;varying vec2 vS;void main(){vS=aS;gl_Position=vec4(aS,0.9999,1.0);}';
var SKY_FS=['precision mediump float;varying vec2 vS;uniform vec3 uTop,uHor,uSunC,uCld;uniform vec2 uSun;uniform float uT,uCov,uAsp,uHaze,uNight,uHy;',
'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}',
'float fb(vec2 p){return vn(p)*0.55+vn(p*2.03+1.7)*0.28+vn(p*4.07+3.1)*0.17;}',
'void main(){float y=vS.y;float t=clamp((y-uHy)/(1.05-uHy),0.0,1.0);vec3 col=mix(uHor,uTop,pow(t,0.58));',
' vec2 d=(vS-uSun)*vec2(uAsp,1.0);float sd=length(d);float sun=(1.0-smoothstep(0.035,0.05,sd))+0.35*exp(-sd*7.0);col=mix(col,uSunC,clamp(sun,0.0,1.0)*(1.0-uNight*0.6));',
' float hz=1.0-smoothstep(uHy-0.02,uHy+0.24,y);col=mix(col,uHor,hz*uHaze);',
' if(y>uHy+0.16&&uCov>0.0){vec2 p=vec2(vS.x*uAsp,y)*vec2(1.7,2.1)+vec2(uT*0.004,0.0);float n=fb(p);float c=smoothstep(1.0-uCov-0.18,1.0-uCov+0.22,n);',
'  float n2=fb(p+vec2(0.06,0.08));float shade=clamp((n-n2)*1.6+0.84,0.72,1.0);c*=smoothstep(uHy+0.16,uHy+0.60,y);col=mix(col,uCld*shade,c*0.55);}',
' gl_FragColor=vec4(col,1.0);}'].join('\n');
function sky10Init(){if(G.skyP!==undefined)return G.skyP;G.skyP=null;try{G.skyGeo=t3Geo(new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),2,[['aS',2]]);G.skyP=T3.mats.sky}catch(e){dlog('Himmel-Shader nicht verfügbar: '+(e&&e.message));G.skyP=null}return G.skyP}
function sky10Draw(W,H,hy,s0,s1,fog,now){var p=sky10Init();if(!p)return false;
 var night=ENV.tod==='nacht',sunC=night?[.75,.8,.95]:ENV.tod==='abend'?[1,.75,.5]:ENV.tod==='morgen'?[1,.9,.75]:[1,.98,.9];
 var cov={klar:.42,wolkig:.78,regen:.95,nebel:0}[ENV.wx];if(cov==null)cov=.42;if(G.spr===false)cov=0;
 var sx=ENV.tod==='morgen'?-.55:ENV.tod==='abend'?.55:ENV.tod==='nacht'?.35:.25,sy=hy+(night?.55:ENV.tod==='tag'?.62:.28);
 t3Push(G.skyGeo,p,{uTop:s0,uHor:s1,uSunC:sunC,uCld:night?[.16,.18,.26]:ENV.wx==='regen'?[.55,.57,.62]:[.98,.98,1],uSun:[sx,sy],uT:now/1000,uCov:cov,uAsp:W/H,uHaze:ENV.wx==='nebel'?.9:ENV.wx==='klar'?.32:.6,uNight:night?1:0,uHy:hy});return true}


/* ========== v0.11 Grafik: Vegetation per Instancing (Bäume, Wiesen, Felsen, Zäune), Schattenflecken, Fahrer mit Kurbel/Trittanimation, LOD ========== */
/* Zäune nicht mehr in die Stücke backen (jetzt Instanzen) */
(function(){var s=buildChunk.toString();})();
var _spr3_11=spr3;
spr3=function(A,r,i,so,O,water,hgt){if(so.t==='fence')return;if(G.i11&&(so.t==='pine'||so.t==='tree'))return;/* v0.15.0: Bäume nur noch als detaillierte Instanzen */_spr3_11(A,r,i,so,O,water,hgt)};
var INS_VS=['attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute vec4 iA;attribute vec4 iB;uniform mat4 uVP;uniform vec3 uSun;uniform vec3 uCam;uniform vec3 uFog;uniform vec2 uFogR;uniform float uDark;uniform float uTime;uniform float uWind;',
'varying vec3 vC;varying float vD;',
'void main(){float c=cos(iA.w),s=sin(iA.w);vec3 p=aP*iB.x;p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);',
' float sway=uWind*max(aP.y-0.8,0.0)*0.06*sin(uTime*1.3+iA.x*0.37+iA.z*0.21);p.x+=sway;p.z+=sway*0.6;',
' vec3 w=p+iA.xyz-uCam;vec4 vp=uVP*vec4(w,1.0);gl_Position=vp;',
' vec3 n=vec3(aN.x*c+aN.z*s,aN.y,-aN.x*s+aN.z*c);float d=max(dot(normalize(n),uSun),0.0);',
' vec3 col=aC*iB.yzw*(0.62+0.42*d);vC=col;vD=length(vp.xyz);}'].join('\n');
var INS_FS=['precision mediump float;varying vec3 vC;varying float vD;uniform vec3 uFog;uniform vec2 uFogR;uniform float uDark;uniform float uA;',
'void main(){float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);f=f*f*(3.0-2.0*f);gl_FragColor=vec4(mix(vC*uDark,uFog,f),uA);}'].join('\n');
/* Schattenfleck: Einheitsquad, dunkel, transparent */
var SH_VS='attribute vec2 aP;attribute vec4 iA;attribute vec4 iB;uniform mat4 uVP;uniform vec3 uCam;varying vec2 vQ;varying float vD;void main(){float c=cos(iA.w),s=sin(iA.w);vec2 q=aP*iB.x;vec2 rz=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);vec3 w=vec3(iA.x+rz.x,iA.y+0.04,iA.z+rz.y)-uCam;q=vec2(aP.x*iB.y,aP.y*iB.z);rz=vec2(q.x*c+q.y*s,-q.x*s+q.y*c);w=vec3(iA.x+rz.x,iA.y+0.04,iA.z+rz.y)-uCam;vec4 vp=uVP*vec4(w,1.0);gl_Position=vp;vQ=aP;vD=length(vp.xyz);}';
var SH_FS='precision mediump float;varying vec2 vQ;varying float vD;uniform vec2 uFogR;uniform float uA;void main(){float d=length(vQ);if(d>1.0)discard;float a=(1.0-smoothstep(0.35,1.0,d))*0.38*uA;float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);gl_FragColor=vec4(0.02,0.03,0.02,a*(1.0-f));}';
/* Meshes: P,N,C interleaved (9 floats) */
function mesh11(){return {v:[],n:0}}
function mtri(M,a,b,c,col){var n=vn2(sub3(b,a),sub3(c,a)),l=Math.hypot(n[0],n[1],n[2])||1;n=[n[0]/l,n[1]/l,n[2]/l];[a,b,c].forEach(function(p){M.v.push(p[0],p[1],p[2],n[0],n[1],n[2],col[0],col[1],col[2])});M.n+=3}
function mquad(M,a,b,c,d,col){mtri(M,a,b,c,col);mtri(M,a,c,d,col)}
function mcone(M,cx,cy,cz,r,h,seg,col,rt){rt=rt||0;var top=[cx,cy+h,cz];for(var k=0;k<seg;k++){var a0=k/seg*Math.PI*2,a1=(k+1)/seg*Math.PI*2;var p0=[cx+Math.cos(a0)*r,cy,cz+Math.sin(a0)*r],p1=[cx+Math.cos(a1)*r,cy,cz+Math.sin(a1)*r];
  if(rt>0){var t0=[cx+Math.cos(a0)*rt,cy+h,cz+Math.sin(a0)*rt],t1=[cx+Math.cos(a1)*rt,cy+h,cz+Math.sin(a1)*rt];mquad(M,p0,p1,t1,t0,col)}else mtri(M,p0,p1,top,col)}}
function mtube(M,cx,cy,cz,r,h,seg,col){mcone(M,cx,cy,cz,r,h,seg,col,r*.8)}
function mrock(M,r,h,col){var seg=6,mid=[],k;for(k=0;k<seg;k++){var a=k/seg*Math.PI*2,rr=r*(.75+.4*hash(k*3.1));mid.push([Math.cos(a)*rr,h*.38,Math.sin(a)*rr])}
 var top=[r*.1,h,0],bot=[0,0,0];for(k=0;k<seg;k++){var p0=mid[k],p1=mid[(k+1)%seg];mtri(M,p0,p1,top,sh(col,k%2?.95:1.05));mtri(M,p1,p0,bot,sh(col,.7))}}
function meshes11(){
 var pine=mesh11();mtube(pine,0,0,0,.17,1.6,6,[.33,.23,.14]);
  /* v0.15.0: Fichte mit 5 unregelmässigen, gezackten Astkränzen (heller oben, dunkler unten) */
  [[.7,2.05,1.25,.55],[1.75,1.7,1.2,.7],[2.75,1.35,1.15,.85],[3.7,1.0,1.1,1.0],[4.6,.62,1.5,1.12]].forEach(function(L,li){skirt15(pine,L[0],L[1],L[2],9,li*1.3,sh([.10,.27,.13],.8+li*.11),L[3])});
 var tree=mesh11();mtube(tree,0,0,0,.2,2.3,6,[.34,.25,.15]);
  /* v0.15.0: Laubbaum mit unregelmässiger Krone aus mehreren Ballen */
  blob15(tree,0,3.3,0,1.75,2.3,[.20,.38,.17],1);blob15(tree,.95,3.0,.35,1.15,1.5,[.23,.42,.18],2);blob15(tree,-.8,3.15,-.5,1.2,1.55,[.17,.34,.15],3);blob15(tree,.2,4.25,-.3,1.15,1.45,[.25,.45,.2],4);blob15(tree,-.35,2.75,.85,1.0,1.3,[.19,.36,.16],5);
 var bush=mesh11();mcone(bush,0,0,0,.7,.5,6,[.25,.5,.22],.55);mcone(bush,0,.4,0,.55,.6,6,[.28,.54,.24]);
 var grass=mesh11();for(var k=0;k<3;k++){var a=k*1.05,dx=Math.cos(a)*.28,dz=Math.sin(a)*.28,px=-Math.sin(a)*.05,pz=Math.cos(a)*.05;mtri(grass,[-dx-px,0,-dz-pz],[dx-px,0,dz-pz],[(k-1)*.12,.55+k*.08,.1],[.35,.58,.25]);mtri(grass,[dx-px,0,dz-pz],[-dx-px,0,-dz-pz],[(k-1)*.12,.55+k*.08,.1],[.3,.52,.22])}
 var rock=mesh11();mrock(rock,1.1,1.3,[.40,.46,.32]); /* v0.16.55: Felsen moosig statt grau */
 var fence=mesh11();/* ein Zaunfeld 10 m lang entlang Z, Pfosten + 2 Latten */[-5,5].forEach(function(){});
 boxN(fence,[0,.55,0],[.07,.55,.07],[.48,.35,.22]);boxN(fence,[0,.5,0],[.035,.06,5],[.55,.4,.26]);boxN(fence,[0,.85,0],[.035,.06,5],[.55,.4,.26]);
 var post=mesh11();boxN(post,[0,.6,0],[.06,.6,.06],[.9,.9,.9]);
 return {pine:pine,tree:tree,bush:bush,grass:grass,rock:rock,fence:fence,post:post}}
/* v0.15.0: gezackter Nadelbaum-Kranz (innen hell, Rand dunkel/hängend) */
function skirt15(M,y,r,h,seg,ph,col,lit){var k,inn=[],out=[];for(k=0;k<seg;k++){var a=ph+k/seg*Math.PI*2,rr=r*(.82+.3*hash(k*2.7+ph*5.1+y));inn.push([Math.cos(a)*r*.42,y+h*.2,Math.sin(a)*r*.42]);out.push([Math.cos(a)*rr,y-(k%2?.12:.0),Math.sin(a)*rr])}
 var top=[0,y+h,0];for(k=0;k<seg;k++){var q=(k+1)%seg,f=.86+.22*((Math.cos(ph+k/seg*Math.PI*2)+1)/2)*lit;mtri(M,inn[k],out[k],top,sh(col,f*1.05));mtri(M,inn[k],out[q],out[k],sh(col,f*.92));mtri(M,inn[k],inn[q],out[q],sh(col,f))}}
/* v0.15.0: unregelmässiger Laubballen (zwei Ringe, oben heller) */
function blob15(M,cx,cy,cz,r,h,col,seed){var seg=8,up=[],lo=[],k;for(k=0;k<seg;k++){var a=k/seg*Math.PI*2,r1=r*(.8+.35*hash(k*3.3+seed*7)),r2=r*(.75+.4*hash(k*5.1+seed*3));up.push([cx+Math.cos(a)*r1*.85,cy+h*.2,cz+Math.sin(a)*r1*.85]);lo.push([cx+Math.cos(a)*r2,cy-h*.22,cz+Math.sin(a)*r2])}
 var top=[cx+r*.08,cy+h*.55,cz],bot=[cx,cy-h*.5,cz];for(k=0;k<seg;k++){var q=(k+1)%seg,f=.9+.2*((Math.cos(a)+1)/2);mtri(M,up[k],up[q],top,sh(col,1.12));mquad(M,lo[k],lo[q],up[q],up[k],sh(col,.92+.12*(k%2)));mtri(M,lo[q],lo[k],bot,sh(col,.62))}}
function boxN(M,c,s,col){var x=s[0],y=s[1],z=s[2];function P(i,j,k){return [c[0]+i*x,c[1]+j*y,c[2]+k*z]}
 mquad(M,P(-1,1,-1),P(-1,1,1),P(1,1,1),P(1,1,-1),col);mquad(M,P(-1,-1,1),P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),sh(col,.6));
 mquad(M,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),sh(col,.86));mquad(M,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),sh(col,.7));
 mquad(M,P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),sh(col,.8));mquad(M,P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),sh(col,.64))}
function inst11Init(){if(G.i11!==undefined)return G.i11;G.i11=null;try{var M=meshes11(),o={mesh:{}},sq=new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]);
  Object.keys(M).forEach(function(k){o.mesh[k]={base:new Float32Array(M[k].v),n:M[k].n,geo:null,cnt:0,cap:0}});
  o.sh={base:sq,n:6,sq:1,geo:null,cnt:0,cap:0};o.dyn={base:sq,n:6,sq:1,geo:null,cnt:0,cap:0};o.shN=0;
  G.i11=o;dlog('3D: Instancing aktiv (Three.js)')}catch(e){dlog('3D: Instancing-Fehler '+(e&&e.message));G.i11=null}return G.i11}
/* Instanzdaten (8 Floats: iA xyz+Drehung, iB Skala+Tönung) in eine InstancedBufferGeometry; wächst bei Bedarf */
function inst11Set(m,f){var TH=window.THREE,n=f.length/8;if(!m.geo||n>m.cap){m.cap=Math.max(16,Math.ceil(n*1.5));
  var g=new TH.InstancedBufferGeometry(),bb=new TH.InterleavedBuffer(m.base,m.sq?2:9),a=new TH.InterleavedBufferAttribute(bb,m.sq?2:3,0);g.setAttribute('aP',a);g.setAttribute('position',a);
  if(!m.sq){g.setAttribute('aN',new TH.InterleavedBufferAttribute(bb,3,3));g.setAttribute('aC',new TH.InterleavedBufferAttribute(bb,3,6))}
  var ib=new TH.InstancedInterleavedBuffer(new Float32Array(m.cap*8),8,1);ib.setUsage(TH.DynamicDrawUsage);g.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));g.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));
  g.boundingSphere=new TH.Sphere();if(m.geo)m.geo.dispose();m.geo=g;m.ib=ib}
 m.ib.array.set(f);m.ib.needsUpdate=true;m.cnt=n;m.geo.instanceCount=n}
/* Instanzen entlang der Strecke erzeugen (deterministisch) */
function terr11(r){return function(o,i){return terrHgt1651(r,o,i)}}
function buildInst11(r){var o=inst11Init();if(!o)return;var bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),hgt=terr11(r),N=r.n;
 var nC=Math.ceil(N/CH),BK=[];for(var c=0;c<nC;c++){BK.push({pine:[],tree:[],bush:[],grass:[],rock:[],fence:[],sh:[]})}
 function put(kind,i,off,sc,tint){if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,9))return;var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i),b=BK[Math.min(nC-1,Math.floor(i/CH))];b[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,hash(i*7+off)*6.28,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass')b.sh.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.5,sc*1.5,0)}
 var dens={alps:1,hills:1,lake:.9,sea:.5,desert:.25}[bg]||1;
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){if(water&&sd>0)return;
   if(i%4===0&&hash(i*3.1+sd*5)<.42*dens){var off=sd*(11+hash(i*4.7+sd)*26),k=hash(i*5.3+sd);put(bg==='alps'||k<.45?'pine':'tree',i,off,.75+hash(i*6.1)*.6,[.9+k*.2,.9+hash(i*6.7)*.2,.9])}
   if(i%6===1&&hash(i*7.9+sd*3)<.3*dens){put(bg==='desert'?'rock':(bg==='alps'?'pine':'tree'),i,sd*(45+hash(i*8.3)*70),.9+hash(i*9.1)*.8,[.95,1,.95])}
   /* v0.16.67: Alpen links dichtere Nadelbaum-/Busch-Staffelung auf dem Vorderhang (keine Curtain-Meshes).
      v0.16.72: v0.16.71-Böschungprops + roadMin 5.2 und die v0.16.70-Mittelhang-Nadelbäume (ungated) entfernt – Anstieg km 11.38 wie v0.16.69. */
   if(bg==='alps'&&sd<0){
    if(i%3===0&&hash(i*2.6+11)<.58)put('pine',i,-(8.5+hash(i*9.4)*17),.62+hash(i*1.7)*.5,[.9,.94,.88]);
    if(i%5===1&&hash(i*5.8+3)<.42)put('pine',i,-(22+hash(i*4.2)*28),.8+hash(i*7.3)*.55,[.92,.96,.9]);
    if(i%4===2&&hash(i*3.4+8)<.5)put('bush',i,-(7.2+hash(i*6.6)*10),.75+hash(i*2.2)*.5,[1,1,1]);
   }
   if(i%3===0&&hash(i*4.1+sd*9)<.5)put('bush',i,sd*(7.5+hash(i*2.9)*3),.7+hash(i*3.3)*.6,[1,1,1]);
   if(i%2===0&&hash(i*11.3+sd)<.75&&bg!=='desert')put('grass',i,sd*(6.4+hash(i*13.7)*7),.7+hash(i*15.1)*.7,[.9+hash(i)*.2,1,.85]);
   if(bg!=='sea'&&i%6===2&&hash(i*6.3+sd)<.35)put('rock',i,sd*(9+hash(i*2.1)*30),.6+hash(i*3.9)*1.2,[1,1,1])})}
 if(bg!=='desert'&&!water)for(var b0=0;b0<N;b0+=40){if(hash(b0*.19)>.45){var sd2=hash(b0*.33)>.5?1:-1;for(var q=b0;q<Math.min(N,b0+40);q+=2){var i1=Math.min(N-1,q+2),C0=rpos(r,q),C1=rpos(r,i1),R0=rright(r,q);
   if(Math.abs(terrClamp1651(r,q,sd2*7.2)-sd2*7.2)>.01||houseOnOtherRoad1651(r,q,sd2*7.2,8))continue;
   var yaw=Math.atan2(C1[0]-C0[0],C1[2]-C0[2]),len=Math.hypot(C1[0]-C0[0],C1[2]-C0[2])/10;
   BK[Math.min(nC-1,Math.floor(q/CH))].fence.push((C0[0]+C1[0])/2+R0[0]*sd2*7.2,(C0[1]+C1[1])/2+hgt(sd2*7.2,q),(C0[2]+C1[2])/2+R0[2]*sd2*7.2,yaw,Math.max(.2,len),1,1,1)}}}
 o.bk=BK;o.nC=nC;o.loop=isLoop(r);o.vis={};o.rid=r.id}
function visInst11(r,ci,back,ahead){var o=G.i11,key=ci+'|'+back+'|'+ahead;if(o.visKey===key)return;o.visKey=key;
 var kinds=['pine','tree','bush','grass','rock','fence','sh'],acc={};kinds.forEach(function(k){acc[k]=[]});
 for(var c=ci-back;c<=ci+ahead;c++){var cc=o.loop?((c%o.nC)+o.nC)%o.nC:c;if(cc<0||cc>=o.nC)continue;var b=o.bk[cc];kinds.forEach(function(k){var a=b[k];for(var q=0;q<a.length;q++)acc[k].push(a[q])})}
 kinds.forEach(function(k){var f=new Float32Array(acc[k]);if(k==='sh'){inst11Set(o.sh,f);o.shN=o.sh.cnt}else inst11Set(o.mesh[k],f)})}
function drawInst11(VP,cam,fog,FR,dark,now,riders){var o=G.i11;if(!o)return;if(!o.bk)return;var meI=Math.floor(mod(R.s,R.route.len)/SEG)%R.route.n,ci=Math.floor(meI/CH),bk=(meI%CH<3)?1:0;visInst11(R.route,ci,bk,Math.ceil((G.spr===false?220:G.range)/(CH*SEG))+1);
 var u={uVP:VP,uSun:SUN10,uCam:cam,uFog:fog,uFogR:FR,uDark:dark,uTime:now/1000,uWind:S.q3d===1?0:1,uA:1};
 ['pine','tree','bush','grass','rock','fence'].forEach(function(k){var m=o.mesh[k];if(!m.cnt)return;if((k==='grass'||k==='bush')&&G.spr===false)return;t3Push(m.geo,T3.mats.inst,u)});
 /* Schatten: Objekte + Fahrer (v0.16.0: Fahrer-Schatten mit korrekter Anzahl, jetzt sichtbar) */
 if(G.spr!==false){var r=R.route,dyn=[];(riders||[]).forEach(function(rd){var sd=sdist(r,rd.d);dyn.push(sd.p[0]+sd.r[0]*rd.lane,sd.p[1],sd.p[2]+sd.r[2]*rd.lane,Math.atan2(sd.d[0],sd.d[2]),1,.55,1.3,0)});
  var su={uVP:VP,uCam:cam,uFogR:FR,uA:1};if(o.sh.cnt)t3Push(o.sh.geo,T3.mats.shadow,su);
  if(dyn.length){inst11Set(o.dyn,new Float32Array(dyn));t3Push(o.dyn.geo,T3.mats.shadow,su)}}}


/* v0.16.19 Fahrer-Beine: korrigierte 3D-Kinematik (mRX(-ta)/mRX(-sa)), runde Knie-Gelenkkugel ohne flache Kappe, definierte Wade & weisse Aero-Socken */
function crankMesh(){var A=[],dk=[.13,.15,.20],mt=[.72,.76,.82];
 [-1,1].forEach(function(sd){var y=sd*.175;cap152(A,[sd*.082,0,0],[sd*.082,y,0],.014,.012,dk,0,8)});
 cap152(A,[-.09,0,0],[.09,0,0],.024,.024,mt,0,8);return A}
function pedalMesh(){var A=[];boxB(A,[0,0,0],[.046,0,0],[0,.012,0],[0,0,.040],[.18,.20,.24]);return A}
function shinMesh(){var A=[],sk=[.89,.73,.57],wh=[.95,.96,.98],shC=[.14,.16,.21],sl=[.07,.08,.10];
 ell152(A,[0,0,0],.047,.047,.049,sk,0,12);
 cap152(A,[0,0,0],[0,-.13,-.014],.046,.053,sk,0,12);
 cap152(A,[0,-.13,-.014],[0,-.25,-.004],.053,.038,sk,0,12);
 cap152(A,[0,-.245,-.004],[0,-.265,-.002],.039,.039,[.82,.85,.90],0,12);
 cap152(A,[0,-.26,-.002],[0,-.41,0],.038,.031,wh,0,12);
 ell152(A,[0,-.452,.048],.044,.014,.110,sl,0,10);
 ell152(A,[0,-.434,.046],.042,.026,.106,shC,0,12);
 ell152(A,[0,-.432,-.028],.037,.022,.032,wh,0,10);
 return A}
/* v0.16.26: Oberschenkel-Shorts ohne obere Halbkugel (oben flach, liegt im Becken), unten normal gerundet */
function thighTop1626(A,r0,r1,y1,col){var N=18,K=3,rings=[],i,j;
 rings.push({y:0,r:r0,b:0});rings.push({y:-.07,r:.062,b:0});rings.push({y:-.15,r:.074,b:0});rings.push({y:-.25,r:.066,b:0});rings.push({y:y1,r:r1,b:0});
 for(i=1;i<=K;i++){var b=i/K*Math.PI/2;rings.push({y:y1,r:r1,b:b})}
 function P(R,a){var rr=R.r*Math.cos(R.b);return {p:[rr*Math.cos(a),R.y-R.r*Math.sin(R.b),rr*Math.sin(a)],n:[Math.cos(R.b)*Math.cos(a),-Math.sin(R.b),Math.cos(R.b)*Math.sin(a)]}}
 for(i=0;i<rings.length-1;i++)for(j=0;j<N;j++){var a0=j/N*2*Math.PI,a1=(j+1)/N*2*Math.PI;
  var q0=P(rings[i],a0),q1=P(rings[i],a1),q2=P(rings[i+1],a1),q3=P(rings[i+1],a0);
  var f=.66+.34*Math.max(0,q0.n[0]*-.35+q0.n[1]*.75+q0.n[2]*-.56),cc=sh(col,f);
  if(i===rings.length-2)tri(A,q0.p,q2.p,q3.p,cc,0);else qd(A,q0.p,q1.p,q2.p,q3.p,cc,0)}
 for(j=0;j<N;j++){var c0=j/N*2*Math.PI,c1=(j+1)/N*2*Math.PI;tri(A,[0,0,0],[r0*Math.cos(c1),0,r0*Math.sin(c1)],[r0*Math.cos(c0),0,r0*Math.sin(c0)],sh(col,.8),0)}}
function thighMesh(){var A=[],sk=[.89,.73,.57],ly=[.11,.13,.17],gr=[.06,.07,.10];
 thighTop1626(A,.044,.050,-.345,ly); /* v0.16.26: Oberschenkel-Ansatz schlanker, obere Kuppel im Becken verborgen */
 cap152(A,[0,-.340,0],[0,-.375,0],.055,.052,gr,0,12);
 cap152(A,[0,-.372,0],[0,-.44,0],.049,.046,sk,0,12);
 return A}
var _legDrawDone=false;
function drawRiderLegs11(M,ph,stand){if(!G.crank){G.crank=mkBuf(crankMesh());G.pedal=mkBuf(pedalMesh());G.shin=mkBuf(shinMesh());G.thigh=mkBuf(thighMesh())}
 /* v0.16.69: gespeicherte Kadenz-Phase unverändert; lokal negieren → Top-Pedal/Kurbel nach +Z */
 ph=-ph;
 var hipLift=(stand||0)*.105;
 [-1,1].forEach(function(sd){var a=ph+(sd<0?0:Math.PI),py=.36-.175*Math.cos(a),pz=.175*Math.sin(a);
  drawBuf(G.pedal,mMul(M,mT(sd*.125,py,pz)));
  var hip=[sd*.103,1.0+hipLift,-.18+(stand||0)*.05],foot=[sd*.125,py+.03,pz],L1=.46,L2=.44;
  var dy=foot[1]-hip[1],dz=foot[2]-hip[2],d=Math.min(Math.hypot(dy,dz),L1+L2-.001)||.001;
  var base=Math.atan2(dz,-dy),ca=Math.acos(Math.max(-1,Math.min(1,(L1*L1+d*d-L2*L2)/(2*L1*d)))),kang=base+ca;
  var knee=[hip[0],hip[1]-L1*Math.cos(kang),hip[2]+L1*Math.sin(kang)];
  var ta=Math.atan2(knee[2]-hip[2],-(knee[1]-hip[1])),sa=Math.atan2(foot[2]-knee[2],-(foot[1]-knee[1]));
  var tl=Math.hypot(knee[1]-hip[1],knee[2]-hip[2])/.44,sl=Math.hypot(foot[1]-knee[1],foot[2]-knee[2])/.44;
  drawBuf(G.thigh,mMul(M,mMul(mT(hip[0],hip[1],hip[2]),mMul(mRX(-ta),mScale11(1,tl,1)))));
  drawBuf(G.shin,mMul(M,mMul(mT(knee[0],knee[1],knee[2]),mMul(mRX(-sa),mScale11(1,sl,1)))));
 });
 drawBuf(G.crank,mMul(M,mMul(mT(0,.36,0),mRX(-ph))));}
function mScale11(x,y,z){var m=m4();m[0]=x;m[5]=y;m[10]=z;return m}



/* v0.16.51: Welt-Geländeraster füllt die Lücken, die durch begrenzte Gelände-Streifen entstehen (zwischen Kehren, hinter Streifenkanten).
   Höhe = Höhe der nächsten Strasse + Geländeprofil; liegt 0.35 m unter der Strasse, damit die Strasse immer oben bleibt. */
function routeHash1651(r){if(r._rh1651&&r._rh1651.n===r.n)return r._rh1651;var cs=60,map={},n=r.n;for(var i=0;i<n;i++){var key=Math.floor(r.mx[i]/cs)+','+Math.floor(-r.my[i]/cs);(map[key]||(map[key]=[])).push(i)}r._rh1651={n:n,cs:cs,map:map};return r._rh1651}
function nearestRoad1651(r,x,z){var H=routeHash1651(r),cs=H.cs,gx=Math.floor(x/cs),gz=Math.floor(z/cs),best=1e18,bi=-1;
 for(var ring=0;ring<80;ring++){for(var dx=-ring;dx<=ring;dx++)for(var dz=-ring;dz<=ring;dz++){if(Math.max(Math.abs(dx),Math.abs(dz))!==ring)continue;var arr=H.map[(gx+dx)+','+(gz+dz)];if(!arr)continue;for(var q=0;q<arr.length;q++){var i=arr[q],dd=(r.mx[i]-x)*(r.mx[i]-x)+(-r.my[i]-z)*(-r.my[i]-z);if(dd<best){best=dd;bi=i}}}
  if(bi>=0){var safe=(ring-1)*cs;if(ring>0&&safe*safe>best)break}}
 return {i:bi,d:Math.sqrt(best)}}
function terrGrid1651(r,cam){var bg=r.theme.bg,th=r.theme,water=(bg==='sea'||bg==='lake'),T=TERR[bg]||TERR.hills,cell=16,rad=2600;
 var gr=c3(th.grass[1]),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3),snow=bg==='alps';
 var x0=Math.floor((cam[0]-rad)/cell)*cell,z0=Math.floor((cam[2]-rad)/cell)*cell,nx=Math.ceil(2*rad/cell)+1,nz=nx;
 var Hs=new Float32Array(nx*nz),Cs=new Float32Array(nx*nz*3),Ds=new Float32Array(nx*nz);
 function prof(a,i,s){if(water&&s>0&&a>=14)return -1.4;if(a<=6)return 0;var h=0;if(a>=OUT[OUT.length-1])h=T[T.length-1];else{for(var k=1;k<OUT.length;k++)if(a<=OUT[k]){var t=(a-OUT[k-1])/(OUT[k]-OUT[k-1]);h=(T[k-1]+(T[k]-T[k-1])*t);break}}return h}
 for(var ix=0;ix<nx;ix++)for(var iz=0;iz<nz;iz++){var x=x0+ix*cell,z=z0+iz*cell,nr=nearestRoad1651(r,x,z),i=nr.i,a=nr.d,id=ix*nz+iz;
  var R0=rright(r,i),side=((x-r.mx[i])*R0[0]+(z+r.my[i])*R0[2])<0?-1:1;
  var h=prof(a,i,side);if(!(water&&side>0&&a>=14))h+=terrOff([x,0,z],a,bg);
  var y=(i>=0?r.el[i]:0)+h-.35;Hs[id]=y;Ds[id]=a;
  var col;if(water&&side>0&&a>=14)col=wcol;else if(a<14)col=gr;else{var t2=a<40?.2:a<120?.45:.7;col=cmix(gr,far,t2);if(snow&&a>120)col=cmix(col,[.92,.94,.97],.35)}
  Cs[id*3]=col[0];Cs[id*3+1]=col[1];Cs[id*3+2]=col[2]}
 var A=[];
 for(var ix2=0;ix2<nx-1;ix2++)for(var iz2=0;iz2<nz-1;iz2++){var i00=ix2*nz+iz2,i10=(ix2+1)*nz+iz2,i01=ix2*nz+iz2+1,i11=(ix2+1)*nz+iz2+1;
  var xa=x0+ix2*cell,za=z0+iz2*cell;
  var p00=[xa,Hs[i00],za],p10=[xa+cell,Hs[i10],za],p01=[xa,Hs[i01],za+cell],p11=[xa+cell,Hs[i11],za+cell];
  var c00=[Cs[i00*3],Cs[i00*3+1],Cs[i00*3+2]];
  if(triCoversRoad1651(r,p00,p10,p11,0,0,0)||triCoversRoad1651(r,p00,p11,p01,0,0,0))continue;
  qdL(A,p00,p10,p11,p01,c00)}
 return mkBuf(A)}
function drawTerrGrid1651(r,cam){var g=G.tg1651;if(!g||g.id!==r.id||Math.hypot(cam[0]-g.x,cam[2]-g.z)>500){if(g&&g.buf)t3Free(g.buf);var t0=performance.now();g=G.tg1651={id:r.id,x:cam[0],z:cam[2],buf:terrGrid1651(r,cam)};g.ms=performance.now()-t0}
 drawBuf(g.buf,mT(-cam[0],-cam[1],-cam[2]))}
