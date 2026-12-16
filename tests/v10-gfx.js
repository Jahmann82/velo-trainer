
/* ========== v0.10 Grafik: Gelände passend zum Höhenprofil, Sonnenlicht, Strassendetails, Himmel mit Wolken/Dunst, Bergkulisse ========== */
var SUN10=(function(){var v=[-.45,.8,.4],l=Math.hypot(v[0],v[1],v[2]);return [v[0]/l,v[1]/l,v[2]/l]})();
function n2a(x,z){var ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;fx=fx*fx*(3-2*fx);fz=fz*fz*(3-2*fz);
 var a=hash(ix*1.13+iz*57.7),b=hash((ix+1)*1.13+iz*57.7),c=hash(ix*1.13+(iz+1)*57.7),d=hash((ix+1)*1.13+(iz+1)*57.7);
 return (a+(b-a)*fx)*(1-fz)+(c+(d-c)*fx)*fz}
function fbm2(x,z){return n2a(x,z)*.55+n2a(x*2.1+5.2,z*2.1+1.3)*.28+n2a(x*4.3+9.1,z*4.3+3.7)*.17}
function vn2(a,b){return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
function sub3(a,b){return [a[0]-b[0],a[1]-b[1],a[2]-b[2]]}
/* Dreieck mit Sonnenlicht (Flächennormale) und gebackener Umgebungsverdeckung (ao je Ecke) */
function triL(A,a,b,c,col,ao,lit){var f=1;if(lit!==false){var n=vn2(sub3(b,a),sub3(c,a)),l=Math.hypot(n[0],n[1],n[2])||1;if(n[1]<0)l=-l;var d=Math.max(0,(n[0]*SUN10[0]+n[1]*SUN10[1]+n[2]*SUN10[2])/l);f=.66+.40*d}
 for(var k=0;k<3;k++){var p=k===0?a:k===1?b:c,o=ao?ao[k]:1,g=f*o;A.push(p[0],p[1],p[2],col[0]*g,col[1]*g,col[2]*g,0)}}
function qdL(A,a,b,c,d,col,ao,lit){triL(A,a,b,c,col,ao?[ao[0],ao[1],ao[2]]:null,lit);triL(A,a,c,d,col,ao?[ao[0],ao[2],ao[3]]:null,lit)}
/* Gelände-Rauschen in Weltkoordinaten (wiederholbar) */
var TAMP={alps:26,hills:9,desert:7,sea:3,lake:8};
function terrOff(C,a,bg){var amp=(TAMP[bg]||9)*Math.min(1,Math.max(0,(a-10)/70));if(amp<=0)return 0;var x=C[0]*.011,z=C[2]*.011;return (fbm2(x,z)-.42)*amp*1.6+(fbm2(x*3.1+20,z*3.1+7)-.5)*amp*.35}
buildChunk=function(r,c){var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,T=TERR[bg]||TERR.hills,water=(bg==='sea'||bg==='lake'),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3),snow=bg==='alps';
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 var edge=cmix(ln,[1,1,1],.1),det=G.spr!==false;
 function nz(i,s){return .65+.35*Math.sin(i*.021+s*1.7)+.25*Math.sin(i*.093+s*4.1)}
 function hgt(o,i){var s=o<0?-1:1,a=Math.abs(o),ii=((i%r.n)+r.n)%r.n;if(water&&s>0&&a>=14)return -1.4;if(a<=6)return 0;var h;
  if(a>=OUT[OUT.length-1])h=T[T.length-1]*nz(ii,s);else{h=0;for(var k=1;k<OUT.length;k++)if(a<=OUT[k]){var t=(a-OUT[k-1])/(OUT[k]-OUT[k-1]);h=(T[k-1]+(T[k]-T[k-1])*t)*(k>1?nz(ii,s):1);break}}
  var C=rpos(r,ii);C=[C[0],0,C[2]];var R0=rright(r,ii);C=[r.mx[ii]+R0[0]*o,0,-r.my[ii]+R0[2]*o];
  return h+terrOff(C,a,bg)}
 var XS=det?[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,6,10,14,20,28,40,60,85,120,180,260,400]:[-400,-120,-40,-14,-6,-4.1,-3.7,-3.45,3.45,3.7,4.1,6,14,40,120,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function aoOf(o){var a=Math.abs(o);return a<=4.1?1:a<6?.8:a<10?.9:.97}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=det?(hash(i*3.7)*.06-.03):0;
  for(var k=0;k<XS.length-1;k++){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,lit=true,dy=0;
   if(am<3.45){col=rd[alt];col=[col[0]+grain,col[1]+grain,col[2]+grain];lit=false;dy=.005}
   else if(am<3.62){col=edge;lit=false;dy=.02}
   else if(am<3.7){col=rd[alt];lit=false}
   else if(am<4.1)col=rb[alt];else if(am<6)col=sd[alt];else if(water&&m>0&&am>=14){col=wcol;lit=false}else if(water&&m>0)col=sd[alt];
   else if(am<14){col=gr[alt];var v=det?(fbm2(i*.08,m*.08)-.5)*.16:0;col=[col[0]+v*.6,col[1]+v,col[2]+v*.5]}
   else{var t=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,t);if(snow&&am>120)col=cmix(col,[.92,.94,.97],.35);if(det){var v2=(fbm2(i*.05,m*.03)-.5)*.14;col=[col[0]+v2,col[1]+v2,col[2]+v2]}}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(lit)qdL(A,p0,p1,p2,p3,col,[aoOf(a),aoOf(b),aoOf(b),aoOf(a)]);else qd(A,p0,p1,p2,p3,col)}
  if(alt)qd(A,XP(i,-.09,.025),XP(i,.09,.025),XP(j,.09,.025),XP(j,-.09,.025),ln);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++)spr3(A,r,i,sp[q],O,water,hgt)}
  /* Zäune entlang von Wiesen (nicht Wasser, nicht Wüste) */
  if(det&&bg!=='desert'&&!water&&i%2===0&&hash(Math.floor(i/40)*7.7)>.45){var sd2=hash(Math.floor(i/40)*3.3)>.5?1:-1,fo=sd2*7.2;
   var f0=XP(i,fo),f1=XP(j,fo),wd=[.42,.3,.18];
   if(i%4===0)boxY(A,[f0[0],f0[1]+.55,f0[2]],.06,.55,.06,0,[.5,.36,.22]);
   qd(A,[f0[0],f0[1]+.45,f0[2]],[f1[0],f1[1]+.45,f1[2]],[f1[0],f1[1]+.55,f1[2]],[f0[0],f0[1]+.55,f0[2]],wd);
   qd(A,[f0[0],f0[1]+.75,f0[2]],[f1[0],f1[1]+.75,f1[2]],[f1[0],f1[1]+.85,f1[2]],[f0[0],f0[1]+.85,f0[2]],wd)}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};
