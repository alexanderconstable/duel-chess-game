/* Dangers of the hall: chandeliers that can be shot down, trapdoors that drop whoever lingers on them, and fire that spreads. They hurt both fighters alike.
   The rules come first and draw nothing, so they run in simulations too; how it all looks is at the end. */
const LAMPS = [[0, 0, 3.2], [-21, -21, 2.2], [21, 21, 2.2], [-21, 21, 2.2], [21, -21, 2.2], [0, 26, 1.8], [0, -26, 1.8]], LAMPY = 12.4; // x, z, size
const LAMP = { hp: 20, dmg: .36, fall: .75 }, FIRE = { grow: .8, life: 7, most: 10, dps: .07, eat: 13 }, TRAP = { half: 1.25, wait: .55, dmg: .16, shut: 6 }; // shares of the victim's health
const BURNS = new Set(['crate', 'barrel', 'tipped', 'shelf', 'sofa', 'rail']);
/* One pair of trapdoors for each hall, on the clearest bit of floor about halfway out. Falling through one brings you up through the other. */
const TRAPS = MAPS.map((m, i) => { let best = -1, at = null; for (let x = -30; x <= 30; x += 1.5) for (let z = 3; z <= 26; z += 1.5) { const d = Math.hypot(x, z), gap = Math.min(4, ...m.map(c => gapTo(c, x, z)), ...LADDERS[i].map(l => Math.hypot(l.x - x, l.z - z) - 1.5)), s = gap - Math.abs(d - 17) * .12; if (gap > 1.9 && s > best) { best = s; at = [x, z]; } } return at ? [at, [-at[0], -at[1]]] : []; });

