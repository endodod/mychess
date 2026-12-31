// Train: positions from your own chess.com games where a better move was there, as puzzles.
const THEMES = {
  opening: ['Opening', 'Slips in your first ten moves'], attack: ['Attack', 'Checks, mates and play against the king'], tactics: ['Win material', 'Chances to win a piece or pawns that you missed'],
  defend: ['Defend', 'Threats you did not stop'], trades: ['Trades', 'When to take, and when not to'], endgame: ['Endgame', 'Few pieces left, every move counts'], plan: ['Planning', 'Quiet moves that improve your position'],
};
const T = { user: '', list: [], seen: [], want: 5, tok: 0, busy: '', theme: '', p: null, state: '', tried: 0, res: null, skip: [] };
const trainKey = u => 'mc-train-' + u.toLowerCase();
function trainLoad() {
  if (T.user === R.user.toLowerCase()) return; T.user = R.user.toLowerCase(); T.tok++; T.list = []; T.seen = []; T.want = 5; T.busy = ''; T.skip = [];
  try { const d = JSON.parse(localStorage.getItem(trainKey(T.user))); if (d) { T.list = d.list; T.seen = d.seen; } } catch (e) {}
}
function trainSave() { T.list = T.list.slice(0, 300); try { localStorage.setItem(trainKey(T.user), JSON.stringify({ list: T.list, seen: T.seen.slice(-200) })); } catch (e) {} }

// Material for one side after a line of moves, in pawns.
function balance(moves, c) { const p = at(moves); let n = 0; for (const s of [...units(p, 0), ...units(p, 1)]) if ((p.b[s] & 7) !== 6) n += (p.b[s] >> 3 === c ? 1 : -1) * WORTH[p.b[s] & 7]; return n; }
// End a line on a quiet move, so that half an exchange does not look like a win.
function settled(moves, pv) { const l = pv.slice(); while (l.length > 1 && l.at(-1).includes('x')) l.pop(); return moves.concat(l); }
function themesOf(q) {
  const { moves, played, best, pv, reply } = q, c = moves.length % 2, p = at(moves), now = balance(moves, c), out = [];
  const gain = balance(settled(moves, pv), c) - now, lost = now - balance(settled(moves.concat(played), reply), c);
  const r = at(moves).move(best), k = p.kings[c ^ 1], to = r.m >> 7 & 127, near = Math.max(Math.abs((k & 7) - (to & 7)), Math.abs((k >> 4) - (to >> 4))) <= 2;
  if (q.score > 29000) out.push('attack'); else if (gain >= 1) out.push('tactics');
  else if (q.after < -29000 || lost >= 1 || p.inCheck()) out.push('defend');
  else if (best.includes('x') || played.includes('x')) out.push('trades');
  else if (moves.length >= 16 && (best.includes('+') || near)) out.push('attack');
  const big = [...units(p, 0), ...units(p, 1)].filter(s => ![1, 6].includes(p.b[s] & 7)).length;
  if (moves.length < 20) out.push('opening'); else if (big <= 6) out.push('endgame');
  return out.length ? out : ['plan'];
}
// Look deeper at one slip. Returns a puzzle, or null when the first look was wrong.
async function toPuzzle(g, i) {
  const moves = g.moves.slice(0, i), played = g.moves[i], a = await Brain.ask({ cmd: 'think', moves, ms: 600, n: 3, low: true }), b = await Brain.ask({ cmd: 'think', moves: moves.concat(played), ms: 400, low: true });
  const drop = chance(a.score) - chance(-b.score); if (!a.san || a.san === played || drop < 5 || at(moves).legal().length < 2) return null;
  const q = { id: g.url + '#' + i, url: g.url, op: g.op, end: g.end, cls: g.cls, me: g.me, moves, played, best: a.san, pv: a.pv, score: a.score, after: -b.score, reply: b.pv, drop: Math.round(drop), ok: a.lines.filter(l => chance(a.score) - chance(l.score) < 3).map(l => l.san), st: '' };
  q.themes = themesOf(q); return q;
}
const gradeOf = d => GRADE.find(x => d >= x[0])[1];
async function trainScan() {
  if (T.busy || !R.user) return; const t = ++T.tok, live = () => t === T.tok; T.busy = 'Getting your games...'; trainDraw();
  if (!R.state || R.state === 'error') loadGames(R.user);
  while (live() && R.state === 'loading' && R.games.length < T.want) await new Promise(r => setTimeout(r, 200));
  Brain.load(); await Brain.ready();
  const pick = () => R.games.slice(0, T.want).filter(g => !T.seen.includes(g.url)); let todo = pick();
  while (live() && !todo.length && (R.state === 'loading' || R.games.length > T.want)) { if (R.games.length > T.want) T.want += 5; else await new Promise(r => setTimeout(r, 200)); todo = pick(); }
  for (const [n, g] of todo.entries()) {
    const note = f => { T.busy = `Checking game ${n + 1} of ${todo.length} against ${g.op}, ${f}%`; trainNote(); }; note(0);
    if (!await scan(g, f => note(f), live)) return;
    for (let i = g.me; i < g.moves.length; i += 2) if (g.drop[i] >= 5) { const q = await toPuzzle(g, i); if (!live()) return; if (q && !T.list.some(x => x.id === q.id)) { T.list.push(q); T.list.sort((x, y) => y.end - x.end || x.moves.length - y.moves.length); trainSave(); trainDraw(); } }
    T.seen.push(g.url); trainSave();
  }
  T.busy = ''; trainDraw();
}
const trainNote = () => { const e = $('tnote'); if (e) { e.textContent = T.busy; e.hidden = !T.busy; } };
const inTheme = th => T.list.filter(q => !th || q.themes.includes(th)), openIn = th => inTheme(th).filter(q => q.st !== 'solved');

