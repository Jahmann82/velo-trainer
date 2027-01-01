/* ========== M6: 3D-Ansicht (seit v0.16.0 mit Three.js), TV-Modus, Wake Lock ========== */
/* v0.16.61: nur noch 3D. Alte gespeicherte Einstellung «2D» (v3d=0) öffnet in 3D. */
if(S.q3d==null)S.q3d=0;if(S.tv==null)S.tv=0;if(S.cam3d==null)S.cam3d=0;
if(S.v3d!==1){S.v3d=1;try{saveS()}catch(e){}}
if(Q.get('tv')==='1'||(typeof tvCastIsRx==='function'&&tvCastIsRx()))S.tv=1;
SETS.push({k:'q3d',l:'3D-Qualität',opts:['Auto','Niedrig','Hoch']},{k:'cam3d',l:'3D-Kamera',opts:['Verfolger','Hoch hinten']},{k:'tv',l:'TV-Modus (grosse Anzeige, Rand)',opts:['aus','ein']});
var G={ok:null,gl:null,cv:null,chunks:{},rid:null,key:'',scale:1,range:400,spr:true,ema:16.7,slow:0,fast:0,last:0,fps:0,fpsN:0,fpsT:0,fail:false,lvl:0};
var CH=8;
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
var VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uTint;uniform vec3 uCam;varying vec3 vW;varying vec3 vC;varying float vD;void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz+uCam;gl_Position=uVP*w;vC=mix(aC.rgb,uTint*min(1.25,aC.r*1.12),aC.a);vD=length(w.xyz);}';
var FS='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\nvarying vec3 vW;varying vec3 vC;varying float vD;uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uA;uniform float uDark;uniform float uTex;'
+'float h15(vec2 p){p=mod(p,256.0);return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'
+'float n15(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h15(i),h15(i+vec2(1.0,0.0)),f.x),mix(h15(i+vec2(0.0,1.0)),h15(i+vec2(1.0,1.0)),f.x),f.y);}'
+'void main(){vec3 c=vC;'
/* prozedurale Textur: nur auf waagrechten/flachen Flächen, deren Farbe nach oben zeigt – Gelände und Strasse */
+' if(uTex>0.5){float fade=1.0-smoothstep(70.0,280.0,vD);float lum=dot(c,vec3(0.3,0.59,0.11));'
+'  if(fade>0.01){float gr=c.g-max(c.r,c.b);'
+'   float big=n15(vW.xz*0.045),mid=n15(vW.xz*0.38+7.0),fine=n15(vW.xz*2.6);'
+'   if(gr>0.035){float t=(big-0.5)*0.34+(mid-0.5)*0.30+(fine-0.5)*0.18+(n15(vW.xz*6.0+3.0)-0.5)*0.10;c*=1.0+t*fade;c.r+=t*0.10*fade;c.b-=t*0.05*fade;}'
+'   else if(lum<0.46&&c.b>=c.r*0.92){float asp=(mid-0.5)*0.16+(fine-0.5)*0.26+(n15(vW.xz*9.0)-0.5)*0.16+(n15(vW.xz*22.0)-0.5)*0.08;c*=1.0+asp*fade;}'
+'   else{float t=(mid-0.5)*0.16+(fine-0.5)*0.10;c*=1.0+t*fade;}}}'
+' float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);f=f*f*(3.0-2.0*f)*uFogMax;c=mix(c*uDark,uFog,f);'
+' c=mix(c,c*(2.51*c+0.03)/(c*(2.43*c+0.59)+0.14),0.45);'
+' gl_FragColor=vec4(clamp(c,0.0,1.0),uA);}';
/* ========== v0.16.0: Three.js als Grafik-Engine (vendor/three.module.min.js, Three.js r187, MIT) ==========
   Three.js verwaltet WebGL-Kontext, Puffer, Shader-Programme, Zeichenreihenfolge, Grösse und Kontext-Wiederherstellung.
   Welt, Strecken, Fahrer und Shader von v0.15.2 laufen unverändert als RawShaderMaterial weiter (gleiche Optik).
   Lädt Three.js nicht oder fehlt WebGL2, zeigt die App eine klare Notmeldung statt schwarzem Bildschirm. */
var T3={st:0,n:0,pool:[],U:{},mats:{}},THREE_URL='./vendor/three.module.min.js';
function t3Load(){if(T3.st)return;T3.st=1;try{import(THREE_URL).then(function(m){window.THREE=m;T3.st=2;dlog('Three.js r'+m.REVISION+' geladen')},function(e){T3.st=3;dlog('Three.js nicht ladbar: '+(e&&e.message))})}catch(e){T3.st=3;dlog('Three.js: Import nicht möglich')}}
function glInit(){if(G.ok!==null)return G.ok;if(T3.st!==2){t3Load();if(T3.st===3){G.ok=false;return false}return undefined}
 G.ok=false;var c=null;try{var TH=window.THREE;TH.ColorManagement.enabled=false;
 c=document.createElement('canvas');c.id='gl';c.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:none';$('#cv').parentNode.insertBefore(c,$('#cv'));
 /* v0.17.9: MSAA wieder an (Auto+Hoch), Handy wie Desktop – Ladezeit darf länger sein als die 0.8×-Sparmassnahme aus 0.17.5/7 */
 var ctx=c.getContext('webgl2',{antialias:S.q3d!==1,alpha:false,depth:true,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});if(!ctx){c.parentNode.removeChild(c);dlog('3D: kein WebGL2');return false}
 var rd=new TH.WebGLRenderer({canvas:c,context:ctx,antialias:S.q3d!==1,alpha:false,depth:true,stencil:false,powerPreference:'high-performance',failIfMajorPerformanceCaveat:false});
 rd.outputColorSpace=TH.LinearSRGBColorSpace;rd.toneMapping=TH.NoToneMapping;rd.setPixelRatio(1);rd.autoClear=true;rd.sortObjects=true;
 G.R=rd;G.gl=rd.getContext();G.cv=c;G.scene=new TH.Scene();G.scene.matrixWorldAutoUpdate=false;G.cam3=new TH.Camera();T3.cc=new TH.Color();t3Mats();
 c.addEventListener('webglcontextlost',function(e){e.preventDefault();G.fail=true;dlog('3D: WebGL-Kontext verloren');glShow(false);if(!GLFAIL_MSG){GLFAIL_MSG=true;toast('3D-Ansicht unterbrochen – Meldung statt Landschaft',3500)}});
 c.addEventListener('webglcontextrestored',function(){t3Reset();G.ok=true;G.fail=false;GLFAIL_MSG=false;dlog('3D: WebGL-Kontext wiederhergestellt – Three.js baut neu auf')});
 G.rider=mkBuf(riderMesh());G.ring=null;
 var gl=G.gl,dbg=gl.getExtension('WEBGL_debug_renderer_info');G.renderer=(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER))+' · Three.js r'+TH.REVISION;dlog('3D bereit: '+G.renderer);G.ok=true}
 catch(e){console.warn('3D',e);dlog('3D-Fehler: '+(e&&e.message));if(c&&c.parentNode&&!G.R)c.parentNode.removeChild(c);G.ok=false}return G.ok}
function t3Mat(vs,fs,uni,o){var TH=window.THREE,m=new TH.RawShaderMaterial({vertexShader:vs,fragmentShader:fs,uniforms:uni,side:TH.DoubleSide});o=o||{};
 if(o.blend){m.transparent=true;m.depthWrite=false;m.blending=TH.NormalBlending}if(o.noDepth){m.depthTest=false;m.depthWrite=false}return m}
