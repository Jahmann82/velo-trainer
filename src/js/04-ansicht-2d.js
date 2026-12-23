/* ---------- Rendering ---------- */
var cv=$('#cv'),cx=cv.getContext('2d');
function resize(){var d=Math.min(DPR,1.5);cv.width=Math.round(innerWidth*d);cv.height=Math.round(innerHeight*d);if(R)prepCanvases()}
addEventListener('resize',resize);
function sizeC(c){c.width=Math.max(10,Math.round(c.clientWidth*DPR));c.height=Math.max(10,Math.round(c.clientHeight*DPR))}
function prepCanvases(){var r=R.route,pc=$('#prof'),mc=$('#mini'),wb=$('#woBar');sizeC(pc);sizeC(mc);sizeC(wb);
 var W=pc.width,H=pc.height,o=document.createElement('canvas');o.width=W;o.height=H;var x=o.getContext('2d');
 var pad=H*.12,rng=Math.max(30,r.maxE-r.minE);R.prof={img:o,y:function(e){return H-pad-(e-r.minE)/rng*(H-2*pad)}};
 for(var px=0;px<W;px++){var s=px/W*r.len,e=elevAt(r,s),g=(elevAt(r,s+50)-elevAt(r,s-50));x.fillStyle=g<2?'#3ddc84':g<5?'#c8e04a':g<8?'#ffb02e':'#ff4d5e';if(g<-1)x.fillStyle='#4aa3ff';x.globalAlpha=.75;var y=R.prof.y(e);x.fillRect(px,y,1,H-y)}
 x.globalAlpha=1;x.fillStyle='rgba(255,255,255,.8)';x.font=Math.round(H*.16)+'px sans-serif';x.fillText(r.name+' · '+(r.len/1000)+' km · '+Math.round(r.climb)+' Hm',W*.01,H*.2);
 var M=mc.width,MH=mc.height,m=document.createElement('canvas');m.width=M;m.height=MH;var y2=m.getContext('2d');
 var minx=1e9,maxx=-1e9,miny=1e9,maxy=-1e9,i;for(i=0;i<r.n;i+=4){minx=Math.min(minx,r.mx[i]);maxx=Math.max(maxx,r.mx[i]);miny=Math.min(miny,r.my[i]);maxy=Math.max(maxy,r.my[i])}
 var sc=Math.min((M*.86)/(maxx-minx),(MH*.86)/(maxy-miny)),ox=M/2-(minx+maxx)/2*sc,oy=MH/2+(miny+maxy)/2*sc;
 R.map={img:m,x:function(i){return ox+r.mx[i]*sc},y:function(i){return oy-r.my[i]*sc}};
 y2.lineWidth=Math.max(3,M*.02);y2.strokeStyle=r.theme.bg==='sea'?'#7fd1ff':'#d9e3f0';y2.lineJoin='round';y2.beginPath();
 for(i=0;i<=r.n;i+=5){var k=i%r.n;if(i)y2.lineTo(R.map.x(k),R.map.y(k));else y2.moveTo(R.map.x(k),R.map.y(k))}y2.closePath();y2.stroke();
}
function hh15(v){var q=Math.sin(v*12.9898)*43758.5453;return q-Math.floor(q)}
function dsat15(c,k){var v=hex(c),l=v[0]*.3+v[1]*.59+v[2]*.11;return '#'+[0,1,2].map(function(i){var q=Math.round(clamp(l+(v[i]-l)*k,0,255));return (q<16?'0':'')+q.toString(16)}).join('')}
function rgba15(c,a){var v=hex(c);return 'rgba('+v[0]+','+v[1]+','+v[2]+','+a+')'}
/* v0.15.2: Bergkette mit Farbverlauf zum Dunst am Fuss (Luftperspektive), Schnee nur als weicher Anflug */
function ridge15(x,W,hz,head,fov,amp,base,ks,col,haze,hz0,snow,cap){
 x.beginPath();x.moveTo(0,hz+2);
 for(var px=0;px<=W+6;px+=6){var a=head+(px-W/2)/W*fov,h=base;for(var i=0;i<ks.length;i++)h+=ks[i][1]*Math.sin(a*ks[i][0]+ks[i][2]);x.lineTo(px,hz-Math.max(0,cap?Math.min(h,cap):h)*amp)}
 x.lineTo(W,hz+2);x.closePath();
 var top=mixHex(col,hz0,haze),bot=mixHex(col,hz0,Math.min(.92,haze+.45)),g=x.createLinearGradient(0,hz-amp*1.15,0,hz);
 if(snow){g.addColorStop(0,mixHex('#f3f6fa',hz0,haze*.7));g.addColorStop(.22,mixHex('#e6ecf3',hz0,haze*.7));g.addColorStop(.42,top)}else g.addColorStop(0,top);
 g.addColorStop(1,bot);x.fillStyle=g;x.fill()}
function drawLayer(x,W,hz,head,fov,amp,base,ks,col,snow,cap){ridge15(x,W,hz,head,fov,amp,base,ks,col,.25,'#c8d6e2',snow,cap)}
function backdrop(x,W,H,hz,th,head,FW){FW=FW||W;
 var s0=dsat15(th.sky[0],.8),s1=mixHex(th.sky[1],th.fog,.5),hz0=mixHex(th.fog,th.sky[1],.4),night=(th.sky[0]==='#040816'||hex(th.sky[0])[2]<60&&hex(th.sky[0])[0]<30);
 var g=x.createLinearGradient(0,0,0,hz);g.addColorStop(0,s0);g.addColorStop(.5,mixHex(s0,s1,.55));g.addColorStop(1,s1);x.fillStyle=g;x.fillRect(0,0,W,hz+2);
 var fov=1.5*W/FW;function ax(a){var d=mod(a-head+Math.PI,2*Math.PI)-Math.PI;return W/2+d/fov*W}
 /* Sonne: weicher Schein statt harter Scheibe */
 var sX=ax(2.2);if(sX>-300&&sX<W+300){var sy=hz*.3,sg=x.createRadialGradient(sX,sy,0,sX,sy,FW*.16);sg.addColorStop(0,'rgba(255,250,225,.95)');sg.addColorStop(.1,'rgba(255,246,210,.55)');sg.addColorStop(.3,'rgba(255,240,200,.16)');sg.addColorStop(1,'rgba(255,240,200,0)');x.fillStyle=sg;x.fillRect(sX-FW*.17,sy-FW*.17,FW*.34,FW*.34)}
 /* Wolken: flache, weiche Schleier aus mehreren Flecken */
 var cc=mixHex('#ffffff',s1,night?.75:.3),ca=night?.12:.2;
 for(var c=0;c<9;c++){var X=ax(c*.7+.2),Y=hz*(.14+.1*(c%4)),r=FW*(.035+.012*(c%3));if(X<-W*.25||X>W*1.25)continue;
  for(var b=0;b<7;b++){var hb=hh15(c*7+b),bx=X+(b-3)*r*.5,by=Y+Math.sin(b*2.1+c)*r*.1,br=r*(.55+.4*hb);x.save();x.translate(bx,by);x.scale(1,.34);var cg=x.createRadialGradient(0,0,0,0,0,br);cg.addColorStop(0,rgba15(cc,ca));cg.addColorStop(1,rgba15(cc,0));x.fillStyle=cg;x.fillRect(-br,-br,2*br,2*br);x.restore()}}
 var L=function(amp,base,ks,col,haze,snow,cap){ridge15(x,W,hz,head,fov,hz*amp,base,ks,col,haze,hz0,snow,cap)};
 if(th.bg==='hills'){L(.24,.42,[[3,.3,1],[7,.15,2],[15,.06,0]],'#7aa36a',.55);L(.17,.34,[[4,.26,2],[10,.13,1],[21,.05,3]],'#628c58',.38);L(.1,.26,[[5,.25,3],[11,.12,1]],'#4f7f45',.2);x.fillStyle=th.far;x.fillRect(0,hz,W,H-hz)}
 else if(th.bg==='lake'){L(.48,.46,[[4,.25,2],[9,.15,1],[19,.06,.4]],'#8aa0bf',.5,true);L(.26,.34,[[5,.24,3],[12,.12,1]],'#6a8c7c',.34);L(.12,.22,[[6,.3,1],[13,.1,2]],'#55804c',.18);x.fillStyle='#3d7fae';x.fillRect(0,hz,W,H-hz);x.fillStyle='rgba(255,255,255,.18)';x.fillRect(0,hz+1,W,2)}
 else if(th.bg==='desert'){L(.32,.32,[[3,.35,1],[8,.25,2],[17,.1,0]],'#c97a4f',.5,false,.45);L(.2,.22,[[5,.4,3],[12,.2,1]],'#a85a36',.3,false,.38);L(.1,.15,[[6,.4,2],[14,.15,1]],'#8f4d30',.16);x.fillStyle=th.far;x.fillRect(0,hz,W,H-hz)}
 else if(th.bg==='alps'){L(.6,.58,[[3,.25,1],[7,.15,2],[13,.08,.5],[29,.04,1]],'#7e95b8',.55,true);L(.46,.45,[[4,.22,.5],[9,.14,2],[19,.07,1],[37,.03,3]],'#6a86a3',.42,true,.9);L(.32,.35,[[5,.22,3],[11,.14,1],[23,.07,2]],'#4f6f5a',.26);L(.15,.28,[[6,.25,1],[15,.1,3],[31,.05,0]],'#3e5f47',.1);x.fillStyle=th.far;x.fillRect(0,hz,W,H-hz)}
 else{x.fillStyle='#2b78b5';x.fillRect(0,hz,W,H-hz);L(.1,-.2,[[2,.5,1],[5,.3,2],[9,.2,0]],'#6f8f6a',.3);x.fillStyle='rgba(255,255,255,.2)';x.fillRect(0,hz+1,W,2)}
 /* Dunstband am Horizont */
 var hg=x.createLinearGradient(0,hz*.72,0,hz+2);hg.addColorStop(0,rgba15(hz0,0));hg.addColorStop(1,rgba15(hz0,.5));x.fillStyle=hg;x.fillRect(0,hz*.72,W,hz*.28+2)}

