// Piece drawings and the interactive board.
{
  const D = {
    P: 'M50 17a15 15 0 0 1 10 26h5v7h-7c1 14 7 20 12 28H30c5-8 11-14 12-28h-7v-7h5a15 15 0 0 1 10-26z',
    N: 'M31 78c-1-17 14-23 17-37-6 5-11 7-15 12-4 5-12 5-14-1-2-5 1-9 4-13 5-7 5-13 11-19 3-3 7-4 10-5l2-9 9 9c17 4 25 21 23 40-1 10-3 16-3 23z',
    B: 'M50 9a6 6 0 0 1 4 10c11 8 17 18 15 27-1 5-4 8-8 10h4v7h-6c1 7 5 11 9 15H32c4-4 8-8 9-15h-6v-7h4c-4-2-7-5-8-10-2-9 4-19 15-27a6 6 0 0 1 4-10z',
    R: 'M27 17h12v8h6v-8h10v8h6v-8h12v21l-8 6 4 34H31l4-34-8-6z',
    Q: 'M50 10a6 6 0 0 1 3 11l9 19 13-15a5 5 0 1 1 6 1L69 60H31L19 26a5 5 0 1 1 6-1l13 15 9-19a6 6 0 0 1 3-11zM33 64h34l3 14H30z',
    K: 'M46 6h8v7h7v8h-7v8c14-5 27 3 26 15-1 9-9 14-11 22H31c-2-8-10-13-11-22-1-12 12-20 26-15v-8h-7v-8h7zM31 69h38l2 9H29z',
  };
  const X = {
    N: '<circle cx="42" cy="32" r="3.4" fill="var(--pl)"/><path d="M58 24c9 8 11 22 8 40" fill="none" stroke="var(--pl)" stroke-width="3" stroke-linecap="round"/>',
    B: '<path d="M50 28v18M42 37h16" stroke="var(--pl)" stroke-width="3.4" stroke-linecap="round"/>',
    K: '<path d="M34 58h32" stroke="var(--pl)" stroke-width="3" stroke-linecap="round"/>',
    R: '<path d="M36 44h28" stroke="var(--pl)" stroke-width="3"/>',
  };
  document.getElementById('pieces').innerHTML = '<clipPath id="half"><path d="M56 0h44v100H56z"/></clipPath>' + Object.keys(D).map(k => {
    const d = D[k] + 'M26 80h48a4 4 0 0 1 4 4v7H22v-7a4 4 0 0 1 4-4z';
    return `<symbol id="${k}" viewBox="0 0 100 100"><path d="${d}" fill="var(--pf)" stroke="var(--ps)" stroke-width="5" stroke-linejoin="round" paint-order="stroke"/><path d="${d}" fill="var(--pd)" clip-path="url(#half)"/>${X[k] || ''}</symbol>`;
  }).join('');
}
const { Pos, START, name: sqName, sq: sqOf, LET } = Engine;
const LONG = { P: 'pawn', N: 'knight', B: 'bishop', R: 'rook', Q: 'queen', K: 'king' };
const pieceSvg = p => `<svg viewBox="0 0 100 100" class="${p < 8 ? 'w' : 'b'}" aria-hidden="true"><use href="#${LET[p & 7]}"/></svg>`;

// A still picture of a position, used on the opening cards.
function miniBoard(pos, flip) {
  let o = '';
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const s = flip ? r * 16 + 7 - f : (7 - r) * 16 + f, x = f * 100, y = r * 100, p = pos.b[s];
    if ((r + f) % 2) o += `<path d="M${x} ${y}h100v100h-100z" fill="var(--dk)"/>`;
    if (p) o += `<use href="#${LET[p & 7]}" class="${p < 8 ? 'w' : 'b'}" x="${x + 5}" y="${y + 4}" width="90" height="90"/>`;
  }
  return `<svg class="mini" viewBox="0 0 800 800" aria-hidden="true"><path d="M0 0h800v800H0z" fill="var(--lt)"/>${o}</svg>`;
}

