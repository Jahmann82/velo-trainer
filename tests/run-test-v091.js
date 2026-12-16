// v0.9.1-Test: ANT+-Schlüssel null, Hinweis, lokale Eingabe, Version
const { spawn } = require('child_process');
const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], fail = [], res = {};
const ok = (n, c, i) => { console.log((c ? '  ok  ' : '  FEHLER  ') + n + (i !== undefined ? ' ' + JSON.stringify(i) : '')); if (!c) fail.push(n); };
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9351', '--user-data-dir=/tmp/vt-chrome-v091-' + Date.now(), '--window-size=1280,800', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9351/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 300));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 300)); return r.result.result.value; };
  const nav = async (q) => { await send('Page.navigate', { url: 'http://localhost:8765/index.html' + q }); await sleep(1800); };
  await send('Runtime.enable'); await send('Page.enable');
  await nav(''); await ev('localStorage.clear();true'); await nav('');
  const VER = await ev('VERSION');
  ok('Versionsanzeige = VERSION', (await ev("document.querySelector('#home p').textContent")).includes(VER), VER);
  ok('VERSION passt zu sw.js', new RegExp("VERSION = '" + VER.slice(1).replace(/\./g, '\\.') + "(\\.0)?'").test(await (await fetch('http://localhost:8765/sw.js')).text()), VER);
  ok('ANT_NETWORK_KEY ist null', await ev('ANT_NETWORK_KEY === null'));
  ok('antKey() ohne Eintrag null', await ev('antKey() === null'));
  await ev("show('sensors');true"); await sleep(300);
  res.hint = await ev("(document.getElementById('antKeyHint')||{}).textContent||''");
  ok('Hinweis auf Sensoren-Seite', /Sensoren → 🔬 Diagnose/.test(res.hint), res.hint);
  await ev("document.querySelector('[data-antbtn]').click();true"); await sleep(300);
  res.toast = await ev("document.getElementById('toast').textContent");
  ok('Toast beim Verbinden ohne Schlüssel', /schlüssel fehlt/i.test(res.toast), res.toast);
  await ev("show('diag');true"); await sleep(300);
  ok('Eingabefeld in Diagnose', await ev("!!document.getElementById('antKeyIn')"));
  res.state0 = await ev("document.getElementById('antKeyState').textContent");
  ok('Status «nicht eingetragen»', /nicht eingetragen/.test(res.state0), res.state0);
  await ev("document.getElementById('antKeyIn').value='01 02';document.getElementById('antKeySave').click();true");
  ok('ungültige Eingabe abgelehnt', await ev("localStorage.getItem('vt.antkey') === null"));
  // Testwert, nicht der echte Schlüssel
  await ev("document.getElementById('antKeyIn').value='01 02 03 04 05 06 07 08';document.getElementById('antKeySave').click();true"); await sleep(200);
  res.stored = await ev("localStorage.getItem('vt.antkey')");
  ok('Schlüssel lokal gespeichert', res.stored === '[1,2,3,4,5,6,7,8]', res.stored);
  ok('antKey() liefert Eintrag', await ev("JSON.stringify(antKey())") === '[1,2,3,4,5,6,7,8]');
  ok('Status «gespeichert»', /gespeichert/.test(await ev("document.getElementById('antKeyState').textContent")));
  await nav('');
  ok('nach Neuladen weiter vorhanden', await ev("JSON.stringify(antKey())") === '[1,2,3,4,5,6,7,8]');
  await ev("show('sensors');true"); await sleep(300);
  ok('Hinweis weg nach Eintrag', await ev("!document.getElementById('antKeyHint')"));
  const sw = await (await fetch('http://localhost:8765/sw.js')).text();
  ok('keine JS-Fehler', errors.length === 0, errors);
  await ev('localStorage.clear();true');
  console.log(fail.length ? 'FEHLER: ' + fail.join(', ') : 'ALLE OK');
  chrome.kill(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
