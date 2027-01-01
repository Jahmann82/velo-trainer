/* ========== v0.16.129: GPX-Gfx Brienzersee – dünne Schicht über 32-gfx-gpx.js ==========
   Nur ch_brienzersee. Texturen, Material-Shader und Stahl-Leitplanke kommen aus 32. Hier: echtes Gelände,
   Seen/Aare, Häuser an ihren Standorten und Wald aus offenen Bundesdaten (33-gfx-gpx-brienzersee-daten.js,
   Quellenangabe swisstopo/BAFU/BFS). */
var BZ_OFF=[6,10,16,24,36,55,80,120,180,260,340,400];
var BZ_LAKE={1:563.7,2:557.7};
var BZD=null;
function bzData(){
 if(BZD)return BZD;
 function u8(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
 function pts(s){var v=new Int16Array(u8(s).buffer),p=[];for(var i=0;i+1<v.length;i+=2)p.push([v[i]*2,v[i+1]*2]);return p}
 var G0=BZ_GEO,h=new Int8Array(u8(G0.h).buffer),n=h.length/24,H=new Float32Array(h.length);
 for(var i=0;i<h.length;i++){var v=h[i]/7;H[i]=(v<0?-1:1)*v*v}
 var b=u8(G0.b),dv=new DataView(b.buffer),bld=[];
 for(i=0;i<b.length;i+=4)bld.push({i:dv.getUint16(i,true),d:dv.getInt8(i+2)*1.5,fl:b[i+3]>>4,w:(b[i+3]&15)*1.7});
 BZD={n:n,H:H,F:u8(G0.f),W:u8(G0.w),gh:u8(G0.gh),gf:u8(G0.gf),x0:G0.x0,y0:G0.y0,c:G0.c,nx:G0.nx,ny:G0.ny,step:G0.s,
  lakes:G0.lakes.map(function(l){return{t:l.t,p:pts(l.p)}}),riv:G0.riv.map(function(l){return{hw:l.hw,p:pts(l.p)}}),bld:bld};
 return BZD}

/* Höhe quer zur Strecke (relativ zur Fahrbahn): bis 5 m eben, danach Geländemodell */
function bzRel(i,o){
 var D=bzData(),a=Math.abs(o);if(a<=5)return 0;
 var f=clamp(i/D.step,0,D.n-1),j0=Math.floor(f),j1=Math.min(D.n-1,j0+1),t=f-j0,base=(o<0?0:12);
 function at(k){var h0=D.H[j0*24+base+k],h1=D.H[j1*24+base+k];return h0+(h1-h0)*t}
 if(a<=6)return clamp(at(0),-1.5,1.5)*(a-5);
 var prev=clamp(at(0),-1.5,1.5);
 for(var k=1;k<BZ_OFF.length;k++)if(a<=BZ_OFF[k]){var p=k===1?prev:at(k-1),q=at(k),u=(a-BZ_OFF[k-1])/(BZ_OFF[k]-BZ_OFF[k-1]);return p+(q-p)*u}
 return at(BZ_OFF.length-1)}
function bzForest(i,o){
 var D=bzData(),j=clamp(Math.round(i/D.step),0,D.n-1),a=Math.abs(o),k=0;
 while(k<BZ_OFF.length-1&&a>(BZ_OFF[k]+BZ_OFF[k+1])/2)k++;
 var q=(o<0?0:12)+k;return (D.F[j*3+(q>>3)]>>(q&7))&1}
/* Wasser an Streckenindex i auf Seite s (-1 links, 1 rechts): {t:1|2 See, 3 Fluss, a,b: Abstand von–bis} oder null */
function bzWaterAt(i,s){
 var D=bzData(),f=clamp(i/D.step,0,D.n-1),j0=Math.floor(f),j1=Math.min(D.n-1,j0+1),t=f-j0,c=(s<0?0:3);
 var p=j0*6+c,q=j1*6+c,t0=D.W[p],t1=D.W[q];
 if(t0&&t0===t1)return{t:t0,a:(D.W[p+1]+(D.W[q+1]-D.W[p+1])*t)*4,b:(D.W[p+2]+(D.W[q+2]-D.W[p+2])*t)*4};
 var k=t<.5?p:q;return D.W[k]?{t:D.W[k],a:D.W[k+1]*4,b:D.W[k+2]*4}:null}
/* Wasserspiegel relativ zur Fahrbahn */
function bzLevel(r,i,s,w){
 var y=w.t===3?bzRel(i,s*(w.a+w.b)/2):BZ_LAKE[w.t]-r.el[i];
 return Math.min(y,-.6)}
function bzHgt(r,i,o){
 var y=bzRel(i,o),a=Math.abs(o);if(a<=4.0)return 0;
 var s=o<0?-1:1,w=bzWaterAt(i,s);
 if(w){var wl=bzLevel(r,i,s,w);
  if(a>=w.a+1.5&&a<=(w.t===3?w.b-1.5:1e9))return wl-2.2;
  if(a>5.5)y=Math.max(y,wl+.35)}
 return y}

function bzDecorate(r){
 if(!isGfxGpxSee(r)||r._bzDecor)return;r._bzDecor=1;r.gfxGpx=1;
 if(r.desc.indexOf('Landschaft: © swisstopo')<0)r.desc+=' · Landschaft: © swisstopo, BAFU, BFS';
 var th=r.theme;delete th._k;delete th._e;
 th.sky=['#4f8fd4','#cfe4f4'];th.fog='#bfd2e2';th.grass=['#5b8a37','#548233'];th.side=['#8d8a7c','#857f72'];
 /* etwas dunklerer Asphalt, damit die CC0-Textur und Markierungen klarer wirken */
 th.road=['#5a5d62','#55585d'];th.rumble=['#8f8a7e','#857f72'];th.lane='#f7f7f4';th.far='#54707a';
 /* Geo: Vegetation nur als CC0-Fotobillboards – keine Sprite-Pines/Büsche */
 th.sprites=['house','grass','rock','house','grass','rock','house','grass'];
}

/* 3D-Objekte erst bei der ersten 3D-Fahrt berechnen (nicht beim App-Start); r.sp bleibt für die 2D-Ansicht unverändert */
function bzProps(r){
 if(r._bzSp)return r._bzSp;
 var D=bzData(),N=r.n,i,s,P=[];
 for(i=0;i<N;i++)P[i]=[];
 /* Leitplanken nur wo es daneben wirklich abfällt (Hang oder Ufer) */
 [-1,1].forEach(function(sd){
  var m=new Uint8Array(N),k;
  for(k=0;k<N;k++){var w=bzWaterAt(k,sd),drop=bzRel(k,sd*10);
   if(drop<-3||(w&&w.a<=14&&bzLevel(r,k,sd,w)<-1.2))m[k]=1}
  for(k=1;k<N-2;k++)if(!m[k]&&m[k-1]&&(m[k+1]||m[k+2]))m[k]=1;
  var start=-1;
  for(k=0;k<=N;k++){if(k<N&&m[k]){if(start<0)start=k}else if(start>=0){if(k-start>=5)for(var q=start;q<k;q++)P[q].push({t:'guard',x:sd*4.75});start=-1}}
 });
 /* Gebäude an ihren echten Standorten; Mindestabstand: Mitte ≥12 m, Fassade ≥8.5 m */
 for(var b=0;b<D.bld.length;b++){if(typeof BZ_BLD!=='undefined'&&BZ_BLD.fp)break;var B=D.bld[b];if(B.i>=N)continue;
  s=B.d<0?-1:1;var w0=clamp(B.w,7,19),hz=w0*.34,x=Math.max(Math.abs(B.d),12,8.5+Math.max(hz,w0/2*.72));
  var wa=bzWaterAt(B.i,s);if(wa&&x+hz+1>wa.a&&x-hz<wa.b)continue;
  if(houseOnOtherRoad1651(r,B.i,s*x,Math.max(10,w0*.75)))continue;
  P[B.i].push({t:'bzhaus',x:s*x,w:w0,fl:clamp(B.fl||2,1,6)})}
 /* Ersatzgrafik ohne Geo: dieselben OSM-Häuser wie die Grundriss-Runde. */
 if(typeof BZ_BLD!=='undefined'&&BZ_BLD.fp){
  for(i=0;i<N;i++)(r.sp[i]||[]).forEach(function(hs){
   if(hs.t!=='house'||!hs.rb)return;
   P[i].push({t:'bzhaus',x:hs.x,w:hs.w||10,fl:hs.fl||2,source:hs.source||'osm'})})}
 return r._bzSp=P}

/* 0.065 liegt ausserhalb aller Textur-Bereiche des Shaders aus 32: reine Vertexfarbe */
var BZ_FLAT=.065;
/* Helligkeit des Asphalts: der Shader aus 32 hellt die Textur mit der Helligkeit der Vertexfarbe auf */
/* Fahrbahn wird als eigener Puffer gedämpft beleuchtet, damit die Markierungen auf hellem Asphalt sichtbar bleiben */
var BZ_ROAD_LIGHT=.52;
/* Anzeigefarbe → Vertexfarbe für untexturierte Flächen (hebt die Tonkurve aus 32 auf) */
function bzCol(c){return c.map(function(v){v=Math.min(v,.92);return .8*v/(1-v)})}
function bzSetMat(A,from,mat){for(var v=from;v<A.length;v+=7)A[v+6]=mat}

/* lod 2: nah (Rahmen, Läden, Balkonlatten), 1: mittel, 0: fern (nur Fenster und Dach) */
function bzHouse(A,p,a,w,fl,seed,lod){
 var cs=Math.cos(a),sn=Math.sin(a),h=hash(seed*7.3+1),h2=hash(seed*3.1+9),h3=hash(seed*5.7+4);
 var chalet=fl<=3&&w<14,gableToRoad=h3<.45;
 var lx=w/2,lz=w*.34;if(chalet){lx=Math.min(lx,6.2);lz=Math.min(Math.max(lz,3.4),4.6)}
 function P(x,y,z){if(gableToRoad){var t=x;x=-z;z=t}return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 function box(x,y,z,dx,dy,dz,col,mat){boxB(A,P(x,y,z),sub3(P(x+dx,y,z),P(x,y,z)),[0,dy,0],sub3(P(x,y,z+dz),P(x,y,z)),col,mat)}
 function quad(a0,a1,a2,a3,col,mat){qd(A,P(a0[0],a0[1],a0[2]),P(a1[0],a1[1],a1[2]),P(a2[0],a2[1],a2[2]),P(a3[0],a3[1],a3[2]),col,mat)}
 var plaster=[[.93,.90,.83],[.91,.84,.70],[.95,.93,.89],[.87,.79,.68],[.84,.86,.84],[.93,.82,.68]][Math.floor(h*6)];plaster=sh(plaster,3.2);
 var timber=[[.46,.29,.17],[.38,.23,.13],[.56,.37,.21],[.30,.20,.13]][Math.floor(h2*4)];
 /* Dächer braun/schiefer – kein Terrakotta-Rot (wirkte als dünne Linie quer übers Dach) */
 var roof=chalet?[[.33,.26,.20],[.36,.28,.22],[.27,.25,.24],[.40,.30,.22]][Math.floor(h3*9)%4]:[[.38,.30,.24],[.34,.28,.24],[.30,.29,.30],[.42,.32,.26]][Math.floor(h2*9)%4];
 var fh=2.55,base=chalet?fh:0,y1=fl*fh+.3,rh=lz*(chalet?.48:.62);
 var wallMat=MAT_WALL,woodMat=MAT_WOOD;
 box(0,-.25,0,lx+.08,.4,lz+.08,[.50,.48,.45],wallMat);
 function walls(y0,yt,col,mat){
  quad([-lx,y0,-lz],[lx,y0,-lz],[lx,yt,-lz],[-lx,yt,-lz],col,mat);quad([lx,y0,lz],[-lx,y0,lz],[-lx,yt,lz],[lx,yt,lz],sh(col,.92),mat);
  quad([-lx,y0,-lz],[-lx,y0,lz],[-lx,yt,lz],[-lx,yt,-lz],sh(col,.80),mat);quad([lx,y0,lz],[lx,y0,-lz],[lx,yt,-lz],[lx,yt,lz],sh(col,.74),mat)}
 if(chalet){walls(0,base,plaster,wallMat);walls(base,y1,timber,woodMat)}else walls(0,y1,plaster,wallMat);
 var gc=chalet?timber:plaster,gm=chalet?woodMat:wallMat;
 [-1,1].forEach(function(g){tri(A,P(g*lx,y1,-lz),P(g*lx,y1,lz),P(g*lx,y1+rh,0),sh(gc,g>0?.74:.82),gm)});
 /* Satteldach mit Vordach, Untersicht und Stirnbrett */
 var ov=chalet?.95:.45,og=chalet?.8:.35,ox=lx+og,oz=lz+ov,ye=y1-rh*ov/lz;
 /* Ziegeldächer mit Dachtextur, Schiefer- und dunkle Holzdächer als Vertexfarbe */
 var tiled=roof[0]>roof[2]*1.6,rm=tiled?MAT_ROOF:BZ_FLAT,rc=tiled?roof:bzCol(roof);
 [-1,1].forEach(function(g){
  quad([-ox,ye,g*oz],[ox,ye,g*oz],[ox,y1+rh+.04,0],[-ox,y1+rh+.04,0],sh(rc,g<0?1.08:.86),rm);
  quad([-ox,ye-.14,g*oz],[ox,ye-.14,g*oz],[ox,ye,g*oz],[-ox,ye,g*oz],sh(timber,.9),woodMat);
  quad([-ox,ye-.14,g*oz],[ox,ye-.14,g*oz],[lx,y1-.12,g*lz],[-lx,y1-.12,g*lz],sh(timber,1.25),woodMat)});
 box(lx*.45,y1+rh*.75,lz*.3,.28,.75,.28,[.62,.57,.52],wallMat);
 /* Fenster mit Rahmen und Läden, Haustür, Balkone */
 var glass=bzCol([.19,.25,.33]),frame=bzCol([.88,.87,.83]),shut=bzCol(chalet?[.24,.36,.18]:[[.14,.30,.20],[.22,.34,.18],[.17,.25,.40],[.33,.28,.20]][Math.floor(h*13)%4]);
 var cols=Math.max(2,Math.min(6,Math.round(lx*2/2.9))),dw=lx*2/cols,door=Math.floor(h2*cols);
 function win(u,y,face,end){
  function Q(du,y0,y2,out,col){if(end){var x=face*(lx+out);quad([x,y0,u-du],[x,y0,u+du],[x,y2,u+du],[x,y2,u-du],col,0)}
   else{var z=face*(lz+out);quad([u-du,y0,z],[u+du,y0,z],[u+du,y2,z],[u-du,y2,z],col,0)}}
  if(lod>0)Q(.55,y-.08,y+1.28,.025,frame);Q(.45,y,y+1.18,.045,glass);
  if(lod>1)Q(.03,y,y+1.18,.06,frame);
  if(lod>1&&(h3<.8||chalet)){var o2=.05;[-.78,.78].forEach(function(dx){var uu=u+dx;if(end){var x=face*(lx+o2);quad([x,y,uu-.2],[x,y,uu+.2],[x,y+1.18,uu+.2],[x,y+1.18,uu-.2],shut,BZ_FLAT)}else{var z=face*(lz+o2);quad([uu-.2,y,z],[uu+.2,y,z],[uu+.2,y+1.18,z],[uu-.2,y+1.18,z],shut,BZ_FLAT)}})}}
 [-1,1].forEach(function(face){
  for(var f=0;f<fl;f++)for(var k=0;k<cols;k++){var u=-lx+(k+.5)*dw;
   if(f===0&&k===door){var z=face*(lz+.03);quad([u-.6,0,z],[u+.6,0,z],[u+.6,2.15,z],[u-.6,2.15,z],[.34,.21,.13],woodMat);continue}
   win(u,f*fh+.85,face,false)}});
 if(lod>0)[-1,1].forEach(function(face){for(var f=0;f<fl;f++){win(-lz*.45,f*fh+.85,face,true);win(lz*.45,f*fh+.85,face,true)}
  if(rh>1.7)win(0,y1+.1,face,true)});
 if(chalet&&fl>1&&lod>0)[-1,1].forEach(function(face){
  for(var f=1;f<fl;f++){var y=f*fh+.12,z=face*(lz+1.07);
   if(lod<2){quad([-lx*.96,y,z],[lx*.96,y,z],[lx*.96,y+.95,z],[-lx*.96,y+.95,z],sh(timber,1.05),woodMat);continue}
   box(0,y,face*(lz+.55),lx*.96,.07,.55,sh(timber,1.15),woodMat);
   /* kein dünner Handlauf-Querbalken (wirkte als Linie quer übers Dach) */
   for(var x=-lx*.93;x<=lx*.94;x+=.46)quad([x-.09,y,z],[x+.09,y,z],[x+.09,y+.9,z],[x-.09,y+.9,z],sh(timber,1.05),woodMat)}
  })
}

var BZ_GUARD_LEN=5.1;
var _spr3_bz=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(!isGfxGpxSee(r))return _spr3_bz(A,r,i,so,O,water,hgt);
 if(so.t==='bzhaus'||so.t==='guard'){
  var C=rpos(r,i),R0=rright(r,i),x=so.x,a=Math.atan2(R0[2],-R0[0])+Math.PI/2,p=[C[0]+R0[0]*x-O[0],C[1]+hgt(x,i)-O[1],C[2]+R0[2]*x-O[2]];
  /* guardGpx123 legt die Planke entlang der lokalen z-Achse: ohne die Vierteldrehung der Häuser läuft sie längs zur Fahrbahn */
  if(so.t==='guard'){
   /* auf den Stützpunktabstand strecken, sonst klaffen Lücken zwischen den Planken */
   var n0=A.length,tx=-R0[2],tz=R0[0],tl=Math.hypot(tx,tz)||1;tx/=tl;tz/=tl;
   guardGpx123(A,p,a-Math.PI/2);
   var v,half=0;
   /* nur die Pfosten tragen; die grauen Scree-Sockel entfallen */
   var keep=[],w2;for(w2=n0;w2<A.length;w2+=21)if(A[w2+6]!==MAT_ROCK)for(var k3=0;k3<21;k3++)keep.push(A[w2+k3]);
   A.length=n0;for(w2=0;w2<keep.length;w2++)A.push(keep[w2]);for(v=n0;v<A.length;v+=7)half=Math.max(half,Math.abs((A[v]-p[0])*tx+(A[v+2]-p[2])*tz));
   var f=half?BZ_GUARD_LEN/2/half:1,top=-1e9;
   for(v=n0;v<A.length;v+=7)if(Math.abs((A[v]-p[0])*tx+(A[v+2]-p[2])*tz)>half-.01)top=Math.max(top,A[v+1]);
   for(v=n0;v<A.length;v+=7){var d=((A[v]-p[0])*tx+(A[v+2]-p[2])*tz)*(f-1);A[v]+=tx*d;A[v+2]+=tz*d;
    /* Pfosten knapp über der Planke kappen, sonst wirkt es wie ein Zaun */
    A[v+1]=Math.min(A[v+1],top+.02)}
   if(BZ_GROUND)bodenFolgen(A,n0,BZ_GROUND,'guard',p[1]);
   return}
  var n1=A.length;
  bzHouse(A,p,a+(hash(i*9.7+x)-.5)*.35,so.w,so.fl,i*13+Math.round(x),Math.abs(x)<30?2:Math.abs(x)<65?1:0);
  if(BZ_GROUND)bzSeatHouse(A,n1,BZ_GROUND);return}
 var n2=A.length,res=_spr3_bz(A,r,i,so,O,water,hgt);
 if(BZ_GROUND&&A.length>n2){
  if(so.t==='start'){for(var w=n2;w<A.length;w+=7)if(A[w+1]<C0Y(r,i,O)+.01){var gy=bodenY(BZ_GROUND,A[w],A[w+2]);if(gy!==null)A[w+1]=gy-BODEN_SINK}bodenLog(BZ_GROUND,'start',A,n2)}
  else bodenSetz(A,n2,BZ_GROUND,so.t)}
 return res};
function C0Y(r,i,O){return r.el[i]-O[1]}
/* Haus: Erdgeschoss auf der höchsten Ecke, Sockel reicht an jeder Ecke 10 cm ins Gelände */
function bzSeatHouse(A,n0,B){
 var v,y0=1e9;for(v=n0;v<A.length;v+=7)y0=Math.min(y0,A[v+1]);
 var feet=[],hi=-1e9,lo=1e9;
 for(v=n0;v<A.length;v+=7)if(A[v+1]<y0+1e-3){var g=bodenY(B,A[v],A[v+2]);if(g===null){A.length=n0;return}feet.push(v,g);hi=Math.max(hi,g);lo=Math.min(lo,g)}
 /* Sockel reicht von -0.65 bis +0.15; hoch liegende Ecken verschwinden im Hang */
 var floor=y0+.65,target=Math.min(hi,lo+2.4),dy=target-floor;
 for(v=n0;v<A.length;v+=7)A[v+1]+=dy;
 for(v=0;v<feet.length;v+=2)A[feet[v]+1]=feet[v+1]-BODEN_SINK;
 bodenLog(B,'house',A,n0)}
var BZ_GROUND=null;

/* ---------- Bäume und Büsche: unregelmässige Kronen statt Kegel ---------- */
function bzCrown(A,x,y,z,rx,ry,col,seed,seg,mat){
 var rings=[[-.62,.72],[0,1],[.58,.74]],P=[],k,j;
 for(j=0;j<3;j++){P[j]=[];for(k=0;k<seg;k++){var an=(k+j*.5)/seg*Math.PI*2,q=.78+hash(seed+k*7.1+j*13.3)*.42;
  P[j].push([x+Math.cos(an)*rx*rings[j][1]*q,y+ry*rings[j][0]+(hash(seed+k+j*5)-.5)*ry*.25,z+Math.sin(an)*rx*rings[j][1]*q])}}
 var top=[x,y+ry,z],bot=[x,y-ry,z];
 function f(a,b,c,l){var n=.86+hash(seed+a[0]*3.1+c[2]*1.7)*.28;tri(A,a,b,c,sh(col,l*n),mat)}
 for(k=0;k<seg;k++){var k1=(k+1)%seg,lt=1+Math.cos((k+.5)/seg*Math.PI*2+2.3)*.22;
  f(bot,P[0][k1],P[0][k],.42*lt);f(P[0][k],P[0][k1],P[1][k],.66*lt);f(P[0][k1],P[1][k1],P[1][k],.72*lt);
  f(P[1][k],P[1][k1],P[2][k],.98*lt);f(P[1][k1],P[2][k1],P[2][k],1.06*lt);f(P[2][k],P[2][k1],top,1.3*lt)}}
function bzCone(A,x,y,z,r,h,col,seed,seg){
 for(var k=0;k<seg;k++){
  var a0=k/seg*Math.PI*2+seed,a1=(k+1)/seg*Math.PI*2+seed,q0=.75+hash(seed+k*3.7)*.45,q1=.75+hash(seed+((k+1)%seg)*3.7)*.45;
  var p0=[x+Math.cos(a0)*r*q0,y+(hash(seed+k)-.5)*h*.2,z+Math.sin(a0)*r*q0],p1=[x+Math.cos(a1)*r*q1,y+(hash(seed+(k+1)%seg)-.5)*h*.2,z+Math.sin(a1)*r*q1];
  var l=1+Math.cos((a0+a1)/2+2.3)*.28;
  tri(A,p0,p1,[x,y+h,z],sh(col,l*(.9+hash(seed+k*1.9)*.2)),BZ_FLAT);tri(A,p0,p1,[x,y+h*.18,z],sh(col,.45),BZ_FLAT)}}
var BZ_PINE=[[.09,.22,.12],[.11,.26,.13],[.14,.28,.13],[.08,.19,.11]],BZ_LEAF=[[.21,.37,.12],[.27,.43,.14],[.17,.32,.11],[.33,.45,.15]];
function bzTree(A,x,y,z,sc,seed,broad,near){
 var h=hash(seed*1.7+2),col=bzCol((broad?BZ_LEAF:BZ_PINE)[Math.floor(h*4)]),seg=near?8:5;
 if(broad){
  boxY(A,[x,y+1.2*sc,z],.14*sc,1.2*sc,.14*sc,h*3,[.34,.24,.16],MAT_WOOD);
  bzCrown(A,x,y+3.3*sc,z,2.0*sc,1.9*sc,col,seed,seg,BZ_FLAT);
  if(near){bzCrown(A,x+1.1*sc,y+2.8*sc,z+.5*sc,1.2*sc,1.2*sc,sh(col,1.1),seed+31,7,BZ_FLAT);bzCrown(A,x-.9*sc,y+3.9*sc,z-.6*sc,1.15*sc,1.15*sc,sh(col,.9),seed+57,7,BZ_FLAT)}
 }else if(near&&typeof pineGpx123==='function'&&typeof GFXGPX_PINE_POS!=='undefined'){
  /* nahe Nadelbäume: Quaternius wie Gotthard – nur Fallback ohne Geo (Geo stubbt Chunks) */
  var n0=A.length;pineGpx123(A,[x,y,z],sc*(.85+.25*h),h);
  /* der Shader färbt Code 0.99 grau ein; Nadelgrün bleibt als reine Vertexfarbe erhalten */
  for(var v=n0;v<A.length;v+=7)if(A[v+6]>.95){A[v+3]=col[0]*(.7+A[v+4]*1.4);A[v+4]=col[1]*(.7+A[v+4]*1.4);A[v+5]=col[2]*1.2;A[v+6]=BZ_FLAT}
 }else{
  boxY(A,[x,y+.8*sc,z],.16*sc,.8*sc,.16*sc,h*3,[.30,.22,.15],MAT_WOOD);
  var tiers=near?[[0,1,2.0,2.9],[1,.82,1.65,2.6],[2,.62,1.3,2.3],[3,.42,.95,2.1]]:[[0,1,1.85,3.6],[1,.6,1.25,3.6]];
  tiers.forEach(function(t){bzCone(A,x,y+(near?1.0+t[0]*1.25:.6+t[0]*2.3)*sc,z,t[2]*sc,t[3]*sc,sh(col,1+t[0]*.08),seed+t[0]*11,near?9:5)})}}
function bzBush(A,x,y,z,sc,seed){
 if(typeof bushGpx123==='function'){bushGpx123(A,[x,y,z],sc,hash(seed));return}
 bzCrown(A,x,y+.45*sc,z,.95*sc,.65*sc,sh(bzCol(BZ_LEAF[Math.floor(hash(seed)*4)]),2.8),seed,7,MAT_LEAF)}

/* Vegetation eines Abschnitts: Wald aus swissTLM3D, Obstbäume, Ufergebüsch, Büschel am Bankett */
function bzPlants(A,r,i,O,det,houses,props){
 var low=r.el[i]<900;
 function put(kind,off,sc,seed,extra){
  if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,7))return;
  var s=off<0?-1:1,a=Math.abs(off),w=bzWaterAt(i,s);if(w&&a>w.a-1.2&&(w.t!==3||a<w.b+1.2))return;
  var C=rpos(r,i),R0=rright(r,i),jit=(hash(seed*5.1)-.5)*4.5,fx=R0[2],fz=-R0[0];
  var wx=C[0]+R0[0]*off+fx*jit,wz=C[2]+R0[2]*off+fz*jit;
  for(var k=0;k<houses.length;k++)if(Math.hypot(wx-houses[k][0],wz-houses[k][1])<houses[k][2])return;
  var x=wx-O[0],z=wz-O[2],y=bodenY(BZ_GROUND,x,z),n0=A.length;
  /* nur wo tatsächlich Gelände gezeichnet ist */
  if(y===null)return;
  if(w&&y+O[1]<r.el[i]+bzLevel(r,i,s,w)+.1)return;
  if(kind==='tree')bzTree(A,x,y,z,sc,seed,extra,a<34&&det);
  else if(kind==='bush')bzBush(A,x,y,z,sc,seed);
  else{grassTuftGpx123(A,[x,y,z],sc*1.6);for(var g=n0;g<A.length;g+=7){A[g+3]*=.42;A[g+4]*=.55;A[g+5]*=.35;A[g+6]=BZ_FLAT}}
  bodenSetz(A,n0,BZ_GROUND,kind)}
 /* Gartenbäume und Hecken neben den Häusern */
 props.forEach(function(q){if(q.t!=='bzhaus')return;var h=hash(i*4.1+q.x),sd=q.x<0?-1:1;
  if(h<.4)put('tree',q.x+sd*(q.w*.5+3.5),.45+h*.5,i*5+q.x,true);
  if(h>.5)put('bush',sd*Math.max(6.5,Math.abs(q.x)-q.w*.5-1.5),.55+h*.4,i*9+q.x)});
 [-1,1].forEach(function(sd){
  for(var k=0;k<4;k++){
   var seed=i*13.7+sd*3.1+k*7.9,h=hash(seed),off=sd*([8.5,17,36,75][k]+h*[8,19,40,90][k]);
   if(!det&&k>1)continue;if(k===3&&i%2)continue;
   if(!bzForest(i,off))continue;
   put('tree',off,.95+hash(i*3.3+k+sd)*.85,seed,low&&hash(i*5.3+k*2.1+sd)<.55)}
  var q=hash(i*2.9+sd*11);
  if(i%9===0&&q<.3&&!bzForest(i,sd*20))put('tree',sd*(12+hash(i*4.4+sd)*30),.6+q,i*3+sd,true);
  var w=bzWaterAt(i,sd);
  if(w&&w.a<40&&i%2===0&&q<.55)put(q<.1?'tree':'bush',sd*(w.a-2.4-q*2),q<.1?.8+q*3:.7+q*1.5,i*7+sd,true);
  /* Schilf/Gras am Uferrand */
  if(w&&w.a<55&&det&&i%2===0){var wa=w.a-1.1-hash(i*4.2+sd)*1.4;if(wa>5.5)put('grass',sd*wa,.7+hash(i*9.1+sd)*.55,i*17+sd)}
  if(q>.72&&i%3===0)put('bush',sd*(7+hash(i*6.6+sd)*5),.5+hash(i*1.9)*.6,i*11+sd);
  if(det&&hash(i*18.3+sd)<.7)put('grass',sd*(4.9+hash(i*1.5)*3),.55+hash(i*8.1+sd)*.5,i)})}

