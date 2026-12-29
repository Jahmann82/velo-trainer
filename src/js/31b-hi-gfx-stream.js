/* ========== v0.16.148: Streaming + Sprung-Überblendung für see/coast/alp ==========
   Geländestücke samt Vegetation liegen mindestens 2.4 km voraus bereit.
   Beim Start mit Countdown füllt ein Ladebildschirm den Puffer; danach baut eine
   zeitlich gedeckelte Leerlauf-Aufgabe nach. Vegetation: nah 3D-Modelle, mittel
   vereinfachte Modelle, fern Billboards; Übergänge per Raster-Überblendung (Dither).
   Grosse Positions-Sprünge (> Pufferlänge): kurz auf Dunst/Schwarz überblenden,
   Puffer am Ziel synchron vorbauen, dann einblenden. */
var HISTREAM={ahead:3000,draw:2600,min:2200,budget:4,cl:40,ride:null,loading:null,idle:0,mats:null,
 mesh:null,blocks:{},lastDist:null,spent:0,frame:-1,built:0,loadingShown:0,forward:[0,1],
 jump:null,jumpShown:0,jumpMs:450};
/* Klassen: 0 Bäume, 1 Büsche/Steine, 2 Gras. [nah→mittel ab, bis, mittel→fern ab, bis, Fade-Breite] */
var HIS_CLS=[[35,55,110,160,.2],[18,28,50,75,.18],[12,20,30,45,.2]];
var HIS_KIND={tree:0,pine:0,bush:1,bush2:1,rock:1,grass:2,grass2:2};

function hiStreamGroup(imp,props){
 var n=imp.length/12;if(!n)return imp;
 var cls=new Uint8Array(n),cnt=[0,0,0];
 props.forEach(function(p){if(p.ii!=null){p.cls=cls[p.ii]=HIS_KIND[p.t]||0}});
 for(var i=0;i<n;i++){var s=i*12,c=cls[i],h=hash(imp[s]*1.37+imp[s+2]*.71);cnt[c]++;
  /* iC.z = Sichtgrenze; vollständig eingeblendet wird spätestens 300 m vor der Kamera */
  if(c===0)imp[s+10]=h<.3?2600:800+h*1500;
  else if(c===1){imp[s+10]=400+h*200;imp[s+8]*=1.1;imp[s+3]*=1.1}
  else{imp[s+10]=375+h*40;imp[s+3]*=1.35}
  imp[s+11]+=2*c}
 HISTREAM._cnt=cnt;
 return imp;
}

/* ---------- 3D-Modelle für nah und mittel ---------- */
function hiStreamMeshes(){
 if(HISTREAM.mesh)return HISTREAM.mesh;
 var TH=window.THREE;
 /* aQ.w: 1 = zur Kamera gedreht, 0 = in der Welt fixiert */
 function card(V,ang,sc,sh,face,off,flip){
  var cs=Math.cos(ang),sn=Math.sin(ang),o=off||[0,0],u0=flip?1:0,u1=1-u0,ht=sc<1?.97*sc+.06:1;
  [[-sc,0,u0,1],[sc,0,u1,1],[sc,ht,u1,0],[-sc,0,u0,1],[sc,ht,u1,0],[-sc,ht,u0,0]].forEach(function(q){
   V.push(o[0]+cs*q[0],q[1],o[1]+sn*q[0],q[2],q[3],sh,face)})}
 function mk(V){var ib=new TH.InterleavedBuffer(new Float32Array(V),7);
  return {aP:new TH.InterleavedBufferAttribute(ib,3,0),aQ:new TH.InterleavedBufferAttribute(ib,4,3)}}
 var near=[],mid=[],far=[];
 card(far,0,1,1,1);
 /* Alle Flächen nutzen die ganze Bildzelle, damit keine Schnittkanten entstehen */
 card(mid,0,1,1,1);card(mid,0,.8,.88,0,[0,.06],true);
 card(near,0,1,1,1);card(near,0,.86,.86,0,[0,.14],true);card(near,Math.PI/2,.8,.94,0,[.14,0],false);
 return HISTREAM.mesh=[mk(near),mk(mid),mk(far)];
}

function hiStreamIGeo(mesh,ib,n){
 var TH=window.THREE,g=new TH.InstancedBufferGeometry();
 g.setAttribute('aP',mesh.aP);g.setAttribute('position',mesh.aP);g.setAttribute('aQ',mesh.aQ);
 g.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));g.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));g.setAttribute('iC',new TH.InterleavedBufferAttribute(ib,4,8));
 g.instanceCount=n;g.boundingSphere=new TH.Sphere();return g;
}
function hiStreamDropGeo(g){if(!g)return;g.deleteAttribute('aP');g.deleteAttribute('aQ');g.deleteAttribute('position');g.dispose()}

