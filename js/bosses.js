/* Boss kings. Every tenth campaign level is held by one, and each has moves of his own on top of the usual fight: he announces one, winds up, and lets go.
   Below half his health they come faster. The last king of a season also gets up again once. Rules first, pictures at the end. */
const BOSSMOVES = {
  pack: { n: 'Calls his pawns', t: 'Small pawns run in to help him. Shoot them first.', wind: .9, icon: 'friends' },
  storm: { n: 'Calls the storm', t: 'Pillars of light strike where you stand. Keep moving.', wind: .8, icon: 'sky' },
  charge: { n: 'Charges', t: 'He lowers his head and runs at you. Step aside, and he stuns himself on the wall.', wind: 1, icon: 'boot' },
  dark: { n: 'Puts out the lights', t: 'The hall goes dark for a while. Look for his eyes.', wind: .7, icon: 'cloak' },
  frost: { n: 'Freezes the floor', t: 'Everything turns to ice and you slide. Turn early.', wind: .8, icon: 'chill' },
  blink: { n: 'Steps through shadows', t: 'He vanishes and comes out behind you.', wind: .6, icon: 'blink' },
  fire: { n: 'Breathes fire', t: 'Flames spring up around you. Get out before they close.', wind: .9, icon: 'burn' },
  stone: { n: 'Turns to stone', t: 'A shell of stone soaks up your shots. Break it or wait.', wind: .7, icon: 'shield' },
  quake: { n: 'Shakes the hall', t: 'A wave runs along the floor. Dash through it or get to high ground.', wind: 1.1, icon: 'quake' }
};
const BOSSRING = Object.keys(BOSSMOVES), BOSSLAST = [['pack', 'storm', 'charge'], ['storm', 'quake', 'fire'], ['dark', 'fire', 'blink'], ['frost', 'stone', 'quake'], ['fire', 'quake', 'dark', 'pack', 'charge']];
/* The boss of a level: w is the season, d counts the bosses of that season from 0 to 9. */
const bossKit = (w, d) => ({ w, d, moves: d === 9 ? BOSSLAST[w] : w ? [BOSSRING[d], BOSSRING[(d + w * 2 + 1) % 9]] : [BOSSRING[d]], second: d === 9 }), bossOf = st => bossKit(st.w, (st.k - 9) / 10);

