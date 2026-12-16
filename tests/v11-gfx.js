
/* ========== v0.11 Grafik: Vegetation per Instancing (Bäume, Wiesen, Felsen, Zäune), Schattenflecken, Fahrer mit Kurbel/Trittanimation, LOD ========== */
/* Zäune nicht mehr in die Stücke backen (jetzt Instanzen) */
(function(){var s=buildChunk.toString();})();
var _spr3_11=spr3;
spr3=function(A,r,i,so,O,water,hgt){if(so.t==='fence')return;_spr3_11(A,r,i,so,O,water,hgt)};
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
function prog11(vs,fs){var gl=G.gl;function shd(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
 var p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,vs));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,fs));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link');return p}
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
 var pine=mesh11();mtube(pine,0,0,0,.16,1.3,5,[.36,.25,.15]);mcone(pine,0,.9,0,1.7,2.6,7,[.12,.34,.16]);mcone(pine,0,2.4,0,1.35,2.4,7,[.14,.38,.18]);mcone(pine,0,3.8,0,.95,2.2,7,[.16,.42,.2]);
 var tree=mesh11();mtube(tree,0,0,0,.2,2.0,5,[.38,.27,.16]);mcone(tree,0,1.6,0,2.0,2.2,7,[.22,.46,.2],1.5);mcone(tree,0,3.0,0,1.6,2.4,7,[.26,.5,.22]);
 var bush=mesh11();mcone(bush,0,0,0,.7,.5,6,[.25,.5,.22],.55);mcone(bush,0,.4,0,.55,.6,6,[.28,.54,.24]);
 var grass=mesh11();for(var k=0;k<3;k++){var a=k*1.05,dx=Math.cos(a)*.28,dz=Math.sin(a)*.28,px=-Math.sin(a)*.05,pz=Math.cos(a)*.05;mtri(grass,[-dx-px,0,-dz-pz],[dx-px,0,dz-pz],[(k-1)*.12,.55+k*.08,.1],[.35,.58,.25]);mtri(grass,[dx-px,0,dz-pz],[-dx-px,0,-dz-pz],[(k-1)*.12,.55+k*.08,.1],[.3,.52,.22])}
 var rock=mesh11();mrock(rock,1.1,1.3,[.52,.52,.5]);
 var fence=mesh11();/* ein Zaunfeld 10 m lang entlang Z, Pfosten + 2 Latten */[-5,5].forEach(function(){});
 boxN(fence,[0,.55,0],[.07,.55,.07],[.48,.35,.22]);boxN(fence,[0,.5,0],[.035,.06,5],[.55,.4,.26]);boxN(fence,[0,.85,0],[.035,.06,5],[.55,.4,.26]);
 var post=mesh11();boxN(post,[0,.6,0],[.06,.6,.06],[.9,.9,.9]);
 return {pine:pine,tree:tree,bush:bush,grass:grass,rock:rock,fence:fence,post:post}}
function boxN(M,c,s,col){var x=s[0],y=s[1],z=s[2];function P(i,j,k){return [c[0]+i*x,c[1]+j*y,c[2]+k*z]}
 mquad(M,P(-1,1,-1),P(-1,1,1),P(1,1,1),P(1,1,-1),col);mquad(M,P(-1,-1,1),P(-1,-1,-1),P(1,-1,-1),P(1,-1,1),sh(col,.6));
 mquad(M,P(-1,-1,1),P(1,-1,1),P(1,1,1),P(-1,1,1),sh(col,.86));mquad(M,P(1,-1,-1),P(-1,-1,-1),P(-1,1,-1),P(1,1,-1),sh(col,.7));
 mquad(M,P(1,-1,1),P(1,-1,-1),P(1,1,-1),P(1,1,1),sh(col,.8));mquad(M,P(-1,-1,-1),P(-1,-1,1),P(-1,1,1),P(-1,1,-1),sh(col,.64))}
function inst11Init(){if(G.i11!==undefined)return G.i11;G.i11=null;var gl=G.gl;try{var ext=gl.getExtension('ANGLE_instanced_arrays');if(!ext){dlog('3D: Instancing nicht verfügbar – Vegetation aus Stücken');return null}
  var p=prog11(INS_VS,INS_FS),sp=prog11(SH_VS,SH_FS),M=meshes11(),o={ext:ext,p:p,sp:sp,mesh:{},u:{},su:{}};
  Object.keys(M).forEach(function(k){var b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(M[k].v),gl.STATIC_DRAW);o.mesh[k]={b:b,n:M[k].n,ib:gl.createBuffer(),cnt:0,cap:0}});
  ['aP','aN','aC'].forEach(function(n){o[n]=gl.getAttribLocation(p,n)});['iA','iB'].forEach(function(n){o[n]=gl.getAttribLocation(p,n)});
  ['uVP','uSun','uCam','uFog','uFogR','uDark','uTime','uWind'].forEach(function(n){o.u[n]=gl.getUniformLocation(p,n)});
  o.sA=gl.getAttribLocation(sp,'aP');o.sIA=gl.getAttribLocation(sp,'iA');o.sIB=gl.getAttribLocation(sp,'iB');['uVP','uCam','uFogR','uA'].forEach(function(n){o.su[n]=gl.getUniformLocation(sp,n)});
  o.sq=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o.sq);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);o.shb=gl.createBuffer();o.shN=0;
  G.i11=o;dlog('3D: Instancing aktiv')}catch(e){dlog('3D: Instancing-Fehler '+(e&&e.message));G.i11=null}return G.i11}