/* Vorbereitung eines Stücks: Hüllradius und LOD-Geometrie (einmalig) */
function hiStreamPrep(H){
 if(H.veg!==undefined)return H.veg;
 H.veg=null;H.rad=0;if(!H.imp)return null;
 var ib=H.imp.attributes.iA.data,A=ib.array,n=A.length/12,r=0,mx=0,cnt=H.cnt||[n,0,0];
 for(var i=0;i<n;i++){var o=i*12;r=Math.max(r,Math.hypot(A[o],A[o+2]));mx=Math.max(mx,A[o+10])}
 H.rad=r+12;
 return H.veg={n:n,r:H.rad,mx:mx,cnt:cnt,sub:A,ib:ib,geo:[null,null,hiStreamIGeo(hiStreamMeshes()[2],ib,n)]};
}
var _buildChunk_stream=buildChunk;
buildChunk=function(r,c){
 var ch=_buildChunk_stream(r,c),H=ch.buf&&ch.buf.hi;
 if(H){H.cnt=H.imp?HISTREAM._cnt:[0,0,0];H.born=performance.now();H.uid=++HISTREAM.built;hiStreamPrep(H)}
 return ch;
};

/* ---------- Shader ---------- */
var HIS_DITHER='float dith(){return fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(0.06711056,0.00583715))));}';
function hiStreamMats(){
 if(HISTREAM.mats||!HIREAL.mats)return HISTREAM.mats;
 var T=HIREAL.tex,M={};
 function gl4(k){var C=HIS_CLS[k];return 'vec4('+[C[0],C[1],C[2],C[3]].map(function(x){return x.toFixed(1)}).join(',')+')'}
 var IV='attribute vec3 aP;attribute vec4 aQ;attribute vec4 iA,iB,iC;uniform mat4 uM,uVP;uniform float uL,uIn;'
  +'varying vec2 vU;varying vec2 vI;varying float vD;varying vec2 vF;'
  +'void main(){vec3 b=(uM*vec4(iA.xyz,1.0)).xyz;float d=length(b.xz);'
  +'float cl=floor(iC.w*0.5+0.01);vec4 C=cl<0.5?'+gl4(0)+':(cl<1.5?'+gl4(1)+':'+gl4(2)+');'
  +'float fw=cl<0.5?'+HIS_CLS[0][4].toFixed(2)+':(cl<1.5?'+HIS_CLS[1][4].toFixed(2)+':'+HIS_CLS[2][4].toFixed(2)+');'
  +'float fin=1.0,fout=0.0;'
  +'if(uL<0.5)fout=smoothstep(C.x,C.y,d);else if(uL<1.5){fin=smoothstep(C.x,C.y,d);fout=smoothstep(C.z,C.w,d);}else fin=smoothstep(C.z,C.w,d);'
  +'float lim=iC.z;float ff=1.0-smoothstep(lim*(1.0-fw),lim,d);fin=min(fin,ff*uIn);'
  +'if(fin<=fout){gl_Position=vec4(2.0,2.0,2.0,1.0);vF=vec2(0.0,1.0);vU=vec2(0.0);vI=vec2(0.0);vD=d;return;}'
  +'vec2 to=normalize(b.xz+vec2(1e-4));vec2 rt=vec2(-to.y,to.x);'
  +'float hw=iA.w;vec2 off;'
  +'if(aQ.w>0.5)off=rt*aP.x*hw;'
  +'else{float an=fract(sin(dot(iB.xy+iC.xy,vec2(12.9,78.2))+iC.y*91.0)*437.5)*6.2832;float ca=cos(an),sa=sin(an);'
  +' off=vec2(aP.x*ca-aP.z*sa,aP.x*sa+aP.z*ca)*abs(hw);}'
  +'vec3 w=b+vec3(off.x,aP.y*iC.x,off.y);'
  +'vU=iB.xy+aQ.xy*iB.zw;vU.y=1.0-vU.y;vI=vec2(iC.y*aQ.z,mod(iC.w,2.0));vD=length(b);vF=vec2(fout,fin);gl_Position=uVP*vec4(w,1.0);}';
 var IF=HIR_PREC+HIR_LIGHT+HIS_DITHER+'varying vec2 vU;varying vec2 vI;varying float vD;varying vec2 vF;uniform sampler2D uA,uB;'
  +'void main(){if(vF.x>0.0||vF.y<1.0){float n=dith();if(n<vF.x||n>=vF.y)discard;}'
  +'vec4 t;if(vI.y<0.5)t=texture2D(uA,vU);else t=texture2D(uB,vU);'
  +'if(t.a<0.36-0.12*smoothstep(40.0,250.0,vD))discard;'
  +'vec3 a=t.rgb;a=a*vec3(0.92,1.04,0.86);'
  +'vec3 c=lin(a*vI.x)*(uAmb*1.05+uSunC*0.75);'
  +'gl_FragColor=vec4(haze(aces(c),vD),1.0);}';
 M.veg=t3Mat(IV,IF,hiRealUni([['uL',0],['uIn',1],['uA',T.impA],['uB',T.impB]]));

 /* Häuser mit derselben Überblendung */
 var H0=HIREAL.mats.house;
 var HV='attribute vec3 aP;attribute vec4 aC;attribute vec2 aU;uniform mat4 uM,uVP;uniform vec4 uBand;uniform float uIn;varying vec4 vC;varying vec2 vU;varying float vD;varying vec2 vF;'
  +'void main(){vec4 w=uM*vec4(aP,1.0);vD=length(w.xyz);vC=aC;vU=aU;float d=length(w.xz);'
  +'float fin=uBand.y>0.0?smoothstep(uBand.x,uBand.y,d):1.0;float fout=uBand.w>0.0?smoothstep(uBand.z,uBand.w,d):0.0;'
  +'vF=vec2(fout,min(fin,uIn));gl_Position=uVP*w;}';
 var HF=HIS_DITHER_WRAP(H0.fragmentShader);
 M.house=t3Mat(HV,HF,hiRealUni([['uBand',[0,0,0,0]],['uIn',1],['uPlas',T.plas],['uRoof',T.roof],['uWood',T.wood]]));

 /* Fernhäuser als Billboard */
 var BV='attribute vec2 aP;attribute vec4 iA,iB,iC;uniform mat4 uM,uVP;uniform vec4 uBand;uniform float uIn;varying vec2 vQ;varying vec3 vW;varying vec3 vR;varying float vD;varying vec2 vF;varying float vS;'
  +'void main(){vec3 b=(uM*vec4(iA.xyz,1.0)).xyz;float d=length(b.xz);'
  +'float fin=min(smoothstep(uBand.x,uBand.y,d),(1.0-smoothstep(uBand.z,uBand.w,d))*uIn);'
  +'vec2 to=normalize(b.xz+vec2(1e-4));vec2 rt=vec2(-to.y,to.x);'
  +'vec3 w=b+vec3(rt.x*aP.x*iA.w,aP.y*iB.w,rt.y*aP.x*iA.w);'
  +'vQ=aP;vW=iB.rgb;vR=iC.rgb;vS=iC.w;vD=length(b);vF=vec2(0.0,fin);gl_Position=fin<=0.0?vec4(2.0,2.0,2.0,1.0):uVP*vec4(w,1.0);}';
 var BF=HIR_PREC+HIR_LIGHT+HIS_DITHER+'varying vec2 vQ;varying vec3 vW;varying vec3 vR;varying float vD;varying vec2 vF;varying float vS;'
  +'void main(){if(vF.y<1.0&&dith()>=vF.y)discard;float x=abs(vQ.x);vec3 a;'
  +'if(vQ.y<vS){if(x>0.86)discard;vec2 f=fract(vec2(vQ.x*1.6,vQ.y/vS*2.0));a=vW;if(f.x>0.3&&f.x<0.7&&f.y>0.3&&f.y<0.75)a=vec3(0.18,0.22,0.28);}'
  +'else{float k=(vQ.y-vS)/(1.0-vS);if(x>1.0-k)discard;a=vR;}'
  +'vec3 c=lin(a)*(uAmb+uSunC*0.55);gl_FragColor=vec4(haze(aces(c),vD),1.0);}';
 M.hb=t3Mat(BV,BF,hiRealUni([['uBand',[0,0,0,0]],['uIn',1]]));
 return HISTREAM.mats=M;
}
function HIS_DITHER_WRAP(fs){return fs.replace('void main(){float m=vC.a;',HIS_DITHER+'varying vec2 vF;void main(){if(vF.x>0.0||vF.y<1.0){float n=dith();if(n<vF.x||n>=vF.y)discard;}float m=vC.a;')}

