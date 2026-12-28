/* ========== v0.16.121: Fantasie-Gfx für wald + canyon – Texturen, PBR-Shader, Dunst, ACES ==========
   Eigene Datei, um Konflikte mit see/coast/alp (30/31) und GPX-Strecken zu vermeiden.
   CC0-Texturen in assets/tex/ (Poly Haven). Nutzt HIREAL-Texturen falls schon geladen. */
var FANGFX_IDS={wald:1,canyon:1};
function isFanGfx(r){return !!(r&&(r.fanGfx||FANGFX_IDS[r.id]))}
function fanVillage(r,i){
 if(!isFanGfx(r))return false;
 var bg=r.theme&&r.theme.bg;
 if(bg==='desert')return Math.abs(r.gr[i]||0)<.03&&hash(i*3.1)<.35;
 /* Waldlichtungen: flachere Abschnitte */
 return Math.abs(r.gr[i]||0)<.04&&hash(i*2.7)<.55
}

var FAN={ready:0,load:0,tex:{},mats:null,leaf:null};
var FAN_MAT_AUTO=typeof MAT_AUTO!=='undefined'?MAT_AUTO:0;
var FAN_MAT_ROAD=typeof MAT_ROAD!=='undefined'?MAT_ROAD:.12;
var FAN_MAT_GRASS=typeof MAT_GRASS!=='undefined'?MAT_GRASS:.22;
var FAN_MAT_WALK=typeof MAT_WALK!=='undefined'?MAT_WALK:.32;
var FAN_MAT_ROOF=typeof MAT_ROOF!=='undefined'?MAT_ROOF:.42;
var FAN_MAT_WALL=typeof MAT_WALL!=='undefined'?MAT_WALL:.52;
var FAN_MAT_WOOD=typeof MAT_WOOD!=='undefined'?MAT_WOOD:.62;
var FAN_MAT_METAL=typeof MAT_METAL!=='undefined'?MAT_METAL:.72;
var FAN_MAT_LEAF=typeof MAT_LEAF!=='undefined'?MAT_LEAF:.82;
var FAN_MAT_ROCK=.88,FAN_MAT_SAND=.26;

function fanTexUrl(name){return './assets/tex/'+name}
function fanShareTex(){
 if(typeof HIREAL!=='undefined'&&HIREAL&&HIREAL.ready&&HIREAL.tex){
  ['asp','aspN','aspR','grass','grassN','roof','plas','wood'].forEach(function(k){if(HIREAL.tex[k]&&!FAN.tex[k])FAN.tex[k]=HIREAL.tex[k]});
  if(HIREAL.leaf&&!FAN.leaf)FAN.leaf=HIREAL.leaf;
 }
}

function fanLoadTex(){
 if(FAN.load||FAN.ready||!window.THREE||!G||!G.ok)return;
 fanShareTex();
 FAN.load=1;
 var TH=window.THREE,loader=new TH.TextureLoader(),need=0,done=0;
 function one(key,file,wrap,srgb){
  if(FAN.tex[key])return;
  need++;
  loader.load(fanTexUrl(file),function(t){
   if(srgb!==false)t.colorSpace=TH.SRGBColorSpace;
   t.wrapS=t.wrapT=TH.RepeatWrapping;
   t.anisotropy=Math.min(8,(G.R&&G.R.capabilities&&G.R.capabilities.getMaxAnisotropy&&G.R.capabilities.getMaxAnisotropy())||4);
   t.generateMipmaps=true;t.minFilter=TH.LinearMipmapLinearFilter;t.magFilter=TH.LinearFilter;
   if(wrap)t.repeat.set(wrap,wrap);
   FAN.tex[key]=t;done++;
   if(done>=need){FAN.ready=1;fanBuildMats();dlog('Fantasie-Gfx-Texturen geladen')}
  },undefined,function(){done++;if(done>=need){FAN.ready=1;fanBuildMats();dlog('Fantasie-Gfx-Texturen teilweise fehlgeschlagen')}});
 }
 one('asp','asphalt_diff_512.jpg',10);
 one('aspN','asphalt_nor_512.jpg',10,false);
 one('aspR','asphalt_rough_512.jpg',10,false);
 one('grass','grass_diff_512.jpg',7);
 one('grassN','grass_nor_512.jpg',7,false);
 one('roof','roof_diff_512.jpg',5);
 one('plas','plaster_diff_512.jpg',4);
 one('wood','wood_diff_512.jpg',4);
 one('rock','rock_diff_512.jpg',4);
 one('rockN','rock_nor_512.jpg',4,false);
 one('sand','sand_diff_512.jpg',6);
 if(!FAN.leaf)FAN.leaf=fanLeafAtlas();
 if(need===0){FAN.ready=1;fanBuildMats()}
}

