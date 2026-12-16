/* ========== M6: 3D-Ansicht (WebGL, ohne Bibliotheken), TV-Modus, Wake Lock ========== */
if(S.v3d==null)S.v3d=0;if(S.q3d==null)S.q3d=0;if(S.tv==null)S.tv=0;if(S.cam3d==null)S.cam3d=0;
if(Q.get('tv')==='1')S.tv=1;if(Q.get('v3d')==='1')S.v3d=1;if(Q.get('v3d')==='0')S.v3d=0;
SETS.push({k:'v3d',l:'Ansicht',opts:['2D (Standard)','3D (WebGL)']},{k:'q3d',l:'3D-Qualität',opts:['Auto','Niedrig','Hoch']},{k:'cam3d',l:'3D-Kamera',opts:['Verfolger','Hoch hinten']},{k:'tv',l:'TV-Modus (grosse Anzeige, Rand)',opts:['aus','ein']});
var G={ok:null,gl:null,cv:null,chunks:{},rid:null,key:'',scale:1,range:400,spr:true,ema:16.7,slow:0,fast:0,last:0,fps:0,fpsN:0,fpsT:0,fail:false,lvl:0};
var CH=64;
function c3(h){var v=hex(h);return [v[0]/255,v[1]/255,v[2]/255]}
function cmix(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
function m4(){var m=new Float32Array(16);m[0]=m[5]=m[10]=m[15]=1;return m}
function mMul(a,b){var o=new Float32Array(16);for(var c=0;c<4;c++)for(var r=0;r<4;r++){var s=0;for(var k=0;k<4;k++)s+=a[k*4+r]*b[c*4+k];o[c*4+r]=s}return o}
function mPersp(fov,asp,n,f){var t=1/Math.tan(fov/2),m=new Float32Array(16);m[0]=t/asp;m[5]=t;m[10]=(f+n)/(n-f);m[11]=-1;m[14]=2*f*n/(n-f);return m}
function mLook(e,c,u){var zx=e[0]-c[0],zy=e[1]-c[1],zz=e[2]-c[2],l=Math.hypot(zx,zy,zz)||1;zx/=l;zy/=l;zz/=l;var xx=u[1]*zz-u[2]*zy,xy=u[2]*zx-u[0]*zz,xz=u[0]*zy-u[1]*zx;l=Math.hypot(xx,xy,xz)||1;xx/=l;xy/=l;xz/=l;var yx=zy*xz-zz*xy,yy=zz*xx-zx*xz,yz=zx*xy-zy*xx,m=new Float32Array(16);
 m[0]=xx;m[4]=xy;m[8]=xz;m[1]=yx;m[5]=yy;m[9]=yz;m[2]=zx;m[6]=zy;m[10]=zz;m[12]=-(xx*e[0]+xy*e[1]+xz*e[2]);m[13]=-(yx*e[0]+yy*e[1]+yz*e[2]);m[14]=-(zx*e[0]+zy*e[1]+zz*e[2]);m[15]=1;return m}
function mT(x,y,z){var m=m4();m[12]=x;m[13]=y;m[14]=z;return m}
function mRY(a){var m=m4(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[2]=-s;m[8]=s;m[10]=c;return m}
function mRX(a){var m=m4(),c=Math.cos(a),s=Math.sin(a);m[5]=c;m[6]=s;m[9]=-s;m[10]=c;return m}
function mXV(m,v){return [m[0]*v[0]+m[4]*v[1]+m[8]*v[2]+m[12],m[1]*v[0]+m[5]*v[1]+m[9]*v[2]+m[13],m[2]*v[0]+m[6]*v[1]+m[10]*v[2]+m[14],m[3]*v[0]+m[7]*v[1]+m[11]*v[2]+m[15]]}
/* Geometrie-Bausteine: 7 Floats pro Ecke (xyz, rgb, Tönung) */
function vtx(A,p,c,t){A.push(p[0],p[1],p[2],c[0],c[1],c[2],t||0)}
function tri(A,a,b,c,col,t){vtx(A,a,col,t);vtx(A,b,col,t);vtx(A,c,col,t)}
function qd(A,a,b,c,d,col,t){tri(A,a,b,c,col,t);tri(A,a,c,d,col,t)}
function sh(c,f){return [c[0]*f,c[1]*f,c[2]*f]}
function boxB(A,c,ax,ay,az,col,t){function BP(i,j,k){return [c[0]+ax[0]*i+ay[0]*j+az[0]*k,c[1]+ax[1]*i+ay[1]*j+az[1]*k,c[2]+ax[2]*i+ay[2]*j+az[2]*k]}
 qd(A,BP(-1,1,-1),BP(1,1,-1),BP(1,1,1),BP(-1,1,1),col,t);qd(A,BP(-1,-1,1),BP(1,-1,1),BP(1,1,1),BP(-1,1,1),sh(col,.85),t);qd(A,BP(-1,-1,-1),BP(1,-1,-1),BP(1,1,-1),BP(-1,1,-1),sh(col,.7),t);
 qd(A,BP(1,-1,-1),BP(1,-1,1),BP(1,1,1),BP(1,1,-1),sh(col,.78),t);qd(A,BP(-1,-1,-1),BP(-1,-1,1),BP(-1,1,1),BP(-1,1,-1),sh(col,.62),t)}
function boxY(A,c,sx,sy,sz,a,col,t){var cs=Math.cos(a),sn=Math.sin(a);boxB(A,c,[cs*sx,0,-sn*sx],[0,sy,0],[sn*sz,0,cs*sz],col,t)}
function pyr(A,c,r,h,a,col){var p=[],k;for(k=0;k<4;k++){var an=a+k*Math.PI/2+Math.PI/4;p.push([c[0]+Math.cos(an)*r,c[1],c[2]+Math.sin(an)*r])}var top=[c[0],c[1]+h,c[2]];for(k=0;k<4;k++)tri(A,p[k],p[(k+1)%4],top,sh(col,[.95,.75,.6,.8][k]))}
function octa(A,c,r,h,col){var p=[],k;for(k=0;k<4;k++){var an=k*Math.PI/2;p.push([c[0]+Math.cos(an)*r,c[1]+h*.5,c[2]+Math.sin(an)*r])}var top=[c[0],c[1]+h,c[2]],bot=[c[0],c[1],c[2]];for(k=0;k<4;k++){tri(A,p[k],p[(k+1)%4],top,sh(col,[1,.8,.65,.85][k]));tri(A,p[k],p[(k+1)%4],bot,sh(col,.55))}}
/* Shader */
var VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uTint;varying vec3 vC;varying float vD;void main(){vec4 w=uM*vec4(aP,1.0);gl_Position=uVP*w;vC=mix(aC.rgb,uTint*(0.55+0.45*aC.r/max(aC.r,0.001)),aC.a);vD=length(w.xyz);}';
var FS='precision mediump float;varying vec3 vC;varying float vD;uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uA;uniform float uDark;void main(){float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);f=f*f*(3.0-2.0*f)*uFogMax;gl_FragColor=vec4(mix(vC*uDark,uFog,f),uA);}';
function glInit(){if(G.ok!==null)return G.ok;G.ok=false;try{var c=document.createElement('canvas');c.id='gl';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none';$('#cv').parentNode.insertBefore(c,$('#cv'));
 var gl=c.getContext('webgl',{antialias:S.q3d!==1,alpha:false,depth:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false})||c.getContext('experimental-webgl');if(!gl){dlog('3D: kein WebGL – bleibe bei 2D');return false}
 function shd(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
 var p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,VS));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));gl.useProgram(p);
 G.u={};['uM','uVP','uTint','uFog','uFogR','uFogMax','uA','uDark'].forEach(function(n){G.u[n]=gl.getUniformLocation(p,n)});G.aP=gl.getAttribLocation(p,'aP');G.aC=gl.getAttribLocation(p,'aC');
 gl.enableVertexAttribArray(G.aP);gl.enableVertexAttribArray(G.aC);G.gl=gl;G.cv=c;
 c.addEventListener('webglcontextlost',function(e){e.preventDefault();G.fail=true;dlog('3D: WebGL-Kontext verloren – 2D');glShow(false)});
 G.rider=mkBuf(riderMesh());G.leg=mkBuf(legMesh());G.sky=gl.createBuffer();G.ring=null;
 var dbg=gl.getExtension('WEBGL_debug_renderer_info');G.renderer=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER);dlog('3D bereit: '+G.renderer);G.ok=true}catch(e){console.warn('3D',e);dlog('3D-Fehler: '+(e&&e.message));G.ok=false}return G.ok}
