// v0.16.49: Fahrt wiederherstellen, kein Reload während der Fahrt, Server-Absturz, SIGTERM/WAL, Import-XSS, Pausen im Export, Ghost, TV-Scroll
const { launch, sleep } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), net = require('net'), http = require('http'), { spawn } = require('child_process');
const REPO = path.resolve(__dirname, '..'), PS = 8786, PW = 8785;
let fails = 0, n = 0; const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i))); };
const raw = (port, line) => new Promise(r => { let s = ''; const c = net.connect(port, '127.0.0.1', () => c.write(line + ' HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n')); c.on('data', d => s += d); c.on('close', () => r(s.split('\r\n')[0])); c.on('error', () => r('ERR')); });
// Webserver mit umschaltbarer sw.js-Version und langsamem three.js (Erstbesuch: Service Worker wird erst spät fertig)
let build = 'dev', slow = 0;
const web = http.createServer((q, s) => { let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
  setTimeout(() => fs.readFile(path.join(REPO, f), (e, d) => { if (e) { s.writeHead(404); return s.end(); } if (f === '/sw.js') d = String(d).replace("BUILD = 'dev'", "BUILD = '" + build + "'");
    s.writeHead(200, { 'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' }[path.extname(f)] || 'text/plain', 'Cache-Control': 'no-cache' }); s.end(d); }), /three\.module/.test(f) ? slow : 0); });
