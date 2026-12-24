/* Challenges, away from the campaign: a level that changes every day, an endless run of fights, and the boss kings one on one.
   Rules and records first. makeTrials at the end runs the screen; main.js gives it what it needs. */
const dayNow = () => Math.floor(Date.now() / 864e5), DAILYI = -7; // days are counted in universal time, so everyone gets the same one
const DAILIES = [ // n, t, armies as counts of [-, pawns, knights, bishops, rooks, queens, king]; without them both sides get the same mixed army
  { n: 'Pawn storm', t: 'Pawns against pawns, and nothing else.', me: [0, 8, 0, 0, 0, 0, 1], foe: [0, 9, 0, 0, 0, 0, 1] },
  { n: 'Glass hall', t: 'Everyone has half their health, so the first good shot wins.', mod: 'glass' },
  { n: 'Lone queen', t: 'Your queen and king against a whole army.', me: [0, 0, 0, 0, 0, 1, 1], foe: [0, 6, 1, 1, 0, 0, 1] },
  { n: 'Swapped guns', t: 'Every piece on both sides carries its second weapon.', alt: 1 },
  { n: 'Night watch', t: 'Bishops in the dark. Look for glowing eyes.', mod: 'dark', me: [0, 2, 0, 4, 0, 0, 1], foe: [0, 3, 0, 4, 0, 0, 1] },
  { n: 'Boss day', t: 'Their king is a boss with moves of his own.', kit: 1, foe: [0, 4, 1, 1, 1, 0, 1] },
  { n: 'Cavalry day', t: 'Nothing but knights.', me: [0, 0, 6, 0, 0, 0, 1], foe: [0, 0, 7, 0, 0, 0, 1] },
  { n: 'Headhunters', t: 'Headshots hurt far more, body shots far less.', mod: 'heads' },
  { n: 'Siege', t: 'Rooks with siege cannons on both sides.', alt: 1, me: [0, 4, 0, 0, 3, 0, 1], foe: [0, 5, 0, 0, 3, 0, 1] },
  { n: 'Overcharged', t: 'Abilities charge twice as fast.', mod: 'charge' },
  { n: 'Ice queens', t: 'Two queens a side on a floor of ice.', mod: 'ice', me: [0, 3, 0, 0, 0, 2, 1], foe: [0, 4, 0, 0, 0, 2, 1] },
  { n: 'Rockfall', t: 'Rocks drop from the ceiling all through every fight.', mod: 'hail' },
  { n: 'Blood thirst', t: 'Every hit heals the one who landed it.', mod: 'vamp' },
  { n: 'Slow motion', t: 'Bullets crawl. Step aside, and aim well ahead.', mod: 'slug' },
  { n: 'Fast feet', t: 'Everyone runs a third faster.', mod: 'swift' }];
