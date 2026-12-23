/* ========== v0.8: Statistik, Audio, Auto-FTP-Vorschlag ========== */
/* --- Audio: dezente Töne mit Hüllkurve, Lautstärke, Sprachansagen --- */
if(S.vol==null)S.vol=6;if(S.cues==null)S.cues=1;if(S.voice==null)S.voice=0;if(S.sound==null)S.sound=1;
(function(){var i=-1;for(var k=0;k<SETS.length;k++)if(SETS[k].k==='sound')i=k;var add=[{k:'vol',l:'Lautstärke (0 = stumm)',u:'',min:0,max:10,st:1},{k:'cues',l:'Ton bei Ziel-Watt zu tief/hoch',opts:['aus','ein']},{k:'voice',l:'Sprachansagen (Deutsch)',opts:['aus','ein']}];
 if(i<0){SETS.push({k:'sound',l:'Töne',opts:['aus','ein']});i=SETS.length-1}SETS.splice.apply(SETS,[i+1,0].concat(add))})();
var AUD={log:[],say:[]};
function acGet(){try{AC=AC||new (window.AudioContext||window.webkitAudioContext)();if(AC.state==='suspended'){var p=AC.resume();if(p&&p.catch)p.catch(function(){})}return AC}catch(e){return null}}
function tone(f,d,dl){var ac=acGet();if(!ac)return;try{var t0=ac.currentTime+(dl||0),o=ac.createOscillator(),g=ac.createGain(),v=clamp(S.vol/10,0,1)*.14;o.type='sine';o.frequency.setValueAtTime(f,t0);g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(Math.max(v,.0002),t0+.012);g.gain.exponentialRampToValueAtTime(.0001,t0+d);o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+d+.03)}catch(e){}}
function aOn(){return !!(S.sound&&S.vol>0)}
beep=function(f,d){AUD.log.push({f:f,on:aOn()});if(!aOn())return;tone(f||880,Math.max(.06,d||.12))};
var SFX={tick:[[660,.09]],step:[[880,.12],[1175,.16,.11]],up:[[523,.1],[784,.14,.1]],down:[[784,.1],[523,.14,.1]],seg:[[988,.08],[988,.08,.12]],pb:[[784,.1],[988,.1,.1],[1319,.22,.2]],badge:[[1047,.12],[1319,.12,.1],[1568,.3,.2]]};
function sfx(n){AUD.log.push({sfx:n,on:aOn()});if(!aOn())return;(SFX[n]||[]).forEach(function(q){tone(q[0],q[1],q[2]||0)})}
function say(t){var on=!!(S.voice&&aOn()&&window.speechSynthesis&&window.SpeechSynthesisUtterance);AUD.say.push({t:t,on:on});if(!on)return;
 try{var ss=window.speechSynthesis;if(ss.pending)ss.cancel();var u=new SpeechSynthesisUtterance(t);u.lang='de-DE';var vs=ss.getVoices().filter(function(v){return /^de/i.test(v.lang)}),pv=vs.filter(function(v){return /CH/i.test(v.lang)})[0]||vs[0];if(pv)u.voice=pv;u.volume=clamp(S.vol/10,0,1);u.rate=1.05;ss.speak(u)}catch(e){}}
function durTxt(d){return d>=60?(Math.round(d/60)===1?'1 Minute':Math.round(d/60)+' Minuten'):Math.round(d)+' Sekunden'}
function stepW(st){if(st.p==null)return 0;var p=Array.isArray(st.p)?st.p[0]:st.p;return Math.round(p*S.ftp*(R&&R.cfg.mode==='erg'?R.int:1))}
function stepSay(st){var w=stepW(st),c=st.c;return (w?w+' Watt':'')+(c?(w?', ':'')+'Kadenz '+c[0]+' bis '+c[1]:'')}
var _woStep8=woStep;woStep=function(h,P,C){var w=R&&R.wo;if(!w||w.done){_woStep8(h,P,C);return}var i0=w.i,rem0=w.def.steps[w.i].d-w.t;_woStep8(h,P,C);if(!R||R.wo!==w)return;
 if(w.done){if(!w.doneSaid){w.doneSaid=true;say('Workout geschafft. Stark!')}return}
 var st=w.def.steps[w.i];if(w.i!==i0){say((st.l?st.l+', ':'')+stepSay(st)+', '+durTxt(st.d));return}
 var rem=st.d-w.t;if(st.d>=60&&rem0>30&&rem<=30){var nx=w.def.steps[w.i+1];say('Noch 30 Sekunden'+(nx?', dann '+stepSay(nx):', dann geschafft'))}};
