/* Chess rules and AI search. ChessCore is self-contained so its source can also run inside a Web Worker.
   Board is 0x88: square = rank*16 + file, rank 0 is White's home rank.
   Pieces: 1 pawn, 2 knight, 3 bishop, 4 rook, 5 queen, 6 king; black adds 8. 7 is a blocked square: nothing can stop on it or slide through it.
   House rules: a capture is a duel. Win it and the capture stands; lose it and the attacker is removed.
   Only taking the king wins. Checkmate just traps it: a trapped side still moves, and the king still has to be beaten in a duel.
   A king that is alone, or has been opened (S.open: 1 white's, 2 black's), can be attacked by any piece from anywhere. */
function ChessCore() {
  const P = 1, N = 2, B = 3, R = 4, Q = 5, K = 6;
  const KN = [33, 31, 18, 14, -33, -31, -18, -14], DI = [17, 15, -17, -15], OR = [16, 1, -16, -1], ALL = [...DI, ...OR], HOP = [...ALL, ...KN];
  const mv = (f, t, fl = 0, pr = 0) => f | t << 7 | fl << 14 | pr << 17;
  const from = m => m & 127, to = m => m >> 7 & 127, flag = m => m >> 14 & 7, promo = m => m >> 17 & 7;

  function start() {
    const b = new Uint8Array(128), back = [R, N, B, Q, K, B, N, R];
    for (let f = 0; f < 8; f++) { b[f] = back[f]; b[16 + f] = P; b[96 + f] = P | 8; b[112 + f] = back[f] | 8; }
    return { b, side: 0, castle: 15, ep: -1, half: 0, k: [4, 116] };
  }
  const clone = S => ({ b: new Uint8Array(S.b), side: S.side, castle: S.castle, ep: S.ep, half: S.half, k: [...S.k], flag: S.flag | 0, prize: S.prize | 0, open: S.open | 0, hop: S.hop | 0, h1: S.h1 | 0, h2: S.h2 | 0 });
  const pack = S => ({ ...S, b: [...S.b], k: [...S.k] });
  const key = S => S.b.join('') + S.side + '/' + S.castle + '/' + S.ep;

  /* Position hashing, so the search can remember boards it has already judged. */
  let rs = 20261223; const rand = () => { rs = rs + 1831565813 | 0; let x = Math.imul(rs ^ rs >>> 15, 2246822519); x = Math.imul(x ^ x >>> 13, 3266489917); return x ^ x >>> 16; };
  const Z1 = Int32Array.from({ length: 2304 }, rand), Z2 = Int32Array.from({ length: 2304 }, rand), ZS = rand(); // slots 0-127: en passant, then piece * 128 + square, then castling
  const flip = (S, p, s) => { S.h1 ^= Z1[p << 7 | s]; S.h2 ^= Z2[p << 7 | s]; };
  const misc = S => { if (S.ep >= 0) { S.h1 ^= Z1[S.ep]; S.h2 ^= Z2[S.ep]; } S.h1 ^= Z1[2048 + S.castle]; S.h2 ^= Z2[2048 + S.castle]; };
  function rehash(S) { S.h1 = S.h2 = 0; for (let s = 0; s < 128; s++) if (S.b[s]) flip(S, S.b[s], s); misc(S); if (S.side) { S.h1 ^= ZS; S.h2 ^= ZS; } }

  function attacked(S, s, by) {
    const b = S.b, c = by << 3, d = by ? 16 : -16;
    for (const x of [-1, 1]) { const q = s + d + x; if (!(q & 0x88) && b[q] === (P | c)) return true; }
    for (let i = 0; i < 8; i++) { const q = s + KN[i]; if (!(q & 0x88) && (b[q] === (N | c) || (b[q] === (K | c) && S.hop >> by & 1))) return true; }
    for (let i = 0; i < 8; i++) {
      const st = ALL[i], line = i < 4 ? B : R;
      for (let q = s + st, n = 0; !(q & 0x88); q += st, n++) {
        const p = b[q]; if (!p) continue;
        if ((p & 8) === c) { const t = p & 7; if (t === line || t === Q || (t === K && !n)) return true; }
        break;
      }
    }
    return false;
  }
  const inCheck = (S, side = S.side) => attacked(S, S.k[side], side ^ 1);

  function gen(S, caps) {
    const b = S.b, me = S.side << 3, out = [], K0 = S.k[S.side ^ 1]; let foes = 0; const near = [];
    for (let r = 0; r < 128; r += 16) for (let f = 0; f < 8; f++) {
      const s = r + f, p = b[s];
      if (!p || p === 7) continue; if ((p & 8) !== me) { foes++; continue; }
      const t = p & 7; near.push(s);
      if (t === P) {
        const d = me ? -16 : 16, last = me ? 0 : 112, q = s + d;
        const add = x => { if ((x & 112) === last) for (const pr of [Q, N, R, B]) out.push(mv(s, x, 0, pr)); else out.push(mv(s, x)); };
        if (!b[q]) {
          if ((q & 112) === last) add(q);
          else if (!caps) { add(q); if (r === (me ? 96 : 16) && !b[q + d]) out.push(mv(s, q + d, 3)); }
        }
        for (const x of [q - 1, q + 1]) {
          if (x & 0x88) continue;
          if (b[x]) { if ((b[x] & 8) !== me && b[x] !== 7) add(x); } else if (x === S.ep) out.push(mv(s, x, 1));
        }
      } else if (t === N || t === K) {
        for (const d of t === N ? KN : S.hop >> S.side & 1 ? HOP : ALL) { // hop: this side's king can also jump like a knight (1 white's, 2 black's)
          const q = s + d; if (q & 0x88) continue;
          if (b[q] ? (b[q] & 8) !== me && b[q] !== 7 : !caps) out.push(mv(s, q));
        }
        if (t === K && !caps) {
          const kb = me ? 4 : 1, qb = me ? 8 : 2, o = S.side ^ 1, home = me ? 116 : 4;
          if (s === home && S.castle & (kb | qb) && !attacked(S, s, o)) {
            if (S.castle & kb && !b[s + 1] && !b[s + 2] && (b[s + 3] === (R | me)) && !attacked(S, s + 1, o)) out.push(mv(s, s + 2, 2));
            if (S.castle & qb && !b[s - 1] && !b[s - 2] && !b[s - 3] && (b[s - 4] === (R | me)) && !attacked(S, s - 1, o)) out.push(mv(s, s - 2, 2));
          }
        }
      } else for (const d of t === B ? DI : t === R ? OR : ALL)
        for (let q = s + d; !(q & 0x88); q += d) {
          if (!b[q]) { if (!caps) out.push(mv(s, q)); continue; }
          if ((b[q] & 8) !== me && b[q] !== 7) out.push(mv(s, q));
          break;
        }
    }
    if ((foes === 1 || S.open >> (S.side ^ 1) & 1) && b[K0] === (K | (me ^ 8))) for (const s of near) if (!out.some(m => from(m) === s && to(m) === K0)) out.push(mv(s, K0));
    return out;
  }

  const LOSE = new Uint8Array(128); LOSE[4] = 3; LOSE[0] = 2; LOSE[7] = 1; LOSE[116] = 12; LOSE[112] = 8; LOSE[119] = 4;
  const capSquare = (S, m) => flag(m) === 1 ? to(m) + (S.side ? 16 : -16) : to(m);

  function make(S, m) {
    const b = S.b, f = from(m), t = to(m), fl = flag(m), pr = promo(m), cs = capSquare(S, m);
    const u = { m, cap: b[cs], cs, castle: S.castle, ep: S.ep, half: S.half, p: b[f], h1: S.h1, h2: S.h2 };
    misc(S); flip(S, u.p, f); if (u.cap) flip(S, u.cap, cs);
    b[cs] = 0; b[f] = 0; b[t] = pr ? pr | (u.p & 8) : u.p; flip(S, b[t], t);
    if ((u.p & 7) === K) S.k[S.side] = t;
    if (fl === 2) { const r = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b[r[1]] = b[r[0]]; b[r[0]] = 0; flip(S, b[r[1]], r[0]); flip(S, b[r[1]], r[1]); }
    S.ep = fl === 3 ? (f + t) / 2 : -1;
    S.castle &= ~(LOSE[f] | LOSE[t]);
    S.half = u.cap || (u.p & 7) === P ? 0 : S.half + 1;
    S.side ^= 1; misc(S); S.h1 ^= ZS; S.h2 ^= ZS;
    return u;
  }
  function unmake(S, u) {
    const b = S.b, f = from(u.m), t = to(u.m);
    S.side ^= 1; S.castle = u.castle; S.ep = u.ep; S.half = u.half; S.h1 = u.h1; S.h2 = u.h2;
    b[t] = 0; b[f] = u.p; b[u.cs] = u.cap;
    if ((u.p & 7) === K) S.k[S.side] = f;
    if (flag(u.m) === 2) { const r = t > f ? [t + 1, t - 1] : [t - 2, t + 1]; b[r[0]] = b[r[1]]; b[r[1]] = 0; }
  }
  /* The attacker lost its duel: it leaves the board and the turn passes. */
  function fail(S, m) { S.b[from(m)] = 0; S.castle &= ~LOSE[from(m)]; S.ep = -1; S.half = 0; S.side ^= 1; }

  const isCap = (S, m) => !!S.b[to(m)] || flag(m) === 1;
  function legal(S) { const l = strict(S); return l.length ? l : gen(S); } // with no safe move left, any move will do
  function strict(S) {
    return gen(S).filter(m => {
      if ((S.b[to(m)] & 7) === K) return true; // a king left exposed by a lost duel can be challenged
      const u = make(S, m), ok = !inCheck(S, S.side ^ 1); unmake(S, u); return ok;
    });
  }
  function status(S) {
    const chk = inCheck(S); if (!gen(S).length) return 'stuck'; if (S.half >= 100) return 'fifty';
    return chk ? strict(S).length ? 'check' : 'mate' : '';
  }
  const sqName = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1);
  function san(S, m) {
    if (flag(m) === 2) return to(m) > from(m) ? 'O-O' : 'O-O-O';
    const t = S.b[from(m)] & 7, c = isCap(S, m);
    if (t === P) return (c ? 'abcdefgh'[from(m) & 7] + 'x' : '') + sqName(to(m)) + (promo(m) ? '=' + ' PNBRQ'[promo(m)] : '');
    const tw = legal(S).filter(x => x !== m && to(x) === to(m) && (S.b[from(x)] & 7) === t);
    let d = '';
    if (tw.length) d = tw.every(x => (from(x) & 7) !== (from(m) & 7)) ? sqName(from(m))[0] : tw.every(x => from(x) >> 4 !== from(m) >> 4) ? sqName(from(m))[1] : sqName(from(m));
    return ' PNBRQK'[t] + d + (c ? 'x' : '') + sqName(to(m));
  }

  /* ---------- evaluation and search ---------- */
  const VAL = [0, 100, 315, 325, 560, 1100, 0];
  const T = s => s.trim().split(/\s+/).map(Number);
  const PST = [0,
    T(`0 0 0 0 0 0 0 0 50 50 50 50 50 50 50 50 10 10 20 30 30 20 10 10 5 5 10 25 25 10 5 5 0 0 0 20 20 0 0 0 5 -5 -10 0 0 -10 -5 5 5 10 10 -20 -20 10 10 5 0 0 0 0 0 0 0 0`),
    T(`-50 -40 -30 -30 -30 -30 -40 -50 -40 -20 0 0 0 0 -20 -40 -30 0 10 15 15 10 0 -30 -30 5 15 20 20 15 5 -30 -30 0 15 20 20 15 0 -30 -30 5 10 15 15 10 5 -30 -40 -20 0 5 5 0 -20 -40 -50 -40 -30 -30 -30 -30 -40 -50`),
    T(`-20 -10 -10 -10 -10 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 10 10 5 0 -10 -10 5 5 10 10 5 5 -10 -10 0 10 10 10 10 0 -10 -10 10 10 10 10 10 10 -10 -10 5 0 0 0 0 5 -10 -20 -10 -10 -10 -10 -10 -10 -20`),
    T(`0 0 0 0 0 0 0 0 5 10 10 10 10 10 10 5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 -5 0 0 0 0 0 0 -5 0 0 0 5 5 0 0 0`),
    T(`-20 -10 -10 -5 -5 -10 -10 -20 -10 0 0 0 0 0 0 -10 -10 0 5 5 5 5 0 -10 -5 0 5 5 5 5 0 -5 0 0 5 5 5 5 0 -5 -10 5 5 5 5 5 0 -10 -10 0 5 0 0 0 0 -10 -20 -10 -10 -5 -5 -10 -10 -20`),
    T(`-30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -30 -40 -40 -50 -50 -40 -40 -30 -20 -30 -30 -40 -40 -30 -30 -20 -10 -20 -20 -20 -20 -20 -20 -10 20 20 0 0 0 0 20 20 20 30 10 0 0 10 30 20`)];
  const KEND = T(`-50 -40 -30 -20 -20 -30 -40 -50 -30 -20 -10 0 0 -10 -20 -30 -30 -10 20 30 30 20 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 30 40 40 30 -10 -30 -30 -10 20 30 30 20 -10 -30 -30 -30 0 0 0 0 -30 -30 -50 -30 -30 -30 -30 -30 -30 -50`);
  const PASSED = [0, 5, 12, 25, 50, 90, 150, 0], pf = [new Int8Array(10), new Int8Array(10)], far = [new Int8Array(10), new Int8Array(10)];
  function evaluate(S) {
    const b = S.b; let sc = 0, mat = 0; const ki = [0, 0], bi = [0, 0], rk = [];
    pf[0].fill(0); pf[1].fill(0); far[0].fill(8); far[1].fill(-1); // pawn counts and rearmost pawn per file
    for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
      const p = b[r * 16 + f]; if (!p || p === 7) continue;
      const t = p & 7, blk = p & 8, i = blk ? r * 8 + f : (7 - r) * 8 + f, c = blk >> 3;
      if (t === K) { ki[c] = i; continue; }
      if (t === P) { pf[c][f + 1]++; if (c) far[1][f + 1] = Math.max(far[1][f + 1], r); else far[0][f + 1] = Math.min(far[0][f + 1], r); } else mat += VAL[t];
      if (t === B) bi[c]++; if (t === R) rk.push(c, f + 1);
      sc += (VAL[t] + PST[t][i]) * (blk ? -1 : 1);
    }
    const e = Math.max(0, Math.min(1, (3600 - mat) / 2600));
    for (let f = 1; f < 9; f++) for (let c = 0; c < 2; c++) {
      if (!pf[c][f]) continue; const g = c ? -1 : 1, o = c ^ 1;
      if (pf[c][f] > 1) sc -= g * 14 * (pf[c][f] - 1);
      if (!pf[c][f - 1] && !pf[c][f + 1]) sc -= g * 12;
      const r = far[c][f]; let free = true; for (let x = f - 1; x <= f + 1; x++) if (pf[o][x] && (c ? far[0][x] < r : far[1][x] > r)) free = false;
      if (free) sc += g * PASSED[c ? 7 - r : r] * (.5 + e * .8);
    }
    for (let i = 0; i < rk.length; i += 2) if (!pf[rk[i]][rk[i + 1]]) sc += (rk[i] ? -1 : 1) * (pf[rk[i] ^ 1][rk[i + 1]] ? 10 : 22);
    if (S.flag && b[S.flag]) sc += b[S.flag] & 8 ? -120 : 120; if (S.prize) for (let s = 0; s < 128; s++) if (b[s] === (S.prize | 8)) sc -= 260; // campaign goals: hold the flag, keep the hunted pieces alive
    if (bi[0] > 1) sc += 30; if (bi[1] > 1) sc -= 30;
    for (let c = 0; c < 2; c++) { const f = (ki[c] & 7) + 1; let v = PST[K][ki[c]] * (1 - e) + KEND[ki[c]] * e; for (let x = f - 1; x <= f + 1; x++) if (x > 0 && x < 9 && !pf[c][x]) v -= 16 * (1 - e); sc += c ? -v : v; }
    return S.side ? -sc : sc;
  }

  const MASK = (1 << 19) - 1, tk = new Int32Array(MASK + 1), tm = new Int32Array(MASK + 1), tv = new Int32Array(MASK + 1), td = new Int8Array(MASK + 1), tf = new Uint8Array(MASK + 1);
  let stopAt = 0, nodes = 0, killers = [], hist = new Int32Array(16 * 128), O = null;
  const STOP = {};
  const tick = () => { if (!(++nodes & 511) && Date.now() > stopAt) throw STOP; };
  const victim = (S, m) => flag(m) === 1 ? P : S.b[to(m)] & 7;
  /* Captures are gambles: rank them by expected gain, not by the piece they aim at. */
  const COURT = .2; // how much each piece at a king's side is worth to it in a fight, in log-odds
  function win(S, side, a, v, O) {
    const p = (O.s ? O.s[side] : O)[a][v]; if (a !== K && v !== K) return p; const n = [0, 0]; for (let r = 0; r < 128; r += 16) for (let f = 0; f < 8; f++) { const q = S.b[r + f]; if (q && q !== 7 && (q & 7) !== K) n[q >> 3]++; }
    const e = COURT * ((a === K ? n[side] : 0) - (v === K ? n[side ^ 1] : 0)); return Math.min(.99, Math.max(.01, 1 / (1 + (1 - p) / Math.max(p, .001) * Math.exp(-e))));
  }
  const gain = (S, m, v) => { const a = S.b[from(m)] & 7, p = win(S, S.side, a, v, O); return p * (v === K ? 9000 : VAL[v]) - (1 - p) * (a === K ? 9000 : VAL[a]); };
  function order(S, l, ply, first) {
    const k = killers[ply] || [], b = S.b, sc = new Array(l.length);
    for (let i = 0; i < l.length; i++) { const m = l[i], v = victim(S, m); let s; if (m === first) s = 1e9; else if (v) { const g = gain(S, m, v); s = g > 0 ? 1e8 + g : g * 1000; } else s = promo(m) === Q ? 9e7 : m === k[0] ? 8e7 : m === k[1] ? 7e7 : hist[b[from(m)] << 7 | to(m)]; sc[i] = [s, m]; }
    return sc.sort((x, y) => y[0] - x[0]).map(x => x[1]);
  }
  /* Value of a capture = chance to win the duel * the board after winning + chance to lose * the board without the attacker.
     The window is stretched by the odds so alpha-beta cut-offs stay exact. */
  function gamble(S, m, v, a, be, e, chk, ply, next) {
    const at = S.b[from(m)] & 7, p = win(S, S.side, at, v, O), L = at === K ? -20000 + ply : e - VAL[at] - (chk ? 1200 : 0);
    if (v === K) return p * (20000 - ply) + (1 - p) * L;
    const lo = Math.max(-30000, (a - (1 - p) * L) / p), hi = Math.min(30000, (be - (1 - p) * L) / p);
    if (lo >= 29999) return a; if (hi <= -29999) return be;
    const u = make(S, m); if (inCheck(S, S.side ^ 1)) { unmake(S, u); return null; }
    const w = -next(-hi, -lo); unmake(S, u); return p * w + (1 - p) * L;
  }
  function quiet(S, a, be, ply) {
    tick();
    const e = evaluate(S); if (e >= be || ply > 30) return e; if (e > a) a = e;
    for (const m of order(S, gen(S, true), ply, 0)) {
      const c = victim(S, m); let v;
      if (c) { const g = gain(S, m, c); if (g <= 0) break; if (e + g + 160 < a) continue; v = gamble(S, m, c, a, be, e, false, ply, (x, y) => quiet(S, x, y, ply + 1)); if (v === null) continue; }
      else { if (promo(m) !== Q) continue; const u = make(S, m); if (inCheck(S, S.side ^ 1)) { unmake(S, u); continue; } v = -quiet(S, -be, -a, ply + 1); unmake(S, u); }
      if (v >= be) return v; if (v > a) a = v;
    }
    return a;
  }
  function search(S, d, a, be, ply, nul) {
    const chk = inCheck(S); if (chk && ply < 20) d++;
    if (d <= 0) return quiet(S, a, be, ply);
    tick(); if (S.half >= 100) return 0;
    const i = S.h1 & MASK, h2 = S.h2, hit = tk[i] === h2 && td[i] > 0, first = hit ? tm[i] : 0, a0 = a;
    if (hit && td[i] >= d) { const v = tv[i]; if (tf[i] === 0 || (tf[i] === 1 && v >= be) || (tf[i] === 2 && v <= a)) return v; }
    const e = evaluate(S);
    if (!chk && nul && be < 15000) {
      if (d <= 3 && e - 130 * d >= be) return e;
      if (d >= 3 && e >= be && S.b.some(p => p && (p & 7) > 1 && (p & 7) < 6 && p >> 3 === S.side)) {
        const ep = S.ep, x = S.h1, y = S.h2; if (ep >= 0) { S.h1 ^= Z1[ep]; S.h2 ^= Z2[ep]; } S.ep = -1; S.side ^= 1; S.h1 ^= ZS; S.h2 ^= ZS;
        const v = -search(S, d - 3 - (d > 6 ? 1 : 0), -be, -be + 1, ply + 1, false);
        S.side ^= 1; S.ep = ep; S.h1 = x; S.h2 = y; if (v >= be) return be;
      }
    }
    let n = 0, best = -1e9, bm = 0;
    for (const m of order(S, gen(S), ply, first)) {
      const c = victim(S, m); let v;
      if (c) { v = gamble(S, m, c, a, be, e, chk, ply, (x, y) => search(S, d - 1, x, y, ply + 1, true)); if (v === null) continue; n++; }
      else {
        const u = make(S, m); if (inCheck(S, S.side ^ 1)) { unmake(S, u); continue; }
        n++;
        if (n > 1) { const r = n > 4 && d >= 3 && !chk && !promo(m) ? (n > 12 && d > 4 ? 2 : 1) : 0; v = -search(S, d - 1 - r, -a - 1, -a, ply + 1, true); if (v > a && (r || v < be)) v = -search(S, d - 1, -be, -a, ply + 1, true); }
        else v = -search(S, d - 1, -be, -a, ply + 1, true);
        unmake(S, u);
      }
      if (v > best) { best = v; bm = m; } if (v > a) a = v;
      if (a >= be) { if (!c) { const k = killers[ply] || (killers[ply] = []); if (k[0] !== m) { k[1] = k[0]; k[0] = m; } hist[S.b[from(m)] << 7 | to(m)] += d * d; } break; }
    }
    if (!n) return chk ? -13000 + ply * 10 : -6000; // trapped, not beaten: the king still has to be shot down
    tk[i] = h2; tm[i] = bm; tv[i] = Math.round(best); td[i] = d; tf[i] = best >= be ? 1 : best <= a0 ? 2 : 0;
    return best;
  }

  const LEVELS = [
    { depth: 2, ms: 500, noise: 28, slip: .04 },
    { depth: 3, ms: 900, noise: 10, slip: 0 },
    { depth: 5, ms: 1300, noise: 3, slip: 0 },
    { depth: 40, ms: 2200, noise: 0, slip: 0 },
    { depth: 40, ms: 4500, noise: 0, slip: 0 }];

  function think(S0, level, odds, seen = {}, ms) {
    const L = LEVELS[level]; stopAt = Date.now() + (ms || L.ms); nodes = 0; killers = []; hist.fill(0); td.fill(0); O = odds; S0 = clone(S0); rehash(S0);
    let list = order(S0, legal(S0), 0, 0).map(m => ({ m, v: 0, n: (Math.random() - .5) * 2 * L.noise })), done = list, reached = 0;
    if (Math.random() < L.slip) return { m: list[Math.random() * list.length | 0].m, depth: 0, nodes };
    if (list.length === 1 && !ms) return { m: list[0].m, v: 0, depth: 0, nodes };
    try {
      for (let d = 1; d <= L.depth; d++) {
        const cur = []; let best = -1e9;
        for (const o of list) {
          const S = clone(S0), at = S.b[from(o.m)] & 7, df = victim(S, o.m); let v;
          if (df) {
            const p = win(S0, S0.side, at, df, O), W = clone(S0); let won = 20000, lose = -20000;
            if (at !== K) { fail(S, o.m); rehash(S); lose = -search(S, Math.max(1, d - 2), -30000, 30000, 1, true); }
            const cut = best - 2 * L.noise - 1, lo = Math.max(-30000, (cut - (1 - p) * lose) / p);
            if (df !== K) { if (lo > 25000) won = 0; else { make(W, o.m); won = -search(W, d - 1, -30000, -lo, 1, true); } }
            v = p * won + (1 - p) * lose;
          } else {
            make(S, o.m); const rep = seen[key(S)];
            v = -search(S, d - 1, -30000, -(best - 2 * L.noise - 1), 1, true);
            if (rep && v > -50) v -= 70 * rep;
          }
          cur.push({ m: o.m, v, n: o.n }); if (v > best) best = v;
        }
        cur.sort((x, y) => y.v + y.n - x.v - x.n); done = list = cur; reached = d;
        if (Math.abs(cur[0].v) > 19000) break;
      }
    } catch (x) { if (x !== STOP) throw x; }
    return { m: done[0].m, v: done[0].v, depth: reached, nodes };
  }

  function perft(S, d) { if (!d) return 1; let n = 0; for (const m of legal(S)) { const u = make(S, m); n += perft(S, d - 1); unmake(S, u); } return n; }
  return { start, clone, pack, key, legal, make, fail, status, inCheck, isCap, capSquare, san, sqName, from, to, flag, promo, think, win, COURT, perft, attacked, rehash, evaluate };
}
const Chess = ChessCore();