function bzGround(r,i,o,y,slope){
 var a=Math.abs(o),n=fbm2(i*.11+o*.013,o*.09),n2=fbm2(i*.031+7,o*.021+3);
 var s=o<0?-1:1,w=bzWaterAt(i,s);
 /* Kies-/Geröllstreifen am Ufer (sichtbarer Übergang Strasse→See) */
 if(w&&Math.abs(a-w.a)<2.8&&y<bzLevel(r,i,s,w)+2.2)return{c:cmix([.62,.60,.55],[.48,.46,.42],n),m:MAT_ROCK};
 if(w&&(Math.abs(a-w.a)<5.0||(w.t===3&&Math.abs(a-w.b)<3.5))&&y<bzLevel(r,i,s,w)+1.6)return{c:bzCol(cmix([.58,.57,.52],[.42,.41,.37],n)),m:MAT_ROCK};
 if(w&&a>w.a&&(w.t!==3||a<w.b))return{c:bzCol([.16,.26,.24]),m:BZ_FLAT};
 /* steile Hänge sind hier meist bewaldet; blanker Fels nur ohne Wald */
 if(a>12&&bzForest(i,o))return{c:bzCol(cmix([.11,.19,.08],[.18,.25,.10],n)),m:BZ_FLAT};
 if(slope>1.05){if(n2>.55)return{c:[.32,.46,.20],m:MAT_GRASS};return{c:cmix([.60,.58,.53],[.42,.41,.37],n),m:MAT_ROCK}}
 /* Wiesenparzellen: der Gras-Shader aus 32 übernimmt vor allem die Helligkeit */
 var col=cmix([.34,.53,.17],[.47,.60,.24],clamp((n2-.35)*2.2,0,1));col=sh(col,(.9+n*.2)*(a<6.5?1:.55+hash(Math.floor((i+o*.4)/17)*7.3+Math.floor(o/22)*13.1)*1.25));if(a<6.5)col=cmix(col,[.52,.52,.34],.35);
 return{c:col,m:MAT_GRASS}}

