/* The new campaign, tried out on one season. Thirty levels on a branching map, with prizes, unlocks, injuries, cards, boss moves, a rival and secrets.
   It has a save of its own. While the player is in here, its gold, army and upgrades stand in for the ones in the Wallet, so the shop round and the upgrade trees work as they are;
   whatever the Wallet writes down meanwhile still holds the real ones (see Wallet.whole). The map is drawn in springmap.js, the screens are run from springui.js. */
const AREAS = { // n, gold for a win, for a star, for a fight won, fewest pieces you set out with
  village: { n: 'The Village', pay: [90, 10, 5], min: 3 }, stable: { n: 'Stable road', pay: [140, 15, 8], min: 4 }, abbey: { n: 'Abbey road', pay: [140, 15, 8], min: 4 },
  cross: { n: 'The Crossroads', pay: [200, 20, 10], min: 6 }, safe: { n: 'Safe road', pay: [240, 20, 12], min: 6 }, cursed: { n: 'Cursed road', pay: [360, 25, 15], min: 6 },
  hidden: { n: 'Hidden road', pay: [360, 25, 15], min: 6 }, castle: { n: 'Spring castle', pay: [850, 40, 15], min: 6 } };
/* How strong the enemies of every level are: their level, how well they shoot, how far they think, and a king's own level. It climbs along each road. Whichever road is taken second is LATE levels stronger, because the army that walks it is too. */
const LATE = 4, FOES = [
  [1, .05, 0], [1, .12, 0], [2, .2, 0], [3, .27, 1],
  [4, .32, 1], [5, .35, 0], [6, .38, 1], [7, .4, 1], [8, .42, 1], [8, .44, 1], [9, .44, 1, 10],
  [4, .32, 1], [5, .35, 1], [6, .38, 1], [7, .4, 1], [8, .42, 1], [8, .44, 0], [9, .44, 1, 10],
  [14, .52, 1], [14, .5, 1], [15, .52, 1], [16, .54, 1], [17, .56, 1],
  [18, .6, 2], [19, .6, 0], [20, .65, 2], [20, .66, 2],
  [18, .6, 2], [19, .64, 2],
  [21, .64, 2, 18]];
/* id, area, name, goal [kind, number, piece], army [-, pawns, knights, bishops, rooks, queens, king], line-up, prize, and anything else */
const SPRING = [
  [1, 'village', 'Meadow Gate', ['mate'], [0, 3, 0, 0, 0, 0, 1], 'line', ['gold', 60], { sky: 'dawn', t: 'A sleepy king with three pawns.' }],
  [2, 'village', 'Clover Lane', ['rout'], [0, 4, 0, 0, 0, 0, 1], 'scatter', ['pawn'], { t: 'Pawns are scattered everywhere.' }],
  [3, 'village', 'Robin\u2019s Green', ['flag', 2], [0, 5, 0, 0, 0, 0, 1], 'wedge', ['step'], { flag: 0x43, blocks: [0x42, 0x44], t: 'The flag is squeezed between two hedges.' }],
  [4, 'village', 'Mill Bridge', ['promote'], [0, 5, 0, 0, 0, 0, 1], 'checker', ['infirmary'], { blocks: [0x40, 0x41, 0x42, 0x45, 0x46, 0x47], sky: 'mist', t: 'A wall of hedges with one gap in the middle.' }],
  [5, 'stable', 'Muddy Paddock', ['hunt', 1, 2], [0, 5, 1, 0, 0, 0, 1], 'line', ['gold', 90], { t: 'You meet your first enemy knight.' }],
  [6, 'stable', 'The Jumps', ['race', 32], [0, 5, 1, 0, 0, 0, 1], 'line', ['unlock', 2], { lend: 2, blocks: [0x32, 0x35, 0x41, 0x43, 0x44, 0x46], t: 'You borrow a knight, and hedges fill the middle. Knights jump over them.' }],
  [7, 'stable', 'Foal Field', ['few', 4], [0, 8, 0, 0, 0, 0, 1], 'mass', ['pawn'], { kind: 'horde', sky: 'dawn', map: 4, t: 'A horde of pawns.' }],
  [8, 'stable', 'Hay Barn', ['hold', 16], [0, 4, 2, 0, 0, 0, 1], 'flank', ['heal'], { kind: 'cavalry', sky: 'rain', t: 'The riders all come from one side.' }],
  [9, 'stable', 'Blacksmith\u2019s Ford', ['flag', 3], [0, 5, 1, 0, 0, 0, 1], 'guard', ['cards'], { hard: 1, star: 2, flag: 0x44, blocks: [0x30, 0x31, 0x36, 0x37], t: 'A champion knight guards the ford.' }],
  [10, 'stable', 'Moonlit Gallop', ['rout'], [0, 4, 2, 0, 0, 0, 1], 'checker', ['knightstep'], { mod: 'swift', sky: 'night', kind: 'cavalry', t: 'Night, and everyone runs faster.' }],
  [11, 'stable', 'The Hare King', ['mate'], [0, 4, 3, 0, 0, 0, 1], 'guard', ['boss', 'charge'], { boss: 'hare', kind: 'cavalry', sky: 'dawn', t: 'He leaps across the board like a knight.' }],
  [12, 'abbey', 'Chapel Steps', ['hunt', 1, 3], [0, 5, 0, 1, 0, 0, 1], 'line', ['heal'], { t: 'You meet your first enemy bishop.' }],
  [13, 'abbey', 'Cloister Garden', ['march', 6], [0, 5, 0, 1, 0, 0, 1], 'checker', ['unlock', 3], { lend: 3, blocks: [0x32, 0x35], t: 'You borrow a bishop. Walk your king through the garden.' }],
  [14, 'abbey', 'Bell Tower', ['hold', 16], [0, 4, 0, 2, 0, 0, 1], 'line', ['step'], { mod: 'fog', sky: 'mist', kind: 'clergy', t: 'Fog rolls through the fights.' }],
  [15, 'abbey', 'Candle Walk', ['promote'], [0, 5, 0, 1, 0, 0, 1], 'flank', ['gold', 90], { mod: 'dark', sky: 'night', t: 'The candles are out, so fights are dark.' }],
  [16, 'abbey', 'Herb Garden', ['few', 4], [0, 6, 0, 1, 0, 0, 1], 'wedge', ['pawn'], { mod: 'vamp', blocks: [0x42, 0x35, 0x46, 0x31], white: 0x42, t: 'The herbs heal whoever lands a hit.' }],
  [17, 'abbey', 'Flooded Crypt', ['race', 32], [0, 5, 0, 2, 0, 0, 1], 'guard', ['cards'], { hard: 1, mod: 'ice', sky: 'rain', kind: 'clergy', t: 'The floor is wet, and everyone slides.' }],
  [18, 'abbey', 'The Rain King', ['mate'], [0, 4, 0, 3, 0, 0, 1], 'guard', ['boss', 'storm'], { boss: 'rain', kind: 'clergy', sky: 'rain', t: 'Puddles close squares while you play.' }],
  [19, 'cross', 'Broken Signpost', ['mate'], [0, 6, 1, 1, 0, 0, 1], 'line', ['forge'], { kind: 'mirror', sky: 'mist', t: 'Somebody has been studying you.' }],
  [20, 'safe', 'Picnic Hill', ['rout'], [0, 6, 1, 1, 0, 0, 1], 'scatter', ['gold', 120], { t: 'The gentler road, with no twist.' }],
  [21, 'safe', 'Beekeeper\u2019s Bridge', ['few', 5], [0, 6, 1, 1, 0, 0, 1], 'line', ['step'], { blocks: [0x40, 0x41, 0x42, 0x45, 0x46, 0x47], sky: 'dawn', t: 'A narrow crossing.' }],
  [22, 'safe', 'Tulip Fields', ['promote'], [0, 5, 1, 2, 0, 0, 1], 'line', ['pawn'], { t: 'A wide open board.' }],
  [23, 'safe', 'Market Gate', ['march', 6], [0, 6, 2, 1, 0, 0, 1], 'checker', ['gold', 260], { blocks: [0x31, 0x43, 0x35, 0x47], t: 'They stand in a chequered line.' }],
  [24, 'cursed', 'Crooked Tree', ['hunt', 2, 2], [0, 5, 2, 1, 0, 0, 1], 'wedge', ['step'], { mod: 'fog', sky: 'mist', t: 'Two targets in the fog.' }],
  [25, 'cursed', 'Thorn Gate', ['race', 40], [0, 5, 1, 2, 0, 0, 1], 'guard', ['gem', 1], { mod: 'glass', blocks: [0x40, 0x47, 0x33, 0x34], t: 'Everyone has half their health.' }],
  [26, 'cursed', 'Black Orchard', ['hold', 18], [0, 6, 2, 2, 0, 0, 1], 'flank', ['gold', 260], { mod: 'dark', sky: 'night', t: 'Lights out in every fight.' }],
  [27, 'cursed', 'Witch\u2019s Well', ['few', 5], [0, 5, 1, 0, 1, 0, 1], 'guard', ['crossbow'], { hard: 1, star: 4, up: 6, sky: 'night', t: 'One huge champion, a rook.' }],
  [28, 'hidden', 'Fox Hole', ['flag', 3], [0, 5, 1, 2, 0, 0, 1], 'scatter', ['healall'], { mod: 'heads', flag: 0x43, sky: 'dawn', t: 'Only headshots hurt much.' }],
  [29, 'hidden', 'Moon Gate', ['march', 7], [0, 5, 2, 1, 0, 0, 1], 'guard', ['backdoor'], { hard: 1, sky: 'night', t: 'Tiptoe past a royal guard.' }],
  [30, 'castle', 'The Spring King', ['mate'], [0, 6, 2, 2, 0, 0, 1], 'guard', ['boss', 'pack'], { boss: 'spring', sky: 'dawn', t: 'He uses three moves and gets up once. His flower beds grow pawns.' }]
].map(([id, a, n, [k, g, p], army, form, prize, more]) => ({ id, a, n, goal: { k, n: g, t: p }, army, form, prize, blocks: [], flag: 0, mod: '', sky: '', kind: 'mixed', ...more }));
const LV = id => SPRING[id - 1];
/* Which stops lie next to which. The pawn walks along these, and so does a rival. */
const WAYS = [[1, 2], [2, 3], [3, 4], [4, 5], [4, 12], [5, 6], [6, 7], [7, 8], [8, 9], [9, 10], [10, 11], [12, 13], [13, 14], [14, 15], [15, 16], [16, 17], [17, 18], [11, 19], [18, 19], [19, 20], [20, 21], [21, 22], [22, 23], [19, 24], [24, 25], [25, 26], [26, 27], [19, 28], [28, 29], [23, 30], [27, 30], [29, 30]], NEXTTO = id => WAYS.flatMap(([a, b]) => a === id ? [b] : b === id ? [a] : []);