/* Ziel-Watt-Hinweis mit Hysterese: an ab 12 % (mind. 12 W) daneben, aus erst unter 5 % (mind. 6 W) */
var CUEH={on:0,n:0};
function cueHyst(d,tp){var a=Math.abs(d),on=Math.max(12,tp*.12),off=Math.max(6,tp*.05);if(CUEH.on&&(a<off||(CUEH.on>0)!==(d<0)))CUEH.on=0;if(!CUEH.on&&a>on){CUEH.on=d<0?1:-1;CUEH.n++}return CUEH.on}
var _cue8=cue;cue=function(dir,d){if(!dir&&!d){CUEH.on=0;_cue8(0,0);return}var t=R&&R.wo&&!R.wo.done?curTarget():null,tp=t&&t.p||0;if(!tp){_cue8(dir,d);return}_cue8(R.wo.t<5?0:cueHyst(d,tp),d)};
var _achPop8=achPop;achPop=function(list){if(list&&list.length){sfx('badge');say(list.length===1?'Neues Abzeichen: '+list[0].n:list.length+' neue Abzeichen')}_achPop8(list)};
/* --- FTP: Verlauf mit Quelle, Vorschlag nach der Fahrt (nie automatisch) --- */
var FTPSRC='manuell';
function ftpHist(){var h=load('vt.ftpHist',null);if(h&&h.length)return h;h=[];load('vt.rides',[]).slice().reverse().forEach(function(r){if(r.ftpAt&&(!h.length||h[h.length-1].ftp!==r.ftpAt))h.push({d:r.date,ftp:r.ftpAt,src:r.ftpTest?'Rampentest':'aus Verlauf'})});
 if(!h.length||h[h.length-1].ftp!==S.ftp)h.push({d:new Date().toISOString(),ftp:S.ftp,src:'Start'});save('vt.ftpHist',h);return h}
ftpHist();
var _saveS8=saveS;saveS=function(){_saveS8();try{var h=ftpHist(),l=h[h.length-1],now=new Date().toISOString();if(l.ftp!==S.ftp){if(l.d.slice(0,10)===now.slice(0,10)&&l.src===FTPSRC&&h.length>1){l.ftp=S.ftp;l.d=now}else h.push({d:now,ftp:S.ftp,src:FTPSRC});save('vt.ftpHist',h)}}catch(e){}FTPSRC='manuell'};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-m2="setftp"]');if(b)FTPSRC=b.dataset.src||'Rampentest'},true);
var _m2Finish8=m2Finish;m2Finish=function(res,sm){_m2Finish8(res,sm);if(res.best)res.best.p3600=bestAvg(sm.map(function(x){return x[0]}),3600)};
function ftpSuggest(r){if(!r||r.ftpTest||!r.best||!r.best.p1200)return 0;var c=Math.round(r.best.p1200*.95);if(c<S.ftp*1.03||c<=load('vt.ftpDecl',0))return 0;return c}
var _renderSummary8=renderSummary;renderSummary=function(r,pw){_renderSummary8(r,pw);var c=ftpSuggest(r),el=$('#sumExtra');if(!c||!el)return;
 el.insertAdjacentHTML('afterbegin','<div class="card" id="ftpSug" style="margin:.6rem 0;border-color:#3ddc84"><div class="lab">FTP-Vorschlag · beste 20 min '+r.best.p1200+' W × 95 %</div><div class="v" style="font-size:2.4rem">'+c+' W <span class="mut" style="font-size:1.2rem">(bisher '+S.ftp+' W · +'+(c-S.ftp)+' W · '+(c/S.weight).toFixed(2)+' W/kg)</span></div><p class="mut" style="margin:.3rem 0">Wird nur übernommen, wenn du es bestätigst.</p><div class="row"><button data-m2="setftp" data-ftp="'+c+'" data-src="20-min" id="ftpSugOk">✔ FTP '+c+' W übernehmen</button><button id="ftpSugNo">Nein danke</button></div></div>');
 R8.sugFocus=true};
