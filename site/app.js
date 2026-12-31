const $ = id => document.getElementById(id), main = $('main');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const rand = a => a[Math.floor(Math.random() * a.length)];
const at = moves => { const p = new Pos(); for (const s of moves) p.move(s); return p; };
const sans = l => l.moves.map(m => m.san);
const numbered = l => l.map((s, i) => (i % 2 ? '' : i / 2 + 1 + '.') + s).join(' ');

// ---- saved progress (this browser only) ----
let done = {}; try { done = JSON.parse(localStorage.getItem('ftm-done')) || {}; } catch (e) {}
const cleared = (o, i) => !!done[o.id + '/' + i];
const clear = (o, i) => { done[o.id + '/' + i] = 1; try { localStorage.setItem('ftm-done', JSON.stringify(done)); } catch (e) {} };

// ---- opening book: position -> moves the lessons know ----
const BOOK = new Map();
for (const o of OPENINGS) o.lines.forEach((l, li) => {
  const p = new Pos();
  l.moves.forEach((m, i) => {
    const k = p.key(); if (!BOOK.has(k)) BOOK.set(k, []);
    BOOK.get(k).push({ san: m.san, say: m.say, o, li }); p.move(m.san);
  });
});

const ask = d => Brain.ask(d);

// ---- state ----
// mode: goals, learn, explain, drill, play, review. `moves` is what is on the board, `ply` the half-move being viewed.
const S = { id: null, mode: 'goals', line: 0, goal: 0, moves: [], ply: 0, me: 0, level: 2, from: 'start', pickLine: -1, on: false, miss: 0, hint: 0, over: '', ev: null, flip: false, t: '', p: [] };
let O = null, board = null, turn = 0, prep = null;
const say = (t, ...p) => { S.t = t; S.p = p.filter(Boolean); };

