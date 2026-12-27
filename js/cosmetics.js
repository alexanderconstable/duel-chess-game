/* Cosmetics: what the shop sells, each player's purse and wardrobe, and how a look is put on a side. Looks never change a fight. */
const SHOP = {
  set: { name: 'Pieces', items: {
    classic: { n: 'Classic', p: 0, a: TEAM[0].body, b: TEAM[1].body, ta: TEAM[0].trim, tb: TEAM[1].trim, r: .34, k: 0 },
    oak: { n: 'Carved oak', p: 150, a: '#cf9f63', b: '#4b2b1c', ta: '#7d4a22', tb: '#c98a4a', r: .7, k: 1 },
    marble: { n: 'Marble', p: 200, a: '#f3f1ec', b: '#434a55', ta: '#aab3bd', tb: '#e7ebf0', r: .12, k: 2, c: ['#9aa4b0', '#e9eef4'] },
    candy: { n: 'Candy', p: 300, a: '#ffc4d8', b: '#6b3b93', ta: '#ff7fae', tb: '#ffd23f', r: .25, k: 4, c: ['#ffffff', '#ff8fd0'] },
    jade: { n: 'Jade', p: 350, a: '#a5dcb2', b: '#17503c', ta: '#e0b04a', tb: '#e0b04a', r: .16, k: 2, c: ['#4f9d74', '#58b98c'] },
    frost: { n: 'Frost', p: 450, a: '#d3eeff', b: '#28507f', ta: '#7fc6f2', tb: '#b8e6ff', r: .06, g: .1, k: 9, c: ['#ffffff', '#8fd0ff'] },
    gold: { n: 'Royal gold', p: 800, a: '#f2c14e', b: '#1d161b', ta: '#fff0c2', tb: '#f2c14e', r: .22, m: .85 },
    star: { n: 'Starlight', p: 1000, a: '#d9d3ff', b: '#1c1547', ta: '#8f7bff', tb: '#c5b6ff', r: .2, g: .15, k: 6, c: ['#ff9be8', '#b478ff'], d: '#7df0ff' },
    hell: { n: 'Infernal', p: 1200, a: '#a07a6a', b: '#221517', ta: '#ff9a4a', tb: '#ff6a2a', r: .5, k: 2, c: ['#4a1f18', '#a8321a'] } } },
  gun: { name: 'Guns', items: {
    steel: { n: 'Steel', p: 0, c: ['#474d59', '#dfe6ee', null] },
    damascus: { n: 'Damascus', p: 250, c: ['#3b4048', '#aeb8c4', null], k: 8, d: ['#aeb8c4', '#fff', 1.6] },
    camo: { n: 'Forest camo', p: 250, c: ['#5d6b3a', '#7a7f55', '#2c3320'], k: 3, d: ['#2c3320', '#a39a6a', 1.5] },
    tiger: { n: 'Tiger', p: 400, c: ['#ef8d1f', '#f6b45a', '#1a1210'], k: 4, d: ['#1a1210', '#fff', 1.2] },
    frost: { n: 'Black ice', p: 500, c: ['#1d3a55', '#9fdcff', '#dff5ff'], k: 9, d: ['#bfeaff', '#fff', 1.6] },
    dragon: { n: 'Dragon scale', p: 650, c: ['#1e6b46', '#e0b04a', '#e0b04a'], k: 7, d: ['#0b2a1d', '#fff', 2.2] },
    galaxy: { n: 'Galaxy', p: 900, c: ['#140f33', '#5a4bd0', '#c5b6ff'], k: 6, d: ['#ff4fc8', '#36c5f0', 1.6] },
    lava: { n: 'Molten', p: 1200, c: ['#241715', '#4a2a22', '#ff7a2a'], k: 5, d: ['#ffd24a', '#ff3a10', 1.4] },
    brass: { n: 'Brass', p: 100, c: ['#6b4a24', '#e0b566', '#f3d9a0'] },
    crimson: { n: 'Crimson', p: 200, c: ['#8e1c2f', '#e8c7c9', '#ff5a6e'] },
    arctic: { n: 'Arctic', p: 200, c: ['#e8f1f7', '#8fb6cc', '#4f86a6'] },
    midnight: { n: 'Midnight', p: 350, c: ['#141a33', '#4d63b8', '#9db4ff'] },
    neon: { n: 'Neon', p: 500, c: ['#1b1030', '#ff3fd0', '#36ffe0'], g: .7 },
    gold: { n: 'Solid gold', p: 800, c: ['#c98f22', '#ffd977', '#fff0c2'] } } },
  bullet: { name: 'Bullets', items: {
    issue: { n: 'Standard issue', p: 0 }, silver: { n: 'Silver bullet', p: 150, t: 'Polished silver with gold bands and an engraved cross.' }, arrow: { n: 'Arrow', p: 200, t: 'A wooden arrow with a stone head and three feathers.' },
    plane: { n: 'Paper plane', p: 250, t: 'Folded with care, thrown with force.' }, shard: { n: 'Ice shard', p: 300, t: 'A cluster of sharp blue crystal.' }, duck: { n: 'Rubber duck', p: 350, t: 'Quack.' },
    rocket: { n: 'Rocket', p: 450, t: 'Fins, a porthole and a roaring engine.' }, pawn: { n: 'Flying pawn', p: 500, t: 'A little chess pawn in your own colour, tumbling end over end.' }, shuriken: { n: 'Throwing star', p: 550, t: 'Four blades, spinning flat.' },
    comet: { n: 'Comet', p: 700, t: 'A burning rock with fire in its cracks.' }, skull: { n: 'Ghost skull', p: 800, t: 'Glowing eyes, bared teeth and a green flame.' } } },
  trail: { name: 'Trails', items: {
    team: { n: 'Team colour', p: 0, c: null, t: 'A clean streak in the colour of your side.' }, ember: { n: 'Ember', p: 100, c: '#ff9a2e', t: 'Sheds glowing sparks.' }, smoke: { n: 'Smoke', p: 100, c: '#c8ced8', t: 'Soft grey puffs that drift upwards.' }, toxic: { n: 'Toxic', p: 150, c: '#8dff4a', t: 'A green spiral that drips.' },
    ice: { n: 'Ice', p: 200, c: '#8fd8ff', t: 'Leaves snowflakes hanging in the air.' }, violet: { n: 'Violet', p: 250, c: '#b478ff', t: 'Two violet ribbons wound round each other.' }, bubbles: { n: 'Bubbles', p: 250, c: '#a9dcff', t: 'A stream of soap bubbles.' }, petals: { n: 'Petals', p: 300, c: '#ff9cc0', t: 'Pink petals flutter down behind it.' },
    hearts: { n: 'Hearts', p: 350, c: '#ff5a86', t: 'A line of little hearts.' }, volt: { n: 'Lightning', p: 450, c: '#7fdcff', t: 'Forked and crackling all the way.' }, stars: { n: 'Stardust', p: 500, c: '#ffd84a', t: 'A golden spiral that scatters stars.' }, rainbow: { n: 'Rainbow', p: 600, c: 'rainbow', t: 'Six bright bands and a sprinkle of stars.' } } },
  hat: { name: 'Hats', items: {
    none: { n: 'No hat', p: 0 }, party: { n: 'Party hat', p: 150, c: '#ff5fa2' }, santa: { n: 'Santa hat', p: 200, c: '#d3202f' }, bobble: { n: 'Bobble hat', p: 200, c: '#2f8fd0' },
    top: { n: 'Top hat', p: 300, c: '#1d1a22' }, wizard: { n: 'Wizard hat', p: 400, c: '#4a34a8' }, horns: { n: 'Viking helmet', p: 450, c: '#9aa3ad' }, halo: { n: 'Halo', p: 600, c: '#ffe58a' } } },
  ko: { name: 'Knockouts', items: {
    shatter: { n: 'Shatter', t: 'The loser breaks into lumps of stone.', p: 0, c: ['#dfcba4', '#d3a03c'] }, confetti: { n: 'Confetti', t: 'Party cannons go off and paper flutters down.', p: 150, c: ['#ff5fa2', '#ffd23f', '#36c5f0', '#7be07b'] }, petals: { n: 'Petals', t: 'The loser turns into petals that swirl away.', p: 200, c: ['#ffb3cf', '#ffd9e6'] },
        trapdoor: { n: 'Trapdoor', t: 'The floor opens and the loser drops out of sight.', p: 150, c: ['#6d4326', '#d3a03c'] }, melt: { n: 'Meltdown', t: 'The loser melts into a puddle.', p: 200, c: ['#8dff4a', '#3fae2a'] }, balloons: { n: 'Balloons', t: 'Balloons lift the loser up and away.', p: 250, c: ['#ff5a6e', '#ffd23f', '#36c5f0'] },
    ice: { n: 'Deep freeze', t: 'The loser freezes solid, then cracks apart.', p: 300, c: ['#a8e4ff', '#ffffff'] }, bats: { n: 'Bats', t: 'The loser scatters into a cloud of bats.', p: 300, c: ['#2a1f36', '#6b4a8c'] }, ghost: { n: 'Ghost', t: 'The body drops, and its ghost floats off waving.', p: 350, c: ['#dff6ff', '#9fd8ff'] },
    coins: { n: 'Coin shower', t: 'The loser bursts into gold coins that rain down.', p: 350, c: ['#ffd24a', '#f0a92a'] }, thunder: { n: 'Thunderbolt', t: 'Lightning strikes, and only ash is left.', p: 450, c: ['#fff6b0', '#7fd4ff'] }, fireworks: { n: 'Fireworks', t: 'The loser goes up in rockets that burst overhead.', p: 500, c: ['#ff5a6e', '#59fff0', '#ffe27a', '#b478ff'] }, hole: { n: 'Black hole', t: 'The loser is stretched and swallowed by a black hole.', p: 600, c: ['#0b0612', '#b478ff'] }, ufo: { n: 'Abduction', t: 'A flying saucer beams the loser up.', p: 700, c: ['#8fa0b4', '#7dffb0'] }, stomp: { n: 'Checkmate', t: 'A giant king drops from above and squashes the loser flat.', p: 800, c: ['#f2c14e', '#fff0c2'] } } }
};
const PERPIECE = { sight: 1, ko: 1 }; // bought and fitted for one kind of piece at a time, so each costs half
SHOP.sight = { name: 'Scopes', gold: 1, items: Object.fromEntries(Object.entries(SIGHTS).map(([k, s]) => [k, { n: s.n, p: s.p * 12, t: s.t + (k === 'iron' ? '' : ` Zooms ${s.zoom}x.`) }])) }; // not on the shop's shelves: these cost gold, in the upgrade trees
const SCOPEGOLD = [0, 1, 1.1, 1.1, 1.3, 1.6, 1.8]; // a scope costs more on a stronger piece
for (const [k, c] of Object.entries(SHOP)) if (!c.gold) for (const o of Object.values(c.items)) o.p = Math.round(o.p / (PERPIECE[k] ? 50 : 25)); // priced in gems, which are scarce
const PLAIN = { set: 'classic', gun: 'steel', bullet: 'issue', trail: 'team', hat: 'none', ko: 'shatter' };
const LOOK = [{ ...PLAIN }, { ...PLAIN }], SKIN = TEAM.map(t => ({ body: t.body, trim: t.trim }));
const own = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
/* Looks arrive from other players too, so keep only names the shop knows. */
const WASTRAIL = /^bullet\.(ember|toxic|ice|violet|rainbow)$/; // bullets used to be colours; those are trails now
const cleanLook = l => { if (l && !l.trail && WASTRAIL.test('bullet.' + l.bullet)) l = { ...l, trail: l.bullet }; return {  ...Object.fromEntries(Object.keys(PLAIN).map(k => [k, l && typeof l[k] === 'string' && own(SHOP[k].items, l[k]) ? l[k] : PLAIN[k]])), kos: Object.fromEntries([1, 2, 3, 4, 5, 6].filter(t => typeof l?.kos?.[t] === 'string' && own(SHOP.ko.items, l.kos[t])).map(t => [t, l.kos[t]])) }; };
function wear(team, look) {
  const L = LOOK[team] = cleanLook(look), s = SHOP.set.items[L.set], g = SHOP.gun.items[L.gun], M = MAT[team], body = team ? s.b : s.a, trim = team ? s.tb : s.ta;
  SKIN[team] = { body, trim }; M.body.color.set(body); M.body.roughness = s.r; M.body.metalness = s.m || 0; M.body.envMapIntensity = s.m ? 1 : .4; M.body.emissive.set(s.g ? body : '#000'); M.body.emissiveIntensity = s.g || 0; M.trim.color.set(trim); setPattern(M.body, s.k || -1, s.c?.[team] || '#fff', s.d || '#fff'); dressHide(team, L.set);
  [M.gun, M.barrel, M.gtrim].forEach((m, i) => { m.color.set(g.c[i] || trim); m.emissive.set(g.g && i ? g.c[i] : '#000'); m.emissiveIntensity = g.g || 0; if (m.pat) setPattern(m, g.k || -1, ...(g.d || [])); });
}
const bulletColor = (team, t = 0) => { const c = SHOP.trail.items[LOOK[team].trail].c; return !c ? TEAM[team].eye : c === 'rainbow' ? `hsl(${Math.round(t * 260) % 360},100%,66%)` : c; };

