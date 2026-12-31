/* ========== v0.17.0: GPX-Gfx Rüetschberg-Runde ==========
   ch_ruetschberg. Gelände/Orthofoto über 34-gfx-geo.js (swissALTI3D/SWISSIMAGE © swisstopo).
   Bichelsee und Gebäude aus RB_GEO (OSM ODbL). Strassenbreite nach OSM-highway. */
function isGfxGpxRuetschberg(r){return !!(r&&r.id==='ch_ruetschberg'&&typeof RB_GEO!=='undefined')}
function rbLakePts(){
 if(RB_GEO._lp)return RB_GEO._lp;
 function u8(s){var b=atob(s),n=b.length,a=new Uint8Array(n);for(var i=0;i<n;i++)a[i]=b.charCodeAt(i);return a}
 var v=new Int16Array(u8(RB_GEO.lake).buffer),p=[];
 for(var i=0;i+1<v.length;i+=2)p.push([v[i]*2,v[i+1]*2]);
 return RB_GEO._lp=p}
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
/* Gebäude und Strassenbreiten an GPX-Index nach dem Resampling mappen */
function rbDecorate(r){
 if(!isGfxGpxRuetschberg(r)||r._rbDecor)return;r._rbDecor=1;r.gfxGpx=1;
 rbTheme(r);
 r.desc+=' · OSM/BRouter (ODbL) · © swisstopo';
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
 /* Gebäude: nächster Streckenpunkt, Querabstand ≥12 m */
 var bld=RB_GEO.bld||[];
 for(i=0;i<bld.length;i++){var B=bld[i],lat=B[0]/1e5,lon=B[1]/1e5,fl=B[2],w=B[3];
  var x=(lon-lon0)*kx,z=-((lat-lat0)*ky);
  var nr=nearestRoad1651(r,x,z);if(nr.d>100||nr.d<12)continue;
  var C=rpos(r,nr.i),R0=rright(r,nr.i),dx=x-C[0],dz=z-C[2],off=dx*R0[0]+dz*R0[2];
  if(Math.abs(off)<12)off=(off<0?-1:1)*12.5;
  if(houseOnOtherRoad1651(r,nr.i,off,Math.max(10,w*.7)))continue;
  (r.sp[nr.i]||(r.sp[nr.i]=[])).push({t:'house',x:off,w:w,fl:fl})}
}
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