const RIDE = "VT.S.bots=2;startRide({mode:'free',route:'coast'});R.cd=0;true";
const waitEl = async (b, sel, ms = 8000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    if (await b.ev(`!!document.querySelector(${JSON.stringify(sel)})`)) return true;
    await sleep(100);
  }
  return false;
};
const clickEl = async (b, id) => {
  ok(await waitEl(b, '#' + id), '#' + id + ' bereit');
  await b.ev(`document.getElementById(${JSON.stringify(id)}).click();true`);
};
(async () => {
  console.log('== Server ==');
  const data = fs.mkdtempSync('/tmp/iw1649-'), srv = spawn('node', ['server/server.js'], { cwd: REPO, env: { ...process.env, DATA_DIR: data, PORT: PS, SERVE_APP: '1' }, stdio: 'ignore' });
  let code = null; srv.on('exit', c => code = c); await sleep(900);
  for (const u of ['GET //', 'GET //[', 'GET /\\', 'GET //a:99999/', 'GET /%']) { const l = await raw(PS, u); ok(/ 400 /.test(l), u + ' -> 400', l); }
  ok(code === null && / 200 /.test(await raw(PS, 'GET /api/health')), 'Server lebt nach fehlerhaften Anfragen');
  srv.kill('SIGTERM'); await sleep(800); ok(code === 0 && !fs.existsSync(data + '/community.db-wal'), 'SIGTERM: sauber beendet, kein WAL übrig', code);

  // Backup und Restore wie in server/README.md, nach hartem Abbruch (WAL bleibt liegen)
  const cli = (...x) => require('child_process').execFileSync('node', ['server/server.js', ...x], { cwd: REPO, env: { ...process.env, DATA_DIR: data } }).toString();
  cli('create-invite'); cli('backup', '/tmp/iw1649-b.db'); const s2 = spawn('node', ['server/server.js'], { cwd: REPO, env: { ...process.env, DATA_DIR: data, PORT: PS }, stdio: 'ignore' }); await sleep(900);
  cli('create-invite'); s2.kill('SIGKILL'); await sleep(200); for (const x of ['-wal', '-shm']) fs.rmSync(data + '/community.db' + x, { force: true }); fs.copyFileSync('/tmp/iw1649-b.db', data + '/community.db'); fs.rmSync('/tmp/iw1649-b.db');
  ok(cli('invites').trim().split('\n').length === 1, 'Restore nach Anleitung bringt den gesicherten Stand zurück');

  await new Promise(r => web.listen(PW, '127.0.0.1', r)); const U = 'http://localhost:' + PW + '/index.html?sim=1&auto=1&wiz=0';
  const b = await launch(9561, { w: 1920, h: 1080 });
  console.log('== Erstbesuch: Service Worker übernimmt während der Fahrt ==');
  slow = 6000; await b.nav(U, 1500); await b.ev('window.__mark=1;' + RIDE); await sleep(8000); slow = 0;
  ok(await b.ev('!!navigator.serviceWorker.controller'), 'Service Worker hat übernommen');
  ok(await b.ev('window.__mark===1&&!!R&&R.t>3'), 'Fahrt läuft ohne Neuladen weiter');
  console.log('== Update aus anderem Tab während der Fahrt ==');
  build = 'neu'; await b.ev("navigator.serviceWorker.getRegistration().then(r=>r.update()).then(()=>true)"); await sleep(2500);
  await b.ev("SWR.waiting.postMessage('skipWaiting');true"); await sleep(1500);
  ok(await b.ev('window.__mark===1&&!!R&&updReady===true'), 'Update angewendet, Fahrt läuft weiter, Hinweis vorgemerkt');
  console.log('== Wiederherstellen ==');
  await b.ev("newLap('manuell');for(let i=0;i<900;i++)rideStep(.1);pause(true);true"); await sleep(1500); await b.ev('(async()=>{await Promise.resolve(rsSave());return true})()');
  const a = await b.ev('({id:R.start,t:R.t,d:R.dist,n:R.samples.length,l:R.laps.length})');
  const rec = b.ev("new Promise(r=>{navigator.locks.query().then(q=>r(q.held.map(l=>l.name).join()))})"); ok(/iw-ride-/.test(await rec), 'Laufende Fahrt ist für andere Tabs gesperrt');
  await b.nav(U, 1800);
  ok(await b.ev("getComputedStyle(document.getElementById('rideRecover')).display!=='none'&&!!document.getElementById('rsResume')"), 'Startseite bietet Wiederherstellung an');
  await b.shot(path.join(__dirname, 'shots', 'v1649-recover.png'));
  await clickEl(b, 'rsResume'); await sleep(300);
  const c = await b.ev('({id:R.start,t:R.t,d:R.dist,n:R.samples.length,l:R.laps.length,p:R.paused,scr:curScreen})');
  ok(c.id === a.id && c.n === a.n && Math.abs(c.d - a.d) < 1 && c.l === a.l && c.p && c.scr === 'ride', 'Weiterfahren: gleicher Stand, pausiert', { a, c });
  await b.ev('pause(false);true'); await sleep(3500); ok(await b.ev('R.samples.length') > a.n, 'Fahrt zeichnet weiter auf');
  /* Pause muss in R.gaps stehen und IndexedDB muss fertig sein, bevor neu geladen wird */
  ok(await b.ev('(async()=>{var t0=performance.now();while(performance.now()-t0<4000&&!(R.gaps&&R.gaps.length))await new Promise(r=>setTimeout(r,50));RS.saved=0;await Promise.resolve(rsSave());return !!(R.gaps&&R.gaps.length)})()'), 'Pause nach Weiterfahren in gaps');
  await b.nav(U, 1800); await clickEl(b, 'rsKeep');
  for (let i = 0; i < 40 && (await b.ev("curScreen")) !== 'summary'; i++) await sleep(100);
  const k = await b.ev("({n:load('vt.rides',[]).length,r:load('vt.rides',[])[0],s:curScreen,gaps:load('vt.rides',[])[0]&&load('vt.rides',[])[0].gaps})");
  ok(k.n === 1 && k.r && k.r.start === a.id && k.r.t >= a.t && k.s === 'summary', 'Speichern: Fahrt steht im Verlauf', k);
  ok(Array.isArray(k.gaps) && k.gaps.length >= 1, 'Unterbrechung als Pause gespeichert', k.gaps);
  await b.nav(U, 1500);
  for (let i = 0; i < 40 && (await b.ev("document.getElementById('rideRecover').style.display!=='none'")); i++) await sleep(100);
  ok(await b.ev("document.getElementById('rideRecover').style.display==='none'"), 'Danach kein Angebot mehr');
  await b.ev(RIDE + ";for(let i=0;i<900;i++)rideStep(.1);true"); await b.ev('(async()=>{await Promise.resolve(rsSave());return true})()'); await b.nav(U, 1800);
  await clickEl(b, 'rsDrop'); await sleep(200); ok(await b.ev('!!RS.cur'), 'Verwerfen fragt nach');
  await clickEl(b, 'rsDrop');
  for (let i = 0; i < 40 && (await b.ev('!!RS.cur')); i++) await sleep(100);
  ok(await b.ev("!RS.cur&&load('vt.rides',[]).length===1"), 'Verwerfen löscht den Stand');
  await b.ev(RIDE + ";for(let i=0;i<900;i++)rideStep(.1);true"); await b.ev('(async()=>{await Promise.resolve(rsSave());return true})()'); await b.ev('endRide(true);true'); await sleep(400); await b.nav(U, 1500);
  ok(await b.ev("!RS.cur&&load('vt.rides',[]).length===2"), 'Normal beendete Fahrt wird nicht nochmals angeboten');
  await b.ev(RIDE.replace("mode:'free',", "mode:'erg',wo:'short',") + ";for(let i=0;i<1500;i++)rideStep(.1);true"); await b.ev('(async()=>{await Promise.resolve(rsSave());window.W=[R.wo.i,Math.round(R.wo.t)];return true})()'); const w = await b.ev('W'); await b.nav(U, 1800);
  await clickEl(b, 'rsResume'); const w2 = await b.ev('[R.wo.i,Math.round(R.wo.t)]'); ok(w[0] === w2[0] && Math.abs(w[1] - w2[1]) <= 1, 'Workout geht im gleichen Abschnitt weiter', [w, w2]); await b.ev('endRide(false);true');

  console.log('== Export mit Pause ==');
  const f = await b.ev(`(()=>{const sm=[];for(let i=0;i<30;i++)sm.push([200,140,90,30,i*8,10,0]);const r={id:'x',start:1.7e12,t:30,dist:240,avgP:200,maxP:200,np:200,elev:0,kj:6,tss:1,gaps:[[10,20]],laps:[]};
    const F=buildFIT(r,sm),dv=new DataView(F.buffer);let o=14,D={},ts=[],ev=[],ses=null;while(o<F.length-2){const h=F[o++];if(h&64){const g=dv.getUint16(o+2,true),c=F[o+4],a=[];for(let i=0;i<c;i++)a.push(F[o+5+i*3+1]);D[h&15]={g,a};o+=5+c*3}else{const d=D[h],t=dv.getUint32(o,true);if(d.g===20)ts.push(t);if(d.g===21)ev.push(F[o+5]);if(d.g===18)ses=[dv.getUint32(o+8,true),dv.getUint32(o+12,true)];o+=d.a.reduce((x,y)=>x+y,0)}}
    const x=buildTCX(r,sm).match(/<Time>([^<]+)/g).map(s=>Date.parse(s.slice(6)));return {n:ts.length,span:ts[29]-ts[0],jump:ts[10]-ts[9],ev,ses,tcx:(x[29]-x[0])/1000}})()`);
  ok(f.n === 30 && f.span === 49 && f.jump === 21 && f.tcx === 49, 'FIT/TCX: Zeitstempel enthalten die Pause', f); ok(f.ev.join() === '0,4,0,4' && f.ses[0] === 50000 && f.ses[1] === 30000, 'FIT: Stopp/Start-Ereignisse, verstrichene Zeit 50 s, Fahrzeit 30 s', f);

  console.log('== Import, Ghost, TV ==');
  const X = '<img src=x onerror=window.__xss=1>';
  await b.ev(`importData(JSON.stringify({app:'IndoorWatt',schema:1,data:{'vt.settings':JSON.stringify({weight:${JSON.stringify(X)},ftp:'240',kit:'swiss'}),'vt.rides':JSON.stringify([{id:'evil',date:'2026-12-01T10:00:00.000Z',start:1,route:'Tour "Berg" & Tal',mode:${JSON.stringify(X)},t:600,dist:5000,avgP:${JSON.stringify(X)},np:${JSON.stringify(X)},elev:1,tss:1}])}}));show('home');show('settings');show('history');DET.id='evil';show('detail');true`);
  await b.ev(`BT.cp={name:${JSON.stringify(X)},status:'x',dev:{}};show('home');delete BT.cp;true`); await sleep(500);
  ok(await b.ev("window.__xss===undefined&&document.querySelectorAll('img[src=x]').length===0"), 'Kein Code aus Backup-Datei oder Gerätename');
  ok(await b.ev("S.ftp===240&&S.weight===75&&load('vt.rides',[]).some(r=>r.route==='Tour \"Berg\" & Tal')"), 'Gültige Werte und Namen bleiben erhalten', await b.ev('[S.ftp,S.weight]'));
  const g = await b.ev(`(()=>{const mk=(d,n)=>{startRide({mode:'free',route:'coast'});R.dist=d;const sm=[];for(let i=0;i<n;i++)sm.push([200,0,0,30,d*i/(n-1),0,0]);const res={dist:d,t:n,avgP:200};_m3Finish(res,sm);R=null;return load('vt.ghost.'+ROUTES.coast.id,null)};localStorage.removeItem('vt.ghost.'+ROUTES.coast.id);const L=ROUTES.coast.len;mk(L,2400);const a=mk(L*.2,320).t,b=mk(L,2300).t;show('home');return [a,b]})()`);
  ok(g[0] === 2400 && g[1] === 2300, 'Ghost: Kurzfahrt ersetzt die Runde nicht, schnellere Runde schon', g);
  /* Statistik: Render abwarten, dann Pfeiltaste; nach jedem Schritt scrollTop prüfen (kein festes Sleep-Raten). */
  await b.ev("show('stats');true");
  await b.ev(`(async()=>{
    var s=document.getElementById('stats'),k=document.getElementById('stKpi');
    var h0=-1,stable=0,t0=performance.now();
    while(performance.now()-t0<8000){
      var h=s?s.scrollHeight:0,kpi=k&&k.textContent&&k.textContent.length>20;
      var cvs=[].slice.call(s?s.querySelectorAll('canvas'):[]).every(function(c){return c.width>0&&c.clientHeight>0});
      if(kpi&&cvs&&h>0&&h===h0){stable++;if(stable>=10)return true}
      else{stable=0;h0=h}
      await new Promise(function(r){requestAnimationFrame(r)});
    }
    return false;
  })()`);
  await b.ev("document.getElementById('stats').scrollTop=0;true");
  let sc = null;
  for (let i = 0; i < 48; i++) {
    sc = await b.ev(`(()=>{
      var s=document.getElementById('stats');
      var max=Math.max(0,s.scrollHeight-s.clientHeight);
      if(max<=0||s.scrollTop>=max-5)return {top:s.scrollTop,max:max,n:${i},h:s.scrollHeight,done:true};
      var before=s.scrollTop;
      moveFocus('down');
      var max2=Math.max(0,s.scrollHeight-s.clientHeight);
      /* Wenn Fokus-Wechsel nichts scrollt: letztes Element sichtbar machen und weiter per Pfeil */
      if(s.scrollTop<=before+0.5){
        var last=s.querySelector('.sgrid .sc:last-child')||s.lastElementChild;
        if(last&&last.scrollIntoView)last.scrollIntoView({block:'nearest'});
        moveFocus('down');
        max2=Math.max(0,s.scrollHeight-s.clientHeight);
      }
      return {top:s.scrollTop,max:max2,n:${i + 1},h:s.scrollHeight,done:max2<=0||s.scrollTop>=max2-5};
    })()`);
    if (sc && sc.done) {
      /* Höhe kann nach Fonts/Layout noch wachsen – kurz nachprüfen, ggf. weiter scrollen */
      await sleep(50);
      const again = await b.ev("(e=>{var m=Math.max(0,e.scrollHeight-e.clientHeight);return {top:e.scrollTop,max:m,h:e.scrollHeight,done:m<=0||e.scrollTop>=m-5}})(document.getElementById('stats'))");
      sc = Object.assign({}, sc, again);
      if (sc.done) break;
    }
  }
  ok(sc && (sc.max <= 0 || sc.top >= sc.max - 5), 'Statistik per Pfeiltaste bis ans Ende erreichbar', sc);
  console.log('== Strava-Warteschlange, Kombi-Sensor ==');
  /* Vorherige Fahrten aus diesem File nicht mitzählen: Catch-up ab 21:50 Zürich würde sie sonst mit-POSTEN. */
  const q = await b.ev(`(async()=>{const w=ms=>new Promise(r=>setTimeout(r,ms));
    Object.keys(localStorage).forEach(function(k){if(/^vt\\.ride\\./.test(k))localStorage.removeItem(k)});
    save('vt.rides',[]);save('vt.stravaq',[]);STRAVA.uploads={};STRAVA.pending={};STRAVA.loaded=false;STRAVA.loading=false;
    save('vt.com',{url:'http://x',token:'t',sent:{}});let net=false,ups=0;const st={};
    comApi=function(p,o){if(!net){const e=new Error('weg');e.net=true;return Promise.reject(e)}if(p.endsWith('/status'))return Promise.resolve({configured:true,connected:true,autoUpload:true});if(p.endsWith('/uploads'))return Promise.resolve({uploads:{}});
      if(o&&o.body&&o.body.fitBase64){ups++;return Promise.resolve({status:'processing'})}if(p.includes('clientId='))return Promise.resolve({status:'ready',activityId:'7'});return Promise.resolve({})};
    startRide({mode:'free',route:'coast'});R.cd=0;for(let i=0;i<900;i++)rideStep(.1);endRide(true);const id=lastRide.id;await w(300);st.offline=stravaQueue().slice();net=true;dispatchEvent(new Event('online'));await w(800);st.online=stravaQueue().slice();st.ups=ups;await w(3500);st.fin=STRAVA.uploads[id].status;st.id=id;localStorage.removeItem('vt.com');return st})()`);
  ok(q.offline.join() === q.id && !q.online.length && q.ups === 1, 'Offline beendete Fahrt wird einmal nachgeholt, sobald das Netz da ist', q); ok(q.fin === 'ready', 'Verarbeitung bei Strava wird bis zum Ende verfolgt', q.fin);
  const kb = await b.ev(`(()=>{const d=new EventTarget();d.name='Kombi';d.gatt={connected:false,connect:()=>new Promise(()=>{})};btAttach('cp',d);btAttach('csc',d);BT.cp.status=BT.csc.status='verbunden';d.dispatchEvent(new Event('gattserverdisconnected'));const r=[BT.cp.status,BT.csc.status];['cp','csc'].forEach(k=>{clearTimeout(BT[k].rt);delete BT[k]});return r})()`);
  ok(kb.every(x => /verbinde neu/.test(x)), 'Kombi-Sensor: beide Rollen verbinden neu', kb);
  ok(!b.errors.length, 'Keine JS-Fehler', b.errors.slice(0, 3));
  b.close(); web.close(); web.closeAllConnections();
  console.log(`Ergebnis: ${n - fails}/${n}`); process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
