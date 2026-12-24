/* Special abilities. A troop has its first from the start and gets a new one at every tenth ability level, and every level in between makes all the ones it has stronger.
   a: a power to trigger (k: kind, cd: how much charge it needs, by: what fills it, landing hits or being near the enemy). p: a lasting effect. The fight rules in duel.js read these numbers.
   In the texts {x} is a number of the ability and {x%} the same as a percentage, both at the level being shown. */
const SKILLS = {
  1: [
    { n: 'Hand grenade', t: 'Throw a grenade where you look. Up to {dmg} damage to everything near where it lands.', a: { k: 'nade', by: 'hit', cd: 9, dmg: 34, r: 5 } },
    { n: 'Quick hands', t: 'Fire {rate%} faster.', p: { rate: .15 } },
    { n: 'Dig in', t: 'Take {dig%} less damage while standing still.', p: { dig: .25 } },
    { n: 'Light feet', t: 'Dash recharges {dash%} faster.', p: { dash: .35 } },
    { n: 'Field bandage', t: 'Heal {amt%} of your health.', a: { k: 'heal', by: 'near', cd: 18, amt: .35 } },
    { n: 'Sharp eye', t: 'Headshots do {head%} more damage.', p: { head: .5 } },
    { n: 'Underdog', t: 'Do {under%} more damage to stronger pieces.', p: { under: .25 } },
    { n: 'Second wind', t: 'Once a fight, survive a deadly hit with {second%} health.', p: { second: .12 } },
    { n: 'Fire rounds', t: 'Your bullets set the enemy alight for {burn} damage a second.', p: { burn: 4 } },
    { n: 'Promotion', t: 'For {time} seconds fight like a queen: {dmg%} more damage, faster fire, and heal {heal%}.', a: { k: 'rage', by: 'hit', cd: 30, time: 8, dmg: .6, rate: .3, spd: .15, heal: .3 } }],
  2: [
    { n: 'Leap', t: 'Jump far and high, even onto a platform, and crash down for {dmg} damage.', a: { k: 'leap', by: 'near', cd: 8, dmg: 42, r: 5.5 } },
    { n: 'Gallop', t: 'Run {spd%} faster.', p: { spd: .1 } },
    { n: 'Flanker', t: 'Do {flank%} more damage from the side or behind.', p: { flank: .3 } },
    { n: 'Double dash', t: 'Dash twice before it needs to recharge, and recharge {dash%} faster.', p: { twice: 1, dash: .05 } },
    { n: 'Smoke bomb', t: 'Vanish for {time} seconds or until you shoot. Your first second of fire does double damage.', a: { k: 'cloak', by: 'near', cd: 16, time: 5 } },
    { n: 'Hit and run', t: 'Run {chase%} faster for 2 seconds after you hit.', p: { chase: .25 } },
    { n: 'Rolling fire', t: 'Do {roll%} more damage for a second after a dash.', p: { roll: .4 } },
    { n: 'Blood oath', t: 'Heal {steal%} of the damage you do.', p: { steal: .22 } },
    { n: 'Ricochet', t: 'Bullets that hit cover bounce once, towards the enemy if they can, with {bk%} of their damage left.', p: { bounce: 1, bk: .7 } },
    { n: 'Cavalry charge', t: 'For {time} seconds run and shoot much faster, with endless dashes.', a: { k: 'rage', by: 'hit', cd: 28, time: 7, dmg: .25, rate: .5, spd: .4, dashes: 1 } }],
  3: [
    { n: 'Holy shield', t: 'A shield that soaks up damage worth {amt%} of your health, for {time} seconds.', a: { k: 'shield', by: 'hit', cd: 15, amt: .28, time: 7 } },
    { n: 'Steady steps', t: 'Walk at full speed while scoped, and run {spd%} faster.', p: { glide: 1, spd: .03 } },
    { n: 'Long shot', t: 'Do {far%} more damage from far away.', p: { far: .2 } },
    { n: 'Prayer', t: 'Heal {regen%} a second when you have not been hit for 4 seconds.', p: { regen: .04 } },
    { n: 'Judgement', t: 'For {time} seconds see the enemy through cover and do {more%} more damage to them.', a: { k: 'mark', by: 'hit', cd: 16, time: 7, more: .3 } },
    { n: 'Piercing rounds', t: 'Bullets go through one piece of cover, with {pk%} of their damage left.', p: { pierce: 1, pk: .6 } },
    { n: 'Frost rounds', t: 'Hits slow the enemy by {chill%} for a moment.', p: { chill: .35 } },
    { n: 'Swift bolt', t: 'Fire {rate%} faster.', p: { rate: .14 } },
    { n: 'Last rites', t: 'Do {finish%} more damage to enemies below 35% health.', p: { finish: .25 } },
    { n: 'Wrath of heaven', t: '{n} pillars of light strike wherever the enemy goes, for {dmg} damage each.', a: { k: 'sky', by: 'hit', cd: 28, n: 6, gap: .45, dmg: 20, r: 3.2, light: 1 } }],
  4: [
    { n: 'Raise wall', t: 'Pull a stone wall out of clear floor in front of you for {time} seconds.', a: { k: 'wall', by: 'near', cd: 12, time: 8 } },
    { n: 'Thick stone', t: 'Take {armor%} less damage.', p: { armor: .1 } },
    { n: 'Breach', t: 'Do {close%} more damage up close.', p: { close: .25 } },
    { n: 'Spikes', t: 'Send {thorns%} of the damage you take back to the enemy.', p: { thorns: .2 } },
    { n: 'Ground slam', t: 'Shake the floor: {dmg} damage to an enemy near you, even behind cover, and slow them.', a: { k: 'quake', by: 'near', cd: 12, dmg: 44, r: 11, slow: .5 } },
    { n: 'Bigger drum', t: 'Two more pellets in every shot, and fire {rate%} faster.', p: { pellets: 2, rate: .02 } },
    { n: 'Hold the gate', t: 'Take {stand%} less damage below 40% health.', p: { stand: .3 } },
    { n: 'Heavy shells', t: 'Hits slow the enemy by {chill%} for a moment.', p: { chill: .3 } },
    { n: 'Buttress', t: 'Have {hp%} more health.', p: { hp: .2 } },
    { n: 'Fortress', t: 'For {time} seconds take {armor%} less damage and fire {rate%} faster.', a: { k: 'rage', by: 'hit', cd: 28, time: 7, dmg: .1, rate: .4, spd: 0, armor: .65 } }],
  5: [
    { n: 'Blink', t: 'Appear up to {dist} metres away, even on a platform. You stay invisible for 0.75 seconds, even while you shoot, and do {more%} more damage for 2 seconds.', a: { k: 'blink', by: 'near', cd: 6, dist: 11, more: .6 } },
    { n: 'Crown jewels', t: 'Start every fight with a shield worth {ward%} of your health.', p: { ward: .3 } },
    { n: 'Elegance', t: '{evade%} of bullets pass you by.', p: { evade: .16 } },
    { n: 'Crescendo', t: 'Keep firing and your damage climbs, up to {ramp%} more.', p: { ramp: .4 } },
    { n: 'Plasma orbs', t: 'Release {n} orbs that chase the enemy round corners, for {dmg} damage each.', a: { k: 'orbs', by: 'hit', cd: 11, n: 5, dmg: 36 } },
    { n: 'Scorch', t: 'Your plasma sets the enemy alight for {burn} damage a second.', p: { burn: 9 } },
    { n: 'Drain', t: 'Heal {steal%} of the damage you do.', p: { steal: .16 } },
    { n: 'Grace', t: 'Dash recharges {dash%} faster.', p: { dash: .4 } },
    { n: 'Overcharge', t: 'Fire {rate%} faster.', p: { rate: .2 } },
    { n: 'Supernova', t: 'Burst into light: up to {dmg} damage all around you, and plasma in every direction.', a: { k: 'nova', by: 'hit', cd: 24, dmg: 110, r: 18, n: 24 } }],
  6: [
    { n: 'Royal rook', t: 'Summon a rook that hunts the enemy down with a shotgun for {time} seconds, up stairs and ladders too. It has {hp} health.', a: { k: 'guard', by: 'hit', cd: 14, time: 13, dmg: 3.6, hp: 80 } },
    { n: 'Royal armour', t: 'Take {armor%} less damage.', p: { armor: .12 } },
    { n: 'Decree', t: 'Every sixth shot does triple damage, and you fire {rate%} faster.', p: { nth: 6, rate: .03 } },
    { n: 'Treasury', t: 'Have {hp%} more health.', p: { hp: .15 } },
    { n: 'Kneel', t: 'Order an enemy you can see to kneel: they can hardly move for {time} seconds.', a: { k: 'kneel', by: 'near', cd: 15, time: 3, slow: .8 } },
    { n: 'Long live the King', t: 'Heal {regen%} a second when you have not been hit for 4 seconds.', p: { regen: .04 } },
    { n: 'Last stand', t: 'Do {last%} more damage below 40% health.', p: { last: .5 } },
    { n: 'Bursting shells', t: 'Your shells explode and hurt enemies within {splash} metres of where they land.', p: { splash: 3 } },
    { n: 'Iron will', t: 'Once a fight, survive a deadly hit with {second%} health.', p: { second: .25 } },
    { n: 'Royal bombardment', t: '{n} cannon shells rain down around the enemy, for {dmg} damage each.', a: { k: 'sky', by: 'hit', cd: 30, n: 10, gap: .3, dmg: 34, r: 4.2 } }]
};
/* The reward for level 100: all three powers are ready when a fight starts. */
['Passed pawn', 'Grand tour', 'Archbishop', 'Citadel', 'Empress', 'Emperor'].forEach((n, i) => SKILLS[i + 1].push({ n, t: 'Start every fight with all three powers fully charged.', p: { master: 1 } }));
const SKILLSTEP = 10, SKILLN = 11, SLOTAT = [0, 4, 9]; // which of them are powers
const unlockAt = i => i ? i * SKILLSTEP : 1, skillCount = lv => lv < 1 ? 0 : Math.min(SKILLN, Math.floor(lv / SKILLSTEP) + 1);
/* What every level past the one that unlocked an ability adds to it, as a share of its first value. Charge needed goes down instead. */
const GROW_A = { cd: -.0026, dmg: .009, hp: .01, amt: .006, time: .005, more: .006, heal: .006, rate: .005, spd: .004, armor: .002, r: .002, dist: .006, n: .006, slow: .0006 };
const GROW_P = { rate: .008, dig: .006, dash: .007, head: .012, under: .012, second: .012, burn: .012, spd: .006, flank: .01, chase: .008, roll: .01, steal: .008, regen: .006, chill: .005, far: .012, finish: .014, armor: .006, close: .01, thorns: .012, stand: .006, hp: .007, evade: .007, ramp: .01, ward: .008, last: .012, splash: .006, pk: .008, bk: .008 };
/* One ability as it is at a level: its own numbers, grown. */
function skillAt(t, i, lv) { const S = SKILLS[t][i], G = S.a ? GROW_A : GROW_P, k = Math.max(0, Math.min(100, lv) - unlockAt(i)), o = {}; for (const [x, v] of Object.entries(S.a || S.p)) o[x] = typeof v === 'number' && G[x] ? x === 'n' ? Math.floor(v * (1 + G.n * k) + .001) : v * (1 + G[x] * k) : v; return o; }
/* Its description. dm: the troop's weapon bonus, which powers share. */
function skillText(t, i, lv, dm = 1) { const o = skillAt(t, i, Math.max(lv, unlockAt(i))), f = v => String(+v.toFixed(v < 30 ? 1 : 0)); return SKILLS[t][i].t.replace(/\{(\w+)(%?)\}/g, (_, k, p) => p ? f(o[k] * 100) + '%' : f(o[k] * (k === 'dmg' || k === 'burn' || k === 'hp' ? dm : 1))); }
/* What a troop of this level can do: p sums the lasting effects, a holds its powers. */
function skillsOf(t, lv, know) { // know: the abilities learnt, for troops with an upgrade tree. Without it they come by level
  const n = skillCount(lv), has = i => know ? know.includes(i) : i < n, p = {}; for (let i = 0; i < SKILLN; i++) if (has(i) && SKILLS[t][i].p) for (const [k, v] of Object.entries(skillAt(t, i, lv))) p[k] = (p[k] || 0) + v;
  return { p, a: SLOTAT.map(i => has(i) ? { ...skillAt(t, i, lv), count: skillAt(t, i, lv).n, n: SKILLS[t][i].n } : null) };
}
