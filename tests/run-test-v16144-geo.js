// v0.16.144: Echtes Gelände (swissALTI3D) und Luftbilder (SWISSIMAGE) für Gotthard und Brienzersee.
// Landschaft steht mindestens 2 km voraus bereit; nach dem Vorspulen erscheint nichts Neues innerhalb von 300 m.
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = path.resolve(__dirname, '..');
const PORT = 8877;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 600))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html'), geo = rd('src/js/34-gfx-geo.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
  ok(!!(mIdx && mSw && mHome && mIdx[1] === mSw[1] && mIdx[1] === mHome[1] && verGte(mIdx[1], '0.17.0')), 'Version ≥0.17.0 synchron', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(srcIdx.indexOf('js/33-gfx-gpx-see.js') < srcIdx.indexOf('js/34-gfx-geo.js'), 'Geodaten-Schicht nach 33');
  ok(/id="credits"[\s\S]*© swisstopo/.test(srcIdx), 'Quellenangabe © swisstopo im Credits-Bereich');
  ok(fs.existsSync(path.join(REPO, 'tools/gen-geo.py')) && /tools\/gen-geo\.py/.test(rd('docs/GEODATEN.md')), 'Build-Skript vorhanden und dokumentiert');
  ok(/assets\/geo/.test(rd('deploy.sh')), 'deploy.sh liefert assets/geo aus');
  ok(!geo.includes('ß') && !/Ronny|Jahmann/.test(geo), 'Schweizer Rechtschreibung, kein Personenname');
  ok(/GEO_AHEAD\s*=\s*3000/.test(geo), 'Vorauspuffer 3 km');

  let total = 0, missing = [];
  for (const key of ['gotthard', 'brienzersee', 'ruetschberg']) {
    const J = JSON.parse(rd('assets/geo/' + key + '/index.json'));
    ok(J.route === 'ch_' + key && J.levels.length === 3 && J.levels[1].reach >= 2000 && J.levels[0].size / J.levels[0].n < J.levels[2].size / J.levels[2].n, key + ': Kachelstufen, ferner gröber', J.levels.map(l => l.reach));
    J.levels.forEach((L, l) => L.tiles.forEach(([i, j]) => ['png', 'jpg'].forEach(e => {
      const f = path.join(REPO, 'assets/geo', key, 'L' + l + '_' + i + '_' + j + '.' + e);
      if (fs.existsSync(f)) total += fs.statSync(f).size; else missing.push(f); })));
  }
  const rbSz = (() => { let s = 0; const d = path.join(REPO, 'assets/geo/ruetschberg'); if (!fs.existsSync(d)) return 0; for (const f of fs.readdirSync(d)) s += fs.statSync(path.join(d, f)).size; return s; })();
  ok(rbSz > 0 && rbSz < 10e6, 'Rüetschberg-Geodaten unter 10 MB', (rbSz / 1e6).toFixed(1));
  const sky = JSON.parse(rd('assets/geo/sky.json'));
  total += fs.statSync(path.join(REPO, 'assets/geo/sky.jpg')).size;
  ok(!missing.length, 'Alle Kacheln vorhanden', missing.slice(0, 3));
  ok(total < 20e6, 'Geodaten unter 20 MB', (total / 1e6).toFixed(1));
  ok(/CC0/.test(sky.credit), 'HDRI-Himmel ist CC0', sky.credit);

  const web = http.createServer((q, s) => {
    let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
    fs.readFile(path.join(REPO, f), (e, d) => {
      if (e) { s.writeHead(404); return s.end(); }
      s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
      s.end(d);
    });
  });
  await new Promise(r => web.listen(PORT, '127.0.0.1', r));
  const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
  const b = await launch(9637, { w: 640, h: 360 });
  await b.nav(U, 1500);
  await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
  await b.nav(U, 1800);
  ok(await b.ev('Object.keys(GEO.D).length===0'), 'Geodaten werden erst bei einer Fahrt geladen');

  const dev = await b.ev(`(function(){var out={};['gotthard','brienzersee','ruetschberg'].forEach(function(k){var p=decPts(BUILTIN_GPX[k].d),r=ROUTES['ch_'+k],kx=Math.cos(p[0][0]*Math.PI/180)*111320,P=[];
    p.forEach(function(q){var x=(q[1]-p[0][1])*kx,y=(q[0]-p[0][0])*110540,l=P[P.length-1];if(!l||Math.hypot(x-l[0],y-l[1])>.5)P.push([x,y])});
    var cum=[0];for(var i=1;i<P.length;i++)cum.push(cum[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
    var c=0,worst=0,N=Math.round((r.loop?r.real:r.fin)/SEG);
    for(i=0;i<=N;i++){var d=i*SEG;while(c<P.length-2&&cum[c+1]<d)c++;var t=(d-cum[c])/((cum[c+1]-cum[c])||1),x=P[c][0]+(P[c+1][0]-P[c][0])*t,y=P[c][1]+(P[c+1][1]-P[c][1])*t;worst=Math.max(worst,Math.hypot(x-r.mx[i],y-r.my[i]))}
    out[k]=worst});return out})()`);
  ok(dev.gotthard <= 1.05 && dev.brienzersee <= 1.05 && dev.ruetschberg <= 1.05, 'Strasse folgt der GPX-Linie (≤ 1 m)', dev);
  const rbMeta = await b.ev(`(function(){var r=ROUTES.ch_ruetschberg;return {name:r.name,km:+(r.real/1000).toFixed(2),hm:Math.round(r.climb),loop:!!r.loop,gfx:!!isGfxGpx(r),geo:!!GEO_IDS[r.id],houses:(r.sp||[]).reduce(function(n,a){return n+(a||[]).filter(function(s){return s.t==='house'||s.t==='chalet'}).length},0),rw:!!r.roadHalf}})()`);
  ok(rbMeta.loop && rbMeta.gfx && rbMeta.geo && rbMeta.houses > 40 && rbMeta.rw && /Rüetschberg/.test(rbMeta.name), 'Rüetschberg-Runde registriert (Runde, Gfx, Geo, Häuser)', rbMeta);

  async function ready(id) {
    for (let i = 0; i < 140; i++) {
      await sleep(400);
      const st = await b.ev(`(function(){var D=GEO.D['${id}'];return {st:D?D.st:0,err:D&&D.err,act:geoActive(R.route),sky:!!GEO.sky,ahead:GEO.W?geoAheadM():0,blocks:GEO.W?GEO.W.blocks.size:0,secs:GEO.W?GEO.W.secs.size:0}})()`);
      if (st.st === 3 || (st.act && st.sky && st.ahead >= 2000 && st.blocks > 3 && st.secs > 2)) return st;
    }
    return b.ev(`(function(){var D=GEO.D['${id}'];return {st:D?D.st:0,err:D&&D.err,act:geoActive(R.route),sky:!!GEO.sky,ahead:GEO.W?geoAheadM():0,blocks:GEO.W?GEO.W.blocks.size:0,secs:GEO.W?GEO.W.secs.size:0}})()`);
  }

  for (const [id, pos] of [['ch_gotthard', 2000], ['ch_brienzersee', 24150], ['ch_ruetschberg', 6500]]) {
    await b.ev(`BODEN_LOG=[];S.v3d=1;S.q3d=2;SEL.tod='tag';SEL.wx='klar';VT.S.bots=1;VT.setTS(1);VT.startRide({mode:'free',route:'${id}'});R.cd=0;R.dist=${pos};R.s=${pos};R.prevS=${pos};R.v=0;true`);
    const st = await ready(id);
    ok(st.act && st.sky && st.ahead >= 2000 && st.blocks > 3, id + ': DEM-Gelände, Himmel und mindestens 2 km voraus', st);
    if (!st.act) { await b.ev('VT.endRide(false);true'); continue; }

    await b.ev('render3d();true');
    const res = await b.ev(`(function(){var r=R.route,D=r._geo,W=GEO.W,N=Math.round((r.real||r.fin||r.len)/SEG),off=[];
      for(var i=0;i<Math.min(r.n-1,N);i+=25){var h=geoDem(D,r.mx[i],-r.my[i]);if(h!==null)off.push(Math.abs(r.el[i]-h))}
      off.sort(function(a,b){return a-b});
      function meshY(x,z){var bl=null;W.blocks.forEach(function(b){if(!bl&&x>=b.ox&&x<=b.ox+B&&z>=b.oz&&z<=b.oz+B)bl=b});
        if(!bl||!bl.m||!bl.m.P)return geoNearY(D,x,z);
        var S=GEO.cell,N=GEO.n,u=clamp((x-bl.ox)/S,0,N),v=clamp((z-bl.oz)/S,0,N),i0=Math.min(N-1,u|0),j0=Math.min(N-1,v|0),fu=u-i0,fv=v-j0,W1=N+1,T=GEO_ST,P=bl.m.P,k=j0*W1+i0;
        var a=P[k*T+1],c=P[(k+W1+1)*T+1];
        if(fu>=fv){var b=P[(k+1)*T+1];return a+fu*(b-a)+fv*(c-b)}
        var d=P[(k+W1)*T+1];return a+fv*(d-a)+fu*(c-d)}
      /* Sichtbare Fläche: Böschung bis 15 m, sonst das Gelände-Mesh */
      function surfY(x,z){var h=geoRoadH(D,x,z);if(h.d<=15&&h.i>=0){var y=gfxGpxWorldY(r,h.i,x,z);if(y!==null)return y}return meshY(x,z)}
      var B=geoBSize(),kinds={},cnt=0,worst=0,bad=[],seen={};
      W.blocks.forEach(function(bl){if(!bl.n)return;var o=bl.o;
        for(var j=0;j<o.length;j+=8){if(o[j+7]===5)continue;var kind=['tree','tree','bush','bush','rock'][o[j+7]]||'tree';
          kinds[kind]=(kinds[kind]||0)+1;seen[kind]=(seen[kind]||0)+1;
          var gap=Math.abs(surfY(o[j],o[j+2])-(o[j+1]+BODEN_SINK));cnt++;worst=Math.max(worst,gap);
          if(gap>.2&&bad.length<6)bad.push([kind,+gap.toFixed(3),+o[j].toFixed(1),+o[j+2].toFixed(1)])}});
      (BODEN_LOG||[]).forEach(function(e){if(e.k!=='guard'&&e.k!=='house'&&e.k!=='sign'&&e.k!=='rock'&&e.k!=='tree'&&e.k!=='bush')return;
        kinds[e.k]=(kinds[e.k]||0)+1;var g=bodenY(e.B,e.x,e.z);if(g===null){bad.push([e.k,'kein Boden']);return}
        var gap=Math.abs(g-(e.y+BODEN_SINK));cnt++;worst=Math.max(worst,gap);
        if(gap>.2&&bad.length<6)bad.push([e.k,+gap.toFixed(3)])});
      BODEN_LOG=null;
      var houses=0;W.blocks.forEach(function(bl){if(bl.houses)houses++});
      if(houses)kinds.house=Math.max(kinds.house||0,houses);
      var guards=0;W.secs.forEach(function(sec){if(sec.obj)guards++});if(guards)kinds.guard=Math.max(kinds.guard||0,guards);
      var progs=(G.R.info.programs||[]).filter(function(p){return p.diagnostics&&!p.diagnostics.runnable}).length;
      var inst=0;if(G.i11&&G.i11.bk)G.i11.bk.forEach(function(x){if(x)['pine','tree','fence'].forEach(function(t){inst+=x[t]?x[t].length:0})});
      return {med:off[off.length>>1],p95:off[Math.floor(off.length*.95)],worst:worst,cnt:cnt,kinds:kinds,bad:bad,progs:progs,inst:inst,
        shadow:!!(GEO.sh&&GEO.sh.box),water:D.water?D.water.n:0,ahead:geoAheadM()}})()`);
    console.log(id, JSON.stringify(res.kinds), 'grösster Abstand', res.worst.toFixed(3), 'voraus', Math.round(res.ahead));
    ok(res.med < 2.5 && res.p95 < 10, id + ': DEM passt zur GPX-Höhe', [res.med, res.p95]);
    ok(res.cnt > 40 && res.worst <= 0.2 && !res.bad.length, id + ': Abstand Fuss–Terrain ≤ 0.2 m', [res.cnt, res.worst, res.bad]);
    if (id === 'ch_ruetschberg') ok(res.kinds.tree && res.kinds.bush && res.kinds.house, id + ': Bäume, Büsche und Häuser vorhanden', res.kinds);
    else ok(res.kinds.tree && res.kinds.bush && res.kinds.guard, id + ': Bäume, Büsche und Leitplanken vorhanden', res.kinds);
    if (id === 'ch_brienzersee') ok(res.water > 300, 'Brienzersee: Seeflächen', res.water);
    if (id === 'ch_ruetschberg') {
      ok(res.water > 20, 'Rüetschberg: Bichelsee-Wasserfläche', res.water);
      const lake = await b.ev(`(function(){var D=R.route._geo,L=D.lakes&&D.lakes[0],i=Math.round(5800/SEG),C=rpos(R.route,i),R0=rright(R.route,i);
        var samples=[],okCut=0;[-1,1].forEach(function(side){for(var s=8;s<=80;s+=8){var x=C[0]+R0[0]*s*side,z=C[2]+R0[2]*s*side,lv=geoLake(D,x,z,L.lv+80),dem=geoDem(D,x,z);
          samples.push({side:side,s:s,lv:lv,dem:dem});if(lv&&dem!==null&&dem<=L.lv+1.2)okCut++}});
        return {lv:L&&L.lv,okCut:okCut,hits:samples.filter(function(s){return s.lv}).length,hi:!!GEO.hiImpPaint}})()`);
      ok(lake.lv >= 589 && lake.lv <= 592, 'Bichelsee auf echter Seehöhe (~590 m)', lake);
      ok(lake.okCut >= 1, 'Bichelsee: Wasserfläche schneidet DEM am Ufer (km 5.8)', lake);
    }
    ok(res.shadow, id + ': Schattenkarte angelegt', res.shadow);
    ok(res.progs === 0 && res.inst === 0, id + ': Shader gültig, keine Ersatz-Instanzen', [res.progs, res.inst]);

    /* Vorspulen um 1.2 km: Puffer bleibt, nichts Neues innerhalb von 300 m.
       Erst wenn die Voraus-Jobs (auch Fernkacheln) leer sind und der Fahrer steht.
       Sonst misst der Sprung noch ladende Kacheln oder einen weiterfahrenden Fahrer. */
    await b.ev('pause(true);R.v=0;true');
    let prep = null;
    for (let i = 0; i < 80; i++) {
      prep = await b.ev('(function(){var W=GEO.W;if(!W)return {jobs:-1,ahead:0,ready:false};R.v=0;geoPlan(W,true);for(var k=0;k<40&&W.jobs.length;k++)geoWork(25);render3d();return {ahead:geoAheadM(),jobs:W.jobs.length,ready:W.ready}})()');
      if (prep.ready && prep.ahead >= 2000 && prep.jobs === 0) break;
      await sleep(100);
    }
    const hop = await b.ev(`(function(){var W=GEO.W;W.log=[];W.minBorn=1e9;W.born=0;
      R.v=0;R.dist+=1200;R.s=R.dist;R.prevS=R.dist;G.cam=null;render3d();window.__hopD=R.dist;return {ahead:geoAheadM(),ready:W.ready,jobs:W.jobs.length,prepJobs:${prep && prep.jobs}}})()`);
    let after = hop;
    for (let i = 0; i < 40; i++) {
      await sleep(250);
      after = await b.ev('(function(){var W=GEO.W;R.v=0;R.dist=window.__hopD;R.s=R.dist;R.prevS=R.dist;geoPlan(W,true);for(var k=0;k<30&&W.jobs.length;k++)geoWork(20);render3d();return {ahead:geoAheadM(),born:W.born,min:W.minBorn,ready:W.ready,jobs:W.jobs.length,log:W.log.filter(function(e){return e[1]<300}).slice(0,4)}})()');
      if (after.ahead >= 2000 && after.jobs === 0) break;
    }
    ok(after.ready && after.ahead >= 2000, id + ': nach dem Vorspulen mindestens 2 km voraus', after);
    ok(after.min >= 300 && !after.log.length, id + ': kein neues Objekt innerhalb von 300 m', after);

    await b.ev("['wolkig','regen','nebel'].forEach(function(w){ENV.wx=w;render3d()});ENV.wx='klar';ENV.tod='nacht';render3d();ENV.tod='tag';render3d();true");
    await b.ev('VT.endRide(false);true');
    await sleep(300);
  }
  await b.ev("VT.startRide({mode:'free',route:'alp'});R.cd=0;render3d();true");
  ok(await b.ev('G.ok&&!R.route._geo&&Object.keys(G.chunks).length>0'), 'Andere Strecken unverändert');
  await b.ev('VT.endRide(false);true');
  ok(!b.errors.length, 'Keine Laufzeitfehler', b.errors.slice(0, 3));
  b.close(); web.close();
  console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
