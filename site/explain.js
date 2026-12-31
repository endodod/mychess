// Puts a position and a move into words, from what is really on the board.
const WORTH = [0, 1, 3, 3, 5, 9, 99], CENTRE = ['d4', 'e4', 'd5', 'e5'];
const kind = (p, s) => LONG[LET[p.b[s] & 7]], side = c => c ? 'Black' : 'White';
const list = a => a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1);
function reach(p, s) {
  const c = p.b[s], k = c & 7, up = c > 8 ? -16 : 16, out = [], D = [17, 15, -17, -15], R = [16, 1, -16, -1];
  const step = k === 1 ? [up + 1, up - 1] : k === 2 ? [33, 31, 18, 14, -33, -31, -18, -14] : k === 3 ? D : k === 4 ? R : D.concat(R);
  for (const d of step) { let t = s + d; while (!(t & 0x88)) { out.push(t); if (p.b[t] || k < 3 || k === 6) break; t += d; } } return out;
}
const units = (p, c) => { const o = []; for (let s = 0; s < 120; s++) if (!(s & 0x88) && p.b[s] && p.b[s] >> 3 === c) o.push(s); return o; };
const hitters = (p, s, by) => units(p, by).filter(u => reach(p, u).includes(s));
// Pieces of side c that can be taken for free or by something cheaper.
const loose = (p, c) => units(p, c).filter(s => { const k = p.b[s] & 7; if (k === 6) return false; const h = hitters(p, s, c ^ 1); return h.length && (Math.min(...h.map(x => WORTH[p.b[x] & 7])) < WORTH[k] || !hitters(p, s, c).length); });

