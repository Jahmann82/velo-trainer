/* ========== v0.16.144: Echte Geodaten für Gotthard und Brienzersee ==========
   Gelände aus swissALTI3D, Orthofoto aus SWISSIMAGE (© swisstopo). Kacheln in assets/geo/ erzeugt tools/gen-geo.py.
   Himmel aus einem CC0-HDRI (Poly Haven). ACES-Tonkurve, weiche Schatten, Höhendunst.
   Gelände, Strasse und Vegetation stehen vor dem Losfahren 3 km voraus bereit und werden danach
   in Leerlaufzeiten mit festem Budget je Bild nachgeführt. Berge reichen in einer LOD-Kette bis zum Horizont. */
var GEO_IDS={ch_gotthard:'gotthard',ch_brienzersee:'brienzersee',ch_ruetschberg:'ruetschberg'};
/* Max. sichtbare CC0-Fotobäume je Bild – hält phone3d renderMs ≤ 9 ms */
var GEO_PHOTO_MAX=72;
var GEO_AHEAD=3000,GEO_BACK=600,GEO_SIDE=380,GEO_RING=900;
var GEO_LOD0=170,GEO_LOD1=250,GEO_NEAR=280;
var GEO={D:{},cur:null,W:null,sky:null,skySt:0,mats:null,sh:null,on:1,cell:8,n:32,cap:3,sec:32,idle:0,maxWork:0,work:0};
function geoHas(r){return !!(r&&GEO_IDS[r.id])}
function geoData(r){return geoHas(r)?GEO.D[r.id]||null:null}
function geoActive(r){var D=geoData(r);return !!(GEO.on&&D&&D.st===2&&r._geo===D&&GFXGPX.ready&&GEO.W&&GEO.W.D===D&&GEO.W.ready)}
function geoUrl(D,L,i,j,ext){return './assets/geo/'+D.key+'/L'+L+'_'+i+'_'+j+'.'+ext}
function geoNext(){return new Promise(function(res){setTimeout(res,0)})}

/* ---------- Worker für das Dekodieren ---------- */
function geoWorker(){
 if(GEO.wk!==undefined)return GEO.wk;GEO.wk=null;
 try{if(typeof Worker==='undefined'||typeof OffscreenCanvas==='undefined')return null;
  var w=new Worker('./assets/geo/geo-worker.js');GEO.wq={};GEO.wid=0;
  w.onmessage=function(e){var q=GEO.wq[e.data.id];if(!q)return;delete GEO.wq[e.data.id];e.data.err?q[1](new Error(e.data.err)):q[0](e.data.d)};
  w.onerror=function(){GEO.wk=null;Object.keys(GEO.wq).forEach(function(k){GEO.wq[k][1](new Error('worker'));delete GEO.wq[k]})};
  GEO.wk=w}catch(e){GEO.wk=null}
 return GEO.wk}
function geoWorkerCall(t,url,n){var w=geoWorker();if(!w)return Promise.reject(new Error('worker'));
 return new Promise(function(res,rej){var id=++GEO.wid;GEO.wq[id]=[res,rej];w.postMessage({id:id,t:t,url:new URL(url,location.href).href,n:n})})}
/* Bild exakt auslesen (keine Farbumrechnung) */
function geoHeights(url,n){
 return geoWorkerCall('h',url,n).catch(function(){
  return fetch(url).then(function(res){if(!res.ok)throw new Error(url+' '+res.status);return res.blob()}).then(function(b){return createImageBitmap(b,{colorSpaceConversion:'none',premultiplyAlpha:'none'})}).then(function(bm){
   var c=GEO.cv||(GEO.cv=document.createElement('canvas'));c.width=bm.width;c.height=bm.height;
   var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(bm,0,0);var d=x.getImageData(0,0,bm.width,bm.height).data;bm.close&&bm.close();
   if(d.length<n*4)throw new Error('Höhe unvollständig');var h=new Float32Array(n);for(var k=0;k<n;k++)h[k]=(d[k*4]*256+d[k*4+1])*.1;return h})})}
function geoImg(url){return new Promise(function(res,rej){var im=new Image();im.onload=function(){(im.decode?im.decode().catch(function(){}):Promise.resolve()).then(function(){res(im)})};im.onerror=function(){rej(new Error(url))};im.src=url})}
function geoQueue(list,k,fn){var at=0;function run(){if(at>=list.length)return Promise.resolve();var it=list[at++];return fn(it).then(run)}
 var ps=[];for(var q=0;q<k;q++)ps.push(run());return Promise.all(ps)}

/* ---------- Laden ---------- */
function geoLoad(r){
 if(!geoHas(r)||GEO.D[r.id]||!GEO.on)return geoData(r);
 if(typeof fetch!=='function'||typeof createImageBitmap!=='function'||location.protocol==='file:')return null;
 var D=GEO.D[r.id]={id:r.id,key:GEO_IDS[r.id],st:1,L:[],vc:new Map(),r:r,t0:performance.now()};
 fetch('./assets/geo/'+D.key+'/index.json').then(function(res){if(!res.ok)throw new Error('index '+res.status);return res.json()}).then(function(J){
  var jobs=[];
  J.levels.forEach(function(Lv,L){var lvl={L:L,size:Lv.size,n:Lv.n,px:Lv.px,reach:Lv.reach,m:{},k:{},list:[]};D.L[L]=lvl;
   Lv.tiles.forEach(function(t){var T={L:L,i:t[0],j:t[1],lv:lvl,h:null,img:null,tex:null,mesh:null};lvl.m[t[0]+','+t[1]]=T;lvl.k[t[0]*65536+t[1]]=T;lvl.list.push(T);jobs.push(T)});
   lvl.list.forEach(function(T){T.inner=!!(lvl.k[(T.i+1)*65536+T.j]&&lvl.k[(T.i-1)*65536+T.j]&&lvl.k[T.i*65536+T.j+1]&&lvl.k[T.i*65536+T.j-1])})});
  return geoQueue(jobs,8,function(T){var n=(T.lv.n+1)*(T.lv.n+1);return geoHeights(geoUrl(D,T.L,T.i,T.j,'png'),n).then(function(h){T.h=h})})})
 .then(geoNext).then(function(){geoPrepare(D);D.st=2;dlog('Geodaten '+D.key+' geladen ('+Math.round(performance.now()-D.t0)+' ms)');geoKick()})
 .catch(function(e){dlog('Geodaten nicht verfügbar: '+(e&&e.message||e));D.err=String(e&&e.message||e);geoGiveUp(D)});
 return D}
function geoOrtho(D,T){
 if(T.img)return Promise.resolve(T);if(T.p)return T.p;
 GEO.loading=(GEO.loading||0)+1;
 var url=geoUrl(D,T.L,T.i,T.j,'jpg');
 T.p=geoImg(url).then(function(im){var fin=function(){T.img=im;GEO.loading--;return T};
   return geoWorker()?geoWorkerCall('c',url,GEO_CPX).then(function(c){T.col=c;return fin()},fin):fin()},function(){T.bad=1;GEO.loading--;return T});return T.p}
/* Luftbild einer Kachel oder der nächstgröberen Stufe */
function geoOwner(D,x,z,L0){for(var L=L0||0;L<D.L.length;L++){var lv=D.L[L],T=lv.k[Math.floor(x/lv.size)*65536+Math.floor(-z/lv.size)];if(T&&!T.bad)return T}return null}
function geoBox(T){var s=T.lv.size;return T.box||(T.box=[T.i*s,-(T.j+1)*s,s])}
function geoTileDist(T,x,z){var s=T.lv.size,y=-z,x0=T.i*s,y0=T.j*s;var dx=Math.max(x0-x,0,x-x0-s),dy=Math.max(y0-y,0,y-y0-s);return Math.hypot(dx,dy)}
function geoTileH(T,x,z){var s=T.lv.size,n=T.lv.n,u=clamp((x-T.i*s)/s*n,0,n-1e-6),v=clamp(((T.j+1)*s+z)/s*n,0,n-1e-6),a=u|0,b=v|0,fu=u-a,fv=v-b,w=n+1,k=b*w+a,h=T.h;
 return (h[k]*(1-fu)+h[k+1]*fu)*(1-fv)+(h[k+w]*(1-fu)+h[k+w+1]*fu)*fv}
/* Feinste verfügbare Höhe; an den Rändern feiner Stufen in die gröbere überblenden */
function geoDem(D,x,z,L0){
 for(var L=L0||0;L<D.L.length;L++){var lvl=D.L[L],s=lvl.size,i=Math.floor(x/s),j=Math.floor(-z/s),T=lvl.k[i*65536+j];if(!T)continue;var h=geoTileH(T,x,z);
  if(L===D.L.length-1||T.inner)return h;
  var u=x-i*s,v=-z-j*s,band=s/8,e=1e9;
  if(u<band&&!lvl.k[(i-1)*65536+j])e=Math.min(e,u);if(u>s-band&&!lvl.k[(i+1)*65536+j])e=Math.min(e,s-u);
  if(v<band&&!lvl.k[i*65536+j-1])e=Math.min(e,v);if(v>s-band&&!lvl.k[i*65536+j+1])e=Math.min(e,s-v);
  if(e>=band)return h;var c=geoDem(D,x,z,L+1);if(c===null)return h;
  var t=e/band;t=t*t*(3-2*t);return c+(h-c)*t}
 return null}
/* Verkleinerte Luftbildfarben je Kachel für die Wahl der Vegetation */
var GEO_CPX=64;
function geoColors(D,T){
 if(T.col||!T.img)return T.col;
 var c=GEO.ccv||(GEO.ccv=document.createElement('canvas'));c.width=c.height=GEO_CPX;
 var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(T.img,0,0,GEO_CPX,GEO_CPX);
 return T.col=x.getImageData(0,0,GEO_CPX,GEO_CPX).data}
function geoColor(T,x,z){var p=T&&T.col;if(!p)return null;var b=geoBox(T),u=clamp(Math.floor((x-b[0])/b[2]*GEO_CPX),0,GEO_CPX-1),v=clamp(Math.floor((z-b[1])/b[2]*GEO_CPX),0,GEO_CPX-1),o=(v*GEO_CPX+u)*4;
 return [p[o],p[o+1],p[o+2]]}

/* ---------- Vorbereitung: DEM-Höhenprofil (Rüetschberg) + Strassenabstand ---------- */
/* Rüetschberg: swissALTI3D → r.el / r.gr (Trainer, HUD, Profil). Gotthard/Brienzersee behalten
   die GPX-Höhe (Tunnel/Galerie/Felshang würden Roh-DEM verfälschen). */
function geoElevCredit(r){
 /* Einmalige Credit-Zeile – rbDecorate/bzDecorate hängen denselben Text nur an, wenn er fehlt. */
 if(isGfxGpxRuetschberg(r))return ' · OSM/BRouter (ODbL) · © swisstopo · swissBUILDINGS3D';
 if(isGfxGpxSee(r))return ' · Landschaft: © swisstopo, BAFU, BFS';
 return ''}
/* Profil, Hm-Anzeige, Routenliste und Segmentleiste nach dem Höhen-Tausch neu zeichnen */
function geoElevRefresh(r){
 if(!r||!r.el)return;
 try{
  delete r._climbs1638;
  if(typeof R!=='undefined'&&R&&R.route===r&&!R.ended){
   if(typeof prepCanvases==='function')prepCanvases();
   if(typeof mapsDraw==='function'&&R.prof)mapsDraw();
   if(typeof drawWoBar==='function'&&R.wo)drawWoBar(R.wo);
  }
  if(typeof document!=='undefined'&&r.id){
   var sm=document.querySelector('#routeRow [data-route="'+r.id+'"] small');if(sm)sm.textContent=r.desc;
   var demos=document.querySelectorAll('[data-demo-route="'+r.id+'"] small');
   for(var di=0;di<demos.length;di++)demos[di].textContent=r.desc;
   if(typeof CustomEvent==='function')document.dispatchEvent(new CustomEvent('vt-elev-ready',{detail:{id:r.id,climb:r.climb,maxG:r.maxG,minE:r.minE,maxE:r.maxE}}));
  }
 }catch(e){}}
function geoRecomputeGr(r){
 var n=r.n,loop=!!r.loop,NR=loop?n:Math.max(2,Math.floor(r.fin/SEG)+1),i,s,q,A;
 for(i=0;i<n;i++){s=0;for(q=-4;q<=4;q++){A=i+q;if(loop)A=(A+n)%n;else A=Math.max(0,Math.min(n-2,A));s+=(r.el[loop?(A+1)%n:A+1]-r.el[A])/SEG}r.gr[i]=clamp(s/9,-.25,.25)}
 var mn=1e9,mxE=-1e9,up=0,mg=0,lim=Math.min(n,NR);
 for(i=0;i<lim;i++){mn=Math.min(mn,r.el[i]);mxE=Math.max(mxE,r.el[i]);mg=Math.max(mg,r.gr[i]);if(i>0&&r.el[i]>r.el[i-1])up+=r.el[i]-r.el[i-1]}
 r.minE=mn;r.maxE=mxE;r.climb=up;r.maxG=mg;delete r._climbs1638;
 r.desc=(r.real/1000).toFixed(1)+' km · '+Math.round(up)+' Hm · bis '+Math.round(mg*100)+' % · '+(loop?'Rundkurs':'A→B mit Ziel')+(r.builtin?' · echte Strecke (Veloland, swisstopo)':' · GPX')+geoElevCredit(r);
 if(typeof SEGS!=='undefined'&&r.id)SEGS[r.id]=autoSegs(r.el,lim,loop,r.name);
}
/* Gotthard/Brienzersee: GPX-Höhe behalten, aber Steigungs-Sprünge >3 %/10 m leicht glätten */
function geoPolishGrades(r){
 if(!r||isGfxGpxRuetschberg(r))return;
 var n=r.n,loop=!!r.loop,NR=loop?n:Math.max(2,Math.floor(r.fin/SEG)+1),steps=Math.max(1,Math.round(10/SEG)),i,bad=0;
 for(i=0;i+steps<NR;i++)if(Math.abs(r.gr[i+steps]-r.gr[i])>0.03)bad++;
 if(!bad)return;
 var head=new Float32Array(NR);for(i=0;i<NR;i++)head[i]=r.el[i];
 head=smoothArr(head,3,loop);for(i=0;i<NR;i++)r.el[i]=head[i];
 if(!loop)for(i=NR;i<n;i++)r.el[i]=r.el[NR-1];
 geoRecomputeGr(r);
}
function geoApplyDemElev(D){
 var r=D.r;if(!isGfxGpxRuetschberg(r))return;
 var n=r.n,loop=!!r.loop,i,h,miss=0;
 var dem=new Float32Array(n);
 for(i=0;i<n;i++){h=geoDem(D,r.mx[i],-r.my[i]);if(h===null){dem[i]=r.el[i];miss++}else dem[i]=h}
 dem=median5(dem,loop);dem=smoothArr(smoothArr(dem,5,loop),5,loop);
 for(i=0;i<n;i++)r.el[i]=dem[i];
 geoRecomputeGr(r);
 r.elevDem=1;D.elevDem=1;D.elevMiss=miss;D.elevRef=r.climb;
 geoElevRefresh(r);
}
function geoPrepare(D){
 var r=D.r,M=D.rh=new Map(),i;
 for(i=0;i<r.n;i+=2){var k=Math.floor(r.mx[i]/32)*65536+Math.floor(-r.my[i]/32),a=M.get(k);if(!a)M.set(k,a=[]);a.push(i)}
 /* Grobe Karte: nächster Streckenpunkt je 64-m-Zelle im Umkreis von 512 m */
 var C=D.far=new Map();
 for(i=0;i<r.n;i+=6){var gx=Math.floor(r.mx[i]/64),gz=Math.floor(-r.my[i]/64);
  for(var p=-8;p<=8;p++)for(var q=-8;q<=8;q++){var key=(gx+p)*65536+gz+q,dx=(gx+p+.5)*64-r.mx[i],dz=(gz+q+.5)*64+r.my[i],d=dx*dx+dz*dz,o=C.get(key);
   if(!o)C.set(key,[d,i]);else if(d<o[0]){o[0]=d;o[1]=i}}}
 D.off=new Float32Array(r.n);
 if(isGfxGpxRuetschberg(r)){
  geoApplyDemElev(D);
  for(i=0;i<r.n;i++){var h=geoDem(D,r.mx[i],-r.my[i]);D.off[i]=h===null?0:clamp(r.el[i]-h,-4,4)}
  D.off=smoothArr(smoothArr(D.off,2,false),2,false);
 }else{
  geoPolishGrades(r);
  for(i=0;i<r.n;i++){var h2=geoDem(D,r.mx[i],-r.my[i]);D.off[i]=h2===null?0:clamp(r.el[i]-h2,-25,25)}
  D.off=smoothArr(smoothArr(D.off,6,false),6,false);
 }
 if(isGfxGpxSee(r)){var B=bzData();
  D.lakes=B.lakes.map(function(L){var x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;L.p.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});return {lv:BZ_LAKE[L.t],c:new Map(),p:L.p,x0:x0,x1:x1,y0:y0,y1:y1}});
  D.riv=new Map();B.riv.forEach(function(V){for(var k=1;k<V.p.length;k++){var a0=V.p[k-1],a1=V.p[k],s=[a0[0],-a0[1],a1[0],-a1[1],V.hw];
   var n=Math.ceil(Math.hypot(s[2]-s[0],s[3]-s[1])/32)||1,seen={};
   for(var t=0;t<=n;t++){var x=s[0]+(s[2]-s[0])*t/n,z=s[1]+(s[3]-s[1])*t/n,cx=Math.floor(x/64),cz=Math.floor(z/64);
    for(var u=-1;u<=1;u++)for(var v=-1;v<=1;v++){var kk=(cx+u)*65536+cz+v;if(seen[kk])continue;seen[kk]=1;var L2=D.riv.get(kk);if(!L2)D.riv.set(kk,L2=[]);L2.push(s)}}}})}
 else if(isGfxGpxRuetschberg(r)){var Lp=rbLakePts(),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;
  Lp.forEach(function(p){x0=Math.min(x0,p[0]);x1=Math.max(x1,p[0]);y0=Math.min(y0,p[1]);y1=Math.max(y1,p[1])});
  D.lakes=[{lv:RB_GEO.lv,c:new Map(),p:Lp,x0:x0,x1:x1,y0:y0,y1:y1}]}
 D.cor=geoCorridor(D);
 geoHouses(D)}
function geoFarAt(D,x,z){return D.far.get(Math.floor(x/64)*65536+Math.floor(z/64))}
function geoLake(D,x,z,h){
 if(!D.lakes)return 0;var y=-z;
 for(var q=0;q<D.lakes.length;q++){var Lk=D.lakes[q];if(x<Lk.x0||x>Lk.x1||y<Lk.y0||y>Lk.y1)continue;
  /* Höhen-Gate: DEM (nicht strassengeglättetes y), sonst verdeckt die Fahrbahn-Blendung den Uferstreifen (Rüetschberg/Bichelsee). */
  var hh=h;if(D.r&&isGfxGpxRuetschberg(D.r)){var dem=geoDem(D,x,z);if(dem!==null)hh=dem}
  if(hh>Lk.lv+.6)continue;
  var gx=Math.floor(x/32),gy=Math.floor(y/32),ck=gx*65536+gy,cv=Lk.c.get(ck);
  if(cv===undefined){gx*=32;gy*=32;var n=geoIn(Lk.p,gx,gy)+geoIn(Lk.p,gx+32,gy)+geoIn(Lk.p,gx,gy+32)+geoIn(Lk.p,gx+32,gy+32);cv=n===4?1:n===0?0:2;Lk.c.set(ck,cv)}
  if(cv===1||(cv===2&&geoIn(Lk.p,x,y)))return Lk.lv}
 return 0}
function geoRiv(D,x,z){if(!D.riv)return false;var L=D.riv.get(Math.floor(x/64)*65536+Math.floor(z/64));if(!L)return false;
 for(var k=0;k<L.length;k++){var s=L[k];if(distPtSeg(x,z,s[0],s[1],s[2],s[3]).d<s[4]+3)return true}return false}
