/* ========== v0.17.19: realistische Fahrbahnbeläge und Markierungen ==========
   Gotthard: OSM surface=sett/cobblestone → Granit-Pflaster (Tremola), sonst Asphalt.
   Rüetschberg/schmale Wege: Markierung nach OSM highway/lanes/Breite (keine Mittellinie
   unter ~5 m oder auf unclassified/track). Breite aus OSM width/lanes im Korridor. */
var ROAD_SURF_ASP=0,ROAD_SURF_SETT=1,ROAD_SURF_CONC=2;
var ROAD_MARK_NONE=0,ROAD_MARK_EDGE=1,ROAD_MARK_CENTRE=2;
if(typeof MAT_COBBLE==='undefined')var MAT_COBBLE=.15;
function roadU8(b64){var bin=atob(b64),o=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)o[i]=bin.charCodeAt(i);return o}
/* Markierungswahl: volle Breite ≲5 m oder highway unclassified/residential/service/track → keine Mittellinie. */
function roadMarkDecide(half,hw){
 var full=(half||3.15)*2,cls=hw|0;
 if(cls>=4)return half>=1.7?ROAD_MARK_EDGE:ROAD_MARK_NONE;
 if(full<5)return half>=1.7?ROAD_MARK_EDGE:ROAD_MARK_NONE;
 return ROAD_MARK_CENTRE}
function roadSurfAt(r,i){if(!r||!r.roadSurf)return ROAD_SURF_ASP;i=Math.max(0,Math.min(r.n-1,i|0));return r.roadSurf[i]|0}
function roadMarkAt(r,i){
 i=Math.max(0,Math.min((r&&r.n||1)-1,i|0));
 if(r&&r.roadMark)return r.roadMark[i]|0;
 var h=r&&r.roadHalf?r.roadHalf[i]:3.15,hw=r&&r.roadHw?r.roadHw[i]:0;
 return roadMarkDecide(h,hw)}
function roadMatAt(r,i){return roadSurfAt(r,i)===ROAD_SURF_SETT?MAT_COBBLE:MAT_ROAD}
function roadWearAt(r,i){if(!r||!r.roadWear)return 0;i=Math.max(0,Math.min(r.n-1,i|0));return r.roadWear[i]|0}
function roadTintAt(r,i,rd){
 var c=rd?rd.slice():[.38,.39,.4];
 if(roadSurfAt(r,i)===ROAD_SURF_SETT)return[.55,.52,.48];
 if(roadSurfAt(r,i)===ROAD_SURF_CONC)return[.50,.50,.49];
 if(roadWearAt(r,i)){var h=hash(i*9.17+3.1),p=hash(i*4.3);return sh(c,.88+.18*h-(p>.72?.08:0))}
 return c}
function roadSmoothHalf(arr,lim){
 lim=lim||.05;var n=arr.length,pass,i,prev;
 for(pass=0;pass<4;pass++){
  for(i=1;i<n;i++){prev=arr[i-1];if(arr[i]>prev+lim)arr[i]=prev+lim;if(arr[i]<prev-lim)arr[i]=prev-lim}
  for(i=n-2;i>=0;i--){prev=arr[i+1];if(arr[i]>prev+lim)arr[i]=prev+lim;if(arr[i]<prev-lim)arr[i]=prev-lim}}
 return arr}
/* Belag nach Distanz entlang der GPX (GT_ROAD.seg), nicht nach Laufzeit-Index.
   Der 2-km-Auslauf nach dem Ziel (trackRoute RUN) bleibt Asphalt. */
function gtApplyRoad(r){
 if(!r||!isGfxGpxGotthard(r)||typeof GT_ROAD==='undefined'||!GT_ROAD||r._gtRoad)return;r._gtRoad=1;
 var surf=roadU8(GT_ROAD.surf),rw=roadU8(GT_ROAD.rw),mk=roadU8(GT_ROAD.mk),n=r.n,N=GT_ROAD.n|surf.length;
 var seg=GT_ROAD.seg||(typeof SEG!=='undefined'?SEG:5),step=typeof SEG!=='undefined'?SEG:5;
 var gpxEnd=r.real!=null?r.real:((N-1)*seg);
 var S=new Uint8Array(n),H=new Float32Array(n),M=new Uint8Array(n),i,j,t,ja,d,u;
 for(i=0;i<n;i++){
  d=i*step;
  if(d>gpxEnd+1e-3){S[i]=ROAD_SURF_ASP;M[i]=ROAD_MARK_CENTRE;H[i]=3.2;continue}
  u=d/seg;j=Math.max(0,Math.min(N-1,Math.floor(u)));
  ja=Math.min(N-1,j+1);t=u-j;
  S[i]=surf[j];M[i]=mk[j];H[i]=((rw[j]+(rw[ja]-rw[j])*t)*.1)}
 roadSmoothHalf(H,.05);r.roadSurf=S;r.roadHalf=H;r.roadMark=M;r.roadWear=new Uint8Array(n);
 if(r.desc&&r.desc.indexOf('surface=')<0)r.desc+=' · OSM surface (ODbL)'}