function mkBuf(A){var gl=G.gl,b=gl.createBuffer(),f=new Float32Array(A);gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);return {b:b,n:f.length/7}}
function drawBuf(o,M,tint,first,count){var gl=G.gl;gl.bindBuffer(gl.ARRAY_BUFFER,o.b);gl.vertexAttribPointer(G.aP,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(G.aC,4,gl.FLOAT,false,28,12);gl.uniformMatrix4fv(G.u.uM,false,M);gl.uniform3fv(G.u.uTint,tint||[1,1,1]);gl.drawArrays(gl.TRIANGLES,first||0,count==null?o.n:count)}
function glShow(on){if(G.cv)G.cv.style.display=on?'block':'none';if(on&&cv.style.transform)cv.style.transform=''}
/* Fahrer-Figur (vorwärts = +Z) */
function riderMesh(){var A=[],dk=[.13,.13,.15],mt=[.75,.77,.8],sk=[.91,.78,.63];
 [-.52,.52].forEach(function(z){boxB(A,[0,.34,z],[.03,0,0],[0,.34,0],[0,0,.34],dk)});
 boxB(A,[0,.7,.02],[.035,0,0],[0,.035,0],[0,0,.46],mt);boxB(A,[0,.55,-.2],[.03,0,0],[0,.22,-.08],[0,0,.04],mt);boxB(A,[0,.98,.5],[.24,0,0],[0,.025,0],[0,0,.025],dk);
 var d=[0,.30,.55],l=Math.hypot(d[1],d[2]);d=[0,d[1]/l,d[2]/l];var up=[0,d[2],-d[1]];
 boxB(A,[0,1.2,.05],[.18,0,0],[up[0]*.12,up[1]*.12,up[2]*.12],[d[0]*.33,d[1]*.33,d[2]*.33],[.9,.9,.9],1);
 boxB(A,[0,1.5,.42],[.11,0,0],[0,.1,0],[0,0,.13],[.8,.8,.8],1);boxB(A,[0,1.43,.5],[.08,0,0],[0,.06,0],[0,0,.04],sk);
 [-1,1].forEach(function(sd){var a=[sd*.18,1.32,.32],b=[sd*.22,1.0,.5],c=[(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2],v=[(b[0]-a[0])/2,(b[1]-a[1])/2,(b[2]-a[2])/2];boxB(A,c,[.045,0,0],v,[0,0,.045],sk)});
 boxB(A,[0,1.02,-.18],[.17,0,0],[0,.09,0],[0,0,.14],[.12,.12,.12]);return A}
function legMesh(){var A=[];boxB(A,[0,-.24,0],[.07,0,0],[0,.24,0],[0,0,.08],[.14,.14,.14]);boxB(A,[0,-.68,.02],[.06,0,0],[0,.22,0],[0,0,.06],[.91,.78,.63]);boxB(A,[0,-.92,.06],[.06,0,0],[0,.03,0],[0,0,.11],[.1,.1,.1]);return A}
/* Gelände je Thema */
var TERR={alps:[0,.6,6,35,160],hills:[0,.4,2.5,10,45],desert:[0,.2,2,14,80],sea:[0,.4,2,6,20],lake:[0,.4,2.5,10,45]};
var OUT=[6,14,40,120,400];
function rpos(r,i){return [r.mx[i],r.el[i],-r.my[i]]}
function rright(r,i){var j=isLoop(r)?(i+1)%r.n:Math.min(r.n-1,i+1),k=j===i?Math.max(0,i-1):i,j2=j===i?i:j,dx=r.mx[j2]-r.mx[k],dz=-(r.my[j2]-r.my[k]),l=Math.hypot(dx,dz)||1;return [-dz/l,0,dx/l]}
function isLoop(r){return !r.gpx||r.loop}
function buildChunk(r,c){var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,T=TERR[bg]||TERR.hills,water=(bg==='sea'||bg==='lake'),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3),snow=bg==='alps';
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 function nz(i,s){return .65+.35*Math.sin(i*.021+s*1.7)+.25*Math.sin(i*.093+s*4.1)}
 function hgt(o,i){var s=o<0?-1:1,a=Math.abs(o);if(water&&s>0&&a>=14)return -1.4;if(a<=6)return 0;for(var k=1;k<OUT.length;k++)if(a<=OUT[k]){var t=(a-OUT[k-1])/(OUT[k]-OUT[k-1]);return (T[k-1]+(T[k]-T[k-1])*t)*(k>1?nz(i,s):1)}return T[T.length-1]*nz(i,s)}
 var XS=[-400,-120,-40,-14,-6,-4.1,-3.7,3.7,4.1,6,14,40,120,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2;
  for(var k=0;k<XS.length-1;k++){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col;
   if(am<3.7)col=rd[alt];else if(am<4.1)col=rb[alt];else if(am<6)col=sd[alt];else if(water&&m>0&&am>=14)col=wcol;else if(water&&m>0)col=sd[alt];else if(am<14)col=gr[alt];else{var t=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,t);if(snow&&am>120)col=cmix(col,[.92,.94,.97],.35)}
   qd(A,XP(i,a),XP(i,b),XP(j,b),XP(j,a),col)}
  if(alt)qd(A,XP(i,-.09,.02),XP(i,.09,.02),XP(j,.09,.02),XP(j,-.09,.02),ln);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++)spr3(A,r,i,sp[q],O,water,hgt)}}
 return {o:O,buf:mkBuf(A),used:performance.now()}}
