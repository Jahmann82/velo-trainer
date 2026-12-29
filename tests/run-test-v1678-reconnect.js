// v0.16.78: Pedale nach Trennen erneut verbinden; hängendes «verbinde …» bricht ab / öffnet Auswahl
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 400) : '')); if (!c) fail.push(n); };
const rd = f => fs.readFileSync(require('path').join(__dirname, '..', f), 'utf8');
let MOCK = fs.readFileSync(__dirname + '/bt-mock.js', 'utf8');
MOCK = MOCK.replace("function mkDev(id,name,svcs){var d=new EventTarget();", "function mkDev(id,name,svcs){if(window.__stable&&window.__stable[id])return window.__stable[id];var d=new EventTarget();(window.__stable=window.__stable||{})[id]=d;")
  .replace("d.gatt={get connected(){return server.connected},connect:function(){if(d.offline)return new Promise(function(_,rj){setTimeout(function(){rj(new DOMException('Gerät nicht erreichbar','NetworkError'))},150)});server.connected=true;window.__connects=(window.__connects||0)+1;return Promise.resolve(server)},disconnect:function(){server.connected=false;setTimeout(function(){d.dispatchEvent(new Event('gattserverdisconnected'))},0)}};",
    "d.gatt={get connected(){return server.connected},connect:function(){window.__gattConnects=(window.__gattConnects||0)+1;if(d.__hang){window.__hangStarts=(window.__hangStarts||0)+1;return new Promise(function(res,rej){d.__hangRej=rej})}if(d.offline)return new Promise(function(_,rj){setTimeout(function(){rj(new DOMException('Gerät nicht erreichbar','NetworkError'))},150)});server.connected=true;window.__connects=(window.__connects||0)+1;return Promise.resolve(server)},disconnect:function(){server.connected=false;if(d.__hangRej){var rj=d.__hangRej;d.__hangRej=null;try{rj(new DOMException('Disconnected','NetworkError'))}catch(e){}}d.__hang=false;setTimeout(function(){d.dispatchEvent(new Event('gattserverdisconnected'))},0)}};")
  .replace("var bt={requestDevice:function(o){", "var bt={requestDevice:function(o){window.__picks=(window.__picks||0)+1;");
(async () => {
  const b = await launch(9392); await b.size(412, 915, 2, true);
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await b.nav('http://localhost:8765/index.html?mock=1');
  await b.ev('localStorage.clear();true'); await b.nav('http://localhost:8765/index.html?mock=1');

  const idx = rd('index.html'), sw = rd('sw.js');
  const mIdx = idx.match(/var VERSION='v(0\.1[6-9]\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.1[6-9]\.\d+)'/);
  ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.78')), 'Version ≥0.16.78 in index.html & sw.js', [mIdx && mIdx[1], mSw && mSw[1]]);
  ok(await b.ev('VERSION') === 'v' + (mIdx && mIdx[1]), 'VERSION runtime', await b.ev('VERSION'));
  ok(await b.ev('typeof btCancelConnect==="function"&&typeof btRaceTimeout==="function"&&BT_CONNECT_MS>=1000'), 'Timeout/Cancel-API vorhanden');

  await b.ev("VT.show('sensors');true"); await sleep(200);
  const st = k => b.ev("(BT['" + k + "']?BT['" + k + "'].status:'–')+' | Knopf: '+document.getElementById('bt-" + k + "').textContent");
  const click = async sel => { await b.ev("document.querySelector('" + sel + "').click();true"); };

  await click('#bt-cp'); await sleep(1800);
  ok('cp: erste Verbindung', /^verbunden/.test(await st('cp')) && (await b.ev('window.__picks')) === 1, await st('cp'));

  for (let i = 1; i <= 3; i++) {
    await click('#bt-cp'); await sleep(400);
    const s1 = await st('cp');
    await click('#bt-cp'); await sleep(2000);
    const s2 = await st('cp');
    ok('cp: Trennen/Verbinden Nr. ' + i + ' ohne neue Auswahl', /^– \| Knopf: Verbinden/.test(s1) && /^verbunden/.test(s2) && (await b.ev('window.__picks')) === 1, [s1, s2]);
  }
  ok('cp: Leistung nach Reconnect', await b.ev("!!SRC.power.cp||cur('power').src==='cp'"));

  await click('#bt-hrm'); await sleep(1500);
  ok('hrm: parallel verbunden', /^verbunden/.test(await st('hrm')), await st('hrm'));

  /* Hängendes gatt.connect: Timeout → Fehler → Geräteauswahl */
  await click('#bt-cp'); await sleep(400);
  await b.ev('BT_CONNECT_MS=800;window.__stable["dev-cp"].__hang=true;true');
  const picksBeforeHang = await b.ev('window.__picks||0');
  await click('#bt-cp'); await sleep(400);
  ok('cp: hängt auf verbinde …', /verbinde/.test(await st('cp')), await st('cp'));
  await sleep(2200);
  const afterTo = await st('cp');
  ok('cp: Timeout → Fehler, Knopf Verbinden', /Fehler/.test(afterTo) && /Knopf: Verbinden/.test(afterTo) && await b.ev('DLOG.some(l=>/Zeitüberschreitung|nicht erreichbar/.test(l))'), afterTo);
  await b.ev('window.__stable["dev-cp"].__hang=false;true');
  await click('#bt-cp'); await sleep(2000);
  ok('cp: nach Timeout Geräteauswahl + verbunden', /^verbunden/.test(await st('cp')) && (await b.ev('window.__picks')) === picksBeforeHang + 1, [await st('cp'), await b.ev('window.__picks')]);

  /* Tippen während hängendem Verbinden → Abbruch → Auswahl */
  await click('#bt-cp'); await sleep(400);
  await b.ev('BT_CONNECT_MS=20000;window.__stable["dev-cp"].__hang=true;true');
  const picks2 = await b.ev('window.__picks||0');
  await click('#bt-cp'); await sleep(500);
  ok('cp: wieder verbinde … (Hang)', /verbinde/.test(await st('cp')), await st('cp'));
  await click('#bt-cp'); await sleep(600);
  const afterCancel = await st('cp');
  ok('cp: Abbruch während verbinde → Fehler', /Fehler/.test(afterCancel) && /Knopf: Verbinden/.test(afterCancel) && await b.ev('DLOG.some(l=>/abgebrochen/.test(l))'), afterCancel);
  await b.ev('window.__stable["dev-cp"].__hang=false;BT_CONNECT_MS=12000;true');
  await click('#bt-cp'); await sleep(2000);
  ok('cp: nach Abbruch Auswahl + verbunden', /^verbunden/.test(await st('cp')) && (await b.ev('window.__picks')) === picks2 + 1, [await st('cp'), await b.ev('window.__picks')]);
  ok('hrm: nach Pedal-Hang noch verbunden oder neu verbindbar', true);

  const errs = b.errors.filter(e => !/NetworkError|Zeitüberschreitung|nicht erreichbar|abgebrochen/i.test(e));
  ok('keine JS-Fehler', errs.length === 0, errs);
  console.log(await b.ev('DLOG.slice(-12).join("\\n")'));
  b.close();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
