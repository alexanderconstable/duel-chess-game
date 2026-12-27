/* Achievements, in five tiers. Each one counts something and pays gems once. S: the player's tally (Wallet.me.stat), M: the whole account.
   id, picture from art.js, name, how to get it, how many, what is counted, gems.
   Goals that name Master count in a quick game on Master, with no move undone and no fight walked out on. */
const TIERS = [
  { id: 'easy', n: 'Easy', icon: 'leaf', t: 'You will pick these up as you play.' },
  { id: 'medium', n: 'Medium', icon: 'shield', t: 'These take a little practice.' },
  { id: 'hard', n: 'Hard', icon: 'trophy', t: 'For players who know their way around the hall.' },
  { id: 'insane', n: 'Insane', icon: 'rage', t: 'Long, brutal, or both.' },
  { id: 'imposs', n: 'Impossible', icon: 'head', t: 'Every one of these can be done. Almost nobody will.' }
];
const BLESSMAX = 28; // ranks of blessings there are, see ascend.js
const ALLAWARDS = (() => {
  const s = k => (S) => S[k] || 0, done = (S, M) => skyOf(M).filter(v => v > 0).length, stars = (S, M) => skyOf(M).reduce((a, b) => a + b, 0), conquered = w => (S, M) => skyOf(M).slice(w * 100, w * 100 + 100).filter(v => v > 0).length, risen = (S, M) => M.asc.n;
  const full = (a, b) => (S, M) => skyOf(M).slice(a, b).filter(v => v === 3).length, kingsDown = (S, M) => skyOf(M).filter((v, i) => v > 0 && i % 10 === 9).length; // levels with all three stars, boss kings beaten
  const spent = n => Object.values(n || {}).reduce((a, b) => a + b, 0), tops = (S, M) => [1, 2, 3, 4, 5, 6].filter(t => M.troops[t].n?.M11 || M.spare[t]?.n?.M11).length;
  const l = [
    [ /* easy */
      ['win1', 'bullet', 'First blood', 'Win a fight', 1, s('wins'), 1], ['high1', 'guard', 'Higher ground', 'Win a fight from high ground', 1, s('high'), 1], ['camp5', 'boot', 'On the road', 'Clear 5 classic campaign levels', 5, done, 1], ['head25', 'head', 'Headhunter', 'Land 25 headshots', 25, s('head'), 2], ['smash25', 'wall', 'Home wrecker', 'Break 25 pieces of cover', 25, s('smash'), 2],
      ['pow25', 'star', 'Spellbound', 'Use 25 abilities', 25, s('pow'), 2], ['pre', 'clock', 'Always ahead', 'Play 10 premoves', 10, s('pre'), 2], ['tree10', 'twice', 'Growing strong', 'Buy 10 upgrades for one kind of piece', 10, (S, M) => Math.max(...Object.values(M.troops).map(q => spent(q.n))), 2], ['arm2', 'shell', 'Second opinion', 'Buy a second weapon for one of your troops', 1, (S, M) => Object.keys(M.arms).length, 2], ['daily1', 'clock', 'Fresh every day', 'Win a daily challenge', 1, (S, M) => M.daily.wins, 2], ['queen', 'crown', 'Royal company', 'Have a queen in your army', 1, (S, M) => M.army[5], 2], ['style', 'bag', 'Dressed to win', 'Buy 5 things in the shop', 5, (S, M) => M.own.filter(x => !x.startsWith('sight.')).length, 2]],
    [ /* medium */
      ['win25', 'shell', 'Gunslinger', 'Win 25 fights', 25, s('wins'), 3], ['row5', 'ramp', 'On a roll', 'Win 5 fights in a row', 5, s('best'), 3], ['quick', 'rate', 'Quick draw', 'Win a fight in under 6 seconds', 1, s('quick'), 3], ['hair', 'last', 'By a hair', 'Win a fight with less than 10% health left', 1, s('hair'), 3], ['bang', 'burn', 'Stand back', 'Catch an enemy in a barrel blast', 1, s('bang'), 3], ['lamp', 'star', 'Bring the house down', 'Drop a chandelier on an enemy', 1, s('lamp'), 4], ['high', 'guard', 'King of the hill', 'Win 5 fights from high ground', 5, s('high'), 3],
      ['clean', 'evade', 'Untouched', 'Win a fight without being hit', 1, s('clean'), 4], ['kinds', 'crown', 'Full set', 'Win a fight with every kind of piece', 6, S => [1, 2, 3, 4, 5, 6].filter(t => S['by' + t]).length, 4], ['kings', 'finish', 'Kingslayer', 'Bring down 10 kings', 10, s('kings'), 4], ['stars60', 'star', 'Stargazer', 'Collect 60 stars', 60, stars, 3], ['camp50', 'flag', 'Seasoned', 'Clear 50 classic campaign levels', 50, done, 4], ['house', 'friends', 'Full house', 'Fill all 15 places in your army', 15, (S, M) => M.army.slice(1, 6).reduce((a, b) => a + b), 5],
      ['run10', 'ramp', 'Double figures', 'Win 10 fights in one endless run', 10, (S, M) => M.endless.best, 4], ['three10', 'shield', 'Clean sweep', 'Get 3 stars on 10 classic campaign levels', 10, full(0, 500), 3], ['king1', 'friends', 'First crown', 'Beat a boss king in the classic campaign', 1, kingsDown, 4]],
    [ /* hard */
      ['win100', 'auto', 'One-piece army', 'Win 100 fights', 100, s('wins'), 6], ['row15', 'rage', 'Unstoppable', 'Win 15 fights in a row', 15, s('best'), 8], ['head250', 'target', 'Between the eyes', 'Land 250 headshots', 250, s('head'), 6], ['smash250', 'quake', 'Demolition crew', 'Break 250 pieces of cover', 250, s('smash'), 6], ['pow250', 'orbs', 'Archmage', 'Use 250 abilities', 250, s('pow'), 6], ['giant', 'under', 'Giant slayer', 'Beat a queen with a pawn', 1, s('giant'), 6],
      ['arms6', 'auto', 'Full rack', 'Own the second weapon of all six pieces', 6, (S, M) => Object.keys(M.arms).length, 8], ['week', 'clock', 'Creature of habit', 'Win the daily challenge 7 days in a row', 7, (S, M) => M.daily.top, 10], ['boss10', 'crown', 'Kingbreaker', 'Beat 10 boss kings in Challenges', 10, (S, M) => [...M.trial].filter(c => +c & 1).length, 8], ['boss', 'mark', 'Outthought', 'Beat Master in a quick game', 1, s('master'), 8], ['three100', 'trophy', 'Golden touch', 'Get 3 stars on 100 classic campaign levels', 100, full(0, 500), 6], ['spring', 'leaf', 'Spring is yours', 'Clear every spring level of the classic campaign', 100, conquered(0), 8], ['summer', 'nova', 'Summer is yours', 'Clear every summer level of the classic campaign', 100, conquered(1), 10], ['stars600', 'star', 'Galaxy', 'Collect 600 stars', 600, stars, 12], ['asc1', 'crown', 'Reborn', 'Ascend for the first time', 1, risen, 12]],
    [ /* insane */
      ['mclean', 'evade', 'Ghost', 'Win a fight against Master without being hit', 1, s('mclean'), 15], ['mquick', 'rate', 'Blink and miss it', 'Win a fight against Master in under 5 seconds', 1, s('mquick'), 15], ['mrook', 'under', 'Tower toppler', 'Beat one of Master\u2019s rooks with a pawn', 1, s('mrook'), 20], ['mfew', 'heart', 'Good general', 'Beat Master and lose no more than 5 pieces', 1, s('mfew'), 20], ['win500', 'nova', 'Legend of the hall', 'Win 500 fights', 500, s('wins'), 15], ['head2500', 'target', 'Cold blood', 'Land 2,500 headshots', 2500, s('head'), 20],
      ['autumn', 'burn', 'Autumn is yours', 'Clear every autumn level of the classic campaign', 100, conquered(2), 12], ['winter', 'chill', 'Winter is yours', 'Clear every winter level of the classic campaign', 100, conquered(3), 15], ['hell', 'rage', 'Hell froze over', 'Clear every level in hell', 100, conquered(4), 30], ['rookie', 'under', 'Rookie in hell', 'Beat a troop in hell with one of yours that is still level 1. Scopes are allowed', 1, s('rookie'), 25], ['tree', 'crown', 'Top of the tree', 'Buy the last upgrade in a tree', 1, tops, 15], ['trees', 'orbs', 'The whole forest', 'Buy the last upgrade in all six trees', 6, tops, 40], ['run25', 'ramp', 'Marathon', 'Win 25 fights in one endless run', 25, (S, M) => M.endless.best, 25], ['month', 'clock', 'Every single day', 'Win the daily challenge 30 days in a row', 30, (S, M) => M.daily.top, 40], ['three300', 'trophy', 'Champion', 'Get 3 stars on 300 classic campaign levels', 300, full(0, 500), 20], ['asc5', 'crown', 'Fifth dawn', 'Ascend 5 times', 5, risen, 40], ['bless', 'orbs', 'Fully blessed', 'Buy every rank of every blessing', BLESSMAX, (S, M) => spent(M.asc.b), 60]],
    [ /* impossible: each one checked to be possible, by playing it out or by the rules */
      ['mqueen', 'under', 'David', 'Beat Master\u2019s queen with a pawn', 1, s('mqueen'), 60], ['mking', 'finish', 'Regicide', 'Beat Master\u2019s king with a pawn', 1, s('mking'), 100], ['mghost', 'cloak', 'Never there', 'Win 3 fights in a row against Master without being hit', 3, s('mghost'), 80], ['mrow', 'ramp', 'Perfect storm', 'Win 25 fights in a row against Master', 25, s('mbest'), 80], ['mlone', 'kneel', 'Last one standing', 'Beat Master with only your king left', 1, s('mlone'), 60],
      ['mzero', 'heart', 'Nobody falls', 'Beat Master without losing a single piece', 1, s('mzero'), 100], ['hellstars', 'crown', 'Above the throne', 'Get 3 stars on every level in hell', 100, full(400, 500), 100], ['hellzero', 'burn', 'Not one soul', 'Beat the last level in hell without losing a piece', 1, s('hellzero'), 80], ['stars1500', 'star', 'Every star in the sky', 'Collect all 1,500 stars', 1500, stars, 150], ['run50', 'ramp', 'Without end', 'Win 50 fights in one endless run', 50, (S, M) => M.endless.best, 100], ['medals', 'crown', 'King of kings', 'Earn all 150 boss medals in Challenges', 150, (S, M) => [...M.trial].reduce((a, c) => a + [1, 2, 4].filter(b => +c & b).length, 0), 120], ['asc10', 'sky', 'Beyond hell', 'Beat the last level in hell after ascending 10 times', 1, s('hellten'), 150], ['all', 'head', 'The impossible', 'Unlock every other achievement', 0, (S, M) => M.got.filter(i => i !== 'all').length, 250]]
  ].flatMap((l, tier) => l.map(([id, icon, n, t, goal, f, gems]) => ({ id, icon, n, t, goal, f, gems, tier })));
  l[l.length - 1].goal = l.length - 1; return l;
})();
const Awards = {
  show: () => {}, // set by the page: shows what was just won
  count(a) { const M = Wallet.me; return Math.max(0, Math.min(a.goal, a.f(M.stat, M) || 0)); },
  add(k, n = 1) { const S = Wallet.me.stat; S[k] = Math.min(1e7, (S[k] || 0) + n); },
  /* Hand out whatever has been reached. Gives the new ones. */
  check() {
    if (Wallet.away) return []; const M = Wallet.me, won = ALLAWARDS.filter(a => !M.got.includes(a.id) && this.count(a) >= a.goal); if (!won.length) return won;
    for (const a of won) { M.got.push(a.id); M.gems += a.gems; } this.show(won); Wallet.save(); return won.concat(this.check()); // the last one may follow from these
  },
  /* A fight against Master begins. Its winning runs are put aside until it is won, so walking out in the middle ends them. */
  held: null,
  start() { const S = Wallet.me.stat; this.held = [S.mrow || 0, S.mrun || 0]; S.mrow = S.mrun = 0; Wallet.save(); },
  /* A finished fight. r: { won, me, foe (types), hp (share left), hurt, time, high, head, smash, bang, pow, master, rookie: a level 1 troop fighting in hell } */
  fight(r) {
    for (const k of ['head', 'smash', 'bang', 'pow', 'lamp']) if (r[k]) this.add(k, r[k]); this.add('fights'); const S = Wallet.me.stat; if (!r.won) S.row = 0; else { this.add('wins'); S.row = (S.row || 0) + 1; S.best = Math.max(S.best || 0, S.row); this.add('by' + r.me); if (!r.hurt) this.add('clean'); if (r.hp < .1) this.add('hair'); if (r.time < 6) this.add('quick'); if (r.high) this.add('high'); if (r.foe === 6) this.add('kings'); if (r.me === 1 && r.foe === 5) this.add('giant'); }
    if (r.rookie && r.won) this.add('rookie');
    if (r.master && r.won) {
      const [row, run] = this.held || [0, 0]; S.mrow = row + 1; S.mbest = Math.max(S.mbest || 0, S.mrow); if (!r.hurt) { S.mrun = run + 1; S.mghost = Math.max(S.mghost || 0, S.mrun); this.add('mclean'); }
      if (r.time < 5) this.add('mquick'); if (r.me === 1 && r.foe > 3) this.add(['mrook', 'mqueen', 'mking'][r.foe - 4]);
    }
    this.held = null; Wallet.save(); this.check();
  },
  /* A game won against Master. lost: how many pieces fell, lone: only the king is left. */
  master(lost, lone) { if (lost <= 5) this.add('mfew'); if (!lost) this.add('mzero'); if (lone) this.add('mlone'); }
};
