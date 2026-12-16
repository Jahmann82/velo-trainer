// v0.14.2-Test: Bluetooth mehrfach verbinden/trennen/neu verbinden (Mock mit stabilen Geräteobjekten wie in echtem Chrome), verspätetes Trenn-Ereignis, Protokoll kopieren
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
let MOCK = fs.readFileSync('/workspace/velo-trainer/tests/bt-mock.js', 'utf8');
MOCK = MOCK.replace("function mkDev(id,name,svcs){var d=new EventTarget();", "function mkDev(id,name,svcs){if(window.__stable&&window.__stable[id])return window.__stable[id];var d=new EventTarget();(window.__stable=window.__stable||{})[id]=d;")
 .replace("d.gatt={get connected(){return server.connected},connect:function(){", "d.gatt={get connected(){return server.connected},connect:function(){window.__gattConnects=(window.__gattConnects||0)+1;if(Date.now()-(d.__discAt||0)<250)return Promise.reject(new DOMException('GATT operation already in progress','NetworkError'));")
 .replace("disconnect:function(){server.connected=false;", "disconnect:function(){server.connected=false;d.__discAt=Date.now();")
 .replace("var bt={requestDevice:function(o){", "var bt={requestDevice:function(o){window.__picks=(window.__picks||0)+1;");
const CLIP = "window.__clip=null;window.__clipFail=false;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:function(t){if(window.__clipFail)return Promise.reject(new DOMException('denied','NotAllowedError'));window.__clip=t;return Promise.resolve()}}});";
(async () => {
  const b = await launch(9391); await b.size(412, 915, 2, true);
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK + CLIP });
  await b.nav('http://localhost:8765/index.html?mock=1');
  await b.ev("localStorage.clear();true"); await b.nav('http://localhost:8765/index.html?mock=1');
  ok('Version ab v0.14.2', /^v0.1[4-9].[0-9]/.test(await b.ev('VERSION')), await b.ev('VERSION'));
  await b.ev("VT.show('sensors');true"); await sleep(200);
  const st = k => b.ev("(BT['" + k + "']?BT['" + k + "'].status:'–')+' | Knopf: '+document.getElementById('bt-" + k + "').textContent");
  const click = async sel => { await b.ev("document.querySelector('" + sel + "').click();true"); };
  await click('#bt-cp'); await sleep(1500);
  ok('cp: erste Verbindung über Auswahl', /^verbunden/.test(await st('cp')) && (await b.ev('window.__picks')) === 1, [await st('cp'), await b.ev('window.__picks')]);
  for (let i = 1; i <= 4; i++) {
    await click('#bt-cp'); await sleep(300);
    const s1 = await st('cp');
    await click('#bt-cp'); await sleep(1600);
    const s2 = await st('cp');
    ok('cp: Trennen/Verbinden Nr. ' + i + ' ohne neue Auswahl', /^– \| Knopf: Verbinden/.test(s1) && /^verbunden/.test(s2) && (await b.ev('window.__picks')) === 1, [s1, s2, await b.ev('window.__picks')]);
  }
  ok('cp: Leistung kommt wieder an', await b.ev("cur('power').src==='cp'||!!SRC.power.cp"));
  for (const k of ['hrm', 'csc', 'ftms']) {
    const before = await b.ev('window.__picks');
    await click('#bt-' + k); await sleep(1500);
    let good = /^verbunden/.test(await st(k));
    for (let i = 0; i < 3; i++) { await click('#bt-' + k); await sleep(300); await click('#bt-' + k); await sleep(1600); good = good && /^verbunden/.test(await st(k)); }
    ok(k + ': verbinden + 3x trennen/verbinden', good && (await b.ev('window.__picks')) === before + 1, [await st(k), await b.ev('window.__picks')]);
  }
  await click('#bt-cp'); await sleep(300); await click('#bt-cp');
  await b.ev("setTimeout(function(){LASTDEV.cp._vtExpectDisc=0;LASTDEV.cp.dispatchEvent(new Event('gattserverdisconnected'))},900);true");
  await sleep(2200);
  ok('cp: verspätetes Trenn-Ereignis nach Neuverbinden ignoriert', /^verbunden/.test(await st('cp')), await st('cp'));
  await b.ev("window.__stable['dev-cp'].__drop(false);true"); await sleep(400);
  const sd = await st('cp');
  await sleep(3500);
  ok('cp: Abbruch -> automatisch neu verbunden', /getrennt/.test(sd) && /^verbunden/.test(await st('cp')), [sd, await st('cp')]);
  await b.ev("BT.cp.status='Fehler';updSensorsUI();true"); await sleep(200);
  const sf = await st('cp'); const pf = await b.ev('window.__picks');
  await click('#bt-cp'); await sleep(1800);
  ok('cp: hängender Zustand «Fehler» -> Verbinden klappt (Auswahl)', /Knopf: Verbinden/.test(sf) && /^verbunden/.test(await st('cp')) && (await b.ev('window.__picks')) === pf + 1, [sf, await st('cp')]);
  await click('#bt-cp'); await sleep(300);
  await b.ev("window.__stable['dev-cp'].offline=true;true");
  await click('#bt-cp'); await sleep(2500);
  const so = await st('cp');
  ok('cp: gemerktes Gerät offline -> «Fehler», Knopf «Verbinden», Protokoll erklärt', /Fehler/.test(so) && /Knopf: Verbinden/.test(so) && await b.ev("DLOG.some(l=>/nicht erreichbar/.test(l))"), [so, await b.ev("DLOG.slice(-3)")]);
  await b.ev("window.__stable['dev-cp'].offline=false;true");
  await click('#bt-cp'); await sleep(1800);
  ok('cp: danach über Auswahl wieder verbunden', /^verbunden/.test(await st('cp')), await st('cp'));
  await b.ev("VT.show('diag');true"); await sleep(800);
  ok('Protokoll: Text markierbar (user-select)', await b.ev("getComputedStyle(document.getElementById('diagLog')).userSelect==='text'"));
  await click('#dgCopy'); await sleep(300);
  const c1 = await b.ev("({clip:window.__clip,toast:document.getElementById('toast').textContent})");
  ok('Kopieren über navigator.clipboard', !!c1.clip && /IndoorWatt v0\.1\d\.\d Diagnose/.test(c1.clip) && /Protokoll kopiert/.test(c1.toast), c1);
  await b.ev("window.__clipFail=true;window.__clip=null;window.__exec=null;document.execCommand=function(c){window.__exec=c;return true};true");
  await click('#dgCopy'); await sleep(300);
  const c2 = await b.ev("({exec:window.__exec,toast:document.getElementById('toast').textContent})");
  ok('Kopieren: Fallback execCommand wenn Clipboard verweigert', c2.exec === 'copy' && /Protokoll kopiert/.test(c2.toast), c2);
  await b.shot('/workspace/velo-trainer/tests/shots/v142-diag.png');
  const errs = b.errors.filter(e => !/NetworkError|nicht erreichbar/.test(e));
  ok('keine JS-Fehler', errs.length === 0, errs);
  console.log(await b.ev('DLOG.join("\\n")'));
  b.close();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
