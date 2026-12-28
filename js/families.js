/* Card families for Spring: every card belongs to Crown, Powder, Hedge or Road, and two or three of a kind in the hand light a bonus. Also thirteen new cards that feed each other,
   the card a boss wears because the player turned it down, and the dealing of three cards to pick from. Loaded after spring.js, whose functions it widens, and before tally.js. */
const KINS = {
  crown: { n: 'Crown', icon: 'crown', two: 'A village pawn joins you in every level.', three: 'Your king can also jump like a knight on the board, and two pawns help him in his own fights.' },
  powder: { n: 'Powder', icon: 'nova', two: 'Your bullets set the enemy on fire.', three: 'Your bullets explode on whatever they hit, so hiding no longer helps.' },
  hedge: { n: 'Hedge', icon: 'leaf', two: 'You start every fight with a shield worth 5% of your health.', three: 'Once a level, a piece that would fall in a fight gets up again with 15% health. Your king does not.' },
  road: { n: 'Road', icon: 'boot', two: 'Your army runs 10% faster and dashes recharge 20% faster.', three: 'Every fifth turn you move twice, if your first move starts no fight.' } };
/* The new cards. x would be read by Spring.arm; these are all worked out in Kin.arm instead. */
Object.assign(CARDS, {
  cover: { n: 'Covering Fire', g: 'fight', r: 1, icon: 'far', t: 'If another of your pieces could also reach the square you fight over, it fires three shots to help.' },
  thorn: { n: 'Thorn Coat', g: 'fight', r: 1, icon: 'thorns', t: 'When you are attacked, 20% of the damage you take flies back at the enemy.' },
  coat: { n: 'Blast Coat', g: 'fight', r: 1, icon: 'shell', t: 'Exploding barrels cannot hurt you, and they hurt the enemy twice as much.' },
  gun: { n: 'Borrowed Gun', g: 'fight', r: 2, icon: 'bullet', t: 'Your pawns fight with the best gun of the pieces standing next to them.' },
  streak: { n: 'Hot Streak', g: 'fight', r: 1, icon: 'ramp', t: 'Every fight you win in a row in a level adds 6% damage, up to 30%. Losing one ends it.' },
  guard: { n: 'Royal Guard', g: 'chess', r: 0, icon: 'wall', t: 'A piece standing next to your king has 25% more health.' },
  fallen: { n: 'For the Fallen', g: 'chess', r: 1, icon: 'last', t: 'Your army does 2% more damage for every piece that is injured or has fallen in this level, up to 10%.' },
  call: { n: 'Call to Arms', g: 'chess', r: 3, icon: 'guard', t: 'Once a level, use your turn to bring your best fallen piece back. It is not injured.' },
  double: { n: 'Double Time', g: 'chess', r: 3, icon: 'dash', t: 'Once a level, move twice in a row. The first move may not start a fight.' },
  tag: { n: 'Tag Team', g: 'wild', r: 3, icon: 'friends', t: 'Once a level, when you lose a fight, a piece next to yours runs in and fights the hurt enemy. If it wins, your piece is saved, even your king.' },
  drum: { n: 'War Drum', g: 'wild', r: 2, icon: 'quake', t: 'Every new level you clear while carrying this gives your army 2% more health and damage, up to 20%.' },
  chest: { n: 'War Chest', g: 'wild', r: 1, icon: 'trophy', t: 'Your army does 2% more damage for every 100 gold you own, up to 20%.' },
  copy: { n: 'Copycat', g: 'wild', r: 2, icon: 'twice', t: 'Becomes a second copy of the card beside it in your hand, and joins its family.' } });
