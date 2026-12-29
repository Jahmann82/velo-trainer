// v0.10/0.11-Test: 3D-Grafik über alle Routen/Wetter, Instancing, Fallbacks (ohne Instancing, ohne Himmel-Shader), Fahrer-Animation
const { launch, sleep, START } = require('./lib-cdp');
const fail = [], res = {};
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 200) : '')); if (!c) fail.push(n); };
const U = 'http://localhost:8765/index.html?sim=1&auto=1';
(async () => {
  const b = await launch(9371); await b.size(1280, 720);
  await b.nav(U + '&_=' + Date.now()); await b.ev('localStorage.clear();true'); await b.nav(U + '&_=' + Date.now()); await sleep(1500);
  await b.ev('VT.S.v3d=1;VT.S.q3d=2;true');
  await b.ev("new Promise(r=>{const t0=performance.now();(function w(){if((VT.G&&VT.G.ok)||performance.now()-t0>8000)r(true);else{try{VT.glInit()}catch(e){}requestAnimationFrame(w)}})()})");
  const routes = await b.ev('Object.keys(VT.ROUTES)');
  ok('Routen vorhanden', routes.length >= 6, routes);
  const wx = ['klar', 'wolkig', 'regen', 'nebel'], tod = ['tag', 'morgen', 'abend', 'nacht'];
  let n = 0;
  for (const rt of routes) {
    const w = wx[n % 4], t = tod[(n >> 1) % 4]; n++;
    await b.ev(START(rt, t, w, 1500)); await sleep(1800);
    const st = await b.ev("({ok:VT.G.ok,fail:VT.G.fail,i11:!!VT.G.i11,sky:VT.G.skyP!==null,cnt:VT.G.i11?Object.values(VT.G.i11.mesh).reduce((a,m)=>a+m.cnt,0):0,glerr:VT.G.gl?VT.G.gl.getError():-1})");
    ok('3D ' + rt + ' ' + t + '/' + w, st.ok && !st.fail && st.glerr === 0, st);
    await b.ev('VT.endRide(false);true'); await sleep(150);
  }
  // Pixel-Check: Bild ist nicht leer/einfarbig (Himmel + Boden + Strasse)
  await b.ev(START('alp', 'tag', 'klar', 5200)); await sleep(1500);
  const px = await b.ev("(()=>{const g=VT.G.gl,c=VT.G.cv,w=c.width,h=c.height,out=[];VT.render();const buf=new Uint8Array(4);for(const [fx,fy] of [[.5,.05],[.5,.35],[.15,.7],[.5,.8]]){g.readPixels(Math.floor(w*fx),Math.floor(h*(1-fy)),1,1,g.RGBA,g.UNSIGNED_BYTE,buf);out.push([buf[0],buf[1],buf[2]])}return out})()");
  ok('Pixel Himmel/Gelände/Strasse unterschiedlich', JSON.stringify(px[0]) !== JSON.stringify(px[2]) && JSON.stringify(px[2]) !== JSON.stringify(px[3]), px);
  // Instanzen nur in Reichweite (LOD): deutlich weniger als Gesamtzahl
  res.lod = await b.ev("(()=>{const o=VT.G.i11;const tot=o.bk.reduce((a,c)=>a+c.pine.length+c.bush.length+c.grass.length+c.rock.length,0)/8;const vis=['pine','bush','grass','rock'].reduce((a,k)=>a+o.mesh[k].cnt,0);if(!tot&&typeof HIREAL!=='undefined')return {tot:HIREAL.lodTot,vis:HIREAL.lodVis};return {tot,vis}})()");
  ok('LOD: sichtbare < Gesamt', res.lod.vis > 0 && res.lod.vis < res.lod.tot, res.lod);
  // Niedrig: keine Büsche/Gras
  await b.ev('VT.S.q3d=1;true'); await sleep(800);
  res.low = await b.ev('({spr:VT.G.spr,err:VT.G.gl.getError(),fail:VT.G.fail})'); ok('Qualität niedrig ohne Fehler', !res.low.fail && res.low.err === 0, res.low);
  await b.ev('VT.S.q3d=2;true');
  // Fahrer-Animation: Pedalwinkel ändert die Beinstellung
  const a1 = await b.ev("(()=>{R.ph=0;VT.render();const g=VT.G.gl,c=VT.G.cv,s=[];const buf=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,buf);let h=0;for(let i=0;i<buf.length;i+=97)h=(h*31+buf[i])|0;return h})()");
  const a2 = await b.ev("(()=>{R.ph=Math.PI/2;VT.render();const g=VT.G.gl,c=VT.G.cv;const buf=new Uint8Array(c.width*c.height*4);g.readPixels(0,0,c.width,c.height,g.RGBA,g.UNSIGNED_BYTE,buf);let h=0;for(let i=0;i<buf.length;i+=97)h=(h*31+buf[i])|0;return h})()");
  ok('Tritt-Animation verändert das Bild', a1 !== a2, [a1, a2]);
  await b.ev('VT.endRide(false);true');
  // ohne WebGL2 -> Fail-Meldung (keine 2D-Landschaft, Fahrt läuft)
  await b.nav(U); await b.ev('VT.S.v3d=1;VT.S.q3d=2;true');
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: "(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(n,o){if(n==='webgl2')return null;return g.call(this,n,o)}})()" });
  await b.nav(U); await b.ev('VT.S.v3d=1;VT.S.q3d=2;true');
  await b.ev(START('alp', 'tag', 'klar', 5200)); await sleep(1500);
  res.noInst = await b.ev("({ok:VT.G.ok,ride:!!R,gl:!!document.getElementById('gl'),cv:getComputedStyle(document.getElementById('cv')).display,failMsg:typeof GLFAIL_MSG!=='undefined'&&GLFAIL_MSG})");
  ok('ohne WebGL2: Fail-Meldung, Fahrt läuft weiter', res.noInst.ok === false && res.noInst.ride && !res.noInst.gl && res.noInst.cv !== 'none', res.noInst);
  await b.ev('VT.endRide(false);true');
  ok('keine JS-Fehler', b.errors.length === 0, b.errors);
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  b.close(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
