/* ========== v0.16.120: Hi-Gfx Realismus (see/coast/alp) ==========
   Wiederverwendbare Basis (für spätere Strecken nutzbar):
   - HIREAL / MAT_* Materialcodes
   - hiRealLoadTex()      CC0-Texturen assets/tex/
   - hiRealBuildMats()    RawShader (Asphalt/Wasser/Gras/Dach…)
   - hiRealInitStd()      DirectionalLight + Soft-ShadowMap + Schattenstreifen
   - hiRealParseGlb()     Classic-Script-GLB-Parser (kein ESM)
   - hiRealLoadGltf()     CC0-GLB aus assets/models/ → InstancedMesh
   - hiRealUpdateStd()    Instanz-Placement nahe Kamera
   Aktiv nur wenn isHiGfx(route). Andere Strecken: HIGFX_IDS erweitern. */
var HIREAL={ready:0,load:0,tex:{},mats:null,leaf:null,std:null,sunL:null,ambL:null,ground:null,waterM:null,
 houseIM:null,chaletIM:null,treeIM:null,pineIM:null,bushIM:null,grassIM:null,carIM:null,rockIM:null,blobIM:null,
 houseIMs:[],chaletIMs:[],treeIMs:[],pineIMs:[],bushIMs:[],grassIMs:[],carIMs:[],rockIMs:[],
 gltfOk:0,gltfLoad:0,riderPass:0,vp:null,Pm:null,V:null,_dummy:null};

/* Material-Codes in aC.a (>0.95 = Fahrer-Tint) */
var MAT_AUTO=0,MAT_WATER=.05,MAT_ROAD=.12,MAT_GRASS=.22,MAT_WALK=.32,MAT_SAND=.35,MAT_ROOF=.42,MAT_WALL=.52,MAT_WOOD=.62,MAT_METAL=.72,MAT_LEAF=.82;

function hiRealTexUrl(name){return './assets/tex/'+name}