// ---- home ----
function hero() {
  // A real board in perspective: 8 by 8 squares, a near edge with some thickness.
  let floor = ''; const hy = 250, V = 470;
  const pt = (i, j) => { const k = 1 / (1 + j * .4); return [V + (20 + i * 190 - V) * k, hy + 315 * k].map(v => v.toFixed(1)).join(' '); };
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if (!(i + j & 1)) floor += `<path d="M${pt(i, j)}L${pt(i + 1, j)} ${pt(i + 1, j + 1)} ${pt(i, j + 1)}z"/>`;
  const pc = (k, c, x, y, s) => `<ellipse cx="${x + s * .72}" cy="${y - s * .06}" rx="${s * .5}" ry="${s * .06}" fill="#7d2a1c" opacity=".45"/><use href="#${k}" class="${c}" x="${x}" y="${y - s * .97}" width="${s}" height="${s}"/>`;
  return `<svg viewBox="0 0 800 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><circle cx="560" cy="190" r="170" fill="#ff9e87"/><path d="M20 564H1600V700H20z" fill="#8d2f20"/><path d="M${pt(0, 0)}L${pt(8, 0)} ${pt(8, 8)} ${pt(0, 8)}z" fill="#fbe1da"/><g fill="#c94c38">${floor}</g>
  ${pc('P', 'b', 330, 372, 64)}${pc('R', 'b', 420, 380, 88)}${pc('P', 'b', 640, 376, 66)}${pc('B', 'b', 700, 398, 110)}${pc('K', 'b', 505, 425, 190)}${pc('P', 'w', 205, 452, 112)}${pc('N', 'w', 250, 552, 310)}${pc('P', 'w', 620, 548, 160)}</svg>`;
}
function card(o) {
  const l = o.lines[0], n = o.side === 'w' ? { 'italian-game': 5, 'ruy-lopez': 5, 'scotch-game': 7, 'queens-gambit': 3, 'london-system': 5 }[o.id] : { 'caro-kann': 4, 'sicilian-najdorf': 10, 'french-defence': 4, 'queens-gambit-declined': 6, 'kings-indian': 8 }[o.id];
  const c = o.lines.filter((_, i) => cleared(o, i)).length;
  return `<a class="card" href="#${o.id}">${miniBoard(at(sans(l).slice(0, n)), o.side === 'b')}<div>${o.start ? `<span class="tagc">Start here${o.against ? ' against ' + o.against : ''}</span>` : ''}<h3>${o.name}</h3><p>${o.tag}</p><div class="mv">${numbered(sans(l).slice(0, Math.min(n, 5)))}</div><div class="prog">${o.lines.map((_, i) => `<i class="${cleared(o, i) ? 'on' : ''}"></i>`).join('')}<span>${c} of ${o.lines.length} lines passed</span></div></div></a>`;
}
function leave() { O = null; board = null; R.g = null; T.p = null; turn++; }
function home() {
  leave(); S.id = 'home'; const it = at(['e4', 'e5', 'Nf3', 'Nc6', 'Bc4']), sc = at(['e4', 'c5', 'Nf3', 'd6', 'd4']);
  const arrow = '<svg class="over" viewBox="0 0 800 800" aria-hidden="true"><path fill="#2b48e8" transform="translate(250 350) rotate(45)" d="M26-9H101v-17L135 0 101 26V9H26z"/></svg>';
  main.innerHTML = `<section class="hero"><div><h1>Learn, play and review your chess</h1><p>Openings with a trainer, a Stockfish opponent that explains itself, and a move by move review of your chess.com games.</p><a class="btn" href="#openings">Start with openings</a><a class="btn alt" href="#review">Review my games</a></div>${hero()}</section>
  <section class="band"><div class="feats">
  <a class="feat" href="#openings"><div class="pic">${miniBoard(it)}</div><h2>Openings</h2><p>Ten openings, 36 lines. Learn the goals, then play them from memory.</p></a>
  <a class="feat" href="#explain"><div class="pic">${miniBoard(sc)}${arrow}</div><h2>Explain</h2><p>Play both sides. The trainer names the opening and explains every move.</p></a>
  <a class="feat" href="#play"><div class="pic big">${pieceSvg(14)}${pieceSvg(5)}</div><h2>Play</h2><p>A full game against Stockfish at four strengths, with hints and take backs.</p></a>
  <a class="feat" href="#review"><div class="pic rate"><svg viewBox="0 0 300 300" aria-hidden="true"><path d="M0 60H300M0 120H300M0 180H300M0 240H300" stroke="#4a3f3d" stroke-width="2"/><path d="M0 226H34V244H66V206H98V178H128V196H160V150H190V122H222V140H250V84H300" fill="none" stroke="#f0705a" stroke-width="9" stroke-linejoin="round"/></svg></div><h2>Review</h2><p>Load your chess.com games, follow your rating and find your mistakes.</p></a>
  <a class="feat wide" href="#train"><div class="pic">${pieceSvg(2)}${pieceSvg(11)}${pieceSvg(9)}</div><div><h2>Train</h2><p>Solve the positions you got wrong in your own games, sorted into opening, attack, defend, trades and more.</p></div></a>
  </div></section>${foot()}`;
}
const foot = () => `<footer>Progress and settings are saved in this browser. MyChess is not connected to chess.com. Engine: <a href="https://github.com/nmrugg/stockfish.js">Stockfish.js 18</a>, free software under the <a href="stockfish-license.txt">GPL v3</a>. Opening names from <a href="https://github.com/lichess-org/chess-openings">lichess</a>.</footer>`;
function openings() {
  leave(); S.id = 'openings'; const w = OPENINGS.filter(o => o.side === 'w'), b = OPENINGS.filter(o => o.side === 'b');
  main.innerHTML = `<section class="band" id="sec-white"><div class="sec"><h1>Openings for White</h1><p>You move first, so you choose the kind of game. Pick one with 1.e4 or 1.d4 and stay with it for a while. <a href="#black">Go to Black</a></p></div><div class="cards">${[w[0], w[3], w[1], w[2], w[4]].map(card).join('')}</div></section>
  <section class="band black" id="sec-black"><div class="sec"><h2>Openings for Black</h2><p>You need one answer to 1.e4 and one to 1.d4. The first two make a solid pair.</p></div><div class="cards">${[b[0], b[3], b[1], b[2], b[4]].map(card).join('')}</div></section>${foot()}`;
}