/* v0.16.6: Landschaft mit Struktur – Asphalt-Körnung, Grasflecken, Bäume am Rand. Alles in Weltkoordinaten (pro Segment-Index),
   gebündelt in Pfade, nur nahe Segmente: kein Flimmern, keine Seitensprünge, günstig pro Bild. */
var LAND166={bay:false};
function land166(x,P,r,frac,hz,camY,half,D,W,H,th,fogc){
 var N=r.n,bg=th.bg,sea=bg==='sea',water=sea||bg==='lake',desert=bg==='desert';
 var PA=new Path2D(),PB=new Path2D(),GA=new Path2D(),GB=new Path2D(),TU=new Path2D(),n;
 function P4(pp,a,b,c,d){pp.moveTo(a[0],a[1]);pp.lineTo(b[0],b[1]);pp.lineTo(c[0],c[1]);pp.lineTo(d[0],d[1]);pp.closePath()}
 for(n=0;n<64;n++){var p=P[n];if(!p)break;var i=p.i,z1=p.z1,z2=z1+SEG;if(z2<1.2)continue;
  var za=Math.max(z1,1.2),fa=(za-z1)/SEG,xa=p.x1+(p.x2-p.x1)*fa,ya=p.y1+(p.y2-p.y1)*fa;
  var s1=D/za*half,s2=D/z2*half,X1=half+xa*s1,X2=half+p.x2*s2,Y1=hz+(camY-ya)*s1,Y2=hz+(camY-p.y2)*s2;
  if(Y2>=Y1)continue;var bk=clamp(r.cv[i]*6,-.08,.08);
  function pt(u,zz){var f=(zz-z1)/SEG,cx0=X1+(X2-X1)*((zz-za)/(z2-za)),cy=Y1+(Y2-Y1)*((zz-za)/(z2-za)),ss=D/zz*half;return [cx0+u*ss-bk*u*ss*.0,cy]}
  /* Asphalt: Körnung */
  for(var q=0;q<26;q++){var h1=hash(i*13.7+q*3.1),h2=hash(i*7.3+q*5.9+1),h3=hash(i*3.9+q*1.7+2);
   var u=(h1-.5)*6.6,zz=z1+h2*SEG;if(zz<1.3)continue;var ln=.12+h3*.35,zw=Math.min(z2,zz+ln);if(zw<=zz)continue;
   var wdt=.025+h1*.06,A=pt(u-wdt,zz),B=pt(u+wdt,zz),C=pt(u+wdt,zw),Dd=pt(u-wdt,zw);P4(h3<.5?PA:PB,A,B,C,Dd)}
  /* Gras: Flecken und Büschel */
  for(var g=0;g<8;g++){var g1=hash(i*5.1+g*2.3+11),g2=hash(i*9.7+g*4.1+12),g3=hash(i*2.9+g*6.7+13),sd=g%2?1:-1;
   if(water&&sd>0&&!sea)continue;
   var u2=sd*(4.6+g1*(sea?7:16)),zz2=z1+g2*SEG;if(zz2<1.3)continue;var ln2=.4+g3*1.2,zw2=Math.min(z2,zz2+ln2),wd2=.3+g1*1.1;
   if(sea&&Math.abs(u2)>9)continue;
   var A2=pt(u2-wd2,zz2),B2=pt(u2+wd2,zz2),C2=pt(u2+wd2*.8,zw2),D2=pt(u2-wd2*.8,zw2);P4(g3<.5?GA:GB,A2,B2,C2,D2);
   if(!desert&&g%2===0&&n<30){var B0=pt(u2,zz2),ss=D/zz2*half,hh=(.25+g1*.35)*ss;TU.moveTo(B0[0]-.12*ss,B0[1]);TU.lineTo(B0[0]-.2*ss,B0[1]-hh);TU.lineTo(B0[0]-.02*ss,B0[1]);TU.moveTo(B0[0]+.05*ss,B0[1]);TU.lineTo(B0[0]+.15*ss,B0[1]-hh*1.2);TU.lineTo(B0[0]+.2*ss,B0[1]);TU.closePath()}}
 }
 x.save();x.beginPath();x.rect(0,0,W,H);x.clip();
 var rc=th.road[0];x.fillStyle=rgba15(mixHex(rc,'#000000',.6),.2);x.fill(PA);x.fillStyle=rgba15(mixHex(rc,'#ffffff',.8),.15);x.fill(PB);
 var gc=th.grass[0];x.fillStyle=rgba15(mixHex(gc,'#1d3d14',.6),.2);x.fill(GA);x.fillStyle=rgba15(mixHex(gc,'#d8e89a',.55),.2);x.fill(GB);
 x.fillStyle=rgba15(mixHex(gc,'#17330f',.45),.45);x.fill(TU);
 x.restore();
 /* Bäume am Rand */
 var trees=[];
 for(n=80;n>=0;n--){var p2=P[n];if(!p2||p2.z1<2)continue;var ii=p2.i;
  for(var sd2=-1;sd2<=1;sd2+=2){if(water&&sd2>0&&bg==='lake')continue;
   if(hash(ii*1.37+sd2*17.3)>(desert?.08:.34))continue;
   var off=sd2*(desert?9+hash(ii*2.3)*10:(sea?10.5+hash(ii*2.3+sd2)*9:8.5+hash(ii*2.3+sd2)*12));
   trees.push({n:n,p:p2,off:off,h:hash(ii*4.9+sd2*3.3),ii:ii})}}
 for(var t=0;t<trees.length;t++){var T=trees[t],pp=T.p,sct=D/pp.z1*half,X=half+(pp.x1+T.off)*sct,Y=hz+(camY-pp.y1)*sct;
  if(X<-3*sct||X>W+3*sct)continue;var k=sct*(.8+T.h*.5);
  var cl=Y>pp.clip;if(cl){x.save();x.beginPath();x.rect(0,0,W,pp.clip);x.clip()}
  x.fillStyle='rgba(0,0,0,.18)';x.beginPath();x.ellipse(X+.3*k,Y,.9*k,.22*k,0,0,7);x.fill();
  if(desert){SPR.bush?SPR.bush(x,X,Y,k):0}
  else if(bg==='alps'||T.h<.4)SPR.pine(x,X,Y,k*.8,{x:T.ii});
  else tree166(x,X,Y,k,T.h);
  if(cl)x.restore()}
}
function tree166(x,X,Y,k,h){x.fillStyle='#5a3d22';x.fillRect(X-.16*k,Y-2.2*k,.32*k,2.2*k);
 var c1=mixHex('#2d6b2a','#3f7f2e',h),c2=mixHex(c1,'#8fbf5a',.35);
 x.fillStyle=c1;x.beginPath();x.arc(X-.7*k,Y-2.7*k,1.05*k,0,7);x.arc(X+.7*k,Y-2.8*k,1.1*k,0,7);x.arc(X,Y-3.5*k,1.3*k,0,7);x.fill();
 x.fillStyle=c2;x.beginPath();x.arc(X-.25*k,Y-3.75*k,.75*k,0,7);x.fill()}
