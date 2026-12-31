// Stockfish in a Web Worker, opening names and sounds.
const uciOf = m => sqName(m & 127) + sqName(m >> 7 & 127) + ('  nbrq'[m >> 14 & 7] || '').trim();
const Brain = (() => {
  let sf = null, state = 'off', cur = null, small = null, id = 0; const q = [], wait = new Map(), wake = [];
  // The small engine in engine.js answers until Stockfish has loaded, or if it cannot load.
  const local = d => new Promise(r => setTimeout(() => r(Engine.handle(d)), 20));
  function drop() { small = false; for (const w of wait.values()) local(w.d).then(w.r); wait.clear(); }
  function backup(d) {
    if (d.level > 3) d.level = 3;
    if (small === null) try { small = new Worker('engine.js'); small.onerror = drop; small.onmessage = e => { const w = wait.get(e.data.id); wait.delete(e.data.id); w?.r(e.data.r); }; } catch (e) { small = false; }
    return small ? new Promise(r => { wait.set(++id, { d, r }); small.postMessage({ id, ...d }); }) : local(d);
  }
  const settle = s => { state = s; wake.splice(0).forEach(f => f()); };
  function fail() { if (state === 'failed') return; sf?.terminate(); sf = null; const left = (cur ? [cur] : []).concat(q.splice(0)); cur = null; settle('failed'); left.forEach(j => backup(j.d).then(j.r)); }
  function load() {
    if (state !== 'off') return; state = 'loading';
    try { sf = new Worker('stockfish.js'); } catch (e) { return fail(); }
    sf.onerror = fail; sf.onmessage = e => String(e.data).split('\n').forEach(line); sf.postMessage('uci');
    setTimeout(() => state === 'loading' && fail(), 60000);
  }
  function line(l) {
    if (l === 'uciok') return sf.postMessage('isready');
    if (l === 'readyok' && state === 'loading') { settle('ready'); return next(); }
    if (!cur) return;
    if (l.startsWith('info') && l.includes(' pv ')) {
      const g = k => (l.match(new RegExp(` ${k} (-?\\d+)`)) || [])[1], mate = g('mate');
      cur.out[(g('multipv') || 1) - 1] = { depth: +g('depth'), score: mate !== undefined ? (mate > 0 ? 30000 - mate : -30000 - +mate) : +g('cp'), uci: l.split(' pv ')[1].trim().split(' ').slice(0, 5) };
    } else if (l.startsWith('bestmove')) { const j = cur; cur = null; j.r(finish(j, l.split(' ')[1])); next(); }
  }
  function finish(j, best) {
    const p = at(j.d.moves), lines = j.out.filter(Boolean).map(o => {
      const x = new Pos(p.fen()), pv = []; let first = null;
      for (const u of o.uci) { const l = x.legal(), m = l.find(k => uciOf(k) === u); if (m === undefined) break; first ??= u; pv.push(x.san(m, l)); x.make(m); }
      return { san: pv[0], pv, score: o.score, depth: o.depth, from: first?.slice(0, 2), to: first?.slice(2, 4) };
    }).filter(o => o.san);
    if (j.d.cmd === 'pick') {
      if (j.d.level === 1) return lines.map(o => ({ san: o.san, s: Math.max(-2000, Math.min(2000, o.score)) + (Math.random() + Math.random() - 1) * 220 })).sort((a, b) => b.s - a.s)[0];
      const l = p.legal(), m = l.find(k => uciOf(k) === best); return { san: p.san(m ?? l[0], l) };
    }
    return { ...lines[0], lines };
  }
  function next() {
    if (state !== 'ready' || cur || !q.length) return;
    const i = q.findIndex(j => !j.d.low); cur = q.splice(i < 0 ? 0 : i, 1)[0]; cur.out = [];
    const d = cur.d, pick = d.cmd === 'pick', elo = pick && { 2: 1500, 3: 2000 }[d.level], p = new Pos(), u = [];
    for (const s of d.moves) u.push(uciOf(p.move(s).m));
    sf.postMessage(`setoption name MultiPV value ${pick && d.level === 1 ? 8 : d.n || 1}`);
    sf.postMessage(`setoption name UCI_LimitStrength value ${!!elo}`); if (elo) sf.postMessage(`setoption name UCI_Elo value ${elo}`);
    sf.postMessage('position startpos' + (u.length ? ' moves ' + u.join(' ') : ''));
    sf.postMessage(pick && d.level === 1 ? 'go depth 4' : `go movetime ${pick ? 500 : Math.min(d.ms || 300, 600)}`);
  }
  return {
    load, state: () => state, ready: () => new Promise(r => state === 'ready' || state === 'failed' ? r() : wake.push(r)),
    ask(d) {
      load(); const p = at(d.moves);
      if (!p.legal().length) return Promise.resolve({ score: p.inCheck() ? -30000 : 0, pv: [], lines: [] });
      return state === 'ready' ? new Promise(r => { q.push({ d, r }); next(); }) : backup(d).then(r => ({ ...r, lines: r.lines || [r] }));
    },
  };
})();

// ---- names of about 3,800 opening positions (lichess chess-openings, public domain) ----
let ECO = null;
const ecoReady = fetch('names.tsv').then(r => r.ok ? r.text() : '').then(t => { ECO = new Map(t.split('\n').map(l => { const [k, e, n] = l.split('\t'); return [k, { e, n }]; })); }).catch(() => { ECO = new Map(); });
const ecoAt = p => ECO?.get(p.key().split(' ').slice(0, 3).join(' '));
function openingOf(moves) { const p = new Pos(); let o = null; for (const s of moves.slice(0, 36)) { if (!p.move(s)) break; o = ecoAt(p) || o; } return o; }

// ---- sounds: wooden pieces on a wooden board, made in the browser ----
const Sound = (() => {
  let ac = null, on = true; try { on = localStorage.getItem('mc-sound') !== 'off'; } catch (e) {}
  const open = () => { try { ac ??= new AudioContext(); if (ac.state === 'suspended') ac.resume(); } catch (e) {} };
  for (const n of ['pointerdown', 'keydown']) addEventListener(n, open, true);
  function knock(t, f, v) { // a short click of noise plus two damped wood tones
    const len = .05 * ac.sampleRate, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / len * 9);
    const n = ac.createBufferSource(), lp = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = b; lp.type = 'bandpass'; lp.frequency.value = f * 5; lp.Q.value = .8; g.gain.value = v * .9; n.connect(lp).connect(g).connect(ac.destination); n.start(t);
    for (const [k, a, s] of [[1, .8, .09], [2.42, .35, .045]]) tone(t, f * k, v * a, s);
  }
  function tone(t, f, v, s, type = 'sine') { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + s); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + s + .02); }
  return {
    on: () => on, toggle() { on = !on; try { localStorage.setItem('mc-sound', on ? 'on' : 'off'); } catch (e) {} if (on) { open(); this.play('Nf3'); } },
    play(san) {
      if (!on || !ac || ac.state !== 'running') return 0; const t = ac.currentTime + .01;
      if (san.startsWith('O-O')) { knock(t, 210, .5); knock(t + .13, 240, .5); } else if (san.includes('x')) { knock(t, 330, .6); knock(t + .045, 190, .6); } else knock(t, 220, .55);
      if (san.includes('+')) { tone(t + .06, 740, .12, .16, 'triangle'); } if (san.includes('#')) { tone(t + .1, 523, .16, .35, 'triangle'); tone(t + .26, 392, .16, .6, 'triangle'); }
      return 1;
    },
  };
})();
