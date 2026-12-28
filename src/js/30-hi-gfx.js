/* ========== v0.16.119: Hi-Gfx für see/coast/alp – Satteldächer, Fassaden, Autos, Vegetation, glaubwürdige Fahrer ========== */
var HIGFX_IDS={see:1,coast:1,alp:1};
function isHiGfx(r){return !!(r&&(r.hiGfx||HIGFX_IDS[r.id]))}
function hiGfxVillage(r,i){
 if(!isHiGfx(r))return false;
 var bg=r.theme&&r.theme.bg;
 if(bg==='alps'){var e=r.el[i],lo=r.minE||0,hi=r.maxE||1;return (e-lo)/(hi-lo+.01)<.42||Math.abs(r.gr[i])<.035}
 return Math.abs(r.gr[i]||0)<.045}

/* Häuser mind. ~11 m abseits (kein Anschnitt vor der Kamera, nichts auf der Fahrbahn) */
function hiGfxDecorate(r){
 if(!r||!r.sp||r._hiGfxDecor3)return;r._hiGfxDecor3=1;r._hiGfxDecor2=1;r.hiGfx=1;
 var N=r.n,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),alp=bg==='alps';
 for(var i=0;i<N;i++){
  r.sp[i]=(r.sp[i]||[]).filter(function(s){
   if((s.t==='house'||s.t==='chalet'))return false; /* alle neu setzen */
   if(s.t==='fence'||s.t==='wall'||s.t==='car'||s.t==='lamp'||s.t==='rail'||s.t==='sign')return false;
   if((s.t==='rock'||s.t==='rockred')&&Math.abs(s.x||0)<14)return false;
   return true});
  var arr=r.sp[i],vil=hiGfxVillage(r,i),sideLand=water?-1:(hash(i*2.1)<.55?-1:1);
  /* Dorfhaeuser / Chalets – klar abseits (kein Vordergrund-Anschnitt auf Phone) */
  if(vil&&i%5===0&&hash(i*11.3)<.85){
   var hx=sideLand*(12.5+hash(i*4.1)*3.5);
   if(!(water&&hx>0))arr.push({t:alp?'chalet':'house',x:hx,hi:1})}
  if(vil&&i%8===3&&hash(i*9.7)<.7){
   var hx2=-sideLand*(13+hash(i*6.2)*3);
   if(!(water&&hx2>0))arr.push({t:alp?'chalet':'house',x:hx2,hi:1})}
  if(vil&&i%13===6&&hash(i*15.2)<.5){
   var hx3=sideLand*(16.5+hash(i*1.4)*4);
   if(!(water&&hx3>0))arr.push({t:alp?'chalet':'house',x:hx3,hi:1})}
  /* Laternen am Trottoirrand */
  if(i%14===0)arr.push({t:'lamp',x:sideLand*(5.45+hash(i*3.3)*.2)});
  if(vil&&i%20===7)arr.push({t:'lamp',x:-sideLand*(5.45+hash(i*5.1)*.15)});
  /* Parkierte Autos – Bankett, sichtbar, nicht kamera-nah */
  if(vil&&i%16===4&&hash(i*13.1)<.85){
   var cx=sideLand*(7.1+hash(i*2.7)*.35);
   if(!(water&&cx>0))arr.push({t:'car',x:cx})}
  if(vil&&i%32===14&&hash(i*19.4)<.55){
   var cx2=-sideLand*(7.15+hash(i*4.8)*.3);
   if(!(water&&cx2>0))arr.push({t:'car',x:cx2})}
  /* Leitplanke */
  if(alp){
   if(i%2===0)arr.push({t:'rail',x:4.48+hash(i)*.08});
   if(i%2===1)arr.push({t:'rail',x:-(4.48+hash(i*1.7)*.08)});
   if(i%14===0)arr.push({t:'pole',x:-4.85});
  }else if(i%4===0&&!(water&&sideLand>0))arr.push({t:'rail',x:sideLand*(4.48+hash(i)*.1)});
  /* Niedrige Steinmauer hinter dem Trottoir */
  if(vil&&i%11===0&&hash(i*7.1)<.45){
   var wx=sideLand*(6.2+hash(i*1.9)*.2);
   if(!(water&&wx>0))arr.push({t:'wall',x:wx})}
  /* Ortsschild */
  if(vil&&i%160===40)arr.push({t:'sign',x:sideLand*5.85});
  /* Buesche / Baeume unterschiedlicher Groesse */
  if(i%4===1&&hash(i*8.8)<.7)arr.push({t:'bush',x:sideLand*(7.2+hash(i*2.2)*2.4),sc:.5+hash(i)*.8});
  if(i%6===2&&hash(i*10.4)<.55)arr.push({t:alp?'pine':'tree',x:sideLand*(11.5+hash(i*3.1)*6),sc:.65+hash(i*2)*.6});
  if(i%9===4&&hash(i*12.6)<.45)arr.push({t:alp?'pine':'tree',x:sideLand*(17+hash(i*5.2)*9),sc:.85+hash(i*3)*.75});
  /* Heckenzeile entlang Dorf */
  if(vil&&i%3===0&&hash(i*14.1)<.55)arr.push({t:'bush',x:sideLand*(6.5+hash(i)*.4),sc:.35+hash(i*2)*.35});
 }
}
['see','coast','alp'].forEach(function(id){var r=ROUTES[id];if(r){r._hiGfxDecor=0;r._hiGfxDecor2=0;hiGfxDecorate(r)}});