function hiRealLoadTex(){
 if(HIREAL.load||HIREAL.ready||!window.THREE||!G||!G.ok)return;
 HIREAL.load=1;
 var TH=window.THREE,loader=new TH.TextureLoader(),need=0,done=0;
 function one(key,file,wrap){
  need++;
  loader.load(hiRealTexUrl(file),function(t){
   t.colorSpace=TH.SRGBColorSpace;
   t.wrapS=t.wrapT=TH.RepeatWrapping;
   t.anisotropy=Math.min(8,(G.R&&G.R.capabilities&&G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||4);
   t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;
   if(wrap)t.repeat.set(wrap,wrap);
   HIREAL.tex[key]=t;done++;
   if(done>=need){hiRealRockFallback();HIREAL.ready=1;hiRealBuildMats();hiRealInitStd();dlog('Hi-Gfx-Texturen geladen')}
  },undefined,function(){done++;if(done>=need){hiRealRockFallback();HIREAL.ready=1;hiRealBuildMats();hiRealInitStd();dlog('Hi-Gfx-Texturen teilweise fehlgeschlagen')}});
 }
 one('asp','asphalt_diff_512.jpg',12);
 one('aspN','asphalt_nor_512.jpg',12);
 one('aspR','asphalt_rough_512.jpg',12);
 one('grass','hi_grass_diff_512.jpg',1);
 one('grassN','hi_grass_nor_512.jpg',1);
 one('roof','roof_diff_512.jpg',5);
 one('plas','plaster_diff_512.jpg',4);
 one('wood','wood_diff_512.jpg',4);
 one('waterN','water_nor_512.jpg',4);
 one('rock','hi_rock_diff_512.jpg',1);
 HIREAL.leaf=hiRealLeafAtlas();
}
function hiRealRockFallback(){
 if(HIREAL.tex.rock||!window.THREE)return;
 var c=document.createElement('canvas');c.width=256;c.height=256;var g=c.getContext('2d');
 var img=g.createImageData(256,256);
 for(var y=0;y<256;y++)for(var x=0;x<256;x++){
  var n=Math.sin(x*0.17+y*0.11)*0.5+Math.sin(x*0.41-y*0.29)*0.25+Math.sin((x+y)*0.07)*0.25;
  var v=118+n*38+(x*13+y*7)%17;
  var i=(y*256+x)*4;img.data[i]=v*1.02;img.data[i+1]=v*0.96;img.data[i+2]=v*0.86;img.data[i+3]=255;
 }
 g.putImageData(img,0,0);
 var t=new window.THREE.CanvasTexture(c);
 t.colorSpace=window.THREE.SRGBColorSpace;t.wrapS=t.wrapT=window.THREE.RepeatWrapping;t.needsUpdate=true;
 HIREAL.tex.rock=t;
}

function hiRealLeafAtlas(){
 var c=document.createElement('canvas');c.width=256;c.height=256;var g=c.getContext('2d');
 g.clearRect(0,0,256,256);
 for(var i=0;i<90;i++){
  var x=16+Math.random()*224,y=16+Math.random()*224,rx=6+Math.random()*16,ry=4+Math.random()*12;
  g.fillStyle='rgba('+(28+Math.random()*55|0)+','+(70+Math.random()*110|0)+','+(18+Math.random()*40|0)+','+(.5+Math.random()*.5)+')';
  g.beginPath();g.ellipse(x,y,rx,ry,Math.random()*3.1,0,6.3);g.fill();
 }
 var TH=window.THREE,t=new TH.CanvasTexture(c);
 t.colorSpace=TH.SRGBColorSpace;t.wrapS=t.wrapT=TH.RepeatWrapping;t.needsUpdate=true;
 return t;
}

function hiRealBuildMats(){
 if(!window.THREE||!G||!G.ok)return;
 var TH=window.THREE,tex=HIREAL.tex,dummy=tex.asp||new TH.Texture();
 var VS_R='in vec3 aP;in vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uTint;uniform vec3 uCam;uniform vec3 uSun;'
 +'out vec3 vW;out vec3 vC;out float vD;out float vMat;'
 +'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz+uCam;gl_Position=uVP*w;'
 +'vC=mix(aC.rgb,uTint*min(1.25,aC.r*1.12),step(0.95,aC.a)*aC.a);vMat=aC.a;vD=length(w.xyz);}';
 var FS_R='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
 +'in vec3 vW;in vec3 vC;in float vD;in float vMat;out vec4 fragColor;'
 +'uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uA;uniform float uDark;uniform float uTex;uniform float uTime;'
 +'uniform vec3 uSun;uniform sampler2D uAsp;uniform sampler2D uAspN;uniform sampler2D uAspR;'
 +'uniform sampler2D uGrass;uniform sampler2D uGrassN;uniform sampler2D uRoof;uniform sampler2D uPlas;uniform sampler2D uWood;uniform sampler2D uLeaf;uniform sampler2D uWaterN;uniform sampler2D uRock;'
 +'float h15(vec2 p){return fract(sin(dot(mod(p,256.0),vec2(127.1,311.7)))*43758.5453);}'
 +'float n15(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h15(i),h15(i+vec2(1.0,0.0)),f.x),mix(h15(i+vec2(0.0,1.0)),h15(i+vec2(1.0,1.0)),f.x),f.y);}'
 +'void main(){'
 +' vec3 c=vC;float mat=vMat;float lum=dot(c,vec3(0.3,0.59,0.11));float gr=c.g-max(c.r,c.b);'
 +' float vert=0.0;float rough=.7;float metal=0.0;'
 /* Wasser zuerst – nie als Asphalt klassifizieren */
 +' if(mat>0.03&&mat<0.07){'
 +'  vec2 wuv=vW.xz*0.11+vec2(uTime*0.06,-uTime*0.04);'
 +'  vec3 wn=texture(uWaterN,wuv).rgb*2.0-1.0;'
 +'  vec3 wn2=texture(uWaterN,wuv*2.1+vec2(-uTime*0.03,uTime*0.035)).rgb*2.0-1.0;'
 +'  wn=normalize(wn*2.6+wn2*1.8);'
 +'  vec3 N=normalize(vec3(wn.x*1.7,1.0,wn.z*1.7));vec3 L=normalize(uSun);vec3 V=normalize(-vW);'
 +'  float ndl=max(0.0,dot(N,L));float fres=pow(1.0-max(0.0,dot(N,V)),2.1);'
 +'  vec3 deep=vec3(0.02,0.22,0.40);vec3 shallow=vec3(0.16,0.52,0.66);'
 +'  float depth=clamp(0.18+ndl*0.55+fres*0.22,0.0,1.0);'
 +'  c=mix(deep,shallow,depth);'
 +'  c=mix(c,vec3(0.70,0.84,0.90),fres*0.5);'
 +'  float spec=pow(max(0.0,dot(normalize(L+V),N)),36.0);'
 +'  c+=vec3(1.0,0.98,0.9)*spec*1.7;'
 +'  c+=vec3(0.05,0.12,0.16)*abs(wn.x+wn.z);'
 +'  float f=clamp((vD-uFogR.x)/(max(40.0,uFogR.y-uFogR.x)),0.0,1.0);f=f*f*(3.0-2.0*f)*max(uFogMax,0.4);'
 +'  c=mix(c,vec3(0.62,0.78,0.92),f);'
 +'  c=pow(max(c,0.0),vec3(0.90));'
 +'  fragColor=vec4(clamp(c,0.0,1.0),uA);return;}'
 +' if(mat>0.95){mat=-1.0;}'
 +' else if(mat<0.03){if(gr>0.045)mat=0.22;else if(lum<0.46&&c.b>=c.r*0.92&&c.b>0.35)mat=0.05;'
 +'  else if(lum<0.55&&abs(c.r-c.g)<0.08&&c.b>=c.r*0.9)mat=0.12;'
 +'  else if(lum>0.62&&abs(c.r-c.g)<0.1&&abs(c.g-c.b)<0.12)mat=0.32;'
 +'  else if(c.r>0.55&&c.g>0.45&&c.b<0.45&&c.r>c.b)mat=0.35;'
 +'  else if(c.r>c.g*1.15&&c.r>0.35&&c.g<0.55)mat=0.42;else if(c.r>0.4&&c.g>0.3&&c.b<0.35&&c.r>c.b*1.3)mat=0.62;else if(lum>0.35)mat=0.52;}'
 +' if(mat>0.38&&mat<0.92)vert=1.0;'
 +' vec2 uv=mix(vW.xz,vec2(vW.x*0.65+vW.z*0.65,vW.y),vert)*0.18;'
 +' vec3 L=normalize(uSun);'
 +' vec3 dx=dFdx(vW);vec3 dy=dFdy(vW);vec3 Ng=normalize(cross(dx,dy));'
 +' if(Ng.y<0.0)Ng=-Ng;if(dot(Ng,Ng)<0.01)Ng=vec3(0.0,1.0,0.0);'
 +' vec3 N=mix(Ng,normalize(vec3(L.x,0.55,L.z)),vert);'
 /* Asphalt – hellgrau, feine Körnung; helle Vertexfarbe = Fahrbahnmarkierung */
 +' if(mat>0.08&&mat<0.18){vec3 td=texture(uAsp,uv*0.4).rgb;vec3 tn=texture(uAspN,uv*0.4).rgb*2.0-1.0;'
 +'  rough=texture(uAspR,uv*0.4).r;N=normalize(N+vec3(tn.x,tn.y,tn.z)*0.18);'
 +'  vec3 mid=vec3(0.62,0.63,0.65);c=mix(mid,td*1.15,0.38)*1.18;'
 +'  c*=0.97+0.035*n15(uv*22.0);rough=mix(0.82,rough,0.3);'
 +'  float mark=smoothstep(0.78,0.92,lum)*step(0.85,max(vC.r,max(vC.g,vC.b)));'
 +'  c=mix(c,vec3(0.96,0.96,0.97),mark);}'
 /* Gras – sichtbare Halme, Hänge mit Wald und Fels */
 +' else if(mat>0.18&&mat<0.28){vec3 g1=texture(uGrass,vW.xz*0.72).rgb;vec3 g2=texture(uGrass,vW.xz*0.21+vec2(0.37,0.19)).rgb;'
 +'  vec3 td=mix(g1,g2,0.34);vec3 tn=texture(uGrassN,vW.xz*0.72).rgb*2.0-1.0;'
 +'  N=normalize(N+vec3(tn.x,0.15,tn.z)*1.45);'
 +'  float blade=dot(td,vec3(0.3,0.59,0.11));c=td*vec3(0.72,1.16,0.55)*1.22;'
 +'  c=mix(c,c*vec3(0.48,0.74,0.34),smoothstep(0.14,0.42,blade)*0.42);'
 +'  c*=0.78+0.38*n15(vW.xz*3.1);'
 +'  c*=0.88+0.22*n15(vW.xz*11.0);'
 +'  float slope=clamp(1.0-Ng.y,0.0,1.0);'
 +'  float farHill=smoothstep(42.0,140.0,vD);'
 +'  float woods=smoothstep(0.34,0.7,n15(vW.xz*0.018)+slope*0.55+farHill*0.42);'
 +'  vec3 forest=mix(vec3(0.06,0.15,0.045),vec3(0.13,0.28,0.07),n15(vW.xz*0.09));'
 +'  c=mix(c,forest,woods*(0.28+farHill*0.5));'
 +'  vec3 rW=pow(abs(Ng),vec3(2.4));rW/=max(0.001,rW.x+rW.y+rW.z);'
 +'  vec3 rock=texture(uRock,vW.zy*0.07).rgb*rW.x+texture(uRock,vW.xz*0.07).rgb*rW.y+texture(uRock,vW.xy*0.07).rgb*rW.z;'
 +'  rock=rock*vec3(1.06,1.0,0.92);'
 +'  float rockAmt=smoothstep(0.28,0.58,slope)+farHill*smoothstep(0.22,0.48,slope)*0.55;'
 +'  c=mix(c,rock,clamp(rockAmt,0.0,0.9));'
 +'  float rk=smoothstep(0.58,0.84,n15(vW.xz*0.025)+n15(vW.xz*0.08)*0.4);'
 +'  c=mix(c,rock,rk*smoothstep(0.32,0.62,slope)*0.7);rough=0.94;}'
 /* Gehweg */
 +' else if(mat>0.28&&mat<0.34){float tile=step(0.07,fract(uv.x*2.6))*step(0.07,fract(uv.y*2.6));'
 +'  vec3 base=mix(vec3(0.48,0.48,0.46),vec3(0.88,0.87,0.84),tile);c=base*(0.95+n15(uv*10.0)*0.1);rough=0.85;}'
 /* Sand */
 +' else if(mat>0.34&&mat<0.38){c=mix(vec3(0.86,0.78,0.55),vec3(0.78,0.70,0.48),n15(uv*8.0));c*=1.08;rough=0.9;}'
 /* Dach – weiche Ziegeltextur, kein Balkengitter */
 +' else if(mat>0.38&&mat<0.48){vec3 td=texture(uRoof,uv*0.9).rgb;c=mix(vec3(0.55,0.16,0.10),td*vec3(1.1,0.92,0.82),0.55);rough=0.72;}'
 +' else if(mat>0.48&&mat<0.58){vec3 td=texture(uPlas,uv*1.2).rgb;c=td*mix(vec3(1.0),c,0.35)*1.25;rough=0.8;}'
 +' else if(mat>0.58&&mat<0.68){vec3 td=texture(uWood,uv*1.5).rgb;c=td*mix(vec3(1.08),c,0.35);rough=0.65;}'
 +' else if(mat>0.68&&mat<0.78){c=vec3(0.68,0.70,0.74)*(0.7+lum*0.4);metal=0.85;rough=0.25;}'
 +' else if(mat>0.78&&mat<0.92){vec3 lf=texture(uLeaf,uv*2.0+vW.y*0.04).rgb;c=mix(c,lf,0.8)*1.12;rough=0.95;}'
 +' if(vD>70.0&&mat>0.18&&mat<0.28){float slope=clamp(1.0-Ng.y,0.0,1.0);'
 +'  vec3 rk=texture(uRock,vW.xz*0.024).rgb*0.5+texture(uRock,vec2(vW.x+vW.z,vW.y)*0.03).rgb*0.5;'
 +'  float canopy=n15(vW.xz*0.05);'
 +'  c=mix(c,mix(vec3(0.05,0.13,0.04),vec3(0.12,0.25,0.07),canopy),0.62*(1.0-smoothstep(0.28,0.62,slope)));'
 +'  c=mix(c,rk*vec3(1.02,0.98,0.9),smoothstep(0.34,0.68,slope));'
 +'  c=mix(c,vec3(0.93,0.95,0.97),smoothstep(0.82,0.96,lum)*smoothstep(90.0,180.0,vW.y));}'
 +' float ndl=max(0.0,dot(N,L));float hemi=0.24+0.5*max(0.0,N.y);'
 +' float shd=mix(0.28,1.0,smoothstep(0.0,0.38,ndl));'
 +' vec3 V=normalize(-vW);float spec=pow(max(0.0,dot(normalize(L+V),N)),mix(6.0,64.0,1.0-rough))*(metal*0.55+0.05);'
 +' c*=uDark*(0.46*hemi+0.96*ndl)*shd;c+=vec3(spec)*vec3(1.0,0.98,0.92);'
 +' float f=clamp((vD-uFogR.x*0.72)/(max(50.0,uFogR.y-uFogR.x)),0.0,1.0);'
 +' f=f*f*(3.0-2.0*f)*max(uFogMax,0.62);'
 +' vec3 haze=mix(uFog,vec3(0.74,0.82,0.90),0.48);c=mix(c,haze,f);'
 +' c=pow(max(c,0.0),vec3(0.90));'
 +' fragColor=vec4(clamp(c,0.0,1.0),uA);'
 +'}';
 var uni=t3Uni([
  ['uM',m4()],['uVP',m4()],['uTint',[1,1,1]],['uFog',[0,0,0]],['uFogR',[0,1]],['uFogMax',1],
  ['uA',1],['uDark',1],['uCam',[0,0,0]],['uTex',1],['uSun',[0.4,0.85,0.25]],['uTime',0],
  ['uAsp',tex.asp||dummy],['uAspN',tex.aspN||dummy],['uAspR',tex.aspR||dummy],
  ['uGrass',tex.grass||dummy],['uGrassN',tex.grassN||dummy],
  ['uRoof',tex.roof||dummy],['uPlas',tex.plas||dummy],['uWood',tex.wood||dummy],
  ['uLeaf',HIREAL.leaf||dummy],['uWaterN',tex.waterN||dummy],['uRock',tex.rock||dummy]
 ]);
 HIREAL.mats={main:t3Mat(VS_R,FS_R,uni),ghost:t3Mat(VS_R,FS_R,uni,{blend:1})};
 /* WebGL2/GLSL3: dFdx für Hangnormalen; GLSL1 kennt die Ableitungen hier nicht */
 HIREAL.mats.main.glslVersion=TH.GLSL3;HIREAL.mats.ghost.glslVersion=TH.GLSL3;
}

/* MeshStandard + DirectionalLight + Soft-ShadowMap (Handy: 1024) */
function hiRealInitStd(){
 if(HIREAL.std||!window.THREE||!G||!G.ok)return;
 var TH=window.THREE;
 HIREAL.std=new TH.Group();HIREAL.std.name='hiRealStd';
  HIREAL.ambL=new TH.AmbientLight(0xfff4e4,0.48);
 HIREAL.hemiL=new TH.HemisphereLight(0xe7f3ff,0x3d542c,0.68);
 HIREAL.sunL=new TH.DirectionalLight(0xffe6c2,3.15);
 HIREAL.sunL.castShadow=true;
 var sh= (typeof window!=='undefined' && window.innerWidth<820)?1024:2048;
 HIREAL.sunL.shadow.mapSize.set(sh,sh);
 HIREAL.sunL.shadow.camera.near=1;HIREAL.sunL.shadow.camera.far=140;
 HIREAL.sunL.shadow.camera.left=-70;HIREAL.sunL.shadow.camera.right=70;
 HIREAL.sunL.shadow.camera.top=70;HIREAL.sunL.shadow.camera.bottom=-70;
 HIREAL.sunL.shadow.bias=-0.0008;HIREAL.sunL.shadow.normalBias=0.04;
 HIREAL.std.add(HIREAL.ambL);HIREAL.std.add(HIREAL.hemiL);HIREAL.std.add(HIREAL.sunL);HIREAL.std.add(HIREAL.sunL.target);
 var gGeo=new TH.PlaneGeometry(92,190);gGeo.rotateX(-Math.PI/2);
 var gMat=new TH.ShadowMaterial({opacity:0.86});
 HIREAL.ground=new TH.Mesh(gGeo,gMat);HIREAL.ground.receiveShadow=true;HIREAL.ground.renderOrder=2;
 HIREAL.std.add(HIREAL.ground);
 var bGeo=new TH.CircleGeometry(1,16);bGeo.rotateX(-Math.PI/2);
 var bMat=new TH.MeshBasicMaterial({color:0x050608,transparent:true,opacity:0.52,depthWrite:false});
 HIREAL.blobIM=new TH.InstancedMesh(bGeo,bMat,160);
 HIREAL.blobIM.count=0;HIREAL.blobIM.frustumCulled=false;HIREAL.blobIM.renderOrder=1;
 HIREAL.blobIM.instanceMatrix.setUsage(TH.DynamicDrawUsage);
 HIREAL.std.add(HIREAL.blobIM);
 HIREAL.waterM=null;
 HIREAL._dummy=new TH.Object3D();
 hiRealLoadGltf();
}

function hiRealMakeIM(geo,cap,mat,recv){
 var TH=window.THREE;
 if(!geo||!mat)return null;
 var im=new TH.InstancedMesh(geo,mat,cap);
 im.castShadow=true;im.receiveShadow=!!recv;im.count=0;im.frustumCulled=false;
 im.instanceMatrix.setUsage(TH.DynamicDrawUsage);
 return im;
}

function hiRealTexFromGlb(bin,json,texIndex){
 var TH=window.THREE;
 if(texIndex==null||!json.textures||!json.textures[texIndex])return null;
 var texDef=json.textures[texIndex],img=json.images&&json.images[texDef.source];
 if(!img||img.bufferView==null)return null;
 var bv=json.bufferViews[img.bufferView],off=bv.byteOffset||0;
 var bytes=new Uint8Array(bin,off,bv.byteLength);
 var mime=img.mimeType||'image/jpeg';
 var url=URL.createObjectURL(new Blob([bytes],{type:mime}));
 var texture=new TH.Texture();
 var image=new Image();
 texture.flipY=false;
 image.onload=function(){texture.image=image;texture.needsUpdate=true;texture.minFilter=TH.LinearMipmapLinearFilter;texture.magFilter=TH.LinearFilter;texture.generateMipmaps=true;URL.revokeObjectURL(url)};
 image.src=url;
 texture.colorSpace=TH.SRGBColorSpace;
 texture.wrapS=texture.wrapT=TH.RepeatWrapping;
 texture.anisotropy=4;
 return texture;
}

/* Minimal-GLB-Parser (ohne ESM-GLTFLoader – läuft im Classic-Script + CSP)
   Liefert Teile mit UV, eingebetteter Textur und Alpha-Mask für Laub. */
function hiRealParseGlb(ab){
 var TH=window.THREE,dv=new DataView(ab);
 if(dv.getUint32(0,true)!==0x46546C67)throw new Error('kein GLB');
 var json=null,bin=null,off=12;
 while(off+8<=ab.byteLength){
  var cl=dv.getUint32(off,true),ct=dv.getUint32(off+4,true);off+=8;
  if(ct===0x4E4F534A)json=JSON.parse(new TextDecoder().decode(new Uint8Array(ab,off,cl)));
  else if(ct===0x004E4942)bin=ab.slice(off,off+cl);
  off+=cl;
 }
 if(!json||!bin)throw new Error('GLB unvollständig');
 function acc(i){
  var a=json.accessors[i],bv=json.bufferViews[a.bufferView],byteOffset=(bv.byteOffset||0)+(a.byteOffset||0);
  var ncomp=a.type==='VEC3'?3:a.type==='VEC2'?2:a.type==='VEC4'?4:1;
  var n=a.count*ncomp,ctype=a.componentType,elem=ctype===5126?4:ctype===5125?4:ctype===5123?2:1;
  var raw=bin.slice(byteOffset,byteOffset+n*elem);
  if(ctype===5126)return new Float32Array(raw);
  if(ctype===5123)return new Uint16Array(raw);
  if(ctype===5125)return new Uint32Array(raw);
  throw new Error('accessor');
 }
 var texCache={};
 function materialOf(mi){
  var m=(json.materials&&json.materials[mi||0])||{};
  var pbr=m.pbrMetallicRoughness||{};
  var c=pbr.baseColorFactor||[1,1,1,1];
  var rough=pbr.roughnessFactor;if(rough==null)rough=.75;
  var mat=new TH.MeshStandardMaterial({color:new TH.Color(c[0],c[1],c[2]),metalness:pbr.metallicFactor||0,roughness:rough});
  var ti=pbr.baseColorTexture&&pbr.baseColorTexture.index;
  if(ti!=null){
   if(!texCache[ti])texCache[ti]=hiRealTexFromGlb(bin,json,ti);
   if(texCache[ti])mat.map=texCache[ti];
  }
  if(m.alphaMode==='MASK'||m.alphaMode==='BLEND'){
   mat.alphaTest=0.08;
   mat.transparent=false;mat.depthWrite=true;mat.side=TH.DoubleSide;
   mat.emissive=new TH.Color(0x3d5a22);mat.emissiveIntensity=0.42;
   mat.color=new TH.Color(1.35,1.42,1.18);mat.roughness=0.78;
   if(mat.map){mat.map.generateMipmaps=false;mat.map.minFilter=TH.LinearFilter;mat.map.flipY=false}
  }else mat.side=TH.DoubleSide;
  if(!mat.map)mat.vertexColors=false;
  if(mat.map&&m.name&&/rock/i.test(m.name)){mat.color=new TH.Color(1.25,1.18,1.08);mat.roughness=0.92}
  if(m.name==='glass'){
   mat.color=new TH.Color(0.16,0.26,0.36);mat.roughness=0.22;mat.metalness=0.04;
   mat.transparent=false;mat.depthWrite=true;mat.opacity=1;mat.map=null;
  }
  return mat;
 }
 var parts=[];
 function buildNode(ni,parentM){
  var n=json.nodes[ni],local=new TH.Matrix4();
  if(n.matrix)local.fromArray(n.matrix);
  else{
   var t=n.translation||[0,0,0],q=n.rotation||[0,0,0,1],s=n.scale||[1,1,1];
   local.compose(new TH.Vector3(t[0],t[1],t[2]),new TH.Quaternion(q[0],q[1],q[2],q[3]),new TH.Vector3(s[0],s[1],s[2]));
  }
  var world=parentM.clone().multiply(local);
  if(n.mesh!=null){
   var mesh=json.meshes[n.mesh];
   (mesh.primitives||[]).forEach(function(pr){
    var g=new TH.BufferGeometry();
    var pos=acc(pr.attributes.POSITION);
    g.setAttribute('position',new TH.BufferAttribute(pos,3));
    if(pr.attributes.NORMAL!=null)g.setAttribute('normal',new TH.BufferAttribute(acc(pr.attributes.NORMAL),3));
    else g.computeVertexNormals();
    if(pr.attributes.TEXCOORD_0!=null)g.setAttribute('uv',new TH.BufferAttribute(acc(pr.attributes.TEXCOORD_0),2));
    if(pr.attributes.COLOR_0!=null){
     var cv=acc(pr.attributes.COLOR_0),cn=json.accessors[pr.attributes.COLOR_0].type==='VEC4'?4:3;
     if(cn===3)g.setAttribute('color',new TH.BufferAttribute(cv,3));
    }
    if(pr.indices!=null)g.setIndex(new TH.BufferAttribute(acc(pr.indices),1));
    g.applyMatrix4(world);
    if(!g.getAttribute('normal'))g.computeVertexNormals();
    var mat=materialOf(pr.material);
    if(g.getAttribute('color'))mat.vertexColors=true;
    g.computeBoundingSphere();
    parts.push({geo:g,mat:mat});
   });
  }
  (n.children||[]).forEach(function(c){buildNode(c,world)});
 }
 var ident=new TH.Matrix4();
 var scenes=json.scenes||[{nodes:json.nodes?json.nodes.map(function(_,i){return i}):[]}];
 var sn=json.scene!=null?json.scene:0;
 (scenes[sn].nodes||[]).forEach(function(ni){buildNode(ni,ident)});
 return parts;
}

function hiRealLoadGltf(){
 if(HIREAL.gltfLoad||!window.THREE)return;
 HIREAL.gltfLoad=1;
 var packs=[
  {arr:'houseIMs',alias:'houseIM',files:['house_a.glb','house_b.glb','house_c.glb','house_d.glb','house_e.glb','house_f.glb'],cap:18,recv:false},
  {arr:'chaletIMs',alias:'chaletIM',files:['chalet_a.glb','chalet_b.glb','chalet_c.glb'],cap:16,recv:false},
  {arr:'treeIMs',alias:'treeIM',files:['tree_a.glb','tree_b.glb','tree_c.glb','tree_d.glb','tree_e.glb'],cap:28,recv:false},
  {arr:'pineIMs',alias:'pineIM',files:['pine_a.glb','pine_b.glb','pine_c.glb','pine_d.glb','pine_e.glb'],cap:30,recv:false},
  {arr:'bushIMs',alias:'bushIM',files:['bush_a.glb','bush_b.glb','bush_c.glb'],cap:40,recv:false},
  {arr:'grassIMs',alias:'grassIM',files:['grass_a.glb','grass_b.glb'],cap:180,recv:false},
  {arr:'rockIMs',alias:'rockIM',files:['rock_a.glb','rock_b.glb','rock_c.glb'],cap:22,recv:true},
  {arr:'carIMs',alias:'carIM',files:['car_a.glb','car_b.glb','car_c.glb'],cap:8,recv:false}
 ];
 var need=0,done=0;
 packs.forEach(function(p){need+=p.files.length});
 function finish(){
  if(done<need)return;
  HIREAL.gltfOk=!!(HIREAL.houseIMs&&HIREAL.houseIMs.length&&HIREAL.treeIMs&&HIREAL.treeIMs.length);
  if(G){G.chunks={};G.key=''}
  dlog('Hi-Gfx GLTF geladen ('+need+')');
 }
 packs.forEach(function(p){
  HIREAL[p.arr]=HIREAL[p.arr]||[];
  p.files.forEach(function(file){
   fetch('./assets/models/'+file).then(function(r){if(!r.ok)throw new Error(file+' '+r.status);return r.arrayBuffer()}).then(function(ab){
    var parts=hiRealParseGlb(ab),group=[];
    (parts||[]).forEach(function(part){
     var foliage=part.mat&&part.mat.alphaTest>0;
     var im=hiRealMakeIM(part.geo,p.cap,part.mat,foliage?false:p.recv);
     if(!im)return;
     if(foliage){
      im.castShadow=true;
      if(window.THREE&&window.THREE.MeshDepthMaterial){
       im.customDepthMaterial=new window.THREE.MeshDepthMaterial({depthPacking:window.THREE.RGBADepthPacking,map:part.mat.map,alphaTest:part.mat.alphaTest||0.32});
       if(im.customDepthMaterial.map)im.customDepthMaterial.map.flipY=false;
      }
     }
     group.push(im);
    });
    if(group.length){
     /* Autos nicht in die Szene – Material wirkte durchscheinend (Gras durch die Karosserie). */
     if(p.alias==='carIM'){group.forEach(function(im){im.visible=false;im.count=0})}
     else{
      HIREAL[p.arr].push(group);
      if(!HIREAL[p.alias])HIREAL[p.alias]=group[0];
      group.forEach(function(im){if(HIREAL.std)HIREAL.std.add(im)});
     }
    }
    done++;finish();
   }).catch(function(e){console.warn('GLTF',file,e);done++;finish()});
  });
 });
}

function hiRealApplyRenderer(on){
 if(!G||!G.R||!window.THREE)return;
 var TH=window.THREE;
 if(on){
  /* Kein ACES: Zwei-Pass-Flush (Welt dann Fahrer) würde Fahrer sonst geisterhaft waschen */
  TH.ColorManagement.enabled=true;
  G.R.outputColorSpace=TH.SRGBColorSpace;
  G.R.toneMapping=TH.NoToneMapping;
  G.R.toneMappingExposure=1;
  G.R.shadowMap.enabled=true;
  G.R.shadowMap.type=TH.PCFSoftShadowMap;
 }else{
  TH.ColorManagement.enabled=false;
  G.R.outputColorSpace=TH.LinearSRGBColorSpace;
  G.R.toneMapping=TH.NoToneMapping;
  G.R.shadowMap.enabled=false;
 }
}

function hiRealStripFences(r){
 if(!r||!r.sp||r._hiRealFence4)return;r._hiRealFence4=1;r._hiRealFence3=1;r._hiRealFence2=1;r._hiRealFence=1;
 var N=r.n,bg=r.theme&&r.theme.bg,alp=bg==='alps';
 function hasHouseNear(i){for(var k=Math.max(0,i-16);k<Math.min(N,i+16);k++){var a=r.sp[k]||[];for(var q=0;q<a.length;q++)if(a[q].t==='house'||a[q].t==='chalet')return true}return false}
 for(var i=0;i<N;i++){
  r.sp[i]=(r.sp[i]||[]).filter(function(s){
   if(s.t==='fence'||s.t==='rail'||s.t==='pole'||s.t==='guard'||s.t==='snowpole'||s.t==='wall'||s.t==='car')return false;
   return true});
  var arr=r.sp[i],vil=hiGfxVillage(r,i);
  if(alp&&!vil&&!hasHouseNear(i)&&Math.abs(r.gr[i]||0)>.055){
   if(i%5===0)arr.push({t:'guard',x:5.1});
   if(i%5===2)arr.push({t:'guard',x:-5.1});
  }
 }
}
['see','coast','alp'].forEach(function(id){var r=ROUTES[id];if(r){r._hiRealFence=0;r._hiRealFence2=0;r._hiRealFence3=0;r._hiRealFence4=0;hiRealStripFences(r)}});

function hiRealDecorate(r){
 if(!r||!r.sp||r._hiRealDecor2)return;r._hiRealDecor2=1;r._hiRealDecor=1;
 var N=r.n,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),alp=bg==='alps';
 for(var i=0;i<N;i++){
  var arr=r.sp[i]||[],vil=hiGfxVillage(r,i),sideLand=water?-1:(hash(i*2.1)<.55?-1:1);
  if(vil&&i%3===0&&hash(i*11.3)<.92){var hx=sideLand*(13.6+hash(i*4.1)*2.8);if(!(water&&hx>0))arr.push({t:alp?'chalet':'house',x:hx,hi:1})}
  if(vil&&i%4===2&&hash(i*9.7)<.86){var hx2=-sideLand*(14.2+hash(i*6.2)*2.6);if(!(water&&hx2>0))arr.push({t:alp?'chalet':'house',x:hx2,hi:1})}
  if(vil&&i%6===4&&hash(i*15.2)<.72){var hx3=sideLand*(17.2+hash(i*1.4)*3.4);if(!(water&&hx3>0))arr.push({t:alp?'chalet':'house',x:hx3,hi:1})}
  if(hash(i*8.8)<.98)arr.push({t:'bush',x:sideLand*(5.8+hash(i*2.2)*1.8),sc:1.15+hash(i)*.7});
  if(i%2===0)arr.push({t:'bush',x:sideLand*(7.4+hash(i*3.3)*1.6),sc:1.05+hash(i*2)*.55});
  if(hash(i*10.4)<.55)arr.push({t:alp&&hash(i)>.22?'pine':'tree',x:sideLand*(19.4+hash(i*3.1)*4.2),sc:1.05+hash(i*2)*.35});
  if(i%2===0&&hash(i*12.6)<.82)arr.push({t:alp?'pine':'tree',x:sideLand*(22.5+hash(i*5.2)*8),sc:1.15+hash(i*3)*.4});
  if(i%2===1&&hash(i*6.6)<.8)arr.push({t:alp?'pine':'tree',x:-sideLand*(16.5+hash(i*4.4)*12),sc:1.25+hash(i)*.5});
  if(i%3===1&&hash(i*21.4)<.78)arr.push({t:alp?'pine':'tree',x:sideLand*(28+hash(i*8.2)*18),sc:1.35+hash(i*2)*.55});
  if(i%4===0&&hash(i*4.7)<.82)arr.push({t:alp?'pine':'tree',x:-sideLand*(34+hash(i*6.1)*22),sc:1.4+hash(i)*.5});
  if(alp&&i%3===0)arr.push({t:'pine',x:-sideLand*(24+hash(i*9)*20),sc:1.3+hash(i)*.5});
  if(hash(i*14.1)<.93)arr.push({t:'bush',x:sideLand*(5.6+hash(i)*.7),sc:.8+hash(i*2)*.45});
  if(hash(i*18.2)<.84)arr.push({t:'bush',x:-sideLand*(7.0+hash(i)*2.6),sc:.75+hash(i)*.45});
  if(alp&&i%3===1)arr.push({t:'bush',x:sideLand*(22+hash(i*7)*16),sc:1.1+hash(i)*.4});
  r.sp[i]=arr;
 }
}
['see','coast','alp'].forEach(function(id){var r=ROUTES[id];if(r){r._hiRealDecor=0;r._hiRealDecor2=0;hiRealDecorate(r)}});

