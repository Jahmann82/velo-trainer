/* ========== v0.16.140: Modelle exakt aufs Gelände setzen ==========
   Die tatsächlichen Gelände-Dreiecke werden in ein Raster eingetragen. Jedes Modell bekommt die Höhe
   der Oberfläche an seinem Standort; sein tiefster Punkt (BBox-Min) liegt BODEN_SINK m darunter. */
var BODEN_SINK=.10;
/* Nur für Tests: Liste statt null zeichnet jedes gesetzte Modell auf */
var BODEN_LOG=null;
function bodenRaster(O){return {O:O||[0,0,0],T:[],cell:8,m:{},extra:null}}
function bodenTri(B,a,b,c){
 var k=B.T.length;B.T.push(a[0],a[1],a[2],b[0],b[1],b[2],c[0],c[1],c[2]);
 var cs=B.cell,x0=Math.floor(Math.min(a[0],b[0],c[0])/cs),x1=Math.floor(Math.max(a[0],b[0],c[0])/cs),z0=Math.floor(Math.min(a[2],b[2],c[2])/cs),z1=Math.floor(Math.max(a[2],b[2],c[2])/cs);
 for(var x=x0;x<=x1;x++)for(var z=z0;z<=z1;z++){var key=x*65536+z;(B.m[key]||(B.m[key]=[])).push(k)}}
function bodenQuad(B,a,b,c,d){bodenTri(B,a,b,c);bodenTri(B,a,c,d)}
function bodenAdd(B,A,from,to){for(var v=from;v+20<to;v+=21)bodenTri(B,[A[v],A[v+1],A[v+2]],[A[v+7],A[v+8],A[v+9]],[A[v+14],A[v+15],A[v+16]])}
/* Höhe der obersten Geländefläche an (x,z); null, wenn dort kein Gelände liegt */
function bodenY(B,x,z){
 var T=B.T,arr=B.m[Math.floor(x/B.cell)*65536+Math.floor(z/B.cell)],best=null;
 if(arr)for(var q=0;q<arr.length;q++){var k=arr[q],ax=T[k],az=T[k+2],x1=T[k+3]-ax,z1=T[k+5]-az,x2=T[k+6]-ax,z2=T[k+8]-az;
  var den=x1*z2-x2*z1;if(den>-1e-9&&den<1e-9)continue;
  var px=x-ax,pz=z-az,u=(px*z2-x2*pz)/den,v=(x1*pz-px*z1)/den;
  if(u<-1e-6||v<-1e-6||u+v>1.000001)continue;
  var y=T[k+1]+u*(T[k+4]-T[k+1])+v*(T[k+7]-T[k+1]);if(best===null||y>best)best=y}
 if(B.extra){var e=B.extra(x,z);if(e!==null&&(best===null||e>best))best=e}
 return best}
function bodenLog(B,kind,A,n0){
 if(!BODEN_LOG||n0>=A.length)return;
 var m=n0;for(var v=n0;v<A.length;v+=7)if(A[v+1]<A[m+1])m=v;
 var f=[A[m],A[m+1],A[m+2]];
 BODEN_LOG.push({k:kind,x:f[0],y:f[1],z:f[2],B:B})}
/* Setzt das Modell (A[n0..]) mit seinem BBox-Min auf das Gelände. false = kein Gelände, Modell entfernt.
   mode 'stab': tiefster Punkt auf die Geländehöhe darunter; am Hang werden die unteren Punkte nachgezogen.
   mode 'haus': Modell liegt auf der höchsten Ecke, die untersten Punkte reichen bis ins Gelände. */
function bodenSetz(A,n0,B,kind,mode){
 if(n0>=A.length)return false;
 var v,lo=n0,hiY=-1e9;
 for(v=n0;v<A.length;v+=7){if(A[v+1]<A[lo+1])lo=v;if(A[v+1]>hiY)hiY=A[v+1]}
 var y0=A[lo+1],band=Math.min(.06*(hiY-y0),.12)+1e-4,feet=[],cache={},loG=1e9,hiG=-1e9;
 for(v=n0;v<A.length;v+=7)if(A[v+1]<=y0+band){var key=A[v]+','+A[v+2],g=cache[key];
  if(g===undefined)g=cache[key]=bodenY(B,A[v],A[v+2]);
  if(g===null)continue;feet.push(v,g);if(g<loG)loG=g;if(g>hiG)hiG=g}
 var gl=bodenY(B,A[lo],A[lo+2]);
 if(gl===null||!feet.length){A.length=n0;return false}
 var base=mode==='haus'?hiG:loG,dy=base-BODEN_SINK-y0;
 for(v=n0;v<A.length;v+=7)A[v+1]+=dy;
 /* Füsse ans Gelände anpassen: jeder tiefste Punkt 10 cm im Boden an seiner Stelle */
 for(v=0;v<feet.length;v+=2)A[feet[v]+1]=feet[v+1]-BODEN_SINK;
 bodenLog(B,kind,A,n0);return true}
/* Für Einzelstücke: jeden Vertex um die Geländehöhe unter ihm anheben (Leitplanken folgen Steigung) */
function bodenFolgen(A,n0,B,kind,pivotY){
 if(n0>=A.length)return false;var v,cache={};
 for(v=n0;v<A.length;v+=7){var key=Math.round(A[v]*20)+','+Math.round(A[v+2]*20),g=cache[key];
  if(g===undefined)g=cache[key]=bodenY(B,A[v],A[v+2]);
  if(g===null){A.length=n0;return false}
  A[v+1]+=g-pivotY}
 return bodenSetz(A,n0,B,kind)}
