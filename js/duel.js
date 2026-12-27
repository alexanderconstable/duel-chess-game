/* Duel rules: one gun per piece, the hall's cover, the fight simulation and the fighter AI. No rendering here, so it can be run headless for balancing.
   Fighters aim for themselves: a shot leaves from the eyes and goes exactly where they look, give or take the gun's spread. */
const LOADOUT = {
  1: { name: 'Pawn', note: 'The weakest gun on the board, but the smallest target. Stay behind cover and pick your moment.', hp: 99, spd: 8, rad: .6, scale: 1.65, tall: 1.68, gun: { name: 'Pocket pistol', dmg: 12.7, rate: 2.6, n: 1, spread: .014, speed: 62, size: .1 } },
  2: { name: 'Knight', note: 'The fastest runner. Sprays light bullets while circling.', hp: 124, spd: 10, rad: .7, scale: 1.8, tall: 2.16, gun: { name: 'Submachine gun', dmg: 6.2, rate: 8, n: 1, spread: .03, speed: 64, size: .1 } },
  3: { name: 'Bishop', note: 'A sniper. Every shot hurts, even across the hall, so give it a good scope.', hp: 98, spd: 8, rad: .6, scale: 1.6, tall: 2.18, gun: { name: 'Marksman rifle', dmg: 55, rate: .7, n: 1, spread: .02, speed: 140, size: .12 } },
  4: { name: 'Rook', note: 'A walking tower. Deadly up close, where every pellet lands.', hp: 172, spd: 7.6, rad: .95, scale: 2.2, tall: 2.33, gun: { name: 'Drum shotgun', dmg: 7, rate: 1.9, n: 8, spread: .055, speed: 58, size: .1 } },
  5: { name: 'Queen', note: 'Second only to the King. A constant stream of plasma.', hp: 188, spd: 9.2, rad: .65, scale: 1.55, tall: 2.4, gun: { name: 'Plasma minigun', dmg: 6.4, rate: 11, n: 1, spread: .024, speed: 68, size: .16 } },
  6: { name: 'King', note: 'The strongest fighter on the board, and stronger still for every piece standing with it. But lose this one and you lose the game.', hp: 265, spd: 8.8, rad: .7, scale: 1.7, tall: 3.09, gun: { name: 'Royal autocannon', dmg: 8.6, rate: 3.6, n: 2, spread: .017, speed: 80, size: .18 } }
};
const PACE = .78; for (const t in LOADOUT) LOADOUT[t].spd *= PACE; // how fast everyone runs, helpers included: one number for all, so the quick stay quicker than the slow
const dps = g => g.dmg * g.n * g.rate, EYE = .8, HEADSHOT = 1.5; // eye height, as a share of a fighter's height
/* What a bullet can hit: each piece cut into slices, measured from its model, so a shot past a thin waist misses and one at a wide base lands. Sizes are the model's own; a fighter's scale makes them life size.
   [from, to, radius] is a round slice. [from, to, half the width, back, front] is a flat one, for the horse's head and the king's cross, and turns with the fighter. Hands, guns and anything worn count for nothing, so looks never change a fight. */
const FOOT = [[0, .1, .385], [.1, .2, .33]];
const SHAPE = [null,
  { head: .69, b: [...FOOT, [.2, .26, .26], [.26, .36, .185], [.36, .56, .13], [.56, .69, .21], [.69, .79, .185], [.79, .875, .275], [.875, .97, .19], [.97, 1.045, .1]] },
  { head: .64, b: [...FOOT, [.2, .32, .3], [.32, .48, .115, -.335, .21], [.48, .64, .12, -.335, .38], [.64, .76, .12, -.335, .38], [.76, .9, .125, -.27, .29], [.9, 1.02, .11, -.21, .17], [1.02, 1.2, .11, -.13, .04]] },
  { head: .92, b: [...FOOT, [.2, .26, .26], [.26, .36, .185], [.36, .56, .13], [.56, .8, .112], [.8, .92, .21], [.92, 1.18, .172], [1.18, 1.3, .12], [1.3, 1.38, .045]] },
  { head: .72, b: [...FOOT, [.2, .28, .285], [.28, .66, .235], [.66, .72, .28], [.72, 1.06, .32]] },
  { head: 1.09, b: [...FOOT, [.2, .28, .27], [.28, .4, .2], [.4, .52, .148], [.52, .96, .12], [.96, 1.09, .215], [1.09, 1.22, .145], [1.22, 1.32, .18], [1.32, 1.47, .23], [1.47, 1.52, .05]] },
  { head: 1.16, b: [...FOOT, [.2, .28, .27], [.28, .4, .215], [.4, .6, .165], [.6, 1.04, .14], [1.04, 1.16, .245], [1.16, 1.32, .165], [1.32, 1.46, .21], [1.46, 1.54, .23], [1.54, 1.6, .08], [1.6, 1.8, .09, -.03, .03]] }];
/* How each piece moves when it runs: how fast it steps and how high it hops, in its own size. TILT: how far it leans into a run. Both the picture and the slices above follow these. */
const GAIT = [0, 12, 9, 7, 6.5, 8, 7.5], HOP = [0, .17, .3, .07, .11, .1, .12], TILT = .22;
/* Troop levels: each level adds health and damage, every tenth an ability from skills.js. */
/* A troop has four levels of its own: w weapon, h health, a armor, s ability. A plain number means all four are the same. Its overall level is their average. */
const TRACKS = { w: 'Weapon', h: 'Health', a: 'Armor', s: 'Ability' }, levelOf = x => typeof x === 'number' ? x : x ? x.foe || Math.floor((x.w + x.h + x.a + x.s) / 4) : 1, tracksOf = x => typeof x === 'object' && x ? x : { w: x || 1, h: x || 1, a: x || 1, s: x || 1 };
const MAXLV = 100, HPUP = .006, DMGUP = .006, ARMUP = .0018, NONE = { p: {}, a: [null, null, null] };
/* A computer's troop with its second weapon is { foe: level, alt: 1 }; see arms.js. */
/* The computer's troops have one level for everything, but their abilities come later than yours can, and they never get their last power. */
const foeSkill = l => Math.max(0, Math.floor(l < 40 ? l - 10 : l < 100 ? 30 + (l - 40) * .42 : 55 + (l - 100) * .5));
/* The royal court: a king draws strength from every other piece still standing on its side, so its army has to fall before it does. */
const COURT_HP = .03, COURT_DMG = .015, courtOf = (b, side) => { let n = 0; for (let s = 0; s < 128; s++) if (!(s & 0x88) && b[s] && b[s] !== 7 && b[s] >> 3 === side && (b[s] & 7) !== 6) n++; return n; };
const twice = () => typeof Wallet !== 'undefined' && Wallet.away ? 2 : 1; // in Spring there are few levels, so each counts double
const troop = (t, lv = 1, court = 0) => {
  const plain = typeof lv === 'number' ? lv : lv?.foe, q = plain ? { ...tracksOf(plain), s: foeSkill(plain), alt: lv.alt, x: lv.x } : tracksOf(lv), U = twice(), B = LOADOUT[t], W = q.alt && ARMS[t], key = W ? t + ALT : t, L = W ? { ...B, gun: W.gun, note: W.note } : B, K = q.s < 1 ? { p: {}, a: NONE.a } : skillsOf(key, q.s, q.k), p = K.p, X = q.x || {}, C = t === 6 ? court : 0, dm = (1 + DMGUP * U * (q.w - 1)) * (1 + COURT_DMG * C) * (1 + (q.bl?.d || 0)); /* bl: blessings, see ascend.js */
  for (const k in X) p[k] = (p[k] || 0) + X[k]; for (const k in W?.fx) p[k] = (p[k] || 0) + W.fx[k]; return { ...L, key, alt: W ? 1 : 0, near: W?.near || 0, dm, spark: !!q.bl?.spark, court: C, ab: p, act: K.a, arm: ARMUP * U * (q.a - 1), hp: Math.round(L.hp * (1 + HPUP * U * (q.h - 1)) * (1 + (p.hp || 0)) * (1 + COURT_HP * C) * (1 + (q.bl?.h || 0))), spd: L.spd * (1 + (p.spd || 0)), gun: { ...L.gun, dmg: L.gun.dmg * dm, rate: L.gun.rate * (1 + (p.rate || 0)), n: L.gun.n + (p.pellets || 0) } };
};
/* On the board the piece that attacks does a little more damage. EDGE is what that is worth, in log-odds: an even fight becomes 55 to 45. */
const ATTACK = .07, EDGE = .2;
/* Chance that the attacking row piece beats the defending column piece when both are equally skilled and the same level. The numbers were measured over simulated duels without the edge, which is added below. */
const ODDS = [[],
  [0, .50, .22, .09, .05, .01, .01],
  [0, .78, .50, .22, .15, .01, .01],
  [0, .91, .78, .50, .48, .25, .10],
  [0, .95, .85, .52, .50, .16, .05],
  [0, .99, .99, .75, .84, .50, .18],
  [0, .99, .99, .90, .95, .82, .50]].map(r => r.map(p => p && 1 / (1 + (1 - p) / p * Math.exp(-EDGE))));
const LVEDGE = .075; // how far one troop level shifts the odds (log-odds). What a king's court is worth is in chess.js, which counts the pieces
const levelOdds = (a, d, la = 1, ld = 1) => { la = levelOf(la); ld = levelOf(ld); const p = Math.max(.01, Math.min(.99, ODDS[a][d])); return la === ld ? ODDS[a][d] : 1 / (1 + (1 - p) / p * Math.exp(-LVEDGE * twice() * (la - ld))); };

const ROOM = 39, SPAWN = 33, NEAR = 18, DUEL_TIME = 90, DASH_CD = 1.8, DASH_LEN = .22, VEIL = .75; // half size of the walkable floor. VEIL: how long the queen is unseen after a blink; shooting does not end it
const STEP = .55, GRAV = 26, CLIMB = 5, LEAPV = 12, HIGH = .15; // the highest step a fighter walks up, falling, climbing, the knight's jump, and the extra damage from above
/* Leaning: the head and shoulders go out sideways while the base stays put. f.lean runs from -1 (left) to 1 (right), and f.lx, f.lz is how far the eyes have moved.
   Shots leave from the moved eyes, and bullets hit the body where it leans to. leanAt: how much of that a point at some height moves, as a share of the body's height. */
const LEANT = 7, LEANOUT = .3, LEANSLOW = .3, leanAt = h => .35 + .65 * Math.min(1.1, h / EYE), leanBy = f => f.s.rad + LEANOUT;
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
const NOINPUT = { mx: 0, mz: 0 };