/* Vereinfachtes Haus (Wände und Dach ohne Kleinteile) */
function hiStreamHouseMid(list){
 var S=HIREAL.sun,out=[],bb=[];
 list.forEach(function(h){
  var mods=HIREAL.houses[h.t],m=mods[Math.floor(h.seed*mods.length)%mods.length],cs=Math.cos(h.yaw),sn=Math.sin(h.yaw),chal=h.t==='chalet';
  var cx=(m.min[0]+m.max[0])/2,cz=(m.min[2]+m.max[2])/2,tintV=.9+h.seed*.15;
  var wall=[.7,.68,.62],roof=chal?[.30,.26,.24]:(h.seed<.5?[.46,.20,.14]:[.33,.30,.29]);
  m.parts.forEach(function(pt){
   if(pt.name!=='wall'&&pt.name!=='roof'&&pt.name!=='glass')return;
   var code=pt.name==='glass'?.9:pt.name==='roof'?.3:(chal?.5:.1),col=pt.name==='glass'?[.16,.22,.28]:pt.name==='roof'?roof:(chal?[.33,.21,.13]:[Math.min(.8,pt.col[0]*.72),Math.min(.8,pt.col[1]*.72),Math.min(.8,pt.col[2]*.72)]);
   if(pt.name==='wall')wall=col;
   for(var q=0;q<pt.I.length;q++){var vi=pt.I[q],p=vi*3,x=pt.P[p]-cx,y=pt.P[p+1]-m.min[1],z=pt.P[p+2]-cz;
    var nx=pt.N[p]*cs+pt.N[p+2]*sn,nz=-pt.N[p]*sn+pt.N[p+2]*cs,l=(.62+.6*Math.max(0,nx*S[0]+pt.N[p+1]*S[1]+nz*S[2]))*tintV;
    out.push(h.x+cs*x+sn*z,h.y+y,h.z-sn*x+cs*z,col[0]*l,col[1]*l,col[2]*l,code,pt.U[vi*2],pt.U[vi*2+1])}
  });
  var hw=(m.max[0]-m.min[0]+m.max[2]-m.min[2])*.27,ht=m.max[1]-m.min[1];
  bb.push(h.x,h.y,h.z,hw,wall[0]*.9,wall[1]*.9,wall[2]*.9,ht,roof[0],roof[1],roof[2],.62);
 });
 var TH=window.THREE,g=new TH.InstancedBufferGeometry(),ib=new TH.InstancedInterleavedBuffer(new Float32Array(bb),12,1);
 if(!HIR_QUAD)HIR_QUAD=new TH.BufferAttribute(new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1]),2);
 g.setAttribute('aP',HIR_QUAD);g.setAttribute('position',HIR_QUAD);
 g.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));g.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));g.setAttribute('iC',new TH.InterleavedBufferAttribute(ib,4,8));
 g.instanceCount=list.length;g.boundingSphere=new TH.Sphere();
 return {mid:out.length?t3Geo(out,9,[['aP',3],['aC',4],['aU',2]]):null,bb:g};
}
function hiStreamHouses(H,full){
 if(!H.houses.length||!HIREAL.gltfOk)return;
 if(!H.hlod)H.hlod=hiStreamHouseMid(H.houses);
 if(full&&!H.hgeo)H.hgeo=hiRealHouseGeo(H.houses);
}
function hiStreamNear(H,lv){var g=H.veg;if(g&&!g.geo[lv])g.geo[lv]=hiStreamIGeo(hiStreamMeshes()[lv],g.ib,g.n)}
function hiStreamFree(H){
 if(H.veg){H.veg.geo.forEach(hiStreamDropGeo);H.veg=null}
 if(H.hlod){if(H.hlod.mid)H.hlod.mid.dispose();hiStreamDropGeo(H.hlod.bb);H.hlod=null}
}