/* Which family a card belongs to, by name, because the golden trophies are only added later, by soldiers.js. */
const KINOF = {}; { const F = { crown: 'post promo crowd open guard call tag drum', powder: 'jam keg first cover coat gun tclose tshow gclose gshow', hedge: 'medic retreat spot crew wounds thorn fallen tstill tfog gstill gfog', road: 'undo short pocket twist blood double streak chest thaste tsly ghaste gsly' }; for (const k in F) for (const c of F[k].split(' ')) KINOF[c] = k; }
/* Two seconds were over before anyone was in range. */
CARDS.jam.t = 'The enemy cannot shoot for the first 4 seconds.';
/* What two of the same card do. A card that is not here can be copied for its family only. */
const TWICE = {
  medic: 'The first two pieces you lose in a level are not injured.', undo: 'Twice a level, take back a move that did not start a fight.', post: 'Two of your pawns start on row four.', short: 'Goals ask for less, twice over.', promo: 'A pawn that wins one fight becomes a knight or a bishop for that level.',
  retreat: 'Twice a level, an attacker that loses goes back to its square instead of falling.', pocket: 'The first fight you win in each level pays 50 gold.', jam: 'The enemy cannot shoot for the first 8 seconds.', wounds: 'When you lose a fight, all the damage you did stays on the winner, down to a fifth of its health.', blood: 'Levels pay double, but enemies are 6 levels stronger.',
  keg: 'Twelve extra exploding barrels stand in every hall.', crowd: 'Both armies get two free pawns.', first: 'The first two hits of every fight do double damage, whoever lands them.', open: 'From move 10 on, any piece can attack either king from anywhere.', tclose: 'Your army does 24% more damage up close.', tstill: 'Your army takes 40% less damage while standing still.',
  tshow: 'Your army fires 14% faster.', thaste: 'Your army runs 16% faster.', tsly: '12% of bullets pass your army by.', gclose: 'Your army does 36% more damage up close.', gstill: 'Your army takes 60% less damage while standing still.', gshow: 'Your army fires 20% faster.', ghaste: 'Your army runs 24% faster.', gsly: '18% of bullets pass your army by.', gfog: 'Your army has 10% more health.', cover: 'If another of your pieces could also reach the square you fight over, it fires six shots to help.', thorn: 'When you are attacked, 40% of the damage you take flies back at the enemy.', coat: 'Exploding barrels cannot hurt you, and they hurt the enemy three times as much.',
  streak: 'Every fight you win in a row in a level adds 12% damage, up to 60%. Losing one ends it.', guard: 'A piece standing next to your king has 50% more health.', fallen: 'Your army does 4% more damage for every piece that is injured or has fallen in this level, up to 20%.', call: 'Twice a level, use your turn to bring your best fallen piece back.', double: 'Twice a level, move twice in a row. The first move may not start a fight.',
  tag: 'Twice a level, a piece next to yours can finish a fight you lost.', drum: 'War Drum gives twice as much, up to 40% more health and damage.', chest: 'Your army does 4% more damage for every 100 gold you own, up to 40%.' };
/* The cards a boss can wear, and what they do for him. */
const LEFTOVER = {
  jam: 'Your guns jam for the first 4 seconds of every fight.', first: 'His side\u2019s first hit in every fight does half as much damage again.', wounds: 'When you win a fight, half the damage you took stays on your piece.', thorn: 'When you attack, 7% of the damage you do flies back at you.', guard: 'A piece standing next to him has 12% more health.', streak: 'Every fight his side wins in a row adds 4% damage, up to 20%.',
  crowd: 'He brings an extra pawn.', cover: 'If another of his pieces could also reach the square you fight over, it fires three shots at you.', fallen: 'His army does 2% more damage for every piece he has lost, up to 10%.', gun: 'His pawns fight with the best gun of the pieces standing next to them.', double: 'Once, after move 5, his side moves twice in a row.', promo: 'A pawn of his that wins a fight becomes a knight.', call: 'After move 10, his best fallen piece comes back once.', drum: 'His army has 5% more health and damage.' };

