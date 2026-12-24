/* ========== M3: Welt, Wetter, Tageszeit, Bot-Gruppen, Ghost, Countdown, Bestenlisten ========== */
Object.assign(SEGS,{wald:[{n:'Sprint Lichtung',a:2000,b:2300,k:'Sprint'},{n:'Hexenstich',a:5100,b:6000,k:'Berg'}],see:[{n:'Rampe San Carlo',a:6080,b:7360,k:'Berg'},{n:'Sprint Uferpromenade',a:12000,b:12400,k:'Sprint'}],canyon:[{n:'KOM Mesa Alta',a:2400,b:8400,k:'Berg'},{n:'Sprint Wüstenstation',a:13000,b:13400,k:'Sprint'},{n:'KOM Roter Pass',a:15400,b:18700,k:'Berg'}]});
Object.assign(SPR,{
 tree:function(x,X,Y,k){x.fillStyle='#5a3d22';x.fillRect(X-.25*k,Y-2.6*k,.5*k,2.6*k);x.fillStyle='#2f7d32';x.beginPath();x.arc(X,Y-3.6*k,1.9*k,0,7);x.fill();x.fillStyle='#3a9440';x.beginPath();x.arc(X-.7*k,Y-4.1*k,1.1*k,0,7);x.fill()},
 boat:function(x,X,Y,k){x.fillStyle='#f4f4f4';x.beginPath();x.moveTo(X-1.8*k,Y-.6*k);x.lineTo(X+1.8*k,Y-.6*k);x.lineTo(X+1.2*k,Y);x.lineTo(X-1.2*k,Y);x.fill();x.fillStyle='#ddd';x.fillRect(X-.05*k-1,Y-4*k,.1*k+2,3.4*k);x.fillStyle='#ff6b4a';x.beginPath();x.moveTo(X+.1*k,Y-4*k);x.lineTo(X+1.6*k,Y-.9*k);x.lineTo(X+.1*k,Y-.9*k);x.fill()},
 cactus:function(x,X,Y,k){x.fillStyle='#4f8a3c';x.fillRect(X-.25*k,Y-3*k,.5*k,3*k);x.fillRect(X-1*k,Y-2.2*k,.35*k,1*k);x.fillRect(X-1*k,Y-1.5*k,.9*k,.3*k);x.fillRect(X+.65*k,Y-2.6*k,.35*k,1.2*k);x.fillRect(X+.2*k,Y-1.7*k,.8*k,.3*k)},
 rockred:function(x,X,Y,k){x.fillStyle='#a34a2a';x.beginPath();x.moveTo(X-2.4*k,Y);x.lineTo(X-1.8*k,Y-3.2*k);x.lineTo(X+1.6*k,Y-3.4*k);x.lineTo(X+2.3*k,Y);x.fill();x.fillStyle='#c4643a';x.fillRect(X-1.8*k,Y-3.4*k,3.4*k,.5*k)},
 bush:function(x,X,Y,k){x.fillStyle='#8a8a4a';x.beginPath();x.ellipse(X,Y-.4*k,1*k,.5*k,0,0,7);x.fill()}
});
var ENV={tod:'tag',wx:'klar'},TODS=[['auto','Auto (Uhrzeit)'],['morgen','Morgen'],['tag','Tag'],['abend','Abend'],['nacht','Nacht']],WXS=[['klar','Klar'],['wolkig','Wolkig'],['regen','Regen'],['nebel','Nebel'],['zufall','Zufall']];
function hex2(v){v=Math.round(clamp(v,0,255)).toString(16);return v.length<2?'0'+v:v}
function mixHex(a,b,t){if(!isFinite(t))t=0;var A=hex(a),B=hex(b);return '#'+hex2(A[0]+(B[0]-A[0])*t)+hex2(A[1]+(B[1]-A[1])*t)+hex2(A[2]+(B[2]-A[2])*t)}
var VALID_TOD={morgen:1,tag:1,abend:1,nacht:1},VALID_WX={klar:1,wolkig:1,regen:1,nebel:1};
function resolveEnv(){var tod=SEL.tod||'auto';if(tod==='auto'){var h=new Date().getHours();tod=h>=6&&h<9?'morgen':h>=9&&h<17?'tag':h>=17&&h<20?'abend':'nacht'}else if(!VALID_TOD[tod])tod='tag';
 var wx=SEL.wx||'klar';if(wx==='zufall')wx=['klar','klar','wolkig','regen','nebel'][Math.floor(Math.random()*5)];else if(!VALID_WX[wx])wx='klar';ENV={tod:tod,wx:wx}}