function spr3(A,r,i,so,O,water,hgt){var t=so.t,x=so.x;if(water&&x>6&&t!=='boat')x=-Math.abs(x);if(t==='boat'&&!(water&&x>14))x=water?Math.abs(x)+14:x;
 var C=rpos(r,i),R0=rright(r,i),y=t==='boat'?-1.3:hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 if(t==='pine'||t==='snowpole'&&false){boxY(A,[p[0],p[1]+.6,p[2]],.18,.6,.18,0,[.35,.24,.15]);pyr(A,[p[0],p[1]+1,p[2]],1.4+h,4.5+h*3,h*3,[.13,.36+h*.1,.17])}
 else if(t==='tree'){boxY(A,[p[0],p[1]+.8,p[2]],.2,.8,.2,0,[.38,.26,.16]);octa(A,[p[0],p[1]+1.3,p[2]],1.8+h,3.4+h*1.5,[.22,.48+h*.1,.2])}
 else if(t==='house'||t==='chalet'){var w=3+h*2,hh=2.2+h,col=t==='chalet'?[.55,.38,.22]:[.92,.9,.84];boxY(A,[p[0],p[1]+hh,p[2]],w,hh,w*.8,a,col);pyr(A,[p[0],p[1]+hh*2,p[2]],w*1.25,2.2,a,t==='chalet'?[.4,.25,.16]:[.7,.22,.18])}
 else if(t==='rock'||t==='rockred'){octa(A,[p[0],p[1]-.3,p[2]],1.2+h*1.5,1.6+h*2,t==='rock'?[.5,.5,.48]:[.66,.33,.2])}
 else if(t==='cactus'){boxY(A,[p[0],p[1]+1.8,p[2]],.25,1.8,.25,0,[.25,.5,.25]);boxY(A,[p[0]+.45,p[1]+2,p[2]],.35,.15,.15,0,[.25,.5,.25])}
 else if(t==='lighthouse'){boxY(A,[p[0],p[1]+5,p[2]],.9,5,.9,0,[.95,.95,.95]);boxY(A,[p[0],p[1]+7,p[2]],.95,.8,.95,0,[.8,.15,.15])}
 else if(t==='boat'){boxY(A,[p[0],p[1]+.3,p[2]],1.8,.3,.7,a+h,[.95,.95,.95]);boxY(A,[p[0],p[1]+2,p[2]],.05,1.6,.05,0,[.8,.8,.8])}
 else if(t==='cow'){boxY(A,[p[0],p[1]+.9,p[2]],.4,.35,.8,a+h*3,[.95,.95,.92])}
 else if(t==='start'){var R1=R0;[-5,5].forEach(function(o){boxY(A,[C[0]+R1[0]*o-O[0],C[1]+2.6-O[1],C[2]+R1[2]*o-O[2]],.15,2.6,.15,0,[.9,.9,.9])});boxB(A,[C[0]-O[0],C[1]+5.2-O[1],C[2]-O[2]],[R1[0]*5.2,0,R1[2]*5.2],[0,.45,0],[R1[2]*.1,0,-R1[0]*.1],[.85,.2,.2])}
 else if(t==='km'||t==='pole'||t==='snowpole'||t==='fence'){boxY(A,[p[0],p[1]+.6,p[2]],.06,.6,.06,0,t==='snowpole'?[.9,.3,.2]:[.9,.9,.9])}
 else{octa(A,[p[0],p[1]-.1,p[2]],.8+h,1+h,t==='dune'?[.9,.84,.62]:[.35,.55,.28])}}
