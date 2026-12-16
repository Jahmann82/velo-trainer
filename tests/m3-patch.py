
p='index.html'; s=open(p).read()
routes=open('tests/m3-routes.js').read(); blk=open('tests/m3-block.js').read()
R=[
("for(var rk in ROUTES)buildRoute(ROUTES[rk]);",routes+"for(var rk in ROUTES)buildRoute(ROUTES[rk]);"),
("function drawLayer(x,W,hz,head,fov,amp,base,ks,col,snow){","function drawLayer(x,W,hz,head,fov,amp,base,ks,col,snow,cap){"),
("x.lineTo(px,hz-Math.max(0,h)*amp)","x.lineTo(px,hz-Math.max(0,cap?Math.min(h,cap):h)*amp)"),
("if(th.bg==='alps'){","if(th.bg==='hills'){drawLayer(x,W,hz,head,fov,hz*.22,.4,[[3,.3,1],[7,.15,2],[15,.06,0]],'#7aa36a',false);drawLayer(x,W,hz,head,fov,hz*.14,.3,[[5,.25,3],[11,.12,1]],'#4f7f45',false);x.fillStyle=th.far;x.fillRect(0,hz,W,H-hz)}else if(th.bg==='lake'){drawLayer(x,W,hz,head,fov,hz*.45,.45,[[4,.25,2],[9,.15,1],[19,.06,.4]],'#8aa0bf',true);drawLayer(x,W,hz,head,fov,hz*.12,.2,[[6,.3,1],[13,.1,2]],'#55804c',false);x.fillStyle='#3d7fae';x.fillRect(0,hz,W,H-hz);x.fillStyle='rgba(255,255,255,.22)';x.fillRect(0,hz+1,W,2)}else if(th.bg==='desert'){drawLayer(x,W,hz,head,fov,hz*.3,.3,[[3,.35,1],[8,.25,2],[17,.1,0]],'#c97a4f',false,.45);drawLayer(x,W,hz,head,fov,hz*.18,.2,[[5,.4,3],[12,.2,1]],'#a85a36',false,.38);x.fillStyle=th.far;x.fillRect(0,hz,W,H-hz)}else if(th.bg==='alps'){"),
("backdrop(x,W,H,hz,th,-R.head);","th=envTheme(th);var rs=0;for(var q0=0;q0<30;q0++)rs+=r.cv[(base+q0)%N];R.roll+=(clamp(rs*.6,-.06,.06)-R.roll)*.05;x.fillStyle=th.sky[0];x.fillRect(0,0,W,H/2);x.fillStyle=th.grass[0];x.fillRect(0,H/2,W,H/2);x.save();x.translate(W/2,H*.6);x.rotate(R.roll);x.scale(1.08,1.08);x.translate(-W/2,-H*.6);backdrop(x,W,H,hz,th,-R.head);if(ENV.tod==='nacht'&&ENV.wx!=='nebel'&&ENV.wx!=='regen')stars(x,W,hz);"),
("var fg=Math.pow(n/DRAW,1.3)*.85,","var fg=Math.min(th.fogMax,Math.pow(n/DRAW,th.fogPow)*th.fogMax),"),
("quad(x,X1,Y1,6*s1,","var bk1=clamp(r.cv[i]*6,-.08,.08),bk2=clamp(r.cv[i2]*6,-.08,.08);quad(x,X1,Y1,6*s1,"),
("riders.push({z:camBack,lane:.35,col:'#ff8a1f',ph:R.ph,name:'',me:true});","riders.push({z:camBack,lane:.35,col:'#ff8a1f',ph:R.ph,name:'',me:true});if(R.ghost){var gz=mod(ghostDist()-R.dist,L);if(gz>L/2)gz-=L;riders.push({z:gz+camBack,lane:-.7,col:'#bff4ff',ph:R.ph,name:'Ghost',ghost:true})}"),
("rider(x,half+wx*k,hz+(camY-wy)*k,k,rd.col,rd.ph,rd.name,rd.me);","if(rd.ghost)x.globalAlpha=.45;rider(x,half+wx*k,hz+(camY-wy)*k,k,rd.col,rd.ph,rd.name,rd.me);x.globalAlpha=1;"),
(" // Profil + Karte"," x.restore();envOverlay(x,W,H);\n // Profil + Karte"),
("function quad(x,x1,y1,w1,x2,y2,w2,c){x.fillStyle=c;x.beginPath();x.moveTo(x1-w1,y1);x.lineTo(x2-w2,y2);x.lineTo(x2+w2,y2);x.lineTo(x1+w1,y1);","function quad(x,x1,y1,w1,x2,y2,w2,c,t1,t2){t1=t1||0;t2=t2||0;x.fillStyle=c;x.beginPath();x.moveTo(x1-w1,y1+t1*w1);x.lineTo(x2-w2,y2+t2*w2);x.lineTo(x2+w2,y2-t2*w2);x.lineTo(x1+w1,y1-t1*w1);"),
("list.push({n:'Du',c:'#ff8a1f',g:0,p:p3,me:true});","list.push({n:'Du',c:'#ff8a1f',g:0,p:p3,me:true});if(R.ghost)list.push({n:'👻 Ghost',c:'#bff4ff',g:ghostDist()-R.dist,p:R.ghost.avgP||0});"),
("FAHRER</div>'","FAHRER'+groupTxt()+'</div>'"),
("var BOTN=['Anna','Beat','Chiara','Dario','Elena','Fabio'],BOTC=['#e63946','#2a9df4','#ffd23f','#9b5de5','#06d6a0','#f15bb5'],LANES=[-1.9,1.7,-1.0,2.3,-2.6,1.0];","var BOTN=['Anna','Beat','Chiara','Dario','Elena','Fabio','Gian','Heidi','Ivo','Jana'],BOTC=['#e63946','#2a9df4','#ffd23f','#9b5de5','#06d6a0','#f15bb5','#ff9f1c','#8ecae6','#bc4749','#f4f1de'],LANES=[-1.9,1.7,-1.0,2.3,-2.6,1.0,-.3,2.8,-2.2,.4];"),
("  var bp=b.base*(1+.07*Math.sin(R.t/37+b.phase)+.04*Math.sin(R.t/11+b.phase*2));\n  if(bg>.02)bp*=1+Math.min(.12,bg*1.5);if(bg<-.03)bp*=.55;","  var bp=botPower(b,i,bg);"),
("{k:'bots',l:'Anzahl Bots',u:'',min:0,max:6,st:1}","{k:'bots',l:'Anzahl Bots',u:'',min:0,max:10,st:1}"),
("{k:'sound',l:'Töne',opts:['aus','ein']}];","{k:'sound',l:'Töne',opts:['aus','ein']},{k:'ghost',l:'Ghost (eigene Bestfahrt)',opts:['aus','ein']}];"),
("sound:1};","sound:1,ghost:1};"),
('<h2>Route</h2><div class="row" id="routeRow"></div>','<h2>Route</h2><div class="row" id="routeRow"></div>\n <h2>Tageszeit &amp; Wetter</h2><div class="row" id="envRow"></div>'),
("if(id==='setup')renderSetup();","if(id==='setup'){renderSetup();renderEnv()}"),
("if(id==='detail')renderDetail();","if(id==='detail')renderDetail();if(id==='boards')renderBoards();"),
('<section id="editor" class="screen"></section>','<section id="boards" class="screen"></section>\n<section id="editor" class="screen"></section>'),
('<h1>Verlauf</h1>','<h1>Verlauf</h1>\n <div class="row" style="margin-bottom:.8rem"><button data-act="boards">🏆 Bestenliste</button><button data-act="back">Zurück</button></div>'),
("||a==='editor'){","||a==='editor'||a==='boards'){"),
("if(curScreen==='detail'){show('history');return}","if(curScreen==='detail'||curScreen==='boards'){show('history');return}"),
("if(k==='l'||k==='L'){newLap('manuell');return}","if(k==='t'||k==='T'){cycleEnv('tod');return}if(k==='w'||k==='W'){cycleEnv('wx');return}if(k==='l'||k==='L'){newLap('manuell');return}"),
("· L Runde ·","· L Runde · T Tageszeit · W Wetter ·"),
("if(!R.paused){var n=Math.ceil(dt/.1-1e-9)||1","if(R.cd>0&&!R.paused){var c0=Math.ceil(R.cd);R.cd-=dt;var c1=Math.ceil(R.cd);if(c1!==c0)beep(c1>0?660:990,c1>0?.12:.35);cdShow()}else if(!R.paused){var n=Math.ceil(dt/.1-1e-9)||1"),
('<div class="hud" id="hSeg"></div>','<div class="hud" id="hSeg"></div>\n <div class="hud" id="hCount"></div>'),
("#hSeg{","#hCount{left:50%;top:42%;transform:translate(-50%,-50%);font-size:10rem;font-weight:900;color:#fff;text-shadow:0 .3rem 1.2rem #000;display:none}\n#hSeg{"),
(" m2Init();show('ride')"," m2Init();m3Init();show('ride')"),
("toast('Los geht\\'s! '+route.name,2200);beep(880,.2);","toast(route.name,2000);"),
("toast('🏁 '+g.n+': '+fmtT(tt)+(pb?","var rk=lbAdd('vt.lb.'+R.route.id+'.'+g.n,tt);R.segs[R.segs.length-1].rank=rk;toast('🏁 '+g.n+': '+fmtT(tt)+' · Platz '+rk+(pb?"),
("if(kind!=='Ende')toast(","if(kind==='Route'){R.laps[R.laps.length-1].rank=lbAdd('vt.lb.'+R.route.id+'.Runde',t)}if(kind!=='Ende')toast("),
("m2Finish(res,sm);","m2Finish(res,sm);m3Finish(res,sm);"),
("/* ---------- Hauptschleifen ---------- */",blk+"\n/* ---------- Hauptschleifen ---------- */"),
]
bad=0
for a,b in R:
    c=s.count(a)
    if c!=1: print('FAIL',c,a[:70]); bad+=1; continue
    s=s.replace(a,b)
c=s.count("fogc,fg));"); print('quad lines',c); s=s.replace("fogc,fg));","fogc,fg),bk1,bk2);")
c=s.count("v0.2 (M2)"); print('ver',c); s=s.replace("v0.2 (M2)","v0.3 (M3)")
if not bad: open(p,'w').write(s)
e='<'+'/scr'+'ipt>';open('/tmp/vt.js','w').write(s.split('<script>')[1].split(e)[0])