function calm15(c){var v=hex(c),l=v[0]*.3+v[1]*.59+v[2]*.11;return '#'+[0,1,2].map(function(k){var q=Math.round(l+(v[k]-l)*.55);return (q<16?'0':'')+q.toString(16)}).join('')}
function envTheme(th){var tod=VALID_TOD[ENV.tod]?ENV.tod:'tag',wx=VALID_WX[ENV.wx]?ENV.wx:'klar',k=tod+wx;if(th._k===k)return th._e;var e=Object.assign({},th),sky=({morgen:['#6b8fd6','#ffd2a8'],abend:['#3b3f86','#ff9a5a'],nacht:['#040816','#16234a']})[tod]||th.sky,fog=({morgen:'#e8d0c0',abend:'#c98a6a',nacht:'#0d1530'})[tod]||th.fog;
 if(wx==='wolkig'){sky=[mixHex(sky[0],'#7d8a99',.55),mixHex(sky[1],'#c3c9d0',.55)];fog=mixHex(fog,'#b8c0c8',.4)}
 if(wx==='regen'){sky=[mixHex(sky[0],'#5b6573',.75),mixHex(sky[1],'#9aa3ad',.7)];fog=mixHex(fog,'#8a929c',.55)}
 if(wx==='nebel'){sky=[mixHex(sky[0],'#c8ccd0',.7),mixHex(sky[1],'#d8dbde',.8)];fog=tod==='nacht'?'#2a3040':mixHex(fog,'#cfd3d6',.8)}
 e.sky=sky;e.fog=fog;e.fogMax={klar:.85,wolkig:.88,regen:.94,nebel:1}[wx]||.85;e.fogPow={klar:1.3,wolkig:1.2,regen:1,nebel:.55}[wx]||1.3;e.fogN=wx==='nebel'?.3:wx==='regen'?.7:1;th._k=k;th._e=e;return e}
function stars(x,W,hz){x.fillStyle='rgba(255,255,255,.85)';x.beginPath();for(var i=0;i<110;i++){var s=hash(i*3+1)<.15?2.5:1.4;x.rect(hash(i*7+2)*W,hash(i*11+5)*hz*.85,s,s)}x.fill();x.fillStyle='#f4f1dc';x.beginPath();x.arc(W*.8,hz*(portraitPhone()?.62:.22),W*.018,0,7);x.fill()}
function envOverlay(x,W,H){var o={morgen:'rgba(255,190,140,.08)',abend:'rgba(255,110,40,.12)',nacht:'rgba(5,10,35,.52)'}[ENV.tod];if(o){x.fillStyle=o;x.fillRect(0,0,W,H)}
 if(ENV.wx==='wolkig'){x.fillStyle='rgba(60,70,90,.08)';x.fillRect(0,0,W,H)}
 if(ENV.wx==='nebel'){var nc=ENV.tod==='nacht'?'40,48,64':'214,218,222',g=x.createLinearGradient(0,0,0,H);g.addColorStop(0,'rgba('+nc+',.35)');g.addColorStop(.4,'rgba('+nc+',.8)');g.addColorStop(.62,'rgba('+nc+',.35)');g.addColorStop(1,'rgba('+nc+',.08)');x.fillStyle=g;x.fillRect(0,0,W,H)}
 if(ENV.wx==='regen'){x.fillStyle='rgba(40,50,70,.16)';x.fillRect(0,0,W,H);var t=performance.now()/1000;x.strokeStyle='rgba(205,215,235,.38)';x.lineWidth=Math.max(1,W/1300);x.beginPath();
  for(var i=0;i<170;i++){var px=hash(i+7)*W,py=(hash(i)*H+t*(900+hash(i*3)*500))%H;x.moveTo(px,py);x.lineTo(px-W*.004,py+H*.028)}x.stroke()}}
function renderEnv(){SEL.tod=SEL.tod||'auto';SEL.wx=SEL.wx||'klar';var b=function(kind,arr,cur){return arr.map(function(t){return '<button class="'+(cur===t[0]?'sel':'')+'" data-m3="'+kind+'" data-v="'+t[0]+'" id="env-'+kind+'-'+t[0]+'">'+t[1]+'</button>'}).join('')};
 $('#envRow').innerHTML=b('tod',TODS,SEL.tod)+'<span style="width:1.5rem"></span>'+b('wx',WXS,SEL.wx)}
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||!b.dataset.m3)return;var id=b.id;if(b.dataset.m3==='tod')SEL.tod=b.dataset.v;if(b.dataset.m3==='wx')SEL.wx=b.dataset.v;save('vt.sel',SEL);renderEnv();var f=document.getElementById(id);if(f)f.focus()});
function cycleEnv(kind){if(kind==='tod'){var l=['morgen','tag','abend','nacht'];ENV.tod=l[(l.indexOf(ENV.tod)+1)%4];toast('Tageszeit: '+ENV.tod,1200)}else{var w=['klar','wolkig','regen','nebel'];ENV.wx=w[(w.indexOf(ENV.wx)+1)%4];toast('Wetter: '+ENV.wx,1200)}}
/* --- Countdown --- */
function cdShow(){var el=$('#hCount');if(!R)return;if(R.cd>0){el.style.display='block';el.textContent=Math.ceil(R.cd)}else{el.textContent='LOS!';setTimeout(function(){el.style.display='none'},700)}}
/* --- Ghost --- */
function m3Init(){resolveEnv();R.cd=3;R.cdDone=false;R.roll=0;R.attacks=0;var g=S.ghost?load('vt.ghost.'+R.route.id,null):null;R.ghost=g&&g.d&&g.d.length?g:null;cdShow()}
function ghostDist(){var g=R.ghost,t=R.t-1;if(t<=0)return 0;var i=Math.floor(t);if(i>=g.d.length-1)return g.d[g.d.length-1];return g.d[i]+(g.d[i+1]-g.d[i])*(t-i)}
function m3Finish(res,sm){if(sm.length<300||!R)return;var spd=res.dist/res.t,key='vt.ghost.'+R.route.id,g=load(key,null);
 /* Nur vergleichen, wenn mindestens eine ganze Runde oder gleich weit gefahren: ein kurzer Sprint ersetzt keine volle Runde */
 var gd=g&&g.d&&g.d.length?g.d[g.d.length-1]:0,far=res.dist>=Math.min(gd,R.route.len)*.98;
 if(!g||(far&&(spd>g.spd||gd<R.route.len*.98&&res.dist>gd*1.5))){save(key,{spd:spd,t:res.t,avgP:res.avgP,date:res.date,d:sm.slice(0,7200).map(function(x){return x[4]})});res.ghostNew=true}}