// ---- trainer room ----
function roomHtml(title, sub, tabs = '', info = '') {
  turn++; Brain.load();
  main.innerHTML = `<div class="room"><div class="top"><div><h1>${title}</h1><p>${sub}</p></div>${tabs}</div>
  <div class="desk"><div class="left"><div id="board"></div><div class="ctl" id="ctl"></div></div><div class="side"><div class="coach"><div class="face">${pieceSvg(2)}</div><div id="say" aria-live="polite"></div></div><div class="acts" id="acts"></div><div class="panel" id="panel"></div></div></div>${info}</div>`;
  board = new Board($('board'), onMove); shown = null;
}
function room(o, id) {
  R.g = null; T.p = null; O = o; S.id = id; S.flip = false;
  if (!o) return id === 'explain' ? roomHtml('Explain', 'You play both sides and the trainer explains the position') : roomHtml('Play', 'A full game against Stockfish, with any opening');
  roomHtml(o.name, `You play ${o.side === 'w' ? 'White' : 'Black'}${o.against ? ' against ' + o.against : ''} · ECO ${o.eco}`,
    `<div class="tabs" role="tablist">${[['goals', 'Goals'], ['learn', 'Learn'], ['explain', 'Explain'], ['drill', 'Practise'], ['play', 'Play']].map(([k, n]) => `<button type="button" role="tab" id="tab-${k}" data-a="tab" data-v="${k}">${n}</button>`).join('')}</div>`,
    `<section class="info"><h2>Watch out for</h2>${o.slips.map(s => `<div><h3>${s[0]}</h3><p>${s[1]}</p></div>`).join('')}</section>`);
}
const mySide = () => O ? (O.side === 'w' ? 0 : 1) : S.me;
function enter(mode) {
  turn++; prep = null; S.mode = mode; S.on = false; S.over = ''; S.ev = null; S.hint = 0; S.miss = 0; S.moves = []; S.ply = 0;
  if (O) S.me = mySide();
  if (mode === 'goals') setGoal(S.goal);
  else if (mode === 'learn') { S.moves = sans(O.lines[S.line]); learnSay(); draw(); }
  else if (mode === 'explain') { if (O) { S.moves = sans(O.lines[0]); S.ply = Math.min(5, S.moves.length); } S.flip = mySide() === 1; explainLook(); }
  else if (mode === 'drill') startDrill();
  else { say('Ready for a game?', O ? `I will steer towards the ${O.name}. Once we leave the lesson moves, I play on my own and comment on yours.` : 'Pick a side and a strength. I name the opening, warn you about mistakes, and you can take moves back.'); draw(); }
}

function setGoal(i) {
  S.goal = i; const g = O.goals[i]; S.moves = sans(O.lines[0]).slice(0, g.ply); S.ply = g.ply; say(g.t, g.d); draw();
}

// Learn: walk through a line, move by move.
function learnSay() {
  const l = O.lines[S.line], n = S.ply;
  if (!n) say(l.n, `${l.when}. Play the blue arrow on the board or press Next, and I will explain each move.`);
  else { const m = l.moves[n - 1], who = (n - 1) % 2 ? 'Black' : 'White'; say(`${Math.ceil(n / 2)}${n % 2 ? '.' : '...'}${m.san}`, m.say, n === l.moves.length && `Your plan from here: ${l.plan}`); }
}

