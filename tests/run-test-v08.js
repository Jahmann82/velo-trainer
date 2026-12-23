// v0.8-Test: Statistik (Power-Kurve, FTP-Verlauf, CTL/ATL/TSB, Wochen, Pulszonen), Audio (Töne, Hysterese, Sprache), Auto-FTP-Vorschlag
const { spawn } = require('child_process'); const fs = require('fs');
const OUT = __dirname + '/../tests/shots'; const sleep = ms => new Promise(r => setTimeout(r, ms));
const errors = [], res = {}, fail = [];
const ok = (name, cond, info) => { if (!cond) fail.push(name + (info !== undefined ? ' ' + JSON.stringify(info).slice(0, 300) : '')); };
(async () => {
  const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9346', '--user-data-dir=/tmp/vt-chrome-v08-' + Date.now(), '--window-size=1920,1080', '--autoplay-policy=no-user-gesture-required', 'about:blank'], { stdio: 'ignore' });
  let list; for (let i = 0; i < 40; i++) { try { list = await (await fetch('http://127.0.0.1:9346/json')).json(); if (list.length) break; } catch (e) {} await sleep(250); }
  const page = list.find(p => p.type === 'page'); const ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = ev => { const m = JSON.parse(ev.data); if (m.id && pend[m.id]) { pend[m.id](m); delete pend[m.id]; }
    if (m.method === 'Runtime.exceptionThrown') errors.push('EXC ' + JSON.stringify(m.params.exceptionDetails).slice(0, 400));
    if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push(m.params.args.map(a => a.value ?? a.description).join(' ')); };
  const send = (method, params = {}) => new Promise(r => { const i = ++id; pend[i] = r; ws.send(JSON.stringify({ id: i, method, params })); });
  const ev = async (x) => { const r = await send('Runtime.evaluate', { expression: x, returnByValue: true, awaitPromise: true }); if (r.result.exceptionDetails) throw new Error(x.slice(0, 80) + ' -> ' + JSON.stringify(r.result.exceptionDetails).slice(0, 400)); return r.result.result.value; };
  const shot = async (n) => { const r = await send('Page.captureScreenshot', { format: 'png' }); fs.writeFileSync(OUT + '/' + n + '.png', Buffer.from(r.result.data, 'base64')); };
  const nav = async (q) => { await send('Page.navigate', { url: 'http://localhost:8765/index.html' + q }); await sleep(1800); };
  await send('Runtime.enable'); await send('Page.enable'); await send('DOM.enable');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await nav('?sim=1&auto=1'); await ev('localStorage.clear();true'); await nav('?sim=1&auto=1');
  res.version = await ev("document.querySelector('#home p').textContent"); ok('version', /v0\.(8|9|1[0-9])|v[1-9]\./.test(res.version), res.version);
  // Statistik leer
  await ev("VT.show('stats');true"); await sleep(400); res.emptyStats = await ev("document.getElementById('stKpi').innerText"); await shot('v08-stats-empty');
  // Testdaten: 40 Fahrten über 100 Tage
  const seed = "(()=>{const now=Date.now(),rides=[];for(let i=0;i<40;i++){const d=new Date(now-(100-i*2.5)*864e5-3600e3);const r={id:'s'+i,date:d.toISOString(),route:'Test',mode:'free',t:3000+(i%4)*900,dist:28000+i*300,tss:40+(i%5)*15,avgP:180,np:190,elev:300,ftpAt:i<20?210:(i<32?225:232),ftpTest:i===20||i===32,best:{p5:600+i*3,p60:350+i,p300:270+Math.round(i*.5),p1200:228+Math.round(i*.6),p3600:i%4===3?212+i:0},zones:{p:[1,2,3,4,5,6],h:[600,1200,900,500,100+i]}};rides.unshift(r)}localStorage.setItem('vt.rides',JSON.stringify(rides));localStorage.removeItem('vt.ftpHist');localStorage.removeItem('vt.stats');return rides.length})()";
  await ev(seed); await nav('?sim=1&auto=1');
  const rides = await ev("load('vt.rides',[])");
  const sd = await ev("VT.statsData()");
  // unabhängige Nachrechnung
  const now = new Date(), cut = now.getTime() - 42 * 864e5, keys = ['p5', 'p60', 'p300', 'p1200', 'p3600'];
  const pcAll = keys.map(k => Math.max(...rides.map(r => r.best[k] || 0))), pc6 = keys.map(k => Math.max(0, ...rides.filter(r => new Date(r.date).getTime() >= cut).map(r => r.best[k] || 0)));
  ok('pcAll', JSON.stringify(pcAll) === JSON.stringify(sd.pcAll), [pcAll, sd.pcAll]); ok('pc6', JSON.stringify(pc6) === JSON.stringify(sd.pc6), [pc6, sd.pc6]);
  const dk = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const tssBy = {}; rides.forEach(r => { const k = dk(new Date(r.date)); tssBy[k] = (tssBy[k] || 0) + r.tss; });
  let c = 0, a = 0, tsb = 0; const old = new Date(Math.min(...rides.map(r => new Date(r.date).getTime()), now.getTime() - 90 * 864e5)); old.setHours(12, 0, 0, 0); const end = new Date(now); end.setHours(12, 0, 0, 0);
  for (const d = new Date(old); d <= end; d.setDate(d.getDate() + 1)) { const t = tssBy[dk(d)] || 0; tsb = c - a; c = c + (t - c) / 42; a = a + (t - a) / 7; }
  res.load = { ctl: +sd.now.ctl.toFixed(2), atl: +sd.now.atl.toFixed(2), tsb: +sd.now.tsb.toFixed(2), ref: [+c.toFixed(2), +a.toFixed(2), +tsb.toFixed(2)], days: sd.load.length };
  ok('ctl/atl/tsb', Math.abs(c - sd.now.ctl) < .01 && Math.abs(a - sd.now.atl) < .01 && Math.abs(tsb - sd.now.tsb) < .01, res.load); ok('90 Tage', sd.load.length === 90);
  const m = new Date(now); m.setHours(0, 0, 0, 0); m.setDate(m.getDate() - ((m.getDay() + 6) % 7)); const w0 = rides.filter(r => new Date(r.date) >= m);
  res.week = { app: sd.weeks[11], ref: { n: w0.length, tss: w0.reduce((s, r) => s + r.tss, 0) } }; ok('Woche', sd.weeks[11].n === w0.length && sd.weeks[11].tss === res.week.ref.tss, res.week); ok('12 Wochen', sd.weeks.length === 12);
  const ws0 = new Date(sd.weeks[0].start + 'T00:00:00'); const inW = rides.filter(r => new Date(r.date) >= ws0); res.weeksTotal = { app: sd.weeks.reduce((s, w) => s + w.tss, 0), ref: inW.reduce((s, r) => s + r.tss, 0), n: inW.length };
  ok('Wochensummen gesamt', res.weeksTotal.app === res.weeksTotal.ref && res.weeksTotal.n > 5, res.weeksTotal);
  const hr6 = [0, 1, 2, 3, 4].map(i => rides.filter(r => new Date(r.date).getTime() >= cut).reduce((s, r) => s + r.zones.h[i], 0)); ok('Pulszonen', JSON.stringify(hr6) === JSON.stringify(sd.hr6), [hr6, sd.hr6]);
  res.ftpHist = sd.ftp.map(p => p.ftp + '/' + p.src); ok('FTP-Verlauf', sd.ftp.length >= 3 && sd.ftp.some(p => p.src === 'Rampentest'), res.ftpHist);
  res.sug = sd.sug; ok('Vorschlag Statistik', sd.sug === Math.round(pc6[3] * .95), [sd.sug, pc6[3]]);
  await ev("VT.show('stats');true"); await sleep(600); await shot('v08-stats-tv');
  res.statsKpi = await ev("document.getElementById('stKpi').innerText");
  res.statsFit = await ev("(async()=>{const s=document.getElementById('stats');s.scrollTop=0;for(let i=0;i<20;i++){moveFocus('down');await new Promise(r=>setTimeout(r,150))}const o={rest:s.scrollHeight-s.clientHeight-s.scrollTop};s.scrollTop=0;return o})()"); ok('Statistik: per Pfeiltasten bis ans Ende erreichbar auf TV (1080p)', res.statsFit.rest <= 5, res.statsFit);
  res.statsDpad = await ev('VT.dpadCover()'); ok('D-Pad Statistik', res.statsDpad.reached === res.statsDpad.n, res.statsDpad);
  res.canvasInk = await ev("['stPC','stLoad','stFTP','stWeek','stHR'].map(id=>{const c=document.getElementById(id),d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;let n=0;for(let i=3;i<d.length;i+=16)if(d[i]>0)n++;return id+':'+c.width+'x'+c.height+':'+n})");
  ok('Charts gezeichnet', res.canvasInk.every(s => +s.split(':')[2] > 200), res.canvasInk);
  // FTP-Vorschlag auf der Statistikseite übernehmen
  res.statsSugBtn = await ev("!!document.getElementById('stFtpOk')");
  // TV-Modus
  await nav('?sim=1&auto=1&tv=1'); await ev("VT.show('stats');true"); await sleep(600); await shot('v08-stats-tvmode');
  res.tvFit = await ev("(async()=>{const s=document.getElementById('stats');s.scrollTop=0;for(let i=0;i<20;i++){moveFocus('down');await new Promise(r=>setTimeout(r,150))}const o={rest:s.scrollHeight-s.clientHeight-s.scrollTop};s.scrollTop=0;return o})()"); ok('TV-Modus: per Pfeiltasten bis ans Ende erreichbar', res.tvFit.rest <= 5, res.tvFit);
  // Handy
  await send('Emulation.setDeviceMetricsOverride', { width: 412, height: 891, deviceScaleFactor: 2.6, mobile: true });
  await nav('?sim=1&auto=1'); await ev("VT.show('stats');true"); await sleep(600); await shot('v08-stats-phone1');
  res.phoneOverflow = await ev("document.documentElement.scrollWidth>innerWidth+2||document.getElementById('stats').scrollWidth>innerWidth+2"); ok('Handy ohne Querscrollen', !res.phoneOverflow);
  await ev("document.getElementById('stWeek').scrollIntoView();true"); await sleep(300); await shot('v08-stats-phone2');
  await send('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  await nav('?sim=1&auto=1');
  // Audio: Hysterese (Einheit)
  res.hyst = await ev("(()=>{VT.CUEH.on=0;VT.CUEH.n=0;const seq=[-26,-19,-22,-18,-21,-15,-9,-30,-19,-23,-17];const out=seq.map(d=>VT.cueHyst(d,200));let raw=0,prev=0;seq.forEach(d=>{const r=Math.abs(d)>20?1:0;if(r&&!prev)raw++;prev=r});return {out:out.join(''),switches:VT.CUEH.n,ohneHysterese:raw}})()");
  ok('Hysterese', res.hyst.switches === 2 && res.hyst.ohneHysterese > res.hyst.switches, res.hyst);
  // Audio im Workout: Countdown-Töne + Sprachansagen
  await ev("window.__spoken=[];try{speechSynthesis.speak=function(u){window.__spoken.push(u.text)}}catch(e){}VT.S.voice=1;VT.S.vol=6;VT.S.sound=1;VT.S.ftp=220;VT.AUD.log.length=0;VT.AUD.say.length=0;sim.on=true;VT.startRide({mode:'erg',route:'coast'});R.cd=0;R.wo={def:{name:'T',steps:[{d:70,p:.6,l:'Einfahren'},{d:40,p:1,l:'Intervall'},{d:30,p:.5,l:'Locker'}]},i:0,t:0,ok:0,n:0,done:false,beeped:0,el:0};VT.setTS(10);true");
  await sleep(15500); await ev('VT.setTS(1);true');
  res.voice = await ev("VT.AUD.say.map(s=>s.t)"); res.spoken = await ev('window.__spoken'); res.ticks = await ev("VT.AUD.log.filter(l=>l.f===660).length");
  ok('Ansage 30 s', res.voice.some(t => t === 'Noch 30 Sekunden, dann 220 Watt'), res.voice); ok('Ansage Schritt', res.voice.some(t => t === 'Intervall, 220 Watt, 40 Sekunden'), res.voice);
  ok('Ansage fertig', res.voice.some(t => /Workout geschafft/.test(t)), res.voice); ok('Countdown-Töne', res.ticks >= 6, res.ticks);
  res.voiceEngine = await ev("({api:!!window.speechSynthesis,on:VT.AUD.say.filter(s=>s.on).length})");
  await ev('VT.endRide(false);true');
  // Ziel-Watt-Ton: mit cues=1 kommt 'up', mit cues=0 nicht
  for (const cv of [1, 0]) { await ev("VT.S.cues=" + cv + ";VT.AUD.log.length=0;sim.on=true;sim.auto=false;sim.power=100;VT.startRide({mode:'erg',route:'coast'});R.cd=0;R.wo={def:{name:'T',steps:[{d:600,p:1,l:'Hart'}]},i:0,t:0,ok:0,n:0,done:false,beeped:0,el:0};true"); await sleep(10500);
    res['cue' + cv] = await ev("VT.AUD.log.filter(l=>l.sfx==='up').length"); await ev('VT.endRide(false);true'); }
  ok('Ziel-Watt-Ton ein', res.cue1 >= 1, res.cue1); ok('Ziel-Watt-Ton aus', res.cue0 === 0, res.cue0);
  // Lautstärke 0 = stumm
  res.mute = await ev("(()=>{VT.S.vol=0;VT.AUD.log.length=0;VT.sfx('pb');beep(660,.1);const r=VT.AUD.log.map(l=>l.on);VT.S.vol=6;return r})()"); ok('stumm', res.mute.every(x => x === false), res.mute);
  // Segment-Töne
  res.seg = await ev("new Promise(r=>{VT.AUD.log.length=0;VT.S.cues=1;sim.power=250;VT.startRide({mode:'free',route:'coast'});R.cd=0;const g=(SEGS.coast||[])[0];if(!g){r('kein Segment');return}R.dist=R.s=R.prevS=g.a-2;R.v=12;VT.setTS(10);setTimeout(()=>{R.dist=R.s=R.prevS=g.b-2;setTimeout(()=>{VT.setTS(1);const l=VT.AUD.log.filter(x=>x.sfx).map(x=>x.sfx);VT.endRide(false);r({sfx:l,say:VT.AUD.say.slice(-3).map(s=>s.t)})},1500)},1500)})");
  ok('Segment-Töne', Array.isArray(res.seg.sfx) && res.seg.sfx.includes('seg') && res.seg.sfx.includes('pb'), res.seg);
  // Auto-FTP-Vorschlag nach der Fahrt
  const RIDE = (w, min) => "(()=>{VT.startRide({mode:'free',route:'coast'});R.cd=0;const n=" + min + "*60;R.samples=[];for(let i=0;i<n;i++)R.samples.push([" + w + ",140,88,32,i*9,5,50]);R.t=n;R.dist=n*9;VT.endRide(true);return true})()";
  await ev("VT.S.ftp=220;saveS();localStorage.removeItem('vt.ftpDecl');true"); await ev(RIDE(262, 25)); await sleep(1200);
  res.sug1 = await ev("({card:!!document.getElementById('ftpSug'),txt:(document.getElementById('ftpSug')||{}).innerText,ftp:VT.S.ftp,focus:document.activeElement&&document.activeElement.textContent})");
  ok('Vorschlag erscheint', res.sug1.card && /249 W/.test(res.sug1.txt), res.sug1); ok('nicht automatisch', res.sug1.ftp === 220, res.sug1.ftp); ok('Fokus auf Fertig', res.sug1.focus === 'Fertig', res.sug1.focus);
  await shot('v08-ftp-suggest');
  await ev("document.getElementById('ftpSugOk').click();true"); await sleep(300);
  res.sug1after = await ev("({ftp:VT.S.ftp,last:VT.ftpHist().slice(-1)[0]})"); ok('übernommen', res.sug1after.ftp === 249 && res.sug1after.last.src === '20-min', res.sug1after);
  await ev(RIDE(255, 25)); await sleep(800); res.sug2 = await ev("!!document.getElementById('ftpSug')"); ok('kein Vorschlag ohne Steigerung', res.sug2 === false);
  await ev("VT.S.ftp=200;saveS();true"); await ev(RIDE(262, 25)); await sleep(800); res.sug3 = await ev("!!document.getElementById('ftpSug')");
  await ev("document.getElementById('ftpSugNo').click();true"); await sleep(300); res.decl = await ev("({decl:load('vt.ftpDecl',0),card:!!document.getElementById('ftpSug'),ftp:VT.S.ftp})");
  ok('Nein danke', res.sug3 && res.decl.decl === 249 && !res.decl.card && res.decl.ftp === 200, res.decl);
  await ev(RIDE(262, 25)); await sleep(800); res.sug4 = await ev("!!document.getElementById('ftpSug')"); ok('kein erneutes Nachfragen', res.sug4 === false);
  await ev(RIDE(300, 10)); await sleep(800); res.sugShort = await ev("!!document.getElementById('ftpSug')"); ok('unter 20 min kein Vorschlag', res.sugShort === false);
  res.p3600 = await ev("(()=>{VT.startRide({mode:'free',route:'coast'});R.cd=0;const n=3700;R.samples=[];for(let i=0;i<n;i++)R.samples.push([200,140,88,32,i*9,5,50]);R.t=n;R.dist=n*9;VT.endRide(true);return window.lastRide.best.p3600})()"); ok('60-min-Bestwert', res.p3600 === 200, res.p3600);
  res.ridesCap = await ev("(()=>{const r=load('vt.rides',[]);const big=[];for(let i=0;i<60;i++)big.push(Object.assign({},r[0],{id:'c'+i}));localStorage.setItem('vt.rides',JSON.stringify(big));VT.startRide({mode:'free',route:'coast'});R.cd=0;R.t=100;R.samples=[[100,0,80,20,10,1,0]];VT.endRide(true);return load('vt.rides',[]).length})()"); ok('Verlauf > 50 Fahrten', res.ridesCap === 61, res.ridesCap);
  // Einstellungen: Audio-Zeilen + D-Pad
  await ev("VT.show('settings');true"); await sleep(300); res.setTxt = await ev("document.getElementById('setRows').innerText.replace(/\\n/g,' ')");
  ok('Audio-Einstellungen', /Lautstärke/.test(res.setTxt) && /Sprachansagen/.test(res.setTxt) && /Ziel-Watt/.test(res.setTxt) && /Töne/.test(res.setTxt), res.setTxt.slice(0, 200));
  res.setDpad = await ev('VT.dpadCover()'); ok('D-Pad Einstellungen', res.setDpad.reached === res.setDpad.n, res.setDpad);
  await ev("VT.show('home');true"); await sleep(300); res.homeDpad = await ev('VT.dpadCover()'); ok('D-Pad Start', res.homeDpad.reached === res.homeDpad.n, res.homeDpad);
  res.errors = errors; ok('keine JS-Fehler', !errors.length, errors); res.fail = fail;
  fs.writeFileSync(OUT + '/v08-result.json', JSON.stringify(res, null, 1)); console.log(JSON.stringify(res, null, 1)); console.log(fail.length ? 'FEHLGESCHLAGEN: ' + fail.join(' | ') : 'ALLE OK');
  ws.close(); chrome.kill(); process.exit(fail.length ? 1 : 0);
})().catch(e => { console.log('FEHLER', e.message, JSON.stringify(res).slice(0, 3000), errors); process.exit(1); });