Object.assign(Duel.prototype, {
  armHall(on) { this.haz = on; this.lamps = LAMPS.map(() => on ? LAMP.hp : 0); this.down = []; this.fires = []; this.traps = on ? TRAPS[this.map] : []; this.trapT = 0; },
  /* A bullet on its way past the chandeliers. True if it hit one. */
  lampHit(s, dx, dy, dz) {
    if (!this.haz || s.y + dy < LAMPY - 1.2 || s.y > LAMPY + 1.6) return false;
    for (let n = 0; n < LAMPS.length; n++) { if (this.lamps[n] <= 0) continue; const [x, z, r] = LAMPS[n]; for (const q of [.25, .5, .75, 1]) if (Math.hypot(s.x + dx * q - x, s.z + dz * q - z) < r + .35 && Math.abs(s.y + dy * q - LAMPY) < 1.1) { this.ev.push({ k: 'lamp', x: s.x + dx * q, y: s.y + dy * q, z: s.z + dz * q }); if ((this.lamps[n] -= s.g.dmg * (s.m || 1)) <= 0) this.dropLamp(n, s.o); return true; } }
    return false;
  },
  dropLamp(n, by) { this.lamps[n] = 0; this.down.push(n); const [x, z, r] = LAMPS[n]; this.ev.push({ k: 'snap', n, x, y: LAMPY, z }); this.strikes.push({ id: ++this.id, o: by, x, z, y: this.top(x, z), t: LAMP.fall, lamp: n, r: r + 1.5 }); },
  lampLands(s) {
    this.ev.push({ k: 'crash', n: s.lamp, i: s.o, x: s.x, y: s.y, z: s.z, r: s.r }); if (this.over) return;
    for (const f of this.f) { const d = Math.hypot(f.x - s.x, f.z - s.z) - f.s.rad; if (d > s.r || f.inv || f.i === this.safe || Math.abs(f.y - s.y) > 3 || f.mode === 'dead') continue; const l = Math.hypot(f.x - s.x, f.z - s.z) || 1, k = 1 - .45 * Math.max(0, d) / s.r; f.vx += (f.x - s.x) / l * 6; f.vz += (f.z - s.z) / l * 6; this.harm(f, f.max * LAMP.dmg * k, 1 - f.i, { x: f.x, y: f.y + f.s.tall * .8, z: f.z, raw: true, lamp: s.o }); }
    for (const G of this.guards) if (Math.hypot(G.x - s.x, G.z - s.z) < s.r) { G.hp = 0; G.t = 0; } for (const c of [...this.cover]) if (c.hp && gapTo(c, s.x, s.z) < s.r * .8 && this.cover.includes(c)) this.dent(c, 60, s.o); this.ignite(s.x, s.z, s.y, 2);
  },
  ignite(x, z, y = 0, max = 2.8) { if (!this.haz || this.fires.length >= FIRE.most || this.fires.some(q => Math.hypot(q.x - x, q.z - z) < 1.2)) return; this.fires.push({ id: ++this.id, x, z, y, r: .7, max, t: 0, bite: [0, 0], eat: 1 }); this.ev.push({ k: 'flare', x, y, z }); },
  hazards(dt) {
    if (!this.haz) return; if (this.fires.length) this.fires = this.fires.filter(q => {
      q.t += dt; q.r = Math.min(q.max, q.r + FIRE.grow * dt) * (q.t > FIRE.life - 1 ? .985 : 1);
      for (const f of this.f) { q.bite[f.i] -= dt; if (this.over || f.inv || f.i === this.safe || f.mode === 'dead' || Math.abs(f.y - q.y) > .9 || Math.hypot(f.x - q.x, f.z - q.z) > q.r + f.s.rad * .4 || q.bite[f.i] > 0) continue; for (const o of this.fires) o.bite[f.i] = .4; this.harm(f, f.max * FIRE.dps * .4, 1 - f.i, { x: f.x, y: f.y + .7, z: f.z, raw: true, quiet: true, fire: true }); }
      if ((q.eat -= dt) <= 0) { q.eat = 1; for (const c of [...this.cover]) if (BURNS.has(c.kind) && c.hp && (c.b || 0) <= q.y + 1 && c.h > q.y && gapTo(c, q.x, q.z) < q.r + .3 && this.cover.includes(c)) { this.dent(c, FIRE.eat); if (!this.cover.includes(c)) this.ignite(c.x, c.z, c.b || 0, 2.4); } }
      return q.t < FIRE.life; });
    this.trapT = Math.max(0, this.trapT - dt); if (this.over || !this.traps.length) return;
    for (const f of this.f) {
      const n = f.mode === 'dead' || f.i === this.safe || f.y > .3 || this.trapT > 0 ? -1 : this.traps.findIndex(([x, z]) => Math.abs(f.x - x) < TRAP.half && Math.abs(f.z - z) < TRAP.half); if (n < 0) { f.trap = Math.max(0, (f.trap || 0) - dt * 2); continue; }
      const was = f.trap || 0; f.trap = was + dt; if (was < .12 && f.trap >= .12) this.ev.push({ k: 'creak', n, x: f.x, y: 0, z: f.z, i: f.i }); if (f.trap < TRAP.wait) continue;
      const [x, z] = this.traps[1 - n]; f.trap = 0; this.trapT = TRAP.shut; this.ev.push({ k: 'trap', n, i: f.i, x: f.x, y: 0, z: f.z, tx: x, tz: z }); f.x = x; f.z = z; f.y = 0; f.vx = f.vz = 0; f.vy = 7; f.air = true; f.inv = .35; if (f.mode === 'dash') { f.mode = 'idle'; f.leap = null; } const save = f.inv; f.inv = 0; this.harm(f, f.max * TRAP.dmg, 1 - f.i, { x, y: 1, z, raw: true }); f.inv = save;
    }
  },
  /* For the computer: which way to lean to stay out of flames and off the trapdoors. */
  shun(f, o) {
    for (const q of this.fires) { const dx = f.x - q.x, dz = f.z - q.z, d = Math.hypot(dx, dz) || .1; if (d < q.r + 1.3 && Math.abs(f.y - q.y) < 1) { const k = d < q.r + .4 ? 1.6 : .7; o.mx += dx / d * k; o.mz += dz / d * k; } }
    if ((f.trap || 0) > .1) { const [x, z] = this.traps.find(([x, z]) => Math.abs(f.x - x) < 2 && Math.abs(f.z - z) < 2) || [f.x - 1, f.z], dx = f.x - x, dz = f.z - z, d = Math.hypot(dx, dz) || .1; o.mx += dx / d * 1.4; o.mz += dz / d * 1.4; }
    const l = Math.hypot(o.mx, o.mz); if (l > 1) { o.mx /= l; o.mz /= l; }
  },
  /* A chandelier hanging right over the enemy that this fighter could shoot down. */
  overhead(foe, me) { if (!this.haz) return null; for (let n = 0; n < LAMPS.length; n++) { const [x, z, r] = LAMPS[n]; if (this.lamps[n] > 0 && Math.hypot(foe.x + foe.vx * .5 - x, foe.z + foe.vz * .5 - z) < r + .4 && Math.hypot(me.x - x, me.z - z) > r + 3) { const y = me.y + me.s.tall * EYE; if (this.cast(me.x + me.lx, y, me.z + me.lz, x - me.x - me.lx, LAMPY - y, z - me.z - me.lz) > 1) return [x, LAMPY, z]; } } return null; }
});

