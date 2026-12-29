/* ========== v0.16.136: Hi-Gfx Realismus (see/coast/alp) ==========
   CC0-PBR-Texturen (Poly Haven), gebackener HDRI-Himmel, ACES-Tonemapping im Shader.
   Vegetation als vorbeleuchtete LOD-Impostoren (tools/bake-hi-impostors.js), Häuser als GLB.
   Alles wird einmal pro Geländestück gebaut und exakt auf das gezeichnete Geländedreieck gesetzt. */
var HIREAL={ready:0,load:0,tex:{},mats:null,fb:null,gltfOk:0,gltfLoad:0,houses:{house:[],chalet:[]},houseIM:null,
 sun:[-.552,.62,.559],frame:-1,imp:{},U:{},lodVis:0,lodTot:0};
(function(){var s=HIREAL.sun,l=Math.hypot(s[0],s[1],s[2]);HIREAL.sun=[s[0]/l,s[1]/l,s[2]/l]})();
HI_IMP.forEach(function(e){(HIREAL.imp[e[0]]=HIREAL.imp[e[0]]||[]).push(e)});

var MAT_AUTO=0,MAT_WATER=.05,MAT_ROAD=.12,MAT_GRASS=.22,MAT_WALK=.32,MAT_SAND=.35,MAT_ROOF=.42,MAT_WALL=.52,MAT_WOOD=.62,MAT_METAL=.72,MAT_LEAF=.82;
/* Eigene Codes bleiben von den gemeinsamen MAT_*-Werten aus 32-gfx-gpx.js unabhängig */
var HIR_WATER=.05,HIR_ROAD=.12,HIR_GRASS=.22,HIR_WALK=.32,HIR_SAND=.38,HIR_ROCK=.46,HIR_SOLID=.56,HIR_WOOD=.66,HIR_METAL=.76;
var HIR_SINK=.10;
var HIR_XS=(function(){var r=[4.1,5.2,6.6,9,12,15,19.5,25,32,41,53,69,90,120,165,230,310,400],a=[];for(var k=r.length-1;k>=0;k--)a.push(-r[k]);return a.concat(r)})();

function hiRealOn(r){return !!(r&&isHiGfx(r)&&G.spr!==false)}
function hiRealTexUrl(name){return './assets/tex/'+name}
var HIR_FILES={asp:'asphalt_diff_512.jpg',aspN:'asphalt_nor_512.jpg',grass:'hi_grass_diff_512.jpg',grassN:'hi_grass_nor_512.jpg',
 rock:'hi_rock_diff_512.jpg',sand:'hi_sand_diff_512.jpg',hill:'hi_hill_diff_1024.webp',cliff:'hi_cliff_diff_1024.webp',waterN:'water_nor_512.jpg',
 sky:'hi_sky_1024.webp',impA:'hi_imp_a_1024.webp',impB:'hi_imp_b_1024.webp',roof:'roof_diff_512.jpg',plas:'plaster_diff_512.jpg',wood:'wood_diff_512.jpg'};