/* Granit-Pflaster: kleinere versetzte Steine, Mipmaps + Anisotropie gegen Flimmern */
var ROAD_COB_TEX=null,ROAD_COB_AVG=[0.50,0.47,0.43];
function roadCobTex(){
 if(ROAD_COB_TEX)return ROAD_COB_TEX;
 var TH=window.THREE;if(!TH)return null;
 var S=256,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d');
 x.fillStyle='#6a6660';x.fillRect(0,0,S,S);
 var rows=8,cols=8,rh=S/rows,cw=S/cols,ry,cx,h,px,py,w,ht,g,rad;
 for(ry=0;ry<rows;ry++){
  var off=(ry&1)*cw*.5;
  for(cx=-1;cx<=cols;cx++){
   h=hash(ry*17.3+cx*9.1);px=cx*cw+off+(h-.5)*cw*.14;py=ry*rh+(hash(ry*3.7+cx*2.1)-.5)*rh*.12;
   w=cw*(.78+h*.10);ht=rh*(.76+hash(cx*5.3+ry*1.9)*.12);g=124+Math.floor(h*22);rad=Math.min(w,ht)*.16;
   x.fillStyle='rgb('+g+','+(g-5)+','+(g-11)+')';
   x.beginPath();x.moveTo(px+rad,py);x.arcTo(px+w,py,px+w,py+ht,rad);x.arcTo(px+w,py+ht,px,py+ht,rad);
   x.arcTo(px,py+ht,px,py,rad);   x.arcTo(px,py,px+w,py,rad);x.closePath();x.fill()}}
 var pix=x.getImageData(0,0,S,S).data,sr=0,sg=0,sb=0,np=S*S,pi;
 for(pi=0;pi<np;pi++){sr+=pix[pi*4];sg+=pix[pi*4+1];sb+=pix[pi*4+2]}
 ROAD_COB_AVG=[sr/np/255,sg/np/255,sb/np/255];
 var t=new TH.CanvasTexture(c);t.wrapS=t.wrapT=TH.RepeatWrapping;
 t.anisotropy=Math.min(8,(typeof G!=='undefined'&&G.R&&G.R.capabilities&&G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||4);
 t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;t.needsUpdate=true;
 return ROAD_COB_TEX=t}
function rbApplyRoadMarks(r){
 if(!isGfxGpxRuetschberg(r)||!r.roadHalf||r._rbMark)return;r._rbMark=1;
 var hwRaw=RB_GEO.hw,p0=decPts(BUILTIN_GPX.ruetschberg.d),lat0=p0[0][0],lon0=p0[0][1];
 var kx=Math.cos(lat0*Math.PI/180)*111320,ky=110540,gcum=[0],i,k=0;
 for(i=1;i<p0.length;i++){var gdx=(p0[i][1]-p0[i-1][1])*kx,gdy=(p0[i][0]-p0[i-1][0])*ky;gcum.push(gcum[i-1]+Math.hypot(gdx,gdy))}
 var gL=gcum[gcum.length-1]||1,rL=r.real||gL,H=new Uint8Array(r.n),M=new Uint8Array(r.n),W=new Uint8Array(r.n);
 for(i=0;i<r.n;i++){
  var d=Math.min(gL,r.loop?((i*SEG)%(r.len||rL||1)):Math.min(rL,i*SEG));
  while(k<gcum.length-2&&gcum[k+1]<d)k++;
  var cls=hwRaw[Math.min(hwRaw.length-1,k)]|0;H[i]=cls;M[i]=roadMarkDecide(r.roadHalf[i],cls);W[i]=cls>=4?1:0}
 r.roadHw=H;r.roadMark=M;r.roadWear=W;r.roadSurf=r.roadSurf||new Uint8Array(r.n)}
var _gtDecorRoad=gfxGpxDecorateGotthard;
gfxGpxDecorateGotthard=function(r){_gtDecorRoad(r);gtApplyRoad(r)};
var _rbDecorRoad=rbDecorate;
rbDecorate=function(r){_rbDecorRoad(r);rbApplyRoadMarks(r)};
if(typeof ROUTES!=='undefined'){
 if(ROUTES.ch_gotthard){ROUTES.ch_gotthard._gtRoad=0;gtApplyRoad(ROUTES.ch_gotthard)}
 if(ROUTES.ch_ruetschberg){ROUTES.ch_ruetschberg._rbMark=0;rbApplyRoadMarks(ROUTES.ch_ruetschberg)}
}