function fanLeafAtlas(){
 var c=document.createElement('canvas');c.width=256;c.height=256;var g=c.getContext('2d');
 g.clearRect(0,0,256,256);
 for(var i=0;i<110;i++){
  var x=12+Math.random()*232,y=12+Math.random()*232,rx=5+Math.random()*18,ry=3+Math.random()*14;
  g.fillStyle='rgba('+(22+Math.random()*60|0)+','+(55+Math.random()*120|0)+','+(12+Math.random()*45|0)+','+(.45+Math.random()*.5)+')';
  g.beginPath();g.ellipse(x,y,rx,ry,Math.random()*3.1,0,6.3);g.fill();
 }
 var TH=window.THREE,t=new TH.CanvasTexture(c);
 t.colorSpace=TH.SRGBColorSpace;t.wrapS=t.wrapT=TH.RepeatWrapping;t.needsUpdate=true;
 return t;
}

function fanBuildMats(){
 if(!window.THREE||!G||!G.ok)return;
 var TH=window.THREE,tex=FAN.tex,dummy=tex.asp||new TH.Texture();
 var VS_F='attribute vec3 aP;attribute vec4 aC;uniform mat4 uM;uniform mat4 uVP;uniform vec3 uTint;uniform vec3 uCam;'
 +'varying vec3 vW;varying vec3 vC;varying float vD;varying float vMat;'
 +'void main(){vec4 w=uM*vec4(aP,1.0);vW=w.xyz+uCam;gl_Position=uVP*w;'
 +'vC=mix(aC.rgb,uTint*min(1.25,aC.r*1.12),step(0.95,aC.a)*aC.a);vMat=aC.a;vD=length(w.xyz);}';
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
 +' float vert=0.0;float rough=.78;float metal=0.0;'
 +' if(mat>0.95){mat=-1.0;}'
 +' else if(mat<0.05){if(gr>0.045)mat=0.22;else if(lum<0.46&&c.b>=c.r*0.92)mat=0.12;'
 +'  else if(c.r>c.g*1.2&&c.r>0.4&&c.g<0.55)mat=0.42;else if(c.r>0.45&&c.g>0.28&&c.b<0.3)mat=0.88;'
 +'  else if(lum>0.62&&abs(c.r-c.g)<0.1)mat=0.32;else if(lum>0.35)mat=0.52;}'
 +' if(mat>0.38&&mat<0.92&&mat<0.86)vert=1.0;'
 +' vec2 uv=mix(vW.xz,vec2(vW.x*0.65+vW.z*0.65,vW.y),vert)*0.32;'
 +' vec3 L=normalize(uSun);'
 +' vec3 N=mix(vec3(0.0,1.0,0.0),normalize(vec3(L.x,0.42,L.z)),vert);'
 /* Asphalt */
 +' if(mat>0.08&&mat<0.18){vec3 td=texture2D(uAsp,uv*1.7).rgb;vec3 tn=texture2D(uAspN,uv*1.7).rgb*2.0-1.0;'
 +'  rough=texture2D(uAspR,uv*1.7).r;N=normalize(N+tn*0.5);'
 +'  float crack=step(0.96,n15(uv*16.0))*0.2;c=td*mix(vec3(0.85),vec3(1.05,1.0,0.95),1.0-uDesert)*(1.0-crack);'
 +'  c*=0.9+0.14*n15(uv*30.0);}'
 /* Gras / Sandboden */
 +' else if(mat>0.18&&mat<0.30){'
 +'  if(uDesert>0.5){vec3 sd=texture2D(uSand,uv*0.85).rgb;vec3 rk=texture2D(uRock,uv*0.55).rgb;'
 +'   c=mix(sd*vec3(1.15,0.95,0.75),rk*vec3(1.05,0.75,0.55),n15(uv*3.2)*0.45);rough=0.92;}'
 +'  else{vec3 td=texture2D(uGrass,uv*0.95).rgb;vec3 tn=texture2D(uGrassN,uv*0.95).rgb*2.0-1.0;'
 +'   N=normalize(N+tn*0.55);c=td*vec3(0.82,1.12,0.68)*mix(0.85,1.12,lum);rough=0.94;}}'
 /* Gehweg */
 +' else if(mat>0.30&&mat<0.38){float tile=step(0.07,fract(uv.x*3.4))*step(0.07,fract(uv.y*3.4));'
 +'  vec3 base=mix(vec3(0.36,0.36,0.34),vec3(0.86,0.85,0.82),tile);c=base*(0.9+n15(uv*12.0)*0.14);rough=0.86;}'
 /* Dach */
 +' else if(mat>0.38&&mat<0.48){vec3 td=texture2D(uRoof,uv*2.6).rgb;'
 +'  float row=fract(uv.y*10.0);c=td*vec3(1.22,0.9,0.76)*(0.88+0.18*step(0.12,row));rough=0.7;vert=1.0;}'
 /* Putz */
 +' else if(mat>0.48&&mat<0.58){vec3 td=texture2D(uPlas,uv*1.5).rgb;c=td*mix(vec3(0.92),c,0.42)*1.15;rough=0.82;vert=1.0;}'
 /* Holz */
 +' else if(mat>0.58&&mat<0.68){vec3 td=texture2D(uWood,uv*1.9).rgb;c=td*mix(vec3(1.05),c,0.38);rough=0.66;vert=1.0;}'
 /* Metall */
 +' else if(mat>0.68&&mat<0.78){c=vec3(0.58,0.61,0.65)*(0.55+lum*0.55);metal=0.9;rough=0.22;vert=1.0;}'
 /* Laub */
 +' else if(mat>0.78&&mat<0.86){vec3 lf=texture2D(uLeaf,uv*2.4+vW.y*0.05).rgb;c=mix(c,lf,0.85)*1.05;rough=0.96;}'
 /* Fels */
 +' else if(mat>0.86&&mat<0.94){vec3 td=texture2D(uRock,uv*1.1).rgb;vec3 tn=texture2D(uRockN,uv*1.1).rgb*2.0-1.0;'
 +'  N=normalize(N+tn*0.7);c=td*mix(vec3(1.1,0.85,0.65),c,0.35);rough=0.88;}'
 +' float ndl=max(0.0,dot(N,L));float hemi=0.2+0.8*max(0.0,N.y);'
 +' vec3 V=normalize(-vW);float spec=pow(max(0.0,dot(normalize(L+V),N)),mix(8.0,96.0,1.0-rough))*(metal*0.65+0.05);'
 +' c*=uDark*(0.3*hemi+0.7*ndl+0.1);c+=vec3(spec)*vec3(1.0,0.97,0.9);'
 +' float groundShadow=smoothstep(0.0,1.6,vW.y);c*=mix(0.52,1.0,groundShadow);'
 +' c*=mix(0.78,1.0,1.0-vert*0.2);'
 +' float f=clamp((vD-uFogR.x)/(max(40.0,uFogR.y-uFogR.x)),0.0,1.0);'
 +' f=f*f*(3.0-2.0*f)*max(uFogMax,0.7);'
 +' vec3 haze=mix(uFog,mix(vec3(0.72,0.82,0.88),vec3(0.9,0.82,0.68),uDesert),0.38);c=mix(c,haze,f);'
 +' c=c/(c+vec3(0.78));'
 +' gl_FragColor=vec4(clamp(c,0.0,1.0),uA);'
 +'}';
 var uni=t3Uni([
  ['uM',m4()],['uVP',m4()],['uTint',[1,1,1]],['uFog',[0,0,0]],['uFogR',[0,1]],['uFogMax',1],
  ['uA',1],['uDark',1],['uCam',[0,0,0]],['uTex',1],['uSun',[0.4,0.85,0.25]],['uDesert',0],
  ['uAsp',tex.asp||dummy],['uAspN',tex.aspN||dummy],['uAspR',tex.aspR||dummy],
  ['uGrass',tex.grass||dummy],['uGrassN',tex.grassN||dummy],
  ['uRoof',tex.roof||dummy],['uPlas',tex.plas||dummy],['uWood',tex.wood||dummy],
  ['uLeaf',FAN.leaf||dummy],['uRock',tex.rock||dummy],['uRockN',tex.rockN||dummy],['uSand',tex.sand||dummy]
 ]);
 FAN.mats={main:t3Mat(VS_F,FS_F,uni),ghost:t3Mat(VS_F,FS_F,uni,{blend:1})};
}