/* WebGL2: RawShader sonst GLSL1, dort gibt es kein fwidth. Nur Shader mit Ableitungen umstellen. */
function t3ToGlsl3(m){var TH=window.THREE;if(!m||!TH)return m;m.glslVersion=TH.GLSL3;
 m.vertexShader=String(m.vertexShader).replace(/\battribute\b/g,'in').replace(/\bvarying\b/g,'out').replace(/\btexture2D\b/g,'texture');
 var fs=String(m.fragmentShader).replace(/\bvarying\b/g,'in').replace(/\btexture2D\b/g,'texture').replace(/\bgl_FragColor\b/g,'pc_fragColor');
 if(fs.indexOf('out highp vec4 pc_fragColor')<0)fs=fs.replace(/#endif\n/,'#endif\nout highp vec4 pc_fragColor;\n');
 m.fragmentShader=fs;m.needsUpdate=true;return m}
function t3Uni(L){var o={};L.forEach(function(k){o[k[0]]={value:k[1]}});return o}
function t3Mats(){var I=m4(),z=[0,0,0];function mu(){return t3Uni([['uM',I],['uVP',I],['uTint',[1,1,1]],['uFog',z],['uFogR',[0,1]],['uFogMax',1],['uA',1],['uDark',1],['uCam',z],['uTex',0]])}
 T3.mats.main=t3Mat(VS,FS,mu());T3.mats.ghost=t3Mat(VS,FS,mu(),{blend:1});T3.mats.flat=t3Mat(VS,FS,mu(),{noDepth:1});
 T3.mats.sky=t3Mat(SKY_VS,SKY_FS,t3Uni([['uTop',z],['uHor',z],['uSunC',z],['uCld',z],['uSun',[0,0]],['uT',0],['uCov',0],['uAsp',1],['uHaze',0],['uNight',0],['uHy',0]]),{noDepth:1});
 T3.mats.inst=t3Mat(INS_VS,INS_FS,t3Uni([['uVP',I],['uSun',[0,1,0]],['uCam',z],['uFog',z],['uFogR',[0,1]],['uDark',1],['uTime',0],['uWind',0],['uA',1]]));
 T3.mats.shadow=t3Mat(SH_VS,SH_FS,t3Uni([['uVP',I],['uCam',z],['uFogR',[0,1]],['uA',1]]),{blend:1})}
/* Geometrie: verschränkter Float-Puffer; das erste Attribut dient Three.js zusätzlich als «position» (Eckenzahl) */
function t3Geo(arr,stride,layout){var TH=window.THREE,g=new TH.BufferGeometry(),ib=new TH.InterleavedBuffer(arr instanceof Float32Array?arr:new Float32Array(arr),stride),off=0;
 layout.forEach(function(L,i){var a=new TH.InterleavedBufferAttribute(ib,L[1],off);off+=L[1];g.setAttribute(L[0],a);if(i===0)g.setAttribute('position',a)});g.boundingSphere=new TH.Sphere();return g}
function t3Free(o){if(o&&o.geo)o.geo.dispose()}
function t3Reset(){G.chunks={};G.ring=null;G.key='';G.skyP=undefined;G.i11=undefined;G.i11r=null;G.spr11k=undefined;G.crank=null;G.bike152=null;G.wheel3d=null;G.rShadowAmb=null;G.rShadowCore=null;G.gateSolid=null;G.gateGlow=null;T3.skyFb=null;G.rider=mkBuf(riderMesh())}
function t3Size(W,H){if(G.cv.width!==W||G.cv.height!==H)G.R.setSize(W,H,false)}
function t3Begin(){T3.n=0}
function t3Before(rd,sc,cam,geo,mat){var u=this.userData.u,U=mat.uniforms;for(var k in u)if(U[k])U[k].value=u[k];mat.uniformsNeedUpdate=true}
function t3Push(geo,mat,u){var m=T3.pool[T3.n];if(!m){m=T3.pool[T3.n]=new window.THREE.Mesh();m.frustumCulled=false;m.matrixAutoUpdate=false;m.onBeforeRender=t3Before}
 m.geometry=geo;m.material=mat;m.renderOrder=T3.n;m.userData.u=u;T3.n++;return m}
function t3U(){var o={},U=T3.U;for(var k in U)o[k]=U[k];return o}
function t3Flush(clear){var sc=G.scene,ch=sc.children;ch.length=0;for(var i=0;i<T3.n;i++){var m=T3.pool[i];m.parent=sc;ch.push(m)}
 G.R.setClearColor(T3.cc.setRGB(clear[0],clear[1],clear[2]),1);G.R.render(sc,G.cam3);if(T3.later){T3.later.forEach(t3Free);T3.later=null}}
function mkBuf(A){return {geo:t3Geo(A,7,[['aP',3],['aC',4]]),n:A.length/7}}

function drawBuf(o,M,tint){var u=t3U();u.uM=M;u.uTint=tint||[1,1,1];t3Push(o.geo,u.uA<1?T3.mats.ghost:T3.mats.main,u)}
function glShow(on){if(G.cv)G.cv.style.display=on?'block':'none';if(on&&cv.style.transform)cv.style.transform=''}
/* Fahrer-Figur (vorwärts = +Z) */

/* ========== v0.15.2: runde Körperformen (Kapseln, Ellipsoide, runde Räder) und dynamische Haltung ========== */
function cap152(A,p0,p1,r0,r1,col,t,N,caps){N=Math.round((N||10)*1.5);var ax=[p1[0]-p0[0],p1[1]-p0[1],p1[2]-p0[2]],L=Math.hypot(ax[0],ax[1],ax[2])||1e-6;ax=[ax[0]/L,ax[1]/L,ax[2]/L];
 var h=Math.abs(ax[1])<.9?[0,1,0]:[1,0,0],u=[ax[1]*h[2]-ax[2]*h[1],ax[2]*h[0]-ax[0]*h[2],ax[0]*h[1]-ax[1]*h[0]],ul=Math.hypot(u[0],u[1],u[2]);u=[u[0]/ul,u[1]/ul,u[2]/ul];
 var v=[ax[1]*u[2]-ax[2]*u[1],ax[2]*u[0]-ax[0]*u[2],ax[0]*u[1]-ax[1]*u[0]];
 function P(c,r,a,b){var ca=Math.cos(a),sa=Math.sin(a),cb=Math.cos(b),sb=Math.sin(b),n=[(u[0]*ca+v[0]*sa)*cb+ax[0]*sb,(u[1]*ca+v[1]*sa)*cb+ax[1]*sb,(u[2]*ca+v[2]*sa)*cb+ax[2]*sb];
  return {p:[c[0]+n[0]*r,c[1]+n[1]*r,c[2]+n[2]*r],f:.66+.34*Math.max(0,n[0]*-.35+n[1]*.75+n[2]*-.56)}}
 var rings=[],K=3,i,j;
 if(caps!==false)for(i=0;i<K;i++){var b=-Math.PI/2+i/K*Math.PI/2;rings.push({c:p0,r:r0,b:b})}
 rings.push({c:p0,r:r0,b:0});rings.push({c:p1,r:r1,b:0});
 if(caps!==false)for(i=1;i<=K;i++){var b2=i/K*Math.PI/2;rings.push({c:p1,r:r1,b:b2})}
 for(i=0;i<rings.length-1;i++){var A0=rings[i],A1=rings[i+1];
  for(j=0;j<N;j++){var a0=j/N*2*Math.PI,a1=(j+1)/N*2*Math.PI;
   var q0=P(A0.c,A0.r,a0,A0.b),q1=P(A0.c,A0.r,a1,A0.b),q2=P(A1.c,A1.r,a1,A1.b),q3=P(A1.c,A1.r,a0,A1.b);
   var f=(q0.f+q1.f+q2.f+q3.f)/4,cc=sh(col,f);
   if(A0.b<=-Math.PI/2+1e-9&&i===0)tri(A,q0.p,q2.p,q3.p,cc,t);else if(A1.b>=Math.PI/2-1e-9&&i===rings.length-2)tri(A,q0.p,q1.p,q2.p,cc,t);else qd(A,q0.p,q1.p,q2.p,q3.p,cc,t)}}}
function ell152(A,c,rx,ry,rz,col,t,N){/* Ellipsoid über Kapsel-Ringe entlang Y */N=Math.round((N||12)*1.5);var K=5,rings=[],i,j;
 for(i=-K;i<=K;i++){var b=i/K*Math.PI/2;rings.push({y:c[1]+ry*Math.sin(b),k:Math.cos(b),b:b})}
 function P(R,a){var ca=Math.cos(a),sa=Math.sin(a);return [c[0]+rx*R.k*ca,R.y,c[2]+rz*R.k*sa]}
 function F(a,b){var n=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];return .66+.34*Math.max(0,n[0]*-.35+n[1]*.75+n[2]*-.56)}
 for(i=0;i<rings.length-1;i++)for(j=0;j<N;j++){var a0=j/N*2*Math.PI,a1=(j+1)/N*2*Math.PI,R0=rings[i],R1=rings[i+1],f=(F(a0,R0.b)+F(a1,R1.b))/2;
  qd(A,P(R0,a0),P(R0,a1),P(R1,a1),P(R1,a0),sh(col,f),t)}}