const GUNRANK = [0, 0, 1, 2, 5, 4, 3]; // whose gun is better in a pawn's hands, measured over simulated fights
const Kin = {
  last: null, carry: 0,
  /* ---------- the hand ---------- */
  /* What the Copycat stands beside: the card before it, or the one after it if it comes first. */
  beside(l) { const i = l.indexOf('copy'); return i < 0 ? '' : l[i - 1] || l[i + 1] || ''; },
  two(l) { const c = this.beside(l); return TWICE[c] ? c : ''; },
  fam(c, l = Spring.S.worn) { return c === 'copy' ? KINOF[this.beside(l.includes('copy') ? l : [...l, 'copy'])] || '' : KINOF[c]; },
  count(l) { const n = { crown: 0, powder: 0, hedge: 0, road: 0 }; for (const c of l) { const k = this.fam(c, l); if (k) n[k]++; } return n; },
  /* How often a once-a-level card may be used: 0 when it is not in this level. */
  uses(st, c) { return st.cards.includes(c) ? st.two === c ? 2 : 1 : 0; },
  text(c) { if (c !== 'copy') return CARDS[c].t; const b = this.beside(Spring.S.worn); return CARDS.copy.t + (Spring.S.worn.includes('copy') && b ? ` <b>Now: ${CARDS[b].n}.</b> ${TWICE[b] || `One is enough of this card, so it only counts for the ${KINS[KINOF[b]].n} family.`}` : ''); },
  /* What a card stands at right now, for the ones that grow. */
  now(c) { const S = Spring.S; return c === 'drum' ? `Now ${S.kin.drum * 2}%.` : c === 'chest' ? `Now ${Math.min(10, Math.floor(Wallet.me.coins / 100)) * 2}%.` : c === 'fallen' ? `Now ${Math.min(5, S.hurt.length) * 2}% at the start of a level.` : ''; },
  sort(l) { const w = Spring.S.worn; return [...w, ...l.filter(c => !w.includes(c))]; },

  /* ---------- on the screens ---------- */
  sign(k, n = -1) { const K = KINS[k]; return `<span class="fam f-${k} ${n > 1 ? 'lit' : ''}">${art(K.icon)}<b>${K.n}</b>${n < 0 ? '' : `<i class="fpips">${[1, 2, 3].map(i => `<u class="${n >= i ? 'on' : ''}"></u>`).join('')}</i>`}</span>`; },
  mark(c) { const k = this.fam(c); return k ? this.sign(k) : '<span class="fam">Any family</span>'; },
  row() { const n = this.count(Spring.S.worn); return `<p class="famrow">${Object.keys(KINS).map(k => this.sign(k, n[k])).join('')}</p>`; },
  /* The castle: all four families and what they give. */
  keep() { const n = this.count(Spring.S.worn); return `<ul class="fams">${Object.keys(KINS).map(k => `<li class="f-${k} ${n[k] > 1 ? 'lit' : ''}">${this.sign(k, n[k])}<p class="${n[k] > 1 ? 'on' : ''}"><b>2</b>${KINS[k].two}</p><p class="${n[k] > 2 ? 'on' : ''}"><b>3</b>${KINS[k].three}</p></li>`).join('')}</ul>`; },
  more(c, on) { const t = this.now(c); return (t ? `<p class="grows">${t}</p>` : '') + (c === 'copy' && on && Spring.S.worn.length > 2 ? '<button type="button" class="other" data-kin="copy">Copy another card</button>' : ''); },
  /* One of the three cards to pick from, and what it would do for the hand. */
  gift(c, plain) {
    const C = CARDS[c], S = Spring.S, room = S.worn.length < Spring.carry(), k = this.fam(c), o = { icon: C.icon, n: C.n, r: RARE[C.r] + this.mark(c), c: 'r' + C.r, t: C.t }; if (plain) return o; let say = '';
    if (c === 'copy') { const b = this.beside([...S.worn, 'copy']); if (b) o.t += ` It would copy ${CARDS[b].n}.`; }
    if (k) { const was = this.count(S.worn)[k], n = room ? this.count([...S.worn, c])[k] : was + 1, K = KINS[k]; say = n === 2 ? `<strong class="done">Lights ${K.n} 2</strong>${K.two}` : n === 3 ? `<strong class="done">Completes ${K.n} 3</strong>${K.three}` : n > 3 ? `<strong>${K.n} is already complete</strong>` : `<strong>${K.n} 1 of 3</strong>One more ${K.n} card lights its first bonus.`; if (!room) say += ' Your hand is full, so put a card away at your keep first.'; }
    if (say) o.t += `<span class="set f-${k}">${say}</span>`; return o;
  },
  /* At a stop on the map: the families that are lit, and the card its boss wears. */
  box(st) { const n = st.kin || {}, l = Object.keys(KINS).filter(k => n[k] > 1), h = st.wears; return (h ? `<div class="wears">${`<i class="nd md">${art(CARDS[h].icon)}</i>`}<div><small>He wears a card you turned down</small><b>${CARDS[h].n}</b><p>${LEFTOVER[h]}</p></div></div>` : '') + (l.length ? `<ul class="fams small">${l.map(k => `<li class="f-${k} lit">${this.sign(k, n[k])}<p class="on">${KINS[k].two}${n[k] > 2 ? ' ' + KINS[k].three : ''}</p></li>`).join('')}</ul>` : ''); },
  hello(st, l) { if (st.wears) l.unshift(`He wears ${CARDS[st.wears].n}, a card you turned down.`); },
  /* On the board: the lit families, and buttons for the cards that wait for the player. Called whenever main.js draws its board texts. */
  hud(st, G) {
    let e = $k('kin'); if (!st?.sp || !G.X) { if (e) e.hidden = true; return; } if (!e) { e = document.createElement('div'); e.id = 'kin'; $k('hud').append(e); }
    const n = st.kin || {}, x = G.X, turn = !G.busy && !G.over && G.S.side === 0, left = c => this.uses(st, c) - (x.used[c] || 0), b = (k, t, on, ok) => `<button type="button" data-kin="${k}" class="${on ? 'on' : ''}" ${ok ? '' : 'disabled'}>${art(CARDS[k].icon)}<span>${t}</span></button>`;
    const h = Object.keys(KINS).filter(k => n[k] > 1).map(k => `<span title="${KINS[k].two}${n[k] > 2 ? ' ' + KINS[k].three : ''}">${this.sign(k, n[k])}</span>`).join('') + (n.road > 2 && turn && ((G.ply >> 1) + 1) % 5 === 0 ? '<em>You move twice this turn</em>' : '') + (left('double') > 0 ? b('double', x.dbl ? 'Double Time is on' : 'Double Time', x.dbl, turn) : '') + (left('call') > 0 ? b('call', 'Call to Arms', 0, turn && this.lost(G).length > 0) : '');
    const all = (st.wears ? `<span class="fam his" title="${LEFTOVER[st.wears]}">${art(CARDS[st.wears].icon)}<b>His: ${CARDS[st.wears].n}</b></span>` : '') + h; e.hidden = !all; if (e._h !== all) { e._h = all; e.innerHTML = all; }
  },

  /* ---------- dealing ---------- */
  /* Would this card do anything for the army as it is? */
  useful(c) {
    const S = Spring.S, A = Wallet.me.army, n = [1, 2, 3, 4, 5].reduce((a, t) => a + (A[t] || 0), 0), todo = SPRING.filter(L => !Spring.done(L.id)), any = l => l.includes(c);
    if (any(['post', 'promo', 'gun'])) return A[1] > 0; if (any(['tag', 'call', 'cover', 'guard'])) return n > 1; if (c === 'twist') return todo.some(L => L.mod); if (c === 'short') return todo.some(L => ['race', 'few', 'hold', 'flag', 'march', 'rout'].includes(L.goal.k)); if (c === 'copy') return S.worn.some(q => TWICE[q]); if (c === 'drum') return todo.length > 3; if (c === 'chest') return Wallet.me.coins >= 200 || S.cards.includes('pocket') || S.cards.includes('blood'); return true;
  },
  /* The last card the player turned down that a boss has a use for. */
  leftover() { const S = Spring.S; return [...S.kin.left, ...S.seen].reverse().find(c => LEFTOVER[c] && !S.cards.includes(c)) || ''; },

  /* ---------- in a fight ---------- */
  near: (a, b) => a !== b && Math.max(Math.abs((a & 7) - (b & 7)), Math.abs((a >> 4) - (b >> 4))) < 2,
  mates(b, s, side) { const l = []; for (const d of [1, -1, 16, -16, 15, 17, -15, -17]) { const q = s + d; if (!(q & 0x88) && b[q] && b[q] !== WALL && b[q] >> 3 === side) l.push(q); } return l; },
  /* Could a piece other than the one fighting also reach this square? */
  backed(S, who, sq, side) { const b = new Uint8Array(S.b); if (who !== sq) b[who] = 0; return Chess.attacked({ ...S, b }, sq, side); },
  /* Everything the cards and families give each side, handed to Duel.special as o.sp.kin. */
  arm(o, { G, st, att, def, from, at, human }) {
    const X = G.X, S = Spring.S, b = G.S.b, sq = [from, at], e = 1 - human, types = [att.type, def.type], p = o.sp, n = st.kin || {}, w = c => this.uses(st, c), h = st.wears, K = p.kin = [0, 1].map(() => ({ d: 0, h: 0, spd: 0, rate: 0, ab: {} })), M = K[human], F = K[e], ab = (Q, k, v) => Q.ab[k] = (Q.ab[k] || 0) + v;
    const loan = (i, lv) => { if (types[i] !== 1) return null; let t = 1; for (const q of this.mates(b, sq[i], b[sq[i]] >> 3)) if (GUNRANK[b[q] & 7] > GUNRANK[t]) t = b[q] & 7; if (t < 2) return null; const g = troop(t, lv(t)); return { gun: g.gun, key: g.key, alt: g.alt, near: g.near }; };
    if (w('drum')) { M.d += .02 * S.kin.drum * w('drum'); M.h += .02 * S.kin.drum * w('drum'); } M.d += .02 * Math.min(5, S.hurt.length + X.fell.length) * w('fallen') + .06 * Math.min(5, X.run || 0) * w('streak') + .02 * Math.min(10, Math.floor(Wallet.me.coins / 100)) * w('chest');
    if (types[human] !== 6 && this.near(sq[human], G.S.k[0])) M.h += .25 * w('guard'); if (human === 1 && w('thorn')) ab(M, 'thorns', .2 * w('thorn')); if (w('gun')) M.gun = loan(human, t => Ascend.force(t)); if (st.two && CARDS[st.two].x) for (const [k, v] of Object.entries(CARDS[st.two].x)) k === 'spd' || k === 'rate' ? M[k] += v : k === 'hp' ? M.h += v : ab(M, k, v);
    if (n.powder > 1) ab(M, 'burn', 1.5); if (n.powder > 2) ab(M, 'splash', 1.6); if (n.hedge > 1) M.ward = .05; if (n.hedge > 2 && !X.used.wind && types[human] !== 6) M.second = .15; if (n.road > 1) { M.spd += .1; ab(M, 'dash', .2); } if (n.crown > 2 && types[human] === 6) M.help = 2;
    if (w('coat')) { p.coat = [0, 0]; p.coat[human] = w('coat'); } p.again = st.two === 'first' ? 1 : 0; if (st.two === 'jam') p.jam = 2; if (st.two === 'keg') p.kegs = 1; p.cover = []; if (w('cover') && this.backed(G.S, sq[human], at, 0)) p.cover.push({ i: human, n: 3 * w('cover'), t: 2.5 });
    if (X.hp[sq[human]]) { o.hp = [...(o.hp || [1, 1])]; o.hp[human] *= X.hp[sq[human]]; }
    if (h) { if (h === 'jam') p.stuck = 4; else if (h === 'first') p.hard = 1; else if (h === 'thorn' && human === 0) ab(F, 'thorns', .07); else if (h === 'guard' && types[e] !== 6 && this.near(sq[e], G.S.k[1])) F.h += .12; else if (h === 'streak') F.d += .04 * Math.min(5, X.runE || 0); else if (h === 'fallen') F.d += .02 * Math.min(5, G.dead[1].length); else if (h === 'drum') { F.d += .05; F.h += .05; } else if (h === 'gun') F.gun = loan(e, t => foeLv(st, t)); else if (h === 'cover' && this.backed(G.S, sq[e], at, 1)) p.cover.push({ i: e, n: 3, t: 2.5 }); }
    if (this.carry) { o.hp = [...(o.hp || [1, 1])]; o.hp[e] = this.carry; if (o.boss && this.last?.risen) o.boss.second = false; } return o;
  },
  /* A fighter gets what its side's cards give. */
  fit(f, q) {
    const s = f.s = { ...f.s, ab: { ...f.s.ab } }, part = f.hp / f.max; if (q.gun) Object.assign(s, q.gun); s.dm *= 1 + q.d; s.gun = { ...s.gun, dmg: s.gun.dmg * (1 + q.d), rate: s.gun.rate * (1 + q.rate) }; s.spd *= 1 + q.spd; s.hp = Math.round(s.hp * (1 + q.h)); f.max = s.hp; f.hp = f.max * part;
    for (const k in q.ab) s.ab[k] = (s.ab[k] || 0) + q.ab[k]; if (q.second) s.ab.second = Math.max(s.ab.second || 0, q.second); if (q.ward) { f.shield = Math.max(f.shield, f.max * q.ward); f.shieldT = 999; }
  },

  /* ---------- on the board ---------- */
  /* After a fight. The Tag Team may turn a lost one round, so main.js asks for the result again. fight: the function that runs one. */
  async after(won, att, def, run, a, cs, fight) {
    const { X } = Road.ui, G = X.G, x = G.X, st = X.stage, human = att.team ? 1 : 0, e = 1 - human, sq = [a, cs], L = this.last, lost = won !== (human === 0), nm = t => LOADOUT[t].name.toLowerCase(); if (!L) return won; if (L.up[human]) x.used.wind = 1;
    if (lost && st.two === 'wounds') x.hp[sq[e]] = Math.max(.2, Math.min(1, L.hp[e])); if (!lost && st.wears === 'wounds') { const q = x.hp[sq[human]] || 1; x.hp[sq[human]] = Math.max(.2, Math.min(1, q - Math.max(0, q - L.hp[human]) / 2)); }
    if (!lost || (x.used.tag || 0) >= this.uses(st, 'tag')) return won; const m = this.mates(G.S.b, sq[human], 0).filter(q => (G.S.b[q] & 7) !== 6 && G.figs.get(q)).sort((p, q) => (G.S.b[q] & 7) - (G.S.b[p] & 7)); if (!m.length) return won;
    const mate = G.figs.get(m[0]), foe = [att, def][e], me = [att, def][human], hp = Math.max(.05, Math.min(1, L.hp[e])), yes = await new Promise(r => X.dialog('Tag Team', [`<p>Your ${nm(me.type)} is down. The enemy ${nm(foe.type)} has ${Math.round(hp * 100)}% of its health left. Your ${nm(mate.type)} next to it can run in. If it wins, your ${nm(me.type)} is saved. If it loses, nothing more is lost.</p>`], [[`Send the ${nm(mate.type)} in`, () => r(1)], ['Let it go', () => r(0)]])); if (!yes || run !== G.run) return won;
    x.used.tag = (x.used.tag || 0) + 1; this.carry = hp; let w; try { w = await fight(human ? att : mate, human ? mate : def, run, a, cs); } finally { this.carry = 0; } if (run !== G.run) return won; if (w === (human === 0)) X.note(`Your ${nm(mate.type)} finishes the fight, and your ${nm(me.type)} is saved.`); return w;
  },
  /* The side to move passes, so the other one moves twice. The empty line keeps the list of moves in pairs. back: the position a taken-back move returns to. */
  skip(G, back) { const S = G.S; S.side ^= 1; S.ep = -1; Chess.rehash(S); if (!Chess.legal(S).length) { S.side ^= 1; Chess.rehash(S); return false; } G.ply++; G.log.push({ s: '\u2013', r: '' }); G.rec.push([0, 0]); G.hist.push(back); return true; },
  /* What the cards and families do on the board after a move. Gives a line of news, or nothing. */
  board(G, st) {
    const x = G.X, S = G.S, U = Road.ui.X, l = G.log[G.log.length - 1], calm = l && !l.r, turn = G.ply >> 1, k = st.kin || {}, H = G.hist; let say = '';
    if (st.two === 'undo' && x.used.undo && !x.again1) { x.again1 = 1; x.used.undo = 0; } if (st.two === 'retreat' && x.used.retreat && !x.again2) { x.again2 = 1; x.used.retreat = 0; }
    if (S.side) { // the player has just moved
      const own = x.dbl && calm, beat = !own && k.road > 2 && calm && (turn + 1) % 5 === 0; if ((own || beat) && H.length && this.skip(G, H[H.length - 1])) { if (own) { x.dbl = 0; x.used.double = (x.used.double || 0) + 1; } say = own ? 'Double Time. Move again.' : 'Your Road cards keep you going. Move again.'; } return say;
    }
    const h = st.wears; if (h === 'promo' && x.up) { const s = x.up - 1; x.up = 0; if (S.b[s] === 9) { S.b[s] = 10; U.sync(); say = 'His pawn won a fight, so it becomes a knight.'; } }
    if (h === 'call' && !x.back && turn >= 10 && G.dead[1].length) { const t = Math.max(...G.dead[1].filter(t => t < 6)), l = [0x70, 0x60].flatMap(r => [3, 4, 2, 5, 1, 6, 0, 7].map(f => r + f)).filter(s => !S.b[s] && s !== S.flag); if (t > 0 && l.length) { x.back = 1; G.dead[1].splice(G.dead[1].indexOf(t), 1); S.b[l[0]] = t | 8; Chess.rehash(S); U.sync(); say = `Call to Arms: his ${LOADOUT[t].name.toLowerCase()} comes back.`; } }
    if (h === 'double' && !x.twice && turn > 5 && calm && H.length > 1 && !Chess.inCheck(S, 0) && this.skip(G, H[H.length - 2])) { x.twice = 1; say = 'Double Time, the card you turned down. His side moves again.'; } return say;
  },
  /* The player's fallen pieces that may be called back, best first. */
  lost: G => G.dead[0].filter(t => t < 6).sort((a, b) => b - a),
  call() {
    const U = Road.ui.X, G = U.G, st = U.stage, x = G.X, S = G.S, t = this.lost(G)[0]; if (!t || G.busy || G.over || S.side || (x.used.call || 0) >= this.uses(st, 'call')) return; const s = [0, 16].flatMap(r => [3, 4, 2, 5, 1, 6, 0, 7].map(f => r + f)).find(s => !S.b[s] && s !== S.flag); if (s === undefined) return U.note('There is no free square on your first two rows.');
    G.hist.push({ S: Chess.pack(S), log: [...G.log], dead: G.dead.map(d => [...d]), seen: { ...G.seen }, last: G.last, ply: G.ply, hold: G.hold, base: G.base, rec: G.rec.map(r => [...r]), X: JSON.parse(JSON.stringify(x)) }); x.used.call = (x.used.call || 0) + 1; G.dead[0].splice(G.dead[0].indexOf(t), 1); const i = x.fell.findIndex(q => Wallet.me.field[q] === t); x.who[s] = i < 0 ? -1 : x.fell.splice(i, 1)[0];
    S.b[s] = t; S.side = 1; S.ep = -1; S.half = 0; Chess.rehash(S); G.sel = -1; G.ply++; G.log.push({ s: 'Call', r: '' }); G.rec.push([0, 0]); U.sync(); Sound.play('horn'); const p = U.pos(s); U.arena.sparks.emit(p.x, .4, p.z, '#ffd24a', 40, { v: 2, up: 4, life: 1, size: .09 }); U.note(`Your ${LOADOUT[t].name.toLowerCase()} is back on the board.`); U.save(); U.turn();
  }
};
const $k = id => document.getElementById(id);

