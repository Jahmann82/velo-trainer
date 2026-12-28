/* ========== v0.16.122: Fantasie-Gfx wald/canyon – helle PBR-Texturen, GLTF-Props, Schatten ==========
   Eigene Datei (kein Konflikt mit see/coast/alp). CC0: ambientCG + Poly Haven (assets/tex, assets/models). */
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
 +'float h15(vec2 p){return fract(sin(dot(mod(p,256.0),vec2(127.1,311.7)))*43758.5453);}'
 +'float n15(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h15(i),h15(i+vec2(1.0,0.0)),f.x),mix(h15(i+vec2(0.0,1.0)),h15(i+vec2(1.0,1.0)),f.x),f.y);}'
 +'void main(){'
 +' vec3 c=vC;float mat=vMat;float lum=dot(c,vec3(0.3,0.59,0.11));float gr=c.g-max(c.r,c.b);'
 +' float vert=0.0;float rough=.8;float metal=0.0;'
 /* Fahrer/Trikot: hell belassen (kein matschiges PBR) */
 +' if(mat<0.0){vec3 L=normalize(uSun);float ndl=max(0.0,dot(vec3(0.0,1.0,0.0),L));'
 +'  c*=uDark*(0.72+0.38*ndl);'
 +'  float f=clamp((vD-uFogR.x)/(max(40.0,uFogR.y-uFogR.x)),0.0,1.0);f=f*f*(3.0-2.0*f)*uFogMax;'
 +'  c=mix(c,uFog,f*0.55);c=c*(1.05)/(c*0.35+1.0);'
 +'  gl_FragColor=vec4(clamp(c,0.0,1.0),uA);return;}'
 +' if(mat<0.05){if(gr>0.045)mat=0.22;else if(lum<0.50&&c.b>=c.r*0.9)mat=0.12;'
 +'  else if(c.r>c.g*1.15&&c.r>0.35)mat=0.42;else if(c.r>0.45&&c.g>0.28&&c.b<0.32)mat=0.88;'
 +'  else if(lum>0.62)mat=0.32;else if(lum>0.3)mat=0.52;}'
 +' if(mat>0.38&&mat<0.86)vert=1.0;'
 +' vec2 uv=mix(vW.xz*0.28,vec2(vW.x+vW.z,vW.y)*0.35,vert);'
 +' vec3 L=normalize(uSun);'
 +' vec3 N=mix(vec3(0.0,1.0,0.0),normalize(vec3(0.15,0.85,0.2)),vert);'
 /* Asphalt: feiner hellgrauer Belag (Poly Haven asphalt_02) */
 +' if(mat>0.08&&mat<0.18){vec2 au=vW.xz*0.55;vec3 td=texture2D(uAsp,au).rgb;vec3 tn=texture2D(uAspN,au).rgb*2.0-1.0;'
 +'  rough=texture2D(uAspR,au).r;N=normalize(mix(N,vec3(tn.x,1.0,tn.z),0.22));'
 +'  c=mix(vec3(0.50,0.51,0.52),td,0.78);c=c*1.18+vec3(0.04);'
 +'  float mark=step(0.995,n15(vW.xz*8.0+2.0));c=mix(c,vec3(0.92),mark*0.28);}'
 /* Gras / Sand */
 +' else if(mat>0.18&&mat<0.30){'
 +'  if(uDesert>0.5){vec3 sd=texture2D(uSand,uv*0.7).rgb;vec3 rk=texture2D(uRock,uv*0.45).rgb;'
 +'   c=mix(sd*vec3(1.2,1.0,0.82),rk*vec3(1.15,0.78,0.55),n15(uv*2.8)*0.4)*1.1;rough=0.9;}'
 +'  else{vec3 td=texture2D(uGrass,uv*0.85).rgb;vec3 tn=texture2D(uGrassN,uv*0.85).rgb*2.0-1.0;'
 +'   N=normalize(mix(N,tn,0.4));c=td*vec3(0.95,1.15,0.78)*1.12;rough=0.92;}}'
 /* Gehweg */
 +' else if(mat>0.30&&mat<0.38){float tile=step(0.08,fract(uv.x*3.0))*step(0.08,fract(uv.y*3.0));'
 +'  c=mix(vec3(0.42),vec3(0.86,0.85,0.82),tile)*(0.95+n15(uv*10.0)*0.1);rough=0.85;}'
 /* Dach / Putz / Holz / Metall / Laub / Fels */
 +' else if(mat>0.38&&mat<0.48){c=texture2D(uRoof,uv*2.2).rgb*vec3(1.2,0.95,0.8)*1.1;rough=0.68;vert=1.0;}'
 +' else if(mat>0.48&&mat<0.58){c=texture2D(uPlas,uv*1.3).rgb*mix(vec3(1.0),c,0.35)*1.15;rough=0.8;vert=1.0;}'
 +' else if(mat>0.58&&mat<0.68){c=texture2D(uWood,uv*1.6).rgb*1.1;rough=0.65;vert=1.0;}'
 +' else if(mat>0.68&&mat<0.78){c=vec3(0.62,0.65,0.68);metal=0.85;rough=0.25;vert=1.0;}'
 +' else if(mat>0.78&&mat<0.86){vec3 lf=texture2D(uLeaf,uv*1.8).rgb;c=mix(c,lf,0.8)*1.15;rough=0.95;}'
 +' else if(mat>0.86){vec2 ruv=vec2(vW.x+vW.z,vW.y)*0.28;vec3 td=texture2D(uRock,ruv).rgb;vec3 tn=texture2D(uRockN,ruv).rgb*2.0-1.0;'
 +'  N=normalize(mix(vec3(tn.x,tn.y,1.0),tn,0.5));c=td*vec3(1.25,0.82,0.58)*1.12;rough=0.88;}'
 /* Helles Licht + leichter Specular, kein crush */
 +' float ndl=max(0.0,dot(normalize(N),L));float hemi=0.42+0.58*max(0.0,N.y);'
 +' vec3 V=normalize(-vW);float spec=pow(max(0.0,dot(normalize(L+V),normalize(N))),mix(12.0,64.0,1.0-rough))*(metal*0.45+0.04);'
 +' c*=uDark*(0.55*hemi+0.58*ndl+0.28);c+=vec3(spec)*vec3(1.0,0.98,0.92);'
 +' c*=mix(0.88,1.0,smoothstep(0.0,1.0,vW.y));'
 +' float f=clamp((vD-uFogR.x)/(max(50.0,uFogR.y-uFogR.x)),0.0,1.0);'
 +' f=f*f*(3.0-2.0*f)*max(uFogMax,0.55);'
 +' vec3 haze=mix(uFog,mix(vec3(0.78,0.86,0.92),vec3(0.93,0.86,0.72),uDesert),0.4);'
 +' c=mix(c,haze,f);'
 /* mildes Filmic – Renderer ohne ACES (kein Doppel-Tonemap) */
 +' c=c*(1.08)/(c*0.42+1.0);'
 +' gl_FragColor=vec4(clamp(c,0.0,1.0),uA);'
 +'}';
 var uni=t3Uni([
  ['uM',m4()],['uVP',m4()],['uTint',[1,1,1]],['uFog',[0,0,0]],['uFogR',[0,1]],['uFogMax',1],
  ['uA',1],['uDark',1],['uCam',[0,0,0]],['uTex',1],['uSun',[0.45,0.9,0.28]],['uDesert',0],
  ['uAsp',tex.asp||dummy],['uAspN',tex.aspN||dummy],['uAspR',tex.aspR||dummy],
  ['uGrass',tex.grass||dummy],['uGrassN',tex.grassN||dummy],
  ['uRoof',tex.roof||dummy],['uPlas',tex.plas||dummy],['uWood',tex.wood||dummy],
  ['uLeaf',tex.leaf||dummy],['uRock',tex.rock||dummy],['uRockN',tex.rockN||dummy],['uSand',tex.sand||dummy]
 ]);
 var main=t3Mat(VS_F,FS_F,uni),ghost=t3Mat(VS_F,FS_F,uni,{blend:1});
 /* Wichtig: RawShader nicht nochmals tonemappen */
 main.toneMapped=false;ghost.toneMapped=false;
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
 if(!r||!r.sp||r._fanDecor2)return;r._fanDecor2=1;r.fanGfx=1;
 var N=r.n,bg=r.theme.bg,desert=bg==='desert';
 for(var i=0;i<N;i++){
  r.sp[i]=(r.sp[i]||[]).filter(function(s){
   if(s.t==='fence'||s.t==='rail'||s.t==='pole'||s.t==='snowpole'||s.t==='wall')return false;
   if((s.t==='house'||s.t==='chalet')&&Math.abs(s.x||0)<10.5)return false;
   if((s.t==='rock'||s.t==='rockred'||s.t==='cactus'||s.t==='tree'||s.t==='pine'||s.t==='bush')&&Math.abs(s.x||0)<5.0)return false;
   return true});
  var arr=r.sp[i],vil=fanVillage(r,i),side=hash(i*2.1)<.55?-1:1,gr=Math.abs(r.gr[i]||0);
  if(desert){
   /* Canyon: Felswände/Geröll/Kakteen – alle Baum/Busch-Kegel aus Basisroute entfernen */
   r.sp[i]=arr=arr.filter(function(s){return s.t!=='tree'&&s.t!=='pine'&&s.t!=='bush'&&s.t!=='fern'});
   if(i%2===0)arr.push({t:'cliff',x:side*(8.5+hash(i)*3.5),sc:1.0+hash(i*2)*1.3,hi:1});
   if(i%3===1)arr.push({t:'cliff',x:-side*(9+hash(i*3)*4),sc:.9+hash(i)*1.2,hi:1});
   if(i%3===0&&hash(i*8)<.85)arr.push({t:'rockred',x:side*(6.0+hash(i*3)*4),sc:.6+hash(i)*.8});
   if(i%4===2&&hash(i*9)<.8)arr.push({t:'rock',x:side*(7.2+hash(i*4)*5),sc:.55+hash(i*2)*.7});
   if(i%5===1&&hash(i*10)<.7)arr.push({t:'rockred',x:-side*(6.5+hash(i)*5),sc:.5+hash(i)*.65});
   if(i%5===0&&hash(i*11)<.65)arr.push({t:'cactus',x:side*(7.5+hash(i*5)*7),sc:.5+hash(i)*.65});
   if(gr>.045&&i%3===0)arr.push({t:'guard',x:side*(4.85+hash(i)*.1)});
   if(gr>.06&&i%4===2)arr.push({t:'guard',x:-side*(4.85+hash(i*1.3)*.1)});
   if(vil&&i%22===5)arr.push({t:'house',x:side*(12+hash(i)*3),hi:1});
   if(vil&&i%30===12)arr.push({t:'car',x:side*(7.2+hash(i)*.25)});
  }else{
   /* Wald: dicht, Nadel+Laub+Unterholz+Farne, Lichtungen mit Chalets */
   if(i%2===0)arr.push({t:'pine',x:side*(8.5+hash(i*3)*6),sc:.7+hash(i)*.85});
   if(i%2===1)arr.push({t:'tree',x:side*(10+hash(i*4)*8),sc:.75+hash(i*2)*.9});
   if(i%3===0)arr.push({t:'pine',x:-side*(9+hash(i*5)*9),sc:.65+hash(i*3)*.9});
   if(i%3===1)arr.push({t:'tree',x:-side*(12+hash(i*6)*10),sc:.8+hash(i)*.85});
   if(i%2===0&&hash(i*8.8)<.9)arr.push({t:'bush',x:side*(6.2+hash(i*2)*2.8),sc:.45+hash(i)*.7});
   if(i%3===2&&hash(i*9.2)<.85)arr.push({t:'fern',x:side*(5.8+hash(i)*2.2),sc:.4+hash(i*2)*.5});
   if(i%4===1&&hash(i*10)<.8)arr.push({t:'fern',x:-side*(6.0+hash(i*3)*2),sc:.35+hash(i)*.55});
   if(i%5===0&&hash(i*11)<.6)arr.push({t:'rock',x:side*(7.5+hash(i)*4),sc:.4+hash(i)*.5});
   if(vil&&i%4===0&&hash(i*12)<.85)arr.push({t:'chalet',x:side*(11+hash(i*4)*3.2),hi:1});
   if(vil&&i%6===3&&hash(i*13)<.7)arr.push({t:'chalet',x:-side*(11.5+hash(i*5)*3),hi:1});
   if(vil&&i%14===4&&hash(i*14)<.7)arr.push({t:'car',x:side*(7.15+hash(i)*.3)});
   if(i%10===0)arr.push({t:'lamp',x:side*(5.5+hash(i)*.12)});
   if(gr>.055&&i%3===0)arr.push({t:'guard',x:side*(4.8+hash(i)*.1)});
   if(vil&&i%100===25)arr.push({t:'sign',x:side*5.9});
  }
  r.sp[i]=arr;
 }
}
['wald','canyon'].forEach(function(id){var r=ROUTES[id];if(r){r._fanDecor=0;r._fanDecor2=0;fanDecorate(r)}});

