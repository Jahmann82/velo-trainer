// v0.14.3-Test: Assistent «Erste Fahrt» – Pedale und Pulsgurt getrennt, Weiter-Knopf live
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs');
const fail = [];
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i).slice(0, 300) : '')); if (!c) fail.push(n); };
const MOCK = fs.readFileSync(__dirname + '/../tests/bt-mock.js', 'utf8');
(async () => {
  const b = await launch(9393); await b.size(412, 915, 2, true);
  await b.send('Page.addScriptToEvaluateOnNewDocument', { source: MOCK });
  await b.nav('http://localhost:8765/index.html?mock=1');
  /* noSelf: sonst blockiert comMaybeGate() den Wizard-Boot (Race mit /api/health auf dem Static-Server) */
  await b.ev("localStorage.clear();localStorage.setItem('vt.com',JSON.stringify({noSelf:true}));true");
  await b.nav('http://localhost:8765/index.html?mock=1&wiz=1');
  /* statt fixer 400 ms: auf Schritt 1 + [data-wz=next] warten (CI/langsame Runner ~5 s) */
  let wiz1 = false;
  for (let i = 0; i < 50; i++) {
    wiz1 = await b.ev("curScreen==='wizard'&&!!document.getElementById('wzStep')&&document.getElementById('wzStep').textContent==='Schritt 1 von 5'&&!!document.querySelector('[data-wz=next]')");
    if (wiz1) break;
    await sleep(100);
  }
  ok('Version v0.14.3', /^v0.1[4-9]\.[0-9]/.test(await b.ev('VERSION')), await b.ev('VERSION'));
  ok('Name IndoorWatt (Titel, Startbild)', (await b.ev('document.title')) === 'IndoorWatt' && /IndoorWatt/.test(await b.ev("document.querySelector('h1').textContent")) && !/Velo-Trainer/.test(await b.ev('document.body.innerText')));
  ok('Manifest-Name IndoorWatt', await b.ev("fetch('manifest.json').then(r=>r.json()).then(m=>m.name==='IndoorWatt'&&m.short_name==='IndoorWatt')"));
  const step = () => b.ev("document.getElementById('wzStep').textContent");
  const nxt = () => b.ev("(function(){var n=document.getElementById('wzNext');return n?n.textContent+'|'+(n.classList.contains('go')?'go':'-'):'kein'})()");
  ok('Assistent offen, Schritt 1 von 5', wiz1 && (await b.ev('curScreen')) === 'wizard' && (await step()) === 'Schritt 1 von 5', await step());
  await b.ev("document.querySelector('[data-wz=next]').click();true"); await sleep(200);
  ok('Schritt 2 von 5: Pedale', (await step()) === 'Schritt 2 von 5' && /Pedale verbinden/.test(await b.ev("document.getElementById('wzBody').textContent")) && !document_hr(await b.ev("!!document.getElementById('wzHr')")));
  ok('ohne Pedale: «Ohne Pedale weiter», nicht primär', (await nxt()) === 'Ohne Pedale weiter ▶|-', await nxt());
  ok('Zurück-Knopf vorhanden', await b.ev("!!document.querySelector('#wzNav [data-wz=prev]')"));
  await b.ev("document.getElementById('wzCp').click();true"); await sleep(1800);
  ok('Pedale verbunden: «Weiter», primär (live)', (await nxt()) === 'Weiter ▶|go', [await nxt(), await b.ev("BT.cp&&BT.cp.status")]);
  await b.ev("document.getElementById('wzCp').click();true"); await sleep(900);
  ok('Pedale getrennt: wieder «Ohne Pedale weiter» (live)', (await nxt()) === 'Ohne Pedale weiter ▶|-', [await nxt(), await b.ev("BT.cp&&BT.cp.status")]);
  await b.ev("BT.cp={name:'Rally',status:'verbinde …'};wzNav143();true");
  ok('beim Verbinden: Status sichtbar', /⏳ Pedale: verbinde/.test(await nxt()), await nxt());
  await b.ev("delete BT.cp;wzNav143();true");
  await b.ev("document.getElementById('wzNext').click();true"); await sleep(200);
  ok('Schritt 3 von 5: Pulsgurt', (await step()) === 'Schritt 3 von 5' && /Pulsgurt verbinden/.test(await b.ev("document.getElementById('wzBody').textContent")), await step());
  ok('ohne Pulsgurt: «Ohne Pulsgurt weiter»', (await nxt()) === 'Ohne Pulsgurt weiter ▶|-', await nxt());
  await b.ev("document.getElementById('wzHr').click();true"); await sleep(1800);
  ok('Pulsgurt verbunden: «Weiter», primär', (await nxt()) === 'Weiter ▶|go', [await nxt(), await b.ev("BT.hrm&&BT.hrm.status")]);
  await b.ev("document.getElementById('wzHr').click();true"); await sleep(900);
  ok('Pulsgurt getrennt: «Ohne Pulsgurt weiter»', (await nxt()) === 'Ohne Pulsgurt weiter ▶|-', await nxt());
  await b.ev("document.querySelector('#wzNav [data-wz=prev]').click();true"); await sleep(200);
  ok('Zurück zu Schritt 2', (await step()) === 'Schritt 2 von 5', await step());
  await b.ev("document.querySelector('[data-wz=next]').click();document.querySelector('[data-wz=next]').click();true"); await sleep(200);
  ok('Schritt 4 von 5: Gewicht/FTP', (await step()) === 'Schritt 4 von 5' && !!(await b.ev("!!document.getElementById('wzFtpEst')")), await step());
  await b.ev("document.querySelector('[data-wz=next]').click();true"); await sleep(200);
  ok('Schritt 5 von 5: Probefahrt', (await step()) === 'Schritt 5 von 5' && await b.ev("!!document.querySelector('[data-wz=trial]')"));
  await b.shot(__dirname + '/../tests/shots/v143-wizard.png');
  const errs = b.errors.filter(e => !/NetworkError|nicht erreichbar/.test(e));
  ok('keine JS-Fehler', errs.length === 0, errs);
  b.close();
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
function document_hr(x) { return x; }