function fanApplyRenderer(on){
 if(!G||!G.R||!window.THREE)return;
 var TH=window.THREE;
 if(on){
  TH.ColorManagement.enabled=true;
  G.R.outputColorSpace=TH.SRGBColorSpace;
  G.R.toneMapping=TH.ACESFilmicToneMapping;
  G.R.toneMappingExposure=1.1;
  if(G.R.shadowMap)G.R.shadowMap.enabled=false;
 }else if(!(typeof R!=='undefined'&&R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route))){
  TH.ColorManagement.enabled=false;
  G.R.outputColorSpace=TH.LinearSRGBColorSpace;
  G.R.toneMapping=TH.NoToneMapping;
 }
}

/* --- Dekoration: wald dicht bewaldet, canyon Fels/Leitplanke, keine Zäune auf der Spur --- */
function fanDecorate(r){
 if(!r||!r.sp||r._fanDecor)return;r._fanDecor=1;r.fanGfx=1;
 var N=r.n,bg=r.theme.bg,desert=bg==='desert';
 for(var i=0;i<N;i++){
  r.sp[i]=(r.sp[i]||[]).filter(function(s){
   if(s.t==='fence'||s.t==='rail'||s.t==='pole'||s.t==='snowpole'||s.t==='wall')return false;
   if((s.t==='house'||s.t==='chalet')&&Math.abs(s.x||0)<10)return false;
   if((s.t==='rock'||s.t==='rockred'||s.t==='cactus')&&Math.abs(s.x||0)<5.2)return false;
   return true});
  var arr=r.sp[i],vil=fanVillage(r,i),side=hash(i*2.1)<.55?-1:1,gr=Math.abs(r.gr[i]||0);
  if(desert){
   if(i%6===0&&hash(i*8.2)<.7)arr.push({t:'rockred',x:side*(7.5+hash(i*3)*8),sc:.7+hash(i)*.9});
   if(i%5===2&&hash(i*9.1)<.65)arr.push({t:'cactus',x:side*(8+hash(i*4)*10),sc:.6+hash(i*2)*.8});
   if(i%7===3&&hash(i*10.4)<.55)arr.push({t:'bush',x:side*(6.8+hash(i)*4),sc:.4+hash(i)*.5});
   if(gr>.05&&i%4===0)arr.push({t:'guard',x:side*(4.9+hash(i)*.12)});
   if(gr>.07&&i%5===2)arr.push({t:'guard',x:-side*(4.9+hash(i*1.4)*.12)});
   if(vil&&i%18===4)arr.push({t:'house',x:side*(11+hash(i)*3),hi:1});
   if(vil&&i%28===10)arr.push({t:'car',x:side*(7.2+hash(i)*.3)});
   if(i%40===8)arr.push({t:'sign',x:side*5.9});
  }else{
   /* Wald: Chalets in Lichtungen, dichte Vegetation, Leitplanke nur in Steilstellen */
   if(vil&&i%4===0&&hash(i*11.3)<.85)arr.push({t:'chalet',x:side*(10.5+hash(i*4)*3.5),hi:1});
   if(vil&&i%6===2&&hash(i*9.7)<.7)arr.push({t:'chalet',x:-side*(11+hash(i*6)*3),hi:1});
   if(vil&&i%14===5&&hash(i*15)<.5)arr.push({t:'house',x:side*(14+hash(i)*4),hi:1});
   if(vil&&i%16===4&&hash(i*13)<.75)arr.push({t:'car',x:side*(7.1+hash(i)*.35)});
   if(i%12===0)arr.push({t:'lamp',x:side*(5.5+hash(i)*.15)});
   if(vil&&i%18===7)arr.push({t:'lamp',x:-side*5.5});
   if(gr>.06&&i%3===0)arr.push({t:'guard',x:side*(4.85+hash(i)*.1)});
   if(i%3===1&&hash(i*8.8)<.85)arr.push({t:'bush',x:side*(6.6+hash(i*2)*2.5),sc:.5+hash(i)*.85});
   if(i%2===0&&hash(i*10.4)<.8)arr.push({t:'pine',x:side*(9.5+hash(i*3)*7),sc:.65+hash(i*2)*.7});
   if(i%3===2&&hash(i*12.6)<.75)arr.push({t:'tree',x:side*(12+hash(i*5)*9),sc:.75+hash(i*3)*.8});
   if(i%4===3&&hash(i*14)<.6)arr.push({t:'pine',x:-side*(11+hash(i*6)*10),sc:.7+hash(i)*.9});
   if(i%5===1&&hash(i*16)<.55)arr.push({t:'rock',x:side*(8+hash(i)*6),sc:.5+hash(i)*.6});
   if(vil&&i%120===30)arr.push({t:'sign',x:side*5.85});
  }
  r.sp[i]=arr;
 }
}
['wald','canyon'].forEach(function(id){var r=ROUTES[id];if(r){r._fanDecor=0;fanDecorate(r)}});