/* --- Haus: Satteldach, Ueberstand, Fenster mit Sprossen/Laeden, variable Fassaden --- */
function house16119(A,p,a,t,h,h2){
 var cs=Math.cos(a),sn=Math.sin(a),chal=t==='chalet';
 var hx=2.15+h*.5,hz=1.85+h*.35,st=h2>.68?2:1,y1=st*2.3+.12,rh=1.55+h*.3;
 var walls=chal
  ?[[.66,.44,.28],[.58,.38,.24],[.72,.50,.32],[.52,.34,.20],[.62,.40,.26]]
  :[[.96,.92,.84],[.93,.86,.72],[.90,.88,.80],[.97,.80,.60],[.88,.92,.86],[.92,.84,.70],[.86,.82,.76]];
 var roofs=chal
  ?[[.55,.22,.14],[.48,.20,.12],[.62,.26,.16],[.42,.24,.14]]
  :[[.78,.30,.18],[.72,.26,.16],[.62,.34,.22],[.48,.28,.20],[.82,.34,.20],[.58,.36,.28]];
 var wc=walls[Math.floor(h2*11.3)%walls.length],rc=roofs[Math.floor(h*13.1)%roofs.length];
 var sut=chal?[.38,.24,.14]:[[.18,.52,.30],[.68,.20,.16],[.24,.40,.62],[.58,.36,.18],[.70,.55,.22]][Math.floor(h2*7.7)%5];
 var gls=[.45,.62,.78],frame=[.97,.96,.92],door=chal?[.32,.18,.10]:[.42,.24,.14],plinth=sh(wc,.72);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 /* Sockel */
 boxY(A,P(0,.08,0),hx+.08,.08,hz+.08,a,plinth);
 /* Waende */
 qd(A,P(-hx,0,-hz),P(hx,0,-hz),P(hx,y1,-hz),P(-hx,y1,-hz),sh(wc,.86));
 qd(A,P(hx,0,hz),P(-hx,0,hz),P(-hx,y1,hz),P(hx,y1,hz),wc);
 [-1,1].forEach(function(sg){var c=sh(wc,sg>0?.78:.66);qd(A,P(sg*hx,0,-hz),P(sg*hx,0,hz),P(sg*hx,y1,hz),P(sg*hx,y1,-hz),c);tri(A,P(sg*hx,y1,-hz),P(sg*hx,y1,hz),P(sg*hx,y1+rh,0),c)});
 /* Holzlatten-Andeutung bei Chalets */
 if(chal){for(var ly=.35;ly<y1-.2;ly+=.38){boxY(A,P(0,ly,hz+.02),hx*.98,.03,.02,a,sh(wc,.9));boxY(A,P(0,ly,-hz-.02),hx*.98,.03,.02,a,sh(wc,.75))}}
 /* Satteldach mit Ueberstand + Untersicht */
 var ox=hx+.7,oz=hz+.8,ye=y1-rh*(oz-hz)/Math.max(.01,hz);
 qd(A,P(-ox,ye,-oz),P(ox,ye,-oz),P(ox,y1+rh,0),P(-ox,y1+rh,0),sh(rc,.8));
 qd(A,P(ox,ye,oz),P(-ox,ye,oz),P(-ox,y1+rh,0),P(ox,y1+rh,0),sh(rc,1.08));
 /* Dachuntersicht (warm) */
 qd(A,P(-hx,y1,-hz),P(hx,y1,-hz),P(ox,ye,-oz),P(-ox,ye,-oz),[.78,.68,.52]);
 qd(A,P(hx,y1,hz),P(-hx,y1,hz),P(-ox,ye,oz),P(ox,ye,oz),[.82,.72,.56]);
 /* First + Traufbrett */
 boxY(A,P(0,y1+rh+.05,0),.05,.06,ox*.92,a,sh(rc,.62));
 boxY(A,P(0,y1+.02,hz+.12),hx+.2,.04,.06,a,[.72,.62,.48]);
 boxY(A,P(0,y1+.02,-hz-.12),hx+.2,.04,.06,a,[.68,.58,.44]);
 /* Dachziegel-Streifen */
 for(var ti=0;ti<4;ti++){var ty=y1+rh*(.2+ti*.18);boxY(A,P(0,ty,0),.02,.02,ox*(.85-ti*.08),a,sh(rc,.7))}
 /* Fenster auf Langseiten (zur Strasse) + Giebelseiten (von vorne lesbar) */
 function winAt(cx,y0,zf,zs,withShut){
  qd(A,P(cx-.38,y0-.08,zf),P(cx+.38,y0-.08,zf),P(cx+.38,y0+.92,zf),P(cx-.38,y0+.92,zf),frame);
  qd(A,P(cx-.30,y0,zf+.02),P(cx+.30,y0,zf+.02),P(cx+.30,y0+.78,zf+.02),P(cx-.30,y0+.78,zf+.02),gls);
  boxY(A,P(cx,y0+.39,zf+.04),.02,.39,.02,0,frame);
  boxY(A,P(cx,y0+.39,zf+.04),.30,.02,.02,a,frame);
  boxY(A,P(cx,y0-.06,zf+.05),.42,.045,.07,a,sh(frame,.85));
  if(withShut){
   qd(A,P(cx-.58,y0,zs),P(cx-.34,y0,zs),P(cx-.34,y0+.78,zs),P(cx-.58,y0+.78,zs),sut);
   qd(A,P(cx+.34,y0,zs),P(cx+.58,y0,zs),P(cx+.58,y0+.78,zs),P(cx+.34,y0+.78,zs),sut);
   for(var sl=0;sl<3;sl++){var sy=y0+.15+sl*.22;boxY(A,P(cx-.46,sy,zs+.015),.1,.02,.012,a,sh(sut,.82));boxY(A,P(cx+.46,sy,zs+.015),.1,.02,.012,a,sh(sut,.82))}
  }
 }
 var nc=hx>2.3?3:2,dw=2*hx/nc;
 [-1,1].forEach(function(sg){var zf=sg*(hz+.03),zs=sg*(hz+.055);
  for(var s2=0;s2<st;s2++)for(var k=0;k<nc;k++){
   var cx=-hx+(k+.5)*dw,doorSlot=(s2===0&&k===(nc>>1));
   if(doorSlot){
    qd(A,P(cx-.38,0,zf),P(cx+.38,0,zf),P(cx+.38,1.85,zf),P(cx-.38,1.85,zf),door);
    boxY(A,P(cx+.28,.95,zf+.04),.04,.04,.04,0,[.82,.72,.38]);
    qd(A,P(cx-.24,1.2,zf+.025),P(cx+.24,1.2,zf+.025),P(cx+.24,1.6,zf+.025),P(cx-.24,1.6,zf+.025),gls);
    continue}
   winAt(cx,s2*2.25+.95,zf,zs,true);
  }});
 /* Giebelfenster (von vorne entlang der Strasse lesbar) */
 [-1,1].forEach(function(sg){var xf=sg*(hx+.025),xo=sg*.03;
  for(var s2=0;s2<st;s2++){
   var y0=s2*2.25+1.05;
   qd(A,P(xf,y0-.1,-.36),P(xf,y0-.1,.36),P(xf,y0+.9,.36),P(xf,y0+.9,-.36),frame);
   qd(A,P(xf+xo,y0,-.28),P(xf+xo,y0,.28),P(xf+xo,y0+.72,.28),P(xf+xo,y0+.72,-.28),gls);
   boxY(A,P(xf+xo*1.2,y0+.36,0),.025,.36,.025,0,frame);
   boxY(A,P(xf+xo*1.2,y0+.36,0),.025,.025,.28,a,frame);
  }
 });
 /* Kamin */
 boxY(A,P(hx*.35,y1+rh+.4,hz*.1),.2,.45,.2,a,[.58,.50,.44]);
 boxY(A,P(hx*.35,y1+rh+.62,hz*.1),.24,.06,.24,a,[.48,.42,.38]);
 if(chal){
  boxY(A,P(0,y1*.52,hz+.18),hx*.85,.06,.14,a,[.42,.28,.16]);
  [-.65,0,.65].forEach(function(x){boxY(A,P(x,y1*.52+.32,hz+.18),.04,.32,.04,0,[.42,.28,.16])})
 }
}

