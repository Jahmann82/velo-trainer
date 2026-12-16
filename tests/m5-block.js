
/* ========== M5: Echte Routen (GPX), Erfolge, Trainingspläne ========== */
/* Eingebaute echte Strecken: Strecke Veloland Schweiz (ASTRA/SchweizMobil, opendata.swiss – Quellenangabe), Höhen © swisstopo (DHM) */
var BUILTIN_GPX=__BUILTIN_GPX__;
var CVMAX=(function(){var m=0;for(var k in ROUTES){var c=ROUTES[k].cv;for(var i=0;i<c.length;i++)m=Math.max(m,Math.abs(c[i]))}return m||.02})();
function esc(s){return String(s).replace(/[<>&"]/g,function(c){return {'<':'&lt;','>':'&gt;','&':'&amp;','"':'&quot;'}[c]})}
function encPts(p){var a=[],q=[0,0,0];p.forEach(function(x){var r=[Math.round(x[0]*1e5),Math.round(x[1]*1e5),Math.round((isNaN(x[2])?0:x[2])*10)];a.push(r[0]-q[0],r[1]-q[1],r[2]-q[2]);q=r});return a.join(',')}
function decPts(s){var a=s.split(',').map(Number),p=[],q=[0,0,0];for(var i=0;i+2<a.length;i+=3){q=[q[0]+a[i],q[1]+a[i+1],q[2]+a[i+2]];p.push([q[0]/1e5,q[1]/1e5,q[2]/10])}return p}
function distLL(a,b){var k=Math.cos(a[0]*Math.PI/180)*111320;return Math.hypot((b[1]-a[1])*k,(b[0]-a[0])*110540)}
function hashStr(s){var h=2166136261;for(var i=0;i<s.length;i++){h^=s.charCodeAt(i);h=Math.imul(h,16777619)}return (h>>>0).toString(36)}
function parseGpx(txt){var doc=new DOMParser().parseFromString(txt,'application/xml');if(doc.getElementsByTagName('parsererror').length)throw new Error('Keine gültige GPX-Datei');
 var nodes=doc.getElementsByTagName('trkpt');if(!nodes.length)nodes=doc.getElementsByTagName('rtept');
 var pts=[],i;for(i=0;i<nodes.length;i++){var n=nodes[i],la=parseFloat(n.getAttribute('lat')),lo=parseFloat(n.getAttribute('lon')),ee=n.getElementsByTagName('ele')[0],e=ee?parseFloat(ee.textContent):NaN;if(isFinite(la)&&isFinite(lo))pts.push([la,lo,e])}
 if(pts.length<2)throw new Error('Keine Trackpunkte in der Datei');
 var withE=pts.filter(function(p){return !isNaN(p[2])}).length,last=NaN;
 if(!withE)pts.forEach(function(p){p[2]=0});else{for(i=0;i<pts.length;i++){if(!isNaN(pts[i][2]))last=pts[i][2];else if(!isNaN(last))pts[i][2]=last}last=NaN;for(i=pts.length-1;i>=0;i--){if(!isNaN(pts[i][2]))last=pts[i][2];else pts[i][2]=last}}
 var nm=doc.getElementsByTagName('name')[0];return{name:nm?nm.textContent.trim():'',pts:pts,noEle:!withE}}
function smoothArr(a,w,loop){var n=a.length,o=new Float32Array(n);for(var i=0;i<n;i++){var s=0,c=0;for(var q=-w;q<=w;q++){var j=i+q;if(loop)j=(j+n)%n;else if(j<0||j>=n)continue;s+=a[j];c++}o[i]=s/c}return o}
function median5(a,loop){var n=a.length,o=new Float32Array(n);for(var i=0;i<n;i++){var v=[];for(var q=-2;q<=2;q++){var j=i+q;if(loop)j=(j+n)%n;else j=Math.max(0,Math.min(n-1,j));v.push(a[j])}v.sort(function(x,y){return x-y});o[i]=v[2]}return o}
function trackRoute(def){var p=def.pts,lat0=p[0][0]*Math.PI/180,kx=Math.cos(lat0)*111320,ky=110540,P=[],cum=[0],i,k;
 p.forEach(function(q){var x=(q[1]-p[0][1])*kx,y=(q[0]-p[0][0])*ky,l=P[P.length-1];if(!l||Math.hypot(x-l[0],y-l[1])>.5)P.push([x,y,q[2]])});
 for(i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
 var L=cum[cum.length-1];if(P.length<2||L<500)throw new Error('Strecke zu kurz (mind. 500 m)');if(L>200000)throw new Error('Strecke zu lang (max. 200 km)');
 var loop=L>1500&&Math.hypot(P[0][0]-P[P.length-1][0],P[0][1]-P[P.length-1][1])<150;
 var NR=Math.max(20,Math.floor(L/SEG)),x=new Float32Array(NR),y=new Float32Array(NR),e=new Float32Array(NR);k=0;
 for(i=0;i<NR;i++){var d=loop?i*L/NR:Math.min(L,i*SEG);while(k<P.length-2&&cum[k+1]<d)k++;var t=(d-cum[k])/((cum[k+1]-cum[k])||1);x[i]=P[k][0]+(P[k+1][0]-P[k][0])*t;y[i]=P[k][1]+(P[k+1][1]-P[k][1])*t;e[i]=P[k][2]+(P[k+1][2]-P[k][2])*t}
 e=smoothArr(smoothArr(median5(e,loop),12,loop),12,loop);x=smoothArr(smoothArr(x,3,loop),3,loop);y=smoothArr(smoothArr(y,3,loop),3,loop);
 if(loop){var M=Math.min(60,NR>>2),gx=x[0]-x[NR-1]-(x[NR-1]-x[NR-2]),gy=y[0]-y[NR-1]-(y[NR-1]-y[NR-2]),ge=e[0]-e[NR-1];for(i=NR-M;i<NR;i++){var f=(i-(NR-M))/M;x[i]+=gx*f;y[i]+=gy*f;e[i]+=ge*f}}
 var RUN=loop?0:400,N=NR+RUN,el=new Float32Array(N),mx=new Float32Array(N),my=new Float32Array(N),b0=Math.max(0,NR-11),dx=(x[NR-1]-x[b0])/(NR-1-b0||1),dy=(y[NR-1]-y[b0])/(NR-1-b0||1),dn=Math.hypot(dx,dy)||1;
 for(i=0;i<N;i++){if(i<NR){el[i]=e[i];mx[i]=x[i];my[i]=y[i]}else{el[i]=e[NR-1];mx[i]=x[NR-1]+dx/dn*SEG*(i-NR+1);my[i]=y[NR-1]+dy/dn*SEG*(i-NR+1)}}
 var hd=new Float32Array(N),cv=new Float32Array(N),gr=new Float32Array(N);
 for(i=0;i<N;i++){var j=loop?(i+1)%N:Math.min(N-1,i+1);hd[i]=j===i?hd[i-1]:Math.atan2(my[j]-my[i],mx[j]-mx[i])}
 for(i=0;i<N;i++){var dd=hd[loop?(i+1)%N:Math.min(N-1,i+1)]-hd[i];while(dd>Math.PI)dd-=2*Math.PI;while(dd<-Math.PI)dd+=2*Math.PI;cv[i]=clamp(dd,-CVMAX,CVMAX)}
 for(i=0;i<N;i++){var s=0;for(var q=-4;q<=4;q++){var A=i+q;if(loop)A=(A+N)%N;else A=Math.max(0,Math.min(N-2,A));s+=(el[loop?(A+1)%N:A+1]-el[A])/SEG}gr[i]=clamp(s/9,-.25,.25)}
 var mn=1e9,mxE=-1e9,up=0,mg=0;for(i=0;i<NR;i++){mn=Math.min(mn,e[i]);mxE=Math.max(mxE,e[i]);mg=Math.max(mg,gr[i]);if(i>0&&e[i]>e[i-1])up+=e[i]-e[i-1]}
 var base=mxE>1200?ROUTES.alp:(mxE-mn<250?ROUTES.see:ROUTES.wald),th=Object.assign({},base.theme);delete th._k;delete th._e;
 var sp=[],types=th.sprites,fin=loop?0:(NR-1)*SEG;
 for(i=0;i<N;i++){var arr=[];if(hash(i)<.4){var ty=types[Math.floor(hash(i*7+3)*types.length)];var side=hash(i*3+1)<.5?-1:1;arr.push({t:ty,x:side*(5.8+hash(i*5+2)*16)})}
  if(i%200===0&&i>0&&i<NR)arr.push({t:'km',x:-4.9,k:i*SEG/1000});if(i===0||(!loop&&i===NR-1))arr.push({t:'start',x:0});sp.push(arr)}
 var real=loop?L:fin;
 var r={id:def.id,name:def.name,desc:(real/1000).toFixed(1)+' km · '+Math.round(up)+' Hm · bis '+Math.round(mg*100)+' % · '+(loop?'Rundkurs':'A→B mit Ziel')+(def.builtin?' · echte Strecke (Veloland, swisstopo)':' · GPX'),
  len:N*SEG,n:N,el:el,mx:mx,my:my,hd:hd,cv:cv,gr:gr,maxG:mg,minE:mn,maxE:mxE,climb:up,sp:sp,theme:th,gpx:true,builtin:!!def.builtin,loop:loop,fin:fin,real:real};
 SEGS[def.id]=autoSegs(e,NR,loop,def.name);return r}
function autoSegs(e,NR,loop,name){var lo=e[0],loI=0,hi=e[0],hiI=0,best=null,i;
 function close(){var g=hi-lo,len=(hiI-loI)*SEG;if(g>=30&&len>0&&g/len>=.025&&(!best||g>best.g))best={g:g,a:loI*SEG,b:hiI*SEG}}
 for(i=1;i<NR;i++){var v=e[i];if(v>hi){hi=v;hiI=i}else if(hi-v>15){close();lo=v;loI=i;hi=v;hiI=i}if(v<lo){lo=v;loI=i;hi=v;hiI=i}}close();
 var out=[];if(best)out.push({n:'KOM '+String(name).split(/[ (–-]/)[0],a:Math.round(best.a),b:Math.round(best.b),k:'Berg'});
 var fe=(NR-1)*SEG;if(fe>1500)out.push({n:'Zielsprint',a:Math.round(fe-505),b:Math.round(fe-5),k:'Sprint'});return out}
function addTrack(def){var r=trackRoute(def);ROUTES[r.id]=r;return r}
Object.keys(BUILTIN_GPX).forEach(function(k){var b=BUILTIN_GPX[k];try{addTrack({id:'ch_'+k,name:b.name,pts:decPts(b.d),builtin:true})}catch(e){console.warn('Route',k,e&&e.message)}});
load('vt.gpx',[]).forEach(function(g){try{addTrack({id:g.id,name:g.name,pts:decPts(g.d)})}catch(e){console.warn('GPX',e&&e.message)}});
function importGpx(txt,fname){var g=parseGpx(txt),name=esc((g.name||String(fname||'GPX-Route').replace(/\.gpx$/i,'')).replace(/[<>&"]/g,'')).slice(0,40)||'GPX-Route';
 var p=g.pts,ds=[p[0]],last=p[0];for(var i=1;i<p.length;i++)if(distLL(last,p[i])>=10){ds.push(p[i]);last=p[i]}if(ds[ds.length-1]!==p[p.length-1])ds.push(p[p.length-1]);
 var id='gpx_'+hashStr(name+'|'+p.length+'|'+p[0][0]+'|'+p[0][1]),r=addTrack({id:id,name:name,pts:ds});
 var l=load('vt.gpx',[]).filter(function(x){return x.id!==id});l.push({id:id,name:name,d:encPts(ds),t:Date.now()});
 try{localStorage.setItem('vt.gpx',JSON.stringify(l))}catch(e){toast('Speicher voll – Route gilt nur bis zum Neuladen',3500)}
 r.noEle=g.noEle;return r}
function delGpx(id){delete ROUTES[id];delete SEGS[id];save('vt.gpx',load('vt.gpx',[]).filter(function(x){return x.id!==id}));if(SEL.route===id){SEL.route='coast';save('vt.sel',SEL)}}
var gpxDelArm=0;
var _renderSetup=renderSetup;renderSetup=function(){_renderSetup();var row=$('#routeRow');if(!row)return;
 var b=document.createElement('button');b.className='opt';b.id='gpxLoad';b.innerHTML='📂 GPX-Datei laden<small>Echte Strecke importieren (Komoot, Strava, Garmin …)</small>';row.appendChild(b);
 var r=ROUTES[SEL.route];if(r&&r.gpx&&!r.builtin){var d=document.createElement('button');d.className='opt';d.id='gpxDel';d.innerHTML='🗑 «'+r.name+'» löschen<small>Import entfernen</small>';row.appendChild(d)}};
$('#gpxIn').addEventListener('change',function(e){var f=e.target.files&&e.target.files[0];if(!f)return;var rd=new FileReader();rd.onload=function(){try{var r=importGpx(String(rd.result),f.name);SEL.route=r.id;save('vt.sel',SEL);if(curScreen==='setup')renderSetup();
  toast('Route «'+r.name+'» geladen: '+(r.real/1000).toFixed(1)+' km · '+Math.round(r.climb)+' Hm'+(r.noEle?' (ohne Höhendaten – flach)':''),4000)}catch(err){toast('GPX-Import: '+err.message,4000)}e.target.value=''};rd.readAsText(f)});

/* Ziel bei A→B-Strecken */
var _rideStep=rideStep;rideStep=function(h){_rideStep(h);var f=R&&R.route.fin;if(!f||R.finDone||R.ended)return;var left=f-R.dist;R.finWarn=R.finWarn||{};
 [5000,1000,200].forEach(function(m){if(left<=m&&!R.finWarn[m]&&f>m*1.5){R.finWarn[m]=1;if(left>m-100)toast(m>=1000?'Noch '+m/1000+' km bis zum Ziel':'Noch '+m+' m – Zielsprint!',2200)}});
 if(left<=0){R.finDone=true;beep(990,.5);toast('🏁 Ziel erreicht!',2500);var rr=R;setTimeout(function(){if(R===rr&&!R.ended)endRide(true)},2500)}};

/* Erfolge / Abzeichen */
var ACH=[
 {id:'first',i:'🚴',n:'Erste Fahrt',d:'Eine Fahrt gespeichert',v:function(s){return[s.rides,1]}},
 {id:'km100',i:'💯',n:'100 km',d:'100 km gesamt',v:function(s){return[s.km,100]}},
 {id:'km500',i:'🛣',n:'500 km',d:'500 km gesamt',v:function(s){return[s.km,500]}},
 {id:'km1000',i:'🌍',n:'1000 km',d:'1000 km gesamt',v:function(s){return[s.km,1000]}},
 {id:'hm1000',i:'⛰',n:'1000 Höhenmeter',d:'1000 Hm gesamt',v:function(s){return[s.hm,1000]}},
 {id:'hm8848',i:'🏔',n:'Everest',d:'8848 Hm gesamt',v:function(s){return[s.hm,8848]}},
 {id:'climb500',i:'🧗',n:'Bergziege',d:'500 Hm in einer Fahrt',v:function(s){return[s.maxHm,500]}},
 {id:'h1',i:'⏱',n:'Stundenfahrt',d:'60 min am Stück',v:function(s){return[s.maxT/60,60]}},
 {id:'h2',i:'🕑',n:'Ausdauer',d:'2 Stunden am Stück',v:function(s){return[s.maxT/60,120]}},
 {id:'pr1',i:'🏁',n:'Erste Bestzeit',d:'Eine Segment-Bestzeit',v:function(s){return[s.prs,1]}},
 {id:'pr10',i:'🥇',n:'Bestzeit-Jäger',d:'10 Segment-Bestzeiten',v:function(s){return[s.prs,10]}},
 {id:'wo1',i:'🎯',n:'Workout geschafft',d:'Ein Workout ganz durchgezogen',v:function(s){return[s.wos,1]}},
 {id:'wo10',i:'💪',n:'10 Workouts',d:'10 Workouts geschafft',v:function(s){return[s.wos,10]}},
 {id:'ftp',i:'📈',n:'FTP getestet',d:'FTP-Test abgeschlossen',v:function(s){return[s.ftp,1]}},
 {id:'streak3',i:'🔥',n:'3 Tage in Folge',d:'An 3 Tagen nacheinander gefahren',v:function(s){return[s.streak,3]}},
 {id:'streak7',i:'🔥',n:'7 Tage in Folge',d:'Eine ganze Woche jeden Tag',v:function(s){return[s.streak,7]}},
 {id:'weeks3',i:'📅',n:'Dranbleiben',d:'3 Wochen in Folge mit je 2+ Fahrten',v:function(s){return[s.weeks,3]}},
 {id:'real',i:'🇨🇭',n:'Echte Strecke',d:'Eine echte Strecke (GPX) gefahren',v:function(s){return[s.real,1]}},
 {id:'gotthard',i:'🏔',n:'Gotthard bezwungen',d:'Gotthardpass bis ins Ziel Airolo',v:function(s){return[s.gotthard,1]}},
 {id:'night',i:'🌙',n:'Nachteule',d:'Eine Fahrt bei Nacht',v:function(s){return[s.night,1]}},
 {id:'rain',i:'🌧',n:'Regenfahrer',d:'Eine Fahrt im Regen',v:function(s){return[s.rain,1]}},
 {id:'win',i:'🏆',n:'Sieger',d:'Vor allen Bots (mind. 3) ins Ziel',v:function(s){return[s.win,1]}},
 {id:'planweek',i:'🗓',n:'Plan-Woche',d:'Alle Einheiten einer Plan-Woche',v:function(s){return[s.planWeek,1]}},
 {id:'plandone',i:'🎓',n:'Plan geschafft',d:'Einen Trainingsplan ganz abgeschlossen',v:function(s){return[s.planDone,1]}}];
function isoDay(d){var x=new Date(d);return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2)}
function addDays(iso,n){var x=new Date(iso+'T12:00:00');x.setDate(x.getDate()+n);return isoDay(x)}
function mondayOf(d){var x=new Date(d);x.setHours(12,0,0,0);x.setDate(x.getDate()-(x.getDay()+6)%7);return isoDay(x)}
function dayDiff(a,b){return Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5)}
function statsAdd(s,r){s.km+=(r.dist||0)/1000;s.hm+=r.elev||0;s.rides++;s.prs+=(r.segs||[]).filter(function(g){return g.pb}).length;if(r.woDone&&!r.ftpTest)s.wos++;if(r.ftpTest)s.ftp++;
 s.maxHm=Math.max(s.maxHm,r.elev||0);s.maxT=Math.max(s.maxT,r.t||0);if(r.real)s.real++;if(r.rid==='ch_gotthard'&&r.fin)s.gotthard++;if(r.env&&r.env.indexOf('nacht')===0)s.night++;if(r.env&&/regen/.test(r.env))s.rain++;if(r.rank===1&&r.of>=4)s.win++;
 var d=isoDay(r.date);if(s.days.indexOf(d)<0){s.days.push(d);s.days.sort();if(s.days.length>500)s.days.shift()}}
function statsGet(){var s=load('vt.stats',null);if(s)return s;s={km:0,hm:0,rides:0,prs:0,wos:0,ftp:0,maxHm:0,maxT:0,real:0,gotthard:0,night:0,rain:0,win:0,planWeek:0,planDone:0,days:[]};load('vt.rides',[]).slice().reverse().forEach(function(r){statsAdd(s,r)});save('vt.stats',s);return s}
function streakMax(days){var best=days.length?1:0,c=1;for(var i=1;i<days.length;i++){var df=dayDiff(days[i-1],days[i]);if(df===1){c++;best=Math.max(best,c)}else if(df>1)c=1}return best}
function streakNow(days){if(!days.length)return 0;var t=isoDay(Date.now()),l=days[days.length-1];if(dayDiff(l,t)>1)return 0;var c=1;for(var i=days.length-1;i>0;i--){if(dayDiff(days[i-1],days[i])===1)c++;else break}return c}
function weekRun(days){var cnt={};days.forEach(function(d){var m=mondayOf(d+'T12:00:00');cnt[m]=(cnt[m]||0)+1});var ks=Object.keys(cnt).filter(function(k){return cnt[k]>=2}).sort(),best=ks.length?1:0,c=1;for(var i=1;i<ks.length;i++){if(dayDiff(ks[i-1],ks[i])===7){c++;best=Math.max(best,c)}else c=1}return best}
function achDerived(s){var o=Object.assign({},s);o.streak=streakMax(s.days);o.weeks=weekRun(s.days);return o}
function achEval(silent){var s=achDerived(statsGet()),got=load('vt.ach',{}),nw=[];ACH.forEach(function(a){var v=a.v(s);if(v[0]>=v[1]&&!got[a.id]){got[a.id]=Date.now();nw.push(a)}});if(nw.length)save('vt.ach',got);return nw}
function achPop(list){if(!list.length)return;var el=$('#achPop'),i=0;(function next(){if(i>=list.length){el.classList.remove('show');return}var a=list[i++];el.innerHTML='<span style="font-size:1.8rem">'+a.i+'</span> <span><small class="mut">Neues Abzeichen</small><br><b>'+a.n+'</b></span>';el.classList.add('show');beep(1320,.08);setTimeout(function(){el.classList.remove('show');setTimeout(next,450)},3200)})()}
function renderBadges(){var s=statsGet(),d=achDerived(s),got=load('vt.ach',{});
 $('#badgeTop').innerHTML=[['Gesamt',s.km.toFixed(0)+' km'],['Höhenmeter',Math.round(s.hm)+' Hm'],['Fahrten',s.rides],['Serie',streakNow(s.days)+' Tage'],['Abzeichen',Object.keys(got).length+' / '+ACH.length]].map(function(x){return '<div><small>'+x[0]+'</small><b>'+x[1]+'</b></div>'}).join('');
 $('#badgeGrid').innerHTML=ACH.map(function(a){var v=a.v(d),g=got[a.id],pc=Math.min(100,v[0]/v[1]*100);return '<button class="badge'+(g?' got':'')+'" id="bdg-'+a.id+'"><span class="bi">'+a.i+'</span><b>'+a.n+'</b><small>'+a.d+'</small><span class="bp"><i style="width:'+pc.toFixed(0)+'%"></i></span><small>'+(g?'✓ '+new Date(g).toLocaleDateString('de-CH'):(Math.floor(v[0]*10)/10)+' / '+v[1])+'</small></button>'}).join('')}

/* Trainingspläne */
function wz2(m){return [{d:300,p:[.45,.6],l:'Einfahren'},{d:(m-10)*60,p:.65,l:'Grundlage'},{d:300,p:[.6,.45],l:'Ausfahren'}]}
function wint(n,m,p,rec,lab){return [{d:600,p:[.45,.7],l:'Einfahren'}].concat(rep(n,[{d:m*60,p:p,l:lab},{d:rec*60,p:.55,l:'Erholung'}])).concat([{d:300,p:[.6,.4],l:'Ausfahren'}])}
function wopen(){return [{d:600,p:[.45,.65],l:'Einfahren'}].concat(rep(3,[{d:60,p:1.1,l:'Öffner'},{d:120,p:.5,l:'Locker'}])).concat([{d:600,p:.6,l:'Locker'},{d:300,p:[.55,.4],l:'Ausfahren'}])}
function SE(n,steps){return{k:'erg',n:n,steps:steps}}
var FT={k:'ftp',n:'FTP-Test (Rampe)'};
var PLANS=[
 {id:'ftp6',name:'FTP-Aufbau 6 Wochen',desc:'3 Einheiten pro Woche (Di, Do, Sa): Sweet Spot, Schwelle, VO2max. FTP-Test am Anfang und am Ende, Woche 4 locker.',days:[1,3,5],weeks:[
  [FT,SE('Grundlage 45 min',wz2(45)),SE('Sweet Spot 3×8',wint(3,8,.9,4,'Sweet Spot'))],
  [SE('Sweet Spot 3×10',wint(3,10,.9,4,'Sweet Spot')),SE('Grundlage 60 min',wz2(60)),SE('Tempo 2×15',wint(2,15,.8,5,'Tempo'))],
  [SE('Sweet Spot 2×15',wint(2,15,.9,5,'Sweet Spot')),SE('Grundlage 60 min',wz2(60)),SE('Schwelle 3×8',wint(3,8,1,5,'Schwelle'))],
  [SE('Grundlage 40 min',wz2(40)),SE('Öffner 35 min',wopen()),SE('Grundlage 50 min',wz2(50))],
  [SE('Schwelle 3×10',wint(3,10,1,5,'Schwelle')),SE('Grundlage 75 min',wz2(75)),SE('VO2max 5×3',wint(5,3,1.15,3,'VO2max'))],
  [SE('Sweet Spot 2×12',wint(2,12,.9,5,'Sweet Spot')),SE('Öffner 35 min',wopen()),FT]]},
 {id:'base4',name:'Grundlage 4 Wochen',desc:'3 Einheiten pro Woche (Di, Do, So): lange, ruhige Fahrten in Zone 2 und kurze Tempo-Blöcke. Baut Ausdauer auf.',days:[1,3,6],weeks:[
  [SE('Grundlage 60 min',wz2(60)),SE('Tempo 3×8',wint(3,8,.8,4,'Tempo')),SE('Lange Grundlage 90 min',wz2(90))],
  [SE('Grundlage 60 min',wz2(60)),SE('Tempo 3×10',wint(3,10,.8,4,'Tempo')),SE('Lange Grundlage 105 min',wz2(105))],
  [SE('Grundlage 70 min',wz2(70)),SE('Tempo 2×20',wint(2,20,.8,5,'Tempo')),SE('Lange Grundlage 120 min',wz2(120))],
  [SE('Grundlage 45 min',wz2(45)),SE('Öffner 35 min',wopen()),SE('Grundlage 75 min',wz2(75))]]},
 {id:'fit3',name:'Wiedereinstieg 3 Wochen',desc:'2 kurze Einheiten pro Woche (Mi, Sa): locker anfangen, dann erste Tempo-Reize.',days:[2,5],weeks:[
  [SE('Locker 30 min',wz2(30)),SE('Grundlage 40 min',wz2(40))],
  [SE('Tempo 3×5',wint(3,5,.8,3,'Tempo')),SE('Grundlage 45 min',wz2(45))],
  [SE('Sweet Spot 2×8',wint(2,8,.88,4,'Sweet Spot')),SE('Grundlage 60 min',wz2(60))]]}];
function planGet(){var p=load('vt.plan',null);if(!p)return null;var def=PLANS.filter(function(x){return x.id===p.id})[0];return def?{st:p,def:def}:null}
function planList(pl){var o=[];pl.def.weeks.forEach(function(wk,w){wk.forEach(function(s,i){var key=w+'-'+i;o.push({key:key,w:w,i:i,s:s,date:addDays(pl.st.start,w*7+pl.def.days[i]),done:pl.st.done[key]})})});return o}
function planNext(pl){var l=planList(pl);for(var i=0;i<l.length;i++)if(!l[i].done)return l[i];return null}
function sessMin(s){return s.k==='ftp'?'ca. 20':Math.round(woDur({steps:s.steps})/60)}
function dayLbl(iso){var t=isoDay(Date.now()),df=dayDiff(t,iso);if(df===0)return 'Heute';if(df===1)return 'Morgen';if(df<0)return 'Nachholen';return ['So','Mo','Di','Mi','Do','Fr','Sa'][new Date(iso+'T12:00:00').getDay()]+' '+new Date(iso+'T12:00:00').toLocaleDateString('de-CH',{day:'numeric',month:'numeric'})}
var _findWo=findWo;findWo=function(mode,id){if(typeof id==='string'&&id.indexOf('plan:')===0){var a=id.split(':'),def=PLANS.filter(function(p){return p.id===a[1]})[0],wi=(a[2]||'').split('-'),s=def&&def.weeks[+wi[0]]&&def.weeks[+wi[0]][+wi[1]];if(s&&s.steps)return{id:id,name:'W'+(+wi[0]+1)+' · '+s.n,desc:'Trainingsplan',steps:s.steps}}return _findWo(mode,id)};
function planRun(key){var pl=planGet();if(!pl)return;var it=planList(pl).filter(function(x){return x.key===key})[0];if(!it)return;save('vt.sel',SEL);
 if(it.s.k==='ftp')startRide({mode:'erg',route:SEL.route,wo:'ramp',ftp:true,plan:key});else startRide({mode:'erg',route:SEL.route,wo:'plan:'+pl.def.id+':'+key,plan:key})}
var planStopArm=0;
function renderPlan(){var el=$('#planBody'),pl=planGet();
 if(!pl){el.innerHTML='<p>Wähle einen Plan. Er beginnt in dieser Woche (ab Montag), die Einheiten liegen auf festen Wochentagen. Verpasste Einheiten kannst du nachholen. Gefahren wird auf der Route, die du im Setup gewählt hast.</p><div class="opts">'+PLANS.map(function(p){return '<button class="opt" data-plan="'+p.id+'" id="plan-'+p.id+'">'+p.name+'<small>'+p.desc+' · '+p.weeks.length+' Wochen</small></button>'}).join('')+'</div>';return}
 var l=planList(pl),today=isoDay(Date.now()),nx=planNext(pl),done=l.filter(function(x){return x.done}).length,wk=clamp(Math.floor(dayDiff(pl.st.start,today)/7)+1,1,pl.def.weeks.length),rides=load('vt.rides',[]);
 var h='<div class="phead"><b>'+pl.def.name+'</b> · Woche '+wk+' von '+pl.def.weeks.length+' · '+done+' / '+l.length+' Einheiten<div class="pbar"><i style="width:'+(done/l.length*100).toFixed(0)+'%"></i></div></div>';
 h+=nx?'<button class="big go" id="planNextBtn" data-plankey="'+nx.key+'">▶ '+dayLbl(nx.date)+': '+nx.s.n+' · '+sessMin(nx.s)+' min</button>':'<p class="ok">🎉 Plan abgeschlossen – stark!</p>';
 h+='<div class="cal"><span></span>'+['Mo','Di','Mi','Do','Fr','Sa','So'].map(function(d){return '<span class="ch">'+d+'</span>'}).join('')+'<span class="ch cw">Woche</span>';
 pl.def.weeks.forEach(function(wkS,w){var ws=addDays(pl.st.start,w*7),we=addDays(ws,6);h+='<span class="cl">W'+(w+1)+'<small>'+new Date(ws+'T12:00:00').toLocaleDateString('de-CH',{day:'numeric',month:'numeric'})+'</small></span>';
  for(var d=0;d<7;d++){var dt=addDays(ws,d),i=pl.def.days.indexOf(d);if(i>=0&&wkS[i]){var it=l.filter(function(x){return x.key===w+'-'+i})[0],cls=it.done?'done':(dt<today?'miss':(dt===today?'today':''));
    h+='<button class="c '+cls+(dt===today?' today':'')+'" data-plankey="'+it.key+'" id="pc-'+it.key+'"><small>'+new Date(dt+'T12:00:00').getDate()+'.</small>'+(it.done?'✓ ':'')+it.s.n+'<small>'+sessMin(it.s)+' min</small></button>'}
   else h+='<span class="c empty'+(dt===today?' today':'')+'"><small>'+new Date(dt+'T12:00:00').getDate()+'.</small></span>'}
  var wr=rides.filter(function(r){var x=isoDay(r.date);return x>=ws&&x<=we}),km=wr.reduce(function(a,r){return a+r.dist},0)/1000,tm=wr.reduce(function(a,r){return a+r.t},0),tss=wr.reduce(function(a,r){return a+(r.tss||0)},0),dn=l.filter(function(x){return x.w===w&&x.done}).length;
  h+='<span class="cw cs">'+dn+'/'+wkS.length+' ✓<small>'+km.toFixed(0)+' km · '+fmtT(tm).replace(/:\d\d$/,'')+' h · TSS '+tss+'</small></span>'});
 h+='</div><div class="row" style="margin-top:1rem"><button id="planStop">Plan beenden</button></div>';
 var a=document.activeElement&&document.activeElement.id;el.innerHTML=h;if(a&&$('#'+a))$('#'+a).focus()}
function homeM5(){var b=$('#homePlanNext');if(!b)return;var pl=planGet(),nx=pl&&planNext(pl);if(nx){b.style.display='';b.dataset.plankey=nx.key;b.textContent='🗓 '+dayLbl(nx.date)+': '+nx.s.n+' · '+sessMin(nx.s)+' min'}else b.style.display='none'}
var _renderHome=renderHome;renderHome=function(){_renderHome();homeM5()};
var _show=show;show=function(id){_show(id);if(id==='badges')renderBadges();if(id==='plan')renderPlan()};
/* Abschluss einer Fahrt: Route, Umgebung, Plan, Erfolge */
var _m3Finish=m3Finish;m3Finish=function(res,sm){_m3Finish(res,sm);if(!R)return;
 res.rid=R.route.id;res.real=!!R.route.gpx;res.fin=!!R.finDone;res.env=ENV.tod+'/'+ENV.wx;if(R.cfg.ftp&&R.t>=600)res.ftpTest=true;
 if(R.cfg.plan){var w=R.wo,dur=w?woDur(w.def):0,ok=R.cfg.ftp?R.t>=600:!!(w&&(w.done||w.el>=dur*.8));res.plan=R.cfg.plan;res.planOk=ok;
  if(ok){var p=load('vt.plan',null),pl=planGet();if(p&&pl){p.done[R.cfg.plan]={d:Date.now(),id:res.id||'',cmp:res.cmp};p.wk=p.wk||[];var w0=+R.cfg.plan.split('-')[0],s=statsGet();
   if(pl.def.weeks[w0].every(function(x,i){return p.done[w0+'-'+i]})&&p.wk.indexOf(w0)<0){p.wk.push(w0);s.planWeek++}
   if(planList({st:p,def:pl.def}).every(function(x){return p.done[x.key]})&&!p.complete){p.complete=1;s.planDone++}save('vt.stats',s);save('vt.plan',p)}}}
 var s2=statsGet();statsAdd(s2,res);save('vt.stats',s2);var nw=achEval(false);res.ach=nw.map(function(a){return a.id});
 if(nw.length)setTimeout(function(){var t=$('#sumTitle');if(t&&!$('#sumAch'))t.insertAdjacentHTML('afterend','<div id="sumAch" class="sumach">🏅 Neu: '+nw.map(function(a){return a.i+' '+a.n}).join(' · ')+'</div>');achPop(nw)},600);
 if(res.plan)setTimeout(function(){var t=$('#sumTitle');if(t)t.insertAdjacentHTML('afterend','<div class="mut" id="sumPlan">🗓 Trainingsplan: '+(res.planOk?'Einheit erledigt ✓':'Einheit nicht abgeschlossen (mind. 80 % nötig)')+'</div>')},500)};
achEval(true);
document.addEventListener('click',function(e){var b=e.target.closest('button');if(!b)return;var id=b.id;
 if(id==='gpxLoad'){$('#gpxIn').click();return}
 if(id==='gpxDel'){if(Date.now()-gpxDelArm<3000){var r=ROUTES[SEL.route];if(r&&r.gpx&&!r.builtin){delGpx(r.id);toast('Route gelöscht');renderSetup()}}else{gpxDelArm=Date.now();toast('Nochmals tippen zum Löschen')}return}
 if(id==='toBadges'){show('badges');return}if(id==='toPlan'){show('plan');return}
 if(b.dataset.plan){save('vt.plan',{id:b.dataset.plan,start:mondayOf(Date.now()),done:{}});toast('Plan gestartet – viel Erfolg!');renderPlan();focusFirst($('#plan'));return}
 if(b.dataset.plankey){planRun(b.dataset.plankey);return}
 if(id==='planStop'){if(Date.now()-planStopArm<3000){localStorage.removeItem('vt.plan');toast('Plan beendet');renderPlan()}else{planStopArm=Date.now();toast('Nochmals tippen zum Beenden')}return}});
var _renderDiag=renderDiag;renderDiag=function(){_renderDiag();if(!ANT_NETWORK_KEY&&!$('#antKeyRow'))$('#diagTop').insertAdjacentHTML('beforeend','<div class="row" id="antKeyRow"><span>ANT+-Netzwerkschlüssel (8 Bytes hex):</span><input id="antKeyIn" placeholder="xx xx xx xx xx xx xx xx" style="font-size:1.1rem;padding:.4rem;width:18rem"><button id="antKeySave">Speichern</button></div>')};
document.addEventListener('click',function(e){if(!e.target.closest('#antKeySave'))return;var v=($('#antKeyIn').value||'').replace(/0x/gi,'').split(/[^0-9a-f]+/i).filter(Boolean).map(function(h){return parseInt(h,16)});if(v.length===8&&v.every(function(x){return x>=0&&x<256})){save('vt.antkey',v);toast('Schlüssel gespeichert')}else toast('Bitte genau 8 Bytes eingeben')});
var M5API={importGpx:importGpx,delGpx:delGpx,PLANS:PLANS,planRun:planRun,planGet:planGet,statsGet:statsGet,achEval:achEval,ACH:ACH,SEGS:SEGS};
