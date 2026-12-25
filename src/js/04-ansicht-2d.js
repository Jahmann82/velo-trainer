/* ---------- Canvas, Profil/Karte, Segment-Tore (geteilt mit 3D) ---------- */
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
/* Stub: 07-welt.js erweitert SPR; die 2D-Sprite-Ansicht ist entfernt, 3D nutzt spr3. */
var SPR={};
function portraitPhone(){return !document.body.classList.contains('tv')&&innerWidth<=500&&innerHeight>innerWidth}
var RD165={x40:null,s:0};
/* Leuchtendes Zwift-Tor (Segmente, Ziel/Runde, Workout-Intervallende) – von 2D und 3D genutzt */
var GATE_COL1610={sprint:{hex:'#3ddc84',rgb:[.24,.95,.52]},kom:{hex:'#ff5a2f',rgb:[1,.36,.18]},lap:{hex:'#4deeff',rgb:[.3,.94,1]},wo:{hex:'#ffc83d',rgb:[1,.8,.22]}};
var G1610={woI:-1,woD:0};
function gateCadTxt(st){if(!st)return '';var c=Array.isArray(st.cad)&&st.cad.length===2?st.cad:(Array.isArray(st.c)&&st.c.length===2?st.c:null);if(!c)return '';return c[0]===c[1]?c[0]+' U/min':c[0]+'–'+c[1]+' U/min'}
function gateWattTxt(st){if(!st||st.p==null)return '';if(typeof zwStepW==='function'){if(Array.isArray(st.p)&&Math.round(st.p[0]*1000)!==Math.round(st.p[1]*1000))return zwStepW(st,0)+'→'+zwStepW(st,1)+' W';return zwStepW(st)+' W'}
 var p=Array.isArray(st.p)?(st.p[0]+st.p[1])/2:st.p;return Math.round(p*S.ftp*(R&&R.cfg&&R.cfg.mode==='erg'?(R.int||1):1))+' W'}
function gateWoLabel(nx){if(!nx)return 'ZIEL';var parts=[],w=gateWattTxt(nx),c=gateCadTxt(nx);
 if(R.cfg&&R.cfg.mode==='cad'){if(c)parts.push(c);if(w)parts.push(w)}
 else{if(w)parts.push(w);if(c)parts.push(c)}
 if(!parts.length)parts.push(nx.l||'INTERVALL');
 return parts.join(' · ')}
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
    var lbW=gateWoLabel(nxW),cW=hex(hexW);
    out.push({dz:dzW,kind:'wo',label:lbW,col:{hex:hexW,rgb:[cW[0]/255,cW[1]/255,cW[2]/255]},rem:rem,last:!nxW});
   }
  }else if(G1610.woI!==w.i)G1610.woI=-1;
 }else G1610.woI=-1;
 return out;
}
/* Notansicht wenn 3D/WebGL fehlt: klare Meldung statt schwarzem Bildschirm, HUD/Karten weiter */
var GLFAIL_MSG=false;
function renderFailView(){
 var W=cv.width,H=cv.height,x=cx;
 x.fillStyle='#0b1220';x.fillRect(0,0,W,H);
 var g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'#152038');g.addColorStop(1,'#0b1220');x.fillStyle=g;x.fillRect(0,0,W,H);
 x.fillStyle='#eef3ff';x.textAlign='center';x.textBaseline='middle';
 var fs=Math.max(16,Math.round(H*.045));x.font='800 '+fs+'px system-ui,sans-serif';
 x.fillText('3D-Ansicht nicht verfügbar',W/2,H*.42);
 x.fillStyle='#b9c4d6';x.font='600 '+Math.max(12,Math.round(fs*.55))+'px system-ui,sans-serif';
 x.fillText('WebGL fehlt oder ist fehlgeschlagen. HUD und Training laufen weiter.',W/2,H*.50);
 x.fillText('Bitte Browser oder Gerät mit WebGL2 nutzen.',W/2,H*.56);
 x.textAlign='left';x.textBaseline='alphabetic';
 if(typeof mapsDraw==='function')mapsDraw();
 if(R&&R.cd<=0&&!R.cdDone){R.cdDone=true;cdShow()}
}
function render(){renderFailView()}