function fanGuard(A,p,a){
 var metal=[.62,.65,.68],post=[.38,.4,.42],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.5,0,1.5].forEach(function(z){boxY(A,P(0,.4,z),.045,.4,.045,0,post,FAN_MAT_METAL)});
 boxY(A,P(0,.76,0),.04,.07,1.75,a,metal,FAN_MAT_METAL);
 boxY(A,P(0,.48,0),.04,.06,1.75,a,sh(metal,.9),FAN_MAT_METAL);
}
function fanHouse(A,p,a,t,h,h2){
 if(typeof house16119==='function'){house16119(A,p,a,t,h,h2);return}
 var cs=Math.cos(a),sn=Math.sin(a),hx=2.2+h*.4,hz=1.9+h*.3,y1=2.4,rh=1.5;
 var wc=[.95,.92,.86],rc=[.78,.32,.2];
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,y1*.5,0),hx,y1*.5,hz,a,wc,FAN_MAT_WALL);
 qd(A,P(-hx-.4,y1-.2,-hz-.3),P(hx+.4,y1-.2,-hz-.3),P(hx+.4,y1+rh,0),P(-hx-.4,y1+rh,0),rc,FAN_MAT_ROOF);
 qd(A,P(hx+.4,y1-.2,hz+.3),P(-hx-.4,y1-.2,hz+.3),P(-hx-.4,y1+rh,0),P(hx+.4,y1+rh,0),sh(rc,1.08),FAN_MAT_ROOF);
}
/* Octaeder mit Materialcode (Laub statt Gras-Auto) */
function octaFan(A,c,r,h,col,mat){
 var p=[],k;for(k=0;k<4;k++){var an=k*Math.PI/2;p.push([c[0]+Math.cos(an)*r,c[1]+h*.5,c[2]+Math.sin(an)*r])}
 var top=[c[0],c[1]+h,c[2]],bot=[c[0],c[1],c[2]],m=mat==null?FAN_MAT_LEAF:mat;
 for(k=0;k<4;k++){tri(A,p[k],p[(k+1)%4],top,sh(col,[1,.8,.65,.85][k]),m);tri(A,p[k],p[(k+1)%4],bot,sh(col,.55),m)}
}
/* Laubbaum: Stamm + unregelmässige Blatt-Ellipsoide (kein schwebender Kegel) */
function fanTree(A,p,sc,seed){
 boxY(A,[p[0],p[1]+1.2*sc,p[2]],.16*sc,1.2*sc,.16*sc,0,[.42,.28,.16],FAN_MAT_WOOD);
 var cols=[[.28,.52,.22],[.34,.56,.24],[.22,.46,.18],[.3,.48,.2],[.26,.58,.26]];
 [[0,2.85,0,1.55,2.0],[.55,2.45,.4,1.0,1.25],[-.5,2.55,-.35,1.05,1.3],[.15,3.55,-.1,1.1,1.35],[-.25,2.2,.45,.7,.95]].forEach(function(b,i){
  octaFan(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,cols[(i+Math.floor(seed*11))%5],FAN_MAT_LEAF);
 });
}
/* Nadelbaum: gestufte Röcke */
function fanPine(A,p,sc){
 boxY(A,[p[0],p[1]+.75*sc,p[2]],.14*sc,.75*sc,.14*sc,0,[.36,.24,.14],FAN_MAT_WOOD);
 [[1.25,1.15,2.3],[.9,2.25,1.75],[.58,3.2,1.3],[.34,3.95,.95]].forEach(function(L,li){
  octaFan(A,[p[0],p[1]+L[1]*sc,p[2]],L[0]*sc,L[2]*sc*.65,[[.16,.38,.18],[.18,.42,.2],[.2,.44,.2],[.22,.46,.22]][li],FAN_MAT_LEAF);
 });
}
function fanBush(A,p,sc,seed){
 /* flache, breite Büsche – keine hohen Kegel/Pyramiden */
 [[0,.05,0,.7,.45],[.35,.02,.2,.48,.32],[-.32,.03,-.18,.45,.3],[.1,.18,.15,.4,.28],[-.15,.12,.25,.38,.26]].forEach(function(b,i){
  octaFan(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,[[.3,.5,.22],[.26,.46,.18],[.34,.54,.24]][i%3],FAN_MAT_LEAF);
 });
}
function fanFern(A,p,sc){
 /* flache Kreuz-Karten mit Blattfarbe (billboard-ähnlich) */
 var col=[.32,.55,.24],h=.55*sc,w=.7*sc;
 qd(A,[p[0]-w,p[1],p[2]],[p[0]+w,p[1],p[2]],[p[0]+w*.3,p[1]+h,p[2]],[p[0]-w*.3,p[1]+h,p[2]],col,FAN_MAT_LEAF);
 qd(A,[p[0],p[1],p[2]-w],[p[0],p[1],p[2]+w],[p[0],p[1]+h,p[2]+w*.3],[p[0],p[1]+h,p[2]-w*.3],sh(col,1.08),FAN_MAT_LEAF);
}
function fanRock(A,p,sc,seed,red){
 var c=red?[.78,.48,.32]:[.62,.58,.52];
 boxY(A,[p[0],p[1]+.35*sc,p[2]],.65*sc+seed*.25,.35*sc,.5*sc,seed*2.5,c,FAN_MAT_ROCK);
 boxY(A,[p[0]+.2*sc,p[1]+.18*sc,p[2]-.12*sc],.35*sc,.18*sc,.28*sc,seed*4,sh(c,.88),FAN_MAT_ROCK);
}
function fanCactus(A,p,sc){
 var g=[.28,.52,.3];
 boxY(A,[p[0],p[1]+.95*sc,p[2]],.16*sc,.95*sc,.16*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]+.32*sc,p[1]+1.15*sc,p[2]],.32*sc,.12*sc,.12*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]+.5*sc,p[1]+1.4*sc,p[2]],.11*sc,.32*sc,.11*sc,0,g,FAN_MAT_LEAF);
}
function fanCliff(A,p,a,sc,seed){
 /* Unregelmässige Felswand: gezackte Silhouette + Schichten, keine Kisten */
 var cs=Math.cos(a),sn=Math.sin(a),W=(6.5+seed*3.5)*sc,H=(5+seed*4)*sc,lean=1.6+seed;
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 var col0=[.82,.45,.30],col1=[.55,.28,.16],col2=[.9,.55,.36];
 var segs=6,i,front=[],back=[];
 for(i=0;i<=segs;i++){
  var t=i/segs,x=W*(-.5+t),jag=(hash(seed*9+i)-.5)*W*.22,hj=H*(0.75+hash(seed*4+i)*.35);
  front.push({x:x+jag*.3,y:0,z:0.15+(hash(seed+i)*.4)});
  front.push({x:x+jag,y:hj,z:lean+.3*hash(seed*2+i)});
  back.push({x:x+jag*.2,y:0,z:2.2+hash(seed*3+i)*.5});
  back.push({x:x+jag*.7,y:hj*.95,z:lean+1.4});
 }
 for(i=0;i<segs;i++){
  var a0=front[i*2],a1=front[i*2+1],a2=front[i*2+2],a3=front[i*2+3];
  qd(A,P(a0.x,a0.y,a0.z),P(a2.x,a2.y,a2.z),P(a3.x,a3.y,a3.z),P(a1.x,a1.y,a1.z),i%2?col0:col2,FAN_MAT_ROCK);
  var b0=back[i*2],b1=back[i*2+1],b2=back[i*2+2],b3=back[i*2+3];
  qd(A,P(b2.x,b2.y,b2.z),P(b0.x,b0.y,b0.z),P(b1.x,b1.y,b1.z),P(b3.x,b3.y,b3.z),col1,FAN_MAT_ROCK);
 }
 /* Schichtlinien */
 for(i=1;i<=4;i++){
  var y=H*(i/5.2),inset=.1*i;
  qd(A,P(-W*.48,y,0.3+inset),P(W*.48,y,0.3+inset),P(W*.42,y+.18*sc,0.45+inset),P(-W*.42,y+.18*sc,0.45+inset),i%2?col1:col0,FAN_MAT_ROCK);
 }
 /* Geröllhang */
 for(i=0;i<5;i++){
  var rx=(hash(seed*7+i)-.5)*W*.7,rz=.8+hash(seed*8+i)*1.4,rs=.25+hash(seed*5+i)*.35;
  boxY(A,P(rx,rs*.45,rz),rs*1.1,rs*.45,rs*.9,a+hash(seed+i),cmix(col0,col1,hash(seed*3+i)),FAN_MAT_ROCK);
 }
}

