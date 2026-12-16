// v0.16.5: Ruckel-Messung wie am Handy: 412x891, DPR 3.5, CPU gedrosselt, Demo-Modus
const { launch, sleep } = require('./lib-cdp');
const MODE = process.argv[2] || '2d', THR = +(process.argv[3] || 4), PAGE = process.env.PAGE || 'index.html';
(async () => {
  const b = await launch(9461 + (MODE === '3d' ? 1 : 0));
  await b.size(412, 891, 3.5, true);
  const u = 'http://localhost:8765/' + PAGE + '?wiz=0' + (MODE === '3d' ? '&v3d=1' : '&v3d=0');
  await b.nav(u); await b.ev("localStorage.clear();true"); await b.nav(u); await sleep(800);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(4000);
  await b.send('Emulation.setCPUThrottlingRate', { rate: THR });
  await sleep(1500);
  const r = await b.ev(String.raw`new Promise(function(res){
    var fr=[],rc=[],dd=[],lt=[],lastT=0,lastD=null,lastFt=0;
    try{new PerformanceObserver(function(l){l.getEntries().forEach(function(e){lt.push(Math.round(e.duration))})}).observe({type:'longtask',buffered:false})}catch(e){}
    var oR=window.render;window.render=function(){var t0=performance.now();var v=oR.apply(this,arguments);rc.push(performance.now()-t0);
      var d=R.vis165!=null?R.vis165:null;return v};
    var oV=window.visStep15;window.visStep15=function(){var sv=oV.apply(this,arguments);if(sv&&R){var ft=FTS163;if(lastD!=null&&ft>lastFt){dd.push([(R.dist-lastD),(ft-lastFt)])}lastD=R.dist;lastFt=ft}return sv};
    function f(t){if(lastT)fr.push(t-lastT);lastT=t;if(fr.length<300)requestAnimationFrame(f);else{window.render=oR;window.visStep15=oV;
      fr.sort(function(a,b){return a-b});rc.sort(function(a,b){return a-b});
      var sp=dd.map(function(p){return p[0]/(p[1]/1000)}).filter(isFinite);var m=sp.reduce(function(a,b){return a+b},0)/sp.length;var sd=Math.sqrt(sp.reduce(function(a,b){return a+(b-m)*(b-m)},0)/sp.length);
      var back=dd.filter(function(p){return p[0]<0}).length,still=dd.filter(function(p){return p[0]===0}).length;
      res({mode:S.v3d?'3d':'2d',gl:!!(window.G&&G.ok),cv:cv.width+'x'+cv.height,q2:Q2.lvl,g3:G.lvl,fpsMed:Math.round(1000/fr[150]),p50:+fr[150].toFixed(1),p90:+fr[270].toFixed(1),p99:+fr[296].toFixed(1),over25:fr.filter(function(x){return x>25}).length,over50:fr.filter(function(x){return x>50}).length,
        rMed:+rc[rc.length>>1].toFixed(1),r90:+rc[Math.floor(rc.length*.9)].toFixed(1),rMax:+rc[rc.length-1].toFixed(1),spdMean:+m.toFixed(2),spdSdPct:+(sd/m*100).toFixed(1),back:back,still:still,longtasks:lt.length,ltMax:lt.length?Math.max.apply(null,lt):0,roll:S.roll})}}
    requestAnimationFrame(f)})`);
  console.log(JSON.stringify(r));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