var _buildChunk_bz=buildChunk;
buildChunk=function(r,c){
 if(!isGfxGpxSee(r))return _buildChunk_bz(r,c);
 var A=[],W=[],Rd=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,det=G.spr!==false;
 var rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=bzCol(c3(th.lane));
 gfxGpxLoadTex();
 function hgt(o,i){return bzHgt(r,i,o)}
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+bzHgt(r,i,o)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 /* Querprofil fester Länge je Seite; zwei bzw. vier Punkte folgen der Uferlinie */
 var rows={};
 function row(i,s){var key=i*2+(s>0?1:0);if(rows[key])return rows[key];
  var w=bzWaterAt(i,s),a=w?Math.max(5.6,w.a-1.2):20,list=[4.0,5,6,8,10,13,16,20,24,30,36,45,55,68,80,100,120,150,180,220,260,340,400];
  list.push(a,w?a+2.8:30,w&&w.t===3?Math.max(a+3,w.b-1.5):90,w&&w.t===3?w.b+1.5:140);
  list.sort(function(x,y){return x-y});return rows[key]=list}
 function XL(i,o,dy){var C=rpos(r,i),R0=rright(r,i);return [C[0]+R0[0]*o-O[0],C[1]+dy-O[1],C[2]+R0[2]*o-O[2]]}
 var GR=bodenRaster(O);
 /* Nachbarabschnitte mit einbeziehen, damit auch Objekte an der Abschnittsgrenze Gelände finden */
 function land(i,j,s,out){var L0=row(i,s),L1=row(j,s),far=4.0;
  for(var k=0;k<L0.length-1;k++){
   var p0=XP(i,s*L0[k],0),p1=XP(i,s*L0[k+1],0),p2=XP(j,s*L1[k+1],0),p3=XP(j,s*L1[k],0),m=s*(L0[k]+L0[k+1])/2;
   if(k>0&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))break;
   bodenQuad(GR,p0,p1,p2,p3);far=L0[k+1];
   if(!out)continue;
   var dist=Math.max(.5,Math.hypot(p1[0]-p0[0],p1[2]-p0[2])),slope=Math.abs(p1[1]-p0[1])/dist;
   var g=bzGround(r,i,m,(p0[1]+p1[1])/2+O[1]-r.el[i],dist>2?slope:0);
   var from=A.length;qdL(A,p0,p1,p2,p3,g.c,null);bzSetMat(A,from,g.m)}
  return far}
 for(var nb=Math.max(0,i0-3);nb<Math.min(r.n-1,i1+3);nb++)if(nb<i0||nb>=i1){land(nb,nb+1,-1,false);land(nb,nb+1,1,false);bodenQuad(GR,XP(nb,-4.05,.004),XP(nb,4.05,.004),XP(nb+1,4.05,.004),XP(nb+1,-4.05,.004))}
 var cuts={};
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n)break;var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.06-.03;
  bodenQuad(GR,XP(i,-4.05,.004),XP(i,4.05,.004),XP(j,4.05,.004),XP(j,-4.05,.004));
  /* Asphalt ~7 m (kantonal), stärkere Körnung für sichtbare Asphalttextur; Markierungen hell */
  /* Leichte Dachquerneigung: Rand ~2 cm tiefer als Mitte */
  qd(Rd,XP(i,-3.5,.004),XP(i,3.5,.004),XP(j,3.5,.004),XP(j,-3.5,.004),sh(rd[alt],1+grain),MAT_ROAD);
  var edgeLn=bzCol([.96,.96,.94]),grav=cmix(rb[alt],[.50,.46,.40],.55),gras=cmix([.36,.42,.24],rb[alt],.25);
  [[-4.15,-3.85,gras,.002,MAT_GRASS],[-3.85,-3.5,grav,.003,MAT_GRAVEL],[3.5,3.85,grav,.003,MAT_GRAVEL],[3.85,4.15,gras,.002,MAT_GRASS],
   [-3.25,-3.05,edgeLn,.024,BZ_FLAT],[3.05,3.25,edgeLn,.024,BZ_FLAT]].concat(i%3===0?[[-.10,.10,edgeLn,.024,BZ_FLAT]]:[]).forEach(function(q){
   qd(A,XP(i,q[0],q[3]),XP(i,q[1],q[3]),XP(j,q[1],q[3]),XP(j,q[0],q[3]),q[2],q[4])});
  var cut=[0,0];
  [-1,1].forEach(function(s,si){
   var far=land(i,j,s,true);
   cut[si]=Math.min(far,Math.abs(terrClamp1651(r,i,s*far)));
   /* Keine vertikale Schürze: dunkle 70-m-Wand wirkte als harte Kante rechts im Bild */
   var w0=bzWaterAt(i,s),w1=bzWaterAt(j,s);
   if(w0||w1){var u=w0||w1,v1=w1||w0,y0=bzLevel(r,i,s,u),y1=bzLevel(r,j,s,v1);
    /* flacher Kiesstrand vor dem Wasser (1.2–2.4 m), dann Wasserfläche */
    var sh0=Math.max(4.6,u.a-2.4),sh1=Math.max(4.6,v1.a-2.4),a0=Math.max(5.2,u.a-.4),a1=Math.max(5.2,v1.a-.4);
    var b0=u.t===3?u.b+1:400,b1=v1.t===3?v1.b+1:400;
    b0=Math.abs(terrClamp1651(r,i,s*b0));b1=Math.abs(terrClamp1651(r,j,s*b1));
    if(a0>sh0&&a1>sh1){var s0a=XL(i,s*sh0,y0+.04),s0b=XL(i,s*a0,y0+.02),s1b=XL(j,s*a1,y1+.02),s1a=XL(j,s*sh1,y1+.04);
     if(!triCoversRoad1651(r,s0a,s0b,s1b,O[0],O[1],O[2]))bodenQuad(GR,s0a,s0b,s1b,s1a),qd(A,s0a,s0b,s1b,s1a,cmix([.58,.56,.50],[.45,.43,.38],hash(i*1.7+s)),MAT_ROCK)}
    if(b0>a0&&b1>a1){var w0a=XL(i,s*a0,y0),w0b=XL(i,s*b0,y0),w1b=XL(j,s*b1,y1),w1a=XL(j,s*a1,y1);
     if(!triCoversRoad1651(r,w0a,w0b,w1b,O[0],O[1],O[2]))qd(W,w0a,w0b,w1b,w1a,[0,0,0],1)}}
  });
  cuts[i]=cut}
 BZ_GROUND=GR;
 for(i=i0;i<i1&&i<r.n-1;i++){var cut=cuts[i];
  var P=bzProps(r),sp=(r.sp[i]||[]).filter(function(q){return q.t==='km'||q.t==='start'}).concat(P[i]);
  for(var q=0;q<sp.length;q++){var so=sp[q],x=so.x;if(x==null){spr3(A,r,i,so,O,false,hgt);continue}
   if(so.t==='bzhaus'){if(Math.abs(x)>cut[x<0?0:1]+4||houseOnOtherRoad1651(r,i,x,10))continue}
   spr3(A,r,i,so,O,false,hgt)}
  var houses=[];
  for(var k2=Math.max(0,i-6);k2<=Math.min(r.n-1,i+6);k2++)P[k2].forEach(function(h){if(h.t!=='bzhaus')return;var C=rpos(r,k2),R0=rright(r,k2);houses.push([C[0]+R0[0]*h.x,C[2]+R0[2]*h.x,h.w*.7+1.8])});
  bzPlants(A,r,i,O,det,houses,P[i])
 }
 BZ_GROUND=null;
 var buf=mkBuf(A);buf.gfxTex=1;if(Rd.length){buf.bzRoad=mkBuf(Rd);buf.bzRoad.gfxTex=1}if(W.length)buf.bzWater=mkBuf(W);
 return {o:O,buf:buf,used:performance.now()}};