function wheel152(A,z,col,isRear){var N=32,M=8,rt=.336,rp=.022,i,j;
 function P(a,b){var R=rt+rp*Math.cos(b);return {p:[rp*Math.sin(b),.34+R*Math.sin(a),z+R*Math.cos(a)],f:.60+.40*Math.max(0,Math.sin(b)*.6+Math.sin(a)*.5)}}
 for(i=0;i<N;i++)for(j=0;j<M;j++){var a0=i/N*2*Math.PI,a1=(i+1)/N*2*Math.PI,b0=j/M*2*Math.PI,b1=(j+1)/M*2*Math.PI;
  var q0=P(a0,b0),q1=P(a1,b0),q2=P(a1,b1),q3=P(a0,b1);qd(A,q0.p,q1.p,q2.p,q3.p,sh(col,(q0.f+q2.f)/2))}
 var rOut=rt-rp*.7,rIn=.255,rm=[.19,.22,.28],dec=[.85,.88,.94];
 for(i=0;i<N;i++){var c0=i/N*2*Math.PI,c1=(i+1)/N*2*Math.PI,s0=Math.sin(c0),k0=Math.cos(c0),s1=Math.sin(c1),k1=Math.cos(c1);
  var isDec=(i===0||i===1||i===16||i===17);
  [-1,1].forEach(function(sd){var x0=sd*.013,x1=sd*.008,f=sd>0?.95:.75;
   qd(A,[x0,.34+rOut*s0,z+rOut*k0],[x0,.34+rOut*s1,z+rOut*k1],[x1,.34+rIn*s1,z+rIn*k1],[x1,.34+rIn*s0,z+rIn*k0],sh(isDec?dec:rm,f))})}
 var spk=[.62,.66,.74];
 for(i=0;i<12;i++){var sa=i/12*2*Math.PI;cap152(A,[0,.34,z],[0,.34+rIn*Math.sin(sa),z+rIn*Math.cos(sa)],.0032,.0032,spk,0,4,false)}
 cap152(A,[-.044,.34,z],[.044,.34,z],.020,.020,[.25,.28,.34],0,8);
 if(isRear){
  var cs=[.68,.72,.78];
  [[.024,.064],[.034,.050],[.043,.036]].forEach(function(cg){
   for(i=0;i<14;i++){var ca0=i/14*2*Math.PI,ca1=(i+1)/14*2*Math.PI;
    tri(A,[cg[0],.34,z],[cg[0],.34+cg[1]*Math.sin(ca0),z+cg[1]*Math.cos(ca0)],[cg[0],.34+cg[1]*Math.sin(ca1),z+cg[1]*Math.cos(ca1)],sh(cs,.95))}});
  cap152(A,[.048,.34,z],[.050,.235,z-.02],.011,.010,[.16,.19,.24],0,6);
 }}
function wheelMesh1619(){var A=[],dk=[.10,.11,.14];wheel152(A,0,dk,false);for(var i=0;i<A.length;i+=7)A[i+1]-=.34;return A}
function bike152(){var A=[],dk=[.10,.11,.14],cb=[.16,.19,.25],cbH=[.34,.39,.48];
 var cs=[.68,.72,.78];
 [[.024,.064],[.034,.050],[.043,.036]].forEach(function(cg){
  for(var ci=0;ci<14;ci++){var ca0=ci/14*2*Math.PI,ca1=(ci+1)/14*2*Math.PI;
   tri(A,[cg[0],.34,-.52],[cg[0],.34+cg[1]*Math.sin(ca0),-.52+cg[1]*Math.cos(ca0)],[cg[0],.34+cg[1]*Math.sin(ca1),-.52+cg[1]*Math.cos(ca1)],sh(cs,.95))}});
 cap152(A,[.048,.34,-.52],[.050,.235,-.54],.011,.010,[.16,.19,.24],0,6);
 cap152(A,[0,.36,0],[0,.87,.43],.028,.026,cb,0,8);
 cap152(A,[0,.84,-.15],[0,.90,.43],.024,.024,cb,0,8);
 cap152(A,[0,.81,.44],[0,.94,.41],.024,.024,cbH,0,8);
 [-1,1].forEach(function(sd){cap152(A,[sd*.034,.34,.52],[0,.74,.46],.015,.020,cb,0,6)});
 cap152(A,[0,.36,0],[0,.85,-.16],.026,.024,cb,0,8);
 cap152(A,[0,.85,-.16],[0,.96,-.20],.018,.017,cbH,0,6);
 [-1,1].forEach(function(sd){
  cap152(A,[sd*.042,.34,-.52],[sd*.016,.74,-.12],.011,.012,cb,0,6);
  cap152(A,[sd*.042,.34,-.52],[sd*.030,.36,0],.012,.015,cb,0,6);
 });
 for(var i=0;i<16;i++){var a0=i/16*2*Math.PI,a1=(i+1)/16*2*Math.PI;
  tri(A,[.044,.36,0],[.044,.36+.095*Math.sin(a0),.095*Math.cos(a0)],[.044,.36+.095*Math.sin(a1),.095*Math.cos(a1)],sh([.32,.36,.42],.9))}
 cap152(A,[0,.50,.11],[0,.64,.22],.034,.033,[.82,.86,.91],0,8);
 cap152(A,[0,.64,.22],[0,.68,.25],.022,.018,[.16,.19,.25],0,6);
 ell152(A,[0,.985,-.19],.085,.024,.135,[.12,.14,.18],0,12);
 boxB(A,[0,.905,-.218],[.011,0,0],[0,.028,0],[0,0,.010],[1.18,.14,.14],0);
 cap152(A,[0,.94,.41],[0,.97,.50],.017,.017,dk,0,6);
 cap152(A,[-.23,.97,.50],[.23,.97,.50],.016,.016,dk,0,8);
 [-1,1].forEach(function(sd){
  cap152(A,[sd*.23,.97,.50],[sd*.23,1.03,.57],.018,.016,[.22,.26,.32],0,6);
  cap152(A,[sd*.23,.97,.50],[sd*.23,.86,.55],.015,.015,dk,0,6);
  cap152(A,[sd*.23,.86,.55],[sd*.23,.84,.45],.015,.014,dk,0,6);
 });
 return A}
function riderShadowOval1620(rx,rz,y,dx){var A=[],N=24,col=[.02,.03,.05];
 for(var i=0;i<N;i++){var a0=i/N*2*Math.PI,a1=(i+1)/N*2*Math.PI;
  tri(A,[dx,y,0],[dx+rx*Math.cos(a0),y,rz*Math.sin(a0)],[dx+rx*Math.cos(a1),y,rz*Math.sin(a1)],col,0)}
 return A}
/* v0.16.26: Becken/Bib-Shorts als Loft aus elliptischen Ringen (Taille -> Hüfte -> Gesäss -> Schritt), deckt die Oberschenkel-Ansätze vollständig ab */
/* v0.16.26: Hosenbein ohne obere Kuppel (oben offen/flach, steckt im Becken), unten rund abgeschlossen */
function riderMesh(){var A=[],sk=[.89,.73,.57],nv=[.09,.10,.14],wh=[.95,.96,.98],gl=[.13,.15,.19];
 /* v0.16.20: Nahtloser Schulter-/Deltoid-Übergang (keine abgesetzte Kugel-Stufe), weicher Trapezius-Anschluss zum Kragen */
 /* v0.16.26: anatomisches Becken – ein durchgehender, weich verjüngter Shorts-Körper statt abgesetzter Ellipsoid-/Gelenkkugeln */
 ell152(A,[0,1.005,-.185],.168,.100,.136,nv,0,24); /* v0.16.30: Becken ~14 % schmaler, bündig zur Trikot-Taille */
 cap152(A,[0,1.07,-.10],[0,1.22,.06],.128,.134,[.92,.92,.92],1,16);
 cap152(A,[0,1.22,.06],[0,1.375,.25],.134,.166,[.94,.94,.94],1,18);
 ell152(A,[0,1.392,.292],.186,.076,.090,[.94,.94,.94],1,18);
 cap152(A,[0,1.37,.275],[0,1.44,.34],.122,.072,[.94,.94,.94],1,16);
 cap152(A,[0,1.25,.10],[0,1.29,.15],.151,.157,[.90,.92,.96],0,16,false);
 [-.072,0,.072].forEach(function(px){
  var pz=px===0?-.150:-.136;
  ell152(A,[px,1.14,pz],.034,.056,.024,[.76,.76,.76],1,10);
  boxB(A,[px,1.192,pz-.010],[.032,0,0],[0,.007,0],[0,0,.010],[.15,.18,.24],0);
 });
 ell152(A,[0,1.446,.345],.074,.025,.064,[.13,.15,.20],0,14);
 cap152(A,[0,1.455,.355],[0,1.545,.415],.044,.041,sk,0,12);
 [-1,1].forEach(function(sd){
  cap152(A,[sd*.148,1.388,.292],[sd*.212,1.340,.348],.064,.050,[.94,.94,.94],1,14);
  cap152(A,[sd*.210,1.342,.346],[sd*.244,1.230,.435],.050,.039,[.92,.92,.92],1,14);
  cap152(A,[sd*.243,1.235,.432],[sd*.246,1.212,.445],.041,.040,[.11,.13,.17],0,10);
  cap152(A,[sd*.245,1.210,.445],[sd*.228,1.025,.550],.036,.029,sk,0,12);
  ell152(A,[sd*.228,1.015,.560],.038,.030,.048,gl,0,10);
 });
 ell152(A,[0,1.565,.445],.078,.078,.090,sk,0,14);
 boxB(A,[0,1.565,.528],[.078,0,0],[0,.022,0],[0,0,.022],[.08,.11,.18],0);
 ell152(A,[0,1.610,.440],.112,.096,.158,wh,0,20);
 ell152(A,[0,1.640,.440],.032,.080,.156,[.95,.95,.95],1,14);
 ell152(A,[0,1.555,.422],.108,.040,.140,[.13,.15,.20],0,16);
 [-.048,0,.048].forEach(function(vx){boxB(A,[vx,1.585,.286],[.015,0,0],[0,.016,0],[0,0,.012],[.11,.14,.20],0)});
 ell152(A,[0,1.520,.324],.022,.016,.016,[.16,.19,.24],0,10);
 return A}