var R8={sugFocus:false};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button');if(!b)return;if(b.id==='ftpSugNo'){var c=+$('#ftpSugOk').dataset.ftp;save('vt.ftpDecl',c);var k=$('#ftpSug');if(k)k.remove();toast('Ok – FTP bleibt '+S.ftp+' W',1800);var f=$('#summary [data-act=home]');if(f)f.focus()}
 else if(b.id==='toStats')show('stats');else if(b.id==='stFtpOk'){setTimeout(renderStats,50)}});
/* --- Statistik --- */
function dkey(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
function isoWeek(d){var t=new Date(Date.UTC(d.getFullYear(),d.getMonth(),d.getDate())),dn=t.getUTCDay()||7;t.setUTCDate(t.getUTCDate()+4-dn);var y=new Date(Date.UTC(t.getUTCFullYear(),0,1));return Math.ceil(((t-y)/864e5+1)/7)}
var PCD=[5,60,300,1200,3600],PCL=['5 s','1 min','5 min','20 min','60 min'];
function statsData(now){now=now||new Date();var rides=load('vt.rides',[]),cut=now.getTime()-42*864e5,pcAll=[0,0,0,0,0],pc6=[0,0,0,0,0],hrAll=[0,0,0,0,0],hr6=[0,0,0,0,0],n6=0,km6=0,h6=0;
 rides.forEach(function(r){var b=r.best||{},v=[b.p5||0,b.p60||0,b.p300||0,b.p1200||0,b.p3600];if(v[4]==null){v[4]=0;if((r.t||0)>=3600){var dd=load('vt.ride.'+r.id,null);if(dd&&dd.s)v[4]=bestAvg(dd.s.map(function(x){return x[0]}),3600)}}
  var rec=new Date(r.date).getTime()>=cut;if(rec){n6++;km6+=(r.dist||0)/1000;h6+=(r.t||0)/3600}for(var i=0;i<5;i++){if(v[i]>pcAll[i])pcAll[i]=v[i];if(rec&&v[i]>pc6[i])pc6[i]=v[i]}
  var hz=r.hZones||(r.zones&&r.zones.h);if(hz)for(var j=0;j<5;j++){hrAll[j]+=hz[j]||0;if(rec)hr6[j]+=hz[j]||0}});
 var tss={},oldest=now.getTime();rides.forEach(function(r){var t=new Date(r.date);tss[dkey(t)]=(tss[dkey(t)]||0)+(r.tss||0);if(t.getTime()<oldest)oldest=t.getTime()});
 var D=90,day=new Date(Math.min(oldest,now.getTime()-D*864e5)),end=new Date(now),ctl=0,atl=0,ser=[];day.setHours(12,0,0,0);end.setHours(12,0,0,0);
 while(day<=end){var tt=tss[dkey(day)]||0,tsb=ctl-atl;ctl+=(tt-ctl)/42;atl+=(tt-atl)/7;ser.push({d:dkey(day),tss:tt,ctl:ctl,atl:atl,tsb:tsb});day.setDate(day.getDate()+1)}
 ser=ser.slice(-D);var wk=[],m=new Date(now);m.setHours(0,0,0,0);m.setDate(m.getDate()-((m.getDay()+6)%7));
 for(var w=11;w>=0;w--){var a=new Date(m);a.setDate(a.getDate()-7*w);var b2=new Date(a);b2.setDate(b2.getDate()+7);var o={start:dkey(a),kw:isoWeek(a),km:0,h:0,tss:0,n:0};rides.forEach(function(r){var t=new Date(r.date);if(t>=a&&t<b2){o.km+=(r.dist||0)/1000;o.h+=(r.t||0)/3600;o.tss+=r.tss||0;o.n++}});wk.push(o)}
 var last=ser[ser.length-1]||{ctl:0,atl:0,tsb:0};return {n:rides.length,pcAll:pcAll,pc6:pc6,hrAll:hrAll,hr6:hr6,load:ser,now:last,weeks:wk,ftp:ftpHist(),sug:pc6[3]?Math.round(pc6[3]*.95):0,n6:n6,km6:km6,h6:h6}}
function formTxt(t){return t>5?'frisch – gut für harte Einheiten oder einen Test':t>=-10?'neutral':t>=-30?'trainiert, etwas müde (produktiver Bereich)':'sehr müde – Erholung einplanen'}
function cb(c){sizeC(c);var x=c.getContext('2d'),W=c.width,H=c.height,fs=Math.max(11,Math.round(Math.min(H*.075,W*.045)));x.clearRect(0,0,W,H);x.font=fs+'px system-ui,sans-serif';x.textBaseline='middle';x.lineJoin='round';return{x:x,W:W,H:H,fs:fs,l:fs*3.1,r:W-fs*.9,t:fs*1.9,b:H-fs*1.7}}
function nstep(raw){if(raw<=0)return 1;var e=Math.pow(10,Math.floor(Math.log(raw)/Math.LN10)),f=raw/e;return (f<=1?1:f<=2?2:f<=5?5:10)*e}
function yax(g,min,max,unit){var st=nstep((max-min)/4),lo=Math.floor(min/st)*st,hi=Math.ceil(max/st)*st;if(hi===lo)hi=lo+st;var x=g.x,Y=function(v){return g.b-(v-lo)/(hi-lo)*(g.b-g.t)};
 x.strokeStyle='rgba(255,255,255,.1)';x.lineWidth=1;x.fillStyle='#8f9bb3';x.textAlign='right';for(var v=lo;v<=hi+1e-9;v+=st){var y=Math.round(Y(v))+.5;x.beginPath();x.moveTo(g.l,y);x.lineTo(g.r,y);x.stroke();x.fillText(Math.round(v)+(unit||''),g.l-g.fs*.3,y)}x.textAlign='left';return Y}
function legend(g,items){var x=g.x,px=g.l;items.forEach(function(it){x.fillStyle=it[1];x.fillRect(px,g.fs*.55,g.fs*.8,g.fs*.8);x.fillStyle='#dfe6f3';x.fillText(it[0],px+g.fs,g.fs*.95);px+=x.measureText(it[0]).width+g.fs*2})}
function noData(g,t){g.x.fillStyle='#8f9bb3';g.x.textAlign='center';g.x.fillText(t||'Noch keine Daten',g.W/2,g.H/2);g.x.textAlign='left'}
function chartPC(c,d){var g=cb(c),x=g.x,mx=amax(d.pcAll);if(!(mx>0)){noData(g,'Noch keine Fahrten mit Leistung');return}var Y=yax(g,0,mx*1.12,''),L0=Math.log(5),L1=Math.log(3600),X=function(i){return g.l+g.fs*1.4+i/4*(g.r-g.l-g.fs*2.8)};
 legend(g,[['gesamt','#ff8a1f'],['letzte 6 Wochen','#3ea6ff']]);x.fillStyle='#8f9bb3';x.textAlign='center';for(var i=0;i<5;i++)x.fillText(PCL[i],X(i),g.b+g.fs*.9);
 [[d.pcAll,'#ff8a1f',-1],[d.pc6,'#3ea6ff',1]].forEach(function(s){var v=s[0];x.strokeStyle=s[1];x.lineWidth=Math.max(2,g.fs*.22);x.beginPath();var st=false;for(var i=0;i<5;i++)if(v[i]>0){var px=X(i),py=Y(v[i]);if(st)x.lineTo(px,py);else{x.moveTo(px,py);st=true}}x.stroke();
  for(i=0;i<5;i++)if(v[i]>0){x.fillStyle=s[1];x.beginPath();x.arc(X(i),Y(v[i]),g.fs*.28,0,7);x.fill();if(s[2]<0||v[i]!==d.pcAll[i])x.fillText(v[i]+'',X(i),Y(v[i])+s[2]*g.fs*.85)}});x.textAlign='left'}
function srcCol(s){return s==='Rampentest'?'#ff8a1f':s==='20-min'?'#3ddc84':s==='manuell'?'#c7cfdd':'#3ea6ff'}
function chartFTP(c,d){var g=cb(c),x=g.x,h=d.ftp;if(!h.length){noData(g);return}var t0=new Date(h[0].d).getTime(),t1=Date.now();if(t1-t0<7*864e5)t0=t1-7*864e5;var vs=h.map(function(p){return p.ftp}),Y=yax(g,amin(vs)-15,amax(vs)+15,''),X=function(t){return g.l+g.fs*.5+(t-t0)/(t1-t0)*(g.r-g.l-g.fs)};
 legend(g,[['Rampentest','#ff8a1f'],['20-min','#3ddc84'],['manuell','#c7cfdd']]);x.strokeStyle='#ffc83d';x.lineWidth=Math.max(2,g.fs*.2);x.beginPath();h.forEach(function(p,i){var px=X(new Date(p.d).getTime()),py=Y(p.ftp);if(!i)x.moveTo(px,py);else{x.lineTo(px,Y(h[i-1].ftp));x.lineTo(px,py)}});x.lineTo(X(t1),Y(h[h.length-1].ftp));x.stroke();
 h.forEach(function(p){x.fillStyle=srcCol(p.src);x.beginPath();x.arc(X(new Date(p.d).getTime()),Y(p.ftp),g.fs*.3,0,7);x.fill()});var lp=h[h.length-1];x.fillStyle='#fff';x.textAlign='right';x.fillText(lp.ftp+' W',g.r,Y(lp.ftp)-g.fs*.8);
 x.fillStyle='#8f9bb3';x.textAlign='left';x.fillText(new Date(t0).toLocaleDateString('de-CH'),g.l,g.b+g.fs*.9);x.textAlign='right';x.fillText('heute',g.r,g.b+g.fs*.9);x.textAlign='left'}
function chartLoad(c,d){var g=cb(c),x=g.x,s=d.load;if(!d.n){noData(g,'Noch keine Fahrten (Last aus TSS)');return}var mx=20,mn=0;s.forEach(function(p){mx=Math.max(mx,p.ctl,p.atl);mn=Math.min(mn,p.tsb)});var Y=yax(g,mn,mx*1.1,''),bw=(g.r-g.l)/s.length,X=function(i){return g.l+(i+.5)*bw};
 legend(g,[['Fitness','#3ea6ff'],['Ermüdung','#ff6fa8'],['Form','#3ddc84']]);var y0=Y(0);s.forEach(function(p,i){x.fillStyle=p.tsb>=0?'rgba(61,220,132,.45)':'rgba(255,138,31,.45)';var y=Y(p.tsb);x.fillRect(X(i)-bw*.4,Math.min(y,y0),bw*.8,Math.abs(y-y0))});
 [['ctl','#3ea6ff'],['atl','#ff6fa8']].forEach(function(k){x.strokeStyle=k[1];x.lineWidth=Math.max(2,g.fs*.2);x.beginPath();s.forEach(function(p,i){if(i)x.lineTo(X(i),Y(p[k[0]]));else x.moveTo(X(i),Y(p[k[0]]))});x.stroke()});
 x.fillStyle='#8f9bb3';x.textAlign='center';for(var i=0;i<s.length;i+=30){var dd=s[i].d.split('-');x.fillText(dd[2]+'.'+dd[1]+'.',X(i),g.b+g.fs*.9)}x.textAlign='right';x.fillText('heute',g.r,g.b+g.fs*.9);x.textAlign='left'}
function chartWeeks(c,d){var g=cb(c),x=g.x,w=d.weeks,mx=amax(w.map(function(o){return o.tss}));if(!(mx>0)){noData(g,'Noch keine Fahrten in den letzten 12 Wochen');return}var Y=yax(g,0,mx*1.18,''),bw=(g.r-g.l)/w.length;
 legend(g,[['TSS pro Woche','#ff8a1f'],['Stunden','#dfe6f3']]);var every=bw<g.fs*2.6?2:1;w.forEach(function(o,i){var px=g.l+i*bw,y=Y(o.tss);x.fillStyle=i===w.length-1?'#ffb35c':'#ff8a1f';x.fillRect(px+bw*.15,y,bw*.7,g.b-y);x.textAlign='center';if(o.n){var ht=o.h.toFixed(1)+'h';if(x.measureText(ht).width>bw*.96)ht=o.h<10?o.h.toFixed(1):Math.round(o.h)+'';if(x.measureText(ht).width<=bw*1.02){x.fillStyle='#dfe6f3';x.fillText(ht,px+bw/2,y-g.fs*.6)}}if(i%every===(w.length-1)%every){x.fillStyle='#8f9bb3';x.fillText('KW'+o.kw,px+bw/2,g.b+g.fs*.9)}});x.textAlign='left'}
function chartHR(c,d){var g=cb(c),x=g.x,rows=[['6 Wochen',d.hr6],['Gesamt',d.hrAll]];if(!sum(d.hrAll)){noData(g,'Kein Puls aufgezeichnet');return}var lw=x.measureText('6 Wochen').width+g.fs,bh=(g.b-g.t)/2*.55;
 rows.forEach(function(r,ri){var tot=sum(r[1]),y=g.t+(ri+.5)*(g.b-g.t)/2-bh/2,px=g.l-g.fs*2+lw;x.fillStyle='#dfe6f3';x.fillText(r[0],g.fs*.4,y+bh/2);if(!tot){x.fillStyle='#8f9bb3';x.fillText('–',px,y+bh/2);return}
  var W0=g.r-px;r[1].forEach(function(v,i){var w=v/tot*W0;x.fillStyle=HZC[i];x.fillRect(px,y,w,bh);var pct=Math.round(v/tot*100);if(w>g.fs*2.2){x.fillStyle='#0b1020';x.textAlign='center';x.fillText(pct+'%',px+w/2,y+bh/2);x.textAlign='left'}px+=w})});
 var px=g.l-g.fs*2+lw;HZN.forEach(function(n,i){x.fillStyle=HZC[i];x.fillRect(px,g.b+g.fs*.45,g.fs*.8,g.fs*.8);x.fillStyle='#dfe6f3';x.fillText(n,px+g.fs,g.b+g.fs*.85);px+=g.fs*3.4})}
var ST8={d:null,zDays:7};
function statZoneData(days,now){
 days=days===28?28:7;now=now||new Date();
 var nowMs=now.getTime(),cut=nowMs-days*864e5,rides=load('vt.rides',[]),z=[0,0,0,0,0,0],n=0;
 rides.forEach(function(r){
  if(!r||!r.date)return;
  var t=new Date(r.date).getTime();
  if(!isFinite(t)||t<cut||t>nowMs+864e5)return;
  var pz=normZoneArr(r.pZones,6)||(r.zones&&normZoneArr(r.zones.p,6));
  if(!pz)return;
  var s=sum(pz);if(s<=0)return;
  n++;for(var i=0;i<6;i++)z[i]+=pz[i];
 });
 var tot=sum(z);
 var g=z[0]+z[1],m=z[2],hi=z[3]+z[4]+z[5];
 var pcts=tot>0?roundZones([g,m,hi],100):[0,0,0];
 var pol;
 if(tot<600)pol={cls:'sz-pol-low',code:'low',txt:'Noch zu wenig Daten für Polarisations-Check'};
 else if(pcts[0]>=75&&pcts[1]<=15)pol={cls:'sz-pol-good',code:'good',txt:'Gut polarisiert'};
 else if(pcts[1]>=25)pol={cls:'sz-pol-warn',code:'warn',txt:'Viel Tempo (Z3)'};
 else if(pcts[2]>=30)pol={cls:'sz-pol-hot',code:'hot',txt:'Stark intensiv'};
 else pol={cls:'sz-pol-bal',code:'bal',txt:'Ausgewogen'};
 return {days:days,n:n,z:z,tot:tot,g:g,m:m,h:hi,pcts:pcts,pol:pol};
}
function renderStatZones(now){
 var el=$('#statZoneCard');if(!el)return;
 var d=statZoneData(ST8.zDays,now);
 var sub=(d.days===28?'Letzte 4 Wochen':'Letzte 7 Tage')+' · '+d.n+' '+(d.n===1?'Fahrt':'Fahrten')+(d.tot>0?' · '+fmtT(d.tot):'');
 var html='<div class="sz-top">'
  +'<div class="sz-title"><h2>Leistungszonen-Bilanz</h2><span class="zc-sub" id="szSub">'+sub+'</span></div>'
  +'<div class="sz-tabs" role="group" aria-label="Zeitraum">'
  +'<button type="button" class="sz-tab'+(d.days===7?' sel':'')+'" id="sz7" data-szdays="7" aria-pressed="'+(d.days===7)+'">7 Tage</button>'
  +'<button type="button" class="sz-tab'+(d.days===28?' sel':'')+'" id="sz28" data-szdays="28" aria-pressed="'+(d.days===28)+'">4 Wochen</button>'
  +'</div></div>';
 if(d.tot<=0){
  html+='<p class="sz-empty" id="szEmpty">Noch keine Watt-Zonen in diesem Zeitraum</p>';
 }else{
  var pG=d.pcts[0],pM=d.pcts[1],pH=d.pcts[2];
  html+='<div class="sz-pol" id="szPol">'
   +'<div class="sz-pol-head"><span class="sz-pol-lbl">Polarisations-Check</span><span class="sz-pol-badge '+d.pol.cls+'" id="szPolBadge" data-pol="'+d.pol.code+'">'+d.pol.txt+'</span></div>'
   +'<div class="sz-pol-bar" aria-label="Verteilung Grundlage, Tempo, Intensiv">'
   +(pG>0?'<div class="sz-pol-seg g" style="width:'+pG+'%"></div>':'')
   +(pM>0?'<div class="sz-pol-seg m" style="width:'+pM+'%"></div>':'')
   +(pH>0?'<div class="sz-pol-seg h" style="width:'+pH+'%"></div>':'')
   +'</div>'
   +'<div class="sz-pol-leg">'
   +'<span class="sz-pol-item"><span class="sz-dot" style="background:#3ea6ff"></span>Grundlage (Z1–Z2) <b>'+pG+' %</b></span>'
   +'<span class="sz-pol-item"><span class="sz-dot" style="background:#3ddc84"></span>Tempo (Z3) <b>'+pM+' %</b></span>'
   +'<span class="sz-pol-item"><span class="sz-dot" style="background:#ff8a1f"></span>Intensiv (Z4–Z6) <b>'+pH+' %</b></span>'
   +'</div></div>';
  html+='<div class="zc-list">'+zoneHtml(d.z,PZN,PZC)+'</div>';
 }
 el.innerHTML=html;
}
document.addEventListener('click',function(e){
 var b=e.target.closest&&e.target.closest('[data-szdays]');
 if(!b)return;
 ST8.zDays=+b.dataset.szdays===28?28:7;
 renderStatZones();
});
function renderStats(){var d=ST8.d=statsData(),n=d.now,k=$('#stKpi');
 k.innerHTML='<b>Fitness (CTL) '+Math.round(n.ctl)+'</b> · <b>Ermüdung (ATL) '+Math.round(n.atl)+'</b> · <b>Form (TSB) '+(n.tsb>=0?'+':'')+Math.round(n.tsb)+'</b> → '+formTxt(n.tsb)+'<br>FTP '+S.ftp+' W ('+(S.ftp/S.weight).toFixed(1)+' W/kg) · letzte 6 Wochen: '+d.n6+' Fahrten, '+Math.round(d.km6)+' km, '+d.h6.toFixed(1)+' h · gesamt '+d.n+' Fahrten';
 var s=$('#stSug');if(d.sug&&d.sug>=S.ftp*1.03)s.innerHTML='<p>Schätzung aus bester 20 min der letzten 6 Wochen ('+d.pc6[3]+' W × 95 %): <b>'+d.sug+' W</b></p><button data-m2="setftp" data-ftp="'+d.sug+'" data-src="20-min" id="stFtpOk">✔ FTP '+d.sug+' W übernehmen</button>';
 else s.innerHTML='<p class="mut">Kein FTP-Vorschlag: '+(d.pc6[3]?'beste 20 min der letzten 6 Wochen × 95 % = '+d.sug+' W, nicht über deiner FTP.':'keine 20-min-Leistung in den letzten 6 Wochen.')+' Genauer: FTP-Rampentest.</p>';
 renderStatZones();chartPC($('#stPC'),d);chartFTP($('#stFTP'),d);chartLoad($('#stLoad'),d);chartWeeks($('#stWeek'),d);chartHR($('#stHR'),d)}
var _show8=show;show=function(id){_show8(id);if(id==='stats')renderStats();if(id==='summary'&&R8.sugFocus){R8.sugFocus=false;var f=$('#summary [data-act=home]');if(f)f.focus()}};
addEventListener('resize',function(){if(curScreen==='stats')setTimeout(renderStats,60)});
var V8API={statsData:statsData,statZoneData:statZoneData,renderStatZones:renderStatZones,cueHyst:cueHyst,CUEH:CUEH,AUD:AUD,sfx:sfx,say:say,ftpSuggest:ftpSuggest,ftpHist:ftpHist,renderStats:renderStats};

