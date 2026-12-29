/* ========== v0.16.145: Ultra-Postprocessing (eine ESM: postprocessing + N8AO) ==========
   Nur q3d===3 und Fantasie-Routen. Hybrid: RawShader-Welt liegt schon auf dem Screen.
   Ablauf: Screen → Composer-Input kopieren, FAN3 ohne Clear darüber, N8AO + ACES + SMAA. */
var FANPP={st:0,comp:null,n8:null,beauty:null,w:0,h:0,fx:null,_v2:null};

function fanPpWant(){
 return !!(typeof fanIsUltra==='function'&&fanIsUltra()&&typeof R!=='undefined'&&R&&R.route&&typeof isFanGfx==='function'&&isFanGfx(R.route)&&G&&G.R&&FAN3&&FAN3.drawSc&&FAN3.drawCam);
}

function fanPpResize(){
 if(!FANPP.comp||!G||!G.cv)return;
 var w=G.cv.width|0,h=G.cv.height|0;if(w<16||h<16||(w===FANPP.w&&h===FANPP.h))return;
 FANPP.w=w;FANPP.h=h;
 try{FANPP.comp.setSize(w,h);if(FANPP.n8&&FANPP.n8.setSize)FANPP.n8.setSize(w,h)}catch(e){}
}

function fanPpKick(){
 if(FANPP.st||!fanPpWant()||!window.THREE)return;FANPP.st=1;
 Promise.all([
  import('postprocessing'),
  import('n8ao')
 ]).then(function(mods){
  var PP=mods[0],N8=mods[1],TH=window.THREE;
  if(!PP||!PP.EffectComposer||!FAN3.drawSc||!FAN3.drawCam||!G.R){FANPP.st=3;return}
  var w=G.cv.width||1280,h=G.cv.height||720;
  /* UnsignedByte: copyFramebufferToTexture vom Screen ist 8-bit */
  var comp=new PP.EffectComposer(G.R,{depthBuffer:true,frameBufferType:TH.UnsignedByteType});
  FANPP.comp=comp;comp.setSize(w,h);
  var beauty=new PP.RenderPass(FAN3.drawSc,FAN3.drawCam);
  /* Kein Clear: RawShader-Welt bleibt in der kopierten Input-Buffer-Textur */
  try{beauty.clearPass.enabled=false}catch(e){}
  beauty.ignoreBackground=true;
  FANPP.beauty=beauty;comp.addPass(beauty);
  if(N8&&N8.N8AOPostPass){
   try{
    var n8=new N8.N8AOPostPass(FAN3.drawSc,FAN3.drawCam,w,h);
    n8.setQualityMode('Medium');
    n8.configuration.aoRadius=1.6;
    n8.configuration.distanceFalloff=1.0;
    n8.configuration.intensity=1.05;
    n8.configuration.gammaCorrection=false;
    FANPP.n8=n8;comp.addPass(n8);
   }catch(e){dlog('N8AO: '+(e&&e.message))}
  }
  try{
   var bloom=new PP.BloomEffect({intensity:.18,luminanceThreshold:.75,luminanceSmoothing:.55,mipmapBlur:true});
   var tone=new PP.ToneMappingEffect({mode:PP.ToneMappingMode.ACES_FILMIC});
   var smaa=new PP.SMAAEffect();
   var fx=new PP.EffectPass(FAN3.drawCam,bloom,tone,smaa);
   fx.renderToScreen=true;FANPP.fx=fx;comp.addPass(fx);
  }catch(e){dlog('Ultra-FX: '+(e&&e.message));FANPP.st=3;return}
  FANPP._v2=new TH.Vector2(0,0);
  FANPP.st=2;FANPP.w=w;FANPP.h=h;dlog('Ultra EffectComposer bereit (Hybrid-Copy)');
 }).catch(function(e){FANPP.st=3;dlog('Ultra-PP: '+(e&&e.message))});
}

/* true = Composer hat FAN3+FX gezeichnet; fan3Draw soll G.R.render überspringen */
function fanPpRenderFan3(){
 if(!fanPpWant())return false;
 if(FANPP.st===0)fanPpKick();
 if(FANPP.st!==2||!FANPP.comp||!FANPP.comp.inputBuffer)return false;
 fanPpResize();
 try{
  var prevAC=G.R.autoClear,prevTM=G.R.toneMapping,prevExp=G.R.toneMappingExposure;
  var prevRT=G.R.getRenderTarget();
  G.R.autoClear=false;
  G.R.toneMapping=window.THREE.NoToneMapping;G.R.toneMappingExposure=1;
  /* RawShader-Welt vom Default-Framebuffer in Composer-Input kopieren */
  try{
   G.R.setRenderTarget(null);
   G.R.copyFramebufferToTexture(FANPP._v2||new window.THREE.Vector2(0,0),FANPP.comp.inputBuffer.texture);
  }catch(e){dlog('Ultra-Copy: '+(e&&e.message));G.R.autoClear=prevAC;G.R.toneMapping=prevTM;G.R.toneMappingExposure=prevExp;G.R.setRenderTarget(prevRT);return false}
  FANPP.comp.render();
  G.R.setRenderTarget(prevRT);
  G.R.autoClear=prevAC;G.R.toneMapping=prevTM;G.R.toneMappingExposure=prevExp;
  return true;
 }catch(e){
  FANPP._err=(FANPP._err||0)+1;
  if(FANPP._err===1)dlog('fanPpRender '+e);
  if(FANPP._err>=4)FANPP.st=3;
  return false;
 }
}