function legMesh(){var A=[];return A}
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
/* v0.15.2: Haus mit Satteldach (Dachüberstand), Fenstern mit Läden, Tür, Kamin; Wand- und Dachfarbe variieren */
function house15(A,p,a,t,h,h2){var cs=Math.cos(a),sn=Math.sin(a),hx=3.2+h*2.2,hz=2.4+h*1.1,st=h2>.5?2:1,y1=st*2.6+.2,rh=1.6+h*.8,chal=t==='chalet',
 walls=chal?[[.58,.4,.24],[.5,.34,.2],[.64,.46,.3]]:[[.93,.9,.82],[.9,.84,.7],[.82,.86,.88],[.94,.8,.66],[.86,.9,.8]],
 roofs=chal?[[.32,.2,.13],[.38,.24,.15]]:[[.62,.25,.19],[.38,.38,.42],[.45,.3,.22],[.55,.3,.2]],
 wc=walls[Math.floor(h2*7.3)%walls.length],rc=roofs[Math.floor(h*9.1)%roofs.length],
 sut=chal?[.3,.2,.13]:[[.2,.45,.28],[.6,.2,.18],[.25,.35,.55]][Math.floor(h2*5.7)%3],gls=[.17,.24,.34];
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 qd(A,P(-hx,0,-hz),P(hx,0,-hz),P(hx,y1,-hz),P(-hx,y1,-hz),sh(wc,.9));qd(A,P(hx,0,hz),P(-hx,0,hz),P(-hx,y1,hz),P(hx,y1,hz),wc);
 [-1,1].forEach(function(sg){var c=sh(wc,sg>0?.78:.7);qd(A,P(sg*hx,0,-hz),P(sg*hx,0,hz),P(sg*hx,y1,hz),P(sg*hx,y1,-hz),c);tri(A,P(sg*hx,y1,-hz),P(sg*hx,y1,hz),P(sg*hx,y1+rh,0),c)});
 var ox=hx+.6,oz=hz+.7,ye=y1-rh*(oz-hz)/hz;
 qd(A,P(-ox,ye,-oz),P(ox,ye,-oz),P(ox,y1+rh,0),P(-ox,y1+rh,0),sh(rc,.78));qd(A,P(ox,ye,oz),P(-ox,ye,oz),P(-ox,y1+rh,0),P(ox,y1+rh,0),sh(rc,1.02));
 var nc=hx>4.2?5:3,dw=2*hx/nc;
 [-1,1].forEach(function(sg){var zf=sg*(hz+.03),zs=sg*(hz+.045);
  for(var s2=0;s2<st;s2++)for(var k=0;k<nc;k++){var cx=-hx+(k+.5)*dw,y0=s2*2.6+(s2===0&&k===(nc>>1)?0:1.0);
   if(s2===0&&k===(nc>>1)){qd(A,P(cx-.45,0,zf),P(cx+.45,0,zf),P(cx+.45,1.95,zf),P(cx-.45,1.95,zf),[.33,.2,.12]);continue}
   qd(A,P(cx-.34,y0,zf),P(cx+.34,y0,zf),P(cx+.34,y0+.95,zf),P(cx-.34,y0+.95,zf),gls);
   qd(A,P(cx-.58,y0,zs),P(cx-.38,y0,zs),P(cx-.38,y0+.95,zs),P(cx-.58,y0+.95,zs),sut);qd(A,P(cx+.38,y0,zs),P(cx+.58,y0,zs),P(cx+.58,y0+.95,zs),P(cx+.38,y0+.95,zs),sut)}});
 boxY(A,P(hx*.45,y1+rh+.1,0),.3,.7,.3,a,[.5,.44,.4])}
function spr3(A,r,i,so,O,water,hgt){var t=so.t,x=so.x;if(water&&x>6&&t!=='boat')x=-Math.abs(x);if(t==='boat'&&!(water&&x>14))x=water?Math.abs(x)+14:x;
 var C=rpos(r,i),R0=rright(r,i),y=t==='boat'?-1.3:hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 if(t==='pine'||t==='snowpole'&&false){boxY(A,[p[0],p[1]+.6,p[2]],.18,.6,.18,0,[.35,.24,.15]);pyr(A,[p[0],p[1]+1,p[2]],1.4+h,4.5+h*3,h*3,[.13,.36+h*.1,.17])}
 else if(t==='tree'){boxY(A,[p[0],p[1]+.8,p[2]],.2,.8,.2,0,[.38,.26,.16]);octa(A,[p[0],p[1]+1.3,p[2]],1.8+h,3.4+h*1.5,[.22,.48+h*.1,.2])}
 else if(t==='house'||t==='chalet'){house15(A,p,a,t,h,hash(i*31+7))}
 else if(t==='rock'||t==='rockred'){octa(A,[p[0],p[1]-.3,p[2]],1.2+h*1.5,1.6+h*2,t==='rock'?(r.theme.bg==='alps'?[.38,.45,.30]:[.5,.5,.48]):[.66,.33,.2])}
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
/* v0.17.9: Standard = volle Geräteauflösung bis 2×. Auto senkt erst bei anhaltend schlechten Frames;
   auf Geräten mit dpr>1 nie unter 1.0× (CSS-Pixel). Sichtweite/Sprites folgen der Stufe. */
function q3Apply(){var raw=window.devicePixelRatio||1,dpr=Math.min(raw,2);if(S.q3d===1){G.scale=.6;G.range=260;G.spr=false}else if(S.q3d===2){G.scale=dpr;G.range=560;G.spr=true}else{var L=[[1,520,true],[.9,440,true],[.8,360,true],[.7,280,false]][G.lvl]||[1,520,true];var floor=raw>1?1:.5;G.scale=Math.max(floor,L[0]*dpr);G.range=L[1];G.spr=L[2]}}
function q3Auto(dt){if(S.q3d!==0||R.cd>0||dt<=0||dt>250)return;G.ema+=(dt-G.ema)*.08;if(G.ema>21){G.slow+=dt;G.fast=0;if(G.slow>1500&&G.lvl<3){G.lvl++;G.slow=0;G.ema=16.7;dlog('3D-Qualität automatisch tiefer: Stufe '+G.lvl)}}else if(G.ema<14){G.fast+=dt;G.slow=0;if(G.fast>6000&&G.lvl>0){G.lvl--;G.fast=0}}else{G.slow=0;G.fast=0}}
/* v0.16.76: Richtung/Rechtsvektor zwischen Nachbarsegmenten interpolieren – sonst springt der Yaw alle SEG Meter (abgehacktes Drehen in Kehren). Landscape-Mesh bleibt unverändert (nutzt rpos/rright direkt). */
function sdist(r,d){var s=mod(d,r.len),f=s/SEG,i=Math.floor(f)%r.n,t=f-Math.floor(f),n=r.n,loop=isLoop(r),j=loop?(i+1)%n:Math.min(n-1,i+1),k=loop?(j+1)%n:Math.min(n-1,j+1),a=rpos(r,i),b=rpos(r,j),c=rpos(r,k);
 var d0=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],d1=[c[0]-b[0],c[1]-b[1],c[2]-b[2]];
 var y0=Math.atan2(d0[0],d0[2]),y1=Math.atan2(d1[0],d1[2]),dy=y1-y0;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
 var l0=Math.hypot(d0[0],d0[2])||1,l1=Math.hypot(d1[0],d1[2])||1,p0=Math.atan2(d0[1],l0),p1=Math.atan2(d1[1],l1);
 var yaw=y0+dy*t,pit=p0+(p1-p0)*t,len=l0+(l1-l0)*t,ch=Math.cos(pit),dx=Math.sin(yaw)*ch*len,dyv=Math.sin(pit)*len,dz=Math.cos(yaw)*ch*len;
 var R0=rright(r,i),R1=rright(r,j),rx=R0[0]+(R1[0]-R0[0])*t,rz=R0[2]+(R1[2]-R0[2])*t,rl=Math.hypot(rx,rz)||1;
 return {p:[a[0]+(b[0]-a[0])*t,elevAt(r,s),a[2]+(b[2]-a[2])*t],r:[rx/rl,0,rz/rl],d:[dx,dyv,dz],i:i}}