function ringMesh(th){var A=[],N=72,bg=th.bg,H={alps:[250,700],hills:[60,200],desert:[80,320],sea:[20,80],lake:[120,450]}[bg]||[60,200],far=c3(th.far),Rr=2600;
 for(var k=0;k<N;k++){var a0=k/N*2*Math.PI,a1=(k+1)/N*2*Math.PI,h0=H[0]+(H[1]-H[0])*(hash(k*5+1)*.6+.4*Math.abs(Math.sin(k*.7))),h1=H[0]+(H[1]-H[0])*(hash(((k+1)%N)*5+1)*.6+.4*Math.abs(Math.sin(((k+1)%N)*.7)));
  if(bg==='sea'&&Math.cos(a0)>0){h0=h1=-5}
  var p0=[Math.cos(a0)*Rr,-40,Math.sin(a0)*Rr],p1=[Math.cos(a1)*Rr,-40,Math.sin(a1)*Rr],t0=[p0[0],h0,p0[2]],t1=[p1[0],h1,p1[2]],col=bg==='sea'&&Math.cos(a0)>0?cmix(far,[.1,.3,.5],.2):far;
  qd(A,p0,p1,t1,t0,col);if(bg==='alps'){var s0=[p0[0],h0*.82,p0[2]],s1=[p1[0],h1*.82,p1[2]];qd(A,s0,s1,t1,t0,[.93,.95,.98])}}return A}