function hiRealLoadTex(){
 if(HIREAL.load||HIREAL.ready||!window.THREE||!G||!G.ok)return;
 HIREAL.load=1;
 var TH=window.THREE,loader=new TH.TextureLoader(),keys=Object.keys(HIR_FILES),done=0;
 var soft=/swiftshader|llvmpipe|software/i.test(G.renderer||'');var an=soft?1:Math.min(4,(G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||1);
 function fin(){if(++done<keys.length)return;HIREAL.ready=1;hiRealBuildMats();dlog('Hi-Gfx-Texturen geladen')}
 keys.forEach(function(k){
  loader.load(hiRealTexUrl(HIR_FILES[k]),function(t){
   t.colorSpace=TH.NoColorSpace;t.wrapS=t.wrapT=TH.RepeatWrapping;t.anisotropy=an;
   t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;
   if(k==='sky'){t.wrapT=TH.ClampToEdgeWrapping;t.anisotropy=1;t.generateMipmaps=false;t.minFilter=TH.LinearFilter}
   if(k==='impA'||k==='impB'){t.wrapS=t.wrapT=TH.ClampToEdgeWrapping;t.anisotropy=1}
   HIREAL.tex[k]=t;fin();
  },undefined,function(){var d=new TH.DataTexture(new Uint8Array([110,120,100,255]),1,1);d.needsUpdate=true;HIREAL.tex[k]=d;fin()});
 });
 hiRealLoadGltf();
}

var HIR_PREC='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n';
/* Gemeinsames Licht: linear arbeiten, ACES-Kurve (Narkowicz), Distanzdunst im Anzeigeraum */
var HIR_LIGHT='uniform vec3 uSunC;uniform vec3 uAmb;uniform vec3 uHaze;uniform vec3 uHazeR;'
 +'vec3 lin(vec3 c){return c*c;}'
 +'vec3 aces(vec3 c){return sqrt(clamp((c*(2.51*c+0.03))/(c*(2.43*c+0.59)+0.14),0.0,1.0));}'
 +'vec3 haze(vec3 c,float d){float f=clamp((d-uHazeR.x)/(uHazeR.y-uHazeR.x),0.0,1.0);f=f*(1.6-0.6*f);return mix(c,uHaze,f*uHazeR.z);}'
 +'vec3 lit(vec3 alb,float l){return alb*(uAmb+uSunC*l);}';
function hiRealUni(extra){
 var L=[['uM',m4()],['uVP',m4()],['uCam',[0,0,0]],['uSunC',[1,1,1]],['uAmb',[.4,.4,.4]],['uHaze',[.8,.85,.9]],['uHazeR',[20,1400,.9]]];
 return t3Uni(L.concat(extra||[]));
}

function hiRealBuildMats(){
 var T=HIREAL.tex,M={};
 var VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM,uVP;uniform vec3 uCam;varying vec3 vW;varying vec4 vC;varying vec3 vR;'
  +'void main(){vec4 w=uM*vec4(aP,1.0);vR=w.xyz;vW=w.xyz+uCam;vC=aC;gl_Position=uVP*w;}';
 var FS=HIR_PREC+HIR_LIGHT+'varying vec3 vW;varying vec4 vC;varying vec3 vR;uniform vec3 uSun;uniform float uAlp;uniform float uSkyK;'
  +'uniform sampler2D uAsp,uAspN,uGrass,uGrassN,uRock,uSand,uHill,uCliff,uWaterN,uSky;'
  +'float lum(vec3 c){return dot(c,vec3(0.3,0.59,0.11));}'
  +'void main(){float m=vC.a,d=length(vR);vec3 c;vec2 p=vW.xz;'
  +'if(m>0.17&&m<0.27){' /* Wiese: vC.rgb = Licht, Felsanteil, Wald/Makro */
  +' float l=vC.r,rk=vC.g,ma=vC.b;'
  +' vec3 h=texture2D(uHill,p*0.012).rgb;float farK=smoothstep(12.0,70.0,d);vec3 alb;'
  +' if(d<70.0){vec3 g1=texture2D(uGrass,p*0.36).rgb;vec3 n=texture2D(uGrassN,mat2(0.8,0.6,-0.6,0.8)*p*0.11).rgb*2.0-1.0;'
  +'  l*=1.0+(n.x*uSun.x+n.y*uSun.z)*0.8*(1.0-farK);alb=mix(g1*(0.68+lum(h)*1.0),h,farK);}'
  +' else alb=h;'
  +' alb*=mix(vec3(1.1,1.05,0.94),vec3(0.62,0.74,0.62),ma);'
  +' if(rk>0.15){float r2=smoothstep(0.25,0.7,rk+(lum(h)-0.3)*0.8);'
  +'  vec3 rr=d<70.0?texture2D(uRock,vec2(p.x+p.y,vW.y)*0.16).rgb:texture2D(uCliff,vec2(p.x*0.7+p.y*0.7,vW.y*0.9+p.x*0.3)*0.018).rgb;'
  +'  alb=mix(alb,rr,r2*0.92);}'
  +' c=lit(lin(alb*0.98),l*0.82);}'
  +'else if(m>0.08&&m<0.17){'
  +' vec2 uv=p*0.32;float g=texture2D(uAsp,uv).g;vec3 n=texture2D(uAspN,uv).rgb*2.0-1.0;'
  +' vec3 alb=vec3(0.31,0.315,0.33)*(0.5+1.0*g);'
  +' float x=abs(vC.r),edge=smoothstep(3.36,3.38,x)*(1.0-smoothstep(3.5,3.52,x));'
  +' float mid=(1.0-smoothstep(0.07,0.09,x))*vC.g;'
  +' alb=mix(alb,vec3(0.86,0.86,0.84)*(0.9+0.2*g),max(edge,mid));'
  +' alb=mix(alb,vec3(0.42,0.40,0.37)*(0.6+0.8*g),smoothstep(3.72,3.78,x));'
  +' float l=0.9+(n.x*uSun.x+n.y*uSun.z)*0.5;float sp=1.0-vR.y/d;sp*=sp;'
  +' c=lit(lin(alb),l)+sp*sp*(n.z-0.8)*0.12;}'
  +'else if(m<0.08){' /* Wasser mit Himmelsspiegelung */
  +' vec3 n1=texture2D(uWaterN,p*0.05).xyz*2.0-1.0,n2=texture2D(uWaterN,p.yx*0.13+vec2(0.37,0.71)).xyz*2.0-1.0;'
  +' vec2 w=(n1.xy+n2.xy*0.7)*(1.0-smoothstep(60.0,600.0,d)*0.85);'
  +' vec3 N=normalize(vec3(w.x*0.35,1.0,w.y*0.35)),V=-vR/d;'
  +' float fr=1.0-max(dot(N,V),0.0);fr*=fr;fr=0.05+0.75*fr*fr;'
  +' vec3 R=reflect(-V,N);vec3 sk=texture2D(uSky,vec2(atan(R.z,R.x)/6.2832,clamp(R.y*0.9+0.04,0.0,1.0))).rgb;'
  +' c=mix(aces(lit(vec3(0.01,0.07,0.12),0.8)),sk*uSkyK,clamp(fr*1.1,0.0,0.85));'
  +' float sd=max(dot(R,uSun),0.0);c+=vec3(1.0,0.95,0.85)*smoothstep(0.985,1.0,sd)*0.8;'
  +' gl_FragColor=vec4(haze(c,d),1.0);return;}'
  +'else if(m<0.35){'
  +' vec2 f=fract(p*1.5);float jt=smoothstep(0.0,0.06,min(min(f.x,f.y),min(1.0-f.x,1.0-f.y)));'
  +' float g=texture2D(uRock,p*0.5).g;'
  +' c=lit(lin(vec3(0.6,0.59,0.56)*(0.5+g*0.5)*mix(1.0,mix(0.75,1.0,jt),1.0-smoothstep(8.0,40.0,d))),vC.r);}'
  +'else if(m<0.42){c=lit(lin(texture2D(uSand,p*0.25).rgb),vC.r*0.9);}'
  +'else if(m<0.51){c=lit(lin(texture2D(uRock,vec2(p.x+p.y,vW.y+p.y*0.5)*0.35).rgb),vC.r*0.9);}'
  +'else c=lit(lin(vC.rgb),m>0.71?0.7:1.0);'
  +'gl_FragColor=vec4(haze(aces(c),d),1.0);}';
 M.main=t3Mat(VS,FS,hiRealUni([['uSun',HIREAL.sun],['uAlp',0],['uSkyK',1],['uAsp',T.asp],['uAspN',T.aspN],['uGrass',T.grass],['uGrassN',T.grassN],
  ['uRock',T.rock],['uSand',T.sand],['uHill',T.hill],['uCliff',T.cliff],['uWaterN',T.waterN],['uSky',T.sky]]));

 /* Häuser */
 var HV='attribute vec3 aP;attribute vec4 aC;attribute vec2 aU;uniform mat4 uM,uVP;varying vec4 vC;varying vec2 vU;varying float vD;'
  +'void main(){vec4 w=uM*vec4(aP,1.0);vD=length(w.xyz);vC=aC;vU=aU;gl_Position=uVP*w;}';
 var HF=HIR_PREC+HIR_LIGHT+'varying vec4 vC;varying vec2 vU;varying float vD;uniform sampler2D uPlas,uRoof,uWood;'
  +'float lum(vec3 c){return dot(c,vec3(0.3,0.59,0.11));}'
  +'void main(){float m=vC.a;vec3 a=vC.rgb;float k=1.0;'
  +'if(m<0.2)k=0.1+lum(texture2D(uPlas,vU*2.0).rgb)*1.35;'
  +'else if(m<0.4)k=0.25+lum(texture2D(uRoof,vU).rgb)*2.1;'
  +'else if(m<0.6)k=0.6+lum(texture2D(uWood,vU).rgb)*1.6;'
  +'vec3 c=lin(a*k)*(uAmb+uSunC*0.55);'
  +'if(m>0.8)c+=uAmb*0.25;'
  +'gl_FragColor=vec4(haze(aces(c),vD),1.0);}';
 M.house=t3Mat(HV,HF,hiRealUni([['uPlas',T.plas],['uRoof',T.roof],['uWood',T.wood]]));

 /* Impostor-Instanzen: zum Betrachter gedreht, Fuss bei iA.y */
 var IV='attribute vec2 aP;attribute vec4 iA,iB,iC;uniform mat4 uM,uVP;uniform float uLod;varying vec2 vU;varying vec3 vI;varying float vD;'
  +'void main(){vec3 b=(uM*vec4(iA.xyz,1.0)).xyz;float d=length(b);float lim=iC.z*uLod;'
  +'float s=1.0-smoothstep(lim*0.82,lim,d);vec2 to=normalize(b.xz+vec2(1e-4));vec2 rt=vec2(-to.y,to.x);'
  +'vec3 w=b+vec3(rt.x*aP.x*iA.w*s,aP.y*iC.x*s,rt.y*aP.x*iA.w*s);'
  +'vU=iB.xy+vec2(aP.x*0.5+0.5,1.0-aP.y)*iB.zw;vU.y=1.0-vU.y;vI=vec3(iC.y,iC.w,aP.y);vD=d;gl_Position=uVP*vec4(w,1.0);}';
 var IF=HIR_PREC+HIR_LIGHT+'varying vec2 vU;varying vec3 vI;varying float vD;uniform sampler2D uA,uB;'
  +'void main(){vec4 t;if(vI.y<0.5)t=texture2D(uA,vU);else t=texture2D(uB,vU);'
  +'if(t.a<0.36-0.12*smoothstep(40.0,250.0,vD))discard;'
  +'vec3 a=t.rgb;a=a*vec3(0.92,1.04,0.86);'
  +'vec3 c=lin(a*vI.x)*(uAmb*1.05+uSunC*0.75);'
  +'gl_FragColor=vec4(haze(aces(c),vD),1.0);}';
 M.imp=t3Mat(IV,IF,hiRealUni([['uLod',1],['uA',T.impA],['uB',T.impB]]));

 /* Weiche Schatten nur in der Nähe */
 var SV='attribute vec3 aP;attribute vec3 aQ;uniform mat4 uM,uVP;varying vec3 vQ;varying float vD;void main(){vec4 w=uM*vec4(aP,1.0);vQ=aQ;vD=length(w.xyz);gl_Position=uVP*w;}';
 var SF='precision mediump float;varying vec3 vQ;varying float vD;uniform float uK;void main(){float r=length(vQ.xy);if(r>1.0)discard;'
  +'float a=(1.0-smoothstep(0.15,1.0,r))*vQ.z*uK*(1.0-smoothstep(35.0,70.0,vD));gl_FragColor=vec4(0.02,0.04,0.03,a);}';
 M.shadow=t3Mat(SV,SF,t3Uni([['uM',m4()],['uVP',m4()],['uK',1]]),{blend:1});

 /* HDRI-Himmel */
 var KV='attribute vec2 aS;uniform mat4 uInv;varying vec3 vD;void main(){vec4 p=uInv*vec4(aS,1.0,1.0);vD=p.xyz/p.w;gl_Position=vec4(aS,0.9999,1.0);}';
 var KF='precision mediump float;varying vec3 vD;uniform sampler2D uSky;uniform vec3 uTop,uHor,uTint;uniform float uMix,uRot;'
  +'void main(){vec3 d=normalize(vD);float el=asin(clamp(d.y,0.0,1.0))/1.5708;'
  +'vec2 uv=vec2(atan(d.z,d.x)/6.2832+uRot,max(el,0.004));vec3 h=texture2D(uSky,uv).rgb*uTint;h=mix(vec3(dot(h,vec3(0.33))),h,1.15)*0.97;'
  +'vec3 g=mix(uHor,uTop,pow(clamp(el*1.6,0.0,1.0),0.7));'
  +'vec3 c=mix(g,h,uMix);c=mix(uHor,c,smoothstep(-0.01,0.07,d.y));gl_FragColor=vec4(c,1.0);}';
 M.sky=t3Mat(KV,KF,t3Uni([['uInv',m4()],['uSky',T.sky],['uTop',[0,0,0]],['uHor',[0,0,0]],['uTint',[1,1,1]],['uMix',1],['uRot',0]]),{noDepth:1});

 /* Fernhügel mit Fels- und Waldtextur */
 var RV=RING_VS.replace('void main(){','varying vec3 vW;void main(){vW=aP;');
 var RF=HIR_PREC+HIR_LIGHT+'varying vec3 vC;varying vec3 vW;varying float vD;varying float vEl;varying float vCrest;varying float vLayer;'
  +'uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uDark;uniform float uAlp;uniform sampler2D uHill,uCliff;'
  +'float lum(vec3 c){return dot(c,vec3(0.3,0.59,0.11));}'
  +'void main(){float base=lum(vC);vec2 p=vW.xz;vec2 q=vec2(p.x*0.83+p.y*0.56,vW.y*1.1+p.y*0.35);'
  +'vec3 h=texture2D(uHill,q*0.0021).rgb;vec3 h2=texture2D(uHill,p*0.0071+vec2(vW.y*0.004)).rgb;'
  +'vec3 cl=texture2D(uCliff,q*0.0017).rgb;'
  +'float snow=smoothstep(0.70,0.86,base);'
  +'float rock=clamp((vC.r-vC.g)*3.0+0.2+uAlp*smoothstep(-0.02,0.18,vEl)*0.75+smoothstep(0.2,0.3,base)*0.2,0.0,1.0);'
  +'vec3 tex=mix(h*1.1*(0.45+lum(h2)*1.8),cl*(0.5+lum(h2)*1.5),rock);'
  +'float shade=clamp(base/0.36,0.3,1.6);'
  +'vec3 a=mix(tex*shade,vC,snow);'
  +'vec3 c=aces(lit(lin(a),0.62));'
  +'float f=clamp((vD-300.0)/2900.0,0.0,1.0);'
  +'c=mix(c,uHaze,0.10+f*0.42*(uFogMax>0.6?1.8:1.0));'
  +'float edge=smoothstep(0.04,0.36,vCrest)*smoothstep(0.95,0.26,vCrest);c*=1.0-edge*0.4;'
  +'gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);}';
 var ru=[];['uFog','uFogR','uFogMax','uA','uDark','uHzC','uFarK','uAlps','uSideK','uEdgeK','uCrestK'].forEach(function(k){ru.push([k,0])});
 ru.push(['uEye',[0,0]],['uFwd',[0,1]],['uAlp',0],['uHill',T.hill],['uCliff',T.cliff]);
 M.ring=t3Mat(RV,RF,hiRealUni(ru),{blend:1});M.ring.depthWrite=false;
 HIREAL.mats=M;HIREAL.frame=-1;
}

/* Bis die Texturen da sind: einfache Flächenfarben statt leerer Szene */
function hiRealFallback(){
 if(HIREAL.fb)return HIREAL.fb;
 var VS='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM,uVP;varying vec4 vC;varying float vD;void main(){vec4 w=uM*vec4(aP,1.0);vD=length(w.xyz);vC=aC;gl_Position=uVP*w;}';
 var FS='precision mediump float;varying vec4 vC;varying float vD;uniform vec3 uFog;uniform vec2 uFogR;uniform float uDark;'
  +'void main(){float m=vC.a;vec3 c=vC.rgb;'
  +'if(m<0.08)c=vec3(.16,.38,.5);else if(m<0.17)c=vec3(.33);else if(m<0.27)c=mix(vec3(.25,.36,.14),vec3(.45,.45,.42),vC.g)*vC.r;'
  +'else if(m<0.35)c=vec3(.55);else if(m<0.42)c=vec3(.7,.62,.47);else if(m<0.51)c=vec3(.45);'
  +'float f=clamp((vD-uFogR.x)/(uFogR.y-uFogR.x),0.0,1.0);gl_FragColor=vec4(mix(c*uDark,uFog,f),1.0);}';
 HIREAL.fb=t3Mat(VS,FS,t3Uni([['uM',m4()],['uVP',m4()],['uFog',[0,0,0]],['uFogR',[0,1]],['uDark',1]]));
 return HIREAL.fb;
}

/* Minimal-GLB-Parser für die Häuser: Teile, Normalen, UV und exakte Bounding-Box */
function hiRealParseGlb(ab){
 var dv=new DataView(ab);if(dv.getUint32(0,true)!==0x46546C67)throw new Error('kein GLB');
 var json=null,bin=null,off=12;
 while(off+8<=ab.byteLength){var cl=dv.getUint32(off,true),ct=dv.getUint32(off+4,true);off+=8;
  if(ct===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,off,cl)));else if(ct===0x004E4942)bin=ab.slice(off,off+cl);off+=cl}
 function acc(i){var a=json.accessors[i],bv=json.bufferViews[a.bufferView],o=(bv.byteOffset||0)+(a.byteOffset||0),n=a.count*({VEC3:3,VEC2:2,VEC4:4}[a.type]||1);
  var C=a.componentType===5126?Float32Array:a.componentType===5125?Uint32Array:Uint16Array;return new C(bin.slice(o,o+n*C.BYTES_PER_ELEMENT))}
 var parts=[],min=[1e9,1e9,1e9],max=[-1e9,-1e9,-1e9];
 json.meshes.forEach(function(me){me.primitives.forEach(function(pr){
  var m=json.materials[pr.material],P=acc(pr.attributes.POSITION),N=acc(pr.attributes.NORMAL),U=pr.attributes.TEXCOORD_0!=null?acc(pr.attributes.TEXCOORD_0):new Float32Array(P.length/3*2),I=acc(pr.indices);
  for(var i=0;i<P.length;i+=3)for(var k=0;k<3;k++){min[k]=Math.min(min[k],P[i+k]);max[k]=Math.max(max[k],P[i+k])}
  parts.push({name:m.name,col:(m.pbrMetallicRoughness.baseColorFactor||[1,1,1]).slice(0,3),P:P,N:N,U:U,I:I})})});
 return {parts:parts,min:min,max:max};
}
function hiRealLoadGltf(){
 if(HIREAL.gltfLoad||!window.THREE)return;HIREAL.gltfLoad=1;
 var files=[['house','house_a'],['house','house_b'],['house','house_c'],['house','house_d'],['house','house_e'],['house','house_f'],['chalet','chalet_a'],['chalet','chalet_b'],['chalet','chalet_c']];
 var order=[],left=files.length;
 files.forEach(function(f,n){fetch('./assets/models/'+f[1]+'.glb').then(function(r){if(!r.ok)throw new Error(f[1]+' '+r.status);return r.arrayBuffer()})
  .then(function(ab){order[n]=hiRealParseGlb(ab)}).catch(function(e){console.warn('GLTF',e)}).then(function(){
   if(--left)return;
   files.forEach(function(f,k){if(order[k]){order[k].kind=f[0];HIREAL.houses[f[0]].push(order[k])}});
   HIREAL.gltfOk=HIREAL.houses.house.length&&HIREAL.houses.chalet.length?1:0;HIREAL.houseIM=HIREAL.houses.house[0]||null})});
}

