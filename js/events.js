/* Surprises on Spring's road: little scenes between levels, a hooded pawn who offers deals, and golden enemies.
   Everything it remembers is in one field of Spring's save, S.ev. Luck is drawn once and written down there at once, so loading the game again changes nothing.
   The other Spring files only call into Road, one line each. Loaded after springui.js. */

/* Painted pictures for the medals, on the same 48 grid and with the same shades as art.js. */
const ROADART = (() => {
  const K = '#1a1220', p = (d, f, w = 2.2) => `<path d="${d}" fill="url(#a-${f})" stroke="${K}" stroke-width="${w}" stroke-linejoin="round"/>`, c = (x, y, r, f, w = 2.2) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#a-${f})" stroke="${K}" stroke-width="${w}"/>`, dot = (x, y, r = 1.6, f = K) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const line = (d, col, w = 3) => `<path d="${d}" fill="none" stroke="${K}" stroke-width="${w + 3.4}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, thin = (d, col = K, w = 1.8) => `<path d="${d}" fill="none" stroke="${col}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`, turn = (a, s, x = 24, y = 24) => `<g transform="rotate(${a} ${x} ${y})">${s}</g>`, at = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`, glint = (d, o = .55) => `<path d="${d}" fill="#fff" opacity="${o}"/>`;
  const pawn = f => p('M12 44h24c0-6-7-6-8-17h-8c-1 11-8 11-8 17z', f) + p('M16 25h16v4H16z', f) + c(24, 15, 9, f) + glint('M18 15c0-4 2-6 5-6-2 2-3 4-3 7z');
  return {
    merchant: p('M12 9h24v3H12z', 'purple', 1.8) + p('M17 1h14v8H17z', 'purple', 1.8) + p('M8 23h32v14H8z', 'wood') + p('M2 24l6-12h32l6 12z', 'red') + p('M14 12h7l-2 12h-9zM27 12h7l4 12h-9z', 'bone', 1.4) + c(15, 38, 6, 'wood') + c(34, 38, 6, 'wood') + dot(15, 38) + dot(34, 38) + c(18, 28, 2.6, 'green', 1.4) + c(25, 28, 2.6, 'fire', 1.4) + c(32, 28, 2.6, 'blue', 1.4),
    well: p('M9 12h4v14H9zM35 12h4v14h-4z', 'wood') + p('M24 1l20 13H4z', 'red') + thin('M24 14v7', '#ffe08a', 2) + p('M20 20h8l-1 7h-6z', 'wood', 1.8) + p('M8 28h32v16H8z', 'stone') + p('M5 25h38v6H5z', 'stone') + thin('M16 32v5M27 32v5M21 38v5M34 38v5M8 37.500h32', '#50566a', 1.6),
    lamb: p('M15 33h5v11h-5zM28 33h5v11h-5z', 'dark') + c(13, 26, 7.500, 'bone') + c(21, 20, 8, 'bone') + c(30, 23, 8, 'bone') + c(22, 30, 8, 'bone') + '<circle cx="21" cy="25" r="7" fill="#f7eedd"/>' + p('M32 14c3-4 11-3 12 3 1 5-3 9-7 8s-7-6-5-11z', 'dark') + p('M32 13c-3-2-6 0-6 3 3 2 6 1 7-1z', 'dark', 1.6) + dot(38, 17, 2, '#fff') + dot(38.600, 17.300, 1),
    giant: p('M0 40c10-5 38-5 48 0v6H0z', 'green') + turn(-76, at(1, 5, .92, pawn('stone')), 24, 26) + thin('M11 31c1 1.500 3 1.500 4 0M12 26c1 1.500 3 1.500 4 0') + thin('M22 12h6l-6 7h6M32 4h8l-8 9h8', '#9be4ff', 2.6),
    dice: turn(-12, p('M4 14a4 4 0 0 1 4-4h16a4 4 0 0 1 4 4v16a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z', 'bone') + dot(10, 16, 2) + dot(22, 16, 2) + dot(16, 22, 2) + dot(10, 28, 2) + dot(22, 28, 2), 16, 22) + turn(14, p('M23 25a4 4 0 0 1 4-4h13a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H27a4 4 0 0 1-4-4z', 'red') + dot(28.500, 26.500, 2, '#fff') + dot(33.500, 31.500, 2, '#fff') + dot(38.500, 36.500, 2, '#fff'), 33, 31),
    chest: p('M5 23h38v20H5z', 'wood') + p('M7 24h34v4H7z', 'dark', 1.2) + p('M5 19C5 8 11 4 24 4s19 4 19 15z', 'wood') + p('M20 5h8v14h-8zM20 28h8v15h-8z', 'gold', 1.8) + dot(14, 25.500, 2.600, '#b9ff6a') + dot(34, 25.500, 2.600, '#b9ff6a') + dot(14, 25.500, 1) + dot(34, 25.500, 1) + c(24, 33, 3, 'dark', 1.4),
    smith: p('M3 20h32c4 0 7-2 10-2v5c-4 5-8 6-13 7l1 6h5v7H11v-7h5l1-6C10 29 4 26 3 20z', 'steel') + glint('M7 22h27v2H8z') + turn(28, line('M28 4v14', '#c98545', 3) + p('M20 0h16v8H20z', 'dark'), 28, 8) + thin('M8 14l-4-4M14 13l-1-6', '#ffd76a', 2.4),
    scare: line('M24 20v25', '#c98545', 3) + line('M6 23h36', '#c98545', 3) + p('M13 19h22l2 16-5-2-3 4-5-3-5 3-3-4-5 2z', 'red') + p('M27 24h6v6h-6z', 'blue', 1.4) + c(24, 13, 7.500, 'gold') + p('M11 9h26l-7-3-1-6H19l-1 6z', 'wood') + dot(21, 13) + dot(27, 13) + thin('M20 17l2 1 2-1 2 1 2-1') + thin('M4 20l2 3-3 2M44 20l-2 3 3 2', '#ffe08a', 2),
    bard: turn(38, p('M22 4h4v22h-4z', 'copper') + p('M19 0h10v7H19z', 'gold') + p('M24 19c9 0 12 6 12 13s-5 12-12 12-12-5-12-12 3-13 12-13z', 'wood') + c(24, 30, 4, 'dark') + thin('M23 6v32M25.500 6v32', '#ffe9b0', .9)) + thin('M7 8v9M7 8l6-2v9', '#e9b8ff', 2.4) + dot(5.500, 17, 2.4, '#e9b8ff') + dot(11.500, 15, 2.4, '#e9b8ff'),
    goose: p('M18 38h4v7h-6zM27 38h4v7h-6z', 'fire', 1.6) + p('M4 24c4 1 7 0 11-1 5-1 8 0 11-2 2-4-1-8 1-13 2-6 11-6 12 1 1 6-1 9 0 15 1 10-6 16-16 16S5 35 4 24z', 'bone') + p('M37 8l9 3-9 4z', 'fire', 1.8) + dot(34, 9, 1.8) + p('M25 7c0-7 12-7 13-1z', 'bone', 1.8) + thin('M31.500 1.500v4M29.500 3.500h4', '#e5383f', 2) + p('M12 28c4 5 11 5 15 0-2 9-13 9-15 0z', 'ice', 1.6),
    late: pawn('bone') + p('M14 13C15 2 30-1 40 12c-3 0-5-1-7-2-4 5-13 6-19 3z', 'blue') + c(40.500, 13.500, 3, 'bone', 1.6) + thin('M19 18h3M26 18h3') + thin('M4 14h6l-6 7h6', '#9be4ff', 2.2),
    troll: c(24, 15, 11, 'green') + p('M13 12L5 8l5 10zM35 12l8-4-5 10z', 'green') + dot(20, 13, 2.200, '#fff') + dot(28, 13, 2.200, '#fff') + dot(20.500, 13.500, 1) + dot(27.500, 13.500, 1) + thin('M18 20c4 2 8 2 12 0') + p('M19 21l1.500-4 1.500 4zM26 21l1.500-4 1.500 4z', 'bone', 1.2) + p('M0 32c12-9 36-9 48 0v12H37c-4-9-22-9-26 0H0z', 'stone') + thin('M8 30l2 5M18 26.500l1 5M30 26.500l-1 5M40 30l-2 5', '#50566a', 1.6),
    letter: turn(-7, p('M3 10h42v29H3z', 'bone') + thin('M4 11l20 17 20-17', '#7a5237', 2.4) + thin('M4 38l14-14M44 38L30 24', '#b59d74', 1.8) + c(24, 28, 6, 'red') + p('M20.500 30v-5l2 1.500 1.500-2.500 1.500 2.500 2-1.500v5z', 'gold', 1.1)),
    pie: p('M3 40h42v5H3z', 'wood') + p('M6 27h36l-5 13H11z', 'copper') + p('M4 28c1-13 39-13 40 0-3 3-5 0-8 1-3 2-5-1-8 0-3 2-5 0-8 0s-5 2-8 0c-3-1-5 2-8-1z', 'gold') + thin('M16 22l4 3M24 20v5M32 22l-4 3', '#8a4a16', 2) + thin('M16 12c-3-3 3-5 0-9M24 11c-3-3 3-5 0-9M32 12c-3-3 3-5 0-9', '#e6f1ff', 2.2),
    queen: p('M11 44h26c-1-7-7-7-8-20H19c-1 13-7 13-8 20z', 'bone') + p('M14 24h20l-3 4H17z', 'red', 1.8) + c(24, 16, 8.500, 'bone') + p('M14 10L12 1l6 4 6-5 6 5 6-4-2 9c-6-2-14-2-20 0z', 'gold') + '<circle cx="20" cy="16" r="3.300" fill="#d9f2ff" stroke="#1a1220" stroke-width="1.600"/><circle cx="28" cy="16" r="3.300" fill="#d9f2ff" stroke="#1a1220" stroke-width="1.600"/>' + dot(20.500, 16.500, 1) + dot(28.500, 16.500, 1) + thin('M21 21.500c2 1 4 1 6 0'),
    wagon: turn(-9, p('M4 12h38l-3 17H8z', 'wood') + thin('M6 18h35M7 24h33', '#5f3418', 1.8) + p('M10 12c1-8 7-9 12-6 5-4 13-2 14 6z', 'green') + c(12, 32, 8, 'wood') + c(12, 32, 3, 'gold', 1.6) + c(34, 34, 8, 'wood') + c(34, 34, 3, 'gold', 1.6)) + p('M0 39c8-4 16 0 24-2s16-2 24 1v8H0z', 'copper'),
    hood: p('M8 45c0-9 6-12 7-20C9 14 15 4 26 1c-1 4 11 9 7 24 1 8 7 11 7 20z', 'purple') + p('M17 20c0-7 4-10 7-10s8 4 7 10c-1 6-4 9-7 9s-7-3-7-9z', 'dark') + dot(21, 19, 1.900, '#ffd24a') + dot(27.500, 19, 1.900, '#ffd24a') + thin('M20.500 24c2 1.800 5 1.800 7 0', '#ffd24a', 1.600) + p('M20 31h8l-1 5h-6z', 'gold', 1.6),
    foe: at(-9, 3, .86, pawn('red')) + at(7, 0, 1, pawn('dark')) + dot(28, 15, 1.700, '#ff6b5e') + dot(34, 15, 1.700, '#ff6b5e'),
    golden: pawn('gold') + thin('M5 8v8M1 12h8M42 24v6M39 27h6', '#fff0a0', 2.200),
    ask: p('M14 17C13 5 35 3 35 16c0 9-9 8-8 16h-7c-1-11 7-10 7-16 0-4-6-4-6 1z', 'gold') + c(23.500, 39.500, 4.300, 'gold')
  };
})();

