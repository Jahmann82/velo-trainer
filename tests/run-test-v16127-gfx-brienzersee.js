// v0.16.129: GPX-Gfx Brienzersee – See/Aare, Häuser abseits, Leitplanke längs, Shader/Texturen aus 32
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8866;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js'), srcIdx = rd('src/index.html');
    const see = rd('src/js/33-gfx-gpx-see.js'), data = rd('src/js/33-gfx-gpx-brienzersee-daten.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/), mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.140')), 'Version ≥0.16.140 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    ok(!!(mHome && verGte(mHome[1], '0.16.140')), 'Startseiten-Version ≥0.16.140', mHome && mHome[1]);
    ok(srcIdx.indexOf('js/32-gfx-gpx.js') < srcIdx.indexOf('js/33-gfx-gpx-brienzersee-daten.js') && srcIdx.indexOf('js/33-gfx-gpx-brienzersee-daten.js') < srcIdx.indexOf('js/33-gfx-gpx-see.js'), 'Reihenfolge 32 → Daten → See-Schicht');
    ok(!/TextureLoader|assets\/tex|new [\w.]*Texture\(/.test(see), 'Keine eigenen Texturen (32 wird wiederverwendet)');
    ok(/guardGpx123/.test(see) && /gfxGpxLoadTex/.test(see) && /MAT_ROAD/.test(see), 'Leitplanke, Loader und Materialcodes aus 32');
    ok(/swisstopo/.test(data) && /BAFU/.test(data) && /BFS/.test(data), 'Quellenangabe in den Geodaten');
    ok(!/r\.hiGfx\s*=/.test(see), 'Kein hiGfx-Flag');
    ok(!(see + data).includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(!/Ronny|Jahmann/.test(see + data), 'Kein Personenname');

    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9626, { w: 800, h: 450 });
    await b.nav(U, 1600);
    await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
    await b.nav(U, 2000);
    await b.ev('GEO.on=0;true'); /* prüft die Ersatzgrafik; Geodaten prüft run-test-v16144-geo.js */
    for (let i = 0; i < 40 && !(await b.ev("document.readyState==='complete'&&typeof ROUTES!=='undefined'")); i++) await sleep(500);

    console.log('== Strecke ==');
    const f = await b.ev(`(function(){
      var r=ROUTES.ch_brienzersee,lazy=!r._bzSp,sp2d=r.sp.reduce(function(n,a){return n+a.length},0),P=bzProps(r),cnt={},minH=1e9,wet=0,osmH=0,legacyH=0,i,q;
      for(i=0;i<r.n;i++)for(q=0;q<P[i].length;q++){var s=P[i][q];cnt[s.t]=(cnt[s.t]||0)+1;
        if(s.t==='bzhaus'){if(s.source==='osm')osmH++;else{legacyH++;minH=Math.min(minH,Math.abs(s.x))}var w=bzWaterAt(i,s.x<0?-1:1);if(w&&Math.abs(s.x)>w.a&&Math.abs(s.x)<w.b)wet++}}
      /* Sind alle bzhaus source==='osm', misst die 12-m-Schleife kein Haus und minH bleibt 1e9.
         Diese Häuser prüft run-test-v1717-osm-footprints.js an der Grundrisskante. */
      function at(km){var i=Math.round(km*200),R_=bzWaterAt(i,1),L=bzWaterAt(i,-1);return{R:R_&&{t:R_.t,a:Math.round(R_.a),lvl:Math.round(bzLevel(r,i,1,R_))},L:L&&{t:L.t,a:Math.round(L.a)},
        road:bzHgt(r,i,0),mid:R_?Math.round(bzHgt(r,i,R_.a+10)-bzLevel(r,i,1,R_)):null}}
      /* Leitplanke muss längs zur Fahrbahn liegen */
      var gi=-1,gx=0;for(i=0;i<r.n&&gi<0;i++)for(q=0;q<P[i].length;q++)if(P[i][q].t==='guard'){gi=i;gx=P[i][q].x;break}
      var A=[],O=rpos(r,gi);spr3(A,r,gi,{t:'guard',x:gx},O,false,function(){return 0});
      var R0=rright(r,gi),along=[],across=[];for(i=0;i<A.length;i+=7){along.push(A[i]*R0[2]-A[i+2]*R0[0]);across.push(A[i]*R0[0]+A[i+2]*R0[2])}
      function span(a){return Math.max.apply(null,a)-Math.min.apply(null,a)}
      return{lazy:lazy,sp2d:sp2d,desc:r.desc,see:isGfxGpxSee(r),gfx:isGfxGpx(r),tx:gfxGpxTextured(r),hi:!!r.hiGfx,cnt:cnt,minH:minH,wet:wet,osmH:osmH,legacyH:legacyH,fp:r._fpHouses||0,
        k2:at(2.5),k13:at(13.5),k24:at(24),k40:at(40),along:span(along),across:span(across),
        other:['see','coast','alp','wald'].map(function(id){return isGfxGpxSee(ROUTES[id])||!!ROUTES[id].gfxGpx}),gott:[isGfxGpxSee(ROUTES.ch_gotthard),isGfxGpxGotthard(ROUTES.ch_gotthard)]}
    })()`);
    ok(f.see && f.gfx && f.tx && !f.hi, 'Brienzersee nutzt GPX-Gfx ohne hiGfx', f);
    ok(f.lazy, '3D-Objekte entstehen erst bei Bedarf, nicht beim App-Start');
    ok(f.sp2d > 1000, '2D-Ansicht behält ihre Streckenobjekte', f.sp2d);
    ok(/swisstopo, BAFU, BFS/.test(f.desc), 'Quellenangabe in der Streckenauswahl', f.desc);
    ok(f.other.every(x => !x) && !f.gott[0] && f.gott[1], 'see/coast/alp/Fantasie und Gotthard unberührt', [f.other, f.gott]);
    ok(!f.cnt.fence && !f.cnt.rail && !f.cnt.wall && !f.cnt.snowpole, 'Keine Zäune/Holzholme', f.cnt);
    ok(f.cnt.bzhaus > 800 && f.minH >= 12 && f.wet === 0, 'Häuser an echten Standorten, ≥12 m, nicht im Wasser', [f.cnt.bzhaus, f.minH, f.wet]);
    ok(f.legacyH + f.osmH === (f.cnt.bzhaus || 0) && (f.legacyH === 0 || f.minH < 1e9) && (f.osmH === 0 || f.fp === f.osmH) && (!(f.cnt.bzhaus > 0) || f.legacyH + f.osmH > 0), 'Jedes Brienzersee-Haus ist von der 12-m-Prüfung oder der OSM-Grundrissprüfung erfasst', [f.cnt.bzhaus, f.legacyH, f.osmH, f.fp, f.minH]);
    ok(f.cnt.guard > 100 && f.cnt.guard < 9799, 'Leitplanken nur an Gefahrenstellen', f.cnt.guard);
    ok(f.along >= 5 && f.across < 1, 'Leitplanke läuft längs zur Fahrbahn, ohne Lücken', [f.along, f.across]);
    ok(!f.k2.R || f.k2.R.t === 3, 'Haslital: kein See neben der Strasse', f.k2);
    ok(f.k13.R && f.k13.R.t === 1 && f.k13.R.lvl < -80, 'km 13.5: Brienzersee weit unten rechts', f.k13);
    ok(f.k24.R && f.k24.R.t === 1 && f.k24.R.a < 40 && f.k24.R.lvl > -12 && f.k24.mid < 0 && f.k24.road === 0, 'km 24: Uferstrasse am Brienzersee', f.k24);
    ok(f.k40.R && f.k40.R.t === 2, 'km 40: Thunersee', f.k40);

    console.log('== 3D-Fahrt am Ufer ==');
    await b.ev("S.v3d=1;S.q3d=2;true");
    await b.ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=2;VT.setTS(1);VT.startRide({mode:'free',route:'ch_brienzersee'});R.cd=0;R.dist=24000;R.s=24000;R.prevS=24000;R.v=6;true");
    let ride = null;
    for (let i = 0; i < 40; i++) {
      await sleep(700);
      ride = await b.ev(`(function(){
        var ch=Object.keys(G.chunks||{}).map(function(k){return G.chunks[k]}),inst=0;
        if(G.i11&&G.i11.bk)G.i11.bk.forEach(function(x){if(x)Object.keys(x).forEach(function(k){if(x[k])inst+=x[k].length})});
        return{ok:!!G.ok,tex:!!GFXGPX.ready,mats:!!GFXGPX.mats,chunks:ch.length,flag:ch.length>0&&ch.every(function(c){return c.buf.gfxTex===1}),
          water:ch.filter(function(c){return c.buf.bzWater}).length,inst:inst,ib:!!(G.i11&&G.i11.bk),far:G.bzFar?G.bzFar.m.n/3:0}
      })()`);
      if (ride.ok && ride.tex && ride.mats && ride.far && ride.ib) break;
    }
    ok(ride.ok && ride.tex && ride.mats, 'Texturen und Material aus 32 geladen', ride);
    ok(ride.chunks > 5 && ride.flag && ride.water > 5, 'Abschnitte texturiert, mit Wasserfläche', ride);
    ok(ride.far > 30000, 'Fernrelief aus Geländemodell', ride.far);
    ok(ride.ib && ride.inst === 0, 'Keine Kegelbaum-/Zaun-Instanzen', ride);
    await b.ev('VT.endRide(false);true');
    ok(!b.errors.length, 'Keine Laufzeitfehler', b.errors.slice(0, 3));

    b.close();
    web.close();
    console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