/* Keine Kegelbaum- und Zaun-Instanzen: die Vegetation liegt in den Abschnitten */
var _buildInst11_bz=buildInst11;
buildInst11=function(r){
 _buildInst11_bz(r);
 var see=isGfxGpxSee(r);
 if(!G.i11||!G.i11.bk||!(see||(r.gpx&&!r.builtin)))return;
 /* importierte GPX-Strecken: nur die Zäune weg */
 G.i11.bk.forEach(function(b){if(!b)return;Object.keys(b).forEach(function(k){if((see||k==='fence')&&b[k])b[k].length=0})});
 G.i11.visKey=null;
 if(G.i11.mesh)Object.keys(G.i11.mesh).forEach(function(k){if(see||k==='fence')G.i11.mesh[k].cnt=0})};

/* ---------- Fernrelief (echtes Geländemodell) und Wasser: eigener Shader mit Luftperspektive ---------- */
var BZ_VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uCam;varying vec3 vC;varying float vA;varying vec3 vW;varying vec3 vR;varying float vD;'
+'void main(){vec3 w=(uM*vec4(aP,1.0)).xyz;float d=length(w);vD=d;vR=w;vW=w+uCam;vC=aC.rgb;vA=aC.a;'
/* radiale Stauchung: gleiches Bild, aber alles innerhalb der Kamera-Reichweite (3200 m) */
+'if(d>1200.0)w*=(1200.0+1800.0*(1.0-exp(-(d-1200.0)/5000.0)))/d;gl_Position=uVP*vec4(w,1.0);}';
var BZ_FS='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
+'varying vec3 vC;varying float vA;varying vec3 vW;varying vec3 vR;varying float vD;uniform vec3 uHzC;uniform vec3 uSkyC;uniform float uHaze;uniform float uDark;uniform float uT;'
+'float h(vec2 p){return fract(sin(dot(mod(p,289.0),vec2(127.1,311.7)))*43758.5453);}'
+'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}'
+'void main(){vec3 c;if(vA>0.5){'
+' float near=1.0-smoothstep(60.0,600.0,vD);vec2 p=vW.xz;'
+' float ax=n(p*0.35+vec2(uT*0.35,uT*0.2))-n(p*0.83-vec2(uT*0.25,-uT*0.4));float az=n(p*0.41+vec2(17.0,-uT*0.3))-n(p*0.97+vec2(uT*0.3,5.0));'
+' vec3 N=normalize(vec3(ax*0.22*near,1.0,az*0.22*near));vec3 V=normalize(-vR);'
+' float fr=0.04+0.96*pow(1.0-max(dot(N,V),0.0),4.0);'
/* Brienzersee: türkis vom Gletschermehl */
+' vec3 deep=vec3(0.02,0.33,0.42);float band=n(p*0.0016)*0.6+n(p*0.009)*0.4;deep=mix(deep,vec3(0.10,0.46,0.52),band*0.6);'
+' c=mix(deep,uSkyC,clamp(fr*0.85+0.08,0.0,0.8))*uDark;'
+' vec3 L=normalize(vec3(-0.45,0.8,0.4));c+=vec3(1.0,0.96,0.86)*pow(max(dot(reflect(-L,N),V),0.0),180.0)*0.8*uDark;}'
+'else{float t=n(vW.xz*0.021)*0.5+n(vW.xz*0.083)*0.33+n(vW.xz*0.31)*0.17;c=vC*(0.82+0.36*t)*uDark;'
/* Fernwald bekommt Kronenstruktur, Wiesen leichte Parzellen */
+' float wald=1.0-smoothstep(0.24,0.38,vC.g);float crown=n(vW.xz*0.055+vW.y*0.06)*0.65+n(vW.xz*0.17+vW.y*0.1)*0.35;'
+' c*=mix(0.9+0.2*h(floor((vW.xz+n(vW.xz*0.006)*120.0)/130.0)),0.4+1.2*crown,wald);}'
+' float f=1.0-exp(-max(vD-150.0,0.0)/uHaze);f*=1.0-0.35*smoothstep(900.0,2400.0,vW.y);c=mix(c,uHzC,f*0.92);'
+' gl_FragColor=vec4(c,1.0);}';
function bzMaterial(){if(!T3.mats.bz){var I=m4(),z=[0,0,0];T3.mats.bz=t3Mat(BZ_VS,BZ_FS,t3Uni([['uM',I],['uVP',I],['uCam',z],['uHzC',z],['uSkyC',z],['uHaze',9000],['uDark',1],['uT',0]]))}return T3.mats.bz}
function bzPush(geo,M){
 var u=t3U(),hz=G.hzC||[.75,.84,.92];u.uM=M;u.uHzC=hz;u.uSkyC=cmix(hz,[.36,.58,.86],ENV.wx==='klar'?.55:.15);
 u.uHaze={klar:11000,wolkig:7000,regen:1800,nebel:250}[ENV.wx]||11000;u.uDark=({morgen:.9,tag:1,abend:.72,nacht:.22}[ENV.tod]||1)*({wolkig:.9,regen:.78}[ENV.wx]||1);
 u.uT=(performance.now()%600000)/1000;t3Push(geo,bzMaterial(),u)}