function trainDraw() {
  if (S.id !== 'train') return; if (T.p) return trainNote();
  const err = R.state === 'error' ? `<p class="note bad" role="status">${esc(R.msg)}</p>` : '', left = openIn('').length, solved = T.list.length - left, typed = document.activeElement?.id === 'user' ? $('user').value : null;
  main.innerHTML = `<div class="room"><div class="top"><div><h1>Train on your own games</h1><p>Mistakes and missed chances from your latest chess.com games, as puzzles</p></div>${whoForm(R.user ? 'Change' : 'Find my puzzles')}</div>${err}<p class="note" id="tnote" role="status"${T.busy ? '' : ' hidden'}>${esc(T.busy)}</p>
  ${T.list.length ? `<div class="mix"><div><h2>${left ? `${left} ${left === 1 ? 'position' : 'positions'} to solve` : 'All solved'}</h2><p>${solved} solved so far, from ${T.seen.length} checked ${T.seen.length === 1 ? 'game' : 'games'}.${left ? '' : ' Check more games to get new ones, or play them again.'}</p></div><button type="button" class="btn" data-a="tgo" data-v="">${left ? 'Start mixed training' : 'Play them again'}</button></div>
  <div class="themes">${Object.entries(THEMES).map(([k, [n, d]]) => { const a = inTheme(k).length, o = openIn(k).length; return `<button type="button" data-a="tgo" data-v="${k}"${a ? '' : ' disabled'}><b>${n}</b><small>${d}</small><span class="cnt">${a ? `${o} to solve` : 'None found'}</span><span class="tbar"><i style="width:${a ? (a - o) / a * 100 : 0}%"></i></span></button>`; }).join('')}</div>` : R.user ? (T.busy || err ? '' : '<p class="note">No clear mistakes in these games. Check more games to find some.</p>') : '<p class="note">Enter your chess.com username. Stockfish checks your last five games and turns every slip into a puzzle.</p>'}
  ${R.user && !T.busy && !err && R.state !== 'loading' ? `<div class="acts">${btn('tmore', T.seen.length ? 'Check five more games' : 'Check my last five games', 1)}</div>` : ''}</div>`;
  whoSubmit(u => { R.user = u; R.state = ''; trainLoad(); trainScan(); }); if (typed !== null) { $('user').value = typed; $('user').focus(); }
}