/* ---------- the scenes ----------
   n: title, t: two short lines, a: the answers. An answer has n: what you do; pay: gold; get: what follows; odds: how often, and miss: what happens otherwise; yes, no: how it ends in words.
   What the player reads about prices and results is worked out from the same numbers, so it cannot be wrong.
   get and miss can hold gold, step (a free upgrade), cards (pick 1 of 3), pawn, heal (1 or 'all'), shield (how many pieces), hint, next (levels the next new enemy gains), hurt (one piece sits out). */
const TALES = {
  merchant: { n: 'The merchant with three hats', t: ['\u201cOne hat for sun, one for rain, one for customers.\u201d', 'His cart is full. Half of it is hats.'], a: [{ n: 'Buy the wrapped parcel', pay: 70, get: { cards: 1 }, yes: 'You unwrap it. Under six layers of paper lies a good idea.' }, { n: 'Tidy his cart', get: { gold: 25 }, yes: 'He pays you, and you are not allowed to keep a hat.' }, { n: 'Walk on', yes: 'He lifts all three hats, one after another.' }] },
  well: { n: 'The wishing well', t: ['A sign says: \u201cWishes in. Buckets out. No refunds.\u201d', 'Something down there is humming.'], a: [{ n: 'Throw in some coins', pay: 25, odds: 1 / 3, get: { cards: 1 }, miss: {}, yes: 'The humming stops. A bucket comes up with a card in it, still dry.', no: 'Plop. The humming goes on, a little happier.' }, { n: 'Climb down for old wishes', get: { gold: 50, hurt: 1 }, yes: 'You fish out other people\u2019s dreams, and {who} catches a cold.' }, { n: 'Leave it alone', yes: 'The well wishes you a nice day.' }] },
  lamb: { n: 'The lost lamb', t: ['It says \u201cbaa\u201d. It means \u201cexcuse me, where is the farm?\u201d', 'It has already eaten your map.'], a: [{ n: 'Have a piece walk it home', get: { gold: 55, hurt: 1 }, yes: 'The farmer pays well. {who} stays for soup and is late.' }, { n: 'Let it walk with you', get: { shield: 1 }, yes: 'It leans on {who} the whole way. Wool stops more than you would think.' }] },
  giant: { n: 'The sleeping giant pawn', t: ['A pawn as big as a barn lies across the road.', 'It is snoring in the shape of a chessboard.'], a: [{ n: 'Search its pockets', odds: .5, get: { gold: 75 }, miss: { hurt: 1 }, yes: 'Loose change. For a giant, that is a lot of change.', no: 'It rolls over. {who} was standing there.' }, { n: 'Bring it breakfast', pay: 35, get: { next: -2 }, late: 1, yes: 'It eats forty eggs, then goes ahead and sits on your enemies for a while.' }, { n: 'Tiptoe past', yes: 'You hold your breath for two hundred steps. It smiles in its sleep.' }] },
  dice: { n: 'The dice duel', t: ['A fox in a waistcoat rattles a cup.', '\u201cYou throw two, I throw two. My dice are honest. I am not.\u201d'], a: [{ n: 'A small bet', pay: 20, odds: .5, get: { gold: 40 }, miss: {}, yes: 'He pays up and checks his own dice twice.', no: '\u201cBad luck,\u201d he says, and he sounds almost sorry.' }, { n: 'A big bet', pay: 50, odds: .5, get: { gold: 100 }, miss: {}, yes: 'He turns his pockets inside out. A button falls out too.', no: 'He counts your gold out loud. Slowly.' }, { n: 'Keep your gold', yes: '\u201cClever,\u201d says the fox. \u201cBoring, but clever.\u201d' }], dice: 1 },
  chest: { n: 'The cursed chest', t: ['The lid says: \u201cDo not open.\u201d', 'Under that, smaller: \u201cGo on, then.\u201d'], late: 1, a: [{ n: 'Open it wide', get: { gold: 80, next: 2 }, yes: 'Gold, and a giggle that flies off to tell your enemies everything.' }, { n: 'Poke it with a stick', odds: .5, get: { gold: 40 }, miss: {}, yes: 'It sneezes, and coins come out.', no: 'It eats the stick. You did not need the stick.' }, { n: 'Do as it says', yes: 'The chest sighs. Nobody ever does as it says.' }] },
  smith: { n: 'The travelling smith', t: ['She mends swords, wheels and bad moods.', 'The moods cost extra.'], a: [{ n: 'Pay for her best work', pay: 85, get: { step: 1 }, yes: 'Sparks fly. She hums. Something gets sharper, and it is your choice what.' }, { n: 'Hold the hammer for her', get: { shield: 2 }, yes: 'As thanks she hammers two old pans into armour for {who}.' }, { n: 'Say no thanks', yes: 'She shrugs, and fixes your bad mood for free.' }] },
  scare: { n: 'The scarecrow army', t: ['Twelve scarecrows stand in perfect formation.', 'The crows bring them lunch.'], late: 1, a: [{ n: 'Hire them for a day', pay: 40, get: { next: -2 }, yes: 'They march ahead of you, very slowly. The enemy hears that you have doubled in size.' }, { n: 'Look through their coats', get: { gold: 30 }, yes: 'Coins, a sandwich, and one offended crow.' }] },
  bard: { n: 'The bard who saw it all', t: ['He has a song about your last battle.', 'Nothing rhymes with bishop, but he tries.'], late: 1, hint: 1, a: [{ n: 'Pay for the secret verse', pay: 25, get: { hint: 1 }, yes: 'He looks left, looks right, and sings very quietly:' }, { n: 'Share the money in his hat', get: { gold: 50, next: 1 }, yes: 'You sing along and split the coins. Now your enemies know all your moves.' }, { n: 'Cover your ears', yes: 'He bows anyway. Twice.' }] },
  goose: { n: 'The goose nurse', t: ['She honks once for yes and twice for lie down.', 'She has already honked twice.'], hurt: 1, a: [{ n: 'Pay for the full treatment', pay: 40, get: { heal: 'all' }, yes: 'Bandages everywhere, and one feather each. Everybody is on their feet again.' }, { n: 'Take the free check', get: { heal: 1 }, yes: 'She looks at your army and holds up one wing. One patient only.' }] },
  late: { n: 'The pawn who missed the war', t: ['He overslept. By three years.', '\u201cDid we win? Am I in trouble?\u201d'], room: 1, a: [{ n: 'Buy him some armour', pay: 60, get: { pawn: 1 }, yes: 'He salutes with the wrong hand and falls in line.' }, { n: 'Send him home to bed', get: { shield: 1 }, yes: 'He yawns, and gives {who} his blanket. It is a very thick blanket.' }] },
  troll: { n: 'The troll with a toll', t: ['\u201cPay to cross,\u201d says the troll, and counts on its fingers.', 'It has six, and that confuses it.'], a: [{ n: 'Pay the toll', pay: 20, get: { shield: 1 }, yes: 'It is so pleased that it knits {who} a scarf. An iron one.' }, { n: 'Ask it to count again', odds: .5, get: { gold: 60 }, miss: { hurt: 1 }, yes: 'It gets lost at nine, and pays you to go away.', no: 'It gets to twelve, and then it gets angry. {who} slips off the bridge.' }, { n: 'Wade through the river', yes: 'Wet socks, dry purse.' }] },
  letter: { n: 'The lost letter', t: ['It lies in the mud, with a royal seal on it.', '\u201cTo the guards of the next level. Private! Do not read!\u201d'], late: 1, a: [{ n: 'Burn it', get: { next: -1 }, yes: 'Whatever the guards should have known, they will never know it now.' }, { n: 'Deliver it', get: { gold: 55, next: 1 }, yes: 'The guards pay the postage. Then they read it, and start to look very ready.' }, { n: 'Read it', hint: 1, get: { hint: 1 }, yes: 'Mostly spelling mistakes. But near the end it says:' }] },
  pie: { n: 'The pie in the window', t: ['It is still warm, and nobody is looking.', 'The pie seems to know this.'], late: 1, a: [{ n: 'Knock and pay for it', pay: 20, get: { shield: 2 }, yes: 'The baker packs it well. That means full bellies and no fear for {who}.' }, { n: 'Take the pie and run', get: { shield: 3, next: 1 }, yes: 'Delicious. The baker shouts about it all the way to the next castle. A fine day for {who}.' }, { n: 'Sniff, and walk on', yes: 'The hardest thing you have done all week.' }] },
  queen: { n: 'The retired queen', t: ['She plays chess against the pigeons in the park.', 'The pigeons cheat, and she still wins.'], late: 1, a: [{ n: 'Play a game for a stake', pay: 25, odds: .25, get: { cards: 1, gold: 25 }, miss: {}, yes: 'You find a move she did not see. She laughs, pays, and gives you something to remember her by.', no: 'Mate in nine. The pigeons are very kind about it.' }, { n: 'Take a lesson', pay: 85, get: { step: 1 }, yes: 'Two hours, one pot of tea, and you see the whole board in a new way.' }, { n: 'Sit and listen', get: { next: -1 }, yes: 'She knows your next enemy. She has known them since they were small and cried a lot.' }] },
  wagon: { n: 'The stuck wagon', t: ['A wagon of cabbages has sunk to its axles.', 'The driver is blaming the cabbages.'], a: [{ n: 'Push with all you have', get: { cards: 1, hurt: 1 }, yes: 'Out it comes. {who} needs a lie down, and the driver has something for you under the cabbages.' }, { n: 'Carry a few cabbages', get: { gold: 25 }, yes: 'It is honest work. You smell of cabbage.' }, { n: 'Whistle and look away', yes: 'The cabbages will remember this.' }] }
};