/* Weiter Blick über den See: Dunst-Distanz und Dunstfarbe für den Textur-Shader aus 32 auf den Himmel abstimmen */
var _drawBuf_bz=drawBuf;
drawBuf=function(o,M,tint){
 if(o&&o.gfxTex&&T3.U&&ENV.wx==='klar'&&typeof R!=='undefined'&&R&&isGfxGpxSee(R.route)){
  var U=T3.U,fr=U.uFogR,fog=U.uFog,dk=U.uDark,hz=G.hzC||[.75,.84,.92];
  U.uFogR=[350,11000];U.uDark=dk*BZ_EXPOSURE;
  /* Umkehrung von Tonkurve und Dunstmischung, damit ferner Dunst genau die Horizontfarbe trifft */
  U.uFog=hz.map(function(v,k){v=Math.min(v,.9);return (.78*v/(1-v)-.42*[.82,.87,.92][k])/.58});
  _drawBuf_bz(o,M,tint);U.uFogR=fr;U.uFog=fog;U.uDark=dk}
 else _drawBuf_bz(o,M,tint);
 if(o&&o.bzRoad&&T3.U){var lit=T3.U.uDark;T3.U.uDark=lit*(o.gfxTex&&ENV.wx==='klar'?BZ_EXPOSURE:1)*BZ_ROAD_LIGHT;_drawBuf_bz(o.bzRoad,M,tint);T3.U.uDark=lit}
 if(o&&o.bzWater)bzPush(o.bzWater.geo,M)};
