// v0.16.114: Einstellungen – eigene Pulsgrenzen für Z1–Z5 (nicht nur Max. Puls)
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8854;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const basis = rd('src/js/01-basis.js');
    const fit = rd('src/js/06-workouts-fit.js');
    const zones = rd('src/js/24-zonen-kamera.js');
    const css = rd('src/css/04-touch-einstellungen.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const data = rd('src/js/11-datensicherheit-assistent.js');
    const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.114')), 'Version ≥0.16.114 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.114')), 'Startseiten-Version ≥0.16.114', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.114') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.114');
    ok(verGte('0.16.114', '0.16.113') && !verGte('0.16.113', '0.16.114'), 'Numerisch: 0.16.114 > 0.16.113');
    ok(verGte('0.16.114', '0.16.100') && verGte('0.16.100', '0.16.99'), 'Numerisch: 0.16.114 > 0.16.100 > 0.16.99');
    ok(/getHrBounds/.test(basis) && /hrBoundsFromMax/.test(basis) && /trySetHrBound/.test(basis) && /clearHrBoundsCustom/.test(basis), 'Basis: Pulsgrenzen-Helfer');
    ok(/function hZone\(h\)\{var b=getHrBounds/.test(basis.replace(/\s+/g, '')) || /getHrBounds\(S\.maxhr\)/.test(basis), 'hZone nutzt getHrBounds');
    ok(/getHrBounds\(m\)/.test(fit) || /hb=getHrBounds/.test(fit), 'zones() nutzt getHrBounds');
    ok(/setHrEdit/.test(zones) && /hrBoundsReset/.test(zones) && /Aus Max-Puls berechnen/.test(zones), 'UI: Editor + Reset');
    ok(/unter /.test(zones) && /ab /.test(zones) && /fmtHrZoneRanges16114/.test(zones), 'Bereichstexte unter/ab');
    ok(/set-hr-edit/.test(css) && /#hrBoundsReset/.test(css), 'CSS für Pulsgrenzen-Editor');
    ok(/hrBounds/.test(data) && /normHrBounds/.test(data), 'Import behält hrBounds');
    ok(/hrBounds/.test(sync) && /normHrBounds/.test(sync), 'Sync normalisiert hrBounds');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(!zones.includes('ß') && !css.includes('ß') && !basis.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(/calcPowZoneBounds1643/.test(zones) && /setPowZones/.test(zones), 'Leistungszonen bleiben');

    console.log('== UI: Default / Custom / MaxHR / Reset / Validierung / hZone / zones ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9608, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.maxhr=185; delete S.hrBounds; saveS();
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('settings');true");
    await sleep(400);

    const def = await b.ev(`(function(){
      renderSettings();
      var b=getHrBounds(S.maxhr);
      var expect=hrBoundsFromMax(185);
      var chips=(document.getElementById('setHrZones')||{}).textContent||'';
      var ranges=(document.getElementById('setHrRanges')||{}).textContent||'';
      var ed=document.getElementById('setHrEdit');
      var reset=document.getElementById('hrBoundsReset');
      var z2=hZone(expect[0]-1)[0], z2b=hZone(expect[0])[0], z5=hZone(expect[3])[0];
      var zc=zones([[100,expect[0]-1],[100,expect[0]],[100,expect[3]]],S.ftp,185);
      return {
        custom:hasCustomHrBounds(),
        bounds:b, expect:expect,
        same:JSON.stringify(b)===JSON.stringify(expect),
        chips:chips, ranges:ranges,
        hasEdit:!!ed, hasReset:!!reset, resetDis:!!(reset&&reset.disabled),
        zUnder:z2, zAt:z2b, zTop:z5,
        zh:zc.h,
        powAlive:!!document.getElementById('setPowZones')
      };
    })()`);
    ok(def && def.same && !def.custom, 'Default: Grenzen = 60/70/80/90 % von 185', def);
    ok(def && def.hasEdit && def.hasReset && def.resetDis, 'Editor + deaktivierter Reset', def);
    ok(def && /unter /.test(def.chips) && /ab /.test(def.chips) && /Z1 unter/.test(def.ranges), 'Vorschau/Ranges mit unter/ab', def);
    ok(def && def.zUnder === 1 && def.zAt === 2 && def.zTop === 5, 'hZone Default-Grenzen', def);
    ok(def && def.zh && def.zh[0] === 1 && def.zh[1] === 1 && def.zh[4] === 1, 'zones() Default-Zählung', def);
    ok(def && def.powAlive, 'Leistungszonen-Vorschau bleibt', def);

    /* Custom: Z2-Start +1 → speichert hrBounds; Max-Puls ändern überschreibt nicht */
    const custom = await b.ev(`(function(){
      var before=getHrBounds(S.maxhr).slice();
      var okStep=trySetHrBound(0,1);
      var after=getHrBounds(S.maxhr).slice();
      var stored=load('vt.settings',{}).hrBounds;
      S.maxhr=200; saveS();
      var afterMax=getHrBounds(S.maxhr).slice();
      var pct200=hrBoundsFromMax(200);
      renderSettings();
      var ranges=(document.getElementById('setHrRanges')||{}).textContent||'';
      var reset=document.getElementById('hrBoundsReset');
      var mode=((document.querySelector('.set-hr-mode')||{}).textContent)||'';
      return {
        okStep:okStep, before:before, after:after, stored:stored,
        afterMax:afterMax, pct200:pct200,
        custom:hasCustomHrBounds(),
        resetDis:!!(reset&&reset.disabled),
        ranges:ranges, mode:mode,
        hAt:hZone(after[0])[0], hUnder:hZone(after[0]-1)[0]
      };
    })()`);
    ok(custom && custom.okStep && custom.custom && custom.after[0] === custom.before[0] + 1,
      'Stepper setzt eigene Grenze (+1 auf Z2)', custom);
    ok(custom && Array.isArray(custom.stored) && custom.stored[0] === custom.after[0],
      'hrBounds in vt.settings persistiert', custom);
    ok(custom && JSON.stringify(custom.afterMax) === JSON.stringify(custom.after) &&
      JSON.stringify(custom.afterMax) !== JSON.stringify(custom.pct200),
      'Max-Puls 200 überschreibt eigene Grenzen nicht', custom);
    ok(custom && !custom.resetDis && /eigene Grenzen/.test(custom.mode), 'Reset aktiv bei Custom', custom);
    ok(custom && custom.hAt === 2 && custom.hUnder === 1, 'hZone mit Custom-Grenzen', custom);

    /* Ungültig: Z2 auf Z3-Niveau oder darüber → verworfen */
    const bad = await b.ev(`(function(){
      var cur=getHrBounds(S.maxhr).slice();
      var gap=cur[1]-cur[0];
      var okJump=trySetHrBound(0,gap); /* Z2 == Z3 → ungültig */
      var mid=getHrBounds(S.maxhr).slice();
      var okLow=trySetHrBound(0,-(cur[0]-39)); /* unter 40 */
      var after=getHrBounds(S.maxhr).slice();
      var v1=validHrBounds([100,130,148,167]);
      var v0=validHrBounds([130,100,148,167]);
      var vR=validHrBounds([30,100,120,140]);
      return {okJump:okJump, okLow:okLow, cur:cur, mid:mid, after:after, v1:v1, v0:v0, vR:vR};
    })()`);
    ok(bad && !bad.okJump && !bad.okLow && JSON.stringify(bad.after) === JSON.stringify(bad.cur),
      'Ungültige Stepper-Werte verworfen', bad);
    ok(bad && bad.v1 && !bad.v0 && !bad.vR, 'validHrBounds: steigend + 40–240', bad);

    /* Reset → wieder %-Berechnung; Max-Puls wirkt wieder */
    const reset = await b.ev(`(function(){
      clearHrBoundsCustom();
      S.maxhr=185; saveS();
      var b185=getHrBounds(185);
      S.maxhr=200; saveS();
      var b200=getHrBounds(200);
      renderSettings();
      var resetBtn=document.getElementById('hrBoundsReset');
      var stored=load('vt.settings',{});
      var zc=zones([[150,111],[150,120],[150,180]],S.ftp,185);
      return {
        custom:hasCustomHrBounds(),
        b185:b185, b200:b200,
        expect185:hrBoundsFromMax(185),
        expect200:hrBoundsFromMax(200),
        resetDis:!!(resetBtn&&resetBtn.disabled),
        hasKey:Object.prototype.hasOwnProperty.call(stored,'hrBounds'),
        zh:zc.h
      };
    })()`);
    ok(reset && !reset.custom && !reset.hasKey && reset.resetDis,
      'Reset löscht eigene Grenzen', reset);
    ok(reset && JSON.stringify(reset.b185) === JSON.stringify(reset.expect185) &&
      JSON.stringify(reset.b200) === JSON.stringify(reset.expect200),
      'Nach Reset folgt Max-Puls wieder', reset);

    /* Reload-Persistenz */
    await b.ev(`(function(){
      S.maxhr=185; S.hrBounds=[105,125,145,165]; saveS();
      return true;
    })()`);
    await b.nav(U, 1800);
    const persist = await b.ev(`(function(){
      show('settings');
      renderSettings();
      var b=getHrBounds(S.maxhr);
      var stored=load('vt.settings',{}).hrBounds;
      var z=hZone(104)[0]+','+hZone(105)[0]+','+hZone(165)[0];
      var zc=zones([[100,104],[100,105],[100,164],[100,165]],S.ftp,185);
      return {custom:hasCustomHrBounds(), b:b, stored:stored, z:z, zh:zc.h,
        ranges:(document.getElementById('setHrRanges')||{}).textContent||''};
    })()`);
    ok(persist && persist.custom && JSON.stringify(persist.b) === '[105,125,145,165]',
      'Nach Reload: eigene Grenzen geladen', persist);
    ok(persist && persist.z === '1,2,5' && persist.zh && persist.zh[0] === 1 && persist.zh[1] === 1 && persist.zh[3] === 1 && persist.zh[4] === 1,
      'hZone/zones() nach Reload mit Custom', persist);
    ok(persist && /Z1 unter 105/.test(persist.ranges) && /Z5 ab 165/.test(persist.ranges),
      'Ranges-Text nach Reload', persist);

    /* Import behält gültige hrBounds */
    const imp = await b.ev(`(function(){
      var bak={app:'IndoorWatt',schema:1,version:'0.16.114',exportedAt:new Date().toISOString(),data:{
        'vt.settings':JSON.stringify({weight:75,bike:9,ftp:220,maxhr:185,hrBounds:[110,128,146,164],weekGoalMin:180,pwAvg:3,drinkMin:15,autoPause:5,kit:'orange',diff:50,bots:5,botlvl:1,sound:1,ghost:1,roll:1})
      }};
      importData(JSON.stringify(bak));
      return {custom:hasCustomHrBounds(), b:getHrBounds(S.maxhr), stored:load('vt.settings',{}).hrBounds};
    })()`);
    ok(imp && imp.custom && JSON.stringify(imp.b) === '[110,128,146,164]',
      'Import behält gültige hrBounds', imp);

    await b.close();
    web.close();
    console.log('\n' + (fails ? fails + ' FAIL von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