function geoIn(p,x,y){var inn=false;for(var i=0,j=p.length-1;i<p.length;j=i++){if((p[i][1]>y)!==(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])inn=!inn}return inn?1:0}
/* Fahrbahnhalbbreite und Korridor: Fahrbahnbreite + 1 m, plus weicher Übergang. */
function geoHalfW(r,i){i=Math.max(0,Math.min(r.n-1,i|0));return r.roadHalf?r.roadHalf[i]:3.15}
function geoCorrW(r,i){return geoHalfW(r,i)*2+1}
/* Nächster Fahrbahnschenkel. In Kehren gewinnt der kleinere Grundrissabstand; bei gleichem Abstand der Schenkel, dessen Höhe zum DEM passt. */
function geoRoadHit(D,x,z){
 var r=D.r,dem=geoDem(D,x,z),F=geoFarAt(D,x,z),gx=Math.floor(x/32),gz=Math.floor(z/32);
 var best=1e9,bi=-1,sw=0,so=0,RR=72*72,cands=[],a,b,q,k,dx,dz,d2;
 if(dem===null)dem=r.el[F?F[1]:nearestRoad1651(r,x,z).i]-20;
 for(a=-3;a<=3;a++)for(b=-3;b<=3;b++){var arr=D.rh.get((gx+a)*65536+gz+b);if(!arr)continue;
  for(q=0;q<arr.length;q++){k=arr[q];dx=x-r.mx[k];dz=z+r.my[k];d2=dx*dx+dz*dz;if(d2>RR)continue;
   if(d2<best){best=d2;bi=k}
   var f=1-d2/RR,w=f*f/((d2+80)*(d2+80));sw+=w;so+=w*D.off[k];
   if(d2<40*40)cands.push(k)}}
 if(bi<0)return {d:1e3,i:F?F[1]:-1,e:dem,dem:dem,sw:0,so:0};
 var d=1e9,e=r.el[bi],ni=bi,tieD=1e9,tieE=e,tieI=bi;
 function consider(j0,j1){for(var jj=j0;jj<j1;jj++){var ds=distPtSeg(x,z,r.mx[jj],-r.my[jj],r.mx[jj+1],-r.my[jj+1]);
   var ee=r.el[jj]+(r.el[jj+1]-r.el[jj])*ds.t;
   if(ds.d<d-0.35){d=ds.d;e=ee;ni=jj;tieD=ds.d;tieE=ee;tieI=jj}
   else if(ds.d<d+1.2&&Math.abs(jj-ni)>8&&Math.abs(ee-dem)<Math.abs(e-dem)-0.4){d=ds.d;e=ee;ni=jj}}}
 consider(Math.max(0,bi-8),Math.min(r.n-1,bi+8));
 for(q=0;q<cands.length;q++){k=cands[q];if(Math.abs(k-bi)<10)continue;consider(Math.max(0,k-2),Math.min(r.n-1,k+3))}
 return {d:d,i:ni,e:e,dem:dem,sw:sw,so:so}}
/* Gelände im Strassenkorridor auf Fahrbahnhöhe, seitlich weich in den Hang. Anschnitt bergseits, Schüttung talseits. */
function geoRoadH(D,x,z){
 var hit=geoRoadHit(D,x,z),dem=hit.dem,d=hit.d,e=hit.e,r=D.r;
 if(d>90)return {y:geoWaterCut(D,x,z,dem),d:d,i:hit.i,e:dem};
 var inf=clamp(1-(d-6)/52,0,1);inf=inf*inf*(3-2*inf);
 var base=dem+(hit.sw?hit.so/hit.sw:0)*inf,corr=geoCorrW(r,hit.i),blend=base>e?12:18;
 var y;
 if(d<=corr)y=e-.04;
 else{var t=clamp((d-corr)/blend,0,1);t=t*t*(3-2*t);y=(e-.04)*(1-t)+base*t}
 /* Zweiter Schenkel: ausserhalb des eigenen Korridors darf der tiefere Schenkel die Fläche deckeln, die Mittellinie bleibt. */
 if(d>1.2){var gx=Math.floor(x/32),gz=Math.floor(z/32);
  for(var a=-2;a<=2;a++)for(var b=-2;b<=2;b++){var arr=D.rh.get((gx+a)*65536+gz+b);if(!arr)continue;
   for(var q=0;q<arr.length;q++){var k=arr[q];if(Math.abs(k-hit.i)<12)continue;
    var ds=distPtSeg(x,z,r.mx[k],-r.my[k],r.mx[Math.min(r.n-1,k+1)],-r.my[Math.min(r.n-1,k+1)]);
    var c2=geoCorrW(r,k);if(ds.d>c2+14)continue;
    var ee=r.el[k],cap=ds.d<=c2?ee-.04:ee-.04+(ds.d-c2)*.08;
    if(cap<y)y=cap}}}
 if(d>corr&&D.lakes)y=geoWaterCut(D,x,z,y);
 return {y:y,d:d,i:hit.i,e:e}}
function geoWaterCut(D,x,z,y){if(!D.lakes)return y;var lv=geoLake(D,x,z,y);return lv?Math.min(y,lv-1.6):y}

/* Nahfeld: festes Raster, an dem auch alle Modelle ausgerichtet werden */
var _geoAlpH=gfxGpxAlpH;gfxGpxAlpH=function(r,x,z){return r._geo?geoRoadH(r._geo,x,z):_geoAlpH(r,x,z)};
/* Jeder Schenkel deckelt die Fläche, deren Zelle seinen Korridor schneiden kann.
   Sonst zieht der höhere Kehrenschenkel das Raster über die tiefere Fahrbahn. */
function geoLegCap(D,x,z,y,margin){
 var r=D.r,gx=Math.floor(x/32),gz=Math.floor(z/32),a,b,q,k,ds,corr;
 for(a=-3;a<=3;a++)for(b=-3;b<=3;b++){var arr=D.rh.get((gx+a)*65536+gz+b);if(!arr)continue;
  for(q=0;q<arr.length;q++){k=arr[q];
   ds=k<r.n-1?distPtSeg(x,z,r.mx[k],-r.my[k],r.mx[k+1],-r.my[k+1]).d:Math.hypot(x-r.mx[k],z+r.my[k]);
   corr=geoCorrW(r,k);if(ds<=corr+margin)y=Math.min(y,r.el[k]-.03)}}
 return y}
function geoVert(D,gx,gz){
 var key=gx*100000+gz,v=D.vc.get(key);if(v)return v;
 var S=GEO.cell,x=gx*S,z=gz*S,h=geoRoadH(D,x,z),y=h.y,corr=h.i>=0?geoCorrW(D.r,h.i):7.3;
 /* Korridor bleibt auf Fahrbahnhöhe. Die 8-m-Zelle darf die Fahrbahn beim Interpolieren nicht überragen. */
 if(h.d<corr+S*1.5)y=Math.min(y,h.e-.03);
 /* Nahmesh neben der Fahrbahn etwas tiefer, sonst verdeckt der Hang den Baumfuss. Nicht über der Fahrbahn. */
 if(h.d<corr+16){var sk=clamp((corr+16-h.d)/16,0,1);y-=.55*sk}
 y=geoLegCap(D,x,z,y,S*1.5);
 v={h:h.y,d:h.d,y:y};D.vc.set(key,v);return v}
function geoNearY(D,x,z){
 var S=GEO.cell,gx=Math.floor(x/S),gz=Math.floor(z/S),u=x/S-gx,v=z/S-gz,p00=geoVert(D,gx,gz).y,p11=geoVert(D,gx+1,gz+1).y;
 if(u>=v){var p10=geoVert(D,gx+1,gz).y;return p00+u*(p10-p00)+v*(p11-p10)}
 var p01=geoVert(D,gx,gz+1).y;return p00+v*(p01-p00)+u*(p11-p01)}
var _geoTileY=gfxGpxTileY;gfxGpxTileY=function(r,x,z){return r._geo?geoNearY(r._geo,x,z):_geoTileY(r,x,z)};
/* Böschung endet immer auf dem Raster */
var _geoShoulder=gfxGpxAlpShoulder;
gfxGpxAlpShoulder=function(r,i,sd,t){
 if(!r._geo)return _geoShoulder(r,i,sd,t);
 var D=r._geo,TL=terrLim1651(r),lim=sd<0?TL.L[i]:TL.R[i],out=Math.min(14,Math.max(5.2,lim*.95));
 var C=rpos(r,i),R0=rright(r,i),half=(r.roadHalf?r.roadHalf[i]:3.15)*gfxGpxAlpK(r,i,sd),edge=Math.max(half+.85,4.2*gfxGpxAlpK(r,i,sd)),a=edge+(Math.max(out,edge+.3)-edge)*t,o=sd*a,x=C[0]+R0[0]*o,z=C[2]+R0[2]*o,s=t*t*(3-2*t);
 var m=geoNearY(D,x,z),H=geoRoadH(D,x,z).y,y0=C[1]-.06;
 if(t>=1)return [x,m-.08,z,a,H];
 var y=y0+(H-y0)*s;var k2=clamp((t-.5)/.5,0,1);y=y+(m-.08-y)*k2*k2;
 return [x,Math.max(y,m+.05),z,a,H]};

var _geoAlp=gfxGpxAlp;gfxGpxAlp=function(r){return r._geo?geoAlp(r):_geoAlp(r)};
function geoAlp(r){
 if(r._geoAlp&&r._geoAlp.n===r.n)return r._gpxAlp=r._geoAlp;
 var D=r._geo,n=r.n,side=new Int8Array(n),HM={},cs=50,i,j,raw=new Float32Array(n);
 for(i=0;i<n;i+=3){var key=Math.floor(r.mx[i]/cs)+','+Math.floor(-r.my[i]/cs);(HM[key]||(HM[key]=[])).push(i)}
 for(i=0;i<n;i+=2){var R0=rright(r,i),x=r.mx[i],z=-r.my[i];raw[i]=(geoDem(D,x+R0[0]*20,z+R0[2]*20)||0)-(geoDem(D,x-R0[0]*20,z-R0[2]*20)||0);if(i+1<n)raw[i+1]=raw[i]}
 var pv=1;for(i=0;i<n;i++){var sm=0,cnt=0;for(j=Math.max(0,i-8);j<=Math.min(n-1,i+8);j++){sm+=raw[j];cnt++}sm/=cnt;side[i]=pv=sm>.6?-1:sm<-.6?1:pv}
 for(i=1;i<n;i++)if(side[i]!==side[i-1]){j=i;while(j<n&&side[j]===side[i])j++;if(j-i<16&&j<n){for(var m=i;m<j;m++)side[m]=side[i-1]}i=j-1}
 r._geoAlp={n:n,side:side,hm:HM,cs:cs,sh:{},vc:{}};return r._gpxAlp=r._geoAlp}

/* Korridor-Blöcke der ganzen Strecke, jeweils mit den Streckenstellen, von denen aus sie sichtbar sind */
function geoBSize(){return GEO.cell*GEO.n}
function geoCorridor(D){
 var r=D.r,B=geoBSize(),M=new Map(),per=[],STEP=8,rad=Math.ceil(GEO_SIDE/B)+1;
 for(var i=0;i<r.n;i+=STEP){var x=r.mx[i],z=-r.my[i],bx=Math.floor(x/B),bz=Math.floor(z/B),L=[];
  for(var a=-rad;a<=rad;a++)for(var b=-rad;b<=rad;b++){var tx=bx+a,tz=bz+b,x0=tx*B,z0=tz*B;
   var d=Math.hypot(Math.max(x0-x,0,x-x0-B),Math.max(z0-z,0,z-z0-B));if(d>GEO_SIDE)continue;
   var key=tx*65536+tz,e=M.get(key);if(!e){e={key:key,tx:tx,tz:tz,x0:x0,z0:z0};M.set(key,e)}L.push(e)}
  per.push(L)}
 return {m:M,per:per,step:STEP}}
/* Häuser je Block */
function geoHouses(D){
 var r=D.r,see=isGfxGpxSee(r),fp=geoFootprintsOn(r),SP=see&&!fp?bzProps(r):r.sp,B=geoBSize();D.hs=new Map();
 for(var i=0;i<r.n;i++){var sp=SP[i];if(!sp)continue;
  for(var q=0;q<sp.length;q++){var s=sp[q];if(s.t!=='bzhaus'&&s.t!=='chalet'&&s.t!=='house')continue;
   /* Auf Grundriss-Routen nur die OSM-Gebäude, keine Sprite-Häuser der Basisroute. */
   if(fp&&!(s.rb&&s.poly&&s.poly.length>=3))continue;
   /* Echte OSM-Grundrisse an Weltkoordinaten */
   if(s.rb&&s.poly&&s.poly.length>=3){
    var wx=s.wx,wz=s.wz,key=Math.floor(wx/B)*65536+Math.floor(wz/B),L=D.hs.get(key);if(!L)D.hs.set(key,L=[]);
    L.push({i:i,x:wx,z:wz,w:s.w||10,fl:s.fl||2,off:s.x,a:0,seed:s.seed||i*13,poly:s.poly,hh:s.hh||s.fl*2.85,kind:s.kind||0,rb:1});
    continue}
   var x=s.x;if(Math.abs(x)<13)x=(x<0?-1:1)*13;
   var w=s.w||(8+hash(i*3.1+x)*4),fl=s.fl||2;
   var C=rpos(r,i),R0=rright(r,i),wx=C[0]+R0[0]*x,wz=C[2]+R0[2]*x;
   if(houseOnOtherRoad1651(r,i,x,Math.max(10,w*.7)))continue;
   var key=Math.floor(wx/B)*65536+Math.floor(wz/B),L=D.hs.get(key);if(!L)D.hs.set(key,L=[]);
   L.push({i:i,x:wx,z:wz,w:w,fl:fl,off:x,a:Math.atan2(R0[2],-R0[0])+Math.PI/2+(hash(i*9.7+x)-.5)*.35,seed:i*13+Math.round(x)})}}}

/* ---------- Himmel (CC0-HDRI, log-kodiert als JPEG) ---------- */
function geoSkyLoad(){
 if(GEO.skySt||!window.THREE||!GEO.on||location.protocol==='file:'||typeof fetch!=='function')return;GEO.skySt=1;
 Promise.all([fetch('./assets/geo/sky.json').then(function(r){return r.json()}),geoImg('./assets/geo/sky.jpg')]).then(function(a){
  var TH=window.THREE,t=new TH.Texture(a[1]);t.wrapS=TH.RepeatWrapping;t.wrapT=TH.ClampToEdgeWrapping;t.minFilter=TH.LinearFilter;t.magFilter=TH.LinearFilter;t.generateMipmaps=false;t.flipY=false;t.needsUpdate=true;
  GEO.sky={t:t,J:a[0]};GEO.skySt=2},function(){GEO.skySt=3})}

/* ---------- Shader ---------- */
var GEO_PREC='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
var GEO_COMMON='uniform vec3 uSun;uniform vec3 uSunC;uniform vec3 uAmb;uniform vec3 uHz;uniform float uHaze;uniform float uExp;'
+'vec3 lin(vec3 c){return c*c;}'
+'vec3 aces(vec3 x){x*=uExp;return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0);}'
+'vec3 srgb(vec3 x){return sqrt(x)*(1.03-0.03*x);}'
+'float hazeF(float d,float y){float f=1.0-exp(-max(d-30.0,0.0)/uHaze);return f*(1.0-0.4*smoothstep(1200.0,2800.0,y));}';
var GEO_PROJ='vec4 proj(vec3 w){float d=length(w);if(d>1200.0)w*=(1200.0+1800.0*(1.0-exp(-(d-1200.0)/5000.0)))/d;return uVP*vec4(w,1.0);}';
var GEO_DITH='float dith(){return fract(dot(floor(gl_FragCoord.xy),vec2(0.7548777,0.5698403)));}';
/* Licht je Ecke: Diffuslicht + Umgebungslicht und Dunst; Form gleitet stufenlos in die gröbere Auflösung */
var GEO_VS='attribute vec3 aP;attribute vec3 aN;attribute vec3 aS;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uCam;uniform vec3 uOrtBox;uniform vec4 uMo;'
+GEO_COMMON+GEO_PROJ
+'varying vec3 vW;varying vec2 vO;varying vec3 vL;varying vec3 vH;'
+'void main(){vec3 w=(uM*vec4(aP,1.0)).xyz;float d=length(w);'
+' float m1=smoothstep(uMo.x,uMo.y,d),m2=smoothstep(uMo.z,uMo.w,d);w.y+=mix(aS.y*m1,aS.z,m2);'
+' vW=w+uCam;vO=(vW.xz-uOrtBox.xy)/uOrtBox.z;'
+' float ndl=max(dot(aN,uSun),0.0);vL=uAmb*(0.6+0.4*aN.y)+uSunC*ndl*aS.x;'
+' vH=vec3(hazeF(d,vW.y),d,1.0-aN.y);gl_Position=proj(w);}';
var GEO_SHADOW='uniform sampler2D uShad;uniform vec3 uShBox;'
+'float shadAt(vec3 p){vec2 q=(p.xz-uShBox.xy)/uShBox.z;if(q.x<0.02||q.y<0.02||q.x>0.98||q.y>0.98)return 1.0;'
+' float e=smoothstep(0.02,0.15,min(min(q.x,q.y),1.0-max(q.x,q.y)));return 1.0-texture2D(uShad,q).r*e;}';
var GEO_ORT='uniform sampler2D uOrt;uniform float uLow;'
+'float lu(vec3 c){return dot(c,vec3(0.2126,0.7152,0.0722));}'
/* Schlagschatten im Orthofoto anheben, sonst wird doppelt schattiert */
+'vec3 ortC(vec3 o,float l){float dk=(1.0-smoothstep(0.04,0.14,l))*(1.0-uLow);'
+' float f=mix(1.0,0.11/max(l,0.02),0.6*dk);vec3 c=mix(vec3(l*f),o*f,mix(0.2,1.1,smoothstep(0.03,0.14,l)));'
+' return max(c*mix(vec3(1.0),vec3(1.08,1.03,0.88),dk)*0.95+0.008*dk,vec3(0.015));}';
var GEO_LHEAD=GEO_PREC+'varying vec3 vW;varying vec2 vO;varying vec3 vL;varying vec3 vH;'+GEO_COMMON+GEO_ORT;
var GEO_LTAIL=' c=mix(c,uHz,vH.x);gl_FragColor=vec4(srgb(aces(c)),1.0);}';
var GEO_FAR_BODY=' vec3 c=texture2D(uOrt,vO).rgb;c=ortC(c,lu(c))*vL;'+GEO_LTAIL;
var GEO_NEAR_HEAD=GEO_SHADOW+'uniform sampler2D uGrass;uniform sampler2D uGrassN;uniform sampler2D uRock;';
var GEO_NEAR_BODY=' vec3 o=texture2D(uOrt,vO).rgb;o=ortC(o,lu(o));float l=lu(o);vec3 L=vL;float d=vH.y;vec2 q=vW.xz;'
+' float green=clamp((o.g-o.r)/(o.g+0.01)*4.0+0.35+(o.g-o.b)/(o.g+0.01)*1.5,0.0,1.0);'
+' float rk=texture2D(uRock,(q+vW.y*0.8)*0.11).g/0.338;'
+' vec2 q2=vec2(q.x*0.8+q.y*0.6,q.y*0.8-q.x*0.6);float gr=texture2D(uGrass,q*0.16).g/0.169;'
+' float big=texture2D(uGrass,q2*0.017+0.31).g/0.169;'
+' float rock=clamp(0.95-green*1.2+smoothstep(0.25,0.6,vH.z)*0.5+(big-1.0)*0.8,0.0,1.0);rock=smoothstep(0.3,0.75,mix(rock,rock*0.5,uLow));'
+' float snow=smoothstep(0.45,0.7,l)*smoothstep(1900.0,2400.0,vW.y);'
+' vec3 mead=mix(vec3(0.075,0.105,0.03),vec3(0.14,0.14,0.06),clamp(big-0.4,0.0,1.0))*clamp(1.0+(gr-1.0)*0.9,0.7,1.35);'
+' vec3 det=mix(mead,vec3(0.19,0.18,0.165)*clamp(1.0+(rk-1.0)*1.5,0.45,1.7),rock);det=mix(det,vec3(0.7,0.72,0.76)*(0.9+0.1*gr),snow);'
+' vec3 hue=clamp(o/(l+0.01),0.75,1.3);det*=mix(vec3(1.0),hue,0.45)*mix(0.75,1.3,smoothstep(0.05,0.35,l));'
+' float k=1.0-smoothstep(40.0,280.0,d);'
+' vec3 alb=mix(o,det,k*mix(0.85,0.7,uLow));'
+' float f=1.0-smoothstep(40.0,140.0,d);vec2 tn=texture2D(uGrassN,q*0.35).xy*2.0-1.0;L*=1.0+(tn.x*uSun.x-tn.y*uSun.z)*0.8*f;'
+' L*=mix(1.0,shadAt(vW),0.85);'
+' vec3 c=alb*L;'+GEO_LTAIL;
function geoLandFS(near,fade){var h=GEO_LHEAD+(near?GEO_NEAR_HEAD:'')+(fade?'uniform float uFade;'+GEO_DITH:'');
 return h+'void main(){'+(fade?'if(dith()>uFade)discard;':'')+(near?GEO_NEAR_BODY:GEO_FAR_BODY)}