/* ---------- Zeichnen ---------- */
var HIS_H=[160,240,480,600,2100,2500];
var HIS_HB=[[0,0,HIS_H[0],HIS_H[1]],[HIS_H[0],HIS_H[1],HIS_H[2],HIS_H[3]],[HIS_H[2],HIS_H[3],HIS_H[4],HIS_H[5]]];
function hiStreamView(){return {klar:HISTREAM.draw,wolkig:HISTREAM.draw,regen:700,nebel:160}[ENV.wx||'klar']||HISTREAM.draw}
function hiStreamFade(H){
 /* Neue Stücke werden weit draussen weich eingeblendet; der Startpuffer steht sofort */
 if(H.fade==null)H.fade=HISTREAM.settling?1:0;
 if(H.fade<1)H.fade=Math.min(1,(performance.now()-(H.seen||(H.seen=performance.now())))/700);
 return H.fade;
}
function hiStreamSync(){
 var M=hiStreamMats();if(!M)return null;
 if(HISTREAM.frame===G.last)return M;HISTREAM.frame=G.last;
 var base=HIREAL.mats.main.uniforms;
 ['veg','house','hb'].forEach(function(k){var u=M[k].uniforms;['uVP','uCam','uSunC','uAmb','uHaze','uHazeR'].forEach(function(n){u[n].value=base[n].value})});
 var cam=T3.U.uCam,ah=sdist(R.route,R.dist+6),dx=ah.p[0]-cam[0],dz=ah.p[2]-cam[2],l=Math.hypot(dx,dz)||1;
 HISTREAM.forward=[dx/l,dz/l];
 HISTREAM.stats=[0,0,0];
 return M;
}
function hiStreamBehind(M,d,r){var f=HISTREAM.forward;return d>r+350&&(M[12]*f[0]+M[14]*f[1])<-r}
/* Anzahl Instanzen dieses Stücks, die in Stufe lv sichtbar sein können */
function hiStreamLvl(g,lv,d){
 var n=0,lo=d-g.r,hi=d+g.r;
 for(var c=0;c<3;c++){if(!g.cnt[c])continue;var C=HIS_CLS[c];
  if(lv===0?lo<C[1]:lv===1?(hi>C[0]&&lo<C[3]):hi>C[2])n+=g.cnt[c]}
 return n;
}
function hiStreamDrawChunk(H,M,d){
 var S2=hiStreamSync();if(!S2)return;
 var view=hiStreamView(),fade=hiStreamFade(H);
 if(fade<1&&d-H.rad<Math.min(view,900))fade=H.fade=1;
 H.vis=G.last;
 if(d-H.rad>view)return;
 var g=H.veg;
 if(g&&d-g.r<=g.mx&&!hiStreamBehind(M,d,g.r)){
  g.sent=G.last;
  if(d-g.r>HIS_CLS[0][3]+5)HISTREAM.farQ.push({H:H,g:g,M:M,fade:fade});
  else for(var lv=0;lv<3;lv++){var n=hiStreamLvl(g,lv,d);if(!n||!g.geo[lv])continue;
   t3Push(g.geo[lv],S2.veg,{uM:M,uL:lv,uIn:fade});HISTREAM.stats[lv]+=n}
 }
 if(H.houses.length&&HIREAL.gltfOk&&d-40<Math.min(HIS_H[5],view)&&!hiStreamBehind(M,d,50)){
  var lo2=d-45,hi2=d+45;if(!H.hlod)return;H.hsent=G.last;
  if(lo2<HIS_H[1]&&H.hgeo)t3Push(H.hgeo,S2.house,{uM:M,uBand:HIS_HB[0],uIn:fade});
  if(H.hlod.mid&&hi2>HIS_H[0]&&lo2<HIS_H[3])t3Push(H.hlod.mid,S2.house,{uM:M,uBand:HIS_HB[1],uIn:fade});
  if(hi2>HIS_H[2]&&H.hlod.bb)t3Push(H.hlod.bb,S2.hb,{uM:M,uBand:HIS_HB[2],uIn:fade});
 }
}
HISTREAM.farQ=[];