var _spr3_fan=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(!isFanGfx(r))return _spr3_fan(A,r,i,so,O,water,hgt);
 var t=so.t;
 if(t==='fence'||t==='rail'||t==='pole'||t==='snowpole'||t==='wall')return;
 var x=so.x,C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 if(t==='house'||t==='chalet'){boxY(A,[p[0],p[1]+.02,p[2]],2.4,.02,2.0,a,[.18,.16,.12],FAN_MAT_AUTO);fanHouse(A,p,a,t,h,hash(i*31+7));return}
 if(t==='guard'){fanGuard(A,p,a);return}
 if(t==='car'){boxY(A,[p[0],p[1]+.015,p[2]],1.0,.015,1.9,a,[.12,.12,.12],FAN_MAT_AUTO);if(typeof car16119==='function')car16119(A,p,a,h);return}
 if(t==='lamp'){if(typeof lamp16119==='function')lamp16119(A,p,a);return}
 if(t==='sign'){if(typeof sign16119==='function')sign16119(A,p,a);return}
 if(t==='bush'){fanBush(A,p,so.sc||1,h);return}
 if(t==='fern'){fanFern(A,p,so.sc||1);return}
 /* Bäume: bei aktivem Instancing die besseren i11-Meshes nutzen (kein Doppelzug) */
 if(t==='tree'||t==='pine'){if(G.i11)return;boxY(A,[p[0],p[1]+.02,p[2]],.9*(so.sc||1),.02,.9*(so.sc||1),0,[.12,.14,.1],FAN_MAT_AUTO);if(t==='tree')fanTree(A,p,so.sc||1,h);else fanPine(A,p,so.sc||1);return}
 if(t==='rock'||t==='rockred'){fanRock(A,p,so.sc||1,h,t==='rockred');return}
 if(t==='cactus'){fanCactus(A,p,so.sc||1);return}
 if(t==='cliff'){fanCliff(A,p,a,so.sc||1,h);return}
 return _spr3_fan(A,r,i,so,O,water,hgt);
};

