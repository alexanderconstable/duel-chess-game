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
    { n: 'Sanctuary', t: 'Pull a wall out of clear floor in front of you for {time} seconds.', a: { k: 'wall', by: 'near', cd: 12, time: 9 } },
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
  /* bent limbs in two parts with the string drawn back, a feathered bolt, a stirrup, a crank and a carved stock */
  7: M => { const p = [mesh(box(.05, .5, .056), M.wood, 0, .16, .002), mesh(box(.02, .42, .012), M.barrel, 0, .2, -.032), mesh(cyl(.01, .01, .44, 8), M.wood, 0, .26, -.045), mesh(cone(.024, .075, 4), M.gtrim, 0, .52, -.045), mesh(box(.066, .07, .07), M.gtrim, 0, .37, -.004), mesh(tor(.045, .008), M.gun, 0, .45, .02, 0, 0), mesh(cyl(.022, .022, .066, 14), M.gtrim, 0, .1, -.026, 0, 0, QUART), mesh(box(.05, .22, .082), M.wood, 0, -.15, .028, .06), mesh(box(.056, .02, .1), M.gtrim, 0, -.265, .036), ...gRow(-.21, -.13, 5, y => mesh(box(.054, .006, .06), M.dark, 0, y, .03)), mesh(cyl(.008, .008, .06, 8), M.barrel, .05, .03, .0, 0, 0, QUART), mesh(cyl(.007, .007, .06, 8), M.barrel, .08, .03, .025, QUART), mesh(sph(.013, 10), M.gtrim, .08, .03, .058), ...gRow(.18, .3, 5, y => mesh(box(.054, .006, .034), M.dark, 0, y, .012)), ...gPins(M.gtrim, .056, [.06, .008], [.27, .004, .006]), ...gTrig(M, .055, .05), ...gGrip(M)];
    for (const [x, z] of [[-.016, 0], [.016, 0], [0, .014]]) p.push(mesh(box(x ? .026 : .004, .07, x ? .004 : .024), M.cloth, x, .085, -.045 + z)); for (const s of [-1, 1]) { p.push(mesh(box(.17, .034, .03), M.gun, s * .11, .385, -.016, 0, 0, -s * .1), mesh(box(.15, .026, .024), M.gun, s * .255, .345, -.016, 0, 0, -s * .42), mesh(box(.15, .008, .034), M.gtrim, s * .11, .404, -.016, 0, 0, -s * .1), mesh(cone(.016, .05, 6), M.gtrim, s * .332, .305, -.016, 0, 0, -s * 2), mesh(cyl(.02, .02, .036, 12), M.gtrim, s * .19, .372, -.016, QUART)); const dx = .325, dy = .195, l = Math.hypot(dx, dy); p.push(mesh(cyl(.004, .004, l, 6), M.barrel, s * dx / 2, .11 + dy / 2, -.032, 0, 0, -s * Math.atan2(dx, dy))); } return gun(.5, ...p); },
  /* a heavy revolver, one for each hand: fluted cylinders with the cartridges showing, hammers, ribs and ejector rods */
  8: M => { const one = x => { const p = [mesh(cyl(.027, .03, .28, 8), M.barrel, x, .345, -.03), mesh(box(.012, .28, .014), M.gun, x, .345, -.058), mesh(cyl(.01, .012, .2, 10), M.gun, x, .33, .008), mesh(box(.044, .19, .03), M.gun, x, .13, -.062), mesh(box(.044, .19, .022), M.gun, x, .13, .055), mesh(box(.048, .03, .12), M.gun, x, .05, -.004), mesh(box(.048, .03, .12), M.gun, x, .22, -.004), mesh(cyl(.056, .056, .12, 18), M.barrel, x, .137, -.004), mesh(box(.01, .03, .02), M.gtrim, x, .47, -.068), mesh(cyl(.033, .031, .03, 14), M.gtrim, x, .485, -.03), gBore(M, .018, .5, x, -.03), mesh(box(.014, .045, .028), M.gtrim, x, .024, -.062, .6), gBand(M.gtrim, .034, .005, .24, x, -.03)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283, s = Math.sin(a), c = Math.cos(a); p.push(mesh(box(.016, .085, .008), M.dark, x + s * .055, .15, -.004 + c * .055, 0, a), mesh(cyl(.012, .012, .014, 8), M.gtrim, x + Math.sin(a + .52) * .036, .074, -.004 + Math.cos(a + .52) * .036)); } for (const m of [...gTrig(M, .035, .083, .027), ...gGrip(M, .075, .15)]) { m.position.x += x; p.push(m); } return p; }; return gun(.52, ...one(0)); },
  /* a lever rifle: brass sides, loading gate, tube under an eight-sided barrel, wood fore and aft */
  9: M => gun(.86, mesh(box(.064, .32, .09), M.gun, 0, .16, .002), mesh(box(.074, .2, .062), M.gtrim, 0, .15, .0), mesh(cyl(.024, .028, .54, 8), M.barrel, 0, .575, -.025), mesh(cyl(.016, .016, .44, 12), M.barrel, 0, .57, .022), mesh(cyl(.019, .019, .02, 12), M.gtrim, 0, .79, .022), mesh(box(.062, .2, .062), M.wood, 0, .415, .018), ...gRow(.36, .48, 6, y => mesh(box(.066, .006, .045), M.dark, 0, y, .022)), ...[.51, .7].map(y => mesh(box(.056, .02, .09), M.gtrim, 0, y, .0)), mesh(cyl(.034, .032, .05, 14), M.gtrim, 0, .82, -.025), gBore(M, .016, .846, 0, -.025), mesh(box(.012, .03, .02), M.gtrim, 0, .8, -.058),
    mesh(cyl(.02, .02, .008, 14), M.gun, .038, .12, .012, 0, 0, QUART), mesh(box(.03, .05, .02), M.dark, .024, .2, -.034), ...gRound(M, .009, .044)(.028, .2, -.036), mesh(gem(.018), M.eye, -.038, .15, 0), ...[.09, .21].map(y => mesh(gem(.01), M.gun, -.038, y, 0)), mesh(tor(.05, .009), M.gtrim, 0, -.035, .112, 0, QUART), mesh(box(.018, .09, .014), M.gtrim, 0, .035, .078), mesh(box(.014, .035, .028), M.gtrim, 0, -.012, -.04, .6), mesh(box(.05, .26, .088), M.wood, 0, -.17, .034, .06), mesh(box(.056, .02, .11), M.gtrim, 0, -.305, .042), mesh(box(.056, .012, .092), M.gtrim, 0, -.05, .028), mesh(cyl(.015, .015, .054, 12), M.gtrim, 0, -.22, .04, 0, 0, QUART), ...gPins(M.gun, .078, [.07, .02], [.235, .02]), mesh(box(.012, .012, .036), M.gun, 0, .05, .066, .35), ...gGrip(M)),
  /* a ship's gun on a stock: ringed barrel, riveted bands, a lion ring each side and a burning fuse */
  10: M => { const p = [mesh(cyl(.092, .124, .6, 28), M.gun, 0, .43, -.02), mesh(cyl(.132, .1, .09, 28), M.gtrim, 0, .735, -.02), gBand(M.gtrim, .118, .016, .78, 0, -.02), mesh(cyl(.08, .08, .02, 24), M.dark, 0, .79, -.02), mesh(cyl(.136, .122, .13, 28), M.gtrim, 0, .1, -.02), mesh(sph(.06, 14), M.gtrim, 0, .02, -.02), mesh(sph(.032, 12), M.gtrim, 0, -.045, -.02), ...[[.27, .118], [.46, .11], [.62, .101]].map(([y, r]) => gBand(M.gtrim, r, .012, y, 0, -.02)), mesh(cyl(.007, .007, .06, 8), M.wood, .1, .19, -.115, -.35, 0, -.4), mesh(gem(.02), M.eye, .115, .225, -.127), mesh(box(.07, .28, .08), M.wood, 0, .09, .125), mesh(box(.076, .02, .086), M.gtrim, 0, .2, .125), mesh(box(.27, .042, .05), M.cloth, 0, .32, .09), mesh(cyl(.018, .018, .32, 12), M.wood, 0, .32, .125, 0, 0, QUART), ...gTrig(M, .0, .15, .032), ...gGrip(M, .165, .17)];
    for (let i = 0; i < 12; i++) { const a = i / 12 * 6.283, s = Math.sin(a), c = Math.cos(a); p.push(mesh(sph(.011, 8), M.barrel, s * .135, .125, -.02 + c * .135), mesh(sph(.009, 8), M.barrel, s * .124, .735, -.02 + c * .124)); } for (const s of [-1, 1]) p.push(mesh(sph(.026, 12), M.gtrim, s * .11, .54, -.02), mesh(tor(.034, .008), M.barrel, s * .128, .51, -.02, 0, QUART), mesh(cyl(.026, .026, .05, 14), M.barrel, s * .125, .36, -.02, 0, 0, QUART), mesh(sph(.021, 10), M.gtrim, s * .165, .32, .125)); return gun(.8, ...p); },
  11: M => { const p = [...gRow(-.04, .2, 9, (y, i) => gBand(i % 2 ? M.cloth : M.wood, .03, .008, y)), ...gRow(.3, .62, 14, (y, i) => mesh(sph(.0085, 8), M.barrel, Math.sin(i * .9) * .027, y, Math.cos(i * .9) * .027)), gBand(M.barrel, .044, .007, .665), gBand(M.barrel, .044, .007, .735), mesh(cone(.03, .07, 8), M.barrel, 0, -.18, 0, Math.PI), mesh(gem(.024), M.eye, 0, -.09, -.035), ...[0, 1, 2].map(i => mesh(gem(.02), M.eye, Math.sin(i * 2.09) * .046, .7, Math.cos(i * 2.09) * .046)), ...[-1, 1].flatMap(s => [mesh(box(.012, .1, .03), M.gtrim, s * .075, .765, 0, 0, 0, -s * .75), mesh(gem(.022), M.glow, s * .21, .72, 0), mesh(cyl(.004, .004, .12, 6), M.barrel, s * .15, .745, 0, 0, 0, s * 1.35)]), mesh(tor(.15, .006), M.barrel, 0, .86, 0, .5), mesh(sph(.014, 8), M.eye, 0, .93, .13), mesh(cyl(.022, .03, .86, 12), M.gtrim, 0, .3, 0), mesh(tor(.12, .018), M.gtrim, 0, .86, 0, 0, 0, 0), mesh(gem(.085), M.glow, 0, .86, 0), mesh(cyl(.045, .045, .06, 12), M.cloth, 0, .7, 0), mesh(cyl(.04, .03, .05, 12), M.barrel, 0, -.12, 0)]; for (let i = 0; i < 5; i++) { const a = i / 5 * Math.PI * 2 + Math.PI / 2; p.push(mesh(cone(.028, .12, 4), M.barrel, Math.cos(a) * .17, .86 + Math.sin(a) * .17, 0, 0, 0, a - Math.PI / 2)); } return gun(1, ...p); },
  12: M => { const p = [...gRow(.16, .4, 5, (y, i) => mesh(cone(.05, .06, 8), i % 2 ? M.gtrim : M.gun, 0, y, 0, Math.PI)), ...gRow(-.06, .06, 6, (y, i) => gBand(i % 2 ? M.cloth : M.wood, .042, .008, y)), mesh(sph(.05, 12), M.gtrim, 0, -.12, 0), mesh(gem(.03), M.eye, 0, -.17, 0), ...gRow(.5, .72, 5, (y, i) => mesh(cone(.02, .044, 4), M.cloth, 0, y, -.108, -.9)), ...[-1, 1].flatMap(s => [...gRow(.76, .88, 4, y => mesh(cone(.0095, .034, 5), M.barrel, s * .05, y, -.028, QUART)), ...gRow(.77, .86, 3, y => mesh(cone(.0085, .03, 5), M.barrel, s * .042, y, .022, -QUART)), mesh(sph(.012, 8), M.dark, s * .034, .895, -.095), mesh(box(.03, .04, .02), M.gtrim, s * .062, .715, -.105, .4), mesh(cone(.03, .13, 4), M.gtrim, s * .1, .6, .02, 0, 0, -s * 2.3), mesh(cone(.024, .1, 4), M.gtrim, s * .095, .67, .03, 0, 0, -s * 1.9), mesh(cyl(.003, .005, .16, 6), M.gtrim, s * .075, .86, -.03, .3, 0, -s * .5)]), mesh(cyl(.036, .044, .66, 12), M.gun, 0, .24, 0), mesh(tor(.05, .016), M.gtrim, 0, .46, 0, Math.PI / 2), mesh(tor(.05, .016), M.gtrim, 0, .1, 0, Math.PI / 2), mesh(box(.15, .17, .2), M.gtrim, 0, .64, -.01), mesh(box(.12, .2, .07), M.gtrim, 0, .8, -.07), mesh(box(.1, .17, .05), M.gtrim, 0, .79, .055, .22), mesh(cyl(.03, .05, .1, 10), M.glow, 0, .78, 0)]; for (const s of [-1, 1]) p.push(mesh(sph(.022, 8), M.eye, s * .066, .7, -.09), mesh(cone(.026, .2, 7), M.barrel, s * .085, .49, -.14, -2.55, 0, s * .28)); return gun(.94, ...p, ...gGrip(M, .08, .18)); }
});
PAIRED[8] = 1; Object.assign(TWO_HANDS, { 7: .3, 9: .42, 10: .44, 11: .42, 12: .36 }); [.13, .1, .07, .24, .06, .02].forEach((k, i) => KICK[i + 7] = k);
Object.assign(SEAT, { 7: [.1, -.06, .5], 8: [.16, -.075, .52], 9: [.2, -.055, .86], 10: [.2, -.14, .8], 11: [.4, -.03, 1], 12: [.34, -.05, .94] });