/* ---------- cover: [kind, x, z, half width, half depth, height]. Each half is mirrored through the centre so neither side has an edge. ---------- */
const HALF_MAPS = [
  [['shelf', 0, 11, 3.4, .55, 3.4], ['column', 12, 12, 1, 1, 14], ['column', -12, 12, 1, 1, 14], ['crate', 8.5, 6.5, 1.1, 1.1, 2.2], ['crate', 10.6, 7.2, .9, .9, 1.25], ['statue4', -8, 4.5, 1.35, 1.35, 5], ['bench', -5.5, 16.5, 2.3, .55, 1.15], ['bench', 6, 17, 2.3, .55, 1.15], ['tipped', 17, 16, .35, 2, 1.9], ['shelf', -20, 11, .55, 3.4, 3.4], ['barrel', -16.5, 19.5, .75, .75, 1.4], ['barrel', -15, 20.6, .75, .75, 1.4], ['barrel', 21, 4, .75, .75, 1.4], ['crate', 22, 21, 1.2, 1.2, 2.4], ['statue2', 21.5, 9.5, 1.35, 1.35, 5.2], ['ruin', -15.5, 1.5, .5, 2.4, 2.5]],
  [['shelf', 0, 10, 4.6, .55, 3.4], ['shelf', -10, 8, .55, 3.6, 3.4], ['shelf', 10, 8, .55, 3.6, 3.4], ['column', -17, 14, 1, 1, 14], ['column', 17, 14, 1, 1, 14], ['shelf', -6, 17, 3, .55, 3.4], ['tipped', 5, 16.5, 2, .35, 1.9], ['statue3', 14.5, 3, 1.35, 1.35, 5.6], ['crate', -16, 4, 1.1, 1.1, 2.2], ['bench', -21.5, 7.5, .55, 2.3, 1.15], ['bench', 22, 9, .55, 2.3, 1.15], ['barrel', 12, 19, .75, .75, 1.4], ['barrel', 13.7, 19.4, .75, .75, 1.4], ['crate', -14, 21.5, 1.2, 1.2, 1.3], ['crate', 23, 21, 1.2, 1.2, 2.4]],
  [['ruin', 3, 10, 3.2, .5, 2.6], ['ruin', -6.6, 12.5, .5, 2.6, 2.6], ['column', 9, 14, 1, 1, 14], ['column', -14, 8, 1, 1, 14], ['ruin', 13, 7, .5, 3, 2.6], ['crate', 6, 4.5, 1.1, 1.1, 1.25], ['crate', -9, 5.5, 1.1, 1.1, 2.2], ['statue6', -19.5, 15, 1.4, 1.4, 6], ['statue5', 19.5, 14, 1.35, 1.35, 5.6], ['bench', 0, 17.5, 2.6, .55, 1.15], ['barrel', -13, 18.5, .75, .75, 1.4], ['barrel', 14, 21, .75, .75, 1.4], ['tipped', -21, 5, .35, 2, 1.9], ['tipped', 21, 6, .35, 2, 1.9], ['crate', -7, 21, 1.1, 1.1, 1.3]]
];
HALF_MAPS.push( // a warehouse of crates, a colonnade, and last an empty hall that only one twist uses
  [['crate', -4, 8, 1.2, 1.2, 2.4], ['crate', 4.5, 9, 1.2, 1.2, 2.4], ['crate', 0, 13, 1.1, 1.1, 1.3], ['crate', 10, 5, 1.2, 1.2, 2.4], ['crate', -11, 6, 1.1, 1.1, 1.3], ['barrel', -8.9, 6.5, .75, .75, 1.4], ['crate', 12, 13, 1.2, 1.2, 2.4], ['crate', -13, 14, 1.2, 1.2, 2.4], ['tipped', 0, 17.5, 2, .35, 1.9], ['column', 18, 9, 1, 1, 14], ['column', -18, 9, 1, 1, 14], ['crate', 21.5, 17, 1.2, 1.2, 2.4], ['barrel', 7, 17, .75, .75, 1.4], ['barrel', -7, 18, .75, .75, 1.4], ['crate', -22, 20, 1.1, 1.1, 1.3], ['tipped', 22, 3, .35, 2, 1.9]],
  [['column', -7, 8, 1, 1, 14], ['column', 7, 8, 1, 1, 14], ['column', -7, 16, 1, 1, 14], ['column', 7, 16, 1, 1, 14], ['column', 0, 12, 1, 1, 14], ['statue5', -14, 12, 1.35, 1.35, 5.6], ['statue2', 14, 12, 1.35, 1.35, 5.2], ['bench', 0, 6.5, 2.3, .55, 1.15], ['bench', -14, 4, .55, 2.3, 1.15], ['ruin', 20, 6, .5, 2.6, 2.5], ['ruin', -20.5, 9, .5, 2.6, 2.5], ['bench', 12, 19.5, 2.3, .55, 1.15], ['bench', -12, 20, 2.3, .55, 1.15], ['barrel', 22, 21, .75, .75, 1.4]],
  []);
const PLAYMAPS = HALF_MAPS.length - 1;
/* The hall grew, so the old layouts are spread out and the new space round them gets cover of its own. */
const OUTER = [
  [['planter', 31, 9, 1.5, 1.5, 1.5], ['sofa', -31, 14, .75, 2.4, 1.3], ['column', 32, 27, 1, 1, 14], ['column', -32, 27, 1, 1, 14], ['shelf', 13, 30, 3.4, .55, 3.4], ['planter', -13, 31, 1.5, 1.5, 1.5], ['crate', -36, 34, 1.2, 1.2, 2.4], ['sofa', 34, 19, .75, 2.4, 1.3]],
  [['shelf', 31, 4, .55, 3.4, 3.4], ['planter', -30, 21, 1.5, 1.5, 1.5], ['sofa', 12, 31, 2.4, .75, 1.3], ['statue4', -13, 32, 1.35, 1.35, 5], ['column', 32, 28, 1, 1, 14], ['column', -33, 32, 1, 1, 14], ['sofa', -35, 10, .75, 2.4, 1.3]],
  [['ruin', 31, 14, .5, 3, 2.6], ['ruin', -31, 26, 3, .5, 2.6], ['planter', 14, 31, 1.5, 1.5, 1.5], ['planter', -34, 12, 1.5, 1.5, 1.5], ['barrel', 34, 32, .75, .75, 1.4], ['barrel', 32.5, 33, .75, .75, 1.4], ['column', -14, 31, 1, 1, 14], ['sofa', 35, 3, .75, 2.4, 1.3]],
  [['crate', 31, 7, 1.2, 1.2, 2.4], ['crate', 33.2, 9, 1, 1, 1.25], ['crate', -31, 17, 1.2, 1.2, 2.4], ['crate', 13, 31, 1.2, 1.2, 2.4], ['barrel', 15, 30.4, .75, .75, 1.4], ['tipped', -13, 31, 2, .35, 1.9], ['crate', 34, 28, 1.2, 1.2, 2.4], ['barrel', -35, 33, .75, .75, 1.4], ['shelf', -35, 6, .55, 3.4, 3.4]],
  [['column', 29, 14, 1, 1, 14], ['column', -29, 14, 1, 1, 14], ['column', 29, 28, 1, 1, 14], ['column', -29, 28, 1, 1, 14], ['planter', 14, 31.5, 1.5, 1.5, 1.5], ['sofa', -14, 32, 2.4, .75, 1.3], ['statue3', 35, 21, 1.35, 1.35, 5.6], ['planter', -35, 5, 1.5, 1.5, 1.5]],
  []];
HALF_MAPS.forEach((m, i) => { m.forEach(c => { c[1] = +(c[1] * 1.26).toFixed(2); c[2] = +(c[2] * 1.26).toFixed(2); }); m.push(...OUTER[i]); });
/* Campaign twists on a fight. They always touch both fighters alike. */
const MODS = {
  ice: { n: 'Slippery floor', t: 'Everyone slides, so turn and stop early.' }, fog: { n: 'Fog in the hall', t: 'You only see a short way ahead.' }, dark: { n: 'Lights out', t: 'The lamps are nearly dead. Look for glowing eyes.' }, glass: { n: 'Glass bones', t: 'Everyone has half their health.' },
  heads: { n: 'Headhunters', t: 'Headshots hurt far more, body shots far less.' }, swift: { n: 'Fast feet', t: 'Everyone runs a third faster.' }, slug: { n: 'Slow bullets', t: 'Bullets crawl. Step aside, and aim well ahead.' }, vamp: { n: 'Blood thirst', t: 'Every hit heals the one who landed it.' },
  hail: { n: 'Falling rocks', t: 'Rocks drop from the ceiling. Stay out of the red rings.' }, open: { n: 'Nowhere to hide', t: 'The hall has no cover except the table.' }, quiet: { n: 'No abilities', t: 'Special abilities do not work here.' }, charge: { n: 'Overcharged', t: 'Abilities charge twice as fast.' }
};
const modded = (s, m) => m === 'glass' ? { ...s, hp: Math.round(s.hp / 2) } : m === 'swift' ? { ...s, spd: s.spd * 1.33 } : m === 'slug' ? { ...s, gun: { ...s.gun, speed: s.gun.speed * .4 } } : m === 'vamp' ? { ...s, ab: { ...s.ab, steal: (s.ab.steal || 0) + .3 } } : m === 'quiet' ? { ...s, ab: {}, act: [null, null, null] } : s;
/* High ground. Every piece of it is a solid box whose top can be stood on, so one floor height is enough for each spot. deck: a platform. up: stairs from its face at (x, z) down towards (nx, nz).
   ladder: on a face, from height b to h; walk into it to climb. rail: a low wall along an edge. crate and planter here stand on a platform of height b. Mirrored like the rest. */
const HEIGHTS = [
  { deck: [[33.8, 15, 5.8, 9, 2.8]], up: [[33.8, 24, 0, 1, 2.2, 2.8]], ladder: [[28, 9.5, -1, 0, 2.8]], rail: [[28.15, 7.1, .15, 1.1, 2.8], [28.15, 16.2, .15, 4.8, 2.8], [30, 6.15, 2, .15, 2.8]], top: [['crate', 34, 17.5, 1.1, 1.1, 1.3, 2.8], ['planter', 37, 8.5, 1.2, 1.2, 1.5, 2.8]] }, // galleries along the walls
  { deck: [[0, 20.5, 9, 3.2, 2.5]], up: [[9, 20.5, 1, 0, 2, 2.5]], ladder: [[-6, 17.3, 0, -1, 2.5]], rail: [[-8.2, 17.45, .8, .15, 2.5], [0, 17.45, 4.6, .15, 2.5]], top: [['crate', 1, 21.5, 1, 1, 1.3, 2.5]] }, // a stage across the middle
  { deck: [[24, 0, 7, 7.5, 1.3], [27.5, 3, 3.5, 4.5, 3]], up: [[20.5, -7.5, 0, -1, 2.2, 1.3], [17, 4, -1, 0, 2, 1.3], [24, 1, -1, 0, 1.6, 3, 1.3]], ladder: [[27.5, 7.5, 0, 1, 3]], rail: [[24.15, 5, .15, 2.2, 3], [30.85, 3, .15, 3.6, 3], [17.15, -3.5, .15, 2.6, 1.3]], top: [['crate', 27.5, -4.6, 1.1, 1.1, 1.5, 1.3]], stone: 1 }, // a ruin in two tiers
  { deck: [[22, 11, 6.5, 2.8, 2.6], [25.6, 11, 2.9, 2.8, 4.8], [-24, 25, 3, 6, 2.6]], up: [[15.5, 11, -1, 0, 1.8, 2.6]], ladder: [[22.7, 11, -1, 0, 4.8, 2.6], [20, 8.2, 0, -1, 2.6], [-21, 25, 1, 0, 2.6], [28.5, 11, 1, 0, 4.8]], rail: [], top: [['crate', -24.4, 21.4, 1, 1, 1.3, 2.6]], cargo: 1 }, // stacked containers
  { deck: [[20.5, 21, 9.5, 2.6, 2.7], [27.4, 11, 2.6, 7.4, 2.7]], up: [[11, 21, -1, 0, 2, 2.7]], ladder: [[27.4, 3.6, 0, -1, 2.7], [21, 23.6, 0, 1, 2.7]], rail: [[17.6, 18.55, 5.6, .15, 2.7], [24.95, 10.5, .15, 4.6, 2.7]], top: [['planter', 28, 21.5, 1.1, 1.1, 1.5, 2.7]] }, // a walkway round a corner
  null];