var SPR={
  pine:function(x,X,Y,k,o){var h=hh15(o&&o.x!=null?o.x:X),n=6,sc=.9+h*.22,gd=[.1,.27,.16],gl=[.2,.42,.24];x.fillStyle='#46321f';x.fillRect(X-.13*k,Y-1.5*k,.26*k,1.5*k);
  for(var i=0;i<n;i++){var f=i/(n-1),b=Y-.9*k-i*1.0*k*sc,w=(1.85-f*1.4)*k*sc,t=1.75*k*sc,m=mixHex('#1d4a2c','#2f6a3c',f*.7+h*.15),mr=mixHex(m,'#6f9a62',.22);
   x.fillStyle=m;x.beginPath();x.moveTo(X,b-t);x.lineTo(X-w,b);x.lineTo(X-w*.55,b-.22*k);x.lineTo(X,b+.06*k);x.fill();
   x.fillStyle=mr;x.beginPath();x.moveTo(X,b-t);x.lineTo(X+w,b);x.lineTo(X+w*.55,b-.22*k);x.lineTo(X,b+.06*k);x.fill()}},
 rock:function(x,X,Y,k){x.fillStyle='#8b8d90';x.beginPath();x.moveTo(X-1.6*k,Y);x.lineTo(X-1.1*k,Y-1.3*k);x.lineTo(X+.2*k,Y-1.8*k);x.lineTo(X+1.5*k,Y-.8*k);x.lineTo(X+1.7*k,Y);x.fill();x.fillStyle='#a5a7aa';x.beginPath();x.moveTo(X-1.1*k,Y-1.3*k);x.lineTo(X+.2*k,Y-1.8*k);x.lineTo(X,Y-.9*k);x.fill()},
  chalet:function(x,X,Y,k,o){var h=hh15(o&&o.x!=null?o.x:X),Wd=['#8a5a2b','#7a4e26','#98683a'][Math.floor(h*3)%3];
  x.fillStyle=Wd;x.fillRect(X-3.5*k,Y-3.6*k,7*k,3.6*k);x.fillStyle='rgba(0,0,0,.12)';x.fillRect(X+1.7*k,Y-3.6*k,1.8*k,3.6*k);x.fillStyle='#e9e4d8';x.fillRect(X-3.5*k,Y-1.5*k,7*k,1.5*k);
  x.fillStyle='#43301f';x.beginPath();x.moveTo(X-4.5*k,Y-3.4*k);x.lineTo(X,Y-6.4*k);x.lineTo(X+4.5*k,Y-3.4*k);x.fill();x.fillStyle='rgba(0,0,0,.25)';x.fillRect(X-4.5*k,Y-3.55*k,9*k,.17*k);
  x.fillStyle='#f0d9a0';x.fillRect(X-2.4*k,Y-3*k,1*k,.9*k);x.fillRect(X+1.4*k,Y-3*k,1*k,.9*k);x.fillStyle='#8a2b2b';x.fillRect(X-2.55*k,Y-3*k,.15*k,.9*k);x.fillRect(X-1.4*k,Y-3*k,.15*k,.9*k)},
 snowpole:function(x,X,Y,k){for(var i=0;i<5;i++){x.fillStyle=i%2?'#fff':'#e33';x.fillRect(X-.06*k-1,Y-(i+1)*.4*k,.12*k+2,.4*k)}},
 cow:function(x,X,Y,k){x.fillStyle='#f4f1ea';x.fillRect(X-1*k,Y-1.4*k,2*k,.8*k);x.fillStyle='#3b2a1e';x.fillRect(X-.6*k,Y-1.4*k,.5*k,.4*k);x.fillRect(X+.9*k,Y-1.6*k,.5*k,.5*k);x.fillStyle='#e9e4da';x.fillRect(X-.9*k,Y-.6*k,.2*k,.6*k);x.fillRect(X+.7*k,Y-.6*k,.2*k,.6*k)},
 dune:function(x,X,Y,k){x.fillStyle='#e9d9a6';x.beginPath();x.ellipse(X,Y,4*k,1.6*k,0,Math.PI,0);x.fill();x.strokeStyle='#7c9a4a';x.lineWidth=Math.max(1,.12*k);for(var i=-3;i<=3;i++){x.beginPath();x.moveTo(X+i*.8*k,Y-1.2*k+Math.abs(i)*.2*k);x.lineTo(X+i*.8*k+.3*k,Y-2*k+Math.abs(i)*.2*k);x.stroke()}},
 grassy:function(x,X,Y,k){x.strokeStyle='#8fae55';x.lineWidth=Math.max(1,.1*k);for(var i=-4;i<=4;i++){x.beginPath();x.moveTo(X+i*.15*k,Y);x.lineTo(X+i*.3*k,Y-(1+(i&1)*.4)*k);x.stroke()}},
 pole:function(x,X,Y,k){x.fillStyle='#6b4b2a';x.fillRect(X-.1*k-1,Y-6*k,.2*k+2,6*k);x.fillRect(X-.8*k,Y-5.6*k,1.6*k,.15*k+1)},
 fence:function(x,X,Y,k){x.fillStyle='#8a6a45';for(var i=-2;i<=2;i++)x.fillRect(X+i*1.2*k,Y-1*k,.12*k+1,1*k);x.fillRect(X-2.4*k,Y-.75*k,4.9*k,.08*k+1)},
  house:function(x,X,Y,k,o){var h=hh15(o&&o.x!=null?o.x:X),W=['#efe9dc','#e6d8bd','#d9dfe2','#ecd0b0','#dfe5d4'][Math.floor(h*5)%5],R=['#8a3f2e','#5a5a62','#6e4a33','#8c4f35'][Math.floor(h*9.7)%4],S=['#3d6b4a','#9a3b30','#3f5a86'][Math.floor(h*5.3)%3];
  x.fillStyle=W;x.fillRect(X-3.8*k,Y-3.1*k,7.6*k,3.1*k);x.fillStyle='rgba(0,0,0,.08)';x.fillRect(X+1.9*k,Y-3.1*k,1.9*k,3.1*k);
  x.fillStyle=R;x.beginPath();x.moveTo(X-4.7*k,Y-2.8*k);x.lineTo(X-3.1*k,Y-5.6*k);x.lineTo(X+3.1*k,Y-5.6*k);x.lineTo(X+4.7*k,Y-2.8*k);x.fill();x.fillStyle='rgba(0,0,0,.22)';x.fillRect(X-4.7*k,Y-2.95*k,9.4*k,.17*k);
  x.fillStyle='#3b4a5e';[-2.5,-.4,2.1].forEach(function(dx,q){if(q===1)return;x.fillRect(X+dx*k,Y-2.4*k,.8*k,1.05*k);x.fillStyle=S;x.fillRect(X+dx*k-.26*k,Y-2.4*k,.2*k,1.05*k);x.fillRect(X+dx*k+.86*k,Y-2.4*k,.2*k,1.05*k);x.fillStyle='#3b4a5e'});
  x.fillStyle='#4a3022';x.fillRect(X-.45*k,Y-1.75*k,.9*k,1.75*k);x.fillStyle=R;x.fillRect(X+2.3*k,Y-6.2*k,.5*k,1.1*k)},
 lighthouse:function(x,X,Y,k){for(var i=0;i<6;i++){x.fillStyle=i%2?'#fff':'#d33';x.beginPath();var w1=(1.6-i*.15)*k,w2=(1.6-(i+1)*.15)*k;x.moveTo(X-w1,Y-i*3*k);x.lineTo(X+w1,Y-i*3*k);x.lineTo(X+w2,Y-(i+1)*3*k);x.lineTo(X-w2,Y-(i+1)*3*k);x.fill()}x.fillStyle='#ffe066';x.fillRect(X-.7*k,Y-19.5*k,1.4*k,1.5*k);x.fillStyle='#333';x.fillRect(X-.9*k,Y-20.2*k,1.8*k,.7*k)},
 km:function(x,X,Y,k,o){x.fillStyle='#ddd';x.fillRect(X-.05*k-1,Y-1.8*k,.1*k+2,1.8*k);x.fillStyle='#fff';x.fillRect(X-.6*k,Y-2.5*k,1.2*k,.7*k);x.fillStyle='#c00';x.font='bold '+Math.max(6,Math.round(.45*k))+'px sans-serif';x.textAlign='center';x.fillText(o.k,X,Y-1.98*k);x.textAlign='left'},
 start:function(x,X,Y,k){x.fillStyle='#222';x.fillRect(X-5*k,Y-5*k,.25*k,5*k);x.fillRect(X+4.75*k,Y-5*k,.25*k,5*k);for(var i=0;i<20;i++)for(var j=0;j<2;j++){x.fillStyle=(i+j)%2?'#fff':'#111';x.fillRect(X-5*k+i*.5*k,Y-5.8*k+j*.4*k,.5*k+1,.4*k+1)}}
};
function portraitPhone(){return !document.body.classList.contains('tv')&&innerWidth<=500&&innerHeight>innerWidth}
function rider(x,X,Y,k,col,ph,name,me,dn){
 if(k<2)return;dn=dn||{lean:0,sway:0,rock:0,bob:0,low:0,stand:0,aero:0};
 var stnd=clamp(dn.stand||0,0,1),aero=clamp(dn.aero||0,0,1),sway=dn.sway||0;
 var med=k>=24,hi=k>=56,tod=(typeof ENV!=='undefined'&&ENV.tod)||'tag',isNight=tod==='nacht',isDim=isNight||tod==='abend';
 var isStealth=col==='#334155',cLit=mix(col,isStealth?'#cbd5e1':'#ffffff',isStealth?.32:.18),cSh=mix(col,'#080c16',.34),cMid=mix(col,'#080c16',.15);
 /* v0.16.19: Mehrschichtiger, tageszeitabhängiger Bodenschatten */
 x.fillStyle=isNight?'rgba(0,0,0,.15)':'rgba(0,0,0,.20)';x.beginPath();x.ellipse(X+.055*k,Y+.012*k,.45*k,.080*k,0,0,7);x.fill();
 x.fillStyle=isNight?'rgba(0,0,0,.28)':'rgba(0,0,0,.42)';x.beginPath();x.ellipse(X,Y,.16*k,.035*k,0,0,7);x.fill();
 if(med){x.fillStyle='rgba(0,0,0,.10)';x.beginPath();x.ellipse(X+.015*k,Y-.036*k,.20*k,.029*k,0,0,7);x.fill()}
 x.save();x.translate(X,Y);x.rotate(dn.lean+sway);x.scale(1.18,1.18);
 x.lineCap='round';x.lineJoin='round';
 /* Vorderrad strikt in Linie (x=0), leicht erhöht in Verfolgerperspektive */
 var FWY=-.635*k,FWR=.292*k;
 x.fillStyle='#101216';x.beginPath();x.ellipse(0,FWY,.039*k,FWR,0,0,7);x.fill();
 x.fillStyle='#232934';x.beginPath();x.ellipse(0,FWY,.024*k,FWR*.86,0,0,7);x.fill();
 if(med){
  x.fillStyle='#556074';x.beginPath();x.ellipse(-.004*k,FWY,.009*k,FWR*.76,0,0,7);x.fill();
  x.fillStyle='#0d1015';x.beginPath();x.ellipse(0,FWY,.008*k,FWR*.54,0,0,7);x.fill();
 }
 /* Aero-Gabel & Steuerrohr in Linie */
 x.strokeStyle='#1b202a';x.lineWidth=Math.max(1.5,.034*k);x.beginPath();x.moveTo(0,FWY);x.lineTo(0,-1.02*k);x.stroke();
 if(hi){x.strokeStyle='rgba(165,182,210,.26)';x.lineWidth=Math.max(.8,.009*k);x.beginPath();x.moveTo(-.008*k,FWY-.04*k);x.lineTo(-.008*k,-1.0*k);x.stroke()}
 /* Drop-Bar-Lenker strikt VOR dem Fahrer (schulternbreit ±0.265*k) */
 var barY=-1.11*k;
 x.strokeStyle='#171b22';x.lineWidth=Math.max(1.8,.030*k);x.beginPath();x.moveTo(-.265*k,barY);x.quadraticCurveTo(0,barY-.036*k,.265*k,barY);x.stroke();
 if(med){
  x.strokeStyle='rgba(195,210,235,.22)';x.lineWidth=Math.max(.8,.008*k);x.beginPath();x.moveTo(-.24*k,barY-.007*k);x.quadraticCurveTo(0,barY-.041*k,.24*k,barY-.007*k);x.stroke();
  for(var bs=-1;bs<=1;bs+=2){
   x.strokeStyle='#12161d';x.lineWidth=Math.max(1.5,.025*k);x.beginPath();x.moveTo(bs*.260*k,barY);x.quadraticCurveTo(bs*.292*k,barY+.056*k,bs*.266*k,barY+.118*k);x.stroke();
   x.strokeStyle='#222833';x.lineWidth=Math.max(2,.032*k);x.beginPath();x.moveTo(bs*.258*k,barY+.002*k);x.lineTo(bs*.262*k,barY-.062*k);x.stroke();
   x.fillStyle='#3b4454';x.beginPath();x.arc(bs*.262*k,barY-.062*k,Math.max(1.2,.016*k),0,7);x.fill();
  }
 }
 /* Trinkflasche im Rahmenhalter */
 if(med){
  x.fillStyle='#cbd5e2';x.beginPath();x.roundRect(-.031*k,-.71*k,.062*k,.165*k,.017*k);x.fill();
  x.fillStyle='rgba(15,20,30,.22)';x.fillRect(.005*k,-.70*k,.024*k,.15*k);
  x.fillStyle=col;x.fillRect(-.030*k,-.645*k,.060*k,.032*k);
  x.fillStyle='#1d232e';x.beginPath();x.roundRect(-.021*k,-.736*k,.042*k,.028*k,.008*k);x.fill();
 }
 /* Antriebsseite rechts: Kettenblatt & feine Kette */
 if(med){
  x.fillStyle='#232934';x.beginPath();x.ellipse(.046*k,-.32*k,.015*k,.094*k,0,0,7);x.fill();
  x.strokeStyle='#808c9f';x.lineWidth=Math.max(.8,.009*k);x.beginPath();x.ellipse(.046*k,-.32*k,.014*k,.09*k,0,0,7);x.stroke();
  if(hi){
   x.strokeStyle='rgba(150,162,182,.55)';x.lineWidth=Math.max(.7,.007*k);
   x.beginPath();x.moveTo(.048*k,-.39*k);x.lineTo(.045*k,-.37*k);x.moveTo(.048*k,-.24*k);x.lineTo(.049*k,-.29*k);x.stroke();
  }
 }
 /* Carbon-Aero-Rahmen: Sattelrohr, Aero-Sattelstütze, Kettenstreben & abgesenkte V-Sattelstreben */
 x.strokeStyle='#171c25';x.lineWidth=Math.max(2,.045*k);x.beginPath();x.moveTo(0,-.33*k);x.lineTo(0,-.87*k);x.stroke();
 if(hi){x.strokeStyle='rgba(160,178,208,.28)';x.lineWidth=Math.max(.8,.01*k);x.beginPath();x.moveTo(-.012*k,-.35*k);x.lineTo(-.012*k,-.86*k);x.stroke()}
 x.strokeStyle='#222834';x.lineWidth=Math.max(1.6,.029*k);x.beginPath();x.moveTo(0,-.86*k);x.lineTo(0,-.96*k);x.stroke();
 for(var st=-1;st<=1;st+=2){
  x.strokeStyle='#191f2a';x.lineWidth=Math.max(1.2,.02*k);x.beginPath();x.moveTo(0,-.32*k);x.lineTo(st*.042*k,-.34*k);x.stroke();
  x.strokeStyle='#1d232f';x.lineWidth=Math.max(1.3,.022*k);x.beginPath();x.moveTo(st*.045*k,-.34*k);x.lineTo(st*.013*k,-.74*k);x.stroke();
  if(hi){x.strokeStyle='rgba(175,190,215,.22)';x.lineWidth=Math.max(.6,.007*k);x.beginPath();x.moveTo(st*.041*k,-.35*k);x.lineTo(st*.011*k,-.73*k);x.stroke()}
 }
 /* Schlanke Kurbelarme hinter dem Hinterrad (kein grober Diagonalstrich über die Nabe) */
 var pcy=-.32*k,pr=.17*k;
 for(var cs=-1;cs<=1;cs+=2){
  var ca=ph+(cs>0?Math.PI:0),cpy=pcy+Math.cos(ca)*pr,cfx=cs*.102*k;
  x.strokeStyle='#2a313d';x.lineWidth=Math.max(1.3,.017*k);
  x.beginPath();x.moveTo(cs*.032*k,pcy);x.lineTo(cfx,cpy);x.stroke();
 }
 /* 50-mm-Carbon-Aero-Hinterrad (strikt in Linie x=0) */
 x.fillStyle='#101216';x.beginPath();x.ellipse(0,-.34*k,.047*k,.34*k,0,0,7);x.fill();
 if(hi){x.strokeStyle='rgba(120,132,150,.22)';x.lineWidth=Math.max(.8,.008*k);x.beginPath();x.ellipse(-.012*k,-.34*k,.031*k,.328*k,0,0,7);x.stroke()}
 x.fillStyle='#1f2530';x.beginPath();x.ellipse(0,-.34*k,.030*k,.296*k,0,0,7);x.fill();
 x.fillStyle='#4f5b70';x.beginPath();x.ellipse(-.006*k,-.34*k,.010*k,.276*k,0,0,7);x.fill();
 x.fillStyle='#0d1015';x.beginPath();x.ellipse(0,-.34*k,.013*k,.212*k,0,0,7);x.fill();
 if(med){
  x.strokeStyle='rgba(215,228,248,.38)';x.lineWidth=Math.max(.8,.009*k);
  for(var sp=0;sp<3;sp++){var sa=ph*2.2+sp*2.094,sy=-.34*k+Math.sin(sa)*.185*k,sy2=-.34*k+Math.sin(sa+.28)*.185*k;
   x.beginPath();x.moveTo(-.004*k,sy);x.lineTo(.004*k,sy2);x.stroke()}
  if(hi){
   x.fillStyle='rgba(230,238,250,.48)';
   for(var dc=0;dc<2;dc++){var da=ph*2.2+dc*Math.PI,dy=-.34*k+Math.sin(da)*.255*k;
    x.beginPath();x.ellipse(-.012*k,dy,.006*k,.022*k,0,0,7);x.fill()}
  }
 }
 /* Nabe, Kassette & Schaltwerk rechts */
 x.fillStyle='#2a313d';x.beginPath();x.roundRect(-.042*k,-.358*k,.084*k,.036*k,.012*k);x.fill();
 x.fillStyle='#c4cedc';x.beginPath();x.arc(0,-.34*k,Math.max(1.2,.015*k),0,7);x.fill();
 if(med){
  x.fillStyle='#7c8799';x.beginPath();x.ellipse(.030*k,-.34*k,.011*k,.064*k,0,0,7);x.fill();
  x.fillStyle='#a6b1c2';x.beginPath();x.ellipse(.041*k,-.34*k,.010*k,.048*k,0,0,7);x.fill();
  x.fillStyle='#606b7c';x.beginPath();x.ellipse(.050*k,-.34*k,.008*k,.032*k,0,0,7);x.fill();
  if(hi){
   x.strokeStyle='#181d26';x.lineWidth=Math.max(1.5,.018*k);x.beginPath();x.moveTo(.052*k,-.33*k);x.lineTo(.054*k,-.235*k);x.stroke();
   x.fillStyle='#6f7b8e';x.beginPath();x.arc(.053*k,-.285*k,.011*k,0,7);x.arc(.054*k,-.24*k,.011*k,0,7);x.fill();
  }
 }
 /* Konturierter Rennradsattel (im Wiegetritt deutlich unter dem Fahrer sichtbar!) & Aero-Rücklicht */
 if(med){
  x.strokeStyle='#6d788b';x.lineWidth=Math.max(1,.011*k);
  x.beginPath();x.moveTo(-.028*k,-.935*k);x.lineTo(-.048*k,-.962*k);x.moveTo(.028*k,-.935*k);x.lineTo(.048*k,-.962*k);x.stroke();
 }
 x.fillStyle='#161a22';x.beginPath();x.moveTo(-.095*k,-.958*k);x.quadraticCurveTo(-.05*k,-.992*k,0,-.986*k);x.quadraticCurveTo(.05*k,-.992*k,.095*k,-.958*k);x.quadraticCurveTo(0,-.942*k,-.095*k,-.958*k);x.fill();
 if(hi){
  x.fillStyle='#0a0c10';x.beginPath();x.ellipse(0,-.968*k,.016*k,.010*k,0,0,7);x.fill();
  x.strokeStyle='rgba(195,210,235,.22)';x.lineWidth=Math.max(.7,.007*k);x.beginPath();x.moveTo(-.080*k,-.964*k);x.quadraticCurveTo(0,-.984*k,.080*k,-.964*k);x.stroke();
 }
 var rlY=-.822*k;
 if(isDim||hi){
  var rlR=isNight?.115*k:(isDim?.082*k:.046*k),rlA=isNight?.64:(isDim?.40:.18);
  var rg=x.createRadialGradient(0,rlY,.004*k,0,rlY,rlR);rg.addColorStop(0,'rgba(255,48,48,'+rlA+')');rg.addColorStop(1,'rgba(255,20,20,0)');
  x.fillStyle=rg;x.beginPath();x.arc(0,rlY,rlR,0,7);x.fill();
 }
 x.fillStyle='#ff2626';x.beginPath();x.roundRect(-.011*k,rlY-.026*k,.022*k,.052*k,.008*k);x.fill();
 x.fillStyle='#ffc2b6';x.beginPath();x.roundRect(-.005*k,rlY-.015*k,.010*k,.030*k,.004*k);x.fill();
 /* Anatomische Beine (im Wiegetritt Hüfte angehoben), weisse Aero-Socken & schlanke Rennradschuhe */
 var hipY=(-.95-.11*stnd)*k;
 for(var sg=-1;sg<=1;sg+=2){
  var a=ph+(sg>0?Math.PI:0),py=pcy+Math.cos(a)*pr;
  var kx=sg*(.142+Math.max(0,-Math.cos(a))*.032)*k,ky=hipY+(py-hipY)*.48-.035*k;
  var fx=sg*.102*k,fy=py-.018*k;
  /* Organische Gastrocnemius-Wade: breite obere Wade -> schlanke Achillessehne */
  var cMidY=ky*.70+fy*.30,cLowY=ky*.32+fy*.68,cMidX=kx*.68+fx*.32;
  var skG=x.createLinearGradient(cMidX-.058*k,cMidY,cMidX+.058*k,cMidY);
  skG.addColorStop(0,'#ecc59f');skG.addColorStop(.32,'#e2b388');skG.addColorStop(.68,'#c99366');skG.addColorStop(1,'#a56f48');
  x.fillStyle=skG;x.beginPath();
  x.moveTo(kx-sg*.040*k,ky-.012*k);
  x.bezierCurveTo(cMidX-sg*.048*k,cMidY,cMidX-sg*.032*k,cLowY,fx-sg*.019*k,fy);
  x.lineTo(fx+sg*.021*k,fy);
  x.bezierCurveTo(cMidX+sg*.036*k,cLowY,cMidX+sg*.066*k,cMidY,kx+sg*.044*k,ky-.012*k);
  x.closePath();x.fill();
  if(hi){
   x.fillStyle='rgba(90,50,24,.15)';x.beginPath();x.ellipse(kx,ky+.006*k,.034*k,.011*k,0,0,7);x.fill();
  }
  /* Hohe weisse Aero-Radsocken */
  var sTop=.52,sx0=kx+(fx-kx)*sTop,sy0=ky+(fy-ky)*sTop;
  var sockG=x.createLinearGradient(sx0-.032*k,sy0,sx0+.032*k,sy0);
  sockG.addColorStop(0,'#f8fafd');sockG.addColorStop(.55,'#e8eef6');sockG.addColorStop(1,'#c2ccd9');
  x.fillStyle=sockG;x.beginPath();
  x.moveTo(sx0-sg*.028*k,sy0);x.lineTo(fx-sg*.020*k,fy+.006*k);
  x.lineTo(fx+sg*.022*k,fy+.006*k);x.lineTo(sx0+sg*.033*k,sy0);x.closePath();x.fill();
  if(med){
   x.strokeStyle='#cfd8e6';x.lineWidth=Math.max(1,.010*k);x.beginPath();x.moveTo(sx0-sg*.029*k,sy0+.005*k);x.lineTo(sx0+sg*.034*k,sy0+.005*k);x.stroke();
   if(hi){x.strokeStyle=col;x.lineWidth=Math.max(.8,.007*k);x.beginPath();x.moveTo(sx0-sg*.027*k,sy0+.019*k);x.lineTo(sx0+sg*.032*k,sy0+.019*k);x.stroke()}
  }
  /* Schlanker Pro-Rennradschuh */
  x.fillStyle='#0a0c11';x.beginPath();x.roundRect(fx-.038*k,py+.015*k,.076*k,.016*k,.008*k);x.fill();
  var shG=x.createLinearGradient(fx-.038*k,py,fx+.038*k,py);
  shG.addColorStop(0,'#2b3240');shG.addColorStop(.55,'#191e27');shG.addColorStop(1,'#0e1117');
  x.fillStyle=shG;x.beginPath();
  x.moveTo(fx-.027*k,py-.025*k);x.quadraticCurveTo(fx,py-.031*k,fx+.027*k,py-.025*k);
  x.quadraticCurveTo(fx+.040*k,py-.002*k,fx+.034*k,py+.019*k);
  x.lineTo(fx-.034*k,py+.019*k);x.quadraticCurveTo(fx-.040*k,py-.002*k,fx-.027*k,py-.025*k);x.fill();
  if(med){
   x.fillStyle='#e8eef6';x.beginPath();x.roundRect(fx-.014*k,py-.017*k,.028*k,.025*k,.008*k);x.fill();
   if(hi){
    x.fillStyle=col;x.fillRect(fx-.005*k,py-.023*k,.010*k,.011*k);
    x.fillStyle='#d2dce9';x.beginPath();x.arc(fx+sg*.035*k,py-.003*k,.008*k,0,7);x.fill();
   }
  }
  /* Bib-Shorts Oberschenkel + Beinabschluss-Gripper */
  var bibG=x.createLinearGradient(kx-.08*k,hipY,kx+.08*k,hipY);
  bibG.addColorStop(0,'#2b313e');bibG.addColorStop(.5,'#171a22');bibG.addColorStop(1,'#0d0f14');
  x.fillStyle=bibG;x.beginPath();
  x.moveTo(sg*.014*k,hipY-.02*k);x.lineTo(sg*.170*k,hipY-.01*k);
  x.quadraticCurveTo(kx+sg*.064*k,(hipY+ky)*.5,kx+sg*.051*k,ky-.018*k);
  x.lineTo(kx-sg*.048*k,ky-.018*k);
  x.quadraticCurveTo(kx-sg*.048*k,(hipY+ky)*.52,sg*.014*k,hipY+.04*k);x.closePath();x.fill();
  if(med){
   x.strokeStyle='#090b0f';x.lineWidth=Math.max(1.6,.021*k);x.beginPath();x.moveTo(kx-sg*.048*k,ky-.021*k);x.lineTo(kx+sg*.051*k,ky-.021*k);x.stroke();
   if(hi){x.strokeStyle='rgba(255,255,255,.14)';x.lineWidth=Math.max(.7,.007*k);x.beginPath();x.moveTo(kx-sg*.046*k,ky-.031*k);x.lineTo(kx+sg*.049*k,ky-.031*k);x.stroke()}
  }
 }
 /* Oberkörper (dynamische Haltung: Wiegetritt & Aero-Tuck) */
 var torsoShiftY=(dn.bob+dn.low*.025+.055*aero-.105*stnd)*k;
 var shW=(.242-.024*aero)*k,shY=(-1.345+.040*aero)*k,colY=(-1.438+.048*aero)*k;
 x.save();x.translate(dn.rock*1.2*k,torsoShiftY);x.rotate(dn.rock*.6);
 /* Natürliche Becken-/Bib-Shorts-Kontur */
 var pHipY=-.95*k;
 var pelG=x.createLinearGradient(-.18*k,pHipY,.18*k,pHipY);
 pelG.addColorStop(0,'#272d39');pelG.addColorStop(.5,'#151820');pelG.addColorStop(1,'#0c0e13');
 x.fillStyle=pelG;x.beginPath();
 x.moveTo(-.168*k,pHipY-.02*k);x.quadraticCurveTo(-.176*k,pHipY+.068*k,-.090*k,pHipY+.088*k);
 x.quadraticCurveTo(0,pHipY+.102*k,.090*k,pHipY+.088*k);x.quadraticCurveTo(.176*k,pHipY+.068*k,.168*k,pHipY-.02*k);
 x.quadraticCurveTo(0,pHipY-.070*k,-.168*k,pHipY-.02*k);x.fill();
 /* Natürliche Rennrad-Armhaltung: Oberarme nach aussen-vorne, Unterarme auf Hoods bzw. Drops (im Aero-Tuck) */
 var handY=(barY-.045*k+.115*k*aero)-torsoShiftY;
 for(var as=-1;as<=1;as+=2){
  var elX=as*(.286-.042*aero)*k,elY=(-1.215+.055*aero)*k,hnX=as*(.260+.008*aero)*k;
  var faG=x.createLinearGradient(elX-.03*k,elY,elX+.03*k,elY);
  faG.addColorStop(0,as<0?'#ecc39c':'#d8a77b');faG.addColorStop(1,as<0?'#c89469':'#a9764e');
  x.strokeStyle=faG;x.lineWidth=Math.max(2,.056*k);
  x.beginPath();x.moveTo(elX,elY);x.quadraticCurveTo(as*(.278-.030*aero)*k,(elY+handY)*.5,hnX,handY);x.stroke();
  x.fillStyle='#181d26';x.beginPath();x.ellipse(hnX,handY,.031*k,.038*k,as*.12,0,7);x.fill();
  if(hi){x.fillStyle='#3b4456';x.beginPath();x.ellipse(hnX-as*.004*k,handY-.007*k,.014*k,.012*k,0,0,7);x.fill()}
 }
 /* Kurzarm-Ärmel fliessend aus breiten Rennrad-Schultern + dunkles Aero-Bündchen */
 for(var ss=-1;ss<=1;ss+=2){
  var s0X=ss*(.205-.018*aero)*k,s0Y=shY-.005*k,slX=ss*(.286-.042*aero)*k,slY=(-1.215+.055*aero)*k;
  x.strokeStyle=ss<0?cLit:cSh;x.lineWidth=Math.max(2.4,.086*k);
  x.beginPath();x.moveTo(s0X,s0Y);x.quadraticCurveTo(ss*(.276-.034*aero)*k,shY+.045*k,slX,slY);x.stroke();
  if(med){
   x.strokeStyle='#151922';x.lineWidth=Math.max(1.5,.021*k);
   x.beginPath();x.moveTo(slX-ss*.032*k,slY+.012*k);x.lineTo(slX+ss*.032*k,slY-.008*k);x.stroke();
   if(hi){x.strokeStyle='rgba(255,255,255,.26)';x.lineWidth=Math.max(.6,.006*k);
    x.beginPath();x.moveTo(slX-ss*.030*k,slY+.003*k);x.lineTo(slX+ss*.030*k,slY-.017*k);x.stroke()}
  }
 }
 /* Pro-Rennradtrikot (weiche organische Schattierung ohne harten Ovalfleck) */
 var jG=x.createLinearGradient(-shW,-1.22*k,shW,-1.22*k);
 jG.addColorStop(0,cLit);jG.addColorStop(.44,col);jG.addColorStop(1,cSh);
 x.fillStyle=jG;x.beginPath();
 x.moveTo(-.142*k,pHipY-.034*k);
 x.bezierCurveTo(-.165*k,pHipY-.18*k,-shW,-1.22*k,-shW,shY);
 x.bezierCurveTo(-shW,colY+.022*k,-.142*k,colY,0,colY);
 x.bezierCurveTo(.142*k,colY,shW,colY+.022*k,shW,shY);
 x.bezierCurveTo(shW,-1.22*k,.165*k,pHipY-.18*k,.142*k,pHipY-.034*k);
 x.bezierCurveTo(.07*k,pHipY+.024*k,-.07*k,pHipY+.024*k,-.142*k,pHipY-.034*k);x.closePath();x.fill();
 if(med){
  x.save();x.clip();
  var topG=x.createLinearGradient(0,colY,0,pHipY);
  topG.addColorStop(0,'rgba(255,255,255,.11)');topG.addColorStop(.45,'rgba(255,255,255,0)');topG.addColorStop(1,'rgba(0,0,0,.10)');
  x.fillStyle=topG;x.fillRect(-shW-.04*k,colY,.56*k,.60*k);
  var spG=x.createLinearGradient(-.055*k,0,.055*k,0);
  spG.addColorStop(0,'rgba(0,0,0,0)');spG.addColorStop(.5,'rgba(0,0,0,.09)');spG.addColorStop(1,'rgba(0,0,0,0)');
  x.fillStyle=spG;x.fillRect(-.055*k,colY+.04*k,.11*k,.30*k);
  var stY=shY+.042*k;
  x.fillStyle='rgba(12,18,28,.23)';x.fillRect(-.28*k,stY,.56*k,.050*k);
  x.fillStyle='rgba(255,255,255,.55)';x.fillRect(-.28*k,stY+.050*k,.56*k,.011*k);
  var pkY=(-1.102+.022*aero)*k,pkB=pHipY-.005*k;
  if(hi){
   x.strokeStyle='rgba(0,0,0,.10)';x.lineWidth=Math.max(.8,.007*k);
   x.beginPath();x.moveTo(-.115*k,pkY-.032*k);x.quadraticCurveTo(0,pkY-.045*k,.115*k,pkY-.032*k);x.stroke();
  }
  x.fillStyle=cMid;x.beginPath();x.moveTo(-.150*k,pkY+.014*k);x.quadraticCurveTo(0,pkY-.012*k,.150*k,pkY+.014*k);x.lineTo(.150*k,pkB+.05*k);x.lineTo(-.150*k,pkB+.05*k);x.closePath();x.fill();
  x.strokeStyle='rgba(0,0,0,.22)';x.lineWidth=Math.max(1,.013*k);x.beginPath();x.moveTo(-.150*k,pkY+.020*k);x.quadraticCurveTo(0,pkY-.006*k,.150*k,pkY+.020*k);x.stroke();
  x.strokeStyle='rgba(255,255,255,.26)';x.lineWidth=Math.max(.8,.008*k);x.beginPath();x.moveTo(-.146*k,pkY+.011*k);x.quadraticCurveTo(0,pkY-.015*k,.146*k,pkY+.011*k);x.stroke();
  if(hi){
   x.strokeStyle='rgba(0,0,0,.16)';x.lineWidth=Math.max(.8,.008*k);
   x.beginPath();x.moveTo(-.050*k,pkY+.004*k);x.lineTo(-.046*k,pkB+.02*k);x.moveTo(.050*k,pkY+.004*k);x.lineTo(.046*k,pkB+.02*k);x.stroke();
   x.fillStyle='rgba(235,244,255,.82)';x.fillRect(-.018*k,pHipY-.034*k,.036*k,.010*k);
  }
  x.strokeStyle='#141822';x.lineWidth=Math.max(1.2,.018*k);
  x.beginPath();x.moveTo(-.148*k,pHipY-.032*k);x.bezierCurveTo(-.07*k,pHipY+.024*k,.07*k,pHipY+.024*k,.148*k,pHipY-.032*k);x.stroke();
  x.restore();
 }
 /* Deutlicher Aero-Trikotkragen & natürlich schattierter Nacken-Übergang */
 var hmY=(.068*aero)*k;
 x.fillStyle='#151a24';x.beginPath();
 x.moveTo(-.082*k,colY+.012*k);x.quadraticCurveTo(0,colY-.026*k,.082*k,colY+.012*k);
 x.quadraticCurveTo(0,colY+.034*k,-.082*k,colY+.012*k);x.fill();
 if(hi){
  x.strokeStyle=cLit;x.lineWidth=Math.max(.7,.007*k);
  x.beginPath();x.moveTo(-.070*k,colY+.012*k);x.quadraticCurveTo(0,colY+.028*k,.070*k,colY+.012*k);x.stroke();
 }
 var nkG=x.createLinearGradient(-.05*k,colY,.05*k,colY);
 nkG.addColorStop(0,'#deb086');nkG.addColorStop(.55,'#c9976d');nkG.addColorStop(1,'#a3724b');
 x.fillStyle=nkG;x.beginPath();
 x.moveTo(-.052*k,colY+.004*k);x.lineTo(-.046*k,-1.485*k+hmY);x.lineTo(.046*k,-1.485*k+hmY);x.lineTo(.052*k,colY+.004*k);x.closePath();x.fill();
 x.fillStyle='rgba(75,42,18,.26)';x.beginPath();x.ellipse(0,-1.472*k+hmY,.044*k,.018*k,0,0,7);x.fill();
 if(med){
  for(var es=-1;es<=1;es+=2){
   x.fillStyle='#cfa176';x.beginPath();x.ellipse(es*.092*k,-1.515*k+hmY,.015*k,.021*k,0,0,7);x.fill();
   x.strokeStyle='#141820';x.lineWidth=Math.max(1.2,.014*k);x.beginPath();x.moveTo(es*.092*k,-1.524*k+hmY);x.lineTo(es*.118*k,-1.516*k+hmY);x.stroke();
   if(hi){x.fillStyle='#7dd3fc';x.beginPath();x.arc(es*.120*k,-1.516*k+hmY,.008*k,0,7);x.fill()}
  }
 }
 /* Moderner skulpturaler Aero-Rennradhelm (sauber über dem Nacken sitzend) */
 x.fillStyle='#171c25';x.beginPath();
 x.moveTo(-.120*k,-1.528*k+hmY);x.quadraticCurveTo(-.104*k,-1.454*k+hmY,0,-1.450*k+hmY);
 x.quadraticCurveTo(.104*k,-1.454*k+hmY,.120*k,-1.528*k+hmY);x.quadraticCurveTo(0,-1.500*k+hmY,-.120*k,-1.528*k+hmY);x.fill();
 var hmG=x.createLinearGradient(-.128*k,-1.68*k+hmY,.128*k,-1.52*k+hmY);
 hmG.addColorStop(0,'#f8fafd');hmG.addColorStop(.52,'#e6ecf4');hmG.addColorStop(1,'#b4bfd1');
 x.fillStyle=hmG;x.beginPath();
 x.moveTo(-.126*k,-1.538*k+hmY);
 x.bezierCurveTo(-.136*k,-1.648*k+hmY,-.080*k,-1.714*k+hmY,0,-1.716*k+hmY);
 x.bezierCurveTo(.080*k,-1.714*k+hmY,.136*k,-1.648*k+hmY,.126*k,-1.538*k+hmY);
 x.quadraticCurveTo(.090*k,-1.490*k+hmY,0,-1.486*k+hmY);
 x.quadraticCurveTo(-.090*k,-1.490*k+hmY,-.126*k,-1.538*k+hmY);x.closePath();x.fill();
 var crG=x.createLinearGradient(-.035*k,-1.714*k+hmY,.035*k,-1.50*k+hmY);
 crG.addColorStop(0,cLit);crG.addColorStop(.55,col);crG.addColorStop(1,cSh);
 x.fillStyle=crG;x.beginPath();
 x.moveTo(-.025*k,-1.711*k+hmY);x.quadraticCurveTo(0,-1.718*k+hmY,.025*k,-1.711*k+hmY);
 x.lineTo(.035*k,-1.506*k+hmY);x.quadraticCurveTo(0,-1.494*k+hmY,-.035*k,-1.506*k+hmY);x.closePath();x.fill();
 if(med){
  x.fillStyle='#1b222e';
  for(var vs=-1;vs<=1;vs+=2){
   x.beginPath();
   x.moveTo(vs*.052*k,-1.560*k+hmY);x.lineTo(vs*.096*k,-1.548*k+hmY);
   x.lineTo(vs*.090*k,-1.524*k+hmY);x.lineTo(vs*.048*k,-1.534*k+hmY);x.closePath();x.fill();
   if(hi){
    x.strokeStyle='rgba(255,255,255,.35)';x.lineWidth=Math.max(.6,.006*k);
    x.beginPath();x.moveTo(vs*.052*k,-1.562*k+hmY);x.lineTo(vs*.096*k,-1.550*k+hmY);x.stroke();
   }
  }
  x.beginPath();x.roundRect(-.024*k,-1.548*k+hmY,.048*k,.020*k,.006*k);x.fill();
  if(hi){
   x.strokeStyle='#181d26';x.lineWidth=Math.max(1,.009*k);
   x.beginPath();x.moveTo(-.080*k,-1.506*k+hmY);x.quadraticCurveTo(0,-1.462*k+hmY,.080*k,-1.506*k+hmY);x.stroke();
   x.fillStyle='#242b38';x.beginPath();x.arc(0,-1.470*k+hmY,.014*k,0,7);x.fill();
   x.fillStyle='#78859a';x.beginPath();x.arc(0,-1.470*k+hmY,.006*k,0,7);x.fill();
  }
 }
 x.fillStyle='rgba(255,255,255,.42)';x.beginPath();x.ellipse(-.055*k,-1.658*k+hmY,.030*k,.015*k,-.38,0,7);x.fill();
 x.restore();x.restore();
 if(k>22&&name){x.font='bold '+Math.round(clamp(k*.2,12,30))+'px sans-serif';x.textAlign='center';var tw=x.measureText(name).width;x.fillStyle='rgba(0,0,0,.55)';x.fillRect(X-tw/2-6,Y-1.98*k-k*.22,tw+12,k*.27);x.fillStyle='#fff';x.fillText(name,X,Y-1.98*k);x.textAlign='left'}}