function car16119(A,p,a,h){
 var cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 var body=[[.82,.84,.88],[.14,.52,.32],[.70,.14,.12],[.96,.94,.90],[.18,.32,.68],[.92,.74,.16],[.55,.55,.58]][Math.floor(h*23)%7];
 var cab=cmix(body,[.08,.10,.12],.45),glass=[.35,.48,.62],tire=[.08,.08,.09],trim=[.9,.9,.92],lite=[.95,.9,.55];
 qd(A,P(-.95,.28,-1.95),P(.95,.28,-1.95),P(.95,.28,1.7),P(-.95,.28,1.7),sh(body,.68));
 qd(A,P(-.95,.28,-1.95),P(.95,.28,-1.95),P(.88,.82,-1.6),P(-.88,.82,-1.6),body);
 qd(A,P(.95,.28,1.7),P(-.95,.28,1.7),P(-.88,.82,1.45),P(.88,.82,1.45),sh(body,.95));
 [-1,1].forEach(function(sg){qd(A,P(sg*.95,.28,-1.95),P(sg*.95,.28,1.7),P(sg*.88,.82,1.45),P(sg*.88,.82,-1.6),sh(body,sg>0?.85:.7))});
 qd(A,P(-.8,.82,-.3),P(.8,.82,-.3),P(.7,1.35,.55),P(-.7,1.35,.55),cab);
 qd(A,P(.8,.82,1.2),P(-.8,.82,1.2),P(-.7,1.35,.55),P(.7,1.35,.55),glass);
 [-1,1].forEach(function(sg){qd(A,P(sg*.8,.82,-.3),P(sg*.8,.82,1.2),P(sg*.7,1.35,.55),P(sg*.7,1.35,.0),glass)});
 boxY(A,P(0,.82,-1.72),.75,.05,.1,a,trim);boxY(A,P(0,.82,1.55),.75,.05,.1,a,trim);
 boxY(A,P(-.7,.55,-1.9),.12,.1,.06,a,lite);boxY(A,P(.7,.55,-1.9),.12,.1,.06,a,lite);
 boxY(A,P(-.7,.55,1.65),.12,.1,.06,a,[.85,.15,.12]);boxY(A,P(.7,.55,1.65),.12,.1,.06,a,[.85,.15,.12]);
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(w){boxY(A,P(w[0]*.85,.22,w[1]*1.15),.22,.22,.34,a,tire);boxY(A,P(w[0]*.85,.22,w[1]*1.15),.1,.1,.12,a,trim)})
}
function lamp16119(A,p,a){
 var pole=[.48,.50,.54],head=[.98,.95,.78],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,2.5,0),.055,2.5,.055,0,pole);
 boxY(A,P(0,5.0,.42),.06,.06,.52,a,pole);
 boxY(A,P(0,4.78,.82),.26,.2,.26,a,head);
 boxY(A,P(0,.08,0),.22,.08,.22,0,sh(pole,.65))}
