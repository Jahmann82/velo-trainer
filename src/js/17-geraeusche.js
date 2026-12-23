/* ========== v0.16.2: Geräusche + Hintergrundmusik (alles per Web Audio erzeugt, keine Dateien, keine fremden Server) ========== */
var AU=load('vt.audio',null)||{};
AU={fx:AU.fx==null?1:AU.fx?1:0,fxv:AU.fxv==null?6:clamp(+AU.fxv||0,0,10),mu:AU.mu==null?1:AU.mu?1:0,muv:AU.muv==null?5:clamp(+AU.muv||0,0,10),mute:AU.mute?1:0};
function auSave(){save('vt.audio',AU)}
(function(){var i=-1;for(var k=0;k<SETS.length;k++)if(SETS[k].k==='voice')i=k;
 var add=[{k:'aufx',l:'🔊 Fahrgeräusche',opts:['aus','ein']},{k:'aufxv',l:'Lautstärke Geräusche',u:'',min:0,max:10,st:1},{k:'aumu',l:'🎵 Hintergrundmusik',opts:['aus','ein']},{k:'aumuv',l:'Lautstärke Musik',u:'',min:0,max:10,st:1}];
 if(i<0)SETS.push.apply(SETS,add);else SETS.splice.apply(SETS,[i+1,0].concat(add))})();
var _renderSettings162=renderSettings;renderSettings=function(){S.aufx=AU.fx;S.aufxv=AU.fxv;S.aumu=AU.mu;S.aumuv=AU.muv;_renderSettings162()};
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('button[data-k]');if(!b)return;var k=b.dataset.k;
 var d=+b.dataset.d;if(k==='aufx')AU.fx=AU.fx?0:1;else if(k==='aufxv')AU.fxv=clamp(AU.fxv+d,0,10);else if(k==='aumu')AU.mu=AU.mu?0:1;else if(k==='aumuv')AU.muv=clamp(AU.muv+d,0,10);else return;auSave();SND.apply(true)});
var SND={ac:null,built:false,on:false,timer:null,next:0,bar:0,crank:0,nextBird:0,tick:0,musLvl:0,state:'aus',hidden:false};
function sndNoise(ac,brown){var n=ac.sampleRate*3,buf=ac.createBuffer(1,n,ac.sampleRate),d=buf.getChannelData(0),last=0;
 for(var i=0;i<n;i++){var w=Math.random()*2-1;if(brown){last=(last+.02*w)/1.02;d[i]=last*3.5}else d[i]=w}
 var s=ac.createBufferSource();s.buffer=buf;s.loop=true;s.start();return s}
