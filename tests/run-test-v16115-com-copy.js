// v0.16.115: Community – Einladungs-/Pairing-Codes und Link per «Kopieren» (Clipboard + Fallback)
const { launch, sleep, verGte } = require('./lib-cdp');
const fs = require('fs'), path = require('path'), http = require('http');

const REPO = path.resolve(__dirname, '..');
const PORT = 8855;
let fails = 0, n = 0;
const ok = (c, m, i) => { n++; if (!c) fails++; console.log((c ? 'PASS ' : 'FAIL ') + m + (c || i === undefined ? '' : ' ' + JSON.stringify(i).slice(0, 420))); };
const rd = f => fs.readFileSync(path.join(REPO, f), 'utf8');

const CLIP = "window.__clip=null;window.__clipFail=false;Object.defineProperty(navigator,'clipboard',{configurable:true,value:{writeText:function(t){if(window.__clipFail)return Promise.reject(new DOMException('denied','NotAllowedError'));window.__clip=t;return Promise.resolve()}}});";

(async () => {
  try {
    console.log('== Statisch ==');
    const idx = rd('index.html'), sw = rd('sw.js');
    const com = rd('src/js/15-community.js');
    const sens = rd('src/js/08-sensoren.js');
    const css = rd('src/css/02-statistik-mobil.css');
    const srcIdx = rd('src/index.html');
    const strava = rd('src/js/26-strava.js');
    const sync = rd('src/js/28-server-sync.js');
    const mIdx = idx.match(/var VERSION='v(0\.16\.\d+)'/), mSw = sw.match(/const VERSION = '(0\.16\.\d+)'/);
    ok(!!(mIdx && mSw && mIdx[1] === mSw[1] && verGte(mIdx[1], '0.16.115')), 'Version ≥0.16.115 synced', [mIdx && mIdx[1], mSw && mSw[1]]);
    const mHome = srcIdx.match(/v(0\.16\.\d+)/);
    ok(!!(mHome && verGte(mHome[1], '0.16.115')), 'Startseiten-Version ≥0.16.115', mHome && mHome[1]);
    ok(/0\.16\.\d+/.test('0.16.115') && /0\.16\.\d+/.test(mIdx[1]), 'Regex 0.16.\\d+ erkennt 0.16.115');
    ok(verGte('0.16.115', '0.16.114') && !verGte('0.16.114', '0.16.115'), 'Numerisch: 0.16.115 > 0.16.114');
    ok(verGte('0.16.115', '0.16.100') && verGte('0.16.100', '0.16.99'), 'Numerisch: 0.16.115 > 0.16.100 > 0.16.99');
    ok(/function comCopyText/.test(com) && /function comCopyClick/.test(com) && /function comCopyBtn/.test(com) && /function comSelectTxt/.test(com), 'comCopy-Helfer vorhanden');
    ok(/data-comcopy/.test(com) && /comInvCodeTxt/.test(com) && /comInvLinkTxt/.test(com) && /comPairWaitCode/.test(com) && /comPairAskCode/.test(com), 'Kopieren-Ziele in der Community-UI');
    ok(/Code kopiert/.test(com) && /Link kopiert/.test(com) && /lange drücken/.test(com), 'Toasts Code/Link + Fallback-Hinweis');
    ok(/copyFallback/.test(com) && /function copyFallback/.test(sens), 'nutzt copyFallback aus Sensoren');
    ok(/#comBody \.comCopy/.test(css) && /min-height:44px/.test(css), 'CSS: touch-taugliche Kopieren-Knöpfe');
    ok(/STRAVA_CATCHUP_MIN_START\s*=\s*1798404600000/.test(strava), 'Strava-Catch-up-Grenze unverändert');
    ok(/Zur Community/.test(sync) && /syncGoComBtn/.test(sync), 'Zur Community bleibt');
    ok(/comPairApprove/.test(com) && /comInvite/.test(com) && /comRecover/.test(com), 'Einladen / Pairing / Recovery unverändert vorhanden');
    ok(!com.includes('ß') && !css.includes('ß'), 'Schweizer Rechtschreibung (ss)');

    console.log('== UI: Einladung / Pairing-Warten / Bestätigung + Clipboard-Fallback ==');
    const web = http.createServer((q, s) => {
      let f = decodeURIComponent(q.url.split('?')[0]); if (f === '/') f = '/index.html';
      fs.readFile(path.join(REPO, f), (e, d) => {
        if (e) { s.writeHead(404); return s.end(); }
        s.writeHead(200, {
          'Content-Type': { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.json': 'application/json' }[path.extname(f)] || 'text/plain',
          'Cache-Control': 'no-cache'
        });
        s.end(d);
      });
    });
    await new Promise(r => web.listen(PORT, '127.0.0.1', r));
    const U = 'http://127.0.0.1:' + PORT + '/index.html?wiz=0&sim=1';
    const b = await launch(9609, { w: 390, h: 844 });
    await b.send('Page.addScriptToEvaluateOnNewDocument', { source: CLIP });
    await b.nav(U, 1600);
    await b.ev(`(function(){
      localStorage.clear();
      localStorage.setItem('vt.com', JSON.stringify({
        url:'http://127.0.0.1:${PORT}',
        token:'tok-test-16115',
        user:{id:1,name:'Tester',admin:true},
        sent:{}
      }));
      return true;
    })()`);
    await b.nav(U, 1800);

    /* Einladungscode + Link */
    const inv = await b.ev(`(function(){
      COM.feed={rides:[]}; COM.board={rows:[]}; COM.adm=null; COM.pair=null; COM.pairCode=null; COM.msg='';
      COM.invite={code:'ABCD2345', link:'http://127.0.0.1:${PORT}/?join=ABCD2345'};
      show('community'); comRender();
      var box=document.getElementById('comInvBox');
      var codeBtn=box&&box.querySelector('[data-comcopy="code"]');
      var linkBtn=box&&box.querySelector('[data-comcopy="link"]');
      var codeTxt=(document.getElementById('comInvCodeTxt')||{}).textContent||'';
      var linkTxt=(document.getElementById('comInvLinkTxt')||{}).textContent||'';
      var cs=codeBtn?getComputedStyle(codeBtn):null;
      return {
        hasBox:!!box,
        code:codeTxt,
        link:linkTxt,
        codeBtn:!!codeBtn && /Kopieren/.test(codeBtn.textContent||''),
        linkBtn:!!linkBtn && /Kopieren/.test(linkBtn.textContent||''),
        minH:cs?parseFloat(cs.minHeight)||parseFloat(cs.height):0
      };
    })()`);
    ok(inv.hasBox && inv.code === 'ABCD2345' && /join=ABCD2345/.test(inv.link) && inv.codeBtn && inv.linkBtn,
      'Einladung: Code + Link + zwei Kopieren-Knöpfe', inv);
    ok(inv.minH >= 40, 'Einladungs-Kopieren min-height touch-tauglich', inv.minH);

    await b.ev("window.__clip=null;window.__clipFail=false;true");
    await b.ev("document.querySelector('#comInvBox [data-comcopy=\"code\"]').click();true");
    await sleep(250);
    const c1 = await b.ev("({clip:window.__clip,toast:(document.getElementById('toast')||{}).textContent||''})");
    ok(c1.clip === 'ABCD2345' && /Code kopiert/.test(c1.toast), 'Einladungscode via Clipboard', c1);

    await b.ev("window.__clip=null;true");
    await b.ev("document.querySelector('#comInvBox [data-comcopy=\"link\"]').click();true");
    await sleep(250);
    const c2 = await b.ev("({clip:window.__clip,toast:(document.getElementById('toast')||{}).textContent||''})");
    ok(c2.clip === inv.link && /Link kopiert/.test(c2.toast), 'Einladungslink via Clipboard', c2);

    /* Fallback execCommand wenn Clipboard verweigert */
    await b.ev("window.__clipFail=true;window.__clip=null;window.__exec=null;document.execCommand=function(c){window.__exec=c;return true};true");
    await b.ev("document.querySelector('#comInvBox [data-comcopy=\"code\"]').click();true");
    await sleep(250);
    const c3 = await b.ev("({exec:window.__exec,toast:(document.getElementById('toast')||{}).textContent||'',clip:window.__clip})");
    ok(c3.exec === 'copy' && /Code kopiert/.test(c3.toast) && !c3.clip, 'Fallback execCommand bei Clipboard-Verweigerung', c3);

    /* Pairing-Code in Bestätigungsnotiz */
    await b.ev(`(function(){
      window.__clipFail=false; window.__clip=null;
      COM.invite=null; COM.pairCode='PAIR9K2M'; COM.pair=null; COM.msg='';
      comRender();
      return true;
    })()`);
    await sleep(200);
    const ask = await b.ev(`(function(){
      var note=document.getElementById('comPairAsk');
      var btn=note&&note.querySelector('[data-comcopy="code"]');
      var code=(document.getElementById('comPairAskCode')||{}).textContent||'';
      return {has:!!note, code:code, btn:!!btn && /Kopieren/.test(btn.textContent||'')};
    })()`);
    ok(ask.has && ask.code === 'PAIR9K2M' && ask.btn, 'Bestätigungsnotiz: Code + Kopieren', ask);
    await b.ev("document.querySelector('#comPairAsk [data-comcopy=\"code\"]').click();true");
    await sleep(250);
    const c4 = await b.ev("({clip:window.__clip,toast:(document.getElementById('toast')||{}).textContent||''})");
    ok(c4.clip === 'PAIR9K2M' && /Code kopiert/.test(c4.toast), 'Pairing-Code (Bestätigung) via Clipboard', c4);

    /* Pairing-Code während Warten (nicht angemeldet) */
    await b.ev(`(function(){
      var c=comCfg(); delete c.token; delete c.user; comSave(c);
      COM.pairCode=null; COM.invite=null; COM.feed=null; COM.board=null;
      COM.pair={code:'WAIT7X3Q', link:'http://127.0.0.1:${PORT}/?pair=WAIT7X3Q', secret:'s'};
      show('community'); comRender();
      return true;
    })()`);
    await sleep(200);
    const wait = await b.ev(`(function(){
      var code=(document.getElementById('comPairWaitCode')||{}).textContent||'';
      var btn=document.querySelector('[data-comsel="comPairWaitCode"]');
      return {code:code, btn:!!btn && /Kopieren/.test(btn.textContent||'')};
    })()`);
    ok(wait.code === 'WAIT7X3Q' && wait.btn, 'Warten auf Gerät: Pairing-Code + Kopieren', wait);
    await b.ev("window.__clip=null;true");
    await b.ev("document.querySelector('[data-comsel=\"comPairWaitCode\"]').click();true");
    await sleep(250);
    const c5 = await b.ev("({clip:window.__clip,toast:(document.getElementById('toast')||{}).textContent||''})");
    ok(c5.clip === 'WAIT7X3Q' && /Code kopiert/.test(c5.toast), 'Pairing-Code (Warten) via Clipboard', c5);

    /* Totaler Fehlschlag: Text markieren */
    await b.ev(`(function(){
      window.__clipFail=true; window.__clip=null;
      document.execCommand=function(){return false};
      var c=comCfg(); c.token='tok-test-16115'; c.user={id:1,name:'Tester',admin:true}; comSave(c);
      COM.pair=null; COM.pairCode='SEL12345'; COM.invite=null; COM.feed={rides:[]}; COM.board={rows:[]};
      show('community'); comRender();
      return true;
    })()`);
    await sleep(200);
    await b.ev("document.querySelector('#comPairAsk [data-comcopy=\"code\"]').click();true");
    await sleep(250);
    const c6 = await b.ev(`(function(){
      var t=(document.getElementById('toast')||{}).textContent||'';
      var sel=String(getSelection&&getSelection()||'');
      return {toast:t, sel:sel, marked:/markiert|lange drücken/.test(t)};
    })()`);
    ok(c6.marked && /SEL12345/.test(c6.sel), 'bei Fehlschlag Text markiert + Hinweis', c6);

    const errs = b.errors.filter(e => !/Failed to load|net::|404/.test(e));
    ok(errs.length === 0, 'keine JS-Fehler', errs);

    b.close();
    web.close();
    console.log(fails ? ('FEHLER: ' + fails + '/' + n) : ('ALLE OK (' + n + ')'));
    process.exit(fails ? 1 : 0);
  } catch (e) {
    console.error(e);
    process.exit(2);
  }
})();
