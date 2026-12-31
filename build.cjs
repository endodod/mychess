const fs = require('fs'), out = 'public/';
fs.mkdirSync(out, { recursive: true });
for (const f of fs.readdirSync('site')) { fs.copyFileSync('site/' + f, out + f); }
const s = 'node_modules/stockfish/'; fs.copyFileSync(s + 'bin/stockfish-18-lite-single.js', out + 'stockfish.js'); fs.copyFileSync(s + 'bin/stockfish-18-lite-single.wasm', out + 'stockfish.wasm'); fs.copyFileSync(s + 'Copying.txt', out + 'stockfish-license.txt');
(async () => {
  const E = require('./site/engine.js'), m = new Map();
  for (const f of 'abcde') { const r = await fetch(`https://raw.githubusercontent.com/lichess-org/chess-openings/468fab651fdf9d85683f1536b60a90c069b45c32/${f}.tsv`); if (!r.ok) throw Error(r.status); for (const l of (await r.text()).trim().split('\n').slice(1)) { const [e, n, g] = l.split('\t'), p = new E.Pos(); for (const x of g.replace(/\d+\.+\s*/g, '').split(/\s+/)) p.move(x); m.set(p.key().split(' ').slice(0, 3).join(' '), e + '\t' + n.replace(/'/g, '’').replace('Defense', 'Defence')); } }
  const t = [...m].map(([k, v]) => k + '\t' + v).join('\n'); fs.writeFileSync(out + 'names.tsv', t); console.log('names', m.size);
})();