function fanGuard(A,p,a){
 var metal=[.58,.61,.64],post=[.34,.36,.38],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.55,0,1.55].forEach(function(z){boxY(A,P(0,.4,z),.045,.4,.045,0,post,FAN_MAT_METAL)});
 boxY(A,P(0,.76,0),.035,.07,1.8,a,metal,FAN_MAT_METAL);
 boxY(A,P(0,.5,0),.035,.06,1.8,a,sh(metal,.88),FAN_MAT_METAL);
 boxY(A,P(.025,.63,0),.018,.18,1.8,a,sh(metal,1.06),FAN_MAT_METAL);
}
function fanHouse(A,p,a,t,h,h2){
 if(typeof house16120==='function'){house16120(A,p,a,t,h,h2);return}
 if(typeof house16119==='function'){house16119(A,p,a,t,h,h2);return}
 var cs=Math.cos(a),sn=Math.sin(a),chal=t==='chalet',hx=2.2+h*.45,hz=1.9+h*.3,y1=(h2>.6?2:1)*2.3+.1,rh=1.5+h*.25;
 var wc=chal?[.66,.44,.28]:[.96,.92,.84],rc=[.78,.30,.18];
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,y1*.5,0),hx,y1*.5,hz,a,wc,FAN_MAT_WALL);
 qd(A,P(-hx-0.5,y1-.3,-hz-.4),P(hx+.5,y1-.3,-hz-.4),P(hx+.5,y1+rh,0),P(-hx-.5,y1+rh,0),rc,FAN_MAT_ROOF);
 qd(A,P(hx+.5,y1-.3,hz+.4),P(-hx-.5,y1-.3,hz+.4),P(-hx-.5,y1+rh,0),P(hx+.5,y1+rh,0),sh(rc,1.1),FAN_MAT_ROOF);
}
function fanTree(A,p,sc,seed){
 if(typeof tree16120==='function'){tree16120(A,p,sc,seed);return}
 boxY(A,[p[0],p[1]+1.1*sc,p[2]],.15*sc,1.1*sc,.15*sc,0,[.36,.24,.14],FAN_MAT_WOOD);
 [[0,2.6,0,1.4,1.8],[.5,2.3,.3,.85,1.1],[-.45,2.45,-.35,.9,1.2]].forEach(function(b,i){
  octa(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,[[.2,.46,.16],[.26,.5,.18],[.16,.4,.12]][i%3]);
 });
}
function fanPine(A,p,sc){
 if(typeof pine16120==='function'){pine16120(A,p,sc,0);return}
 boxY(A,[p[0],p[1]+.65*sc,p[2]],.12*sc,.65*sc,.12*sc,0,[.3,.2,.12],FAN_MAT_WOOD);
 [[1.15,1.1,2.1],[.8,2.15,1.6],[.5,3.0,1.2],[.3,3.7,.85]].forEach(function(L,li){
  octa(A,[p[0],p[1]+L[1]*sc,p[2]],L[0]*sc,L[2]*sc*.7,[[.12,.32,.14],[.14,.36,.16],[.16,.38,.17],[.18,.4,.18]][li%4]);
 });
}
function fanBush(A,p,sc,seed){
 if(typeof bush16120==='function'){bush16120(A,p,sc,seed);return}
 [[0,0,0,.5,.6],[.25,.06,.08,.35,.45],[-.2,.05,-.1,.3,.4]].forEach(function(b,i){
  octa(A,[p[0]+b[0]*sc,p[1]+b[1]*sc,p[2]+b[2]*sc],b[3]*sc,b[4]*sc,[[.24,.46,.18],[.3,.42,.16],[.2,.4,.14]][i%3]);
 });
}
function fanRock(A,p,sc,seed,red){
 var c=red?[.72,.42,.28]:[.55,.52,.46];
 boxY(A,[p[0],p[1]+.45*sc,p[2]],.7*sc+seed*.3,.45*sc,.55*sc,seed*3,c,FAN_MAT_ROCK);
 boxY(A,[p[0]+.25*sc,p[1]+.25*sc,p[2]-.15*sc],.4*sc,.25*sc,.35*sc,seed*5,sh(c,.85),FAN_MAT_ROCK);
}
function fanCactus(A,p,sc){
 var g=[.22,.48,.28];
 boxY(A,[p[0],p[1]+1.1*sc,p[2]],.18*sc,1.1*sc,.18*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]+.35*sc,p[1]+1.3*sc,p[2]],.35*sc,.14*sc,.14*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]+.55*sc,p[1]+1.55*sc,p[2]],.12*sc,.35*sc,.12*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]-.3*sc,p[1]+.95*sc,p[2]],.28*sc,.12*sc,.12*sc,0,g,FAN_MAT_LEAF);
 boxY(A,[p[0]-.45*sc,p[1]+1.15*sc,p[2]],.11*sc,.3*sc,.11*sc,0,g,FAN_MAT_LEAF);
}

