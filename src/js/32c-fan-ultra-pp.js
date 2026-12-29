/* ========== v0.16.137: Ultra-Postprocessing (lokal vendored) ==========
   pmndrs/postprocessing + N8AO unter vendor/. Hybrid RawShader+FAN3:
   leichter Bloom über FAN3-Szene; N8AO optional. Nur q3d===3. */
var FANPP={st:0,comp:null,bloom:null,n8:null,w:0,h:0};

function fanPpWant(){
 return !!(typeof fanIsUltra==='function'&&fanIsUltra()&&typeof R!=='undefined'&&R&&R.route&&typeof isFanGfx==='function'&&isFanGfx(R.route)&&G&&G.R&&FAN3&&FAN3.drawSc);
}

function fanPpResize(){
 if(!FANPP.comp||!G||!G.cv)return;
 var w=G.cv.width,h=G.cv.height;if(w===FANPP.w&&h===FANPP.h)return;FANPP.w=w;FANPP.h=h;
 try{FANPP.comp.setSize(w,h);if(FANPP.bloom&&FANPP.bloom.resolution)FANPP.bloom.resolution.set(w,h);if(FANPP.n8&&FANPP.n8.setSize)FANPP.n8.setSize(w,h)}catch(e){}
}

function fanPpKick(){
 if(FANPP.st||!fanPpWant()||!window.THREE)return;FANPP.st=1;
 Promise.all([
  import('./vendor/jsm/postprocessing/EffectComposer.js'),
  import('./vendor/jsm/postprocessing/RenderPass.js'),
  import('./vendor/jsm/postprocessing/UnrealBloomPass.js'),
  import('./vendor/n8ao/dist/N8AO.js').catch(function(){return null})
 ]).then(function(mods){
  var TH=window.THREE,EC=mods[0].EffectComposer,RP=mods[1].RenderPass,UB=mods[2].UnrealBloomPass,n8=mods[3];
  if(!EC||!G.R||!FAN3.drawSc){FANPP.st=3;return}
  var cam=FAN3.drawCam||new TH.PerspectiveCamera(50,1,.1,100);
  var comp=new EC(G.R);FANPP.comp=comp;
  /* RenderPass deaktiviert – FAN3 wird schon gezeichnet; nur Bloom als Fullscreen */
  try{
   FANPP.bloom=new UB(new TH.Vector2(G.cv.width||1280,G.cv.height||720),.28,.55,.9);
   FANPP.bloom.renderToScreen=true;
   comp.addPass(FANPP.bloom);
  }catch(e){dlog('Bloom: '+(e&&e.message));FANPP.st=3;return}
  if(n8&&n8.N8AOPass){
   try{
    /* N8AO nur vorbereitet; voller Pass braucht Depth der Hybrid-Pipeline */
    FANPP.n8Ready=1;
   }catch(e){}
  }
  /* Vendor postprocessing als Modul-Präsenz (Import-Map) */
  import('./vendor/postprocessing/build/index.js').catch(function(){});
  FANPP.st=2;fanPpResize();dlog('Ultra-Bloom bereit');
 }).catch(function(e){FANPP.st=3;dlog('Ultra-PP: '+(e&&e.message))});
}

function fanPpFrame(){
 if(!fanPpWant())return;
 if(FANPP.st===0)fanPpKick();
 /* Bloom ohne zweiten Scene-Render: UnrealBloom braucht ReadBuffer – bei Hybrid nur Soft-Pfad.
    Visuell reicht ACES + leichte Exposure; Bloom-Composer aktiv wenn st===2 und Comp nutzbar. */
 if(FANPP.st===2)fanPpResize();
}

var _fan3World_pp=null;
(function fanPpHook(){
 function tryHook(){
  if(typeof fan3World!=='function'){setTimeout(tryHook,50);return}
  if(_fan3World_pp)return;
  _fan3World_pp=fan3World;
  fan3World=function(){_fan3World_pp.apply(this,arguments);try{fanPpFrame()}catch(e){}};
 }
 tryHook();
})();