/* ---------- cards. g: chess, fight or wild; r: 0 common to 3 legendary, 4 a rival's trophy ---------- */
const RARE = ['Common', 'Uncommon', 'Rare', 'Legendary', 'Trophy'], CARDS = {
  medic: { n: 'Field Medic', g: 'chess', r: 0, icon: 'heal', t: 'The first piece you lose in a level is not injured.' },
  undo: { n: 'Second Thoughts', g: 'chess', r: 0, icon: 'undo', t: 'Once a level, take back a move that did not start a fight.' },
  post: { n: 'Forward Post', g: 'chess', r: 0, icon: 'flag', t: 'Your middle pawn starts on row four.' },
  short: { n: 'Shortcut', g: 'chess', r: 1, icon: 'boot', t: 'Goals ask for a little less.' },
  promo: { n: 'Field Promotion', g: 'chess', r: 2, icon: 'cap', t: 'A pawn that wins two fights becomes a knight or a bishop for that level.' },
  retreat: { n: 'Fighting Retreat', g: 'chess', r: 2, icon: 'leap', t: 'Once a level, an attacker that loses goes back to its square instead of falling.' },
  spot: { n: 'Choose Your Spot', g: 'fight', r: 0, icon: 'target', t: 'When you are attacked, pick where you start: the floor, behind cover or on high ground.' },
  crew: { n: 'Stage Crew', g: 'fight', r: 0, icon: 'shield', t: 'Chandeliers, trapdoors and fires in the hall cannot hurt you.' },
  pocket: { n: 'Pocket Change', g: 'fight', r: 0, icon: 'bag', t: 'The first fight you win in each level pays 25 gold.' },
  jam: { n: 'Jammed Guns', g: 'fight', r: 1, icon: 'auto', t: 'The enemy cannot shoot for the first 2 seconds.' },
  twist: { n: 'Twist of Fate', g: 'fight', r: 1, icon: 'orbs', t: 'Before a level, swap its fight twist for another one.' },
  wounds: { n: 'Old Wounds', g: 'fight', r: 2, icon: 'burn', t: 'When you lose a fight, half the damage you did stays on the winner.' },
  blood: { n: 'Blood Money', g: 'wild', r: 0, icon: 'steal', t: 'Levels pay half as much again, but enemies are 3 levels stronger.' },
  keg: { n: 'Powder Keg', g: 'wild', r: 1, icon: 'nova', t: 'Six extra exploding barrels stand in every hall.' },
  crowd: { n: 'Crowded Field', g: 'wild', r: 1, icon: 'friends', t: 'Both armies get a free pawn.' },
  first: { n: 'First Blood', g: 'wild', r: 2, icon: 'dig', t: 'The first hit of every fight does double damage, whoever lands it.' },
  open: { n: 'Open House', g: 'wild', r: 3, icon: 'crown', t: 'From move 20 on, any piece can attack either king from anywhere.' },
  tclose: { n: 'Brawler\u2019s Knuckles', g: 'fight', r: 4, icon: 'close', t: 'Your army does 12% more damage up close.', x: { close: .12 } },
  tstill: { n: 'Patient\u2019s Stool', g: 'fight', r: 4, icon: 'dig', t: 'Your army takes 20% less damage while standing still.', x: { dig: .2 } },
  tshow: { n: 'Show-off\u2019s Rings', g: 'fight', r: 4, icon: 'star', t: 'Your army fires 7% faster.', x: { rate: .07 } },
  thaste: { n: 'Hasty Boots', g: 'fight', r: 4, icon: 'boot', t: 'Your army runs 8% faster.', x: { spd: .08 } },
  tsly: { n: 'Sly Charm', g: 'fight', r: 4, icon: 'evade', t: '6% of bullets pass your army by.', x: { evade: .06 } },
  tfog: { n: 'Fog Lantern', g: 'fight', r: 4, icon: 'far', t: 'Fog and darkness never settle in your fights.' } };

/* ---------- boss moves your king can wear, and the rivals ---------- */
const SEALS = { charge: { n: 'Charge', icon: 'boot', cd: 14, t: 'Run where you look and shove whoever you hit. Running into a wall stuns you.' }, storm: { n: 'Storm', icon: 'sky', cd: 20, t: 'Four pillars of light chase the enemy.' }, pack: { n: 'Pack', icon: 'friends', cd: 22, t: 'A pawn runs in and draws their fire.' } };
const TRAITS = { Brawler: { x: { close: .2 }, card: 'tclose', t: 'It hits harder up close.' }, Patient: { x: { dig: .3 }, card: 'tstill', t: 'It is tough while it stands still.' }, 'Show-off': { x: { rate: .12 }, card: 'tshow', t: 'It shoots faster.' }, Hasty: { x: { spd: .18 }, card: 'thaste', t: 'It runs faster.' }, Sly: { x: { evade: .1 }, card: 'tsly', t: 'Some bullets miss it.' }, Fogbringer: { x: {}, mod: 'fog', card: 'tfog', t: 'It brings fog to its fights.' } };
const RIVALS2 = [ // piece, name, scar, trait, what it says
  [1, 'Nettle Pawnbreaker', 'a nicked head', 'Hasty', 'Two of yours. One of me. Do the sums.'], [4, 'Bram the Unmoved', 'a pitted side', 'Patient', 'You came to me. You all come to me.'], [1, 'Pip Giantkiller', 'a row of dents', 'Show-off', 'Your knight was tall. Was.'], [3, 'Hollis of the Rain', 'a clean hole', 'Fogbringer', 'Listen for the drip. Then duck.'],
  [4, 'Mother Cudgel', 'a nicked battlement', 'Brawler', 'Come closer, dear.'], [2, 'Fennick Twice-Lucky', 'a hole through the ear', 'Sly', 'Your bishop aimed well. I moved better.'], [1, 'Tansy Roadblock', 'a dented collar', 'Patient', 'This road is shut.'], [2, 'Corvin the Collector', 'a nicked muzzle', 'Show-off', 'A pawn and a bishop. I need a rook.'],
  [3, 'Brother Ash', 'a singed hood', 'Patient', 'I counted your steps at the mill.'], [2, 'Gallop Jack', 'a pitted flank', 'Hasty', 'Too slow last time. Too slow now.'], [4, 'Old Mortar', 'a clean hole', 'Brawler', 'The wind whistles through me. It says your name.'], [1, 'Marrow Gatecrasher', 'half a head missing', 'Brawler', 'You took half. I kept the angry half.']];
const QUILL = [3, 'Dame Quill', 'an ink-black crack', 'Sly', 'I heard you never lose. How dull.'];