/* Strecken-Deko: lockere Häusergruppen, keine Zäune, Autos oder Leitpfosten */
function hiRealDecorate(r){
 if(!r||!r.sp||r._hiReal136)return;r._hiReal136=1;
 var N=r.n,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),alp=bg==='alps';
 for(var i=0;i<N;i++){
  var arr=(r.sp[i]||[]).filter(function(s){var t=s.t;
   if(t==='fence'||t==='rail'||t==='pole'||t==='guard'||t==='snowpole'||t==='wall'||t==='car'||t==='house'||t==='chalet'||t==='lamp')return false;
   return t!=='dune'&&t!=='grassy'&&t!=='bush'&&t!=='tree'&&t!=='pine'&&t!=='rock'&&t!=='rockred'});
  var vil=hiGfxVillage(r,i),clump=hiRealClump(r,i),side=water?-1:(hash(Math.floor(i/7)*3.3)<.5?-1:1);
  arr=arr.filter(function(s){if(s.t==='boat')return hash(i*9.3)<.22;if(s.t==='cow')return hash(i*7.1)<.2;return true});
  if(vil&&clump>.55){
   if(i%7===1)arr.push({t:alp?'chalet':'house',x:side*(12.2+hash(i*4.1)*1.6),hi:1});
   if(!water&&i%11===6)arr.push({t:alp?'chalet':'house',x:-side*(12.4+hash(i*6.2)*1.6),hi:1});
   if(i%14===4)arr.push({t:'lamp',x:(water?-1:side)*4.75});
  }else if(!water&&!alp&&i%14===4)arr.push({t:'lamp',x:4.75});
  if(water&&i%14===4&&!(vil&&clump>.55))arr.push({t:'lamp',x:-4.75});
  if(i%12===2)arr.push({t:alp?'pine':'tree',x:side*(14+hash(i*3.1)*10),sc:.8+hash(i*2)*.4});
  /* Leitplanke nur auf Alpstrassen ausserhalb der Dörfer, durchgehend in kurzen Abschnitten */
  if(alp&&!vil&&Math.abs(r.gr[i]||0)>.06&&n2a(i*.02,91.3)>.6)arr.push({t:'guard',x:5.0});
  r.sp[i]=arr;
 }
}
function hiRealClump(r,i){return n2a(i*.03+5,r.n*.013)}
function hiRealVillage(r,i){return hiGfxVillage(r,i)&&hiRealClump(r,i)>.55}
['see','coast','alp'].forEach(function(id){hiRealDecorate(ROUTES[id])});