var _buildChunk_fan=buildChunk;
buildChunk=function(r,c){
 if(!isFanGfx(r)||G.spr===false)return _buildChunk_fan(r,c);
 fanLoadTex();
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,desert=bg==='desert',far=c3(th.far);
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])];
 /* helleres Grau für Asphalt (statt fast schwarz) */
 var rd0=[.42,.43,.44],rd1=[.38,.39,.4],rb0=[.92,.92,.92],rb1=desert?[.85,.35,.28]:[.9,.9,.9],ln=[.95,.95,.95];
 var edge=[.88,.88,.88],walk0=[.8,.79,.76],walk1=[.72,.71,.68];
 function hgt(o,i){return terrHgt1651(r,o,i)}
 var XS=[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6.2,-5.4,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,5.4,6.2,10,14,20,28,40,60,85,120,180,260,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function qdm(a,b,c,d,col,mat){tri(A,a,b,c,col,mat);tri(A,a,c,d,col,mat)}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.03-.015,vil=fanVillage(r,i);
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,dy=0,mat=FAN_MAT_AUTO;
   if(am<3.45){col=[rd0[0]+grain,rd0[1]+grain,rd0[2]+grain];dy=.006;mat=FAN_MAT_ROAD}
   else if(am<3.62){col=edge;dy=.016;mat=FAN_MAT_ROAD}
   else if(am<3.7){col=rd1;mat=FAN_MAT_ROAD}
   else if(am<4.1){col=alt?rb0:rb1;dy=.01;mat=FAN_MAT_ROAD}
   else if(am<5.4){var tile=((Math.floor(i/2)+Math.floor(am*2))%2)?walk0:walk1;col=vil?tile:cmix(tile,sd[alt],.3);dy=.022;mat=vil?FAN_MAT_WALK:FAN_MAT_GRASS}
   else if(am<6.2){col=vil?cmix(sd[alt],walk1,.25):sd[alt];mat=FAN_MAT_GRASS}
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
   qdm(XP(i,-3.55,.02),XP(i,-3.4,.02),XP(j,-3.4,.02),XP(j,-3.55,.02),edge,FAN_MAT_ROAD);
   qdm(XP(i,3.4,.02),XP(i,3.55,.02),XP(j,3.55,.02),XP(j,3.4,.02),edge,FAN_MAT_ROAD)}
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx==null){spr3(A,r,i,sp[q],O,false,hgt);continue}
   if(ty==='fence'||ty==='rail'||ty==='pole'||ty==='snowpole'||ty==='wall')continue;
   var asx=Math.abs(sx),limS=sx<0?cutL:cutR;
   var roadProp=ty==='lamp'||ty==='guard'||ty==='car'||ty==='sign';
   var houseLike=ty==='house'||ty==='chalet'||ty==='cliff';
   if(houseLike&&ty!=='cliff'&&asx<10)continue;
   if(roadProp){
    var cx=terrClamp1651(r,i,sx);if(Math.abs(cx)<4.5)continue;
    if(Math.abs(cx-sx)>.8)sx=cx+(sx<0?-0.2:0.2);
    if(Math.abs(sx)<4.6)continue;
    if(ty==='car'&&typeof R!=='undefined'&&R){
     var di=Math.floor((R.s||0)/SEG),dn=((i-di)%r.n+r.n)%r.n;if(dn>r.n/2)dn=r.n-dn;
     if(dn<4||Math.abs(sx)<6.6)continue}
    spr3(A,r,i,{t:ty,x:sx,sc:sp[q].sc,hi:sp[q].hi},O,false,hgt);continue}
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
 /* Kegel-Büsche/Zäune weg; Canyon: keine moosgrünen i11-Felsen (schweben als Pyramiden) */
 for(var c=0;c<nC;c++){var b=o.bk[c];if(!b)continue;b.fence.length=0;b.bush.length=0;if(desert){b.pine.length=0;b.tree.length=0;b.grass.length=0;b.rock.length=0}}
 function put(kind,i,off,sc,tint){if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,9))return;var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i),bk=o.bk[Math.min(nC-1,Math.floor(i/CH))];bk[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,hash(i*7+off)*6.28,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass')bk.sh.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.4,sc*1.4,0)}
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){
  if(desert){
   /* Geröll nur als Chunk-Props (fanRock), nicht als grüne i11-Kegel */
  }else{
   /* dichter Wald: nah am Rand + Staffelung in die Tiefe */
   if(i%1===0&&hash(i*14.2+sd)<.95)put(hash(i*3+sd)<.5?'pine':'tree',i,sd*(6.2+hash(i*2.2)*4),.65+hash(i)*.55,[.92,1,.9]);
   if(i%2===0&&hash(i*15.1+sd)<.92)put(hash(i*5+sd)<.55?'pine':'tree',i,sd*(10+hash(i*3.1)*6),.8+hash(i*2)*.7,[.9,.98,.88]);
   if(i%2===1&&hash(i*16.4+sd)<.88)put(hash(i*7+sd)<.5?'pine':'tree',i,sd*(16+hash(i*4)*10),.9+hash(i)*.85,[.88,.95,.86]);
   if(i%3===0&&hash(i*17.2+sd)<.8)put('pine',i,sd*(24+hash(i*5)*14),1.0+hash(i)*.9,[.86,.94,.84]);
   if(i%2===1&&hash(i*18.3+sd)<.97)put('grass',i,sd*(5.0+hash(i*1.5)*4.5),.55+hash(i)*.85,[.92,1.08,.88]);
  }
 })}
 o.visKey=null;
 if(o.mesh){['fence','bush'].forEach(function(k){if(o.mesh[k])o.mesh[k].cnt=0});if(desert){['pine','tree','grass','rock'].forEach(function(k){if(o.mesh[k])o.mesh[k].cnt=0})}}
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
  t3Push(o.geo,u.uA<1?FAN.mats.ghost:FAN.mats.main,u);return;
 }
 return _drawBuf_fan(o,M,tint);
};