/* ---------- secrets ---------- */
const SECRETS = [
  { n: 'The stone rider', road: 'stable', c: 'The stone rider guards more than the hall.', where: 'Look in the fighting hall on the Stable road.', a: 'In a fight on the Stable road, shoot the stone statue of a knight until it breaks.' },
  { n: 'The white hedge', road: 'abbey', c: 'One hedge blooms white. Keep it company.', where: 'Look at the board in the Herb Garden.', a: 'In the Herb Garden, leave a piece beside the white hedge for three enemy moves.' },
  { n: 'The toppled pawn', road: 'cross', c: 'A stone pawn lies at the Crossroads: \u201cGet me across.\u201d', where: 'Look at the map, by the Crossroads.', a: 'Promote a pawn in any Spring level, then click the toppled stone pawn at the Crossroads.' }];
const CROWN = { hare: 'the Hare King', rain: 'the Rain King', spring: 'the Spring King', hidden: 'the Hidden road', fights: 'three fights won by your king' };

/* ---------- the save ---------- */
const SWAP = ['coins', 'gems', 'army', 'field', 'troops', 'spare', 'arms', 'auto', 'sights', 'asc', 'stars', 'sky', 'got', 'stat'], FIGHTERS = 10, YARD = ROWS * 8;

/* ---------- the castle ---------- */
/* What a level of each building is worth; the first number belongs to level 0. The mine: gold an hour, and how much it holds. */
const MINERATE = [0, 24, 40, 60, 85, 120], MINEHOLD = [0, 120, 240, 420, 680, 1080], ROOMS = [12, 12, 14, 15, 15, 15], VILLAGERS = [0, 0, 0, 0, 1, 2], HEALS = [0, 1, 2, 2, 3, 3], REST = [10, 10, 10, 20, 20, 30], SMITHS = [0, 0, 5, 4, 3, 2], pc = (n, l) => `${n * l}%`;
/* n: name, icon: its picture (see CASTLEART in springui.js), line: what the player reads under it, cost: gold for each level, own: the level it has from the start,
   tag: a few words for its tile, give: what it does at a level as [what, how much], so that this level and the next can stand side by side. */
const BUILDINGS = {
  keep: { n: 'Keep', icon: 'bkeep', own: 1, line: 'The heart of your castle. Nothing else can grow taller than the keep.', cost: [0, 0, 200, 450, 850, 1500], tag: l => `Levels up to ${l}`, give: l => [['Other buildings', `up to ${l}`], ['Extra cards to carry', l > 4 ? 2 : l > 2 ? 1 : 0]] },
  mine: { n: 'Gold mine', icon: 'bmine', line: 'Your miners never sleep. They dig while you play, and while the game is closed.', cost: [0, 100, 220, 400, 700, 1100], tag: l => l ? `${MINERATE[l]} an hour` : 'Gold over time', give: l => [['Gold an hour', MINERATE[l]], ['Holds', MINEHOLD[l]]] },
  farm: { n: 'Farm', icon: 'bfarm', line: 'Bread for the march out, and sacks of grain to sell on the way back.', cost: [0, 120, 240, 420, 700, 1100], tag: l => l ? `+${pc(6, l)} level gold` : 'Richer levels', give: l => [['Gold from levels', '+' + pc(6, l)]] },
  barracks: { n: 'Barracks', icon: 'bbarracks', own: 1, line: 'Beds, boots and bad singing. This is where your army lives.', cost: [0, 0, 400, 800, 1000, 1400], tag: l => `${ROOMS[l]} places`, give: l => [['Places in the army', ROOMS[l]], ['Village pawns in each level', VILLAGERS[l]]] },
  yard: { n: 'Training yard', icon: 'byard', line: 'Straw dummies, wooden swords and one very loud sergeant.', cost: [0, 120, 260, 480, 800, 1250], tag: l => l ? `+${pc(3, l)} damage` : 'Harder hits', give: l => [['Army damage', '+' + pc(3, l)]] },
  walls: { n: 'Walls', icon: 'bwalls', line: 'Thick stone teaches a soldier how to stand.', cost: [0, 120, 260, 480, 800, 1250], tag: l => l ? `+${pc(4, l)} health` : 'More health', give: l => [['Army health', '+' + pc(4, l)]] },
  stables: { n: 'Stables', icon: 'bstables', line: 'Even your rooks run faster with a horse behind them.', cost: [0, 90, 180, 330, 550, 850], tag: l => l ? `+${(1.6 * l).toFixed(1).replace('.0', '')}% speed` : 'Faster feet', give: l => [['Army speed', `+${(1.6 * l).toFixed(1).replace('.0', '')}%`]] },
  tower: { n: 'Watchtower', icon: 'btower', line: 'From up here you see the reload before the shot.', cost: [0, 100, 220, 400, 680, 1050], tag: l => l ? `+${pc(2, l)} fire rate` : 'Faster shots', give: l => [['Army fire rate', '+' + pc(2, l)]] },
  chapel: { n: 'Chapel', icon: 'bchapel', line: 'A quiet minute before a loud fight.', cost: [0, 90, 180, 330, 550, 850], tag: l => l ? `${pc(15, l)} charged` : 'Ready powers', give: l => [['Abilities start charged', pc(15, l)]] },
  library: { n: 'Library', icon: 'blibrary', line: 'Someone made all these mistakes before you, and wrote them down.', cost: [0, 100, 220, 400, 680, 1050], tag: l => l ? `${pc(5, l)} off upgrades` : 'Cheaper upgrades', give: l => [['Upgrade trees cost', l ? `${pc(5, l)} less` : 'full price']] },
  infirmary: { n: 'Infirmary', icon: 'binfirmary', gift: 4, line: 'Clean sheets, warm soup and no questions about how it happened.', cost: [0, 0, 350, 550, 850, 1200], tag: l => l ? `Heals ${HEALS[l]} a win` : 'Not open yet', give: l => [['Healed after a win', HEALS[l]], ['Shield after a rest', l ? REST[l] + '%' : 'none']] },
  forge: { n: 'Forge', icon: 'bforge', gift: 19, line: 'The fire never goes out, and neither does the hammering.', cost: [0, 0, 400, 650, 950, 1400], tag: l => l ? l > 1 ? `Free step every ${SMITHS[l]}` : 'Trees open to 6' : 'Not lit yet', give: l => [['Rows open in the trees', l ? 6 : 3], ['Free upgrade step', SMITHS[l] ? `every ${SMITHS[l]} new wins` : 'none']] } };