var _spr3_fan=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 if(!isFanGfx(r))return _spr3_fan(A,r,i,so,O,water,hgt);
 var t=so.t;
 if(t==='fence'||t==='rail'||t==='pole'||t==='snowpole'||t==='wall')return;
 var x=so.x,C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
 if(t==='house'||t==='chalet'){boxY(A,[p[0],p[1]+.02,p[2]],2.5,.02,2.1,a,[.12,.14,.1],FAN_MAT_AUTO);fanHouse(A,p,a,t,h,hash(i*31+7));return}
 if(t==='guard'){fanGuard(A,p,a);return}
 if(t==='car'){boxY(A,[p[0],p[1]+.015,p[2]],1.0,.015,1.9,a,[.1,.1,.1],FAN_MAT_AUTO);(typeof car16119==='function'?car16119:function(){})(A,p,a,h);return}
 if(t==='lamp'){(typeof lamp16119==='function'?lamp16119:function(){})(A,p,a);return}
 if(t==='sign'){(typeof sign16119==='function'?sign16119:function(){})(A,p,a);return}
 if(t==='bush'){fanBush(A,p,so.sc||1,h);return}
 if(t==='tree'){boxY(A,[p[0],p[1]+.02,p[2]],1.0*(so.sc||1),.02,1.0*(so.sc||1),0,[.1,.12,.08],FAN_MAT_AUTO);fanTree(A,p,so.sc||1,h);return}
 if(t==='pine'){boxY(A,[p[0],p[1]+.02,p[2]],.85*(so.sc||1),.02,.85*(so.sc||1),0,[.1,.12,.08],FAN_MAT_AUTO);fanPine(A,p,so.sc||1);return}
 if(t==='rock'||t==='rockred'){fanRock(A,p,so.sc||1,h,t==='rockred');return}
 if(t==='cactus'){fanCactus(A,p,so.sc||1);return}
 return _spr3_fan(A,r,i,so,O,water,hgt);
};