/* Instanzen: Modelle und Impostors, komplementär überblendet */
var GEO_INS_VS='attribute vec3 aP;attribute vec3 aN;attribute vec3 aC;attribute vec4 iA;attribute vec4 iB;attribute vec4 iC;'
+'uniform mat4 uVP;uniform vec3 uCam;uniform vec2 uLod;uniform float uNow;uniform float uImp;'+GEO_COMMON+GEO_PROJ
+'varying vec3 vC;varying vec2 vU;varying vec3 vF;varying float vK;'
+'void main(){vec3 p=aP*vec3(iB.x,iB.y,iB.x);float cs=cos(iA.w),sn=sin(iA.w);p=vec3(p.x*cs+p.z*sn,p.y,-p.x*sn+p.z*cs);'
+' if(uImp>0.5){vec2 hv=uCam.xz-iA.xz;hv/=max(length(hv),0.001);p=vec3(hv.y*aP.x*iB.x,aP.y*iB.y,-hv.x*aP.x*iB.x);}'
+' vec3 o=iA.xyz-uCam;float d=length(o);'
+' float lod=smoothstep(uLod.x,uLod.y,d);float age=clamp((uNow-iB.w)/1.2,0.0,1.0)*(1.0-smoothstep(iB.z-400.0,iB.z,d));'
+' vF=vec3(lod,age,hazeF(d,iA.y));vU=uImp>0.5?aN.xy:vec2(aP.x+aP.z,aP.y)*0.6;vK=iC.w;'
+' if(uImp>0.5){vC=srgb(aces(vec3(0.08)*(uAmb*0.8+uSunC*0.38)*iC.rgb))/sqrt(vec3(0.1));}'
+' else{vec3 n=vec3(aN.x*cs+aN.z*sn,aN.y,-aN.x*sn+aN.z*cs);float ndl=max(dot(n,uSun),0.0);'
+'  vC=aC*iC.rgb*(uAmb*(0.55+0.45*n.y)+uSunC*ndl);}'
+' gl_Position=age<=0.0?vec4(2.0,2.0,2.0,1.0):proj(o+p);}';
var GEO_INS_FS=GEO_PREC+'varying vec3 vC;varying vec2 vU;varying vec3 vF;varying float vK;'+GEO_COMMON+GEO_DITH
+'uniform sampler2D uLeafA;void main(){float n=dith();if(n<vF.x||n>vF.y)discard;float g=texture2D(uLeafA,vU).g;gl_FragColor=vec4(srgb(aces(mix(vC*clamp(0.55+g*2.6,0.6,1.4),uHz,vF.z))),1.0);}';
var GEO_IMP_FS=GEO_PREC+'varying vec3 vC;varying vec2 vU;varying vec3 vF;varying float vK;'+GEO_DITH
+'uniform sampler2D uImpT;uniform vec3 uHzD;void main(){float n=dith();if(n>=vF.x||n>vF.y)discard;vec4 t=texture2D(uImpT,vec2((vU.x+vK)/6.0,vU.y));if(t.a<0.45)discard;'
+' gl_FragColor=vec4(mix(t.rgb*vC,uHzD,vF.z),1.0);}';
var GEO_SKY_VS='attribute vec2 aS;uniform mat4 uInv;varying vec3 vDir;void main(){vec4 p=uInv*vec4(aS,1.0,1.0);vDir=p.xyz/p.w;gl_Position=vec4(aS,0.9999,1.0);}';
var GEO_SKY_FS=GEO_PREC+'varying vec3 vDir;uniform sampler2D uSky;uniform vec2 uRange;uniform float uRot;uniform vec3 uTintSky;uniform float uOver;'
+GEO_COMMON
+'void main(){vec3 d=normalize(vDir);float az=atan(d.z,d.x)+uRot;float el=asin(clamp(d.y,0.0,1.0));'
+' vec2 uv=vec2(fract(az/6.2831853),1.0-el/1.5707963);uv.y=clamp(uv.y,0.002,0.995);'
+' vec3 s=exp2(texture2D(uSky,uv).rgb*uRange.y+uRange.x)*uTintSky;'
+' s=mix(s,uHz,uOver);s=mix(uHz,s,smoothstep(-0.02,0.10,d.y));'
+' gl_FragColor=vec4(srgb(aces(s)),1.0);}';

