/* ========== v0.16.133: Fantasie-Gfx wald/canyon – Schatten, dichteres Unterholz, Canyon-Tiefe, Dunst ==========
   Eigene Datei (kein Konflikt mit see/coast/alp). CC0: Quaternius + Poly Haven + ambientCG.
   Nadelbäume + Unterholz: Quaternius/Poly-Haven GLTF-Overlay; RawShader nur als Ferne/Fallback. */
var FANGFX_IDS={wald:1,canyon:1};
function isFanGfx(r){return !!(r&&(r.fanGfx||FANGFX_IDS[r.id]))}
function fanVillage(r,i){
 if(!isFanGfx(r))return false;
 var bg=r.theme&&r.theme.bg;
 if(bg==='desert')return Math.abs(r.gr[i]||0)<.028&&hash(i*3.1)<.28;
 return Math.abs(r.gr[i]||0)<.038&&hash(i*2.7)<.5
}

var FAN={ready:0,load:0,tex:{},mats:null,leaf:null};
var FAN_MAT_AUTO=0,FAN_MAT_ROAD=.12,FAN_MAT_GRASS=.22,FAN_MAT_WALK=.32,FAN_MAT_ROOF=.42,FAN_MAT_WALL=.52,FAN_MAT_WOOD=.62,FAN_MAT_METAL=.72,FAN_MAT_LEAF=.82,FAN_MAT_ROCK=.88;
var FAN3={st:0,tpl:{},group:null,light:null,amb:null,placed:null,lastI:-999,shadow:0};