var _buildChunk_fan=buildChunk;
buildChunk=function(r,c){
 if(!isFanGfx(r)||G.spr===false)return _buildChunk_fan(r,c);
 fanLoadTex();
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,desert=bg==='desert',far=c3(th.far);
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 rd[1]=cmix(rd[0],rd[1],.35);rb[1]=cmix(rb[0],rb[1],.6);
 var edge=cmix(ln,[1,1,1],.22),walk0=[.78,.77,.74],walk1=[.68,.67,.64];
 function hgt(o,i){return terrHgt1651(r,o,i)}
 var XS=[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6.2,-5.4,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,5.4,6.2,10,14,20,28,40,60,85,120,180,260,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function qdm(a,b,c,d,col,mat){tri(A,a,b,c,col,mat);tri(A,a,c,d,col,mat)}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.04-.02,vil=fanVillage(r,i);
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,dy=0,mat=FAN_MAT_AUTO;
   if(am<3.45){col=rd[alt];col=[col[0]+grain,col[1]+grain,col[2]+grain];dy=.006;mat=FAN_MAT_ROAD}
   else if(am<3.62){col=edge;dy=.016;mat=FAN_MAT_ROAD}
   else if(am<3.7){col=rd[alt];mat=FAN_MAT_ROAD}
   else if(am<4.1){col=rb[alt];dy=.01;mat=FAN_MAT_ROAD}
   else if(am<5.4){var tile=((Math.floor(i/2)+Math.floor(am*2))%2)?walk0:walk1;col=vil?tile:cmix(tile,sd[alt],.25);dy=.022;mat=vil?FAN_MAT_WALK:FAN_MAT_GRASS}
   else if(am<6.2){col=vil?cmix(sd[alt],walk1,.3):sd[alt];mat=FAN_MAT_GRASS}
   else if(am<14){col=gr[alt];var v=(fbm2(i*.08,m*.08)-.5)*.2;col=[col[0]+v*.5,col[1]+v,col[2]+v*.4];
    if(!desert&&am>6&&am<12){var bn=fbm2(i*.15+m*.2,m*.12);if(bn>.48)col=cmix(col,[.12,.34,.1],(bn-.48)*1.5)}
    if(desert&&am>7){var rn=fbm2(i*.12,m*.1);if(rn>.55)col=cmix(col,[.55,.32,.2],(rn-.55)*1.2)}
    mat=FAN_MAT_GRASS}
   else{var tt=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,tt);
    if(am>60)col=cmix(col,far,.2+clamp((am-60)/160,0,.4));
    mat=desert?FAN_MAT_ROCK:FAN_MAT_GRASS}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   qdm(p0,p1,p2,p3,col,mat);return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  if(alt){
   qdm(XP(i,-.08,.014),XP(i,.08,.014),XP(j,.08,.014),XP(j,-.08,.014),ln,FAN_MAT_ROAD);
   qdm(XP(i,-3.52,.018),XP(i,-3.42,.018),XP(j,-3.42,.018),XP(j,-3.52,.018),edge,FAN_MAT_ROAD);
   qdm(XP(i,3.42,.018),XP(i,3.52,.018),XP(j,3.52,.018),XP(j,3.42,.018),edge,FAN_MAT_ROAD)}
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx==null){spr3(A,r,i,sp[q],O,false,hgt);continue}
   if(ty==='fence'||ty==='rail'||ty==='pole'||ty==='snowpole'||ty==='wall')continue;
   var asx=Math.abs(sx),limS=sx<0?cutL:cutR;
   var roadProp=ty==='lamp'||ty==='guard'||ty==='car'||ty==='sign';
   var houseLike=ty==='house'||ty==='chalet';
   if(houseLike&&asx<10)continue;
   if(roadProp){
    var cx=terrClamp1651(r,i,sx);if(Math.abs(cx)<4.5)continue;
    if(Math.abs(cx-sx)>.8)sx=cx+(sx<0?-0.2:0.2);
    if(Math.abs(sx)<4.6)continue;
    if(ty==='car'&&typeof R!=='undefined'&&R){
     var di=Math.floor((R.s||0)/SEG),dn=((i-di)%r.n+r.n)%r.n;if(dn>r.n/2)dn=r.n-dn;
     if(dn<4||Math.abs(sx)<6.6)continue}
    spr3(A,r,i,{t:ty,x:sx,sc:sp[q].sc,hi:sp[q].hi},O,false,hgt);continue}
   if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01)continue;
   if(houseLike){if(asx>limS+2&&limS<12)continue}else if(asx>limS-1)continue;
   if(houseOnOtherRoad1651(r,i,sx,houseLike?14:8))continue;
   spr3(A,r,i,sp[q],O,false,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};

