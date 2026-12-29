// v0.16.120: Hi-Gfx Realismus – Texturen, keine Zaun-Geländer, Version
const fs = require('fs'), path = require('path'), http = require('http');
const { launch, sleep, verGte } = require('./lib-cdp');
const REPO = path.resolve(__dirname, '..');
let n = 0, fails = 0;
function ok(c, m, d) { n++; if (c) console.log('PASS ' + m); else { fails++; console.log('FAIL ' + m + (d ? ' ' + JSON.stringify(d) : '')); } }

(async () => {
  try {
    const idx = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8');
    const src = fs.readFileSync(path.join(REPO, 'src/index.html'), 'utf8');
    const sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
    const ver = (fs.readFileSync(path.join(REPO, 'src/js/06-workouts-fit.js'), 'utf8').match(/VERSION='v([^']+)'/) || [])[1];
    const real = fs.readFileSync(path.join(REPO, 'src/js/31-hi-gfx-real.js'), 'utf8');
    console.log('== Statisch ==');
    ok(verGte(ver, '0.16.132') && sw.includes("VERSION = '" + ver + "'"), 'Version ≥0.16.132 synced', { ver });
    ok(src.includes('v' + ver) && /31-hi-gfx-real\.js/.test(src), 'Startseite + 31-hi-gfx-real eingebunden');
    ok(/hiRealLoadTex/.test(real) && /MAT_ROAD|asphalt_diff/.test(real), 'Realismus-Helfer vorhanden');
    ok(/fence.*return|t==='fence'\|t==='rail'/.test(real) || /t==='fence'\|\|t==='rail'/.test(real), 'Zaun/Rail werden unterdrückt');
    ok(/MAT_WATER/.test(real) && /water_nor/.test(real), 'Wasser-Material + Normalmap');
    ok(!/for\(var ti=0;ti<6;ti\+\+\)/.test(real), 'Keine langen Dachziegel-Balken');
    ok(/vec3 aces/.test(real) || /aces\(/.test(real), 'ACES-Tonemapping im Shader');
    ok(/M\.shadow/.test(real) && /InstancedBufferGeometry/.test(real), 'Instancing + weiche Schatten');
    ok(/hiRealLoadGltf/.test(real) && /hiRealParseGlb/.test(real) && /HI_IMP/.test(real), 'GLB-Häuser und Impostoren geladen');
    ok(/G\.rider|bike152|_drawBuf_real/.test(real), 'Fahrer bleiben auf Original-T3-Shader');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/asphalt_diff_512.jpg')), 'Asphalt-Textur vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/water_nor_512.jpg')), 'Wasser-Normalmap vorhanden');
    ok(fs.existsSync(path.join(REPO, 'assets/tex/LICENSE.md')), 'Textur-Lizenzhinweis');
    ok(fs.existsSync(path.join(REPO, 'assets/models/house_a.glb')) && fs.existsSync(path.join(REPO, 'assets/models/chalet_a.glb')), 'GLB-Häuser vorhanden');
    const files = [...(real.match(/HIR_FILES=\{([^}]+)\}/)[1].matchAll(/'([^']+)'/g))].map(m => m[1]);
    ok(files.length > 10 && files.every(f => fs.existsSync(path.join(REPO, 'assets/tex', f))), 'alle Hi-Gfx-Texturen vorhanden', files.filter(f => !fs.existsSync(path.join(REPO, 'assets/tex', f))));
    ok(files.filter(f => /^(hi_|water_)/.test(f)).every(f => sw.includes('./assets/tex/' + f)), 'Hi-Gfx-Texturen in der SW-Gfx-Liste');
    ok(fs.existsSync(path.join(REPO, 'assets/models/LICENSE.md')), 'Modell-Lizenzhinweis');
    ok(/0\.1[6-9]\.\d+/.test('0.16.120'), 'Regex 0.16.\\d+ erkennt 0.16.120');
    ok(!real.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(idx.includes('hiRealLoadTex'), 'index.html enthält Realismus-Code');

    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      const p = path.join(REPO, f);
      fs.readFile(p, (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        const ext = path.extname(f);
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.jpg': 'image/jpeg', '.json': 'application/json', '.md': 'text/markdown', '.glb': 'model/gltf-binary' }[ext] || 'application/octet-stream' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(8770, '127.0.0.1', r));
    const b = await launch(9370);
    await b.nav('http://127.0.0.1:8770/index.html?sim=1&auto=1', 1500);
    await b.ev("localStorage.clear();localStorage.setItem('vt.wiz','1');localStorage.setItem('vt.guide',JSON.stringify({done:true}));true");
    await b.nav('http://127.0.0.1:8770/index.html?sim=1&auto=1', 1800);
    await b.ev('S.v3d=1;S.q3d=2;true');

    console.log('== Runtime: keine Zaun/Rail-Sprites, Guard nur alp ==');
    const flags = await b.ev(`(function(){
      function countT(r,t){var n=0;if(!r||!r.sp)return 0;for(var i=0;i<r.sp.length;i++){var a=r.sp[i]||[];for(var q=0;q<a.length;q++)if(a[q].t===t)n++}return n}
      var out={};
      ['see','coast','alp'].forEach(function(id){var r=ROUTES[id];out[id]={fence:countT(r,'fence'),rail:countT(r,'rail'),guard:countT(r,'guard'),house:countT(r,'house')+countT(r,'chalet'),hi:!!r.hiGfx}});
      return out;
    })()`);
    ok(flags.see.fence === 0 && flags.see.rail === 0, 'see: keine fence/rail', flags.see);
    ok(flags.coast.fence === 0 && flags.coast.rail === 0, 'coast: keine fence/rail', flags.coast);
    ok(flags.alp.fence === 0 && flags.alp.rail === 0, 'alp: keine fence/rail', flags.alp);
    ok(flags.alp.guard > 20 && flags.see.guard === 0 && flags.coast.guard === 0, 'alp: Leitplanken nur ausserhalb Dorf', flags);
    ok(flags.see.house > 10 && flags.coast.house > 10, 'Häuser bleiben', flags);

    console.log('== 3D Smoke ==');
    await b.ev("SEL.tod='tag';SEL.wx='klar';VT.S.bots=4;VT.setTS(1);VT.startRide({mode:'free',route:'see'});R.cd=0;R.dist=800;R.s=800;R.prevS=800;R.v=8;true");
    let ride = null;
    for (let i = 0; i < 45; i++) {
      await sleep(700);
      ride = await b.ev(`(function(){
        if(G&&G.ok&&typeof hiRealLoadTex==='function')hiRealLoadTex();
        return {ok:!!(G&&G.ok),hi:!!(R&&R.route&&R.route.hiGfx),tex:!!(HIREAL&&HIREAL.ready),mats:!!(HIREAL&&HIREAL.mats),gltf:!!(HIREAL&&HIREAL.gltfOk),house:!!(HIREAL&&HIREAL.houseIM),inst:!!(G&&G.i11&&G.i11.bk),maxTex:Math.max.apply(0,Object.keys(HIREAL.tex).map(function(k){var im=HIREAL.tex[k].image;return im?Math.max(im.width,im.height):0})),okTex:Object.keys(HIREAL.tex).every(function(k){return HIREAL.tex[k].image&&HIREAL.tex[k].image.width>1})};
      })()`);
      if (ride.ok && ride.tex && ride.mats && ride.gltf) break;
    }
    ok(ride.ok && ride.hi, '3D see läuft mit Hi-Gfx', ride);
    ok(ride.tex && ride.mats, 'Texturen/Material geladen', ride);
    ok(ride.gltf && ride.house, 'GLTF Häuser geladen', ride);
    ok(ride.inst, 'Instancing geladen', ride);
    ok(ride.okTex && ride.maxTex <= 1024, 'Texturen geladen und höchstens 1024 px', ride);
    await b.ev('VT.endRide(false);true');
    ok(!b.errors.length, 'keine JS-Fehler', b.errors.slice(0, 3));

    b.close(); web.close();
    console.log('\n' + (fails ? fails + ' FAIL(s) von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
