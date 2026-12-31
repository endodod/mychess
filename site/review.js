// Chess.com games: rating graph, game list and move by move review.
const R = { user: '', games: [], cls: '', range: '1m', state: '', msg: '', show: 15, g: null, an: 0, tok: 0 };
try { R.user = localStorage.getItem('mc-user') || ''; } catch (e) {}
const RANGES = { '24h': ['24 hours', 864e5], '7d': ['7 days', 7 * 864e5], '1m': ['month', 30 * 864e5], '1y': ['year', 365 * 864e5] };
const DRAWS = ['agreed', 'repetition', 'stalemate', 'insufficient', '50move', 'timevsinsufficient'];
const HOW = { checkmated: 'by checkmate', resigned: 'by resignation', timeout: 'on time', abandoned: 'game abandoned', agreed: 'by agreement', repetition: 'by repetition', stalemate: 'by stalemate', insufficient: 'too few pieces', '50move': 'by the fifty move rule', timevsinsufficient: 'time against too few pieces' };
const cap = s => s[0].toUpperCase() + s.slice(1);
function pgnMoves(t) { return t.replace(/^\[.*\]\s*$/gm, '').replace(/\{[^}]*\}/g, ' ').replace(/\$\d+/g, ' ').replace(/\d+\.+/g, ' ').split(/\s+/).filter(x => x && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(x)); }
function toGame(g, user) {
  if (g.rules !== 'chess' || !g.pgn || /\[SetUp "1"\]/.test(g.pgn)) return null;
  const me = g.white.username.toLowerCase() === user ? 0 : 1, a = me ? g.black : g.white, b = me ? g.white : g.black;
  return { url: g.url, end: g.end_time * 1000, cls: g.time_class, rated: g.rated !== false, me, name: a.username, op: b.username, my: a.rating, opr: b.rating, res: a.result === 'win' ? 'w' : DRAWS.includes(a.result) ? 'd' : 'l', how: HOW[a.result === 'win' ? b.result : a.result] || '', acc: g.accuracies, pgn: g.pgn };
}
// chess.com asks for one request at a time. The /cc/ path is this site's own relay, used if the direct call is blocked.
let via = 'https://api.chess.com/pub/'; const onClaude = /claude/.test(location.hostname);
async function cc(path, tries = 3) {
  let r; try { r = await fetch(via + path); } catch (e) { if (via === '/cc/' || onClaude) throw e; via = '/cc/'; return cc(path, tries); }
  if (r.status === 429 && tries) { await new Promise(f => setTimeout(f, 2500)); return cc(path, tries - 1); }
  if (r.status === 404) throw Error(/json/.test(r.headers.get('content-type')) ? '404' : 'The relay to chess.com is not set up'); if (!r.ok) throw Error('chess.com answered with ' + r.status); return r.json();
}
async function loadGames(name) {
  const t = ++R.tok, u = name.trim().toLowerCase(); if (!/^[a-z0-9_-]{2,30}$/.test(u)) { R.msg = 'That does not look like a chess.com username.'; R.state = 'error'; return drawReview(); }
  Object.assign(R, { user: name.trim(), games: [], cls: '', state: 'loading', msg: 'Asking chess.com for your games...', show: 15 }); drawReview();
  try {
    const all = (await cc(`player/${u}/games/archives`)).archives || [], from = new Date(Date.now() - 396 * 864e5), min = from.getFullYear() * 100 + from.getMonth() + 1;
    if (t !== R.tok) return; try { localStorage.setItem('mc-user', R.user); } catch (e) {}
    const months = all.map(x => x.split('/').slice(-2)).filter(([y, m]) => y * 100 + +m >= min).reverse();
    for (const [i, [y, m]] of months.entries()) {
      const d = await cc(`player/${u}/games/${y}/${m}`); if (t !== R.tok) return;
      R.games.push(...d.games.map(g => toGame(g, u)).filter(Boolean)); R.games.sort((a, b) => b.end - a.end);
      R.msg = `Loaded ${i + 1} of ${months.length} months`; if (!R.g) drawReview();
    }
    R.state = 'done'; R.msg = R.games.length ? '' : 'No standard games in the last year for this player.';
  } catch (e) { if (t !== R.tok) return; R.state = 'error'; R.msg = e.message === '404' ? `chess.com has no player called ${name}.` : e instanceof TypeError ? onClaude ? 'This copy of MyChess is not allowed to contact chess.com. Loading games works on its own web address.' : 'I could not reach chess.com from this page. Check your connection and try again.' : e.message + '. Try again in a minute.'; }
  if (!R.g) drawReview();
}