/* Instanzen entlang der Strecke erzeugen (deterministisch) */
function terr11(r){var bg=r.theme.bg,T=TERR[bg]||TERR.hills,water=(bg==='sea'||bg==='lake');
 function nz(i,s){return .65+.35*Math.sin(i*.021+s*1.7)+.25*Math.sin(i*.093+s*4.1)}
 return function(o,i){var s=o<0?-1:1,a=Math.abs(o),ii=((i%r.n)+r.n)%r.n;if(water&&s>0&&a>=14)return -1.4;if(a<=6)return 0;var h=0;
  if(a>=OUT[OUT.length-1])h=T[T.length-1]*nz(ii,s);else{for(var k=1;k<OUT.length;k++)if(a<=OUT[k]){var t=(a-OUT[k-1])/(OUT[k]-OUT[k-1]);h=(T[k-1]+(T[k]-T[k-1])*t)*(k>1?nz(ii,s):1);break}}
  var R0=rright(r,ii);return h+terrOff([r.mx[ii]+R0[0]*o,0,-r.my[ii]+R0[2]*o],a,bg)}}
function buildInst11(r){var o=inst11Init();if(!o)return;var gl=G.gl,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),hgt=terr11(r),loop=isLoop(r);
 var L={pine:[],tree:[],bush:[],grass:[],rock:[],fence:[],post:[]},SH=[];
 function put(kind,i,off,sc,tint,rot){var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i);L[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,rot==null?hash(i*7+off)*6.28:rot,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass'&&kind!=='post')if(kind!=='fence')SH.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.5,sc*1.5)}
 var dens={alps:1,hills:1,lake:.9,sea:.5,desert:.25}[bg]||1, N=loop?r.n:r.n;
 for(var i=0;i<N;i+=1){var hv=hash(i*1.37);
  [-1,1].forEach(function(sd){if(water&&sd>0)return;
   if(i%2===0&&hash(i*2.3+sd)>.35*dens===false){}
   /* Bäume */ if(i%3===0&&hash(i*3.1+sd*5)<.42*dens){var off=sd*(11+hash(i*4.7+sd)*26),k=hash(i*5.3+sd);put(bg==='alps'||k<.45?'pine':'tree',i,off,.75+hash(i*6.1)*.6,[.9+k*.2,.9+hash(i*6.7)*.2,.9]);}
   if(i%4===1&&hash(i*7.9+sd*3)<.3*dens){var off2=sd*(45+hash(i*8.3)*70);put(bg==='desert'?'rock':(bg==='alps'?'pine':'tree'),i,off2,.9+hash(i*9.1)*.8,[.95,1,.95])}
   /* Büsche + Gras */ if(i%2===0&&hash(i*4.1+sd*9)<.5){put('bush',i,sd*(7.5+hash(i*2.9)*3),.7+hash(i*3.3)*.6,[1,1,1])}
   for(var g=0;g<2;g++){if(hash(i*11.3+g*3+sd)<.7&&bg!=='desert')put('grass',i,sd*(6.4+hash(i*13.7+g)*7),.7+hash(i*15.1+g)*.7,[.9+hash(i+g)*.2,1,.85])}
   /* Felsen */ if(bg!=='sea'&&i%5===2&&hash(i*6.3+sd)<.35)put('rock',i,sd*(9+hash(i*2.1)*30),.6+hash(i*3.9)*1.2,[1,1,1]);
  });
  /* km-Pfosten bleiben in Stücken */
 }
 /* Zäune: Abschnitte von 40 Segmenten, eine Seite */
 for(var b=0;b<N;b+=40){if(bg==='desert'||water)break;if(hash(b*7.7/40*40+ (b/40)*0 + b*.19)>.45){var sd2=hash(b*.33)>.5?1:-1;for(var q=b;q<Math.min(N,b+40);q+=2){var i0=q,i1=Math.min(N-1,q+2);var C0=rpos(r,i0),C1=rpos(r,i1),R0=rright(r,i0);
   var yaw=Math.atan2(C1[0]-C0[0],C1[2]-C0[2]);var len=Math.hypot(C1[0]-C0[0],C1[2]-C0[2])/10;
   var mx=(C0[0]+C1[0])/2+R0[0]*sd2*7.2,mz=(C0[2]+C1[2])/2+R0[2]*sd2*7.2,my=(C0[1]+C1[1])/2+hgt(sd2*7.2,i0);
   L.fence.push(mx,my,mz,yaw,Math.max(.2,len),1,1,1)}}}
 o.lists={};Object.keys(L).forEach(function(k){var m=o.mesh[k],f=new Float32Array(L[k]);gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.bufferData(gl.ARRAY_BUFFER,f,gl.STATIC_DRAW);m.cnt=f.length/8;o.lists[k]=1});
 gl.bindBuffer(gl.ARRAY_BUFFER,o.shb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(SH),gl.STATIC_DRAW);o.shN=SH.length/8;o.rid=r.id;o.n=N}