function rail16119(A,p,a){
 var metal=[.7,.72,.74],post=[.42,.44,.48],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.55,0,1.55].forEach(function(z){boxY(A,P(0,.42,z),.04,.42,.04,0,post)});
 boxY(A,P(0,.7,0),.03,.04,1.85,a,metal);boxY(A,P(0,.38,0),.03,.04,1.85,a,sh(metal,.88))}
function wall16119(A,p,a,h){
 var stone=cmix([.7,.66,.58],[.5,.46,.40],h),cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,.36,0),.2,.36,1.5,a,stone);boxY(A,P(0,.74,0),.24,.05,1.55,a,sh(stone,1.12))}
function sign16119(A,p,a){
 var white=[.97,.97,.97],blue=[.12,.28,.62],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,1.15,0),.05,1.15,.05,0,[.4,.4,.42]);
 qd(A,P(-.62,1.55,-.02),P(.62,1.55,-.02),P(.62,2.5,-.02),P(-.62,2.5,-.02),white);
 qd(A,P(-.52,1.65,-.03),P(.52,1.65,-.03),P(.52,2.4,-.03),P(-.52,2.4,-.03),blue)}

/* Glaubwuerdigerer Fahrer (nur Hi-Gfx): groesserer Helm, klareres Trikot – Yaw/Pedale unveraendert */
function riderMeshHi16119(){
 var A=[],sk=[.90,.74,.58],nv=[.08,.09,.12],wh=[.98,.98,.99],gl=[.10,.12,.16],helm=[.97,.97,.98],visor=[.08,.10,.14];
 /* wie riderMesh, aber Helm/Visier/Taschen markanter (ohne Orientierung zu aendern) */
 ell152(A,[0,1.00,-.18],.155,.095,.128,nv,0,18);
 cap152(A,[0,1.06,-.10],[0,1.24,.08],.122,.130,[.94,.94,.94],1,14);
 cap152(A,[0,1.24,.08],[0,1.40,.28],.130,.160,[.95,.95,.95],1,16);
 ell152(A,[0,1.41,.30],.175,.072,.086,[.95,.95,.95],1,14);
 cap152(A,[0,1.38,.28],[0,1.46,.36],.115,.068,[.95,.95,.95],1,12);
 cap152(A,[0,1.26,.12],[0,1.31,.18],.145,.150,[.88,.90,.94],0,12,false);
 /* Ruecken-Taschen deutlicher */
 [-.08,0,.08].forEach(function(px){
  ell152(A,[px,1.12,px===0?-.155:-.140],.036,.055,.028,[.68,.68,.70],1,8);
  boxB(A,[px,1.175,px===0?-.168:-.152],[.03,0,0],[0,.012,0],[0,0,.014],[.18,.22,.28],0);
 });
 ell152(A,[0,1.46,.36],.068,.024,.058,[.12,.14,.18],0,10);
 cap152(A,[0,1.47,.37],[0,1.56,.43],.040,.038,sk,0,10);
 [-1,1].forEach(function(sd){
  cap152(A,[sd*.145,1.40,.30],[sd*.215,1.34,.36],.060,.048,[.95,.95,.95],1,10);
  cap152(A,[sd*.214,1.345,.355],[sd*.248,1.22,.45],.046,.036,[.93,.93,.93],1,10);
  cap152(A,[sd*.247,1.225,.448],[sd*.250,1.20,.46],.038,.036,[.10,.12,.16],0,8);
  cap152(A,[sd*.248,1.205,.46],[sd*.230,1.02,.56],.034,.028,sk,0,10);
  ell152(A,[sd*.228,1.01,.57],.042,.034,.052,gl,0,8);
 });
 /* Kopf */
 ell152(A,[0,1.58,.46],.074,.074,.086,sk,0,12);
 boxB(A,[0,1.58,.545],[.072,0,0],[0,.02,0],[0,0,.02],visor,0);
 /* Helm groesser + Visierband rundum (von hinten lesbar) */
 ell152(A,[0,1.64,.45],.128,.108,.175,helm,0,16);
 ell152(A,[0,1.68,.45],.034,.085,.168,wh,1,10);
 ell152(A,[0,1.57,.43],.122,.042,.155,visor,0,12);
 /* Helmruecken-Kante */
 boxB(A,[0,1.62,.28],[.09,0,0],[0,.035,0],[0,0,.02],sh(helm,.88),0);
 [-.055,0,.055].forEach(function(vx){boxB(A,[vx,1.61,.27],[.016,0,0],[0,.018,0],[0,0,.014],[.12,.14,.2],0)});
 ell152(A,[0,1.53,.33],.02,.014,.014,[.15,.18,.22],0,6);
 return A}