function hiRealTerr(r,o,i){
 var bg=r.theme.bg,a=Math.abs(o),water=(bg==='sea'||bg==='lake');
 if(water&&o>0){if(a<=6.6)return 0;if(a>=15)return -1.4;var t=(a-6.6)/8.4;return -1.4*t*t*(3-2*t)}
 var h=terrHgt1651(r,o,i);
 if(a<12)return h;
 var k=clamp((a-12)/14,0,1);k=k*k*(3-2*k);
 if(a<26)return h*(.35+.65*k);
 var ii=((i%r.n)+r.n)%r.n,R0=rright(r,ii),x=r.mx[ii]+R0[0]*o,z=-r.my[ii]+R0[2]*o;
 var amp=({alps:30,lake:14,sea:7}[bg]||12)*clamp((a-26)/70,0,1);
 var n=fbm2(x*.012+3.1,z*.012),rg=1-Math.abs(n*2-1);rg*=rg;
 var lim=r._tl1651?(o<0?r._tl1651.L[ii]:r._tl1651.R[ii]):400,lk=clamp((lim-40)/200,0,1);
 return h+(rg-.25)*amp*lk+(fbm2(x*.045,z*.045)-.5)*amp*.25*lk;
}

/* Eine Querreihe des Geländegitters (Weltkoordinaten), zwischengespeichert pro Strecke */
function hiRealRow(r,i){
 var C=r._hiRows||(r._hiRows=[]);if(C[i])return C[i];
 var n=HIR_XS.length,P=new Float64Array(n*3),cx=r.mx[i],cy=r.el[i],cz=-r.my[i],R0=rright(r,i),TL=terrLim1651(r);
 for(var k=0;k<n;k++){var o=HIR_XS[k];o=o<0?Math.max(o,-TL.L[i]):Math.min(o,TL.R[i]);
  P[k*3]=cx+R0[0]*o;P[k*3+1]=cy+hiRealTerr(r,o,i);P[k*3+2]=cz+R0[2]*o}
 return C[i]=P;
}
/* Höhe exakt auf dem gezeichneten Dreieck (gleiche Aufteilung wie beim Bauen) */
function hiRealSample(A,B,k,u,v){
 var o=k*3,q=o+3,p0=[A[o],A[o+1],A[o+2]],p1=[A[q],A[q+1],A[q+2]],p2=[B[q],B[q+1],B[q+2]],p3=[B[o],B[o+1],B[o+2]];
 var x=(p0[0]+(p1[0]-p0[0])*u)*(1-v)+(p3[0]+(p2[0]-p3[0])*u)*v,z=(p0[2]+(p1[2]-p0[2])*u)*(1-v)+(p3[2]+(p2[2]-p3[2])*u)*v;
 var y=ptInTriXZ(x,z,p0,p1,p2)?baryY(x,z,p0,p1,p2):baryY(x,z,p0,p2,p3);
 return [x,y,z];
}