function lamp16127(A,p,a){
 var pole=[.42,.44,.48],head=[.92,.9,.78],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,2.5,0),.055,2.5,.055,0,pole,MAT_METAL);
 boxY(A,P(0,5.0,.42),.06,.06,.52,a,pole,MAT_METAL);
 boxY(A,P(0,4.78,.82),.26,.2,.26,a,head,MAT_METAL);
 boxY(A,P(0,.08,0),.22,.08,.22,0,sh(pole,.65),MAT_METAL);
}
function guard16120(A,p,a){
 var metal=[.62,.65,.68],post=[.36,.38,.40],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.55,0,1.55].forEach(function(z){boxY(A,P(0,.4,z),.045,.4,.045,0,post,MAT_METAL)});
 boxY(A,P(0,.76,0),.035,.07,1.8,a,metal,MAT_METAL);
 boxY(A,P(0,.5,0),.035,.06,1.8,a,sh(metal,.88),MAT_METAL);
 boxY(A,P(.025,.63,0),.018,.18,1.8,a,sh(metal,1.06),MAT_METAL);
}

/* Haus ohne lange Dachbalken/Ziegelstangen */
function house16120(A,p,a,t,h,h2){
 var cs=Math.cos(a),sn=Math.sin(a),chal=t==='chalet';
 var hx=2.35+h*.5,hz=2.05+h*.35,st=h2>.55?2:1,y1=st*2.45+.14,rh=1.7+h*.3;
 var walls=chal
  ?[[.70,.46,.28],[.62,.40,.24],[.76,.50,.32],[.56,.36,.22],[.68,.44,.30]]
  :[[.97,.94,.88],[.95,.88,.74],[.92,.91,.85],[.98,.82,.64],[.90,.95,.88],[.94,.86,.72],[.88,.84,.78],[.96,.90,.82]];
 var roofs=chal
  ?[[.64,.24,.14],[.56,.20,.12],[.70,.28,.16],[.48,.22,.14]]
  :[[.84,.30,.18],[.78,.26,.16],[.70,.32,.20],[.58,.28,.18],[.88,.34,.20],[.62,.34,.24]];
 var wc=walls[Math.floor(h2*11.3)%walls.length],rc=roofs[Math.floor(h*13.1)%roofs.length];
 var sut=chal?[.40,.24,.14]:[[.16,.50,.28],[.66,.18,.14],[.22,.38,.62],[.56,.34,.16],[.70,.54,.20]][Math.floor(h2*7.7)%5];
 var gls=[.28,.42,.55],frame=[.98,.97,.94],door=chal?[.28,.14,.08]:[.38,.20,.12],plinth=sh(wc,.68);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 var mw=chal?MAT_WOOD:MAT_WALL,mr=MAT_ROOF;
 boxY(A,P(0,.1,0),hx+.14,.1,hz+.14,a,plinth,mw);
 qd(A,P(-hx,0,-hz),P(hx,0,-hz),P(hx,y1,-hz),P(-hx,y1,-hz),sh(wc,.86),mw);
 qd(A,P(hx,0,hz),P(-hx,0,hz),P(-hx,y1,hz),P(hx,y1,hz),wc,mw);
 [-1,1].forEach(function(sg){var c=sh(wc,sg>0?.82:.64);qd(A,P(sg*hx,0,-hz),P(sg*hx,0,hz),P(sg*hx,y1,hz),P(sg*hx,y1,-hz),c,mw);tri(A,P(sg*hx,y1,-hz),P(sg*hx,y1,hz),P(sg*hx,y1+rh,0),c,mw)});
 var ox=hx+.12,oz=hz+.18,ye=y1-rh*(oz-hz)/Math.max(.01,hz);
 qd(A,P(-ox,ye,-oz),P(ox,ye,-oz),P(ox,y1+rh,0),P(-ox,y1+rh,0),sh(rc,.8),mr);
 qd(A,P(ox,ye,oz),P(-ox,ye,oz),P(-ox,y1+rh,0),P(ox,y1+rh,0),sh(rc,1.1),mr);
 /* Keine First-/Traufbalken – die wirkten als lange Stangen */
 function winAt(cx,y0,zf,zs,withShut){
  qd(A,P(cx-.46,y0-.14,zf),P(cx+.46,y0-.14,zf),P(cx+.46,y0+1.05,zf),P(cx-.46,y0+1.05,zf),frame,mw);
  qd(A,P(cx-.38,y0-.02,zf+.015),P(cx+.38,y0-.02,zf+.015),P(cx+.38,y0+.92,zf+.015),P(cx-.38,y0+.92,zf+.015),[.12,.14,.16],MAT_AUTO);
  qd(A,P(cx-.34,y0+.04,zf+.04),P(cx+.34,y0+.04,zf+.04),P(cx+.34,y0+.84,zf+.04),P(cx-.34,y0+.84,zf+.04),gls,MAT_AUTO);
  boxY(A,P(cx,y0+.44,zf+.05),.025,.4,.02,0,frame,mw);
  boxY(A,P(cx,y0+.44,zf+.05),.34,.025,.02,a,frame,mw);
  boxY(A,P(cx,y0-.1,zf+.08),.5,.06,.1,a,sh(frame,.86),mw);
  if(withShut){
   qd(A,P(cx-.68,y0,zs),P(cx-.4,y0,zs),P(cx-.4,y0+.88,zs),P(cx-.68,y0+.88,zs),sut,chal?MAT_WOOD:MAT_WALL);
   qd(A,P(cx+.4,y0,zs),P(cx+.68,y0,zs),P(cx+.68,y0+.88,zs),P(cx+.4,y0+.88,zs),sut,chal?MAT_WOOD:MAT_WALL);
  }
 }
 var nc=hx>2.5?3:2,dw=2*hx/nc;
 [-1,1].forEach(function(sg){var zf=sg*(hz+.04),zs=sg*(hz+.07);
  for(var s2=0;s2<st;s2++)for(var k=0;k<nc;k++){
   var cx=-hx+(k+.5)*dw,doorSlot=(s2===0&&k===(nc>>1));
   if(doorSlot){
    qd(A,P(cx-.46,0,zf),P(cx+.46,0,zf),P(cx+.46,2.05,zf),P(cx-.46,2.05,zf),frame,mw);
    qd(A,P(cx-.4,.04,zf+.02),P(cx+.4,.04,zf+.02),P(cx+.4,1.95,zf+.02),P(cx-.4,1.95,zf+.02),door,MAT_WOOD);
    boxY(A,P(cx+.32,1.05,zf+.05),.05,.05,.04,0,[.86,.74,.38],MAT_METAL);
    qd(A,P(cx-.28,1.3,zf+.04),P(cx+.28,1.3,zf+.04),P(cx+.28,1.75,zf+.04),P(cx-.28,1.75,zf+.04),gls,MAT_AUTO);
    continue}
   winAt(cx,s2*2.4+1.05,zf,zs,true);
  }});
 [-1,1].forEach(function(sg){var xf=sg*(hx+.03),xo=sg*.04;
  for(var s2=0;s2<st;s2++){var y0=s2*2.4+1.15;
   qd(A,P(xf,y0-.14,-.42),P(xf,y0-.14,.42),P(xf,y0+1.0,.42),P(xf,y0+1.0,-.42),frame,mw);
   qd(A,P(xf+xo,y0,-.34),P(xf+xo,y0,.34),P(xf+xo,y0+.82,.34),P(xf+xo,y0+.82,-.34),[.12,.14,.16],MAT_AUTO);
   qd(A,P(xf+xo*1.4,y0+.06,-.28),P(xf+xo*1.4,y0+.06,.28),P(xf+xo*1.4,y0+.72,.28),P(xf+xo*1.4,y0+.72,-.28),gls,MAT_AUTO);
  }});
 boxY(A,P(hx*.4,y1+rh+.45,hz*.12),.24,.48,.24,a,[.52,.46,.40],MAT_WALL);
 boxY(A,P(hx*.4,y1+rh+.7,hz*.12),.28,.07,.28,a,[.42,.38,.34],MAT_WALL);
 if(chal){boxY(A,P(0,y1*.55,hz+.22),hx*.9,.08,.16,a,[.42,.26,.14],MAT_WOOD);
  [-.75,0,.75].forEach(function(x){boxY(A,P(x,y1*.55+.38,hz+.22),.05,.38,.05,0,[.42,.26,.14],MAT_WOOD)})}
 /* Schlagschatten in Sonnenrichtung */
 var sun=SUN10||[.4,.85,.25],ox=sun[0]*2.2,oz=sun[2]*2.2;
 boxY(A,[p[0]+ox,p[1]+.025,p[2]+oz],hx*1.1,.02,hz*1.3,a,[.1,.11,.09],MAT_AUTO);
}