function drawInst11(VP,cam,fog,FR,dark,now,riders){var o=G.i11;if(!o)return;var gl=G.gl,ext=o.ext;
 var lodFar=G.spr===false?160:G.range*1.1, lodMid=G.spr===false?90:Math.min(G.range,300);
 gl.useProgram(o.p);gl.uniformMatrix4fv(o.u.uVP,false,VP);gl.uniform3fv(o.u.uSun,SUN10);gl.uniform3fv(o.u.uCam,cam);gl.uniform3fv(o.u.uFog,fog);gl.uniform2fv(o.u.uFogR,FR);gl.uniform1f(o.u.uDark,dark);gl.uniform1f(o.u.uTime,now/1000);gl.uniform1f(o.u.uWind,S.q3d===1?0:1);
 ['pine','tree','bush','grass','rock','fence'].forEach(function(k){var m=o.mesh[k];if(!m.cnt)return;if((k==='grass'||k==='bush')&&G.spr===false)return;
  gl.bindBuffer(gl.ARRAY_BUFFER,m.b);gl.vertexAttribPointer(o.aP,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(o.aN,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(o.aC,3,gl.FLOAT,false,36,24);
  gl.enableVertexAttribArray(o.aN);gl.enableVertexAttribArray(o.aC);
  gl.bindBuffer(gl.ARRAY_BUFFER,m.ib);gl.vertexAttribPointer(o.iA,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(o.iB,4,gl.FLOAT,false,32,16);gl.enableVertexAttribArray(o.iA);gl.enableVertexAttribArray(o.iB);
  ext.vertexAttribDivisorANGLE(o.iA,1);ext.vertexAttribDivisorANGLE(o.iB,1);
  ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,m.n,m.cnt);
  ext.vertexAttribDivisorANGLE(o.iA,0);ext.vertexAttribDivisorANGLE(o.iB,0);gl.disableVertexAttribArray(o.iA);gl.disableVertexAttribArray(o.iB);gl.disableVertexAttribArray(o.aN)});
 /* Schatten: Objekte + Fahrer */
 if(G.spr!==false){var r=R.route,dyn=[];(riders||[]).forEach(function(rd){var sd=sdist(r,rd.d);dyn.push(sd.p[0]+sd.r[0]*rd.lane,sd.p[1],sd.p[2]+sd.r[2]*rd.lane,Math.atan2(sd.d[0],sd.d[2]),1,.55,1.3)});
  gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
  gl.useProgram(o.sp);gl.uniformMatrix4fv(o.su.uVP,false,VP);gl.uniform3fv(o.su.uCam,cam);gl.uniform2fv(o.su.uFogR,FR);gl.uniform1f(o.su.uA,1);
  gl.bindBuffer(gl.ARRAY_BUFFER,o.sq);gl.vertexAttribPointer(o.sA,2,gl.FLOAT,false,0,0);gl.enableVertexAttribArray(o.sA);
  function shDraw(buf,n){if(!n)return;gl.bindBuffer(gl.ARRAY_BUFFER,buf);gl.vertexAttribPointer(o.sIA,4,gl.FLOAT,false,32,0);gl.vertexAttribPointer(o.sIB,4,gl.FLOAT,false,32,16);gl.enableVertexAttribArray(o.sIA);gl.enableVertexAttribArray(o.sIB);ext.vertexAttribDivisorANGLE(o.sIA,1);ext.vertexAttribDivisorANGLE(o.sIB,1);
   ext.drawArraysInstancedANGLE(gl.TRIANGLES,0,6,n);ext.vertexAttribDivisorANGLE(o.sIA,0);ext.vertexAttribDivisorANGLE(o.sIB,0);gl.disableVertexAttribArray(o.sIA);gl.disableVertexAttribArray(o.sIB)}
  shDraw(o.shb,o.shN);
  if(dyn.length){if(!o.dynb)o.dynb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,o.dynb);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(dyn),gl.DYNAMIC_DRAW);
   /* Fahrer-Schatten: iB.x Skala, nutze eigene Grösse */ shDraw(o.dynb,dyn.length)}
  gl.depthMask(true);gl.disable(gl.BLEND);gl.disableVertexAttribArray(o.sA)}
 gl.useProgram(G.prog);gl.bindBuffer(gl.ARRAY_BUFFER,G.rider.b);gl.enableVertexAttribArray(G.aP);gl.enableVertexAttribArray(G.aC)}