function geoUni(){var z=[0,0,0];return [['uSun',[0,1,0]],['uSunC',z],['uAmb',z],['uHz',z],['uHaze',8000],['uExp',1]]}
/* v0.17.9: Detailtextur mit Anisotropie und trilinearer Mip-Filterung (wie GPX-Gfx) */
function geoDetail(t,lin){if(!t)return null;var TH=window.THREE,c=t.clone();c.source=new TH.Source(t.image);if(lin)c.colorSpace=TH.NoColorSpace;
 c.anisotropy=Math.min(8,(G.R&&G.R.capabilities&&G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||4);
 c.minFilter=TH.LinearMipmapLinearFilter;c.magFilter=TH.LinearFilter;c.generateMipmaps=true;c.needsUpdate=true;return c}
function geoMats(){
 if(GEO.mats)return GEO.mats;if(!GFXGPX.ready||!GFXGPX.tex.grass||!GFXGPX.mats||!G.ok)return null;
 var TH=window.THREE,tx=GFXGPX.tex;
 var none=new TH.DataTexture(new Uint8Array([0,0,0,255]),1,1);none.needsUpdate=true;GEO.none=none;
 var grass=geoDetail(tx.grass),rock=geoDetail(tx.rock)||grass,gn=geoDetail(tx.grassN,1)||grass,leaf=grass;GEO.dt={grass:grass,rock:rock,gn:gn,leaf:leaf};
 function lu(){return t3Uni(geoUni().concat([['uM',m4()],['uVP',m4()],['uCam',[0,0,0]],['uOrt',grass],['uOrtBox',[0,0,1]],['uGrass',grass],['uGrassN',gn],['uRock',rock],['uLow',0],['uShad',none],['uShBox',[0,0,1]],['uFade',1],['uMo',[1e7,2e7,3e7,4e7]]]))}
 function iu(imp){return t3Uni(geoUni().concat([['uVP',m4()],['uCam',[0,0,0]],['uLod',[GEO_LOD0,GEO_LOD1]],['uNow',0],['uImp',imp],['uLeafA',leaf],['uImpT',none],['uHzD',[0,0,0]]]))}
 geoTemplates();
 var iu0=iu(1);iu0.uImpT.value=GEO.impT;
 GEO.mats={near:t3Mat(GEO_VS,geoLandFS(1,0),lu()),nearF:t3Mat(GEO_VS,geoLandFS(1,1),lu()),far:t3Mat(GEO_VS,geoLandFS(0,0),lu()),farF:t3Mat(GEO_VS,geoLandFS(0,1),lu()),
  ins:t3Mat(GEO_INS_VS,GEO_INS_FS,iu(0)),imp:t3Mat(GEO_INS_VS,GEO_IMP_FS,iu0),
  sky:t3Mat(GEO_SKY_VS,GEO_SKY_FS,t3Uni(geoUni().concat([['uInv',m4()],['uSky',none],['uRange',[-6,10]],['uRot',0],['uTintSky',[1,1,1]],['uOver',0]])))};
 ['near','nearF','far','farF'].forEach(function(k){GEO.mats[k].side=TH.BackSide});
 GEO.mats.sky.depthWrite=false;GEO.mats.sky.depthFunc=TH.LessEqualDepth;
 geoPatchProps();return GEO.mats}

/* ---------- Strasse, Häuser und Objekte ----------
   Die Materialfarben aus 32/33 werden beim Bau in die Ecken gerechnet; pro Pixel bleibt eine Detailstruktur. */
var GEO_PROP_VS='attribute vec3 aP;attribute vec3 aC;attribute vec4 aT;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uCam;uniform float uDark;'
+GEO_COMMON+GEO_PROJ
+'varying vec3 vC;varying vec4 vT;varying vec3 vW;varying vec2 vF;'
+'void main(){vec3 w=(uM*vec4(aP,1.0)).xyz;float d=length(w);vW=w+uCam;vC=aC*uDark;vT=aT;vF=vec2(d,hazeF(d,vW.y));gl_Position=proj(w);}';
var GEO_PROP_HEAD=GEO_PREC+'varying vec3 vC;varying vec4 vT;varying vec3 vW;varying vec2 vF;uniform sampler2D uDet;uniform sampler2D uCob;uniform vec3 uCobAvg;'+GEO_COMMON+GEO_SHADOW+GEO_DITH+'uniform float uFade;uniform vec2 uLod;';
var GEO_PROP_BODY=' vec2 q=mix(vW.xz*mix(0.8,0.5,vT.y),vec2((vW.x+vW.z)*0.45,vW.y*0.6),vT.z);vec3 t=texture2D(uDet,q).rgb;'
+' float g=mix(t.r,t.g,vT.y);float fade=1.0-smoothstep(60.0,260.0,vF.x);'
+' vec3 c=vC*mix(1.0,0.2+g*1.6,vT.x*fade);'
+' if(vT.w>0.5){vec2 uv=vW.xz*0.625;vec3 cob=texture2D(uCob,uv).rgb;'
+'  float fw=max(fwidth(uv.x),fwidth(uv.y));float det=1.0-smoothstep(0.018,0.11,fw);'
+'  float df=1.0-smoothstep(14.0,52.0,vF.x);'
+'  c=mix(uCobAvg,cob,det*df);}'
+' c*=mix(1.0,shadAt(vW),0.8);c=mix(c,uHz,vF.y);gl_FragColor=vec4(srgb(aces(c)),1.0);}';
function geoInvAces(y){y=Math.min(y,.98);var a=2.51-2.43*y,b=.03-.59*y,c=-.14*y;return (-b+Math.sqrt(Math.max(b*b-4*a*c,0)))/(2*a)}
/* Detailatlas: R Asphalt/Wand, G Kies */
function geoDetTex(){
 var tx=GFXGPX.tex,S=256,c=document.createElement('canvas');c.width=c.height=S;var x=c.getContext('2d',{willReadFrequently:true});
 function chan(t){x.drawImage(t.image,0,0,S,S);var d=x.getImageData(0,0,S,S).data,o=new Float32Array(S*S),m=0;
  var m2=0;for(var i=0;i<S*S;i++){o[i]=d[i*4+1];m+=o[i];m2+=o[i]*o[i]}m/=S*S;var sd=Math.sqrt(Math.max(1,m2/(S*S)-m*m));for(i=0;i<S*S;i++)o[i]=(o[i]-m)/sd;return o}
 var a=chan(tx.asp||tx.grass),r=chan(tx.rock||tx.grass),out=new Uint8Array(S*S*4);
 for(var i=0;i<S*S;i++){var X=i%S,Y=i/S|0,n=hash(X*1.7+Y*313.1),peb=hash((X>>2)*7.1+(Y>>2)*91.3);
  out[i*4]=clamp((.5+a[i]*.14+(n-.5)*.12)*255,0,255);
  out[i*4+1]=clamp((.5+r[i]*.12+(n-.5)*.22+(peb>.75?.16:peb<.2?-.12:0))*255,0,255);out[i*4+3]=255}
 var TH=window.THREE,t=new TH.DataTexture(out,S,S);t.wrapS=t.wrapT=TH.RepeatWrapping;t.generateMipmaps=true;t.minFilter=TH.LinearMipmapNearestFilter;t.magFilter=TH.LinearFilter;t.needsUpdate=true;return t}
/* Nachbildung der Materialfarben des bisherigen Shaders */
function geoPropBuf(A,see){
 var n=A.length/7,O=new Float32Array(n*10),cache={};
 for(var v=0;v<n;v++){var s=v*7,o=v*10,r=A[s+3],g=A[s+4],b=A[s+5],m=A[s+6],key=r+','+g+','+b+','+m,C=cache[key];
  if(!C)C=cache[key]=geoPropCol(r,g,b,m,see);
  O[o]=A[s];O[o+1]=A[s+1];O[o+2]=A[s+2];O[o+3]=C[0];O[o+4]=C[1];O[o+5]=C[2];O[o+6]=C[3];O[o+7]=C[4];O[o+8]=C[5];O[o+9]=C[6]||0}
 return {geo:t3Geo(O,10,[['aP',3],['aC',3],['aT',4]]),n:n}}
function geoPropCol(r,g,b,m,see){
 var lum=.3*r+.59*g+.11*b,c=[r,g,b],own=0,flat=0,vert=0,amp=0,grv=0,cob=0,gr=g-Math.max(r,b);
 var mix=function(a,bb,t){return [a[0]+(bb[0]-a[0])*t,a[1]+(bb[1]-a[1])*t,a[2]+(bb[2]-a[2])*t]},mul=function(a,bb){return [a[0]*bb[0],a[1]*bb[1],a[2]*bb[2]]};
 if(m>=.95){flat=1;c=lum>.82?[1.45,1.45,1.45]:mul(c,[1.22,1.12,.95]);m=-1}
 else if(m<.05){if(gr>.045)m=.22;else if(lum<.46&&b>=r*.92)m=.12;else if(lum>.78&&Math.abs(r-g)<.08)m=.92;else if(lum>.42&&Math.abs(r-g)<.08)m=.87;else if(r>g*1.15&&r>.35&&g<.55)m=.42;else if(r>.4&&g>.3&&b<.35)m=.62;else if(lum>.35)m=.52}
 if(m>.38&&m<.68||m>.78&&m<.85)vert=1;
 var L=function(a,bb,t){return a+(bb-a)*t};
 if(m>.35&&m<.37){own=1;c=sh([.56,.51,.44],1.15*r);amp=1;grv=1}
 else if(m>.75&&m<.77){own=1;c=sh(c,.99)}
 else if(m>.14&&m<.16){cob=1;c=sh(mix([.40,.38,.34],[.32,.30,.27],.4),L(.92,1.06,lum));amp=1.05;grv=.45}
 else if(m>.08&&m<.18){c=see?sh(mix([.52,.53,.54],[.353,.349,.311],.78),L(1.05,1.32,lum)*1.18):sh(mix([.38,.39,.4],[.285,.281,.253],.72),L(.92,1.12,lum)*1.1);amp=.9}
 else if(m>.18&&m<.28){c=sh(mix(c,[.073,.183,.024],.92),L(.88,1.15,lum));amp=.6;grv=1}
 else if(m>.38&&m<.48){c=sh(mul([.163,.136,.089],[1.25,.92,.78]),1.03);amp=.5}
 else if(m>.48&&m<.58){c=sh(mul([.435,.392,.336],mix([.92,.92,.92],c,.42)),1.19);amp=.25}
 else if(m>.58&&m<.68){c=mul([.101,.03,.004],mix([1.05,1.05,1.05],c,.38))}
 else if(m>.68&&m<.78){c=mix([.74,.76,.78],c.map(function(v){return Math.max(v,.55)}),.55).map(function(v){return clamp(v*(1.05+lum*.12),.58,.9)})}
 else if(m>.85&&m<.9){c=sh(mul(mix([.86,.85,.83],[.40,.34,.27],.5),mix(c,[1,1,1],.55)),L(1.05,1.22,lum));amp=.5}
 var ndl=vert?.55:SUN10[1],hemi=vert?.6:1,dk=see?BZ_EXPOSURE*.9:1;
 var lit=flat?dk*(.62*hemi+.55*ndl+.42):dk*(.38*hemi+.62*ndl+.14);
 c=sh(c,own?dk:lit);
 var k=flat?.42:.78;
 var out=c.map(function(v){var o=clamp(v/(v+k),0,1);return geoInvAces(o*o)});
 return [out[0],out[1],out[2],amp,grv,vert,cob]}
function geoPatchProps(){
 if(GEO.prop)return;
 var det=GEO.detT=geoDetTex(),cob=(typeof roadCobTex==='function'&&roadCobTex())||det;
 var cobAvg=(typeof ROAD_COB_AVG!=='undefined'&&ROAD_COB_AVG)||[0.35,0.34,0.30];
 function mk(pre){return t3Mat(GEO_PROP_VS,GEO_PROP_HEAD+'void main(){'+pre+GEO_PROP_BODY,t3Uni(geoUni().concat([['uM',m4()],['uVP',m4()],['uCam',[0,0,0]],['uDark',1],['uDet',det],['uCob',cob],['uCobAvg',cobAvg],['uShad',GEO.none],['uShBox',[0,0,1]],['uFade',1],['uLod',[GEO_LOD0,GEO_LOD1]]])))}
 /* Strasse läuft stufenlos in die Fernfarbe aus, Häuser in Impostors */
 GEO.prop={main:t3ToGlsl3(mk('')),fade:t3ToGlsl3(mk('if(dith()>uFade)discard;')),lod:t3ToGlsl3(mk('float dz=dith();if(dz>uFade||dz<smoothstep(uLod.x,uLod.y,vF.x))discard;'))};
 GEO.prop.lite=t3Mat('attribute vec3 aP;attribute vec3 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uCam;uniform float uDark;'+GEO_COMMON+GEO_PROJ
  +'varying vec3 vC;void main(){vec3 w=(uM*vec4(aP,1.0)).xyz;vC=srgb(aces(mix(aC*uDark,uHz,hazeF(length(w),w.y+uCam.y))));gl_Position=proj(w);}',
  GEO_PREC+'varying vec3 vC;void main(){gl_FragColor=vec4(vC,1.0);}',
  t3Uni(geoUni().concat([['uM',m4()],['uVP',m4()],['uCam',[0,0,0]],['uDark',1]])));
}

/* ---------- Licht und Wetter ---------- */
function geoEnv(){
 var tod=ENV.tod,wx=ENV.wx,S0=GEO.sky&&GEO.sky.J;
 var over={klar:0,wolkig:.45,regen:.8,nebel:1}[wx]||0;
 var L={tag:{s:[1.7,1.58,1.4],a:[.36,.40,.46],h:[.62,.74,.92],t:1},morgen:{s:[1.3,1.05,.8],a:[.38,.4,.5],h:[.7,.68,.7],t:.85},
  abend:{s:[1.2,.72,.42],a:[.32,.32,.42],h:[.72,.55,.45],t:.6},nacht:{s:[.10,.13,.22],a:[.07,.09,.15],h:[.03,.04,.07],t:.04}}[tod]||null;
 if(!L)L={s:[1.55,1.45,1.3],a:[.42,.46,.52],h:[.62,.74,.92],t:1};
 var J=S0||null,amb=J?L.a.map(function(v,k){return v*J.amb[k]}):L.a;
 var tint=sh(tod==='abend'?[1,.62,.42]:tod==='morgen'?[1,.85,.75]:tod==='nacht'?[.5,.6,1]:[1,1,1],L.t*1.05);
 var hz=J?J.horizon.map(function(v,k){return v*tint[k]}):L.h;
 if(wx==='nebel'||wx==='regen')hz=(T3.U&&T3.U.uFog||[.8,.85,.9]).map(function(v){return Math.pow(v,2.2)});else if(wx==='wolkig')hz=cmix(hz,[.5,.52,.56],.6);
 return {uSun:SUN10,uSunC:sh(L.s,1-over*.75),uAmb:sh(amb,1+over*.35),uHz:hz,hzD:hz.map(geoDisp),uHaze:{klar:9000,wolkig:5500,regen:700,nebel:40}[wx]||9000,uExp:1.0,uTintSky:tint,uOver:over}}
function geoApplyEnv(u){var E=GEO.E||geoEnv();for(var k in E)u[k]=E[k];u.uHzD=E.hzD;
 var S=GEO.sh;if(S&&S.t&&(ENV.tod!=='nacht')){u.uShad=S.t;u.uShBox=S.box}else{u.uShad=GEO.none;u.uShBox=[0,0,1]}return u}

/* ---------- Modelle für die Instanzierung ---------- */
var GEO_KINDS=['pine','fir','tree','bush','rock','house'];
function geoLinC(c){return [c[0]*c[0]*.8,c[1]*c[1]*.8,c[2]*c[2]*.8]}
/* three-Ecken in ein Mesh mit weichen Normalen (Position, Normale, lineare Farbe) */
function geoTpl(A,soft,ctr){
 var out=[],h=0,rad=0;
 for(var v=0;v<A.length;v+=21){var p=[[A[v],A[v+1],A[v+2]],[A[v+7],A[v+8],A[v+9]],[A[v+14],A[v+15],A[v+16]]];
  var ux=p[1][0]-p[0][0],uy=p[1][1]-p[0][1],uz=p[1][2]-p[0][2],wx=p[2][0]-p[0][0],wy=p[2][1]-p[0][1],wz=p[2][2]-p[0][2];
  var nx=uy*wz-uz*wy,ny=uz*wx-ux*wz,nz=ux*wy-uy*wx,l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l;
  for(var k=0;k<3;k++){var q=p[k],cx=q[0]-(ctr?ctr[0]:0),cy=q[1]-(ctr?ctr[1]:q[1]*.9),cz=q[2]-(ctr?ctr[2]:0),cl=Math.hypot(cx,cy,cz)||1;
   var fx=nx,fy=ny,fz=nz;if(fx*cx+fy*cy+fz*cz<0){fx=-fx;fy=-fy;fz=-fz}
   var mx=fx*(1-soft)+cx/cl*soft,my=fy*(1-soft)+cy/cl*soft,mz=fz*(1-soft)+cz/cl*soft,ml=Math.hypot(mx,my,mz)||1,o=v+k*7,c=geoLinC([A[o+3],A[o+4],A[o+5]]);
   out.push(q[0],q[1],q[2],mx/ml,my/ml,mz/ml,c[0],c[1],c[2]);h=Math.max(h,q[1]);rad=Math.max(rad,Math.hypot(q[0],q[2]))}}
 var lo=1e9;for(v=1;v<out.length;v+=9)lo=Math.min(lo,out[v]);for(v=1;v<out.length;v+=9)out[v]-=lo;
 return {base:new Float32Array(out),n:out.length/9,h:h-lo,r:rad}}
function geoUnBz(A){for(var v=0;v<A.length;v+=7)if(A[v+6]===BZ_FLAT)for(var k=3;k<6;k++)A[v+k]=A[v+k]/(.8+A[v+k])}
function geoTemplates(){
 if(GEO.tpl)return GEO.tpl;var T=[],A;
 function add(A,soft,c){T.push(geoTpl(A,soft,c))}
 /* Fichten aus den CC0-Modellen */
 [[GFXGPX_PINE_POS,GFXGPX_PINE_IDX,GFXGPX_PINE_WOOD],[GFXGPX_PINE2_POS,GFXGPX_PINE2_IDX,GFXGPX_PINE2_WOOD]].forEach(function(M,mi){A=[];var P=M[0],I=M[1];
  for(var i=0;i<I.length;i+=3){var i0=i,pts=[0,1,2].map(function(o){var k=I[i+o]*3;var w0=i0<M[2]*3?.55:.9;return [P[k]*w0,P[k+1]*1.6,P[k+2]*w0]}),wood=i<M[2]*3&&pts[0][1]<.9,y=pts[0][1]/5.4;
   tri(A,pts[0],pts[1],pts[2],wood?[.36,.25,.16]:cmix([.10,.22,.11],[.20,.36,.15],clamp(y+hash(i)*.15,0,1)))}
  /* Krone an der Spitze schliessen */
  var tp=Math.max.apply(null,A.filter(function(_,q){return q%7===1}))+.25;
  for(var k=0;k<8;k++){var a0=k/8*6.283+mi,a1=(k+1)/8*6.283+mi;tri(A,[0,tp,0],[Math.cos(a0)*.32,tp-.9,Math.sin(a0)*.32],[Math.cos(a1)*.32,tp-.9,Math.sin(a1)*.32],[.18,.32,.14])}
  add(A,.45)});
 A=[];bzTree(A,0,0,0,1,4,true,true);geoUnBz(A);add(A,.75,[0,3.3,0]);
 A=[];bushGpx123(A,[0,0,0],1.4,.4);add(A,.8,[0,.2,0]);
 A=[];for(var k=0;k<8;k++){var r0=function(i,lv){i%=8;var a=i/8*6.283,rr=[1,1.08,.62][lv]*(.8+hash(i*3.1+lv)*.4);return [Math.cos(a)*rr,[0,.45,.95][lv]+(lv?hash(i+lv*7)*.15:0),Math.sin(a)*rr*.82]};
  var c=sh([.62,.58,.52],.85+hash(k*5.3)*.3);qd(A,r0(k,0),r0(k+1,0),r0(k+1,1),r0(k,1),c);qd(A,r0(k,1),r0(k+1,1),r0(k+1,2),r0(k,2),sh(c,1.1));tri(A,r0(k,2),r0(k+1,2),[.1,1.1,0],sh(c,1.15))}
 add(A,.35,[0,.3,0]);
 /* Haus-Impostor in Einheitsgrösse 1 x 1 */
 A=[];qd(A,[-.45,0,0],[.45,0,0],[.45,.62,0],[-.45,.62,0],[.78,.7,.6]);tri(A,[-.55,.62,0],[.55,.62,0],[0,1,0],[.36,.3,.26]);
 var hs=geoTpl(A,0);
 GEO.tpl=T;GEO.impT=geoImpAtlas(T.concat([hs]));
 var imp=[];[[-.5,0,0,0],[.5,0,1,0],[.5,1,1,1],[-.5,0,0,0],[.5,1,1,1],[-.5,1,0,1]].forEach(function(q){imp.push(q[0],q[1],0,q[2],q[3],0,1,1,1)});
 GEO.impM={base:new Float32Array(imp),n:6,h:1,r:.5};return T}
/* Impostor-Atlas: Seitenansicht jedes Modells */
function geoImpAtlas(L){
 var S=128,c=document.createElement('canvas');c.width=S*6;c.height=S;var x=c.getContext('2d');
 L.forEach(function(m,mi){var b=m.base,order=[];for(var v=0;v<b.length;v+=27)order.push(v);order.sort(function(p,q){return b[p+2]-b[q+2]});
  var w=mi===5?.55:m.r;m.iw=w*2;
  order.forEach(function(v){var l=.75+.5*Math.max(0,b[v+3]*-.4+b[v+4]*.7+b[v+5]*.5);
   x.fillStyle='rgb('+Math.min(255,Math.sqrt(b[v+6]/.8)*255*l)+','+Math.min(255,Math.sqrt(b[v+7]/.8)*255*l)+','+Math.min(255,Math.sqrt(b[v+8]/.8)*255*l)+')';x.strokeStyle=x.fillStyle;x.lineWidth=1;
   x.beginPath();for(var k=0;k<3;k++){var o=v+k*9,px=mi*S+S/2+b[o]/w*(S/2-2),py=S-b[o+1]/m.h*(S-2);k?x.lineTo(px,py):x.moveTo(px,py)}x.closePath();x.fill();x.stroke()})});
 var t=new window.THREE.CanvasTexture(c);t.minFilter=window.THREE.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t}
/* RGB in transparente Texel ziehen, sonst mischen Mipmaps Schwarz in die Krone */
function geoDilateRgb(d,w,h){
 var src=new Uint8ClampedArray(d),x,y,k,dx,dy,xx,yy,i,hit;
 for(k=0;k<3;k++){
  src.set(d);
  for(y=0;y<h;y++)for(x=0;x<w;x++){i=(y*w+x)*4;if(src[i+3]>8)continue;hit=0;
   for(dy=-1;dy<=1&&!hit;dy++)for(dx=-1;dx<=1;dx++){xx=x+dx;yy=y+dy;if(xx<0||yy<0||xx>=w||yy>=h)continue;
    var j=(yy*w+xx)*4;if(src[j+3]>8){d[i]=src[j];d[i+1]=src[j+1];d[i+2]=src[j+2];hit=1;break}}}}
}
function geoMipCanvas(data,w,h){
 var c=document.createElement('canvas');c.width=w;c.height=h;
 var x=c.getContext('2d'),im=x.createImageData(w,h);im.data.set(data);x.putImageData(im,0,0);return c}
/* Alpha-bewahrende Mipmaps: Farbe nach Alpha gewichten, Alpha = Anteil der Texel über der Schnitt-Schwelle.
   So bleibt die Silhouette auf fernen Stufen erhalten und die Karte füllt sich nicht. */
function geoAlphaMips(TH,src){
 var img=src.image,w=img.width,h=img.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;
 var ctx=cv.getContext('2d');ctx.drawImage(img,0,0);
 var pix=ctx.getImageData(0,0,w,h).data,base=new Uint8Array(w*h*4);base.set(pix);geoDilateRgb(base,w,h);
 var cut=102;
 var levels=[geoMipCanvas(base,w,h)],cw=w,ch=h,cur=base;
 while(cw>1||ch>1){
  var nw=Math.max(1,cw>>1),nh=Math.max(1,ch>>1),nxt=new Uint8Array(nw*nh*4),x,y,ox,oy,sx,sy,i,o,r,g,b,ws,n,aa,cov;
  for(y=0;y<nh;y++)for(x=0;x<nw;x++){r=g=b=ws=n=cov=0;
   for(oy=0;oy<2;oy++)for(ox=0;ox<2;ox++){sx=Math.min(cw-1,x*2+ox);sy=Math.min(ch-1,y*2+oy);i=(sy*cw+sx)*4;aa=cur[i+3];
    r+=cur[i]*aa;g+=cur[i+1]*aa;b+=cur[i+2]*aa;ws+=aa;n++;if(aa>=cut)cov++}
   o=(y*nw+x)*4;if(ws>0){nxt[o]=Math.round(r/ws);nxt[o+1]=Math.round(g/ws);nxt[o+2]=Math.round(b/ws)}
   nxt[o+3]=Math.round(255*cov/Math.max(1,n))}
  geoDilateRgb(nxt,nw,nh);
  levels.push(geoMipCanvas(nxt,nw,nh));cur=nxt;cw=nw;ch=nh}
 /* Neue Textur: die Loader-Textur darf nicht vorher mit GPU-Mipmaps hochgeladen worden sein */
 var t=new TH.CanvasTexture(levels[0]);
 t.mipmaps=levels;t.image=levels[0];
 t.flipY=true;t.colorSpace=TH.NoColorSpace;t.wrapS=t.wrapT=TH.ClampToEdgeWrapping;
 t.magFilter=TH.LinearFilter;t.minFilter=TH.LinearMipmapLinearFilter;t.generateMipmaps=false;t.needsUpdate=true;
 if(src.dispose)src.dispose();
 return t}
/* CC0-Baumfotos (Poly Haven hi_imp_*) wie see/coast/alp – volle Atlas-UVs, nicht 128-px-Silhouette */
function geoLoadHiImp(){
 if(GEO.hiImpReady||GEO.hiImpLoad||!window.THREE||typeof HI_IMP==='undefined')return;
 GEO.hiImpLoad=1;var TH=window.THREE,L=new TH.TextureLoader(),n=0;
 function one(key,file){L.load('./assets/tex/'+file,function(t){
  try{GEO[key]=geoAlphaMips(TH,t)}catch(e){
   t.colorSpace=TH.NoColorSpace;t.wrapS=t.wrapT=TH.ClampToEdgeWrapping;t.generateMipmaps=false;
   t.minFilter=TH.LinearFilter;t.magFilter=TH.LinearFilter;GEO[key]=t}
  if(++n>=2){GEO.hiImpReady=1;geoPhotoReady()}},undefined,function(){GEO.hiImpLoad=0})}
 one('hiA','hi_imp_a_1024.webp');one('hiB','hi_imp_b_1024.webp')}
function geoPhotoReady(){
 GEO.hiImpPaint=1;if(GEO.iv)GEO.iv.key=null;
 if(!GEO.photoPick&&typeof HI_IMP!=='undefined'){
  function cells(kind){return HI_IMP.filter(function(e){return e[0]===kind&&e[7]<=16})}
  GEO.photoPick={pine:cells('pine'),tree:cells('tree')}}
 geoPhotoMat()}
function geoPhotoMat(){
 if(GEO.pmat||!GEO.hiA||!GEO.hiB||!window.THREE)return GEO.pmat;
 var TH=window.THREE,VS='attribute vec2 aP;attribute vec4 iA,iB,iC;uniform mat4 uVP;uniform vec3 uCam;'+GEO_COMMON+GEO_PROJ
  +'varying vec2 vU;varying float vD;varying float vAt;varying float vBr;'
  +'void main(){vec3 b=iA.xyz-uCam;float d=length(b);float lim=iC.z;float s=1.0-smoothstep(lim*0.82,lim,d);'
  +' vec2 to=normalize(b.xz+vec2(1e-4));vec2 rt=vec2(-to.y,to.x);'
  +' vec3 w=b+vec3(rt.x*aP.x*iA.w*s,aP.y*iC.x*s,rt.y*aP.x*iA.w*s);'
  +' vU=iB.xy+vec2(aP.x*0.5+0.5,1.0-aP.y)*iB.zw;vU.y=1.0-vU.y;vD=d;vAt=iC.w;vBr=iC.y;'
  +' gl_Position=s<=0.0?vec4(2.0,2.0,2.0,1.0):proj(w);}';
 var FS=GEO_PREC+'varying vec2 vU;varying float vD;varying float vAt;varying float vBr;uniform sampler2D uA,uB;uniform vec3 uHzD;'
  +GEO_COMMON
  /* Wie hi-gfx-Impostor: Albedo linearisieren, dann beleuchten, srgb nur am Ausgang.
     Harte Alpha-Schwelle auf allen LOD/Mip-Stufen – keine dunkle Restkarte. */
  +'void main(){vec4 t;if(vAt<0.5)t=texture2D(uA,vU);else t=texture2D(uB,vU);'
  +' float cut=0.46-0.06*smoothstep(80.0,320.0,vD);'
  +' if(t.a<cut)discard;'
  +' vec3 a=t.rgb*vec3(0.82,1.14,0.72)*vBr;'
  +' vec3 c=lin(a)*(uAmb*0.88+uSunC*0.58);'
  +' float luma=dot(c,vec3(0.30,0.59,0.11));c=mix(vec3(luma),c,1.45);'
  +' gl_FragColor=vec4(mix(srgb(aces(c)),uHzD,hazeF(vD,0.0)*0.75),1.0);}';
 /* Wie hi-gfx: aP.x in −1…1, damit UV die ganze Atlas-Zelle trifft und die Breite stimmt */
 var g=new TH.InstancedBufferGeometry(),base=new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1]);
 g.setAttribute('aP',new TH.BufferAttribute(base,2));g.setAttribute('position',new TH.BufferAttribute(base,2));
 GEO.photoG={geo:g,cap:0,cnt:0,ib:null};
 GEO.pmat=t3Mat(VS,FS,t3Uni(geoUni().concat([['uVP',m4()],['uCam',[0,0,0]],['uA',GEO.hiA],['uB',GEO.hiB],['uHzD',[0,0,0]]])));
 GEO.pmat.alphaToCoverage=true;GEO.pmat.transparent=false;GEO.pmat.depthWrite=true;
 return GEO.pmat}
function geoPhotoSet(f,n){
 var m=GEO.photoG,TH=window.THREE;if(!m)return;
 if(!m.ib||n>m.cap){m.cap=Math.max(64,Math.ceil(n*1.4));
  var ib=new TH.InstancedInterleavedBuffer(new Float32Array(m.cap*12),12,1);ib.setUsage(TH.DynamicDrawUsage);
  m.geo.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));
  m.geo.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));
  m.geo.setAttribute('iC',new TH.InterleavedBufferAttribute(ib,4,8));
  m.geo.boundingSphere=new TH.Sphere();m.ib=ib}
 m.ib.array.set(f.subarray(0,n*12));m.ib.needsUpdate=true;m.cnt=n;m.geo.instanceCount=n}
function geoPhotoCell(kind,seed){
 var P=GEO.photoPick;if(!P)return null;var list=kind===2?P.tree:P.pine;if(!list||!list.length)return null;
 return list[Math.min(list.length-1,Math.floor(seed*list.length))]||list[0]}
/* Instanzpuffer (12 Floats) */
function geoInstSet(m,f,n){
 var TH=window.THREE;if(!m.geo||n>m.cap){m.cap=Math.max(64,Math.ceil(n*1.4));
  var g=new TH.InstancedBufferGeometry(),bb=new TH.InterleavedBuffer(m.base,9),a=new TH.InterleavedBufferAttribute(bb,3,0);g.setAttribute('aP',a);g.setAttribute('position',a);
  g.setAttribute('aN',new TH.InterleavedBufferAttribute(bb,3,3));g.setAttribute('aC',new TH.InterleavedBufferAttribute(bb,3,6));
  var ib=new TH.InstancedInterleavedBuffer(new Float32Array(m.cap*12),12,1);ib.setUsage(TH.DynamicDrawUsage);
  g.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));g.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));g.setAttribute('iC',new TH.InterleavedBufferAttribute(ib,4,8));
  g.boundingSphere=new TH.Sphere();if(m.geo)m.geo.dispose();m.geo=g;m.ib=ib}
 m.ib.array.set(f.subarray(0,n*12));m.ib.needsUpdate=true;m.cnt=n;m.geo.instanceCount=n}

/* ---------- Gelände-Meshes ---------- */
var GEO_ST=9;
function geoMesh(pos,idx){var g=t3Geo(pos,GEO_ST,[['aP',3],['aN',3],['aS',3]]);g.setIndex(idx instanceof window.THREE.BufferAttribute?idx:new window.THREE.BufferAttribute(idx,1));return {geo:g,n:pos.length/GEO_ST}}
function geoCast(D,x,y,z,steps){
 var sx=SUN10[0],sy=SUN10[1],sz=SUN10[2],l=Math.hypot(sx,sz),vis=1,d=steps;
 for(var k=0;k<6;k++){var h=geoDem(D,x+sx/l*d,z+sz/l*d,1),ry=y+sy/l*d;
  if(h!==null){var m=(ry-h)/(d*.06+2);if(m<1)vis=Math.min(vis,clamp(.55+.45*m,0,1))}
  if(vis<=0)break;d*=2}
 return vis}
function geoEdge(e,i,N){var W=N+1;return e===0?i:e===1?N*W+i:e===2?i*W:i*W+N}
/* Indizes eines Gitters mit Schrittweite st; skip(i,j) lässt Zellen aus */
function geoIdx(N,st,skip){
 var W=N+1,M=N/st,idx=new Uint16Array(M*M*6+M*24),t=0,i,j;
 for(j=0;j<N;j+=st)for(i=0;i<N;i+=st){if(skip&&skip(i,j))continue;var a=j*W+i,b=a+st,c=a+st*W+st,d=a+st*W;idx[t++]=a;idx[t++]=b;idx[t++]=c;idx[t++]=a;idx[t++]=c;idx[t++]=d}
 if(!t)return idx.subarray(0,0);
 for(var e=0;e<4;e++){var o=W*W+e*W;for(i=0;i<N;i+=st){
   if(skip){var qi=e<2?i:e===2?0:N-st,qj=e<2?(e===0?0:N-st):i;if(skip(qi,qj))continue}
   var s0=geoEdge(e,i,N),s1=geoEdge(e,i+st,N),d1=o+i+st,d0=o+i,fl=e===1||e===2;
   idx[t++]=s0;idx[t++]=fl?s1:d1;idx[t++]=fl?d1:s1;idx[t++]=s0;idx[t++]=fl?d1:d0;idx[t++]=fl?d0:d1}}
 return t===idx.length?idx:idx.slice(0,t)}
