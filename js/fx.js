/* Particles, weapon trails and synthesised sound. */
const CALM = matchMedia('(prefers-reduced-motion: reduce)').matches;

class Burst {
  constructor(scene, geometry, material, n) {
    this.n = n; this.i = 0; this.top = 0; this.p = Array.from({ length: n }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, l: 0, m: 1, s: 0, g: 0, r: 0, floor: 0, drag: 0, sway: 0, spin: 0, lie: null, cx: 0, cz: 0, sa: 0, sr: 0, sw: 0, so: 0 })); this.o = new THREE.Object3D(); this.c = new THREE.Color();
    this.m = new THREE.InstancedMesh(geometry, material, n); this.m.frustumCulled = false; this.o.scale.setScalar(0); this.o.updateMatrix();
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, this.c.set('#fff')); } this.m.instanceMatrix.setUsage(THREE.DynamicDrawUsage); this.m.count = 1; scene.add(this.m);
  }
  /* top: one past the last bit still in the air. Only that many are moved, sent and drawn; at rest it is a single invisible one, which keeps the graphics card ready for the next. */
  emit(x, y, z, color, n, { v = 3, up = 2, life = .7, size = .08, g = 9, spread = .1, dx = 0, dz = 0, floor = 0, vel = null, at = null, drag = 0, sway = 0, spin = 7, even = false, lie = null, swirl = null } = {}) {
    /* color: one, or a list to pick from. vel, at: speed and place of particle k. sway: flutters. lie: angle it settles at. swirl: [turns, outward speed] round the middle. */
    const many = Array.isArray(color), R = Math.random, r = () => (R() - .5) * 2 * spread; this.c.set(many ? color[0] : color);
    for (let k = 0; k < n; k++) {
      const i = this.i = (this.i + 1) % this.n, a = R() * 6.283, s = R() * v, q = this.p[i]; if (i >= this.top) this.top = i + 1;
      q.x = x + r(); q.y = y + r(); q.z = z + r(); q.vx = Math.cos(a) * s + dx; q.vy = up * (.3 + R()); q.vz = Math.sin(a) * s + dz; q.l = life * (.6 + R() * .6); q.m = life; q.s = size * (even ? .9 + R() * .2 : .5 + R()); q.g = g; q.r = R() * 6; q.floor = floor; q.drag = drag; q.sway = sway; q.spin = spin; q.lie = lie;
      if (vel) [q.vx, q.vy, q.vz] = vel(k, n); if (at) { const o = at(k, n); q.x = x + o[0]; q.y = y + o[1]; q.z = z + o[2]; } if (swirl) { q.cx = x; q.cz = z; q.sa = Math.atan2(q.z - z, q.x - x); q.sr = Math.hypot(q.x - x, q.z - z); q.sw = swirl[0] * (.7 + R() * .6); q.so = swirl[1] * (.5 + R()); } else q.sw = 0; if (many) this.c.set(color[Math.floor(R() * color.length)]);
      this.m.setColorAt(i, this.c);
    }
    const C = this.m.instanceColor; C.updateRange.offset = 0; C.updateRange.count = Math.max(C.updateRange.count, this.top * 3); C.needsUpdate = true;
  }
  tick(dt) {
    const o = this.o, was = this.top; let top = 0; if (!was) return;
    for (let i = 0; i < was; i++) {
      const p = this.p[i]; if (p.l <= 0) continue; p.l -= dt; if (p.l > 0) top = i + 1; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.drag) { const f = Math.exp(-p.drag * dt); p.vx *= f; p.vy *= f; p.vz *= f; } if (p.sway) { p.x += Math.sin(p.l * 5 + p.s * 90) * p.sway * dt; p.z += Math.cos(p.l * 4.3 + p.s * 70) * p.sway * dt; } if (p.sw) { p.sa += p.sw * dt; p.sr += p.so * dt; p.x = p.cx + Math.cos(p.sa) * p.sr; p.z = p.cz + Math.sin(p.sa) * p.sr; } const down = p.lie !== null && p.y <= p.floor + p.s * .5 && Math.abs(p.vy) < .9; if (!down) p.r += dt * p.spin;
      if (p.y < p.floor + p.s * .4 && p.g > 0) { p.y = p.floor + p.s * .4; p.vy *= -.35; p.vx *= .7; p.vz *= .7; }
      o.position.set(p.x, p.y, p.z); if (down) o.rotation.set(p.lie, 0, p.s * 40, 'YXZ'); else o.rotation.set(p.r, p.r * .7, 0, 'XYZ'); o.scale.setScalar(p.l <= 0 ? 0 : p.s * Math.min(1, p.l / p.m * 2.2)); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix);
    }
    this.top = top; this.m.count = Math.max(1, top); const M = this.m.instanceMatrix; M.updateRange.offset = 0; M.updateRange.count = Math.max(M.updateRange.count, was * 16); M.needsUpdate = true;
  }
}
/* The five ways a beaten piece can leave. Each has its own kind of particle, its own timing and its own sound. k is the scale: 1 in the hall, about half on the board. */
class Knockouts {
  constructor(scene, sparks, chips) {
    const M = (r, m, more = {}) => new THREE.MeshStandardMaterial({ roughness: r, metalness: m, envMapIntensity: .8, side: THREE.DoubleSide, ...more }), leaf = new THREE.Shape(); leaf.moveTo(0, -1); leaf.bezierCurveTo(.95, -.5, .85, .7, 0, 1); leaf.bezierCurveTo(-.85, .7, -.95, -.5, 0, -1);
    this.sparks = sparks; this.chips = chips; this.jobs = []; this.lump = new Burst(scene, new THREE.DodecahedronGeometry(1, 0).scale(1, .72, .86), new THREE.MeshStandardMaterial({ roughness: .55, envMapIntensity: .5, flatShading: true }), 160); this.paper = new Burst(scene, new THREE.PlaneGeometry(1, 1.7), M(.7, 0), 420); this.petal = new Burst(scene, new THREE.ShapeGeometry(leaf, 5), M(.8, 0), 320); this.coin = new Burst(scene, new THREE.CylinderGeometry(1, 1, .22, 14), M(.25, .9, { envMapIntensity: 1.3 }), 240); this.lump.m.castShadow = this.coin.m.castShadow = true;
    this.pools = [this.lump, this.paper, this.petal, this.coin]; this.scene = scene; this.acts = []; this.thud = () => {};
  }
  clear() { this.jobs = []; for (const a of this.acts) this.drop(a.o); this.acts = []; }
  drop(o) { this.scene.remove(o); o.traverse(m => { if (m.material?.userData.once) m.material.dispose(); if (m.userData.rest) m.geometry.dispose(); }); }
  /* Something on stage for d seconds: f(p, t, group) moves it, p running from 0 to 1. */
  act(d, x, y, z, parts, f, end) { const o = new THREE.Group(); o.position.set(x, y, z); o.add(...parts.filter(Boolean)); this.scene.add(o); const a = { d, t: 0, o, f, end }; this.acts.push(a); f(0, 0, o); return o; }
  /* A copy of the loser, standing up straight, to be frozen, flattened or carried off. */
  double(body, mat) { const b = body?.(); if (!b) return new THREE.Group(); b.visible = true; b.position.set(0, 0, 0); const q = b.children[0]; q.position.y = 0; q.rotation.set(0, 0, 0); q.scale.set(1, 1, 1); const g = new THREE.Group(); g.add(b); if (mat) b.traverse(m => { if (m.isMesh) m.material = mat; }); return g; }
  glow(c, o = 1, more = {}) { return new THREE.MeshBasicMaterial({ color: c, transparent: o < 1, opacity: o, depthWrite: o === 1, side: THREE.DoubleSide, fog: false, ...more }); }
  later(t, f) { this.jobs.push({ t, f }); }
  tick(dt) { for (const p of this.pools) p.tick(dt); if (this.acts.length) this.acts = this.acts.filter(a => { a.t += dt; a.f(Math.min(1, a.t / a.d), a.t, a.o); if (a.t < a.d) return true; this.drop(a.o); a.end?.(); return false; }); if (this.jobs.length) { const due = []; this.jobs = this.jobs.filter(j => (j.t -= dt) > 0 || (due.push(j), false)); due.forEach(j => j.f()); } }
  play(id, x, y, z, h, k, cols, S, body) { this[id](x, y, z, h, k, cols, S, body); }
  /* The floor opens under the loser, who hangs for a moment and drops. */
  trapdoor(x, y, z, h, k, cols, S, body) {
    const w = 1.05 * k, wood = std('#7a5237', .8), D = this.double(body), hole = mesh(new THREE.PlaneGeometry(w * 2, w * 2), this.glow('#050308'), 0, .012, 0, -Math.PI / 2), doors = [-1, 1].map(s => { const g = new THREE.Group(); g.position.set(s * w, .02, 0); g.add(mesh(box(+w.toFixed(3), .05, +(w * 2).toFixed(3)), wood, -s * w / 2, .02, 0)); return g; });
    Sound.play('wood'); Sound.tone(300, .3, .2, 'sawtooth', 90); this.later(.55, () => Sound.tone(900, .9, .16, 'sine', 120)); this.later(1.75, () => { Sound.play('wood'); Sound.play('big'); this.chips.emit(x, y + .1, z, '#d8ccb6', 26, { v: 2 * k, up: 1.4 * k, life: .7, size: .07 * k, g: 2, spread: .7 * k }); });
    this.act(2.2, x, y, z, [hole, D, ...doors], (p, t) => { const o = Math.min(1, t / .16) * (1 - Math.min(1, Math.max(0, t - 1.6) / .16)), q = Math.max(0, t - .5); doors.forEach((g, i) => g.rotation.z = (i ? -1 : 1) * o * 1.9); D.position.y = -9 * q * q * k; D.rotation.z = Math.sin(t * 22) * .09 * (t < .5 ? 1 : 0); D.visible = D.position.y > -h * 1.4; hole.scale.setScalar(Math.max(.01, o)); });
  }
  /* Sags, spreads and is gone, leaving a bubbling puddle. */
  melt(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), pud = mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshStandardMaterial({ color: cols[0], roughness: .1, envMapIntensity: 1, transparent: true }), 0, .02, 0, -Math.PI / 2), R = Math.random; Sound.noise(1.6, 700, .3, 'lowpass', 160); for (let i = 0; i < 9; i++) Sound.tone(180 + R() * 260, .09, .12, 'sine', 420 + R() * 200, .2 + i * .2);
    this.act(2.9, x, y, z, [D, pud], (p, t) => { const m = Math.min(1, t / 1.5), e = m * m; D.scale.set(1 + e * 1.1, Math.max(.01, 1 - e), 1 + e * 1.1); D.rotation.z = Math.sin(t * 6) * .06 * m; D.visible = m < 1; pud.scale.setScalar(Math.max(.01, (.2 + e * 1.35) * k * (1 - Math.max(0, p - .85) * 4))); pud.material.opacity = 1 - Math.max(0, p - .85) * 6; if (R() < .5 && p < .85) this.sparks.emit(x, y + .1, z, cols, 1, { v: .2, up: 1.6 * k, life: .5, size: .13 * k, g: 4 * k, spread: .8 * k * m }); });
  }
  /* Three balloons carry the loser off, swaying. */
  balloons(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), B = cols.map((c, i) => { const g = new THREE.Group(), a = i * 2.1, m = mesh(sph(.42, 18), std(c, .2), Math.sin(a) * .42 * k, h + (1.15 + i * .22) * k, Math.cos(a) * .3 * k); m.scale.set(k, k * 1.2, k); const s = mesh(cyl(.012, .012, 1, 5), this.glow('#f4ecdc'), Math.sin(a) * .21 * k, h + (.4 + i * .1) * k, Math.cos(a) * .15 * k, Math.cos(a) * .25, 0, -Math.sin(a) * .35); s.scale.y = (.95 + i * .2) * k; g.add(m, s); return g; });
    [523, 659, 784, 1047].forEach((f, i) => Sound.tone(f, .5, .09, 'triangle', f, i * .16)); this.act(3.1, x, y, z, [D, ...B], (p, t, o) => { const u = Math.max(0, t - .35); B.forEach((b, i) => b.scale.setScalar(Math.min(1, t * 3.4 - i * .25) > 0 ? Math.min(1, t * 3.4 - i * .25) : .01)); o.position.y = y + (.5 * u + .75 * u * u) * k; o.rotation.z = Math.sin(t * 2.3) * .13; o.position.x = x + Math.sin(t * 1.4) * .3 * k; });
  }
  /* Frozen where it stands, then a crack, and it falls apart in splinters of ice. */
  ice(x, y, z, h, k, cols) {
    const ice = new THREE.MeshStandardMaterial({ color: cols[0], roughness: .05, metalness: .1, emissive: '#2f86b5', emissiveIntensity: .35, transparent: true, opacity: .9, flatShading: true }), D = this.double(arguments[7], ice), shell = mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshStandardMaterial({ color: '#d9f3ff', roughness: .05, transparent: true, opacity: .34, flatShading: true, depthWrite: false }), 0, h * .5, 0); shell.scale.set(h * .42, h * .62, h * .42); const R = Math.random;
    Sound.noise(.5, 5000, .3, 'highpass', 2500); Sound.tone(1400, .5, .1, 'sine', 2600); this.later(.85, () => Sound.tone(2400, .06, .2, 'square', 900)); this.act(1.1, x, y, z, [D, shell], (p, t) => { shell.scale.set(h * .42, h * .62, h * .42).multiplyScalar(Math.min(1, t * 5)); if (t > .85) D.rotation.z = Math.sin(t * 90) * .03; }, () => { Sound.play('break'); Sound.noise(.4, 6000, .4, 'highpass', 3000);
      for (const [c, n, s] of [[cols[0], 46, .17], ['#ffffff', 26, .1]]) this.lump.emit(x, y, z, c, n, { life: 2.2, size: s * k, g: 15 * k, floor: y, spin: 8, at: (i, m) => { const a = R() * 6.283, r = R() * .35 * k; return [Math.cos(a) * r, h * (i + .5) / m, Math.sin(a) * r]; }, vel: () => { const a = R() * 6.283, v = (1.4 + R() * 4) * k; return [Math.cos(a) * v, R() * 5 * k, Math.sin(a) * v]; } }); this.sparks.emit(x, y + h * .5, z, '#eafaff', 50, { v: 3 * k, up: 2.4 * k, life: 1.1, size: .07 * k, g: 1.5, spread: .5 * k }); });
  }
  /* The loser comes apart into bats that flap off in every direction. */
  bats(x, y, z, h, k, cols) {
    const R = Math.random, wing = geo('batwing', () => { const s = new THREE.Shape(); s.moveTo(0, .1); s.lineTo(.28, .2); s.lineTo(.62, .1); s.lineTo(.48, -.06); s.lineTo(.36, .01); s.lineTo(.24, -.12); s.lineTo(.12, -.02); s.lineTo(0, -.1); s.closePath(); return new THREE.ShapeGeometry(s).rotateX(-Math.PI / 2); }), M = [this.glow(cols[0]), this.glow(cols[1])];
    const L = Array.from({ length: 30 }, (_, i) => { const g = new THREE.Group(), w = [1, -1].map(s => { const m = new THREE.Mesh(wing, M[i % 2]); m.scale.x = s; g.add(m); return m; }); g.add(new THREE.Mesh(sph(.08, 6), M[i % 2])); const a = R() * 6.283; return { g, w, a, y: h * R(), v: (2.2 + R() * 2.6) * k, up: (.6 + R() * 1.7) * k, s: (.5 + R() * .5) * k, d: i * .014, q: R() * 6 }; });
    for (let i = 0; i < 10; i++) Sound.tone(2600 + R() * 1500, .05, .05, 'square', 3400 + R() * 900, i * .11); Sound.noise(1.6, 900, .28, 'bandpass', 2600); this.chips.emit(x, y + h * .5, z, cols[1], 26, { v: 2 * k, up: 1.5 * k, life: .7, size: .1 * k, g: .5, spread: .4 * k });
    this.act(2.8, x, y, z, L.map(b => b.g), (p, t) => { for (const b of L) { const u = Math.max(0, t - b.d), a = b.a + Math.sin(u * 2 + b.q) * .8, r = .2 * k + b.v * u; b.g.position.set(Math.cos(a) * r, b.y + b.up * u + Math.sin(u * 7 + b.q) * .16 * k, Math.sin(a) * r); b.g.rotation.y = -a + Math.PI / 2; b.g.scale.setScalar(b.s * Math.min(1, u * 6) * (1 - Math.max(0, p - .8) * 5) || .001); const f = Math.sin(t * 26 + b.q) * .8; b.w[0].rotation.z = f; b.w[1].rotation.z = -f; } });
  }
  /* The body topples over, and a pale copy drifts up out of it, waving goodbye. */
  ghost(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), gm = this.glow(cols[0], .5, { depthWrite: false }), Gh = this.double(body, gm); [440, 415, 392, 330].forEach((f, i) => Sound.tone(f, .7, .1, 'sine', f * .96, .3 + i * .3)); this.later(.42, () => { Sound.play('big'); this.chips.emit(x, y + .1, z, '#d8ccb6', 20, { v: 2 * k, up: 1.2 * k, life: .7, size: .07 * k, g: 2, spread: .6 * k }); });
    this.act(3.1, x, y, z, [D, Gh], (p, t) => { const f = Math.min(1, t / .42); D.rotation.x = -f * f * 1.5; D.position.y = f * .16 * k; const u = Math.max(0, t - .45); Gh.visible = u > 0; Gh.position.set(Math.sin(u * 2.2) * .35 * k, u * 1.25 * k, 0); Gh.rotation.z = Math.sin(u * 5) * .2; Gh.scale.set(1, 1 + Math.sin(u * 4) * .06, 1); gm.opacity = .55 * Math.min(1, u * 3) * (1 - Math.max(0, p - .65) / .35); });
  }
  /* Two strikes out of nowhere. The loser flashes black and crumbles to ash. */
  thunder(x, y, z, h, k, cols, S, body) {
    const D = this.double(body, new THREE.MeshStandardMaterial({ color: '#17141a', roughness: 1 })), R = Math.random, bolt = () => { const g = new THREE.Group(); let px = (R() - .5) * 2 * k, pz = (R() - .5) * k, py = 9 * k; const n = 9; for (let i = 0; i < n; i++) { const q = (i + 1) / n, nx = (R() - .5) * 1.5 * k * (1 - q), nz = (R() - .5) * k * (1 - q), ny = 9 * k * (1 - q) + h * .6 * q, a = new THREE.Vector3(px, py, pz), b = new THREE.Vector3(nx, ny, nz), l = a.distanceTo(b); for (const [r, m] of [[.045, this.glow('#ffffff')], [.12, this.glow(cols[1], .45, { depthWrite: false })]]) { const o = new THREE.Mesh(cyl(r, r, 1, 6), m); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize()); o.scale.set(k, l * 1.04, k); g.add(o); } px = nx; py = ny; pz = nz; } return g; }, B = [bolt(), bolt()];
    for (const t of [0, .3]) this.later(t, () => { Sound.noise(.14, 7000, .9, 'highpass', 1500); Sound.noise(1.3, 500, .8, 'lowpass', 50, .06); this.thud(); this.sparks.emit(x, y + h * .6, z, cols, 40, { v: 6 * k, up: 4 * k, life: .4, size: .11 * k, g: 6 }); });
    this.act(.95, x, y, z, [D, ...B], (p, t) => { B[0].visible = t < .1 || (t > .14 && t < .18); B[1].visible = (t > .3 && t < .4) || (t > .44 && t < .48); D.rotation.z = Math.sin(t * 60) * .02; }, () => { Sound.noise(.8, 900, .3, 'lowpass', 200); for (const [c, n, s] of [['#1d1a20', 60, .09], ['#5a545c', 40, .07]]) this.lump.emit(x, y, z, c, n, { life: 2, size: s * k, g: 9 * k, floor: y, spin: 3, at: (i, m) => { const a = R() * 6.283, r = R() * .3 * k; return [Math.cos(a) * r, h * (i + .5) / m, Math.sin(a) * r]; }, vel: () => [(R() - .5) * 1.4 * k, 0, (R() - .5) * 1.4 * k] }); this.chips.emit(x, y + h * .3, z, '#6d6772', 30, { v: .8 * k, up: 2 * k, life: 1.6, size: .1 * k, g: -.8, spread: .4 * k }); });
  }
  /* Drawn out long and thin, round and round, into a hole in the air that snaps shut. */
  hole(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), c = h * .55 + .9 * k, core = new THREE.Mesh(sph(1, 24), this.glow(cols[0])), disc = new THREE.Mesh(new THREE.RingGeometry(1.15, 2.1, 48), this.glow(cols[1], .75, { depthWrite: false })), rim = new THREE.Mesh(new THREE.RingGeometry(1.02, 1.16, 48), this.glow('#fff0ff')), H = new THREE.Group(); disc.rotation.x = 1.25; H.add(core, disc, rim); H.position.y = c; const R = Math.random; Sound.tone(70, 1.9, .5, 'sawtooth', 32); Sound.noise(1.8, 200, .5, 'lowpass', 1400);
    this.act(2.1, x, y, z, [D, H], (p, t) => { const g = Math.min(1, t / .4), shut = Math.max(0, t - 1.8) / .3; H.scale.setScalar(Math.max(.001, .5 * k * g * (1 - shut * shut))); disc.rotation.z = t * 6; const q = Math.min(1, Math.max(0, t - .3) / 1.35), e = q * q; D.scale.set(1 - e * .97, (1 - e) * (1 + q * 1.4) + .01, 1 - e * .97); D.rotation.y = e * 16; D.position.set(Math.sin(e * 9) * .5 * k * (1 - e), c * e, Math.cos(e * 9) * .3 * k * e * (1 - e)); D.visible = q < 1; if (p < .8) { const a = R() * 6.283, r = 2.4 * k; this.sparks.emit(x + Math.cos(a) * r, y + c + (R() - .5) * k, z + Math.sin(a) * r, cols[1], 2, { v: 0, up: 0, life: .45, size: .1 * k, g: 0, dx: -Math.cos(a) * 5 * k, dz: -Math.sin(a) * 5 * k, floor: -99 }); } }, () => { Sound.noise(.3, 3000, .6, 'lowpass', 100); Sound.tone(900, .25, .3, 'sine', 60); this.sparks.emit(x, y + c, z, ['#ffffff', cols[1]], 60, { v: 6 * k, up: 3 * k, life: .5, size: .12 * k, g: 0, floor: -99 }); });
  }
  /* A saucer swoops in, beams the loser aboard and is gone. */
  ufo(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), up = h + 1.2 * k, U = new THREE.Group(), hull = std(cols[0], .25, .85, { envMapIntensity: 1 }), beam = mesh(new THREE.CylinderGeometry(.35 * k, 1.05 * k, up, 28, 1, true), this.glow(cols[1], .32, { depthWrite: false }), 0, -up / 2, 0); beam.castShadow = false; const dish = mesh(new THREE.SphereGeometry(1.5 * k, 28, 12), hull), dome = mesh(new THREE.SphereGeometry(.62 * k, 20, 12), new THREE.MeshStandardMaterial({ color: '#bff5e0', roughness: .05, transparent: true, opacity: .7 }), 0, .28 * k, 0); dish.scale.y = .24; U.add(dish, dome, beam); for (let i = 0; i < 10; i++) { const a = i * .6283; U.add(new THREE.Mesh(sph(.09, 8), this.glow(i % 2 ? '#ffd24a' : cols[1]))); U.children[U.children.length - 1].position.set(Math.sin(a) * 1.3 * k, -.06 * k, Math.cos(a) * 1.3 * k); U.children[U.children.length - 1].scale.setScalar(k); }
    for (let i = 0; i < 14; i++) Sound.tone(i % 2 ? 520 : 660, .16, .07, 'sine', i % 2 ? 660 : 520, i * .15); this.later(2.25, () => { Sound.tone(500, .5, .2, 'sine', 3000); Sound.noise(.5, 800, .3, 'bandpass', 4000); });
    this.act(2.9, x, y, z, [D, U], (p, t) => { const a = 1 - Math.min(1, t / .5), z2 = Math.max(0, t - 2.25), e = a * a; U.position.set(-9 * k * e + z2 * z2 * 60 * k, up + 3 * k * e + z2 * z2 * 24 * k + Math.sin(t * 5) * .05 * k, -5 * k * e); U.rotation.set(0, t * 3, e * .5 - z2 * 1.2); beam.visible = t > .5 && t < 2.15; beam.material.opacity = .26 + .08 * Math.sin(t * 30); const q = Math.min(1, Math.max(0, t - .65) / 1.45), r = q * q * (3 - 2 * q); D.position.y = r * (up - .2 * k); D.rotation.y = q * 7; D.scale.setScalar(1 - r * .82); D.visible = q < 1; });
  }
  /* A king of the winner's side, big as a house, lands on the loser. */
  stomp(x, y, z, h, k, cols, S, body) {
    const D = this.double(body), f = buildFigure(6, S.foe, 1), K = f.root, s = 2.5 * k; K.scale.setScalar(s); Sound.tone(1200, .5, .14, 'sine', 180); this.later(.5, () => { Sound.play('quake'); Sound.play('ko'); this.thud(); this.chips.emit(x, y + .1, z, '#d8ccb6', 70, { v: 6 * k, up: 2.4 * k, life: .9, size: .09 * k, g: 3, spread: 1 * k }); this.sparks.emit(x, y + .2, z, cols, 30, { v: 7 * k, up: 2 * k, life: .4, size: .12 * k }); });
    this.act(3, x, y, z, [D, K], (p, t) => { const q = Math.min(1, t / .5), up = Math.max(0, t - 1.75); K.position.y = 13 * k * (1 - q * q) + up * up * 13 * k + (t > .5 && t < .8 ? Math.abs(Math.sin((t - .5) * 10)) * .16 * k * (1 - (t - .5) / .3) : 0); const w = t > .5 && t < .75 ? Math.sin((t - .5) * 25) * .07 * (1 - (t - .5) * 4) : 0; K.scale.set(s * (1 + w), s * (1 - w), s * (1 + w)); if (t > .48) D.scale.set(1.7, .045, 1.7); D.visible = p < .97; if (p > .9) D.scale.multiplyScalar(1 - (p - .9) * 9 || .01); });
  }
  /* Breaks into heavy lumps of its own stone, which tumble, bounce and lie there in a cloud of dust. */
  shatter(x, y, z, h, k, cols, S) {
    const R = Math.random, a = () => R() * 6.283; for (const [c, n, s] of [[S.body, 34, .2], [S.body, 26, .11], [S.trim, 12, .1]]) this.lump.emit(x, y, z, c, n, { life: 3, size: s * k, g: 15 * k, floor: y, spin: 5, at: (i, m) => { const t = a(), r = R() * .34 * k; return [Math.cos(t) * r, h * (i + .5) / m, Math.sin(t) * r]; }, vel: () => { const t = a(), v = (1 + R() * 3.6) * k; return [Math.cos(t) * v, R() * 4.6 * k, Math.sin(t) * v]; } });
    this.chips.emit(x, y + h * .3, z, '#d8ccb6', 60, { v: 2.8 * k, up: 2.4 * k, life: 1.1, size: .075 * k, g: 1, spread: .5 * k }); Sound.play('ko'); for (let i = 0; i < 6; i++) Sound.noise(.05, 900 + R() * 900, .22, 'lowpass', 300, .25 + i * .11 + R() * .05);
  }
  /* Two party cannons and a pop: paper strips flutter down slowly. */
  confetti(x, y, z, h, k, cols) {
    const R = Math.random, o = { life: 3.6, size: .105 * k, g: 5 * k, drag: 1.9, sway: 1 * k, spin: 9, floor: y, lie: -Math.PI / 2, even: true }, all = [...cols, '#ff7a2e', '#b478ff'];
    this.paper.emit(x, y + h * .55, z, all, 150, { ...o, vel: () => { const t = R() * 6.283, v = (1.5 + R() * 5) * k; return [Math.cos(t) * v, (3 + R() * 7.5) * k, Math.sin(t) * v]; } }); Sound.noise(.12, 2600, .8, 'lowpass', 500); Sound.tone(700, .1, .3, 'square', 160);
    [-1, 1].forEach((s, i) => this.later(.22 + i * .2, () => { this.paper.emit(x + s * 1.5 * k, y + .1, z, all, 85, { ...o, vel: () => { const v = (6.5 + R() * 6) * k; return [-s * v * (.12 + R() * .4), v, (R() - .5) * v * .5]; } }); Sound.noise(.1, 3000, .6, 'lowpass', 600); Sound.tone(840 + i * 160, .1, .25, 'square', 200); }));
  }
  /* The piece comes apart into petals from the feet up, and they spiral away on the wind. */
  petals(x, y, z, h, k, cols) {
    const R = Math.random; for (let i = 0; i < 12; i++) this.later(i * .045, () => this.petal.emit(x, y, z, [...cols, '#ff8fb8', '#ffffff'], 20, { life: 3, size: .125 * k, g: -.55 * k, drag: .5, spin: 3.5, floor: -99, even: true, swirl: [2.6, .62 * k], at: () => { const t = R() * 6.283, r = (.12 + R() * .3) * k; return [Math.cos(t) * r, h * (i + R()) / 12, Math.sin(t) * r]; }, vel: () => [0, (.25 + R() * .9) * k, 0] }));
    Sound.noise(1.4, 500, .22, 'bandpass', 2400); [659, 784, 988, 1175].forEach((f, i) => Sound.tone(f, .8, .07, 'sine', f, i * .13));
  }
  /* Bursts into gold: a fountain of coins that rain back, bounce and settle flat. */
  coins(x, y, z, h, k, cols) {
    const R = Math.random; for (let i = 0; i < 9; i++) this.later(i * .06, () => { this.coin.emit(x, y + h * .45, z, [...cols, '#ffe27a'], i ? 16 : 46, { life: 3.4, size: .115 * k, g: 14 * k, spin: 11, floor: y + .01, lie: 0, even: true, spread: .15 * k, vel: () => { const t = R() * 6.283, v = (.5 + R() * 2.6) * k; return [Math.cos(t) * v, (5 + R() * 5.5) * k, Math.sin(t) * v]; } }); });
    for (let i = 0; i < 16; i++) Sound.tone(1500 + R() * 1300, .16, .07, 'square', 1500 + R() * 1300, i < 4 ? i * .05 : .55 + R() * 1.1); Sound.play('coin');
  }
  /* The piece goes up as rockets, which climb with a whistle and burst overhead in balls of coloured sparks. */
  fireworks(x, y, z, h, k, cols) {
    const R = Math.random; this.sparks.emit(x, y + h * .4, z, '#fff2c0', 26, { v: 4 * k, up: 3 * k, life: .5, size: .14 * k }); Sound.noise(.3, 1200, .5, 'lowpass', 200);
    for (let i = 0; i < 5; i++) { const t0 = i * .24, up = .42, tx = x + [0, -1.7, 1.6, -.8, 1][i] * k, tz = z + [0, .6, -.5, -1.3, 1.1][i] * k, top = y + (h * .7 + [2, 1.3, 1.6, 2.5, 1.9][i] * k), c = cols[i % cols.length];
      this.later(t0, () => Sound.tone(700, up, .1, 'sine', 2300)); for (let j = 0; j < 14; j++) this.later(t0 + j / 14 * up, () => { const p = j / 13, e = 1 - (1 - p) ** 2; this.sparks.emit(x + (tx - x) * p, y + .3 + (top - y - .3) * e, z + (tz - z) * p, j % 2 ? '#ffd27a' : '#ffffff', 2, { v: .3 * k, up: 0, life: .35, size: .13 * k, g: 3 * k, spread: .03 }); });
      this.later(t0 + up, () => { const ball = (n, v, col, s) => this.sparks.emit(tx, top, tz, col, n, { life: 1.15, size: s * k, g: 2.6 * k, drag: 1.9, spread: 0, floor: -99, vel: q => { const u = 1 - 2 * (q + .5) / n, w = Math.sqrt(1 - u * u), a = q * 2.4; return [Math.cos(a) * w * v * k, u * v * k, Math.sin(a) * w * v * k]; } }); ball(64, 4.4, c, .13); ball(22, 2.2, '#ffffff', .1); Sound.noise(.5, 1500, .7, 'lowpass', 90); Sound.tone(120, .35, .4, 'sine', 40); for (let q = 0; q < 5; q++) Sound.noise(.03, 5000, .12, 'highpass', 5000, .2 + q * .07); }); }
  }
}

