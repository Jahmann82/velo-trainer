// Kleine CDP-Hilfe für Headless-Chrome-Tests/Screenshots
const { spawn, execSync } = require('child_process'); const fs = require('fs');
const sleep = ms => new Promise(r => setTimeout(r, ms));

/* Wartet auf http://127.0.0.1:<port>/json – liefert undefined wenn nie erreichbar. */
async function waitJson(port, tries = 80, sleepMs = 250) {
  let list;
  for (let i = 0; i < tries; i++) {
    try {
      list = await (await fetch('http://127.0.0.1:' + port + '/json')).json();
      if (list && list.length) return list;
    } catch (e) {}
    await sleep(sleepMs);
  }
  return list;
}

/**
 * Startet headless Chrome und verbindet die erste page-Target.
 * Längeres Warten + ein Neustart: frische CI-Runner brauchen manchmal >10s.
 * opts.args: string[] | (attempt)=>string[]  – muss --remote-debugging-port=<port> und about:blank enthalten
 * opts.killPattern: optional pkill -f Muster zwischen Retries (z.B. 'vt-chrome[-]m4')
 */
async function openChrome(port, opts = {}) {
  const attempts = opts.attempts == null ? 2 : opts.attempts;
  const tries = opts.tries == null ? 80 : opts.tries;
  let chrome, list, chromeErr = '';
  for (let attempt = 0; attempt < attempts; attempt++) {
    chromeErr = '';
    const args = typeof opts.args === 'function' ? opts.args(attempt) : (opts.args || [
      '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
      '--remote-debugging-port=' + port,
      '--user-data-dir=/tmp/vt-cdp-' + port + '-' + Date.now() + '-' + attempt,
      '--window-size=1920,1080', 'about:blank'
    ]);
    chrome = spawn('google-chrome', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    chrome.stderr.on('data', d => { chromeErr += d; if (chromeErr.length > 4000) chromeErr = chromeErr.slice(-4000); });
    list = await waitJson(port, tries);
    if (list && list.length) break;
    try { chrome.kill(); } catch (e) {}
    if (opts.killPattern) { try { execSync('pkill -f ' + opts.killPattern + ' || true'); } catch (e) {} }
    await sleep(400);
  }
  if (!list || !list.length) {
    throw new Error('Chrome Debug-Port ' + port + ' nicht bereit' + (chromeErr ? ': ' + chromeErr.slice(0, 400) : ''));
  }
  const page = list.find(p => p.type === 'page');
  if (!page) throw new Error('Chrome ohne page-Target auf Port ' + port + ': ' + JSON.stringify(list).slice(0, 240));
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  return { chrome, ws, page, list };
}

async function launch(port, opts = {}) {
  const { chrome, ws } = await openChrome(port, {
    args: (attempt) => {
      const args = ['--autoplay-policy=no-user-gesture-required', '--headless=new', '--no-sandbox', '--disable-dev-shm-usage',
        '--remote-debugging-port=' + port, '--user-data-dir=/tmp/vt-cdp-' + port + '-' + Date.now() + '-' + attempt,
        '--window-size=' + (opts.w || 1920) + ',' + (opts.h || 1080)];
      if (opts.gl !== false) args.push('--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist');
      args.push('about:blank');
      return args;
    },
    killPattern: opts.killPattern || ('vt-cdp[-]' + port)
  });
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
/* Numerischer Semver-Vergleich (major.minor.patch), damit 0.16.100 > 0.16.99 gilt */
function verGte(a, b) {
  const pa = String(a || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const pb = String(b || '').replace(/^v/, '').split('.').map(n => parseInt(n, 10) || 0);
  const n = Math.max(pa.length, pb.length, 3);
  for (let i = 0; i < n; i++) {
    const x = pa[i] || 0, y = pb[i] || 0;
    if (x > y) return true;
    if (x < y) return false;
  }
  return true;
}
module.exports = { launch, openChrome, waitJson, sleep, START, verGte };