/* The level for a day. Both armies are lent, so an old account and a new one play the same game. */
function dailyOf(day) {
  const R = DAILIES[(day * 7 + 3) % DAILIES.length], w = day % 5, lv = 20 + (day * 13 % 5) * 15, mix = muster(13 + day % 4, day % 997 + 3), army = R.foe || mix, mine = R.me || mix, all = (l, alt) => Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, alt ? { foe: l, alt: 1 } : l]));
  return { i: DAILYI, daily: day, rule: R, w, k: 0, boss: false, kit: R.kit ? bossKit(w, day % 9) : null, lv, army, kind: 'mixed', form: 'line', goal: { k: 'mate' }, flag: 0, blocks: [], mod: R.mod || '', troops: all(lv), alts: R.alt ? [1, 2, 3, 4, 5, 6] : [], force: all(lv + 4, R.alt), field: fieldOf(mine), star: 0, extra: [], n: R.n, level: 2, map: day % PLAYMAPS, world: WORLDS[w].hall, season: WORLDS[w].season, skill: .48, reward: 0, perStar: 0, perWin: 0 };
}
/* What an endless run throws at you. Every tenth is a boss king. p: your piece; the better ones meet higher levels, so a pawn can hope for as long a run as a queen. */
const WAVES = [1, 1, 2, 1, 3, 2, 4, 3, 4, 6], HANDICAP = [0, 0, 3, 7, 10, 20, 28];
const waveOf = (n, p) => { const boss = n % 10 === 0, up = Math.floor((n - 1) / 10); return { t: boss ? 6 : Math.min(5, WAVES[(n - 1) % 10] + Math.min(3, up)), lv: Math.max(1, Math.round(1 + (n - 1) * 2.1 + Math.max(0, n - 30) * 1.4 + HANDICAP[p] * Math.min(1, n / 8) - (boss ? 11 : 0))), skill: Math.min(1, .12 + n * .019), kit: boss ? bossKit(Math.min(4, up), (up * 2) % 9) : null, alt: n > 6 && (n * 5) % 3 === 0 ? 1 : 0 }; };
/* The gifts between fights. do(E): E.lv is the piece as it stands, E.hp the share of health left. */
const BOONS = [
  { n: 'Sharper rounds', icon: 'bullet', t: '10% more damage', do: E => E.lv.w += 17 }, { n: 'Thick hide', icon: 'heart', t: '10% more health', do: E => E.lv.h += 17 }, { n: 'Armor plates', icon: 'shield', t: 'Block 4% more damage', do: E => E.lv.a += 22 },
  { n: 'Quick hands', icon: 'rate', t: 'Fire 9% faster', do: E => E.x('rate', .09) }, { n: 'Light boots', icon: 'boot', t: 'Run 6% faster', do: E => E.x('spd', .06) }, { n: 'Quick step', icon: 'dash', t: 'Dash recharges 20% faster', max: 3, do: E => E.x('dash', .2) },
  { n: 'Leech', icon: 'steal', t: 'Heal 6% of the damage you do', do: E => E.x('steal', .06) }, { n: 'Sharp eye', icon: 'head', t: 'Headshots do 25% more damage', do: E => E.x('head', .25) }, { n: 'Fire rounds', icon: 'burn', t: 'Your shots burn for 4 damage a second', do: E => E.x('burn', 4) },
  { n: 'Slippery', icon: 'evade', t: '5% of bullets pass you by', max: 5, do: E => E.x('evade', .05) }, { n: 'Head start', icon: 'shield', t: 'Start fights with a shield worth 12% of your health', max: 4, do: E => E.x('ward', .12) }, { n: 'Second wind', icon: 'second', t: 'Survive one deadly hit in every fight', max: 1, do: E => E.x('second', .15) },
  { n: 'Field surgeon', icon: 'heal', t: 'Heal 45% of your health now', heal: 1, do: E => E.hp = Math.min(1, E.hp + .45) }, { n: 'New trick', icon: 'star', t: 'Learn one more of your abilities, and all of them get stronger', learn: 1, do: E => { const l = TEACH[E.key].filter(i => i < 10 && !E.lv.k.includes(i)); E.lv.k.push(l[Math.random() * l.length | 0]); E.lv.s += 9; } }];
