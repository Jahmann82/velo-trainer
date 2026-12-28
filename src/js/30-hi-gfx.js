/* ========== v0.16.119: Hi-Gfx für 2–3 Strecken (see, coast, alp) – Trottoir, Leitplanke, Laternen, parkierte Autos, dichtere Häuser/Vegetation ========== */
var HIGFX_IDS={see:1,coast:1,alp:1};
function isHiGfx(r){return !!(r&&(r.hiGfx||HIGFX_IDS[r.id]))}
function hiGfxVillage(r,i){
 if(!isHiGfx(r))return false;
 var bg=r.theme&&r.theme.bg;
 if(bg==='alps'){var e=r.el[i],lo=r.minE||0,hi=r.maxE||1;return (e-lo)/(hi-lo+.01)<.42||Math.abs(r.gr[i])<.035}
 return Math.abs(r.gr[i]||0)<.045}
function hiGfxDecorate(r){
 if(!r||!r.sp||r._hiGfxDecor)return;r._hiGfxDecor=1;r.hiGfx=1;
 var N=r.n,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),alp=bg==='alps',loop=isLoop(r);
 for(var i=0;i<N;i++){
  var arr=r.sp[i]||(r.sp[i]=[]),vil=hiGfxVillage(r,i),sideLand=water?-1:(hash(i*2.1)<.55?-1:1);
  /* Dorfhäuser/Chalets dichter, klar abseits der Fahrbahn (nie auf der Spur) */
  if(vil&&i%5===0&&hash(i*11.3)<.82){
   var hx=sideLand*(8.4+hash(i*4.1)*5.2);
   if(!(water&&hx>0))arr.push({t:alp?'chalet':'house',x:hx})}
  if(vil&&i%8===3&&hash(i*9.7)<.7){
   var hx2=-sideLand*(8.8+hash(i*6.2)*4.5);
   if(!(water&&hx2>0))arr.push({t:alp?'chalet':'house',x:hx2})}
  if(vil&&i%13===6&&hash(i*15.2)<.5){
   var hx3=sideLand*(14+hash(i*1.4)*6);
   if(!(water&&hx3>0))arr.push({t:alp?'chalet':'house',x:hx3})}
  /* Laternen */
  if(i%14===0)arr.push({t:'lamp',x:sideLand*(5.4+hash(i*3.3)*.35)});
  if(vil&&i%18===5)arr.push({t:'lamp',x:-sideLand*(5.4+hash(i*5.1)*.3)});
  /* Parkierte Autos (sparsam, neben Trottoir) */
  if(vil&&i%22===2&&hash(i*13.1)<.7){
   var cx=sideLand*(6.5+hash(i*2.7)*.55);
   if(!(water&&cx>0))arr.push({t:'car',x:cx})}
  /* Leitplanke / Randpfosten */
  if(alp){
   if(i%2===0)arr.push({t:'rail',x:4.5+hash(i)*.1});
   if(i%2===1)arr.push({t:'rail',x:-(4.5+hash(i*1.7)*.1)});
   if(i%12===0)arr.push({t:'pole',x:-4.9});
  }else if(i%3===0&&!(water&&sideLand>0))arr.push({t:'rail',x:sideLand*(4.45+hash(i)*.12)});
  /* Steinmauer / Bankett-Mauer in Dorfabschnitten */
  if(vil&&i%4===0&&hash(i*7.1)<.72){
   var wx=sideLand*(5.95+hash(i*1.9)*.4);
   if(!(water&&wx>0))arr.push({t:'wall',x:wx})}
  /* Ortsschild */
  if(vil&&i%160===36)arr.push({t:'sign',x:sideLand*5.85});
  /* Busch-/Baum-Zusatz nahe Strasse */
  if(i%6===1&&hash(i*8.8)<.55)arr.push({t:alp?'pine':'bush',x:sideLand*(7.2+hash(i*2.2)*3.5)});
  if(i%9===4&&hash(i*10.4)<.4)arr.push({t:alp?'pine':'tree',x:sideLand*(11+hash(i*3.1)*8)});
 }
}
['see','coast','alp'].forEach(function(id){var r=ROUTES[id];if(r)hiGfxDecorate(r)});