function fanTexUrl(name){return './assets/tex/'+name}
function fanLoadTex(){
 if(FAN.load||FAN.ready||!window.THREE||!G||!G.ok)return;
 FAN.load=1;
 var TH=window.THREE,loader=new TH.TextureLoader(),need=0,done=0;
 function one(key,file,wrap,srgb){
  need++;
  loader.load(fanTexUrl(file),function(t){
   if(srgb!==false)t.colorSpace=TH.SRGBColorSpace;
   t.wrapS=t.wrapT=TH.RepeatWrapping;
   t.anisotropy=Math.min(8,(G.R&&G.R.capabilities&&G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||4);
   t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;
   if(wrap)t.repeat.set(wrap,wrap);
   FAN.tex[key]=t;done++;if(done>=need){FAN.ready=1;fanBuildMats();fan3Kick();dlog('Fantasie-Gfx-Texturen bereit')}
  },undefined,function(){done++;if(done>=need){FAN.ready=1;fanBuildMats();fan3Kick();dlog('Fantasie-Gfx-Texturen teilweise fehlgeschlagen')}});
 }
 one('asp','asphalt_diff_512.jpg',8);
 one('aspN','asphalt_nor_512.jpg',8,false);
 one('aspR','asphalt_rough_512.jpg',8,false);
 one('grass','grass_diff_512.jpg',6);
 one('grassN','grass_nor_512.jpg',6,false);
 one('roof','roof_diff_512.jpg',4);
 one('plas','plaster_diff_512.jpg',3);
 one('wood','wood_diff_512.jpg',3);
 one('rock','rock_diff_512.jpg',3);
 one('rockN','rock_nor_512.jpg',3,false);
 one('sand','sand_diff_512.jpg',5);
 one('leaf','leaf_diff_256.jpg',2);
 one('pineL','pine_leaves_384.png',3);
 one('pineB','pine_bark_512.jpg',2);
 one('treeL','tree_leaves_384.png',3);
 one('bushL','bush_leaves_384.png',3);
 one('rockRed','rocks_red_512.jpg',3);
 one('tuft','grass_tuft_384.png',4);
}

function fanBuildMats(){
 if(!window.THREE||!G||!G.ok)return;
 var TH=window.THREE,tex=FAN.tex,dummy=tex.asp||new TH.Texture();
 /* Vertex unverändert; Fragment: helles PBR ohne doppeltes Tone-Mapping */
 var VS_F='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uTint;uniform vec3 uCam;'
 +'varying vec3 vW;varying vec3 vC;varying float vD;varying float vMat;'
 +'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz+uCam;gl_Position=uVP*w;'
 +'float isTint=step(0.95,aC.a);vC=mix(aC.rgb,uTint*min(1.2,aC.r*1.08),isTint*aC.a);vMat=mix(aC.a,-1.0,isTint);vD=length(w.xyz);}';
 var FS_F='#ifdef GL_FRAGMENT_PRECISION_HIGH\nprecision highp float;\n#else\nprecision mediump float;\n#endif\n'
 +'varying vec3 vW;varying vec3 vC;varying float vD;varying float vMat;'
 +'uniform vec3 uFog;uniform vec2 uFogR;uniform float uFogMax;uniform float uA;uniform float uDark;uniform float uTex;'
 +'uniform vec3 uSun;uniform float uDesert;'
 +'uniform sampler2D uAsp;uniform sampler2D uAspN;uniform sampler2D uAspR;'
 +'uniform sampler2D uGrass;uniform sampler2D uGrassN;uniform sampler2D uRoof;uniform sampler2D uPlas;uniform sampler2D uWood;'
 +'uniform sampler2D uLeaf;uniform sampler2D uRock;uniform sampler2D uRockN;uniform sampler2D uSand;'
 +'uniform sampler2D uPineL;uniform sampler2D uPineB;uniform sampler2D uTreeL;uniform sampler2D uBushL;uniform sampler2D uRockRed;uniform sampler2D uTuft;'
 +'float h15(vec2 p){return fract(sin(dot(mod(p,256.0),vec2(127.1,311.7)))*43758.5453);}'
 +'float n15(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h15(i),h15(i+vec2(1.0,0.0)),f.x),mix(h15(i+vec2(0.0,1.0)),h15(i+vec2(1.0,1.0)),f.x),f.y);}'
 +'void main(){'
 +' vec3 c=vC;float mat=vMat;float lum=dot(c,vec3(0.3,0.59,0.11));float gr=c.g-max(c.r,c.b);'
 +' float vert=0.0;float rough=.8;float metal=0.0;'
 /* Fahrer/Trikot/Bike/Beine: voll deckend wie Hi-Gfx (kein Textur, kein Filmic-Crush) */
 +' if(mat<0.05){vec3 L=normalize(uSun);float ndl=max(0.22,dot(vec3(0.0,1.0,0.0),L));'
 +'  c=c*uDark*(0.78+0.48*ndl)+vec3(0.04);'
 +'  float f=clamp((vD-uFogR.x)/(max(40.0,uFogR.y-uFogR.x)),0.0,1.0);f=f*f*(3.0-2.0*f)*uFogMax;'
 +'  c=mix(c,uFog,f*0.18);'
 +'  gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);return;}'
 +' if(mat>0.38&&mat<0.86)vert=1.0;'
 +' vec2 uv=mix(vW.xz*0.28,vec2(vW.x+vW.z,vW.y)*0.35,vert);'
 +' vec3 L=normalize(uSun);'
 +' vec3 N=mix(vec3(0.0,1.0,0.0),normalize(vec3(0.15,0.85,0.2)),vert);'
 /* Asphalt: feiner hellgrauer Belag (Poly Haven asphalt_02) */
 +' if(mat>0.08&&mat<0.18){vec2 au=vW.xz*0.55;vec3 td=texture2D(uAsp,au).rgb;vec3 tn=texture2D(uAspN,au).rgb*2.0-1.0;'
 +'  rough=texture2D(uAspR,au).r;N=normalize(mix(N,vec3(tn.x,1.0,tn.z),0.22));'
 +'  c=mix(vec3(0.50,0.51,0.52),td,0.78);c=c*1.18+vec3(0.04);'
 +'  float mark=step(0.995,n15(vW.xz*8.0+2.0));c=mix(c,vec3(0.92),mark*0.28);}'
 /* Gras / Sand – dichtere Tuft-/Bodenmikrostruktur, Canyon mit rotem Felsanteil */
 +' else if(mat>0.18&&mat<0.30){'
 +'  vec2 wp=vW.xz;float near=1.0-smoothstep(18.0,90.0,vD);'
 +'  if(uDesert>0.5){vec3 sd=texture2D(uSand,wp*0.22).rgb;vec3 sd2=texture2D(uSand,wp*0.71+3.1).rgb;vec3 rk=texture2D(uRockRed,wp*0.16).rgb;'
 +'   float grain=dot(sd2,vec3(0.333));float pebble=smoothstep(0.70,0.95,n15(wp*5.5))*near;'
 +'   vec3 sand=mix(vec3(0.74,0.46,0.29),vec3(0.56,0.31,0.18),smoothstep(0.25,0.8,n15(wp*0.22)*0.7+n15(wp*1.3)*0.3))*(0.65+0.75*clamp(grain*1.4,0.0,1.0));'
 +'   c=mix(sand,rk*vec3(0.95,0.8,0.7),0.4*n15(wp*0.35+2.0)+0.12);'
 +'   c=mix(c,vec3(0.42,0.22,0.13),pebble*0.45);rough=0.95;}'
 +'  else{vec3 td=texture2D(uGrass,wp*0.24).rgb;vec3 td2=texture2D(uGrass,wp*0.83+1.3).rgb;vec3 tn=texture2D(uGrassN,wp*0.4).rgb*2.0-1.0;'
 +'   float l1=dot(td,vec3(0.333)),l2=dot(td2,vec3(0.333));'
 +'   float clump=n15(wp*0.45)*0.6+n15(wp*1.7)*0.4;float fine=n15(wp*9.0)*near+n15(wp*3.3+7.0)*0.5;'
 +'   N=normalize(vec3(tn.x*0.35,1.0,tn.y*0.35));'
 +'   vec3 moss=mix(vec3(0.13,0.25,0.07),vec3(0.27,0.40,0.11),smoothstep(0.3,0.75,clump));'
 +'   float litter=smoothstep(0.62,0.85,n15(wp*0.11+4.0));moss=mix(moss,vec3(0.30,0.25,0.12),litter*0.45);'
 +'   c=moss*(0.62+1.1*clamp((l1*0.5+l2*0.5)*1.6,0.0,1.0))*(0.82+0.36*fine);rough=0.95;}}'
 /* Gehweg */
 +' else if(mat>0.30&&mat<0.38){float tile=step(0.08,fract(uv.x*3.0))*step(0.08,fract(uv.y*3.0));'
 +'  c=mix(vec3(0.42),vec3(0.86,0.85,0.82),tile)*(0.95+n15(uv*10.0)*0.1);rough=0.85;}'
 /* Dach / Putz / Holz / Metall / Laub / Fels */
 +' else if(mat>0.38&&mat<0.48){c=texture2D(uRoof,uv*2.2).rgb*vec3(1.2,0.95,0.8)*1.1;rough=0.68;vert=1.0;}'
 +' else if(mat>0.48&&mat<0.58){c=texture2D(uPlas,uv*1.3).rgb*mix(vec3(1.0),c,0.35)*1.15;rough=0.8;vert=1.0;}'
 +' else if(mat>0.58&&mat<0.68){vec3 wd=texture2D(uWood,uv*1.6).rgb;vec3 bk=texture2D(uPineB,uv*1.1).rgb;'
 +'  c=mix(wd,bk,0.55)*1.12;rough=0.68;vert=1.0;}'
 +' else if(mat>0.68&&mat<0.78){c=vec3(0.38,0.40,0.42);metal=0.9;rough=0.28;vert=1.0;}'
 /* Laub: reines Vertexgrün – kein Textur-/Noise-Streifenmuster */
 +' else if(mat>0.78&&mat<0.86){c=c*vec3(0.95,1.08,0.82);rough=0.92;}'
 +' else if(mat>0.86){vec2 ruv=vec2(vW.x+vW.z,vW.y)*0.28;vec3 td=texture2D(uRock,ruv).rgb;vec3 rr=texture2D(uRockRed,ruv*0.9).rgb;'
 +'  vec3 tn=texture2D(uRockN,ruv).rgb*2.0-1.0;N=normalize(mix(vec3(tn.x,tn.y,1.0),tn,0.5));'
 +'  vec3 layered=mix(td,rr,mix(0.4,0.95,uDesert))*vec3(1.25,0.72,0.42);'
 /* Canyon: Vertexfarbe (rot) behalten, sonst waschen Texturen die Wand weissgrau */
 +'  c=mix(layered,vC*vec3(1.15,0.95,0.85),mix(0.15,0.72,uDesert));rough=0.9;}'
 /* Weicheres, helleres Licht + Kontakt-Schatten + Specular */
 +' float ndl=max(0.0,dot(normalize(N),L));float hemi=0.44+0.56*max(0.0,N.y);'
 +' float shade=0.82+0.18*ndl;float blob=smoothstep(0.12,0.88,n15(vW.xz*0.08+L.xz*0.35));'
 +' shade*=mix(0.78,1.0,blob);'
 +' vec3 V=normalize(-vW);float spec=pow(max(0.0,dot(normalize(L+V),normalize(N))),mix(8.0,48.0,1.0-rough))*(metal*0.35+0.04);'
 +' c*=uDark*(0.58*hemi+0.55*ndl+0.34)*shade;c+=vec3(spec)*vec3(1.0,0.97,0.9)*mix(1.0,0.32,uDesert);'
 +' c*=mix(0.92,mix(1.06,0.97,uDesert),smoothstep(0.0,1.35,vW.y));'
 +' float f=clamp((vD-uFogR.x)/(max(60.0,uFogR.y-uFogR.x)),0.0,1.0);'
 +' f=f*f*(3.0-2.0*f)*max(uFogMax,0.48);'
 +' float air=(1.0-exp(-max(0.0,vD-8.0)/240.0))*0.88;'
 +' vec3 haze=mix(uFog,mix(vec3(0.74,0.82,0.88),vec3(0.93,0.80,0.66),uDesert),0.45)*mix(0.4,1.0,clamp(uDark,0.0,1.0));'
 +' c=mix(c,haze,max(f*1.15,air));'
 /* mildes Filmic – Renderer ohne ACES (kein Doppel-Tonemap) */
 +' c=c*(1.14)/(c*0.34+1.0);'
 +' gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);'
 +'}';
 function mkUni(){return t3Uni([
  ['uM',m4()],['uVP',m4()],['uTint',[1,1,1]],['uFog',[0,0,0]],['uFogR',[0,1]],['uFogMax',1],
  ['uA',1],['uDark',1],['uCam',[0,0,0]],['uTex',1],['uSun',[0.52,0.92,0.22]],['uDesert',0],
  ['uAsp',tex.asp||dummy],['uAspN',tex.aspN||dummy],['uAspR',tex.aspR||dummy],
  ['uGrass',tex.grass||dummy],['uGrassN',tex.grassN||dummy],
  ['uRoof',tex.roof||dummy],['uPlas',tex.plas||dummy],['uWood',tex.wood||dummy],
  ['uLeaf',tex.leaf||dummy],['uRock',tex.rock||dummy],['uRockN',tex.rockN||dummy],['uSand',tex.sand||dummy],
  ['uPineL',tex.pineL||dummy],['uPineB',tex.pineB||dummy],['uTreeL',tex.treeL||dummy],
  ['uBushL',tex.bushL||dummy],['uRockRed',tex.rockRed||dummy],['uTuft',tex.tuft||dummy]
 ]);}
 /* Ghost: eigene Uniforms + Alpha aus uA (Schatten/Ghost-Fahrer). Main immer deckend. */
 var FS_G=FS_F.split('gl_FragColor=vec4(clamp(c,0.0,1.0),1.0);').join('gl_FragColor=vec4(clamp(c,0.0,1.0),uA);');
 var main=t3Mat(VS_F,FS_F,mkUni()),ghost=t3Mat(VS_F,FS_G,mkUni(),{blend:1});
 /* Wichtig: RawShader nicht nochmals tonemappen */
 main.toneMapped=false;ghost.toneMapped=false;main.transparent=false;main.depthWrite=true;
 FAN.mats={main:main,ghost:ghost};
}

function fanApplyRenderer(on){
 if(!G||!G.R||!window.THREE)return;
 var TH=window.THREE;
 /* Kein ACES auf dem Renderer – Tonemap steckt im Shader (sonst matschig/schwarz) */
 TH.ColorManagement.enabled=false;
 G.R.outputColorSpace=TH.LinearSRGBColorSpace;
 G.R.toneMapping=TH.NoToneMapping;
 if(on&&G.R.shadowMap){
  var want=S.q3d!==1&&!(S.q3d===0&&G.lvl>=2);
  G.R.shadowMap.enabled=!!want;G.R.shadowMap.type=TH.PCFSoftShadowMap;FAN3.shadow=want?1:0;
 }
}

/* --- Dekoration: dichter Wald / Canyon-Fels --- */
function fanDecorate(r){
 if(!r||!r.sp||r._fanDecor9)return;r._fanDecor9=1;r.fanGfx=1;
 var N=r.n,bg=r.theme.bg,desert=bg==='desert';
 for(var i=0;i<N;i++){
  r.sp[i]=(r.sp[i]||[]).filter(function(s){
   /* Keine Brett-Zaeune/Rails/Laternen/Guards/weissen Schilder auf Fantasie-Strecken */
   if(s.t==='fence'||s.t==='rail'||s.t==='pole'||s.t==='snowpole'||s.t==='wall'||s.t==='lamp'||s.t==='guard'||s.t==='sign'||s.t==='car')return false;
   if((s.t==='house'||s.t==='chalet')&&Math.abs(s.x||0)<10.5)return false;
   if((s.t==='rock'||s.t==='rockred'||s.t==='cactus'||s.t==='tree'||s.t==='pine'||s.t==='bush')&&Math.abs(s.x||0)<5.0)return false;
   return true});
  var arr=r.sp[i],vil=fanVillage(r,i),side=hash(i*2.1)<.55?-1:1;
  if(desert){
   /* Canyon: Fels+Geröll+Sträucher – keine Zäune/Leitplanken */
   r.sp[i]=arr=arr.filter(function(s){return s.t!=='tree'&&s.t!=='pine'&&s.t!=='bush'&&s.t!=='fern'&&s.t!=='guard'&&s.t!=='lamp'});
   if(i%2===0)arr.push({t:'cliff',x:side*(7.8+hash(i)*2.8),sc:1.15+hash(i*2)*1.5,hi:1});
   if(i%3===1)arr.push({t:'cliff',x:-side*(8.2+hash(i*3)*3.5),sc:1.05+hash(i)*1.4,hi:1});
   if(i%2===0&&hash(i*8)<.95)arr.push({t:'rockred',x:side*(5.4+hash(i*3)*3.2),sc:.75+hash(i)*.9});
   if(i%3===1&&hash(i*9)<.9)arr.push({t:'rock',x:side*(6.5+hash(i*4)*4),sc:.65+hash(i*2)*.8});
   if(i%3===0&&hash(i*10)<.88)arr.push({t:'rockred',x:-side*(5.6+hash(i)*4),sc:.6+hash(i)*.75});
   if(i%3===2&&hash(i*11)<.85)arr.push({t:'bush',x:side*(5.9+hash(i*5)*4.5),sc:.45+hash(i)*.6});
   if(i%4===0&&hash(i*12)<.8)arr.push({t:'bush',x:-side*(6.2+hash(i*6)*4),sc:.4+hash(i)*.55});
   if(i%5===1&&hash(i*13)<.7)arr.push({t:'cactus',x:side*(7.2+hash(i*5)*7),sc:.5+hash(i)*.7});
   if(vil&&i%22===5)arr.push({t:'house',x:side*(12+hash(i)*3),hi:1});
  }else{
   /* Wald: dichter Nadel-/Laubbestand (Quaternius-LOD-Nadelbäume), keine Laternen/Brett-Geländer */
   if(i%2===0)arr.push({t:'pine',x:side*(7.0+hash(i*3)*4.8),sc:.78+hash(i)*.85,var:hash(i*17)<.55?1:3});
   if(i%2===1)arr.push({t:'tree',x:-side*(8.2+hash(i*4)*6.5),sc:.8+hash(i*2)*.95});
   if(i%3===0)arr.push({t:'pine',x:-side*(11.5+hash(i*5)*9.5),sc:.72+hash(i*3)*.9,var:hash(i*19)<.5?1:3});
   if(i%3===1)arr.push({t:'tree',x:side*(10.5+hash(i*6)*10),sc:.85+hash(i)*.9});
   if(i%3===0&&hash(i*8.8)<.9)arr.push({t:'bush',x:side*(5.6+hash(i*2)*2.4),sc:.5+hash(i)*.75});
   if(i%3===2&&hash(i*9.2)<.88)arr.push({t:'fern',x:side*(5.4+hash(i)*2.0),sc:.45+hash(i*2)*.55});
   if(i%4===1&&hash(i*10)<.85)arr.push({t:'fern',x:-side*(5.6+hash(i*3)*2.2),sc:.4+hash(i)*.6});
   if(i%5===0&&hash(i*11)<.7)arr.push({t:'rock',x:side*(6.8+hash(i)*3.5),sc:.45+hash(i)*.55});
   if(vil&&i%3===0&&hash(i*12)<.9)arr.push({t:'chalet',x:side*(11+hash(i*4)*3.2),hi:1});
   if(vil&&i%5===2&&hash(i*13)<.8)arr.push({t:'chalet',x:-side*(11.5+hash(i*5)*3),hi:1});
   if(vil&&i%8===1&&hash(i*18)<.55)arr.push({t:'bush',x:side*(5.5+hash(i)*1.6),sc:.55+hash(i)*.5});
  }
  r.sp[i]=arr;
 }
}
['wald','canyon'].forEach(function(id){var r=ROUTES[id];if(r){r._fanDecor=0;r._fanDecor4=0;r._fanDecor5=0;r._fanDecor6=0;r._fanDecor7=0;r._fanDecor8=0;r._fanDecor9=0;fanDecorate(r)}});

function fanGuard(A,p,a){
 /* Echte Stahl-Leitplanke: dunkelgrau, bodennahe Pfosten, W-Profil */
 var metal=[.42,.44,.46],post=[.28,.29,.30],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.55,0,1.55].forEach(function(z){boxY(A,P(0,.28,z),.04,.28,.04,0,post,FAN_MAT_METAL)});
 boxY(A,P(0,.58,0),.035,.055,1.72,a,metal,FAN_MAT_METAL);
 boxY(A,P(0,.48,0),.04,.04,1.72,a,sh(metal,.88),FAN_MAT_METAL);
}
function fanHouse(A,p,a,t,h,h2){
 /* Eigene Holzhütte – kein helles house16119 (weisse Latten/Frames wirkten wie Bretter) */
 var cs=Math.cos(a),sn=Math.sin(a),hx=2.0+h*.35,hz=1.7+h*.28,y1=2.2,rh=1.35;
 var wc=[.58,.4,.26],rc=[.62,.28,.16];
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,y1*.5,0),hx,y1*.5,hz,a,wc,FAN_MAT_WOOD);
 qd(A,P(-hx-.35,y1-.15,-hz-.25),P(hx+.35,y1-.15,-hz-.25),P(hx+.35,y1+rh,0),P(-hx-.35,y1+rh,0),rc,FAN_MAT_ROOF);
 qd(A,P(hx+.35,y1-.15,hz+.25),P(-hx-.35,y1-.15,hz+.25),P(-hx-.35,y1+rh,0),P(hx+.35,y1+rh,0),sh(rc,1.08),FAN_MAT_ROOF);
 boxY(A,P(0,1.0,hz+.03),.35,.7,.04,a,[.32,.2,.12],FAN_MAT_WOOD);
}
/* Octaeder/Pyramide Laub: nur Oberseite – Unterseiten (dunkel) Z-fighten sonst als grün-schwarze Streifen */
function octaFan(A,c,r,h,col,mat){
 var p=[],k;for(k=0;k<4;k++){var an=k*Math.PI/2+Math.PI/4;p.push([c[0]+Math.cos(an)*r,c[1],c[2]+Math.sin(an)*r])}
 var top=[c[0],c[1]+h,c[2]],m=mat==null?FAN_MAT_LEAF:mat;
 for(k=0;k<4;k++)tri(A,p[k],p[(k+1)%4],top,sh(col,[1,.88,.75,.92][k]),m);
}
/* Runde, unregelmässige Kuppel statt Oktaeder-Spitze */
function fanBlob(A,c,rx,ry,rz,col,mat,seed){
 var seg=6,rows=[[-.62,.45],[0,1],[.6,.78]],rings=[],k,q;
 for(q=0;q<rows.length;q++){var ring=[];for(k=0;k<seg;k++){var an=k/seg*Math.PI*2+seed*3+q*.4,w=rows[q][1]*(.82+hash(seed*31+q*7+k)*.36);ring.push([c[0]+Math.cos(an)*rx*w,c[1]+rows[q][0]*ry,c[2]+Math.sin(an)*rz*w])}rings.push(ring)}
 var top=[c[0],c[1]+ry,c[2]];
 for(k=0;k<seg;k++){var k2=(k+1)%seg,an=k/seg*Math.PI*2+seed*3,lit=.78+.25*(.5+.5*Math.cos(an-.4));
  qd(A,rings[0][k],rings[0][k2],rings[1][k2],rings[1][k],sh(col,lit*.8),mat);
  qd(A,rings[1][k],rings[1][k2],rings[2][k2],rings[2][k],sh(col,lit),mat);
  tri(A,rings[2][k],rings[2][k2],top,sh(col,lit*1.08),mat)}
}
/* Laubbaum (Ferne/Fallback): Stamm + runde Blattkuppen */
function fanTree(A,p,sc,seed){
 boxY(A,[p[0],p[1]+1.6*sc,p[2]],.17*sc,1.6*sc,.17*sc,seed*3,[.42,.28,.16],FAN_MAT_WOOD);
 var cols=[[.2,.38,.13],[.24,.42,.15],[.17,.34,.12]];
 [[0,3.5,0,1.7,1.35],[.9,3.2,.4,1.15,.95],[-.8,3.9,-.4,1.15,1.0]].forEach(function(b,i){
  fanBlob(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,b[3]*sc,cols[(i+Math.floor(seed*11))%3],FAN_MAT_LEAF,seed+i*.37);
 });
}
/* Nadelbaum-Fallback: Quaternius-LOD-Mesh (32b), sonst gestaffelte Füllkronen */
function fanPineSimple(A,p,sc){
 boxY(A,[p[0],p[1]+.7*sc,p[2]],.11*sc,.7*sc,.11*sc,0,[.36,.24,.14],FAN_MAT_WOOD);
 var cols=[[.2,.46,.18],[.24,.5,.2],[.18,.42,.16]];
 [[0,1.0,1.15,1.6],[0,2.1,.9,1.35],[0,3.0,.62,1.15],[0,3.7,.38,.85]].forEach(function(b,i){
  octaFan(A,[p[0],p[1]+b[1]*sc,p[2]],b[2]*sc,b[3]*sc,cols[i%3],FAN_MAT_LEAF);
 });
}
function fanPineLodMesh(A,p,sc,kind){
 var lod=typeof FAN_PINE_LOD!=='undefined'&&FAN_PINE_LOD[kind||'pine1'];
 if(!lod){fanPineSimple(A,p,sc);return}
 var h=5.1*(sc||1),bark=lod.bark,leaf=lod.leaf,i;
 var bc=[.38,.25,.14],lc=[.2,.36,.14];
 for(i=0;i<bark.length;i+=9)tri(A,
  [p[0]+bark[i]*h,p[1]+bark[i+1]*h,p[2]+bark[i+2]*h],
  [p[0]+bark[i+3]*h,p[1]+bark[i+4]*h,p[2]+bark[i+5]*h],
  [p[0]+bark[i+6]*h,p[1]+bark[i+7]*h,p[2]+bark[i+8]*h],bc,FAN_MAT_WOOD);
 for(i=0;i<leaf.length;i+=9)tri(A,
  [p[0]+leaf[i]*h,p[1]+leaf[i+1]*h,p[2]+leaf[i+2]*h],
  [p[0]+leaf[i+3]*h,p[1]+leaf[i+4]*h,p[2]+leaf[i+5]*h],
  [p[0]+leaf[i+6]*h,p[1]+leaf[i+7]*h,p[2]+leaf[i+8]*h],lc,FAN_MAT_LEAF);
}
function fanPine(A,p,sc,seed,far){
 var kind=(seed===3||(typeof seed==='number'&&seed>=.5&&seed!==1))?'pine3':'pine1';
 fanPineLodMesh(A,p,sc,kind);
}
function fanBush(A,p,sc,seed){
 [[0,.25,0,.65,.42],[.4,.18,.2,.42,.3]].forEach(function(b,i){
  fanBlob(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,b[3]*sc,i?[.22,.36,.13]:[.18,.32,.12],FAN_MAT_LEAF,(seed||0)+i*.5);
 });
}
function fanFern(A,p,sc){
 var col=[.2,.36,.12],h=.4*sc,w=.55*sc;
 qd(A,[p[0]-w,p[1],p[2]],[p[0]+w,p[1],p[2]],[p[0]+w*.3,p[1]+h,p[2]],[p[0]-w*.3,p[1]+h,p[2]],col,FAN_MAT_LEAF);
 qd(A,[p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],[p[0],p[1]+h,p[2]+w*.3],[p[0],p[1]+h,p[2]-w*.3],sh(col,1.08),FAN_MAT_LEAF);
}
function fanRock(A,p,sc,seed,red){
 var c=red?[.78,.42,.26]:[.58,.52,.46];
 fanBlob(A,[p[0],p[1]+.25*sc,p[2]],.6*sc+seed*.2,.45*sc,.5*sc,c,FAN_MAT_ROCK,seed);
}
/* Kaktus als runder, gerippter Säulenstamm mit Armen */
function fanColm(A,c,r0,h,g){
 var n=6,k;for(k=0;k<n;k++){var a0=k/n*6.283,a1=(k+1)/n*6.283,x0=Math.cos(a0)*r0,z0=Math.sin(a0)*r0,x1=Math.cos(a1)*r0,z1=Math.sin(a1)*r0,l=.75+.3*(.5+.5*Math.cos(a0-.4));
  qd(A,[c[0]+x0,c[1],c[2]+z0],[c[0]+x1,c[1],c[2]+z1],[c[0]+x1*.9,c[1]+h,c[2]+z1*.9],[c[0]+x0*.9,c[1]+h,c[2]+z0*.9],sh(g,l),FAN_MAT_LEAF);
  tri(A,[c[0]+x0*.9,c[1]+h,c[2]+z0*.9],[c[0]+x1*.9,c[1]+h,c[2]+z1*.9],[c[0],c[1]+h+r0*.8,c[2]],sh(g,l*1.1),FAN_MAT_LEAF)}
}
function fanCactus(A,p,sc){
 var g=[.24,.4,.22];
 fanColm(A,p,.15*sc,1.8*sc,g);
 boxY(A,[p[0]+.28*sc,p[1]+.95*sc,p[2]],.2*sc,.08*sc,.08*sc,0,sh(g,.9),FAN_MAT_LEAF);
 fanColm(A,[p[0]+.46*sc,p[1]+.9*sc,p[2]],.1*sc,.55*sc,g);
 boxY(A,[p[0]-.24*sc,p[1]+.7*sc,p[2]],.16*sc,.07*sc,.07*sc,0,sh(g,.85),FAN_MAT_LEAF);
 fanColm(A,[p[0]-.38*sc,p[1]+.65*sc,p[2]],.085*sc,.4*sc,g);
}
function fanCliff(A,p,a,sc,seed){
 /* Rote Canyon-Wand mit echter Tiefe: Hinterwand, Vorsprünge, Nischen und Seitenflächen */
 var cs=Math.cos(a),sn=Math.sin(a),W=(8.5+seed*4.8)*sc,H=(7.2+seed*5.4)*sc,lean=1.55+seed*.9;
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 var col0=[.92,.38,.18],col1=[.72,.26,.10],col2=[.98,.52,.28],col3=[.55,.18,.08],col4=[.84,.32,.14];
 function face(x0,y0,z0,x1,y1,z1,x2,y2,z2,x3,y3,z3,col){qd(A,P(x0,y0,z0),P(x1,y1,z1),P(x2,y2,z2),P(x3,y3,z3),col,FAN_MAT_ROCK)}
 var segs=8,i,prof=[];
 for(i=0;i<=segs;i++){
  var t=i/segs,x=W*(-.5+t),jag=(hash(seed*9+i)-.5)*W*.07;
  var niche=hash(seed*5+i)>.42?1.6+hash(seed*6+i)*1.3:.15+hash(seed*7+i)*.3;
  var butt=hash(seed*11+i)>.48?-(1.1+hash(seed*12+i)*1.4):-(.15+hash(seed*13+i)*.35);
  var hj=H*(0.88+hash(seed*4+i)*.16);
  prof.push({x:x+jag,h:hj,zBack:3.6+hash(seed*3+i)*.7+lean*.4,zMid:1.55+niche*.45+lean*.25,zFront:.05+butt+hash(seed+i)*.3});
 }
 for(i=0;i<segs;i++){
  var a0=prof[i],a1=prof[i+1],cB=i%2?col3:sh(col3,.9);
  face(a0.x,0,a0.zBack,a1.x,0,a1.zBack,a1.x,a1.h,a1.zBack+.2,a0.x,a0.h,a0.zBack+.2,cB);
 }
 for(i=0;i<segs;i++){
  var a0=prof[i],a1=prof[i+1],cM=[col1,col0,col4][i%3],cF=[col0,col2,col1][i%3];
  face(a0.x,0,a0.zMid,a1.x,0,a1.zMid,a1.x,a1.h*.92,a1.zMid+.1*lean,a0.x,a0.h*.92,a0.zMid+.1*lean,cM);
  face(a0.x,0,a0.zFront,a1.x,0,a1.zFront,a1.x,a1.h*.78,a1.zFront+lean*.15,a0.x,a0.h*.78,a0.zFront+lean*.15,cF);
  face(a0.x,0,a0.zFront,a0.x,0,a0.zMid,a0.x,a0.h*.85,a0.zMid,a0.x,a0.h*.78,a0.zFront,sh(cF,.82));
  face(a1.x,0,a1.zMid,a1.x,0,a1.zFront,a1.x,a1.h*.78,a1.zFront,a1.x,a1.h*.85,a1.zMid,sh(cM,.78));
  face(a0.x,0,a0.zMid,a0.x,0,a0.zBack,a0.x,a0.h,a0.zBack,a0.x,a0.h*.92,a0.zMid,sh(col3,.95));
 }
 for(i=1;i<=7;i++){
  var y=H*(i/8.4),band=i%2?col1:col0;if(i%3===0)band=col2;
  for(var k=0;k<segs;k++){
   var p0=prof[k],p1=prof[k+1],z0=p0.zFront+.08+i*.04,z1=p1.zFront+.08+i*.04;
   face(p0.x*.96,y,z0,p1.x*.96,y,z1,p1.x*.9,y+.14*sc,z1+.12,p0.x*.9,y+.14*sc,z0+.12,band);
  }
 }
 for(i=0;i<segs;i++){
  var a0=prof[i],a1=prof[i+1],oh=.35+hash(seed*14+i)*.45;
  face(a0.x,a0.h*.78,a0.zFront,a1.x,a1.h*.78,a1.zFront,a1.x,a1.h+oh*.2,a1.zFront-oh,a0.x,a0.h+oh*.2,a0.zFront-oh,col2);
  face(a0.x,a0.h+oh*.2,a0.zFront-oh,a1.x,a1.h+oh*.2,a1.zFront-oh,a1.x,a1.h*.05,a1.zBack,a0.x,a0.h*.05,a0.zBack,col3);
 }
 if(FAN3.st===2&&FAN3._ok)return;
 for(i=0;i<11;i++){
  var rx=(hash(seed*7+i)-.5)*W*.9,rz=.35+hash(seed*8+i)*1.8,rs=.18+hash(seed*5+i)*.4;
  fanBlob(A,P(rx,rs*.3,rz),rs*1.3,rs*.9,rs*1.1,cmix(col0,col1,hash(seed*3+i)),FAN_MAT_ROCK,seed+i);
 }
 for(i=0;i<4;i++){
  var bx=(hash(seed*11+i)-.5)*W*.7,bz=.4+hash(seed*12+i)*1.2;
  fanBush(A,P(bx,0,bz),.35+hash(seed*13+i)*.35,hash(seed*14+i));
 }
}
var _spr3_fan=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(!isFanGfx(r))return _spr3_fan(A,r,i,so,O,water,hgt);
 var t=so.t;
 if(t==='fence'||t==='rail'||t==='pole'||t==='snowpole'||t==='wall'||t==='lamp'||t==='guard'||t==='sign'||t==='km')return;
 var x=so.x,C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 if(t==='house'||t==='chalet'){boxY(A,[p[0],p[1]+.02,p[2]],2.4,.02,2.0,a,[.18,.16,.12],FAN_MAT_AUTO);fanHouse(A,p,a,t,h,hash(i*31+7));return}
 if(t==='guard'){fanGuard(A,p,a);return}
 if(t==='car'){boxY(A,[p[0],p[1]+.015,p[2]],1.0,.015,1.9,a,[.12,.12,.12],FAN_MAT_AUTO);if(typeof car16119==='function')car16119(A,p,a,h);return}
 if(t==='sign'){if(typeof sign16119==='function')sign16119(A,p,a);return}
 /* Nahe Sträucher/Farne/Felsen = FAN3-GLTF (keine Octaeder-/Box-Füllung vor der Kamera) */
 if(t==='bush'||t==='fern'){
  if(FAN3.st===2&&FAN3._ok&&Math.abs(so.x||0)<13)return;
  if(t==='bush')fanBush(A,p,so.sc||1,h);else fanFern(A,p,so.sc||1);return
 }
 /* Bäume: nahe Nadelbäume = Quaternius-FAN3 (kein Doppelzug mit RawShader-Füllkronen) */
 if(t==='tree'||t==='pine'){
  if(G.i11&&!(r&&isFanGfx(r)))return;
  if(FAN3.st===2&&FAN3._ok&&Math.abs(so.x||0)<15)return;
  if(t==='tree'&&FAN3.st===2&&FAN3._ok){fanPine(A,p,(so.sc||1)*.9,h<.5?1:3,true);return}
  if(t==='tree')fanTree(A,p,so.sc||1,h);else fanPine(A,p,so.sc||1,so.var||(h<.5?1:3),Math.abs(so.x||0)>11);return
 }
 if(t==='rock'||t==='rockred'){
  if(FAN3.st===2&&FAN3._ok&&Math.abs(so.x||0)<13)return;
  if(FAN3.st===2&&FAN3._ok)return;
  fanRock(A,p,so.sc||1,h,t==='rockred');return
 }
 if(t==='cactus'){if(Math.abs(so.x||0)<8)fanCactus(A,p,(so.sc||1)*.9,h);return}
 if(t==='cliff'){fanCliff(A,p,a,so.sc||1,h);return}
 return _spr3_fan(A,r,i,so,O,water,hgt);
};