/* Qualität */
function q3Apply(){var dpr=Math.min(window.devicePixelRatio||1,2);if(S.q3d===1){G.scale=.6;G.range=260;G.spr=false}else if(S.q3d===2){G.scale=Math.min(dpr,1.5);G.range=520;G.spr=true}else{var L=[[1,440,true],[.8,400,true],[.65,320,true],[.5,260,false]][G.lvl];G.scale=L[0]*Math.min(dpr,1.25);G.range=L[1];G.spr=L[2]}}
function q3Auto(dt){if(S.q3d!==0||R.cd>0||dt<=0||dt>250)return;G.ema+=(dt-G.ema)*.08;if(G.ema>21){G.slow+=dt;G.fast=0;if(G.slow>1500&&G.lvl<3){G.lvl++;G.slow=0;G.ema=16.7;dlog('3D-Qualität automatisch tiefer: Stufe '+G.lvl)}}else if(G.ema<14){G.fast+=dt;G.slow=0;if(G.fast>6000&&G.lvl>0){G.lvl--;G.fast=0}}else{G.slow=0;G.fast=0}}
function sdist(r,d){var s=mod(d,r.len),f=s/SEG,i=Math.floor(f)%r.n,t=f-Math.floor(f),j=isLoop(r)?(i+1)%r.n:Math.min(r.n-1,i+1),a=rpos(r,i),b=rpos(r,j),R0=rright(r,i);return {p:[a[0]+(b[0]-a[0])*t,elevAt(r,s),a[2]+(b[2]-a[2])*t],r:R0,d:[b[0]-a[0],b[1]-a[1],b[2]-a[2]],i:i}}
function render3d(){var gl=G.gl,r=R.route,th=envTheme(r.theme),now=performance.now(),dt=G.last?now-G.last:16;G.last=now;
 if(R.cd<=0&&!R.cdDone){R.cdDone=true;cdShow()}
 G.fpsN++;if(now-G.fpsT>1000){G.fps=Math.round(G.fpsN*1000/(now-G.fpsT));G.fpsN=0;G.fpsT=now}
 q3Auto(dt);q3Apply();var key=r.id+'|'+G.spr;if(G.key!==key){Object.keys(G.chunks).forEach(function(k){gl.deleteBuffer(G.chunks[k].buf.b)});G.chunks={};G.key=key;if(G.ring)gl.deleteBuffer(G.ring.b);G.ring=mkBuf(ringMesh(r.theme))}
 glShow(true);var W=Math.max(2,Math.round(innerWidth*G.scale)),H=Math.max(2,Math.round(innerHeight*G.scale));if(G.cv.width!==W||G.cv.height!==H){G.cv.width=W;G.cv.height=H}
 gl.viewport(0,0,W,H);var fog=c3(th.fog),dark={morgen:.92,tag:1,abend:.8,nacht:.36}[ENV.tod]*({wolkig:.9,regen:.8,nebel:.92}[ENV.wx]||1),FR={klar:[180,2300],wolkig:[140,1900],regen:[30,520],nebel:[2,85]}[ENV.wx]||[180,2300];
 if(ENV.tod==='nacht')fog=cmix(fog,[0,0,0],.2);
 gl.clearColor(fog[0],fog[1],fog[2],1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
 var me=sdist(r,R.dist),hi=S.cam3d===1,cb=hi?14:7,chh=hi?7:2.5,cm=sdist(r,R.dist-cb),ln=.35,cam=[cm.p[0]+cm.r[0]*ln,cm.p[1]+chh,cm.p[2]+cm.r[2]*ln];
 if(!G.cam)G.cam=cam.slice();var ka=Math.min(1,dt/120);for(var q=0;q<3;q++)G.cam[q]+=(cam[q]-G.cam[q])*(q===1?ka*.6:ka);if(Math.hypot(G.cam[0]-cam[0],G.cam[2]-cam[2])>30)G.cam=cam.slice();cam=G.cam;
 var ahead=sdist(r,R.dist+(hi?10:6)),tgt=[ahead.p[0]+ahead.r[0]*ln,ahead.p[1]+(hi?.5:1.2),ahead.p[2]+ahead.r[2]*ln];
 var V=mLook([0,0,0],[tgt[0]-cam[0],tgt[1]-cam[1],tgt[2]-cam[2]],[0,1,0]),Pm=mPersp(1.05,W/H,.3,3200),VP=mMul(Pm,V);
 gl.uniformMatrix4fv(G.u.uVP,false,VP);gl.uniform3fv(G.u.uFog,fog);gl.uniform2fv(G.u.uFogR,FR);gl.uniform1f(G.u.uA,1);
 /* Himmel */
 var dfw=[tgt[0]-cam[0],0,tgt[2]-cam[2]],dl=Math.hypot(dfw[0],dfw[2])||1,hz=mXV(VP,[dfw[0]/dl*2000,0,dfw[2]/dl*2000]),hy=clamp(hz[1]/hz[3],-.9,.95),s0=c3(th.sky[0]),s1=c3(th.sky[1]);if(ENV.wx==='nebel'){s0=cmix(s0,fog,.75);s1=fog}else s1=cmix(s1,fog,ENV.wx==='regen'?.7:.35);
 var SK=[];function sv(x,y,c){SK.push(x,y,.9999,c[0],c[1],c[2],0)}sv(-1,1,s0);sv(1,1,s0);sv(1,hy,s1);sv(-1,1,s0);sv(1,hy,s1);sv(-1,hy,s1);sv(-1,hy,s1);sv(1,hy,s1);sv(1,-1,fog);sv(-1,hy,s1);sv(1,-1,fog);sv(-1,-1,fog);
 gl.disable(gl.DEPTH_TEST);gl.uniformMatrix4fv(G.u.uVP,false,m4());gl.uniform1f(G.u.uDark,1);gl.uniform1f(G.u.uFogMax,0);gl.bindBuffer(gl.ARRAY_BUFFER,G.sky);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(SK),gl.DYNAMIC_DRAW);
 gl.vertexAttribPointer(G.aP,3,gl.FLOAT,false,28,0);gl.vertexAttribPointer(G.aC,4,gl.FLOAT,false,28,12);gl.uniformMatrix4fv(G.u.uM,false,m4());gl.uniform3fv(G.u.uTint,[1,1,1]);gl.drawArrays(gl.TRIANGLES,0,12);
 gl.enable(gl.DEPTH_TEST);gl.uniformMatrix4fv(G.u.uVP,false,VP);gl.uniform1f(G.u.uDark,dark);
 gl.uniform1f(G.u.uFogMax,ENV.wx==='nebel'?1:ENV.wx==='regen'?.9:.55);gl.uniform2fv(G.u.uFogR,[0,2700]);if(ENV.wx!=='nebel')drawBuf(G.ring,mT(0,me.p[1]-cam[1]-20,0));
 gl.uniform2fv(G.u.uFogR,FR);gl.uniform1f(G.u.uFogMax,1);
 /* Strasse + Gelände in Stücken */
 var nC=Math.ceil(r.n/CH),c0=Math.floor((me.i-24)/CH),c1=Math.floor((me.i+Math.min(G.range,FR[1]/SEG+40))/CH),loop=isLoop(r),used={};
 for(var c=c0;c<=c1;c++){var cc=loop?((c%nC)+nC)%nC:c;if(cc<0||cc>=nC||used[cc])continue;used[cc]=1;var ch=G.chunks[cc];if(!ch){ch=G.chunks[cc]=buildChunk(r,cc)}ch.used=now;drawBuf(ch.buf,mT(ch.o[0]-cam[0],ch.o[1]-cam[1],ch.o[2]-cam[2]))}
 Object.keys(G.chunks).forEach(function(k){if(now-G.chunks[k].used>4000){gl.deleteBuffer(G.chunks[k].buf.b);delete G.chunks[k]}});
 /* Fahrer */
 var riders=R.bots.map(function(b){return{d:b.dist,lane:b.lane,col:b.col,ph:b.ph,name:b.name}});riders.push({d:R.dist,lane:ln,col:'#ff8a1f',ph:R.ph,me:true});
 var tags=[];function drawR(o,alpha){var sd=sdist(r,o.d);if(Math.hypot(sd.p[0]-cam[0],sd.p[2]-cam[2])>FR[1])return;var pos=[sd.p[0]+sd.r[0]*o.lane-cam[0],sd.p[1]-cam[1],sd.p[2]+sd.r[2]*o.lane-cam[2]],yaw=Math.atan2(sd.d[0],sd.d[2]),pit=-Math.atan2(sd.d[1],Math.hypot(sd.d[0],sd.d[2])||1);
  var M=mMul(mT(pos[0],pos[1],pos[2]),mMul(mRY(yaw),mRX(pit))),tint=c3(o.col);drawBuf(G.rider,M,tint);
  [-1,1].forEach(function(s){var ang=.55*Math.sin(o.ph+(s<0?0:Math.PI))-.25;drawBuf(G.leg,mMul(M,mMul(mT(s*.12,1.02,-.18),mRX(ang))))});
  if(o.name&&!o.me){var cp=mXV(VP,[pos[0],pos[1]+2,pos[2]]);if(cp[3]>.5&&cp[3]<90)tags.push({x:(cp[0]/cp[3]*.5+.5),y:(.5-cp[1]/cp[3]*.5),n:o.name,c:o.col,a:alpha})}}
 riders.forEach(function(o){drawR(o,1)});
 if(R.ghost){gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);gl.uniform1f(G.u.uA,.45);drawR({d:ghostDist(),lane:-.7,col:'#bff4ff',ph:R.ph,name:'Ghost'},.6);gl.uniform1f(G.u.uA,1);gl.depthMask(true);gl.disable(gl.BLEND)}
 /* 2D-Überlagerung: Namen, Regen, Sterne */
 var Wc=cv.width,Hc=cv.height,x=cx;x.clearRect(0,0,Wc,Hc);if(ENV.tod==='nacht'&&ENV.wx==='klar')stars(x,Wc,Hc*.3);
 x.font='600 '+Math.round(Hc*.018)+'px system-ui,sans-serif';x.textAlign='center';tags.forEach(function(t){if(t.x<0||t.x>1||t.y<0||t.y>1)return;x.globalAlpha=t.a;x.fillStyle='rgba(0,0,0,.45)';var w=x.measureText(t.n).width+Hc*.012;x.fillRect(t.x*Wc-w/2,t.y*Hc-Hc*.022,w,Hc*.028);x.fillStyle=t.c;x.fillText(t.n,t.x*Wc,t.y*Hc);x.globalAlpha=1});
 if(ENV.wx==='regen'){var tt=now/1000;x.strokeStyle='rgba(205,215,235,.35)';x.lineWidth=Math.max(1,Wc/1300);x.beginPath();for(var k=0;k<150;k++){var px=hash(k+7)*Wc,py=(hash(k)*Hc+tt*(900+hash(k*3)*500))%Hc;x.moveTo(px,py);x.lineTo(px-Wc*.004,py+Hc*.028)}x.stroke()}
 mapsDraw()}