// Practise: the trainer plays the other side, you supply your moves.
let target = 0, slipped = false;
function startDrill() {
  const o = O; let c = o.lines.map((_, i) => i); const open = c.filter(i => !cleared(o, i)); if (open.length) c = open;
  target = S.pickLine >= 0 ? S.pickLine : rand(c); slipped = false; S.on = true; S.moves = []; S.ply = 0; S.miss = 0; S.hint = 0; S.over = '';
  say('Your turn to remember', `I play ${o.side === 'w' ? 'Black' : 'White'}. Find the moves from the lesson.` + (S.pickLine >= 0 ? ` We are playing: ${o.lines[target].n}.` : ''), o.side === 'w' && 'What is your first move?');
  draw(); if (S.me === 1) reply();
}
const nextMove = () => O.lines[target].moves[S.moves.length];
function push(s) { S.moves.push(s); S.ply = S.moves.length; S.hint = 0; }
function reply() {
  const t = ++turn; setTimeout(() => {
    if (t !== turn) return; const m = nextMove(); if (!m) return finish();
    push(m.san); const good = S.good; S.good = null;
    say(`I play ${m.san}`, good && `Your ${good.san}: ${good.say}`, m.say); if (!nextMove()) return finish(true); draw();
  }, S.moves.length ? 650 : 450);
}
function finish() {
  const l = O.lines[target]; S.on = false; S.over = 'done'; if (!S.miss) clear(O, target);
  say(S.miss ? 'Line complete' : 'Perfect, line passed', S.miss ? `You finished “${l.n}” with ${S.miss} ${S.miss > 1 ? 'slips' : 'slip'}. Do it once without a slip or hint to pass it.` : `You played “${l.n}” from memory.`, `Your plan from here: ${l.plan}`); draw();
}
function drillMove(s) {
  let m = nextMove();
  if (S.pickLine < 0 && m.san !== s) { // another lesson line that shares these moves is just as good
    const i = O.lines.findIndex(l => l.moves[S.moves.length]?.san === s && S.moves.every((x, k) => l.moves[k].san === x)); if (i >= 0) { target = i; m = nextMove(); }
  }
  if (m.san === s) { S.good = m; push(s); say(`${s} is right`, m.say); draw(); if (nextMove()) reply(); else { turn++; finish(); } return; }
  S.miss++; const other = O.lines.some(l => l.moves[S.moves.length]?.san === s && S.moves.every((x, k) => l.moves[k].san === x));
  say(`${s} is not the lesson move`, other ? `That belongs to a different line. In “${O.lines[target].n}” you play something else here.` : 'Let me check what it would do...'); draw();
  if (!other) judge(S.moves.slice(), s).then(j => { if (j.t !== turn) return; say(`${s} is not the lesson move`, j.loss > 150 ? `It also costs you about ${pawns(j.loss)}. My answer would be ${j.best}.` : j.loss > 60 ? `It is playable, but it gives me an easier game after ${j.best}.` : 'It is a playable move, but this opening has a clearer idea here.', 'Try again, or ask for a hint.'); draw(); });
  return false;
}
async function judge(moves, s) {
  const t = turn, [a, b] = await Promise.all([ask({ cmd: 'think', moves, ms: 300 }), ask({ cmd: 'think', moves: moves.concat(s), ms: 300 })]);
  return { t, loss: Math.max(0, clampEv(a.score) + clampEv(b.score)), best: b.san };
}
const clampEv = v => Math.max(-1500, Math.min(1500, v));
const pawns = v => { const n = Math.round(v / 100); return n >= 12 ? 'the game' : n <= 1 ? 'a pawn' : `${n} pawns’ worth`; };
function hint() {
  if (S.mode === 'train') return trainHint();
  if (S.mode === 'drill') {
    const m = nextMove(), r = at(S.moves).move(m.san); if (!S.hint) S.miss++; S.hint = Math.min(2, S.hint + 1);
    S.marks = S.hint === 1 ? r.from : r.from + r.to; say('Hint', S.hint === 1 ? 'Move the piece in the blue frame. Ask again to see where it goes.' : `Play ${m.san}. ${m.say}`); draw();
  } else {
    const b = bookMoves(at(S.moves))[0];
    if (b) { const r = at(S.moves).move(b.san); S.marks = r.from + r.to; say(`Try ${b.san}`, b.say); draw(); return; }
    const t = turn; say('Let me look...'); draw(); (prep || ask({ cmd: 'think', moves: S.moves, ms: 500 })).then(r => { if (t !== turn || !r.san) return; S.marks = r.from + r.to; say(`Try ${r.san}`, r.pv.length > 2 ? `I expect ${r.pv[1]} in reply, and then ${r.pv[2]}.` : ''); draw(); });
  }
}