var _buildChunk_fan=buildChunk;
buildChunk=function(r,c){
 /* Fantasie immer eigener Chunk – auch bei q3d=1 (sonst spr=false → keine Bäume und i11-Kegel sind geleert) */
 if(!isFanGfx(r))return _buildChunk_fan(r,c);
 fanLoadTex();
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,desert=bg==='desert',far=c3(th.far);
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])];
 /* helleres Grau für Asphalt; Canyon: kein weisser Bordstein (wirkte wie Brett-Geländer) */
 var rd0=[.42,.43,.44],rd1=[.38,.39,.4],ln=[.95,.95,.95];
 /* Wald: Kante/Rumble dunkelgrau – keine weissen Brett-Optik am Fahrbahnrand */
 var rb0=desert?[.62,.42,.30]:[.42,.43,.41],rb1=desert?[.72,.38,.24]:[.38,.39,.37];
 var edge=desert?[.48,.46,.44]:[.34,.35,.34],walk0=[.62,.61,.58],walk1=[.55,.54,.52];
 function hgt(o,i){return terrHgt1651(r,o,i)}
 var XS=[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6.2,-5.4,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,5.4,6.2,10,14,20,28,40,60,85,120,180,260,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function qdm(a,b,c,d,col,mat){tri(A,a,b,c,col,mat);tri(A,a,c,d,col,mat)}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.03-.015,vil=fanVillage(r,i);
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,dy=0,mat=FAN_MAT_AUTO;
   if(am<3.45){col=[rd0[0]+grain,rd0[1]+grain,rd0[2]+grain];dy=.006;mat=FAN_MAT_ROAD}
   else if(am<3.62){col=desert?edge:rd1;dy=0;mat=FAN_MAT_ROAD}
   else if(am<3.7){col=rd1;mat=FAN_MAT_ROAD}
   else if(am<4.1){col=desert?(alt?rb0:rb1):sd[alt];dy=0;mat=desert?FAN_MAT_ROAD:FAN_MAT_GRASS}
   /* kein heller Walk-Tile-Streifen (wirkte wie weisse Bretter am Fahrbahnrand) */
   else if(am<5.4){col=desert?cmix(sd[alt],[.72,.48,.32],.2):sd[alt];dy=0;mat=FAN_MAT_GRASS}
   else if(am<6.2){col=sd[alt];mat=FAN_MAT_GRASS}
   else if(am<14){col=gr[alt];var v=(fbm2(i*.08,m*.08)-.5)*.18;col=[col[0]+v*.5,col[1]+v,col[2]+v*.4];
    if(!desert&&am>6){var bn=fbm2(i*.15+m*.2,m*.12);if(bn>.45)col=cmix(col,[.14,.38,.12],(bn-.45)*1.4)}
    if(desert){var rn=fbm2(i*.12,m*.1);if(rn>.5)col=cmix(col,[.62,.36,.22],(rn-.5)*1.3)}
    mat=FAN_MAT_GRASS}
   else{var tt=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,tt);
    if(am>55)col=cmix(col,far,.18+clamp((am-55)/160,0,.4));
    mat=desert?FAN_MAT_ROCK:FAN_MAT_GRASS}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   qdm(p0,p1,p2,p3,col,mat);return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  if(alt){
   qdm(XP(i,-.1,.015),XP(i,.1,.015),XP(j,.1,.015),XP(j,-.1,.015),ln,FAN_MAT_ROAD);
   /* Keine gestrichelten Randkanten – wirkten wie dunkle Balken auf dem Asphalt */}
  /* Sprites immer (auch Low-Quality); bei spr=false Unterholz ausdünnen */
  {var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx==null){spr3(A,r,i,sp[q],O,false,hgt);continue}
   if(ty==='fence'||ty==='rail'||ty==='pole'||ty==='snowpole'||ty==='wall'||ty==='lamp')continue;
   if(ty==='guard'||ty==='fence'||ty==='rail'||ty==='lamp')continue;
   if(!G.spr&&(ty==='fern'||ty==='bush')&&hash(i*11+q)>.35)continue;
   if(!G.spr&&(ty==='pine'||ty==='tree')&&(i+q)&1)continue;
   var asx=Math.abs(sx),limS=sx<0?cutL:cutR;
   var roadProp=ty==='car'||ty==='sign';
   var houseLike=ty==='house'||ty==='chalet'||ty==='cliff';
   if(houseLike&&ty!=='cliff'&&asx<10)continue;
   if(roadProp){
    var cx=terrClamp1651(r,i,sx);if(Math.abs(cx)<4.5)continue;
    if(Math.abs(cx-sx)>.8)sx=cx+(sx<0?-0.2:0.2);
    if(Math.abs(sx)<4.6)continue;
    if(ty==='car'&&typeof R!=='undefined'&&R){
     var di=Math.floor((R.s||0)/SEG),dn=((i-di)%r.n+r.n)%r.n;if(dn>r.n/2)dn=r.n-dn;
     if(dn<4||Math.abs(sx)<6.6)continue}
    spr3(A,r,i,{t:ty,x:sx,sc:sp[q].sc,hi:sp[q].hi,var:sp[q].var},O,false,hgt);continue}
   if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01)continue;
   if(houseLike&&ty!=='cliff'){if(asx>limS+2&&limS<12)continue}
   else if(ty!=='cliff'&&asx>limS-1)continue;
   if(ty!=='cliff'&&houseOnOtherRoad1651(r,i,sx,houseLike?14:8))continue;
   spr3(A,r,i,sp[q],O,false,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};