var _buildInst11_fan=buildInst11;
buildInst11=function(r){
 _buildInst11_fan(r);
 if(!isFanGfx(r)||!G.i11||!G.i11.bk)return;
 var o=G.i11,bg=r.theme.bg,desert=bg==='desert',hgt=terr11(r),N=r.n,nC=o.nC;
 /* Keine Zaun-/Kegel-Instanzen; zusätzliche Grasbüschel */
 for(var c=0;c<nC;c++){var b=o.bk[c];if(!b)continue;if(b.fence)b.fence.length=0;if(b.pine)b.pine.length=0;if(b.tree)b.tree.length=0}
 function put(kind,i,off,sc,tint){if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,9))return;var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i),b=o.bk[Math.min(nC-1,Math.floor(i/CH))];b[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,hash(i*7+off)*6.28,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass')b.sh.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.5,sc*1.5,0)}
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){
  if(i%2===1&&hash(i*18.3+sd)<.9)put('grass',i,sd*(5.4+hash(i*1.5)*6),.55+hash(i)*.85,desert?[1.05,.92,.78]:[.9,1,.85]);
  if(!desert&&i%3===1&&hash(i*16.1+sd)<.7)put('bush',i,sd*(6.5+hash(i*2.4)*4),.4+hash(i)*.7,[1,.94,.88]);
 })}
 o.visKey=null;
 if(o.mesh){['pine','tree','fence'].forEach(function(k){if(o.mesh[k])o.mesh[k].cnt=0})}
};