/* Zusätzliche Sprite-Meshes für Hi-Gfx (prozedural, keine Fremd-Assets) */
function car16119(A,p,a,h){
 var cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 var body=[[.72,.74,.78],[.18,.42,.28],[.55,.18,.16],[.86,.86,.88],[.22,.28,.55]][Math.floor(h*17)%5];
 var cab=cmix(body,[.12,.14,.18],.35),glass=[.18,.24,.32],tire=[.08,.08,.09];
 qd(A,P(-.85,.28,-1.7),P(.85,.28,-1.7),P(.85,.28,1.55),P(-.85,.28,1.55),sh(body,.72));
 qd(A,P(-.85,.28,-1.7),P(.85,.28,-1.7),P(.8,.72,-1.45),P(-.8,.72,-1.45),body);
 qd(A,P(.85,.28,1.55),P(-.85,.28,1.55),P(-.8,.72,1.35),P(.8,.72,1.35),sh(body,.95));
 [-1,1].forEach(function(sg){qd(A,P(sg*.85,.28,-1.7),P(sg*.85,.28,1.55),P(sg*.8,.72,1.35),P(sg*.8,.72,-1.45),sh(body,sg>0?.82:.7))});
 qd(A,P(-.72,.72,-.35),P(.72,.72,-.35),P(.65,1.18,.55),P(-.65,1.18,.55),cab);
 qd(A,P(.72,.72,1.05),P(-.72,.72,1.05),P(-.65,1.18,.55),P(.65,1.18,.55),glass);
 [-1,1].forEach(function(sg){qd(A,P(sg*.72,.72,-.35),P(sg*.72,.72,1.05),P(sg*.65,1.18,.55),P(sg*.65,1.18,-.05),glass)});
 [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(w){boxY(A,P(w[0]*.78,.18,w[1]*1.05),.18,.18,.28,a,tire)})}
function lamp16119(A,p,a){
 var pole=[.55,.55,.58],head=[.92,.9,.75],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,2.35,0),.07,2.35,.07,0,pole);
 boxY(A,P(0,4.75,.35),.08,.08,.45,a,pole);
 boxY(A,P(0,4.55,.72),.22,.16,.22,a,head);
 boxY(A,P(0,.08,0),.22,.08,.22,0,sh(pole,.7))}
function rail16119(A,p,a){
 var metal=[.62,.64,.66],post=[.48,.5,.52],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 [-1.6,0,1.6].forEach(function(z){boxY(A,P(0,.42,z),.05,.42,.05,0,post)});
 boxY(A,P(0,.68,0),.04,.05,1.85,a,metal);boxY(A,P(0,.38,0),.04,.05,1.85,a,sh(metal,.85))}
function wall16119(A,p,a,h){
 var stone=cmix([.62,.6,.55],[.48,.46,.42],h),cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,.55,0),.28,.55,1.7,a,stone);boxY(A,P(0,1.12,0),.32,.06,1.75,a,sh(stone,1.08))}
function sign16119(A,p,a){
 var white=[.95,.95,.95],blue=[.12,.28,.62],cs=Math.cos(a),sn=Math.sin(a);
 function P(x,y,z){return [p[0]+cs*x+sn*z,p[1]+y,p[2]-sn*x+cs*z]}
 boxY(A,P(0,1.1,0),.05,1.1,.05,0,[.4,.4,.42]);
 qd(A,P(-.55,1.55,-.02),P(.55,1.55,-.02),P(.55,2.35,-.02),P(-.55,2.35,-.02),white);
 qd(A,P(-.5,1.6,-.03),P(.5,1.6,-.03),P(.5,2.3,-.03),P(-.5,2.3,-.03),blue)}