function mapsDraw(){var r=R.route,L=r.len,N=r.n,b;
 var pc=$('#prof'),px=pc.getContext('2d');px.clearRect(0,0,pc.width,pc.height);px.drawImage(R.prof.img,0,0);
 for(b=0;b<R.bots.length;b++){var bs=mod(R.bots[b].dist,L);px.fillStyle=R.bots[b].col;px.beginPath();px.arc(bs/L*pc.width,R.prof.y(elevAt(r,bs)),pc.height*.05,0,7);px.fill()}
 var mxp=R.s/L*pc.width;px.fillStyle='#ff8a1f';px.fillRect(mxp-2,0,4,pc.height);px.beginPath();px.arc(mxp,R.prof.y(elevAt(r,R.s)),pc.height*.08,0,7);px.fill();
 var mc=$('#mini'),mx=mc.getContext('2d');mx.clearRect(0,0,mc.width,mc.height);mx.drawImage(R.map.img,0,0);
 for(b=0;b<R.bots.length;b++){var bi=Math.floor(mod(R.bots[b].dist,L)/SEG)%N;mx.fillStyle=R.bots[b].col;mx.beginPath();mx.arc(R.map.x(bi),R.map.y(bi),mc.width*.018,0,7);mx.fill()}
 var me=Math.floor(R.s/SEG)%N;mx.fillStyle='#ff8a1f';mx.strokeStyle='#fff';mx.lineWidth=2;mx.beginPath();mx.arc(R.map.x(me),R.map.y(me),mc.width*.03,0,7);mx.fill();mx.stroke()}