// ---- one puzzle ----
function trainNext(theme = T.theme) {
  T.theme = theme; let l = openIn(theme); if (!l.length) l = inTheme(theme); const fresh = l.filter(q => !T.skip.includes(q.id)); if (!fresh.length) T.skip = []; const q = (fresh.length ? fresh : l)[0]; if (!q) return trainBack();
  T.skip.push(q.id); T.p = q; T.state = ''; T.tried = 0; T.res = null; S.hint = 0; S.id = 'train'; O = null; R.g = null;
  roomHtml(theme ? THEMES[theme][0] : 'Mixed training', `From your ${q.cls} game against ${esc(q.op)}, ${when(q.end)}`, '', `<p class="note" id="tnote" role="status" hidden></p>`); trainNote();
  Object.assign(S, { mode: 'train', on: false, over: '', flip: false, me: q.me, moves: q.moves.slice(), ply: q.moves.length, ev: null, marks: '' });
  say(`${side(q.me)} to move`, 'You had a better move here than the one you played. Can you find it?', q.moves.length ? `Your opponent just played ${q.moves.at(-1)}.` : ''); draw(); scrollTo(0, 0);
}
function trainBack() { T.p = null; board = null; turn++; T.skip = []; trainDraw(); }
const pct = v => Math.round(chance(v)) + '%';
function trainDone(s, how) {
  const q = T.p; T.state = 'done'; q.st = how === 'ok' && !T.tried ? 'solved' : 'again'; trainSave();
  const line = s === q.best ? q.pv : [s]; S.moves = q.moves.concat(line); S.ply = q.moves.length + 1; S.marks = '';
  say(how === 'show' ? `The move was ${q.best}` : s === q.best ? `Yes, ${s}` : `Yes, ${s} is good too`, describe(q.moves, s),
    `In the game you played ${q.played}. ${q.after < -29000 ? 'It allowed a forced checkmate.' : q.score > 29000 ? 'It let a forced checkmate go.' : `Your winning chances fell from ${pct(q.score)} to ${pct(q.after)}.`}${q.reply[0] ? ` The best answer to it was ${q.reply[0]}.` : ''}`,
    q.st === 'solved' ? '' : 'It stays in your list, so you can try it again later.'); draw();
}
function trainMove(s) {
  const q = T.p; S.marks = '';
  if (q.ok.includes(s)) return trainDone(s, 'ok');
  if (s === q.played) { T.tried++; say(`${s} is what you played`, `${q.reply[0] ? `The problem is ${q.reply[0]}. ${describe(q.moves.concat(s), q.reply[0])}` : 'It was not the best.'}`, 'Look for something else.'); draw(); return false; }
  say(`You try ${s}`, 'Let me check it...'); T.state = 'wait'; draw(); const t = turn;
  Brain.ask({ cmd: 'think', moves: q.moves.concat(s), ms: 500 }).then(r => {
    if (t !== turn || T.p !== q) return; T.state = ''; if (chance(q.score) - chance(-r.score) < 4) return trainDone(s, 'ok');
    T.tried++; say(`${s} is not it`, r.san ? `I would answer ${r.san}. ${describe(q.moves.concat(s), r.san)}` : 'That does not solve the position.', 'Try again, or ask for a hint.'); draw();
  }); return false;
}
function trainHint() {
  const q = T.p, r = at(q.moves).move(q.best); T.tried++; S.hint = Math.min(2, S.hint + 1); S.marks = S.hint === 1 ? r.from : r.from + r.to;
  const h = { attack: 'The enemy king is the target.', tactics: 'Something can be won here.', defend: 'Your opponent is threatening something.', trades: 'Think about what to exchange.', opening: 'Think about development and the centre.', endgame: 'Activity matters most now.', plan: 'Find your least useful piece.' }[q.themes[0]];
  say('Hint', S.hint === 1 ? `${h} Move the piece in the blue frame.` : `Follow the arrow and play ${q.best}.`); draw();
}
function trainPanel() {
  const q = T.p, g = R.games.find(x => x.url === q.url), done = T.state === 'done', o = openingOf(q.moves), left = openIn(T.theme).length;
  return `<h2>This position</h2><p class="tags">${q.themes.map(k => `<span>${THEMES[k][0]}</span>`).join('')}<span class="g">${gradeOf(q.drop)} in the game</span></p>${o ? `<p class="soft">Opening: ${esc(o.n)}</p>` : ''}<p class="soft">${left} left in ${T.theme ? THEMES[T.theme][0] : 'mixed training'}.</p>` + (done && g ? `<div class="acts">${btn('tgame', 'Review the whole game', 1)}</div>` : '');
}
const trainActs = () => T.state === 'done' ? btn('tnext', 'Next position', 0) + btn('tback', 'All categories', 1) : btn('hint', 'Hint', 1) + btn('tshow', 'Show answer', 1) + btn('tnext', 'Skip', 1) + btn('tback', 'All categories', 1);