var _spr3_real=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(isHiGfx(r)){var t=so.t;if(t==='fence'||t==='rail'||t==='guard'||t==='car')return}
 return _spr3_real(A,r,i,so,O,water,hgt);
};
var _buildChunk_real=buildChunk;
buildChunk=function(r,c){
 if(!hiRealOn(r))return _buildChunk_real(r,c);
 hiRealLoadTex();
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),alp=bg==='alps',loop=isLoop(r),N=r.n;
 var XS=HIR_XS,nx=XS.length,mid=nx/2-1,S=HIREAL.sun,idx=function(i){return loop?((i%N)+N)%N:clamp(i,0,N-1)};
 var rows=[],shades=[],segs=[];
 for(var s=-1;s<=i1-i0+1;s++)rows.push(hiRealRow(r,idx(i0+s)));
 for(s=0;s<=i1-i0;s++){var Rp=rows[s],Rc=rows[s+1],Rn=rows[s+2],L=new Float32Array(nx*3);
  for(var k=0;k<nx;k++){var a=k*3,kl=Math.max(0,k-1)*3,kr=Math.min(nx-1,k+1)*3;
   var ax=Rc[kr]-Rc[kl],ay=Rc[kr+1]-Rc[kl+1],az=Rc[kr+2]-Rc[kl+2],bx=Rn[a]-Rp[a],by=Rn[a+1]-Rp[a+1],bz=Rn[a+2]-Rp[a+2];
   var nxv=ay*bz-az*by,nyv=az*bx-ax*bz,nzv=ax*by-ay*bx;if(nyv<0){nxv=-nxv;nyv=-nyv;nzv=-nzv}
   var l=Math.hypot(nxv,nyv,nzv)||1;nxv/=l;nyv/=l;nzv/=l;
   var wx=Rc[a],wz=Rc[a+2],nd=Math.max(0,nxv*S[0]+nyv*S[1]+nzv*S[2]),sl=1-nyv,off=Math.abs(XS[k]);
   var mn=fbm2(wx*.02,wz*.02);
   L[a]=.12+nd*1.15;
   L[a+1]=off<14?0:clamp(clamp((sl-.07)/.22,0,1)+(mn-.5)*.6+(alp?.08:-.2),0,1);
   L[a+2]=clamp((fbm2(wx*.009+17,wz*.009)-.35)*1.8+clamp((off-20)/80,0,1)*.45,0,1)}
  shades.push(L)}
 function V(P,L,k,cr,cg,cb,m){var o=k*3;A.push(P[o]-O[0],P[o+1]-O[1],P[o+2]-O[2],cr,cg,cb,m)}
 function P3(P,k){var o=k*3;return [P[o]-O[0],P[o+1]-O[1],P[o+2]-O[2]]}
 for(var i=i0;i<i1;i++){
  var j=i+1;if(j>=N){if(!loop)break;j=0}
  var si=i-i0,RA=rows[si+1],RB=rows[si+2],LA=shades[si],LB=shades[si+1],vil=hiRealVillage(r,i),dash=Math.floor(i/2)%2;
  /* Fahrbahn */
  var road=function(){var k0=mid,k1=mid+1;
   V(RA,LA,k0,-4.1,dash,1,HIR_ROAD);V(RA,LA,k1,4.1,dash,1,HIR_ROAD);V(RB,LB,k1,4.1,dash,1,HIR_ROAD);
   V(RA,LA,k0,-4.1,dash,1,HIR_ROAD);V(RB,LB,k1,4.1,dash,1,HIR_ROAD);V(RB,LB,k0,-4.1,dash,1,HIR_ROAD)};
  road();
  var emit=function(k){
   var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m);
   var p0=P3(RA,k),p1=P3(RA,k+1),p2=P3(RB,k+1),p3=P3(RB,k);
   if(Math.abs(p0[0]-p1[0])+Math.abs(p0[2]-p1[2])+Math.abs(p2[0]-p3[0])+Math.abs(p2[2]-p3[2])<.02)return false;
   if(am>=5.2&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   var mat=HIR_GRASS;
   if(am<5.2)mat=vil?HIR_WALK:(bg==='sea'?HIR_SAND:HIR_GRASS);
   else if(water&&m>0)mat=am>=15?HIR_WATER:(bg==='sea'?HIR_SAND:(am>=9?HIR_ROCK:HIR_GRASS));
   var q=function(R1,L1,kk){var o=kk*3;V(R1,L1,kk,mat===HIR_GRASS?L1[o]:Math.min(1.2,L1[o]),L1[o+1],L1[o+2],mat)};
   q(RA,LA,k);q(RA,LA,k+1);q(RB,LB,k+1);q(RA,LA,k);q(RB,LB,k+1);q(RB,LB,k);return true};
  var lo=mid,hi=mid+1;
  for(var k2=mid-1;k2>=0;k2--){if(!emit(k2))break;lo=k2}
  for(k2=mid+1;k2<nx-1;k2++){if(!emit(k2))break;hi=k2+1}
  segs.push({i:i,j:j,A:RA,B:RB,lo:lo,hi:hi,vil:vil});
 }
 var terrN=A.length/7;
 /* Ein Objekt an Streckenpunkt seg, Längsanteil v und Querversatz o auf dem Dreieck platzieren */
 var at=function(sg,o,v){
  var k=-1;for(var t=sg.lo;t<sg.hi;t++)if(o>=XS[t]&&o<=XS[t+1]){k=t;break}
  if(k<0)return null;var a=XS[k],b=XS[k+1];
  if(Math.abs(terrClamp1651(r,sg.i,a)-a)>.01&&Math.abs(a)>Math.abs(o))return null;
  if(Math.abs(terrClamp1651(r,sg.j,b)-b)>.01&&Math.abs(b)>Math.abs(o))return null;
  if(Math.abs(terrClamp1651(r,sg.i,o)-o)>.01||Math.abs(terrClamp1651(r,sg.j,o)-o)>.01)return null;
  if(Math.abs(terrClamp1651(r,sg.i,o<0?a:b)-(o<0?a:b))>.01||Math.abs(terrClamp1651(r,sg.j,o<0?a:b)-(o<0?a:b))>.01)return null;
  return hiRealSample(sg.A,sg.B,k,(o-a)/(b-a),v)};
 var atOff=function(sg,o,d,v){var dd=d/SEG+v,n=Math.floor(dd),f=dd-n,q=segs[sg.n+n];if(!q){var ii=idx(sg.i+n),jj=idx(ii+1);q={i:ii,j:jj,A:hiRealRow(r,ii),B:hiRealRow(r,jj),lo:sg.lo,hi:sg.hi}}return at(q,o,f)};
 segs.forEach(function(sg,n){sg.n=n});
 var props=[],imp=[],shd=[],houses=[];
 var solid=function(t,p,fn){
  var B=[];fn(B,[p[0]-O[0],0,p[2]-O[2]]);var mn=1e9;for(var q=1;q<B.length;q+=7)mn=Math.min(mn,B[q]);
  var foot=p[1]-O[1]-HIR_SINK,dy=foot-mn,s0=A.length/7;
  for(q=0;q<B.length;q+=7){A.push(B[q],B[q+1]+dy,B[q+2],B[q+3],B[q+4],B[q+5],B[q+6]||HIR_SOLID)}
  props.push({t:t,x:p[0]-O[0],z:p[2]-O[2],v0:s0,v1:A.length/7})};
 var sprite=function(kind,p,h,seed,lod,bright){
  var list=HIREAL.imp[kind];if(!list||!p)return;var e=list[Math.floor(seed*list.length)%list.length];
  var ch=h/(e[8]||1),hw=e[6]*ch/e[7],foot=p[1]-O[1]-HIR_SINK;
  imp.push(p[0]-O[0],foot,p[2]-O[2],seed>.5?hw:-hw,e[2],e[3],e[4],e[5],ch,(bright||(kind==='bush'||kind==='bush2'?1.0:kind==='rock'?1.05:1.22))*(.88+hash(seed*91.7+p[0])*.24),lod,e[1]);
  props.push({t:kind,x:p[0]-O[0],z:p[2]-O[2],ii:imp.length/12-1})};
 var shadow=function(sg,o,v,rx,rz,op){
  var q=[];var dx=[-1,1,1,-1],dz=[-1,-1,1,1];
  for(var n=0;n<4;n++){var w=atOff(sg,o+dx[n]*rx,dz[n]*rz,v);if(!w)return;q.push(w)}
  [0,1,2,0,2,3].forEach(function(n){var w=q[n];shd.push(w[0]-O[0],w[1]-O[1]+.06,w[2]-O[2],dx[n],dz[n],op)})};
 var free=function(i,o,md){return !houseOnOtherRoad1651(r,i,o,md)};
 var dens=alp?.9:bg==='sea'?.7:.95;
 /* Häuser zuerst, damit Vegetation nicht darin wächst */
 var occ=[];
 segs.forEach(function(sg){(r.sp[sg.i]||[]).forEach(function(s){
  if(s.t!=='house'&&s.t!=='chalet')return;var o=s.x;if(!free(sg.i,o,11))return;
  var p=at(sg,o,.5);if(!p)return;var cs=[atOff(sg,o-3,-3,.5),atOff(sg,o+3,-3,.5),atOff(sg,o+3,3,.5),atOff(sg,o-3,3,.5)];
  if(cs.some(function(w){return !w}))return;var ys=cs.map(function(w){return w[1]}),mn=Math.min.apply(0,ys),mx=Math.max.apply(0,ys);if(mx-mn>2.2)return;
  var R0=rright(r,sg.i),yaw=Math.atan2(R0[0],R0[2]);
  occ.push([sg.i,o]);var foot=p[1]-O[1]-HIR_SINK;
  var hp={t:s.t,x:p[0]-O[0],z:p[2]-O[2],h0:-1,h1:-1};houses.push({t:s.t,x:p[0]-O[0],y:foot,z:p[2]-O[2],yaw:yaw,seed:hash(sg.i*3.7),drop:Math.max(.3,p[1]-mn+.3),rec:hp});props.push(hp);
  shadow(sg,o,.5,4.6,4.6,.35)})});
 var nearHouse=function(i,o,rad){for(var n=0;n<occ.length;n++){var h=occ[n];if(Math.abs(h[0]-i)*SEG<rad&&Math.abs(h[1]-o)<rad)return true}return false};
 segs.forEach(function(sg){var i=sg.i,R0=rright(r,i),yaw=Math.atan2(R0[0],R0[2]);
  (r.sp[i]||[]).forEach(function(s){var t=s.t,o=s.x,p;
   if(t==='start'){[-5,5].forEach(function(so){var w=at(sg,so,0);if(w)solid('start',w,function(B,c){boxY(B,[c[0],2.6,c[2]],.15,2.6,.15,0,[.85,.85,.85])})});
    var c0=at(sg,0,0);if(c0){var yy=c0[1]-O[1]+5.2,cc=[c0[0]-O[0],yy,c0[2]-O[2]],B0=A.length;boxB(A,cc,[R0[0]*5.2,0,R0[2]*5.2],[0,.45,0],[R0[2]*.1,0,-R0[0]*.1],[.75,.2,.18],HIR_SOLID);for(var z=B0;z<A.length;z+=7)A[z+6]=HIR_SOLID}return}
   if(t==='lamp'){p=at(sg,o,.3);if(!p||!free(i,o,4.3))return;solid('lamp',p,function(B,c){lampHi136(B,c,o>0?-1:1,R0)});return}
   if(t==='sign'){o=(water?-1:(o<0?-1:1))*5.6;p=at(sg,o,.5);if(!p)return;solid('sign',p,function(B,c){boxY(B,[c[0],1.2,c[2]],.05,1.2,.05,0,[.35,.36,.38]);boxY(B,[c[0],2.1,c[2]],.65,.38,.03,yaw,[.14,.28,.58])});return}
   if(t==='km'){p=at(sg,-4.6,.5);if(!p)return;solid('km',p,function(B,c){boxY(B,[c[0],.45,c[2]],.09,.45,.06,yaw,[.85,.85,.82])});return}
   if(t==='guard'){if(free(i,5.0,4.5)&&hiRealGuardRun(r,i))guardHi136(r,A,sg,at,O,props);return}
   if(t==='boat'){if(!water)return;var bo=Math.max(24,Math.abs(o)+12);p=at(sg,bo,.5);if(!p)return;solid('boat',p,function(B,c){boatHi136(B,c,hash(i*1.3)*6.28)});return}
   if(t==='lighthouse'){o=-24;p=at(sg,o,.5)||at(sg,-16,.5);if(!p||nearHouse(i,o,8))return;
    solid('lighthouse',p,function(B,c){boxY(B,[c[0],6,c[2]],1.2,6,1.2,yaw,[.88,.88,.85]);boxY(B,[c[0],8,c[2]],1.25,1,1.25,yaw,[.7,.15,.12]);boxY(B,[c[0],12.8,c[2]],1,0.8,1,yaw,[.2,.24,.28])});return}
   if(t==='cow'){var co=o,cw=Math.abs(co)<9?(co<0?-9:9):co;p=at(sg,cw,.5);if(!p||nearHouse(i,cw,6)||!free(i,cw,6))return;solid('cow',p,function(B,c){cowHi136(B,c,hash(i*2.2)*6.28)});return}
   if(t==='tree'||t==='pine'){if(nearHouse(i,o,7)||!free(i,o,7))return;p=at(sg,o,.4);if(p){sprite(t,p,(alp?11:8)*(s.sc||1),hash(i*5.1),420);shadow(sg,o,.4,3,3,.5)}}
  });
  var f1=fbm2(i*.03,11.7);
  for(var side=-1;side<=1;side+=2){if(water&&side>0)continue;
   var h=function(n){return hash(i*1.618+n*13.37+side*7.1)};
   var forest=clamp((fbm2(i*.022+side*31,5.3)-.3)*2.2,0,1);
   /* Bäume */
   var nt=2;
   for(var n=0;n<nt;n++){if(h(n)>dens*(.42+forest*.45))continue;
    var o2=side*((sg.vil?9:alp?11:9)+h(n+10)*[14,40][n]+h(n+20)*6);if(nearHouse(i,o2,7)||!free(i,o2,7))continue;
    var v=h(n+30),p2=at(sg,o2,v);if(!p2)continue;
    var kind=alp?(h(n+40)<.92?'pine':'tree'):(bg==='lake'&&h(n+40)<.2?'pine':'tree');
    var hh=kind==='pine'?8+h(n+50)*8:6+h(n+50)*5;sprite(kind,p2,hh,h(n+60),hh>10?480:380);shadow(sg,o2,v,hh*.3,hh*.3,.5)}
   /* Waldrand weiter draussen */
   if(i%2===0&&h(70)<dens*(.3+forest)){var o3=side*(55+h(71)*90);if(free(i,o3,8)){var p3=at(sg,o3,h(72));if(p3)sprite(alp||h(73)<.35?'pine':'tree',p3,10+h(74)*8,h(75),560)}}
   if(i%3===1&&h(76)<dens*.8){var o4=side*(140+h(77)*150);var p4=at(sg,o4,h(78));if(p4)sprite(bg==='sea'?'tree':'pine',p4,12+h(79)*6,h(80),620)}
   /* Büsche und Gras am Rand */
   if(h(100)<.55+f1*.35){var ob=side*(6+h(101)*6);if(!nearHouse(i,ob,5.5)){var vb=h(102),pb=at(sg,ob,vb);if(pb){sprite(alp&&h(103)<.4?'bush2':'bush',pb,alp?1.4+h(104)*1.4:1+h(104)*1.1,h(105),130);shadow(sg,ob,vb,1,1,.3)}}}
   if(!(sg.vil&&h(110)<.3))for(n=0;n<3;n++){if(h(120+n)>.75)continue;var og=side*(5.7+h(130+n)*(n?5:1.5));if(nearHouse(i,og,4.5))continue;
    var pg=at(sg,og,h(140+n));if(pg)sprite(n?'grass2':'grass',pg,n?.45+h(150+n)*.35:.4+h(150+n)*.3,h(160+n),55,.95)}
   if(h(170)<(alp?.16:.06)){var orr=side*(8+h(171)*25),vr=h(172);if(!nearHouse(i,orr,6)&&free(i,orr,6)){var pr=at(sg,orr,vr);if(pr){sprite('rock',pr,.5+h(173)*1.1,h(174),160);shadow(sg,orr,vr,.9,.9,.4)}}}
  }
 });
 var buf=mkBuf(A);
 buf.hi={r:r,terrN:terrN,props:props,houses:houses,imp:imp.length?hiRealImpGeo(imp):null,shd:shd.length?t3Geo(shd,6,[['aP',3],['aQ',3]]):null,hgeo:null};
 HIREAL.lodTot+=imp.length/12;
 return {o:O,buf:buf,used:performance.now()};
};

