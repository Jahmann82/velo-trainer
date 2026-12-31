// v0.17.13: Gelände im Strassenkorridor bleibt auf Fahrbahnhöhe – alle eingebauten Routen.
// Geo-Strecken: Nahmesh + Fern-LOD alle 5 m, Abstand bis Fahrbahnbreite + 1 m.
// Fantasie-Strecken: terrHgt1651 im gleichen Korridor ≤ 0,05 m.
// Keine gelockerte Grenze.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8935;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 900))); };

(async () => {
  const idx = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
  const m = idx.match(/var VERSION='v([0-9.]+)'/);
  ok(!!(m && verGte(m[1], '0.17.5')), 'Version ≥0.17.5', m && m[1]);

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9635, { w: 640, h: 360 });
  await b.nav(U, 1200);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1500);
  for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof ROUTES!=='undefined'&&typeof terrHgt1651==='function'")); i++) await sleep(250);

  const geoRoutes = ['ch_gotthard', 'ch_brienzersee', 'ch_ruetschberg'];
  const fanRoutes = ['coast', 'alp', 'wald', 'see', 'canyon'];

  for (const id of geoRoutes) {
    await b.ev(`S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'${id}'});R.cd=0;R.dist=0;R.s=0;R.prevS=0;R.v=0;rideStep=function(){};true`);
    let st = null;
    for (let i = 0; i < 80; i++) {
      await sleep(300);
      st = await b.ev("({act:!!(R&&R.route&&geoActive(R.route)),st:R&&R.route&&GEO.D[R.route.id]?GEO.D[R.route.id].st:0,err:R&&R.route&&GEO.D[R.route.id]&&GEO.D[R.route.id].err})");
      if (st && st.act) break;
      if (st && st.st === 3) break;
    }
    ok(st && st.act, id + ': Geodaten bereit', st);
    if (!(st && st.act)) continue;
    const res = await b.ev(`(function(){
      var r=R.route,D=r._geo,n=r.n,bad=0,farBad=0,worst=null,farWorst=null,checked=0,seam=0,seamBad=0;
      var fin=Math.min(n-1, Math.round((r.fin||r.len)/SEG));
      for(var i=0;i<=fin;i++){
        var half=r.roadHalf?r.roadHalf[i]:3.15, lim=half*2+1, road=r.el[i];
        var C=rpos(r,i), R0=rright(r,i);
        for(var off=-lim; off<=lim+1e-6; off+=1){
          var x=C[0]+R0[0]*off, z=C[2]+R0[2]*off;
          var y=geoNearY(D,x,z), yf=geoFarY(D,x,z);
          checked++;
          if(y>road+0.05){bad++; if(!worst||y-road>worst.dh)worst={km:+(i*SEG/1000).toFixed(2),off:+off.toFixed(2),dh:+(y-road).toFixed(3),y:+y.toFixed(2),road:+road.toFixed(2)}}
          if(yf>road+0.05){farBad++; if(!farWorst||yf-road>farWorst.dh)farWorst={km:+(i*SEG/1000).toFixed(2),off:+off.toFixed(2),dh:+(yf-road).toFixed(3)}}
        }
        if(i%40===0){
          var B=geoBSize(), x0=Math.round(C[0]/B)*B;
          var ya=geoNearY(D,x0-0.05,C[2]), yb=geoNearY(D,x0+0.05,C[2]);
          seam++; if(Math.abs(ya-yb)>0.35)seamBad++;
        }
      }
      return {checked:checked,bad:bad,farBad:farBad,worst:worst,farWorst:farWorst,seam:seam,seamBad:seamBad,n:fin};
    })()`);
    console.log(id, JSON.stringify(res));
    ok(res && res.bad === 0, id + ': Nahmesh im Korridor höchstens Fahrbahnhöhe + 0,05 m', res && res.worst);
    ok(res && res.farBad === 0, id + ': Fern-LOD im Korridor höchstens Fahrbahnhöhe + 0,05 m', res && res.farWorst);
    ok(res && res.seamBad === 0, id + ': Blockkanten ohne Höhensprung', res);
  }

  for (const id of fanRoutes) {
    await b.ev(`S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=0;VT.setTS(1);VT.startRide({mode:'free',route:'${id}'});R.cd=0;R.dist=0;R.s=0;R.prevS=0;R.v=0;rideStep=function(){};true`);
    await sleep(400);
    const res = await b.ev(`(function(){
      var r=ROUTES['${id}']||R.route; if(!r)return {bad:-1};
      var n=r.n,bad=0,worst=null,checked=0;
      var fin=Math.min(n-1, Math.round((r.fin||r.len||r.real||10000)/SEG));
      for(var i=0;i<=fin;i+=1){
        var lim=7.3;
        for(var off=-lim; off<=lim+1e-6; off+=1){
          var h=terrHgt1651(r,off,i);
          checked++;
          if(h>0.05){bad++; if(!worst||h>worst.h)worst={i:i,km:+(i*SEG/1000).toFixed(2),off:+off.toFixed(2),h:+h.toFixed(3)}}
        }
      }
      return {checked:checked,bad:bad,worst:worst,n:fin};
    })()`);
    console.log(id, JSON.stringify(res));
    ok(res && res.bad === 0, id + ': Fantasie-Gelände im Korridor ≤ 0,05 m', res && res.worst);
  }

  ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log(fails ? ('FAIL ' + fails + '/' + n) : ('OK ' + n + '/' + n));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