/* Bergkulisse: drei gestaffelte Ketten mit Licht/Schatten-Facetten */
ringMesh=function(th){var A=[],bg=th.bg,far=c3(th.far),haze=cmix(far,c3(th.fog),.35);
 var LAY=bg==='sea'?[[2600,[60,260]],[4200,[20,90]]]:bg==='alps'?[[2400,[220,620]],[3800,[420,980]],[5600,[700,1400]]]:bg==='lake'?[[2400,[120,420]],[4000,[300,760]]]:bg==='desert'?[[2600,[80,300]],[4400,[160,520]]]:[[2500,[70,220]],[4200,[140,420]]];
 for(var L=LAY.length-1;L>=0;L--){var Rr=LAY[L][0],H=LAY[L][1],N=L===0?120:90,base=L===0?far:L===1?cmix(far,haze,.45):cmix(far,haze,.7),prev=null;
  for(var k=0;k<=N;k++){var kk=k%N,a0=k/N*2*Math.PI,rg=.55+.45*fbm2(Math.cos(a0)*3+L*11,Math.sin(a0)*3+L*5),h0=H[0]+(H[1]-H[0])*rg;
   if(bg==='sea'&&Math.cos(a0)>0)h0=-5;
   var p=[Math.cos(a0)*Rr,h0,Math.sin(a0)*Rr];
   if(prev){var b0=[prev.p[0],-60,prev.p[2]],b1=[p[0],-60,p[2]],mid=(prev.p[0]+p[0]);
    var lit=Math.cos(a0+ (prev.a||0))*.0+ ((k%2)?1.08:.9),col=sh(base,lit);
    qd(A,b0,b1,p,prev.p,col);
    if(bg==='alps'||bg==='lake'){var sn=bg==='alps'?.72:.86;if(prev.h>H[0]+(H[1]-H[0])*sn||h0>H[0]+(H[1]-H[0])*sn){var f0=[prev.p[0],prev.h-(prev.h+60)*.22,prev.p[2]],f1=[p[0],h0-(h0+60)*.22,p[2]];qd(A,f0,f1,p,prev.p,sh([.93,.95,.98],lit))}}}
   prev={p:p,h:h0,a:a0}}}
 return A};