/* ---------- the hooded pawn's deals ----------
   they: what the enemy gets, on(st): the same thing done to the level. feel: how many levels it is worth when it does not show in their level; measured over simulated duels, or judged for extra pieces. get: your extra prize. */
const RISE = (st, n) => { st.lv = Math.max(1, st.lv + n); for (const t in st.troops) st.troops[t] = Math.max(1, st.troops[t] + n); }, DEALS = {
  queen: { n: 'The borrowed queen', they: 'A queen joins their army.', from: 19, feel: 5, on: st => { st.army[5]++; }, get: { rare: 1 }, q: '\u201cShe is only visiting. For them, that is.\u201d' },
  rook: { n: 'The borrowed rook', they: 'A rook joins their army.', to: 18, feel: 4, on: st => { st.army[4]++; }, get: { cards: 1 }, q: '\u201cIt is a small tower. You will hardly see it.\u201d' },
  steel: { n: 'Better steel', they: 'All their pieces are 3 levels stronger.', on: st => RISE(st, 3), get: { step: 1 }, q: '\u201cThey sharpen something, you sharpen something. Fair?\u201d' },
  pawns: { n: 'Two more friends', they: 'Two extra pawns join their army.', feel: 2, on: st => { st.army[1] += 2; }, get: { gold: 60 }, q: '\u201cPawns are free. That is why nobody asks them.\u201d' },
  coats: { n: 'Thick coats', they: 'All their pieces have 20% more health.', feel: 4, x: { hp: .2 }, get: { pawn: 1 }, q: '\u201cIt is cold on the losing side, so I sell coats.\u201d' },
  boots: { n: 'Quick boots', they: 'All their pieces run 15% faster and fire 10% faster.', feel: 4, x: { spd: .15, rate: .1 }, get: { gold: 80 }, q: '\u201cSlightly used. The last owner ran out of them.\u201d' },
  soup: { n: 'The thin soup', they: 'Your pieces start every fight with 20% less health.', feel: 3, mine: .8, get: { cards: 1 }, q: '\u201cI cooked for your army. Do not ask what is in it.\u201d' },
  eyes: { n: 'Spectacles for everyone', they: 'They aim better, and they think one move further ahead.', feel: 3, on: st => { st.skill += .1; st.level = Math.min(3, st.level + 1); }, get: { step: 1 }, q: '\u201cYou would not believe how badly they saw you before.\u201d' },
  champ: { n: 'One big hero', they: '', kin: 1, on: st => { const t = Road.hero(st); st.troops[t] += 6; st.star = t; }, get: { gold: 50 }, q: '\u201cEvery army needs one. I happen to know one.\u201d' }
};

