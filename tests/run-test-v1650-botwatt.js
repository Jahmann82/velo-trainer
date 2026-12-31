// v0.16.50: Bot-Gegner in realistischen Trainingswatt (leicht/mittel/stark), W/kg in der Fahrerliste, Layout Desktop/Handy/Querformat
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');
const REPO = process.env.REPO || path.resolve(__dirname, '..');
const PW = +(process.env.PORT_WEB || 8833);
let fails = 0, n = 0; const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const web = http.createServer((q, s) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  fs.readFile(path.join(REPO, f), (e, d) => { if (e) { s.writeHead(404); return s.end(); }
    s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' }); s.end(d); }); });
const U = 'http://localhost:' + PW + '/index.html?sim=1&wiz=0';
async function navReady(b) {
  await b.nav(U, 400);
  for (let i = 0; i < 40; i++) {
    try { if (await b.ev("typeof S!=='undefined'&&typeof startRide==='function'&&document.readyState==='complete'")) return; } catch (e) {}
    await sleep(250);
  }
  throw new Error('App nicht bereit nach Navigation');
}
const SIM = "(function(lvl,ftp,route,bots){S.botlvl=lvl;S.ftp=ftp;S.bots=bots;S.ghost=0;startRide({mode:'free',route:route});R.cd=0;sim.power=100;\n var all=0,cnt=0,mx=0;\n for(var k=0;k<12000;k++){simFeed(.1);rideStep(.1);if(R.t>60){R.bots.forEach(function(b){all+=b.p;cnt++;if(b.p>mx)mx=b.p})}}\n return {bases:R.bots.map(function(b){return b.base}),avg:cnt?all/cnt:0,max:mx,lvl:S.botlvl}})";
const CHECK = "(function(){var hb=document.getElementById('hBots'),hr=hb.getBoundingClientRect(),iss=[];\n var vis=function(el){var s=getComputedStyle(el);if(s.display==='none'||s.visibility==='hidden'||+s.opacity===0)return false;var r=el.getBoundingClientRect();return r.width>0&&r.height>0};\n var ov=function(a,b){return a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1};\n if(!vis(hb))iss.push('Fahrerliste nicht sichtbar');\n document.querySelectorAll('#ride .hud, #ride .tile, #ride button, #prof, #hSeg, #climbHud, #hWo').forEach(function(el){if(el===hb||hb.contains(el)||el.contains(hb))return;if(!vis(el))return;if(ov(hr,el.getBoundingClientRect()))iss.push('überlappt '+(el.id||el.className))});\n if(hr.right>innerWidth+1||hr.left<-1||hr.bottom>innerHeight+1||hr.top<-1)iss.push('ausserhalb');\n var rows=0,wkg=0;hb.querySelectorAll('.b').forEach(function(row){if(!vis(row))return;rows++;if(row.querySelector('.pw50 small'))wkg++;\n  var ch=[].slice.call(row.children).filter(vis);for(var i=0;i<ch.length;i++){for(var j=i+1;j<ch.length;j++)if(ov(ch[i].getBoundingClientRect(),ch[j].getBoundingClientRect()))iss.push('Zellen überlappen');\n   if(ch[i].scrollWidth>ch[i].clientWidth+1)iss.push('abgeschnitten: '+ch[i].innerText)}\n  row.querySelectorAll('small,b').forEach(function(s){if(s.scrollWidth>s.clientWidth+1)iss.push('abgeschnitten: '+s.innerText);var q=s.getBoundingClientRect();if(q.right>hr.right+1)iss.push('ragt raus: '+s.innerText)});});\n if(hb.scrollWidth>hb.clientWidth+1)iss.push('Liste horizontal abgeschnitten');\n return {iss:iss,rows:rows,wkg:wkg}})()";
(async () => {
  await new Promise(r => web.listen(PW, '127.0.0.1', r));
  const html = fs.readFileSync(path.join(REPO, 'index.html'), 'utf8'), sw = fs.readFileSync(path.join(REPO, 'sw.js'), 'utf8');
  console.log('== Version & Regeln ==');
  var mIdx = html.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/VERSION\s*=\s*'(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.50')), 'Version ab v0.16.50 und synchron in index.html & sw.js (' + (mIdx && mIdx[1]) + ')');
  ok(html.includes('var ANT_NETWORK_KEY=null;'), 'ANT_NETWORK_KEY=null');
  ok(!html.includes('\u00df'), 'index.html ohne Eszett');
  try { require('child_process').execFileSync('node', ['build.js', '--check'], { cwd: REPO }); ok(true, 'index.html passt zu src/'); } catch (e) { ok(false, 'index.html passt zu src/'); }

  const b = await launch(9576, { w: 1280, h: 720 });
  await b.size(1280, 720); await navReady(b);
  console.log('== Bot-Watt je Stufe (Küstenrunde, 20 min simuliert, 8 Bots) ==');
  const tgt = { 0: { lo: 70, hi: 100, avgLo: 72, avgHi: 95, cap: 115 }, 1: { lo: 85, hi: 120, avgLo: 90, avgHi: 110, cap: 150 }, 2: { lo: 120, hi: 160, avgLo: 120, avgHi: 155, cap: 250 } };
  const names = ['leicht', 'mittel', 'stark'];
  for (const l of [0, 1, 2]) {
    const r = await b.ev(SIM + '(' + l + ",220,'coast',8)"); const t = tgt[l];
    console.log('   ' + names[l] + ': Grundwatt ' + r.bases.map(Math.round).join('/') + ' · Schnitt ' + r.avg.toFixed(1) + ' W · Max ' + r.max.toFixed(1) + ' W');
    ok(r.bases.every(x => x >= t.lo && x <= t.hi), names[l] + ': Grundwatt im Bereich ' + t.lo + '–' + t.hi + ' W', r.bases);
    ok(r.avg >= t.avgLo && r.avg <= t.avgHi, names[l] + ': Schnitt ' + r.avg.toFixed(1) + ' W im Ziel ' + t.avgLo + '–' + t.avgHi + ' W');
    ok(r.max <= t.cap + 1e-6, names[l] + ': Maximum ' + r.max.toFixed(1) + ' W <= ' + t.cap + ' W');
  }
  console.log('== Unabhängig von der FTP, Alpenpass, gespeichertes botlvl ==');
  const a1 = await b.ev(SIM + "(1,220,'coast',8)"), a2 = await b.ev(SIM + "(1,350,'coast',8)"), a3 = await b.ev(SIM + "(1,120,'coast',8)");
  ok(JSON.stringify(a1.bases) === JSON.stringify(a2.bases) && JSON.stringify(a1.bases) === JSON.stringify(a3.bases), 'mittel: gleiche Bot-Watt bei FTP 120 / 220 / 350');
  const alp = await b.ev(SIM + "(1,220,'alp',8)"); console.log('   Alpenpass mittel: Schnitt ' + alp.avg.toFixed(1) + ' W · Max ' + alp.max.toFixed(1) + ' W');
  ok(alp.max <= 150 + 1e-6 && alp.avg < 125, 'Alpenpass mittel: Max <= 150 W, Schnitt bleibt im Trainingsbereich', alp);
  await b.ev("localStorage.setItem('vt.settings',JSON.stringify({botlvl:2,bots:5}));true");
  await navReady(b);
  const ld = await b.ev("({lvl:S.botlvl,b:(startRide({mode:'free',route:'coast'}),R.bots.map(function(b){return b.base}))})");
  ok(ld.lvl === 2 && ld.b.every(x => x >= 120 && x <= 160), 'gespeichertes botlvl=2 (stark) wird geladen und ergibt 120–160 W', ld);
  await b.ev("localStorage.removeItem('vt.settings');true"); await navReady(b);

  console.log('== Tempo flach ==');
  const sp = await b.ev("(function(){var o={};[100,150,200].forEach(function(P){var v=0;for(var k=0;k<6000;k++)v=physStep(v,P,S.weight+S.bike,0,1,.1);o[P]=+(v*3.6).toFixed(1)});return o})()");
  console.log('   ' + JSON.stringify(sp));
  ok(sp[100] >= 25 && sp[100] <= 30, '100 W flach: ' + sp[100] + ' km/h (Ziel 25–30)');

  console.log('== W/kg ==');
  const wk = await b.ev("(function(){S.bots=6;S.botlvl=1;S.weight=75;S.ghost=0;startRide({mode:'free',route:'coast'});R.cd=0;sim.power=100;for(var k=0;k<1500;k++)rideStep(.1);updHUD();\n var rows=[].slice.call(document.querySelectorAll('#hBots .b')).map(function(r){return {n:r.children[1].textContent,w:r.querySelector('.pw50 b').textContent,k:r.querySelector('.pw50 small').textContent}});\n var exp={};R.bots.forEach(function(b){exp[b.name]={p:Math.round(b.p),kg:b.bw,mass:b.mass}});var p3=R.pw.length?R.pw.reduce(function(a,b){return a+b},0)/R.pw.length:0;\n return {rows:rows,exp:exp,p3:p3,weight:S.weight}})()");
  let good = wk.rows.length === 7;
  for (const r of wk.rows) {
    const w = parseFloat(r.w), k = parseFloat(r.k);
    if (r.n === 'Du') { if (Math.abs(k - +(wk.p3 / 75).toFixed(1)) > 0.11) good = false; }
    else { const e = wk.exp[r.n]; if (!e || Math.abs(e.mass - e.kg - 8.5) > 1e-6 || Math.abs(k - +(e.p / e.kg).toFixed(1)) > 0.11 || w !== e.p) good = false; }
    if (!/W\/kg$/.test(r.k)) good = false;
  }
  ok(good, 'W/kg stimmt für Du (S.weight) und alle Bots (Körpergewicht ohne Velo)', wk.rows);
  const w2 = await b.ev("(function(){S.weight=60;updHUD();var r=[].slice.call(document.querySelectorAll('#hBots .b')).find(function(r){return r.children[1].textContent==='Du'});var p3=R.pw.length?R.pw.reduce(function(a,b){return a+b},0)/R.pw.length:0;var o={k:r.querySelector('small').textContent,e:(p3/60).toFixed(1)+' W/kg'};S.weight=75;return o})()");
  ok(w2.k === w2.e, 'Du: Profilgewicht 60 kg wird verwendet (' + w2.k + ')', w2);
  const gh = await b.ev("(function(){R.ghost={d:[0,10,20],avgP:150,spd:8};updHUD();var r=[].slice.call(document.querySelectorAll('#hBots .b')).find(function(r){return /Ghost/.test(r.children[1].textContent)});var o=r?r.querySelector('small').textContent:null;R.ghost=null;updHUD();return o})()");
  ok(gh === '2.0 W/kg', 'Ghost: 150 W / 75 kg = 2.0 W/kg', gh);
  const xs = await b.ev("(function(){var o=R.bots[0].name;R.bots[0].name='<img src=x onerror=window.__x=1>';updHUD();var h=document.getElementById('hBots').innerHTML;R.bots[0].name=o;updHUD();return {img:!!document.querySelector('#hBots img'),esc:h.indexOf('&lt;img')>=0}})()");
  ok(!xs.img && xs.esc, 'Bot-Name wird escaped (XSS)', xs);

  console.log('== Layout ==');
  for (const [w, h, mob, name] of [[1280, 720, false, 'Desktop 1280x720'], [390, 844, true, 'Handy 390x844'], [844, 390, true, 'Handy quer 844x390']]) {
    await b.size(w, h, mob ? 2 : 1, mob); await navReady(b);
    await b.ev("S.bots=6;S.botlvl=1;startRide({mode:'free',route:'coast'});R.cd=0;sim.power=100;for(var k=0;k<1500;k++)rideStep(.1);document.getElementById('hBots').classList.add('open');updHUD();true");
    await sleep(1000);
    const c = await b.ev(CHECK);
    /* v0.17.2: Fahrerliste nicht mehr im Fahrt-HUD; W/kg bleibt im DOM für Pause/Tests */
    const hid = await b.ev("(function(){var rows=[].slice.call(document.querySelectorAll('#hBots .b'));return {rows:rows.length,wkg:rows.filter(function(r){return r.querySelector('.pw50 small')}).length}})()");
    ok(hid.rows === 7 && hid.wkg === 7, name + ': 7 Fahrer mit W/kg im HUD-DOM', hid);
    const hidden = await b.ev("(function(){var s=getComputedStyle(document.getElementById('hBots'));return s.display==='none'||s.visibility==='hidden'||+s.opacity===0})()");
    ok(hidden, name + ': Fahrerliste nicht im schlanken Fahrt-HUD');
    await b.ev("document.body.classList.add('hud-focus');true"); await sleep(500);
    const f = await b.ev("(function(){var s=getComputedStyle(document.getElementById('hBots'));return s.visibility==='hidden'||+s.opacity===0||s.display==='none'})()");
    ok(f, name + ': Fokus-HUD blendet die Fahrerliste wie bisher aus');
    await b.ev("document.body.classList.remove('hud-focus');true");
  }
  const errs = b.errors.filter(e => !/favicon/.test(e));
  ok(errs.length === 0, '0 JS-/CSP-Fehler', errs);
  b.close(); web.close();
  console.log((fails ? 'FEHLER ' + fails + ' von ' : 'ALLE ') + n + (fails ? '' : ' bestanden'));
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