// ---- rating graph ----
const rated = () => R.games.filter(g => g.rated && g.cls === R.cls);
function windowed() {
  const now = Date.now(), t0 = now - RANGES[R.range][1], all = rated().slice().reverse(), i = all.findIndex(g => g.end >= t0), ins = i < 0 ? [] : all.slice(i), before = i < 0 ? all.at(-1) : all[i - 1];
  return { now, t0, ins, before, start: before ? before.my : ins[0]?.my, last: (ins.at(-1) || before)?.my };
}
function graph() {
  const el = document.getElementById('elo'); if (!el) return; const w = el.clientWidth, h = 280, L = 46, Rr = 54, T = 16, B = 30, { now, t0, ins, before, start, last } = windowed();
  if (last === undefined) { el.innerHTML = ''; return; }
  const v = ins.map(g => g.my).concat(start), lo0 = Math.min(...v), hi0 = Math.max(...v), pad = Math.max(12, (hi0 - lo0) * .12), lo = lo0 - pad, hi = hi0 + pad;
  const x0 = before ? t0 : ins[0].end, X = t => L + (t - t0) / (now - t0) * (w - L - Rr), Y = r => T + (hi - r) / (hi - lo) * (h - T - B);
  const step = [5, 10, 20, 25, 50, 100, 200, 500].find(s => (hi - lo) / s <= 5) || 1000; let g = ''; for (let r = Math.ceil(lo / step) * step; r <= hi; r += step) g += `<path d="M${L} ${Y(r).toFixed(1)}H${w - Rr}" class="grid"/><text x="${L - 8}" y="${Y(r) + 4}" text-anchor="end">${r}</text>`;
  const n = w < 520 ? 3 : 5, f = { '24h': { hour: '2-digit', minute: '2-digit' }, '7d': { weekday: 'short', day: 'numeric' }, '1m': { day: 'numeric', month: 'short' }, '1y': { month: 'short', year: '2-digit' } }[R.range];
  for (let i = 0; i <= n; i++) { const t = t0 + (now - t0) * i / n; g += `<text x="${X(t).toFixed(1)}" y="${h - 8}" text-anchor="${i ? i === n ? 'end' : 'middle' : 'start'}">${new Date(t).toLocaleString([], f)}</text>`; }
  // Ratings only change when a game ends, so the line moves in steps.
  const d = `M${X(x0).toFixed(1)} ${Y(start).toFixed(1)}` + ins.map(q => `H${X(q.end).toFixed(1)}V${Y(q.my).toFixed(1)}`).join('') + `H${X(now).toFixed(1)}`;
  el.innerHTML = `<svg viewBox="0 0 ${w} ${h}" height="${h}" role="img" aria-label="${cap(R.cls)} rating over the last ${RANGES[R.range][0]}, from ${start} to ${last}">${g}<path d="${d}" class="ln"/>${ins.length <= 40 ? ins.map(q => `<circle cx="${X(q.end).toFixed(1)}" cy="${Y(q.my).toFixed(1)}" r="4" class="pt"/>`).join('') : ''}<text x="${w - Rr + 8}" y="${Y(last) + 5}" class="end">${last}</text><g id="cross" hidden><path class="cr"/><circle r="6" class="pt"/></g></svg><div id="tip" hidden></div>`;
  const svg = el.firstChild, tip = el.lastChild, cr = svg.querySelector('#cross');
  const near = e => { if (!ins.length) return null; const px = e.clientX - svg.getBoundingClientRect().left; return ins.reduce((a, q) => Math.abs(X(q.end) - px) < Math.abs(X(a.end) - px) ? q : a); };
  svg.onpointermove = e => { const q = near(e); if (!q) return; const x = X(q.end), i = ins.indexOf(q), diff = q.my - (i ? ins[i - 1].my : start); cr.removeAttribute('hidden'); cr.children[0].setAttribute('d', `M${x} ${T}V${h - B}`); cr.children[1].setAttribute('cx', x); cr.children[1].setAttribute('cy', Y(q.my)); tip.hidden = false; tip.innerHTML = `<b>${q.my}</b> ${diff > 0 ? '+' : ''}${diff}<br>${{ w: 'Won', d: 'Drew', l: 'Lost' }[q.res]} against ${esc(q.op)}<br>${when(q.end)}`; tip.style.left = Math.max(0, Math.min(w - 190, x + (x > w / 2 ? -200 : 14))) + 'px'; };
  svg.onpointerleave = () => { cr.setAttribute('hidden', ''); tip.hidden = true; }; svg.onclick = e => { const q = near(e); if (q && e.pointerType !== 'touch') openGame(q); };
}
const when = t => new Date(t).toLocaleString([], { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
const gro = new ResizeObserver(() => graph());

const whoForm = t => `<form id="who"><label for="user">chess.com username</label><div><input id="user" value="${esc(R.user)}" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="30"><button class="btn">${t}</button></div></form>`;
const whoSubmit = f => { document.getElementById('who').onsubmit = e => { e.preventDefault(); const u = document.getElementById('user').value.trim(); if (u) f(u); }; };
function drawReview() {
  if (S.id === 'train') return R.state === 'error' && trainDraw(); if (S.id !== 'review' || R.g) return;
  const classes = ['rapid', 'blitz', 'bullet', 'daily'].filter(c => R.games.some(g => g.cls === c && g.rated)); if (!classes.includes(R.cls)) R.cls = classes.map(c => [c, R.games.slice(0, 200).filter(g => g.cls === c).length]).sort((a, b) => b[1] - a[1])[0]?.[0] || '';
  const seg = (a, items, v) => `<div class="seg">${items.map(([k, n]) => `<button type="button" data-a="${a}" data-v="${k}" aria-pressed="${k === v}">${n}</button>`).join('')}</div>`;
  let h = `<div class="room"><div class="top"><div><h1>Review your games</h1><p>Your chess.com games and rating, straight from the public chess.com data</p></div>${whoForm(R.games.length ? 'Reload' : 'Load games')}</div>`;
  if (R.msg) h += `<p class="note${R.state === 'error' ? ' bad' : ''}" role="status">${esc(R.msg)}</p>`;
  if (R.cls) {
    const w = windowed(), n = r => w.ins.filter(g => g.res === r).length, ch = w.last - w.start, v = w.ins.map(g => g.my).concat(w.start);
    h += `<div class="filters">${seg('rcls', classes.map(c => [c, cap(c)]), R.cls)}${seg('rrange', Object.keys(RANGES).map(k => [k, k]), R.range)}</div>
    <div class="stats"><div><span>${cap(R.cls)} rating</span><b>${w.last}</b></div><div><span>Last ${RANGES[R.range][0]}</span><b>${ch > 0 ? '+' : ''}${ch}</b></div><div><span>Won, drawn, lost</span><b>${n('w')} / ${n('d')} / ${n('l')}</b></div><div><span>Highest and lowest</span><b>${Math.max(...v)} / ${Math.min(...v)}</b></div></div>
    <div id="elo"></div><p class="soft">${w.ins.length ? '' : `No rated ${R.cls} games in the last ${RANGES[R.range][0]}, so the line is flat. `}Each step is one rated game. chess.com refreshes this data up to every 12 hours, so your newest games can be missing.</p>`;
  }
  if (R.games.length) h += `<h2 class="gh">Latest games</h2><div class="games">${R.games.slice(0, R.show).map((g, i) => { g.moves ??= pgnMoves(g.pgn); g.on = g.on || (ECO && openingOf(g.moves)); return `<button type="button" data-a="ropen" data-v="${i}"><i class="${g.res}">${{ w: 'Won', d: 'Draw', l: 'Lost' }[g.res]}</i><span><b>${esc(g.op)} (${g.opr})</b><small>${g.on ? esc(g.on.n) : 'Opening not named'}</small></span><span class="gm">${cap(g.cls)}${g.rated ? '' : ', unrated'}<small>${when(g.end)}</small></span></button>`; }).join('')}</div>${R.games.length > R.show ? '<div class="acts"><button type="button" class="btn alt" data-a="rmore">Show more games</button></div>' : ''}`;
  main.innerHTML = h + '</div>'; const e = document.getElementById('elo'); gro.disconnect(); if (e) { gro.observe(e); graph(); }
  whoSubmit(loadGames);
}

// ---- one game ----
const chance = v => 100 / (1 + Math.exp(-.00368208 * Math.max(-1000, Math.min(1000, v)))); // winning chances for White, from centipawns
const GRADE = [[20, 'Blunder', '??'], [10, 'Mistake', '?'], [5, 'Inaccuracy', '?!']];
function openGame(g) {
  R.g = g; const k = ++R.an; g.moves ??= pgnMoves(g.pgn); const p = new Pos(); let n = 0; for (const s of g.moves) { if (!p.move(s)) break; n++; } g.moves = g.moves.slice(0, n);
  O = null; roomHtml(`${esc(g.name)} against ${esc(g.op)}`, `${{ w: 'You won', d: 'Draw', l: 'You lost' }[g.res]} ${g.how} · ${cap(g.cls)} · ${when(g.end)} · <a href="${esc(/^https:\/\/www\.chess\.com\//.test(g.url) ? g.url : 'https://www.chess.com')}">Open on chess.com</a>`);
  Object.assign(S, { mode: 'review', on: false, over: '', me: g.me, moves: g.moves, ply: 0, ev: null, marks: '' }); reviewSay(); draw(); scrollTo(0, 0); if (!g.ev) analyse(g, k);
}
// Look at every position of a game. Returns false if it was stopped.
async function scan(g, step, live) {
  g.moves ??= pgnMoves(g.pgn); if (g.ev) return true; if (!g.legal) { const p = new Pos(); let n = 0; for (const s of g.moves) { if (!p.move(s)) break; n++; } g.moves = g.moves.slice(0, n); g.legal = 1; }
  const ev = [], best = [];
  for (let i = 0; i <= g.moves.length; i++) { if (!live()) return false; const r = await Brain.ask({ cmd: 'think', moves: g.moves.slice(0, i), ms: 150, low: true }); ev.push(white(r.score, i)); best.push(r); step(Math.round(i / g.moves.length * 100), i); }
  g.best = best; g.drop = g.moves.map((s, i) => best[i].san === s ? 0 : Math.max(0, (chance(ev[i]) - chance(ev[i + 1])) * (i % 2 ? -1 : 1))); g.ev = ev;
  g.score = [0, 1].map(c => { const a = g.drop.filter((_, i) => i % 2 === c).map(d => Math.max(0, Math.min(100, 103.1668 * Math.exp(-.04354 * d) - 3.1669))); return a.length ? a.reduce((x, y) => x + y) / a.length : 100; });
  return true;
}
async function analyse(g, k) {
  const live = () => k === R.an && R.g === g && S.mode === 'review', show = () => { if (live()) { reviewSay(); draw(); } }; Brain.load(); await Brain.ready();
  if (await scan(g, (f, i) => { g.pct = f; if (i % 4 === 0 && !g.ev) show(); }, live)) show();
}
const grade = (g, i) => g.drop && GRADE.find(x => g.drop[i] >= x[0]);
function reviewSay() {
  const g = R.g, n = S.ply; S.marks = ''; S.ev = g.ev ? g.ev[n] : null;
  if (!g.ev) { return n ? say(`${Math.ceil(n / 2)}${n % 2 ? '.' : '...'}${g.moves[n - 1]}`, describe(g.moves.slice(0, n - 1), g.moves[n - 1]), `Stockfish is checking the game, ${g.pct || 0}% done.`) : say('Checking your game', `Stockfish is going through every move, ${g.pct || 0}% done. You can already step through it.`); }
  if (!n) { const c = l => g.drop.filter((_, i) => i % 2 === g.me && grade(g, i)?.[1] === l).length, w = (a, s, p) => `${a} ${a === 1 ? s : p}`; if (!g.drop.some((_, i) => i % 2 === g.me && grade(g, i))) return say('Your game at a glance', 'Stockfish found no mistakes in your moves. Well played.'); return say('Your game at a glance', `You made ${w(c('Blunder'), 'blunder', 'blunders')}, ${w(c('Mistake'), 'mistake', 'mistakes')} and ${w(c('Inaccuracy'), 'inaccuracy', 'inaccuracies')}.`, 'Jump through them with “Next mistake”.'); }
  const i = n - 1, s = g.moves[i], q = grade(g, i), b = g.best[i], who = i % 2 === g.me ? 'your' : 'the opponent’s', c = v => Math.round(i % 2 ? 100 - chance(v) : chance(v));
  const isBook = !!ecoAt(at(g.moves.slice(0, n)));
  if (q) S.marks = b.from + b.to;
  say(`${Math.ceil(n / 2)}${n % 2 ? '.' : '...'}${s}` + (q ? ` is ${q[1] === 'Inaccuracy' ? 'an' : 'a'} ${q[1].toLowerCase()}` : b.san === s ? ' is the best move' : isBook ? ' is a known opening move' : ' is fine'), describe(g.moves.slice(0, i), s), q && `It drops ${who} winning chances from ${c(g.ev[i])}% to ${c(g.ev[n])}%. Better was ${b.san}. ${describe(g.moves.slice(0, i), b.san)}`);
}
function reviewPanel() {
  const g = R.g, o = openingOf(g.moves); let h = '';
  if (g.ev) {
    const W = 600, H = 110, x = i => (i / Math.max(1, g.moves.length) * W).toFixed(1), y = v => (H - chance(v) / 100 * H).toFixed(1), c = i => i === g.me ? 'You' : 'Opponent', a = g.acc && [g.acc.white, g.acc.black];
    h += `<h2>Accuracy</h2><div class="stats sm">${[g.me, 1 - g.me].map(i => `<div><span>${c(i)}</span><b>${g.score[i].toFixed(1)}%</b>${a ? `<span>chess.com says ${a[i].toFixed(1)}%</span>` : ''}</div>`).join('')}</div>
    <h2>Winning chances</h2><svg class="evg" id="evg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Winning chances for White after each move"><path d="M0 0H${W}V${H}H0z" fill="#171313"/><path d="M0 ${H}${g.ev.map((v, i) => `L${x(i)} ${y(v)}`).join('')}L${W} ${H}z" fill="#fff"/><path d="M0 ${H / 2}H${W}" stroke="#8a7d7a" vector-effect="non-scaling-stroke"/><path d="M${x(S.ply)} 0V${H}" stroke="#2b48e8" stroke-width="3" vector-effect="non-scaling-stroke"/></svg><p class="soft">White’s share is the light area. Click to jump to a move.</p>`;
  }
  return (o ? `<h2>Opening: ${esc(o.n)}</h2>` : '') + h;
}
function nextSlip() { const g = R.g; for (let i = S.ply; i < g.moves.length; i++) if (i % 2 === g.me && ['Blunder', 'Mistake', 'Inaccuracy'].includes(grade(g, i)?.[1])) { S.ply = i + 1; reviewSay(); return draw(); } S.ply = 0; reviewSay(); draw(); }
