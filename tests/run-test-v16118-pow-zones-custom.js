// v0.16.118: Einstellungen – eigene Wattgrenzen für Z1–Z6 (nicht nur FTP)
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8858;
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
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.118')), 'Version ≥0.16.118 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.1[6-9]\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.118')), 'Startseiten-Version ≥0.16.118', mHome && mHome[1]);
    ok(/0\.1[6-9]\.\d+/.test('0.16.118') && /0\.1[6-9]\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.118');
    ok(verGte('0.16.118', '0.16.117') && !verGte('0.16.117', '0.16.118'), 'Numerisch: 0.16.118 > 0.16.117');
    ok(verGte('0.16.118', '0.16.100') && verGte('0.16.100', '0.16.99'), 'Numerisch: 0.16.118 > 0.16.100 > 0.16.99');
    ok(/getPowBounds/.test(basis) && /powBoundsFromFtp/.test(basis) && /trySetPowBound/.test(basis) && /clearPowBoundsCustom/.test(basis), 'Basis: Wattgrenzen-Helfer');
    ok(/function pZone\(p(?:,ftp)?\)\{var b=getPowBounds/.test(basis.replace(/\s+/g, '')) || /getPowBounds\(ftp/.test(basis), 'pZone nutzt getPowBounds');
    ok(/getPowBounds\(f\)/.test(fit) || /pb=getPowBounds/.test(fit), 'zones() nutzt getPowBounds');
    ok(/setPowEdit/.test(zones) && /powBoundsReset/.test(zones) && /Aus FTP berechnen/.test(zones), 'UI: Editor + Reset');
    ok(/unter /.test(zones) && /ab /.test(zones) && /fmtPowZoneRanges16118/.test(zones), 'Bereichstexte unter/ab');
    ok(/set-pow-edit/.test(css) && /#powBoundsReset/.test(css), 'CSS für Wattgrenzen-Editor');
    ok(/powBounds/.test(data) && /normPowBounds/.test(data), 'Import behält powBounds');
    ok(/powBounds/.test(sync) && /normPowBounds/.test(sync), 'Sync normalisiert powBounds');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/serverdaten=1/.test(rd('src/js/29-serverdaten.js')) || /serverdaten/.test(rd('src/js/29-serverdaten.js')), 'Serverdaten-Zugang bleibt');
    ok(/getHrBounds/.test(basis) && /setHrEdit/.test(zones), 'Pulszonen bleiben');
    ok(!zones.includes('ß') && !css.includes('ß') && !basis.includes('ß'), 'Schweizer Rechtschreibung (ss)');
    ok(/calcHrZoneBounds1643/.test(zones) && /setHrZones/.test(zones), 'Pulszonen-Vorschau bleibt');

    console.log('== UI: Default / Custom / FTP / Reset / Validierung / pZone / zones ==');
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
    const b = await launch(9618, { w: 390, h: 844 });

    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      S.ftp=220; delete S.powBounds; delete S.hrBounds; saveS();
      return true;
    })()`);
    await b.nav(U, 1800);
    await b.ev("show('settings');true");
    await sleep(400);

    const def = await b.ev(`(function(){
      renderSettings();
      var b=getPowBounds(S.ftp);
      var expect=powBoundsFromFtp(220);
      var chips=(document.getElementById('setPowZones')||{}).textContent||'';
      var ranges=(document.getElementById('setPowRanges')||{}).textContent||'';
      var ed=document.getElementById('setPowEdit');
      var reset=document.getElementById('powBoundsReset');
      var z2=pZone(expect[0]-1)[0], z2b=pZone(expect[0])[0], z6=pZone(expect[4])[0];
      var zc=zones([[expect[0]-1,0],[expect[0],0],[expect[4],0]],S.ftp,185);
      return {
        custom:hasCustomPowBounds(),
        bounds:b, expect:expect,
        same:JSON.stringify(b)===JSON.stringify(expect),
        chips:chips, ranges:ranges,
        hasEdit:!!ed, hasReset:!!reset, resetDis:!!(reset&&reset.disabled),
        zUnder:z2, zAt:z2b, zTop:z6,
        zp:zc.p,
        hrAlive:!!document.getElementById('setHrZones') && !!document.getElementById('setHrEdit')
      };
    })()`);
    ok(def && def.same && !def.custom, 'Default: Grenzen = 55/76/91/106/121 % von 220', def);
    ok(def && def.hasEdit && def.hasReset && def.resetDis, 'Editor + deaktivierter Reset', def);
    ok(def && /unter /.test(def.chips) && /ab /.test(def.chips) && /Z1 unter/.test(def.ranges), 'Vorschau/Ranges mit unter/ab', def);
    ok(def && def.zUnder === 1 && def.zAt === 2 && def.zTop === 6, 'pZone Default-Grenzen', def);
    ok(def && def.zp && def.zp[0] === 1 && def.zp[1] === 1 && def.zp[5] === 1, 'zones() Default-Zählung', def);
    ok(def && def.hrAlive, 'Pulszonen-Editor bleibt', def);

    /* Custom: Z2-Start +1 → speichert powBounds; FTP ändern überschreibt nicht */
    const custom = await b.ev(`(function(){
      var before=getPowBounds(S.ftp).slice();
      var okStep=trySetPowBound(0,1);
      var after=getPowBounds(S.ftp).slice();
      var stored=load('vt.settings',{}).powBounds;
      S.ftp=250; saveS();
      var afterFtp=getPowBounds(S.ftp).slice();
      var pct250=powBoundsFromFtp(250);
      renderSettings();
      var ranges=(document.getElementById('setPowRanges')||{}).textContent||'';
      var reset=document.getElementById('powBoundsReset');
      var mode=((document.querySelector('.set-pow-mode')||{}).textContent)||'';
      return {
        okStep:okStep, before:before, after:after, stored:stored,
        afterFtp:afterFtp, pct250:pct250,
        custom:hasCustomPowBounds(),
        resetDis:!!(reset&&reset.disabled),
        ranges:ranges, mode:mode,
        pAt:pZone(after[0])[0], pUnder:pZone(after[0]-1)[0]
      };
    })()`);
    ok(custom && custom.okStep && custom.custom && custom.after[0] === custom.before[0] + 1,
      'Stepper setzt eigene Grenze (+1 auf Z2)', custom);
    ok(custom && Array.isArray(custom.stored) && custom.stored[0] === custom.after[0],
      'powBounds in vt.settings persistiert', custom);
    ok(custom && JSON.stringify(custom.afterFtp) === JSON.stringify(custom.after) &&
      JSON.stringify(custom.afterFtp) !== JSON.stringify(custom.pct250),
      'FTP 250 überschreibt eigene Grenzen nicht', custom);
    ok(custom && !custom.resetDis && /eigene Grenzen/.test(custom.mode), 'Reset aktiv bei Custom', custom);
    ok(custom && custom.pAt === 2 && custom.pUnder === 1, 'pZone mit Custom-Grenzen', custom);

    /* Ungültig: Z2 auf Z3-Niveau oder darüber → verworfen */
    const bad = await b.ev(`(function(){
      var cur=getPowBounds(S.ftp).slice();
      var gap=cur[1]-cur[0];
      var okJump=trySetPowBound(0,gap); /* Z2 == Z3 → ungültig */
      var mid=getPowBounds(S.ftp).slice();
      var okLow=trySetPowBound(0,-(cur[0]-19)); /* unter 20 */
      var after=getPowBounds(S.ftp).slice();
      var v1=validPowBounds([100,140,180,220,260]);
      var v0=validPowBounds([140,100,180,220,260]);
      var vR=validPowBounds([10,100,120,140,160]);
      var vLen=validPowBounds([100,140,180,220]);
      return {okJump:okJump, okLow:okLow, cur:cur, mid:mid, after:after, v1:v1, v0:v0, vR:vR, vLen:vLen};
    })()`);
    ok(bad && !bad.okJump && !bad.okLow && JSON.stringify(bad.after) === JSON.stringify(bad.cur),
      'Ungültige Stepper-Werte verworfen', bad);
    ok(bad && bad.v1 && !bad.v0 && !bad.vR && !bad.vLen, 'validPowBounds: steigend + 20–800 + Länge 5', bad);

    /* Reset → wieder %-Berechnung; FTP wirkt wieder */
    const reset = await b.ev(`(function(){
      clearPowBoundsCustom();
      S.ftp=220; saveS();
      var b220=getPowBounds(220);
      S.ftp=250; saveS();
      var b250=getPowBounds(250);
      renderSettings();
      var resetBtn=document.getElementById('powBoundsReset');
      var stored=load('vt.settings',{});
      var zc=zones([[120,0],[150,0],[300,0]],S.ftp,185);
      return {
        custom:hasCustomPowBounds(),
        b220:b220, b250:b250,
        expect220:powBoundsFromFtp(220),
        expect250:powBoundsFromFtp(250),
        resetDis:!!(resetBtn&&resetBtn.disabled),
        hasKey:Object.prototype.hasOwnProperty.call(stored,'powBounds'),
        zp:zc.p
      };
    })()`);
    ok(reset && !reset.custom && !reset.hasKey && reset.resetDis,
      'Reset löscht eigene Grenzen', reset);
    ok(reset && JSON.stringify(reset.b220) === JSON.stringify(reset.expect220) &&
      JSON.stringify(reset.b250) === JSON.stringify(reset.expect250),
      'Nach Reset folgt FTP wieder', reset);

    /* Reload-Persistenz */
    await b.ev(`(function(){
      S.ftp=220; S.powBounds=[110,150,190,230,270]; saveS();
      return true;
    })()`);
    await b.nav(U, 1800);
    const persist = await b.ev(`(function(){
      show('settings');
      renderSettings();
      var b=getPowBounds(S.ftp);
      var stored=load('vt.settings',{}).powBounds;
      var z=pZone(109)[0]+','+pZone(110)[0]+','+pZone(270)[0];
      var zc=zones([[109,0],[110,0],[269,0],[270,0]],S.ftp,185);
      return {custom:hasCustomPowBounds(), b:b, stored:stored, z:z, zp:zc.p,
        ranges:(document.getElementById('setPowRanges')||{}).textContent||''};
    })()`);
    ok(persist && persist.custom && JSON.stringify(persist.b) === '[110,150,190,230,270]',
      'Nach Reload: eigene Grenzen geladen', persist);
    ok(persist && persist.z === '1,2,6' && persist.zp && persist.zp[0] === 1 && persist.zp[1] === 1 && persist.zp[4] === 1 && persist.zp[5] === 1,
      'pZone/zones() nach Reload mit Custom', persist);
    ok(persist && /Z1 unter 110/.test(persist.ranges) && /Z6 ab 270/.test(persist.ranges),
      'Ranges-Text nach Reload', persist);

    /* Import behält gültige powBounds; Pulsgrenzen bleiben unabhängig */
    const imp = await b.ev(`(function(){
      var bak={app:'IndoorWatt',schema:1,version:'0.16.118',exportedAt:new Date().toISOString(),data:{
        'vt.settings':JSON.stringify({weight:75,bike:9,ftp:220,maxhr:185,powBounds:[115,155,195,235,275],hrBounds:[110,128,146,164],weekGoalMin:180,pwAvg:3,drinkMin:15,autoPause:5,kit:'orange',diff:50,bots:5,botlvl:1,sound:1,ghost:1,roll:1})
      }};
      importData(JSON.stringify(bak));
      return {
        customP:hasCustomPowBounds(), bP:getPowBounds(S.ftp), storedP:load('vt.settings',{}).powBounds,
        customH:hasCustomHrBounds(), bH:getHrBounds(S.maxhr)
      };
    })()`);
    ok(imp && imp.customP && JSON.stringify(imp.bP) === '[115,155,195,235,275]',
      'Import behält gültige powBounds', imp);
    ok(imp && imp.customH && JSON.stringify(imp.bH) === '[110,128,146,164]',
      'Import behält hrBounds neben powBounds', imp);

    await b.close();
    web.close();
    console.log('\n' + (fails ? fails + ' FAIL von ' + n : 'Alle ' + n + ' OK'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(1);
  }
})();
