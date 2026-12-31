// Chess rules, move notation and a small alpha-beta engine. Runs in the page and in a Web Worker.
// Pieces: 1 to 6 are white P N B R Q K, 9 to 14 are black. Squares: rank * 16 + file (0x88).
(function (root) {
  const LET = '.PNBRQK..pnbrqk';
  const KN = [33, 31, 18, 14, -33, -31, -18, -14], DI = [17, 15, -17, -15], OR = [16, 1, -16, -1], ALL = DI.concat(OR);
  const VAL = [0, 100, 320, 330, 500, 950, 0];
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  const name = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  const sq = n => (n.charCodeAt(1) - 49) * 16 + n.charCodeAt(0) - 97;

  // Position tables, written from White's side with rank 8 first.
  const T = {
    1: '0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 27 27 10 5 5 0 0 0 25 25 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -25 -25 10 10 5 0 0 0 0 0 0 0 0',
    2: '-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50',
    3: '-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20',
    4: '0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0',
    5: '-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20',
    6: '-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20',
    7: '-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50',
  };
  // PST[piece][square], plus index 7 and 15 for the endgame king.
  const PST = Array.from({ length: 16 }, () => new Int16Array(128));
  for (let t = 1; t < 8; t++) T[t].split(' ').forEach((v, i) => {
    const r = i >> 3, f = i & 7, base = VAL[t] || 0;
    PST[t][(7 - r) * 16 + f] = base + +v; PST[t + 8][r * 16 + f] = base + +v;
  });
  // Zobrist keys, two 32-bit halves, from a fixed seed.
  let seed = 20240607;
  const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return seed | 0; };
  const Z1 = new Int32Array(16 * 128 + 200).map(rnd), Z2 = new Int32Array(16 * 128 + 200).map(rnd);
  const ZC = 2048, ZE = 2070, ZS = 2199;

  class Pos {
    constructor(fen = START) {
      this.b = new Uint8Array(128); this.kings = [4, 116]; this.st = []; this.keys = [];
      const [p, s, c, e, h, m] = fen.split(' ');
      p.split('/').forEach((row, i) => { let f = 0; for (const ch of row) { if (ch > '0' && ch < '9') f += +ch; else { const x = (7 - i) * 16 + f++; this.b[x] = LET.indexOf(ch); if (ch === 'K') this.kings[0] = x; if (ch === 'k') this.kings[1] = x; } } });
      this.side = s === 'b' ? 1 : 0;
      this.cr = [...'KQkq'].reduce((a, x, i) => a | (c.includes(x) ? 1 << i : 0), 0);
      this.ep = !e || e === '-' ? -1 : sq(e); this.half = +h || 0; this.full = +m || 1;
      this.rehash();
    }
    rehash() {
      let a = 0, c = 0; const x = i => { a ^= Z1[i]; c ^= Z2[i]; };
      for (let s = 0; s < 128; s++) if (!(s & 0x88) && this.b[s]) x(this.b[s] * 128 + s);
      x(ZC + this.cr); if (this.ep >= 0) x(ZE + this.ep); if (this.side) x(ZS);
      this.h1 = a; this.h2 = c;
    }
    x(i) { this.h1 ^= Z1[i]; this.h2 ^= Z2[i]; }
    fen() {
      let o = '';
      for (let r = 7; r >= 0; r--) { let n = 0; for (let f = 0; f < 8; f++) { const p = this.b[r * 16 + f]; if (!p) n++; else { if (n) o += n; n = 0; o += LET[p]; } } if (n) o += n; if (r) o += '/'; }
      return `${o} ${this.side ? 'b' : 'w'} ${[...'KQkq'].filter((_, i) => this.cr >> i & 1).join('') || '-'} ${this.ep < 0 ? '-' : name(this.ep)} ${this.half} ${this.full}`;
    }
    // Same position by any move order gives the same key. The en passant square counts only if it can be used.
    key() {
      const p = this.fen().split(' ').slice(0, 4);
      if (p[3] !== '-' && !this.legal().some(m => m >> 17 & 1)) p[3] = '-';
      return p.join(' ');
    }
    attacked(s, by) {
      const b = this.b, o = by << 3, d = by ? 1 : -1; let t;
      t = s + d * 15; if (!(t & 0x88) && b[t] === (1 | o)) return true;
      t = s + d * 17; if (!(t & 0x88) && b[t] === (1 | o)) return true;
      for (let i = 0; i < 8; i++) {
        t = s + KN[i]; if (!(t & 0x88) && b[t] === (2 | o)) return true;
        const dir = ALL[i]; t = s + dir; let n = 1;
        while (!(t & 0x88)) { const p = b[t]; if (p) { if (p >> 3 === by) { const k = p & 7; if (k === 5 || k === (i < 4 ? 3 : 4) || (n === 1 && k === 6)) return true; } break; } t += dir; n++; }
      }
      return false;
    }
    inCheck(c = this.side) { return this.attacked(this.kings[c], c ^ 1); }
    // Move: from | to << 7 | promotion << 14 | en passant << 17 | castle << 18
    gen(caps) {
      const out = [], b = this.b, me = this.side, d = me ? -16 : 16;
      for (let s = 0; s < 120; s++) {
        if (s & 0x88) { s += 7; continue; }
        const p = b[s]; if (!p || p >> 3 !== me) continue;
        const k = p & 7;
        if (k === 1) {
          const last = me ? 0 : 7;
          const add = (t, f) => { if (t >> 4 === last) { out.push(s | t << 7 | 5 << 14); if (!caps) for (const q of [2, 4, 3]) out.push(s | t << 7 | q << 14); } else out.push(s | t << 7 | f << 17); };
          let t = s + d;
          if (!b[t]) { if (!caps || t >> 4 === last) add(t, 0); if (!caps && s >> 4 === (me ? 6 : 1) && !b[t + d]) out.push(s | (t + d) << 7); }
          for (const e of [d - 1, d + 1]) { t = s + e; if (t & 0x88) continue; if (b[t] ? b[t] >> 3 !== me : false) add(t, 0); else if (t === this.ep) add(t, 1); }
        } else {
          const dirs = k === 2 ? KN : k === 3 ? DI : k === 4 ? OR : ALL, slide = k > 2 && k < 6;
          for (const e of dirs) { let t = s + e; while (!(t & 0x88)) { if (b[t]) { if (b[t] >> 3 !== me) out.push(s | t << 7); break; } if (!caps) out.push(s | t << 7); if (!slide) break; t += e; } }
          if (k === 6 && !caps) {
            const c = this.cr >> (me * 2) & 3, opp = me ^ 1;
            if (c && !this.attacked(s, opp)) {
              if (c & 1 && !b[s + 1] && !b[s + 2] && !this.attacked(s + 1, opp)) out.push(s | (s + 2) << 7 | 1 << 18);
              if (c & 2 && !b[s - 1] && !b[s - 2] && !b[s - 3] && !this.attacked(s - 1, opp)) out.push(s | (s - 2) << 7 | 1 << 18);
            }
          }
        }
      }
      return out;
    }
    make(m) {
      const b = this.b, f = m & 127, t = m >> 7 & 127, pr = m >> 14 & 7, p = b[f], me = this.side;
      let cs = t; if (m >> 17 & 1) cs = t + (me ? 16 : -16);
      const cap = b[cs];
      this.st.push(cap, this.cr, this.ep, this.half, this.h1, this.h2);
      this.keys.push(this.h1);
      this.x(p * 128 + f); if (cap) { this.x(cap * 128 + cs); b[cs] = 0; }
      const q = pr ? pr | me << 3 : p; b[f] = 0; b[t] = q; this.x(q * 128 + t);
      if (m >> 18 & 1) { const rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1, r = b[rf]; b[rf] = 0; b[rt] = r; this.x(r * 128 + rf); this.x(r * 128 + rt); }
      if ((p & 7) === 6) this.kings[me] = t;
      this.x(ZC + this.cr);
      for (const s of [f, t]) this.cr &= s === 4 ? ~3 : s === 116 ? ~12 : s === 7 ? ~1 : s === 0 ? ~2 : s === 119 ? ~4 : s === 112 ? ~8 : 15;
      this.x(ZC + this.cr);
      if (this.ep >= 0) this.x(ZE + this.ep);
      this.ep = (p & 7) === 1 && Math.abs(t - f) === 32 ? (f + t) >> 1 : -1;
      if (this.ep >= 0) this.x(ZE + this.ep);
      this.half = cap || (p & 7) === 1 ? 0 : this.half + 1;
      if (me) this.full++; this.side ^= 1; this.x(ZS);
    }
    undo(m) {
      const b = this.b, s = this.st, f = m & 127, t = m >> 7 & 127;
      this.h2 = s.pop(); this.h1 = s.pop(); this.half = s.pop(); this.ep = s.pop(); this.cr = s.pop(); const cap = s.pop(); this.keys.pop();
      this.side ^= 1; const me = this.side; if (me) this.full--;
      const p = m >> 14 & 7 ? 1 | me << 3 : b[t]; b[t] = 0; b[f] = p;
      if (cap) b[m >> 17 & 1 ? t + (me ? 16 : -16) : t] = cap;
      if (m >> 18 & 1) { const rf = t > f ? t + 1 : t - 2, rt = t > f ? t - 1 : t + 1; b[rf] = b[rt]; b[rt] = 0; }
      if ((p & 7) === 6) this.kings[me] = f;
    }
    pass() { this.st.push(this.ep, this.h1, this.h2); this.keys.push(this.h1); if (this.ep >= 0) this.x(ZE + this.ep); this.ep = -1; this.side ^= 1; this.x(ZS); }
    unpass() { this.side ^= 1; this.h2 = this.st.pop(); this.h1 = this.st.pop(); this.ep = this.st.pop(); this.keys.pop(); }
    legal() { return this.gen().filter(m => { this.make(m); const ok = !this.inCheck(this.side ^ 1); this.undo(m); return ok; }); }
    san(m, list = this.legal()) {
      const f = m & 127, t = m >> 7 & 127, p = this.b[f] & 7, cap = this.b[t] || m >> 17 & 1; let o;
      if (m >> 18 & 1) o = t > f ? 'O-O' : 'O-O-O';
      else if (p === 1) o = (cap ? name(f)[0] + 'x' : '') + name(t) + (m >> 14 & 7 ? '=' + LET[m >> 14 & 7] : '');
      else {
        const same = list.filter(n => (n & 127) !== f && (n >> 7 & 127) === t && this.b[n & 127] === this.b[f]).map(n => n & 127);
        let d = ''; if (same.length) d = same.every(s => (s & 7) !== (f & 7)) ? name(f)[0] : same.every(s => s >> 4 !== f >> 4) ? name(f)[1] : name(f);
        o = LET[p] + d + (cap ? 'x' : '') + name(t);
      }
      this.make(m); if (this.inCheck()) o += this.legal().length ? '+' : '#'; this.undo(m);
      return o;
    }
    move(san) { const l = this.legal(), k = san.replace(/[+#]/g, ''), m = l.find(x => this.san(x, l).replace(/[+#]/g, '') === k); if (m === undefined) return null; const r = { m, san: this.san(m, l), from: name(m & 127), to: name(m >> 7 & 127) }; this.make(m); return r; }
    reps() { let n = 0; for (let i = this.keys.length - 2; i >= 0 && i >= this.keys.length - this.half; i -= 2) if (this.keys[i] === this.h1) n++; return n; }
    end() {
      if (!this.legal().length) return this.inCheck() ? 'mate' : 'stalemate';
      if (this.half >= 100) return 'fifty'; if (this.reps() >= 2) return 'repetition';
      const l = [...this.b].filter(p => p && (p & 7) !== 6).map(p => p & 7);
      return !l.length || (l.length === 1 && (l[0] === 2 || l[0] === 3)) ? 'material' : '';
    }
  }

  // ---- engine ----
  const MATE = 30000, TN = 1 << 18, tk = new Int32Array(TN), tm = new Int32Array(TN), ts = new Int16Array(TN), td = new Int8Array(TN), tf = new Uint8Array(TN);
  let nodes, stopAt, stop, hist, kill;
  function evaluate(p) {
    const b = p.b; let s = 0, ph = 0, wb = 0, bb = 0; const wf = [0, 0, 0, 0, 0, 0, 0, 0], bf = [0, 0, 0, 0, 0, 0, 0, 0], rooks = [];
    for (let i = 0; i < 120; i++) {
      if (i & 0x88) { i += 7; continue; }
      const c = b[i]; if (!c) continue; const k = c & 7;
      if (k !== 6) { if (c < 8) s += PST[c][i]; else s -= PST[c][i]; ph += k === 5 ? 4 : k === 4 ? 2 : k > 1 ? 1 : 0; }
      if (k === 1) (c < 8 ? wf : bf)[i & 7]++; else if (k === 3) c < 8 ? wb++ : bb++; else if (k === 4) rooks.push(c, i & 7);
      if (k === 3 || k === 4 || k === 5) { const D = k === 3 ? DI : k === 4 ? OR : null; if (D) { let n = 0; for (const e of D) { let t = i + e; while (!(t & 0x88)) { n++; if (b[t]) break; t += e; } } s += (c < 8 ? 1 : -1) * n * 2; } }
    }
    if (ph > 24) ph = 24;
    const w = p.kings[0], k = p.kings[1];
    s += (PST[6][w] * ph + PST[7][w] * (24 - ph)) / 24 - (PST[14][k] * ph + PST[15][k] * (24 - ph)) / 24;
    if (ph > 10) { // pawn cover in front of a castled king
      for (let e = 15; e < 18; e++) { if (!(w + e & 0x88) && w < 16 && b[w + e] !== 1) s -= 9; if (!(k - e & 0x88) && k > 111 && b[k - e] !== 9) s += 9; }
    }
    if (wb > 1) s += 30; if (bb > 1) s -= 30;
    for (let f = 0; f < 8; f++) {
      if (wf[f] > 1) s -= 14 * (wf[f] - 1); if (bf[f] > 1) s += 14 * (bf[f] - 1);
      if (wf[f] && !(f && wf[f - 1]) && !wf[f + 1]) s -= 12; if (bf[f] && !(f && bf[f - 1]) && !bf[f + 1]) s += 12;
    }
    for (let i = 0; i < rooks.length; i += 2) { const f = rooks[i + 1], me = rooks[i] < 8 ? wf : bf, op = rooks[i] < 8 ? bf : wf; if (!me[f]) s += (rooks[i] < 8 ? 1 : -1) * (op[f] ? 10 : 20); }
    return Math.round(p.side ? -s : s) + 10;
  }
  const tick = () => { if (!(++nodes & 1023) && Date.now() > stopAt) stop = true; };
  function order(p, l, best, ply) {
    const b = p.b, k = kill[ply] || [0, 0];
    const sc = l.map(m => { if (m === best) return 1e9; const v = b[m >> 7 & 127] & 7, a = b[m & 127] & 7; if (v || m >> 14 & 15) return 1e6 + VAL[v] * 10 - VAL[a] / 10 + (m >> 14 & 7) * 100; return m === k[0] ? 9e5 : m === k[1] ? 8e5 : hist[(b[m & 127] << 7) + (m >> 7 & 127)]; });
    return l.map((m, i) => i).sort((x, y) => sc[y] - sc[x]).map(i => l[i]);
  }
  function quiet(p, a, z, ply) {
    tick(); if (stop) return 0;
    const chk = ply < 40 && p.inCheck(); let s = chk ? -MATE + ply : evaluate(p);
    if (!chk) { if (s >= z) return s; if (s > a) a = s; }
    const base = s;
    for (const m of order(p, p.gen(!chk), 0, 99)) {
      if (!chk && !(m >> 14 & 7) && base + VAL[p.b[m >> 7 & 127] & 7 || 1] + 150 < a) continue;
      p.make(m); if (p.inCheck(p.side ^ 1)) { p.undo(m); continue; }
      const v = -quiet(p, -z, -a, ply + 1); p.undo(m); if (stop) return 0;
      if (v > s) s = v; if (v > a) a = v; if (a >= z) break;
    }
    return s;
  }
  function search(p, d, a, z, ply, nul) {
    if (ply && (p.half >= 100 || p.reps())) return 0;
    const chk = p.inCheck(); if (chk) d++;
    if (d <= 0) return quiet(p, a, z, ply);
    tick(); if (stop || ply > 60) return stop ? 0 : evaluate(p);
    const i = p.h1 & TN - 1; let best = 0;
    if (tk[i] === p.h2) {
      best = tm[i];
      if (ply && td[i] >= d) { let s = ts[i]; if (s > MATE - 200) s -= ply; else if (s < -MATE + 200) s += ply; if (tf[i] === 0 || (tf[i] === 1 && s >= z) || (tf[i] === 2 && s <= a)) return s; }
    }
    if (nul && !chk && d > 2 && z < MATE - 200 && ply && [...p.b].some(x => x >> 3 === p.side && (x & 7) > 1 && (x & 7) < 6) && evaluate(p) >= z) {
      p.pass(); const v = -search(p, d - 3, -z, -z + 1, ply + 1, false); p.unpass(); if (stop) return 0; if (v >= z) return z;
    }
    let s = -MATE + ply, bm = 0, n = 0; const a0 = a;
    for (const m of order(p, p.gen(), best, ply)) {
      const quietMove = !p.b[m >> 7 & 127] && !(m >> 14 & 15);
      p.make(m); if (p.inCheck(p.side ^ 1)) { p.undo(m); continue; }
      n++; let v;
      if (n === 1) v = -search(p, d - 1, -z, -a, ply + 1, true);
      else {
        const r = quietMove && d > 2 && n > 4 && !chk ? (n > 12 ? 2 : 1) : 0;
        v = -search(p, d - 1 - r, -a - 1, -a, ply + 1, true);
        if (v > a && (r || v < z)) v = -search(p, d - 1, -z, -a, ply + 1, true);
      }
      p.undo(m); if (stop) return 0;
      if (v > s) { s = v; bm = m; } if (v > a) a = v;
      if (a >= z) { if (quietMove) { const k = kill[ply] || (kill[ply] = [0, 0]); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[(p.b[m & 127] << 7) + (m >> 7 & 127)] += d * d; } break; }
    }
    if (!n) return chk ? -MATE + ply : 0;
    tk[i] = p.h2; tm[i] = bm; td[i] = d; tf[i] = s >= z ? 1 : s <= a0 ? 2 : 0; ts[i] = s > MATE - 200 ? s + ply : s < -MATE + 200 ? s - ply : s;
    return s;
  }
  function replay(fen, sans) { const p = new Pos(fen); for (const s of sans || []) p.move(s); return p; }
  // Best move and score from the side to move, in hundredths of a pawn.
  function think(p, ms, max = 30) {
    nodes = 0; stop = false; stopAt = Date.now() + ms; hist = new Int32Array(2048); kill = [];
    const l = p.legal(); if (!l.length) return { score: p.inCheck() ? -MATE : 0, pv: [], depth: 0 };
    let r = { m: l[0], score: 0, depth: 0 };
    for (let d = 1; d <= max; d++) {
      const v = search(p, d, -MATE, MATE, 0, false); if (stop) break;
      const m = tm[p.h1 & TN - 1]; if (l.includes(m)) r = { m, score: v, depth: d };
      if (Math.abs(v) > MATE - 200) break;
    }
    const pv = [], ms2 = []; let m = r.m;
    for (let i = 0; i < 4 && m; i++) { const ll = p.legal(); if (!ll.includes(m)) break; pv.push(p.san(m, ll)); p.make(m); ms2.push(m); const j = p.h1 & TN - 1; m = tk[j] === p.h2 ? tm[j] : 0; }
    while (ms2.length) p.undo(ms2.pop());
    r.san = pv[0]; r.from = name(r.m & 127); r.to = name(r.m >> 7 & 127); r.pv = pv; r.nodes = nodes; return r;
  }
  // Weaker levels score every move with a shallow look, then add some noise.
  function pick(p, level) {
    if (level > 2) return think(p, 900);
    const l = p.legal(), noise = level === 1 ? 170 : 55, depth = level === 1 ? 1 : 2; let best = null;
    nodes = 0; stop = false; stopAt = Date.now() + 1500; hist = new Int32Array(2048); kill = [];
    for (const m of l) { p.make(m); let v = -search(p, depth, -MATE, MATE, 1, false); if (!p.legal().length && p.inCheck()) v = MATE; p.undo(m); if (stop) break; const s = v + (Math.random() + Math.random() - 1) * noise; if (!best || s > best.s) best = { m, s }; }
    if (!best) best = { m: l[0] };
    return { san: p.san(best.m, l) };
  }
  function handle(q) { const p = replay(q.fen, q.moves); return q.cmd === 'pick' ? pick(p, q.level) : think(p, q.ms || 400, q.max); }

  const api = { Pos, START, name, sq, LET, handle, think, evaluate };
  if (typeof module !== 'undefined') module.exports = api;
  else if (typeof document === 'undefined') root.onmessage = e => root.postMessage({ id: e.data.id, r: handle(e.data) });
  else root.Engine = api;
})(typeof self !== 'undefined' ? self : this);