var _buildInst11_fan=buildInst11;
buildInst11=function(r){
 _buildInst11_fan(r);
 if(!isFanGfx(r)||!G.i11||!G.i11.bk)return;
 var o=G.i11,desert=r.theme.bg==='desert',hgt=terr11(r),N=r.n,nC=o.nC;
 /* i11-Kegel/Zäune/moosgrüne Felsen weg – Wald/Canyon nutzen GLTF + fan*-Meshes */
 for(var c=0;c<nC;c++){var b=o.bk[c];if(!b)continue;b.sh.length=0;b.fence.length=0;b.bush.length=0;b.pine.length=0;b.tree.length=0;b.rock.length=0;b.grass.length=0}
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){
  if(desert)return;
  /* weiche Schattenflecken unter dem Waldrand; Vegetation kommt als GLTF */
  if(i%3===0){var tx=sd*(9+hash(i*4.3+sd)*6);if(Math.abs(terrClamp1651(r,i,tx)-tx)<=.01&&!houseOnOtherRoad1651(r,i,tx,8)){var C=rpos(r,i),R0=rright(r,i);o.bk[Math.min(nC-1,Math.floor(i/CH))].sh.push(C[0]+R0[0]*tx,C[1]+hgt(tx,i),C[2]+R0[2]*tx,hash(i)*6.28,1,2.4,2.1,0)}}
 })}
 o.visKey=null;
 if(o.mesh){['fence','bush','pine','tree','rock','grass'].forEach(function(k){if(o.mesh[k])o.mesh[k].cnt=0})}
};