const Sound = {
  on: true, ctx: null, nb: null,
  wake() { if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; } try { this.ctx = new (window.AudioContext || window.webkitAudioContext)(); this.out = this.ctx.createGain(); this.out.gain.value = .5; this.out.connect(this.ctx.destination); const n = this.ctx.sampleRate, b = this.nb = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; Music.begin(this.ctx, b); } catch (e) { this.ctx = null; } },
  env(v, d, at = 0) { const g = this.ctx.createGain(), t = this.ctx.currentTime + at; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + d); g.connect(this.out); return g; },
  tone(f, d, v = .2, type = 'sine', to = f, at = 0) { if (!this.on || !this.ctx || document.hidden) return; const o = this.ctx.createOscillator(), t = this.ctx.currentTime + at; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + d); o.connect(this.env(v, d, at)); o.start(t); o.stop(t + d + .02); },
  noise(d, f, v = .3, type = 'bandpass', to = f, at = 0) { if (!this.on || !this.ctx || document.hidden) return; const s = this.ctx.createBufferSource(), q = this.ctx.createBiquadFilter(), t = this.ctx.currentTime + at; s.buffer = this.nb; s.loop = true; q.type = type; q.frequency.setValueAtTime(f, t); q.frequency.exponentialRampToValueAtTime(to, t + d); s.connect(q); q.connect(this.env(v, d, at)); s.start(t, Math.random()); s.stop(t + d + .02); },
  gun(t) {
    if (!this.on || !this.ctx || document.hidden) return; const S = this;
    [0, () => { S.noise(.09, 1900, .4, 'lowpass', 500); S.tone(420, .07, .18, 'square', 120); }, () => { S.noise(.06, 2600, .3, 'lowpass', 700); S.tone(320, .05, .12, 'square', 130); }, () => { S.noise(.28, 3400, .55, 'lowpass', 220); S.tone(700, .16, .25, 'sawtooth', 70); }, () => { S.noise(.34, 1500, .95, 'lowpass', 120); S.tone(150, .25, .5, 'sine', 40); }, () => { S.tone(1300, .08, .09, 'sawtooth', 340); S.noise(.05, 3000, .14); }, () => { S.noise(.2, 2400, .6, 'lowpass', 160); S.tone(230, .18, .36, 'square', 44); S.tone(90, .2, .35, 'sine', 34); }, () => { S.noise(.09, 2600, .3, 'bandpass', 900); S.tone(170, .16, .3, 'triangle', 60); S.tone(1500, .05, .08, 'square', 700); }, () => { S.noise(.16, 2200, .6, 'lowpass', 260); S.tone(300, .12, .3, 'square', 60); }, () => { S.noise(.1, 3200, .4, 'lowpass', 420); S.tone(560, .08, .16, 'sawtooth', 110); }, () => { S.noise(.5, 900, 1, 'lowpass', 70); S.tone(110, .45, .7, 'sine', 28); }, () => { S.tone(1180, .3, .09, 'sine', 1760); S.tone(1770, .24, .06, 'triangle', 2300); }, () => S.noise(.12, 620, .3, 'lowpass', 1300)][t]();
  },
  play(k) {
    if (!this.on || !this.ctx || document.hidden) return;
    const S = this;
    ({
      pick: () => S.tone(520, .09, .1, 'triangle', 700), place: () => { S.noise(.07, 700, .5, 'lowpass'); S.tone(170, .1, .3, 'sine', 90); }, bad: () => S.tone(190, .12, .1, 'square', 140),
      check: () => { S.tone(392, .5, .16, 'triangle'); S.tone(466, .5, .14, 'triangle', 466, .09); }, swing: () => S.noise(.17, 900, .22, 'bandpass', 2600), heavy: () => S.noise(.3, 380, .4, 'bandpass', 1500),
      hit: () => { S.noise(.12, 1400, .5, 'lowpass', 300); S.tone(190, .15, .35, 'sine', 60); S.tone(1900, .1, .05, 'square', 1300); }, big: () => { S.noise(.3, 900, .8, 'lowpass', 120); S.tone(130, .35, .6, 'sine', 36); },
      block: () => { S.tone(1250, .22, .12, 'square', 1150); S.tone(1890, .3, .1, 'triangle', 1800); S.noise(.06, 3500, .3, 'highpass'); }, break: () => { S.noise(.4, 2200, .5, 'bandpass', 500); S.tone(300, .4, .2, 'sawtooth', 70); },
      wood: () => S.noise(.05, 900, .25, 'lowpass', 300), dodge: () => S.noise(.2, 1800, .18, 'bandpass', 500), shot: () => { S.tone(880, .2, .1, 'triangle', 1500); S.tone(1320, .16, .06, 'sine', 2100); }, special: () => { S.tone(220, .5, .16, 'sawtooth', 880); S.tone(330, .5, .12, 'triangle', 1320); }, heal: () => [523, 659, 784].forEach((f, i) => S.tone(f, .35, .1, 'sine', f, i * .07)),
      quake: () => { S.noise(.9, 260, 1, 'lowpass', 50); S.tone(70, .8, .8, 'sine', 26); }, mark: () => S.tone(660, .12, .07, 'square', 990), pillar: () => { S.tone(990, .4, .14, 'triangle', 240); S.noise(.3, 1500, .35, 'lowpass', 200); }, horn: () => [[147, 0], [220, .16], [294, .32]].forEach(([f, a]) => S.tone(f, .75, .14, 'sawtooth', f, a)),
      ko: () => { S.noise(.9, 2400, .7, 'lowpass', 90); S.tone(210, .9, .5, 'sine', 32); }, win: () => [392, 494, 587, 784].forEach((f, i) => S.tone(f, .6, .13, 'triangle', f, i * .12)), lose: () => [330, 294, 247, 196].forEach((f, i) => S.tone(f, .6, .13, 'triangle', f, i * .16)), coin: () => [988, 1319].forEach((f, i) => S.tone(f, .28, .1, 'square', f, i * .08)), season: () => [784, 988, 1175].forEach((f, i) => S.tone(f, .8, .05, 'sine', f, i * .1))
    })[k]?.();
  }
};