function geoSharedIdx(N,st){var key=N+':'+st;GEO.gi=GEO.gi||{};return GEO.gi[key]||(GEO.gi[key]=geoIdx(N,st))}
/* Höhe der gröberen Oberfläche (gleiche Diagonale) */
function geoCoarse(P,N,st,i,j){
 var W=N+1,i0=Math.min(N-st,Math.floor(i/st)*st),j0=Math.min(N-st,Math.floor(j/st)*st),u=(i-i0)/st,v=(j-j0)/st,k=j0*W+i0;
 var a=P[k*GEO_ST+1],c=P[(k+st*W+st)*GEO_ST+1];
 if(u>=v){var b=P[(k+st)*GEO_ST+1];return a+u*(b-a)+v*(c-b)}
 var d=P[(k+st*W)*GEO_ST+1];return a+v*(d-a)+u*(c-d)}
/* H2 hat je einen Rand für die Normalen. aS = Sichtbarkeit, Versatz zur halben und zur viertel Auflösung */
function geoGridMesh(H2,N,S,skirt,vis){
 var W=N+1,Q=N+3,T=GEO_ST,P=new Float32Array((W*W+4*W)*T),i,j;
 for(j=0;j<W;j++)for(i=0;i<W;i++){var q=(j+1)*Q+i+1,k=j*W+i,o=k*T,nx=(H2[q-1]-H2[q+1])/(2*S),nz=(H2[q-Q]-H2[q+Q])/(2*S),l=Math.sqrt(nx*nx+1+nz*nz);
  P[o]=i*S;P[o+1]=H2[q];P[o+2]=j*S;P[o+3]=nx/l;P[o+4]=1/l;P[o+5]=nz/l;P[o+6]=vis?vis[k]:1}
 for(j=0;j<W;j++)for(i=0;i<W;i++){o=(j*W+i)*T;P[o+7]=geoCoarse(P,N,2,i,j)-P[o+1];P[o+8]=geoCoarse(P,N,4,i,j)-P[o+1]}
 for(var e=0;e<4;e++)for(i=0;i<W;i++){var s=geoEdge(e,i,N)*T,d=(W*W+e*W+i)*T;P.copyWithin(d,s,s+T);P[d+1]-=skirt}
 var m=geoMesh(P,geoSharedIdx(N,1));m.N=N;m.P=P;m.ix=[m.geo.index];m.lv=0;return m}
function geoSetLod(m,lv){if(m.lv===lv)return m.geo;var I=m.ix[lv]||(m.ix[lv]=new window.THREE.BufferAttribute(geoSharedIdx(m.N,1<<lv),1));m.geo.setIndex(I);m.lv=lv;return m.geo}
function geoTex(T){
 if(T.tex)return T.tex;if(!T.img)return null;var TH=window.THREE,t=new TH.Texture(T.img);
 t.colorSpace=TH.SRGBColorSpace;t.flipY=false;t.wrapS=t.wrapT=TH.ClampToEdgeWrapping;t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;t.needsUpdate=true;
 return T.tex=t}
function geoUpload(t){try{if(t&&G.R.initTexture)G.R.initTexture(t)}catch(e){}}

/* Fern-LOD: Korridor auf Fahrbahnhöhe, Rand so tief, dass die grobe Zelle die Fahrbahn nicht überragt. */
function geoFarSurfH(D,x,z,st,drop){
 var h=geoDem(D,x,z);if(h===null)h=D.r.el[0];
 h=geoWaterCut(D,x,z,h)-(drop||0);
 return geoFarCarve(D,x,z,h,st||32)}
function geoFarY(D,x,z){
 var st=32,gx=Math.floor(x/st),gz=Math.floor(z/st),u=x/st-gx,v=z/st-gz;
 var h00=geoFarSurfH(D,gx*st,gz*st,st,1.5),h10=geoFarSurfH(D,(gx+1)*st,gz*st,st,1.5),h01=geoFarSurfH(D,gx*st,(gz+1)*st,st,1.5),h11=geoFarSurfH(D,(gx+1)*st,(gz+1)*st,st,1.5);
 if(u>=v)return h00+u*(h10-h00)+v*(h11-h10);
 return h00+v*(h01-h00)+u*(h11-h01)}
function geoFarCarve(D,x,z,h,st){
 var hit=geoRoadH(D,x,z),margin=(st||32)*1.6;
 if(hit.d<=geoCorrW(D.r,Math.max(0,hit.i))+margin){
  var corr=geoCorrW(D.r,hit.i),road=hit.e-.03;
  if(hit.d<=corr)h=Math.min(h,road);
  else{var t=clamp((hit.d-corr)/margin,0,1);t=t*t*(3-2*t);var cap=road+(hit.d-corr)*.04;h=Math.min(h,cap+(h-cap)*t)}}
 return geoLegCap(D,x,z,h,margin)}
/* Fernstufen der LOD-Kette. Unter dem Korridor tiefer gelegt. */
var GEO_FARN=[32,48,64];
function geoFarJob(D,T){
 var s=T.lv.size,ox=T.i*s,oz=-(T.j+1)*s,N=GEO_FARN[T.L],st=s/N,Q=N+3,H2=new Float32Array(Q*Q),vis=new Float32Array((N+1)*(N+1)).fill(1),j=-1;
 var drop=[1.5,5,25][T.L],sink=[3,12,50][T.L],B=geoBSize();
 return function(){
  for(var c=0;c<16&&j<=N+1;c++,j++)for(var i=-1;i<=N+1;i++){var x=ox+i*st,z=oz+j*st,h=geoDem(D,x,z);if(h===null)h=geoTileH(T,x,z);
   h=geoWaterCut(D,x,z,h)-drop;
   h=geoFarCarve(D,x,z,h,st);
   H2[(j+1)*Q+i+1]=h}
  if(j<=N+1)return false;
  if(T.L<2)for(var v=0;v<=N;v+=4)for(var u=0;u<=N;u+=4){var vv=geoCast(D,ox+u*st,H2[(v+1)*Q+u+1]+2,oz+v*st,Math.max(32,st));
   for(var b2=0;b2<4&&v+b2<=N;b2++)for(var a2=0;a2<4&&u+a2<=N;a2++)vis[(v+b2)*(N+1)+u+a2]=vv}
  T.mesh=geoGridMesh(H2,N,st,[24,100,250][T.L],vis);T.mesh.ix=[];T.mesh.dirty=[1,1,1];geoUpload(geoTex(T));return true}}

/* Abdeckung durch feinere Stufen: verdeckte Zellen entfallen, nichts sticht durch */
function geoCoverMask(W,T,now){
 var D=W.D,m=T.mesh,box=geoBox(T),ox=box[0],oz=box[1],S=box[2],B=geoBSize(),cells=[],cs=0,cnt=0,key=0,a,b;
 function has(lv,x,z){var s=lv.size,t=lv.k[Math.floor(x/s)*65536+Math.floor(-z/s)];return !!(t&&t.mesh&&geoFade(t,now)>=1)}
 if(T.L===2){cs=D.L[1].size}
 else cs=B;
 var n=S/cs;cells=new Uint8Array(n*n);
 for(b=0;b<n;b++)for(a=0;a<n;a++){var x=ox+(a+.5)*cs,z=oz+(b+.5)*cs,on=0;
  if(T.L>0&&has(D.L[T.L-1],x,z))on=1;
  else if(T.L<2){var bl=W.blocks.get(Math.floor(x/B)*65536+Math.floor(z/B));if(bl&&geoFade(bl,now)>=1)on=1}
  if(on){cells[b*n+a]=1;cnt++;key=(key*31+b*n+a)|0}}
 return {c:cells,n:n,cs:cs,cnt:cnt,key:key+'_'+cnt}}
function geoFarGeo(W,T,lv,now){
 var m=T.mesh;
 if(m.cv!==W.cver){m.cv=W.cver;var mk=geoCoverMask(W,T,now);
  if(!m.cov||m.cov.key!==mk.key){m.cov=mk;m.dirty=[1,1,1]}}
 var I=m.ix[lv],st=1<<lv,N=m.N,cell=T.lv.size/N,M=N/st;
 if(!I){I=m.ix[lv]=new window.THREE.BufferAttribute(new Uint16Array(M*M*6+M*24),1);I.setUsage(window.THREE.DynamicDrawUsage);m.dirty[lv]=1}
 if(m.dirty[lv]){m.dirty[lv]=0;var mk2=m.cov,f=cell/mk2.cs;
  var skip=mk2.cnt?function(i,j){var a0=Math.floor(i*f+1e-6),b0=Math.floor(j*f+1e-6),a1=Math.min(mk2.n-1,Math.ceil((i+st)*f-1e-6)-1),b1=Math.min(mk2.n-1,Math.ceil((j+st)*f-1e-6)-1);
    for(var b=b0;b<=b1;b++)for(var a=a0;a<=a1;a++)if(!mk2.c[b*mk2.n+a])return 0;return 1}:null;
  var ix=geoIdx(N,st,skip);I.array.set(ix);I.used=ix.length;I.needsUpdate=true}
 if(m.geo.index!==I)m.geo.setIndex(I);m.lv=lv;m.geo.setDrawRange(0,I.used);return I.used?m.geo:null}
function geoFreeMesh(m){if(!m)return;
 /* jeder Indexpuffer wird über dispose freigegeben */
 if(m.ix)m.ix.forEach(function(I){if(I){m.geo.setIndex(I);m.geo.dispose()}});else t3Free(m)}

/* Block: Gelände, Vegetation und Häuser */
function geoBlockJob(W,e){
 var D=W.D,N=GEO.n,S=GEO.cell,Q=N+3,bx=e.tx*N,bz=e.tz*N,H2=new Float32Array(Q*Q),j=-1,stage=0,pl;
 var T=geoOwner(D,e.x0+geoBSize()/2,e.z0+geoBSize()/2,0),b={e:e,T:T,ox:e.x0,oz:e.z0};
 return function(){
  if(T&&!T.img){geoOrtho(D,T);if(!T.bad)return null;T=b.T=geoOwner(D,e.x0+1,e.z0+1,T.L+1);return null}
  if(!T)return true;
  if(stage===0){for(var c=0;c<8&&j<=N+1;c++,j++)for(var i=-1;i<=N+1;i++)H2[(j+1)*Q+i+1]=geoVert(D,bx+i,bz+j).y;
   if(j>N+1)stage=1;return false}
  if(stage===1){var vis=new Float32Array((N+1)*(N+1)),g=[];
   for(var v=0;v<=N/8;v++){g[v]=[];for(var u=0;u<=N/8;u++)g[v][u]=geoCast(D,e.x0+u*64,H2[(v*8+1)*Q+u*8+1]+2,e.z0+v*64,32)}
   for(v=0;v<=N;v++)for(u=0;u<=N;u++){var a=Math.min(N/8-1,u>>3),c2=Math.min(N/8-1,v>>3),fu=u/8-a,fv=v/8-c2;vis[v*(N+1)+u]=(g[c2][a]*(1-fu)+g[c2][a+1]*fu)*(1-fv)+(g[c2+1][a]*(1-fu)+g[c2+1][a+1]*fu)*fv}
   b.m=geoGridMesh(H2,N,S,12,vis);geoColors(D,T);geoUpload(geoTex(T));stage=2;return false}
  if(stage===2){pl=geoPlantJob(W,b);stage=3;return false}
  return pl()}}

/* Geländehöhe an einem Weltpunkt einschliesslich Böschung */
function geoGroundY(D,x,z){
 var m=geoNearY(D,x,z),F=geoFarAt(D,x,z);if(!F||F[0]>80*80)return m;
 var h=geoRoadH(D,x,z);if(h.d>15)return m;
 var y=gfxGpxWorldY(D.r,h.i,x,z);return y===null?m:y}
