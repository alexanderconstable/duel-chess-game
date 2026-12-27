/* The score, composed live: slow pads and plucked notes on the board. A fight is a battle march: war drums, driving strings, brass and a choir,
   with a theme on the horns. It grows as the fight goes on and as health runs low, and ends on one last blow.
   The fight's instruments are made once, when sound starts, and then played back at different pitches, which costs far less than building every note. */
const Music = {
  on: true, ctx: null, mode: 0, want: 0, heat: 0, step: 0, next: 0, note: 4,
  CALM: [[38, [54, 57, 61, 64]], [35, [54, 57, 62, 66]], [43, [55, 59, 62, 66]], [45, [55, 57, 61, 64]], [38, [54, 57, 61, 66]], [42, [57, 61, 64, 69]], [43, [59, 62, 66, 69]], [45, [57, 59, 62, 64]]],
  /* D minor, B flat, G minor, E flat, and A to pull it home. Each bar: bass note, third above it, chord. */
  WAR: [[38, 3, [62, 65, 69]], [38, 3, [62, 65, 69]], [34, 4, [62, 65, 70]], [34, 4, [62, 65, 70]], [43, 3, [62, 67, 70]], [39, 4, [63, 67, 70]], [33, 4, [61, 64, 69]], [33, 4, [61, 67, 69]]],
  /* The horns' theme, bar by bar: step, note, length in steps. */
  THEME: [[[0, 62, 6], [6, 65, 2], [8, 69, 8]], [[0, 67, 4], [4, 65, 4], [8, 64, 4], [12, 65, 4]], [[0, 74, 8], [8, 72, 4], [12, 70, 4]], [[0, 69, 6], [6, 70, 2], [8, 65, 8]], [[0, 67, 4], [4, 69, 4], [8, 70, 4], [12, 74, 4]], [[0, 75, 8], [8, 74, 4], [12, 70, 4]], [[0, 73, 8], [8, 76, 8]], [[0, 76, 6], [6, 74, 2], [8, 73, 8]]],
  RIFF: [0, 0, 'f', 0, 0, 't', 0, 0, 12, 0, 'f', 0, 't', 0, 'f', 12], PUSH: [0, 3, 6, 8, 11, 14], // the strings' figure (t third, f fifth), and the drums' three-three-two
  PITCH: { str: 50, brass: 50, choir: 62 }, MIX: { drum: .8, boom: .95, crack: 2.4, crash: 3, str: 1.8, brass: 1.25, choir: 2.4 }, kit: {}, boss: false, loud: .4,
  SCALE: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83],
  hz: m => 440 * 2 ** ((m - 69) / 12),
  begin(ctx, noise) {
    if (this.ctx) return; this.ctx = ctx; this.nb = noise; const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.master = G(this.on ? .5 : 0); const comp = ctx.createDynamicsCompressor(), low = this.low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.Q.value = .4; low.frequency.value = 20000; this.master.connect(low); low.connect(comp); comp.connect(ctx.destination);
    const n = ctx.sampleRate * 2.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir; const wet = G(.35); this.verb.connect(wet); wet.connect(this.master);
    this.bus = [G(1), G(0)]; this.bus.forEach((b, i) => { b.connect(this.master); const s = G(i ? .3 : .9); b.connect(s); s.connect(this.verb); });
    this.next = ctx.currentTime + .1; setInterval(() => this.run(), 50); this.tune();
  },
  /* Make the fight's instruments. */
  async tune() {
    const R = this.ctx.sampleRate, bake = async (name, d, draw) => { try { const o = new OfflineAudioContext(1, d * R | 0, R); draw(o, o.destination); const b = await o.startRendering(), x = b.getChannelData(0); let top = 0; for (const v of x) top = Math.max(top, Math.abs(v)); for (let i = 0, n = x.length, e = R * .02; i < n; i++) x[i] *= Math.min(1, (n - i) / e) / (top || 1); this.kit[name] = b; } catch (e) {} };
    const line = (p, ...pts) => pts.forEach(([t, v], i) => i ? p.linearRampToValueAtTime(v, t) : p.setValueAtTime(v, t)), G = (o, to, ...pts) => { const g = o.createGain(); line(g.gain, ...pts); g.connect(to); return g; }, F = (o, to, type, q, ...pts) => { const f = o.createBiquadFilter(); f.type = type; f.Q.value = q; line(f.frequency, ...pts); f.connect(to); return f; };
    const bend = (o, to, k) => { const s = o.createWaveShaper(), c = new Float32Array(257); for (let i = 0; i < 257; i++) c[i] = Math.tanh((i / 128 - 1) * k); s.curve = c; s.connect(to); return s; }, hiss = (o, to) => { const s = o.createBufferSource(); s.buffer = this.nb; s.loop = true; s.connect(to); s.start(0); };
    const saws = (o, to, f, n, wide, wob = 0) => { for (let i = 0; i < n; i++) { const s = o.createOscillator(); s.type = 'sawtooth'; s.frequency.value = f; s.detune.value = (i / (n - 1) - .5) * 2 * wide; if (wob) { const l = o.createOscillator(), g = o.createGain(); l.frequency.value = 4.6 + i * .27; g.gain.value = wob; l.connect(g); g.connect(s.detune); l.start(0); } s.connect(to); s.start(0); } };
    const skin = (o, to, a, b, d, v) => { const s = o.createOscillator(), g = o.createGain(); s.frequency.setValueAtTime(a, 0); s.frequency.exponentialRampToValueAtTime(b, d * .5); g.gain.setValueAtTime(v, 0); g.gain.exponentialRampToValueAtTime(.001, d); s.connect(g); g.connect(to); s.start(0); };
    const low = this.hz(50), high = this.hz(62);
    await Promise.all([
      bake('drum', 1.1, (o, d) => { const b = bend(o, d, 1.8); skin(o, b, 120, 46, 1, 1); skin(o, b, 230, 92, .34, .5); hiss(o, F(o, G(o, b, [0, 1], [.012, .45], [.13, 0]), 'lowpass', .7, [0, 2400], [.1, 400])); }),
      bake('boom', 2.6, (o, d) => { const b = bend(o, d, 2); skin(o, b, 88, 27, 2.5, 1.1); hiss(o, F(o, G(o, b, [0, 1], [.05, .4], [1.7, 0]), 'lowpass', .5, [0, 900], [.5, 160])); }),
      bake('crack', .34, (o, d) => { skin(o, d, 260, 170, .16, .6); hiss(o, F(o, G(o, d, [0, 1], [.03, .5], [.3, 0]), 'bandpass', .6, [0, 1900])); }),
      bake('crash', 2.4, (o, d) => hiss(o, F(o, G(o, d, [0, 1], [.1, .5], [.8, .16], [2.35, 0]), 'highpass', .4, [0, 4200], [2, 6500]))),
      bake('str', .3, (o, d) => saws(o, F(o, G(o, d, [0, 0], [.008, 1], [.07, .5], [.28, 0]), 'lowpass', 1.2, [0, 3400], [.09, 1300], [.28, 500]), low, 5, 13)),
      bake('brass', 2.4, (o, d) => saws(o, F(o, bend(o, G(o, d, [0, 0], [.05, 1], [.35, .72], [1.5, .6], [2.35, 0]), 1.6), 'lowpass', 1.4, [0, 260], [.09, 2300], [.5, 1500], [2.3, 420]), low, 6, 15)),
      bake('choir', 3.4, (o, d) => { const g = G(o, d, [0, 0], [.4, 1], [2.2, .85], [3.35, 0]); for (const [f, q, v] of [[640, 5, 1], [1090, 8, .55], [2700, 9, .2]]) saws(o, F(o, G(o, g, [0, v]), 'bandpass', q, [0, f]), high, 5, 17, 12); })
    ]);
  },
  /* Play one of them. m: the note, for those that have one. d: cut it off after this long. */
  hit(name, t, v, { m = 0, rate = 1, d = 0, pan = 0 } = {}) {
    const b = this.kit[name]; if (!b) return; v *= this.loud * this.MIX[name]; const c = this.ctx, s = c.createBufferSource(), g = c.createGain(); s.buffer = b; s.playbackRate.value = m ? 2 ** ((m - this.PITCH[name]) / 12) : rate; g.gain.setValueAtTime(v, t); s.start(t); if (d) { g.gain.setValueAtTime(v, t + d * .85); g.gain.linearRampToValueAtTime(0, t + d + .06); s.stop(t + d + .08); } s.connect(g);
    if (pan && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = pan; g.connect(p); p.connect(this.bus[1]); } else g.connect(this.bus[1]);
  },
  set(fight, heat = 0, boss = false) { this.want = fight ? 1 : 0; if (fight) this.boss = boss; this.heat += (Math.max(0, Math.min(1, heat)) - this.heat) * .1; },
  toggle(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? .5 : 0, this.ctx.currentTime, .15); },
  /* Step back for a moment, so the last blow can be heard. */
  duck(to, d) { if (!this.on || !this.ctx) return; const g = this.master.gain, t = this.ctx.currentTime; g.setTargetAtTime(.5 * to, t, .015); g.setTargetAtTime(.5, t + d, .3); },
  /* Near death the music sounds as if it came through a door. */
  dull(on) { if (on === this.far || !this.ctx) return; this.far = on; this.low.frequency.setTargetAtTime(on ? 620 : 20000, this.ctx.currentTime, on ? .25 : .12); },
  voice(f, t, d, v, type, bus, { a = .01, cut = 0, det = 0, to = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.detune.value = det;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = o; if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); n = q; } n.connect(g); g.connect(this.bus[bus]); o.start(t); o.stop(t + d + .05);
  },
  run() {
    const c = this.ctx; if (c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    if (this.want !== this.mode) { this.mode = this.want; this.step = 0; const t = c.currentTime; this.next = Math.max(t + .03, Math.min(this.next, t + .15)); this.bus[0].gain.setTargetAtTime(this.mode ? 0 : 1, t, this.mode ? .25 : 1.4); this.bus[1].gain.cancelScheduledValues(t); this.bus[1].gain.setTargetAtTime(this.mode ? 1 : 0, this.mode ? t : t + 1.1, this.mode ? .02 : .7); if (!this.mode && this.on) this.last(t + .02); }
    while (this.next < c.currentTime + .2) { if (this.on) this.mode ? this.war(this.step, this.next) : this.calm(this.step, this.next); this.next += this.mode ? 60 / (132 + this.heat * 20) / 4 : 60 / 64 / 4; this.step++; }
  },
  calm(s, t) {
    const [root, ch] = this.CALM[(s >> 4) % 8], i = s & 15;
    if (!i) { ch.forEach((m, k) => { for (const d of [-5, 6]) this.voice(this.hz(m), t + k * .06, 5.4, .032, 'triangle', 0, { a: 1.5, cut: 1100, det: d }); }); this.voice(this.hz(root), t, 4.6, .13, 'sine', 0, { a: .25 }); }
    if (!(i & 1) && Math.random() < (i % 4 ? .24 : .46)) { this.note = Math.max(0, Math.min(this.SCALE.length - 1, this.note + Math.round((Math.random() - .5) * 5))); const f = this.hz(this.SCALE[this.note]); this.voice(f, t, 2, .075, 'sine', 0); this.voice(f * 2, t, .8, .016, 'triangle', 0); }
  },
  /* One sixteenth of a bar. h: how much is going on, from the opening bars to everyone playing at once. */
  war(s, t) {
    const bar = s >> 4, i = s & 15, lift = bar >> 3 & 1 ? 3 : 0, [r, third, chord] = this.WAR[bar & 7], root = r + lift, ch = chord.map(m => m + lift), beat = 60 / (132 + this.heat * 20) / 4, h = Math.min(1, this.heat * .9 + Math.min(.45, bar * .035) + (this.boss ? .3 : 0)), push = this.PUSH.includes(i); this.loud = .24 + h * .22; const fill = (bar & 3) === 3 && i > 7; // the second time through is a minor third higher
    if (!i && !(bar & 3)) { this.hit('boom', t, bar ? .5 : .8); this.hit('crash', t, bar ? .13 : .22, { pan: .2 }); }
    if (push) this.hit('drum', t, i ? .42 + h * .1 : .62, { rate: i & 1 ? 1.12 : 1 }); else if (fill || h > .55) this.hit('drum', t, fill ? .12 + (i - 7) * .035 : .13, { rate: 1.55 + (i & 1) * .15, pan: i & 1 ? .35 : -.35 });
    if (h > .2 && (i === 4 || i === 12)) this.hit('crack', t, .15 + h * .12, { pan: -.1 });
    const q = this.RIFF[i], n = root + 12 + (q === 't' ? third : q === 'f' ? 7 : q); this.hit('str', t, push ? .3 : .16 + h * .05, { m: n, pan: -.25 }); if (h > .45) this.hit('str', t, push ? .15 : .08, { m: n + 12, pan: .3 });
    if (!i) { this.voice(this.hz(root), t, beat * 16, .17, 'triangle', 1, { a: .02 }); if (h > .3) ch.forEach((m, k) => this.hit('choir', t, .05 + h * .06, { m, d: beat * 16, pan: (k - 1) * .5 })); }
    if (!i && !(bar & 1)) for (const m of [root, root + 7, root + 12]) this.hit('brass', t, m === root ? .24 : .14, { m, d: beat * (h > .6 ? 5 : 11) }); else if (h > .6 && (i === 6 || i === 11)) for (const m of [root + 12, root + 12 + third, root + 19]) this.hit('brass', t, .1, { m, d: beat * 2 });
    if (bar > 7 || h > .5) for (const [at, m, len] of this.THEME[bar & 7]) if (at === i) { this.hit('brass', t, .17 + h * .06, { m: m + lift, d: beat * len, pan: .12 }); if (h > .75) this.hit('choir', t, .1, { m: m + lift + 12, d: beat * len }); }
  },
  /* The fight is over: one blow, and the chord rings out. */
  last(t) { this.loud = .42; this.hit('boom', t, .8); this.hit('crash', t, .2); for (const m of [38, 45, 50, 57, 62]) this.hit('brass', t, .13, { m }); for (const m of [62, 66, 69]) this.hit('choir', t, .09, { m }); }
};
document.addEventListener('visibilitychange', () => { const c = Music.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