function sndBuild(){var ac=SND.ac;if(!ac||SND.built)return;SND.built=true;
 var comp=ac.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.connect(ac.destination);
 SND.master=ac.createGain();SND.master.gain.value=0;SND.master.connect(comp);
 SND.fx=ac.createGain();SND.fx.gain.value=0;SND.fx.connect(SND.master);
 SND.mu=ac.createGain();SND.mu.gain.value=0;SND.mu.connect(SND.master);
 /* Fahrtwind: braunes Rauschen, Tiefpass, langsam atmend */
 var w=sndNoise(ac,true);SND.windF=ac.createBiquadFilter();SND.windF.type='lowpass';SND.windF.frequency.value=500;SND.windF.Q.value=.6;
 SND.windG=ac.createGain();SND.windG.gain.value=0;w.connect(SND.windF);SND.windF.connect(SND.windG);SND.windG.connect(SND.fx);
 var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=.17;lg.gain.value=.18;lfo.connect(lg);lg.connect(SND.windG.gain);SND.windLfo=lg;lfo.start();
 /* Reifen: rosa/braunes Rauschen, Bandpass */
 var r=sndNoise(ac,true);SND.rollF=ac.createBiquadFilter();SND.rollF.type='bandpass';SND.rollF.frequency.value=900;SND.rollF.Q.value=.5;
 SND.rollG=ac.createGain();SND.rollG.gain.value=0;r.connect(SND.rollF);SND.rollF.connect(SND.rollG);SND.rollG.connect(SND.fx);
 /* Kette: leises, gefiltertes Rauschen */
 SND.chainN=sndNoise(ac,false);SND.chainF=ac.createBiquadFilter();SND.chainF.type='bandpass';SND.chainF.frequency.value=3200;SND.chainF.Q.value=1.2;
 SND.chainG=ac.createGain();SND.chainG.gain.value=0;SND.chainN.connect(SND.chainF);SND.chainF.connect(SND.chainG);SND.chainG.connect(SND.fx);
 /* Wasser (Meer/See): tiefes Rauschen mit Wellenbewegung */
 var wa=sndNoise(ac,true);SND.watF=ac.createBiquadFilter();SND.watF.type='lowpass';SND.watF.frequency.value=700;
 SND.watSw=ac.createGain();SND.watSw.gain.value=1;SND.watG=ac.createGain();SND.watG.gain.value=0;wa.connect(SND.watF);SND.watF.connect(SND.watSw);SND.watSw.connect(SND.watG);SND.watG.connect(SND.fx);
 var wl=ac.createOscillator(),wg=ac.createGain();wl.frequency.value=.11;wg.gain.value=.45;wl.connect(wg);wg.connect(SND.watSw.gain);wl.start();
 /* Umgebung: Vögel */
 SND.amb=ac.createGain();SND.amb.gain.value=0;SND.amb.connect(SND.fx);
 /* Musik: warmer Bus mit Tiefpass, leichtes Echo */
 SND.musLP=ac.createBiquadFilter();SND.musLP.type='lowpass';SND.musLP.frequency.value=2400;SND.musLP.Q.value=.4;SND.musLP.connect(SND.mu);
 SND.musIn=ac.createGain();SND.musIn.connect(SND.musLP);
 var dl=ac.createDelay(1.5),fb=ac.createGain(),wet=ac.createDelay(1.5),wg2=ac.createGain();dl.delayTime.value=.375;wet.delayTime.value=.5;fb.gain.value=.32;wg2.gain.value=.22;
 SND.musIn.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(wet);wet.connect(wg2);wg2.connect(SND.musLP);
 /* Hall-Ersatz: zweiter, kürzerer Weg über Tiefpass */
 var d2=ac.createDelay(.5),f2=ac.createBiquadFilter(),g2=ac.createGain();d2.delayTime.value=.19;f2.type='lowpass';f2.frequency.value=1800;g2.gain.value=.18;SND.musIn.connect(d2);d2.connect(f2);f2.connect(g2);g2.connect(SND.musLP);
}
function sndEnv(g,t,a,d,peak){g.setValueAtTime(.0001,t);g.exponentialRampToValueAtTime(Math.max(peak,.0002),t+a);g.exponentialRampToValueAtTime(.0001,t+a+d)}
function sndPad(freq,t,dur,vel){var ac=SND.ac;[-7,6].forEach(function(dt){var o=ac.createOscillator(),f=ac.createBiquadFilter(),g=ac.createGain();
  o.type='sawtooth';o.frequency.value=freq;o.detune.value=dt;f.type='lowpass';f.frequency.setValueAtTime(500,t);f.frequency.linearRampToValueAtTime(1100,t+dur*.5);f.frequency.linearRampToValueAtTime(600,t+dur);
  g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(vel,t+1.4);g.gain.setValueAtTime(vel,t+dur-1.6);g.gain.exponentialRampToValueAtTime(.0001,t+dur+.4);
  o.connect(f);f.connect(g);g.connect(SND.musIn);o.start(t);o.stop(t+dur+.5)})}
function sndBass(freq,t,dur){var ac=SND.ac,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.value=freq;
 g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.16,t+.3);g.gain.setValueAtTime(.16,t+dur-.8);g.gain.exponentialRampToValueAtTime(.0001,t+dur);
 o.connect(g);g.connect(SND.musIn);o.start(t);o.stop(t+dur+.1)}
function sndPluck(freq,t,vel){var ac=SND.ac,o=ac.createOscillator(),o2=ac.createOscillator(),g=ac.createGain(),g2=ac.createGain();
 o.type='triangle';o.frequency.value=freq;o2.type='sine';o2.frequency.value=freq*2;g2.gain.value=.18;
 sndEnv(g.gain,t,.012,1.6,vel);o.connect(g);o2.connect(g2);g2.connect(g);g.connect(SND.musIn);o.start(t);o2.start(t);o.stop(t+1.8);o2.stop(t+1.8)}
/* Akkorde: Cmaj7, Am7, Fmaj7, G6 (MIDI-Noten), ruhig und freundlich */
var SNDCH=[{b:36,p:[60,64,67,71],s:[72,76,79,83]},{b:33,p:[57,60,64,67],s:[69,72,76,79]},{b:29,p:[57,60,65,69],s:[69,72,77,81]},{b:31,p:[55,59,62,64],s:[71,74,79,83]}];
function mtof(m){return 440*Math.pow(2,(m-69)/12)}
function sndBar(t){var beat=60/76,dur=beat*4,ch=SNDCH[SND.bar%4],k;
 for(k=0;k<ch.p.length;k++)sndPad(mtof(ch.p[k]),t,dur,.035);
 sndBass(mtof(ch.b),t,dur);
 var pat=[0,2,1,3,2,1],n=6;for(k=0;k<n;k++){if((SND.bar*7+k*3)%5===0)continue;var m=ch.s[pat[(k+SND.bar)%pat.length]];sndPluck(mtof(m),t+k*beat*4/n+(k%2?.02:0),.07)}
 SND.bar++}
function sndTick(t,v){var ac=SND.ac,g=ac.createGain(),f=ac.createBiquadFilter(),o=ac.createOscillator();f.type='bandpass';f.frequency.value=2400;f.Q.value=2;
 o.type='triangle';o.frequency.setValueAtTime(1500,t);o.frequency.exponentialRampToValueAtTime(700,t+.03);
 sndEnv(g.gain,t,.002,.035,.05+v*.04);o.connect(f);f.connect(g);g.connect(SND.fx);o.start(t);o.stop(t+.06)}