/* ---------- how it looks ---------- */
Object.assign(Arena.prototype, {
  /* The trapdoors lie in the floor from the start of a fight; the flaps swing when one opens. */
  setTraps() {
    this.doors?.forEach(d => d.visible = false); const L = this.D.traps || []; if (!this.doors) this.doors = [0, 1].map(() => { const g = new THREE.Group(), w = std('#7a4b2a', .8), iron = std('#3b3f49', .45, .8), H = TRAP.half; for (const s of [-1, 1]) { const f = new THREE.Group(); f.position.x = s * H; const p = mesh(box(H, .06, H * 2), w, -s * H / 2, 0, 0); p.castShadow = false; f.add(p); for (const z of [-.8, 0, .8]) f.add(mesh(box(H * .96, .075, .1), iron, -s * H / 2, .004, z)); f.userData.s = s; g.add(f); } const pit = new THREE.Mesh(new THREE.PlaneGeometry(H * 2, H * 2).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#07050a' })); pit.position.y = -.005; g.add(pit); const rim = mesh(new THREE.TorusGeometry(H * 1.42, .07, 4, 4).rotateZ(Math.PI / 4).rotateX(-Math.PI / 2), iron, 0, .02, 0); g.add(rim); const glow = new THREE.Mesh(new THREE.PlaneGeometry(H * 2.3, H * 2.3).rotateX(-Math.PI / 2), this.glow('#ff5a3a', 0)); glow.position.y = .06; g.add(glow); g.userData = { flaps: g.children.slice(0, 2), glow, open: 0 }; this.scene.add(g); return g; });
    L.forEach(([x, z], n) => { const d = this.doors[n]; d.visible = true; d.position.set(ARENA.x + x, .035, z); d.userData.open = 0; });
  },
  hazardFx(dt, have) {
    const D = this.D; for (const s of D.strikes) if (s.lamp !== undefined) { const o = have(s.id, () => { const g = new THREE.Group(), r = new THREE.Mesh(this.ringG, this.glow('#ffb03a', .9, { side: THREE.DoubleSide })), l = this.world.lampModel(s.r - 1.5); r.rotation.x = -Math.PI / 2; r.scale.setScalar(s.r); r.position.y = .1; g.add(r, l); g.position.set(ARENA.x + s.x, s.y, s.z); g.userData.l = l; return g; }), p = 1 - Math.max(0, s.t) / LAMP.fall; o.userData.l.position.y = (LAMPY - .4 - s.y) * (1 - p * p) - .1; o.userData.l.rotation.z = p * .25; }
    for (const q of D.fires || []) { const o = have(q.id, () => { const m = new THREE.Mesh(this.discG, this.glow('#ff6a1a', .4, { blending: THREE.AdditiveBlending })); m.rotation.x = -Math.PI / 2; m.position.set(ARENA.x + q.x, q.y + .05, q.z); return m; }); o.scale.setScalar(q.r); o.material.opacity = .34 + .1 * Math.sin(this.t * 13 + q.x); const n = dt * q.r * q.r * 9; for (let i = 0; i < Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * q.r; this.sparks.emit(ARENA.x + q.x + Math.cos(a) * r, q.y + .1, q.z + Math.sin(a) * r, Math.random() < .4 ? '#ffd24a' : '#ff7a1e', 1, { v: .4, up: 3.6, life: .55, size: .2, g: -1.5, spread: .05 }); } }
    (this.doors || []).forEach((d, n) => { if (!d.visible) return; const u = d.userData; u.open = Math.max(0, u.open - dt); const k = u.open > 0 ? Math.min(1, (1.1 - u.open) * 7) * Math.min(1, u.open * 3) : 0; for (const f of u.flaps) f.rotation.z = f.userData.s * k * 1.5; const at = D.traps?.[n], on = at && D.f.some(f => (f.trap || 0) > .1 && Math.abs(f.x - at[0]) < 2 && Math.abs(f.z - at[1]) < 2); u.glow.material.opacity += ((on ? .5 : D.trapT > 0 ? 0 : .07) - u.glow.material.opacity) * Math.min(1, dt * 14); });
  },
  hazardEvent(e, x, y, z) {
    if (e.k === 'lamp') { this.sparks.emit(x, y, z, '#ffe9a0', 10, { v: 3, up: 1, life: .4, size: .1 }); Sound.play('block'); }
    else if (e.k === 'snap') { this.world.dropLamp(e.n); this.sparks.emit(x, y + 1.6, z, '#ffd24a', 26, { v: 3, up: 2, life: .6, size: .12 }); Sound.play('break'); Sound.play('pillar'); }
    else if (e.k === 'crash') { this.world.dropLamp(e.n); this.kos.lump.emit(x, y + .3, z, '#e0b04a', 26, { life: 2.2, size: .26, g: 17, floor: y, spin: 8, at: () => [(Math.random() - .5) * 3.4, Math.random(), (Math.random() - .5) * 3.4], vel: () => { const a = Math.random() * 6.283, q = 2 + Math.random() * 5; return [Math.cos(a) * q, 2 + Math.random() * 5, Math.sin(a) * q]; } }); this.sparks.emit(x, y + .6, z, '#ffe9a0', 60, { v: 8, up: 6, life: .8, size: .16, spread: 1.2 }); this.blast(x, y + .4, z, e.r, '#ffb03a', true); this.shake = Math.max(this.shake, .8); Sound.play('quake'); Sound.play('break'); }
    else if (e.k === 'flare') { this.sparks.emit(x, y + .3, z, '#ffb03a', 20, { v: 2, up: 5, life: .6, size: .18, g: 0 }); Sound.noise(.5, 700, .22, 'lowpass', 1800); }
    else if (e.k === 'creak') { Sound.tone(190, .3, .12, 'sawtooth', 120); if (e.i === this.human) this.tip('The trapdoor is giving way. Get off it!'); }
    else if (e.k === 'trap') { const d = this.doors?.[e.n], o = this.doors?.[1 - e.n]; if (d) d.userData.open = 1.1; if (o) o.userData.open = 1.1; Sound.play('wood'); Sound.play('pillar'); this.chips.emit(x, .2, z, '#8a5a38', 24, { v: 3, up: 3, life: .8, size: .12 }); this.chips.emit(ARENA.x + e.tx, .3, e.tz, '#8a5a38', 24, { v: 3, up: 5, life: .8, size: .12 }); if (e.i === this.human) { this.shake = .9; this.tip('You fell through and came up on the far side'); } }
    else return false; return true;
  }
});