const Trials = {
  /* Today: 0 not played, 1 in progress, 2 won, 3 lost. */
  get today() { const D = Wallet.me.daily; return D.day === dayNow() ? D.st : 0; },
  get streak() { const D = Wallet.me.daily; return D.last >= dayNow() - 1 ? D.streak : 0; },
  begin(day) { const D = Wallet.me.daily; D.day = day; D.st = 1; Wallet.save(); },
  /* Gives the gems won. */
  settle(day, won) { const D = Wallet.me.daily; if (D.day !== day || D.st !== 1) return 0; const s = this.streak; if (!won) { D.st = 3; D.streak = 0; Wallet.save(); return 0; } D.st = 2; D.streak = s + 1; D.last = day; D.wins++; D.top = Math.max(D.top, D.streak); const g = 2 + Math.min(7, D.streak); Wallet.earn(100, g); return g; },
  /* Boss kings by number, 0 to 49. */
  boss(i) { const st = STAGES[Math.floor(i / 10) * 100 + i % 10 * 10 + 9]; return { i, st, kit: bossOf(st), medals: +Wallet.me.trial[i] || 0 }; },
  open(i) { return !i || !!(+Wallet.me.trial[i - 1] & 1) || skyOf(Wallet.me)[Math.floor(i / 10) * 100 + i % 10 * 10 + 9] > 0; },
  beat(i, time, hp) { const M = Wallet.me, was = +M.trial[i] || 0, got = 1 | (time < 40 ? 2 : 0) | (hp >= .5 ? 4 : 0), now = was | got, fresh = [1, 2, 4].filter(b => now & b && !(was & b)).length; M.trial = M.trial.slice(0, i) + now + M.trial.slice(i + 1); if (fresh) Wallet.earn(0, fresh); return { got, fresh }; },
  /* An endless run is over: n fights won. */
  ran(t, n) { const E = Wallet.me.endless, was = E.best, gems = Math.max(0, Math.floor(n / 5) - Math.floor(was / 5)) * 2, gold = n * 8 + n * n; E.best = Math.max(was, n); E.by[t] = Math.max(E.by[t] || 0, n); Wallet.earn(gold, gems); return { gems, gold, record: n > was }; }
};