function hiRealGuardRun(r,i){var n=0;for(var k=i-8;k<=i+8;k++){var a=r.sp[((k%r.n)+r.n)%r.n]||[];for(var q=0;q<a.length;q++)if(a[q].t==='guard')n++}return n>=10}
function lampHi136(B,c,dir,R0){
 var pole=[.26,.27,.29],x=R0[0]*dir,z=R0[2]*dir,P=function(d,y){return [c[0]+x*d,y,c[2]+z*d]},a=Math.atan2(x,z);
 boxY(B,P(0,2.6),0.06,2.6,.06,0,pole,HIR_METAL);boxY(B,P(0,.3),.1,.3,.1,0,pole,HIR_METAL);
 boxY(B,P(.55,5.15),.04,.04,.6,a,pole,HIR_METAL);boxY(B,P(1.1,5.08),.12,.05,.24,a,[.3,.31,.33],HIR_METAL);
}
function hiRealRoadDist(r,x,z){
 var H=roadHash1651b(r),gx=Math.floor(x/H.cs),gz=Math.floor(z/H.cs),best=1e9;
 for(var a=-1;a<=1;a++)for(var b=-1;b<=1;b++){var L=H.map[(gx+a)+','+(gz+b)];if(!L)continue;
  for(var q=0;q<L.length;q++){var i=L[q],j=(i+1)%r.n;best=Math.min(best,distPtSeg(x,z,r.mx[i],-r.my[i],r.mx[j],-r.my[j]).d)}}
 return best}