const LADDERS = HEIGHTS.map(H => H ? H.ladder.flatMap(([x, z, nx, nz, h, b = 0]) => [{ x, z, nx, nz, h, b }, { x: -x, z: -z, nx: -nx, nz: -nz, h, b }]) : []);
const rise = (H, m) => { // the boxes of one hall's high ground
  const look = H.stone ? 'stone' : H.cargo ? 'cargo' : 'wood', L = []; for (const [x, z, w, d, h] of H.deck) L.push({ kind: 'deck', x, z, w, d, h, walk: 1, look });
  for (const [x, z, nx, nz, half, h, b = 0] of H.up) { const n = Math.ceil((h - b) / .46 - .01); for (let i = 1; i < n; i++) { const o = (n - i - .5) * .9; L.push({ kind: 'step', x: x + nx * o, z: z + nz * o, w: nx ? .45 : half, d: nx ? half : .45, h: b + (h - b) * i / n, walk: 1, look }); } }
  for (const [x, z, w, d, h] of H.rail) L.push({ kind: 'rail', x, z, w, d, h: h + .85, b: h, look }); for (const [kind, x, z, w, d, h, b] of H.top) L.push({ kind, x, z, w, d, h: h + b, b });
  return L.map(c => m ? { ...c, x: -c.x, z: -c.z } : c);
};
const MAPS = HALF_MAPS.map((h, i) => {
  const H = HEIGHTS[i], up = H ? [...rise(H), ...rise(H, true)] : [], L = LADDERS[i], clear = c => !up.some(u => u.walk && Math.abs(u.x - c.x) < u.w + c.w + 1.7 && Math.abs(u.z - c.z) < u.d + c.d + 1.7) && !L.some(l => Math.hypot(l.x + l.nx * 1.5 - c.x, l.z + l.nz * 1.5 - c.z) < 2.6 + Math.max(c.w, c.d));
  return [{ kind: 'table', x: 0, z: 0, w: 2.35, d: 2.35, h: 1.3 }, ...h.flatMap(c => [c, [c[0], -c[1], -c[2], c[3], c[4], c[5]]]).map(([kind, x, z, w, d, h]) => ({ kind, x, z, w, d, h })).filter(clear), ...up];
});
/* What can be shot to pieces, and how much it takes. Columns, platforms and the chess table never break. A barrel goes up with a bang that hurts both sides. */
const TOUGH = { barrel: 20, tipped: 48, crate: 60, sofa: 65, rail: 65, planter: 75, shelf: 95, bench: 120, statue2: 140, statue3: 140, statue4: 140, statue5: 140, statue6: 140, ruin: 150, raised: 150 }, BANG = { r: 5, dmg: 34 };
/* Where along the segment does it first enter a box? 2 if it misses. */
function enter(c, x, y, z, dx, dy, dz) {
  let t0 = 0, t1 = 1;
  let u, v; // each axis in turn, written out because bullets call this a lot
  if (Math.abs(dx) < 1e-9) { if (Math.abs(x - c.x) > c.w) return 2; } else { u = (c.x - c.w - x) / dx; v = (c.x + c.w - x) / dx; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return 2; }
  if (Math.abs(dz) < 1e-9) { if (Math.abs(z - c.z) > c.d) return 2; } else { u = (c.z - c.d - z) / dz; v = (c.z + c.d - z) / dz; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return 2; }
  if (Math.abs(dy) < 1e-9) { if (y > c.h) return 2; } else { u = -y / dy; v = (c.h - y) / dy; if (u > v) { const q = u; u = v; v = q; } if (u > t0) t0 = u; if (v < t1) t1 = v; if (t0 > t1) return 2; }
  return t0;
}
/* Grid of the walkable floor, so the computer can find its way round the cover. */
const CELL = 1.4, NN = Math.floor(ROOM * 2 / CELL), cellOf = v => Math.max(0, Math.min(NN - 1, Math.floor((v + ROOM) / CELL))), mid = i => (i + .5) * CELL - ROOM;
const DIRS = [1, -1, NN, -NN], gapTo = (c, x, z) => Math.hypot(Math.max(0, Math.abs(x - c.x) - c.w), Math.max(0, Math.abs(z - c.z) - c.d));
/* Height of the ground under a point for someone whose feet are at y: they can step up a little, or drop. */
const ground = (list, x, z, y, reach = .5) => { let g = 0; for (const c of list) if (c.h > g && c.h <= y + STEP && Math.abs(x - c.x) < c.w + reach && Math.abs(z - c.z) < c.d + reach) g = c.h; return g; };
/* For each hall: g cells nobody can stand in, H the floor's height, E which of the four neighbours can be walked to (dropping off an edge counts, climbing it does not), L ladders as links between cells, P cells on high ground. */
const NAVS = [];
/* map: a hall by number, or what is left of one during a fight: { map, list, from, hole }. Then only the ground round the hole is worked out again, on top of
   the map it was cut from: doing the whole hall over took long enough to drop frames every time something broke. */
function navOf(map) {
  if (map.list ? map.nav : NAVS[map]) return map.list ? map.nav : NAVS[map]; const cut = map.list ? map : null, m = cut ? cut.list : MAPS[map], old = cut?.from !== undefined ? navOf(cut.from) : null, o = cut?.hole; if (cut) map = cut.map; const copy = (k, T) => old ? old[k].slice() : new T(NN * NN), g = copy('g', Uint8Array), H = copy('H', Float32Array), E = copy('E', Uint8Array), P = [], near = old ? old.near.slice() : [];
  const q0 = old ? cellOf(o.x - o.w - 2.7) : 0, q1 = old ? cellOf(o.x + o.w + 2.7) : NN - 1, r0 = old ? cellOf(o.z - o.d - 2.7) : 0, r1 = old ? cellOf(o.z + o.d + 2.7) : NN - 1;
  for (let r = r0; r <= r1; r++) for (let q = q0; q <= q1; q++) { const c = r * NN + q, x = mid(q), z = mid(r), l = near[c] = m.filter(b => gapTo(b, x, z) < 2.6); let y = 0; for (const b of l) if (b.walk && b.h > y && gapTo(b, x, z) === 0) y = b.h; H[c] = y;
    if (Math.abs(x) > ROOM - 1 || Math.abs(z) > ROOM - 1 || l.some(b => b.h > y + STEP && gapTo(b, x, z) < (b.walk ? .7 : b.kind === 'rail' ? .55 : 1))) g[c] = 1; else g[c] = 0; }
  for (let c = 0; c < NN * NN; c++) if (!g[c] && H[c] > 1.8) P.push(c);
  for (let r = Math.max(0, r0 - 1); r <= Math.min(NN - 1, r1 + 1); r++) for (let q = Math.max(0, q0 - 1); q <= Math.min(NN - 1, q1 + 1); q++) { const c = r * NN + q; E[c] = 0; if (g[c]) continue; for (let k = 0; k < 4; k++) { const dq = [1, -1, 0, 0][k], dr = [0, 0, 1, -1][k], t = c + DIRS[k]; if (q + dq < 0 || q + dq >= NN || r + dr < 0 || r + dr >= NN || g[t]) continue; const l = near[c].concat(near[t]); let y = H[c], ok = true;
    for (let i = 1; i <= 10 && ok; i++) { const x = mid(q) + dq * CELL * i / 10, z = mid(r) + dr * CELL * i / 10; y = Math.max(ground(l, x, z, y, .4), y - .6); for (const b of l) if (b.walk && b.h > y + STEP && gapTo(b, x, z) < .7) { ok = false; break; } } if (ok && H[t] <= y + STEP + .1) E[c] |= 1 << k; } }
  const L = LADDERS[map].map(l => { const pick = (x, z, y) => { let b = -1, bd = 3; for (let c = 0; c < NN * NN; c++) if (!g[c] && Math.abs(H[c] - y) < .7) { const d = Math.hypot(mid(c % NN) - x, mid(Math.floor(c / NN)) - z); if (d < bd) { bd = d; b = c; } } return b; }; return { l, from: pick(l.x + l.nx * 1.4, l.z + l.nz * 1.4, l.b), to: pick(l.x - l.nx * 1.4, l.z - l.nz * 1.4, l.h) }; }).filter(k => k.from >= 0 && k.to >= 0);
  const N = { g, H, E, L, P, near }; if (cut) cut.from = undefined; return cut ? cut.nav = N : NAVS[map] = N;
}
const QUEUE = new Int32Array(NN * NN * 4);
function field(map, x, z, D, y = 0) { // steps from every cell to a point
  const { g, H, E, L } = navOf(map); D.fill(9999); let h = 0, t = 0; const s = cellOf(z) * NN + cellOf(x), put = (c, n) => { if (D[c] > n && t < QUEUE.length) { D[c] = n; QUEUE[t++] = c; } };
  if (!g[s] && Math.abs(H[s] - y) < 1) put(s, 0); else { const q = s % NN, r = (s - q) / NN; for (let R = 1; R < 4 && !t; R++) for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) { const a = q + i, b = r + j, c = b * NN + a; if (a >= 0 && b >= 0 && a < NN && b < NN && !g[c] && H[c] <= y + STEP && H[c] > y - 1.2) put(c, R); } if (!t) put(s, 0); }
  while (h < t) { const c = QUEUE[h++], n = D[c] + 1; for (let k = 0; k < 4; k++) { const p = c - DIRS[k]; if (p >= 0 && p < NN * NN && E[p] & 1 << k) put(p, n); } for (const l of L) if (l.to === c) put(l.from, n + 3); }
}
/* Which way to walk to get closer to the point a field was made for: a unit vector, or null when there. */
function stepTo(map, D, f) {
  if (f.climb) return [-f.climb.nx, -f.climb.nz]; const { g, H, E, L } = navOf(map), q = cellOf(f.x), r = cellOf(f.z), c = r * NN + q, sure = !g[c] && Math.abs(H[c] - f.y) < .9; let b = sure ? D[c] : 9999, bx = 0, bz = 0; if (b > 9000) b = 9999;
  for (const l of L) { const k = l.l, off = (f.x - k.x) * k.nz - (f.z - k.z) * k.nx, out = (f.x - k.x) * k.nx + (f.z - k.z) * k.nz; if (l.from !== c && !(out > 0 && out < 2 && Math.abs(off) < 1 && Math.abs(f.y - k.b) < 1 && D[l.to] < D[l.from])) continue; if (D[l.to] + 3 >= b) continue; b = Math.min(D[l.to] + 3, D[l.from]); if (Math.abs(off) > .6) { bx = k.x + k.nx * 1.3 - f.x; bz = k.z + k.nz * 1.3 - f.z; } else { bx = -k.nx; bz = -k.nz; } }
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const x = q + i, z = r + j, n = z * NN + x; if ((!i && !j) || x < 0 || z < 0 || x >= NN || z >= NN || g[n]) continue; if (sure) { const kx = i > 0 ? 1 : 2, kz = j > 0 ? 4 : 8; if (i && j ? !(E[c] & kx && E[r * NN + x] & kz && E[c] & kz && E[z * NN + q] & kx) : !(E[c] & (i ? kx : kz))) continue; } else if (H[n] > f.y + STEP) continue; const v = D[n] + (i && j ? .3 : 0); if (v < b) { b = v; bx = mid(x) - f.x; bz = mid(z) - f.z; } }
  const l = Math.hypot(bx, bz); return l > .01 ? [bx / l, bz / l] : null;
}