// Free play: book moves first, then the engine.
function bookMoves(p) {
  const l = BOOK.get(p.key()) || [], mine = O ? l.filter(x => x.o === O) : []; return mine.length ? mine : l;
}
function startPlay() {
  turn++; S.on = true; S.over = ''; S.ev = null; S.hint = 0; S.moves = [];
  if (S.from !== 'start' && O) S.moves = sans(O.lines[+S.from]);
  S.ply = S.moves.length;
  const mine = S.moves.length % 2 === S.me;
  say('Good luck', S.moves.length ? `We start after “${O.lines[+S.from].n}”. Your plan: ${O.lines[+S.from].plan}` : mine ? 'You have the first move.' : 'I have the first move.');
  draw(); if (mine) think(); else trainerMove([], 500);
}
function think() { const p = at(S.moves); prep = p.end() ? null : ask({ cmd: 'think', moves: S.moves.slice(), ms: 500 }); }
const white = (v, ply) => ply % 2 ? -v : v;
function setEv(v, ply) { S.ev = white(v, ply); }
function over() {
  const e = at(S.moves).end(); if (!e) return false;
  S.on = false; S.over = e; turn++; const won = S.moves.length % 2 !== S.me;
  if (e === 'mate') { S.ev = S.moves.length % 2 ? 3e4 : -3e4; say(won ? 'Checkmate, you win' : 'Checkmate', won ? 'Well played. Try the next strength when you are ready.' : 'I got you this time. Step back through the moves to see where it turned, or take back and try again.'); }
  else say('Draw', { stalemate: 'Stalemate: the side to move has no legal move but is not in check.', fifty: 'Fifty moves without a capture or pawn move.', repetition: 'The same position came up three times.', material: 'Neither side has enough pieces left to win.' }[e]);
  draw(); return true;
}
async function trainerMove(words, delay) {
  const t = ++turn, p = at(S.moves), l = bookMoves(p); let s, note = '';
  const pause = new Promise(r => setTimeout(r, delay));
  if (l.length) { const m = rand(l); s = m.san; note = m.say; } else s = (await ask({ cmd: 'pick', moves: S.moves.slice(), level: S.level })).san;
  await pause; if (t !== turn) return;
  push(s); if (over()) return;
  say(words[0] || `I play ${s}`, ...words.slice(1), (words[0] ? `I play ${s}. ` : '') + note); draw(); think();
}
function principle(before, s) {
  const n = before.length, c = s.replace(/[+#x]/g, '');
  if (c.startsWith('O-O')) return 'Your king is safe and a rook joins the game.';
  if (/^Q/.test(c) && n < 12) return 'Be careful with an early queen. I may gain time by attacking her.';
  if (/^[NB]/.test(c) && n < 24) { const r = at(before).move(s); if (/[18]$/.test(r.from)) return 'You bring a new piece into the game. That is what the opening is for.'; return 'Fine, but remember the pieces that have not moved yet.'; }
  if (/^[a-h]?x?[de][45]$/.test(s.replace(/[+#]/g, ''))) return 'You fight for the centre.';
  if (/^K/.test(c) && n < 24) return 'Moving the king early means you can no longer castle.';
  if (s.includes('x')) return 'A fair trade.';
  return '';
}
async function playMove(s) {
  const before = S.moves.slice(), bk = bookMoves(at(before)).find(b => b.san === s), a = prep || ask({ cmd: 'think', moves: before, ms: 400 }); prep = null;
  push(s); const t = ++turn; if (over()) return;
  if (bk) { say(`${s}, straight from the book`, bk.say); draw(); return trainerMove([`${s}, straight from the book`, bk.say], 900); }
  say(`You played ${s}`, 'Let me think...'); draw();
  const [x, y] = await Promise.all([a, ask({ cmd: 'think', moves: S.moves.slice(), ms: 450 })]); if (t !== turn) return;
  const loss = x.san === s ? 0 : Math.max(0, clampEv(x.score) + clampEv(y.score)); setEv(y.score, S.moves.length);
  let w;
  if (y.score < -29000) w = [`${s} is winning`, 'You have a forced checkmate.'];
  else if (y.score > 29000 && loss > 100) w = [`${s} allows checkmate`, `The danger starts with ${y.san}. Take it back and look at ${x.san}.`];
  else if (loss > 180) w = [`${s} is a mistake`, `It costs you about ${pawns(loss)}. My strongest answer is ${y.san}. You could take it back and try ${x.san}.`];
  else if (loss > 80) w = [`${s} is a little loose`, `I would prefer ${x.san}. Watch out for ${y.san}.`];
  else w = [x.san === s ? `${s} is the move I would pick` : `${s} is fine`, principle(before, s)];
  const bm = bookMoves(at(before)).map(b => b.san);
  if (bm.length && loss <= 180) w.splice(1, 0, bm.includes(x.san) ? 'This leaves the lesson.' : `This leaves the lesson. The book move was ${bm[0]}.`);
  trainerMove(w, 200);
}
function takeBack() {
  const base = S.from !== 'start' && O ? O.lines[+S.from].moves.length : 0; turn++; S.over = ''; S.on = true;
  do S.moves.pop(); while (S.moves.length > base && S.moves.length % 2 !== S.me);
  S.ply = S.moves.length; S.hint = 0; say('Taken back', 'Look for my threats first, then choose again.'); draw(); if (S.moves.length % 2 === S.me) think(); else trainerMove([], 400);
}

function onMove(s) {
  S.marks = '';
  if (S.mode === 'explain') explainMove(s);
  else if (S.mode === 'train') return trainMove(s);
  else if (S.mode === 'learn') { const m = O.lines[S.line].moves[S.ply]; if (m.san === s) { S.ply++; learnSay(); draw(); } else { say(`${s} is not this line`, `The lesson continues with ${m.san}. Follow the blue arrow.`); draw(); return false; } }
  else if (S.mode === 'drill') return drillMove(s);
  else if (S.mode === 'play') playMove(s);
}

// ---- drawing ----
const btn = (a, t, alt, v = '', off) => `<button type="button" class="btn${alt ? ' alt' : ''}" data-a="${a}" data-v="${v}"${off ? ' disabled' : ''}>${t}</button>`;
function linePick(sel, any) {
  return `<h2>${any ? 'Which line?' : 'Common moves'}</h2><div class="pick">${any ? `<button type="button" data-a="dline" data-v="-1" aria-pressed="${sel < 0}"><b>Surprise me</b><small>I pick a line you have not passed yet</small></button>` : ''}${O.lines.map((l, i) => `<button type="button" data-a="${any ? 'dline' : 'line'}" data-v="${i}" aria-pressed="${i === sel}"><b>${l.n}</b><small>${l.when}</small>${cleared(O, i) ? '<em>Passed</em>' : ''}</button>`).join('')}</div>`;
}
function moveList() {
  if (!S.moves.length) return '';
  const n = S.moves;
  return n.length ? `<h2>Moves</h2><div class="mvs">${n.map((s, i) => (i % 2 ? '' : `<span>${i / 2 + 1}.</span>`) + `<button type="button" data-a="ply" data-v="${i + 1}"${i + 1 === S.ply ? ' aria-current="true"' : ''}>${s}${S.mode === 'review' && grade(R.g, i) ? `<sup title="${grade(R.g, i)[1]}">${grade(R.g, i)[2]}</sup>` : ''}</button>`).join('')}</div>` : '';
}
function evBar() {
  if (S.ev === null) return ''; const v = S.ev, a = Math.abs(v), pc = 100 / (1 + Math.exp(-v / 220));
  return `<h2>Who is better?</h2><div class="ev"><span>${a > 29000 ? (v > 0 ? 'White' : 'Black') + ' mates' : a < 45 ? 'About equal' : `${v > 0 ? 'White' : 'Black'} is ${a < 130 ? 'slightly better' : a < 350 ? 'clearly better' : 'winning'}`}</span></div><div class="bar"><i style="width:${pc.toFixed(1)}%"></i></div>`;
}
const put = (el, h) => { if (el._h !== h) { el._h = h; el.innerHTML = h; } };
let shown = null;
// Play the sound of a move when the board steps forward by exactly one.
function click() { const now = S.moves.slice(0, S.ply), was = shown; shown = now; if (was && now.length === was.length + 1 && was.every((x, i) => x === now[i])) Sound.play(now.at(-1)); }
function draw() {
  if (!board) return; click();
  const p = new Pos(); let last = null; S.moves.slice(0, S.ply).forEach(s => { const r = p.move(s); last = [r.m & 127, r.m >> 7 & 127]; });
  const live = S.ply === S.moves.length, l = O && O.lines[S.line];
  board.can = S.mode === 'learn' ? S.ply < S.moves.length : S.mode === 'explain' ? !p.end() : S.mode === 'train' ? !T.state && live : S.mode === 'goals' || S.mode === 'review' ? false : S.on && live && p.side === S.me;
  board.turn((S.mode === 'explain' ? S.flip : ['play', 'review', 'train'].includes(S.mode) ? (S.me === 1) !== S.flip : mySide() === 1));
  board.set(p, last);
  let mk = ''; if (S.mode === 'goals') mk = O.goals[S.goal].m; else if (S.mode === 'learn' && S.ply < S.moves.length) { const r = at(S.moves.slice(0, S.ply)).move(S.moves[S.ply]); mk = r.from + r.to; } else if ((live || S.mode === 'review') && S.marks) mk = S.marks;
  board.marks(mk);
  $('say').innerHTML = `<b>${esc(S.t)}</b>${S.p.map(x => `<p>${esc(x)}</p>`).join('')}`;
  document.querySelectorAll('[role=tab]').forEach(b => b.setAttribute('aria-selected', b.dataset.v === S.mode));
  $('ctl').innerHTML = S.mode === 'goals' ? '' : btn('go', 'Back', 1, -1, !S.ply) + `<span class="sp">${S.moves.length ? `Move ${Math.ceil(S.ply / 2)} of ${Math.ceil(S.moves.length / 2)}` : ''}</span>` + (['explain', 'play', 'review', 'train'].includes(S.mode) ? btn('flip', 'Flip', 1) : '') + btn('go', 'Next', S.mode !== 'learn' && S.mode !== 'review', 1, S.ply >= S.moves.length);
  let a = '', b = '';
  if (S.mode === 'goals') {
    a = btn('tab', 'Learn the moves', 0, 'learn');
    b = `<h2>What you want</h2><div class="pick">${O.goals.map((g, i) => `<button type="button" class="goal" data-a="goal" data-v="${i}" aria-pressed="${i === S.goal}"><b>${g.t}</b></button>`).join('')}</div>`;
  } else if (S.mode === 'learn') {
    if (S.ply === S.moves.length) a = btn('dline', 'Practise this line', 0, S.line) + btn('xfrom', 'Explore both sides', 1);
    b = linePick(S.line) + moveList();
  } else if (S.mode === 'explain') {
    a = btn('xclear', 'Start from move one', 1); b = explainPanel() + moveList();
  } else if (S.mode === 'train') {
    a = trainActs(); b = trainPanel() + moveList();
  } else if (S.mode === 'review') {
    a = btn('rslip', 'Next mistake', 0, '', !R.g.drop?.some((_, i) => i % 2 === R.g.me && grade(R.g, i))) + btn('rback', 'All games', 1); b = reviewPanel() + moveList();
  } else if (S.mode === 'drill') {
    a = S.over ? btn('again', 'Next line', 0) + btn('pfrom', 'Play on from here', 1, target) : btn('hint', 'Hint', 1, '', !board.can) + btn('again', 'Start over', 1);
    b = linePick(S.pickLine, true) + moveList();
  } else if (!S.on && !S.over) {
    a = btn('start', 'Start game', 0);
    b = `<div class="set"><fieldset><span>You play</span><div class="seg">${['White', 'Black'].map((n, i) => `<button type="button" data-a="me" data-v="${i}" aria-pressed="${S.me === i}">${n}</button>`).join('')}</div></fieldset><fieldset><span>Trainer strength</span><div class="seg">${['Easy', 'Medium', 'Hard', 'Max'].map((n, i) => `<button type="button" data-a="lvl" data-v="${i + 1}" aria-pressed="${S.level === i + 1}">${n}</button>`).join('')}</div><small>${['Makes plenty of mistakes', 'Stockfish limited to about 1500 Elo', 'Stockfish limited to about 2000 Elo', 'Stockfish at full strength'][S.level - 1]}</small></fieldset>${O ? `<label for="from">Start from<select id="from"><option value="start">Move one</option>${O.lines.map((l, i) => `<option value="${i}"${S.from === String(i) ? ' selected' : ''}>After: ${l.n}</option>`).join('')}</select></label>` : ''}</div>`;
  } else {
    a = (S.over ? btn('new', 'New game', 0) : btn('hint', 'Hint', 1, '', !board.can)) + btn('undo', 'Take back', 1, '', S.moves.length <= (S.from !== 'start' && O ? O.lines[+S.from].moves.length : 0) + (S.me && S.from === 'start' ? 1 : 0)) + (S.over ? '' : btn('new', 'New game', 1));
    const nm = openingOf(S.moves); b = (nm ? `<h2>Opening: ${esc(nm.n)}</h2>` : '') + evBar() + moveList();
  }
  // Only touch what changed, so a click is not lost when the trainer moves in the middle of it.
  const parts = b.split('<h2>'), box = $('panel');
  while (box.children.length > parts.length) box.lastChild.remove();
  while (box.children.length < parts.length) box.append(document.createElement('div'));
  parts.forEach((x, i) => put(box.children[i], i ? '<h2>' + x : x)); put($('acts'), a);
  const c = document.querySelector('.mvs [aria-current]'); if (c) { const m = c.parentNode; m.scrollTop = c.offsetTop - m.offsetTop - 60; }
}

function seek() { if (S.mode === 'explain') return explainLook(); if (S.mode === 'learn') learnSay(); if (S.mode === 'review') reviewSay(); draw(); }
function go(d) { const n = Math.max(0, Math.min(S.moves.length, S.ply + d)); if (n === S.ply) return; S.ply = n; seek(); }
const ACT = {
  tab: v => enter(v), goal: v => setGoal(+v), go: v => go(+v),
  ply: v => { S.ply = +v; seek(); },
  line: v => { S.line = +v; enter('learn'); }, dline: v => { S.pickLine = +v; enter('drill'); }, again: () => enter('drill'),
  hint, me: v => { S.me = +v; draw(); }, lvl: v => { S.level = +v; draw(); },
  start: () => { S.marks = ''; startPlay(); }, new: () => { const me = S.me; enter('play'); S.me = me; draw(); }, undo: () => { S.marks = ''; takeBack(); },
  flip: () => { S.flip = !S.flip; draw(); },
  xmove: v => explainMove(v), xclear: () => { S.moves = []; S.ply = 0; S.ev = null; explainLook(); }, xfrom: () => { const m = S.moves.slice(0, S.ply); enter('explain'); S.moves = m; S.ply = m.length; explainLook(); },
  rcls: v => { R.cls = v; drawReview(); }, rrange: v => { R.range = v; drawReview(); }, rmore: () => { R.show += 25; drawReview(); }, ropen: v => openGame(R.games[+v]), rback: () => { R.g = null; board = null; turn++; drawReview(); }, rslip: () => nextSlip(),
  tgo: v => trainNext(v), tnext: () => trainNext(), tback: () => trainBack(), tshow: () => { T.tried++; trainDone(T.p.best, 'show'); }, tmore: () => { T.want = Math.min(50, R.games.length && T.seen.length ? T.want + 5 : T.want); trainScan(); },
  tgame: () => { R.open = R.games.find(x => x.url === T.p.url); location.hash = 'review'; },
  pfrom: v => { enter('play'); S.from = String(v); S.marks = ''; startPlay(); },
};
main.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b) return; const id = [b.dataset.a, b.dataset.v]; if (id[0] !== 'hint') S.marks = ''; ACT[id[0]](id[1]); const n = [...main.querySelectorAll(`[data-a="${id[0]}"]`)].find(x => x.dataset.v === id[1]); if (n && document.activeElement === document.body) n.focus({ preventScroll: true }); });
main.addEventListener('pointerover', e => { const b = e.target.closest('[data-a=xmove]'); if (S.mode !== 'explain' || !board) return; const r = b && at(S.moves.slice(0, S.ply)).move(b.dataset.v); board.marks(r ? r.from + r.to : ''); });
main.addEventListener('click', e => { const g = e.target.closest('#evg'); if (!g) return; const b = g.getBoundingClientRect(); S.ply = Math.round((e.clientX - b.left) / b.width * S.moves.length); seek(); });
const mute = $('mute'), showMute = () => { mute.setAttribute('aria-pressed', Sound.on()); mute.title = mute.ariaLabel = Sound.on() ? 'Sound is on' : 'Sound is off'; }; mute.onclick = () => { Sound.toggle(); showMute(); }; showMute();
main.addEventListener('change', e => { if (e.target.id === 'from') S.from = e.target.value; });
addEventListener('keydown', e => { if (!board || S.mode === 'goals' || e.target.closest?.('select,dialog,input') || e.altKey || e.ctrlKey || e.metaKey) return; if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); });

function route(keep) {
  let h = location.hash.slice(1); if (h === 'free-play') h = 'play'; const o = OPENINGS.find(x => x.id === h), tab = o || ['openings', 'white', 'black'].includes(h) ? 'openings' : h;
  document.querySelectorAll('nav a').forEach(a => a.hash === '#' + tab ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
  if (o || h === 'play' || h === 'explain') { if (S.id === h && board) return; room(o || null, h); if (!keep) { Object.assign(S, { line: 0, goal: 0, pickLine: -1, from: 'start', marks: '' }); if (!o) S.me = 0; enter(o ? 'goals' : h); } return scrollTo(0, 0); }
  if (h === 'review') { leave(); S.id = h; S.mode = 'list'; drawReview(); if (R.user && !R.state) loadGames(R.user); if (R.open) { const g = R.open; R.open = null; openGame(g); } return scrollTo(0, 0); }
  if (h === 'train') { leave(); S.id = h; S.mode = 'list'; trainLoad(); trainDraw(); if (R.user && !T.list.length) trainScan(); return scrollTo(0, 0); }
  if (tab === 'openings') { if (S.id !== 'openings') openings(); return h === 'openings' ? scrollTo(0, 0) : $('sec-' + h).scrollIntoView(); }
  home(); scrollTo(0, 0);
}
addEventListener('hashchange', () => route());
// Keep the lesson or game in place when a new version of the page loads.
const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: { ...S }, target }));
const boot = d => {
  if (d?.S && board === null && ['explain', 'play', ...OPENINGS.map(o => o.id)].includes(d.S.id) && d.S.id === location.hash.slice(1)) {
    route(true); Object.assign(S, d.S); target = d.target || 0; draw();
    if (S.on && S.moves.length % 2 !== S.me) S.mode === 'drill' ? reply() : S.mode === 'play' && trainerMove([], 300);
  } else route();
};
hot?.ready ? hot.ready(boot) : boot(hot?.data);
ecoReady.then(() => { if (S.mode === 'explain') explainLook(); else if (S.id === 'review') drawReview(); });