var _drawBuf_fan=drawBuf;
drawBuf=function(o,M,tint){
 if(FAN.ready&&FAN.mats&&typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)){
  var u=t3U();u.uM=M;u.uTint=tint||[1,1,1];u.uSun=SUN10||[0.45,0.9,0.28];u.uTex=1;
  u.uDesert=R.route.theme&&R.route.theme.bg==='desert'?1:0;
  if(FAN.tex.asp)u.uAsp=FAN.tex.asp;if(FAN.tex.aspN)u.uAspN=FAN.tex.aspN;if(FAN.tex.aspR)u.uAspR=FAN.tex.aspR;
  if(FAN.tex.grass)u.uGrass=FAN.tex.grass;if(FAN.tex.grassN)u.uGrassN=FAN.tex.grassN;
  if(FAN.tex.roof)u.uRoof=FAN.tex.roof;if(FAN.tex.plas)u.uPlas=FAN.tex.plas;if(FAN.tex.wood)u.uWood=FAN.tex.wood;
  if(FAN.tex.leaf)u.uLeaf=FAN.tex.leaf;if(FAN.tex.rock)u.uRock=FAN.tex.rock;if(FAN.tex.rockN)u.uRockN=FAN.tex.rockN;if(FAN.tex.sand)u.uSand=FAN.tex.sand;
  if(FAN.tex.pineL)u.uPineL=FAN.tex.pineL;if(FAN.tex.pineB)u.uPineB=FAN.tex.pineB;if(FAN.tex.treeL)u.uTreeL=FAN.tex.treeL;
  if(FAN.tex.bushL)u.uBushL=FAN.tex.bushL;if(FAN.tex.rockRed)u.uRockRed=FAN.tex.rockRed;if(FAN.tex.tuft)u.uTuft=FAN.tex.tuft;
  var ghost=u.uA<0.999;
  if(!ghost)u.uA=1;
  t3Push(o.geo,ghost?FAN.mats.ghost:FAN.mats.main,u);return;
 }
 return _drawBuf_fan(o,M,tint);
};

/* --- GLTF MeshStandard-Overlay (Quaternius/Poly-Haven) ---
   Echte Quaternius-Nadelbäume als Second-Pass (nahe); RawShader liefert dichte Füllkronen. */