/* v0.15.2 Dynamik: Neigung in Kurven (Radius + Tempo), Oberkörper-Wippen im Tritttakt, tiefere Haltung bei hoher Leistung; alles weich geglättet */
function mRZ(a){var m=m4(),c=Math.cos(a),s=Math.sin(a);m[0]=c;m[1]=s;m[4]=-s;m[5]=c;return m}
var DYN152={st:{},t:0};var CAMSIDE163=0; /* v0.16.5: Kamera wieder mittig hinter dem Fahrer (vorher 1.7 m seitlich) */var ROCK163=0;var SWAY1626=.025; /* v0.16.3: kein Links-rechts-Pendeln mehr, nur Beine/Pedale bewegen sich */ /* v0.16.3: Pendeln nur noch angedeutet (vorher .035) */
/* v0.16.76: zeitliche Yaw-/Pitch-Glättung pro Fahrer (kein Extra-Offset – nur weiches Nachführen der Spur) */
var YAWSM176={st:{}};
function yawSm176(key,yaw,pit,dt){var s=YAWSM176.st[key];if(!s||!isFinite(s.y)||!isFinite(s.p)){YAWSM176.st[key]={y:yaw,p:pit};return {y:yaw,p:pit}}
 var dy=yaw-s.y;while(dy>Math.PI)dy-=2*Math.PI;while(dy<-Math.PI)dy+=2*Math.PI;
 var a=1-Math.exp(-(dt>0?dt:.016)/.11);s.y+=dy*a;s.p+=(pit-s.p)*a;return {y:s.y,p:s.p}}
function yawSmReset176(){YAWSM176.st={}}
function curv152(r,d){if(!r.cv)return 0;var f=mod(d,r.len)/SEG,i=Math.floor(f)%r.n,t=f-Math.floor(f),n=r.n,j=isLoop(r)?(i+1)%n:Math.min(n-1,i+1);
 var c0=(r.cv[(i-1+n)%n]+r.cv[i]+r.cv[(i+1)%n])/3,c1=(r.cv[i]+r.cv[j]+r.cv[(j+1)%n])/3;return (c0+(c1-c0)*t)/SEG}
function dyn152(key,d,v,pw,ph,dt,isMe){var st=DYN152.st[key]||(DYN152.st[key]={lean:0,pw:0,rock:0,stand:0,aero:0});
 var kap=-curv152(R.route,d);
 var tl=clamp(Math.atan(v*v*kap/9.81)*.45,-.2,.2);
 var ftp=S.ftp||200,tp=clamp(((pw||0)-ftp*.75)/Math.max(60,ftp*.75),0,1);
 var gr=(R&&R.route?gradeAt(R.route,d)*100:0),kmh=(v||0)*3.6;
 var cad=isMe?(cur('cad').v||(v>.5?80:0)):(v>.5?80:0);
 var dr=isMe?(R.draft||0):0;
 var tStand=(cad>0&&(gr>=6||(pw||0)>=ftp*1.25))?1:0;
 var tAero=(!tStand&&(kmh>=38||dr>.05))?1:0;
 var a=1-Math.exp(-dt/.35),b=1-Math.exp(-dt/.8),cs=1-Math.exp(-dt/.45),ca=1-Math.exp(-dt/.55);
 st.lean+=(tl-st.lean)*a;st.pw+=(tp-st.pw)*b;
 st.stand+=(tStand-(st.stand||0))*cs;st.aero+=(tAero-(st.aero||0))*ca;
 var sway=Math.sin(ph||0)*SWAY1626*st.stand; /* v0.16.26: Wiegetritt-Wiegen auf ~40 % reduziert */
 return {lean:st.lean,sway:sway,rock:Math.sin(ph||0)*ROCK163*(1-st.pw*.3)-sway*.45,bob:-(1-Math.cos(2*(ph||0)))*(.006+.009*st.stand),low:st.pw,stand:st.stand,aero:st.aero}}
