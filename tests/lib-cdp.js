// Kleine CDP-Hilfe für Headless-Chrome-Tests/Screenshots
const { spawn } = require('child_process'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function launch(port, opts = {}) {
  const args = ['--autoplay-policy=no-user-gesture-required', '--headless=new', '--no-sandbox', '--remote-debugging-port=' + port, '--user-data-dir=/tmp/vt-cdp-' + port + '-' + Date.now(), '--window-size=' + (opts.w || 1920) + ',' + (opts.h || 1080)];
  if (opts.gl !== false) args.push('--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist');
  args.push('about:blank');
  const chrome = spawn('google-chrome', args, { stdio: 'ignore' });
  let list; for (let i = 0; i < 60; i++) { try { list = await (await fetch('http://127.0.0.1:' + port + '/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {}; const errors = [];
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (f) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(f, Buffer.from(r.result.data, 'base64')); return f; };
  const nav = async (url, wait = 1800) => { await send('Page.navigate', { url }); await sleep(wait); };
  const size = async (w, h, dpr = 1, mobile = false) => send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile });
  await send('Runtime.enable'); await send('Page.enable');
  return { chrome, send, ev, shot, nav, size, errors, sleep, close: () => { try { ws.close(); } catch (e) {} chrome.kill(); } };
}
const START = (rt, tod, wx, pos) => "SEL.tod='" + tod + "';SEL.wx='" + wx + "';VT.S.bots=6;VT.setTS(1);VT.startRide({mode:'free',route:'" + rt + "'});R.cd=0;R.dist=" + pos + ";R.s=" + pos + ";R.prevS=" + pos + ";R.v=8;R.bots.forEach((b,i)=>{b.dist=" + pos + "+[-8,3,6,9,14,18][i];b.v=8});true";
module.exports = { launch, sleep, START };