class Duel {
  /* o: {edge: does attacking pay?, lv: [attacker level, defender level], court: [pieces standing with each, for kings], map} */
  constructor(attacker, defender, o = {}) {
    this.edge = o.edge ? ATTACK : 0; this.mod = o.mod || ''; this.map = this.mod === 'open' ? PLAYMAPS : (o.map || 0) % MAPS.length; this.cover = MAPS[this.map].map((c, n) => ({ ...c, n, hp: TOUGH[c.kind] || 0, max: TOUGH[c.kind] || 0 })); this.gone = []; this.nk = this.map; // this fight's own copy: powers add walls to it and shots break it
    const mk = (t, i) => { const s = modded(troop(t, o.lv?.[i], o.court?.[i]), this.mod); return { i, t, s, lv: levelOf(o.lv?.[i] || 1), hp: s.hp, max: s.hp, x: 0, y: 0, z: i ? -SPAWN : SPAWN, vx: 0, vy: 0, vz: 0, air: false, climb: null, a: i ? 0 : Math.PI, p: 0, mode: 'idle', mt: 0, cool: .4, dash: 0, inv: 0, dx: 0, dz: 0, kick: 0, hurt: 0, firing: false, scope: false, acd: s.act.map(a => a && !s.ab.master && !s.spark ? a.cd : 0), shield: s.ab.ward ? s.hp * s.ab.ward : 0, shieldT: s.ab.ward ? 999 : 0, buff: null, buffT: 0, cloak: 0, veil: 0, slow: 0, slowT: 0, mark: 0, markBy: 0, burn: 0, burnN: 0, burnD: 0, calm: 9, chase: 0, boost: 0, boostBy: 0, count: 0, heat: 0, rain: null, leap: null, saved: false, lean: 0, lx: 0, lz: 0, ph: 0 }; };
    this.f = [mk(attacker, 0), mk(defender, 1)]; this.t = 0; this.shots = []; this.ev = []; this.over = false; this.winner = -1; this.id = 0; this.bombs = []; this.strikes = []; this.guards = []; this.armHall(o.haz !== false); this.setBoss(o.boss); if (o.hp) this.f.forEach((f, i) => f.hp = Math.max(1, f.max * (o.hp[i] ?? 1)));
  }
  step(dt, inputs) {
    this.t += dt; if (this.past) this.remember();
    for (let i = 0; i < 2; i++) this.fighter(this.f[i], this.f[1 - i], inputs[i] || NOINPUT, dt);
    this.bullets(dt); this.extras(dt);
    if (!this.over && this.t >= DUEL_TIME) { const [a, b] = this.f; this.end(a.hp / a.max > b.hp / b.max ? 0 : 1, true); }
  }
  /* Online, the visitor sees everything a moment late. A shot that says how late (late, in seconds) is checked against where its target stood on the shooter's screen, so aiming well counts the same on both pages. Only the page that runs an online fight keeps the past. */
  remember() { const P = this.past; P.push({ at: this.t, f: this.f.map(f => ({ t: f.t, s: f.s, x: f.x, y: f.y, z: f.z, vx: f.vx, vz: f.vz, ph: f.ph, a: f.a, lean: f.lean, lx: f.lx, lz: f.lz, inv: f.inv })) }); while (P[0].at < this.t - .5) P.shift(); }
  was(f, late) { const P = this.past; if (!P?.length || !late) return f; const at = this.t - late; let i = P.length - 1; while (i > 0 && P[i].at > at) i--; return P[i].f[f.i]; }
  /* The visitor also says where they and their target stood on their own screen (sees: x, y, z, target x, target z). Their bullets start there and meet the target there, within reason: not from far off, and not through a wall. Gives the muzzle's x, y, z and how far the target was from where this page had it. */
  seat(f, foe, inp) {
    const q = inp.sees, o = [f.x, f.y, f.z, 0, 0]; if (!q || !this.past) return o; const e = f.s.tall * EYE;
    if (Math.hypot(q[0] - f.x, q[2] - f.z) < 5 && Math.abs(q[1] - f.y) < 2.5 && this.cast(f.x, f.y + e, f.z, q[0] - f.x, q[1] - f.y, q[2] - f.z) > 1) [o[0], o[1], o[2]] = q;
    const w = this.was(foe, inp.late), dx = q[3] - w.x, dz = q[4] - w.z; if (Math.hypot(dx, dz) < 4) { o[3] = dx; o[4] = dz; } return o;
  }
  end(w, time) {    this.over = true; this.winner = w; const l = this.f[1 - w], v = this.f[w]; l.mode = 'dead'; v.mode = 'win'; l.mt = v.mt = 0; l.firing = v.firing = false;
    this.ev.push({ k: 'ko', i: 1 - w, x: l.x, y: l.y, z: l.z, time });
  }
  /* Damage to a piece of cover. When it breaks it is gone for the rest of the fight, and what stood on it falls. */
  dent(c, dmg, by) { if (!c || !c.hp || this.over && !c.hp) return; const was = c.hp / c.max; c.hp -= dmg; if (c.hp > 0) { if (was > .5 && c.hp / c.max <= .5) this.ev.push({ k: 'crack', of: c.kind, x: c.x, y: (c.b || 0) + (c.h - (c.b || 0)) * .6, z: c.z }); return; } this.smash(c, by); }
  smash(c, by) {
    const i = this.cover.indexOf(c); if (i < 0) return; this.cover.splice(i, 1); c.hp = 0; if (c.n !== undefined) { this.gone.push(c.n); this.nk = { map: this.map, list: this.cover.filter(q => q.n !== undefined), from: this.nk, hole: c }; }
    this.ev.push({ k: 'smash', i: by, of: c.kind, n: c.n, id: c.id, x: c.x, y: c.b || 0, z: c.z, w: c.w, d: c.d, h: c.h - (c.b || 0) }); if (c.kind !== 'barrel') return;
    const X = c.x, Y = (c.b || 0) + .7, Z = c.z; this.ev.push({ k: 'boom', i: by ?? 0, x: X, y: Y, z: Z, r: BANG.r, fire: true }); for (const f of this.f) this.bang(f, X, Y, Z, by); this.ignite(X, Z, c.b || 0); for (const G of this.guards) if (Math.hypot(G.x - X, G.y + 1 - Y, G.z - Z) < BANG.r) { G.hp -= BANG.dmg; if (G.hp <= 0) G.t = 0; }
    for (const q of [...this.cover]) if (q.hp && gapTo(q, X, Z) < BANG.r * .6 && this.cover.includes(q)) this.dent(q, BANG.dmg * 1.6, by);
  }
  bang(f, x, y, z, by) { const h = f.s.tall * .5, d = Math.hypot(f.x - x, Math.max(0, Math.abs(y - f.y - h) - h), f.z - z) - f.s.rad; if (d > BANG.r || f.inv || this.over) return; const l = Math.hypot(f.x - x, f.z - z) || 1, k = 1 - .5 * Math.max(0, d) / BANG.r; f.vx += (f.x - x) / l * 8 * k; f.vz += (f.z - z) / l * 8 * k; this.harm(f, Math.min(BANG.dmg, f.max * .2) * k, 1 - f.i, { x: f.x, y: f.y + h, z: f.z, dx: (f.x - x) / l, dz: (f.z - z) / l, raw: true, barrel: by === undefined ? -1 : by }); }
  /* First cover on the way from one point to another, as a share of the distance; 2 if the way is clear. */
  cast(x, y, z, dx, dy, dz, skip) { let t = 2; for (const c of this.cover) { if (c === skip) continue; const q = enter(c, x, y, z, dx, dy, dz); if (q < t) { t = q; this.struck = c; } } return t; }
  /* Can one fighter see the head or chest of the other? */
  sees(a, b, ax = a.x + (a.lx || 0), az = a.z + (a.lz || 0), ay = a.y) { if (b.cloak > 0 || (this.mod === 'fog' && Math.hypot(b.x - ax, b.z - az) > 17)) return false; const y = ay + a.s.tall * EYE, dx = b.x - ax, dz = b.z - az, lx = b.lx || 0, lz = b.lz || 0, h = leanAt(.85), m = leanAt(.5); return this.cast(ax, y, az, dx + lx * h, b.y + b.s.tall * .85 - y, dz + lz * h) > 1 || this.cast(ax, y, az, dx + lx * m, b.y + b.s.tall * .5 - y, dz + lz * m) > 1; }
  /* Move a fighter's lean towards what it asks for. A wall at that side stops the head short of it. */
  tilt(f, want, dt) {
    f.lean += Math.max(-LEANT * dt, Math.min(LEANT * dt, want - f.lean)); if (Math.abs(f.lean) < .001) { f.lean = f.lx = f.lz = 0; return; }
    const s = Math.sign(f.lean), R = leanBy(f), x = -Math.cos(f.a) * s, z = Math.sin(f.a) * s, L = R + .25, t = this.cast(f.x, f.y + f.s.tall * EYE, f.z, x * L, 0, z * L); if (t <= 1) f.lean = s * Math.min(Math.abs(f.lean), Math.max(0, (t * L - .25) / R)); const k = Math.abs(f.lean) * R; f.lx = x * k; f.lz = z * k;
  }
  /* Move a body: along the floor, round cover, up steps and ladders, and down off edges. wx, wz: where it wants to go. */
  body(f, dt, wx, wz) {
    const r = f.s.rad; f.x += f.vx * dt; f.z += f.vz * dt;
    for (const c of this.cover) { // slide along whatever is too high to step on
      if (c.h <= f.y + STEP) continue; const nx = Math.max(c.x - c.w, Math.min(c.x + c.w, f.x)), nz = Math.max(c.z - c.d, Math.min(c.z + c.d, f.z)), dx = f.x - nx, dz = f.z - nz, d2 = dx * dx + dz * dz; if (d2 >= r * r) continue;
      if (d2 > 1e-8) { const d = Math.sqrt(d2); f.x = nx + dx / d * r; f.z = nz + dz / d * r; } else { const ox = c.w + r - Math.abs(f.x - c.x), oz = c.d + r - Math.abs(f.z - c.z); if (ox < oz) f.x += Math.sign(f.x - c.x || 1) * ox; else f.z += Math.sign(f.z - c.z || 1) * oz; }
    }
    const m = ROOM - r; f.x = Math.max(-m, Math.min(m, f.x)); f.z = Math.max(-m, Math.min(m, f.z)); f.climb = null;
    if (this.map < PLAYMAPS) for (const l of LADDERS[this.map]) { const ox = f.x - l.x, oz = f.z - l.z, out = ox * l.nx + oz * l.nz; if (out > -.2 && out < r + .5 && Math.abs(ox * l.nz - oz * l.nx) < .95 && f.y < l.h - .01 && f.y > l.b - .3 && wx * l.nx + wz * l.nz < -1) { f.climb = l; break; } }
    if (f.climb) { f.y = Math.min(f.climb.h, f.y + CLIMB * dt); f.vy = 0; f.air = false; return; }
    const g = ground(this.cover, f.x, f.z, f.y), v = (5 + Math.hypot(f.vx, f.vz) * .8) * dt;
    if (f.y < g) { f.y = Math.min(g, f.y + v); f.vy = Math.max(0, f.vy); f.air = f.vy > 0; } else if (f.vy <= 0 && !f.air && f.y - g <= STEP) { f.y = Math.max(g, f.y - v); f.vy = 0; } else if (f.y > g || f.vy > 0) { f.vy -= GRAV * dt; f.y += f.vy * dt; f.air = true; if (f.y <= g) { f.y = g; f.vy = 0; f.air = false; } }
  }
  fighter(f, foe, inp, dt) {
    f.mt += dt; f.cool -= dt; f.dash = Math.max(0, f.dash - dt); f.inv = Math.max(0, f.inv - dt); f.kick *= Math.exp(-12 * dt); f.hurt = Math.max(0, f.hurt - dt); this.status(f, dt); const ab = f.s.ab, B = f.buff, cd = DASH_CD * (1 - (ab.dash || 0));
    let tx = 0, tz = 0, grip = this.mod === 'ice' || this.iceT > 0 ? 2.3 : 12;
    if (f.mode === 'dash') { const v = f.leap ? 15 : 22; tx = f.dx * v; tz = f.dz * v; grip = 50; if (f.leap ? f.mt > .2 && !f.air || f.mt > 1.7 : f.mt >= DASH_LEN) { f.mode = 'idle'; f.mt = 0; if (f.leap) { const w = f.leap; f.leap = null; this.boom(f.x, f.y + .3, f.z, w.r, w.dmg * f.s.dm, f.i, true); } } }
    else if (f.mode === 'idle') {
      f.scope = !!inp.scope; const l = Math.hypot(inp.mx, inp.mz), k = (l > 1 ? 1 / l : 1) * f.s.spd * (f.scope && !ab.glide ? .5 : 1) * (1 + (B ? B.spd : 0) + (f.chase > 0 ? ab.chase : 0)) * (1 - (f.slowT > 0 ? f.slow : 0)) * (1 - LEANSLOW * Math.abs(f.lean)); tx = inp.mx * k; tz = inp.mz * k;
      if (B && B.dashes) f.dash = 0; if (inp.use === 4) this.sealUse(f, foe); else if (inp.use) this.power(f, foe, inp.use - 1, inp);
      if (inp.dash && f.mode === 'idle' && f.dash <= (ab.twice ? cd : 0)) {
        [f.dx, f.dz] = l > .2 ? [inp.mx / l, inp.mz / l] : [Math.sin(f.a), Math.cos(f.a)];
        f.mode = 'dash'; f.mt = 0; f.dash += cd; f.inv = DASH_LEN; if (ab.roll) { f.boost = 1.2; f.boostBy = ab.roll; } this.ev.push({ k: 'dash', i: f.i, x: f.x, y: f.y, z: f.z });
      }
    }
    const live = f.mode === 'idle' || f.mode === 'dash', g = f.s.gun;
    if (live) {
      if (inp.a !== undefined) { f.a = inp.a; f.p = Math.max(-1.3, Math.min(1.3, inp.p || 0)); } this.tilt(f, f.mode === 'idle' && !f.climb ? Math.max(-1, Math.min(1, inp.lean || 0)) : 0, dt);
      f.firing = !!inp.fire; if (ab.ramp) f.heat = Math.max(0, Math.min(1, f.heat + (f.firing ? dt / 3 : -dt)));
      if (inp.fire && f.cool <= 0 && f.mode === 'idle') {
        f.cool = 1 / (g.rate * (1 + (B ? B.rate : 0))); f.kick = 1; f.count++; if (f.cloak > 0 && !f.veil) { f.cloak = 0; f.boost = 1; f.boostBy = 1; } const big = ab.nth && f.count % ab.nth === 0, sp = g.spread * (f.scope ? (g.n > 2 ? .7 : .3) : 1), at = this.seat(f, foe, inp), y = at[1] + f.s.tall * EYE;
        for (let n = 0; n < g.n; n++) { const r = () => (Math.random() + Math.random() - 1) * sp, a = f.a + r() / Math.max(.3, Math.cos(f.p)), p = f.p + r(), c = Math.cos(p); this.shots.push({ id: ++this.id, o: f.i, x: at[0] + f.lx, y, z: at[2] + f.lz, a, p, sx: Math.sin(a) * c, sy: Math.sin(p), sz: Math.cos(a) * c, t: 0, g, home: g.home, late: inp.late || 0, ox: at[3], oz: at[4], m: big ? 3 : 1, b: ab.bounce || 0, pi: ab.pierce || 0 }); }
        this.ev.push({ k: 'shot', i: f.i });
      }
    }
    const q = 1 - Math.exp(-grip * dt); f.vx += (tx - f.vx) * q; f.vz += (tz - f.vz) * q; if (f.mode === 'idle') f.ph += dt * GAIT[f.t] * Math.min(1, Math.hypot(f.vx, f.vz) / f.s.spd); this.body(f, dt, tx, tz);
    const dx = foe.x - f.x, dz = foe.z - f.z, d = Math.hypot(dx, dz) || .01, gap = f.s.rad + foe.s.rad - d;
    if (gap > 0 && live && Math.abs(f.y - foe.y) < 1.4) { f.x -= dx / d * gap; f.z -= dz / d * gap; }
  }
  /* Does a bullet on this step pass through a body? Its share of the step, or 2. Leaves in this.head whether it struck the head. */
  pass(s, dx, dy, dz, b) {
    const S = SHAPE[b.kind || b.t], k = b.s.scale, pad = s.g.size * .6 + .02, X = s.x - b.x, Z = s.z - b.z, l2 = dx * dx + dz * dz, near = l2 > 1e-9 ? Math.max(0, Math.min(1, -(X * dx + Z * dz) / l2)) : 0, ex = X + dx * near, ez = Z + dz * near, far = .4 * k + pad + 1.1; if (ex * ex + ez * ez > far * far) return 2;
    const m = Math.min(1, Math.hypot(b.vx, b.vz) / b.s.spd), Y = s.y - b.y - (b.ph === undefined ? 0 : Math.abs(Math.sin(b.ph)) * HOP[b.t] * m * k), tx = b.vx / b.s.spd * TILT, tz = b.vz / b.s.spd * TILT, c = Math.cos(b.a), n = Math.sin(b.a), top = S.b[S.b.length - 1]; let best = 2;
    for (const B of S.b) {
      const y0 = B[0] ? B[0] * k : -pad, y1 = B[1] * k + (B === top ? pad : 0), h = (y0 + y1) / 2, w = b.lean ? leanAt(h / b.s.tall) : 0, x = X - tx * h - (w ? b.lx * w : 0), z = Z - tz * h - (w ? b.lz * w : 0); let u = 0, v = 1;
      const slab = (at, go, lo, hi) => { if (Math.abs(go) < 1e-9) { if (at < lo || at > hi) v = -1; return; } const p = (lo - at) / go, r = (hi - at) / go; u = Math.max(u, Math.min(p, r)); v = Math.min(v, Math.max(p, r)); };
      slab(Y, dy, y0, y1); if (u > v) continue;
      if (B.length > 3) { slab(x * c - z * n, dx * c - dz * n, -B[2] * k - pad, B[2] * k + pad); slab(x * n + z * c, dx * n + dz * c, B[3] * k - pad, B[4] * k + pad); }
      else { const R = B[2] * k + pad, o = x * dx + z * dz, d = x * x + z * z - R * R; if (l2 < 1e-9) { if (d > 0) continue; } else { const e = o * o - l2 * d; if (e < 0) continue; const g = Math.sqrt(e); u = Math.max(u, (-o - g) / l2); v = Math.min(v, (-o + g) / l2); } }
      if (u <= v && u < best) { best = u; this.head = B[0] >= S.head; }
    }
    return best;
  }
  bullets(dt) {
    this.shots = this.shots.filter(s => {
      const foe = this.f[1 - s.o], L = s.g.speed * dt, dx = s.sx * L, dy = s.sy * L, dz = s.sz * L; s.t += dt; if (s.home && !this.over && s.t > .25 && foe.mode !== 'dead' && !foe.cloak) this.steer(s, foe, dt); let t = this.cast(s.x, s.y, s.z, dx, dy, dz, s.skip), k = t <= 1 ? 'wood' : '', c = this.struck;
      if (s.y + dy < 0) { const q = s.y / -dy; if (q < t) { t = q; k = 'floor'; } }
      for (const G of this.guards) if (G.o !== s.o) { const q = this.pass(s, dx, dy, dz, G); if (q < t && (foe.inv || q <= this.pass(s, dx, dy, dz, foe))) { this.strike(G, s.g.dmg * (s.m || 1), s.o, { x: s.x + dx * q, y: s.y + dy * q, z: s.z + dz * q }); return false; } }
      if (this.lampHit(s, dx, dy, dz)) return false;
      let seen = s.late ? this.was(foe, s.late) : foe; if (s.ox || s.oz) seen = { ...seen, x: seen.x + s.ox, z: seen.z + s.oz }; if (!this.over && !seen.inv && foe.mode !== 'dead') { // closest pass to the enemy during this step
        const q = this.pass(s, dx, dy, dz, seen), y = s.y + dy * q, head = this.head;
        if (q < t) {
          const me = this.f[s.o], X = s.x + dx * q, Z = s.z + dz * q; if (foe.s.ab.evade && Math.random() < foe.s.ab.evade) { this.ev.push({ k: 'miss', i: foe.i, x: X, y, z: Z }); return false; }
          const dmg = s.g.dmg * (s.m || 1) * (head ? HEADSHOT + (me.s.ab.head || 0) : 1) * (this.mod === 'heads' ? head ? 1.8 : .55 : 1); foe.vx += s.sx * dmg * .05; foe.vz += s.sz * dmg * .05;
          this.harm(foe, dmg, s.o, { x: X, y, z: Z, dx: s.sx, dz: s.sz, head, big: s.m > 1 }, true); return false;
        }
      }
      if (t <= 1 && k === 'wood' && !this.over) this.dent(c, s.g.dmg * (s.m || 1), s.o);
      if (t <= 1 && k === 'wood' && s.pi > 0) { s.pi--; s.m = (s.m || 1) * Math.min(1, this.f[s.o].s.ab.pk || .6); s.skip = c; this.ev.push({ k, x: s.x + dx * t, y: s.y + dy * t, z: s.z + dz * t, of: c.kind }); s.x += dx; s.y += dy; s.z += dz; return true; }
      if (t <= 1 && k === 'wood' && s.b > 0) { this.bounce(s, c, s.x + dx * t, s.y + dy * t, s.z + dz * t, foe); return true; }
      if (t <= 1 && !this.over && this.f[s.o].s.ab.splash && !s.orb) this.boom(s.x + dx * t - s.sx * .3, s.y + dy * t - s.sy * .3, s.z + dz * t - s.sz * .3, this.f[s.o].s.ab.splash, s.g.dmg * .5, s.o, false, true);
      if (t <= 1) { this.ev.push({ k, x: s.x + dx * t, y: s.y + dy * t, z: s.z + dz * t, of: k === 'wood' ? c.kind : '' }); return false; }
      s.x += dx; s.y += dy; s.z += dz;
      if (Math.abs(s.x) > ROOM + 1.5 || Math.abs(s.z) > ROOM + 1.5) { this.ev.push({ k: 'wall', x: s.x, y: s.y, z: s.z }); return false; }
      return s.t < (s.g.life || 2.5);
    });
  }