/* ---------- the first card comes on the second level, so a hand starts early. The pawn it used to pay moves to the first level. ---------- */
LV(1).prize = ['pawn']; LV(2).prize = ['cards'];

/* ---------- what Spring does, widened ---------- */
{ const { fresh, clean, stage, lineup, begin, track, board, settle, deal, arm } = Spring, short = g => { if (g.k === 'race') g.n += 5; else if (g.k === 'few') g.n++; else if (g.k === 'hold') g.n = Math.max(4, g.n - 4); else if (g.k === 'flag') g.n = Math.max(1, g.n - 1); else if (g.k === 'march') g.n = Math.max(3, g.n - 1); else if (g.k === 'rout') g.n = Math.max(2, g.n - 2); };
  Spring.fresh = function () { return { ...fresh.call(this), kin: { drum: 0, left: [] } }; };
  Spring.clean = function (o) { const S = clean.call(this, o), q = o?.v === 1 && o.kin || {}; S.kin = { drum: Math.max(0, Math.min(10, Math.floor(+q.drum || 0))), left: Array.isArray(q.left) ? [...new Set(q.left.filter(c => typeof c === 'string' && Object.hasOwn(CARDS, c)))].slice(-40) : [] }; return S; };
  Spring.stage = function (id) {
    const st = stage.call(this, id), l = st.cards, extra = () => { st.army = [...st.army]; st.army[1]++; if (st.goal.k === 'rout') st.goal.n++; }; st.kin = Kin.count(l); st.two = Kin.two(l); if (st.two === 'crowd') extra(); if (st.two === 'short') short(st.goal);
    if (st.two === 'blood') { st.lv += 3; for (const t in st.troops) st.troops[t] += 3; } st.wears = st.boardBoss && !this.done(id) ? Kin.leftover() : ''; if (st.wears === 'crowd') extra(); return st;
  };
  Spring.lineup = function (st) { const r = lineup.call(this, st), sq = q => (q >> 3) * 16 + (q & 7); for (let n = (st.kin?.crown > 1 ? 1 : 0) + (st.two === 'crowd' ? 1 : 0); n > 0; n--) { const q = [11, 12, 10, 13, 9, 14, 8, 15, 19, 20, 18, 21, 17, 22, 16, 23, 3, 2, 5, 1, 6, 0, 7].find(q => !r.field[q]); if (q === undefined) break; r.field[q] = 1; r.who[sq(q)] = -1; } return r; };
  Spring.begin = function (S, st, who) {
    const X = begin.call(this, S, st, who); if (st.kin?.crown > 2) S.hop |= 1;
    if (st.two === 'post') { const l = Object.keys(X.who).map(Number).filter(s => S.b[s] === 1 && s >> 4 < 3 && !S.b[0x30 + (s & 7)]).sort((a, b) => (b >> 4) - (a >> 4) || Math.abs((a & 7) - 3.5) - Math.abs((b & 7) - 3.5)); if (l.length) { const a = l[0], b = 0x30 + (a & 7); S.b[b] = 1; S.b[a] = 0; X.who[b] = X.who[a]; delete X.who[a]; } } return X;
  };
  /* Fights won in a row, by either side. The square of an enemy winner is kept for the promotion card. */
  Spring.track = function (X, o) { const r = track.call(this, X, o); if (o.fought) { const mine = o.won === (o.side === 0), s = o.won ? o.b : o.cs; if (mine) { X.run = (X.run || 0) + 1; X.runE = 0; if (Kin.two(Road.ui.X.stage.cards) === 'promo') X.pw[s] = Math.max(2, X.pw[s] || 0); } else { X.run = 0; X.runE = (X.runE || 0) + 1; X.up = s + 1; } } return r; };
  Spring.board = function (G, st) { const out = board.call(this, G, st), side = G.S.side; if (!side && st.two === 'open' && G.ply >> 1 >= 10 && G.S.open !== 3) { G.S.open = 3; out.push({ k: 'open' }); } const t = Kin.board(G, st); if (t) queueMicrotask(() => Road.ui.X.note(t)); return out; };
  Spring.settle = function (G, st, won, got, n) {
    const X = G.X, S = this.S, first = won && !this.done(st.sp), more = [], M = Wallet.me; if (st.two === 'medic' && X.fell.length > 1) { const q = X.fell.shift(); more.push(`Your medics also patch up your ${LOADOUT[M.field[q]]?.name.toLowerCase() || 'piece'}.`); }
    const r = settle.call(this, G, st, won, got, n); let plus = 0; if (st.two === 'pocket' && X.wins) plus += 25; if (st.two === 'blood') plus += Math.round(r.gold / 3); if (plus) Wallet.earn(plus);
    if (first && st.cards.includes('drum') && S.kin.drum < 10) { S.kin.drum++; more.push(`The War Drum beats louder: ${S.kin.drum * 2 * Kin.uses(st, 'drum')}% more health and damage.`); } if (first && st.wears) S.kin.left = []; Wallet.save(); return { ...r, gold: r.gold + plus, say: [...r.say, ...more] };
  };
  /* Three cards: one for the board, one for fights, one surprise, and none that would do nothing. If the player holds a family, one of the three belongs to it. */
  Spring.deal = function (rare) {
    const S = this.S, l = [], odds = [10, 7, 4, 2], early = !S.cards.length; S.kin.left = [...S.kin.left.filter(c => !S.seen.includes(c)), ...S.seen].slice(-40); const have = c => S.cards.includes(c) || S.seen.includes(c);
    const pull = (g, min = 0, fam) => { const p = Object.keys(CARDS).filter(c => { const C = CARDS[c]; return C.r < (early ? 3 : 4) && C.r >= min && (!g || C.g === g) && (!fam || fam.includes(KINOF[c])) && !have(c) && !l.includes(c) && Kin.useful(c); }); let n = Math.random() * p.reduce((a, c) => a + odds[CARDS[c].r], 0); return p.find(c => (n -= odds[CARDS[c].r]) < 0); }, at = Math.random() * 3 | 0;
    ['chess', 'fight', 'wild'].forEach((g, i) => { const c = (i === at && pull(g, rare ? 2 : 1)) || pull(g) || pull(''); if (c) l.push(c); }); if (rare && !l.some(c => CARDS[c].r > 1)) { const c = pull('', 2); if (c) l[l.length - 1] = c; }
    const n = Kin.count(S.worn), top = Math.max(...Object.values(n)), held = Object.keys(n).filter(k => n[k] && n[k] === top); if (held.length && !l.some(c => held.includes(KINOF[c]))) { const i = l.findIndex((c, i) => !rare || CARDS[c].r < 2 || l.some((q, j) => j !== i && CARDS[q].r > 1)), c = i >= 0 && pull('', 0, held); if (c) l[i] = c; } S.seen = []; return l;
  };
  Spring.arm = function (o, c) { return Kin.arm(arm.call(this, o, c), c); };
}