var _render2d=render;render=function(){if(S.v3d&&!G.fail&&glInit()){try{render3d();return}catch(e){G.fail=true;console.error('3D',e);dlog('3D-Fehler: '+(e&&e.message)+' – 2D');toast('3D-Fehler – zurück zu 2D',3000)}}glShow(false);_render2d()};
function toggle3d(){if(!S.v3d&&glInit()===false){toast('Kein WebGL – 3D nicht möglich, bleibe bei 2D',3000);return}S.v3d=S.v3d?0:1;G.fail=false;saveS();toast(S.v3d?'3D-Ansicht (V wechselt zurück)':'2D-Ansicht',1600)}
var _rideKey=rideKey;rideKey=function(e,back){if(!back&&(e.key==='v'||e.key==='V')){toggle3d();return}if(!back&&(e.key==='c'||e.key==='C')&&S.v3d){S.cam3d=S.cam3d?0:1;saveS();return}if(!back&&(e.key==='MediaPlayPause'||e.key==='MediaPause'||e.key==='MediaPlay')){pause(!R.paused);return}_rideKey(e,back)};
document.addEventListener('click',function(e){var b=e.target.closest('[data-tc="v3d"]');if(b&&R)toggle3d()});
/* TV-Modus */
var tvOn=-1;function tvApply(){if(tvOn===S.tv)return;tvOn=S.tv;document.documentElement.classList.toggle('tv',!!S.tv);document.body.classList.toggle('tv',!!S.tv);if(R)setTimeout(function(){resize()},50)}
tvApply();setInterval(tvApply,500);
function dpadCover(){var els=focusables();if(!els.length)return{n:0,reached:0,miss:[]};var seen=[els[0]],q=[els[0]];while(q.length){var e=q.shift();['up','down','left','right'].forEach(function(d){e.focus();moveFocus(d);var a=document.activeElement;if(els.indexOf(a)>=0&&seen.indexOf(a)<0){seen.push(a);q.push(a)}})}
 return{n:els.length,reached:seen.length,miss:els.filter(function(e){return seen.indexOf(e)<0}).map(function(e){return e.id||e.textContent.trim().slice(0,24)})}}