/* ---------- hats ---------- */
const HATMAT = {}, hm = (c, r = .7, m = 0) => HATMAT[c + r] || (HATMAT[c + r] = std(c, r, m, { side: THREE.DoubleSide }));
const HATS = {
  party: c => [mesh(geo('hp', () => new THREE.ConeGeometry(.13, .34, 20)), hm(c), 0, .16), mesh(tor(.1, .016), hm('#ffd23f'), 0, .08, 0, Math.PI / 2), mesh(tor(.055, .014), hm('#ffd23f'), 0, .2, 0, Math.PI / 2), mesh(sph(.045, 12), hm('#ffffff'), 0, .35)],
  santa: c => [mesh(tor(.15, .042), hm('#ffffff', .95), 0, .03, 0, Math.PI / 2), mesh(geo('hs', () => new THREE.ConeGeometry(.15, .3, 20)), hm(c, .9), 0, .17, -.02, -.25), mesh(sph(.055, 12), hm('#ffffff', .95), 0, .3, -.07)],
  bobble: c => [mesh(geo('hb', () => new THREE.SphereGeometry(.165, 20, 10, 0, 7, 0, 1.6)), hm(c, .95), 0, .02), mesh(tor(.16, .032), hm('#ffffff', .95), 0, .03, 0, Math.PI / 2), mesh(sph(.06, 12), hm('#ffffff', .95), 0, .21)],
  top: c => [mesh(cyl(.25, .25, .022, 28), hm(c, .35), 0, .02), mesh(cyl(.16, .145, .28, 28), hm(c, .35), 0, .16), mesh(cyl(.152, .15, .05, 28), hm('#c0283f'), 0, .06)],
  wizard: c => [mesh(cyl(.28, .28, .02, 28), hm(c, .85), 0, .02), mesh(geo('hw', () => new THREE.ConeGeometry(.17, .44, 24)), hm(c, .85), 0, .22, -.015, -.1), mesh(tor(.155, .02), hm('#ffd23f'), 0, .05, 0, Math.PI / 2), mesh(geo('ho', () => new THREE.OctahedronGeometry(.04)), hm('#ffd23f'), 0, .2, .115)],
  horns: c => [mesh(geo('hv', () => new THREE.SphereGeometry(.18, 20, 10, 0, 7, 0, 1.6)), hm(c, .3, .8), 0, 0), mesh(tor(.18, .02), hm('#d3a03c', .3, .8), 0, .01, 0, Math.PI / 2), ...[-1, 1].flatMap(s => [mesh(cyl(.035, .05, .14, 12), hm('#f3e6c8'), s * .21, .07, 0, 0, 0, -s * 1.1), mesh(geo('hh', () => new THREE.ConeGeometry(.036, .17, 12)), hm('#f3e6c8'), s * .285, .17, 0, 0, 0, -s * .15)])],
  halo: c => [mesh(tor(.17, .02), HATMAT.halo || (HATMAT.halo = new THREE.MeshBasicMaterial({ color: c })), 0, .24, 0, Math.PI / 2)]
};
const HATSEAT = { 1: [1.0, 0, .95], 2: [1.07, -.03, .9], 3: [1.3, 0, .8], 4: [.98, 0, 1.75], 5: [1.47, 0, 1.1], 6: [1.6, 0, 1.1] };
function addHat(head, type, team) {
  const id = LOOK[team].hat; if (!HATS[id]) return; const [y, z, s] = HATSEAT[type], g = new THREE.Group(); g.add(...HATS[id](SHOP.hat.items[id].c)); fuse(g, 'hat' + id); g.position.set(0, y, z); g.scale.setScalar(s); head.add(g);
}

