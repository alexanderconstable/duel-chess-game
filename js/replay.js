/* The kill replay. During a fight the arena keeps the last moments on tape; when it is over they run again from outside, slowing down while the last bullet is in the air.
   It works by handing the arena a stand-in for the fight (this.D) whose fighters and bullets are read from the tape. */
const TAPE = 2.4, LEADIN = 1.15, FLY = 1.5; // seconds kept, shown before the last shot, and how long that shot takes on screen
Object.assign(Arena.prototype, {
  replays: true,
  record() {
    const D = this.D; if (this.mode !== 'one' || this.net || !this.replays || !this.wantReplay || D.over) return; const T = this.tape; if (T.length && D.t - T[T.length - 1].t < .012) return; // some eighty times a second is plenty, however fast the screen is
    T.push({ t: D.t, f: D.f.map(f => ({ x: f.x, y: f.y, z: f.z, a: f.a, p: f.p, vx: f.vx, vz: f.vz, mode: f.mode, mt: f.mt, kick: f.kick, firing: f.firing, scope: f.scope, dx: f.dx, dz: f.dz, hurt: f.hurt, cloak: f.cloak, hp: f.hp, lean: f.lean, lx: f.lx, lz: f.lz })), s: D.shots.map(s => ({ ...s })) }); while (T.length && T[0].t < D.t - TAPE) T.shift();
  },
  /* Gives false when there is nothing worth showing: the clock ran out, or the fight ended at once. */
  startReplay() {
    const T = this.tape, D = this.D; if (!T || T.length < 12 || D.t >= DUEL_TIME) return false; const w = D.winner, l = 1 - w, last = T[T.length - 1], v = last.f[l]; let shot = null, best = 7;
    for (const s of last.s) if (s.o === w) { const d = Math.hypot(s.x - v.x, s.z - v.z); if (d < best) { best = d; shot = s; } }
    const first = shot ? T.find(q => q.s.some(s => s.id === shot.id)).t : last.t - .5, fake = Object.create(D); fake.f = D.f.map(f => ({ ...f, shield: 0, buff: null, burn: 0, slowT: 0, mark: 0, leap: null })); Object.assign(fake, { over: false, shots: [], guards: [], strikes: [], bombs: [], ev: [], fires: [], rings: [] });
    this.rep = { T, D, w, l, id: shot ? shot.id : -1, first, end: last.t, t: Math.max(T[0].t, first - LEADIN), dead: 0, i: 0, rate: 1, fired: false }; this.D = fake; this.broke = false; this.cut = false; this.shake = 0; this.kos.clear(); Juice.clear(this); $('#replay').hidden = false; $('#duel').classList.add('replaying'); Sound.play('season'); return true;
  },
  tickReplay(raw) {
    const R = this.rep, D = this.D, T = R.T; raw = Math.min(raw, .05); this.t += raw; if (R.skip) return this.endReplay(); if (R.hold > 0) { R.hold -= raw; this.flow = .06; Juice.wane(this, raw); this.place(raw * .06); return; } this.flow = 1; const fly = Math.max(.02, R.end - R.first); R.rate = R.dead ? .55 : R.t < R.first ? Math.min(1, .35 + (R.first - R.t) * 1.6) : R.id < 0 ? .33 : Math.min(.6, fly / FLY); const dt = raw * R.rate;
    if (!R.dead) {
      R.t += dt; while (R.i < T.length - 2 && T[R.i + 1].t <= R.t) R.i++; const A = T[R.i], B = T[R.i + 1] || A, q = Math.max(0, Math.min(1, (R.t - A.t) / (B.t - A.t || 1))), mix = (a, b) => a + (b - a) * q;
      D.f.forEach((f, i) => { const a = A.f[i], b = B.f[i], far = Math.hypot(a.x - b.x, a.z - b.z) > 3; for (const k of ['x', 'y', 'z', 'p', 'vx', 'vz', 'kick', 'mt', 'hurt', 'hp', 'lean', 'lx', 'lz']) f[k] = far ? b[k] : mix(a[k], b[k]); f.a = a.a + wrap(b.a - a.a) * q; f.mode = a.mode; f.firing = a.firing; f.scope = a.scope; f.dx = a.dx; f.dz = a.dz; f.cloak = a.cloak; });
      D.shots = A.s.map(s => { const n = B.s.find(o => o.id === s.id), L = s.g.speed * (B.t - A.t); return { ...s, t: s.t + (B.t - A.t) * q, x: mix(s.x, n ? n.x : s.x + s.sx * L), y: mix(s.y, n ? n.y : s.y + s.sy * L), z: mix(s.z, n ? n.z : s.z + s.sz * L) }; });
      if (!R.fired && R.t >= R.first) { R.fired = true; if (R.id >= 0) Juice.snd('rush', .35, .42); Sound.gun(D.f[R.w].s.key || D.f[R.w].t); }
      if (R.t >= R.end) { R.dead = .001; R.hold = CALM ? 0 : .14; const f = D.f[R.l]; D.shots = []; f.mode = 'dead'; f.mt = 0; f.hurt = 0; D.f[R.w].firing = false; Juice.snd('kill', .9); Juice.burst(this, f, R.l, Juice.j.last); }
    } else { R.dead += raw; for (const f of D.f) f.mt += dt; if (R.dead > 1.7) return this.endReplay(); }
    this.place(dt); this.props(); this.effects(dt); Juice.wane(this, raw);
  },
  endReplay() { const w = this.rep.D.winner; this.D = this.rep.D; this.rep = null; this.live = false; $('#replay').hidden = true; $('#duel').classList.remove('replaying'); const f = this.finish; this.finish = null; f?.(w); },
  /* Over the winner's shoulder, then along with the bullet, then a slow turn round the one who falls. */
  repCam(dt) {
    const R = this.rep, D = this.D, C = this.camera, w = D.f[R.w], l = D.f[R.l], E = this.rE || (this.rE = new THREE.Vector3()), L = this.rL || (this.rL = new THREE.Vector3()), s = D.shots.find(q => q.id === R.id), chest = l.y + l.s.tall * .6, D0 = Math.hypot(l.x - w.x, l.z - w.z) || 1, ux = (l.x - w.x) / D0, uz = (l.z - w.z) / D0; let fov = 46, k = 1 - Math.exp(-9 * dt / R.rate);
    if (R.dead) { if (!R.at) { const to = Math.atan2(this.eye.x - ARENA.x - l.x, this.eye.z - l.z); R.at = [to, 4]; let hit = false; for (const r of [6.2, 5.2, 4.2]) for (const o of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9, 2.6, -2.6]) { if (hit) continue; const X = Math.sin(to + o) * r, Z = Math.cos(to + o) * r; if (Math.abs(l.x + X) > ROOM - .5 || Math.abs(l.z + Z) > ROOM - .5 || D.blocked(l.x + X, l.z + Z, .5, l.y + .4) || D.cast(l.x, l.y + 1, l.z, X, 1.4, Z) <= 1) continue; hit = true; R.at = [to + o, r]; if (Math.abs(o) > .5) k = 1; } R.turn = k === 1; } const a = R.at[0] + R.dead * .35; E.set(l.x + Math.sin(a) * R.at[1], l.y + 2.3 + R.dead * .4, l.z + Math.cos(a) * R.at[1]); L.set(l.x, l.y + 1.3, l.z); if (R.turn) { R.turn = false; k = 1; } else k = 1 - Math.exp(-5 * dt / R.rate); }
    else if (s) { const back = Math.min(2.1, Math.max(0, Math.hypot(s.x - w.x, s.z - w.z) + 1.4)), near = Math.hypot(l.x - s.x, l.z - s.z), hold = Math.max(0, 3.2 - near); E.set(s.x - s.sx * (back + hold) + s.sz * .85, s.y - s.sy * back + .42, s.z - s.sz * (back + hold) - s.sx * .85); L.set(s.x + s.sx * 5, s.y + s.sy * 5, s.z + s.sz * 5); fov = 40; if (!R.on) { R.on = true; k = 1; } }
    else { const h = w.y + w.s.tall * .95 + .3, X = -ux * 3.1 - uz * 1.15, Z = -uz * 3.1 + ux * 1.15, q = Math.min(1, D.cast(w.x, h, w.z, X, .2, Z)) * .92; E.set(w.x + X * q, h + .2, w.z + Z * q); L.set(l.x, chest, l.z); if (!R.set) { R.set = true; k = 1; } }
    E.x += ARENA.x; L.x += ARENA.x; this.eye.lerp(E, k); this.look.lerp(L, k); C.fov = fov * Math.max(1, .8 / (innerWidth / innerHeight)); C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); C.position.copy(this.eye); C.lookAt(this.look);
  }
});