Object.assign(Duel.prototype, {
  setBoss(b) { this.boss = b ? { ...b, t: 2.6, at: 0, wind: 0, next: '', rush: null, risen: false } : null; this.rings = []; this.darkT = this.iceT = 0; },
  bossing(dt) {
    const B = this.boss; if (this.darkT > 0 && (this.darkT -= dt) <= 0) this.ev.push({ k: 'dark', on: 0 }); if (this.iceT > 0) this.iceT -= dt; if (!B || this.over) return; const f = this.f[B.i], o = this.f[1 - B.i];
    this.rings = this.rings.filter(q => { q.r += q.v * dt; const d = Math.hypot(o.x - q.x, o.z - q.z); if (!q.hit && Math.abs(d - q.r) < .9) { q.hit = true; if (o.y < q.y + .7 && !o.air && !o.inv && o.mode !== 'dead') { this.harm(o, q.dmg, B.i, { x: o.x, y: o.y + 1, z: o.z }); this.chill(o, .5, 1.6); } } return q.r < 44; });
    if (B.rush) this.rush(f, o, B, dt);
    if (B.next) { if ((B.wind -= dt) > 0) return; const m = B.next; B.next = ''; B.t = ((f.hp < f.max * .5 || B.risen ? 3.4 : 5.6) + Math.random() * 1.2) * (B.calm || 1); if (f.mode === 'idle') this.move(m, f, o, B); return; }
    if ((B.t -= dt) <= 0 && f.mode === 'idle' && !f.climb) { B.next = B.moves[B.at++ % B.moves.length]; B.wind = BOSSMOVES[B.next].wind; this.ev.push({ k: 'warn', i: B.i, of: B.next, x: f.x, y: f.y, z: f.z }); }
  },
  move(m, f, o, B) {
    const dm = f.s.dm, say = (of, more) => this.ev.push({ k: 'power', i: f.i, of, n: BOSSMOVES[m].n, x: f.x, y: f.y, z: f.z, ...more });
    if (m === 'pack') { const n = this.guards.filter(g => g.o === f.i && g.kind === 1).length; for (const s of [1, -1]) if (n + (s < 0 ? 1 : 0) < 3) { const c = Math.cos(f.a), q = Math.sin(f.a); let x = f.x + c * 2.2 * s, z = f.z - q * 2.2 * s; if (this.blocked(x, z, .7, f.y)) { x = f.x; z = f.z; } this.guards.push(this.helper(f, 1, x, z, { time: 16, hp: 26 * dm, dmg: 6 * dm })); } say('guard'); }
    else if (m === 'storm') { f.rain = { n: B.pillars || 7 + B.w, next: 0, gap: .36, r: 3, dmg: 13, light: 1 }; say('sky'); }
    else if (m === 'charge') { const l = Math.hypot(o.x - f.x, o.z - f.z) || 1; f.dx = (o.x - f.x) / l; f.dz = (o.z - f.z) / l; f.mode = 'dash'; f.mt = -1.05; f.leap = null; B.rush = { x: f.x, z: f.z, t: 0, hit: false }; this.ev.push({ k: 'dash', i: f.i, x: f.x, y: f.y, z: f.z }); }
    else if (m === 'dark') { this.darkT = 7; this.ev.push({ k: 'dark', on: 1 }); }
    else if (m === 'frost') { this.iceT = 8; if (Math.hypot(o.x - f.x, o.z - f.z) < 15) this.chill(o, .35, 1.5); this.ev.push({ k: 'frost', x: f.x, y: f.y, z: f.z }); }
    else if (m === 'blink') { let at = null; for (const r of [8, 10, 6.5]) for (const a of [0, .5, -.5, 1, -1, 1.7, -1.7]) { if (at) continue; const w = o.a + Math.PI + a, x = o.x + Math.sin(w) * r, z = o.z + Math.cos(w) * r, y = this.top(x, z); if (!this.blocked(x, z, f.s.rad + .2, y) && y < 3.2) at = [x, y, z]; } if (!at) return; say('blink', { tx: at[0], ty: at[1], tz: at[2] }); [f.x, f.y, f.z] = at; f.vx = f.vz = f.vy = 0; f.inv = .2; f.boost = 1.5; f.boostBy = .2; }
    else if (m === 'fire') { const x = o.x + o.vx * .3, z = o.z + o.vz * .3; for (let i = 0; i < 5; i++) { const a = i * 1.2566 + Math.random() * .4; if (!this.blocked(x + Math.sin(a) * 3.7, z + Math.cos(a) * 3.7, .3, o.y)) this.ignite(x + Math.sin(a) * 3.7, z + Math.cos(a) * 3.7, this.top(x, z), 2.5); } say('rage'); }
    else if (m === 'stone') { f.shield = Math.max(f.shield, f.max * .12); f.shieldT = 7; say('shield'); }
    else if (m === 'quake') { this.rings.push({ id: ++this.id, x: f.x, z: f.z, y: f.y, r: 1, v: 15, dmg: 22 * dm }); say('quake'); const n = LAMPS.findIndex(([x, z, r], i) => this.lamps[i] > 0 && Math.hypot(o.x - x, o.z - z) < r + 2); if (n >= 0) this.dropLamp(n, f.i); }
  },
  /* The charge: straight on until he hits you or something solid. */
  rush(f, o, B, dt) {
    const R = B.rush, d = Math.hypot(o.x - f.x, o.z - f.z), went = Math.hypot(f.x - R.x, f.z - R.z); R.t += dt; R.x = f.x; R.z = f.z; if (f.mode !== 'dash') { B.rush = null; return; } f.inv = 0;
    if (!R.hit && d < f.s.rad + o.s.rad + .7 && Math.abs(o.y - f.y) < 1.6 && !o.inv) { R.hit = true; o.vx += f.dx * 17; o.vz += f.dz * 17; this.harm(o, 27 * f.s.dm, f.i, { x: o.x, y: o.y + 1.2, z: o.z, dx: f.dx, dz: f.dz }); f.mt = Math.max(f.mt, -.1); return; }
    if (R.t > .12 && went < 22 * dt * .35) { const c = this.cover.find(c => c.h > f.y + STEP && gapTo(c, f.x + f.dx * .8, f.z + f.dz * .8) < f.s.rad + .35); if (c?.hp) this.smash(c); f.mode = 'idle'; f.mt = 0; f.slow = .92; f.slowT = B.stun || 1.9; f.cool = Math.max(f.cool, 1.5); B.rush = null; this.ev.push({ k: 'thud', x: f.x, y: f.y, z: f.z }); }
  },
  /* The last king of a season gets up once. True if he did. */
  rise(f) { const B = this.boss; if (!B || !B.second || B.risen || f.i !== B.i) return false; B.risen = true; B.next = ''; B.rush = null; f.mode = 'idle'; f.hp = f.max * (B.up || .42); f.inv = 1.8; f.burn = 0; B.t = 2.2; this.fires = []; this.ev.push({ k: 'rise', i: f.i, x: f.x, y: f.y, z: f.z }); return true; }
});