/* ---------- knockouts: how a beaten piece leaves; the winner's look decides ---------- */
/* by: the winner's type of piece. body: gives a copy of the loser to play with. */
function knockout(arena, loser, x, z, h, k, y = 0, by = 0, body = null) { const L = LOOK[loser ^ 1], id = L.kos[by] || L.ko; arena.kos.play(id, x, y, z, h, k, SHOP.ko.items[id].c, { ...SKIN[loser], foe: loser ^ 1 }, body); }
/* ---------- ranks by rating ---------- */
const RANKS = [['Copper', 100, '#b8693d'], ['Bronze', 350, '#c98a4b'], ['Silver', 600, '#b9c3cf'], ['Gold', 850, '#f2c14e'], ['Platinum', 1100, '#4fd0c8'], ['Emerald', 1350, '#3ecf7a'], ['Diamond', 1600, '#a98bff'], ['Champion', 2000, '#ff3f6c']], DIVS = ['', 'I', 'II', 'III', 'IV', 'V']; // five divisions a rank, V up to I; Champion has none
function rankOf(elo) { let i = 0; while (i < RANKS.length - 1 && elo >= RANKS[i + 1][1]) i++; const [n, from, c] = RANKS[i], to = RANKS[i + 1]?.[1], d = to ? 5 - Math.min(4, Math.floor((elo - from) / (to - from) * 5)) : 0; return { i, n, c, d, from, to, name: d ? `${n} ${DIVS[d]}` : n, next: to ? RANKS[i + 1][0] : '' }; }
/* A shield with more points and stars the higher the rank. */
function badge(elo, size = 44) {
  const r = rankOf(elo), i = r.i, star = (x, y, s) => { let p = ''; for (let k = 0; k < 10; k++) { const a = k * Math.PI / 5 - Math.PI / 2, q = k % 2 ? s * .42 : s; p += `${(x + Math.cos(a) * q).toFixed(1)},${(y + Math.sin(a) * q).toFixed(1)} `; } return `<polygon points="${p}" fill="#fff" opacity=".92"/>`; };
  const wings = i > 3 ? `<path d="M14 22 L2 14 L5 27 L1 31 L9 38 Z M50 22 L62 14 L59 27 L63 31 L55 38 Z" fill="${r.c}" opacity=".75"/>` : '', crown = i > 6 ? `<path d="M20 9 L23 1 L28 7 L32 0 L36 7 L41 1 L44 9 Z" fill="#ffd24a"/>` : '', n = r.d ? 6 - r.d : 1, at = [[], [[32, 33]], [[25, 33], [39, 33]], [[32, 25], [24, 38], [40, 38]], [[25, 26], [39, 26], [25, 40], [39, 40]], [[32, 33], [22, 24], [42, 24], [24, 42], [40, 42]]][n];
  return `<svg class="badge" width="${size}" height="${size}" viewBox="0 0 64 64" role="img" aria-label="${r.name}">${wings}${crown}<path d="M32 8 L52 15 V34 C52 47 43 55 32 60 C21 55 12 47 12 34 V15 Z" fill="#1d1620"/><path d="M32 12 L48.5 17.7 V34 C48.5 45 41 51.5 32 56 C23 51.5 15.500 45 15.500 34 V17.700 Z" fill="${r.c}"/><path d="M32 12 L48.500 17.700 V34 C48.500 45 41 51.500 32 56 Z" fill="#000" opacity=".2"/>${i === 7 ? star(32, 33, 13) : at.map(p => star(p[0], p[1], [0, 9, 7.5, 6.5, 6, 5.5][n])).join('')}</svg>`;
}
const MINELO = 100;
/* Rating change for one player. w: 1 win, .5 draw, 0 loss. */
function eloGain(me, foe, w) { const e = 1 / (1 + 10 ** ((foe - me) / 400)), K = me < 1000 ? 60 : me < 1800 ? 44 : 30; return Math.max(MINELO - me, Math.round(K * (w - e)) || (w === 1 ? 1 : w ? 0 : -1)); }
const MOST = [0, 8, 4, 4, 4, 3, 1], ARMYMAX = 15; // campaign armies: most of a kind, and places beside the king
const ROWS = 3; // how many rows of your side you may set pieces on
/* Set an army out from its own side of the board: officers at home, pawns in front, extra officers among the pawns. Gives [rank, file, type]. */
function deploy(a) {
  const out = [[0, 4, 6]], back = [3, 0, 7, 1, 6, 2, 5], front = [0, 7, 4, 3, 5, 1, 6, 2], home = { 5: [3], 4: [0, 7], 2: [1, 6], 3: [2, 5] }, used = new Set(), spare = [];
  for (const t of [5, 4, 2, 3]) for (let n = 0; n < a[t]; n++) { const f = home[t].find(x => !used.has(x)); if (f === undefined) spare.push(t); else { used.add(f); out.push([0, f, t]); } }
  const free = back.filter(f => !used.has(f)); for (const t of spare) free.length ? out.push([0, free.shift(), t]) : out.push([1, front.pop(), t]); // pawns cover the edge files first, then the king's, so nothing can strike on the first move
  for (let n = 0; n < a[1]; n++) front.length ? out.push([1, front.shift(), 1]) : out.push([0, free.shift(), 1]); return out;
}
/* The army as it stands: one entry for each square of the first rows, from a1. */
const fieldOf = a => { const o = Array(ROWS * 8).fill(0); for (const [r, f, t] of deploy(a)) o[r * 8 + f] = t; return o; }, countOf = o => { const a = [0, 0, 0, 0, 0, 0, 0]; o.forEach(t => { if (t) a[t]++; }); return a; };
const cleanField = (o, a) => { if (!Array.isArray(o) || o.length !== ROWS * 8) return fieldOf(a); const l = o.map(t => Math.max(0, Math.min(6, Math.floor(+t || 0)))), c = countOf(l); return c[6] === 1 && c.every((n, t) => n <= MOST[t] || !t) && l.filter(Boolean).length > 1 && l.filter(Boolean).length <= ARMYMAX + 1 ? l : fieldOf(a); };
const START = [0, 3, 0, 0, 0, 0, 1], newTroops = () => Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, grown(t)])); // three pawns and a king
/* What is kept of the challenges: see trials.js. */
const cleanTrials = o => { const n = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), d = o?.daily || {}, e = o?.endless || {}; return { daily: { day: n(d.day, 0, 1e6), st: n(d.st, 0, 3), streak: n(d.streak, 0, 9999), last: n(d.last, 0, 1e6), wins: n(d.wins, 0, 9999), top: n(d.top, 0, 9999) }, endless: { best: n(e.best, 0, 999), by: Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, n(e.by?.[t], 0, 999)]).filter(q => q[1])) }, trial: String(o?.trial || '').replace(/[^0-7]/g, '').slice(0, 50).padEnd(50, '0') }; };
const FRESH = () => ({ gv: 1, coins: 0, gems: 0, army: [...START], field: fieldOf(START), sights: {}, kos: {}, auto: {}, own: [], eq: { ...PLAIN }, nick: '', t: 0, troops: newTroops(), spare: {}, arms: {}, daily: { day: 0, st: 0, streak: 0, last: 0, wins: 0, top: 0 }, endless: { best: 0, by: {} }, trial: '0'.repeat(50), tv: 4, stat: {}, got: [], tut: 0, owner: '', base: 0, asc: { n: 0, c: 0, b: {} }, sky: '', stars: [], elo: 100, best: 100, w: 0, l: 0, pend: 0 });
const AUTOGOLD = [0, 150, 280, 220, 280, 550, 480]; // what auto fire costs for each kind of piece
/* ---------- each player's purse and wardrobe ---------- */
const Wallet = {
  /* away: the Spring test, while its gold and army stand in for the real ones (see spring.js). whole is always the real save. */
  away: null, get whole() { return this.away ? { ...this.me, ...this.away.stash } : this.me; }, get cap() { return this.away ? this.away.cap : ARMYMAX; },
  /* The real things come back for a moment, because the whole save is about to be replaced. */
  aside() { const A = this.away; if (A) { A.leave(); queueMicrotask(() => { A.enter(); this.changed(); }); } },
  me: FRESH(), ladder: null, uid: '', doc: null, saving: false, dirty: false, changed: () => {},
  clean(o) { // things once bought for the whole army now belong to each kind of piece
    const list = Array.isArray(o?.own) ? o.own.flatMap(x => { const [k, i, t] = String(x).replace(WASTRAIL, 'trail.$1').split('.'); return !own(SHOP, k) || !own(SHOP[k].items, i) ? [] : !PERPIECE[k] ? [k + '.' + i] : +t >= 1 && +t <= 6 ? [`${k}.${i}.${+t}`] : [1, 2, 3, 4, 5, 6].map(q => `${k}.${i}.${q}`); }) : [], worn = (k, m, old) => Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, m?.[t] || old]).filter(([t, i]) => typeof i === 'string' && own(SHOP[k].items, i) && list.includes(`${k}.${i}.${t}`))), eq = cleanLook(o?.eq); delete eq.kos; eq.ko = PLAIN.ko; for (const k in eq) if (SHOP[k].items[eq[k]].p && !list.includes(k + '.' + eq[k])) eq[k] = PLAIN[k]; const { back, ...rest } = this.progress(o); return { stat: Object.fromEntries(Object.entries(o?.stat && typeof o.stat === 'object' ? o.stat : {}).filter(([k, v]) => /^[a-z]{2,8}\d?$/.test(k) && v > 0).slice(0, 60).map(([k, v]) => [k, Math.min(1e7, Math.floor(+v))])), got: ALLAWARDS.map(a => a.id).filter(i => Array.isArray(o?.got) && o.got.includes(i)), gv: 1, gems: Math.max(0, Math.min(1e5, Math.floor(+o?.gems || 0))), tut: o?.tut || o?.stars?.length ? 1 : 0, auto: Object.fromEntries([1, 2, 3, 4, 5, 6].filter(t => o?.auto?.[t]).map(t => [t, 1])), sights: worn('sight', o?.sights), kos: worn('ko', o?.kos, o?.eq?.ko), coins: Math.max(0, Math.min(1e6, Math.floor(+o?.coins || 0) - (o?.gv ? 0 : 200) + back)), /* before gv, everyone was given 200 */ own: [...new Set(list)], eq, nick: String(o?.nick || '').slice(0, 18), t: +o?.t || 0, owner: String(o?.owner || '').slice(0, 90), base: +o?.base || 0, ...(o?.test ? { test: 1 } : {}), ...rest }; },
  progress(o) { const n = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), elo = n(o?.elo, 100, 4000); const lvl = v => o?.tv === 3 ? Object.fromEntries(Object.keys(TRACKS).map(q => [q, n(v?.[q], 1, MAXLV)])) : tracksOf(o?.tv === 2 ? n(v, 1, MAXLV) : (n(v, 1, 10) - 1) * 11 + 1); /* tv 2 had one level for each piece; before it there were ten, each worth ten of today's */ let back = 0; const tree = k => { if (o?.tv === 4) return grown(o?.troops?.[k]?.alt && o?.arms?.[k] ? k + ALT : k, o?.troops?.[k]?.n); /* tv 3 had four separate levels: what they cost now buys the tree, and any change goes back in the purse */ const q = lvl(o?.troops?.[k]); let p = 0; for (const x in TRACKS) for (let l = 1; l < q[x]; l++) p += Math.round(TREEBASE[k] * 1.05 ** (l - 1)); const f = treeFor(k, p); back += f.left; return f.tree; }; const troops = Object.fromEntries([1, 2, 3, 4, 5, 6].map(k => [k, tree(k)])); const arms = Object.fromEntries([1, 2, 3, 4, 5, 6].filter(k => o?.arms?.[k]).map(k => [k, 1])), spare = Object.fromEntries(Object.keys(arms).map(k => [k, grown(troops[k].alt ? +k : +k + ALT, o?.spare?.[k]?.n)])); return { back, tv: 4, troops, arms, spare, ...cleanTrials(o), ...(f => ({ field: f, army: countOf(f) }))(cleanField(o?.field, this.muster(o?.army))), asc: Ascend.clean(o?.asc), sky: String(o?.sky || '').replace(/[^0-3]/g, '').slice(0, 500), stars: (l => { while (l.length && !l[l.length - 1]) l.pop(); return l; })(Array.isArray(o?.stars) ? o.stars.slice(0, 500).map(v => n(v, 0, 3)) : []), /* levels skipped at the end, from when that was possible, close again */ elo, best: Math.max(elo, n(o?.best, 100, 4000)), w: n(o?.w, 0, 1e6), l: n(o?.l, 0, 1e6), pend: n(o?.pend, 0, 4000) }; },
  load() { try { const o = JSON.parse(localStorage.getItem('duelchess.wallet')); if (o) this.me = this.clean(o); } catch (e) {} this.remote(); },
  /* The player's account. Where the page can tell who is signed in, their progress is kept with their account and follows them to other computers.
     cloud: off (nobody signed in, or this copy has no accounts), wait, on, clash (two different saves, the player picks), error (trying again).
     me.owner: whose save this is. me.base: the time stamp of the account's copy that this one grew from, so an old or empty save never overwrites a newer one unasked. */
  cloud: 'off', other: null, idle: () => true, ask: () => {}, savedAt: 0,
  tell(c) { this.cloud = c; this.changed(); },
  begun(M) { return !!(M.stars.length || M.got.length || M.gems || M.coins || M.own.length || M.elo > 100 || M.asc.n || M.tut); },
  async remote() {
    if (!window.claude?.use) { if (!Login.on) return; this.ladder = Login.db; if (!Login.me) return this.uid && this.out(); this.tell('wait'); this.uid = Login.me.uid; this.spot = Login.db.doc('saves/' + this.uid); try { await this.meet(); } catch (e) { this.later(); } return; } this.tell('wait');
    try {
      const u = await window.claude.use('user'), id = await u?.id(), db = id && await window.claude.use('db'); if (!db) return this.tell('off'); this.uid = String(id); this.ladder = db; this.spot = db.doc('data/users/' + id + '/wallet'); await this.meet();
    } catch (e) { this.later(); }
  },
  /* Put this browser's save and the account's side by side, and settle which one goes on. */
  async meet() {
    const spot = this.spot, s = await Promise.race([this.spot.get(), new Promise((_, no) => setTimeout(() => no(new Error('slow')), 15000))]), cached = !!s.metadata?.fromCache; if (spot !== this.spot) return; if (cached && !s.exists) return this.later();
    this.aside(); if (this.me.owner && this.me.owner !== this.uid) { try { localStorage.setItem('duelchess.wallet.' + this.me.owner, JSON.stringify(this.me)); } catch (e) {} this.me = FRESH(); const k = 'duelchess.wallet.' + this.uid; try { const o = JSON.parse(localStorage.getItem(k)); if (o) this.me = this.clean(o); localStorage.removeItem(k); } catch (e) {} } // someone else played here: their save waits for them, and one that waited for this player comes back
    if (!s.exists) { this.me.owner = this.uid; return this.settle(); }
    const D = s.data(), t = +D.t || 0, R = Object.assign(this.clean(D), { owner: this.uid, base: t }); if (t === this.me.base || (cached && t < this.me.base)) { this.me.owner = this.uid; return this.settle(); }
    const same = o => JSON.stringify({ ...o, t: 0, base: 0, owner: '', nick: '' }); if (same(this.me) === same(R) || !this.begun(this.me) || this.me.t === t || (this.me.base && this.me.t <= this.me.base)) { this.me = R; return this.settle(); }
    this.other = R; this.tell('clash'); this.ask(this.me, R);
  },
  /* The player chose: the account's save, or the one in this browser. */
  pick(theirs) { const R = this.other; if (!R) return; this.aside(); this.other = null; try { localStorage.setItem('duelchess.before', JSON.stringify(theirs ? this.me : R)); } catch (e) {} if (theirs) this.me = R; else { this.me.owner = this.uid; this.me.base = R.t; this.me.t = Date.now(); } this.settle(); },
  settle() { this.doc = this.spot; this.savedAt = this.me.base; this.local(); this.tell('on'); if (this.me.t && this.me.t !== this.me.base) this.push(); this.post(); },
  /* Nobody is signed in any more. */
  out() { clearTimeout(this.retry); clearTimeout(this.repost); clearTimeout(this.soon); this.soon = 0; this.uid = ''; this.spot = this.doc = this.other = null; this.dirty = false; this.tell('off'); },
  /* Signing out: everything has to be in the account first. False when it could not be saved. */
  async leave() { if (this.cloud === 'clash') return false; clearTimeout(this.soon); this.soon = 0; if (this.doc && this.me.t !== this.me.base) await this.push(); for (let i = 0; this.saving && i < 80; i++) await new Promise(r => setTimeout(r, 250)); return !!this.doc && this.cloud === 'on' && this.me.t === this.me.base; },
  gone() { try { localStorage.removeItem('duelchess.before'); localStorage.removeItem('duelchess.wallet.' + this.uid); } catch (e) {} this.me = FRESH(); this.local(); this.out(); },
  later() { if (Login.on && !window.claude?.use && !Login.me) return this.out(); this.tell('error'); clearTimeout(this.retry); this.retry = setTimeout(() => this.doc ? this.push() : this.spot ? this.meet().catch(() => this.later()) : this.remote(), 30000); },
  /* Back on this page after a while: pick up what was played on another computer, if nothing here is waiting to be saved. */
  async again() { if (this.away || !this.doc || this.cloud !== 'on' || this.saving || this.soon || this.me.t !== this.me.base || !this.idle()) return; try { const s = await this.doc.get(), t = s.exists && +s.data().t; if (t && !s.metadata?.fromCache && t !== this.me.base && this.me.t === this.me.base && this.idle()) { this.me = Object.assign(this.clean(s.data()), { owner: this.uid, base: t }); this.savedAt = t; this.local(); this.changed(); } } catch (e) {} },
  local() { try { localStorage.setItem('duelchess.wallet', JSON.stringify(this.whole)); } catch (e) {} },
  async push() {
    if (!this.doc) return; this.dirty = true; if (this.saving) return; this.saving = true; let ok = true; const doc = this.doc;
    try { while (this.dirty) { this.dirty = false; const { base, owner, ...o } = this.whole; await doc.set(JSON.parse(JSON.stringify(o))); if (doc !== this.doc) break; this.me.base = this.savedAt = o.t; this.local(); } } catch (e) { ok = e.code || false; }
    this.saving = false; if (doc !== this.doc) return; if (ok === 'changed') { this.doc = null; return this.meet().catch(() => this.later()); } /* played on another computer meanwhile */ if (ok !== true) this.later(); else if (this.cloud !== 'on') this.tell('on'); else this.drawn?.();
  },
  /* A save as a line of text, to carry between copies of the game that share no account. */
  async code() {
    const { base, owner, t, ...o } = this.whole, raw = new TextEncoder().encode(JSON.stringify(o)), text = b => { let s = ''; for (const c of b) s += String.fromCharCode(c); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
    try { return 'DUEL1.' + text(new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer())); } catch (e) { return 'DUEL0.' + text(raw); }
  },
  async decode(s) {
    const m = /^DUEL([01])\.([\w-]{10,60000})$/.exec(String(s).replace(/\s+/g, '')); if (!m) return null;
    try {
      let b = Uint8Array.from(atob(m[2].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)); if (m[1] === '1') { const r = new Blob([b]).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader(), l = []; let n = 0; for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > 2e5) { r.cancel(); return null; } l.push(value); } b = new Uint8Array(await new Blob(l).arrayBuffer()); }
      const o = JSON.parse(new TextDecoder().decode(b)); return o && typeof o === 'object' && Array.isArray(o.stars) && o.troops ? this.clean(o) : null;
    } catch (e) { return null; }
  },
  /* The save that was last replaced or reset in this browser, if it belongs to whoever is playing now. */
  before() { try { const o = JSON.parse(localStorage.getItem('duelchess.before')); return o && (!o.owner || !this.me.owner || o.owner === this.me.owner) && this.begun(this.clean(o)) ? this.clean(o) : null; } catch (e) { return null; } },
  /* Start from nothing, in this browser and in the account. adopt keeps the old save, so it can be brought back. */
  reset() { this.adopt(FRESH()); this.unpost(); },
  unpost() { return this.posting = (this.posting || Promise.resolve()).then(async () => { if (!this.doc || this.me.elo > MINELO || this.me.w + this.me.l) return; try { await this.ladder.doc('ladder/' + this.uid).delete(); } catch (e) { setTimeout(() => this.unpost(), 30000); } }); },
  /* For testing: a save with everything bought, cleared and unlocked. test: marks it, so its rating stays off the shared leaderboard. */
  maxed() {
    const all = Object.fromEntries(NODES.map(q => [q.id, q.ranks])), each = f => Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, f(t)])), army = [0, 2, 2, 4, 4, 3, 1], stat = {};
    for (const a of ALLAWARDS) try { a.f(new Proxy({}, { get: (_, k) => { if (typeof k === 'string') stat[k] = Math.max(stat[k] || 0, a.goal); return 0; } }), FRESH()); } catch (e) {}
    return this.clean({ ...FRESH(), test: 1, nick: this.me.nick, eq: this.me.eq, sights: this.me.sights, kos: this.me.kos, tut: 1, coins: 1e6, gems: 1e5, army, field: fieldOf(army), auto: each(() => 1), arms: each(() => 1), troops: each(t => grown(t, all)), spare: each(t => grown(t + ALT, all)), stat, got: ALLAWARDS.map(a => a.id), stars: Array(500).fill(3), sky: '3'.repeat(500), asc: { n: 10, c: 99, b: Object.fromEntries(BLESS.map(q => [q.id, q.cost.length])) }, daily: { wins: 30, top: 30 }, endless: { best: 50, by: each(() => 50) }, trial: '7'.repeat(50), elo: 2600, best: 2600, w: 100,
      own: Object.keys(SHOP).flatMap(k => Object.keys(SHOP[k].items).filter(i => SHOP[k].items[i].p).flatMap(i => PERPIECE[k] ? [1, 2, 3, 4, 5, 6].map(t => this.tag(k, i, t)) : [this.tag(k, i)])) });
  },
  /* Carry on from another save. The one it replaces is kept once in this browser. */
  adopt(o) { const b = this.before(); if (!this.me.test || !b || b.test || b.t === o.t) try { localStorage.setItem('duelchess.before', JSON.stringify(this.me)); } catch (e) {} /* a test save never pushes out the real one that is being kept */ const { owner, base } = this.me; this.me = Object.assign(o, { owner, base }); this.save(); this.flush(); this.post(); },
  /* Saved on this computer at once. The copy that follows you to other computers goes up a little later, so a round of shopping is one upload. */
  save() { this.me.t = Date.now(); this.away?.save(); this.local(); if (this.doc) this.soon = this.soon || setTimeout(() => this.flush(), 12000); this.changed(); },
  flush() { if (!this.soon) return; clearTimeout(this.soon); this.soon = 0; this.push(); },
  /* t: which kind of piece, for the things that are bought piece by piece. */
  tag(k, i, t) { return k + '.' + i + (PERPIECE[k] ? '.' + t : ''); },
  has(k, i, t) { return !SHOP[k].items[i].p || this.me.own.includes(this.tag(k, i, t)); },
  tagged(k, i, t) { const p = SHOP[k].items[i].p; return SHOP[k].gold ? Math.round(p * SCOPEGOLD[t] / 5) * 5 : p; },
  buy(k, i, t) { const p = this.tagged(k, i, t), purse = SHOP[k].gold ? 'coins' : 'gems'; if (this.has(k, i, t) || this.me[purse] < p) return false; this.me[purse] -= p; this.me.own.push(this.tag(k, i, t)); this.equip(k, i, t); return true; },
  equip(k, i, t) { if (!this.has(k, i, t)) return; if (k === 'sight') this.me.sights[t] = i; else if (k === 'ko') this.me.kos[t] = i; else this.me.eq[k] = i; this.save(); },
  worn(k, t) { return k === 'sight' ? this.me.sights[t] || 'iron' : k === 'ko' ? this.me.kos[t] || 'shatter' : this.me.eq[k]; },
  get look() { return { ...this.me.eq, kos: this.me.kos }; },
  /* The campaign army. Everyone starts with three pawns beside the king, and buys the rest. */
  muster(a) { if (!Array.isArray(a)) return [...START]; let left = ARMYMAX; const o = [0, 0, 0, 0, 0, 0, 1]; for (const t of [5, 4, 3, 2, 1]) { o[t] = Math.max(0, Math.min(MOST[t], left, Math.floor(+a[t] || 0))); left -= o[t]; } return left === ARMYMAX ? [...START] : o; },
  get size() { return this.me.army.slice(1, 6).reduce((a, b) => a + b); },
  /* Each further piece of a kind costs much more than the last. */
  worth(t, n) { return Math.round([0, 30, 130, 140, 220, 480][t] * [0, 1.28, 1.7, 1.7, 1.7, 1.9][t] ** n / 5) * 5; },
  cost(t) { const n = this.me.army[t]; return n >= MOST[t] || this.size >= this.cap || (this.away && !this.away.has(t)) ? 0 : this.worth(t, n); },
  recruit(t) { // gives the square the new piece lands on
    const p = this.cost(t), F = this.me.field; if (!p || !this.can(p)) return -1; this.me.coins -= p; const want = [[], [8, 15, 12, 11, 13, 9, 14, 10], [1, 6], [2, 5], [0, 7], [3]][t], rest = t === 1 ? [16, 23, 19, 20] : [3, 2, 5, 1, 6, 0, 7, 10, 14, 13, 9, 11, 12, 15, 8], at = [...want, ...rest, ...F.keys()].find(q => !F[q]); F[at] = t; this.me.army = countOf(F); this.save(); return at; },
  move(a, b) { const F = this.me.field; [F[a], F[b]] = [F[b], F[a]]; this.away?.moved(a, b); this.save(); },
  arrange() { const was = this.me.field; this.me.field = fieldOf(this.me.army); this.away?.tidy(was); this.save(); },
  refund(t) { return Math.round(this.worth(t, this.me.army[t] - 1) / 2); },
  dismiss(q) { const F = this.me.field, t = F[q]; if (!t || t === 6 || this.size < 2) return 0; const p = this.refund(t); F[q] = 0; this.away?.gone(q); this.me.army = countOf(F); this.me.coins += p; this.save(); return t; },
  /* Gold pays for troop levels, gems for looks. */
  can(p) { return this.me.coins >= p; },
  /* The upgrade tree of a kind of piece: what the next step of a circle costs (0 when it is full or still locked), buying it, how many can be paid for now, and starting the tree over for most of its gold. */
  price(t, id) { const q = this.me.troops[t]; return treeOpen(q, id) && !this.away?.why(t, id) ? Ascend.price(stepCost(keyOf(t, q), id, q.n[id] || 0)) : 0; },
  upgrade(t, id) { const p = this.price(t, id), q = this.me.troops[t]; if (!p || !this.can(p)) return false; this.me.coins -= p; this.me.troops[t] = grown(keyOf(t, q), { ...q.n, [id]: (q.n[id] || 0) + 1 }); this.save(); return true; },
  /* The second weapon: bought once, then swapped freely. Each weapon keeps the tree that was grown for it. */
  buyArm(t) { const p = ARMS[t].price; if (this.me.arms[t] || !this.can(p)) return false; this.me.coins -= p; this.me.arms[t] = 1; this.me.spare[t] = grown(t + ALT); this.swap(t); return true; },
  swap(t) { const M = this.me; if (!M.arms[t] || !M.spare[t]) return false; [M.troops[t], M.spare[t]] = [M.spare[t], M.troops[t]]; this.save(); return true; },
  ready(t) { return NODES.filter(q => { const p = this.price(t, q.id); return p && this.can(p); }).length; },
  prune(t, ask) { const keep = Ascend.rank('auto'), p = Math.floor((treeSpent(keyOf(t, this.me.troops[t]), this.me.troops[t].n) * (1 - .05 * Ascend.rank('thrift')) + (this.me.auto[t] && !keep ? AUTOGOLD[t] : 0)) * .8); if (!ask && p) { this.me.coins += p; this.me.troops[t] = grown(keyOf(t, this.me.troops[t])); if (!keep) delete this.me.auto[t]; this.save(); } return p; },
  /* Auto fire: without it a click is one shot, or a short burst from the fast guns. */
  autoCost(t) { return this.me.auto[t] ? 0 : AUTOGOLD[t]; },
  buyAuto(t) { const p = this.autoCost(t); if (!p || !this.can(p)) return false; this.me.coins -= p; this.me.auto[t] = 1; this.save(); return true; },
  /* A rated result. Also puts the new rating on the shared leaderboard, when there is one. */
  rated(foe, w) { const M = this.me, d = eloGain(M.elo, foe, w); M.elo = Math.min(4000, M.elo + d); M.best = Math.max(M.best, M.elo); if (w === 1) M.w++; else if (!w) M.l++; M.pend = 0; this.save(); this.post(); return d; },
  post() { return this.posting = (this.posting || Promise.resolve()).then(async () => { const M = this.me; clearTimeout(this.repost); if (!this.doc || M.test || !(M.elo > MINELO || M.w + M.l)) return; try { await this.ladder.doc('ladder/' + this.uid).set({ nick: M.nick || 'Player', elo: M.elo, w: M.w, l: M.l, look: this.look }); } catch (e) { this.repost = setTimeout(() => this.post(), 30000); } }); },
  async top() { if (!this.ladder) return null; if (this.topAt && Date.now() - this.topAt < 180000) return this.topL; try { const s = await this.ladder.collection('ladder').orderBy('elo', 'desc').limit(50).get(); this.topAt = Date.now(); return this.topL = s.docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { return this.topL || null; } },
  earn(n, g = 0) { this.me.coins += n; this.me.gems += g; this.save(); }
};
Wallet.load(); addEventListener('storage', e => { if (e.key !== 'duelchess.wallet' || !e.newValue) return; try { const o = Wallet.clean(JSON.parse(e.newValue)); if (o.t > Wallet.me.t && o.owner === Wallet.me.owner) { Wallet.aside(); Wallet.me = o; Wallet.changed(); } } catch (x) {} }); addEventListener('pagehide', () => Wallet.flush()); document.addEventListener('visibilitychange', () => { if (document.hidden) Wallet.flush(); else Wallet.again(); });