var _spr3_hi=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 var t=so.t,x=so.x;
 if(water&&x>6&&t!=='boat'&&t!=='car'&&t!=='lamp'&&t!=='rail'&&t!=='wall'&&t!=='sign')x=-Math.abs(x);
 if(isHiGfx(r)&&(t==='house'||t==='chalet'||t==='car'||t==='lamp'||t==='rail'||t==='wall'||t==='sign'||((t==='bush'||t==='tree'||t==='pine')&&so.sc))){
  if(water&&x>6&&(t==='house'||t==='chalet'||t==='car'||t==='lamp'||t==='wall'||t==='sign'))x=-Math.abs(x);
  var C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
  if(t==='house'||t==='chalet'){house16119(A,p,a,t,h,hash(i*31+7));return}
  if(t==='car'){car16119(A,p,a,h);return}
  if(t==='lamp'){lamp16119(A,p,a);return}
  if(t==='rail'){rail16119(A,p,a);return}
  if(t==='wall'){wall16119(A,p,a,h);return}
  if(t==='sign'){sign16119(A,p,a);return}
  if(t==='bush'){var sc=so.sc||1;octa(A,[p[0],p[1]-.02,p[2]],.5*sc,.65*sc,[.26,.46,.20]);octa(A,[p[0]+.22*sc,p[1]+.12*sc,p[2]+.08*sc],.38*sc,.48*sc,[.30,.50,.22]);octa(A,[p[0]-.18*sc,p[1]+.08*sc,p[2]-.1*sc],.32*sc,.4*sc,[.22,.42,.18]);return}
  if(t==='tree'){var sc2=so.sc||1;boxY(A,[p[0],p[1]+.75*sc2,p[2]],.15*sc2,.75*sc2,.15*sc2,0,[.36,.24,.14]);blobish16119(A,p[0],p[1]+2.5*sc2,p[2],1.35*sc2,1.9*sc2,[.20,.42,.16],i);blobish16119(A,p[0]+.35*sc2,p[1]+2.1*sc2,p[2]+.2*sc2,.7*sc2,1.0*sc2,[.24,.46,.18],i+3);return}
  if(t==='pine'){var sc3=so.sc||1;boxY(A,[p[0],p[1]+.55*sc3,p[2]],.13*sc3,.55*sc3,.13*sc3,0,[.32,.22,.12]);pyr(A,[p[0],p[1]+.9*sc3,p[2]],1.15*sc3,3.0*sc3,h*2,[.12,.32,.14]);pyr(A,[p[0],p[1]+2.1*sc3,p[2]],.8*sc3,2.1*sc3,h*3,[.14,.36,.16]);pyr(A,[p[0],p[1]+3.2*sc3,p[2]],.45*sc3,1.4*sc3,h*4,[.16,.38,.18]);return}
 }
 return _spr3_hi(A,r,i,so,O,water,hgt)};