class Board {
  constructor(el, onMove) {
    this.el = el; this.onMove = onMove; this.flip = false; this.can = false; this.sel = null; this.ps = []; this.pos = new Pos();
    el.className = 'board';
    el.innerHTML = '<div class="sqs" role="grid" aria-label="Chess board"></div><div class="pcs"></div><svg class="arr" viewBox="0 0 800 800" aria-hidden="true"></svg>';
    [this.sqs, this.pcs, this.arr] = el.children;
    this.sqs.innerHTML = Array.from({ length: 8 }, () => `<div role="row">${'<button type="button" role="gridcell" tabindex="-1"></button>'.repeat(8)}</div>`).join('');
    this.btn = [...this.sqs.querySelectorAll('button')]; this.focus = 60;
    this.btn[60].tabIndex = 0;
    this.sqs.addEventListener('click', e => { if (e.detail === 0) this.tap(this.at(this.btn.indexOf(e.target))); });
    this.sqs.addEventListener('keydown', e => {
      const d = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (!d) return;
      e.preventDefault(); e.stopPropagation();
      const i = this.btn.indexOf(e.target), j = i + d; if (j < 0 || j > 63 || (Math.abs(d) === 1 && j >> 3 !== i >> 3)) return;
      this.btn[i].tabIndex = -1; this.btn[j].tabIndex = 0; this.btn[j].focus();
    });
    el.addEventListener('pointerdown', e => this.down(e));
    el.addEventListener('mousedown', e => e.preventDefault()); // keep arrow keys on the move list after a click
  }
  at(i) { const r = i >> 3, f = i & 7; return this.flip ? r * 16 + 7 - f : (7 - r) * 16 + f; }
  xy(s) { const f = s & 7, r = s >> 4; return this.flip ? [7 - f, r] : [f, 7 - r]; }
  hit(e) { const b = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - b.left) / b.width * 8), y = Math.floor((e.clientY - b.top) / b.height * 8); return x < 0 || y < 0 || x > 7 || y > 7 ? null : this.at(y * 8 + x); }
  mine(s) { const p = this.pos.b[s]; return this.can && p && p >> 3 === this.pos.side; }
  down(e) {
    if (e.button) return; const s = this.hit(e); if (s === null || !this.can) return;
    if (!this.mine(s)) { this.tap(s); return; }
    e.preventDefault();
    const was = this.sel === s, pc = this.ps.find(p => p.s === s), b = this.el.getBoundingClientRect(); let moved = false;
    this.select(s);
    const id = e.pointerId, sx = e.clientX, sy = e.clientY;
    const mv = v => { if (v.pointerId !== id) return; if (!moved && Math.hypot(v.clientX - sx, v.clientY - sy) < 5) return; moved = true; pc.el.classList.add('drag'); pc.el.style.transform = `translate(${(v.clientX - b.left) / b.width * 800 - 50}%,${(v.clientY - b.top) / b.height * 800 - 50}%)`; };
    const up = v => {
      if (v.pointerId !== id) return;
      for (const [n, f] of [['pointermove', mv], ['pointerup', up], ['pointercancel', up]]) removeEventListener(n, f);
      pc.el.classList.remove('drag');
      const t = moved && v.type === 'pointerup' ? this.hit(v) : null;
      if (moved) { if (t !== null && t !== s && this.targets(s).includes(t)) { pc.el.classList.add('snap'); this.go(s, t); requestAnimationFrame(() => pc.el.classList.remove('snap')); return; } this.place(pc); } else if (was) this.select(null);
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  }
  tap(s) { if (!this.can) return; if (this.sel !== null && this.targets(this.sel).includes(s)) return this.go(this.sel, s); this.select(this.mine(s) && s !== this.sel ? s : null); }
  targets(s) { return this.pos.legal().filter(m => (m & 127) === s).map(m => m >> 7 & 127); }
  async go(f, t) {
    const l = this.pos.legal().filter(m => (m & 127) === f && (m >> 7 & 127) === t); this.select(null);
    let m = l[0];
    if (l.length > 1) { const k = await askPromo(this.pos.side); m = l.find(x => (x >> 14 & 7) === k); if (!m) { this.ps.forEach(p => this.place(p)); return; } }
    if (this.onMove(this.pos.san(m)) === false) this.ps.forEach(p => this.place(p));
  }
  select(s) { this.sel = s; this.paint(); }
  place(p) { const [x, y] = this.xy(p.s); p.el.style.transform = `translate(${x * 100}%,${y * 100}%)`; }
  // Show a position. Pieces that moved slide to their new square.
  set(pos, last) {
    this.pos = pos; this.last = last || null; this.sel = null;
    const want = []; for (let s = 0; s < 128; s++) if (!(s & 0x88) && pos.b[s]) want.push([s, pos.b[s]]);
    const free = this.ps.slice(), keep = [], rest = [];
    for (const w of want) { const i = free.findIndex(p => p.s === w[0] && p.p === w[1]); if (i >= 0) keep.push(free.splice(i, 1)[0]); else rest.push(w); }
    for (const [s, p] of rest) {
      let i = free.findIndex(q => q.p === p); if (i < 0 && last && s === last[1]) i = free.findIndex(q => q.s === last[0]);
      let q; if (i >= 0) { q = free.splice(i, 1)[0]; if (q.p !== p) { q.el.innerHTML = pieceSvg(p); q.p = p; } } else { const el = document.createElement('div'); el.innerHTML = pieceSvg(p); this.pcs.append(el); q = { el, p }; }
      q.s = s; keep.push(q);
    }
    free.forEach(p => p.el.remove()); this.ps = keep; keep.forEach(p => this.place(p)); this.paint();
  }
  turn(flip) { if (this.flip === flip) return; this.flip = flip; this.ps.forEach(p => this.place(p)); this.paint(); this.marks(this.mk); }
  paint() {
    const t = this.sel === null ? [] : this.targets(this.sel), chk = this.pos.inCheck() ? this.pos.kings[this.pos.side] : -1;
    this.btn.forEach((b, i) => {
      const s = this.at(i), p = this.pos.b[s], r = i >> 3, f = i & 7;
      b.className = ((r + f) % 2 ? 'd' : 'l') + (this.last && this.last.includes(s) ? ' last' : '') + (s === this.sel ? ' sel' : '') + (t.includes(s) ? p ? ' cap' : ' to' : '') + (s === chk ? ' chk' : '');
      b.dataset.f = r === 7 ? 'abcdefgh'[s & 7] : ''; b.dataset.r = f === 0 ? (s >> 4) + 1 : '';
      b.setAttribute('aria-label', sqName(s) + (p ? `, ${p < 8 ? 'white' : 'black'} ${LONG[LET[p & 7]]}` : ''));
      b.setAttribute('aria-selected', s === this.sel);
    });
    this.el.classList.toggle('can', this.can);
  }
  // "c4f7 f7": arrows and lit squares.
  marks(str) {
    this.mk = str || '';
    const c = n => this.xy(sqOf(n)).map(v => v * 100 + 50);
    this.arr.innerHTML = this.mk.split(' ').filter(Boolean).map(m => {
      const [x, y] = c(m); if (m.length === 2) return `<rect x="${x - 46}" y="${y - 46}" width="92" height="92" rx="14"/>`;
      const [u, v] = c(m.slice(2)), a = Math.atan2(v - y, u - x), n = Math.hypot(u - x, v - y), g = a * 180 / Math.PI;
      return `<path transform="translate(${x} ${y}) rotate(${g})" d="M26-9H${n - 40}v-17L${n - 6} 0 ${n - 40} 26V9H26z"/>`;
    }).join('');
  }
}
function askPromo(side) {
  const d = document.getElementById('promo');
  d.innerHTML = [5, 4, 3, 2].map(k => `<button type="button" value="${k}" aria-label="${LONG[LET[k]]}">${pieceSvg(k | side << 3)}</button>`).join('');
  return new Promise(r => { d.onclick = e => { const b = e.target.closest('button'); if (b) d.close(b.value); }; d.onclose = () => r(+d.returnValue); d.returnValue = ''; d.showModal(); });
}
