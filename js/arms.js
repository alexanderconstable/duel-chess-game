/* Second weapons. Every kind of piece can carry one of two guns, and each has an upgrade tree and abilities of its own.
   Tables that go by kind of piece (skills, trees, gun models, sights) hold the second weapon's entry six places further on: a pawn is 1, a pawn with its crossbow 7.
   A troop that carries it has alt: 1. fx: what the gun itself does, in the words of skills.js. near: the distance the computer likes to use it at. */
const ALT = 6, keyOf = (t, q) => q && q.alt ? t + ALT : t;
const ARMS = {
  1: { price: 180, note: 'Slow to load, but one bolt does the work of two bullets.', gun: { name: 'Crossbow', dmg: 26.5, rate: .98, n: 1, spread: .006, speed: 82, size: .13 }, near: 19 },
  2: { price: 320, note: 'Two heavy revolvers. Fewer shots, and every one counts.', gun: { name: 'Twin revolvers', dmg: 13.6, rate: 2.1, n: 1, spread: .02, speed: 76, size: .13 } },
  3: { price: 260, note: 'A light rifle that never stops. Forgiving, but it lacks the big hit.', gun: { name: 'Repeater rifle', dmg: 13.7, rate: 3.3, n: 1, spread: .018, speed: 112, size: .1 }, near: 20 },
  4: { price: 340, note: 'Lobs one great shell that bursts where it lands, so near is good enough.', gun: { name: 'Siege cannon', dmg: 60, rate: 1, n: 1, spread: .012, speed: 46, size: .34 }, fx: { splash: 3.4 }, near: 13 },
  5: { price: 650, note: 'Its stars bend towards the enemy, round corners too.', gun: { name: 'Star staff', dmg: 32, rate: 3.1, n: 1, spread: .035, speed: 38, size: .24, home: 3.2, life: 4 }, near: 16 },
  6: { price: 600, note: 'A river of dragon fire. Terrible up close, useless far away.', gun: { name: 'Dragon sceptre', dmg: 8.5, rate: 14, n: 1, spread: .05, speed: 40, size: .3, life: .62 }, fx: { burn: 6, spd: .08 }, near: 8 }
};
Object.assign(SKILLS, {
  7: [
    { n: 'Camouflage', t: 'Vanish for {time} seconds or until you shoot. Your first second of fire does double damage.', a: { k: 'cloak', by: 'near', cd: 14, time: 4 } },
    { n: 'Barbed bolts', t: 'Your bolts leave a wound that bleeds for {burn} damage a second.', p: { burn: 5 } },
    { n: 'Long draw', t: 'Do {far%} more damage from far away.', p: { far: .22 } },
    { n: 'Fleet of foot', t: 'Run {spd%} faster.', p: { spd: .1 } },
    { n: 'Hunter\u2019s mark', t: 'For {time} seconds see the enemy through cover and do {more%} more damage to them.', a: { k: 'mark', by: 'hit', cd: 14, time: 6, more: .35 } },
    { n: 'Heartseeker', t: 'Headshots do {head%} more damage.', p: { head: .55 } },
    { n: 'Skewer', t: 'Bolts go through one piece of cover, with {pk%} of their damage left.', p: { pierce: 1, pk: .7 } },
    { n: 'Slip away', t: 'Dash recharges {dash%} faster.', p: { dash: .35 } },
    { n: 'Clean kill', t: 'Do {finish%} more damage to enemies below 35% health.', p: { finish: .3 } },
    { n: 'Rain of arrows', t: '{n} volleys come down wherever the enemy goes, for {dmg} damage each.', a: { k: 'sky', by: 'hit', cd: 27, n: 9, gap: .28, dmg: 15, r: 2.8, light: 1 } }],
  8: [
    { n: 'Fan the hammer', t: 'For {time} seconds fire {rate%} faster and do {dmg%} more damage.', a: { k: 'rage', by: 'near', cd: 10, time: 2.6, dmg: .05, rate: .35, spd: .1 } },
    { n: 'Deadeye', t: 'Headshots do {head%} more damage.', p: { head: .5 } },
    { n: 'Fancy footwork', t: '{evade%} of bullets pass you by.', p: { evade: .07 } },
    { n: 'Spurs', t: 'Run {spd%} faster, and dash recharges {dash%} faster.', p: { spd: .07, dash: .12 } },
    { n: 'Dynamite', t: 'Throw a bundle of dynamite. Up to {dmg} damage to everything near where it lands.', a: { k: 'nade', by: 'hit', cd: 12, dmg: 54, r: 6 } },
    { n: 'High noon', t: 'Every ninth shot does triple damage, and you fire {rate%} faster.', p: { nth: 9, rate: .02 } },
    { n: 'Bounty', t: 'Heal {steal%} of the damage you do.', p: { steal: .18 } },
    { n: 'Trick shot', t: 'Bullets that hit cover bounce once, towards the enemy if they can, with {bk%} of their damage left.', p: { bounce: 1, bk: .75 } },
    { n: 'Showdown', t: 'Do {close%} more damage up close.', p: { close: .25 } },
    { n: 'Bullet storm', t: 'Spin and empty both guns: up to {dmg} damage around you, and bullets in every direction.', a: { k: 'nova', by: 'hit', cd: 25, dmg: 62, r: 12, n: 26 } }],
  9: [
    { n: 'Blessing', t: 'Heal {amt%} of your health.', a: { k: 'heal', by: 'near', cd: 17, amt: .3 } },
    { n: 'Quick lever', t: 'Fire {rate%} faster.', p: { rate: .13 } },
    { n: 'Smite', t: 'Your bullets burn the enemy for {burn} damage a second.', p: { burn: 5 } },
    { n: 'Faith', t: 'Take {armor%} less damage.', p: { armor: .1 } },
    { n: 'Sanctuary', t: 'Pull a wall out of the floor in front of you for {time} seconds.', a: { k: 'wall', by: 'near', cd: 12, time: 9 } },
    { n: 'Zeal', t: 'Keep firing and your damage climbs, up to {ramp%} more.', p: { ramp: .4 } },
    { n: 'Penance', t: 'Send {thorns%} of the damage you take back to the enemy.', p: { thorns: .18 } },
    { n: 'Pilgrim', t: 'Run {chase%} faster for 2 seconds after you hit.', p: { chase: .22 } },
    { n: 'Martyr', t: 'Once a fight, survive a deadly hit with {second%} health.', p: { second: .16 } },
    { n: 'Choir of light', t: 'Release {n} lights that chase the enemy round corners, for {dmg} damage each.', a: { k: 'orbs', by: 'hit', cd: 24, n: 9, dmg: 27 } }],
  10: [
    { n: 'Cluster bomb', t: 'Hurl a heavy bomb where you look. Up to {dmg} damage to everything near where it lands.', a: { k: 'nade', by: 'hit', cd: 10, dmg: 48, r: 6.5 } },
    { n: 'Reinforced', t: 'Have {hp%} more health.', p: { hp: .15 } },
    { n: 'Wider blast', t: 'Your shells burst {splash} metres wider.', p: { splash: 1.2 } },
    { n: 'Trained crew', t: 'Fire {rate%} faster.', p: { rate: .14 } },
    { n: 'Bulwark', t: 'A shield that soaks up damage worth {amt%} of your health, for {time} seconds.', a: { k: 'shield', by: 'near', cd: 15, amt: .28, time: 7 } },
    { n: 'Concussion', t: 'Hits slow the enemy by {chill%} for a moment.', p: { chill: .35 } },
    { n: 'Ranging shot', t: 'Do {far%} more damage from far away.', p: { far: .25 } },
    { n: 'Dug in', t: 'Take {dig%} less damage while standing still.', p: { dig: .25 } },
    { n: 'Hot shot', t: 'Your shells set the enemy alight for {burn} damage a second.', p: { burn: 7 } },
    { n: 'Barrage', t: '{n} shells rain down around the enemy, for {dmg} damage each.', a: { k: 'sky', by: 'hit', cd: 28, n: 9, gap: .3, dmg: 30, r: 4 } }],
  11: [
    { n: 'Frost ring', t: 'A ring of ice bursts out: {dmg} damage to an enemy near you, even behind cover, and slow them.', a: { k: 'quake', by: 'near', cd: 12, dmg: 46, r: 12, slow: .6 } },
    { n: 'Bright stars', t: 'Do {far%} more damage from far away.', p: { far: .3 } },
    { n: 'Moon shield', t: 'Start every fight with a shield worth {ward%} of your health.', p: { ward: .26 } },
    { n: 'Swift stars', t: 'Fire {rate%} faster.', p: { rate: .22 } },
    { n: 'Veil', t: 'Vanish for {time} seconds or until you shoot. Your first second of fire does double damage.', a: { k: 'cloak', by: 'near', cd: 15, time: 5 } },
    { n: 'Frozen stars', t: 'Hits slow the enemy by {chill%} for a moment.', p: { chill: .3 } },
    { n: 'Stardust', t: 'Stars burn for {burn} damage a second, and burst against cover to hurt enemies within {splash} metres.', p: { splash: 2.6, burn: 8 } },
    { n: 'Silk', t: '{evade%} of bullets pass you by.', p: { evade: .13 } },
    { n: 'Waning moon', t: 'Do {finish%} more damage to enemies below 35% health.', p: { finish: .28 } },
    { n: 'Falling stars', t: '{n} stars fall wherever the enemy goes, for {dmg} damage each.', a: { k: 'sky', by: 'hit', cd: 25, n: 8, gap: .35, dmg: 26, r: 3.3, light: 1 } }],
  12: [
    { n: 'Dragon\u2019s leap', t: 'Jump far and high, even onto a platform, and crash down for {dmg} damage.', a: { k: 'leap', by: 'near', cd: 9, dmg: 46, r: 6 } },
    { n: 'Hotter flames', t: 'Your fire burns for {burn} more damage a second.', p: { burn: 9 } },
    { n: 'Dragon scales', t: 'Take {armor%} less damage.', p: { armor: .12 } },
    { n: 'Old blood', t: 'Have {hp%} more health.', p: { hp: .14 } },
    { n: 'Terror', t: 'Roar at an enemy you can see: they can hardly move for {time} seconds.', a: { k: 'kneel', by: 'near', cd: 15, time: 3, slow: .8 } },
    { n: 'Devour', t: 'Heal {steal%} of the damage you do.', p: { steal: .24 } },
    { n: 'Wings', t: 'Run {spd%} faster.', p: { spd: .11 } },
    { n: 'Cornered', t: 'Do {last%} more damage below 40% health.', p: { last: .45 } },
    { n: 'Undying', t: 'Once a fight, survive a deadly hit with {second%} health.', p: { second: .22 } },
    { n: 'Dragonfire', t: 'Burst into flame: up to {dmg} damage all around you, and fire in every direction.', a: { k: 'nova', by: 'hit', cd: 26, dmg: 92, r: 16, n: 28 } }]
});
['Huntmaster', 'Living legend', 'Prophet', 'Juggernaut', 'Enchantress', 'Dragon emperor'].forEach((n, i) => SKILLS[i + 1 + ALT].push({ n, t: 'Start every fight with all three powers fully charged.', p: { master: 1 } }));
/* Where on the tree each is learnt, in the order TEACH uses. */
Object.assign(TEACH, { 7: [1, 6, 3, 7, 2, 4, 5, 8, 9, 10], 8: [1, 7, 2, 3, 6, 4, 5, 8, 9, 10], 9: [1, 2, 3, 6, 7, 4, 5, 8, 9, 10], 10: [3, 2, 1, 7, 6, 4, 8, 5, 9, 10], 11: [3, 6, 2, 7, 1, 4, 5, 8, 9, 10], 12: [1, 5, 2, 3, 6, 4, 7, 8, 9, 10] });
for (let t = 1; t < 7; t++) TREEBASE[t + ALT] = TREEBASE[t];
/* The plain steps of the second tree go by other names. */
const ALTNODE = { A1: ['Keener aim', 'target'], A2: ['Practised hands', 'rate'], A4: ['Heavier hits', 'shell'], A6: ['Old hand', 'bullet'], S1: ['Patience', 'clock'], S2: ['Soft step', 'boot'], S4: ['Clear mind', 'star'], S6: ['Second nature', 'dash'], G1: ['Tough hide', 'heart'], G2: ['Mail coat', 'shield'], G4: ['Iron lungs', 'heart'], G6: ['Battle scars', 'shield'], AS7: ['Killer instinct', 'target'], GS7: ['Cold blood', 'shield'], M9: ['One with the weapon', 'star'] };