/* Bildschirm wach halten (Wake Lock) während der Fahrt – auch nach Tab-Wechsel */
var WL={state:'–'};
function wlGet(){if(!navigator.wakeLock){WL.state='nicht unterstützt';return}if(!R||R.ended||document.hidden)return;if(R.wl&&!R.wl.released){WL.state='aktiv';if(!R.wl._vt){var l0=R.wl,r0=R;l0._vt=1;l0.addEventListener('release',function(){if(R===r0&&r0.wl===l0){r0.wl=null;WL.state='freigegeben'}})}return}if(R.wlBusy)return;R.wlBusy=true;var rr=R;
 navigator.wakeLock.request('screen').then(function(l){rr.wlBusy=false;if(R!==rr||rr.ended){l.release();return}rr.wl=l;WL.state='aktiv';l.addEventListener('release',function(){if(R===rr&&rr.wl===l){rr.wl=null;WL.state='freigegeben'}})}).catch(function(e){rr.wlBusy=false;WL.state='abgelehnt ('+(e&&e.name)+')'})}
document.addEventListener('visibilitychange',function(){if(!document.hidden)wlGet()});setInterval(wlGet,5000);
var _startRide=startRide;startRide=function(cfg){_startRide(cfg);G.cam=null;G.lvl=0;setTimeout(wlGet,300)};
var _endRide=endRide;endRide=function(keep){var rr=R;_endRide(keep);if(rr&&rr.wl&&!rr.wl.released){try{rr.wl.release()}catch(e){}}WL.state='–'};
var _renderDiag6=renderDiag;renderDiag=function(){_renderDiag6();var g=G.ok===null?'noch nicht geprüft':(G.ok?'ja · '+(G.renderer||''):'nein (2D)');$('#diagTop').insertAdjacentHTML('beforeend','<div class="dgrid" style="margin-top:.3rem"><span>3D (WebGL)</span><b>'+g+'</b><span>3D-fps / Stufe</span><b>'+(G.fps||'–')+' fps · Stufe '+G.lvl+'</b><span>Wake Lock während Fahrt</span><b>'+WL.state+'</b></div>')};
var M6API={toggle3d:toggle3d,G:G,dpadCover:dpadCover,WL:WL,glInit:glInit,wlGet:wlGet};