function dynDt152(){var n=performance.now(),dt=DYN152.t?(n-DYN152.t)/1000:.016;DYN152.t=n;return clamp(dt,0,.1)}
function power152(o){if(o.me)return R.p3||0;for(var i=0;i<R.bots.length;i++)if(R.bots[i].name===o.name)return R.bots[i].p||0;return R.p3||0}
function speed152(o){if(o.me)return R.v||0;for(var i=0;i<R.bots.length;i++)if(R.bots[i].name===o.name)return R.bots[i].v||0;return R.v||0}
/* v0.16.10: 3D-Leuchttor (2 wiederverwendete Geometrien, 2 Draw-Calls pro sichtbarem Tor) */
function gateSolidMesh1610(){
 var A=[],dk=[.12,.16,.24],dk2=[.17,.22,.32],wh=[1.18,1.18,1.18],ti=[1.1,1.1,1.1];
 /* Seitliche Pfeiler + Sockel + vertikale Leuchtstreifen */
 [-1,1].forEach(function(sg){
  var x0=sg*4.35;
  boxB(A,[x0,.18,0],[.46,0,0],[0,.18,0],[0,0,.42],dk,0);
  boxB(A,[x0,2.72,0],[.31,0,0],[0,2.54,0],[0,0,.28],dk2,0);
  /* Innerer farbiger LED-Streifen + weisser Kern */
  boxB(A,[x0-sg*.31,2.62,0],[.05,0,0],[0,2.36,0],[0,0,.18],ti,1);
  boxB(A,[x0-sg*.34,2.62,0],[.02,0,0],[0,2.32,0],[0,0,.07],wh,0);
  /* Schrägstrebe zum Querbalken */
  boxB(A,[x0-sg*.52,4.42,0],[.36,0,0],[sg*.22,.32,0],[0,0,.22],dk,0);
 });
 /* Moderner Querbalken über die gesamte Strasse */
 boxB(A,[0,5.08,0],[4.68,0,0],[0,.38,0],[0,0,.32],dk,0);
 /* Leuchtstreifen unten & oben (Vorder- und Rückseite via Box) + heller weisser Kern */
 boxB(A,[0,4.72,0],[4.72,0,0],[0,.11,0],[0,0,.35],ti,1);
 boxB(A,[0,4.72,0],[4.66,0,0],[0,.045,0],[0,0,.37],wh,0);
 boxB(A,[0,5.44,0],[4.66,0,0],[0,.075,0],[0,0,.34],ti,1);
 /* Leuchtende Zeitnahme-Linie auf der Strasse */
 qd(A,[-3.72,.045,-.24],[3.72,.045,-.24],[3.72,.045,.24],[-3.72,.045,.24],ti,1);
 qd(A,[-3.72,.058,-.07],[3.72,.058,-.07],[3.72,.058,.07],[-3.72,.058,.07],wh,0);
 return A;
}
function gateGlowMesh1610(){
 var A=[],ti=[1.15,1.15,1.15];
 /* Halbtransparenter Lichtvorhang unter dem Bogen */
 qd(A,[-4.02,.12,0],[4.02,.12,0],[4.02,4.68,0],[-4.02,4.68,0],ti,1);
 /* Weicher Glow-Streifen um den Querbalken (vorne und hinten) */
 qd(A,[-4.95,4.42,-.38],[4.95,4.42,-.38],[4.95,5.72,-.38],[-4.95,5.72,-.38],ti,1);
 qd(A,[-4.95,4.42,.38],[4.95,4.42,.38],[4.95,5.72,.38],[-4.95,5.72,.38],ti,1);
 return A;
}
function drawGates3d(r,cam,VP,dark,FR){
 var gs=gates1610(r,R.dist,R.s);if(!gs.length)return[];
 if(!G.gateSolid)G.gateSolid=mkBuf(gateSolidMesh1610());
 if(!G.gateGlow)G.gateGlow=mkBuf(gateGlowMesh1610());
 var U=T3.U,prevD=U.uDark,prevT=U.uTex,prevA=U.uA,gTags=[];
 U.uTex=0;U.uDark=Math.max(dark,.94);
 for(var i=0;i<gs.length;i++){
  var g=gs[i],sd=sdist(r,R.dist+g.dz),pos=[sd.p[0]-cam[0],sd.p[1]-cam[1],sd.p[2]-cam[2]];
  var dCam=Math.hypot(pos[0],pos[2]);if(dCam>Math.min(260,FR[1]))continue;
  var yaw=Math.atan2(sd.d[0],sd.d[2]),M=mMul(mT(pos[0],pos[1],pos[2]),mRY(yaw));
  U.uA=1;drawBuf(G.gateSolid,M,g.col.rgb);
  var ga=.22*clamp((dCam-2.5)/5,0,1)*clamp((255-dCam)/35,0,1);
  if(ga>.01){U.uA=ga;drawBuf(G.gateGlow,M,g.col.rgb)}
  var cp=mXV(VP,[pos[0],pos[1]+5.08,pos[2]]);
  if(cp[3]>3&&cp[3]<210)gTags.push({x:cp[0]/cp[3]*.5+.5,y:.5-cp[1]/cp[3]*.5,n:g.label,c:g.col.hex,d:cp[3]});
 }
 U.uDark=prevD;U.uTex=prevT;U.uA=prevA;
 return gTags;
}
function render3d(){var r=R.route,th=envTheme(r.theme),now=performance.now(),dt=G.last?now-G.last:16;G.last=now;
 if(R.cd<=0&&!R.cdDone){R.cdDone=true;cdShow()}
 G.fpsN++;if(now-G.fpsT>1000){G.fps=Math.round(G.fpsN*1000/(now-G.fpsT));G.fpsN=0;G.fpsT=now}
 q3Auto(dt);q3Apply();var key=r.id+'|'+G.spr;if(G.key!==key){Object.keys(G.chunks).forEach(function(k){t3Free(G.chunks[k].buf)});G.chunks={};G.key=key;t3Free(G.ring);G.ring=mkBuf(ringMesh(r.theme))}
 glShow(true);var W=Math.max(2,Math.round(innerWidth*G.scale)),H=Math.max(2,Math.round(innerHeight*G.scale));t3Size(W,H);t3Begin();var U=T3.U;
 var fog=c3(th.fog),dark=({morgen:.92,tag:1,abend:.8,nacht:.36}[ENV.tod]||1)*({wolkig:.9,regen:.8,nebel:.92}[ENV.wx]||1),FR={klar:[180,2300],wolkig:[140,1900],regen:[30,520],nebel:[2,85]}[ENV.wx]||[180,2300];
 if(ENV.tod==='nacht')fog=cmix(fog,[0,0,0],.2);
 /* v0.16.67: Verfolger immer gerade hinter dem Fahrer (kein seitlicher Versatz, kein Lens-Shift, kein Rechtsziel).
    Nur das eigene Fahrermodell hat eine winzige Yaw, damit das Velo noch sichtbar bleibt. */
 var me=sdist(r,R.dist),hi=S.cam3d===1,phone=portraitPhone(),ln=.35;
 var gdn=0,stack=0,alps=(r.theme&&r.theme.bg==='alps')?1:0;
 if(r.el){var ii=Math.max(0,Math.min(r.n-1,Math.round(R.dist/SEG))),ja=Math.min(r.n-1,ii+8),ka=Math.max(0,ii-8);var grd=(r.el[ja]-r.el[ka])/Math.max(1,(ja-ka)*SEG);var tg=clamp((-grd-0.030)/0.025,0,1);gdn=tg*tg*(3-2*tg)}
 if(r.mx){var si=Math.max(0,Math.min(r.n-1,Math.round(R.dist/SEG))),cnt=0;for(var sj=0;sj<r.n;sj++){if(Math.abs(sj-si)<30)continue;var ddx=r.mx[sj]-r.mx[si],ddz=r.my[sj]-r.my[si];if(ddx*ddx+ddz*ddz<180*180)cnt++}var st=clamp((cnt-42)/20,0,1);stack=st*st*(3-2*st)}
 var hk=gdn*stack*alps,phoneHp=!hi&&phone&&hk>.45,deskHp=!hi&&!phone&&hk>.45;
 var cb,chh,side,cam,tgt,fov;
 if(phoneHp){
  /* Phone-Kehren: welt-hinter dem Fahrer, Blick geradeaus (kein Seiten-Offset am Ziel) */
  var md=me.d,mdl=Math.hypot(md[0],md[2])||1,fx=md[0]/mdl,fz=md[2]/mdl;
  var rx=me.p[0]+me.r[0]*ln,rz=me.p[2]+me.r[2]*ln;
  cb=4.0;chh=2.0;cam=[rx-fx*cb,me.p[1]+chh,rz-fz*cb];
  tgt=[rx+fx*4.5,me.p[1]+1.12,rz+fz*4.5];fov=1.14;
 }else if(deskHp){
  /* Desktop-Kehren: gerade hinter dem Fahrer, Ziel auf der Spur (kein Rechtsblick) */
  cb=4.2;chh=1.9;side=CAMSIDE163;
  var cm=sdist(r,R.dist-cb);cam=[cm.p[0]+cm.r[0]*(ln+side),cm.p[1]+chh,cm.p[2]+cm.r[2]*(ln+side)];
  var ahead=sdist(r,R.dist+6);tgt=[ahead.p[0]+ahead.r[0]*ln,ahead.p[1]+1.15,ahead.p[2]+ahead.r[2]*ln];fov=1.12;
 }else{
  /* Verfolger + Hoch hinten: mittig hinter der Spur, kein Phone-Seitenversatz */
  cb=hi?14:(phone?9.2:4.2);chh=hi?7:(phone?2.75:1.9);side=CAMSIDE163;
  var cm2=sdist(r,R.dist-cb);cam=[cm2.p[0]+cm2.r[0]*(ln+side),cm2.p[1]+chh,cm2.p[2]+cm2.r[2]*(ln+side)];
  var ahead2=sdist(r,R.dist+(hi?10:6));
  tgt=[ahead2.p[0]+ahead2.r[0]*ln,ahead2.p[1]+(hi?.5:1.2),ahead2.p[2]+ahead2.r[2]*ln];fov=hi?1.05:(phone?.92:1.05);
 }
 /* v0.16.124: Y mit-snappen/klemmen – Physik läuft weiter während Render-Stalls;
    XZ-only-Snap greift in geraden Anstiegen nicht → Kamera sonst unter der Fahrbahn. */
 if(!G.cam){G.cam=cam.slice();G.tgt=null}var ka=Math.min(1,dt/(phoneHp||deskHp?110:120));var yErr=Math.abs(G.cam[1]-cam[1]);for(var q=0;q<3;q++)G.cam[q]+=(cam[q]-G.cam[q])*(q===1?(yErr>0.6?1:ka*((phoneHp||deskHp)?.55:.9)):ka);if(Math.hypot(G.cam[0]-cam[0],G.cam[2]-cam[2])>((phoneHp||deskHp)?18:30)||yErr>1.1)G.cam=cam.slice();
 if((phoneHp||deskHp)&&G.tgt){var kt=Math.min(1,dt/90);G.tgt[0]+=(tgt[0]-G.tgt[0])*kt;G.tgt[1]+=(tgt[1]-G.tgt[1])*kt;G.tgt[2]+=(tgt[2]-G.tgt[2])*kt;tgt=G.tgt}else G.tgt=tgt.slice();
 if(G.cam[1]<me.p[1]+1.35)G.cam[1]=me.p[1]+1.35;cam=G.cam;
 var _cdx=Math.hypot(tgt[0]-cam[0],tgt[2]-cam[2]);if(tgt[1]-cam[1]<-_cdx*.20)tgt[1]=cam[1]-_cdx*.20;
 var V=mLook([0,0,0],[tgt[0]-cam[0],tgt[1]-cam[1],tgt[2]-cam[2]],[0,1,0]),Pm=mPersp(fov,W/H,.7,3200);var VP=mMul(Pm,V);
 U.uM=m4();U.uTint=[1,1,1];U.uVP=VP;U.uFog=fog;U.uFogR=FR;U.uA=1;U.uDark=1;U.uFogMax=0;U.uCam=cam;U.uTex=0;
 /* Himmel */
 var dfw=[tgt[0]-cam[0],0,tgt[2]-cam[2]],dl=Math.hypot(dfw[0],dfw[2])||1,hz=mXV(VP,[dfw[0]/dl*2000,0,dfw[2]/dl*2000]),hy=clamp(hz[1]/hz[3],-.9,.95),s0=c3(th.sky[0]),s1=c3(th.sky[1]);if(ENV.wx==='nebel'){s0=cmix(s0,fog,.75);s1=fog}else s1=cmix(s1,fog,ENV.wx==='regen'?.8:ENV.wx==='wolkig'?.55:.22);
 if(!sky10Draw(W,H,hy,s0,s1,fog,now)){var SK=[];function sv(x,y,c){SK.push(x,y,.9999,c[0],c[1],c[2],0)}sv(-1,1,s0);sv(1,1,s0);sv(1,hy,s1);sv(-1,1,s0);sv(1,hy,s1);sv(-1,hy,s1);sv(-1,hy,s1);sv(1,hy,s1);sv(1,-1,fog);sv(-1,hy,s1);sv(1,-1,fog);sv(-1,-1,fog);
  if(!T3.skyFb)T3.skyFb=mkBuf(new Float32Array(84));var sb=T3.skyFb.geo.attributes.aP.data;sb.array.set(SK);sb.needsUpdate=true;var su=t3U();su.uVP=m4();t3Push(T3.skyFb.geo,T3.mats.flat,su)}
 U.uDark=dark;U.uTex=(S.q3d===1||(S.q3d===0&&G.lvl>=3))?0:1;
 U.uFogMax=ENV.wx==='nebel'?1:ENV.wx==='regen'?.85:ENV.wx==='wolkig'?.52:.26;U.uFogR=[400,4200];G.hzC=s1;if(ENV.wx!=='nebel')drawRing1626(G.ring,mT(0,me.p[1]-cam[1]-20,0)); /* v0.16.53 */
 /* v0.16.51: Welt-Raster nicht zeichnen – es lag als grüne Wand neben den Kehren und über der Strasse. Lücken schliesst das begrenzte Gelände. */
 U.uFogR=FR;U.uFogMax=1;
 /* Strasse + Gelände in Stücken */
 var nC=Math.ceil(r.n/CH),c0=Math.floor((me.i-3)/CH),c1=Math.floor((me.i+Math.min(G.range,FR[1]/SEG+40))/CH),loop=isLoop(r),used={};/* v0.16.51: feine Stücke (CH=16), nur 20 m hinter dem Fahrer laden, damit obere Kehren nicht im Himmel schweben */
 for(var c=c0;c<=c1;c++){var cc=loop?((c%nC)+nC)%nC:c;if(cc<0||cc>=nC||used[cc])continue;used[cc]=1;var ch=G.chunks[cc];if(!ch){if(typeof hiStreamHold==='function'&&hiStreamHold(r))continue;ch=G.chunks[cc]=buildChunk(r,cc)}ch.used=now;drawBuf(ch.buf,mT(ch.o[0]-cam[0],ch.o[1]-cam[1],ch.o[2]-cam[2]))}
 Object.keys(G.chunks).forEach(function(k){if(now-G.chunks[k].used>4000){t3Free(G.chunks[k].buf);delete G.chunks[k]}});
 if(G.i11r!==r.id+'|'+G.spr){G.i11r=r.id+'|'+G.spr;try{buildInst11(r)}catch(e){console.error('inst',e);dlog('3D Instanzen: '+e.message)}}
 if(G.i11&&G.spr11k!=='1'){G.spr11k='1';T3.later=Object.keys(G.chunks).map(function(k){return G.chunks[k].buf});G.chunks={}}
 var riders0=R.bots.map(function(b){return{d:b.dist,lane:b.lane}});riders0.push({d:R.dist,lane:ln});
 try{drawInst11(VP,cam,fog,FR,dark,now,riders0)}catch(e){console.error('inst',e);G.i11=null}
  var gTags=drawGates3d(r,cam,VP,dark,FR);
  /* v0.16.7: Welt zuerst zeichnen, dann Tiefenpuffer leeren und die Fahrer darüber – so können Bäume, Büsche
     oder Gelände neben der Strasse, die näher an der Kamera sind, die Fahrer nie überdecken. */
  t3Flush(fog);if(typeof fan3World==='function')fan3World();G.R.autoClear=false;G.R.clearDepth();t3Begin();
 /* Fahrer */
 DYN152.dt=dynDt152();var riders=R.bots.map(function(b){return{d:b.dist,lane:b.lane,col:b.col,ph:b.ph,name:b.name}});riders.push({d:R.dist,lane:ln,col:myKitCol(),ph:R.ph,me:true});
 var tags=[];function drawR(o,alpha){var sd=sdist(r,o.d);if(Math.hypot(sd.p[0]-cam[0],sd.p[2]-cam[2])>FR[1])return;if(!o.me&&Math.hypot(sd.p[0]+sd.r[0]*o.lane-cam[0],sd.p[1]-cam[1],sd.p[2]+sd.r[2]*o.lane-cam[2])<3.6)return;/* v0.16.51: fremde Fahrer direkt an oder hinter der Kamera nicht riesig zeichnen */var pos=[sd.p[0]+sd.r[0]*o.lane-cam[0],sd.p[1]-cam[1],sd.p[2]+sd.r[2]*o.lane-cam[2]],yaw0=Math.atan2(sd.d[0],sd.d[2]),pit0=-Math.atan2(sd.d[1],Math.hypot(sd.d[0],sd.d[2])||1); /* v0.16.68: eigener Fahrer ohne Extra-Yaw, wie die anderen */
  var yp=yawSm176(o.name||(o.me?'me':'x'),yaw0,pit0,DYN152.dt||.016),yaw=yp.y,pit=yp.p;
  var M0=mMul(mT(pos[0],pos[1],pos[2]),mMul(mRY(yaw),mRX(pit))),tint=c3(o.col);
  var dn=dyn152(o.name||(o.me?'me':'x'),o.d,speed152(o),power152(o),o.ph,DYN152.dt||.016,!!o.me);
  var MB=mMul(M0,mRZ(dn.lean+(dn.sway||0)));
  var standLift=(dn.stand||0)*.105,aeroY=-(dn.aero||0)*.055,aeroZ=(dn.aero||0)*.065,aeroPit=(dn.aero||0)*.10;
  var M=mMul(M0,mMul(mRZ(dn.lean+(dn.sway||0)+dn.rock),mMul(mT(0,dn.bob-dn.low*.025+standLift+aeroY,dn.low*.03+aeroZ),mRX(aeroPit))));
  if(!G.bike152)G.bike152=mkBuf(bike152());if(!G.wheel3d)G.wheel3d=mkBuf(wheelMesh1619());
  if(!G.rShadowAmb){G.rShadowAmb=mkBuf(riderShadowOval1620(.44,.94,.014,.055));G.rShadowCore=mkBuf(riderShadowOval1620(.17,.74,.018,.01))}
  var shPrevA=U.uA,shDay=(ENV.tod==='nacht'?.50:(ENV.tod==='abend'?.75:1));
  U.uA=shPrevA*shDay*.22;drawBuf(G.rShadowAmb,M0);
  U.uA=shPrevA*shDay*.42;drawBuf(G.rShadowCore,M0);
  U.uA=shPrevA;
  /* v0.16.69: mRX(+a): Top (0,+r,0) → z'=sin(a)*r → +Z; Vorwärts = +d/r */
  var wAng=(o.d||0)/.336;
  drawBuf(G.bike152,MB);
  drawBuf(G.wheel3d,mMul(MB,mMul(mT(0,.34,-.52),mRX(wAng))));
  drawBuf(G.wheel3d,mMul(MB,mMul(mT(0,.34,.52),mRX(wAng))));
  drawBuf(G.rider,M,tint);
  drawRiderLegs11(MB,o.ph||0,dn.stand||0);
  if(o.name&&!o.me){var cp=mXV(VP,[pos[0],pos[1]+2,pos[2]]);if(cp[3]>.5&&cp[3]<90)tags.push({x:(cp[0]/cp[3]*.5+.5),y:(.5-cp[1]/cp[3]*.5),n:o.name,c:o.col,a:alpha})}}
 U.uTex=0;riders.forEach(function(o){drawR(o,1)});
 if(R.ghost){U.uA=.45;drawR({d:ghostDist(),lane:-.7,col:'#bff4ff',ph:R.ph,name:'Ghost'},.6);U.uA=1}
  t3Flush(fog);G.R.autoClear=true;
 /* 2D-Überlagerung: Namen, Regen, Sterne */
 var Wc=cv.width,Hc=cv.height,x=cx;x.clearRect(0,0,Wc,Hc);if(ENV.tod==='nacht'&&ENV.wx==='klar')stars(x,Wc,Hc*.3);
 x.font='600 '+Math.round(Hc*.018)+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
 /* v0.16.51: Namensschilder als helle Pillen, überlappende Schilder nach oben versetzen */
 (function(){var fs=Math.round(Hc*.018),placed=[],list=tags.filter(function(t){return t.x>=0&&t.x<=1&&t.y>=0&&t.y<=1}).slice().sort(function(a,b){return b.y-a.y});
  list.forEach(function(t){var w=x.measureText(t.n).width+fs*1.1,h=fs*1.55,cx0=t.x*Wc,cy0=t.y*Hc,tries=0;
   function hit(){for(var q=0;q<placed.length;q++){var o=placed[q];if(Math.abs(cx0-o.x)<(w+o.w)/2+2&&Math.abs(cy0-o.y)<(h+o.h)/2+1)return true}return false}
   while(hit()&&tries<8){cy0-=h+2;tries++}
   placed.push({x:cx0,y:cy0,w:w,h:h});
   x.globalAlpha=t.a;var rr=h/2,x0=cx0-w/2,y0=cy0-h/2;
   x.beginPath();if(x.roundRect)x.roundRect(x0,y0,w,h,rr);else{x.moveTo(x0+rr,y0);x.arcTo(x0+w,y0,x0+w,y0+h,rr);x.arcTo(x0+w,y0+h,x0,y0+h,rr);x.arcTo(x0,y0+h,x0,y0,rr);x.arcTo(x0,y0,x0+w,y0,rr);x.closePath()}
   x.fillStyle='rgba(255,255,255,.86)';x.fill();x.lineWidth=Math.max(1.5,fs*.14);x.strokeStyle=t.c;x.stroke();
   x.fillStyle='#142033';x.fillText(t.n,cx0,cy0+.5);x.globalAlpha=1});})();
 x.textBaseline='alphabetic';
 if(gTags&&gTags.length){x.textAlign='center';x.textBaseline='middle';gTags.forEach(function(t){if(t.x<-.05||t.x>1.05||t.y<0||t.y>1)return;var fs=Math.round(clamp(Hc*.034*(32/Math.max(18,t.d)),10,Math.max(14,Hc*.034)));x.font='800 '+fs+'px system-ui,sans-serif';var w=x.measureText(t.n).width+fs*.8,h=fs*1.35,gx=t.x*Wc,gy=t.y*Hc;x.fillStyle='rgba(10,16,28,.78)';x.fillRect(gx-w/2,gy-h/2,w,h);x.strokeStyle=t.c;x.lineWidth=Math.max(1.5,fs*.1);x.strokeRect(gx-w/2,gy-h/2,w,h);x.fillStyle=t.c;x.fillText(t.n,gx,gy)});x.textBaseline='alphabetic'}
 if(ENV.wx==='regen'){var tt=now/1000;x.strokeStyle='rgba(205,215,235,.35)';x.lineWidth=Math.max(1,Wc/1300);x.beginPath();for(var k=0;k<150;k++){var px=hash(k+7)*Wc,py=(hash(k)*Hc+tt*(900+hash(k*3)*500))%Hc;x.moveTo(px,py);x.lineTo(px-Wc*.004,py+Hc*.028)}x.stroke()}
 mapsDraw()}