/* ---------- how they look, sit in the hand, kick and sound ---------- */
Object.assign(WEAPON, {
  7: M => gun(.5, mesh(box(.055, .5, .06), M.wood, 0, .16, 0), mesh(box(.5, .035, .03), M.gun, 0, .36, -.02, 0, 0, .16).translateX(-.11), mesh(box(.5, .035, .03), M.gun, 0, .36, -.02, 0, 0, -.16).translateX(.11), mesh(cyl(.011, .011, .5, 8), M.barrel, 0, .24, -.045), mesh(cone(.028, .08, 6), M.gtrim, 0, .52, -.045), mesh(cyl(.005, .005, .36, 6), M.gtrim, -.16, .2, -.03, 0, 0, -.95), mesh(cyl(.005, .005, .36, 6), M.gtrim, .16, .2, -.03, 0, 0, .95), grip(M), mesh(box(.05, .2, .09), M.wood, 0, -.14, .03)),
  8: M => { const one = x => [mesh(cyl(.03, .034, .3, 8), M.barrel, x, .34, -.03), mesh(cyl(.062, .062, .12, 12), M.gun, x, .15, -.01), mesh(box(.045, .17, .08), M.gun, x, .13, 0), mesh(box(.012, .03, .02), M.gtrim, x, .47, -.065), mesh(cyl(.034, .034, .03, 10), M.gtrim, x, .49, -.03)]; return gun(.52, ...one(0), ...one(.17), grip(M), mesh(box(.05, .15, .06), M.wood, .17, -.02, .07, -.25), mesh(box(.13, .04, .05), M.gtrim, .085, .1, 0)); },
  9: M => gun(.86, mesh(box(.075, .34, .1), M.gun, 0, .16, 0), mesh(cyl(.024, .028, .5), M.barrel, 0, .6, -.025), mesh(cyl(.018, .018, .42), M.gun, 0, .56, .03), mesh(box(.082, .16, .05), M.gtrim, 0, .18, -.02), mesh(tor(.055, .012), M.gtrim, 0, -.02, .11, 0, Math.PI / 2), mesh(cyl(.036, .036, .05), M.gtrim, 0, .82, -.025), grip(M), mesh(box(.055, .26, .1), M.wood, 0, -.18, .03)),
  10: M => gun(.8, mesh(cyl(.1, .13, .62, 18), M.gun, 0, .42, -.02), mesh(cyl(.135, .11, .1, 18), M.gtrim, 0, .74, -.02), mesh(cyl(.075, .075, .02, 16), M.dark, 0, .795, -.02), mesh(cyl(.14, .12, .14, 18), M.gtrim, 0, .1, -.02), mesh(tor(.115, .018), M.gtrim, 0, .42, -.02, Math.PI / 2), mesh(box(.08, .26, .1), M.wood, 0, .08, .13), mesh(box(.3, .05, .06), M.cloth, 0, .3, .1), grip(M, .15, .18)),
  11: M => { const p = [mesh(cyl(.022, .03, .86, 12), M.gtrim, 0, .3, 0), mesh(tor(.12, .018), M.gtrim, 0, .86, 0, 0, 0, 0), mesh(gem(.085), M.glow, 0, .86, 0), mesh(cyl(.045, .045, .06, 12), M.cloth, 0, .7, 0), mesh(cyl(.04, .03, .05, 12), M.barrel, 0, -.12, 0)]; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; p.push(mesh(cone(.028, .12, 4), M.barrel, Math.cos(a) * .17, .86 + Math.sin(a) * .17, 0, 0, 0, a - Math.PI / 2)); } return gun(1, ...p); },
  12: M => { const p = [mesh(cyl(.036, .044, .66, 12), M.gun, 0, .24, 0), mesh(tor(.05, .016), M.gtrim, 0, .46, 0, Math.PI / 2), mesh(tor(.05, .016), M.gtrim, 0, .1, 0, Math.PI / 2), mesh(box(.15, .17, .2), M.gtrim, 0, .64, -.01), mesh(box(.12, .2, .07), M.gtrim, 0, .8, -.07), mesh(box(.1, .17, .05), M.gtrim, 0, .79, .055, .22), mesh(cyl(.03, .05, .1, 10), M.glow, 0, .78, 0)]; for (const s of [-1, 1]) p.push(mesh(sph(.022, 8), M.eye, s * .066, .7, -.09), mesh(cone(.03, .2, 5), M.barrel, s * .07, .56, -.13, 2.5, 0, s * .3)); return gun(.94, ...p, grip(M, .08, .18)); }
});
Object.assign(TWO_HANDS, { 7: .3, 9: .42, 10: .44, 11: .42, 12: .36 }); [.13, .1, .07, .24, .06, .02].forEach((k, i) => KICK[i + 7] = k);
Object.assign(SEAT, { 7: [.1, -.06, .5], 8: [.16, -.075, .52], 9: [.2, -.055, .86], 10: [.2, -.14, .8], 11: [.4, -.03, 1], 12: [.34, -.05, .94] });