function describe(moves, san) {
  const a = at(moves), b = at(moves), r = b.move(san); if (!r) return '';
  const me = a.side, f = r.m & 127, t = r.m >> 7 & 127, k = a.b[f] & 7, o = [], you = side(me);
  if (san.includes('#')) return `${you} gives checkmate.`;
  if (san.startsWith('O-O')) o.push('puts the king into safety', 'brings a rook towards the centre');
  const now = reach(b, t), wasLoose = loose(a, me), isLoose = loose(b, me);
  if (san.includes('x')) { const prev = moves.length && moves.at(-1).includes('x') && moves.at(-1).replace(/[+#]|=./g, '').endsWith(sqName(t)); o.push(prev ? `takes back on ${sqName(t)}` : `takes the ${a.b[t] ? kind(a, t) : 'pawn'} on ${sqName(t)}`); }
  if (san.includes('+')) o.push('gives check');
  if (san.includes('=')) o.push('promotes the pawn');
  if (wasLoose.includes(f) && !isLoose.includes(t)) o.push(`moves the ${kind(a, f)} out of danger`);
  const back = me ? 7 : 0; if ((k === 2 || k === 3) && f >> 4 === back) o.push(`develops the ${kind(a, f)}`);
  const hit = k === 6 ? [] : now.filter(s => b.b[s] && b.b[s] >> 3 !== me && (b.b[s] & 7) !== 6 && (WORTH[b.b[s] & 7] > WORTH[k] || !hitters(b, s, me ^ 1).length));
  if (hit.length) o.push('attacks ' + list(hit.slice(0, 2).map(s => `the ${kind(b, s)} on ${sqName(s)}`)));
  const saved = wasLoose.filter(s => s !== f && !isLoose.includes(s) && now.includes(s)); if (saved.length) o.push(`protects the ${kind(b, saved[0])} on ${sqName(saved[0])}`);
  if (k === 1) {
    if (CENTRE.includes(sqName(t))) o.push('takes space in the centre');
    const opened = units(b, me).filter(s => [3, 5].includes(b.b[s] & 7) && s !== t && a.b[s] === b.b[s] && reach(b, s).filter(x => !b.b[x]).length - reach(a, s).filter(x => !a.b[x]).length > 1); if (opened.length) o.push('opens a path for ' + list(opened.map(s => `the ${kind(b, s)} on ${sqName(s)}`)));
  }
  const c = now.map(sqName).filter(s => CENTRE.includes(s)); if (c.length && k < 5) o.push(`controls ${list(c)}`);
  if (!o.length && k === 4) { const file = t & 7, mine = [...Array(8).keys()].some(x => b.b[x * 16 + file] === (1 | me << 3)); if (!mine) o.push(`puts a rook on the ${'abcdefgh'[file]} file, where no pawn of its own is in the way`); }
  if (!o.length) o.push(k === 1 ? `gains some space with the pawn to ${sqName(t)}` : `improves the ${LONG[LET[k]]}, now on ${sqName(t)}`);
  return `${you} ${list(o.slice(0, 3))}.` + (isLoose.includes(t) && k > 1 ? ` The ${LONG[LET[k]]} can be captured there.` : '');
}

// What a side should be thinking about right now.
function wants(p, c) {
  const o = [], back = c ? 112 : 0, u = units(p, c), nm = s => `the ${kind(p, s)} on ${sqName(s)}`;
  const danger = loose(p, c).sort((x, y) => WORTH[p.b[y] & 7] - WORTH[p.b[x] & 7]), prey = loose(p, c ^ 1).sort((x, y) => WORTH[p.b[y] & 7] - WORTH[p.b[x] & 7]);
  if (danger.length) o.push(`Look after ${nm(danger[0])}, it is under attack.`);
  if (prey.length) o.push(`Look at ${nm(prey[0])}. It is a target.`);
  const home = u.filter(s => s >> 4 === back >> 4 && ((p.b[s] & 7) === 2 && [1, 6].includes(s & 7) || (p.b[s] & 7) === 3 && [2, 5].includes(s & 7)));
  if (home.length) o.push(`Develop ${list(home.slice(0, 2).map(nm))}.`);
  const rights = p.cr >> c * 2 & 3, pawns = u.filter(s => (p.b[s] & 7) === 1);
  if (rights) o.push((rights & 1 && !p.b[back + 5] && !p.b[back + 6]) || (rights & 2 && !p.b[back + 1] && !p.b[back + 2] && !p.b[back + 3]) ? 'The path is clear, so castle soon.' : 'Clear the back rank and castle.');
  else if (p.kings[c] === back + 4 && p.full < 25) o.push('The king can no longer castle. Keep the centre closed or walk it to safety.');
  if (!pawns.some(s => CENTRE.includes(sqName(s)))) o.push('No pawn stands in the centre yet. Challenge it with a pawn push.');
  const open = [...Array(8).keys()].filter(f => ![...Array(8).keys()].some(r => (p.b[r * 16 + f] & 7) === 1 && p.b[r * 16 + f]));
  if (open.length && home.length < 2 && u.some(s => (p.b[s] & 7) === 4)) o.push(`Bring a rook to the open ${'abcdefgh'[open[0]]} file.`);
  if (o.length < 2) o.push('Improve the piece that does the least.');
  return o.slice(0, 3);
}

// Explain mode: both sides are yours.
const seen = new Map(), seenKey = m => m.join(' ');
function explainSay() {
  const m = S.moves.slice(0, S.ply), n = m.length, p = at(m), e = p.end();
  if (!n) return say('You play both sides', 'Make any move. I explain what it does, name the opening and show what both sides want next.');
  const prev = m.slice(0, -1), bk = (BOOK.get(at(prev).key()) || []).find(x => x.san === m[n - 1]), A = seen.get(seenKey(prev)), B = seen.get(seenKey(m));
  let warn = ''; if (A && B && A.lines[0]?.san !== m[n - 1]) { const loss = clampEv(A.score) + clampEv(B.score); if (loss > 90) warn = `This gives away about ${pawns(loss)}. ${A.san} was stronger${B.san ? `, and the best reply now is ${B.san}` : ''}.`; }
  say(`${Math.ceil(n / 2)}${n % 2 ? '.' : '...'}${m[n - 1]}`, describe(prev, m[n - 1]), bk && `In the ${bk.o.name}: ${bk.say}`, warn, e && (e === 'mate' ? 'The game is over.' : 'This is a draw.'));
}
function explainLook() {
  const m = S.moves.slice(0, S.ply), k = seenKey(m), t = ++turn, h = seen.get(k); S.ev = h ? white(h.score, m.length) : S.ev; explainSay(); draw(); if (h) return;
  Brain.ask({ cmd: 'think', moves: m, ms: 450, n: 4 }).then(r => { seen.set(k, r); if (t !== turn || S.mode !== 'explain') return; S.ev = white(r.score, m.length); explainSay(); draw(); });
}
function explainMove(s) { S.moves = S.moves.slice(0, S.ply).concat(s); S.ply++; explainLook(); }
const evNum = v => Math.abs(v) > 29000 ? 'mate' : (v > 0 ? '+' : '') + (v / 100).toFixed(1);
function explainPanel() {
  const m = S.moves.slice(0, S.ply), p = at(m), h = seen.get(seenKey(m)), o = openingOf(m), rows = [], les = (BOOK.get(p.key()) || [])[0]?.o;
  const named = p.legal().map(x => p.san(x)).map(s => ({ s, n: ecoAt(at(m.concat(s))) })).filter(x => x.n);
  for (const l of h?.lines || []) if (l.san) rows.push({ s: l.san, n: named.find(x => x.s === l.san)?.n, v: white(l.score, m.length) });
  for (const x of named.sort((x, y) => x.n.n.length - y.n.n.length)) if (rows.length < 6 && !rows.some(r => r.s === x.s)) rows.push(x);
  return `<h2>${o ? 'Opening: ' + esc(o.n) : 'Starting position'}</h2>` + evBar() +
    (rows.length ? `<h2>Common and strong moves for ${side(p.side)}</h2><div class="pick">${rows.map(r => `<button type="button" data-a="xmove" data-v="${esc(r.s)}"><b>${esc(r.s)}</b><small>${r.n ? esc(r.n.n) : esc(describe(m, r.s))}</small>${r.v !== undefined ? `<em class="num">${evNum(r.v)}</em>` : ''}</button>`).join('')}</div>` : '') +
    (p.end() ? '' : `<h2>What each side wants</h2><div class="two">${[0, 1].map(c => `<div><h3>${side(c)}</h3><ul>${wants(p, c).map(x => `<li>${x}</li>`).join('')}</ul></div>`).join('')}</div>`) +
    (les ? `<h2>From the ${les.name} lesson</h2><p class="soft">As ${les.side === 'w' ? 'White' : 'Black'}: ${les.goals.map(g => g.t.replace(/^[A-Z](?![A-Z0-9])/, x => x.toLowerCase())).join('; ')}.</p>` : '');
}