function blobish16119(A,cx,cy,cz,r,h,col,seed){
 var seg=6,k,up=[],lo=[];
 for(k=0;k<seg;k++){var a=k/seg*Math.PI*2,r1=r*(.78+.35*hash(k*3.1+seed)),r2=r*(.72+.4*hash(k*5.2+seed*2));
  up.push([cx+Math.cos(a)*r1*.8,cy+h*.18,cz+Math.sin(a)*r1*.8]);lo.push([cx+Math.cos(a)*r2,cy-h*.2,cz+Math.sin(a)*r2])}
 var top=[cx,cy+h*.5,cz],bot=[cx,cy-h*.45,cz];
 for(k=0;k<seg;k++){var q=(k+1)%seg;tri(A,up[k],up[q],top,sh(col,1.1));qd(A,lo[k],lo[q],up[q],up[k],sh(col,.9));tri(A,lo[q],lo[k],bot,sh(col,.65))}}

/* Trottoir + Fahrbahnkante; Autos/Laternen trotz enger Kehren zeichnen */
var _buildChunk_hi=buildChunk;
buildChunk=function(r,c){
 if(!isHiGfx(r)||G.spr===false)return _buildChunk_hi(r,c);
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,water=(bg==='sea'||bg==='lake'),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3);
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 rd[1]=cmix(rd[0],rd[1],.35);rb[1]=cmix(rb[0],rb[1],.6);
 var edge=cmix(ln,[1,1,1],.15),walk0=[.76,.75,.72],walk1=[.70,.69,.66];
 function hgt(o,i){return terrHgt1651(r,o,i)}
 var XS=[-400,-260,-180,-120,-85,-60,-40,-28,-20,-14,-10,-6.2,-5.4,-4.1,-3.7,-3.62,-3.45,3.45,3.62,3.7,4.1,5.4,6.2,10,14,20,28,40,60,85,120,180,260,400],loop=isLoop(r);
 function XP(i,o,dy){var C=rpos(r,i),R0=rright(r,i);o=terrClamp1651(r,i,o);return [C[0]+R0[0]*o-O[0],C[1]+hgt(o,i)+(dy||0)-O[1],C[2]+R0[2]*o-O[2]]}
 function aoOf(o){var a=Math.abs(o);return a<=4.1?1:a<6?.82:a<10?.9:.97}
 for(var i=i0;i<i1;i++){var j=i+1;if(j>=r.n){if(!loop)break;j=0}var alt=Math.floor(i/3)%2,grain=hash(i*3.7)*.05-.025,vil=hiGfxVillage(r,i);
  var emitQ=function(k){var a=XS[k],b=XS[k+1],m=(a+b)/2,am=Math.abs(m),col,lit=true,dy=0;
   if(am<3.45){col=rd[alt];col=[col[0]+grain,col[1]+grain,col[2]+grain];lit=false;dy=.006}
   else if(am<3.62){col=edge;lit=false;dy=.016}
   else if(am<3.7){col=rd[alt];lit=false}
   else if(am<4.1){col=rb[alt];lit=false;dy=.01}
   else if(am<5.4){var tile=((Math.floor(i/2)+Math.floor(am*2))%2)?walk0:walk1;col=vil?tile:cmix(tile,sd[alt],.25);lit=false;dy=.02}
   else if(am<6.2){col=vil?cmix(sd[alt],walk1,.3):sd[alt];if(bg==='alps')col=cmix(col,gr[alt],.85)}
   else if(water&&m>0&&am>=14){col=wcol;lit=false}else if(water&&m>0)col=sd[alt];
   else if(am<14){col=gr[alt];var v=(fbm2(i*.08,m*.08)-.5)*.22;col=[col[0]+v*.55,col[1]+v,col[2]+v*.45];
    if(am>6&&am<12){var bushN=fbm2(i*.15+m*.2,m*.12);if(bushN>.52)col=cmix(col,[.16,.36,.12],(bushN-.52)*1.5)}
    if(am>8&&am<13){var bush2=fbm2(i*.2+3,m*.18);if(bush2>.6)col=cmix(col,[.28,.42,.16],(bush2-.6)*1.2)}
    if(bg==='alps'&&m<0){var pN=clamp((fbm2(i*.11+m*.09,m*.07)-.35)/.37,0,1);pN=pN*pN*(3-2*pN);col=cmix(col,[.18,.36,.14],pN*.3)}}
   else{var t=am<40?.18:am<120?.42:.68;col=cmix(gr[1-alt],far,t);
    if(bg==='alps'&&am>28){col=cmix(col,[.16,.34,.16],(function(tt){tt=clamp(tt,0,1);return tt*tt*(3-2*tt)})((am-28)/(110-28))*.5)}
    if(am>70)col=cmix(col,far,.15+clamp((am-70)/180,0,.3));
    if(bg==='alps'&&m<0&&am<55){var midP=clamp((fbm2(i*.07+2.1,m*.05)-.28)/.40,0,1);midP=midP*midP*(3-2*midP);col=cmix(col,[.14,.32,.15],midP*.24)}
    var v2=(fbm2(i*.05,m*.03)-.5)*.14;col=[col[0]+v2,col[1]+v2,col[2]+v2]}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   if(lit)qdL(A,p0,p1,p2,p3,col,[aoOf(a),aoOf(b),aoOf(b),aoOf(a)]);else qd(A,p0,p1,p2,p3,col);
   return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  if(alt)qd(A,XP(i,-.08,.014),XP(i,.08,.014),XP(j,.08,.014),XP(j,-.08,.014),ln);
  qd(A,XP(i,-3.52,.018),XP(i,-3.42,.018),XP(j,-3.42,.018),XP(j,-3.52,.018),edge);
  qd(A,XP(i,3.42,.018),XP(i,3.52,.018),XP(j,3.52,.018),XP(j,3.42,.018),edge);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx==null){spr3(A,r,i,sp[q],O,water,hgt);continue}
   var asx=Math.abs(sx),limS=sx<0?cutL:cutR;
   var roadProp=ty==='lamp'||ty==='rail'||ty==='car'||ty==='wall'||ty==='sign'||ty==='pole';
   var houseLike=ty==='house'||ty==='chalet';
   if(houseLike&&asx<11.5)continue;
   /* Props am Rand: bei enger Kehre x clampen statt verwerfen */
   if(roadProp){
    var cx=terrClamp1651(r,i,sx);if(Math.abs(cx)<4.35)continue;
    if(Math.abs(cx-sx)>.8)sx=cx+(sx<0?-0.15:0.15);
    if(Math.abs(sx)<4.4)continue;
    /* Autos nicht direkt neben/hinter der Kamera (sonst Anschnitt im Vordergrund) */
    if(ty==='car'&&typeof R!=='undefined'&&R){
     var di=Math.floor((R.s||0)/SEG),dn=((i-di)%r.n+r.n)%r.n;if(dn>r.n/2)dn=r.n-dn;
     if(dn<4)continue;
     if(Math.abs(sx)<6.6)continue}
    /* Autos/Laternen: keine houseOnOtherRoad-Cull (sonst verschwinden sie in Kehren) */
    if(ty!=='car'&&ty!=='lamp'&&houseOnOtherRoad1651(r,i,sx,6))continue;
    var so2={t:ty,x:sx,sc:sp[q].sc,hi:sp[q].hi};spr3(A,r,i,so2,O,water,hgt);continue}
   if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01)continue;
   if(houseLike){if(asx>limS+2&&limS<12)continue}
   else if(asx>limS-1)continue;
   var md=houseLike?14:8;if(houseOnOtherRoad1651(r,i,sx,md))continue;
   spr3(A,r,i,sp[q],O,water,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};