/* Himmel: Verlauf, Sonne, Wolken, Dunst am Horizont */
var SKY_VS='attribute vec2 aS;varying vec2 vS;void main(){vS=aS;gl_Position=vec4(aS,0.9999,1.0);}';
var SKY_FS=['precision mediump float;varying vec2 vS;uniform vec3 uTop,uHor,uSunC,uCld;uniform vec2 uSun;uniform float uT,uCov,uAsp,uHaze,uNight;',
'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}',
'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}',
'float fb(vec2 p){return vn(p)*0.55+vn(p*2.03+1.7)*0.28+vn(p*4.07+3.1)*0.17;}',
'void main(){float y=vS.y;float t=clamp((y-uSun.y+0.05)/1.1,0.0,1.0);vec3 col=mix(uHor,uTop,pow(t,0.75));',
' vec2 d=(vS-uSun)*vec2(uAsp,1.0);float sd=length(d);float sun=(1.0-smoothstep(0.035,0.05,sd))+0.35*exp(-sd*7.0);col=mix(col,uSunC,clamp(sun,0.0,1.0)*(1.0-uNight*0.6));',
' float hz=1.0-smoothstep(uSun.y-0.02,uSun.y+0.28,y);col=mix(col,uHor,hz*uHaze);',
' if(y>uSun.y-0.03&&uCov>0.0){vec2 p=vec2(vS.x*uAsp,y)*vec2(2.2,3.4)+vec2(uT*0.004,0.0);float n=fb(p);float c=smoothstep(1.0-uCov-0.12,1.0-uCov+0.12,n);',
'  float n2=fb(p+vec2(0.06,0.08));float shade=clamp((n-n2)*3.0+0.55,0.3,1.0);c*=smoothstep(uSun.y-0.03,uSun.y+0.12,y);col=mix(col,uCld*shade,c*0.92);}',
' gl_FragColor=vec4(col,1.0);}'].join('\n');
function sky10Init(){var gl=G.gl;if(G.skyP!==undefined)return G.skyP;G.skyP=null;try{
 function shd(t,s){var o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(o));return o}
 var p=gl.createProgram();gl.attachShader(p,shd(gl.VERTEX_SHADER,SKY_VS));gl.attachShader(p,shd(gl.FRAGMENT_SHADER,SKY_FS));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error('link');
 G.skyU={};['uTop','uHor','uSunC','uCld','uSun','uT','uCov','uAsp','uHaze','uNight'].forEach(function(n){G.skyU[n]=gl.getUniformLocation(p,n)});G.skyA=gl.getAttribLocation(p,'aS');
 G.skyB=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,G.skyB);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);G.skyP=p}catch(e){dlog('Himmel-Shader nicht verfügbar: '+(e&&e.message));G.skyP=null}return G.skyP}
function sky10Draw(W,H,hy,s0,s1,fog,now){var gl=G.gl,p=sky10Init();if(!p)return false;
 gl.useProgram(p);gl.disable(gl.DEPTH_TEST);gl.bindBuffer(gl.ARRAY_BUFFER,G.skyB);gl.enableVertexAttribArray(G.skyA);gl.vertexAttribPointer(G.skyA,2,gl.FLOAT,false,0,0);
 var night=ENV.tod==='nacht',top=s0,hor=s1,sunC=night?[.75,.8,.95]:ENV.tod==='abend'?[1,.75,.5]:ENV.tod==='morgen'?[1,.9,.75]:[1,.98,.9];
 var cov={klar:.42,wolkig:.78,regen:.95,nebel:0}[ENV.wx];if(cov==null)cov=.42;if(G.spr===false)cov=0;
 var sx=ENV.tod==='morgen'?-.55:ENV.tod==='abend'?.55:ENV.tod==='nacht'?.35:.25,sy=hy+(night?.55:ENV.tod==='tag'?.62:.28);
 gl.uniform3fv(G.skyU.uTop,top);gl.uniform3fv(G.skyU.uHor,hor);gl.uniform3fv(G.skyU.uSunC,sunC);gl.uniform3fv(G.skyU.uCld,night?[.16,.18,.26]:ENV.wx==='regen'?[.55,.57,.62]:[.98,.98,1]);
 gl.uniform2f(G.skyU.uSun,sx,sy);gl.uniform1f(G.skyU.uT,now/1000);gl.uniform1f(G.skyU.uCov,cov);gl.uniform1f(G.skyU.uAsp,W/H);gl.uniform1f(G.skyU.uHaze,ENV.wx==='nebel'?.9:.55);gl.uniform1f(G.skyU.uNight,night?1:0);
 gl.drawArrays(gl.TRIANGLES,0,6);
 gl.disableVertexAttribArray(G.skyA);gl.useProgram(G.prog);gl.enableVertexAttribArray(G.aP);gl.enableVertexAttribArray(G.aC);return true}
