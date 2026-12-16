// Abweichung zwischen weitergerechneter Anzeige und Physikschritt + Physik-Takt
const { launch, sleep } = require('./lib-cdp');
(async () => {
  const V3 = process.env.V3D === '1';
  const b = await launch(9439); await b.size(412, 891, 3, true);
  const url = 'http://localhost:8765/index.html?wiz=0' + (V3 ? '&v3d=1' : '');
  await b.nav(url); await b.ev("localStorage.clear();true"); await b.nav(url);
  await b.ev("document.getElementById('demoBtn').click();true"); await sleep(6000);
  const res = await b.ev(`new Promise(res=>{const out=[];let n=0;let prevPhys=R.dist,prevShown=null,prevT=SIM15.t;const ticks=[];
   function f(ts){const now=performance.now();const phys=R.dist;const sv=visStep15();const shown=R.dist;const el=SIM15.t?(now-SIM15.t):0;visBack15(sv);
    const tick=SIM15.t!==prevT; if(tick){ticks.push(SIM15.t-prevT);prevT=SIM15.t}
    out.push([ts,now,phys,shown,el,tick?1:0,prevShown]);prevShown=shown;
    if(++n<500)requestAnimationFrame(f);else res(JSON.stringify({out,ticks}));}
   requestAnimationFrame(f);})`);
  const o = JSON.parse(res);
  const t=o.ticks.slice(2); const s=[...t].sort((a,b)=>a-b);
  console.log('Physik-Takt ms: n',t.length,'med',s[Math.floor(s.length/2)].toFixed(1),'p95',s[Math.floor(s.length*.95)].toFixed(1),'max',s[s.length-1].toFixed(1),'min',s[0].toFixed(1), '>150:', t.filter(x=>x>150).length, '>110:', t.filter(x=>x>110).length);
  // Sprung beim Physikschritt: angezeigte Position vor dem Schritt (weitergerechnet) vs. neue Physik
  const jumps=[];
  for(let i=1;i<o.out.length;i++){ if(o.out[i][5]){ const prevShown=o.out[i-1][3]; const newPhys=o.out[i][2]; jumps.push(newPhys-prevShown);} }
  console.log('Korrektur beim Physikschritt (neue Physik - letzte Anzeige) m:', jumps.map(j=>j.toFixed(3)).join(' '));
  const els=o.out.map(r=>r[4]); console.log('Extrapolation ms max', Math.max(...els).toFixed(1));
  b.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(2); });