/* ---------- and what a fight does ---------- */
{ const { special, harm, extras, end } = Duel.prototype;
  Object.assign(Duel.prototype, {
    special(p) {
      if (p?.kin) this.f.forEach((f, i) => Kin.fit(f, p.kin[i])); special.call(this, p); if (!p?.kin) return; const f = this.f[p.me], o = this.f[1 - p.me]; if (p.jam) o.cool = 4 * p.jam; if (p.stuck) f.cool = p.stuck; this.again = p.again; if (p.hard) this.hard = 1; if (p.kegs) { const first = this.firstHit; special.call(this, { me: p.me, keg: 1 }); this.sp = p; this.firstHit = first; if (p.safe) this.safe = p.me; }
      for (let i = 0; i < (p.kin[p.me].help || 0); i++) { const a = f.a + (i ? 2.1 : -2.1), x = f.x + Math.sin(a) * 4.5, z = f.z + Math.cos(a) * 4.5, no = this.blocked(x, z, .7, f.y); this.guards.push(this.helper(f, 1, no ? f.x : x, no ? f.z : z, { time: 20, hp: 32 * f.s.dm, dmg: 6 * f.s.dm })); }
    },
    /* Barrels and the Blast Coat, the second double hit, and a boss's First Blood. */
    harm(foe, dmg, by, at, shot) { const c = this.sp?.coat; if (c && at.barrel !== undefined) { if (c[foe.i]) return; dmg *= 1 + c[1 - foe.i]; } if (this.hard && shot && foe.i === this.sp.me) { this.hard = 0; dmg *= 1.5; } const h = this.firstHit; harm.call(this, foe, dmg, by, at, shot); if (h && !this.firstHit && this.again) { this.again--; this.firstHit = true; } },
    /* Covering Fire comes from behind and above, one shot at a time, whenever the way is clear. */
    extras(dt) {
      extras.call(this, dt); if (this.sp?.cover?.length && !this.over) for (const q of this.sp.cover) if (q.n > 0 && (q.t -= dt) <= 0) {
        const f = this.f[q.i], o = this.f[1 - q.i], z = q.i ? -36 : 36, y = 9, h = o.y + o.s.tall * .55; q.t = .25; if (o.inv || o.cloak || o.mode === 'dead') continue; for (const x of [q.n * 7 - 14, 14 - q.n * 7, 0]) { const d = Math.hypot(o.x - x, o.z - z), T = d / 95 * .8, dx = o.x + o.vx * T - x, dz = o.z + o.vz * T - z, l = Math.hypot(dx, h - y, dz); if (this.cast(x, y, z, o.x - x, h - y, o.z - z) <= 1) continue; q.t = 1.6; q.n--; this.shots.push({ id: ++this.id, o: q.i, x, y, z, a: Math.atan2(dx, dz), p: Math.asin((h - y) / l), sx: dx / l, sy: (h - y) / l, sz: dz / l, t: 0, g: { ...LOADOUT[4].gun, n: 1, dmg: o.max * .1, speed: 95, size: .16 }, orb: true }); if (!q.told) { q.told = 1; this.ev.push({ k: 'power', i: f.i, of: 'cover', n: 'Covering Fire', x, y: 6, z }); } break; }
      }
    },
    end(w, time) { end.call(this, w, time); if (this.sp) Kin.last = { w, hp: this.f.map(f => Math.max(0, f.hp / f.max)), risen: !!this.boss?.risen, up: this.f.map((f, i) => !!f.saved && !!this.sp.kin?.[i]?.second) }; }
  });
}

/* The buttons that belong to the cards. */
document.addEventListener('click', e => {
  const b = e.target.closest?.('[data-kin]'); if (!b || !Spring.on) return; const k = b.dataset.kin, U = Road.ui, G = U.X.G;
  if (k === 'copy') { const S = Spring.S, l = S.worn.filter(c => c !== 'copy'), i = l.indexOf(Kin.beside(S.worn)), n = (i + 1) % l.length; l.splice(n + 1, 0, 'copy'); S.worn = l; Wallet.save(); Sound.play('pick'); const q = document.querySelector('#spring .body'), t = q.scrollTop; U.draw(); q.scrollTop = t; }
  else if (k === 'call') Kin.call(); else if (k === 'double' && !G.busy && !G.over) { G.X.dbl = G.X.dbl ? 0 : 1; Sound.play('pick'); if (G.X.dbl) U.X.note('Double Time is on. Make a move that starts no fight, then move again.'); Kin.hud(U.X.stage, G); U.X.save(); }
});