var _spr3_hi=spr3;
spr3=function(A,r,i,so,O,water,hgt){
 var t=so.t;
 if(t==='car'||t==='lamp'||t==='rail'||t==='wall'||t==='sign'){
  var x=so.x;if(water&&x>6)x=-Math.abs(x);
  var C=rpos(r,i),R0=rright(r,i),y=hgt(x,i),p=[C[0]+R0[0]*x-O[0],C[1]+y-O[1],C[2]+R0[2]*x-O[2]],a=Math.atan2(R0[2],-R0[0])+Math.PI/2,h=hash(i*17+3);
  if(t==='car')car16119(A,p,a,h);
  else if(t==='lamp')lamp16119(A,p,a);
  else if(t==='rail')rail16119(A,p,a);
  else if(t==='wall')wall16119(A,p,a,h);
  else sign16119(A,p,a);
  return}
 return _spr3_hi(A,r,i,so,O,water,hgt)};

/* Trottoir + feinere Fahrbahnkante nur auf Hi-Gfx-Strecken */
var _buildChunk_hi=buildChunk;
buildChunk=function(r,c){
 if(!isHiGfx(r)||G.spr===false)return _buildChunk_hi(r,c);
 var A=[],i0=c*CH,i1=Math.min(r.n,i0+CH),O=rpos(r,i0),th=r.theme,bg=th.bg,water=(bg==='sea'||bg==='lake'),far=c3(th.far),wcol=cmix(far,[.1,.3,.5],.3),snow=bg==='alps';
 var gr=[c3(th.grass[0]),c3(th.grass[1])],sd=[c3(th.side[0]),c3(th.side[1])],rd=[c3(th.road[0]),c3(th.road[1])],rb=[c3(th.rumble[0]),c3(th.rumble[1])],ln=c3(th.lane);
 rd[1]=cmix(rd[0],rd[1],.35);rb[1]=cmix(rb[0],rb[1],.6);
 var edge=cmix(ln,[1,1,1],.12),walk0=[.70,.70,.68],walk1=[.66,.66,.64],det=true;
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
   else if(am<5.4){ /* Trottoir */ var tile=((Math.floor(i/2)+Math.floor(am*2))%2)?walk0:walk1;col=vil?tile:cmix(tile,sd[alt],.28);lit=false;dy=.018}
   else if(am<6.2){col=vil?cmix(sd[alt],walk1,.35):sd[alt];if(bg==='alps')col=cmix(col,gr[alt],.88)}
   else if(water&&m>0&&am>=14){col=wcol;lit=false}else if(water&&m>0)col=sd[alt];
   else if(am<14){col=gr[alt];var v=(fbm2(i*.08,m*.08)-.5)*.18;col=[col[0]+v*.6,col[1]+v,col[2]+v*.5];if(bg==='alps'&&m<0){var pN=clamp((fbm2(i*.11+m*.09,m*.07)-.35)/.37,0,1);pN=pN*pN*(3-2*pN);col=cmix(col,[.18,.36,.14],pN*.28)}}
   else{var t=am<40?.2:am<120?.45:.7;col=cmix(gr[1-alt],far,t);if(bg==='alps'&&am>28){col=cmix(col,[.16,.34,.16],(function(tt){tt=clamp(tt,0,1);return tt*tt*(3-2*tt)})((am-28)/(110-28))*.55)} if(bg==='alps'&&m<0&&am<55){var midP=clamp((fbm2(i*.07+2.1,m*.05)-.28)/.40,0,1);midP=midP*midP*(3-2*midP);col=cmix(col,[.14,.32,.15],midP*.22)} var v2=(fbm2(i*.05,m*.03)-.5)*.14;col=[col[0]+v2,col[1]+v2,col[2]+v2]}
   var p0=XP(i,a,dy),p1=XP(i,b,dy),p2=XP(j,b,dy),p3=XP(j,a,dy);
   if(am>=4.1&&(triCoversRoad1651(r,p0,p1,p2,O[0],O[1],O[2])||triCoversRoad1651(r,p0,p2,p3,O[0],O[1],O[2])))return false;
   if(lit)qdL(A,p0,p1,p2,p3,col,[aoOf(a),aoOf(b),aoOf(b),aoOf(a)]);else qd(A,p0,p1,p2,p3,col);
   return true};
  for(var k=0;k<XS.length-1;k++){if(Math.abs((XS[k]+XS[k+1])/2)<4.1)emitQ(k)}
  var cutL=4.1,cutR=4.1;
  for(var k=XS.length-2;k>=0;k--){var m0=(XS[k]+XS[k+1])/2;if(m0<=-4.1){if(!emitQ(k))break;cutL=Math.max(cutL,-XS[k])}}
  for(var k=0;k<XS.length-1;k++){var m1=(XS[k]+XS[k+1])/2;if(m1>=4.1){if(!emitQ(k))break;cutR=Math.max(cutR,XS[k+1])}}
  if(alt)qd(A,XP(i,-.08,.014),XP(i,.08,.014),XP(j,.08,.014),XP(j,-.08,.014),ln);
  /* durchgezogene Randlinien */
  qd(A,XP(i,-3.52,.018),XP(i,-3.42,.018),XP(j,-3.42,.018),XP(j,-3.52,.018),edge);
  qd(A,XP(i,3.42,.018),XP(i,3.52,.018),XP(j,3.52,.018),XP(j,3.42,.018),edge);
  if(G.spr){var sp=r.sp[i];for(var q=0;q<sp.length;q++){var sx=sp[q].x,ty=sp[q].t;if(sx!=null){var asx=Math.abs(sx),limS=sx<0?cutL:cutR,roadProp=ty==='lamp'||ty==='rail'||ty==='car'||ty==='wall'||ty==='sign'||ty==='pole';
   if(Math.abs(terrClamp1651(r,i,sx)-sx)>.01)continue;
   if(!roadProp&&asx>limS-1)continue;
   if(roadProp&&asx>Math.max(limS,7.5))continue;
   var md=(ty==='house'||ty==='chalet')?12.5:(ty==='car'?9:8);if(houseOnOtherRoad1651(r,i,sx,md))continue}spr3(A,r,i,sp[q],O,water,hgt)}}
 }
 return {o:O,buf:mkBuf(A),used:performance.now()}};