Object.assign(Arena.prototype, {
  bossFx(dt, have) {
    const D = this.D; Juice.tell(this); if (this.winding && (!D.boss || !D.boss.next)) { this.winding = false; $('#warn').classList.add('now'); clearTimeout(this.warnT); this.warnT = setTimeout(() => $('#warn').hidden = true, 1200); if (D.boss && !D.over) { this.shake = Math.max(this.shake, .35); Juice.snd('thunk', .5, .8); } } for (const q of D.rings || []) { const o = have(q.id, () => { const g = new THREE.Group(), a = new THREE.Mesh(this.ringG, this.glow('#ffb45a', .85, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })), b = new THREE.Mesh(geo('wave', () => new THREE.CylinderGeometry(1, 1, 1, 48, 1, true)), this.glow('#ffe0a8', .3, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending })); a.rotation.x = -Math.PI / 2; b.position.y = .45; g.add(a, b); g.position.set(ARENA.x + q.x, q.y + .07, q.z); return g; }); o.children[0].scale.setScalar(q.r); o.children[1].scale.set(q.r, .9, q.r); const k = Math.max(0, 1 - q.r / 44); o.children[0].material.opacity = .9 * k; o.children[1].material.opacity = .34 * k; for (let i = 0; i < 3; i++) { const a = Math.random() * 6.283; this.chips.emit(ARENA.x + q.x + Math.cos(a) * q.r, q.y + .1, q.z + Math.sin(a) * q.r, '#b9ac94', 1, { v: .6, up: 3, life: .5, size: .13 }); } }
    if (D.boss && !D.over) { const f = D.f[D.boss.i]; if (D.boss.next && Math.random() < dt * 60) this.sparks.emit(ARENA.x + f.x, f.y + f.s.tall * .5, f.z, '#ff4a3a', 3, { v: 1.4, up: 3.4, life: .6, size: .16, g: -1, spread: .7 }); if (D.boss.risen && Math.random() < dt * 40) this.sparks.emit(ARENA.x + f.x, f.y + f.s.tall * .9, f.z, Math.random() < .5 ? '#ffd24a' : '#ff5a24', 2, { v: .7, up: 2.6, life: .7, size: .16, g: -2, spread: .4 }); }
    if (D.iceT > 0 && Math.random() < dt * 50) { const f = D.f[this.human >= 0 ? this.human : 0]; this.sparks.emit(ARENA.x + f.x + (Math.random() - .5) * 16, .1, f.z + (Math.random() - .5) * 16, '#c9f1ff', 1, { v: .2, up: .8, life: 1, size: .12, g: 0 }); }
  },
  bossEvent(e, x, y, z) {
    if (e.k === 'warn') { const m = BOSSMOVES[e.of], el = $('#warn'); el.innerHTML = `${art(m.icon)}<span><b>${m.n}</b>${m.t}</span><u></u>`; el.hidden = false; el.style.setProperty('--t', m.wind + 's'); this.winding = true; el.classList.remove('go', 'now'); void el.offsetWidth; el.classList.add('go'); clearTimeout(this.warnT); this.warnT = setTimeout(() => el.hidden = true, 3600); Sound.play('horn'); this.cast[e.i] = CASTT; (this.castBy = this.castBy || [])[e.i] = '#ff4a3a'; }
    else if (e.k === 'dark') { this.world.mood(e.on ? 'dark' : this.D.mod); Sound.play(e.on ? 'ko' : 'season'); }
    else if (e.k === 'frost') { this.blast(x, y + .5, z, 16, '#9fe8ff', true); this.sparks.emit(x, y + .4, z, '#c9f1ff', 60, { v: 13, up: 2, life: .9, size: .16, g: 2 }); Sound.play('break'); }
    else if (e.k === 'thud') { this.shake = Math.max(this.shake, .7); this.chips.emit(x, y + 1, z, '#cfc6b4', 34, { v: 4, up: 4, life: .9, size: .15 }); Sound.play('quake'); }
    else if (e.k === 'rise') { this.callout('He rises again'); CASTS.second(this, this.D.f[e.i], this.D.f[1 - e.i], e, '#ffd24a', x, y, z); this.blast(x, y + 1.4, z, 9, '#ff5a24', true); this.sparks.emit(x, y + 1, z, '#ffb03a', 70, { v: 7, up: 7, life: 1, size: .2 }); this.shake = 1; Sound.play('ko'); Sound.play('horn'); }
    else return false; return true;
  }
});