function tree16120(A,p,sc,seed){
 boxY(A,[p[0],p[1]+1.15*sc,p[2]],.16*sc,1.15*sc,.16*sc,0,[.36,.24,.14],MAT_WOOD);
 var cols=[[.20,.46,.16],[.26,.50,.18],[.16,.40,.12],[.30,.44,.15]];
 [[0,2.7,0,1.45,1.85],[.55,2.35,.35,0.9,1.15],[-.5,2.5,-.4,0.95,1.25],[.1,3.45,-.15,1.0,1.2]].forEach(function(b,i){
  octa(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,cols[(i+Math.floor(seed*9))%cols.length]);
 });
 var sun=SUN10||[.4,.85,.25];
 boxY(A,[p[0]+sun[0]*1.5*sc,p[1]+.02,p[2]+sun[2]*1.5*sc],1.0*sc,.02,1.0*sc,0,[.1,.12,.08],MAT_AUTO);
}
function pine16120(A,p,sc,h){
 boxY(A,[p[0],p[1]+.7*sc,p[2]],.13*sc,.7*sc,.13*sc,0,[.30,.20,.12],MAT_WOOD);
 var cols=[[.12,.32,.14],[.14,.36,.16],[.16,.38,.17],[.18,.40,.18]];
 [[1.2,1.15,2.2],[.85,2.2,1.7],[.55,3.1,1.25],[.32,3.8,.9]].forEach(function(L,li){
  octa(A,[p[0],p[1]+L[1]*sc+L[2]*sc*.2,p[2]],L[0]*sc,L[2]*sc*.7,cols[li%cols.length]);
 });
}
function bush16120(A,p,sc,seed){
 var cols=[[.24,.46,.18],[.28,.50,.20],[.20,.40,.15]];
 [[0,0,0,.55,.65],[.28,.08,.1,.38,.48],[-.22,.06,-.12,.34,.42]].forEach(function(b,i){
  octa(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,cols[(i+Math.floor(seed*5))%3]);
 });
}

