/* Game review: replays a finished game, has the engine judge every move, and marks where it turned.
   Fights are chance, so a capture is judged by its odds and never by how the fight happened to end. */
const GRADE = { best: ['★', 'Best move'], good: ['✓', 'Good move'], ok: ['?!', 'Inaccuracy'], bad: ['?', 'Mistake'], awful: ['??', 'Blunder'] };
const winP = cp => 1 / (1 + Math.exp(-cp / 1000)); // gentle, because fights can overturn even a big lead
class Review {
  /* ask(S, ms) resolves the engine's {m, v} for the side to move */
  constructor(base, rec, ask, update) {
    this.rec = rec; this.ask = ask; this.update = update; this.stop = false; this.P = [Chess.clone(base)]; this.moves = [];
    for (const [m, won] of rec) {
      const S = this.P[this.P.length - 1], N = Chess.clone(S), a = S.b[Chess.from(m)], cap = Chess.isCap(S, m), v = cap ? (S.b[Chess.capSquare(S, m)] & 7) : 0, san = Chess.san(S, m); let slain = -1;
      if (won) { if (v === 6) slain = S.side ^ 1; Chess.make(N, m); } else { if ((a & 7) === 6) slain = S.side; Chess.fail(N, m); }
      this.moves.push({ m, won, cap, a: a & 7, v, side: S.side, san, slain, grade: '', loss: 0, best: 0 }); this.P.push(N);
    }
    this.E = this.P.map(() => null); this.done = 0;
  }
  async value(S, slain) { // Ivory's view, in hundredths of a pawn, plus the best move
    if (slain >= 0) return { v: slain ? 2e4 : -2e4 }; const s = Chess.status(S), g = S.side ? -1 : 1; if (s === 'stuck' || s === 'fifty') return { v: 0 };
    const r = await this.ask(S, 260); return { v: (r.v || 0) * g, m: r.m };
  }
  async run() {
    this.E[0] = await this.value(this.P[0], -1);
    for (let i = 0; i < this.moves.length && !this.stop; i++) {
      const q = this.moves[i], S = this.P[i], g = S.side ? -1 : 1, B = this.E[i]; const next = this.E[i + 1] = await this.value(this.P[i + 1], q.slain); if (this.stop) return; let ev = next.v * g;
      if (q.cap && B.m !== q.m) { const p = this.odds(S.side, q.a, q.v, S), N = Chess.clone(S); let sl = -1; if (q.won) { Chess.fail(N, q.m); if (q.a === 6) sl = S.side; } else { if (q.v === 6) sl = S.side ^ 1; Chess.make(N, q.m); } const o = (await this.value(N, sl)).v * g; if (this.stop) return; ev = q.won ? p * winP(ev) + (1 - p) * winP(o) : p * winP(o) + (1 - p) * winP(ev); } else ev = winP(ev);
      q.best = B.m || 0; q.loss = !B.m || B.m === q.m ? 0 : Math.max(0, winP(B.v * g) - ev); q.grade = !B.m || B.m === q.m ? 'best' : q.loss < .07 ? 'good' : q.loss < .15 ? 'ok' : q.loss < .26 ? 'bad' : 'awful'; this.done = i + 1; this.update(this);
    }
    if (!this.moves.length) this.update(this);
  }
  accuracy(side) { const l = this.moves.slice(0, this.done).filter(q => q.side === side); return l.length ? Math.round(l.reduce((s, q) => s + Math.max(0, Math.min(100, 103.17 * Math.exp(-4.354 * q.loss) - 3.17)), 0) / l.length) : null; }
  /* Ivory's winning chances over the game: one line round an even midline, filled towards whoever is ahead. */
  chart(at) {
    const n = Math.max(1, this.moves.length), W = 320, H = 92, X = i => i / n * W, Y = p => 4 + (1 - p) * (H - 8), pts = []; for (let i = 0; i <= this.moves.length && this.E[i]; i++) pts.push([X(i), Y(winP(this.E[i].v))]);
    const L = pts.map(p => p.map(v => v.toFixed(1)).join(',')).join(' '), mid = Y(.5), end = pts.length ? pts[pts.length - 1][0] : 0, area = pts.length > 1 ? `M0,${mid} L${L} L${end},${mid}Z` : '';
    const dots = this.moves.slice(0, this.done).map((q, i) => q.grade === 'awful' || q.grade === 'bad' ? `<circle cx="${pts[i + 1][0].toFixed(1)}" cy="${pts[i + 1][1].toFixed(1)}" r="4" class="${q.grade}"/>` : '').join('');
    return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Ivory's winning chances after each move. The move list has the same moves with their grades."><defs><clipPath id="up"><rect width="${W}" height="${mid}"/></clipPath><clipPath id="dn"><rect y="${mid}" width="${W}" height="${H - mid}"/></clipPath></defs><path d="${area}" class="iv" clip-path="url(#up)"/><path d="${area}" class="eb" clip-path="url(#dn)"/><line x1="0" x2="${W}" y1="${mid}" y2="${mid}" class="mid"/><polyline points="${L}" class="ln"/>${dots}<line x1="${X(at)}" x2="${X(at)}" y1="0" y2="${H}" class="at"/></svg>`;
  }
  chance(i) { return this.E[i] ? Math.round(winP(this.E[i].v) * 100) : null; }
}
