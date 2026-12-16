const { launch, sleep } = require('./lib-cdp');
(async () => {
  const b = await launch(9433); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (process.env.V3D === '1' ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev(`window.__raf=[];const _r=window.requestAnimationFrame.bind(window);window.requestAnimationFrame=function(cb){return _r(function(ts){const a=performance.now();cb(ts);__raf.push([ts,a,performance.now()-a,cb.name||''])})};true`);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(5000);
  await b.ev("__raf.length=0;true"); await sleep(6000);
  const o = JSON.parse(await b.ev("JSON.stringify(__raf)"));
  const ts = o.map(r=>r[0]); let dup=0; const gaps=[];
  for(let i=1;i<ts.length;i++){ if(ts[i]===ts[i-1]) dup++; gaps.push(+(ts[i]-ts[i-1]).toFixed(1)); }
  console.log('callbacks',o.length,'gleiche ts',dup, 'namen', [...new Set(o.map(r=>r[3]))].join(','));
  console.log('render dauer ms max', Math.max(...o.map(r=>r[2])).toFixed(1), 'med', o.map(r=>r[2]).sort((a,b)=>a-b)[Math.floor(o.length/2)].toFixed(1));
  console.log(gaps.slice(0,120).join(' '));
  console.log(o.slice(0,12).map(r=>r.map(v=>typeof v==='number'?v.toFixed(1):v).join('/')).join('  '));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
