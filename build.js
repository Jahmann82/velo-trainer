#!/usr/bin/env node
// Baut index.html aus src/ zusammen: jede Zeile «@@include pfad» in src/index.html wird durch den Dateiinhalt ersetzt.
//   node build.js           schreibt index.html
//   node build.js --check   prüft nur, ob index.html zu src/ passt (Exit 1 bei Abweichung)
'use strict';
const fs = require('fs'), path = require('path');
const SRC = path.join(__dirname, 'src'), OUT = path.join(__dirname, 'index.html');

const used = new Set();
const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8').replace(/^@@include (\S+)\n/gm, (_, f) => {
  used.add(f);
  const s = fs.readFileSync(path.join(SRC, f), 'utf8');
  return s.endsWith('\n') ? s : s + '\n';
});
// Vergessene Dateien melden statt still weglassen
for (const dir of ['css', 'js']) for (const f of fs.readdirSync(path.join(SRC, dir))) {
  if (!used.has(dir + '/' + f)) { console.error('Nicht eingebunden: src/' + dir + '/' + f); process.exit(1); }
}
if (process.argv.includes('--check')) {
  if (fs.readFileSync(OUT, 'utf8') !== html) { console.error('index.html passt nicht zu src/. Bitte «node build.js» ausführen (index.html nie von Hand ändern).'); process.exit(1); }
  console.log('index.html ist aktuell.');
} else {
  fs.writeFileSync(OUT, html);
  console.log('index.html gebaut (' + used.size + ' Dateien, ' + Math.round(html.length / 1024) + ' KB)');
}