/* --- GLTF MeshStandard-Overlay (Farne, Sträucher, Felsen, Felswände) --- */
function fan3Kick(){if(FAN3.st||!window.THREE||!G||!G.ok)return;FAN3.st=1;fan3Load()}
function fan3Load(){
 var TH=window.THREE;
 try{
  import('./vendor/jsm/loaders/GLTFLoader.js').then(function(mod){
   var Loader=mod.GLTFLoader,loader=new Loader(),base='./assets/models/';
   var jobs=[
    ['fern','fern_02/fern_02_1k.gltf',1.1],
    ['shrub','shrub_03/shrub_03_1k.gltf',1.0],
    ['rock','rock_09/rock_09_1k.gltf',1.2],
    ['cliff','rock_face_01/rock_face_01_1k.gltf',1.0]
   ];
   var left=jobs.length;
   jobs.forEach(function(J){
    loader.load(base+J[1],function(g){
     var root=g.scene||g.scenes[0];
     root.traverse(function(o){
      if(o.isMesh){
       o.castShadow=true;o.receiveShadow=true;
       if(o.material){
        var mats=Array.isArray(o.material)?o.material:[o.material];
        mats.forEach(function(m){m.toneMapped=true;if(m.map)m.map.colorSpace=TH.SRGBColorSpace});
       }
      }
     });
     FAN3.tpl[J[0]]={root:root,sc:J[2]};
     left--;if(left<=0){FAN3.st=2;dlog('Fantasie-GLTF geladen');fan3EnsureScene()}
    },undefined,function(){left--;if(left<=0){FAN3.st=3;dlog('Fantasie-GLTF teilweise fehlgeschlagen')}});
   });
  }).catch(function(e){FAN3.st=3;dlog('GLTFLoader: '+(e&&e.message))});
 }catch(e){FAN3.st=3}
}
function fan3EnsureScene(){
 if(!window.THREE||!G||!G.ok||FAN3.group)return;
 var TH=window.THREE;
 FAN3.group=new TH.Group();
 FAN3.amb=new TH.AmbientLight(0xffffff,0.55);
 FAN3.light=new TH.DirectionalLight(0xfff2dd,1.35);
 FAN3.light.position.set(40,70,25);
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
 FAN3.placed.forEach(function(m){if(m.parent)m.parent.remove(m);if(m.geometry)m.geometry.dispose&&m.geometry.dispose()});
 FAN3.placed=[];if(FAN3.group)while(FAN3.group.children.length>2)FAN3.group.remove(FAN3.group.children[FAN3.group.children.length-1]);
}
function fan3Sync(r,cam){
 if(FAN3.st!==2||!r||!isFanGfx(r))return;
 fan3EnsureScene();
 if(!FAN3.group)return;
 var meI=Math.floor((typeof R!=='undefined'&&R?R.dist:0)/SEG)%r.n;
 if(Math.abs(meI-FAN3.lastI)<2&&FAN3.placed.length)return;
 FAN3.lastI=meI;fan3Clear();
 var desert=r.theme.bg==='desert',rad=S.q3d===1?35:(S.q3d===2?70:55),nMax=S.q3d===1?10:18,n=0;
 function add(kind,i,x,sc){
  var tpl=FAN3.tpl[kind];if(!tpl||n>=nMax)return;
  try{
   var C=rpos(r,i),R0=rright(r,i),y=C[1]+terrHgt1651(r,x,i);
   var m=tpl.root.clone(true);
   m.position.set(C[0]+R0[0]*x,y,C[2]+R0[2]*x);
   var yaw=Math.atan2(R0[2],-R0[0])+Math.PI/2+(hash(i*9+x)*.6);
   m.rotation.y=yaw;
   var s=(sc||1)*tpl.sc*(.75+hash(i*3)*.45);
   if(kind==='cliff'){s*=2.2+hash(i)*.9;m.rotation.y=yaw+(x>0?0:Math.PI);m.rotation.x=(hash(i)*.1-.05)}
   m.scale.set(s,s*(kind==='cliff'?1.15:1),s);
   FAN3.group.add(m);FAN3.placed.push(m);n++;
  }catch(e){}
 }
 var step=desert?1:1;
 for(var d=-rad;d<=rad&&n<nMax;d+=SEG*step){
  var i=((meI+Math.round(d/SEG))%r.n+r.n)%r.n;
  var sp=r.sp[i]||[];
  for(var q=0;q<sp.length&&n<nMax;q++){
   var so=sp[q],t=so.t,ax=Math.abs(so.x||0);
   if(ax<5.0||ax>32)continue;
   if(!desert&&t==='fern'&&FAN3.tpl.fern)add('fern',i,so.x,so.sc);
   else if(!desert&&t==='bush'&&FAN3.tpl.shrub)add('shrub',i,so.x,so.sc);
   else if((t==='rock'||t==='rockred')&&FAN3.tpl.rock)add('rock',i,so.x,so.sc);
   else if(t==='cliff'&&FAN3.tpl.cliff)add('cliff',i,so.x,so.sc);
  }
 }
 if(FAN3.light&&cam)FAN3.light.position.set(cam[0]+35,cam[1]+55,cam[2]+20);
}
function fan3Draw(VP,cam,fog){
 if(FAN3.st!==2||!G||!G.R||!window.THREE)return;
 if(!(typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)))return;
 if(!VP||!cam)return;
 fan3Sync(R.route,cam);
 if(!FAN3.placed||!FAN3.placed.length)return;
 var TH=window.THREE;
 /* Props kamera-relativ (wie Terrain-Chunks), VP = P*V mit Auge bei 0 */
 if(!FAN3.drawRoot)FAN3.drawRoot=new TH.Group();
 var root=FAN3.drawRoot;while(root.children.length)root.remove(root.children[0]);
 FAN3.placed.forEach(function(m){
  var c=m.clone(true);
  c.position.x-=cam[0];c.position.y-=cam[1];c.position.z-=cam[2];
  root.add(c);
 });
 if(!FAN3.drawAmb)FAN3.drawAmb=new TH.AmbientLight(0xffffff,0.62);
 if(!FAN3.drawSun){
  FAN3.drawSun=new TH.DirectionalLight(0xfff1dd,1.25);
  FAN3.drawSun.castShadow=!!FAN3.shadow;
  if(FAN3.drawSun.castShadow){
   FAN3.drawSun.shadow.mapSize.set(1024,1024);
   FAN3.drawSun.shadow.camera.near=2;FAN3.drawSun.shadow.camera.far=120;
   FAN3.drawSun.shadow.camera.left=-40;FAN3.drawSun.shadow.camera.right=40;
   FAN3.drawSun.shadow.camera.top=40;FAN3.drawSun.shadow.camera.bottom=-40;
   FAN3.drawSun.shadow.bias=-0.0009;
  }
 }
 FAN3.drawSun.position.set(32,58,18);
 if(!FAN3.drawSc)FAN3.drawSc=new TH.Scene();
 var sc2=FAN3.drawSc;sc2.children.length=0;sc2.add(FAN3.drawAmb);sc2.add(FAN3.drawSun);sc2.add(root);
 if(!FAN3.drawCam)FAN3.drawCam=new TH.Camera();
 var camC=FAN3.drawCam;
 camC.projectionMatrix.fromArray(VP);
 camC.projectionMatrixInverse.copy(camC.projectionMatrix).invert();
 camC.matrixWorld.identity();camC.matrixWorldInverse.identity();
 G.R.autoClear=false;
 var prevTM=G.R.toneMapping,prevExp=G.R.toneMappingExposure,prevSh=G.R.shadowMap&&G.R.shadowMap.enabled;
 var prevCS=G.R.outputColorSpace,prevCM=TH.ColorManagement.enabled;
 TH.ColorManagement.enabled=true;
 G.R.outputColorSpace=TH.SRGBColorSpace;
 G.R.toneMapping=TH.ACESFilmicToneMapping;G.R.toneMappingExposure=1.15;
 if(G.R.shadowMap)G.R.shadowMap.enabled=!!FAN3.shadow;
 try{G.R.render(sc2,camC)}catch(e){}
 G.R.toneMapping=prevTM;G.R.toneMappingExposure=prevExp;
 G.R.outputColorSpace=prevCS;TH.ColorManagement.enabled=prevCM;
 if(G.R.shadowMap)G.R.shadowMap.enabled=!!prevSh;
}

var _render3d_fan=typeof render3d==='function'?render3d:null;
if(_render3d_fan)render3d=function(){
 var want=typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route);
 if(want){fanLoadTex();fanApplyRenderer(1);fan3Kick()}
 else if(!(typeof R!=='undefined'&&R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route)))fanApplyRenderer(0);
 var out=_render3d_fan.apply(this,arguments);
 if(want&&FAN3.st===2&&T3.U){
  try{fan3Draw(T3.U.uVP,T3.U.uCam,T3.U.uFog)}catch(e){}
 }
 return out;
};

var _t3Flush_fan=t3Flush;
t3Flush=function(clear){
 if(typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)&&T3.U){
  T3.U.uFogMax=Math.max(T3.U.uFogMax||0,.62);
  if(T3.U.uFogR)T3.U.uFogR=[140,Math.min(T3.U.uFogR[1]||2200,1850)];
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