var FAN3_ENABLE=1;
function fan3Kick(){if(!FAN3_ENABLE||FAN3.st||!window.THREE||!G||!G.ok)return;FAN3.st=1;fan3Load()}
function fan3LoadTexMaps(TH,done){
 if(FAN3.texReady){done();return}
 var loader=new TH.TextureLoader(),base='./assets/models/quaternius/textures/',need=0,got=0;
 FAN3.tex={};
 function one(key,file,srgb){
  need++;
  loader.load(base+file,function(t){
   if(srgb!==false)t.colorSpace=TH.SRGBColorSpace;
   t.wrapS=t.wrapT=TH.RepeatWrapping;t.anisotropy=4;
   FAN3.tex[key]=t;got++;if(got>=need){FAN3.texReady=1;done()}
  },undefined,function(){got++;if(got>=need){FAN3.texReady=1;done()}});
 }
 one('pineBark','pine_bark.jpg');one('pineLeaves','pine_leaves.png');
 one('treeBark','tree_bark.jpg');one('treeLeaves','tree_leaves.png');
 one('mapleBark','maple_bark.jpg');one('mapleLeaves','maple_leaves.png');
 one('birchBark','birch_bark.jpg');one('birchLeaves','birch_leaves.png');
 one('bushLeaves','bush_leaves.png');one('grassTuft','grass_tuft.png');
 one('rocks','rocks.jpg');one('rocksRed','rocks_red.jpg');one('rocksMoss','rocks_moss.jpg');
 if(!need){FAN3.texReady=1;done()}
}
function fan3Paint(root,TH){
 var T=FAN3.tex||{};
 root.traverse(function(o){
  if(!o.isMesh)return;
  o.castShadow=true;o.receiveShadow=true;
  var mats=Array.isArray(o.material)?o.material:[o.material];
  mats.forEach(function(m){
   if(!m)return;
   /* Quaternius-Namen: PineTree_Leaves / Bush_Leaves – «leaves» enthält nicht «leaf» */
   var n=((m.name||'')+' '+(o.name||'')).toLowerCase();
   m.metalness=Math.min(m.metalness||0.05,0.08);m.roughness=Math.max(m.roughness||0.7,0.75);
   m.side=TH.DoubleSide;m.toneMapped=true;
   if(m.map){m.map.colorSpace=TH.SRGBColorSpace;m.metalness=0;m.roughness=1;m.metalnessMap=null;m.roughnessMap=null;if(m.alphaTest)m.alphaTest=.35;if(m.color){if(/fern/.test(n))m.color.setRGB(1.1,1.8,.8);else m.color.setRGB(1.5,1.5,1.4)}m.needsUpdate=true;return}
   /* Grass_Large hat keine UVs: Verlauf über die Halmhöhe legen */
   if(!o.geometry.attributes.uv){var P=o.geometry.attributes.position,uvA=new Float32Array(P.count*2);o.geometry.computeBoundingBox();var gb=o.geometry.boundingBox,ax='y';
    for(var vi=0;vi<P.count;vi++){var vv=ax==='z'?P.getZ(vi):P.getY(vi);uvA[vi*2]=.5;uvA[vi*2+1]=clamp((vv-gb.min[ax])/Math.max(1e-6,gb.max[ax]-gb.min[ax]),.02,.98)}
    o.geometry.setAttribute('uv',new TH.BufferAttribute(uvA,2))}
   function setMap(tex,cut){
    if(!tex)return;m.map=tex;m.map.colorSpace=TH.SRGBColorSpace;m.needsUpdate=true;
    if(cut){m.alphaTest=.28;m.transparent=false;m.depthWrite=true}
   }
   if(/leav|leaf|twig|bush|grass|plant|fern|flower|foliage/.test(n)){
    if(/pine|fir/.test(n))setMap(T.pineLeaves,1);
    else if(/maple/.test(n))setMap(T.treeLeaves||T.mapleLeaves,1);
    else if(/birch/.test(n))setMap(T.birchLeaves,1);
    else if(/grass/.test(n))setMap(T.grassTuft||T.bushLeaves,1);
    else if(/bush|plant|flower/.test(n))setMap(T.bushLeaves||T.grassTuft,1);
    else setMap(T.treeLeaves||T.pineLeaves,1);
    if(m.color)m.color.setRGB(1,1,1);
    if(/maple/.test(n)&&m.color)m.color.setRGB(.5,.66,.42);
    if(/bush/.test(n)&&m.color)m.color.setRGB(.62,.72,.45);
    /* Plant_1 nutzt nur eine Ecke des UV-Raums – ohne Cutout und mit deckender Grüntextur */
    if(/plant/.test(n)){setMap(T.grassTuft,0);if(m.color)m.color.setRGB(.85,1.15,.65);m.alphaTest=0}
    if(/grass/.test(n)){if(m.color)m.color.setRGB(1.25,1.45,.95);m.alphaTest=0}
    if(m.alphaTest)m.alphaTest=.4;
   }else if(/bark|trunk|wood/.test(n)){
    if(/pine|fir/.test(n))setMap(T.pineBark,0);
    else if(/maple/.test(n))setMap(T.mapleBark,0);
    else if(/birch/.test(n))setMap(T.birchBark,0);
    else setMap(T.treeBark||T.pineBark,0);
   }else if(/rock|cliff|stone/.test(n)){
    setMap(T.rocksRed||T.rocks,0);m.roughness=0.95;if(m.color)m.color.setRGB(1,1,1);
   }
  });
 });
}
function fan3Load(){
 var TH=window.THREE;
 try{
  import('./vendor/jsm/loaders/GLTFLoader.js').then(function(mod){
   fan3LoadTexMaps(TH,function(){
    var Loader=mod.GLTFLoader,loader=new Loader(),base='./assets/models/';
    /* Nur leichte Props im MeshStandard-Overlay (grosse Baeume = RawShader fanTree/fanPine) */
    var jobs=[
     ['pine','quaternius/PineTree_1.glb',1.85],
     ['pine2','quaternius/PineTree_3.glb',1.95],
     ['maple','quaternius/MapleTree_1.glb',1.0],
     ['bushQ','quaternius/Bush.glb',1.25],
     ['bushS','quaternius/Bush_Small.glb',1.15],
     ['grassQ','quaternius/Grass_Large.glb',1.4],
     ['plant','quaternius/Plant_1.glb',1.25],
     ['rockQ','quaternius/Rock_1.glb',1.4],
     ['rockQ2','quaternius/Rock_3.glb',1.3],
     ['fern','fern_02/fern_02_1k.gltf',1.35],
     ['shrub','shrub_03/shrub_03_1k.gltf',1.2],
     ['shrub2','shrub_04/shrub_04_1k.gltf',1.15],
     ['rock','rock_09/rock_09_1k.gltf',1.35],
     ['cliff','rock_face_01/rock_face_01_1k.gltf',1.15],
     ['cliff2','rock_face_02/rock_face_02_1k.gltf',1.15]
    ];
    var left=jobs.length,ok=0;
    jobs.forEach(function(J){
     loader.load(base+J[1],function(g){
      var root=g.scene||g.scenes[0];
      if(J[0]==='fern'&&root.children.length>1){var one=root.children[0];one.position.set(0,0,0);root=new TH.Group();root.add(one)}
      fan3Paint(root,TH);
      if(J[0]==='bushQ')fan3Thin(root,TH);
      /* Quaternius-FBX→GLB liegt oft Z-oben; Overlay und Strasse sind Y-oben */
      var half=1,minY=0,scUse=J[2];
      try{
       root.updateMatrixWorld(true);
       var bb=new TH.Box3().setFromObject(root),sy=bb.max.y-bb.min.y,sz=bb.max.z-bb.min.z,sx=bb.max.x-bb.min.x;
       /* Quaternius-Meshes sind lokal Y-oben; die Node-Rotation des Exports wieder aufheben.
          Poly-Haven-Modelle bleiben unverändert (flache Felsen würden sonst hochkant stehen). */
       if(J[1].indexOf('quaternius/')===0){var nd=root;root.traverse(function(o){if(nd===root&&o!==root&&Math.abs(Math.abs(o.rotation.x)-Math.PI/2)<.1)nd=o});
        if(nd!==root){root.rotation.x=-nd.rotation.x;root.updateMatrixWorld(true);bb.setFromObject(root);sy=bb.max.y-bb.min.y;sz=bb.max.z-bb.min.z;sx=bb.max.x-bb.min.x}}
       half=Math.max(sx,sz)*.5;minY=bb.min.y;
       /* rock_09 liegt in Metern, ist aber nur ~14 cm gross */
       var dim=Math.max(sx,sy,sz);
       if(J[0]==='rock'&&dim>0&&dim<.45)scUse=1.15/dim;
      }catch(eU){}
      FAN3.tpl[J[0]]={root:root,sc:scUse,half:half,minY:minY};
      /* Wüsten- und Waldvariante derselben Modelle */
      if(J[0]==='bushQ'||J[0]==='grassQ')FAN3.tpl[J[0]+'D']=fan3Variant(FAN3.tpl[J[0]],fan3DryTex(J[0]==='bushQ'?'bushLeaves':'grassTuft'),J[0]==='grassQ'?[1.05,.85,.3]:[.78,.78,.22]);
      if(J[0]==='rockQ'||J[0]==='rockQ2')FAN3.tpl[J[0]+'W']=fan3Variant(FAN3.tpl[J[0]],(FAN3.tex||{}).rocksMoss,[2.2,2.2,2.0]);
      FAN3.lastI=-999;
      ok++;left--;
      /* Nadelbäume zuerst nutzbar – nicht auf alle Cliffs warten */
      if((J[0]==='pine'||J[0]==='pine2')&&FAN3.st<2){
       FAN3.st=2;fan3EnsureScene();dlog('Fantasie-GLTF Nadelbaum bereit');
       /* Chunks neu bauen: nahe RawShader-Nadelbäume weglassen (FAN3 übernimmt) */
       try{if(G&&G.chunks&&typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)){Object.keys(G.chunks).forEach(function(k){try{t3Free(G.chunks[k].buf)}catch(e){}});G.chunks={};G.key=''}}catch(e){}
      }
      if(left<=0){FAN3.st=ok?2:3;dlog('Fantasie-GLTF '+ok+'/'+jobs.length);fan3EnsureScene()}
     },undefined,function(){left--;if(left<=0){FAN3.st=ok?2:3;dlog('Fantasie-GLTF teilweise '+ok)}});
    });
   });
  }).catch(function(e){FAN3.st=3;dlog('GLTFLoader: '+(e&&e.message))});
 }catch(e){FAN3.st=3}
}
/* Busch-Karten ausdünnen: alle 400 Blattkarten übereinander wirken wie ein geschlossener Hügel */
function fan3Thin(root,TH){
 root.traverse(function(o){
  if(!o.isMesh||!o.geometry.index)return;
  var g=o.geometry,P=g.attributes.position,I=g.index.array;
  if(P.count%4||I.length!==P.count/4*6)return;
  var out=[];
  for(var c=0;c<I.length;c+=6){var b=Math.floor(I[c]/4)*4;if(hash(b*.173+1)>.16)continue;
   var cx=0,cy=0,cz=0,k;for(k=0;k<4;k++){cx+=P.getX(b+k)/4;cy+=P.getY(b+k)/4;cz+=P.getZ(b+k)/4}
   for(k=0;k<4;k++)P.setXYZ(b+k,cx+(P.getX(b+k)-cx)*.8,cy+(P.getY(b+k)-cy)*.8,cz+(P.getZ(b+k)-cz)*.8);
   for(k=0;k<6;k++)out.push(I[c+k])}
  P.needsUpdate=true;g.setIndex(out);g.computeBoundingBox();g.computeBoundingSphere();
 });
}
/* Wüstenpflanzen: Blatt-Textur entsättigen, Tönung allein bliebe knallgrün */
function fan3DryTex(key){
 var T=FAN3.tex||{},src=T[key];
 if(!src||!src.image)return null;
 if(T[key+'Dry'])return T[key+'Dry'];
 try{var im=src.image,c=document.createElement('canvas');c.width=im.width;c.height=im.height;var g=c.getContext('2d');g.drawImage(im,0,0);
  var d=g.getImageData(0,0,c.width,c.height),a=d.data;
  for(var k=0;k<a.length;k+=4){var l=Math.min(255,40+Math.max(a[k],a[k+1],a[k+2])*.85);a[k]=l;a[k+1]=l*.97;a[k+2]=l*.9}
  g.putImageData(d,0,0);var TH=window.THREE,t=new TH.CanvasTexture(c);t.colorSpace=TH.SRGBColorSpace;t.wrapS=t.wrapT=TH.RepeatWrapping;t.flipY=src.flipY;
  return T[key+'Dry']=t}catch(e){return null}
}
function fan3Variant(t,map,tint){
 var root=t.root.clone(true);
 root.traverse(function(o){if(!o.isMesh||Array.isArray(o.material))return;var m=o.material.clone();if(map)m.map=map;m.color.setRGB(tint[0],tint[1],tint[2]);o.material=m});
 return {root:root,sc:t.sc,half:t.half,minY:t.minY};
}
function fan3EnsureScene(){
 if(!window.THREE||!G||!G.ok||FAN3.group)return;
 var TH=window.THREE;
 FAN3.group=new TH.Group();
 FAN3.amb=new TH.AmbientLight(0xfff6ea,0.64);
 FAN3.light=new TH.DirectionalLight(0xfff1d8,1.38);
 FAN3.light.position.set(38,72,22);
 FAN3.light.castShadow=true;
 FAN3.light.shadow.mapSize.set(1024,1024);
 FAN3.light.shadow.camera.near=1;FAN3.light.shadow.camera.far=180;
 FAN3.light.shadow.camera.left=-60;FAN3.light.shadow.camera.right=60;
 FAN3.light.shadow.camera.top=60;FAN3.light.shadow.camera.bottom=-60;
 FAN3.light.shadow.bias=-0.0008;
 FAN3.group.add(FAN3.amb);FAN3.group.add(FAN3.light);
 FAN3.placed=[];
}
function fan3Clear(){
 if(!FAN3.placed)return;
 /* Geometrie teilen mit Templates – nicht disposen */
 FAN3.placed.forEach(function(m){if(m.parent)m.parent.remove(m)});
 FAN3.placed=[];if(FAN3.group)while(FAN3.group.children.length>2)FAN3.group.remove(FAN3.group.children[FAN3.group.children.length-1]);
}
function fan3Pick(kinds,seed){
 var o=seed==null?0:Math.floor(seed*kinds.length)%kinds.length;
 for(var i=0;i<kinds.length;i++){var k=kinds[(i+o)%kinds.length];if(FAN3.tpl[k])return k}
 return null;
}
function fan3Sync(r,cam){
 if(FAN3.st!==2||!r||!isFanGfx(r))return;
 fan3EnsureScene();
 if(!FAN3.group)return;
 var meI=Math.floor(mod(typeof R!=='undefined'&&R?R.s:0,r.len||r.n*SEG)/SEG)%r.n;
 if(FAN3.rid===r.id&&Math.abs(meI-FAN3.lastI)<2&&FAN3.placed.length)return;
 FAN3.rid=r.id;FAN3.lastI=meI;FAN3.gen=(FAN3.gen||0)+1;fan3Clear();
 var desert=r.theme.bg==='desert',low=S.q3d===1||(S.q3d===0&&G.lvl>=3),hi=S.q3d===2;
 var rad=low?48:(hi?110:78),nMax=low?55:(hi?260:140),n=0;
 function add(kind,i,x,scMul,sy,along){
  var tpl=FAN3.tpl[kind];if(!tpl||n>=nMax)return;
  try{
   if(Math.abs(terrClamp1651(r,i,x)-x)>.01||houseOnOtherRoad1651(r,i,x,4.4))return;
   var C=rpos(r,i),R0=rright(r,i),j=(i+1)%r.n,C1=rpos(r,j),al=along||0;
   var m=new window.THREE.Object3D();m.userData.kind=kind;
   var yaw=hash(i*9+x)*6.283;
   /* Yaw nach der Z-up-Korrektur: Euler XYZ würde die GLTF sonst wieder kippen */
   var uprightX=tpl.root.rotation.x;
   m.rotation.order='YXZ';
   m.rotation.x=uprightX;
   m.rotation.y=yaw;
   var s=(scMul||1)*tpl.sc;
   if(kind==='pine')s=Math.min(s,2.6);
   var y=C[1]+(C1[1]-C[1])*al+terrHgt1651(r,x,i)-.04;
   if(tpl.minY<-.02)y+=-tpl.minY*s*.5;
   m.position.set(C[0]+(C1[0]-C[0])*al+R0[0]*x,y,C[2]+(C1[2]-C[2])*al+R0[2]*x);
   /* sy wirkt in Welt-Y, auch wenn das Modell gekippt ist */
   if(Math.abs(uprightX)>1)m.scale.set(s,s,s*(sy||1));else m.scale.set(s,s*(sy||1),s);
  FAN3.group.add(m);FAN3.placed.push(m);n++;
  }catch(e){}
 }
 /* Sichtbare Strecke zuerst: Budget sonst von Props hinter der Kamera aufgebraucht */
 var step=SEG, order=[], d;
 for(d=-8;d<=rad;d+=step)order.push(d);
 function sideOf(i,sd,pass){
  var h=function(k){return hash(i*1.37+sd*17.1+k*3.3)};
  if(desert){
   /* GLTF-Felswände nicht setzen: sie standen als dunkle Platten vor den RawShader-Canyonwänden */
   if(pass===0){
    if(h(1)<.95)add(fan3Pick(['rockQ','rockQ2'],h(2)),i,sd*(5.3+h(3)*2.0),.8+h(4)*1.05,.62+h(5)*.35,h(6));
    if(h(7)<.78)add('bushQD',i,sd*(5.1+h(9)*2.0),.9+h(10)*.55,1.2,h(11));
    if(h(23)<.85)add('grassQD',i,sd*(4.6+h(24)*2.0),1.25+h(25)*.75,.55,h(26));
    if(h(40)<.55)add('grassQD',i,sd*(5.6+h(41)*2.4),1.0+h(42)*.5,.45,h(43));
   }else{
    if(h(12)<.7)add(fan3Pick(['rockQ2','rockQ'],h(13)),i,sd*(5.0+h(14)*2.5),.35+h(15)*.4,.5,h(16));
    if(h(17)<.65&&!low)add(fan3Pick(['rockQ','rockQ2'],h(21)),i,sd*(6.2+h(18)*1.5),1.05+h(19)*.65,.55,h(20));
    if(h(44)<.5)add('bushQD',i,sd*(6.0+h(45)*2.2),.7+h(46)*.4,1.05,h(47));
   }
  }else if(pass===0){
   /* Wald: dichtere Bäume + Unterholz auf beiden Seiten */
   if(h(1)<.28&&FAN3.tpl.maple&&!low)add('maple',i,sd*(9.2+h(2)*3),.9+h(3)*.3,1,h(4));
   else if(h(5)<.92){var pk=fan3Pick(['pine','pine','pine2'],h(6));if(pk)add(pk,i,sd*(7.2+h(7)*3.4),pk==='pine2'?1.7+h(8)*.7:.95+h(8)*.45,1,h(9))}
   if(h(10)<.62)add(fan3Pick(['pine'],0),i,sd*(11.2+h(11)*5),1.05+h(12)*.4,1,h(13));
   var bk=fan3Pick(['bushQ','plant','bushQ'],h(14));if(bk)add(bk,i,sd*(5.9+h(15)*2.6),.95+h(16)*.55,1,h(17));
   if(h(48)<.55)add(fan3Pick(['bushQ','plant'],h(49)),i,sd*(7.8+h(50)*2.8),.75+h(51)*.45,1,h(52));
  }else{
   if(h(18)<.88)add('fern',i,sd*(4.85+h(19)*1.5),1.35+h(20)*.8,1.2,h(21));
   add('grassQ',i,sd*(4.55+h(22)*2.0),1.1+h(23)*.65,.55,h(24));
   if(!low)add('grassQ',i,sd*(5.1+h(25)*3.2),1.0+h(26)*.7,.5,h(27));
   if(h(53)<.7)add('grassQ',i,sd*(6.4+h(54)*2.8),.85+h(55)*.5,.45,h(56));
   var bk2=fan3Pick(['plant','bushQ'],h(29));if(bk2&&h(28)<.62)add(bk2,i,sd*(5.3+h(30)*1.7),.75+h(31)*.5,1,h(32));
   if(h(33)<.42)add(fan3Pick(['rockQW','rockQ2W'],h(34)),i,sd*(5.6+h(35)*2.4),.65+h(36)*.55,.6,h(37));
  }
 }
 function station(d,pass){
  var i=((meI+Math.round(d/SEG))%r.n+r.n)%r.n;
  sideOf(i,1,pass);sideOf(i,-1,pass);
 }
 /* Unterholz und Bäume je Station zusammen, damit beides im Vordergrund steht */
 for(var oi=0;oi<order.length&&n<nMax;oi++){
  station(order[oi],0);
  if(order[oi]<=rad*(desert?.85:.7))station(order[oi],1);
 }
}
function fan3Inst(kind){
 var TH=window.THREE,tpl=FAN3.tpl[kind];
 if(tpl.inst)return tpl.inst;
 var list=[],base=new TH.Matrix4();
 tpl.root.updateMatrixWorld(true);
 base.copy(tpl.root.matrixWorld).invert();
 tpl.root.traverse(function(o){
  if(!o.isMesh)return;
  var im=new TH.InstancedMesh(o.geometry,o.material,256);
  (Array.isArray(o.material)?o.material:[o.material]).forEach(fan3Haze);
  var cast=/pine|maple|bush|rock|plant|cliff/.test(kind);
  im.frustumCulled=false;im.castShadow=!!cast;im.receiveShadow=true;im.name=kind;
  im.userData.local=new TH.Matrix4().multiplyMatrices(base,o.matrixWorld);
  im.count=0;list.push(im);
 });
 tpl.inst=list;return list;
}
/* Derselbe Ferndunst wie im RawShader, damit Modelle mit der Landschaft verschmelzen */
function fan3Haze(m){
 if(!m||m.userData.haze)return;m.userData.haze=1;
 if(!FAN3.hazeC)FAN3.hazeC={value:new window.THREE.Color(1,1,1)};
 m.onBeforeCompile=function(sh){
  sh.uniforms.uFanHaze=FAN3.hazeC;
  sh.fragmentShader='uniform vec3 uFanHaze;\n'+sh.fragmentShader.replace('#include <colorspace_fragment>',
   '{float fd=length(vViewPosition);gl_FragColor.rgb=mix(gl_FragColor.rgb,uFanHaze,(1.0-exp(-max(0.0,fd-8.0)/240.0))*0.88);}\n#include <colorspace_fragment>');
 };
 m.customProgramCacheKey=function(){return 'fan3haze'};m.needsUpdate=true;
}
/* ShadowMaterial-Streifen auf Strasse/Bankett in Fahrernähe (Augenraum) */
function fan3ShadowRecv(cam){
 var TH=window.THREE,r=R.route;if(!r)return;
 if(!FAN3.recvRoot){
  FAN3.recvRoot=new TH.Group();
  FAN3.recvMat=new TH.ShadowMaterial({opacity:.58,transparent:true,depthWrite:false});
  FAN3.recvMat.userData.haze=1;
  FAN3.recvPool=[];
 }
 var root=FAN3.recvRoot;while(root.children.length)root.remove(root.children[0]);
 var meI=Math.floor(mod(R.s||0,r.len||r.n*SEG)/SEG)%r.n,pool=FAN3.recvPool,pi=0;
 function quad(i,x0,x1){
  var C=rpos(r,i),R0=rright(r,i),j=(i+1)%r.n,C1=rpos(r,j),R1=rright(r,j);
  var y0=C[1]+terrHgt1651(r,(x0+x1)*.5,i)+.02,y1=C1[1]+terrHgt1651(r,(x0+x1)*.5,j)+.02;
  var p0=[C[0]+R0[0]*x0-cam[0],y0-cam[1],C[2]+R0[2]*x0-cam[2]];
  var p1=[C[0]+R0[0]*x1-cam[0],y0-cam[1],C[2]+R0[2]*x1-cam[2]];
  var p2=[C1[0]+R1[0]*x1-cam[0],y1-cam[1],C1[2]+R1[2]*x1-cam[2]];
  var p3=[C1[0]+R1[0]*x0-cam[0],y1-cam[1],C1[2]+R1[2]*x0-cam[2]];
  var geo=pool[pi];
  if(!geo){geo=pool[pi]=new TH.BufferGeometry();geo.setAttribute('position',new TH.BufferAttribute(new Float32Array(12),3));geo.setIndex([0,1,2,0,2,3])}
  var a=geo.attributes.position.array;
  a[0]=p0[0];a[1]=p0[1];a[2]=p0[2];a[3]=p1[0];a[4]=p1[1];a[5]=p1[2];
  a[6]=p2[0];a[7]=p2[1];a[8]=p2[2];a[9]=p3[0];a[10]=p3[1];a[11]=p3[2];
  geo.attributes.position.needsUpdate=true;geo.computeVertexNormals();
  var m=new TH.Mesh(geo,FAN3.recvMat);m.frustumCulled=false;m.receiveShadow=true;m.castShadow=false;root.add(m);pi++;
 }
 for(var d=-4;d<=42;d+=SEG){
  var i=((meI+Math.round(d/SEG))%r.n+r.n)%r.n;
  quad(i,-3.4,3.4);quad(i,-7.2,-3.3);quad(i,3.3,7.2);
 }
}
function fan3Draw(VP,cam,fog){
 if(FAN3.st!==2||!G||!G.R||!window.THREE)return;
 if(!(typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)))return;
 if(!VP||!cam)return;
 fan3Sync(R.route,cam);
 if(!FAN3.placed||!FAN3.placed.length)return;
 var TH=window.THREE;
 /* Instancing je Modell: viele Props kosten nur einen Draw-Call pro Mesh */
 if(!FAN3.drawRoot)FAN3.drawRoot=new TH.Group();
 var root=FAN3.drawRoot;
 if(FAN3._proxyKey!==FAN3.gen){
  while(root.children.length)root.remove(root.children[0]);
  FAN3._proxyKey=FAN3.gen;
  FAN3._org=cam.slice();
  var used=[],Mx=new TH.Matrix4();
  for(var pi=0;pi<FAN3.placed.length;pi++){
   var src=FAN3.placed[pi],L=fan3Inst(src.userData.kind);src.updateMatrix();
   for(var li=0;li<L.length;li++){var im=L[li];if(used.indexOf(im)<0){used.push(im);im.count=0;root.add(im)}
    Mx.multiplyMatrices(src.matrix,im.userData.local);Mx.elements[12]-=cam[0];Mx.elements[13]-=cam[1];Mx.elements[14]-=cam[2];
    if(im.count<256)im.setMatrixAt(im.count++,Mx)}
  }
  used.forEach(function(im){im.instanceMatrix.needsUpdate=true});
 }
 /* Kamera-relativ wie Terrain (uVP * (world-cam)) */
 root.position.set(FAN3._org[0]-cam[0],FAN3._org[1]-cam[1],FAN3._org[2]-cam[2]);
 root.updateMatrixWorld(true);
 if(!FAN3.drawAmb)FAN3.drawAmb=new TH.HemisphereLight(0xf2f6ff,0x6a5a40,1.25);
 if(!FAN3.drawSun){
  FAN3.drawSun=new TH.DirectionalLight(0xfff1d8,1.42);
  FAN3.drawSun.castShadow=true;
  FAN3.drawSun.shadow.mapSize.set(1024,1024);
  FAN3.drawSun.shadow.bias=-0.0012;
  FAN3.drawSun.shadow.normalBias=0.04;
 }
 /* Licht und Shadow-Map nur um die Fahrer (Augenraum-Ursprung) */
 FAN3.drawSun.position.set(22,48,14);
 FAN3.drawSun.target.position.set(0,-2,8);FAN3.drawSun.target.updateMatrixWorld();
 var wantSh=!!(FAN3.shadow&&G.R.shadowMap&&S.q3d!==1&&!(S.q3d===0&&G.lvl>=2));
 FAN3.drawSun.castShadow=wantSh;
 if(wantSh){
  var sca=FAN3.drawSun.shadow.camera;
  sca.near=2;sca.far=70;sca.left=-26;sca.right=26;sca.top=26;sca.bottom=-18;sca.updateProjectionMatrix();
 }
 var dk=(typeof ENV!=='undefined'&&ENV)?(({morgen:.92,tag:1,abend:.8,nacht:.36}[ENV.tod]||1)*({wolkig:.9,regen:.8,nebel:.92}[ENV.wx]||1)):1;
 if(!FAN3.hazeC)FAN3.hazeC={value:new TH.Color(1,1,1)};
 if(fog){var des=R.route.theme&&R.route.theme.bg==='desert',hb=des?[.93,.80,.66]:[.74,.82,.88],ud=clamp(T3.U.uDark==null?1:T3.U.uDark,0,1),hm=.4+.6*ud;
  var lin=function(k){return Math.pow((fog[k]*.55+hb[k]*.45)*hm,2.2)};FAN3.hazeC.value.setRGB(lin(0),lin(1),lin(2))}
 FAN3.drawAmb.intensity=1.18*dk;FAN3.drawSun.intensity=1.48*Math.min(1,dk*dk);
 /* ShadowMaterial-Empfänger auf Fahrbahn/Bankett – RawShader empfängt keine Three-Schatten */
 if(wantSh)fan3ShadowRecv(cam);
 if(!FAN3.drawSc)FAN3.drawSc=new TH.Scene();
 var sc2=FAN3.drawSc;sc2.children.length=0;sc2.add(FAN3.drawAmb);sc2.add(FAN3.drawSun);sc2.add(FAN3.drawSun.target);sc2.add(root);
 if(wantSh&&FAN3.recvRoot)sc2.add(FAN3.recvRoot);
 if(!FAN3.drawCam)FAN3.drawCam=new TH.Camera();
 var camC=FAN3.drawCam;
 /* uVP ist bereits View*Projection auf Augenraum – als projectionMatrix nutzen */
 camC.projectionMatrix.fromArray(VP);
 camC.projectionMatrixInverse.copy(camC.projectionMatrix).invert();
 camC.matrixWorld.identity();camC.matrixWorldInverse.identity();
 camC.matrixAutoUpdate=false;camC.matrixWorldAutoUpdate=false;
 G.R.autoClear=false;
 var prevTM=G.R.toneMapping,prevExp=G.R.toneMappingExposure,prevSh=G.R.shadowMap&&G.R.shadowMap.enabled;
 var prevCS=G.R.outputColorSpace,prevCM=TH.ColorManagement.enabled;
 var prevAC=G.R.autoClear;
 TH.ColorManagement.enabled=true;
 G.R.outputColorSpace=TH.SRGBColorSpace;
 /* Ohne ACES – sonst weichen die Quaternius-Nadelbäume gegen den RawShader-Pass ab */
 G.R.toneMapping=TH.NoToneMapping;G.R.toneMappingExposure=1.0;
 if(G.R.shadowMap){G.R.shadowMap.enabled=wantSh;G.R.shadowMap.type=TH.PCFSoftShadowMap}
 /* Depth behalten: Overlay sitzt in denselben Weltkoordinaten wie der RawShader-Pass */
 try{
  if(G.R.state&&G.R.state.reset)G.R.state.reset();
  G.R.render(sc2,camC);
  FAN3._ok=(FAN3._ok||0)+1;
  if(FAN3._ok===1){
   try{if(G&&G.chunks&&typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)){Object.keys(G.chunks).forEach(function(k){try{t3Free(G.chunks[k].buf)}catch(e2){}});G.chunks={};G.key=''}}catch(e3){}
  }
 }catch(e){
  FAN3._err=(FAN3._err||0)+1;
  if(FAN3._err===1)dlog('fan3Draw '+e);
  if(FAN3._err>=4){FAN3.st=3;FAN3_ENABLE=0}
 }
 G.R.autoClear=prevAC;
 G.R.toneMapping=prevTM;G.R.toneMappingExposure=prevExp;
 G.R.outputColorSpace=prevCS;TH.ColorManagement.enabled=prevCM;
 if(G.R.shadowMap)G.R.shadowMap.enabled=!!prevSh;
}