const BKEYS = Object.keys(BUILDINGS);
/* How much stronger one level makes a piece, measured over simulated fights: what the castle adds is counted in these. */
const EVENLV = .03;
const Spring = {
  on: false, S: null, wasEasy: false, stash: null,
  fresh() { return { v: 1, coins: 0, gems: 0, army: [...START], field: fieldOf(START), troops: newTroops(), spare: {}, arms: {}, auto: {}, own: [], sights: {}, won: {}, at: 1, hurt: [], ready: [], rest: [], open: [1], inf: 0, forge: 0, bar: 0, streak: 0, cards: [], worn: [], slots: 3, seen: [], offer: null, todo: [], seals: [], seal: '', crown: [], sec: [], promo: 0, back: 0, rival: null, met: [], calm: 0, kings: 0, kept: '', hint: [0, 0, 0], first: '', twist: {}, told: [], ev: Road.fresh(), build: Object.fromEntries(BKEYS.map(k => [k, BUILDINGS[k].own || 0])), mine: { at: 0, had: 0 }, left: 0, smith: 0 }; },
  clean(o) {
    const F = this.fresh(), n = (v, a, b) => Math.max(a, Math.min(b, Math.floor(+v || 0))), list = (l, ok) => Array.isArray(l) ? [...new Set(l.filter(ok))] : []; if (!o || o.v !== 1) return F; const S = { ...F, ev: Road.clean(o.ev) };
    S.arms = Object.fromEntries([1, 2, 3, 4, 5, 6].filter(t => o.arms?.[t]).map(t => [t, 1])); S.troops = Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, grown(o.troops?.[t]?.alt && S.arms[t] ? t + ALT : t, o.troops?.[t]?.n)])); S.spare = Object.fromEntries(Object.keys(S.arms).map(t => [t, grown(S.troops[t].alt ? +t : +t + ALT, o.spare?.[t]?.n)]));
    S.field = cleanField(o.field, START); S.army = countOf(S.field); S.coins = n(o.coins, 0, 1e6); S.gems = n(o.gems, 0, 999); S.auto = Object.fromEntries([1, 2, 3, 4, 5, 6].filter(t => o.auto?.[t]).map(t => [t, 1])); S.own = list(o.own, x => /^sight\.\w+\.\d$/.test(x)); S.sights = Object.fromEntries(Object.entries(o.sights || {}).filter(([t, i]) => S.own.includes(`sight.${i}.${t}`)));
    for (const L of SPRING) { const v = n(o.won?.[L.id], 0, 3); if (v) S.won[L.id] = v; } S.at = n(o.at, 1, 30); const home = q => q >= 0 && q < YARD && S.field[q] && S.field[q] !== 6; S.hurt = list(o.hurt, home); S.ready = list(o.ready, home); S.rest = list(o.rest, home); S.open = list(o.open, t => t >= 1 && t <= 5); if (!S.open.includes(1)) S.open.push(1);
    /* saves from before the castle could be built only know inf, forge and bar */ S.build = Object.fromEntries(BKEYS.map(k => [k, Math.max(n(o.build?.[k], 0, 5), BUILDINGS[k].own || 0, k === 'infirmary' ? n(o.inf, 0, 2) : k === 'forge' ? n(o.forge, 0, 1) : k === 'barracks' ? n(o.bar, 0, 2) + 1 : 0)])); this.old(S); { const t = Date.now(), at = +o.mine?.at || 0; S.mine = { at: S.build.mine ? at > 0 && at <= t ? at : t : 0, had: Math.max(0, Math.min(MINEHOLD[S.build.mine], +o.mine?.had || 0)) }; S.left = n(o.left, 0, t); S.smith = n(o.smith, 0, 9); } S.streak = n(o.streak, 0, 1); S.slots = n(o.slots, 3, 5); S.cards = list(o.cards, c => CARDS[c]); S.worn = list(o.worn, c => S.cards.includes(c)).slice(0, this.carry(S)); S.seen = list(o.seen, c => CARDS[c]); S.offer = o.offer && list(o.offer.l, c => CARDS[c]).length ? { l: list(o.offer.l, c => CARDS[c]), re: n(o.offer.re, 0, 1) } : null; S.todo = Array.isArray(o.todo) ? o.todo.filter(q => q && typeof q.k === 'string').slice(0, 20) : [];
    S.seals = list(o.seals, s => SEALS[s]); S.seal = S.seals.includes(o.seal) ? o.seal : ''; S.crown = list(o.crown, c => CROWN[c]); S.sec = list(o.sec, i => i >= 0 && i < 3); S.promo = n(o.promo, 0, 1); S.back = n(o.back, 0, 1); S.met = list(o.met, i => i >= -1 && i < RIVALS2.length); S.calm = n(o.calm, 0, 9); S.kings = n(o.kings, 0, 99); S.kept = CARDS[o.kept] ? o.kept : ''; S.hint = [0, 1, 2].map(i => n(o.hint?.[i], 0, 99)); S.first = ['hare', 'rain'].includes(o.first) ? o.first : ''; S.told = list(o.told, x => typeof x === 'string').slice(0, 40);
    for (const id in o.twist || {}) if (LV(id)?.mod && MODS[o.twist[id]]) S.twist[id] = o.twist[id]; const r = o.rival; if (r && (r.i === -1 || RIVALS2[r.i]) && LV(r.at)) S.rival = { i: r.i, up: n(r.up, 2, 6), at: r.at, trap: n(r.trap, 0, 1), hp: Math.max(.2, Math.min(1, +r.hp || 1)) }; return S;
  },
  /* Step into Spring, and out again. In between the Wallet carries Spring's gold and army. */
  enter() { if (this.on) return; let o = null; try { o = JSON.parse(localStorage.getItem('duelchess.spring')); } catch (e) {} const S = this.S = this.clean(o), M = Wallet.me; Wallet.flush(); this.stash = { own: M.own }; for (const k of SWAP) { this.stash[k] = M[k]; M[k] = k in S ? S[k] : k === 'asc' ? { n: 0, c: 0, b: {} } : k === 'sky' ? '' : k === 'stat' ? {} : []; } M.own = [...M.own.filter(x => !x.startsWith('sight.')), ...S.own]; this.on = true; Wallet.away = this; this.bless(); },
  leave() { if (!this.on) return; this.save(); const M = Wallet.me; for (const k in this.stash) M[k] = this.stash[k]; this.on = false; this.stash = null; Wallet.away = null; },
  save() { const S = this.S, M = Wallet.me; if (!this.on) return; for (const k of SWAP) if (k in S) S[k] = M[k]; S.own = M.own.filter(x => x.startsWith('sight.')); S.mine = { at: S.build.mine ? Date.now() : 0, had: this.dug() }; S.left = Date.now(); try { localStorage.setItem('duelchess.spring', JSON.stringify(S)); } catch (e) {} },
  reset() { this.S = this.fresh(); const S = this.S, M = Wallet.me; for (const k of SWAP) if (k in S) M[k] = S[k]; M.own = M.own.filter(x => !x.startsWith('sight.')); this.bless(); Wallet.save(); },

  /* ---------- the castle ---------- */
  level(k) { return this.S?.build?.[k] || 0; },
  /* inf, forge and bar are the older names of three buildings. They stay in the save, so an older copy of the game can still read it. */
  old(S) { S.inf = Math.min(2, S.build.infirmary); S.forge = Math.min(1, S.build.forge); S.bar = Math.min(2, Math.max(0, S.build.barracks - 1)); },
  carry(S = this.S) { return S.slots + (S.build.keep > 2) + (S.build.keep > 4); },
  /* What all buildings together do for the army. */
  get buffs() { const l = k => this.level(k); return { dmg: .03 * l('yard'), hp: .04 * l('walls'), spd: .016 * l('stables'), rate: .02 * l('tower'), charge: .15 * l('chapel'), gold: .06 * l('farm') }; },
  /* Damage, health and cheaper trees go the way the blessings do (see ascend.js), so every screen that shows a piece counts them. The player's real blessings are put aside meanwhile. */
  bless() { if (!this.on) return; const B = this.buffs, b = { might: B.dmg / .04, stone: B.hp / .05, thrift: this.level('library') }; for (const k in b) if (!b[k]) delete b[k]; Wallet.me.asc.b = b; },
  /* The rest goes in with a piece as it walks into a fight. */
  lift(L) { const B = this.buffs; return B.spd || B.rate ? { ...L, x: { ...L.x, spd: (L.x?.spd || 0) + B.spd, rate: (L.x?.rate || 0) + B.rate } } : L; },
  /* How many levels of strength all that is worth. */
  get extra() { const B = this.buffs; return Math.round(Math.log((1 + B.dmg) * (1 + B.hp) * (1 + B.rate) * (1 + B.spd * .5)) / EVENLV); },
  /* The army for the table of odds on the board, castle included. */
  get rated() { return Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, { foe: levelOf(Wallet.me.troops[t]) + this.extra }])); },
  set(k, l) { const S = this.S; if (k === 'mine') { const v = this.dug(); S.mine = { at: Date.now(), had: v }; } S.build[k] = Math.max(0, Math.min(5, l)); this.old(S); this.bless(); },
  price(k) { return BUILDINGS[k].cost[this.level(k) + 1] || 0; },
  /* Why a building cannot go up right now, money aside. */
  stuck(k) { const B = BUILDINGS[k], l = this.level(k); return l > 4 ? 'full' : B.gift && !l ? `Clear ${LV(B.gift).n} to open it.` : k !== 'keep' && l >= this.level('keep') ? `Raise your keep to level ${l + 1} first.` : ''; },
  able(k) { return !this.stuck(k) && Wallet.can(this.price(k)); },
  raise(k) { if (!this.able(k)) return false; Wallet.me.coins -= this.price(k); this.set(k, this.level(k) + 1); Wallet.save(); return true; },
  /* The mine digs by the clock, also while the game is closed, until it is full. What it holds is written down with every save. So a clock that was set back only makes it start counting again from now, and one set far ahead fills it once and no more. */
  dug() { const m = this.S.mine, l = this.level('mine'), t = Date.now(); if (!l) return 0; if (!(m.at > 0) || m.at > t) m.at = t; return Math.min(MINEHOLD[l], m.had + (t - m.at) / 36e5 * MINERATE[l]); },
  vault() { if (!this.S) return { gold: 0, max: 0, rate: 0 }; const l = this.level('mine'); return { gold: Math.floor(this.dug()), max: MINEHOLD[l], rate: MINERATE[l] }; },
  collect() { const v = this.dug(), g = Math.floor(v); if (g < 1) return 0; this.S.mine = { at: Date.now(), had: v - g }; Wallet.me.coins += g; Wallet.save(); return g; },
  /* What the Wallet asks while Spring's things are in it. */
  has(t) { return t === 6 || this.S.open.includes(t); },
  get cap() { return Math.min(ARMYMAX, ROOMS[this.level('barracks')]); },
  /* Why a circle of an upgrade tree cannot be reached yet. */
  why(t, id) { const r = NODE[id]?.row || 0; return r > (this.S.forge ? 6 : 3.5) ? this.S.forge ? 'Higher floors open in later seasons' : 'The forge opens this at the Crossroads' : ''; },
  /* Pieces change places on their home squares, and take their bandages along. */
  moved(a, b) { for (const k of ['hurt', 'ready', 'rest']) this.S[k] = this.S[k].map(q => q === a ? b : q === b ? a : q); },
  gone(q) { for (const k of ['hurt', 'ready', 'rest']) this.S[k] = this.S[k].filter(x => x !== q); },
  /* The army was put back in its usual places: hand the bandages out again, kind by kind. */
  tidy(was) { const F = Wallet.me.field; for (const k of ['hurt', 'ready', 'rest']) { const used = new Set(); this.S[k] = this.S[k].map(q => { const t = was[q], at = F.findIndex((x, i) => x === t && !used.has(i)); used.add(at); return at; }).filter(q => q >= 0); } },
  get fit() { return Wallet.me.field.map((t, q) => t && t !== 6 && !this.S.hurt.includes(q) ? q : -1).filter(q => q >= 0); },
  /* Who takes part in the next level: everyone fit who was not told to rest, up to ten. */
  get squad() { return this.fit.filter(q => !this.S.rest.includes(q)).slice(0, FIGHTERS); },
  settleRest() { const l = this.fit.filter(q => !this.S.rest.includes(q)); for (const q of l.slice(FIGHTERS)) this.S.rest.push(q); },

  /* ---------- the map ---------- */
  done(id) { return this.S.won[id] || 0; },
  can(id) { const d = i => this.done(i) > 0, n = this.S.sec; return id === 1 || (id === 5 || id === 12 ? d(4) : id === 19 ? d(11) && d(18) : id === 20 || id === 24 ? d(19) : id === 28 ? d(19) && n.includes(0) && n.includes(1) : id === 29 ? d(28) && n.includes(2) : id === 30 ? d(23) || d(27) || d(29) : d(id - 1)); },
  lock(id) { if (this.can(id)) return ''; const d = i => this.done(i) > 0; if (id === 19) return !d(11) && !d(18) ? 'Beat the Hare King and the Rain King first.' : `Beat ${d(11) ? 'the Rain King' : 'the Hare King'} first.`; if (id === 28) return d(19) ? 'Two secrets keep this door shut: one on each road.' : 'Nobody has found the way in yet.'; if (id === 29) return d(28) ? 'One more secret opens this gate.' : 'Nobody has found the way in yet.'; if (id === 30) return 'Finish the Safe, Cursed or Hidden road first.'; return id === 5 || id === 12 ? 'Clear Mill Bridge first.' : id === 20 || id === 24 ? 'Clear the Crossroads first.' : `Clear ${LV(id - 1).n} first.`; },
  /* The stops from one to another over open ones. */
  path(a, b) { const from = { [a]: 0 }, l = [a]; while (l.length) { const c = l.shift(); if (c === b) break; for (const n of NEXTTO(c)) if (!(n in from) && (this.can(n) || n === b)) { from[n] = c; l.push(n); } } if (!(b in from)) return [b]; const out = []; for (let c = b; c && c !== a; c = from[c]) out.unshift(c); return out; },
  get cleared() { return Object.keys(this.S.won).length; },
  /* How the player's army compares: the average level of those who would go, counted by what they are worth. */
  get power() { return this.plain + this.extra; },
  get plain() { const l = this.squad.map(q => Wallet.me.field[q]).concat(6), w = [0, 1, 3, 3, 5, 9, 3]; let a = 0, b = 0; for (const t of l) { a += levelOf(Wallet.me.troops[t]) * w[t]; b += w[t]; } return Math.round(a / b); },
  rate(lv) { const d = this.power - lv, n = this.squad.length; return d >= 3 ? ['Easy', 'easy'] : d >= -2 && n > 3 || lv < 2 ? ['Fair', 'fair'] : d >= -5 ? ['Hard', 'hard'] : ['Deadly', 'dead']; },
  prizeText(L) { const [k, v] = L.prize, name = t => LOADOUT[t].name.toLowerCase(); return { gold: `${v} extra gold`, pawn: 'A free pawn', step: 'A free upgrade step', knightstep: 'A free knight upgrade step', infirmary: 'The infirmary opens', unlock: LOADOUT[v] && `The ${name(v)} is yours`, heal: 'Heals one piece', healall: 'Heals your whole army', cards: 'Pick 1 of 3 cards', forge: 'The forge opens', gem: 'A gem', crossbow: 'The pawn\u2019s crossbow, and pick 1 of 3', backdoor: 'Pick 1 of 3, and the castle\u2019s back door', boss: L.id === 30 ? 'The rook, his Pack move, a grand card and a crown piece' : `His ${SEALS[v]?.n} move, a crown piece, and pick 1 of 3` }[k]; },
  prizeIcon(L) { return { gold: 'bag', pawn: 'friends', step: 'star', knightstep: 'star', infirmary: 'heal', unlock: 'trophy', heal: 'heal', healall: 'heal', cards: 'scroll', forge: 'auto', gem: 'orbs', crossbow: 'target', backdoor: 'scroll', boss: 'crown' }[L.prize[0]]; },

  /* ---------- a level, ready to play: the same kind of thing as an entry of STAGES ---------- */
  late(id) { const f = this.S.first, a = LV(id).a; return f === 'hare' && a === 'abbey' || f === 'rain' && a === 'stable'; },
  foes(id) { const [lv, skill, think, king] = FOES[id - 1], m = this.late(id) ? LATE : 0; return { lv: lv + m, king: king ? king + m : 0, skill: skill + m * .015, think }; },
  stage(id) {
    const L = LV(id), A = AREAS[L.a], foe = this.foes(id), S = this.S, w = c => S.worn.includes(c), more = w('blood') ? 3 : 0, lv = foe.lv + more, army = [...L.army], goal = { ...L.goal }; let mod = S.twist[id] && w('twist') ? S.twist[id] : L.mod; if (w('tfog') && (mod === 'fog' || mod === 'dark')) mod = '';
    const size = () => army.reduce((a, b) => a + b) - 1; if (w('crowd')) army[1]++; if (id === 30 && S.back) { army[2]--; army[3]--; }
    const R = S.rival, here = R && R.at === id && !L.boss && L.a !== 'village' && L.kind !== 'mirror', rt = here && (R.i < 0 ? QUILL : RIVALS2[R.i])[0]; if (here && !army[rt]) { const x = [2, 3, 1].find(t => army[t] && !(goal.k === 'hunt' && goal.t === t)); army[x]--; army[rt]++; }
    if (goal.k === 'rout') goal.n = size(); if (goal.k === 'hunt') goal.n = Math.min(goal.n, army[goal.t]); if (w('short')) { if (goal.k === 'race') goal.n += 5; else if (goal.k === 'few') goal.n++; else if (goal.k === 'hold') goal.n -= 4; else if (goal.k === 'flag') goal.n = Math.max(1, goal.n - 1); else if (goal.k === 'march') goal.n--; else if (goal.k === 'rout') goal.n = Math.max(2, goal.n - 2); }
    const troops = Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, lv])); if (foe.king) troops[6] = foe.king + more; if (L.star) troops[L.star] = lv + (L.up || 5); const n = size(), fast = ['fast', goal.k === 'race' ? goal.n - 6 : 24 + n], few = ['few', goal.k === 'few' ? Math.max(1, goal.n - 2) : 2 + Math.floor(n / 4)], brave = ['brave', Math.max(2, Math.round(n * .45))], extra = goal.k === 'hold' ? [brave, few] : goal.k === 'race' ? [fast, brave] : id % 2 ? [fast, few] : [few, brave];
    const kit = L.boss && { hare: { w: 0, d: 0, moves: ['charge'], calm: 1.4, stun: S.first === 'rain' ? 3 : 0 }, rain: { w: 0, d: 1, moves: ['storm'], calm: 1.4, pillars: S.first === 'hare' ? 4 : 7 }, spring: { w: 0, d: 9, moves: ['pack', 'storm', 'charge'], second: true, calm: 1.8, up: .2, pillars: 5 } }[L.boss];
    return Road.stage({ i: 1000 + id, sp: id, w: 0, k: 0, boss: !!L.boss, kit: kit || null, lv, army, kind: L.kind, form: L.form, goal, flag: L.flag, blocks: L.blocks, white: L.white || 0, mod, troops, alts: [], star: L.star || (L.boss ? 6 : 0), extra, n: L.n, t: L.t, level: foe.think, map: L.map ?? id % PLAYMAPS, world: L.a === 'abbey' ? 3 : L.a === 'cursed' ? 5 : L.boss ? 1 : id % 5, season: 'spring' + (L.a === 'stable' && S.first === 'rain' && !L.sky ? '-rain' : L.sky && '-' + L.sky), skill: foe.skill, reward: Math.round(A.pay[0] * (L.boss && id < 30 ? 2.6 : 1)), perStar: A.pay[1], perWin: A.pay[2], cards: [...S.worn], seal: S.seal, rival: here ? { ...R } : null, boardBoss: L.boss || '', min: A.min, lend: L.lend || 0 }, L);
  },
  /* Your side as it will stand: who comes from which home square, who is lent, and who joins from the village. */
  lineup(st) {
    const F = Wallet.me.field, out = Array(YARD).fill(0), who = {}, sq = q => (q >> 3) * 16 + (q & 7), put = (t, w, want) => { const q = [...want, 11, 12, 10, 13, 9, 14, 8, 15, 16, 23, 19, 20, 17, 22, 18, 21, 1, 6, 2, 5, 3, 0, 7].find(q => !out[q] && F[q] !== 6); if (q === undefined) return; out[q] = t; who[sq(q)] = w; }; F.forEach((t, q) => { if (t === 6) out[q] = 6; });
    for (const q of this.squad) { out[q] = F[q]; who[sq(q)] = q; } if (st.lend) put(st.lend, -2, st.lend === 2 ? [1, 6, 18, 21] : [2, 5, 19, 20]); if (st.cards.includes('crowd')) put(1, -1, []); for (let i = 0; i < VILLAGERS[this.level('barracks')]; i++) put(1, -1, []); while (Object.keys(who).length < st.min) put(1, -1, []); return { field: out, who };
  },
  helpers(st) { return Object.values(this.lineup(st).who).filter(w => w === -1).length; },
  /* The level begins. S: the board as it was set up. Gives what this level keeps track of on top of the usual. */
  begin(S, st, who) {
    const X = { who: { ...who }, fell: [], kills: {}, hp: {}, pw: {}, rival: -1, used: {}, wins: 0, white: 0, puddles: [], beds: [], base: this.squad.length }; if (st.cards.includes('post')) { const l = Object.keys(who).map(Number).filter(s => S.b[s] === 1 && s >> 4 < 3 && !S.b[0x30 + (s & 7)]).sort((a, b) => (b >> 4) - (a >> 4) || Math.abs((a & 7) - 3.5) - Math.abs((b & 7) - 3.5)); if (l.length) { const a = l[0], b = 0x30 + (a & 7); S.b[b] = 1; S.b[a] = 0; X.who[b] = X.who[a]; delete X.who[a]; } }
    if (st.rival) { const t = (st.rival.i < 0 ? QUILL : RIVALS2[st.rival.i])[0]; for (let s = 127; s >= 0 && X.rival < 0; s--) if (!(s & 0x88) && S.b[s] === (t | 8)) X.rival = s; if (X.rival >= 0 && st.rival.hp < 1) X.hp[X.rival] = st.rival.hp; }
    Road.golden(X, S, st); if (st.boardBoss === 'hare') S.hop = 2; if (st.boardBoss === 'spring') X.beds = [0x42, 0x45, 0x53].map(s => [s, 1]); return X;
  },
  /* A piece moved, or a fight was settled: everything kept by square goes along. */
  track(X, { a, b, cs, fought, won, side, rook }) {
    const M = [X.who, X.kills, X.hp, X.pw], drop = s => M.forEach(m => delete m[s]), carry = (s, t) => M.forEach(m => { if (s in m) { m[t] = m[s]; delete m[s]; } }); let fell = null;
    if (fought) { const lost = won ? cs : a, mine = won ? side === 1 : side === 0, w = won ? a : cs; if (mine) { fell = X.who[lost]; if (!(w === X.rival && (X.kills[w] || 0) >= 2) && fell >= 0) X.fell.push(fell); X.kills[w] = (X.kills[w] || 0) + 1; } else { X.wins++; X.pw[w] = (X.pw[w] || 0) + 1; if (lost === X.rival) { X.rival = -1; X.slain = 1; } } drop(lost); }
    if (!fought || won) { carry(a, b); if (X.rival === a) X.rival = b; } if (rook) carry(rook[0], rook[1]); return fell;
  },
  /* After both sides' moves: what this level's board does by itself. Gives a list of things to show. */
  board(G, st) {
    const X = G.X, S = G.S, out = [], turn = G.ply >> 1, free = s => !S.b[s] && s !== S.flag && !X.beds.some(q => q[0] === s), near = (s, t) => Math.max(Math.abs((s & 7) - (t & 7)), Math.abs((s >> 4) - (t >> 4))) < 2; if (S.side) { for (const q of X.beds) if (q[1] && S.b[q[0]] && S.b[q[0]] >> 3 === 0) { q[1] = 0; out.push({ k: 'trample', s: q[0] }); } return out; }
    if (st.boardBoss === 'rain' && turn && turn % 3 === 0) { const l = []; for (let r = 2; r < 6; r++) for (let f = 0; f < 8; f++) { const s = r * 16 + f; if (free(s) && !near(s, S.k[0]) && !near(s, S.k[1])) l.push(s); } for (let n = 0; n < 2 && l.length; n++) { const s = l.splice(Math.random() * l.length | 0, 1)[0]; S.b[s] = WALL; X.puddles.push(s); out.push({ k: 'puddle', s }); } while (X.puddles.length > 6) { const s = X.puddles.shift(); S.b[s] = 0; out.push({ k: 'dry', s }); } }
    if (st.boardBoss === 'spring' && turn && turn % 4 === 0 && (X.grown || 0) < 5) { const q = X.beds.find(q => q[1] && !S.b[q[0]] && !near(q[0], S.k[0])); if (q) { S.b[q[0]] = 9; X.grown = (X.grown || 0) + 1; X.beds.push(X.beds.splice(X.beds.indexOf(q), 1)[0]); out.push({ k: 'grow', s: q[0] }); } }
    if (st.white && !this.S.sec.includes(1)) { let by = false; for (const d of [1, -1, 16, -16, 15, 17, -15, -17]) { const s = st.white + d; if (!(s & 0x88) && S.b[s] && S.b[s] !== WALL && S.b[s] >> 3 === 0) by = true; } X.white = by ? X.white + 1 : 0; if (X.white >= 3 && this.find(1)) out.push({ k: 'secret', n: 1 }); else if (by && X.white < 3) out.push({ k: 'white', s: st.white }); }
    if (st.cards.includes('open') && turn >= 20 && S.open !== 3) { S.open = 3; out.push({ k: 'open' }); } return out;
  },
  find(n) { const S = this.S; if (S.sec.includes(n)) return false; S.sec.push(n); this.save(); return true; },

  /* ---------- the end of a level ---------- */
  /* Fills in what was won and who is hurt. G: the finished game, got: the three stars, n: the gold so far. Gives { gold, say: [lines] }. Choices still to be made go on the todo list. */
  settle(G, st, won, got, n) {
    const S = this.S, X = G.X, id = st.sp, L = LV(id), was = this.done(id), say = [], stars = got.filter(Boolean).length, fell = [...X.fell]; let gold = n; if (st.cards.includes('pocket') && X.wins) gold += 25; if (st.cards.includes('blood')) gold = Math.round(gold * 1.5); { const g = Math.round(gold * this.buffs.gold); if (g) { gold += g; say.push(`Your farm adds ${g} gold.`); } } S.at = id; if (X.kings) S.kings += X.kings;
    if (S.kings >= 3) this.jewel('fights', say); const easy = this.wasEasy = was > 0 && (L.a === 'village' || this.power >= st.lv + 3), resting = S.hurt; if (st.cards.includes('medic') && fell.length) { say.push(`Your medic patches up the first ${LOADOUT[Wallet.me.field[fell.shift()]]?.name.toLowerCase() || 'piece'}.`); }
    S.ready = resting.filter(q => Wallet.me.field[q]); S.hurt = easy ? [] : [...new Set(fell)].filter(q => Wallet.me.field[q] && Wallet.me.field[q] !== 6); if (!won) S.hurt = S.hurt.slice(-3); S.rest = S.rest.filter(q => !S.hurt.includes(q)); if (S.ready.length) say.push(`${this.names(S.ready)} ${S.ready.length > 1 ? 'are' : 'is'} back, rested and with a shield for the first fight.`);
    if (won) { S.streak = 0; S.won[id] = Math.max(was, stars); if (!was) { this.prize(L, say); if (S.calm) S.calm--; for (const [i, r] of [[0, 'stable'], [1, 'abbey']]) if (L.a === r) S.hint[i]++; if (id >= 19) S.hint[2]++; const f = SMITHS[this.level('forge')]; if (f && ++S.smith >= f) { S.smith = 0; S.todo.push({ k: 'step' }); say.push('Your smiths have a free upgrade step ready.'); } } const m = HEALS[this.level('infirmary')]; if (S.hurt.length && m) { if (S.hurt.length <= m) { say.push(`The infirmary heals ${this.names(S.hurt)}.`); S.hurt = []; } else S.todo.unshift({ k: 'heal', n: m }); } }
    else { if (S.hurt.length) S.streak++; else S.streak = 0; if (S.streak >= 2) { S.hurt = []; S.streak = 0; say.push('Two hard days in a row, so everyone takes a break. Your whole army is healed.'); } }
    if (S.hurt.length && !S.todo.some(q => q.k === 'heal')) say.push(`${this.names(S.hurt)} ${S.hurt.length > 1 ? 'sit' : 'sits'} out the next level.`); Road.settle(G, st, won, say); this.rivals(G, st, won, say); this.settleRest(); Wallet.earn(gold); return { gold, say: say.map(x => x[0].toUpperCase() + x.slice(1)) };
  },
  names(l) { const c = countOf(l.map(q => Wallet.me.field[q])), t = [5, 4, 3, 2, 1].filter(t => c[t]).map(t => c[t] > 1 ? `${c[t]} ${LOADOUT[t].name.toLowerCase()}s` : `your ${LOADOUT[t].name.toLowerCase()}`).join(', ').replace(/, ([^,]*)$/, ' and $1'); return t; },
  jewel(k, say) { const S = this.S; if (S.crown.includes(k)) return; S.crown.push(k); say.push(`A piece of Spring\u2019s crown, from ${CROWN[k]}: ${S.crown.length} of 5.${S.crown.length === 5 ? ' It is whole, and all of Spring bursts into bloom.' : ''}`); },
  prize(L, say) {
    const S = this.S, M = Wallet.me, [k, v] = L.prize, pawn = () => { if (M.army[1] < MOST[1] && Wallet.size < this.cap) { this.enlist(1); say.push('A pawn joins your army for free.'); } else { M.coins += 100; say.push('Your army has no room for another pawn, so you get 100 gold.'); } };
    if (k === 'gold') { M.coins += v; say.push(`A purse with ${v} extra gold.`); } else if (k === 'pawn') pawn(); else if (k === 'step') S.todo.push({ k: 'step' }); else if (k === 'knightstep') S.todo.push({ k: 'step', t: 2 }); else if (k === 'infirmary') { if (!this.level('infirmary')) this.set('infirmary', 1); say.push('The infirmary opens. From now on it heals one piece after every win.'); }
    else if (k === 'unlock') this.unlock(v, say); else if (k === 'heal') S.hurt.length ? S.todo.push({ k: 'heal', n: 1 }) : (M.coins += 60, say.push('Nobody is hurt, so the healer gives you 60 gold.')); else if (k === 'healall') { S.hurt = []; say.push('Your whole army is healed.'); this.jewel('hidden', say); } else if (k === 'cards') S.todo.push({ k: 'cards' });
    else if (k === 'forge') { if (!this.level('forge')) this.set('forge', 1); say.push('The forge opens. Three more rows of every upgrade tree are yours to buy.'); if (!S.met.length) { S.rival = { i: -1, up: 4, at: 19, trap: 0, hp: 1 }; S.met.push(-1); say.push('A Wanted poster hangs on the signpost: Dame Quill, duellist.'); } } else if (k === 'gem') { M.gems += v; say.push('A gem.'); } else if (k === 'crossbow') { if (!M.arms[1]) { M.arms[1] = 1; M.spare[1] = grown(1 + ALT); } say.push(`The pawn\u2019s ${ARMS[1].gun.name.toLowerCase()} is yours. Switch to it at the forge.`); S.todo.push({ k: 'cards' }); }
    else if (k === 'backdoor') { S.back = 1; say.push('You know the castle\u2019s back door now. The Spring King has two fewer guards.'); S.todo.push({ k: 'cards' }); }
    else if (k === 'boss') { S.seals.push(v); if (!S.seal) S.seal = v; say.push(`His seal is yours. Your king can use ${SEALS[v].n}.`); this.jewel(L.boss, say); if (L.id < 30) { S.first = S.first || L.boss; S.slots = Math.min(5, S.slots + 1); say.push('You can carry one more card.'); S.todo.push({ k: 'cards', rare: 1 }); } else { this.unlock(4, say); S.todo.push({ k: 'cards', rare: 1, grand: 1 }, { k: 'keep' }); } }
  },
  /* A new kind of piece: one joins at once with its first upgrade done, and more can be bought from now on. */
  unlock(t, say) { const S = this.S, M = Wallet.me; if (!S.open.includes(t)) S.open.push(t); if (!M.troops[t].n.A1) M.troops[t] = grown(t, { A1: 3 }); this.enlist(t); say.push(`The ${LOADOUT[t].name.toLowerCase()} is yours, with its first upgrade done. You can buy more in the barracks.`); },
  enlist(t) { const F = Wallet.me.field, want = [[], [8, 15, 12, 11, 13, 9, 14, 10], [1, 6], [2, 5], [0, 7], [3]][t], q = [...want, 3, 2, 5, 1, 6, 0, 7, 10, 14, 13, 9, 11, 12, 15, 8, ...F.keys()].find(q => !F[q]); if (q === undefined) return -1; F[q] = t; Wallet.me.army = countOf(F); return q; },
  /* The cheapest next step of each kind of piece, to choose a free one from. */
  steps(only) { return [1, 2, 3, 4, 5, 6].filter(t => this.has(t) && (!only || t === only)).map(t => { const q = Wallet.me.troops[t], l = NODES.filter(N => treeOpen(q, N.id) && !this.why(t, N.id)).map(N => [stepCost(keyOf(t, q), N.id, q.n[N.id] || 0), N.id]).sort((a, b) => a[0] - b[0]); return l.length ? { t, all: l.slice(0, 3).map(x => x[1]) } : null; }).filter(Boolean); },
  freeStep(t, id) { const q = Wallet.me.troops[t]; Wallet.me.troops[t] = grown(keyOf(t, q), { ...q.n, [id]: (q.n[id] || 0) + 1 }); Wallet.save(); },
  /* Three cards: one for the board, one for fights, one surprise. At least one is Uncommon or better, and a boss always has a Rare. What you left behind last time stays away once. */
  deal(rare) {
    const S = this.S, have = c => S.cards.includes(c) || S.seen.includes(c), l = [], odds = [10, 7, 3, 1], pull = (g, min = 0) => { const p = Object.keys(CARDS).filter(c => CARDS[c].r < 4 && CARDS[c].r >= min && (!g || CARDS[c].g === g) && !have(c) && !l.includes(c)); let n = Math.random() * p.reduce((a, c) => a + odds[CARDS[c].r], 0); return p.find(c => (n -= odds[CARDS[c].r]) < 0); }, at = Math.random() * 3 | 0;
    ['chess', 'fight', 'wild'].forEach((g, i) => { const c = (i === at && pull(g, rare ? 2 : 1)) || pull(g) || pull('') ; if (c) l.push(c); }); if (rare && !l.some(c => CARDS[c].r > 1)) { const c = pull('', 2); if (c) l[l.length - 1] = c; } S.seen = []; return l;
  },
  take(c) { const S = this.S; S.seen = (S.offer?.l || []).filter(x => x !== c); S.offer = null; S.cards.push(c); if (S.worn.length < this.carry()) S.worn.push(c); Wallet.save(); },
  wear(c) { const S = this.S; if (S.worn.includes(c)) S.worn = S.worn.filter(x => x !== c); else if (S.worn.length < this.carry()) S.worn.push(c); else return false; Wallet.save(); return true; },

  /* ---------- rivals ---------- */
  who(r = this.S.rival) { const [t, n, scar, trait, line] = r.i < 0 ? QUILL : RIVALS2[r.i]; return { t, n, scar, trait, line, T: TRAITS[trait], lv: this.foes(r.at).lv + r.up }; },
  rivals(G, st, won, say) {
    const S = this.S, X = G.X; if (X.slain && S.rival) { this.beaten(say); return; } if (S.rival && st.rival && X.rival >= 0) S.rival.hp = 1, S.rival.trap = 0;
    if (!S.rival && !S.calm && !st.boss && AREAS[LV(st.sp).a] !== AREAS.village && !this.wasEasy) { let s = 0, k = 1; for (const q in X.kills) if (X.kills[q] > k && G.S.b[q] && (G.S.b[q] & 7) < 5 && G.S.b[q] >> 3 === 1) { k = X.kills[q]; s = +q; } if (s) { const t = G.S.b[s] & 7, l = RIVALS2.map((r, i) => i).filter(i => RIVALS2[i][0] === t && !S.met.includes(i)); if (l.length) { const i = l[Math.random() * l.length | 0]; S.rival = { i, up: k > 3 ? 6 : k > 2 ? 4 : 2, at: st.sp, trap: 0, hp: 1 }; S.met.push(i); S.todo.push({ k: 'rival', n: k }); return; } } }
    if (won && S.rival && this.fit.length >= 4) this.roam(say);
  },
  /* One stop along the road, towards the nearest one the player has yet to do. Boss castles and the like it only passes through. */
  roam(say) {
    const R = this.S.rival, ok = i => !LV(i).boss && LV(i).a !== 'village' && LV(i).kind !== 'mirror', from = { [R.at]: 0 }, l = [R.at]; if (!this.done(R.at)) return; let to = 0;
    while (l.length && !to) { const c = l.shift(); for (const n of NEXTTO(c)) if (!(n in from) && this.can(n)) { from[n] = c; if (!to && ok(n) && !this.done(n)) to = n; l.push(n); } } if (!to) return; const way = []; for (let c = to; c; c = from[c]) way.unshift(c); R.at = way.slice(1).find(ok); say.push(`${this.who().n} moves to ${LV(R.at).n}.`);
  },
  beaten(say) { const S = this.S, W = this.who(), c = W.T.card; S.rival = null; S.calm = 3; if (!S.cards.includes(c)) { S.cards.push(c); if (S.worn.length < this.carry()) S.worn.push(c); say.push(`${W.n} is gone for good. You keep a trophy card: ${CARDS[c].n}.`); } else { Wallet.me.coins += 150; say.push(`${W.n} is gone for good, and leaves 150 gold.`); } },

  /* ---------- what a fight in Spring adds ---------- */
  /* o: what the arena is about to start. c: { G, st, att, def, from, at, human, seal }. */
  arm(o, { G, st, att, def, from, at, human }) {
    const X = G.X, sq = [from, at], e = 1 - human, me = [att, def][human], foe = sq[e], w = c => st.cards.includes(c), p = o.sp = { me: human }, q = X.who[sq[human]]; for (const c of ['jam', 'first', 'keg']) p[c] = w(c); p.safe = w('crew'); if (q >= 0 && this.S.ready.includes(q)) { p.fresh = REST[this.level('infirmary')] / 100; this.S.ready = this.S.ready.filter(x => x !== q); this.save(); }
    if (X.hp[foe]) { o.hp = [1, 1]; o.hp[e] = X.hp[foe]; } const k = G.S.k[0], beside = me.type !== 6 && Math.max(Math.abs((sq[human] & 7) - (k & 7)), Math.abs((sq[human] >> 4) - (k >> 4))) < 2; if (st.seal && (me.type === 6 || (beside && !X.used.favour))) p.seal = { m: st.seal, k: me.type === 6 ? 1 : .5 };
    p.ready = this.buffs.charge; o.lv = [...o.lv]; o.lv[human] = this.lift(o.lv[human]); const x = {}; for (const c of st.cards) for (const i in CARDS[c].x || {}) x[i] = CARDS[c].x[i]; if (Object.keys(x).length) { const L = o.lv[human]; o.lv[human] = { ...L, x: { ...L.x } }; for (const i in x) o.lv[human].x[i] = (o.lv[human].x[i] || 0) + x[i]; }
    if (foe === X.rival && st.rival) { const W = this.who(st.rival); o.lv = [...o.lv]; o.lv[e] = { foe: W.lv, two: 1, x: W.T.x }; o.names = [...o.names]; o.names[e] = W.n; if (W.T.mod && !w('tfog')) o.mod = W.T.mod; o.skill = o.skill.map(v => v + .08); } return Road.arm(o, X, st, human, foe);
  }
};