var _spr3_real=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(!isHiGfx(r))return _spr3_real(A,r,i,so,O,water,hgt);
 var t=so.t;
 if(t==='fence'||t==='rail'||t==='pole'||t==='snowpole'||t==='wall')return;
 if(water&&so.x>6&&t!=='boat'&&t!=='car'&&t!=='lamp'&&t!=='guard'&&t!=='sign')so={t:t,x:-Math.abs(so.x),sc:so.sc,hi:so.hi};
 var x=so.x;
 if(water&&x>6&&(t==='house'||t==='chalet'||t==='car'||t==='lamp'||t==='sign'||t==='guard'))x=-Math.abs(x);
 var C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 /* Autos: kein prozeduraler Fallback (MAT_AUTO-Glas → Wasser-Shader = Geisterauto) und keine GLTF-Autos (Fenster/Body wirkten durchscheinend). */
 if(t==='car')return;
 /* GLTF-Instanzen übernehmen Props; Chunk-Fallback nur bis GLTF da ist */
 if((t==='house'||t==='chalet'||t==='tree'||t==='pine'||t==='bush')&&HIREAL.gltfOk)return;
 if(t==='house'||t==='chalet'){house16120(A,p,a,t,h,hash(i*31+7));return}
 if(t==='guard'){guard16120(A,p,a);return}
 if(t==='lamp'){lamp16127(A,p,a);return}
 if(t==='sign'){sign16119(A,p,a);return}
 if(t==='bush'){bush16120(A,p,so.sc||1,h);return}
 if(t==='tree'){tree16120(A,p,so.sc||1,h);return}
 if(t==='pine'){pine16120(A,p,so.sc||1,h);return}
 return _spr3_real(A,r,i,so,O,water,hgt);
};