function geoSlope(D,x,z){var s=4;return Math.hypot(geoNearY(D,x+s,z)-geoNearY(D,x-s,z),geoNearY(D,x,z+s)-geoNearY(D,x,z-s))/(2*s)}
function geoPlantJob(W,b){
 var D=W.D,r=D.r,e=b.e,B=geoBSize(),see=isGfxGpxSee(r),wet=see||!!D.lakes,T=b.T,O=[],H=[],A=[],ox=e.x0,oz=e.z0;
 /* Häuser */
 var hs=D.hs.get(e.key)||[],BH=null,tg=isGfxGpxRuetschberg(r),fp=geoFootprintsOn(r),Det=fp?[]:null;
 hs.forEach(function(h){var rx=geoRoadH(D,h.x,h.z);if(rx.d<Math.max(9,h.w*.45))return;if(wet&&(geoLake(D,h.x,h.z,rx.y-1)||geoRiv(D,h.x,h.z)))return;
  if(fp){var corr=((r.roadHalf&&r.roadHalf[Math.min(r.n-1,Math.max(0,h.i))])||3.15)+1;if(rx.d<corr)return;
   if(h.poly){for(var qi=0;qi<h.poly.length;qi++){var pr=geoRoadH(D,h.poly[qi][0],h.poly[qi][1]);if(pr.d<corr)return}}}
  var hr=h.w*.4,ys=[[1,1],[1,-1],[-1,1],[-1,-1]].map(function(c){return geoGroundY(D,h.x+c[0]*hr,h.z+c[1]*hr)});if(Math.max.apply(null,ys)-Math.min.apply(null,ys)>(fp&&h.rb?4.4:2.6))return;
  if(!BH){BH=bodenRaster([ox,0,oz]);BH.extra=function(x,z){return geoGroundY(D,x+ox,z+oz)}}
  var n0=A.length,nDet=Det?Det.length:0,px=h.x-ox,pz=h.z-oz,gy=geoGroundY(D,h.x,h.z);
  if(h.rb&&h.poly&&typeof rbFootprintHouse==='function'){
   var poly=h.poly.map(function(p){return [p[0]-ox,p[1]-oz]});
   var roadPt=null;if(rx.i>=0)roadPt=[r.mx[rx.i]-ox,-r.my[rx.i]-oz];
   rbFootprintHouse(A,poly,gy,h.hh||h.fl*2.85,h.seed,Math.abs(h.off)<45?2:Math.abs(h.off)<75?1:0,h.kind||0,roadPt,Det,geoHouseStyle(r,h));
   /* Fenster, Läden und Schalung sitzen mit der Schale und blenden mit dem Prop-LOD aus. */
   var nShell=A.length;if(Det){for(var di=nDet;di<Det.length;di++)A.push(Det[di]);Det.length=nDet}
   /* bodenSetz('haus'): höchste Ecke tragen, Füsse je Punkt 10 cm im Boden – robust bei grossen Grundrissen */
   if(!bodenSetz(A,n0,BH,'house','haus')){A.length=n0;if(Det)Det.length=nDet;return}
   if(Det){for(var dj=nShell;dj<A.length;dj++)Det.push(A[dj]);A.length=nShell}}
  else if(tg&&typeof rbSpriteHouse==='function'){
   var roadS=null;if(rx.i>=0)roadS=[r.mx[rx.i]-ox,-r.my[rx.i]-oz];
   if(!rbSpriteHouse(A,h,r,ox,oz,gy,Math.abs(h.off)<45?2:Math.abs(h.off)<75?1:0,roadS,Det))return;
   var nShellS=A.length;if(Det){for(var si=nDet;si<Det.length;si++)A.push(Det[si]);Det.length=nDet}
   if(!bodenSetz(A,n0,BH,'house','haus')){A.length=n0;if(Det)Det.length=nDet;return}
   if(Det){for(var sj=nShellS;sj<A.length;sj++)Det.push(A[sj]);A.length=nShellS}}
  else{bzHouse(A,[px,gy,pz],h.a,h.w,h.fl,h.seed,Math.abs(h.off)<40?1:0);bzSeatHouse(A,n0,BH)}
  if(A.length===n0&&(!Det||Det.length===nDet))return;
  var lo=1e9,hi=-1e9,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9,v0=n0,v1=A.length;
  if(Det&&Det.length>nDet){v0=nDet;v1=Det.length}
  var src=(Det&&Det.length>nDet)?Det:A;
  for(var v=v0;v<v1;v+=7){lo=Math.min(lo,src[v+1]);hi=Math.max(hi,src[v+1]);x0=Math.min(x0,src[v]);x1=Math.max(x1,src[v]);z0=Math.min(z0,src[v+2]);z1=Math.max(z1,src[v+2])}
  if(A.length>n0){for(v=n0;v<A.length;v+=7){lo=Math.min(lo,A[v+1]);hi=Math.max(hi,A[v+1]);x0=Math.min(x0,A[v]);x1=Math.max(x1,A[v]);z0=Math.min(z0,A[v+2]);z1=Math.max(z1,A[v+2])}}
  H.push(h);O.push(h.x,lo,h.z,h.a,Math.max(x1-x0,z1-z0)*.95,hi-lo,.95+hash(h.seed)*.1,5)});
 /* Rüetschberg-Fassaden wie die See-Häuser belichten; sonst bleiben die Wände so dunkel, dass sie als Karten gelesen werden */
  b.H=H;if(A.length)b.houses=geoPropBuf(A,see||fp);if(Det&&Det.length)b.houseDet=geoPropBuf(Det,see||fp);
 function nearHouse(x,z,m){for(var k=0;k<H.length;k++){var h=H[k],rr=h.w*.7+m;if((h.x-x)*(h.x-x)+(h.z-z)*(h.z-z)<rr*rr)return true}
  /* Nachbarblöcke */
  if((x-ox>20&&x-ox<B-20&&z-oz>20&&z-oz<B-20))return false;
  for(var a=-1;a<=1;a++)for(var c=-1;c<=1;c++){if(!a&&!c)continue;var L=D.hs.get((e.tx+a)*65536+e.tz+c);if(L)for(k=0;k<L.length;k++)if(Math.hypot(L[k].x-x,L[k].z-z)<L[k].w*.7+m)return true}return false}
 function put(kind,x,z,sc,seed,minD){
  var F=geoFarAt(D,x,z);if(!F)return 0;
  if(F[0]<(minD+50)*(minD+50)){var hd=geoRoadH(D,x,z);if(hd.d<minD)return 0}
  if(nearHouse(x,z,kind<3?2.5:1))return 0;
  var y=geoGroundY(D,x,z);
  if(wet&&(geoLake(D,x,z,y-1)||geoRiv(D,x,z)))return 0;
  var sl=geoSlope(D,x,z);if(sl>(kind===4?1.3:.95))return 0;
  var yaw=hash(seed*1.3+.7)*6.283,sx=sc*(.9+hash(seed*2.9)*.2),sy=sc*(.9+hash(seed*3.7)*.25);
  /* Fuss = tiefster Punkt des Modells, 10 cm im Gelände */
  O.push(x,y-BODEN_SINK,z,yaw,sx,sy,.85+hash(seed*4.1)*.3,kind);return 1}
 /* Strassenbäume vor den Häusern: Grundriss statt Radius, sonst bleibt die Silhouette hinter den Fassaden */
 function rbPolyHit(x,z,pad){
  function one(h){
   if(!h.poly||h.poly.length<3)return Math.hypot(h.x-x,h.z-z)<(h.w||10)*.55+pad;
   var poly=h.poly,n=poly.length,inside=false,j=n-1,i,xi,zi,xj,zj,dx,dz,L2,t;
   for(i=0;i<n;j=i++){xi=poly[i][0];zi=poly[i][1];xj=poly[j][0];zj=poly[j][1];
    if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/((zj-zi)||1e-12)+xi))inside=!inside;
    dx=xj-xi;dz=zj-zi;L2=dx*dx+dz*dz;t=L2<1e-9?0:clamp(((x-xi)*dx+(z-zi)*dz)/L2,0,1);
    if(Math.hypot(x-(xi+t*dx),z-(zi+t*dz))<pad)return true}
   return inside}
  for(var a=-1;a<=1;a++)for(var c=-1;c<=1;c++){var L=D.hs.get((e.tx+a)*65536+(e.tz+c));if(!L)continue;
   for(var k=0;k<L.length;k++)if(one(L[k]))return true}
  return false}
 function putVerge(kind,x,z,sc,seed,minD){
  var F=geoFarAt(D,x,z);if(!F)return 0;
  var hd=geoRoadH(D,x,z);if(hd.d<minD)return 0;
  if(rbPolyHit(x,z,1.6))return 0;
  var y=geoGroundY(D,x,z);
  if(wet&&(geoLake(D,x,z,y-1)||geoRiv(D,x,z)))return 0;
  if(geoSlope(D,x,z)>.95)return 0;
  var yaw=hash(seed*1.3+.7)*6.283,sx=sc*(.92+hash(seed*2.9)*.16),sy=sc*(.95+hash(seed*3.7)*.2);
  O.push(x,y-BODEN_SINK,z,yaw,sx,sy,.85+hash(seed*4.1)*.3,kind);return 1}
 function forestAt(x,z,F,d,off){
  var c=geoColor(T,x,z);if(!c)return 0;var l=(c[0]+c[1]+c[2])/3,gr=c[1]-c[0];
  if(see&&d<400&&bzForest(F[1],off))return .9;
  var dark=clamp((92-l)/40,0,1),veg=clamp((gr+8)/16,0,1);
  return see?dark*veg*.75:dark*veg}
 /* Jitter-Raster 8 m, mit kleinerer Dichte abseits der Strasse */
 var G8=8,cnt=0,tg=isGfxGpxRuetschberg(r),fp=geoFootprintsOn(r),lim=see||fp?150:110;
 var gz=G8/2;return function(){var stop=Math.min(B,gz+64);
 for(;gz<stop;gz+=G8)for(var gx=G8/2;gx<B;gx+=G8){
  var seed=e.tx*977.3+e.tz*131.7+gx*.37+gz*1.91,hs0=hash(ox+gx+(oz+gz)*.113);
  var x=ox+gx+(hash(seed*1.1+gx+gz*.7)-.5)*7,z=oz+gz+(hash(seed*.7+gz+gx*1.3)-.5)*7,F=geoFarAt(D,x,z);if(!F)continue;
  var i=F[1],dx=x-r.mx[i],dz=z+r.my[i],d=Math.hypot(dx,dz);if(d>(see||tg?380:300))continue;
  var R0=rright(r,i),off=dx*R0[0]+dz*R0[2],hgt=geoDem(D,x,z)||0;seed=x*.731+z*1.337;
  var dens=d<70?1:d<160?.7:.4,fo=forestAt(x,z,F,d,off);
  /* Gotthard-Auffüllung nicht für Seen/Thurgau: sonst dichter Kunstwaldgürtel am Bichelsee */
  if(!see&&!tg){fo*=clamp((1900-hgt)/180,0,1);if(d<60&&hgt<1750&&fbm2(x*.012,z*.012)>.5)fo=Math.max(fo,.45)}
  /* Zwischen Strasse und See keine hohen Bäume – Seeblick freilassen */
  var lakeGap=false;if(tg&&D.lakes){var lvG=D.lakes[0].lv;for(var t=0;t<8;t++){var ang=t*.785,px=x+Math.cos(ang)*22,pz=z+Math.sin(ang)*22;if(geoLake(D,px,pz,lvG+80)){lakeGap=true;break}}}
  if(lakeGap&&d<70)fo*=.18;
  var q=hs0;
  if(q<fo*.55*dens&&cnt<lim){
   /* Laubanteil nach Höhenlage: Thurgau/See tiefer mehr Laub, Gotthard alpine Nadel, darüber nur Nadel.
      Am Seeufer keine Mesh-Kugeln (kind 3) – CC0-Fotobillboards bleiben, Dichte schon über lakeGap gedrosselt. */
   var leafP=tg?.65:see?(hgt<700?.55:hgt<1000?.35:.12):(hgt<1200?.28:hgt<1550?.12:0);
   var leaf=hgt<(tg||see?1100:1750)&&hash(seed+3)<leafP,kind=leaf?2:hash(seed+5)<.55?0:1;
   var scBase=leaf?0.9:1.05,sc=scBase+hash(seed+9)*.8;
   /* Ufer: etwas niedriger, damit der Seeblick frei bleibt */
   if(lakeGap&&d<55)sc*=.72;
   cnt+=put(kind,x,z,sc,seed,kind===2?5+2.6*sc:5.5+1.6*sc)}
  /* Keine Mesh-Büsche/Kegel (kind 3) – nur Foto-Bäume und Steine (kind 4) */
  else if(!see&&!tg&&q>.5&&q<.5+(hgt>1700?.06:.008)*dens&&d<150)put(4,x,z,.45+hash(seed+1)*1.1,seed,8)}
 if(gz<B)return false;
 /* Obstbäume bei Häusern und am Ufer – nur Foto-Laub (kind 2), keine Mesh-Kegel */
 if(wet)H.forEach(function(h,k){var q=hash(h.seed*1.7);if(q<.45){var a=q*40;put(2,h.x+Math.cos(a)*(h.w*.8+5),h.z+Math.sin(a)*(h.w*.8+5),.7+q,h.seed+k,9)}});
 /* Rüetschberg: einzelne Laubbäume in den Lücken vor den Fassaden, damit die Fotosilhouette sichtbar bleibt */
 if(tg){for(var ri=2;ri<r.n;ri+=7){var C=rpos(r,ri);if(C[0]<ox-6||C[0]>ox+B+6||C[2]<oz-6||C[2]>oz+B+6)continue;
  var R0=rright(r,ri),half=(r.roadHalf&&r.roadHalf[ri])||3.5,sd=hash(ri*3.7+ox*.01)<.5?-1:1;
  var seed=ri*17.3+sd*9.1+ox*.013+oz*.007;if(hash(seed)<.22)continue;
  var off=half+3.1+hash(seed+2)*1.2,x=C[0]+R0[0]*sd*off,z=C[2]+R0[2]*sd*off;
  if(x<ox||x>=ox+B||z<oz||z>=oz+B)continue;
  putVerge(2,x,z,.78+hash(seed+4)*.22,seed,half+1.6)}}
 if(wet)for(var s=0;s<120;s++){var px=ox+hash(ox+s*3.3)*B,pz=oz+hash(oz+s*7.1+1)*B,yy=geoNearY(D,px,pz),lv0=(D.lakes&&D.lakes[0]&&D.lakes[0].lv)||560;
  if(yy<lv0+20&&(geoLake(D,px+10,pz,lv0-10)||geoLake(D,px-10,pz,lv0-10)||geoLake(D,px,pz+10,lv0-10)||geoLake(D,px,pz-10,lv0-10))){
   if(hash(s*1.9)>(tg?.62:.45))put(2,px,pz,.5+hash(s)*.45,ox+s,10)}}
 b.o=new Float32Array(O);b.n=O.length/8;
 /* Versatz der Modelle beim Gleiten des Geländes */
 b.mo=new Float32Array(b.n*2);var S=GEO.cell,N=GEO.n,P=b.m.P;
 for(var q=0;q<b.n;q++){var u=clamp((O[q*8]-ox)/S,0,N),v=clamp((O[q*8+2]-oz)/S,0,N),i0=Math.min(N-1,u|0),j0=Math.min(N-1,v|0),fu=u-i0,fv=v-j0,k=(j0*(N+1)+i0)*GEO_ST;
  for(var c=0;c<2;c++){var a0=P[k+7+c],a1=P[k+GEO_ST+7+c],a2=P[k+(N+1)*GEO_ST+7+c],a3=P[k+(N+2)*GEO_ST+7+c];b.mo[q*2+c]=(a0*(1-fu)+a1*fu)*(1-fv)+(a2*(1-fu)+a3*fu)*fv}}
 W.blocks.set(e.key,b);geoBorn(W,b,ox,oz,B);return true}}


/* Kehre: Stützmauer und Steinkante aussen, Anschnitt/Bordstein innen (Tremola). */
function geoHairpinTurn(r,i){
 var i0=Math.max(0,i-3),i1=Math.min(r.n-1,i+3),a=rpos(r,i0),b=rpos(r,i),c=rpos(r,i1);
 var ax=b[0]-a[0],az=b[2]-a[2],bx=c[0]-b[0],bz=c[2]-b[2],la=Math.hypot(ax,az)||1,lb=Math.hypot(bx,bz)||1;
 var cross=(ax/la)*(bz/lb)-(az/la)*(bx/lb);
 return {k:clamp(Math.abs(cross)/.42,0,1),out:cross>0?-1:1}}
function geoEdgeW(r,i,sd){return (r.roadHalf?r.roadHalf[Math.min(r.n-1,i)]:3.15)*gfxGpxAlpK(r,i,sd)+.08}
/* Granit-Bordstein an der Fahrbahnkante (Tremola sett / OSM kerb). */
function geoGraniteKerb(A,r,i,j,O,sd){
 if(j>=r.n)return;
 var R0=rright(r,i),R1=rright(r,j),C0=rpos(r,i),C1=rpos(r,j);
 var w0=geoEdgeW(r,i,sd),w1=geoEdgeW(r,j,sd);
 function pt(C,R,w,dy){return [C[0]+R[0]*sd*w-O[0],C[1]+dy-O[1],C[2]+R[2]*sd*w-O[2]]}
 var stone=[.48,.46,.42],top=[.42,.40,.36];
 var a=pt(C0,R0,w0,.01),b=pt(C1,R1,w1,.01),c=pt(C1,R1,w1,.16),d=pt(C0,R0,w0,.16);
 qd(A,a,b,c,d,top,MAT_WALL);
 var e=pt(C0,R0,w0+.18,.16),f=pt(C1,R1,w1+.18,.16),g=pt(C0,R0,w0+.18,-.02),h=pt(C1,R1,w1+.18,-.02);
 qd(A,d,c,f,e,stone,MAT_WALL);qd(A,e,f,h,g,sh(stone,.9),MAT_WALL)}
/* Niedrige Steinmauer / Stützmauer aus OSM wall|retaining_wall oder bekannter Tremola-Kehre. */
function geoStoneWall(A,r,i,j,O,sd,force){
 var T=geoHairpinTurn(r,i);if(j>=r.n||(!force&&T.k<.18))return;
 var R0=rright(r,i),R1=rright(r,j),C0=rpos(r,i),C1=rpos(r,j),D=r._geo;
 var w0=geoEdgeW(r,i,sd)+.2,w1=geoEdgeW(r,j,sd)+.2;
 function pt(C,R,w,dy,side){side=side||sd;return [C[0]+R[0]*side*w-O[0],C[1]+dy-O[1],C[2]+R[2]*side*w-O[2]]}
 function drop(C,R,w,side){side=side||sd;if(!D)return 1.2;var y=geoNearY(D,C[0]+R[0]*side*(w+1.6),C[2]+R[2]*side*(w+1.6));return clamp(C[1]-y,.35,3.2)}
 var h=.36+T.k*.2,d0=drop(C0,R0,w0),d1=drop(C1,R1,w1);
 var stone=[.50,.47,.42],stone2=[.44,.41,.37],cop=[.46,.44,.40];
 var a=pt(C0,R0,w0,.02),b=pt(C1,R1,w1,.02),c=pt(C1,R1,w1,h),d=pt(C0,R0,w0,h);
 qd(A,a,b,c,d,cop,MAT_WALL);
 var e=pt(C0,R0,w0+.32,h),f=pt(C1,R1,w1+.32,h);
 qd(A,d,c,f,e,stone,MAT_WALL);
 var g=pt(C0,R0,w0+.32,-d0),k=pt(C1,R1,w1+.32,-d1);
 qd(A,e,f,k,g,stone2,MAT_WALL);
 if(T.k>.45||force){var e2=pt(C0,R0,w0+.58,h*.3-d0*.3),f2=pt(C1,R1,w1+.58,h*.3-d1*.3),g2=pt(C0,R0,w0+.58,-d0),k2=pt(C1,R1,w1+.58,-d1);
  qd(A,e,f,f2,e2,stone,MAT_WALL);qd(A,e2,f2,k2,g2,[.40,.38,.34],MAT_WALL)}}
function geoHairpinWall(A,r,i,j,O){
 var T=geoHairpinTurn(r,i);if(T.k<.18||j>=r.n)return;
 geoStoneWall(A,r,i,j,O,T.out,false);
 var si=-T.out;geoGraniteKerb(A,r,i,j,O,si);
 if(T.k>.32){var R0=rright(r,i),R1=rright(r,j),C0=rpos(r,i),C1=rpos(r,j);
  var wi0=geoEdgeW(r,i,si)+.08,wi1=geoEdgeW(r,j,si)+.08,cut=.55+T.k*.4;
  function pt(C,R,w,dy){return [C[0]+R[0]*si*w-O[0],C[1]+dy-O[1],C[2]+R[2]*si*w-O[2]]}
  var id=pt(C0,R0,wi0,.16),ic=pt(C1,R1,wi1,.16),ie=pt(C0,R0,wi0+cut,-.08),iff=pt(C1,R1,wi1+cut,-.08);
  qd(A,id,ic,iff,ie,[.55,.58,.42],MAT_GRASS)}
}
/* Tremola: OSM-Barrieren + bekannte sett-Kehren (IVS TI 6.2.2, Granitbord/Stützmauern). */
function geoTremolaEdges(A,r,i,j,O){
 if(!isGfxGpxGotthard(r)||j>=r.n)return;
 var sett=typeof roadSurfAt==='function'&&roadSurfAt(r,i)===ROAD_SURF_SETT;
 var bar=typeof roadBarAt==='function'?roadBarAt(r,i):{guard:0,wall:0,kerb:0};
 var T=geoHairpinTurn(r,i),hair=sett&&T.k>.18;
 if(hair)geoHairpinWall(A,r,i,j,O);
 if(bar.wall&1&&!(hair&&T.out===1))geoStoneWall(A,r,i,j,O,1,true);
 if(bar.wall&2&&!(hair&&T.out===-1))geoStoneWall(A,r,i,j,O,-1,true);
 if(sett){geoGraniteKerb(A,r,i,j,O,1);geoGraniteKerb(A,r,i,j,O,-1)}
 else{if(bar.kerb&1)geoGraniteKerb(A,r,i,j,O,1);if(bar.kerb&2)geoGraniteKerb(A,r,i,j,O,-1)}}