function mapsDraw(){var r=R.route,L=r.len,N=r.n,b;
 if(!(typeof wb1628==='function'&&wb1628())){var pc=$('#prof'),px=pc.getContext('2d');px.clearRect(0,0,pc.width,pc.height);px.drawImage(R.prof.img,0,0);
 for(b=0;b<R.bots.length;b++){var bs=mod(R.bots[b].dist,L);px.fillStyle=R.bots[b].col;px.beginPath();px.arc(bs/L*pc.width,R.prof.y(elevAt(r,bs)),pc.height*.05,0,7);px.fill()}
 var mxp=R.s/L*pc.width;px.fillStyle=myKitCol();px.fillRect(mxp-2,0,4,pc.height);px.beginPath();px.arc(mxp,R.prof.y(elevAt(r,R.s)),pc.height*.08,0,7);px.fill();}
 var mc=$('#mini'),mx=mc.getContext('2d');mx.clearRect(0,0,mc.width,mc.height);mx.drawImage(R.map.img,0,0);
 for(b=0;b<R.bots.length;b++){var bi=Math.floor(mod(R.bots[b].dist,L)/SEG)%N;mx.fillStyle=R.bots[b].col;mx.beginPath();mx.arc(R.map.x(bi),R.map.y(bi),mc.width*.018,0,7);mx.fill()}
 var me=Math.floor(R.s/SEG)%N;mx.fillStyle=myKitCol();mx.strokeStyle='#fff';mx.lineWidth=2;mx.beginPath();mx.arc(R.map.x(me),R.map.y(me),mc.width*.03,0,7);mx.fill();mx.stroke()}