var _buildChunk_real=buildChunk;
buildChunk=function(r,c){
 if(!isHiGfx(r)||G.spr===false)return _buildChunk_real(r,c);
 hiRealLoadTex();
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,water=(bg==='sea'||bg==='lake'),far=c3(th.far);
 /* klares Wasserblau – nicht mit dunklem far vermischen */
 var wcol=bg==='sea'?[.18,.55,.78]:[.20,.58,.80];
 var sand=[.86,.78,.56],sand2=[.78,.70,.48];
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 rd[1]=cmix(rd[0],rd[1],.35);rb[1]=cmix(rb[0],rb[1],.6);
 /* helleres Grau als Basis für Asphalt-Mix */
 rd[0]=cmix(rd[0],[.55,.56,.58],.45);rd[1]=cmix(rd[1],[.52,.53,.55],.45);
 var edge=cmix(ln,[1,1,1],.35),walk0=[.82,.81,.78],walk1=[.72,.71,.68];
 function hgt(o,i){return hiRealTerr(r,o,i)}
 /* Gehweg schmaler (~0.55 m) statt überbreit; Hänge dichter abgetastet */
 var XS=[-400,-280,-200,-140,-100,-72,-52,-38,-28,-20,-14,-10,-6.8,-5.2,-4.65,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,4.65,5.2,6.8,10,14,20,28,36,46,60,78,100,128,164,210,280,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function aoOf(o){var a=Math.abs(o);return a<=4.1?1:a<6?.85:a<10?.9:.97}
 function qdm(A,a,b,c,d,col,mat){tri(A,a,b,c,col,mat);tri(A,a,c,d,col,mat)}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.03-.015,vil=hiGfxVillage(r,i);
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,lit=true,dy=0,mat=MAT_AUTO;
   if(am<3.45){col=rd[alt];col=[col[0]+grain,col[1]+grain,col[2]+grain];lit=false;dy=.006;mat=MAT_ROAD}
   else if(am<3.62){col=edge;lit=false;dy=.016;mat=MAT_ROAD}
   else if(am<3.7){col=rd[alt];lit=false;mat=MAT_ROAD}
   else if(am<4.1){col=rb[alt];lit=false;dy=.01;mat=MAT_ROAD}
   else if(am<4.65){var tile=((Math.floor(i/2)+Math.floor(am*3))%2)?walk0:walk1;col=vil?tile:cmix(tile,sd[alt],.15);lit=false;dy=.02;mat=MAT_WALK}
   else if(am<5.2){col=vil?cmix(sd[alt],walk1,.25):sd[alt];if(bg==='alps')col=cmix(col,gr[alt],.7);mat=MAT_GRASS}
   else if(am<6.8){col=vil?cmix(sd[alt],walk1,.15):sd[alt];if(bg==='alps')col=cmix(col,gr[alt],.85);mat=MAT_GRASS}
   else if(water&&m>0&&am>=14){col=wcol;lit=false;mat=MAT_WATER}
   else if(water&&m>0){col=bg==='sea'?((Math.floor(am*2)+i)%2?sand:sand2):sd[alt];mat=bg==='sea'?MAT_SAND:MAT_WALK;lit=false}
   else if(am<14){col=gr[0];var v=(fbm2(i*.05,m*.05)-.5)*.08;col=[col[0]+v*.4,col[1]+v,col[2]+v*.3];
    if(am>6&&am<12){var bushN=fbm2(i*.15+m*.2,m*.12);if(bushN>.48)col=cmix(col,[.14,.36,.10],(bushN-.48)*1.4)}
    mat=MAT_GRASS}
   else{var tt=am<40?.12:am<120?.34:.58;col=cmix(gr[0],far,tt);
    var hy=hgt(m,i);if(hy>3){var rockC=[.46,.44,.40];col=cmix(col,rockC,clamp((hy-3)/14,0,.62))}
    if(am>55)col=cmix(col,far,.12+clamp((am-55)/180,0,.28));
    mat=MAT_GRASS}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   if(lit)qdm(A,p0,p1,p2,p3,sh(col,aoOf(a)*.96+0.04),mat);else qdm(A,p0,p1,p2,p3,col,mat);
   return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  /* Fahrbahnmarkierung immer: helle Kanten + gestrichelte Mitte */
  var mark=[.98,.98,.99];
  qdm(A,XP(i,-3.58,.03),XP(i,-3.32,.03),XP(j,-3.32,.03),XP(j,-3.58,.03),mark,MAT_ROAD);
  qdm(A,XP(i,3.32,.03),XP(i,3.58,.03),XP(j,3.58,.03),XP(j,3.32,.03),mark,MAT_ROAD);
  if(alt)qdm(A,XP(i,-.16,.028),XP(i,.16,.028),XP(j,.16,.028),XP(j,-.16,.028),mark,MAT_ROAD);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx==null){spr3(A,r,i,sp[q],O,water,hgt);continue}
   if(ty==='fence'||ty==='rail'||ty==='pole'||ty==='snowpole'||ty==='wall')continue;
   var asx=Math.abs(sx),limS=sx<0?cutL:cutR;
   var roadProp=ty==='lamp'||ty==='guard'||ty==='car'||ty==='sign';
   var houseLike=ty==='house'||ty==='chalet';
   if(houseLike&&asx<9.0)continue;
   if(roadProp){
    var cx=terrClamp1651(r,i,sx);if(Math.abs(cx)<4.5)continue;
    if(Math.abs(cx-sx)>.8)sx=cx+(sx<0?-0.2:0.2);
    if(Math.abs(sx)<4.6)continue;
    if(ty==='car'&&typeof R!=='undefined'&&R){
     var di=Math.floor((R.s||0)/SEG),dn=((i-di)%r.n+r.n)%r.n;if(dn>r.n/2)dn=r.n-dn;
     if(dn<4)continue;if(Math.abs(sx)<6.6)continue}
    spr3(A,r,i,{t:ty,x:sx,sc:sp[q].sc,hi:sp[q].hi},O,water,hgt);continue}
   if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01)continue;
   if(houseLike){if(asx>limS+2&&limS<12)continue}
   else if(asx>limS-1)continue;
   if(houseOnOtherRoad1651(r,i,sx,houseLike?14:8))continue;
   spr3(A,r,i,sp[q],O,water,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};