/* ---------- Strassenabschnitte ---------- */
function geoSecJob(W,s){
 var D=W.D,r=D.r,n=GEO.sec,i0=s*n,i1=Math.min(r.n-1,i0+n),O=rpos(r,i0),see=isGfxGpxSee(r),TA=geoAlp(r);
 var sec={s:s,i0:i0,i1:i1,o:O,A:[],B:bodenRaster(O),sp:[],si:{},np:0,sh:[]},k=i0,stage=0;
 var C0=rpos(r,Math.floor((i0+i1)/2));sec.c=C0;sec.rad=Math.hypot(O[0]-C0[0],O[2]-C0[2])+20;
 var T=geoOwner(D,C0[0],C0[2],0);
 sec.B.extra=function(x,z){return geoNearY(D,x+O[0],z+O[2])-O[1]};
 var rd=c3(r.theme.road[0]),L=function(w){return [w[0]-O[0],w[1]-O[1],w[2]-O[2]]};
 function P(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o*=gfxGpxAlpK(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function hgt(o,i){var C=rpos(r,i),R0=rright(r,i),y=bodenY(sec.B,C[0]+R0[0]*o-O[0],C[2]+R0[2]*o-O[2]);return y===null?0:y+O[1]-C[1]}
 function sv(i,sd,q){var key=(i*2+(sd>0?1:0))*16+q;if(sec.si[key]!==undefined)return sec.si[key];
  var row=gfxGpxAlpRow(r,i,sd),w=row[q],a=row[q-1],b=row[Math.min(q+1,8)],c=gfxGpxAlpRow(r,Math.max(0,i-1),sd)[q],d=gfxGpxAlpRow(r,Math.min(r.n-1,i+1),sd)[q];
  var ux=b[0]-a[0],uy=b[1]-a[1],uz=b[2]-a[2],vx=d[0]-c[0],vy=d[1]-c[1],vz=d[2]-c[2],nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;if(ny<0){nx=-nx;ny=-ny;nz=-nz}
  ny+=Math.hypot(nx,nz)*.4;var l=Math.hypot(nx,ny,nz)||1;sec.sp.push(w[0]-O[0],w[1]-O[1],w[2]-O[2],nx/l,ny/l,nz/l,1,0,0);return sec.si[key]=sec.np++}
 return function(){
  if(T&&!T.img){geoOrtho(D,T);if(!T.bad)return null;T=geoOwner(D,C0[0],C0[2],T.L+1);return null}
  var A=sec.A,end=Math.min(i1,k+6);
  if(stage===0){for(;k<end;k++){var i=k,j=i+1,mk=typeof roadMarkAt==='function'?roadMarkAt(r,i):((r.roadHalf&&r.roadHalf[i]<2.5)?1:2);
    var matR=typeof roadMatAt==='function'?roadMatAt(r,i):MAT_ROAD,rdBase=typeof roadTintAt==='function'?roadTintAt(r,i,rd):rd;
    for(var sd=-1;sd<=1;sd+=2){var R0=gfxGpxAlpRow(r,i,sd),R1=gfxGpxAlpRow(r,j,sd);
     for(var q=0;q<8;q++){var a=L(R0[q]),b=L(R0[q+1]),c=L(R1[q+1]),d=L(R1[q]);bodenQuad(sec.B,a,b,c,d);
      if(q<4){var sc=q<=1?(typeof roadStripTint==='function'?roadStripTint(r,i,rdBase,R0[q][3],R0[q+1][3]):rdBase):(typeof gfxGpxShoulderCol==='function'&&gfxGpxShoulderCol(r,i,q,R0[q][3],R0[q+1][3]))||[1,1,1];
       qd(A,a,b,c,d,sc,q<=1?matR:(q===2?MAT_GRAVEL:MAT_GRASS))}
      else{var qa=sv(i,sd,q),qb=sv(i,sd,q+1),qc=sv(j,sd,q+1),qd2=sv(j,sd,q);if(sd<0)sec.sh.push(qa,qb,qc,qa,qc,qd2);else sec.sh.push(qa,qc,qb,qa,qd2,qc)}}
     if(mk>=1){var he=(r.roadHalf&&r.roadHalf[i])||3.15;qd(A,P(i,sd*(he-.28),.03),P(i,sd*(he-.08),.03),P(j,sd*(he-.08),.03),P(j,sd*(he-.28),.03),[1,1,1],.99)}}
    if(mk>=2&&i%2===0){var c0=P(i,-.08,.03),c1=P(i,.08,.03),c2=P(j,.08,.03),c4=P(j,-.08,.03);qd(A,c0,c1,geoMix3(c1,c2,.6),geoMix3(c0,c4,.6),[1,1,1],.99)}
    if(isGfxGpxGotthard(r))geoTremolaEdges(A,r,i,j,O)}
   if(k>=i1){stage=1;k=i0}return false}
  A=sec.ob||(sec.ob=[]);
  if(stage===1){
   if(see)BZ_GROUND=sec.B;else GPX_GROUND=sec.B;
   try{for(;k<end;k++){var ii=k,sp=see?(r.sp[ii]||[]).filter(function(z){return z.t==='km'||z.t==='start'}).concat(bzProps(r)[ii]):(r.sp[ii]||[]);
     for(var t=0;t<sp.length;t++){var so=sp[t];
      if(so.t==='guard'){var s2=(so.osm||see)?(so.x<0?-1:1):TA.side[ii];if(!see&&!so.osm&&TA.side[ii+1]!==s2)continue;
       var gx=Math.abs(so.x||3.9)*(s2<0?-1:1),n0=A.length;guardSegGpx135(A,P(ii,gx,hgt(gx,ii)),P(ii+1,gx,hgt(gx,ii+1)),s2,rright(r,ii),rright(r,ii+1),sec.B);bodenLog(sec.B,'guard',A,n0)}
      else if(so.t==='sign')spr3(A,r,ii,{t:'sign',x:-TA.side[ii]*5.0},O,false,hgt);
      else if(so.t==='km'||so.t==='start'||so.x==null)spr3(A,r,ii,so,O,false,hgt)}}}
   finally{BZ_GROUND=null;GPX_GROUND=null}
   if(k<i1)return false}
  sec.buf=geoPropBuf(sec.A,see);sec.obj=A.length?geoPropBuf(A,see):null;sec.lo=geoPropBuf(geoRoadLo(r,i0,i1,O,rd),see);sec.ob=null;sec.shm=sec.sp.length?geoMesh(new Float32Array(sec.sp),new Uint16Array(sec.sh)):null;sec.T=T;
  if(T)geoUpload(geoTex(T));
  sec.A=null;sec.sp=null;sec.si=null;sec.sh=null;if(!BODEN_LOG)sec.B=null;
  W.secs.set(s,sec);geoBorn(W,sec,C0[0]-sec.rad,C0[2]-sec.rad,sec.rad*2);return true}}
/* Vereinfachte Strasse für entfernte Abschnitte */
function geoRoadLo(r,i0,i1,O,rd){var A=[];
 function P(i,o){var C=rpos(r,i),R0=rright(r,i);o*=gfxGpxAlpK(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]-O[1]+.02,C[2]+R0[2]*o-O[2]]}
 for(var i=i0;i<i1;i+=4){var j=Math.min(i1,i+4),he=(r.roadHalf&&r.roadHalf[i])||3.15;
  var matR=typeof roadMatAt==='function'?roadMatAt(r,i):MAT_ROAD,rdI=typeof roadTintAt==='function'?roadTintAt(r,i,rd):rd;
  qd(A,P(i,-he),P(i,he),P(j,he),P(j,-he),rdI,matR);
  qd(A,P(i,-(he+.9)),P(i,-he),P(j,-he),P(j,-(he+.9)),[.48,.44,.38],MAT_GRAVEL);
  qd(A,P(i,he),P(i,he+.9),P(j,he+.9),P(j,he),[.48,.44,.38],MAT_GRAVEL)}
 return A}
function geoMix3(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}

/* ---------- Nachladen ---------- */
function geoNewWorld(D){return {D:D,blocks:new Map(),secs:new Map(),jobs:[],ready:false,at:-1e9,ver:0,born:0,minBorn:1e9,log:[],t0:performance.now(),far:[]}}
function geoClearWorld(){var W=GEO.W;if(!W)return;W.blocks.forEach(geoFreeBlock);W.secs.forEach(geoFreeSec);GEO.W=null;if(GEO.tpl){GEO.tpl.concat([GEO.impM]).forEach(function(m){if(m.geo)m.geo.dispose();m.geo=null;m.cnt=0})}}
function geoFreeBlock(b){geoFreeMesh(b.m);if(b.houses)t3Free(b.houses);if(b.houseDet)t3Free(b.houseDet)}
function geoFreeSec(s){t3Free(s.buf);t3Free(s.lo);t3Free(s.obj);if(s.shm)t3Free(s.shm)}
function geoMeI(r){if(!r||!r.n)return 0;return clamp(Math.floor(((R&&R.dist)||0)/SEG),0,r.n-1)}
function geoRectD(x,z,x0,z0,s){return Math.hypot(Math.max(x0-x,0,x-x0-s),Math.max(z0-z,0,z-z0-s))}
/* Neue Inhalte: Abstand zum Fahrer festhalten und weich einblenden */
function geoBorn(W,o,x0,z0,s){
 var r=W.D.r,C=rpos(r,geoMeI(r)),d=geoRectD(C[0],C[2],x0,z0,s);
 o.born=W.ready?performance.now()/1000:-1e3;W.ver++;
 if(W.ready){W.born++;W.lastBorn=o.born;W.minBorn=Math.min(W.minBorn,d);if(W.log.length<2000)W.log.push([o.s!=null&&o.i0!=null?'sec':o.L!=null?'far':'block',Math.round(d)])}}
function geoFarReach(L){return L===2?1e9:L===1?7000:1500}
/* Ring um einen Punkt: Blöcke und Abschnitte, die beim Vorspulen sonst innerhalb 300 m nachladen */
function geoWantRing(D,C,want,ws){
 var r=D.r,B=geoBSize(),cs=D.cor,rb=Math.ceil(GEO_RING/B)+1,bx=Math.floor(C[0]/B),bz=Math.floor(C[2]/B),a,b,e,s,m0,mc,dd;
 for(a=-rb;a<=rb;a++)for(b=-rb;b<=rb;b++){e=cs.m.get((bx+a)*65536+bz+b);if(e&&!want.has(e.key)&&geoRectD(C[0],C[2],e.x0,e.z0,B)<GEO_RING)want.set(e.key,e)}
 var ns=Math.ceil((r.n-1)/GEO.sec);
 for(s=0;s<ns;s++){if(ws.has(s))continue;m0=s*GEO.sec;mc=Math.min(r.n-1,m0+GEO.sec/2);dd=Math.hypot(r.mx[mc]-C[0],-r.my[mc]-C[2]);
  if(dd<GEO_RING)ws.set(s,dd)}}
function geoPlan(W,force){
 var D=W.D,r=D.r,me=geoMeI(r),C=rpos(r,me),B=geoBSize();
 if(!force&&Math.abs(me-W.at)<6)return;W.at=me;
 var lo=me-GEO_BACK/SEG,hi=me+GEO_AHEAD/SEG,want=new Map(),cs=D.cor,jobs=[],i;
 for(i=Math.max(0,Math.floor(lo/cs.step));i<=Math.min(cs.per.length-1,Math.ceil(hi/cs.step));i++)cs.per[i].forEach(function(e){if(!want.has(e.key))want.set(e.key,e)});
 var ns=Math.ceil((r.n-1)/GEO.sec),ws=new Map();
 for(var s=0;s<ns;s++){var m0=s*GEO.sec,m1=m0+GEO.sec,mc=Math.min(r.n-1,m0+GEO.sec/2),dd=Math.hypot(r.mx[mc]-C[0],-r.my[mc]-C[2]);
  if((m1>=lo&&m0<=hi)||dd<GEO_RING)ws.set(s,dd)}
 /* Ring jetzt und entlang 3 km voraus, damit ein 1.2-km-Sprung nichts in 300 m neu setzt */
 geoWantRing(D,C,want,ws);
 for(var dm=450;dm<=GEO_AHEAD;dm+=450){var ii=Math.min(r.n-1,Math.round(me+dm/SEG));geoWantRing(D,rpos(r,ii),want,ws)}
 W.want=want;
 want.forEach(function(e){if(!W.blocks.has(e.key))jobs.push({k:'b'+e.key,d:geoRectD(C[0],C[2],e.x0,e.z0,B),mk:function(){return geoBlockJob(W,e)}})
  var T=geoOwner(D,e.x0+B/2,e.z0+B/2,0);if(T&&!T.p)geoOrtho(D,T)});
 W.blocks.forEach(function(bl,key){if(!want.has(key)&&geoRectD(C[0],C[2],bl.ox,bl.oz,B)>GEO_RING+400){geoFreeBlock(bl);W.blocks.delete(key);W.ver++}});
 W.wantS=ws;
 ws.forEach(function(dd,s){if(!W.secs.has(s))jobs.push({k:'s'+s,d:dd,mk:function(){return geoSecJob(W,s)}})});
 W.secs.forEach(function(sc,s){if(!ws.has(s)&&Math.hypot(sc.c[0]-C[0],sc.c[2]-C[2])>GEO_RING+500){geoFreeSec(sc);W.secs.delete(s)}});
 var hopPad=1500;
 D.L.forEach(function(lv){lv.list.forEach(function(T){var d=geoTileDist(T,C[0],C[2]),reach=geoFarReach(T.L)+(T.L<2?hopPad:0);
   if(d<=reach&&!T.mesh&&!T.bad){if(!T.p)geoOrtho(D,T);jobs.push({k:'f'+T.L+':'+T.i+','+T.j,d:d+T.L*10,mk:function(){var f=geoFarJob(D,T);return function(){if(!T.img){geoOrtho(D,T);return T.bad?true:null}var ok=f();if(ok){var bx0=geoBox(T);geoBorn(W,T,bx0[0],bx0[1],bx0[2])}return ok}}})}
   else if(T.mesh&&d>reach+1500){geoFreeMesh(T.mesh);W.ver++;T.mesh=null;if(T.L>0&&T.tex){T.tex.dispose();T.tex=null}}})});
 var old={};W.jobs.forEach(function(j){if(j.run)old[j.k]=j});
 jobs.forEach(function(j){if(old[j.k])j.run=old[j.k].run});
 jobs.sort(function(p,q){return p.d-q.d});W.jobs=jobs}
/* Arbeit bis zum Zeitbudget */
function geoWork(ms){
 var W=GEO.W;if(!W||!W.jobs.length)return 0;
 var t0=performance.now(),J=W.jobs,n=0;
 for(var k=0;k<J.length;){if(n&&performance.now()-t0>=ms)break;var j=J[k];if(!j.run)j.run=j.mk();
  var res=j.run();n++;
  if(res===null){k++;continue}
  if(res){J.splice(k,1)}}
 return performance.now()-t0}
/* Budget je Bild: Bildarbeit und Leerlaufarbeit zusammen höchstens GEO.cap ms */
function geoBudget(want){
 if(GEO.fr!==G.last){GEO.fr=G.last;GEO.spent=0}
 var left=GEO.cap-GEO.spent;if(left<=.2)return 0;var w=geoWork(Math.min(want,left));GEO.spent+=Math.max(w,.05);GEO.maxWork=Math.max(GEO.maxWork,GEO.spent);return w}
function geoIdle(){
 if(GEO.idleOn)return;GEO.idleOn=1;
 var ric=window.requestIdleCallback||function(f){return setTimeout(function(){f({timeRemaining:function(){return 4}})},8)};
 ric(function(dl){GEO.idleOn=0;var W=GEO.W;if(!W||!W.ready||!W.jobs.length)return;
  var w=geoBudget(Math.max(1,dl.timeRemaining()||1));if(w)GEO.idle++;
  if(W.jobs.length&&performance.now()-G.last<3000)setTimeout(geoIdle,w?0:16)},{timeout:100})}
/* Anfangspuffer vor dem Losfahren */
function geoKick(){
 if(GEO.kicking)return;GEO.kicking=1;
 (function step(){var r=typeof R!=='undefined'&&R&&!R.ended&&R.route;
  if(!r||!GEO.on||!geoHas(r)){GEO.kicking=0;geoVeil(false);return}
  var D=geoData(r);
  if(!D||D.st===3){GEO.kicking=0;geoVeil(false);return}
  if(D.st!==2||!G||!G.ok||!geoMats()){if(performance.now()-D.t0>20000&&!GFXGPX.ready){GEO.kicking=0;geoGiveUp(D);return}setTimeout(step,30);return}
  if(geoHas(r))geoLoadHiImp();
  var W=GEO.W;if(!W||W.D!==D){geoClearWorld();W=GEO.W=geoNewWorld(D)}
  if(W.ready){GEO.kicking=0;geoVeil(false);return}
  try{
   if(r._geo!==D){geoSync(r,true)}
   if(W.at<-1e8||Math.abs(geoMeI(r)-W.at)>=6)geoPlan(W,true);
   if(D.lakes&&!D.water){D.water=geoLakeMesh(D);setTimeout(step,0);return}
   geoWork(40);
   if(!W.jobs.length){W.ready=true;W.prep=performance.now()-W.t0;GEO.kicking=0;geoVeil(false);dlog('Landschaft vorbereitet ('+Math.round(W.prep)+' ms)');return}
   if(performance.now()-W.t0>45000){GEO.kicking=0;geoGiveUp(D);return}
  }catch(e){console.error('Geodaten',e);GEO.kicking=0;D.err=String(e&&e.message||e);geoGiveUp(D);return}
  setTimeout(step,0)})()}
function geoGiveUp(D){D.st=3;D.err=D.err||'Zeitüberschreitung';geoClearWorld();geoSync(D.r,false);geoUnstub();if(isGfxGpxGotthard(D.r))_geoKick3();geoVeil(false)}
function geoUnstub(){if(G&&G.chunks){Object.keys(G.chunks).forEach(function(k){t3Free(G.chunks[k].buf)});G.chunks={}}}
function geoPending(r){if(!GEO.on||!geoHas(r))return false;var D=geoData(r);return !!(D&&(D.st===1||(D.st===2&&!(GEO.W&&GEO.W.D===D&&GEO.W.ready))))}
function geoVeil(on){
 var v=GEO.veil;
 if(!on){if(v){v.style.opacity=0;setTimeout(function(){if(v.style.opacity==='0')v.style.display='none'},400)}return}
 if(!v){var host=$('#cv')&&$('#cv').parentNode;if(!host)return;v=GEO.veil=document.createElement('div');v.id='geoVeil';
  v.style.cssText='position:absolute;inset:0;z-index:0;pointer-events:none;display:flex;align-items:center;justify-content:center;transition:opacity .4s;background:linear-gradient(#8fb2d4,#c9d6df 55%,#5d6e55);color:#fff;font:600 1rem sans-serif;text-shadow:0 1px 3px rgba(0,0,0,.5)';
  v.innerHTML='<span>Landschaft wird vorbereitet …</span>';$('#cv').parentNode.insertBefore(v,$('#cv').nextSibling)}
 v.style.display='flex';v.style.opacity=1}
/* Umschalten zwischen Ersatzgrafik und Geodaten */
function geoSync(r,want){
 var D=geoData(r);want=!!(want&&D);if(want===(r._geo===D&&!!r._geo))return want;
 r._geo=want?D:null;r._gpxAlp=null;GPX3.lastI=-999;GPX3._proxyKey=null;gpx3Clear();
 for(var o in GPXALP.tiles)t3Free(GPXALP.tiles[o]);GPXALP.tiles={};
 if(G&&G.chunks){Object.keys(G.chunks).forEach(function(k){t3Free(G.chunks[k].buf)});G.chunks={}}
 if(want){geoAlp(r);terrLim1651(r);if(D&&D.elevDem)geoElevRefresh(r)}
 return want}
/* Wie weit voraus ist alles fertig? */
function geoAheadM(W){
 W=W||GEO.W;if(!W)return 0;var D=W.D,r=D.r,me=geoMeI(r),cs=D.cor,end=Math.min(r.n-1,me+GEO_AHEAD/SEG);
 for(var i=Math.ceil(me/cs.step);i*cs.step<=end&&i<cs.per.length;i++){var L=cs.per[i];for(var k=0;k<L.length;k++)if(!W.blocks.has(L[k].key))return Math.max(0,(i*cs.step-me)*SEG);
  if(!W.secs.has(Math.floor(i*cs.step/GEO.sec))&&i*cs.step<r.n-1)return Math.max(0,(i*cs.step-me)*SEG)}
 return end>=r.n-1?GEO_AHEAD:(end-me)*SEG}

/* ---------- Zeichnen ---------- */
var GEO_OLOD=[350,460];
var GEO_LODH=[GEO_LOD0,GEO_LOD1],GEO_LODL=[100,160];
function geoLod(){return geoLow()?GEO_LODL:GEO_LODH}
function geoLow(){return S.q3d===1||(S.q3d===0&&G.lvl>=2)}
function geoFade(o,now){return o.born<0?1:clamp((now-o.born)/1.2,0,1)}
/* Übergänge der Gitterauflösung (m): Block, dann die Fernstufen */
var GEO_MO=[[250,400,750,1100],[600,1000,1e7,2e7],[1400,2400,4000,5500],[4000,6500,1e7,2e7]],GEO_NOMO=[1e7,2e7,3e7,4e7];
function geoSm(a,b,x){var t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)}
function geoLodFor(d,mo){return d>mo[3]?2:d>mo[1]?1:0}
function geoPush(m,M,T,near,fade,geo,mo){
 var u=geoApplyEnv(t3U());u.uM=M;u.uMo=mo||GEO_NOMO;u.uOrt=geoTex(T);u.uOrtBox=geoBox(T);u.uLow=(GEO.W.D.id==='ch_brienzersee'||GEO.W.D.id==='ch_ruetschberg')?1:0;fade=fade==null?1:fade;u.uFade=fade;
 var Mt=GEO.mats;t3Push(geo||m.geo,near?(fade<1?Mt.nearF:Mt.near):(fade<1?Mt.farF:Mt.far),u)}
function geoProp(o,M,mat,fade,lod){var u=geoApplyEnv(t3U());u.uM=M;u.uFade=fade;u.uLod=lod||geoLod();u.uDark=(u.uDark||1)*(ENV.tod==='nacht'?.3:1);t3Push(o.geo,mat,u)}
function geoInView(cx,cz,rr,cam,fx,fz){var x=cx-cam[0],z=cz-cam[2],al=x*fx+z*fz;if(al<-rr)return false;return Math.abs(-x*fz+z*fx)<Math.max(al,0)*1.25+rr*1.4}

function geoDrawWorld(r,cam,VP){
 var W=GEO.W,D=W.D,me=geoMeI(r),now=G.last/1000,fog=ENV.wx==='nebel',B=geoBSize();
 if(Math.abs(me-W.at)>GEO_AHEAD/SEG*.5){/* Sprung an eine andere Stelle: neuer Anfangspuffer */
  W.ready=false;W.t0=performance.now();geoPlan(W,true);geoVeil(true);geoKick();return}
 geoPlan(W);geoBudget(GEO.cap*.5);if(W.jobs.length)geoIdle();
 var fx=VP[3],fz=VP[11],fl=Math.hypot(fx,fz)||1;fx/=fl;fz/=fl;
 var near=!(geoLow()||fog);
 /* Strasse */
 W.secs.forEach(function(s){var d=Math.hypot(s.c[0]-cam[0],s.c[2]-cam[2])-s.rad;if((fog&&d>120)||!geoInView(s.c[0],s.c[2],s.rad,cam,fx,fz))return;
  var M=mT(s.o[0]-cam[0],s.o[1]-cam[1],s.o[2]-cam[2]),f=geoFade(s,now);
  geoProp(d>700?s.lo:s.buf,M,f<1?GEO.prop.fade:d>280?GEO.prop.lite:GEO.prop.main,f);
  if(s.obj&&d<GEO_OLOD[1])geoProp(s.obj,M,f<1||d+2*s.rad>GEO_OLOD[0]?GEO.prop.lod:GEO.prop.main,f,GEO_OLOD);
  if(s.shm&&s.T&&s.T.img&&d<1200)geoPush(s.shm,M,s.T,near&&d<GEO_NEAR,f)});
 /* Gelände von vorn nach hinten */
 var list=[];W.blocks.forEach(function(b){var d=geoRectD(cam[0],cam[2],b.ox,b.oz,B);if((fog&&d>120)||!geoInView(b.ox+B/2,b.oz+B/2,B*.75,cam,fx,fz))return;list.push([d,b])});
 list.sort(function(a,b){return a[0]-b[0]});
 list.forEach(function(e){var b=e[1],f=geoFade(b,now),M=mT(b.ox-cam[0],-cam[1],b.oz-cam[2]);
  geoPush(b.m,M,b.T,near&&e[0]<GEO_NEAR,f,geoSetLod(b.m,geoLodFor(e[0],GEO_MO[0])),GEO_MO[0]);
  if(b.houses&&e[0]<geoLod()[1]){geoProp(b.houses,M,GEO.prop.lod,f);if(b.houseDet)geoProp(b.houseDet,M,GEO.prop.lod,f,geoLod())}});
 if(!fog){geoCoverVer(W,now);for(var L=0;L<D.L.length;L++){var lst=D.L[L].list,mo=GEO_MO[L+1];
   for(var i=0;i<lst.length;i++){var T=lst[i];if(!T.mesh||!T.img)continue;var bx=geoBox(T);
    if(!geoInView(bx[0]+bx[2]/2,bx[1]+bx[2]/2,bx[2]*.75,cam,fx,fz))continue;
    var g=geoFarGeo(W,T,geoLodFor(geoTileDist(T,cam[0],cam[2]),mo),now);if(!g)continue;
    geoPush(T.mesh,mT(bx[0]-cam[0],-cam[1],bx[1]-cam[2]),T,false,geoFade(T,now),g,mo)}}
  if(D.lakes&&D.water){var w=D.water;geoWater(w.geo,mT(w.ox-cam[0],-cam[1],w.oz-cam[2]))}}
 geoDrawInst(W,cam,VP,fx,fz,now,fog);
 if(G.last-(GEO.gcAt||0)>5000){GEO.gcAt=G.last;if(D.vc.size>200000)D.vc=new Map();var TA=r._gpxAlp;if(TA){var ks=Object.keys(TA.sh);if(ks.length>2400)TA.sh={};TA.gc={}}}}