var _drawBuf_fan=drawBuf;
drawBuf=function(o,M,tint){
 if(FAN.ready&&FAN.mats&&typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)){
  var u=t3U();u.uM=M;u.uTint=tint||[1,1,1];u.uSun=SUN10||[0.4,0.85,0.25];u.uTex=1;
  u.uDesert=R.route.theme&&R.route.theme.bg==='desert'?1:0;
  if(FAN.tex.asp)u.uAsp=FAN.tex.asp;if(FAN.tex.aspN)u.uAspN=FAN.tex.aspN;if(FAN.tex.aspR)u.uAspR=FAN.tex.aspR;
  if(FAN.tex.grass)u.uGrass=FAN.tex.grass;if(FAN.tex.grassN)u.uGrassN=FAN.tex.grassN;
  if(FAN.tex.roof)u.uRoof=FAN.tex.roof;if(FAN.tex.plas)u.uPlas=FAN.tex.plas;if(FAN.tex.wood)u.uWood=FAN.tex.wood;
  if(FAN.leaf)u.uLeaf=FAN.leaf;if(FAN.tex.rock)u.uRock=FAN.tex.rock;if(FAN.tex.rockN)u.uRockN=FAN.tex.rockN;if(FAN.tex.sand)u.uSand=FAN.tex.sand;
  t3Push(o.geo,u.uA<1?FAN.mats.ghost:FAN.mats.main,u);return;
 }
 return _drawBuf_fan(o,M,tint);
};

var _render3d_fan=typeof render3d==='function'?render3d:null;
if(_render3d_fan)render3d=function(){
 var want=typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route);
 if(want){fanLoadTex();fanApplyRenderer(1)}else if(!(typeof R!=='undefined'&&R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route)))fanApplyRenderer(0);
 return _render3d_fan.apply(this,arguments);
};

var _t3Flush_fan=t3Flush;
t3Flush=function(clear){
 if(typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)&&T3.U){
  T3.U.uFogMax=Math.max(T3.U.uFogMax||0,.7);
  if(T3.U.uFogR)T3.U.uFogR=[160,Math.min(T3.U.uFogR[1]||2200,1900)];
 }
 return _t3Flush_fan.apply(this,arguments);
};

/* Glaubwürdigere Fahrer auf Fantasie-Strecken (Hi-Gfx-Mesh wiederverwenden) */
function syncRiderFan(){
 if(typeof G==='undefined'||!G||!G.ok)return;
 try{var want=typeof R!=='undefined'&&R&&R.route&&isFanGfx(R.route)?1:0;
  if(want&&G.riderFan!==1){G.rider=mkBuf(typeof riderMeshHi16119==='function'?riderMeshHi16119():riderMesh());G.riderFan=1;G.riderHi=1}
  else if(!want&&G.riderFan===1&&!(R&&R.route&&typeof isHiGfx==='function'&&isHiGfx(R.route))){G.rider=mkBuf(riderMesh());G.riderFan=0;G.riderHi=0}}catch(e){}}
var _render_fanRider=render;
render=function(){var out=_render_fanRider.apply(this,arguments);syncRiderFan();return out};
var _startRide_fan=typeof startRide==='function'?startRide:null;
if(_startRide_fan){startRide=function(cfg){var out=_startRide_fan.apply(this,arguments);syncRiderFan();return out};if(typeof VT!=='undefined'&&VT)VT.startRide=startRide}