var BZ_EXPOSURE=1.75;
var _t3Free_bz=t3Free;
t3Free=function(o){_t3Free_bz(o);if(o&&o.bzWater)_t3Free_bz(o.bzWater);if(o&&o.bzRoad)_t3Free_bz(o.bzRoad)};

function bzFarMesh(r){
 var D=bzData(),nx=D.nx,ny=D.ny,C=D.c,x0=D.x0,y0=D.y0,n=nx*ny,H=new Float32Array(n),near=new Float32Array(n).fill(1e9),ne=new Float32Array(n),k,i;
 for(k=0;k<n;k++)H[k]=500+D.gh[k]*12;
 for(i=0;i<r.n;i+=3){var gx=Math.round((r.mx[i]-x0)/C),gy=Math.round((r.my[i]-y0)/C);
  for(var a=-2;a<=2;a++)for(var b=-2;b<=2;b++){var X=gx+a,Y=gy+b;if(X<0||Y<0||X>=nx||Y>=ny)continue;var d=Math.hypot(x0+X*C-r.mx[i],y0+Y*C-r.my[i]),q=Y*nx+X;if(d<near[q]){near[q]=d;ne[q]=r.el[i]}}}
 /* Unter den feinen Streckenstreifen absenken, damit nichts durch die Fahrbahn ragt */
 for(k=0;k<n;k++)if(near[k]<430){var f=clamp((430-near[k])/150,0,1);H[k]=Math.min(H[k],H[k]*(1-f)+(Math.min(H[k],ne[k])-35)*f)}
 var col=new Float32Array(n*3),sun=SUN10;
 for(var Y2=0;Y2<ny;Y2++)for(var X2=0;X2<nx;X2++){var q2=Y2*nx+X2,h=500+D.gh[q2]*12;
  var hx0=D.gh[Y2*nx+Math.max(0,X2-1)],hx1=D.gh[Y2*nx+Math.min(nx-1,X2+1)],hy0=D.gh[Math.max(0,Y2-1)*nx+X2],hy1=D.gh[Math.min(ny-1,Y2+1)*nx+X2];
  var dx=(hx1-hx0)*12/(2*C),dy=(hy1-hy0)*12/(2*C),slope=Math.hypot(dx,dy),nl=Math.hypot(dx,dy,1),lit=.52+.66*Math.max(0,(-dx*sun[0]+sun[1]+dy*sun[2])/nl);
  var p=fbm2(X2*.37,Y2*.37),forest=(D.gf[q2>>3]>>(q2&7))&1,c;
  if(forest)c=cmix([.11,.23,.12],[.19,.30,.13],p);
  else if(slope>.95&&h>900)c=cmix([.50,.48,.45],[.36,.35,.33],p);
  else if(h>2000)c=cmix([.42,.45,.27],[.52,.50,.44],clamp((h-2000)/450+p-.5,0,1));
  else c=cmix([.34,.48,.19],[.48,.57,.25],p);
  if(h>2450&&slope<1.15&&p>.52)c=cmix(c,[.93,.95,.97],clamp((h-2450)/250,0,.85));
  col[q2*3]=c[0]*lit;col[q2*3+1]=c[1]*lit;col[q2*3+2]=c[2]*lit}
 var A=[],ox=r.mx[0],oz=-r.my[0];
 function V(X,Y){var q=Y*nx+X;A.push(x0+X*C-ox,H[q],-(y0+Y*C)-oz,col[q*3],col[q*3+1],col[q*3+2],0)}
 for(var yy=0;yy<ny-1;yy++)for(var xx=0;xx<nx-1;xx++){V(xx,yy);V(xx+1,yy);V(xx+1,yy+1);V(xx,yy);V(xx+1,yy+1);V(xx,yy+1)}
 var TH=window.THREE;
 D.lakes.forEach(function(L){var pts=L.p.map(function(p){return new TH.Vector2(p[0],p[1])}),lv=BZ_LAKE[L.t]-.25;
  TH.ShapeUtils.triangulateShape(pts,[]).forEach(function(t){t.forEach(function(v){A.push(L.p[v][0]-ox,lv,-L.p[v][1]-oz,0,0,0,1)})})});
 D.riv.forEach(function(L){for(var k=1;k<L.p.length;k++){var a=L.p[k-1],b=L.p[k],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1,nxr=-dy/l*L.hw,nyr=dx/l*L.hw;
  var mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2,gx=Math.round((mx-x0)/C),gy=Math.round((my-y0)/C);if(gx<0||gy<0||gx>=nx||gy>=ny)continue;
  var q=gy*nx+gx;if(near[q]<430)continue;var yv=500+D.gh[q]*12+1;
  [[a,1],[b,1],[b,-1],[a,1],[b,-1],[a,-1]].forEach(function(v){A.push(v[0][0]+nxr*v[1]-ox,yv,-(v[0][1]+nyr*v[1])-oz,0,0,0,1)})}});
 var m=mkBuf(A);m.org=[ox,0,oz];return m}

var _drawRing_bz=drawRing1626;
drawRing1626=function(o,M){
 if(!(typeof R!=='undefined'&&R&&R.route&&isGfxGpxSee(R.route)))return _drawRing_bz(o,M);
 if(!G.bzFar||G.bzFar.rid!==R.route.id){if(G.bzFar)t3Free(G.bzFar.m);G.bzFar={rid:R.route.id,m:bzFarMesh(R.route)}}
 var m=G.bzFar.m,cam=T3.U.uCam;
 bzPush(m.geo,mT(m.org[0]-cam[0],-cam[1],m.org[2]-cam[2]))};
var _t3Reset_bz=t3Reset;
t3Reset=function(){_t3Reset_bz();G.bzFar=null};

var _addTrack_bz=addTrack;
addTrack=function(def){var r=_addTrack_bz(def);if(r&&isGfxGpxSee(r))bzDecorate(r);return r};
if(ROUTES.ch_brienzersee)bzDecorate(ROUTES.ch_brienzersee);