  /* ---------- damage and abilities ---------- */
  /* Everything that hurts comes through here. shot: a bullet, which also carries the shooter's on-hit effects. */
  harm(foe, dmg, by, at, shot) {
    if (this.over || foe.mode === 'dead') return; const me = this.f[by], A = me.s.ab, F = foe.s.ab, d = Math.hypot(foe.x - me.x, foe.z - me.z); if (this.firstHit && shot) { this.firstHit = false; dmg *= 2; }
    if (!at.raw) {
      let m = 1 + (by ? 0 : this.edge) + (me.buff ? me.buff.dmg : 0) + (foe.mark > 0 ? foe.markBy : 0) + (me.boost > 0 ? me.boostBy : 0) + (A.ramp || 0) * me.heat; if (A.under && LOADOUT[foe.t].hp * dps(LOADOUT[foe.t].gun) > LOADOUT[me.t].hp * dps(LOADOUT[me.t].gun)) m += A.under;
      if (A.close && d < 10) m += A.close; if (A.far && d > 18) m += A.far; if (A.finish && foe.hp < foe.max * .35) m += A.finish; if (A.last && me.hp < me.max * .4) m += A.last; if (A.flank && Math.cos(foe.a) * (me.z - foe.z) + Math.sin(foe.a) * (me.x - foe.x) < .35 * d) m += A.flank; if (me.y - foe.y > 1.2) m += HIGH;
      let r = (1 - (foe.s.arm || 0)) * (1 - (F.armor || 0)) * (1 - (foe.buff ? foe.buff.armor || 0 : 0)); if (F.dig && Math.hypot(foe.vx, foe.vz) < 1.2) r *= 1 - F.dig; if (F.stand && foe.hp < foe.max * .4) r *= 1 - F.stand; dmg *= m * r;
    }
    let left = dmg; if (foe.shield > 0) { const q = Math.min(foe.shield, left); foe.shield -= q; left -= q; if (foe.shield <= 0) { foe.shieldT = 0; this.ev.push({ k: 'break', i: foe.i, x: foe.x, y: foe.y, z: foe.z }); } }
    foe.hp -= left; foe.calm = 0; if (!at.quiet) foe.hurt = .16; this.ev.push({ k: 'hit', i: foe.i, dx: 0, dz: 0, ...at, dmg, soak: left <= 0 });
    if (shot) {
      this.charge(me, 'hit', dmg / foe.max); if (A.steal) me.hp = Math.min(me.max, me.hp + left * A.steal); if (A.burn) { foe.burn = 2; foe.burnD = A.burn * me.s.dm; } if (A.chill) this.chill(foe, A.chill, 1); if (A.chase) me.chase = 2;
      if (F.thorns && left > 0) this.harm(me, left * F.thorns, foe.i, { x: me.x, y: me.y + me.s.tall * .5, z: me.z, raw: true, quiet: true });
    }
    if (foe.hp <= 0 && !this.over) { if (F.second && !foe.saved) { foe.saved = true; foe.hp = foe.max * F.second; foe.inv = 1; foe.burn = 0; this.ev.push({ k: 'power', i: foe.i, of: 'second', n: foe.t === 6 ? 'Iron will' : 'Second wind', x: foe.x, y: foe.y, z: foe.z }); } else if (!this.rise(foe)) { foe.hp = 0; this.end(1 - foe.i); } }
  }
  /* Damage to a summoned rook. */
  strike(G, dmg, by, at) { G.hp -= dmg; G.hurt = .16; this.charge(this.f[by], 'hit', dmg / this.f[1 - by].max * .5); this.ev.push({ k: 'chip', i: by, dmg, ...at }); if (G.hp <= 0) G.t = 0; }
  /* Powers fill up during the fight. By hits: n is the share of the enemy's health shot away. Near: n is seconds spent within range. */
  charge(f, by, n) { f.s.act.forEach((a, i) => { if (a && a.by === by) f.acd[i] = Math.max(0, f.acd[i] - n * (by === 'near' ? 2.8 : a.cd / (.14 + a.cd * .014)) * (this.mod === 'charge' ? 2 : 1)); }); }
  chill(f, by, time) { if (f.slowT <= 0 || by >= f.slow) { f.slow = by; f.slowT = Math.max(f.slowT, time); } }
  status(f, dt) {
    for (const k of ['cloak', 'veil', 'slowT', 'mark', 'chase', 'boost']) f[k] = Math.max(0, f[k] - dt); const o = this.f[1 - f.i]; if (!this.over && Math.hypot(o.x - f.x, o.z - f.z) < NEAR) this.charge(f, 'near', dt); f.calm += dt;
    if (f.shieldT > 0 && (f.shieldT -= dt) <= 0) f.shield = 0; if (f.buff && (f.buffT -= dt) <= 0) f.buff = null; if (this.over) return;
    if (f.s.ab.regen && f.calm > 4) f.hp = Math.min(f.max, f.hp + f.s.ab.regen * f.max * dt);
    if (f.burn > 0) { f.burn -= dt; f.burnN -= dt; if (f.burnN <= 0) { f.burnN = .5; this.harm(f, f.burnD * .5, 1 - f.i, { x: f.x, y: f.y + f.s.tall * .5, z: f.z, raw: true, quiet: true, fire: true }); } }
    if (f.rain && (f.rain.next -= dt) <= 0) { const R = f.rain, o = this.f[1 - f.i], q = R.light ? .6 : 2.6, r = () => (Math.random() - .5) * 2 * q; R.next = R.gap; this.drop(f.i, o.x + o.vx * .35 + r(), o.z + o.vz * .35 + r(), { r: R.r, dmg: R.dmg * f.s.dm, light: !!R.light }); if (--R.n <= 0) f.rain = null; }
  }
  /* Something falls from above onto whatever surface is there. */
  drop(o, x, z, more) { this.strikes.push({ id: ++this.id, o, x, z, y: this.top(x, z), t: .85, ...more }); }
  /* An explosion. through: cover does not stop it. */
  boom(x, y, z, r, dmg, by, through, small) {
    this.ev.push({ k: 'boom', i: by, x, y, z, r, small }); for (const G of this.guards) if (G.o !== by) { const d = Math.hypot(G.x - x, G.y + 1 - y, G.z - z) - 1.2; if (d < r) this.strike(G, dmg * (1 - .5 * Math.max(0, d) / r), by, { x: G.x, y: G.y + 1, z: G.z }); }
    if (!this.over) for (const c of [...this.cover]) if (c.hp && c.kind !== 'raised' && Math.hypot(gapTo(c, x, z), Math.max(0, y - c.h)) < r * .7 && this.cover.includes(c)) this.dent(c, dmg * (small ? .5 : 1.2), by);
    const o = this.f[1 - by], h = o.y + o.s.tall * .5, half = o.s.tall * .5, d = Math.hypot(o.x - x, (Math.max(0, Math.abs(y - h) - half)) * .8, o.z - z) - o.s.rad; if (d > r || o.inv || (!through && this.cast(x, Math.max(.3, y), z, o.x - x, h - Math.max(.3, y), o.z - z) <= 1)) return false;
    const l = Math.hypot(o.x - x, o.z - z) || 1, k = 1 - .5 * Math.max(0, d) / r; if (!small) { o.vx += (o.x - x) / l * 9 * k; o.vz += (o.z - z) / l * 9 * k; } this.harm(o, dmg * k, by, { x: o.x, y: h, z: o.z, dx: (o.x - x) / l, dz: (o.z - z) / l }); return true;
  }
  steer(s, foe, dt) { const dx = foe.x - s.x, dy = foe.y + foe.s.tall * .5 - s.y, dz = foe.z - s.z, l = Math.hypot(dx, dy, dz) || 1, k = 1 - Math.exp(-s.home * dt); s.sx += (dx / l - s.sx) * k; s.sy += (dy / l - s.sy) * k; s.sz += (dz / l - s.sz) * k; const m = Math.hypot(s.sx, s.sy, s.sz) || 1; s.sx /= m; s.sy /= m; s.sz /= m; s.a = Math.atan2(s.sx, s.sz); s.p = Math.asin(s.sy); }
  bounce(s, c, x, y, z, foe) {
    s.b--; const ox = Math.abs(x - c.x) - c.w, oz = Math.abs(z - c.z) - c.d, oy = y - c.h; if (oy > ox && oy > oz) s.sy = Math.abs(s.sy); else if (ox > oz) s.sx = Math.sign(x - c.x) * Math.abs(s.sx); else s.sz = Math.sign(z - c.z) * Math.abs(s.sz); s.x = x + s.sx * .1; s.y = Math.max(.1, y + s.sy * .1); s.z = z + s.sz * .1;
    const dx = foe.x - s.x, dy = foe.y + foe.s.tall * .5 - s.y, dz = foe.z - s.z, l = Math.hypot(dx, dy, dz) || 1; if (!foe.cloak && this.cast(s.x, s.y, s.z, dx, dy, dz) > 1) { s.sx = dx / l; s.sy = dy / l; s.sz = dz / l; } s.a = Math.atan2(s.sx, s.sz); s.p = Math.asin(Math.max(-1, Math.min(1, s.sy))); s.m = (s.m || 1) * Math.min(1, this.f[s.o].s.ab.bk || .7); this.ev.push({ k: 'wood', x, y, z, of: 'stone' });
  }
  blocked(x, z, r, y = 0) { return Math.abs(x) > ROOM - r || Math.abs(z) > ROOM - r || this.cover.some(c => c.h > y + STEP && Math.abs(x - c.x) < c.w + r && Math.abs(z - c.z) < c.d + r); }
  /* The platform or floor at a spot. */
  top(x, z) { let y = 0; for (const c of this.cover) if (c.walk && c.h > y && Math.abs(x - c.x) < c.w && Math.abs(z - c.z) < c.d) y = c.h; return y; }
  /* Where a raised wall may stand: the nearest good spot in front, a little to one side or a little shorter if it has to be. Null if there is none. */
  wallSpot(f, s, c) {
    const g = ground(this.cover, f.x, f.z, f.y), S = Math.abs(s), C = Math.abs(c), turns = Math.min(S, C) > .6 * Math.max(S, C) ? [S > C, S <= C] : [S > C];
    for (const half of [2.7, 2.1, 1.5]) for (const side of turns) for (const o of [0, .6, -.6, 1.2, -1.2, 1.8, -1.8]) { if (Math.abs(o) > half - .8) continue; for (const l of [2.4, 2, 2.8, 1.6, 3.2]) { const q = this.wallFits(f.x + (side ? Math.sign(s) * l : o), f.z + (side ? o : Math.sign(c) * l), side ? .4 : half, side ? half : .4, g); if (q) return q; } }
    return null;
  }
  /* All of it on one flat floor or platform near the height g, and touching nothing: no cover, stairs, ladder, trapdoor, fighter or helper. */
  wallFits(x, z, w, d, g) {
    if (Math.abs(x) + w > ROOM || Math.abs(z) + d > ROOM) return null; const y = this.top(x, z), near = (px, pz, r) => Math.hypot(Math.max(0, Math.abs(px - x) - w), Math.max(0, Math.abs(pz - z) - d)) < r; if (Math.abs(y - g) > 1.35) return null;
    for (const c of this.cover) if (Math.abs(x - c.x) < c.w + w + .1 && Math.abs(z - c.z) < c.d + d + .1 && (c.h > y + .01 || c.kind === 'step')) return null;
    if (y) { const a = Math.ceil(w / .2), b = Math.ceil(d / .2); for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) if (this.top(x + w * (2 * i / a - 1), z + d * (2 * j / b - 1)) !== y) return null; }
    for (const q of [...this.f, ...this.guards]) if (q.y < y + 3 && q.y + q.s.tall > y && near(q.x, q.z, q.s.rad + .05)) return null;
    if (!y) for (const [tx, tz] of TRAPS[this.map]) if (Math.abs(x - tx) < TRAP.half + w && Math.abs(z - tz) < TRAP.half + d) return null;
    if (this.map < PLAYMAPS) for (const l of LADDERS[this.map]) if (l.b < y + 3 && l.h > y && near(l.x + l.nx * .4, l.z + l.nz * .4, .95)) return null;
    return { x, z, w, d, y };
  }
  /* Trigger one of a fighter's three powers. */
  power(f, foe, i, inp) {
    const a = f.s.act[i]; if (!a || f.acd[i] > 0 || this.over || f.mode !== 'idle') return false; const s = Math.sin(f.a), c = Math.cos(f.a), dm = f.s.dm; let e = { k: 'power', i: f.i, of: a.k, n: a.n, x: f.x, y: f.y, z: f.z };
    if (a.k === 'kneel' && !this.sees(f, foe)) return false;
    if (a.k === 'nade') { const p = f.p + .16, q = Math.cos(p); this.bombs.push({ id: ++this.id, o: f.i, x: f.x + f.lx + s * .8, y: f.y + f.s.tall * EYE, z: f.z + f.lz + c * .8, vx: s * q * 27, vy: Math.sin(p) * 27, vz: c * q * 27, t: 0, r: a.r, dmg: a.dmg * dm }); }
    else if (a.k === 'heal') f.hp = Math.min(f.max, f.hp + f.max * a.amt);
    else if (a.k === 'shield') { f.shield = Math.max(f.shield, f.max * a.amt); f.shieldT = a.time; }
    else if (a.k === 'rage') { f.buff = a; f.buffT = a.time; if (a.heal) f.hp = Math.min(f.max, f.hp + f.max * a.heal); }
    else if (a.k === 'leap') { const l = Math.hypot(inp.mx, inp.mz); [f.dx, f.dz] = l > .2 && s * inp.mx + c * inp.mz > 0 ? [inp.mx / l, inp.mz / l] : [s, c]; f.mode = 'dash'; f.mt = 0; f.leap = a; f.inv = .2; f.vy = LEAPV; f.air = true; }
    else if (a.k === 'cloak') { f.cloak = a.time; f.burn = 0; }
    else if (a.k === 'mark') { foe.mark = a.time; foe.markBy = a.more; }
    else if (a.k === 'sky') f.rain = { n: a.count, next: 0, gap: a.gap, r: a.r, dmg: a.dmg, light: a.light };
    else if (a.k === 'wall') { const q = this.wallSpot(f, s, c); if (!q) { this.ev.push({ k: 'noroom', i: f.i, x: f.x, y: f.y, z: f.z }); return false; } this.cover.push({ kind: 'raised', x: q.x, z: q.z, w: q.w, d: q.d, h: q.y + 3, b: q.y, hp: TOUGH.raised * dm, max: TOUGH.raised * dm, t: a.time, id: ++this.id, o: f.i }); }
    else if (a.k === 'quake') { if (this.boom(f.x, f.y + .3, f.z, a.r, a.dmg * dm, f.i, true)) this.chill(foe, a.slow, 2); }
    else if (a.k === 'nova') { this.boom(f.x, f.y + 1.2, f.z, a.r, a.dmg * dm, f.i, true); for (let n = 0; n < a.count; n++) this.orb(f, f.a + n / a.count * 6.2832, 0, { ...f.s.gun, speed: 40 }, 0); }
    else if (a.k === 'orbs') for (let n = 0; n < a.count; n++) this.orb(f, f.a + (n - (a.count - 1) / 2) * .4, .15, { ...f.s.gun, dmg: a.dmg * dm, speed: 19, size: .34, life: 5 }, 3.2);
    else if (a.k === 'kneel') { foe.slow = a.slow; foe.slowT = a.time; }
    else if (a.k === 'guard') { // one rook at a time: a new call replaces the old one
      let x = f.x + c * 2.2, z = f.z - s * 2.2; if (this.blocked(x, z, .85, f.y)) { x = f.x - c * 2.2; z = f.z + s * 2.2; } if (this.blocked(x, z, .85, f.y)) { x = f.x; z = f.z; } this.guards = this.guards.filter(g => g.o !== f.i || g.kind === 1);
      this.guards.push(this.helper(f, 4, x, z, { time: a.time, hp: a.hp * dm, dmg: a.dmg * dm })); }
    else if (a.k === 'blink') { const l = Math.hypot(inp.mx, inp.mz), ux = l > .2 ? inp.mx / l : s, uz = l > .2 ? inp.mz / l : c, bad = d => { const x = f.x + ux * d, z = f.z + uz * d, y = this.top(x, z); return y > f.y + 3.2 || this.blocked(x, z, f.s.rad, y); }; let d = a.dist; while (d > 1 && bad(d)) d -= .5; if (d <= 1) return false; f.x += ux * d; f.z += uz * d; f.y = this.top(f.x, f.z); f.vy = 0; f.inv = .15; f.boost = 2; f.boostBy = a.more; f.cloak = f.veil = VEIL; e = { ...e, tx: f.x, ty: f.y, tz: f.z }; }
    f.acd[i] = a.cd; if (f.cloak > 0 && !f.veil && a.k !== 'cloak' && a.k !== 'heal') f.cloak = 0; this.ev.push(e); return true;
  }
  orb(f, a, p, g, home) { const c = Math.cos(p); this.shots.push({ id: ++this.id, o: f.i, x: f.x, y: f.y + f.s.tall * .6, z: f.z, a, p, sx: Math.sin(a) * c, sy: Math.sin(p), sz: Math.cos(a) * c, t: 0, g, home, orb: true }); }
  /* A summoned piece: the king's rook (4), or one of a boss's pawns (1). */
  helper(f, kind, x, z, q) { return { id: ++this.id, o: f.i, kind, x, y: f.y, z, vx: 0, vy: 0, vz: 0, air: false, climb: null, a: f.a, p: 0, t: q.time, cool: kind === 1 ? 1.2 : .6, hp: q.hp, max: q.hp, dmg: q.dmg, kick: 0, hurt: 0, s: kind === 1 ? { rad: .6, tall: 1.5, scale: 1.45, spd: 8.6 * PACE } : { rad: .85, tall: 2.12, scale: 2, spd: 8 * PACE }, F: new Int16Array(NN * NN), path: 0, side: Math.random() < .5 ? -1 : 1, see: false }; }
  /* The king's rook: finds its way to the enemy, circles close by and fires a shotgun. It can be shot down. */
  rook(g, dt) {
    g.t -= dt; g.cool -= dt; g.path -= dt; g.hurt = Math.max(0, g.hurt - dt); g.kick *= Math.exp(-10 * dt); const o = this.f[1 - g.o], y = g.y + g.s.tall * .72, dx = o.x - g.x, dz = o.z - g.z, d = Math.hypot(dx, dz) || .1, hunt = !this.over && !o.cloak && o.mode !== 'dead';
    if (g.path <= 0) { g.path = .3; if (Math.random() < .2) g.side = -g.side; g.see = hunt && this.cast(g.x, y, g.z, dx, o.y + o.s.tall * .55 - y, dz) > 1; if (hunt) field(this.nk, o.x, o.z, g.F, o.y); }
    let mx = 0, mz = 0; if (hunt) { if (g.see && d < (g.kind === 1 ? 12 : 7) && !g.climb) { const k = d < (g.kind === 1 ? 7 : 3.4) ? -.7 : .15; mx = dx / d * k - dz / d * g.side * .7; mz = dz / d * k + dx / d * g.side * .7; } else { const w = stepTo(this.nk, g.F, g); if (w) [mx, mz] = w; } }
    mx *= g.s.spd; mz *= g.s.spd; const q = 1 - Math.exp(-10 * dt); g.vx += (mx - g.vx) * q; g.vz += (mz - g.vz) * q; this.body(g, dt, mx, mz);
    for (const f of this.f) { const X = g.x - f.x, Z = g.z - f.z, l = Math.hypot(X, Z) || .1, gap = g.s.rad + f.s.rad - l; if (gap > 0 && Math.abs(f.y - g.y) < 1.4 && f.mode !== 'dead') { g.x += X / l * gap; g.z += Z / l * gap; } }
    const T = d / 58 * .7, face = g.see ? Math.atan2(dx + o.vx * T, dz + o.vz * T) : Math.hypot(g.vx, g.vz) > 1 ? Math.atan2(g.vx, g.vz) : g.a; g.a += wrap(face - g.a) * (1 - Math.exp(-7 * dt)); g.p = Math.atan2(o.y + o.s.tall * .55 - y, d);
    const small = g.kind === 1; if (g.see && g.cool <= 0 && d < (small ? 22 : 15) && Math.abs(wrap(face - g.a)) < .25) { g.cool = small ? 1.3 : .8; g.kick = 1; const G = { ...LOADOUT[small ? 1 : 4].gun, dmg: g.dmg }; for (let n = 0; n < (small ? 1 : 7); n++) { const r = () => (Math.random() + Math.random() - 1) * (small ? .05 : .075), a = g.a + r(), p = g.p + r(), c = Math.cos(p); this.shots.push({ id: ++this.id, o: g.o, x: g.x, y, z: g.z, a, p, sx: Math.sin(a) * c, sy: Math.sin(p), sz: Math.cos(a) * c, t: 0, g: G, orb: true }); } this.ev.push({ k: 'guard', kind: g.kind, x: g.x, y: g.y, z: g.z }); }
    if (g.t <= 0) this.ev.push({ k: 'fell', i: g.o, x: g.x, y: g.y, z: g.z, shot: g.hp <= 0 }); return g.t > 0;
  }
  /* Grenades in flight, falling shells, raised walls and guards. */
  extras(dt) {
    this.hazards(dt); if (this.boss) this.bossing(dt); if (this.sp?.seal) this.sealing(dt);
    if (this.mod === 'hail' && !this.over && (this.rock = (this.rock ?? 2.5) - dt) <= 0) { this.rock = 1.15; const i = this.rocks = (this.rocks || 0) ^ 1, q = this.f[i], r = () => (Math.random() - .5) * 8; this.drop(i ^ 1, q.x + q.vx * .5 + r(), q.z + q.vz * .5 + r(), { r: 2.9, dmg: q.max * .17 }); }
    if (this.bombs.length) this.bombs = this.bombs.filter(b => { b.t += dt; b.vy -= 26 * dt; const o = this.f[1 - b.o], dx = b.vx * dt, dy = b.vy * dt, dz = b.vz * dt, t = this.cast(b.x, b.y, b.z, dx, dy, dz), near = Math.hypot(o.x - b.x, o.z - b.z) < o.s.rad + .5 && b.y < o.y + o.s.tall + .3 && b.y > o.y - .3; if (t <= 1 || near || b.y + dy < .15 || Math.abs(b.x + dx) > ROOM + 1 || Math.abs(b.z + dz) > ROOM + 1) { const k = t <= 1 ? Math.max(0, t - .1) : 0; this.boom(b.x + dx * k, Math.max(.4, b.y + dy * k), b.z + dz * k, b.r, b.dmg, b.o); return false; } b.x += dx; b.y += dy; b.z += dz; return true; });
    if (this.strikes.length) this.strikes = this.strikes.filter(s => { if ((s.t -= dt) > 0) return true; if (s.lamp !== undefined) { this.lampLands(s); return false; } this.boom(s.x, s.y + .5, s.z, s.r, s.dmg, s.o, true); return false; });
    if (this.cover.some(c => c.t !== undefined)) this.cover = this.cover.filter(c => c.t === undefined || (c.t -= dt) > 0);
    if (this.guards.length) this.guards = this.guards.filter(g => this.rook(g, dt));
  }
}