function sndBird(t){var ac=SND.ac,n=2+Math.floor(Math.random()*3),base=2600+Math.random()*1400;
 for(var i=0;i<n;i++){var tt=t+i*.13,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(base,tt);o.frequency.exponentialRampToValueAtTime(base*1.35,tt+.05);o.frequency.exponentialRampToValueAtTime(base*.95,tt+.1);
  sndEnv(g.gain,tt,.015,.09,.035);o.connect(g);g.connect(SND.amb);o.start(tt);o.stop(tt+.13)}}
function sndAmbKind(){var rt=R&&R.route;if(!rt)return 'birds';var bg=rt.theme&&rt.theme.bg,id=rt.id||'';
 if(bg==='sea'||id==='coast')return 'sea';if(bg==='lake'||id==='see')return 'lake';return 'birds'}
function sndTarget(){return !!(R&&!R.ended&&!R.paused&&!R.autoPaused&&!SND.hidden&&!document.hidden)}
SND.apply=function(smooth){var b=$('#sndBtn');if(b){b.textContent=AU.mute?'🔇':'🔊';b.classList.toggle('off',!!AU.mute)}
 if(!SND.built)return;var ac=SND.ac,t=ac.currentTime,on=sndTarget(),tau=smooth?.08:.4;
 var m=on&&!AU.mute?1:0;SND.master.gain.setTargetAtTime(m,t,on?.5:.35);
 SND.fx.gain.setTargetAtTime(AU.fx?AU.fxv/10:0,t,tau);SND.mu.gain.setTargetAtTime(AU.mu?.9*AU.muv/10:0,t,tau);
 SND.state=!R?'aus':SND.hidden||document.hidden?'hintergrund':R.paused?'pause':AU.mute?'stumm':'an'};
function sndFrame(){if(SND.ac&&SND.ac.state==='suspended'&&sndTarget())SND.ac.resume().catch(function(){});if(!SND.built||!R)return;var ac=SND.ac,t=ac.currentTime,v=R.paused?0:R.v||0,kmh=v*3.6,cad=R.paused?0:(cur('cad').v||0);
 var sp=clamp(kmh/45,0,1.3);
 SND.windG.gain.setTargetAtTime(.55*Math.pow(sp,1.6),t,.3);SND.windF.frequency.setTargetAtTime(350+900*sp,t,.3);SND.windLfo.gain.setTargetAtTime(.1*sp,t,.3);
 SND.rollG.gain.setTargetAtTime(.16*sp,t,.3);SND.rollF.frequency.setTargetAtTime(600+700*sp,t,.3);
 var c=clamp(cad/90,0,1.3);SND.chainG.gain.setTargetAtTime(cad>15?.035*c:0,t,.2);
 var kind=sndAmbKind();SND.watG.gain.setTargetAtTime(kind==='sea'?.22:kind==='lake'?.12:0,t,1);
 SND.amb.gain.setTargetAtTime(kind==='sea'?.5:1,t,1);
 /* Kadenz-Ticken: leise Klicks im Tritttakt */
 if(cad>15&&!R.paused&&sndTarget()){var per=60/cad;if(!SND.crank||SND.crank<t-.3)SND.crank=t+.05;var guard=0;while(SND.crank<t+.2&&guard++<4){sndTick(SND.crank,c);SND.crank+=per}}else SND.crank=0;
 if(sndTarget()){if(!SND.nextBird||SND.nextBird<t)SND.nextBird=t+2;if(SND.nextBird<t+.3){sndBird(SND.nextBird);SND.nextBird+=3+Math.random()*7}}
 /* Musik-Planer */
 if(AU.mu){if(SND.next<t-.5)SND.next=t+.1;var g2=0;while(SND.next<t+.4&&g2++<3){sndBar(SND.next);SND.next+=60/76*4}}}
function sndStart(){try{var ac=acGet();if(!ac)return;SND.ac=ac;sndBuild();if(ac.state==='suspended')ac.resume().catch(function(){});
  if(!SND.timer)SND.timer=setInterval(sndFrame,100);SND.next=0;SND.nextBird=0;SND.apply()}catch(e){console.warn('Ton',e&&e.message)}}
var _startRide162=startRide;startRide=function(cfg){_startRide162(cfg);if(R)sndStart()};
var _pause162=pause;pause=function(on){var was=R&&R.paused;_pause162(on);if(R&&!!R.paused!==!!was)SND.apply()};
var _endRide162=endRide;endRide=function(keep){_endRide162(keep);if(!R){SND.apply();SND.crank=0}};
document.addEventListener('visibilitychange',function(){SND.hidden=document.hidden;if(!document.hidden&&R&&SND.ac&&SND.ac.state==='suspended')SND.ac.resume().catch(function(){});SND.apply()});
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('#sndBtn');if(!b)return;e.preventDefault();AU.mute=AU.mute?0:1;auSave();if(SND.ac&&SND.ac.state==='suspended'&&R)SND.ac.resume().catch(function(){});SND.apply(true)});