/* v0.15.0: Die Physik läuft im 100-ms-Takt, gezeichnet wird mit 60 fps. Bisher sprang die Welt
   nur 10×/s weiter (Ruckeln/«Flackern»). Für die Anzeige wird die Position jetzt mit der aktuellen
   Geschwindigkeit bis zum nächsten Physikschritt weitergerechnet (max. 150 ms), danach zurückgesetzt. */
var SIM15={t:0};
/* v0.16.3: Anzeige folgt der Bildschirmzeit (rAF-Zeitstempel) statt der zufälligen Laufzeit des Bildes.
   Position = letzte Physikposition + seither vergangene Bildschirmzeit × Tempo, begrenzt auf 50 ms vor dem
   letzten Physikschritt bis 300 ms danach. Damit bewegt sich die Welt in jedem Bild um die echte Zeitspanne. */
var FTS163=0,PH163={d:0,t:0,v:0,b:[],init:false};
function phys163(){if(!R||!R.route){PH163.init=false;return}PH163.d=R.dist;PH163.v=R.v;PH163.t=SIM15.t||performance.now();PH163.ph=R.ph;
 PH163.b=R.bots.map(function(b){return [b.dist,b.ph,b.v]});PH163.init=true}
function visStep15(){if(!R||!R.route||R.paused||R.autoPaused||R.ended||R.cd>0){SIM15.t=0;PH163.init=false;return null}if(!SIM15.t)return null;
 if(!PH163.init)phys163();
 /* Sprung (Test, Seek): sonst setzt die Anzeige R.dist auf den alten Physikstand zurück und Geo plant die vorherige Stelle */
 if(Math.abs((R.dist||0)-(PH163.d||0))>25)phys163();
 var now=performance.now(),ft=FTS163>0?FTS163:now;
 if(ft<PH163.ft)ft=PH163.ft;PH163.ft=ft; /* Bildschirmzeit läuft nie rückwärts */
 var el=(ft-PH163.t)/1000;if(!isFinite(el))return null;el=clamp(el,-.05,.3);
 var sv={d:R.dist,s:R.s,ph:R.ph,b:R.bots.map(function(b){return [b.dist,b.ph]})},C=cur('cad').v||0;
 R.dist=PH163.d+PH163.v*el;R.s=mod(R.dist,R.route.len);R.ph=PH163.ph+C/60*el*2*Math.PI;
 R.bots.forEach(function(b,i){var q=PH163.b[i];if(!q)return;b.dist=q[0]+q[2]*el;b.ph=q[1]+(80+b.base/20)/60*el*2*Math.PI});return sv}
function visBack15(sv){if(!sv)return;R.dist=sv.d;R.s=sv.s;R.ph=sv.ph;R.bots.forEach(function(b,i){if(sv.b[i]){b.dist=sv.b[i][0];b.ph=sv.b[i][1]}})}
var _pause15=pause;pause=function(on){if(!on){last=performance.now();SIM15.t=last}return _pause15.apply(this,arguments)};
function sync3dBtn(){/* v0.16.61: 2D/3D-Schalter entfernt */}
function noteGlFail(msg){if(GLFAIL_MSG)return;GLFAIL_MSG=true;toast(msg||'3D-Ansicht nicht verfügbar',3500)}
/* v0.16.63: bei 3D-Fehler nur Meldungsfläche + HUD/Karten – keine 2D-Landschaft mehr */
var _renderFail=render;render=function(){var sv=visStep15();try{S.v3d=1;if(!G.fail&&glInit()){try{render3d();GLFAIL_MSG=false;return}catch(e){G.fail=true;console.error('3D',e);dlog('3D-Fehler: '+(e&&e.message));noteGlFail('3D-Fehler – Meldung statt Landschaft')}}else if(glInit()===false)noteGlFail('Kein WebGL2 – Meldung statt Landschaft');glShow(false);_renderFail()}finally{visBack15(sv)}};
function toggle3d(){/* v0.16.61: Umschalten entfernt, immer 3D */S.v3d=1;if(G.fail){toast('3D ist die einzige Ansicht. Bei Fehlern erscheint eine Meldung.',2500);return}toast('3D-Ansicht',1200)}
var _rideKey=rideKey;rideKey=function(e,back){if(!back&&(e.key==='c'||e.key==='C')&&S.v3d){S.cam3d=S.cam3d?0:1;saveS();return}if(!back&&(e.key==='MediaPlayPause'||e.key==='MediaPause'||e.key==='MediaPlay')){pause(!R.paused);return}_rideKey(e,back)};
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
var _startRide=startRide;startRide=function(cfg){_startRide(cfg);G.cam=null;G.lvl=0;G.slow=0;G.fast=0;G.ema=16.7;G.qWarmUntil=performance.now()+8000;yawSmReset176();setTimeout(wlGet,300)};
var _endRide=endRide;endRide=function(keep){var rr=R;_endRide(keep);yawSmReset176();if(rr&&rr.wl&&!rr.wl.released){try{rr.wl.release()}catch(e){}}WL.state='–'};
var M6API={toggle3d:toggle3d,G:G,dpadCover:dpadCover,WL:WL,glInit:glInit,wlGet:wlGet};