/* Fighter AI. skill 0..1 sets how steady its aim is, how well it leads, how fast it reacts and turns, and whether it uses cover, scope and dash. */
const RANGE = [0, 15, 11, 25, 6, 14, 15], PERCH = [0, .4, .3, .65, .12, .4, .35]; // the distance each likes to fight at, and how keen it is on high ground
const peeks = (D, me, foe, ox, oz) => D.cast(me.x, me.y + me.s.tall * EYE, me.z, ox * 1.25, 0, oz * 1.25) > 1 && D.sees(me, foe, me.x + ox, me.z + oz); // would leaning that way show the enemy?
function makeBrain(skill) {
  const rnd = (a, b) => a + Math.random() * (b - a), F = new Int16Array(NN * NN), mineF = new Int16Array(NN * NN), wob = .085 * (1 - skill) ** 1.3 + .009;
  const upF = new Int16Array(NN * NN); let peek = 0, peekS = 0, rest = rnd(.5, 2), lamp = null, lampT = rnd(1, 3), climb = 0, wish = rnd(1, 4), prey = null;
  let side = Math.random() < .5 ? -1 : 1, flip = 0, look = 0, path = 0, see = false, seen = 0, nx = 0, ny = 0, dodge = false, hold = 0, hide = 0, spot = null, mark = -1, tired = 0, head = false, ay = null, ap = 0, ask = rnd(.5, 2);
  return (me, foe, D, dt) => {
    const RANGE_ME = me.s.near || RANGE[me.t], o = { mx: 0, mz: 0, fire: false, scope: false, dash: false }, g = me.s.gun, dx = foe.x - me.x, dz = foe.z - me.z, d = Math.hypot(dx, dz) || .01, ux = dx / d, uz = dz / d, { g: nav, H, P } = navOf(D.nk), up = me.y > 1;
    if (ay === null) { ay = me.a; mark = me.hp; } flip -= dt; look -= dt; path -= dt; hold -= dt; hide -= dt; tired -= dt; wish -= dt; climb -= dt; peek -= dt; rest -= dt;
    if (flip <= 0) { side = Math.random() < .7 ? -side : side; flip = rnd(.5, 1.3) + (1 - skill) * .8; }
    if (look <= 0) {
      look = .06 + (1 - skill) * .16; see = D.sees(me, foe); dodge = false; head = Math.random() < skill * .4;
      for (const s of D.shots) if (s.o !== me.i) { const rx = me.x - s.x, rz = me.z - s.z, al = rx * s.sx + rz * s.sz, off = Math.abs(rx * s.sz - rz * s.sx); if (al > 0 && al < s.g.speed * .25 && off < me.s.rad + .3 && Math.random() < skill * skill * .5) dodge = true; }
      if (hold <= 0 && Math.random() < (1 - skill) * .22) hold = rnd(.25, .8);
      /* cover in the way? better fighters lean round its edge for a moment instead of walking out */
      if (!see && peek <= 0 && rest <= 0 && climb <= 0 && !me.climb && !me.air && d < RANGE_ME + 16 && Math.random() < skill * .6) for (const s of [side, -side]) { const R = leanBy(me) * s; if (peeks(D, me, foe, -uz * R, ux * R)) { peek = rnd(.7, 1.5) + .15; peekS = s; rest = peek + rnd(1, 3.5); break; } }
      if (peek > 0 && me.calm < .1 && Math.random() < skill * .25) peek = 0;
      const G = D.guards.find(q => q.o !== me.i), gd = G ? Math.hypot(G.x - me.x, G.z - me.z) : 99; if (!G || !D.sees(me, { x: G.x, y: G.y, z: G.z, s: G.s, cloak: 0 })) prey = null; else if (!see || (gd < 9 && gd < d * .8 && (prey || Math.random() < .25))) prey = G; else prey = null;
    }
    seen = see ? seen + dt : 0;
    if (path <= 0) { path = .3; field(D.nk, foe.x, foe.z, F, foe.y); }
    const walk = to => { const w = stepTo(D.nk, to, me); if (w) [o.mx, o.mz] = w; return !!w; };
    /* fancy the high ground? pick a spot on a platform close by and go up */
    if (wish <= 0) { wish = rnd(3, 7); if (P.length && !up && hide <= 0 && climb <= 0 && Math.random() < PERCH[me.t] * (.4 + skill * .7)) { let best = 1e9, at = 0; for (let n = 0; n < 24; n++) { const c = P[Math.random() * P.length | 0], x = mid(c % NN), z = mid(Math.floor(c / NN)), v = Math.hypot(x - me.x, z - me.z) + Math.abs(Math.hypot(x - foe.x, z - foe.z) - RANGE_ME) * .5; if (v < best) { best = v; at = c; } } if (best < 30) { climb = 7; field(D.nk, mid(at % NN), mid(Math.floor(at / NN)), upF, H[at]); } } }
    if (climb > 0 && upF[cellOf(me.z) * NN + cellOf(me.x)] < 2 && me.y > 1.5) climb = 0;
    /* hurt badly since stepping out: fall back behind the nearest cover for a moment */
    if (hide <= 0 && climb <= 0 && see && tired <= 0 && skill > .3 && mark - me.hp > me.max * (.38 - skill * .12)) {
      mark = me.hp; tired = rnd(3, 6); field(D.nk, me.x, me.z, mineF, me.y); let best = 99; spot = null;
      for (let n = 0; n < 70; n++) { const q = cellOf(me.x + rnd(-10, 10)), r = cellOf(me.z + rnd(-10, 10)), c = r * NN + q; if (!nav[c] && H[c] < me.y + STEP && mineF[c] < best && !D.sees(me, foe, mid(q), mid(r), H[c])) { best = mineF[c]; spot = [mid(q), mid(r)]; } }
      if (spot) { hide = rnd(1.2, 2.4); field(D.nk, spot[0], spot[1], mineF, H[cellOf(spot[1]) * NN + cellOf(spot[0])]); }
    }
    if (!see) mark = me.hp;
    if (hide > 0) peek = 0; if (peek > 0) o.lean = peekS;
    if (hide > 0 && spot) { if (Math.hypot(spot[0] - me.x, spot[1] - me.z) > .8) walk(mineF); }
    else if (peek > 0) { /* stand still while leaning out */ }
    else if (climb > 0) walk(upF);
    else if (!see) walk(F);
    else if (me.climb) walk(F);
    else { // circle at the right distance, and stay up there while it pays
      const R = RANGE_ME + (up && RANGE_ME > 9 ? 9 : 0), go = d > R + (RANGE_ME < 10 ? 1 : 3) ? .8 : d < RANGE_ME - 5 && !up ? -.6 : 0; o.mx = ux * go - uz * side; o.mz = uz * go + ux * side;
      const px = me.x + o.mx * 1.7, pz = me.z + o.mz * 1.7, pc = cellOf(pz) * NN + cellOf(px); if (Math.abs(px) > ROOM - 1 || Math.abs(pz) > ROOM - 1 || nav[pc] || (up && !go && H[pc] < me.y - 1)) { side = -side; flip = rnd(.6, 1.2); if (up && !go) { const c = cellOf(me.z) * NN + cellOf(me.x), qx = me.x - uz * side * 1.7, qz = me.z + ux * side * 1.7; if (H[c] > 1.8 && H[cellOf(qz) * NN + cellOf(qx)] < me.y - 1) o.mx = o.mz = 0; } }
    }
    if (D.haz) { D.shun(me, o); if ((lampT -= dt) <= 0) { lampT = 1; lamp = see && skill > .3 && Math.random() < skill * .5 ? D.overhead(foe, me) : null; if (lamp) lampT = .9; } }
    /* aim: turn towards the target at a limited speed, with an unsteady hand */
    const E = prey || foe, ed = prey ? Math.hypot(E.x - me.x, E.z - me.z) : d, T = ed / g.speed * (.2 + skill * .8), hh = head ? .85 : Math.abs(E.lean || 0) > .3 ? .68 : .55, lk = E.lean ? leanAt(hh) : 0, tx = E.x + (E.lx || 0) * lk + E.vx * T - me.x - me.lx, tz = E.z + (E.lz || 0) * lk + E.vz * T - me.z - me.lz; let wa = Math.atan2(tx, tz), wp = Math.atan2(E.y + E.s.tall * hh - me.y - me.s.tall * EYE, ed);
    if (!see && !prey && peek <= 0 && (o.mx || o.mz) && hide <= 0 && F[cellOf(me.z) * NN + cellOf(me.x)] > 9) { wa = Math.atan2(o.mx, o.mz); wp = 0; }
    if (lamp) { wa = Math.atan2(lamp[0] - me.x, lamp[2] - me.z); wp = Math.atan2(lamp[1] - me.y - me.s.tall * EYE, Math.hypot(lamp[0] - me.x, lamp[2] - me.z)); }
    const j = Math.sqrt(dt) * wob * 2.2; nx += -nx * 2.4 * dt + rnd(-1, 1) * 1.7 * j; ny += -ny * 2.4 * dt + rnd(-1, 1) * 1.2 * j;
    const off = wrap(wa - ay), turn = (3.5 + skill * 7) * dt; ay += Math.max(-turn, Math.min(turn, off * Math.min(1, (6 + skill * 14) * dt))); ap += Math.max(-turn, Math.min(turn, (wp - ap) * Math.min(1, (6 + skill * 14) * dt)));
    o.a = ay + nx; o.p = ap + ny; o.scope = see && skill > .35 && d > 16 && me.s.key !== 4 && RANGE_ME > 9;
    o.fire = (prey ? true : see && seen > .5 - skill * .38) && hold <= 0 && Math.abs(off) < .12 + 1.2 / ed;
    /* powers: worth using now? better fighters judge sooner */
    if (me.s.act[0] && (ask -= dt) <= 0) {
      ask = .25; const low = me.hp / me.max; for (let i = 2; i >= 0; i--) { const a = me.s.act[i]; if (!a || me.acd[i] > 0 || Math.random() > .12 + skill * .55) continue;
        const k = a.k, yes = k === 'heal' ? low < .6 : k === 'shield' ? low < .85 && (see || me.calm < 2) : k === 'cloak' ? low < .6 || !see : k === 'wall' ? see && me.calm < .6 && low < .75 : k === 'leap' ? see && d < 17 && d > 5 : k === 'blink' ? see && (me.calm < 1 || low > .5) : k === 'quake' ? d < a.r - 1 : k === 'guard' ? see || d < 30 : k === 'nova' ? d < a.r - 3 : k === 'nade' ? see && d > 5 && d < 26 : k === 'orbs' || k === 'sky' || k === 'mark' ? see || d < 24 : see;
        if (yes) { o.use = i + 1; if (k === 'leap') { o.mx = ux; o.mz = uz; } break; } }
    }
    if (dodge && !me.dash && (o.mx || o.mz)) { o.dash = true; dodge = false; }
    return o;
  };
}
/* Aim for players who share a keyboard and so have no mouse: look at the enemy when visible. */
function autoAim(me, foe, D, a, dt) { const d = Math.hypot(foe.x - me.x, foe.z - me.z) || .1, T = d / me.s.gun.speed * .7, w = Math.atan2(foe.x + foe.vx * T - me.x, foe.z + foe.vz * T - me.z); return { a: a + wrap(w - a) * (1 - Math.exp(-7 * dt)), p: Math.atan2(foe.y + foe.s.tall * .55 - me.y - me.s.tall * EYE, d) }; }
/* Resolve a duel without drawing it. Used for balance checks. */
function simulateDuel(a, b, sa = .8, sb = .8, o = {}, h = 1 / 40) {
  const D = new Duel(a, b, { map: Math.random() * PLAYMAPS | 0, ...o }), A = makeBrain(sa), B = makeBrain(sb);
  while (!D.over) { D.step(h, [A(D.f[0], D.f[1], D, h), B(D.f[1], D.f[0], D, h)]); D.ev.length = 0; }
  return { w: D.winner, t: D.t };
}