/* The seal, the head start and the cards, inside the fight itself. */
Object.assign(Duel.prototype, {
  special(p) {
    this.sp = p || null; if (!p) return; const f = this.f[p.me], o = this.f[1 - p.me]; if (p.fresh) { f.shield = Math.max(f.shield, f.max * p.fresh); f.shieldT = 999; } if (p.ready) f.acd = f.acd.map(v => v * (1 - p.ready)); if (p.jam) o.cool = 2; this.firstHit = !!p.first; if (p.safe) this.safe = p.me; if (p.seal) f.seal = { ...p.seal, cd: 0, max: SEALS[p.seal.m].cd, n: 0, rush: null };
    if (p.keg) for (let i = 0, n = 0; i < 200 && n < 3; i++) { const x = (Math.random() - .5) * 56, z = 4 + Math.random() * 24, near = (a, b) => this.cover.some(c => gapTo(c, a, b) < 1.4) || TRAPS[this.map].some(t => Math.hypot(t[0] - a, t[1] - b) < 3); if (near(x, z) || near(-x, -z)) continue; n++; for (const s of [1, -1]) this.cover.push({ kind: 'barrel', x: x * s, z: z * s, w: .75, d: .75, h: 1.4, hp: TOUGH.barrel, max: TOUGH.barrel, id: ++this.id }); }
    if (p.spot && p.spot !== 'floor') { const { g, H, P } = navOf(this.nk), high = p.spot === 'high' && P.length; let best = 1e9, at = -1; for (const c of high ? P : Array.from(g.keys())) { if (g[c] || (!high && H[c] > .1)) continue; const x = mid(c % NN), z = mid(Math.floor(c / NN)), d = Math.hypot(x - f.x, z - f.z); if (d >= best || (!high && this.sees(o, f, x, z, 0)) || (!high && this.cast(x, 1.6, z, o.x - x, 1, o.z - z) > 1)) continue; best = d; at = c; } if (at >= 0) { f.x = mid(at % NN); f.z = mid(Math.floor(at / NN)); f.y = H[at]; f.a = Math.atan2(o.x - f.x, o.z - f.z); } }
  },
  sealUse(f, o) {
    const q = f.seal; if (!q || q.cd > 0 || this.over || f.mode !== 'idle') return false; const dm = f.s.dm, say = of => this.ev.push({ k: 'power', i: f.i, of, n: SEALS[q.m].n, x: f.x, y: f.y, z: f.z }); q.cd = q.max; q.n++;
    if (q.m === 'charge') { f.dx = Math.sin(f.a); f.dz = Math.cos(f.a); f.mode = 'dash'; f.mt = -.8; f.leap = null; q.rush = { x: f.x, z: f.z, t: 0, hit: false }; this.ev.push({ k: 'dash', i: f.i, x: f.x, y: f.y, z: f.z }); }
    else if (q.m === 'storm') { f.rain = { n: q.k < 1 ? 2 : 4, next: 0, gap: .42, r: 3, dmg: o.max * .05 / dm, light: 1 }; say('sky'); }
    else { let x = f.x + Math.cos(f.a) * 2.2, z = f.z - Math.sin(f.a) * 2.2; if (this.blocked(x, z, .7, f.y)) { x = f.x; z = f.z; } this.guards.push(this.helper(f, 1, x, z, { time: q.k < 1 ? 6 : 10, hp: 26 * dm * q.k, dmg: 5 * dm * q.k })); say('guard'); }
    return true;
  },
  sealing(dt) {
    const f = this.f[this.sp.me], o = this.f[1 - f.i], q = f.seal; if (!q) return; if (q.cd > 0) q.cd = Math.max(0, q.cd - dt); const R = q.rush; if (!R) return; const d = Math.hypot(o.x - f.x, o.z - f.z), went = Math.hypot(f.x - R.x, f.z - R.z); R.t += dt; R.x = f.x; R.z = f.z; if (f.mode !== 'dash') { q.rush = null; return; } f.inv = 0;
    if (!R.hit && d < f.s.rad + o.s.rad + .8 && Math.abs(o.y - f.y) < 1.6 && !o.inv) { R.hit = true; o.vx += f.dx * 17 * q.k; o.vz += f.dz * 17 * q.k; this.harm(o, o.max * .18 * q.k, f.i, { x: o.x, y: o.y + 1.2, z: o.z, dx: f.dx, dz: f.dz }); f.mt = Math.max(f.mt, -.1); return; }
    if (R.t > .12 && went < 22 * dt * .35) { const c = this.cover.find(c => c.h > f.y + STEP && gapTo(c, f.x + f.dx * .8, f.z + f.dz * .8) < f.s.rad + .35); if (c?.hp) this.smash(c, f.i); f.mode = 'idle'; f.mt = 0; f.slow = .7; f.slowT = 1.1; f.cool = Math.max(f.cool, .7); q.rush = null; this.ev.push({ k: 'thud', x: f.x, y: f.y, z: f.z }); }
  }
});