/* Abdeckung neu berechnen, wenn sich Inhalte ändern oder eine Einblendung endet */
function geoCoverVer(W,now){
 if(W.cv0!==W.ver){W.cv0=W.ver;W.cver=(W.cver||0)+1;W.fadeEnd=Math.max(W.fadeEnd||0,W.lastBorn||0)}
 if(W.fadeEnd&&now>W.fadeEnd+1.2){W.fadeEnd=0;W.cver++}}

/* Sichtbare Modelle zusammenstellen: nah als Mesh, fern als Impostor */
function geoDrawInst(W,cam,VP,fx,fz,now,fog){
 if(W.D&&W.D.r&&geoHas(W.D.r))geoLoadHiImp();
 /* CC0-Fotobillboards (hi_imp) für alle Geo-GPX-Strecken: Gotthard, Brienzersee, Rüetschberg */
 var LD=geoLod(),usePhoto=!!(GEO.hiImpPaint&&GEO.pmat&&W.D&&W.D.r&&geoHas(W.D.r));
 var key=Math.round(cam[0]/12)+','+Math.round(cam[2]/12)+','+Math.round(Math.atan2(fz,fx)*6)+','+W.ver+','+fog+LD[0]+(usePhoto?1:0);
 var tpl=GEO.tpl,C=GEO.iv||(GEO.iv={});
 if(C.key!==key||C.W!==W){C.key=key;C.W=W;
  var all=tpl.concat([GEO.impM]),cnt=all.map(function(m){if(!m.tmp)m.tmp=new Float32Array(12*256);return 0});
  var far=3100,MAX=GEO_PHOTO_MAX,ph=GEO.photoTmp||(GEO.photoTmp=new Float32Array(12*MAX)),pc=0;
  var push=function(k,o,j,sx,sy,born,kind,dy){var m=all[k],b=m.tmp;if((cnt[k]+1)*12>b.length){var nb=new Float32Array(b.length*2);nb.set(b);m.tmp=b=nb}
   var q=cnt[k]++*12,t=o[j+6];b[q]=o[j];b[q+1]=o[j+1]+dy;b[q+2]=o[j+2];b[q+3]=o[j+3];b[q+4]=sx;b[q+5]=sy;b[q+6]=far;b[q+7]=born;b[q+8]=t;b[q+9]=t;b[q+10]=t;b[q+11]=kind};
  var pushPh=function(o,j,dy,kind,d){if(pc>=MAX||d>700)return;
   if(d>180&&(o[j]*.37+o[j+2]*.61-Math.floor(o[j]*.37+o[j+2]*.61))>(d>380?.22:.38))return;
   var e=geoPhotoCell(kind,hash(o[j]*1.7+o[j+2]*3.1+kind));if(!e)return;
   var lod=d<40?1:d<100?.78:d<220?.6:.42,sc=o[j+5]*lod,ch=e[7]*sc*(kind===2?.95:1.05),hw=e[6]*ch/e[7],q=pc++*12;
   var br=(.78+hash(o[j]*91.7+o[j+2])*.16)*(kind===2?1.02:1.05);
   ph[q]=o[j];ph[q+1]=o[j+1]+dy;ph[q+2]=o[j+2];ph[q+3]=hash(o[j]+kind)>.5?hw:-hw;
   ph[q+4]=e[2];ph[q+5]=e[3];ph[q+6]=e[4];ph[q+7]=e[5];ph[q+8]=ch;ph[q+9]=br;ph[q+10]=kind===2?900:1200;ph[q+11]=e[1]};
  var B=geoBSize(),fw=Math.max(1.3,1.15*G.cv.width/Math.max(1,G.cv.height)*.72);
  /* Blöcke nah→fern, damit das Foto-Budget die nächsten Bäume füllt */
  var bls=[];W.blocks.forEach(function(bl){if(!bl.n)return;var bd=geoRectD(cam[0],cam[2],bl.ox,bl.oz,B);if(bd>1800||(fog&&bd>120)||!geoInView(bl.ox+B/2,bl.oz+B/2,B*.8+30,cam,fx,fz))return;bls.push([bd,bl])});
  bls.sort(function(a,b){return a[0]-b[0]});
  for(var bi=0;bi<bls.length;bi++){var bl=bls[bi][1],o=bl.o;
   for(var j=0;j<o.length;j+=8){var x=o[j]-cam[0],y=o[j+1]-cam[1],z=o[j+2]-cam[2],d=Math.sqrt(x*x+y*y+z*z);if(d>1800)continue;
    var al=x*fx+z*fz;if(al<-30||Math.abs(-x*fz+z*fx)>Math.max(al,0)*fw+40)continue;
    var k=o[j+7],dy=0,M0=GEO_MO[0];
    if(d>M0[0]){var m1=geoSm(M0[0],M0[1],d),m2=geoSm(M0[2],M0[3],d),d1=bl.mo[(j>>3)*2]*m1;dy=d1+(bl.mo[(j>>3)*2+1]-d1)*m2}
    far=k===3||k===4?1100:k<5&&(o[j]*.37+o[j+2]*.61-Math.floor(o[j]*.37+o[j+2]*.61))<.45?1500:3100;if(d>far+20)continue;
    /* Foto an: nur CC0-Billboards für Bäume; keine Mesh-/Impostor-Kegel (kind 0–3) */
    if(usePhoto&&k<3){if(!fog)pushPh(o,j,dy,k,d);continue}
    if(usePhoto&&k===3)continue;
    if(k<5&&d<LD[1]+20)push(k,o,j,o[j+4],o[j+5],bl.born,k,dy);
    if(d>LD[0]-20&&!fog){if(k===5)push(5,o,j,o[j+4],o[j+5],bl.born,5,dy);else if(!usePhoto||k>3){var t=tpl[k];push(5,o,j,t.iw*o[j+4],t.h*o[j+5],bl.born,k,dy)}}}}
  all.forEach(function(m,k){geoInstSet(m,m.tmp,cnt[k])});
  if(usePhoto)geoPhotoSet(ph,pc);else if(GEO.photoG)GEO.photoG.cnt=0}
 function U(){var u=geoApplyEnv(t3U());u.uCam=cam;u.uVP=VP;u.uNow=now;u.uLod=LD;return u}
 tpl.forEach(function(m){if(m.cnt)t3Push(m.geo,GEO.mats.ins,U())});
 if(GEO.impM.cnt)t3Push(GEO.impM.geo,GEO.mats.imp,U());
 if(usePhoto&&GEO.photoG&&GEO.photoG.cnt){var u=U();u.uA=GEO.hiA;u.uB=GEO.hiB;u.uHzD=(GEO.E||geoEnv()).hzD;t3Push(GEO.photoG.geo,GEO.pmat,u)}}

/* ---------- Weiche Schatten der Modelle (projizierte Maske) ---------- */
function geoShadowUpdate(r,meI){
 /* v0.17.9: Schattenkarte 256² (vorher 128²) – schärfere Baumschatten, günstig */
 var N=256,size=256,C=rpos(r,meI),F=rpos(r,Math.min(r.n-1,meI+12)),cx=(C[0]+F[0])/2,cz=(C[2]+F[2])/2,W=GEO.W;
 var bx=Math.floor((cx-size/2)/8)*8,bz=Math.floor((cz-size/2)/8)*8,S0=GEO.sh,key=r.id+bx+','+bz;
 if(S0&&S0.key===key)return;
 if(!S0){var TH=window.THREE;S0=GEO.sh={d:new Uint8Array(N*N*4),f:new Float32Array(N*N)};S0.t=new TH.DataTexture(S0.d,N,N);S0.t.magFilter=S0.t.minFilter=TH.LinearFilter}
 S0.key=key;var f=S0.f;f.fill(0);
 var l=Math.hypot(SUN10[0],SUN10[2]),dx=-SUN10[0]/l,dz=-SUN10[2]/l,len=l/SUN10[1];
 function splat(x,z,rad,h){var X=x-bx,Z=z-bz;if(X<-12||Z<-12||X>N+12||Z>N+12)return;
  var ext=h*len,px=X+dx*ext*.5,pz=Z+dz*ext*.5,R1=rad+ext*.5+1.5;
  for(var j=Math.max(0,Math.floor(pz-R1));j<Math.min(N,pz+R1);j++)for(var i=Math.max(0,Math.floor(px-R1));i<Math.min(N,px+R1);i++){
   var qx=i+.5-X,qz=j+.5-Z,t=clamp(qx*dx+qz*dz,0,ext),dd=Math.hypot(qx-dx*t,qz-dz*t),v=1-clamp((dd-rad*.5)/(rad*.9+1.2),0,1);
   if(v>0){var k=j*N+i;v=v*v*(3-2*v)*.8;if(v>f[k])f[k]=v}}}
 var B=geoBSize();W.blocks.forEach(function(b){if(b.ox>bx+N||b.oz>bz+N||b.ox+B<bx||b.oz+B<bz)return;var o=b.o;
  for(var j=0;j<o.length;j+=8){var k=o[j+7];if(k===5){splat(o[j],o[j+2],o[j+4]*.4,o[j+5]);continue}var t=GEO.tpl[k];splat(o[j],o[j+2],t.r*o[j+4]*(k<2?.6:.8),t.h*o[j+5]*.8)}});
 for(var i=0;i<N*N;i++)S0.d[i*4]=f[i]*255;
 S0.t.needsUpdate=true;S0.box=[bx,bz,size]}

function geoLakeMesh(D){var TH=window.THREE,A=[],r=D.r,ox=r.mx[0],oz=-r.my[0];
 D.lakes.forEach(function(L){var pts=L.p.map(function(p){return new TH.Vector2(p[0],p[1])});
  TH.ShapeUtils.triangulateShape(pts,[]).forEach(function(t){t.forEach(function(v){A.push(L.p[v][0]-ox,L.lv,-L.p[v][1]-oz,0,0,0,1)})})});
 /* Flüsse nur bei Brienzersee (bzData) – sonst blockiert die Vorbereitung andere Seen-Routen */
 if(isGfxGpxSee(r)&&typeof bzData==='function')bzData().riv.forEach(function(V){var prev=null;for(var k=0;k<V.p.length;k++){var a=V.p[k],h=geoDem(D,a[0],-a[1]);if(h===null){prev=null;continue}
  var cur=[a[0],h+.8,-a[1]];
  if(prev){var dx=cur[0]-prev[0],dz=cur[2]-prev[2],l=Math.hypot(dx,dz)||1,nx=-dz/l*V.hw,nz=dx/l*V.hw;
   var rh=geoRoadH(D,cur[0],cur[2]),r0=geoRoadH(D,prev[0],prev[2]);
   if(rh.d>V.hw+8&&r0.d>V.hw+8){var y0=Math.min(prev[1],Math.min(r0.y+.6,r0.d<64?r0.e-.5:1e9)),y1=Math.min(cur[1],Math.min(rh.y+.6,rh.d<64?rh.e-.5:1e9));
    qd(A,[prev[0]+nx-ox,y0,prev[2]+nz-oz],[cur[0]+nx-ox,y1,cur[2]+nz-oz],[cur[0]-nx-ox,y1,cur[2]-nz-oz],[prev[0]-nx-ox,y0,prev[2]-nz-oz],[0,0,0],1)}}
  prev=cur}});
 var m=mkBuf(A);m.ox=ox;m.oz=oz;return m}
function geoWater(geo,M){
 var E=GEO.E,u=t3U();u.uM=M;u.uHzC=E.uHz.map(geoDisp);u.uSkyC=u.uHzC.map(function(v,k){return v*[.62,.78,1][k]});
 u.uHaze=E.uHaze*1.2;u.uDark=({morgen:.9,tag:1,abend:.72,nacht:.22}[ENV.tod]||1)*({wolkig:.9,regen:.78}[ENV.wx]||1);
 u.uT=(performance.now()%600000)/1000;t3Push(geo,geoWaterMat(),u)}
function geoWaterMat(){if(GEO.wmat)return GEO.wmat;var I=m4(),z=[0,0,0];
 return GEO.wmat=t3Mat('attribute vec3 aP;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uCam;'+GEO_PROJ+'varying vec3 vW;varying vec3 vR;'
 +'void main(){vec3 w=(uM*vec4(aP,1.0)).xyz;vR=w;vW=w+uCam;gl_Position=proj(w);}',
 GEO_PREC+'varying vec3 vW;varying vec3 vR;uniform vec3 uHzC;uniform vec3 uSkyC;uniform float uHaze;uniform float uDark;uniform float uT;uniform sampler2D uWave;'
 +'void main(){float d=length(vR);float near=1.0-smoothstep(50.0,500.0,d);vec3 V=-vR/max(d,0.01);'
 +' vec2 a=texture2D(uWave,vW.xz*0.09+vec2(uT*0.012,uT*0.008)).xy+texture2D(uWave,vW.zx*0.05-vec2(uT*0.009,0.0)).xy-1.0;'
 +' vec3 N=normalize(vec3(a.x*(0.45+0.35*near),1.0,a.y*(0.45+0.35*near)));float c1=1.0-max(dot(N,V),0.0);float fr=c1*c1;fr*=fr;'
 +' vec3 deep=vec3(0.05,0.34,0.44);vec3 c=mix(deep,uSkyC,clamp(fr*0.95+0.12,0.0,0.88))*uDark;'
 +' vec3 L=normalize(vec3(0.35,0.85,0.25));c+=uSkyC*(0.08+0.14*near)*pow(max(dot(reflect(-V,N),L),0.0),40.0);'
 +' float f=1.0-exp(-max(d-120.0,0.0)/uHaze);gl_FragColor=vec4(mix(c,uHzC,f*0.9),1.0);}',
 t3Uni([['uM',I],['uVP',I],['uCam',z],['uHzC',z],['uSkyC',z],['uHaze',9000],['uDark',1],['uT',0],['uWave',GEO.dt.gn]]))}
function geoDisp(x){var a=clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0,1);return Math.sqrt(a)*(1.03-.03*a)}
function geoFrame(r){
 if(GEO.fAt===G.last)return;GEO.fAt=G.last;
 var U=T3.U,meI=geoMeI(r);GEO.E=geoEnv();
 if(S.q3d!==1&&ENV.tod!=='nacht'&&ENV.wx!=='nebel')geoShadowUpdate(r,meI);else if(GEO.sh){GEO.sh.box=[1e7,1e7,1];GEO.sh.key=''}
 geoDrawWorld(r,U.uCam,U.uVP);
 /* Himmel zuletzt, damit verdeckte Pixel entfallen */
 if(GEO.skyU){t3Push(G.skyGeo,GEO.mats.sky,GEO.skyU);GEO.skyU=null}}

/* ---------- Einhängen ---------- */
function geoRoute(){return typeof R!=='undefined'&&R?R.route:null}
function geoOn(r){return !!(r&&r._geo&&geoActive(r))}
var _geoStart=startRide;startRide=function(cfg){var o=_geoStart.apply(this,arguments);geoBegin();return o};
var _geoEnd=endRide;endRide=function(keep){var o=_geoEnd.apply(this,arguments);if(!R||R.ended)geoVeil(false);return o};
function geoBegin(){var r=geoRoute();if(!geoHas(r)||!GEO.on){geoVeil(false);return}
 var D=geoLoad(r);if(!D)return;geoSkyLoad();
 if(r._geo&&GEO.W&&GEO.W.D===D&&GEO.W.ready&&Math.abs(geoMeI(r)-GEO.W.at)<100)return;
 if(GEO.W&&GEO.W.D===D){GEO.W.ready=false;GEO.W.t0=performance.now();GEO.W.at=-1e9}
 if(D.st<3){geoVeil(true);setTimeout(geoKick,0)}}
var _geoRender=render3d;
render3d=function(){var r=geoRoute();
 if(r&&geoHas(r)){if(!GEO.on){if(r._geo){geoClearWorld();geoSync(r,false)}if(G&&G.chunks){for(var k in G.chunks){if(G.chunks[k].buf.geoStub){geoUnstub();break}}}geoVeil(false)}
  else{if(!geoData(r)&&geoLoad(r)){geoSkyLoad();geoBegin()}else if(geoPending(r)&&!GEO.kicking)geoKick();
   if(!geoPending(r)&&GEO.veil&&GEO.veil.style.opacity==='1')geoVeil(false)}}
 else if(GEO.veil&&GEO.veil.style.opacity==='1')geoVeil(false);
 return _geoRender.apply(this,arguments)};
var _geoChunk=buildChunk;
buildChunk=function(r,c){if(r._geo||geoPending(r))return {o:[0,0,0],buf:{geoStub:1},used:performance.now()};return _geoChunk(r,c)};
var _geoDrawBuf=drawBuf;drawBuf=function(o,M,tint){if(o&&o.geoStub)return;return _geoDrawBuf(o,M,tint)};
var _geoSky10=sky10Draw;
sky10Draw=function(W,H,hy,s0,s1,fog,now){var r=geoRoute();
 if(geoOn(r)&&GEO.sky&&sky10Init()){GEO.E=geoEnv();var S0=GEO.sky,u=geoApplyEnv({}),TH=window.THREE;
  var inv=new TH.Matrix4().fromArray(T3.U.uVP).invert();u.uInv=new Float32Array(inv.elements);u.uSky=S0.t;u.uRange=S0.J.range;u.uRot=S0.J.sunAz-Math.atan2(SUN10[2],SUN10[0]);
  GEO.skyU=u;return true}
 return _geoSky10(W,H,hy,s0,s1,fog,now)};
var _geoRing=drawRing1626;drawRing1626=function(o,M){var r=geoRoute();if(r&&(r._geo||geoPending(r)))return;return _geoRing(o,M)};
/* Geo aktiv: keine i11-Mesh-Kegel/Büsche – Vegetation nur als CC0-Fotobillboards */
var _geoInst=drawInst11;drawInst11=function(VP,cam,fog,FR,dark,now,riders){var r=geoRoute();if(r&&(r._geo||geoPending(r)))return;return _geoInst.apply(this,arguments)};
var _geoGates=drawGates3d;
drawGates3d=function(r,cam,VP,dark,FR){if(geoOn(r)){geoFrame(r);return _drawGates3d_gpx.apply(this,arguments)}
 if(r&&(r._geo||geoPending(r)))return _drawGates3d_gpx.apply(this,arguments);return _geoGates.apply(this,arguments)};
var _geoGpx3=gpx3Draw;gpx3Draw=function(VP,cam){var r=geoRoute();if(r&&(r._geo||geoPending(r)))return;return _geoGpx3(VP,cam)};
var _geoKick3=gpx3Kick;gpx3Kick=function(){var r=geoRoute(),D=geoData(r);if(GEO.on&&geoHas(r)&&D&&D.st<3)return;return _geoKick3()};
var _geoQ3=q3Apply;q3Apply=function(){_geoQ3.apply(this,arguments);var r=geoRoute();if(r&&(r._geo||geoPending(r))&&G)G.range=Math.min(G.range,40)};
var _geoReset=t3Reset;
t3Reset=function(){_geoReset();geoClearWorld();GEO.iv=null;GEO.sh=null;
 Object.keys(GEO.D).forEach(function(id){var D=GEO.D[id];D.water=null;D.L.forEach(function(lv){lv.list.forEach(function(T){T.mesh=null;T.tex=null})})})};