function guardHi136(r,A,sg,at,O,props){
 /* Leitplanke entlang des Strassenrands: jeder Pfosten steht auf dem Gelände, das Band verbindet die Pfosten */
 var o=5.0,pts=[],p;
 for(var n=0;n<=2;n++){p=at(sg,o,n/2);if(!p||hiRealRoadDist(r,p[0],p[2])<4.6)return;pts.push([p[0]-O[0],p[1]-O[1],p[2]-O[2]])}
 for(n=0;n<2;n++){var b=pts[n],foot=b[1]-HIR_SINK,s0=A.length/7;boxY(A,[b[0],foot+.45,b[2]],.05,.45,.05,0,[.32,.33,.35],HIR_METAL);props.push({t:'guard',x:b[0],z:b[2],v0:s0,v1:A.length/7})}
 for(n=0;n<2;n++){var u=pts[n],w=pts[n+1];qd(A,[u[0],u[1]+.52,u[2]],[w[0],w[1]+.52,w[2]],[w[0],w[1]+.8,w[2]],[u[0],u[1]+.8,u[2]],[.38,.40,.42],HIR_METAL)}
}
function boatHi136(B,c,a){
 var cs=Math.cos(a),sn=Math.sin(a),P=function(x,y,z){return [c[0]+cs*x+sn*z,y,c[2]-sn*x+cs*z]},wh=[.9,.9,.88],bl=[.18,.26,.38];
 var top=[P(0,.9,2.6),P(.8,.8,1.2),P(.9,.75,-1),P(.6,.75,-2),P(-.6,.75,-2),P(-.9,.75,-1),P(-.8,.8,1.2)];
 var bot=top.map(function(t,i){var l=[[0,2.0],[.5,1.0],[.55,-.9],[.35,-1.7],[-.35,-1.7],[-.55,-.9],[-.5,1.0]][i];return P(l[0],0,l[1])});
 for(var i=0;i<7;i++){var j=(i+1)%7;qd(B,bot[i],bot[j],top[j],top[i],i%2?wh:sh(wh,.9));tri(B,P(0,.78,0),top[i],top[j],[.62,.5,.36]);tri(B,bot[i],bot[j],P(0,0,0),bl)}
 boxY(B,P(0,3.6,.2),.05,2.9,.05,0,[.7,.7,.7]);
 tri(B,P(0,1.3,.15),P(0,6.3,.15),P(0,1.3,-1.8),[.93,.92,.88]);tri(B,P(0,1.2,.3),P(0,5.4,.3),P(0,1.1,2.4),[.88,.87,.84]);
}
function cowHi136(B,c,a){
 var cs=Math.cos(a),sn=Math.sin(a),P=function(x,y,z){return [c[0]+cs*x+sn*z,y,c[2]-sn*x+cs*z]},br=[.45,.29,.17],wh=[.86,.83,.76];
 [[-.25,-.6],[.25,-.6],[-.25,.6],[.25,.6]].forEach(function(l){boxY(B,P(l[0],.4,l[1]),.07,.4,.07,a,sh(br,.8))});
 boxY(B,P(0,1,0),.33,.36,.85,a,br);boxY(B,P(0,1.0,-.2),.34,.2,.3,a,wh);
 boxY(B,P(0,1.05,1.05),.16,.18,.25,a,br);
}

var HIR_QUAD=null;
function hiRealImpGeo(arr){
 var TH=window.THREE;
 if(!HIR_QUAD)HIR_QUAD=new TH.BufferAttribute(new Float32Array([-1,0,1,0,1,1,-1,0,1,1,-1,1]),2);
 var g=new TH.InstancedBufferGeometry();g.setAttribute('aP',HIR_QUAD);g.setAttribute('position',HIR_QUAD);
 var ib=new TH.InstancedInterleavedBuffer(new Float32Array(arr),12,1);
 g.setAttribute('iA',new TH.InterleavedBufferAttribute(ib,4,0));g.setAttribute('iB',new TH.InterleavedBufferAttribute(ib,4,4));g.setAttribute('iC',new TH.InterleavedBufferAttribute(ib,4,8));
 g.instanceCount=arr.length/12;g.boundingSphere=new TH.Sphere();return g;
}

function hiRealHouseGeo(list){
 var S=HIREAL.sun,out=[];
 list.forEach(function(h){
  var mods=HIREAL.houses[h.t],m=mods[Math.floor(h.seed*mods.length)%mods.length],cs=Math.cos(h.yaw),sn=Math.sin(h.yaw),chal=h.t==='chalet';
  h.rec.h0=out.length/9;var cx=(m.min[0]+m.max[0])/2,cz=(m.min[2]+m.max[2])/2,tintV=.9+h.seed*.15;
  m.parts.forEach(function(pt){
   var code,col;
   if(pt.name==='wall'){code=chal?.5:.1;col=chal?[.33,.21,.13]:[Math.min(.8,pt.col[0]*.72),Math.min(.8,pt.col[1]*.72),Math.min(.8,pt.col[2]*.72)]}
   else if(pt.name==='roof'){code=.3;col=chal?[.30,.26,.24]:(h.seed<.5?[.46,.20,.14]:[.33,.30,.29])}
   else if(pt.name==='wood'){code=.5;col=chal?[.24,.15,.09]:[.30,.18,.11]}
   else if(pt.name==='glass'){code=.9;col=[.16,.22,.28]}
   else {code=.7;col=[.74,.72,.68]}
   for(var q=0;q<pt.I.length;q++){var vi=pt.I[q],p=vi*3,x=pt.P[p]-cx,y=pt.P[p+1]-m.min[1],z=pt.P[p+2]-cz;
    var nx=pt.N[p]*cs+pt.N[p+2]*sn,nz=-pt.N[p]*sn+pt.N[p+2]*cs,nd=Math.max(0,nx*S[0]+pt.N[p+1]*S[1]+nz*S[2]);
    var l=(.62+.6*nd)*(y<.6?.85:1)*tintV;
    out.push(h.x+cs*x+sn*z,h.y+y,h.z-sn*x+cs*z,col[0]*l,col[1]*l,col[2]*l,code,pt.U[vi*2],pt.U[vi*2+1])}
  });
  h.rec.h1=out.length/9;
  /* Fundament unter dem Haus schliesst Lücken am Hang */
  var ex=(m.max[0]-m.min[0])/2-.5,ez=(m.max[2]-m.min[2])/2-.5,C=[[-ex,-ez],[ex,-ez],[ex,ez],[-ex,ez]];
  for(var k=0;k<4;k++){var a=C[k],b=C[(k+1)%4],W=function(c2,y){return [h.x+cs*c2[0]+sn*c2[1],h.y+y,h.z-sn*c2[0]+cs*c2[1]]};
   var v0=W(a,-h.drop),v1=W(b,-h.drop),v2=W(b,.05),v3=W(a,.05);[v0,v1,v2,v0,v2,v3].forEach(function(v){out.push(v[0],v[1],v[2],.32,.31,.29,.1,v[0]+v[2],v[1])})}
 });
 return out.length?t3Geo(out,9,[['aP',3],['aC',4],['aU',2]]):null;
}

