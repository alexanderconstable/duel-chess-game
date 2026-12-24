/* The score, composed live: slow pads and plucked notes on the board, drums and driving strings in a fight. It builds as health runs low. */
const Music = {
  on: true, ctx: null, mode: 0, want: 0, heat: 0, step: 0, next: 0, note: 4,
  CALM: [[38, [54, 57, 61, 64]], [35, [54, 57, 62, 66]], [43, [55, 59, 62, 66]], [45, [55, 57, 61, 64]], [38, [54, 57, 61, 66]], [42, [57, 61, 64, 69]], [43, [59, 62, 66, 69]], [45, [57, 59, 62, 64]]],
  WAR: [[38, [62, 65, 69]], [38, [62, 65, 70]], [34, [62, 65, 70]], [36, [60, 64, 67]], [38, [62, 65, 69]], [41, [60, 65, 69]], [43, [62, 67, 70]], [45, [61, 64, 69]]],
  SCALE: [62, 64, 66, 69, 71, 74, 76, 78, 81, 83],
  hz: m => 440 * 2 ** ((m - 69) / 12),
  begin(ctx, noise) {
    if (this.ctx) return; this.ctx = ctx; this.nb = noise; const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    this.master = G(this.on ? .5 : 0); const comp = ctx.createDynamicsCompressor(); this.master.connect(comp); comp.connect(ctx.destination);
    const n = ctx.sampleRate * 2.6 | 0, ir = ctx.createBuffer(2, n, ctx.sampleRate); for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3; }
    this.verb = ctx.createConvolver(); this.verb.buffer = ir; const wet = G(.35); this.verb.connect(wet); wet.connect(this.master);
    this.bus = [G(1), G(0)]; this.bus.forEach((b, i) => { b.connect(this.master); const s = G(i ? .3 : .9); b.connect(s); s.connect(this.verb); });
    this.next = ctx.currentTime + .1; setInterval(() => this.run(), 50);
  },
  set(fight, heat = 0) { this.want = fight ? 1 : 0; this.heat += (Math.max(0, Math.min(1, heat)) - this.heat) * .1; },
  toggle(on) { this.on = on; if (this.ctx) this.master.gain.setTargetAtTime(on ? .5 : 0, this.ctx.currentTime, .15); },
  voice(f, t, d, v, type, bus, { a = .01, cut = 0, det = 0, to = 0 } = {}) {
    const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); o.detune.value = det;
    g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + d); let n = o; if (cut) { const q = c.createBiquadFilter(); q.type = 'lowpass'; q.frequency.value = cut; o.connect(q); n = q; } n.connect(g); g.connect(this.bus[bus]); o.start(t); o.stop(t + d + .05);
  },
  hiss(t, d, v, f, type) { const c = this.ctx, s = c.createBufferSource(), q = c.createBiquadFilter(), g = c.createGain(); s.buffer = this.nb; q.type = type; q.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(q); q.connect(g); g.connect(this.bus[1]); s.start(t, Math.random() * .5); s.stop(t + d + .02); },
  run() {
    const c = this.ctx; if (c.state !== 'running') return; if (this.next < c.currentTime - .3) this.next = c.currentTime + .05;
    if (this.want !== this.mode) { this.mode = this.want; this.step = 0; const t = c.currentTime; this.next = Math.max(t + .03, Math.min(this.next, t + .15)); this.bus[0].gain.setTargetAtTime(this.mode ? 0 : 1, t, this.mode ? .25 : 1.4); this.bus[1].gain.setTargetAtTime(this.mode ? 1 : 0, t, this.mode ? .08 : .7); }
    while (this.next < c.currentTime + .2) { if (this.on) this.mode ? this.war(this.step, this.next) : this.calm(this.step, this.next); this.next += this.mode ? 60 / (124 + this.heat * 16) / 4 : 60 / 64 / 4; this.step++; }
  },
  calm(s, t) {
    const [root, ch] = this.CALM[(s >> 4) % 8], i = s & 15;
    if (!i) { ch.forEach((m, k) => { for (const d of [-5, 6]) this.voice(this.hz(m), t + k * .06, 5.4, .032, 'triangle', 0, { a: 1.5, cut: 1100, det: d }); }); this.voice(this.hz(root), t, 4.6, .13, 'sine', 0, { a: .25 }); }
    if (!(i & 1) && Math.random() < (i % 4 ? .24 : .46)) { this.note = Math.max(0, Math.min(this.SCALE.length - 1, this.note + Math.round((Math.random() - .5) * 5))); const f = this.hz(this.SCALE[this.note]); this.voice(f, t, 2, .075, 'sine', 0); this.voice(f * 2, t, .8, .016, 'triangle', 0); }
  },
  war(s, t) {
    const [root, ch] = this.WAR[(s >> 4) % 8], i = s & 15, h = this.heat;
    const drum = (v, f) => { this.voice(f, t, .32, v, 'sine', 1, { a: .003, to: 38 }); this.hiss(t, .06, v * .35, 600, 'lowpass'); };
    if ([0, 6, 10].includes(i)) drum(.6, 130); else if (h > .35 && [3, 14].includes(i)) drum(.38, 170);
    if (i === 4 || i === 12) this.hiss(t, .16, .2 + h * .1, 1900, 'bandpass'); if (h > .25 && i & 1) this.hiss(t, .035, .05 + h * .06, 7000, 'highpass');
    if (!(i & 1) || h > .7) { const p = [0, 0, 12, 0, 7, 0, 12, 10][(i >> 1) % 8]; for (const d of [-7, 7]) this.voice(this.hz(root + 12 + p), t, .17, .06, 'sawtooth', 1, { a: .006, cut: 600 + h * 1700, det: d }); }
    if (!i) { this.voice(this.hz(root), t, 1.7, .2, 'triangle', 1, { a: .02 }); ch.forEach(m => { for (const d of [-8, 8]) this.voice(this.hz(m), t, 1.7, .026 + h * .016, 'sawtooth', 1, { a: .09, cut: 900 + h * 1500, det: d }); }); }
    if (h > .5 && !(i & 1)) this.voice(this.hz(ch[(i >> 1) % 3] + 12), t, .16, .035 + h * .02, 'square', 1, { cut: 2600 });
  }
};
document.addEventListener('visibilitychange', () => { const c = Music.ctx; if (c) document.hidden ? c.suspend() : c.resume(); });