/* Ferne Vegetation wird zu Blöcken aus 4 Stücken gebündelt */
var HIS_B=4;
function hiStreamBlock(r,bi,treesOnly){
 var key=bi+(treesOnly?'t':''),B=HISTREAM.blocks[key],nC=Math.ceil(r.n/CH),c0=bi*HIS_B,c1=Math.min(nC,c0+HIS_B),parts=[];
 for(var c=c0;c<c1;c++){var ch=G.chunks[c];if(!ch||!ch.buf.hi)return null;parts.push(ch)}
 if(B&&B.parts.length===parts.length&&B.parts.every(function(p,i){return p===parts[i]}))return B;
 if(B)hiStreamDropGeo(B.geo);
 var o=parts[0].o,n=0;
 parts.forEach(function(ch){var g=ch.buf.hi.veg;if(g)n+=treesOnly?g.cnt[0]:g.n});
 var arr=new Float32Array(n*12),k=0;
 parts.forEach(function(ch){var g=ch.buf.hi.veg;if(!g)return;
  for(var i=0;i<g.n;i++){var s=i*12;if(treesOnly&&g.sub[s+11]>=2)continue;
   for(var j=0;j<12;j++)arr[k+j]=g.sub[s+j];
   arr[k]+=ch.o[0]-o[0];arr[k+1]+=ch.o[1]-o[1];arr[k+2]+=ch.o[2]-o[2];k+=12}});
 var TH=window.THREE,ib=new TH.InstancedInterleavedBuffer(arr,12,1);
 B=HISTREAM.blocks[key]={parts:parts,o:o,n:n,geo:hiStreamIGeo(hiStreamMeshes()[2],ib,n)};
 return B;
}
function hiStreamDrawRest(r){
 var cam=G.cam,ci=Math.floor((sdist(r,R.dist).i)/CH),nC=Math.ceil(r.n/CH),view=hiStreamView(),now=G.last;
 var nDraw=Math.min(nC-1,Math.ceil(Math.min(view,(G.range||440)*SEG)/HISTREAM.cl)),nKeep=Math.min(nC-1,Math.ceil(HISTREAM.ahead/HISTREAM.cl));
 for(var k=0;k<=nKeep;k++){var ch=G.chunks[(ci+k)%nC];if(!ch||!ch.buf.hi)continue;ch.used=now;var H=ch.buf.hi;
  if(H.drawn!==now&&k<=nDraw)drawBuf(ch.buf,mT(ch.o[0]-cam[0],ch.o[1]-cam[1],ch.o[2]-cam[2]));
  if(H.vis===now&&H.imp&&k<=Math.ceil(900/HISTREAM.cl))HIREAL.lodVis+=H.imp.instanceCount}
 var S2=HISTREAM.mats,Q=HISTREAM.farQ;HISTREAM.farQ=[];if(!S2)return;
 var byB={};Q.forEach(function(q){var bi=Math.floor(q.H.c/HIS_B);(byB[bi]=byB[bi]||[]).push(q)});
 Object.keys(byB).forEach(function(key){var L=byB[key],bi=+key,want=0,treesOnly=true;
  for(var c=bi*HIS_B;c<Math.min(nC,bi*HIS_B+HIS_B);c++){var ch=G.chunks[c];if(!ch||!ch.buf.hi){want=-1;break}if(ch.buf.hi.veg)want++}
  if(L.length===want&&L.every(function(q){return q.fade>=1})){
   L.forEach(function(q){if(Math.hypot(q.M[12],q.M[14])-q.g.r<620)treesOnly=false});
   var B=hiStreamBlock(r,bi,treesOnly);
   if(B){if(B.n)t3Push(B.geo,S2.veg,{uM:mT(B.o[0]-cam[0],B.o[1]-cam[1],B.o[2]-cam[2]),uL:2,uIn:1});HISTREAM.stats[2]+=B.n;return}}
  L.forEach(function(q){t3Push(q.g.geo[2],S2.veg,{uM:q.M,uL:2,uIn:q.fade});HISTREAM.stats[2]+=q.g.n})});
 for(var key in HISTREAM.blocks){var Bl=HISTREAM.blocks[key];if(!Bl.parts[0].buf.hi){hiStreamDropGeo(Bl.geo);delete HISTREAM.blocks[key]}}
}