/* --- Bot-Gruppen & Attacken --- */
function onKom(d){var s=mod(d,R.route.len);return (SEGS[R.route.id]||[]).some(function(g){return g.k==='Berg'&&s>=g.a&&s<=g.b})}
function botPower(b,i,bg){var L=R.route.len,bp=b.base*(1+.05*Math.sin(R.t/37+b.phase)+.03*Math.sin(R.t/11+b.phase*2));
 if(bg>.02)bp*=1+Math.min(.08,bg);if(bg<-.03)bp*=.55; /* v0.16.50: Steigung höchstens +8 % */
 var gap=1e9;var chk=function(d){var g=mod(d-b.dist,L);if(g<gap)gap=g};chk(R.dist);for(var j=0;j<R.bots.length;j++)if(j!==i)chk(R.bots[j].dist);
 if(gap>2&&gap<30)bp*=1+Math.min(.10,(gap-2)/80);else if(gap<=1.2)bp*=.93; /* v0.16.50: Aufholen höchstens +10 % */
 if(b.att>R.t)bp*=(+S.botlvl>=2?1.4:1.25);else if(b.tired>R.t)bp*=.82;
 else if(R.t>45&&Math.random()<(1/3000)*(onKom(b.dist)?2.5:1)*clamp(b.base/S.ftp,.6,1.3)){b.att=R.t+15+Math.random()*25;b.tired=b.att+40;R.attacks++;var dp=mod(b.dist-R.dist+L/2,L)-L/2;if(Math.abs(dp)<300)toast('⚡ '+b.name+' greift an!',2000)}
 return Math.min(bp,(BOTCAP50[S.botlvl]||BOTCAP50[1]))} /* v0.16.50: nie über der Obergrenze der Stufe */
function groupTxt(){if(!R.bots.length)return '';var L=R.route.len,n=R.bots.filter(function(b){var g=mod(b.dist-R.dist+L/2,L)-L/2;return Math.abs(g)<15}).length;return n?' · GRUPPE '+(n+1):' · SOLO'}
/* --- Bestenlisten --- */
function lbAdd(key,t){var a=load(key,[]),e={t:Math.round(t*10)/10,d:Date.now()};a.push(e);a.sort(function(x,y){return x.t-y.t});var rk=a.indexOf(e)+1;save(key,a.slice(0,10));return rk}
function renderBoards(){var h='<h1>🏆 Bestenliste</h1><p>Deine besten Zeiten pro Route (Runde und Segmente) und dein Ghost.</p><table><tr><th>Route / Wertung</th><th>1.</th><th>2.</th><th>3.</th><th>Fahrten</th></tr>';
 Object.keys(ROUTES).forEach(function(k){var r=ROUTES[k],g=load('vt.ghost.'+k,null);h+='<tr><td colspan="5" style="color:#ff8a1f;font-weight:700;padding-top:.8rem">'+escHtml(r.name)+(g?' · 👻 Ghost Ø '+(g.spd*3.6).toFixed(1)+' km/h ('+new Date(g.date).toLocaleDateString('de-CH')+')':'')+'</td></tr>';
  ['Runde'].concat((SEGS[k]||[]).map(function(s){return s.n})).forEach(function(n){var a=load('vt.lb.'+k+'.'+n,[]);h+='<tr><td>'+(n==='Runde'?'⏱ Runde':'🏁 '+escHtml(n))+'</td>'+[0,1,2].map(function(i){return '<td>'+(a[i]?fmtT(a[i].t)+' <span class="mut" style="font-size:.85rem">'+new Date(a[i].d).toLocaleDateString('de-CH')+'</span>':'–')+'</td>'}).join('')+'<td>'+a.length+'</td></tr>'})});
 $('#boards').innerHTML=h+'</table><div class="row" style="margin-top:1rem"><button data-act="back">Zurück</button></div>'}



