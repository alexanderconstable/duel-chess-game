/* How a fight feels: short stops on heavy hits, the finishing blow, camera springs, damage numbers, arrows to whoever hit you, heartbeat, footsteps,
   the style meter and the summary at the end. It only watches the fight and draws; damage, health and who wins are settled in duel.js.
   Everything on screen is made once and used again, so a fight creates nothing new while it runs. */
const KOHOLD = .42, LONGSHOT = 24; // seconds the last blow is seen through your own eyes; metres that count as a long shot
const STYLES = [[0, '', ''], [35, 'Good', '+'], [85, 'Great', '!'], [150, 'Brilliant', '!!'], [230, 'Royal', '\u265B\uFE0E']];
const FINISH = { // what bursts out of each piece when it falls: pool, how many, colours ('skin' is the piece's own), and how it flies
  1: [['lump', 16, 'skin', { life: 1.6, size: .16, g: 15, v: 5, up: 7 }]],
  2: [['petal', 46, ['#3a2418', '#7a4b2a', '#c99a63'], { life: 1.7, size: .17, g: 3, v: 6, up: 5, drag: 1.4, sway: 1 }], ['lump', 10, 'skin', { life: 1.6, size: .2, g: 15, v: 5, up: 6 }]],
  3: [['paper', 40, ['#fff6d8', '#ffe9a0', '#ffffff'], { life: 2, size: .13, g: 1.5, v: 3.5, up: 7, drag: 1.5, sway: 1 }], ['lump', 8, 'skin', { life: 1.6, size: .17, g: 15, v: 4, up: 6 }]],
  4: [['lump', 40, ['#cfc6b4', '#a79c8c', '#8b8274'], { life: 2.2, size: .32, g: 18, v: 7, up: 7 }]],
  5: [['petal', 80, ['#ff4d7a', '#c0283f', '#ffc0d4'], { life: 2.2, size: .16, g: 2, v: 6, up: 6, drag: 1.3, sway: 1.2 }], ['coin', 12, ['#ffd24a'], { life: 1.8, size: .1, g: 14, v: 5, up: 8 }]],
  6: [['coin', 60, ['#ffd24a', '#ffe89a', '#e09a1c'], { life: 2.2, size: .13, g: 13, v: 6, up: 10 }], ['lump', 10, 'skin', { life: 1.6, size: .2, g: 15, v: 5, up: 7 }]]
};
const Juice = {
  j: null, eyes: null, nums: null, buf: {}, V: new THREE.Vector3(), O: {},

  /* ---------- sounds, worked out once and then only played ---------- */
  MAKE: (() => {
    const s = (f, t) => Math.sin(6.2832 * f * t), e = (t, k) => Math.exp(-t * k), fall = (t, a, b, k) => Math.sin(6.2832 * (b * t + (a - b) / k * (1 - Math.exp(-k * t)))); // fall: a tone that slides from a down to b
    return { // length, and the wave at time t; n(c) is noise, duller for a smaller c
      tick: [.08, (t, n) => s(1750, t) * e(t, 75) * .6 + s(620, t) * e(t, 60) * .5 + n(.6) * e(t, 230) * .7],
      dink: [.5, (t, n) => s(2349, t) * e(t, 11) * .5 + s(3729, t) * e(t, 17) * .34 + s(5587, t) * e(t, 28) * .2 + n(.8) * e(t, 280) * .5],
      thunk: [.26, (t, n) => fall(t, 190, 52, 24) * e(t, 15) + n(.18) * e(t, 34) * 1.3],
      hurt: [.32, (t, n) => fall(t, 130, 44, 18) * e(t, 11) + n(.07) * e(t, 20) * 3],
      step: [.12, (t, n) => fall(t, 230, 95, 45) * e(t, 42) * .8 + n(.12) * e(t, 60) * 1.8],
      land: [.34, (t, n) => fall(t, 140, 42, 22) * e(t, 13) + n(.09) * e(t, 17) * 2.2],
      beat: [.42, (t, n) => fall(t, 74, 40, 20) * e(t, 17) + (t > .17 ? fall(t - .17, 62, 36, 20) * e(t - .17, 17) * .72 : 0)],
      shell: [.4, (t, n) => [[0, 1], [.13, .55], [.21, .3], [.26, .16]].reduce((q, [a, v]) => t < a ? q : q + (s(4310, t - a) + s(6870, t - a) * .6) * e(t - a, 38) * v, 0)],
      rush: [.34, (t, n) => n(.05 + .3 * Math.sin(Math.min(1, t / .3) * 3.14)) * Math.sin(Math.min(1, t / .34) * 3.14) ** 1.5],
      whizz: [.2, (t, n) => (fall(t, 1500, 420, 13) * .4 + n(.5) * .5) * Math.sin(Math.min(1, t / .2) * 3.14) ** 2],
      kill: [1.1, (t, n) => fall(t, 160, 31, 9) * e(t, 4) * 1.1 + n(.06) * e(t, 6) * 2.6 + (s(1175, t) + s(1760, t) * .7) * e(t, 5) * .18 + n(.7) * e(t, 90) * .6],
      chime: [.5, (t, n) => (s(880, t) + s(1320, t) * .5 + s(2640, t) * .16) * e(t, 8)],
      tock: [.14, (t, n) => (s(520, t) + s(1040, t) * .4) * e(t, 34) + n(.3) * e(t, 120) * .5]
    };
  })(),
  make(k) { const c = Sound.ctx, [d, f] = this.MAKE[k], n = d * c.sampleRate | 0, b = this.buf[k] = c.createBuffer(1, n, c.sampleRate), x = b.getChannelData(0); let y = 0, top = .001; const hiss = q => y += (Math.random() * 2 - 1 - y) * q; for (let i = 0; i < n; i++) { x[i] = f(i / c.sampleRate, hiss) * Math.min(1, i / 40) * Math.min(1, (n - i) / 300); top = Math.max(top, Math.abs(x[i])); } for (let i = 0; i < n; i++) x[i] /= top; return b; },
  /* One more sound each frame while the introduction plays, so none has to be made in the middle of a fight. */
  warm() { if (Sound.ctx) for (const k in this.MAKE) if (!this.buf[k]) { this.make(k); return; } },
  snd(k, v, rate = 1, pan = 0, at = 0) {
    const c = Sound.ctx; if (!Sound.on || !c || document.hidden) return; const s = c.createBufferSource(), g = c.createGain(); s.buffer = this.buf[k] || this.make(k); s.playbackRate.value = rate; g.gain.value = v; s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-.8, Math.min(.8, pan)); g.connect(p); p.connect(Sound.out); } else g.connect(Sound.out); s.start(c.currentTime + at);
  },
  /* Left or right of the player, for a sound at x, z. */
  side(a, x, z) { const f = a.D.f[a.view]; return Math.sin(-wrap(Math.atan2(x - f.x, z - f.z) - a.aim[a.view].a)) * .8; },

  /* ---------- made once ---------- */
  wire(a) {
    const box = $('#pops'), el = (p, c, t = 'div') => { const e = document.createElement(t); e.className = c; p.append(e); return e; }, W = (e, k, ms) => { const q = e.animate(k, { duration: ms, easing: 'ease-out' }); q.cancel(); return q; };
    /* damage numbers */
    this.nums = Array.from({ length: 10 }, () => { const o = el(box, 'num'), b = el(o, '', 'b'); return { o, b, l: 0, X: 0, Y: 0, an: W(b, CALM ? [{ opacity: 1 }, { opacity: 1, offset: .7 }, { opacity: 0 }] : [{ transform: 'scale(1.5)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .16 }, { transform: 'translateY(-8px)', opacity: 1, offset: .66 }, { transform: 'translateY(-30px) scale(.92)', opacity: 0 }], 950) }; }); this.next = 0;
    /* what lies over each player's view */
    this.eyes = $$('.eye').map(e => { const q = { el: e, i: -1, hitm: e.querySelector('.hitm'), seek: e.querySelector('.seek'), ouch: e.querySelector('.ouch'), low: el(e, 'low'), rush: el(e, 'rush'), was: {} }; q.pop = W(q.hitm, CALM ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'scale(1.45)', opacity: 1 }, { transform: 'scale(1)', opacity: 1, offset: .3 }, { transform: 'scale(1)', opacity: 1, offset: .55 }, { transform: 'scale(.9)', opacity: 0 }], 330); q.arcs = [0, 1, 2].map(() => { const o = el(e, 'arc'); return { o, l: 0, a: 0, r: '', an: W(o, [{ opacity: 1 }, { opacity: .85, offset: .5 }, { opacity: 0 }], 1100) }; }); return q; });
    /* the style meter and the summary */
    const D = $('#duel'), s = el(D, ''); s.id = 'style'; s.hidden = true; s.innerHTML = '<div><i></i><b></b><span><u></u></span></div>'; this.meter = { s, i: s.querySelector('i'), b: s.querySelector('b'), u: s.querySelector('u'), up: W(s.firstChild, CALM ? [{ opacity: .6 }, { opacity: 1 }] : [{ transform: 'scale(1.3)' }, { transform: 'none' }], 260), lines: [0, 1, 2].map(() => { const o = el(s, '', 'p'); return { o, an: W(o, CALM ? [{ opacity: 1 }, { opacity: 1, offset: .8 }, { opacity: 0 }] : [{ opacity: 0, transform: 'translateX(-26px)' }, { opacity: 1, transform: 'none', offset: .04 }, { opacity: 1, transform: 'none', offset: .82 }, { opacity: 0, transform: 'none' }], 2600) }; }) };
    this.card = el(D, ''); this.card.id = 'sumup'; this.card.hidden = true;
    /* rings that flash where a heavy shot lands, and the marks on the floor under a boss who is winding up */
    const M = (c, o, more) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, fog: false, side: THREE.DoubleSide, ...more }); this.pings = Array.from({ length: 5 }, () => { const m = new THREE.Mesh(a.ringG, M('#fff2c0', 1, { blending: THREE.AdditiveBlending })); m.visible = false; a.scene.add(m); return { m, l: 0, r: 1, d: .2 }; }); this.nextPing = 0;
    this.tellRing = new THREE.Mesh(a.ringG, M('#ff4a3a', .9)); this.tellDisc = new THREE.Mesh(a.discG, M('#ff4a3a', .2)); this.lane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).translate(0, 0, .5), M('#ff4a3a', .3)); this.tellRing.rotation.x = this.tellDisc.rotation.x = -Math.PI / 2; for (const m of [this.tellRing, this.tellDisc, this.lane]) { m.visible = false; a.scene.add(m); }
    /* while time stands still for a blow, the sparks in the air stand still too */
    a.flow = 1; for (const b of [a.chips, a.sparks, a.brass, a.kos, a.ammo]) { const f = b.tick; b.tick = function (dt) { f.call(this, dt * a.flow); }; }
  },
  /* A new fight. */
  begin(a) {
    this.j = { stop: 0, soft: 0, rest: 0, roll: [0, 0], rollV: [0, 0], fov: [0, 0], dip: [0, 0], dipV: [0, 0], rush: [0, 0], gold: 0, vy: [0, 0], walk: [0, 0], foot: [0, 0], beat: 0, pulse: 0, whizz: 0, whizzId: -1, tinkle: 0, foe: a.D.f[1 - Math.max(0, a.human)].hp, last: null, dealt: 0, shots: 0, landed: 0, landT: -1, heads: 0, run: 0, runT: 0, style: 0, peak: 0, rank: 0, idle: 0, feat: '', count: 0, featT: 0, at: {}, best: null, wind: 0, say: '', shown: false };
    const own = this.solo = a.mode === 'one' && a.human >= 0; for (const E of this.eyes) { E.i = E.el.hidden ? -1 : +E.el.dataset.i; E.was = {}; E.low.style.opacity = E.rush.style.opacity = E.ouch.style.opacity = 0; }
    this.meter.s.hidden = true; for (const l of this.meter.lines) { l.an.cancel(); l.o.textContent = ''; } this.meter.i.textContent = this.meter.b.textContent = ''; this.meter.s.dataset.r = 0; this.card.hidden = true; $('#duel').classList.remove('ended'); $('#duel').classList.toggle('solo', own); this.clear(a);
  },
  clear(a) { a.flow = 1; if (!this.nums) return; for (const n of this.nums) { n.l = 0; n.an.cancel(); } for (const p of this.pings) { p.l = 0; p.m.visible = false; } this.tellRing.visible = this.tellDisc.visible = this.lane.visible = false; for (const E of this.eyes) { E.pop.cancel(); for (const q of E.arcs) { q.l = 0; q.an.cancel(); } } },
  end(a) { this.clear(a); this.meter.s.hidden = this.card.hidden = true; $('#duel').classList.remove('ended', 'solo'); Music.dull(false); },

  /* ---------- time ---------- */
  /* Stand still for a moment. Never online, where both pages must keep the same clock, and not for players who asked for less motion. */
  halt(a, t) { const j = this.j; if (CALM || a.net || a.human < 0 || a.fast !== 1 || j.rest > 0) return; j.stop = Math.max(j.stop, t); j.rest = .5; },
  /* How fast the fight runs just now. */
  rate(a, raw) { const j = this.j; j.rest -= raw; let r = 1; if (j.stop > 0) { j.stop -= raw; r = .05; } else if (j.soft > 0) { j.soft -= raw; r = .4; } a.flow = a.D.over && a.done < KOHOLD && !CALM ? this.ko(a) : r; return r; },
  /* The end of a fight: the blow stands still, then runs slowly until the loser breaks. */
  ko(a) { const d = a.done; if (CALM || a.mode !== 'one' || a.human < 0) return d < .8 ? .3 : 1; return d < .1 ? .03 : d < KOHOLD ? .15 : a.broke ? 1 : .5; },

  /* ---------- every frame ---------- */
  tick(a, dt, raw) {
    const D = a.D, j = this.j, h = a.human; if (!a.live) this.warm();
    for (let i = 0; i < 2; i++) { const f = D.f[i], own = a.through(i), sp = Math.hypot(f.vx, f.vz);
      /* camera springs: roll, dip and field of view all swing back within a fraction of a second */
      if (own) { const k = Math.min(raw, .033); j.rollV[i] += (-j.roll[i] * 190 - j.rollV[i] * 17) * k; j.roll[i] += j.rollV[i] * k; j.dipV[i] += (-j.dip[i] * 210 - j.dipV[i] * 19) * k; j.dip[i] += j.dipV[i] * k; j.fov[i] *= Math.exp(-13 * raw); }
      j.rush[i] += ((f.mode === 'dash' ? 1 : 0) - j.rush[i]) * (1 - Math.exp(-(f.mode === 'dash' ? 26 : 9) * raw));
      /* footsteps, timed to the bob of the view for yourself and to the ground covered for the other */
      if (f.mode === 'dead' || !a.live) continue; if (f.air || f.mode !== 'idle' || sp < 1.6 && !f.climb) j.walk[i] = .8; else { j.walk[i] += (f.climb ? 4 : sp) * dt / 2.5; const m = a.mine[i], n = own && m && !f.climb ? Math.floor((m.ph || 0) / Math.PI + .5) : Math.floor(j.walk[i]); if (n !== j.foot[i]) { j.foot[i] = n; this.step(a, i, f, own); } }
      /* landing after a jump or a fall */
      if (f.air) j.vy[i] = f.vy; else if (j.vy[i] < -3.5) { const v = Math.min(1, -j.vy[i] / 16); j.vy[i] = 0; if (own) { j.dipV[i] -= 1.2 + v * 4; this.snd('land', .16 + v * .4); } else this.snd('land', this.far(a, f) * (.2 + v * .4), 1.1, this.side(a, f.x, f.z)); a.chips.emit(ARENA.x + f.x, f.y + .06, f.z, '#d8ccb6', 5 + v * 12 | 0, this.puff(v, f.y)); } else j.vy[i] = 0; }
    this.wane(a, raw); if (h < 0 || a.mode !== 'one') return; const f = D.f[h], o = D.f[1 - h]; j.runT -= raw; j.featT -= raw; j.tinkle -= raw; j.whizz -= raw; j.gold = Math.max(0, j.gold - raw * 3.4);
    if (o.hp < j.foe) j.dealt += j.foe - o.hp; j.foe = o.hp;
    if (D.over) { this.over(a); return; } if (!a.live) return;
    /* near death: a heartbeat that quickens, with the music behind a door */
    const s = f.hp / f.max; if (s < .3) { j.beat -= raw; if (j.beat <= 0) { j.beat = .52 + s * 1.7; j.pulse = 1; this.snd('beat', .75 - s); } } else j.beat = 0; j.pulse *= Math.exp(-4.5 * raw); Music.dull(s < .25);
    /* bullets that only just miss can be heard going by */
    if (j.whizz <= 0) for (const b of D.shots) if (b.o !== h && b.id !== j.whizzId) { const x = b.x - f.x, z = b.z - f.z, along = x * b.sx + z * b.sz; if (along > 0 && along < 5 && b.t > .04) { const by = Math.abs(x * b.sz - z * b.sx), y = Math.abs(b.y - f.y - f.s.tall * .7); if (by < 1.9 && y < 1.8) { j.whizz = .1; j.whizzId = b.id; this.snd('whizz', .3 - by * .08, .85 + Math.random() * .4, this.side(a, b.x - b.sx * along, b.z - b.sz * along)); break; } } }
    /* the style meter runs down when nothing happens */
    j.idle -= raw; if (j.idle < 0 && j.style > 0) j.style = Math.max(0, j.style - raw * 9); this.level(a);
  },
  far(a, f) { const o = a.D.f[a.view]; return 1 / (1 + Math.hypot(f.x - o.x, f.z - o.z) / 8); },
  puff(v, y) { const o = this.O; o.v = 1.5 + v * 2; o.up = .8 + v; o.life = .5; o.size = .08; o.g = 3; o.floor = y; return o; },
  step(a, i, f, own) { const odd = this.j.foot[i] & 1, r = (f.t > 3 ? .84 : 1.05) + odd * .07 + Math.random() * .06; if (f.cloak > 0 && !own) return; if (own) this.snd(f.climb ? 'tock' : 'step', f.climb ? .1 : f.scope ? .07 : .15, f.climb ? .5 + odd * .08 : r, odd ? .12 : -.12); else if (a.human >= 0) this.snd('step', .3 * this.far(a, f), r * .92, this.side(a, f.x, f.z)); },

  /* ---------- over the view: called for each eye by the arena ---------- */
  lay(a, E, f, i, danger) {
    const j = this.j, w = E.was, s = f.hp / f.max, put1 = (el, k, v) => { v = Math.round(v * 50) / 50; if (w[k] !== v) { w[k] = v; el.style.opacity = v; } };
    put1(E.low, 'low', Math.min(1, Math.max(0, .42 - s) * 2.1) * (CALM ? .7 : .5 + .5 * j.pulse)); put1(E.ouch, 'ouch', a.ouch[i] * (CALM ? .5 : 1)); put1(E.rush, 'rush', CALM ? 0 : Math.max(j.rush[i] * .7, j.gold)); const g = j.gold > .05; if (w.gold !== g) { w.gold = g; E.rush.classList.toggle('gold', g); } if (w.dg !== danger) { w.dg = danger; E.el.classList.toggle('danger', danger); }
    for (const q of E.arcs) if (q.l > 0) { q.l -= this.raw; const r = 'rotate(' + (-wrap(q.a - a.aim[i].a)).toFixed(2) + 'rad)'; if (r !== q.r) { q.r = r; q.o.style.transform = r; } }
  },
  eye(i) { for (const E of this.eyes) if (E.i === i) return E; return null; },
  /* The hit marker. kind: '', heavy, head, kill or block. */
  mark(i, kind) { const E = this.eye(i); if (!E || E.kill > performance.now()) return; if (kind === 'kill') E.kill = performance.now() + 500; const c = 'hitm ' + kind; if (E.hitm.className !== c) E.hitm.className = c; E.pop.effect.updateTiming({ duration: kind === 'kill' ? 620 : kind === 'head' ? 430 : 300 }); E.pop.currentTime = 0; E.pop.play(); },
  /* An arrow towards where a hit came from. It keeps pointing there while you turn. */
  arrow(a, i, e) {
    const E = this.eye(i); if (!E) return; const f = a.D.f[i], o = a.D.f[1 - i], blast = e.raw && (e.dx || e.dz), at = blast ? Math.atan2(-e.dx, -e.dz) : Math.atan2(o.x - f.x, o.z - f.z); let q = E.arcs.find(q => q.l > 0 && Math.abs(wrap(q.a - at)) < .5); if (!q) q = E.arcs.reduce((x, y) => y.l < x.l ? y : x);
    q.a = at; q.l = 1.1; q.r = ''; q.o.classList.toggle('hard', e.dmg > f.max * .16); q.an.currentTime = 0; q.an.play();
  },
  /* Damage numbers. Quick hits add up in one number, which jumps again with each; headshots count on their own, in gold. */
  number(a, x, y, z, dmg, kind) {
    let n = null; for (const q of this.nums) if (q.l > .42 && q.kind === kind && q.sum) n = q; const add = n ? n.sum + dmg : dmg; if (!n) { n = this.nums[this.next = (this.next + 1) % this.nums.length]; n.kind = kind; n.o.className = 'num ' + kind; n.X = NaN; }
    n.sum = add; n.ox = kind === 'head' ? 0 : kind === 'soft' ? -52 : 50; n.oy = kind === 'head' ? -64 : kind === 'soft' ? -20 : -34; this.show(a, n, x, y, z, String(Math.max(1, Math.round(add)))); n.b.style.fontSize = Math.round((kind === 'soft' ? 19 : (kind === 'head' ? 34 : 24) + Math.min(24, add * .32)) * (innerWidth < 700 ? .74 : 1)) + 'px';
  },
  word(a, x, y, z, t) { const n = this.nums[this.next = (this.next + 1) % this.nums.length]; n.sum = 0; n.kind = 'soft'; n.o.className = 'num soft'; n.X = NaN; n.ox = 0; n.oy = -40; n.b.style.fontSize = '19px'; this.show(a, n, x, y, z, t); },
  show(a, n, x, y, z, t) { n.x = x; n.y = y; n.z = z; n.l = .95; put(n.b, t); this.seat(a, n); n.an.currentTime = 0; n.an.play(); },
  seat(a, n) { const v = this.V.set(n.x, n.y, n.z).project(a.camera), off = v.z > 1, W = innerWidth, X = off ? -999 : Math.max(34, Math.min(W - 34, (v.x * .5 + .5) * W + n.ox)) | 0, Y = Math.max(90, (.5 - v.y * .5) * innerHeight + n.oy) | 0; if (X !== n.X || Y !== n.Y) { n.X = X; n.Y = Y; n.o.style.transform = 'translate(' + X + 'px,' + Y + 'px)'; } },
  /* The rings and numbers fade on by themselves. */
  wane(a, raw) { for (const n of this.nums) if (n.l > 0) { n.l -= raw; this.seat(a, n); } for (const p of this.pings) if (p.l > 0) { p.l -= raw; const q = Math.max(0, p.l / p.d); p.m.visible = q > 0; p.m.scale.setScalar(p.r * (1.15 - q)); p.m.material.opacity = q; p.m.quaternion.copy(a.camera.quaternion); } },
  ping(a, x, y, z, c, r, d = .2) { const p = this.pings[this.nextPing = (this.nextPing + 1) % this.pings.length], C = a.camera.position; p.m.position.set(x, y, z); p.m.material.color.set(c); p.r = r * (1 + Math.hypot(C.x - x, C.z - z) * .035); p.l = p.d = d; },

  /* ---------- what happens in the fight ---------- */
  /* Your own gun goes off. */
  shot(a, i, f, big) { const j = this.j, k = KICK[f.s.key]; j.fov[i] = CALM ? 0 : Math.min(3.4, j.fov[i] + k * (big ? 14 : 9)); if (!CALM) j.rollV[i] += (Math.random() < .5 ? -1 : 1) * k * 3.2; if (i === a.human) j.shots++; if ((f.s.key < 5 || f.s.key === 6 || f.s.key === 9) && j.tinkle <= 0) { j.tinkle = .13; this.snd('shell', .07, .9 + Math.random() * .25, .3, .42 + Math.random() * .1); } },
  /* A hit on the fighter e.i. big: a heavy one. */
  hit(a, e, x, y, z, big) {
    const D = a.D, j = this.j, mine = this.solo && e.i !== a.human, f = D.f[e.i], o = D.f[1 - e.i], head = !!e.head; j.last = e;
    if (a.through(e.i)) { this.snd('hurt', big ? .85 : .45, big ? .85 : 1.1, this.side(a, o.x, o.z)); this.arrow(a, e.i, e); if (!CALM) { const s = Math.sin(wrap((e.raw && (e.dx || e.dz) ? Math.atan2(-e.dx, -e.dz) : Math.atan2(o.x - f.x, o.z - f.z)) - a.aim[e.i].a)); j.rollV[e.i] += (s || .3) * Math.min(2.6, .5 + e.dmg / f.max * 7); j.dipV[e.i] -= Math.min(1.8, e.dmg / f.max * 6); } if (this.solo) { if (e.dmg > f.max * .18) this.halt(a, .045); j.style = Math.max(0, j.style - e.dmg / f.max * 70); } return; }
    if (!mine) { Sound.play(big ? 'big' : 'hit'); if (head) this.snd('dink', .3); if (a.mode === 'two') this.mark(1 - e.i, head ? 'head' : big ? 'heavy' : ''); return; }
    /* the more hits in a row, the higher they ring */
    j.run = j.runT > 0 ? Math.min(12, j.run + 1) : 0; j.runT = .7; const up = 1 + j.run * .028; this.snd('tick', .42, up); if (head) this.snd('dink', .42, up); if (big) this.snd('thunk', .6); if (head || big) this.ping(a, x, y, z, head ? '#ffd24a' : '#fff2c0', head ? .85 : .65); this.mark(a.human, head ? 'head' : big ? 'heavy' : ''); this.number(a, x, y + .2, z, e.dmg, head ? 'head' : '');
    if (big || head && e.dmg >= 12) this.halt(a, head && big ? .07 : .05);
    const bullet = e.head !== undefined, d = Math.hypot(f.x - o.x, f.z - o.z), far = bullet && d > LONGSHOT; if (bullet && D.t - j.landT > .03) { j.landT = D.t; j.landed++; } if (head) j.heads++; j.style += e.dmg / f.max * 55; j.idle = 2;
    if (e.barrel === a.human) this.feat('Barrel blast', 26, e.dmg); else if (e.lamp === a.human) this.feat('Chandelier drop', 32, e.dmg); else if (head && far) this.feat('Long headshot', 30, e.dmg); else if (head) this.feat('Headshot', 15, e.dmg); else if (far && big) this.feat('Long shot', 12, e.dmg); else if (bullet && o.air) this.feat('Shot in mid-air', 14, e.dmg); else if (bullet && o.y - f.y > 1.2 && this.once('high', 5)) this.feat('High ground', 8, e.dmg); if (o.hp < o.max * .2 && this.once('odds', 99)) this.feat('Against the odds', 20);
  },
  once(k, t) { const j = this.j, now = performance.now() / 1000; if (j.at[k] > now) return false; j.at[k] = now + t; return true; },
  /* A dash. If a bullet, a blast or a charge would have landed within the next moment, that was a last-second dodge. */
  dash(a, i) {
    const j = this.j, D = a.D, f = D.f[i], own = a.through(i); if (own) this.snd('rush', .4, 1, 0); else this.snd('rush', .5 * this.far(a, f), .85, a.human < 0 ? 0 : this.side(a, f.x, f.z)); if (!this.solo || i !== a.human) return; let close = false;
    for (const s of D.shots) { if (s.o === i || close) continue; const x = f.x - s.x, y = f.y + f.s.tall * .5 - s.y, z = f.z - s.z, t = (x * s.sx + y * s.sy + z * s.sz) / s.g.speed; if (t > 0 && t < .25 && Math.hypot(x - s.sx * s.g.speed * t, z - s.sz * s.g.speed * t) < f.s.rad + .5 && Math.abs(y - s.sy * s.g.speed * t) < f.s.tall * .6) close = true; }
    for (const s of D.strikes) if (s.t < .4 && Math.hypot(s.x - f.x, s.z - f.z) < s.r) close = true; for (const q of D.rings || []) { const d = Math.hypot(f.x - q.x, f.z - q.z) - q.r; if (!q.hit && d > 0 && d < 5) close = true; } if (D.boss?.rush && Math.hypot(D.f[1 - i].x - f.x, D.f[1 - i].z - f.z) < 7) close = true;
    if (!close || !this.once('dodge', 2.5)) return; j.gold = 1; this.snd('chime', .22, 1.5); if (!CALM && !a.net) j.soft = .14; this.feat('Last-second dodge', 24);
  },
  /* Something worth showing off. dmg: what it did, if it was a hit. */
  feat(name, pts, dmg = 0) {
    const j = this.j, L = this.meter.lines; j.idle = 2.6; let l = L[0]; if (j.feat === name && j.featT > 0) { j.count++; pts /= 1 + j.count * .4; if (l.an.playState === 'running' && l.an.currentTime > 300) l.an.currentTime = 300; else l.an.play(); } else { j.feat = name; j.count = 1; l = L.pop(); L.unshift(l); this.meter.s.firstChild.after(l.o); l.an.currentTime = 0; l.an.play(); } j.featT = 1.8; put(l.o, j.count > 1 ? name + ' \u00d7' + j.count : name); j.style = Math.min(270, j.style + pts); const v = pts + dmg * .6; if (!j.best || v > j.best[0]) j.best = [v, name, Math.round(dmg)];
  },
  /* Keep the meter in step with the points. */
  level(a) {
    const j = this.j, M = this.meter; j.peak = Math.max(j.peak, j.style); let r = 0; while (r < 4 && j.style >= STYLES[r + 1][0]) r++; if (r < j.rank && j.style > STYLES[j.rank][0] - 12) r = j.rank; const on = j.style > 1 || j.featT > 0; if (M.s.hidden === on) M.s.hidden = !on; if (!on) return;
    if (r !== j.rank) { if (r > j.rank) { this.snd('chime', .2, [1, 1, 1.12, 1.33, 1.5][r]); M.up.currentTime = 0; M.up.play(); } j.rank = r; put(M.b, STYLES[r][1]); put(M.i, STYLES[r][2]); M.s.dataset.r = r; } const lo = STYLES[r][0], hi = r < 4 ? STYLES[r + 1][0] : 270; vary(M.s, '--v', (Math.round(Math.max(0, Math.min(1, (j.style - lo) / (hi - lo))) * 40) / 40).toFixed(3));
  },
  /* The last blow: everything stops, a ring and a burst that suits the piece, and the music ducks. */
  finish(a, e, x, y, z, say) {
    const j = this.j, l = a.D.f[e.i], w = a.D.f[1 - e.i]; j.say = say; if (e.time) { a.callout(say); j.say = ''; Sound.play('big'); return; } this.snd('kill', .9); Music.duck(.12, .5); this.burst(a, l, e.i, j.last);
    if (this.solo && e.i !== a.human) { this.mark(a.human, 'kill'); const q = j.last || this.O; j.best = j.best && j.best[0] > 34 ? j.best : [0, q.head ? 'Final headshot' : 'Final blow', Math.round(q.dmg || 0)]; } else if (this.solo) { j.rollV[a.human] += 3; a.ouch[a.human] = 1; } if (CALM || !a.through(a.view)) { a.callout(say); j.say = ''; } $('#duel').classList.add('ended');
  },
  burst(a, l, team, q) {
    const t = l.s.tall, x = ARENA.x + l.x, y = l.y + t * .55, z = l.z, dx = (q?.dx || 0) * 4, dz = (q?.dz || 0) * 4, col = SKIN[a.teams[team]].body, near = CALM ? .4 : 1; this.ping(a, x, y, z, '#ffffff', 2.6, .3); this.ping(a, x, y, z, '#ffd24a', 1.5, .5); a.sparks.emit(x, y, z, ['#fff2c0', '#ffd24a', '#ffffff'], 40 * near | 0, { v: 7, up: 4, life: .5, size: .15, g: 4, dx: dx * 1.6, dz: dz * 1.6 });
    for (const [pool, n, c, o] of FINISH[l.t] || FINISH[1]) a.kos[pool].emit(x, y, z, c === 'skin' ? col : c, n * near | 0, { ...o, spread: t * .22, dx, dz, floor: l.y });
  },
  /* After the end: say who won when the view cuts away, then lay the summary out. */
  over(a) { const j = this.j; Music.dull(false); if (j.say && a.done >= KOHOLD) { a.callout(j.say); j.say = ''; } if (!j.shown && a.done > (CALM ? .4 : 1.15)) { j.shown = true; this.sum(a); } this.meter.s.hidden = true; },
  sum(a) {
    const j = this.j; if (!j.shots && !j.dealt) return; let r = 0; while (r < 4 && j.peak >= STYLES[r + 1][0]) r++; const [, n, g] = STYLES[r], acc = Math.round(Math.min(1, j.shots ? j.landed / j.shots : 0) * 100), b = j.best, cell = (v, t) => `<div><b>${v}</b><span>${t}</span></div>`;
    this.card.innerHTML = (r ? `<i data-r="${r}">${g}</i>` : '') + cell(Math.round(j.dealt), 'Damage') + (j.shots ? cell(acc + '%', 'Shots on target') : '') + (j.heads ? cell(j.heads, j.heads > 1 ? 'Headshots' : 'Headshot') : '') + (b ? `<p><span>Best moment</span><b>${b[1]}${b[2] > 9 ? `, ${b[2]} damage` : ''}</b></p>` : ''); this.card.hidden = false; if (!CALM) this.card.animate([{ opacity: 0, transform: 'translate(-50%,30px)' }, { opacity: 1, transform: 'translate(-50%,0)' }], { duration: 260, easing: 'cubic-bezier(.2,1.3,.4,1)' });
  },

  /* ---------- the camera ---------- */
  /* Extra field of view, in degrees, and roll and height for the view of fighter i. */
  wide(i, tall) { const j = this.j; return CALM ? 0 : j.rush[i] * (tall ? 7 : 12) + j.fov[i]; },
  roll(a, i) { const j = this.j; if (CALM) return 0; const f = a.D.f[i], c = a.aim[i].a, side = (f.vx * Math.cos(c) - f.vz * Math.sin(c)) / f.s.spd; return j.roll[i] + side * .012 * (1 - a.zoom[i]) + (a.D.over && a.D.winner !== i ? Math.min(1, a.done / KOHOLD) ** 2 * .5 : 0); },
  drop(a, i) { return CALM ? 0 : Math.max(-.5, this.j.dip[i]) - (a.D.over && a.D.winner !== i ? Math.min(1, a.done / KOHOLD) ** 2 * .7 : 0); },

  /* ---------- bosses ---------- */
  /* While a boss king winds up, a ring closes in on him; when it reaches him he lets go. Before a charge a red lane shows where he will run. */
  tell(a) {
    const B = a.D.boss, on = !!B && !!B.next && !a.D.over, R = this.tellRing, K = this.tellDisc, L = this.lane, j = this.j; if (R.visible !== on) R.visible = K.visible = on; if (!on) { L.visible = false; j.wind = 0; return false; }
    const f = a.D.f[B.i], o = a.D.f[1 - B.i], q = Math.max(0, Math.min(1, B.wind / BOSSMOVES[B.next].wind)), X = ARENA.x + f.x, s = Math.ceil(q * 4); if (s !== j.wind) { j.wind = s; this.snd('tock', .3, 1.5 - s * .14, a.human < 0 ? 0 : this.side(a, f.x, f.z)); }
    R.position.set(X, f.y + .09, f.z); R.scale.setScalar(f.s.rad + .5 + q * 4.2); R.material.opacity = 1 - q * .5; K.position.set(X, f.y + .07, f.z); K.scale.setScalar(f.s.rad + .5 + (1 - q) * .6); K.material.opacity = .2 + (1 - q) * .35;
    L.visible = B.next === 'charge'; if (L.visible) { const d = Math.hypot(o.x - f.x, o.z - f.z) + 4; L.position.set(X, f.y + .08, f.z); L.rotation.y = Math.atan2(o.x - f.x, o.z - f.z); L.scale.set((f.s.rad + .7) * 2, 1, d); L.material.opacity = .16 + (1 - q) * .3; } return true;
  }
};