/* Dichtere, vielfaeltigere Vegetation */
var _buildInst11_hi=buildInst11;
buildInst11=function(r){
 _buildInst11_hi(r);
 if(!isHiGfx(r)||!G.i11||!G.i11.bk)return;
 var o=G.i11,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),hgt=terr11(r),N=r.n,nC=o.nC;
 function put(kind,i,off,sc,tint){if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,9))return;var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i),b=o.bk[Math.min(nC-1,Math.floor(i/CH))];b[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,hash(i*7+off)*6.28,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass')b.sh.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.5,sc*1.5,0)}
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){if(water&&sd>0)return;
  if(i%2===0&&hash(i*14.2+sd)<.65)put(bg==='alps'?'pine':'tree',i,sd*(9.5+hash(i*3.8)*15),.5+hash(i*4.4)*.9,[.9+hash(i)*.15,.85+hash(i*2)*.2,.82]);
  if(i%3===1&&hash(i*16.1+sd)<.75)put('bush',i,sd*(6.4+hash(i*2.4)*5),.45+hash(i)*.8,[1,.92+hash(i*3)*.15,.88]);
  if(i%4===2&&hash(i*17.7+sd)<.5)put(bg==='alps'?'pine':'tree',i,sd*(20+hash(i*6)*26),.8+hash(i*5)*.95,[.88,.95,.85]);
  if(i%2===1&&hash(i*18.3+sd)<.88&&bg!=='desert')put('grass',i,sd*(5.5+hash(i*1.5)*6),.6+hash(i)*.8,[.92,1,.86]);
 })}
 o.visKey=null};

/* Hi-Gfx-Fahrer-Mesh (Yaw/Pitch/Pedale unveraendert) */
var _t3Reset_hi=typeof t3Reset==='function'?t3Reset:null;
if(_t3Reset_hi)t3Reset=function(){_t3Reset_hi();G.riderHi=null};
function syncRiderHi16119(){
 if(typeof G==='undefined'||!G||!G.ok)return;
 try{var want=typeof R!=='undefined'&&R&&R.route&&isHiGfx(R.route)?1:0;
  if(want&&G.riderHi!==1){G.rider=mkBuf(riderMeshHi16119());G.riderHi=1}
  else if(!want&&G.riderHi===1){G.rider=mkBuf(riderMesh());G.riderHi=0}}catch(e){}}
var _startRide_hi=typeof startRide==='function'?startRide:null;
if(_startRide_hi){
 startRide=function(cfg){var out=_startRide_hi.apply(this,arguments);syncRiderHi16119();return out};
 if(typeof VT!=='undefined'&&VT)VT.startRide=startRide;
}
/* Nach erfolgreichem Frame upgraden (mkBuf braucht WebGL) */
var _render_hiRider=render;
render=function(){var out=_render_hiRider.apply(this,arguments);syncRiderHi16119();return out};