const Road = {
  CAP: 900, CARDGOLD: 80, STRONG: 4, HEALTHY: .25, ui: null, open: false, // CAP: all the gold these surprises may bring in one run. CARDGOLD: what a pick of cards can be turned into
  /* ---------- what is remembered ----------
     q: the scene that waits { e: which, at: stop, r, s: luck }, seen: scenes met since the last round of all, gap, dgap, ggap: how long since the last scene, deal and golden piece, paid: gold brought in so far, next: levels the next new enemy gains,
     lv: for each level { d: deal, s: 0 not asked, 1 taken, 2 refused, 3 paid; g: kind of the golden piece, p: what it pays, n: how much, got } */
  fresh() { return { q: null, seen: [], gap: 0, dgap: 1, ggap: 1, paid: 0, next: 0, lv: {} }; },
  clean(o) {
    const F = this.fresh(), n = (v, a, b) => Math.max(a, Math.min(b, Math.round(+v || 0))), luck = v => Math.max(0, Math.min(.999999, +v || 0)); if (!o || typeof o !== 'object') return F;
    if (o.q && TALES[o.q.e] && LV(o.q.at)) F.q = { e: o.q.e, at: Math.floor(o.q.at), r: luck(o.q.r), s: luck(o.q.s) }; if (Array.isArray(o.seen)) F.seen = [...new Set(o.seen.filter(e => TALES[e]))]; F.gap = n(o.gap, 0, 99); F.dgap = n(o.dgap ?? 1, 0, 99); F.ggap = n(o.ggap ?? 1, 0, 99); F.paid = n(o.paid, -5000, 5000); F.next = n(o.next, -4, 4);
    for (const id in o.lv || {}) if (LV(id) && o.lv[id]) { const q = o.lv[id], d = DEALS[q.d] ? q.d : ''; F.lv[id] = { d, s: d ? n(q.s, 0, 3) : 0, g: n(q.g, 0, 5), p: q.p === 'cards' ? 'cards' : 'gold', n: n(q.n, 0, 100), got: n(q.got, 0, 1) }; } return F;
  },
  get ev() { return Spring.S.ev; },
  /* Gold that may still come in, counting what is promised but not paid yet. */
  get room() { const E = this.ev; let n = this.CAP - E.paid; for (const id in E.lv) { const q = E.lv[id]; if (Spring.done(id)) continue; if (q.g && !q.got) n -= q.n; if (q.d && q.s < 2) n -= this.worth(DEALS[q.d].get); } return n; },
  worth(g) { return (g.gold || 0) + (g.cards || g.rare ? this.CARDGOLD : 0); },
  /* Sums grow with the road, because levels pay more later on. */
  sum(n) { return Math.round(n * (Spring.done(19) ? 1.4 : Spring.done(4) ? 1 : .7) / 5) * 5; },
  get late() { return Spring.done(4) > 0; }, get spareCards() { return Object.keys(CARDS).filter(c => CARDS[c].r < 4 && !Spring.S.cards.includes(c)).length > 3; }, get pawnRoom() { return Wallet.me.army[1] < MOST[1] && Wallet.size < Spring.cap; }, get hints() { const s = Spring.S; return [0, 1, 2].filter(i => !s.sec.includes(i) && s.hint[i] < 6); },
  often: o => o === .5 ? 'Half the time' : o === .25 ? 'One time in four' : 'One time in three',

  /* ---------- scenes ---------- */
  /* Can this scene be met now? Every answer must be possible, apart from its price. */
  fits(e) {
    const T = TALES[e], s = Spring.S, room = this.room; if ((T.late && !this.late) || (T.hint && !this.hints.length) || (T.hurt && !s.hurt.length) || (T.room && !this.pawnRoom)) return false;
    return this.answers(e).every(a => [a.get, a.miss].every(g => !g || ((!g.hurt || Spring.fit.length > 3) && (!(g.cards || g.rare) || this.spareCards) && (!g.step || Spring.steps().length) && this.worth(g) - (a.pay || 0) <= room)));
  },
  /* The answers with today's sums filled in. */
  answers(e) { const big = g => g && { ...g, ...(g.gold ? { gold: this.sum(g.gold) } : {}) }; return TALES[e].a.filter(a => (!a.late || this.late) && (!a.hint || this.hints.length)).map(a => ({ ...a, pay: a.pay ? this.sum(a.pay) : 0, get: big(a.get || {}), miss: big(a.miss) })); },
  /* A level was won for the first time: does something wait on the road? One win in three on average, and never two in a row. */
  roll(id) {
    const E = this.ev; if (E.q || LV(id).boss || id < 2) return; if (E.gap++ < 1) return; if (E.gap < 6 && Math.random() >= .5) return; const all = Object.keys(TALES); let l = all.filter(e => !E.seen.includes(e)); if (!l.length) { E.seen = E.seen.slice(-1); l = all.filter(e => !E.seen.includes(e)); } l = l.filter(e => this.fits(e)); if (!l.length) return;
    E.gap = 0; E.q = { e: l[Math.random() * l.length | 0], at: id, r: Math.random(), s: Math.random() };
  },
  /* What an answer does, in words. */
  words(g, now) {
    const lv = n => `${n} ${n > 1 ? 'levels' : 'level'}`, good = [], bad = []; if (g.gold) good.push(`${g.gold} gold`); if (g.step) good.push('a free upgrade step'); if (g.cards) good.push('pick 1 of 3 cards'); if (g.rare) good.push('pick 1 of 3 cards, at least one of them Rare or better'); if (g.pawn) good.push('a pawn joins your army'); if (g.heal) good.push(g.heal === 'all' ? 'your whole army is healed' : 'one hurt piece is healed');
    if (g.shield) good.push(g.shield > 1 ? `up to ${g.shield} pieces get a shield for their first fight` : 'one piece gets a shield for its first fight'); if (g.hint) good.push('a hint to a secret'); if (g.next < 0) good.push(`the enemies in your next new level are ${lv(-g.next)} weaker`); if (g.next > 0) bad.push(`the enemies in your next new level are ${lv(g.next)} stronger`); if (g.hurt) bad.push('one piece, picked by luck, sits out the next level');
    const t = good.join(', and ') + (good.length && bad.length ? ', but ' : '') + bad.join(', and '); return t ? t[0].toUpperCase() + t.slice(1) + '.' : 'Nothing happens.';
  },
  price(a) { const w = this.words(a.get), low = t => t[0].toLowerCase() + t.slice(1); return (a.pay ? `<em>Costs ${a.pay} gold.</em> ` : '') + (a.odds ? `${this.often(a.odds)}: ${low(w)} Otherwise: ${low(this.words(a.miss))}` : w); },
  /* Do it: everything is paid and written down in one go, before the player reads how it ended. Gives { won, who, list, dice }. */
  apply(i) {
    const E = this.ev, s = Spring.S, M = Wallet.me, Q = E.q, a = this.answers(Q.e)[i], won = !a.odds || Q.r < a.odds, g = (won ? a.get : a.miss) || {}, list = [], F = M.field, name = q => LOADOUT[F[q]].name.toLowerCase(), who = []; if (a.pay > M.coins) return null;
    if (a.pay) { M.coins -= a.pay; list.push(['bag', `You pay ${a.pay} gold.`]); } if (g.gold) { M.coins += g.gold; list.push(['bag', `You get ${g.gold} gold.`]); } E.paid += this.worth(g) - a.pay;
    if (g.step) { s.todo.push({ k: 'step' }); list.push(['star', 'A free upgrade step. You choose it next.']); } if (g.cards) { s.todo.push({ k: 'cards' }); list.push(['scroll', 'Three cards to pick from, coming up next.']); } if (g.pawn) { Spring.enlist(1); list.push(['friends', 'A pawn joins your army.']); }
    if (g.heal === 'all') { list.push(['heal', `Healed: ${Spring.names(s.hurt)}.`]); s.hurt = []; } else if (g.heal) { s.todo.push({ k: 'heal', n: 1 }); list.push(['heal', 'One hurt piece can be healed. You choose it next.']); }
    if (g.shield) { const l = Spring.squad.filter(q => !s.ready.includes(q)); for (let n = 0; n < g.shield && l.length; n++) who.push(l.splice(Math.floor(((Q.s * 97 + n * .37) % 1) * l.length), 1)[0]); s.ready.push(...who); list.push(['shield', who.length ? `${this.cap1(Spring.names(who))} ${who.length > 1 ? 'have' : 'has'} a shield for the first fight in the next level.` : 'Everyone has a shield already.']); }
    if (g.hurt) { const l = Spring.fit, q = l[Math.floor(Q.s * l.length)]; who.push(q); s.hurt.push(q); s.ready = s.ready.filter(x => x !== q); s.rest = s.rest.filter(x => x !== q); list.push(['burn', `Your ${name(q)} from ${'abcdefgh'[q & 7]}${(q >> 3) + 1} sits out the next level.`]); }
    if (g.next) { E.next = Math.max(-4, Math.min(4, E.next + g.next)); list.push([g.next > 0 ? 'rage' : 'chill', this.words({ next: g.next })]); } let hint = ''; if (g.hint) { const l = this.hints, k = l[Math.floor(Q.s * l.length)], T = SECRETS[k]; s.hint[k] = s.hint[k] < 3 ? 3 : 6; hint = `<p class="rumour">${art('scroll')}<span>\u201c${T.c.replace(/[\u201c\u201d]/g, '')}\u201d ${s.hint[k] < 6 ? T.where : T.a}</span></p>`; list.push(['scroll', 'It is written down with the rumours in your keep.']); }
    const dice = TALES[Q.e].dice && a.odds ? this.throw(won, Q.s) : null; E.seen = [...E.seen.filter(e => e !== Q.e), Q.e]; E.q = null; Spring.settleRest(); Wallet.save(); return { won, list, hint, dice, text: this.cap1(((won ? a.yes : a.no) || '').replace('{who}', who.length ? Spring.names(who) : 'nobody')).replace(/([.!?] )([a-z])/g, (_, p, c) => p + c.toUpperCase()) };
  },
  cap1: t => t && t[0].toUpperCase() + t.slice(1),
  /* Four dice that fit how the bet ended: yours, then the fox's. */
  throw(won, s) { const hi = 6 + Math.floor(s * 6), lo = Math.max(2, hi - 1 - Math.floor(s * 53 % 4)), two = n => { const a = Math.max(1, n - 6, Math.min(6, Math.ceil(n / 2) + (n > 3 && n < 11 ? 1 : 0))); return [a, n - a]; }; return won ? [two(hi), two(lo)] : [two(lo), two(hi)]; },
  die: n => `<svg viewBox="0 0 30 30" aria-hidden="true"><rect x="1.500" y="1.500" width="27" height="27" rx="7" fill="#fff6e4" stroke="#1a1220" stroke-width="3"/>${[[1, 3, 5].includes(n) && [15, 15], n > 1 && [8.500, 8.500], n > 1 && [21.500, 21.500], n > 3 && [21.500, 8.500], n > 3 && [8.500, 21.500], n === 6 && [8.500, 15], n === 6 && [21.500, 15]].filter(Boolean).map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.700" fill="#1a1220"/>`).join('')}</svg>`,
  pic: (k, c = '') => `<i class="nd md rvpic ${c}"><svg class="art" viewBox="-1 -2 50 51" aria-hidden="true">${ROADART[k]}</svg></i>`,
  /* A dialog whose answers are big buttons inside it. Gives the number of the one chosen. The last answer never costs anything, so that is what the hidden button behind them stands for. */
  ask(title, body, answers) {
    return new Promise(done => { const $ = s => document.querySelector(s); this.ui.X.dialog(title, [body, `<div class="rvans">${answers.map((a, i) => `<button type="button" data-a="${i}" class="${a.c || ''}" ${a.off ? 'disabled' : ''}><b>${a.n}</b><small>${a.t}${a.off ? ` ${a.off}` : ''}</small></button>`).join('')}</div>`], [['', () => done(answers.length - 1)]], 'none'); const t0 = performance.now(); $('.rvans button:not(:disabled)').focus({ preventScroll: true });
      $('.rvans').onclick = e => { const b = e.target.closest('button'); if (!b || b.disabled || performance.now() - t0 < 350) return; $('#dialog').hidden = true; done(+b.dataset.a); }; });
  },
  async scene() {
    const E = this.ev, Q = E.q, T = TALES[Q.e], l = this.answers(Q.e), top = (k, h) => `<div class="rvtop">${this.pic(k)}<div>${h}</div></div>`, gold = Wallet.me.coins; Sound.play('horn');
    const i = await this.ask(T.n, top(Q.e, T.t.map(x => `<p>${x}</p>`).join('')) + `<p class="rvpurse"><i class="coin"></i>You have ${gold} gold.</p>`, l.map(a => ({ n: a.n, t: this.price(a), off: a.pay > gold ? 'You do not have enough gold.' : '' }))); if (E !== this.ev || E.q !== Q) return; const R = this.apply(i); if (!R) return; Sound.play(R.won ? R.list.length ? 'coin' : 'place' : 'bad'); this.ui.map.refresh(); this.ui.draw();
    const D = R.dice && `<div class="rvdice">${['You', 'The fox'].map((n, k) => `<div>${R.dice[k].map(this.die).join('')}<small>${n}: ${R.dice[k][0] + R.dice[k][1]}</small></div>`).join('')}</div>`; await this.ui.tell(T.n, top(Q.e, `<p>${R.text}</p>${R.hint}`) + (D || '') + (R.list.length ? `<ul class="rvlist">${R.list.map(([k, t]) => `<li>${art(k)}<span>${t}</span></li>`).join('')}</ul>` : ''), 'On we go');
  },
  /* The player wants to walk somewhere, or taps the question mark: the pawn walks up to it first. True if this takes over. */
  meet(id) { const Q = Spring.S?.ev.q; if (!Q || !this.ui?.map || (id !== 'event' && (!Spring.can(id) || id === Spring.S.at))) return id === 'event'; this.go(id, Q); return true; },
  async go(id, Q) {
    const { X, map } = this.ui, s = Spring.S, away = () => X.view !== 'spring' || Spring.S !== s; this.ui.busy(true); map.over = map.home = false; map.queue = [...(map.at === Q.at ? [] : Spring.path(map.at, Q.at)), 'ev']; map.seen = 'ev'; Sound.play('pick'); for (let n = 0; n < 80 && !away() && (map.at !== 'ev' || map.p < 1); n++) await X.wait(.1); if (!away()) await this.scene(); this.ui.busy(false); if (away()) return;
    if (s.todo.length) await this.ui.chores(); if (away()) return; const to = id === 'event' ? this.to || Q.at : id; this.ui.walk(to); map.queue = map.queue.length || map.at === 'ev' ? to === Q.at ? [to] : Spring.path(Q.at, to) : [];
  },

  /* ---------- the question mark on the map ---------- */
  mark(map) {
    const Q = this.ev.q; if (map.evV) { map.g.remove(map.evV); map.evV = null; } if (!Q) return; const p = map.pos[Q.at], l = NEXTTO(Q.at).filter(i => Spring.can(i) && !Spring.done(i)), d = new THREE.Vector3(); for (const i of l) d.add(map.pos[i].clone().sub(p).normalize()); if (d.length() < .2) d.set(.8, 0, .6); d.y = 0; d.normalize(); const far = l.length === 1 ? Math.min(2.3, map.pos[l[0]].distanceTo(p) * .5) : 1.9; this.to = l.length === 1 ? l[0] : 0; map.pos.ev = p.clone().addScaledVector(d, far);
    const o = map.evV = new THREE.Group(); o.position.copy(map.pos.ev); o.add(mesh(cyl(.42, .5, .12, 14), map.M.dark, 0, .06, 0), mesh(cyl(.34, .36, .1, 14), map.X2.gold, 0, .13, 0)); if (!map.evM) map.evM = new THREE.SpriteMaterial({ map: map.picture(x => { x.beginPath(); x.arc(64, 64, 55, 0, 7); x.fillStyle = '#6a2fa0'; x.fill(); x.lineWidth = 10; x.strokeStyle = '#ffd24a'; x.stroke(); x.fillStyle = '#ffe89a'; x.font = '400 92px "Lilita One",Figtree,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('?', 64, 70); }), transparent: true, depthWrite: false });
    const s = map.evS = new THREE.Sprite(map.evM); s.scale.setScalar(1.05); s.position.y = 1.2; o.add(s); map.g.add(o);
  },
  bob(map, t) { if (map.evV) { map.evS.position.y = (map.at === 'ev' ? 1.95 : 1.15) + Math.abs(Math.sin(t * 2.6)) * .22; } },
  hit(map, ray) { return !!map.evV && ray.intersectObject(map.evV, true).length > 0; },

  /* ---------- deals and golden pieces, level by level ---------- */
  /* Decide once, when the player first looks at a level that is open and new, what is special about it. */
  know(id, L) {
    const E = this.ev; if (E.lv[id] || Spring.done(id) || !Spring.can(id) || L.boss || L.kind === 'mirror' || id < 3) return E.lv[id]; const q = E.lv[id] = { d: '', s: 0, g: 0, p: 'gold', n: 0, got: 0 };
    if (id > 4 && E.dgap++ > 0 && Math.random() < .5) { const used = Object.values(E.lv).map(q => q.d), ok = Object.keys(DEALS).filter(d => { const D = DEALS[d], g = D.get; return id >= (D.from || 5) && id <= (D.to || 30) && (!D.kin || (!L.star && this.hero(L))) && (!g.pawn || this.pawnRoom) && (!(g.cards || g.rare) || this.spareCards) && this.worth(g) <= this.room; }), l = ok.filter(d => !used.includes(d)), c = l.length ? l : ok; if (c.length) { q.d = c[Math.random() * c.length | 0]; E.dgap = 0; } }
    if (!q.d && E.ggap++ > 0 && Math.random() < .4) { const cards = id > 4 && this.spareCards && Math.random() < .3, n = cards ? this.CARDGOLD : id < 5 ? 25 : id < 19 ? 45 : 65, l = [1, 2, 3, 4].filter(t => L.army[t]); if (n <= this.room) { q.g = l[Math.random() * l.length | 0]; q.p = cards ? 'cards' : 'gold'; q.n = n; E.ggap = 0; } } Spring.save(); return q;
  },
  /* Spring asks: here is a level, what do the road and the deals change about it? */
  stage(st, L) {
    const E = this.ev, id = L.id, q = this.know(id, L); st.tough = 0; if (Spring.done(id)) return st; if (E.next) { st.nx = E.next; RISE(st, E.next); }
    if (q?.d && q.s === 1) { const D = DEALS[q.d], n = st.army.reduce((a, b) => a + b); st.deal = q.d; st.tough = D.kin ? this.heroic(st) : D.feel || 0; D.on?.(st); if (st.goal.k === 'rout') st.goal.n += st.army.reduce((a, b) => a + b) - n; } if (q?.g && !q.got) st.gold = { t: st.army[q.g] ? q.g : 1, p: q.p, n: q.n }; return st;
  },
  /* The kind of piece a level's hero comes from: the rarest one that is not a pawn. heroic: what six levels for that kind are worth to the whole army, by how much of it they are. */
  hero(st) { return [2, 3, 4].filter(t => st.army[t]).sort((a, b) => st.army[a] - st.army[b])[0]; },
  heroic(st) { const w = [0, 1, 3, 3, 5, 9, 0], t = this.hero(st); return Math.max(1, Math.round(6 * st.army[t] * w[t] / st.army.reduce((a, n, i) => a + n * w[i], 0))); },
  they(d, st) { return d === 'champ' ? (t => `Their ${LOADOUT[t].name.toLowerCase()}${st.army[t] > 1 ? 's are' : ' is'} 6 levels stronger.`)(this.hero(st)) : DEALS[d].they; },
  yours(d) { return this.words(DEALS[d].get) + (DEALS[d].get.pawn ? ' If you have no room, you get 60 gold.' : ''); },
  /* Play was pressed: the hooded pawn may step in first. True if it does. */
  offer(id, again) {
    const q = this.ev.lv[id]; if (!q?.d || q.s || Spring.done(id)) return false; const D = DEALS[q.d], a = Spring.stage(id); q.s = 1; const b = Spring.stage(id); q.s = 0; const A = Spring.rate(a.lv + a.tough), B = Spring.rate(b.lv + b.tough), tag = R => `<b class="${R[1]}">${R[0]}</b>`, choose = s => () => { q.s = s; Spring.save(); Sound.play(s === 1 ? 'coin' : 'pick'); if (this.ui.X.view === 'spring') this.ui.draw(); this.ui.play(id, again); };
    Sound.play('horn'); this.ui.X.dialog('A deal, perhaps?', [`<div class="rvtop">${this.pic('hood')}<div><p>A hooded pawn steps out from behind a tree.</p><p>${D.q}</p></div></div><h3 class="rvdeal">${D.n}</h3><div class="rvtwo"><div class="theirs">${this.pic(D.mine ? 'hood' : 'foe')}<small>${D.mine ? 'You pay with' : 'They get'}</small><p>${this.they(q.d, a)}</p></div><div class="yours"><i class="nd md rvpic">${art(this.icon(D.get))}</i><small>You get, if you win</small><p>${this.yours(q.d)}</p></div></div><p class="odds">Now: ${tag(A)} With the deal: ${tag(B)} That makes them about as strong as level ${b.lv + b.tough}. Your army is level ${Spring.power}.</p>`], [['Take the deal', choose(1)], ['No thanks', choose(2)], ['Not yet', null]], 'rvbtns'); return true;
  },
  icon: g => g.gold ? 'bag' : g.step ? 'star' : g.pawn ? 'friends' : 'scroll',
  /* Lines for the panel of a stop. */
  box(id, st) {
    const E = this.ev, q = E.lv[id], h = [], row = (k, c, b, t, btn = '') => h.push(`<div class="rvbox ${c}">${this.pic(k)}<div><b>${b}</b><small>${t}</small></div>${btn}</div>`), go = (d, t, c = '') => `<button type="button" data-do="${d}" class="${c}">${t}</button>`; if (E.q?.at === id) row('ask', 'wait', 'Something waits on the road', 'You will meet it when you walk on.', go('event', 'Go and see', 'purple')); if (!Spring.can(id) || Spring.done(id)) return h.join('');
    if (st.gold) row('golden', 'gold', `A golden ${LOADOUT[st.gold.t].name.toLowerCase()} stands here`, `${this.STRONG} levels stronger, with ${this.HEALTHY * 100}% more health. Beat it and you get ${this.sack(st.gold)}, win or lose.`); if (st.deal) row('hood', 'deal', `Your deal: ${DEALS[st.deal].n.toLowerCase()}`, `${this.they(st.deal, st)} Win, and you get this: ${this.yours(st.deal)[0].toLowerCase() + this.yours(st.deal).slice(1)}`, this.ui.kept()?.sp.sp === id ? '' : go('nodeal', 'Call it off'));
    if (st.nx) h.push(`<p class="rumour">${art(st.nx > 0 ? 'rage' : 'chill')}<span>What you did on the road makes them ${Math.abs(st.nx)} ${Math.abs(st.nx) > 1 ? 'levels' : 'level'} ${st.nx > 0 ? 'stronger' : 'weaker'} here. That is already counted.</span></p>`); return h.join('');
  },
  sack: g => g.p === 'cards' ? 'to pick 1 of 3 cards' : `${g.n} gold`,
  odds: st => st.tough ? `, and the deal makes them about as strong as level ${st.lv + st.tough}` : '',
  click(k, id) { if (k === 'event') this.ui.walk('event'); else if (k === 'nodeal') { const q = this.ev.lv[id]; q.s = 2; Spring.save(); Sound.play('pick'); this.ui.draw(); } else return false; return true; },

  /* ---------- on the board ---------- */
  /* X.gild: the square of the golden piece, or -1. X.sack: it was beaten. */
  golden(X, S, st) { X.gild = -1; if (!st.gold) return; const l = []; for (let s = 0; s < 128; s++) if (!(s & 0x88) && S.b[s] === (st.gold.t | 8) && s !== X.rival) l.push(s); if (l.length) X.gild = l[Math.random() * l.length | 0]; },
  track(X, { a, b, cs, fought, won, rook }) {
    if (!(X.gild >= 0)) return; const st = this.ui.X.stage; if (fought && (won ? cs : a) === X.gild) { X.gild = -1; X.sack = 1; Sound.play('coin'); this.ui.X.note(`The golden ${LOADOUT[st.gold.t].name.toLowerCase()} is beaten. You get ${this.sack(st.gold)} after the level, win or lose.`); return; }
    if ((!fought || won) && a === X.gild) X.gild = b; else if (rook && rook[0] === X.gild) X.gild = rook[1]; this.shine(this.ui.X.G);
  },
  /* Gold is a plain material, shared by all of them: no lights and no extra glow. */
  gild(f) { const m = this.goldM || (this.goldM = new THREE.MeshStandardMaterial({ color: '#ffbe1f', metalness: .62, roughness: .24, envMapIntensity: 1.25, emissive: '#6b3d00', emissiveIntensity: .45 })); if (!f || f.bodyM === m) return; const B = f.bodyM; f.root.traverse(o => { if (o.material === B) o.material = m; }); f.bodyM = m; },
  shine(G) { if (G.X?.gild >= 0) this.gild(G.figs.get(G.X.gild)); },
  hello(st, l, G) { if (st.gold && G.X.gild >= 0) l.push(`Look for the golden ${LOADOUT[st.gold.t].name.toLowerCase()}. It is tough, and it pays.`); if (st.deal) l.push(`The deal is on. ${this.they(st.deal, st)}`); },
  /* For the card about a piece: what its level does not tell. */
  card(G, s) { const st = this.ui?.X.stage, p = G.S.b[s]; if (!st?.sp || !p || p >> 3 !== 1 || (p & 7) === 7) return ''; const D = DEALS[st.deal]; return (s === G.X?.gild ? `<p class="court">Golden: ${this.STRONG} levels stronger and ${this.HEALTHY * 100}% more health on top of this. Beat it and you get ${this.sack(st.gold)}.</p>` : '') + (D?.x || D?.mine ? `<p class="court">The deal: ${this.they(st.deal, st)}</p>` : ''); },
  /* What a fight gets on top: the golden piece's strength and the deal's. */
  arm(o, X, st, human, foe) {
    const e = 1 - human, D = DEALS[st.deal], more = (n, x) => { const L = o.lv[e], q = typeof L === 'number' ? { foe: L } : L; o.lv = [...o.lv]; o.lv[e] = { ...q, foe: (q.foe || levelOf(q)) + n, x: { ...q.x } }; for (const k in x) o.lv[e].x[k] = (o.lv[e].x[k] || 0) + x[k]; };
    if (D?.x) more(0, D.x); if (D?.mine) { o.hp = [...(o.hp || [1, 1])]; o.hp[human] *= D.mine; } if (foe === X.gild) { more(this.STRONG, { hp: this.HEALTHY }); o.sp.gold = 1; o.names = [...o.names]; o.names[e] = `The golden ${LOADOUT[st.gold.t].name.toLowerCase()}`; } return o;
  },

  /* ---------- the end of a level ---------- */
  /* Pays for the golden piece and the deal, once, and draws what waits on the road. */
  settle(G, st, won, say) {
    const E = this.ev, q = E.lv[st.sp], M = Wallet.me, s = Spring.S, first = won && G.fresh; if (G.X.sack && st.gold && q && !q.got) { q.got = 1; const g = st.gold; E.paid += g.n; if (g.p === 'cards') { s.todo.push({ k: 'cards' }); say.push('The golden piece carried a card. Pick 1 of 3.'); } else { M.coins += g.n; say.push(`The golden ${LOADOUT[g.t].name.toLowerCase()} leaves you a sack with ${g.n} gold.`); } }
    if (!first) return; if (st.nx) E.next = 0; if (st.deal && q?.s === 1) { q.s = 3; const g = DEALS[st.deal].get, n = g.gold || (g.pawn && !this.pawnRoom ? 60 : 0); E.paid += n + (g.gold ? 0 : this.worth(g)); if (n) { M.coins += n; say.push(`The hooded pawn pays what it owes: ${n} gold.`); } else if (g.pawn) { Spring.enlist(1); say.push('The hooded pawn keeps its word. A pawn joins your army.'); } else { s.todo.push(g.step ? { k: 'step' } : { k: 'cards', ...(g.rare ? { rare: 1 } : {}) }); say.push(`The hooded pawn keeps its word. ${this.words(g)}`); } }
    this.roll(st.sp); if (E.q && E.q.at === st.sp) say.push('Something waits for you on the road.');
  }
};