/* ---------- Vorladen ---------- */
function hiStreamRange(r){
 var s=mod(R.dist,r.len),i=Math.floor(s/SEG)%r.n,ci=Math.floor(i/CH),nC=Math.ceil(r.n/CH);
 return {ci:ci,i:i,s:s,nC:nC,n:Math.min(nC-1,Math.ceil(HISTREAM.ahead/HISTREAM.cl))};
}
function hiStreamMake(r,c){var ch=G.chunks[c]=buildChunk(r,c);ch.used=G.last||performance.now();ch.buf.hi.fade=HISTREAM.settling?1:0;return ch}
/* Wie viele Meter voraus ist alles fertig? */
function hiStreamReady(r){
 var g=hiStreamRange(r);
 var off=g.s-g.ci*HISTREAM.cl;
 for(var k=0;k<=g.n;k++){var ch=G.chunks[(g.ci+k)%g.nC];if(!ch||!ch.buf.hi)return Math.max(0,k*HISTREAM.cl-off)}
 return Math.min(r.len,(g.n+1)*HISTREAM.cl-off);
}
function hiStreamFill(r,upTo,budget){
 var g=hiStreamRange(r),t0=performance.now(),lim=Math.min(g.n,Math.ceil(upTo/HISTREAM.cl)),done=0;
 var c0=Math.floor((g.i-3)/CH);
 if(c0<g.ci&&!G.chunks[mod(c0,g.nC)]){hiStreamMake(r,mod(c0,g.nC));done++}
 for(var k=0;k<=lim;k++){var c=(g.ci+k)%g.nC,ch=G.chunks[c];
  if(!ch){if(budget>=0&&done>0&&performance.now()-t0>budget)break;ch=hiStreamMake(r,c);done++}
  var H=ch.buf.hi;if(!H)continue;
  if(k<=Math.ceil(320/HISTREAM.cl)){hiStreamNear(H,0);hiStreamNear(H,1)}
  var full=k<=Math.ceil(480/HISTREAM.cl);
  if(H.houses.length&&HIREAL.gltfOk&&(!H.hlod||(full&&!H.hgeo))&&(budget<0||k<10||performance.now()-t0<budget)){hiStreamHouses(H,full);done++}
 }
 /* Billboard-Blöcke voraus bereitlegen, damit das Bild sie nur noch zeichnet */
 if(budget<0||performance.now()-t0<budget+2){
  var bi0=Math.floor(g.ci/HIS_B),bi1=Math.floor((g.ci+lim)/HIS_B);
  for(var bi=bi0;bi<=bi1;bi++){hiStreamBlock(r,bi,false);hiStreamBlock(r,bi,true)}
 }
 var ms=performance.now()-t0;HISTREAM.spent=ms;return done;
}
function hiStreamPrepNear(r){
 var g=hiStreamRange(r),lim=Math.ceil(480/HISTREAM.cl);
 for(var k=0;k<=lim;k++){var ch=G.chunks[(g.ci+k)%g.nC];if(!ch||!ch.buf.hi)continue;var H=ch.buf.hi;
  if(k<=Math.ceil(320/HISTREAM.cl)){hiStreamNear(H,0);hiStreamNear(H,1)}
  if(H.houses.length&&HIREAL.gltfOk)hiStreamHouses(H,k<=Math.ceil(480/HISTREAM.cl))}
}
function hiStreamNearMissing(r){
 var g=hiStreamRange(r),lim=Math.ceil(320/HISTREAM.cl);
 for(var k=0;k<=lim;k++){var ch=G.chunks[(g.ci+k)%g.nC];if(!ch||!ch.buf.hi)return true;var H=ch.buf.hi,gv=H.veg;
  if(gv&&(!gv.geo[0]||!gv.geo[1]))return true;
  if(H.houses.length&&HIREAL.gltfOk&&(!H.hlod||(k<=Math.ceil(480/HISTREAM.cl)&&!H.hgeo&&H.houses.length)))return true}
 return false;
}
function hiStreamIdle(){
 if(HISTREAM.idle&&performance.now()-(HISTREAM.idleAt||0)<400)return;
 var run=function(){HISTREAM.idle=0;
  var r=R&&R.route;if(!r||!hiRealOn(r)||G.fail||curScreen!=='ride')return;
  if(G.spr===false)return;
  /* Schlüssel erst setzen, wenn die Strecke schon im Bild ist; sonst nur weiter planen */
  if(!G.key||G.key!==r.id+'|'+G.spr){HISTREAM.idle=1;HISTREAM.idleAt=performance.now();setTimeout(hiStreamIdle,16);return}
  hiStreamFill(r,HISTREAM.ahead,HISTREAM.loading?18:HISTREAM.budget);
  hiStreamPrepNear(r);
  /* Solange der Puffer oder die Nah-Modelle fehlen, im nächsten Zeitscheibchen weiterbauen */
  if((hiStreamReady(r)<HISTREAM.ahead-HISTREAM.cl||hiStreamNearMissing(r))&&curScreen==='ride'){HISTREAM.idle=1;HISTREAM.idleAt=performance.now();setTimeout(run,0)}
 };
 HISTREAM.idle=1;HISTREAM.idleAt=performance.now();
 setTimeout(run,0);
}