function makeTrials(X) {
  const { $, art, dialog, show, esc } = X; let tab = 'daily', piece = 1, season = 0, run = null;
  const pieces = (sel, note) => `<div class="pickp" role="group" aria-label="Piece">${[1, 2, 3, 4, 5, 6].map(t => `<button type="button" data-p="${t}" aria-pressed="${t === sel}" aria-label="${LOADOUT[t].name}">${GLYPH[t]}<small>${note(t)}</small></button>`).join('')}</div>`;
  const left = () => { const s = Math.ceil(((dayNow() + 1) * 864e5 - Date.now()) / 6e4); return s > 90 ? `${Math.round(s / 60)} hours` : `${s} minutes`; };
  function draw() {
    const M = Wallet.me; [...$('#trialtabs').children].forEach(b => b.setAttribute('aria-selected', b.dataset.k === tab)); const box = $('#trialbox');
    if (tab === 'daily') {
      if (Trials.today === 1 && !X.kept()) Trials.settle(dayNow(), false); /* left for another game */
      const st = dailyOf(dayNow()), s = Trials.today, kept = X.kept(), n = Trials.streak; box.innerHTML = `<div class="dayhead"><i class="nd md">${art(s === 2 ? 'trophy' : 'clock')}</i><div><h3>${st.n}</h3><p>${st.rule.t}</p></div></div><ul class="facts"><li>You get <b>${armyText(st.army === st.rule.foe ? st.rule.me || st.army : st.army)}</b> and a king, all level ${st.lv + 4}</li><li>They have <b>${armyText(st.army)}</b> and a king, level ${st.lv}</li>${st.kit ? `<li>Their king <b>${st.kit.moves.map(m => BOSSMOVES[m].n.toLowerCase()).join(' and ')}</b></li>` : ''}</ul>
        <div class="streak"><b>${n}</b><span>${n === 1 ? 'day' : 'days'} in a row</span><em><i class="gem"></i>${2 + Math.min(7, n + (s === 2 ? 0 : 1))} for a win</em></div>`
        + (s === 2 ? `<p class="done">You won today. The next one starts in ${left()}.</p>` : s === 3 ? `<p class="done">That was today\u2019s try. The next one starts in ${left()}.</p>` : `<button type="button" class="main" data-do="daily">${kept ? 'Continue today\u2019s challenge' : 'Play today\u2019s challenge'}</button><p class="fine">${kept ? 'You have a game waiting.' : 'You get one try, and starting another game before you finish uses it up. The armies are lent to you, so your own upgrades stay at home.'}</p>`);
    } else if (tab === 'endless') {
      const E = M.endless; box.innerHTML = `<p>Fight after fight with one piece, starting from level 1. Your health carries over, and you pick a gift after every win. A boss king waits at every tenth.</p>${pieces(piece, t => E.by[t] ? `Best ${E.by[t]}` : '')}${M.arms[piece] ? `<label class="check"><input type="checkbox" id="runalt" ${run?.alt ? 'checked' : ''}> Take the ${ARMS[piece].gun.name.toLowerCase()} instead of the ${LOADOUT[piece].gun.name.toLowerCase()}</label>` : ''}<div class="streak"><b>${E.best}</b><span>your best run</span><em><i class="gem"></i>2 for every 5 past your best</em></div><button type="button" class="main" data-do="endless">Start a run as the ${LOADOUT[piece].name.toLowerCase()}</button>`;
    } else {
      const all = [...M.trial].reduce((a, c) => a + [1, 2, 4].filter(b => +c & b).length, 0); box.innerHTML = `<p>Every boss king, one on one, with a piece from your own army at its own level. Each has three medals: win, win in under 40 seconds, and win with half your health left. Each medal pays <i class="gem"></i>1.</p>${pieces(piece, t => `Level ${levelOf(M.troops[t])}`)}<div class="seas" role="group" aria-label="Season">${WORLDS.map((w, i) => `<button type="button" data-w="${i}" aria-pressed="${i === season}">${w.n}</button>`).join('')}</div><ul id="bosslist">${Array.from({ length: 10 }, (_, d) => { const b = Trials.boss(season * 10 + d), open = Trials.open(b.i); return `<li class="${b.medals & 1 ? 'got' : ''}"><i class="nd md ${open ? '' : 'shut'}">${art(open ? BOSSMOVES[b.kit.moves[0]].icon : 'shield')}</i><div><b>${esc(b.st.n)}</b><p>${open ? `Level ${b.st.troops[6]}. ${b.kit.moves.map(m => BOSSMOVES[m].n).join(', ')}` : 'Beat the one before, or clear his level in the campaign'}</p></div>${open ? `<span class="medals">${[1, 2, 4].map(m => `<u class="${b.medals & m ? 'on' : ''}"></u>`).join('')}</span><button type="button" data-boss="${b.i}" class="${b.medals & 1 ? '' : 'gold'}">Fight</button>` : ''}</li>`; }).join('')}</ul><p class="fine">${all} of 150 medals</p>`;
    }
  }
  $('#trialtabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; tab = b.dataset.k; Sound.play('pick'); draw(); $('#trials .body').scrollTop = 0; };
  $('#trialbox').onclick = e => {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset; if (d.p) { piece = +d.p; run = { ...run, alt: false }; Sound.play('pick'); return draw(); } if (d.w) { season = +d.w; Sound.play('pick'); return draw(); } Sound.wake();
    if (d.do === 'daily') X.daily(); else if (d.do === 'endless') endless(piece, !!$('#runalt')?.checked); else if (d.boss) bossFight(+d.boss);
  };
  $('#trialback').onclick = () => show('menu');
  /* One boss king, with a piece of your own. */
  async function bossFight(i) {
    const B = Trials.boss(i), t = piece, r = await X.duel({ types: [t, 6], lv: [Ascend.force(t), foeLv(B.st, 6)], court: [t === 6 ? Wallet.size : 0, 3], boss: { ...B.kit, i: 1 }, map: B.st.map, hall: B.st.world, mod: '', skill: B.st.skill, names: ['You', B.st.n], look: WORLDS[B.st.w].look, auto: !!Wallet.me.auto[t] }, () => X.leave()); if (!r) return;
    let say; if (r.w === 0) { const q = Trials.beat(i, r.time, r.hp); say = [`${B.st.n} is beaten`, `<ul class="goals">${[['Win', 1], ['Win in under 40 seconds', 2], ['Keep half your health', 4]].map(([n, b]) => `<li class="${q.got & b ? 'got' : ''}"><i class="star"></i>${n}</li>`).join('')}</ul><p>${r.time.toFixed(1)} seconds, ${Math.round(r.hp * 100)}% health left.</p>${q.fresh ? `<p class="earned"><i class="gem"></i>You earned ${q.fresh} ${q.fresh > 1 ? 'gems' : 'gem'}</p>` : ''}`]; } else say = [`${B.st.n} wins`, `<p>He had ${Math.max(1, Math.round(r.foe * 100))}% of his health left.</p>`];
    X.leave(); Awards.check(); dialog(say[0], [say[1]], [[r.w === 0 && i < 49 ? 'Back to the bosses' : 'Try again', r.w === 0 && i < 49 ? null : () => bossFight(i)], [r.w === 0 && i < 49 ? 'Fight again' : 'Back to the bosses', r.w === 0 && i < 49 ? () => bossFight(i) : null]]);
  }
  /* An endless run. */
  async function endless(t, alt) {
    const E = { t, alt, key: t + (alt ? ALT : 0), n: 0, hp: 1, took: {}, lv: grown(t + (alt ? ALT : 0)), x(k, v) { this.lv.x[k] = (this.lv.x[k] || 0) + v; } }; run = { alt }; let over = false; const stop = how => { if (over) return; over = true; const q = Trials.ran(t, E.n); X.leave(); Awards.check(); dialog(how, [`<p>You won <b>${E.n}</b> ${E.n === 1 ? 'fight' : 'fights'} with one ${LOADOUT[t].name.toLowerCase()}.${q.record ? ' That is a new record!' : ` Your best is ${Wallet.me.endless.best}.`}</p>`, q.gold ? `<p class="earned"><i class="coin"></i>You earned ${q.gold} gold${q.gems ? ` and <i class="gem"></i>${q.gems} gems` : ''}</p>` : ''], [['Run again', () => endless(t, alt)], ['Back', null]]); };
    for (;;) {
      const n = E.n + 1, W = waveOf(n, t), w = Math.floor(E.n / 10) % 5, r = await X.duel({ types: [t, W.t], lv: [E.lv, W.alt ? { foe: W.lv, alt: 1 } : W.lv], hp: [E.hp, 1], boss: W.kit && { ...W.kit, i: 1 }, map: Math.random() * PLAYMAPS | 0, hall: WORLDS[w].hall, mod: '', skill: W.skill, names: [`Fight ${n}`, W.kit ? 'Boss king' : WORLDS[w].guard], look: WORLDS[w].look, auto: true, quick: true }, () => stop('You walked away')); if (over || !r) return;
      if (r.w !== 0) return stop('The run is over'); E.n = n; E.hp = Math.min(1, r.hp + (W.kit ? .35 : .08)); await gift(E, stop); if (over) return;
    }
  }
  function gift(E, stop) {
    return new Promise(done => {
      const pool = BOONS.filter(b => !(b.max && (E.took[b.n] || 0) >= b.max) && !(b.heal && E.hp > .8) && !(b.learn && TEACH[E.key].every(i => i > 9 || E.lv.k.includes(i)))), pick = []; if (E.hp < .4) pick.push(BOONS.find(b => b.heal)); while (pick.length < 3) { const b = pool[Math.random() * pool.length | 0]; if (!pick.includes(b)) pick.push(b); }
      const next = waveOf(E.n + 1, E.t); dialog(`Fight ${E.n} won`, [`<p>${Math.round(E.hp * 100)}% health. Next: ${next.kit ? '<b>a boss king</b>' : `a level ${next.lv} ${LOADOUT[next.t].name.toLowerCase()}`}. Pick a gift.</p><div class="gifts">${pick.map((b, i) => `<button type="button" data-gift="${i}"><i class="nd md">${art(b.icon)}</i><b>${b.n}</b><small>${b.t}</small></button>`).join('')}</div>`], [['End the run', () => stop('You walked away')]], 'gift');
      document.activeElement?.blur?.(); const at = performance.now(); /* no gift by a stray click or key from the fight */
      $('#dbody .gifts').onclick = e => { const b = e.target.closest('button'); if (!b || performance.now() - at < 350) return; const g = pick[+b.dataset.gift]; g.do(E); E.took[g.n] = (E.took[g.n] || 0) + 1; $('#dialog').hidden = true; Sound.play('win'); done(); };
    });
  }
  return { draw, set tab(k) { tab = k; }, endless, bossFight };
}