var _buildInst11_real=buildInst11;
buildInst11=function(r){
 _buildInst11_real(r);
 if(!isHiGfx(r)||!G.i11||!G.i11.bk)return;
 var o=G.i11,nC=o.nC;
 for(var c=0;c<nC;c++){var b=o.bk[c];if(!b)continue;if(b.fence)b.fence.length=0;if(b.pine)b.pine.length=0;if(b.tree)b.tree.length=0;if(b.bush)b.bush.length=0;if(b.grass)b.grass.length=0}
 o.visKey=null;
 if(o.mesh){['pine','tree','fence','bush','grass'].forEach(function(k){if(o.mesh[k])o.mesh[k].cnt=0})}
};

var _drawBuf_real=drawBuf,_t3Begin_real=t3Begin;
t3Begin=function(){
 /* Nach clearDepth (autoClear=false) kommt der Fahrer-Pass – Original-Shader erzwingen */
 if(G&&G.R&&G.R.autoClear===false)HIREAL.riderPass=1;
 return _t3Begin_real.apply(this,arguments);
};
drawBuf=function(o,M,tint){
 /* Fahrer/Velo/Beine: nie Hi-Gfx-MAT_* (aC.a=0 wäre sonst Asphalt → Geisterfahrer) */
 if(HIREAL.riderPass)return _drawBuf_real(o,M,tint);
 if(o&&G&&(o===G.rider||o===G.bike152||o===G.wheel3d||o===G.crank||o===G.pedal||o===G.shin||o===G.thigh||o===G.rShadowAmb||o===G.rShadowCore))
  return _drawBuf_real(o,M,tint);
 if(HIREAL.ready&&HIREAL.mats&&typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route)){
  var u=t3U();u.uM=M;u.uTint=tint||[1,1,1];u.uSun=[-0.704,0.522,0.481];u.uTex=1;
  if(HIREAL.tex.asp)u.uAsp=HIREAL.tex.asp;
  if(HIREAL.tex.aspN)u.uAspN=HIREAL.tex.aspN;
  if(HIREAL.tex.aspR)u.uAspR=HIREAL.tex.aspR;
  if(HIREAL.tex.grass)u.uGrass=HIREAL.tex.grass;
  if(HIREAL.tex.grassN)u.uGrassN=HIREAL.tex.grassN;
  if(HIREAL.tex.roof)u.uRoof=HIREAL.tex.roof;
  if(HIREAL.tex.plas)u.uPlas=HIREAL.tex.plas;
  if(HIREAL.tex.wood)u.uWood=HIREAL.tex.wood;
  if(HIREAL.tex.waterN)u.uWaterN=HIREAL.tex.waterN;
  if(HIREAL.tex.rock)u.uRock=HIREAL.tex.rock;
  if(HIREAL.leaf)u.uLeaf=HIREAL.leaf;
  u.uTime=(typeof performance!=='undefined'?performance.now():Date.now())*0.001;
  t3Push(o.geo,u.uA<1?HIREAL.mats.ghost:HIREAL.mats.main,u);
  return;
 }
 return _drawBuf_real(o,M,tint);
};

function hiRealPickIM(arr,seed){
 if(!arr||!arr.length)return null;
 return arr[Math.abs(Math.floor(seed*97))%arr.length];
}
function hiRealPlaceOne(im,counts,dummy){
 if(!im||!im.instanceMatrix)return;
 var id=im.uuid,n=counts[id]|0,cap=im.instanceMatrix.count||0;
 if(n>=cap)return;
 dummy.updateMatrix();im.setMatrixAt(n,dummy.matrix);counts[id]=n+1;
}
function hiRealPlaceIM(im,counts,dummy,blobR){
 if(!im)return;
 if(im.length){for(var i=0;i<im.length;i++)hiRealPlaceOne(im[i],counts,dummy)}
 else hiRealPlaceOne(im,counts,dummy);
 if(HIREAL.blobIM&&blobR>0){
  var bn=counts._blob|0;if(bn<160){
   var bd=HIREAL._dummy2||(HIREAL._dummy2=new window.THREE.Object3D());
   bd.position.set(dummy.position.x-1.6,dummy.position.y+0.02,dummy.position.z+1.1);
   bd.rotation.set(0,0,0);bd.scale.set(blobR*1.35,1,blobR*1.7);bd.updateMatrix();
   HIREAL.blobIM.setMatrixAt(bn,bd.matrix);counts._blob=bn+1;
  }
 }
}

