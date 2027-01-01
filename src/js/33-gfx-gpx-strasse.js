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
function gtApplyRoad(r){
 if(!r||!isGfxGpxGotthard(r)||typeof GT_ROAD==='undefined'||!GT_ROAD||r._gtRoad)return;r._gtRoad=1;
 var surf=roadU8(GT_ROAD.surf),rw=roadU8(GT_ROAD.rw),mk=roadU8(GT_ROAD.mk),n=r.n,N=GT_ROAD.n|surf.length;
 var S=new Uint8Array(n),H=new Float32Array(n),M=new Uint8Array(n),i,j,t,ja;
 for(i=0;i<n;i++){
  j=N<=1?0:Math.min(N-1,Math.floor(i*(N-1)/Math.max(1,n-1)));
  ja=Math.min(N-1,j+1);t=N<=1?0:(i*(N-1)/Math.max(1,n-1))-j;
  S[i]=surf[j];M[i]=mk[j];H[i]=((rw[j]+(rw[ja]-rw[j])*t)*.1)}
 roadSmoothHalf(H,.05);r.roadSurf=S;r.roadHalf=H;r.roadMark=M;r.roadWear=new Uint8Array(n);
 if(r.desc&&r.desc.indexOf('surface=')<0)r.desc+=' · OSM surface (ODbL)'}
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
