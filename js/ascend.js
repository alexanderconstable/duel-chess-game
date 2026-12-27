/* Ascension: give up a campaign for crowns, and spend them on blessings that last for good. Everything here counts in the campaign only, so quick games and games with friends stay even.
   Wallet.me.asc: { n: times ascended, c: crowns to spend, b: ranks bought }. Wallet.me.sky: the most stars ever earned on each level, one digit each, for the achievements. */
const BLESS = [ // id, picture, name, what it does at a rank, crowns for each rank
  { id: 'midas', icon: 'bag', n: 'Golden touch', t: r => `Campaign levels pay ${r * 15}% more gold.`, cost: [1, 2, 3, 4, 5] },
  { id: 'might', icon: 'rage', n: 'Might', t: r => `Your army does ${r * 4}% more damage.`, cost: [1, 2, 3, 4, 5] },
  { id: 'stone', icon: 'heart', n: 'Stone hearts', t: r => `Your army has ${r * 5}% more health.`, cost: [1, 2, 3, 4, 5] },
  { id: 'thrift', icon: 'scroll', n: 'Old lessons', t: r => `Upgrade trees cost ${r * 5}% less.`, cost: [1, 2, 3, 4, 5] },
  { id: 'chest', icon: 'trophy', n: 'War chest', t: r => `Start every ascension with ${CHEST[r]} gold.`, cost: [1, 2, 3], now: 'You get the gold now, too.' },
  { id: 'guard', icon: 'friends', n: 'Old guard', t: r => `Start every ascension with ${['', 'a knight', 'a knight and a bishop', 'a knight, a bishop and a rook'][r]}.`, cost: [2, 4, 6], now: 'The newest one joins now, too.' },
  { id: 'auto', icon: 'auto', n: 'Muscle memory', t: () => 'Keep the auto fire and second weapons you have bought when you ascend.', cost: [3] },
  { id: 'spark', icon: 'nova', n: 'First spark', t: () => 'Your abilities start every campaign fight fully charged.', cost: [6] }
];
const CHEST = [0, 300, 900, 2500], GUARD = [0, 2, 3, 4], ROMAN = n => { let o = ''; for (const [v, s] of [[100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { o += s; n -= v; } return o; };
/* The most stars ever earned on each level, this time round or before. */
const skyOf = M => Array.from({ length: Math.max((M.sky || '').length, M.stars.length) }, (_, i) => Math.max(+(M.sky || '')[i] || 0, M.stars[i] || 0));
const Ascend = {
  FROM: 100, PER: 25, GEMS: 10, HARDER: 2, up: 0, // levels to clear before the first crown, levels for each crown, gems for ascending, and how many levels stronger the enemy gets by the end of hell
  clean(o) { const b = {}; for (const q of BLESS) { const r = Math.max(0, Math.min(q.cost.length, Math.floor(+o?.b?.[q.id] || 0))); if (r) b[q.id] = r; } return { n: Math.max(0, Math.min(999, Math.floor(+o?.n || 0))), c: Math.max(0, Math.min(9999, Math.floor(+o?.c || 0))), b }; },
  rank(id) { return Wallet.me.asc.b[id] || 0; },
  get cleared() { return Wallet.me.stars.filter(v => v > 0).length; },
  /* Crowns for ascending right now: none until a season's worth of levels is cleared. */
  get due() { const n = this.cleared; return n < this.FROM ? 0 : Math.floor(n / this.PER); },
  gain(v) { return Math.round(v * (1 + .15 * this.rank('midas'))); },
  price(v) { return v && Math.max(1, Math.round(v * (1 - .05 * this.rank('thrift')))); },
  /* A kind of piece as it fights in the campaign: its tree, and the blessings on top. */
  force(t) { return { ...Wallet.me.troops[t], bl: { d: .04 * this.rank('might'), h: .05 * this.rank('stone'), spark: !!this.rank('spark') } }; },
  forces() { return Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, this.force(t)])); },
  next(id) { return BLESS.find(q => q.id === id).cost[this.rank(id)] || 0; },
  buy(id) {
    const M = Wallet.me, p = this.next(id); if (!p || M.asc.c < p) return false; M.asc.c -= p; const r = M.asc.b[id] = this.rank(id) + 1;
    if (id === 'chest') M.coins += CHEST[r] - CHEST[r - 1]; if (id === 'guard') this.enlist(GUARD[r]); Wallet.save(); return true;
  },
  /* One more piece for the army, if there is room. */
  enlist(t) { const M = Wallet.me; if (M.army[t] >= MOST[t] || Wallet.size >= ARMYMAX) return; const at = [[], [], [1, 6], [2, 5], [0, 7]][t].concat([...M.field.keys()]).find(q => !M.field[q]); if (at === undefined) return; M.field[at] = t; M.army = countOf(M.field); },
  /* The campaign starts over: gold, army, upgrades and levels go. Gems, looks, rank, achievements and blessings stay. */
  go() {
    const M = Wallet.me, c = this.due; if (!c) return 0; M.sky = skyOf(M).join(''); M.stars = []; M.asc.n++; M.asc.c += c; M.gems += this.GEMS; M.coins = CHEST[this.rank('chest')]; M.troops = newTroops(); if (!this.rank('auto')) { M.auto = {}; M.arms = {}; } M.spare = Object.fromEntries(Object.keys(M.arms).map(k => [k, grown(+k + ALT)]));
    M.army = [...START]; M.field = fieldOf(M.army); for (let r = 1; r <= this.rank('guard'); r++) this.enlist(GUARD[r]); this.foes(); Wallet.save(); return c;
  },
  /* Enemy armies grow with every ascension, up to twenty of them: a quarter as much on the first level as on the last, so a fresh army can find its feet. */
  foes() { if (Wallet.away) return; const up = Math.min(20, Wallet.me.asc.n) * this.HARDER; if (up === this.up) return; STAGES.forEach((s, i) => { const at = u => Math.round(u * (.25 + .75 * i / 499)), d = at(up) - at(this.up); s.lv += d; for (const t in s.troops) s.troops[t] += d; }); this.up = up; }
};
/* The king's mark: a gold ring with a star for each ascension, up to eight. One mesh, shared by every king that wears it. */
const markOf = (() => {
  const made = {}, mat = new THREE.MeshStandardMaterial({ color: '#ffc93c', metalness: .75, roughness: .28, emissive: '#a86400', emissiveIntensity: .55 });
  return n => {
    n = Math.min(8, n); if (!made[n]) {
      const l = [new THREE.TorusGeometry(.4, .022, 8, 48).rotateX(Math.PI / 2)], star = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5, r = i % 2 ? .046 : .11; star[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r); }
      for (let i = 0; i < n; i++) { const a = Math.PI + (i - (n - 1) / 2) * .5; l.push(new THREE.ExtrudeGeometry(star, { depth: .03, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(Math.sin(a) * .46, .01, Math.cos(a) * .46)); }
      const g = new THREE.BufferGeometry(), f = l.map(q => q.index ? q.toNonIndexed() : q); for (const k of ['position', 'normal']) { const a = f.map(q => q.attributes[k].array), o = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let at = 0; for (const x of a) { o.set(x, at); at += x.length; } g.setAttribute(k, new THREE.BufferAttribute(o, 3)); } made[n] = g;
    }
    const m = new THREE.Mesh(made[n], mat); m.position.y = .035; m.castShadow = false; return m;
  };
})();