/* MeshStandard-Instanzen nahe der Kamera aktualisieren */
function hiRealTerr(r,o,i){
 var h=terrHgt1651(r,o,i),a=Math.abs(o);
 if(a<16)return h;
 var n=fbm2(i*.038+o*.018,o*.03+i*.012);
 var n2=fbm2(i*.1+o*.046,o*.07-i*.028);
 var ridge=Math.max(0,n-.30);ridge=ridge*ridge*3.1;
 var amp=((r.theme&&r.theme.bg)==='alps'?52:28)*Math.min(1,(a-16)/38);
 var jag=Math.max(0,fbm2(i*.16+o*.07,o*.11)-.48);jag=jag*jag*2.4;
 return h+ridge*amp+(n2-.5)*amp*.48+jag*amp*.22;
}
function hiRealUpdateStd(cam,me,r){
 if(!HIREAL.std)return;
 var bg=r.theme&&r.theme.bg,water=(bg==='sea'||bg==='lake');
 var sun=[-0.62,0.46,0.38],sl=Math.hypot(sun[0],sun[1],sun[2]);sun=[sun[0]/sl,sun[1]/sl,sun[2]/sl];
 var TH=window.THREE;
 var gy=((me&&me.p)?me.p[1]:0)-cam[1];
 if(HIREAL.sunL){
  HIREAL.sunL.position.set(sun[0]*58+8,gy+sun[1]*46+10,sun[2]*48+4);
  HIREAL.sunL.target.position.set(0,gy,8);
  if(HIREAL.sunL.target.updateMatrixWorld)HIREAL.sunL.target.updateMatrixWorld();
 }
 if(HIREAL.ground){
  HIREAL.ground.position.set(0,gy+0.045,18);
  if(me&&me.d)HIREAL.ground.rotation.y=Math.atan2(me.d[0],me.d[2]);
 }
 if(!HIREAL.gltfOk)return;
 var dummy=HIREAL._dummy||(HIREAL._dummy=new TH.Object3D());
 var counts={},N=r.n,i0=Math.max(0,me.i-6),i1=Math.min(N,me.i+85);
 /* Caps zurücksetzen */
 function zeroPool(arr){if(!arr)return;(arr||[]).forEach(function(im){if(im&&im.length)im.forEach(function(x){x.count=0});else if(im)im.count=0})}
 zeroPool(HIREAL.houseIMs);zeroPool(HIREAL.chaletIMs);zeroPool(HIREAL.treeIMs);
 zeroPool(HIREAL.pineIMs);zeroPool(HIREAL.bushIMs);zeroPool(HIREAL.grassIMs);zeroPool(HIREAL.carIMs);zeroPool(HIREAL.rockIMs);
 if(HIREAL.blobIM)HIREAL.blobIM.count=0;
 for(var i=i0;i<i1;i++){
  var sp=r.sp[i]||[];
  for(var q=0;q<sp.length;q++){
   var s=sp[q],t=s.t,x=s.x;if(x==null)continue;
   if(t!=='house'&&t!=='chalet'&&t!=='tree'&&t!=='pine'&&t!=='bush')continue;
   if(water&&x>6)x=-Math.abs(x);
   var C=rpos(r,i),Rr=rright(r,i),y=hiRealTerr(r,x,i);
   var wx=C[0]+Rr[0]*x-cam[0],wy=C[1]+y-cam[1],wz=C[2]+Rr[2]*x-cam[2];
   if(wx*wx+wz*wz>128*128)continue;
   var yaw=Math.atan2(Rr[2],-Rr[0])+Math.PI/2,sc=s.sc||1,seed=hash(i*17+q*3);
   dummy.position.set(wx,wy,wz);dummy.rotation.set(0,yaw,0);
   var im=null,blob=0;
   if(t==='house'){im=hiRealPickIM(HIREAL.houseIMs,seed);blob=3.2}
   else if(t==='chalet'){im=hiRealPickIM(HIREAL.chaletIMs,seed);blob=3.0}
   else if(t==='tree'){im=hiRealPickIM(HIREAL.treeIMs,seed);var ts=sc*1.28;dummy.scale.set(ts,ts,ts);blob=2.3*ts}
   else if(t==='pine'){im=hiRealPickIM(HIREAL.pineIMs,seed);var ps=sc*1.42;dummy.scale.set(ps*1.22,ps,ps*1.22);blob=2.4*ps}
   else if(t==='bush'){im=hiRealPickIM(HIREAL.bushIMs,seed);var bs=0.95+sc*0.35;dummy.scale.set(bs,bs,bs);blob=1.05*bs}
   else continue;
   if(t==='house'||t==='chalet')dummy.scale.set(1,1,1);
   hiRealPlaceIM(im,counts,dummy,blob);
  }
  /* Gras und Steine unabhängig von den übrigen Props, beide Ränder */
  if(HIREAL.grassIMs&&HIREAL.grassIMs.length){
   for(var gs=0;gs<2;gs++){
    var side=gs?1:-1;if(water&&side>0)continue;
    var gseed=hash(i*13.7+gs*4.2);if(gseed<.04)continue;
    var gIM=hiRealPickIM(HIREAL.grassIMs,gseed);
    if(!gIM)continue;
    var gx=side*(5.15+gseed*1.6);
    var C2=rpos(r,i),R2=rright(r,i);
    dummy.position.set(C2[0]+R2[0]*gx-cam[0],C2[1]+hiRealTerr(r,gx,i)-cam[1],C2[2]+R2[2]*gx-cam[2]);
    dummy.rotation.set(0,gseed*6.2,0);dummy.scale.set(1.85+gseed*.7,1.7+gseed*.55,1.85+gseed*.7);
    hiRealPlaceIM(gIM,counts,dummy,0);
    if(gseed>.28){
     var gx2=side*(7.2+gseed*2.1);
     dummy.position.set(C2[0]+R2[0]*gx2-cam[0],C2[1]+hiRealTerr(r,gx2,i)-cam[1],C2[2]+R2[2]*gx2-cam[2]);
     dummy.scale.set(1.25,1.2,1.25);hiRealPlaceIM(gIM,counts,dummy,0);
    }
    if(gseed>.42){
     var gx3=side*(9.4+gseed*2.4);
     dummy.position.set(C2[0]+R2[0]*gx3-cam[0],C2[1]+hiRealTerr(r,gx3,i)-cam[1],C2[2]+R2[2]*gx3-cam[2]);
     dummy.rotation.set(0,gseed*4.1,0);dummy.scale.set(1.7,1.45,1.7);hiRealPlaceIM(gIM,counts,dummy,0);
    }
    if(gseed>.18){
     var gx4=side*(6.1+gseed*0.8);
     dummy.position.set(C2[0]+R2[0]*gx4-cam[0],C2[1]+hiRealTerr(r,gx4,i)-cam[1],C2[2]+R2[2]*gx4-cam[2]);
     dummy.rotation.set(0,gseed*3.3,0);dummy.scale.set(1.55,1.35,1.55);hiRealPlaceIM(gIM,counts,dummy,0);
    }
   }
  }
  if(HIREAL.rockIMs&&HIREAL.rockIMs.length&&i%5===2){
   var rseed=hash(i*4.9),rIM=hiRealPickIM(HIREAL.rockIMs,rseed);
   if(rIM&&rseed>.28){
    var rside=water?-1:(rseed>.5?-1:1),rx=rside*(8.2+rseed*3.5);
    var C3=rpos(r,i),R3=rright(r,i);
    dummy.position.set(C3[0]+R3[0]*rx-cam[0],C3[1]+hiRealTerr(r,rx,i)-cam[1],C3[2]+R3[2]*rx-cam[2]);
    dummy.rotation.set(0,rseed*6.2,0);dummy.scale.set(0.42+rseed*0.28,0.38+rseed*0.22,0.42+rseed*0.28);
    hiRealPlaceIM(rIM,counts,dummy,0.7);
   }
  }
 }
 function finPool(arr){(arr||[]).forEach(function(im){
  var list=im&&im.length?im:[im];
  list.forEach(function(one){if(!one||!one.instanceMatrix)return;var n=counts[one.uuid]|0;one.count=n;one.instanceMatrix.needsUpdate=true});
 })}
 finPool(HIREAL.houseIMs);finPool(HIREAL.chaletIMs);finPool(HIREAL.treeIMs);
 finPool(HIREAL.pineIMs);finPool(HIREAL.bushIMs);finPool(HIREAL.grassIMs);finPool(HIREAL.carIMs);finPool(HIREAL.rockIMs);
 if(HIREAL.blobIM){HIREAL.blobIM.count=counts._blob|0;HIREAL.blobIM.instanceMatrix.needsUpdate=true}
}

function hiRealSyncCam(Pm,V){
 if(!G.cam3||!window.THREE)return;
 var TH=window.THREE;
 if(!G.cam3.isPerspectiveCamera){
  /* Projection/View aus unseren Matrizen übernehmen */
 }
 G.cam3.matrixAutoUpdate=false;
 G.cam3.projectionMatrix.fromArray(Pm);
 G.cam3.matrixWorldInverse.fromArray(V);
 G.cam3.matrixWorld.copy(G.cam3.matrixWorldInverse).invert();
 G.cam3.projectionMatrixInverse.copy(G.cam3.projectionMatrix).invert();
}

var _t3Flush_real=t3Flush;
t3Flush=function(clear){
 /* Fahrer-Pass: komplett Original-Flush (keine MAT_*-Umfärbung) */
 if(HIREAL.riderPass){
  var out=_t3Flush_real.apply(this,arguments);
  HIREAL.riderPass=0;
  return out;
 }
 var want=typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route);
 if(want&&T3.U){
  T3.U.uFogMax=Math.max(T3.U.uFogMax||0,.5);
  if(T3.U.uFogR)T3.U.uFogR=[200,Math.min(T3.U.uFogR[1]||2200,2200)];
 }
 if(want&&HIREAL.std&&G&&G.ok){
  try{
   var r=R.route,me=sdist(r,R.dist),cam=T3.U.uCam||[0,0,0];
   if(HIREAL.Pm&&HIREAL.V)hiRealSyncCam(HIREAL.Pm,HIREAL.V);
   hiRealUpdateStd(cam,me,r);
   var sc=G.scene,ch=sc.children;ch.length=0;
   for(var i=0;i<T3.n;i++){var m=T3.pool[i];m.parent=sc;ch.push(m)}
   HIREAL.std.parent=sc;ch.push(HIREAL.std);
   G.R.setClearColor(T3.cc.setRGB(clear[0],clear[1],clear[2]),1);
   G.R.render(sc,G.cam3);
   if(T3.later){T3.later.forEach(t3Free);T3.later=null}
   return;
  }catch(e){console.warn('Hi-Gfx Std',e)}
 }
 return _t3Flush_real.apply(this,arguments);
};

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
 var want=typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route);
 if(want){hiRealLoadTex();hiRealApplyRenderer(1)}else hiRealApplyRenderer(0);
 var _mPersp=mPersp,_mLook=mLook;
 if(want){
  mPersp=function(){var P=_mPersp.apply(this,arguments);HIREAL.Pm=P;return P};
  mLook=function(){var V=_mLook.apply(this,arguments);HIREAL.V=V;return V};
 }
 try{return _render3d_real.apply(this,arguments)}
 finally{if(want){mPersp=_mPersp;mLook=_mLook}}
};