/* Direkt nach der Welt zeichnen, solange deren Tiefenpuffer noch gilt – sonst stehen Bäume über dem Hang auf der Strasse */
function fan3World(){
 if(FAN3.st===2&&T3.U&&typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)){try{fan3Draw(T3.U.uVP,T3.U.uCam,T3.U.uFog)}catch(e){}}
}
var _render3d_fan=typeof render3d==='function'?render3d:null;
if(_render3d_fan)render3d=function(){
 var want=typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route);
 if(want){fanLoadTex();fanApplyRenderer(1);fan3Kick()}
 else if(!(typeof R!=='undefined'&&R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route)))fanApplyRenderer(0);
 var out=_render3d_fan.apply(this,arguments);
 return out;
};

var _t3Flush_fan=t3Flush;
t3Flush=function(clear){
 if(typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)&&T3.U){
  T3.U.uFogMax=Math.max(T3.U.uFogMax||0,.78);
  if(T3.U.uFogR)T3.U.uFogR=[55,Math.min(T3.U.uFogR[1]||2300,1250)];
 }
 return _t3Flush_fan.apply(this,arguments);
};

function syncRiderFan(){
 if(typeof G==='undefined'||!G||!G.ok)return;
 try{var want=typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)?1:0;
  if(want&&G.riderFan!==1){G.rider=mkBuf(typeof riderMeshHi16119==='function'?riderMeshHi16119():riderMesh());G.riderFan=1;G.riderHi=1}
  else if(!want&&G.riderFan===1&&!(R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route))){G.rider=mkBuf(riderMesh());G.riderFan=0;G.riderHi=0}}catch(e){}}
var _render_fanRider=render;
render=function(){var out=_render_fanRider.apply(this,arguments);syncRiderFan();return out};
var _startRide_fan=typeof startRide==='function'?startRide:null;
if(_startRide_fan){startRide=function(cfg){
  try{if(cfg&&cfg.route&&FANGFX_IDS[cfg.route]){fanLoadTex();fan3Kick()}}catch(e){}
  var out=_startRide_fan.apply(this,arguments);syncRiderFan();return out};
 if(typeof VT!=='undefined'&&VT)VT.startRide=startRide}
/* Texturen früh anstossen, sobald Three.js da ist */
(function fanWarm(){
 function tick(){if(window.THREE&&G&&G.ok){fanLoadTex();return}setTimeout(tick,200)}
 setTimeout(tick,400);
})();