/* Ladebildschirm beim Streckenstart */
function hiStreamOverlay(show,f){
 var el=document.getElementById('hiLoad');
 if(!show){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='hiLoad';el.setAttribute('aria-live','polite');
  el.style.cssText='position:absolute;inset:0;z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:1rem;background:#0d1117;color:#e8edf2;pointer-events:none;font-size:1.3rem';
  el.innerHTML='<div class="t">Landschaft wird geladen …</div><div style="width:16rem;height:.5rem;background:#2a313b;border-radius:.25rem;overflow:hidden"><div class="b" style="height:100%;width:0;background:#ff8a1f"></div></div>';
  $('#ride').appendChild(el)}
 el.querySelector('.b').style.width=Math.round(clamp(f,0,1)*100)+'%';
}
/* Kurze Überblendung bei grossen Positions-Sprüngen (Profil, Demo, Weiterfahren) */
function hiStreamJumpOverlay(a){
 var el=document.getElementById('hiJump');
 if(!(a>0)){if(el)el.remove();return}
 if(!el){el=document.createElement('div');el.id='hiJump';el.setAttribute('aria-hidden','true');
  el.style.cssText='position:absolute;inset:0;z-index:49;pointer-events:none;background:radial-gradient(ellipse at 50% 40%,rgba(120,140,160,.55),#05080c 72%);opacity:0';
  var ride=$('#ride');if(ride)ride.appendChild(el)}
 el.style.opacity=String(clamp(a,0,1));
}
function hiStreamJumpGap(r,from,to){
 if(from==null||to==null)return Infinity;
 var jump=Math.abs(to-from),L=r&&r.len||0;
 if(L>0&&r.loop&&jump>L/2)jump=L-jump;
 return jump;
}
function hiStreamJumpNeeded(r){
 if(HISTREAM.loading)return false;
 /* Erstes Bild einer fortgesetzten Fahrt: Puffer am Ziel fehlt oft ganz */
 if(HISTREAM.lastDist==null)return hiStreamReady(r)<HISTREAM.min;
 var gap=hiStreamJumpGap(r,HISTREAM.lastDist,R.dist);
 if(gap>HISTREAM.ahead)return true;
 /* Demo-Seek leert die Stücke auch bei kürzeren Sprüngen – dann ebenfalls überblenden */
 return gap>HISTREAM.cl*2&&hiStreamReady(r)<HISTREAM.min;
}
function hiStreamJumpDo(r){
 HISTREAM.jumpShown++;
 /* Sofort abdecken, dann am Ziel synchron vorbauen, erst danach einblenden */
 hiStreamJumpOverlay(1);
 HISTREAM.settling=1;HISTREAM.idle=0;
 /* Alte Stücke gehören zur vorigen Position – am Ziel neu und vollständig aufbauen */
 Object.keys(G.chunks).forEach(function(k){t3Free(G.chunks[k].buf)});
 G.chunks={};HISTREAM.blocks={};HISTREAM.farQ=[];
 hiStreamFill(r,HISTREAM.ahead,-1);
 hiStreamPrepNear(r);
 HISTREAM.settling=0;
 var ms=clamp(HISTREAM.jumpMs||450,300,600);
 HISTREAM.jump={t0:performance.now(),dur:ms};
}
function hiStreamJumpTick(){
 var j=HISTREAM.jump;if(!j)return;
 var a=1-clamp((performance.now()-j.t0)/j.dur,0,1);
 hiStreamJumpOverlay(a);
 if(a<=0){HISTREAM.jump=null;hiStreamJumpOverlay(0)}
}
function hiStreamReset(){
 /* Nach Kontextverlust sind die alten GL-Objekte ungültig. Löschen würde Fehler 1282 setzen. */
 HISTREAM.blocks={};HISTREAM.mesh=null;HISTREAM.mats=null;HISTREAM.frame=-1;HISTREAM.farQ=[];
 HISTREAM.lastDist=null;HISTREAM.loading=null;HISTREAM.ride=null;HISTREAM.idle=0;HISTREAM.jump=null;HISTREAM.recover=performance.now()+2500;
 hiStreamOverlay(false);hiStreamJumpOverlay(0);
}
function hiStreamHold(r){
 /* Hi-Gfx baut Geländestücke nur in der Leerlaufzeit, nicht im gemessenen Bild.
    Nach Kontextwiederherstellung darf das Bild kurz nachbauen, bis der Puffer wieder steht. */
 if(HISTREAM.recover&&performance.now()<HISTREAM.recover)return false;
 return !!(r&&hiRealOn(r)&&S.q3d!==1&&!G.fail);
}
function hiStreamOwns(r){
 q3Apply();
 var key=r.id+'|'+G.spr;
 if(G.key!==key){Object.keys(G.chunks).forEach(function(k){t3Free(G.chunks[k].buf)});G.chunks={};G.key=key;HISTREAM.blocks={};HISTREAM.idle=0;t3Free(G.ring);G.ring=mkBuf(ringMesh(r.theme))}
 /* Hi-Gfx baut eigene Vegetation; das einmalige Neu-Erzeugen aller Stücke entfällt */
 G.spr11k='1';
}