var _t3Free_real=t3Free;
t3Free=function(o){
 if(o&&o.hi){var H=o.hi;if(H.imp){H.imp.deleteAttribute('aP');H.imp.deleteAttribute('position');H.imp.dispose()}if(H.shd)H.shd.dispose();if(H.hgeo)H.hgeo.dispose();HIREAL.lodTot-=H.imp?H.imp.instanceCount:0;o.hi=null}
 return _t3Free_real(o);
};

/* Licht- und Dunstwerte einmal pro Bild setzen */
function hiRealFrame(r,fog,FR,dark){
 var M=HIREAL.mats;if(!M)return;var key=G.last;if(HIREAL.frame===key)return;HIREAL.frame=key;
 var tod=ENV.tod||'tag',wx=ENV.wx||'klar';
 var sun={tag:[1.45,1.33,1.15],morgen:[1.45,1.15,.9],abend:[1.35,.85,.6],nacht:[.10,.13,.22]}[tod]||[1.55,1.42,1.22];
 var amb={tag:[.42,.48,.58],morgen:[.40,.40,.46],abend:[.30,.28,.36],nacht:[.05,.07,.12]}[tod]||[.42,.48,.58];
 var wk={klar:1,wolkig:.65,regen:.4,nebel:.5}[wx]||1;
 sun=sun.map(function(v){return v*wk});amb=amb.map(function(v){return v*(wx==='klar'?1:.85)});
 var day=tod==='tag'&&(wx==='klar'||wx==='wolkig');
 var hz=day?cmix(fog,[.73,.78,.85],.55):fog.slice();
 var hr={klar:[30,1500,.82],wolkig:[25,1200,.86],regen:[10,480,.95],nebel:[2,85,1]}[wx]||[30,1500,.82];
 HIREAL.haze=hz;
 ['main','house','imp','ring'].forEach(function(k){var u=M[k].uniforms;u.uVP.value=T3.U.uVP;u.uCam.value=T3.U.uCam;u.uSunC.value=sun;u.uAmb.value=amb;u.uHaze.value=hz;u.uHazeR.value=hr});
 var alp=r.theme.bg==='alps'?1:0;M.main.uniforms.uAlp.value=alp;M.ring.uniforms.uAlp.value=alp;
 M.main.uniforms.uSkyK.value=Math.min(1,dark*(tod==='nacht'?.8:1));
 M.shadow.uniforms.uVP.value=T3.U.uVP;M.shadow.uniforms.uK.value=(tod==='nacht'?.3:1)*(wx==='klar'?1:.6);
 M.imp.uniforms.uLod.value=S.q3d===2?1:[1,.85,.7,.6][G.lvl||0];
}

var _drawBuf_real=drawBuf;
drawBuf=function(o,M,tint){
 /* Nur eigene Geländestücke; Fahrer (G.rider, G.bike152) und Tore behalten den Original-Shader */
 if(!o||!o.hi)return _drawBuf_real(o,M,tint);
 var H=o.hi,Mt=HIREAL.mats;
 if(!Mt){var f=t3U();f.uM=M;t3Push(o.geo,hiRealFallback(),f);return}
 hiRealFrame(H.r,T3.U.uFog,T3.U.uFogR,T3.U.uDark);
 var u={uM:M};t3Push(o.geo,Mt.main,u);
 var d=Math.hypot(M[12],M[14]);
 if(H.imp&&d<700&&(ENV.wx!=='nebel'||d<130))t3Push(H.imp,Mt.imp,u);
 if(H.houses.length&&d<520&&HIREAL.gltfOk){if(!H.hgeo)H.hgeo=hiRealHouseGeo(H.houses);if(H.hgeo)t3Push(H.hgeo,Mt.house,u)}
 if(H.shd&&d<110&&!(S.q3d===0&&G.lvl>=2))t3Push(H.shd,Mt.shadow,u);
};

var _sky10_real=sky10Draw;
sky10Draw=function(W,H,hy,s0,s1,fog,now){
 var r=typeof R!=='undefined'&&R&&R.route;
 if(!r||!hiRealOn(r)||!HIREAL.mats||!sky10Init())return _sky10_real.apply(this,arguments);
 var TH=window.THREE,inv=HIREAL.inv||(HIREAL.inv=new Float32Array(16)),mx=HIREAL.mx||(HIREAL.mx=new TH.Matrix4());
 mx.fromArray(T3.U.uVP).invert().toArray(inv);
 var tod=ENV.tod||'tag',wx=ENV.wx||'klar';
 var mixK=tod==='tag'?(wx==='klar'?1:wx==='wolkig'?.55:.15):tod==='morgen'||tod==='abend'?(wx==='klar'?.45:.15):0;
 var tint=tod==='morgen'?[1.08,.95,.85]:tod==='abend'?[1.1,.78,.62]:[1,1,1];
 var hor=tod==='tag'&&(wx==='klar'||wx==='wolkig')?cmix(fog,[.73,.78,.85],.55):s1;
 var S=HIREAL.sun,rot=.5-Math.atan2(S[2],S[0])/6.2832;
 t3Push(G.skyGeo,HIREAL.mats.sky,{uInv:inv,uTop:s0,uHor:hor,uTint:tint,uMix:mixK,uRot:rot});
 return true;
};

var _ring_real=drawRing1626;
drawRing1626=function(o,M){
 var n0=T3.n;_ring_real(o,M);
 var r=typeof R!=='undefined'&&R&&R.route;
 if(r&&hiRealOn(r)&&HIREAL.mats&&T3.n>n0){hiRealFrame(r,T3.U.uFog,T3.U.uFogR,T3.U.uDark);var m=T3.pool[T3.n-1];m.material=HIREAL.mats.ring}
};

/* Alte Kegel-Instanzen und Zäune entfallen auf Hi-Gfx-Strecken; Fahrerschatten bleiben */
var _buildInst11_real=buildInst11;
buildInst11=function(r){
 if(!hiRealOn(r))return _buildInst11_real(r);
 var o=inst11Init();if(!o)return;var nC=Math.ceil(r.n/CH),BK=[];
 for(var c=0;c<nC;c++)BK.push({pine:[],tree:[],bush:[],grass:[],rock:[],fence:[],sh:[]});
 o.bk=BK;o.nC=nC;o.loop=isLoop(r);o.vis={};o.rid=r.id;o.visKey=null;
 Object.keys(o.mesh).forEach(function(k){o.mesh[k].cnt=0});o.sh.cnt=0;o.shN=0;
};
var _drawInst11_real=drawInst11;
drawInst11=function(){
 HIREAL.lodVis=0;var r=R.route;
 if(hiRealOn(r)&&G.cam){var ks=Object.keys(G.chunks);for(var n=0;n<ks.length;n++){var ch=G.chunks[ks[n]],H=ch.buf&&ch.buf.hi;if(H&&H.imp&&Math.hypot(ch.o[0]-G.cam[0],ch.o[2]-G.cam[2])<700)HIREAL.lodVis+=H.imp.instanceCount}}
 return _drawInst11_real.apply(this,arguments);
};

var _t3Reset_real=t3Reset;
t3Reset=function(){_t3Reset_real();HIREAL.frame=-1;HIREAL.lodTot=0};

/* Vor dem Entladen WebGL freigeben: nach SW-Update kann sonst die Navigation hängen und die Wiederherstellung erscheint zu spät */
function hiRealReleaseGL(){
 try{
  if(!window.G||!G.R)return;
  var gl=G.R.getContext&&G.R.getContext();
  if(gl&&gl.getExtension){var ext=gl.getExtension('WEBGL_lose_context');if(ext)ext.loseContext()}
  if(G.R.dispose)G.R.dispose();
 }catch(e){}
}
window.addEventListener('beforeunload',hiRealReleaseGL);
window.addEventListener('pagehide',function(ev){if(ev&&ev.persisted)return;hiRealReleaseGL()});

var _render3d_real=render3d;
render3d=function(){
 if(typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route)&&G.ok&&S.q3d!==1)hiRealLoadTex();
 return _render3d_real.apply(this,arguments);
};