var DRAW=300;var RD165={x40:null,s:0}; /* v0.16.5: Mess-Hilfe für Tests (seitliche Strassenlage in 40 m) */
/* v0.16.10: Leuchtendes Zwift-Tor (Segmente, Ziel/Runde, Workout-Intervallende) für 2D und 3D */
var GATE_COL1610={sprint:{hex:'#3ddc84',rgb:[.24,.95,.52]},kom:{hex:'#ff5a2f',rgb:[1,.36,.18]},lap:{hex:'#4deeff',rgb:[.3,.94,1]},wo:{hex:'#ffc83d',rgb:[1,.8,.22]}};
var G1610={woI:-1,woD:0};
function gates1610(r,curDist,curS){
 if(!R||!r)return[];
 var out=[],L=r.len,loop=!r.gpx||r.loop;
 function rel(s){var d=mod(s-curS,L);if(d>L/2)d-=L;return d}
 var dzL=loop?rel(0):(L-curDist);
 if(dzL>=-8&&dzL<=250)out.push({dz:dzL,kind:'lap',label:'ZIEL',col:GATE_COL1610.lap});
 var segs=(typeof SEGS!=='undefined'&&SEGS[r.id])||[];
 for(var i=0;i<segs.length;i++){
  var g=segs[i],kd=g.k==='Berg'?'kom':'sprint',cl=GATE_COL1610[kd],da=rel(g.a),db=rel(g.b);
  if(da>=-8&&da<=250)out.push({dz:da,kind:kd,label:kd==='kom'?'KOM':'SPRINT',col:cl});
  if(db>=-8&&db<=250)out.push({dz:db,kind:kd,label:kd==='kom'?'KOM ZIEL':'SPRINT ZIEL',col:cl,end:true});
 }
 var w=R.wo;
 if(w&&!w.done&&w.def&&w.def.steps[w.i]){
  var stW=w.def.steps[w.i],rem=Math.max(0,stW.d-w.t);
  if(rem>0&&rem<=10){
   var spd=Math.max(5.5,R.v||8.5),tgt=curDist+rem*spd;
   if(G1610.woI!==w.i||Math.abs((G1610.woD-curDist)-rem*spd)>24){G1610.woI=w.i;G1610.woD=tgt}else G1610.woD+=(tgt-G1610.woD)*.25;
   var dzW=G1610.woD-curDist;
   if(dzW>=-5&&dzW<=220){
    var nxW=w.def.steps[w.i+1]||null,hexW=nxW?(typeof zwZoneCol==='function'?zwZoneCol(nxW):GATE_COL1610.wo.hex):'#ffc83d';
    var lbW=nxW?(R.cfg.mode==='cad'&&nxW.c?(nxW.c[0]===nxW.c[1]?nxW.c[0]+' U/min':nxW.c[0]+'–'+nxW.c[1]+' U/min'):(nxW.p!=null?(typeof zwStepW==='function'?(Array.isArray(nxW.p)&&Math.round(nxW.p[0]*1000)!==Math.round(nxW.p[1]*1000)?zwStepW(nxW,0)+'→'+zwStepW(nxW,1)+' W':zwStepW(nxW)+' W'):Math.round((Array.isArray(nxW.p)?nxW.p[0]:nxW.p)*S.ftp)+' W'):(nxW.l||'INTERVALL'))):'ZIEL';
    var cW=hex(hexW);
    out.push({dz:dzW,kind:'wo',label:lbW,col:{hex:hexW,rgb:[cW[0]/255,cW[1]/255,cW[2]/255]},rem:rem,last:!nxW});
   }
  }else if(G1610.woI!==w.i)G1610.woI=-1;
 }else G1610.woI=-1;
 return out;
}
function drawGate2d(x,cx0,cy0,k,bk,g,z){
 var fa=clamp((252-z)/36,0,1);if(fa<=.01)return;
 var col=g.col.hex,pw=4.35*k,rw=3.72*k,ph=5.25*k,bh=.74*k,by=4.68*k;
 var lx=cx0-pw,ly=cy0+bk*pw,rx=cx0+pw,ry=cy0-bk*pw;
 x.save();x.globalAlpha=fa;
 /* Leuchtende Bodenlinie über den Asphalt */
 var lw=Math.max(1.5,.16*k);
 x.strokeStyle=rgba15(col,.45);x.lineWidth=lw*2.4;x.beginPath();x.moveTo(cx0-rw,cy0+bk*rw);x.lineTo(cx0+rw,cy0-bk*rw);x.stroke();
 x.strokeStyle='#fff';x.lineWidth=Math.max(1,lw*.7);x.beginPath();x.moveTo(cx0-rw,cy0+bk*rw);x.lineTo(cx0+rw,cy0-bk*rw);x.stroke();
 /* Halbtransparenter Lichtvorhang unter dem Bogen */
 var ca=clamp((z-2.4)/3.2,0,1);
 if(ca>.02){
  var gr=x.createLinearGradient(cx0,cy0-by,cx0,cy0);
  gr.addColorStop(0,rgba15(col,.26*ca));gr.addColorStop(.55,rgba15(col,.10*ca));gr.addColorStop(1,rgba15(col,.01*ca));
  x.fillStyle=gr;x.beginPath();x.moveTo(cx0-4.02*k,ly-by);x.lineTo(cx0+4.02*k,ry-by);x.lineTo(cx0+4.02*k,ry);x.lineTo(cx0-4.02*k,ly);x.closePath();x.fill();
 }
 /* Zwei seitliche Pfeiler mit vertikalem LED-Streifen */
 var tw=Math.max(2,.36*k),sw=Math.max(1,.09*k);
 [[-1,lx,ly],[1,rx,ry]].forEach(function(P){
  var sg=P[0],px=P[1],py=P[2];
  x.fillStyle='#131b2b';x.fillRect(px-tw*.65,py-Math.max(2,.32*k),tw*1.3,Math.max(2,.32*k));
  x.fillStyle='#1c263b';x.fillRect(px-tw*.5,py-ph,tw,ph);
  x.fillStyle='rgba(255,255,255,.12)';x.fillRect(px-sg*tw*.48,py-ph,Math.max(1,tw*.16),ph);
  var sx=px-sg*tw*.32;
  x.fillStyle=rgba15(col,.35);x.fillRect(sx-sw*1.4,py-ph*.96,sw*2.8,ph*.92);
  x.fillStyle=col;x.fillRect(sx-sw*.6,py-ph*.96,sw*1.2,ph*.92);
  x.fillStyle='#fff';x.fillRect(sx-sw*.25,py-ph*.95,Math.max(1,sw*.5),ph*.9);
 });
 /* Moderner Leuchtbogen oben */
 var bx1=lx-tw*.65,bx2=rx+tw*.65,by1=ly-by,by2=ry-by,glow=Math.max(2,.22*k);
 x.fillStyle=rgba15(col,.22);x.beginPath();x.moveTo(bx1-glow,by1+glow*.7);x.lineTo(bx2+glow,by2+glow*.7);x.lineTo(bx2+glow,by2-bh-glow*.7);x.lineTo(bx1-glow,by1-bh-glow*.7);x.closePath();x.fill();
 x.fillStyle='#141c2d';x.beginPath();x.moveTo(bx1,by1);x.lineTo(bx2,by2);x.lineTo(bx2-tw*.3,by2-bh);x.lineTo(bx1+tw*.3,by1-bh);x.closePath();x.fill();
 /* Untere & obere Leuchtleiste */
 var bar=Math.max(1.5,.13*k);
 x.strokeStyle=col;x.lineWidth=bar*1.4;x.beginPath();x.moveTo(bx1,by1);x.lineTo(bx2,by2);x.moveTo(bx1+tw*.3,by1-bh);x.lineTo(bx2-tw*.3,by2-bh);x.stroke();
 x.strokeStyle='#fff';x.lineWidth=Math.max(1,bar*.55);x.beginPath();x.moveTo(bx1,by1);x.lineTo(bx2,by2);x.stroke();
 /* Beschriftung mittig im Bogen */
 if(k>2.2){
  var fs=Math.round(clamp(.44*k,9,32)),my=(by1+by2)/2-bh*.5;
  x.font='800 '+fs+'px system-ui,sans-serif';x.textAlign='center';x.textBaseline='middle';
  x.fillStyle='rgba(10,15,26,.65)';var twt=x.measureText(g.label).width+fs*.7;
  x.fillRect(cx0-twt/2,my-fs*.6,twt,fs*1.2);
  x.fillStyle=col;x.fillText(g.label,cx0,my);
 }
 x.restore();
}
var DYN163={t:0,dt:16.7};
function render(){
 var n163=FTS163||performance.now();DYN163.dt=DYN163.t?clamp(n163-DYN163.t,1,100):16.7;DYN163.t=n163;
 var r=R.route,th=r.theme,W=cv.width,H=cv.height,x=cx,N=r.n,L=r.len;
 var camBack=3.8,camH=1.7,camS=mod(R.s-camBack,L),base=Math.floor(camS/SEG),frac=(camS-base*SEG)/SEG;
 var camY=elevAt(r,camS)+camH,hz=H*(portraitPhone()?.50:.40),D=1/Math.tan(.68),half=W/2;
 var h0a=r.hd[base%N],h1a=r.hd[(base+1)%N],th0=h0a+(mod(h1a-h0a+Math.PI,2*Math.PI)-Math.PI)*frac; /* v0.16.5: Blickrichtung zwischen Segmenten interpoliert statt in 5-m-Stufen */var dh=mod(th0-R.head+Math.PI,2*Math.PI)-Math.PI;R.head+=dh*(1-Math.pow(.92,Math.min(4,(DYN163.dt||16.7)/16.7)));
 if(R.cd<=0&&!R.cdDone){R.cdDone=true;cdShow()}th=envTheme(th);var rs=0;for(var q0=0;q0<30;q0++)rs+=r.cv[(base+q0)%N];R.roll+=(clamp(rs*.6,-.06,.06)-R.roll)*(1-Math.pow(.95,Math.min(4,(DYN163.dt||16.7)/16.7)));if(S.roll&&Math.abs(R.roll-(R.rollCss||0))>.0015){R.rollCss=R.roll;cv.style.transform='rotate('+R.roll.toFixed(4)+'rad) scale('+(1.01+Math.abs(R.roll)*1.9).toFixed(3)+')'}else if(!S.roll&&cv.style.transform){R.rollCss=0;cv.style.transform=''}backdrop(x,W,H,hz,th,-R.head);if(ENV.tod==='nacht'&&ENV.wx!=='nebel'&&ENV.wx!=='regen')stars(x,W,hz);
 var P=new Array(DRAW),xo=0,dxo=0,maxy=H,RX165=null,n,fogc=th.fog,BTp={},BO=[];
 function bp(c,ly){var k=ly+c,pp=BTp[k];if(!pp){pp=BTp[k]=new Path2D();BO.push([ly,c,pp])}return pp}
 function bq(c,ly,xa,ya,wa,xb,yb2,wb,ta,tb){var pp=bp(c,ly);pp.moveTo(xa-wa,ya+ta*wa);pp.lineTo(xb-wb,yb2+tb*wb);pp.lineTo(xb+wb,yb2-tb*wb);pp.lineTo(xa+wa,ya-ta*wa);pp.closePath()}
 for(n=0;n<DRAW;n++){var i=(base+n)%N,i2=(i+1)%N,z1=(n-frac)*SEG,z2=z1+SEG,x1=xo,x2=xo+dxo;
  P[n]={z1:z1,x1:x1,x2:x2,y1:r.el[i],y2:r.el[i2],i:i,clip:maxy};xo=x2;dxo-=r.cv[i]*SEG*.85*(n===0?1-frac:1); /* v0.16.5: Kurve des aktuellen Segments nur anteilig – vorher sprang die ganze Strasse samt Fahrern alle 5 m seitlich */
  if(RX165===null&&z2>=40){RX165=x1+(x2-x1)*clamp((40-z1)/SEG,0,1)}
  if(z2<.6)continue;var zz=Math.max(z1,.6),s1=D/zz*half,s2=D/z2*half;
  var X1=half+x1*s1,X2=half+x2*s2,Y1=hz+(camY-r.el[i])*s1,Y2=hz+(camY-r.el[i2])*s2;
  var Y2i=Math.floor(Y2);if(Y2i>=maxy||Y2>=Y1)continue;
  var fg=Math.min(th.fogMax,Math.pow(Math.min(1,n/(DRAW*th.fogN)),th.fogPow)*th.fogMax),alt=Math.floor(i/3)%2;
  var bk1=clamp(r.cv[i]*6,-.08,.08),bk2=clamp(r.cv[i2]*6,-.08,.08);
  if(Y1>maxy){var uu=(maxy-Y2)/(Y1-Y2);X1=X2+(X1-X2)*uu;s1=s2+(s1-s2)*uu;bk1=bk2+(bk1-bk2)*uu;Y1=maxy}
  bp(mix(mixHex(th.grass[alt],calm15(th.grass[alt]),.45),fogc,Math.min(1,fg+.12*(1-n/DRAW))),0).rect(0,Y2i,W,maxy-Y2i); /* v0.15.0: ruhigere Palette, Luftperspektive */
  bq(mix(mixHex(th.side[alt],th.side[1-alt],.3),fogc,fg),1,X1,Y1,6*s1,X2,Y2i,6*s2,bk1,bk2);
  bq(mix(mixHex(th.side[alt],th.road[alt],.35),fogc,fg),2,X1,Y1,4.1*s1,X2,Y2i,4.1*s2,bk1,bk2);
  bq(mix(mixHex(th.road[alt],th.road[1-alt],.38),fogc,fg),3,X1,Y1,3.7*s1,X2,Y2i,3.7*s2,bk1,bk2); /* v0.16.5: Asphalt-Bänder ruhiger */
  if(n<DRAW*.55){var ec=mix('#e9e9e4',fogc,Math.min(1,fg*1.2));bq(ec,5,X1-3.45*s1,Y1+bk1*3.45*s1,.06*s1,X2-3.45*s2,Y2i+bk2*3.45*s2,.06*s2,bk1,bk2);bq(ec,5,X1+3.45*s1,Y1-bk1*3.45*s1,.06*s1,X2+3.45*s2,Y2i-bk2*3.45*s2,.06*s2,bk1,bk2)} /* v0.16.5: Randlinien */
  if(alt)bq(mix(th.lane,fogc,fg),4,X1,Y1,.09*s1,X2,Y2i,.09*s2,bk1,bk2);
  maxy=Y2i}
 RD165.x40=RX165;RD165.s=R.s;
 BO.sort(function(a,b){return a[0]-b[0]});for(var q1=0;q1<BO.length;q1++){x.fillStyle=BO[q1][1];x.fill(BO[q1][2])}
 var riders=[];
 for(var b=0;b<R.bots.length;b++){var o=R.bots[b],z=mod(o.dist-R.dist,L);if(z>L/2)z-=L;riders.push({z:z+camBack,lane:o.lane,col:o.col,ph:o.ph,name:o.name})}
 riders.push({z:camBack,lane:.35,col:myKitCol(),ph:R.ph,name:'',me:true});if(R.ghost){var gz=mod(ghostDist()-R.dist,L);if(gz>L/2)gz-=L;riders.push({z:gz+camBack,lane:-.7,col:'#bff4ff',ph:R.ph,name:'Ghost',ghost:true})}
 DYN152.dt2=dynDt152();
  /* v0.16.7: Landschaft (Körnung, Gras, Bäume) vor den Sprites und Fahrern zeichnen – vorher lag land166 nach
     der Tiefenschleife, dadurch lagen Bäume über den Fahrern (z. B. in Kurven). */
  land166(x,P,r,frac,hz,camY,half,D,W,H,th,fogc);
 var gates2=gates1610(r,R.dist,R.s).map(function(g){return{z:g.dz+camBack,g:g}}).filter(function(o){return o.z>=.8&&o.z<DRAW*SEG});
 gates2.sort(function(a,b){return b.z-a.z});
 riders.sort(function(a,b){return b.z-a.z});var ri=0,gi=0;
 function drawR2d(rd,p,n,useClip){if(rd.z>(n+1-frac)*SEG+SEG||rd.z<.8)return;var t=(rd.z-p.z1)/SEG,wx=p.x1+(p.x2-p.x1)*t+rd.lane,wy=p.y1+(p.y2-p.y1)*t,k=D/rd.z*half;
  var cl2=useClip&&hz+(camY-wy)*k+.1*k>p.clip;if(cl2){x.save();x.beginPath();x.rect(0,0,W,p.clip);x.clip()}if(rd.ghost)x.globalAlpha=.45;rider(x,half+wx*k,hz+(camY-wy)*k,k,rd.col,rd.ph,rd.name,rd.me,dyn152(rd.name||(rd.me?'me':'x'),R.dist+(rd.z-camBack),rd.me?(R.v||0):speed152(rd),rd.me?(R.p3||0):power152(rd),rd.ph,DYN152.dt2||.016,!!rd.me));x.globalAlpha=1;if(cl2)x.restore()}
 function drawG2d(go,p,n,useClip){if(go.z>(n+1-frac)*SEG+SEG||go.z<.8)return;var t=(go.z-p.z1)/SEG,wx=p.x1+(p.x2-p.x1)*t,wy=p.y1+(p.y2-p.y1)*t,k=D/go.z*half,bk=clamp(r.cv[p.i]*6,-.08,.08);
  var clg=useClip&&hz+(camY-wy)*k+.2*k>p.clip;if(clg){x.save();x.beginPath();x.rect(0,0,W,p.clip);x.clip()}drawGate2d(x,half+wx*k,hz+(camY-wy)*k,k,bk,go.g,go.z);if(clg)x.restore()}
 for(n=DRAW-1;n>=0;n--){var p=P[n];if(!p)continue;if(p.z1<.8){ /* v0.16.6: Segment selbst nicht zeichnen, aber Fahrer/Tore darin schon */
   while((ri<riders.length&&riders[ri].z>=p.z1)||(gi<gates2.length&&gates2[gi].z>=p.z1)){
    var rOk0=ri<riders.length&&riders[ri].z>=p.z1,gOk0=gi<gates2.length&&gates2[gi].z>=p.z1;
    if(gOk0&&(!rOk0||gates2[gi].z>riders[ri].z))drawG2d(gates2[gi++],p,n,false);else drawR2d(riders[ri++],p,n,false)}
   continue}
   var sc=D/p.z1*half;
  var sp=r.sp[p.i];if(sp.length){var cl=hz+(camY-p.y1)*sc>p.clip-2;if(cl){x.save();x.beginPath();x.rect(0,0,W,p.clip);x.clip()}
   for(var q=0;q<sp.length;q++){var so=sp[q];SPR[so.t](x,half+(p.x1+so.x)*sc,hz+(camY-p.y1)*sc,sc,so)}if(cl)x.restore()}
  while((ri<riders.length&&riders[ri].z>=p.z1)||(gi<gates2.length&&gates2[gi].z>=p.z1)){
   var rOk=ri<riders.length&&riders[ri].z>=p.z1,gOk=gi<gates2.length&&gates2[gi].z>=p.z1;
   if(gOk&&(!rOk||gates2[gi].z>riders[ri].z))drawG2d(gates2[gi++],p,n,true);else drawR2d(riders[ri++],p,n,true)}}
  envOverlay(x,W,H);
  // Profil + Karte // Profil + Karte
 if(!(typeof wb1628==='function'&&wb1628())){var pc=$('#prof'),px=pc.getContext('2d');px.clearRect(0,0,pc.width,pc.height);px.drawImage(R.prof.img,0,0);
 for(b=0;b<R.bots.length;b++){var bs=mod(R.bots[b].dist,L);px.fillStyle=R.bots[b].col;px.beginPath();px.arc(bs/L*pc.width,R.prof.y(elevAt(r,bs)),pc.height*.05,0,7);px.fill()}
 var mxp=R.s/L*pc.width;px.fillStyle=myKitCol();px.fillRect(mxp-2,0,4,pc.height);px.beginPath();px.arc(mxp,R.prof.y(elevAt(r,R.s)),pc.height*.08,0,7);px.fill();}
 var mc=$('#mini'),mx=mc.getContext('2d');mx.clearRect(0,0,mc.width,mc.height);mx.drawImage(R.map.img,0,0);
 for(b=0;b<R.bots.length;b++){var bi=Math.floor(mod(R.bots[b].dist,L)/SEG)%N;mx.fillStyle=R.bots[b].col;mx.beginPath();mx.arc(R.map.x(bi),R.map.y(bi),mc.width*.018,0,7);mx.fill()}
 var me=Math.floor(R.s/SEG)%N;mx.fillStyle=myKitCol();mx.strokeStyle='#fff';mx.lineWidth=2;mx.beginPath();mx.arc(R.map.x(me),R.map.y(me),mc.width*.03,0,7);mx.fill();mx.stroke();
}
function quad(x,x1,y1,w1,x2,y2,w2,c,t1,t2){t1=t1||0;t2=t2||0;x.fillStyle=c;x.beginPath();x.moveTo(x1-w1,y1+t1*w1);x.lineTo(x2-w2,y2+t2*w2);x.lineTo(x2+w2,y2-t2*w2);x.lineTo(x1+w1,y1-t1*w1);x.closePath();x.fill()}