/* Dichtere Vegetation + Herbstlaub-Tönung auf Hi-Gfx */
var _buildInst11_hi=buildInst11;
buildInst11=function(r){
 _buildInst11_hi(r);
 if(!isHiGfx(r)||!G.i11||!G.i11.bk)return;
 var o=G.i11,bg=r.theme.bg,water=(bg==='sea'||bg==='lake'),hgt=terr11(r),N=r.n,nC=o.nC;
 function put(kind,i,off,sc,tint){if(Math.abs(terrClamp1651(r,i,off)-off)>.01||houseOnOtherRoad1651(r,i,off,9))return;var C=rpos(r,i),R0=rright(r,i),y=C[1]+hgt(off,i),b=o.bk[Math.min(nC-1,Math.floor(i/CH))];b[kind].push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,hash(i*7+off)*6.28,sc,tint[0],tint[1],tint[2]);
  if(kind!=='grass')b.sh.push(C[0]+R0[0]*off,y,C[2]+R0[2]*off,0,1,sc*1.5,sc*1.5,0)}
 for(var i=0;i<N;i++){[-1,1].forEach(function(sd){if(water&&sd>0)return;
  if(i%3===0&&hash(i*14.2+sd)<.55)put(bg==='alps'?'pine':'tree',i,sd*(9+hash(i*3.8)*14),.7+hash(i*4.4)*.55,[.92+hash(i)*.12,.88+hash(i*2)*.18,.85]);
  if(i%4===2&&hash(i*16.1+sd)<.62)put('bush',i,sd*(6.8+hash(i*2.4)*4),.65+hash(i)*.55,[1,.95+hash(i*3)*.12,.9]);
  if(i%2===1&&hash(i*18.3+sd)<.8&&bg!=='desert')put('grass',i,sd*(5.9+hash(i*1.5)*5),.75+hash(i)*.6,[.95,1,.88]);
 })}
 o.visKey=null};