var _render3d_stream=render3d;
render3d=function(){
 var r=R&&R.route;
 if(r&&isHiGfx(r)&&G.ok&&S.q3d!==1){
  q3Apply();
  if(G.spr!==false){
   hiStreamOwns(r);hiRealLoadTex();
   var fresh=HISTREAM.ride!==R;
   if(fresh){HISTREAM.ride=R;HISTREAM.lastDist=null;
    var now=performance.now();
    for(var ck in G.chunks){var HH=G.chunks[ck].buf.hi;if(HH)HH.fade=1}
    if(R.cd>0&&TS===1&&!(R.cfg&&R.cfg.demo)){HISTREAM.loading={t0:now};HISTREAM.loadingShown++}}
   if(HISTREAM.loading){
    if(!HISTREAM.loading.painted){HISTREAM.loading.painted=1;hiStreamOverlay(true,0);G.last=performance.now();hiStreamIdle();return}
    var ready=hiStreamReady(r),assets=!!(HIREAL.mats&&HIREAL.gltfOk),el=performance.now()-HISTREAM.loading.t0;
    var f=clamp(ready/HISTREAM.ahead,0,1)*.8+(assets?.2:0);
    /* Ladebildschirm bleibt, bis der Puffer steht – auch wenn der Countdown schon endet */
    if((ready<HISTREAM.ahead||(!assets&&el<2500))&&el<8000){hiStreamOverlay(true,f);G.last=performance.now();hiStreamIdle();return}
    HISTREAM.loading=null;hiStreamOverlay(false);
   }
   /* Grosser Sprung: kurz überblenden, Puffer am Ziel synchron vorbauen, dann einblenden */
   if(hiStreamJumpNeeded(r))hiStreamJumpDo(r);
   HISTREAM.lastDist=R.dist;
   /* Geländestücke entstehen nur in der Leerlaufzeit, nie im gemessenen Bild */
   var g=hiStreamRange(r),tn=performance.now();
   for(var k=-1;k<=g.n;k++){var ch=G.chunks[mod(g.ci+k,g.nC)];if(ch)ch.used=tn}
   HISTREAM.farQ=[];
   var out=_render3d_stream.apply(this,arguments);
   if(HISTREAM.jump)hiStreamJumpTick();
   else hiStreamIdle();
   return out;
  }
 }
 if(HISTREAM.loading){HISTREAM.loading=null;hiStreamOverlay(false)}
 if(HISTREAM.jump){HISTREAM.jump=null;hiStreamJumpOverlay(0)}
 return _render3d_stream.apply(this,arguments);
};
setInterval(function(){if((HISTREAM.loading||document.getElementById('hiLoad'))&&(!R||R.ended||curScreen!=='ride')){HISTREAM.loading=null;hiStreamOverlay(false)}
 if(HISTREAM.jump&&(!R||R.ended||curScreen!=='ride')){HISTREAM.jump=null;hiStreamJumpOverlay(0)}},250);
/* GLB-Häuser früh laden, damit sie nicht verspätet erscheinen */
(function(){var s=startRide;var w=function(cfg){if(cfg&&ROUTES[cfg.route||'coast']&&isHiGfx(ROUTES[cfg.route||'coast'])&&S.q3d!==1&&window.THREE){hiRealLoadGltf();hiStreamIdle()}return s.apply(this,arguments)};
 startRide=w;if(typeof VT!=='undefined'&&VT)VT.startRide=w})();
