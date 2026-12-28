/* What happens around a Spring level: the count after a win, the kind word after a loss, the next stop, the scout's report and the feats.
   Everything a level pays is paid by Spring.settle in one go before any of this is shown, so the show can be skipped, left or lost to a reload and nothing is paid twice or missed.
   Feats are paid the moment they happen, and written into Spring's own save together with the gold. Loaded after spring.js and before springui.js. */
/* k: picture from art.js, name, what was done. The first group is checked after every fight, the last three when the level is won. */
const FEATS = {
  brave: ['dig', 'Brave little pawn', 'A pawn beat a knight or a bishop.'], giant: ['under', 'Giant slayer', 'A pawn beat a rook or a queen.'], regal: ['finish', 'Pawn takes crown', 'A pawn beat their king.'], hat: ['ramp', 'Hat-trick', 'One piece won three fights.'], row: ['rage', 'On a roll', 'You won four fights in a row.'],
  clean: ['evade', 'Untouched', 'You won a fight without being hit.'], hair: ['last', 'By a hair', 'You won with under a tenth of your health.'], quick: ['rate', 'Quick draw', 'You won a fight in under 6 seconds.'], bell: ['clock', 'At the bell', 'You won in the last 10 seconds.'], royal: ['crown', 'Royal duel', 'Your king won a fight.'],
  sharp: ['head', 'Sharp eye', 'Five headshots in one fight.'], boom: ['nade', 'Stand back', 'A barrel blast hit the piece you beat.'], lamp: ['star', 'Lights down', 'A chandelier hit the piece you beat.'], high: ['guard', 'Higher ground', 'You won a fight from high ground.'], firm: ['shield', 'Stood firm', 'An attacked piece beat a stronger kind.'],
  odds: ['flank', 'Long odds', 'You beat a piece 4 or more levels above yours.'], champ: ['trophy', 'Champion down', 'You beat their champion.'], feud: ['target', 'Score settled', 'You beat your rival.'], cross: ['cap', 'All the way', 'A pawn got across the board.'],
  whole: ['friends', 'Nobody left behind', 'You won without losing a piece.'], lone: ['kneel', 'Last one standing', 'You won with only your king left.'], few: ['twice', 'Outnumbered', 'You won with fewer pieces than they had.'] };
/* A level's feats share a purse of a tenth of what the level pays: 4 parts, 4 parts, then what is left, and 1 gold for each one after that. */
const FEATCUT = .04, FEATPURSE = .1;

/* The save: which feats were paid in which level. Spring.clean keeps only what it knows, so both are widened here. */
{ const fresh = Spring.fresh, clean = Spring.clean, settle = Spring.settle;
  Spring.fresh = function () { return { ...fresh.call(this), feats: {} }; };
  Spring.clean = function (o) { const S = clean.call(this, o); S.feats = {}; for (const id in o?.feats || {}) { const q = o.feats[id]; if (LV(id) && Array.isArray(q?.g)) S.feats[id] = { g: [...new Set(q.g.filter(k => Object.hasOwn(FEATS, k)))], n: Math.max(0, Math.min(999, Math.floor(+q.n || 0))) }; } return S; };
  /* Pay for a feat, once in each level. Gives the gold, or 0 when it was paid before. */
  Spring.feat = function (st, k) { const F = this.S.feats, q = F[st.sp] || (F[st.sp] = { g: [], n: 0 }); if (q.g.includes(k)) return 0; const n = Math.max(1, Math.min(Math.round(st.reward * FEATCUT), Math.round(st.reward * FEATPURSE) - q.n)); q.g.push(k); q.n += n; Wallet.me.coins += n; Wallet.save(); return n; };
  /* The end of a level: the feats that need the whole game, then the pay itself, taken apart for the show. */
  Spring.settle = function (G, st, won, got, n) {
    const x = G.X, was = this.done(st.sp), now = got.filter(Boolean).length, count = s => G.S.b.filter((p, q) => !(q & 0x88) && p && p !== WALL && p >> 3 === s).length, M = Wallet.me, add = (k, ok) => ok && !x.feats?.some(f => f[0] === k) && (x.feats = x.feats || []).push([k, this.feat(st, k)]);
    if (won) { add('whole', !G.dead[0].length && x.wins); add('lone', count(0) === 1); add('few', count(0) < count(1)); }
    const c0 = M.coins, r = settle.call(this, G, st, won, got, n), fights = st.perWin * x.wins, stars = won && now > was ? now - was : 0, base = n - fights - stars * st.perStar, pocket = st.cards.includes('pocket') && x.wins ? 25 : 0;
    this.tale = { id: st.sp, won, was, now, got, base, fights, wins: x.wins, stars, perStar: st.perStar, pocket, more: r.gold - n - pocket, extra: M.coins - c0 - r.gold, feats: (x.feats || []).map(f => [...f]), size: x.base, fell: new Set(x.fell).size, moves: Math.ceil(G.ply / 2), say: r.say }; return r;
  }; }

/* X: what main.js lends to springui.js. U: what springui.js lends to this. */
function makeTally(X, U) {
  const { $, G, wait, tween, art } = X, S = () => Spring.S, medal = (k, c = '') => `<i class="nd md ${c}">${art(k)}</i>`, coin = '<i class="coin"></i>', still = () => CALM || matchMedia('(prefers-reduced-motion: reduce)').matches, nm = t => LOADOUT[t].name.toLowerCase(), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;

  /* ---------- the scout ---------- */
  /* One line on how to beat a boss king, made from the moves he really has in this level. */
  function trick(st) {
    const k = st.kit; if (!k) return ''; const l = { hare: `Stand near a wall and step aside when he charges. He runs into it and is stunned for ${k.stun || 1.9} seconds.`, rain: `Never stand still when he calls the storm. ${k.pillars} pillars strike where you are, one after another.`, spring: `Shoot his pawns first and keep moving in the storm. He gets up once with ${Math.round(k.up * 100)}% of his health, so save an ability for that.` }; return l[st.boardBoss] || k.moves.map(m => BOSSMOVES[m].t).join(' ');
  }
  function scout(st) {
    const a = st.kind === 'mirror' ? countOf(Spring.lineup(st).field) : st.army, champ = !st.boss && st.star, feats = S().feats[st.sp]?.g.length || 0, rv = st.rival ? Spring.who(st.rival).t : 0, L = LV(st.sp), notes = [['far', L.t]];
    if (st.kind === 'mirror') notes.push(['twice', 'They copy the army you send, piece for piece.']); if (champ) notes.push(['trophy', `Their ${nm(champ)}${a[champ] > 1 ? 's are champions' : ' is a champion'}: level ${st.troops[champ]}, while the rest are level ${st.lv}.`]);
    const how = trick(st); return `<div class="scout"><ul class="foes" aria-label="Their army">${[6, 5, 4, 3, 2, 1].filter(t => a[t]).map(t => `<li class="${t === champ || (t === 6 && st.boss) ? 'champ' : ''} ${t === rv ? 'rv' : ''}" title="${many(a[t], nm(t))}, level ${st.troops[t]}${t === rv ? ', one is your rival' : ''}"><i class="gl">${GLYPH[t]}</i><b>${a[t]}</b><small>level ${st.troops[t]}</small></li>`).join('')}</ul>${notes.map(([i, t]) => `<p>${art(i)}<span>${t}</span></p>`).join('')}${how ? `<p class="how">${art('book')}<span><b>How to beat him.</b> ${how}</span></p>` : ''}${feats ? `<p>${art('trophy')}<span>${feats} of ${Object.keys(FEATS).length} feats done here.</span></p>` : ''}</div>`;
  }

  /* ---------- feats ---------- */
  const VAL = [0, 1, 3, 3, 5, 9, 4], queue = []; let running = false;
  function feat(k) { const x = G.X; if (!FEATS[k] || x.feats?.some(f => f[0] === k)) return; const n = Spring.feat(X.stage, k); (x.feats = x.feats || []).push([k, n]); queue.push([k, n, G.run, 0]); if (!running) ribbons(); }
  /* A piece has moved or a fight was settled. o: the same as for Spring.track, which has already run. */
  function moved(o) {
    const x = G.X, st = X.stage; if (o.side === 0 && o.won && Chess.promo(o.m)) feat('cross'); if (x.used.retreat && !x.ran) { x.ran = 1; x.row = 0; } if (!o.fought) return; if (o.won !== (o.side === 0)) { x.row = 0; return; }
    const T = X.arena.score, me = T.me, foe = T.foe, at = o.won ? o.b : o.cs, seen = x.slain && !x.told; x.row = (x.row || 0) + 1; if (seen) x.told = 1; if (!T.won || !me || !foe) return;
    const lv = seen ? Spring.who(st.rival).lv : st.troops[foe], l = { feud: seen, regal: me === 1 && foe === 6, giant: me === 1 && (foe === 4 || foe === 5), brave: me === 1 && (foe === 2 || foe === 3), champ: !st.boss && st.star === foe, royal: me === 6, hat: x.pw[at] === 3, row: x.row === 4, bell: T.time >= DUEL_TIME - 10, hair: T.hp < .1, odds: lv - levelOf(Wallet.me.troops[me]) > 3, firm: o.side === 1 && me !== 6 && foe !== 6 && VAL[foe] > VAL[me], lamp: T.lamp, boom: T.bang, sharp: T.head > 4, clean: !T.hurt, quick: T.time < 6, high: T.high };
    for (const k in l) if (l[k]) feat(k);
  }
  /* Where a ribbon may hang: a rectangle that has neither the board under it nor another part of the screen. The board is looked for along rays from the camera, on the floor and at head height. */
  const ray = new THREE.Raycaster(), at2 = new THREE.Vector2(), hit = new THREE.Vector3(), floors = [0, 1.2].map(y => new THREE.Plane(new THREE.Vector3(0, 1, 0), -y));
  const onBoard = (x, y, w, h) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { ray.setFromCamera(at2.set((x + w * i / 5) / innerWidth * 2 - 1, 1 - (y + h * j / 3) / innerHeight * 2), X.camera); for (const p of floors) if (ray.ray.intersectPlane(p, hit) && Math.abs(hit.x) < 4.4 && Math.abs(hit.z) < 4.4) return true; } return false; };
  const boxOf = q => { const e = $(q); if (!e || e.hidden) return null; const r = e.getBoundingClientRect(); return r.width ? r : null; }, taken = (x, y, w, h) => ['#plate0', '#plate1', '#mission', '#status', '#news', '#card', '#log', '#tools'].some(q => { const r = boxOf(q); return r && x < r.right + 4 && x + w > r.left - 4 && y < r.bottom + 4 && y + h > r.top - 4; });
  function slot(w, h) {
    const a = boxOf('#plate1'), b = boxOf('#plate0'), c = boxOf('#mission'), t = boxOf('#tools'), g = boxOf('#log'), W = innerWidth, l = []; if (!a || !b) return null; const top = Math.max(a.bottom, c && c.left < a.right + w ? c.bottom : 0) + 9;
    l.push([b.left, b.top - h - 10], [a.left, a.bottom + 10], [(W - w) / 2, top], [W - w - a.left, (t ? t.top : innerHeight) - h - 10], [W - w - a.left, (g ? g.bottom : 70) + 10], [(W - w) / 2, b.top - h - 60]); return l.find(([x, y]) => y > 0 && y + h < innerHeight && !onBoard(x, y, w, h) && !taken(x, y, w, h)) || null;
  }
  /* Show what is waiting, one ribbon at a time, only while the board is on screen. One cut short by a fight comes back once afterwards. Nowhere to hang it (the player has zoomed right in): it takes the place of the enemy's name plate for a moment. */
  async function ribbons() {
    running = true; const hud = $('#hud');
    while (queue.length) {
      const [k, n, run] = queue[0]; if (run !== G.run || X.view !== 'play') { queue.length = 0; break; } const e = document.createElement('div'); e.className = 'feat'; e.setAttribute('role', 'status'); e.innerHTML = `${medal(FEATS[k][0])}<div><b>${FEATS[k][1]}</b><small>${FEATS[k][2]}</small></div>${n ? `<em>${coin}${n}</em>` : ''}`; e.style.visibility = 'hidden'; hud.append(e);
      const w = e.offsetWidth, h = e.offsetHeight; let p = null, tries = 0; while (run === G.run && !G.over) { if (!X.arena.on) { p = slot(w, h); if (p || ++tries > 14) break; } await nap(.15); }
      if (run !== G.run || G.over) { e.remove(); queue.length = 0; break; } let cover = null; if (!p) { cover = $('#plate1'); const r = cover.getBoundingClientRect(); p = [r.left, r.top]; e.style.width = r.width + 'px'; e.style.height = r.height + 'px'; e.classList.add('slim'); cover.style.visibility = 'hidden'; }
      e.style.left = p[0] + 'px'; e.style.top = p[1] + 'px'; e.style.visibility = ''; e.classList.add('in'); chime(n); let t = 0; while (t < (queue.length > 1 ? 2 : 3) && run === G.run && !X.arena.on && !G.over && (cover || !onBoard(p[0], p[1], w, h))) { await nap(.1); t += .1; }
      if (cover) cover.style.visibility = ''; if (t > 1.1 || ++queue[0][3] > 1 || run !== G.run || G.over) { queue.shift(); e.classList.add('out'); await nap(.25); } e.remove();
    }
    running = false;
  }
  /* Real time and not the game's: a level that starts over throws the game's waits away, and a ribbon would hang there for good. */
  const nap = s => new Promise(r => setTimeout(r, s * 1000));

  /* ---------- sounds ---------- */
  const tick = i => Sound.tone(560 + i * 70, .12, .09, 'triangle', 700 + i * 80), chime = n => { [784, 1047].forEach((f, i) => Sound.tone(f, .3, .09, 'triangle', f, i * .09)); if (n) Sound.tone(1319, .28, .06, 'square', 1319, .2); };
  const stamp = (i, ok) => { if (!ok) return Sound.tone(170, .12, .08, 'sine', 120); Sound.noise(.09, 900, .5, 'lowpass', 200); Sound.tone(150, .16, .35, 'sine', 60); Sound.tone([659, 784, 1047][i], .5, .12, 'triangle', [659, 784, 1047][i], .04); };
  const reveal = big => { if (big) { Sound.play('quake'); [262, 330, 392, 523].forEach((f, i) => Sound.tone(f, 1.1, .08, 'sawtooth', f, .05 + i * .07)); } Sound.play('win'); Sound.play('coin'); }, roll = d => { for (let i = 0; i < d * 14; i++) Sound.noise(.06, 500, .1 + i / (d * 14) * .25, 'lowpass', 180, i / 14); };

  /* ---------- the show ---------- */
  /* Puts the finished screen up, hides the steps and brings them back one by one. btns: { t: text, h: what to draw instead, c: class, f: what it does }. A tap or a key ends it at once. */
  let end = null;
  function show(title, body, btns, after, foot = '') {
    end?.(); $('#news').hidden = true; X.dialog(title, [`<div class="tally">${body}</div>`], btns.map(b => [b.t, () => { end?.(); b.f(); }]), 'tnext'); const root = $('#dbody .tally'), row = $('#dbtns'), sum = root.querySelector('.tsum b'), steps = [...root.querySelectorAll('.step')], total = steps.reduce((a, q) => a + (+q.dataset.n || 0), 0); [...row.children].forEach((e, i) => { if (btns[i].h) e.innerHTML = btns[i].h; if (btns[i].c) e.classList.add(btns[i].c); }); if (foot) row.insertAdjacentHTML('afterbegin', foot);
    const now = () => { if (sum) sum.textContent = total; after?.(root); }; if (still() || !steps.length) return now();
    let over = false; const skip = e => { if (e.type === 'keydown' && (e.ctrlKey || e.metaKey || e.altKey || /^(F\d+|Tab|Shift|Control|Alt|Meta)$/.test(e.key))) return; e.stopImmediatePropagation(); if (e.type === 'keydown') e.preventDefault(); end?.(); }, L = ['pointerdown', 'keydown'];
    end = () => { if (over) return; over = true; end = null; L.forEach(k => removeEventListener(k, skip, true)); if (!root.isConnected) { row.inert = false; return; } root.classList.remove('play'); now(); setTimeout(() => { row.inert = false; if (root.isConnected && !$('#dialog').hidden) row.querySelector('button')?.focus({ preventScroll: true }); }, 180); };
    root.classList.add('play'); row.inert = true; document.activeElement?.blur?.(); L.forEach(k => addEventListener(k, skip, { capture: true, passive: false })); if (sum) sum.textContent = 0;
    (async () => { let have = 0, i = 0, st = 0; const gone = () => over || !root.isConnected, count = n => { const from = have; have += n; if (!n || !sum) return; sum.parentNode.classList.remove('hop'); void sum.offsetWidth; sum.parentNode.classList.add('hop'); return tween(.32, p => { if (!gone()) sum.textContent = Math.round(from + n * p); }); };
      await wait(.35); for (const q of steps) { if (gone()) break; const n = +q.dataset.n || 0, big = +q.dataset.big || 0; q.scrollIntoView({ block: 'nearest' }); if (q.dataset.k === 'prize') { if (big) { root.classList.add('hush'); roll(big * .55); await wait(big * .55); if (gone()) break; root.classList.remove('hush'); } q.classList.add('in'); reveal(big); await count(n); await wait(.7 + big * .5); } else if (q.dataset.k === 'star') { q.classList.add('in'); stamp(st++, q.classList.contains('got')); await count(n); await wait(.26); } else { q.classList.add('in'); tick(i++); await count(n); await wait(.16); } } end?.(); })();
  }

  /* ---------- after a win ---------- */
  const line = (icon, name, sub, n, right) => `<li class="step" data-n="${n || 0}">${medal(icon)}<span>${name}${sub ? `<small>${sub}</small>` : ''}</span><em>${right || `+${n}`}</em></li>`;
  /* How far it is to the next castle, as words and as a row of dots. */
  function road(id) {
    const L = LV(id), A = L.a, l = SPRING.filter(q => q.a === A), left = l.filter(q => !q.boss && !Spring.done(q.id)).length, far = ['safe', 'cursed', 'hidden'].includes(A), boss = far || A === 'castle' ? LV(30) : l.find(q => q.boss), stops = far ? [...l, LV(30)] : l;
    const t = A === 'village' ? `${many(left, 'win')} to the fork in the road` : A === 'cross' ? 'Behind it the road splits again' : far && Spring.done(30) ? `${many(left, 'level')} left on the ${AREAS[A].n}` : left ? `${many(left, 'win')} to ${boss.n.replace('The', 'the')}` : `${boss.n} is waiting`; return { t, dots: `<span class="dots" aria-hidden="true">${stops.map(q => q.boss ? `<i class="end">${art('crown')}</i>` : `<i class="${Spring.done(q.id) ? 'got' : q.id === id ? 'here' : ''}"></i>`).join('')}</span>` };
  }
  /* The hurt pieces, when the infirmary or a prize can heal some of them: the choice is made right here. */
  function ward(root) {
    const box = root.querySelector('.ward'), s = S(), M = Wallet.me; if (!box) return; const i = s.todo.findIndex(q => q.k === 'heal'), q = s.todo[i], rest = () => s.hurt.length ? `${Spring.names(s.hurt).replace(/^./, c => c.toUpperCase())} ${s.hurt.length > 1 ? 'sit' : 'sits'} out the next level.` : 'Everyone is fit for the next level.'; if (!q || !s.hurt.length) { box.innerHTML = box.dataset.used ? `<p>${rest()}</p>` : ''; return; }
    box.innerHTML = `<p><b>Who gets healed?</b> ${q.n > 1 ? `Pick ${q.n}, one at a time.` : 'Pick one.'} The others sit out the next level.</p><div class="chips">${s.hurt.map(p => `<button type="button" data-p="${p}"><i class="gl">${GLYPH[M.field[p]]}</i>${LOADOUT[M.field[p]].name}<small>${'abcdefgh'[p & 7]}${(p >> 3) + 1}</small></button>`).join('')}</div>`;
    box.onclick = e => { const b = e.target.closest('button'), p = +b?.dataset.p; if (!b || S() !== s || !s.hurt.includes(p) || !s.todo.includes(q)) return; s.hurt = s.hurt.filter(x => x !== p); if (--q.n < 1 || !s.hurt.length) s.todo.splice(s.todo.indexOf(q), 1); Spring.settleRest(); Wallet.save(); box.dataset.used = 1; Sound.play('heal'); ward(root); };
  }
  /* On to the map, through any choices still open there, and then along the road. */
  async function go(id, to) { await U.open(id); if (to && X.view === 'spring' && !S().todo.length && Spring.can(to)) U.walk(to); }
  const why = () => `<p class="why">${X.esc(G.over.why)} after ${many(Math.ceil(G.ply / 2), 'move')} and ${many(G.log.filter(l => l.r).length, 'fight')}.</p>`;
  function over() {
    const st = X.stage, id = st.sp, L = LV(id), T = Spring.tale?.id === id && G.ply > 1 ? Spring.tale : null; if (G.over.winner !== 0) return lost(st, id, T); if (!T) return X.dialog(G.end[0], [G.end[1]], [['To the map', () => U.open(id)]]);
    const first = !T.was, big = L.boss ? id === 30 ? 3 : 2 : L.hard ? 1 : 0, names = T.feats.map(f => FEATS[f[0]][1]).join(', '), paid = T.feats.reduce((a, f) => a + f[1], 0), fast = st.extra.findIndex(e => e[0] === 'fast'), tips = ['Win the level', ...st.extra.map(starText)], had = T.now - T.stars;
    let nth = 0; const rows = [line('flag', first ? 'Level cleared' : 'Cleared again', '', T.base), T.wins ? line('target', 'Fights won', `${T.wins} \u00d7 ${st.perWin} gold`, T.fights) : '', T.size ? line('heart', 'Unhurt pieces', '', 0, `${T.size - T.fell} of ${T.size}`) : '', fast >= 0 && T.got[fast + 1] ? line('clock', 'Quick win', '', 0, many(T.moves, 'move')) : '', T.pocket ? line('bag', 'Pocket Change', '', T.pocket) : '', T.more ? line('steal', st.cards.includes('blood') ? 'Blood Money' : 'Card bonus', '', T.more) : '', T.feats.length ? line('trophy', 'Feats', names, paid, paid ? '' : 'Done before') : '', T.extra && !first ? line('bag', 'Extra purse', '', T.extra) : ''].join('');
    const stars = T.got.map((g, i) => { const pays = g && nth++ >= had; return `<li class="step ${g ? 'got' : ''}" data-k="star" data-n="${pays ? T.perStar : 0}"><i class="bigstar"></i><small>${tips[i]}</small>${pays ? `<em>+${T.perStar}</em>` : ''}</li>`; }).join('');
    const prize = first ? `<div class="step tprize b${big}" data-k="prize" data-big="${big}" data-n="${T.extra}"><i class="ray"></i><span class="bits">${Array.from({ length: [10, 18, 28, 40][big] }, (_, i, n = [10, 18, 28, 40][big]) => { const a = i / n * 6.283 + (i % 3) * .2, r = 70 + (i * 37 % 60) + big * 26; return `<i style="--x:${Math.round(Math.cos(a) * r)}px;--y:${Math.round(Math.sin(a) * r * .7)}px;--c:${['#ffd24a', '#ff8fb0', '#8fe3a0', '#7fc4ff'][i % 4]};--d:${(i % 5) * .03}s"></i>`; }).join('')}</span>${medal(Spring.prizeIcon(L))}<div><small>${['Prize', 'Hard level prize', 'Boss prize', 'The crown prize'][big]}</small><b>${Spring.prizeText(L)}</b></div></div>` : '';
    const next = U.ahead(id).filter(i => Spring.can(i) && !Spring.done(i)).slice(0, 3), say = T.say.filter(t => !(first && L.prize[0] === 'gold' && /^A purse with/.test(t))), R = next.length ? road(next[0]) : null;
    show(`${L.n} cleared`, `${why()}<ul class="tl">${rows}</ul><p class="tsum">${coin}<b>0</b><span>gold earned</span></p><ul class="tstars">${stars}</ul>${prize}<div class="late">${say.length ? `<ul class="spsay">${say.map(q => `<li>${q}</li>`).join('')}</ul>` : ''}<div class="ward"></div></div>`,
      [...next.map((i, n) => ({ t: LV(i).n, c: n ? 'green' : '', f: () => go(id, i), h: `${medal(Spring.prizeIcon(LV(i)))}<span><small>${next.length > 1 ? AREAS[LV(i).a].n : LV(i).boss ? 'Next, a boss' : LV(i).hard ? 'Next, a hard level' : 'Next'}</small>${LV(i).n}<small>${Spring.prizeText(LV(i))}</small></span>` })), { t: 'To the map', c: next.length ? 'plain' : '', f: () => U.open(id) }], root => { ward(root); (root.querySelector('.ward button') || root.lastChild).scrollIntoView({ block: 'nearest' }); }, R ? `<p class="left">${next.length < 2 ? R.t + R.dots : id === 4 ? 'The road splits. You need both sides.' : 'The road splits. Pick a side.'}</p>` : '');
  }

  /* ---------- after a loss ---------- */
  /* What to try next time, from what really happened. The most useful first. */
  function advice(st) {
    const l = [], g = st.goal, last = G.log.length - 1, mine = !(last & 1), gap = st.lv - Spring.power, up = [1, 2, 3, 4, 5, 6].reduce((a, t) => a + (Spring.has(t) ? Wallet.ready(t) : 0), 0), f = G.over.why;
    if (f === 'Time ran out') l.push(`You have ${g.n} moves here. Skip the small fights and head for the king early.`); if (f === 'You lost too many pieces') l.push(`You can lose ${g.n} pieces at most here. Attack with your strongest piece and keep the small ones back.`);
    if (st.kit && G.log[last]?.r) l.push(trick(st)); if (gap > 2) l.push(`Their army is level ${st.lv} and yours is level ${Spring.power}. ${up ? 'Your gold can buy an upgrade right now, at the forge in your castle.' : 'Clear an old level again for gold, then buy upgrades at the forge.'}`);
    if (f === 'The king has fallen') l.push(mine ? 'Your king attacked and fell. Let other pieces do the attacking.' : 'Your king is stronger for every piece still standing with it. Keep a few close to home.'); if (G.over.winner < 0) l.push('When both kings are in the open, any piece can attack theirs. Strike first.');
    if (st.mod) l.push(`${MODS[st.mod].n}: ${MODS[st.mod].t}`); if (!['mate', 'race', 'few'].includes(g.k)) l.push(`You do not have to beat them all. ${goalText(st)[0]}, and any piece can attack their king.`); if (!l.length) l.push('The more a piece is worth, the better its gun. Attack with your strongest pieces first.'); return l.slice(0, 2);
  }
  function lost(st, id, T) {
    const paid = T ? T.base + T.fights + T.pocket + T.more + T.extra + T.feats.reduce((a, f) => a + f[1], 0) : 0, draw = G.over.winner < 0;
    show(draw ? 'A draw' : 'Not this time', `${why()}${paid ? `<ul class="tl"><li class="step" data-n="${paid}">${medal('bag')}<span>You still earned${T.wins ? `<small>${many(T.wins, 'fight')} won</small>` : ''}</span><em>+${paid}</em></li></ul>` : ''}<div class="tips"><b>Try this</b>${advice(st).map(t => `<p>${art('star')}<span>${t}</span></p>`).join('')}</div>${T?.say.length ? `<ul class="spsay">${T.say.map(q => `<li>${q}</li>`).join('')}</ul>` : ''}`,
      [{ t: 'Try again', f: () => { if (S().todo.length) return U.open(id); X.begin(null, { stage: Spring.stage(id) }); } }, { t: 'Castle', c: 'blue', f: () => U.open(id, 'keep') }, { t: 'To the map', c: 'plain', f: () => U.open(id) }]);
  }

  /* The old campaign has no hook of its own: when its result comes up, the stars stamp in and the gold counts up. The buttons work from the start. */
  new MutationObserver(() => {
    const box = $('#dbody'), pay = box.querySelector('.earned'), stars = [...box.querySelectorAll('.goals .got .star')]; if ($('#dialog').hidden || Spring.on || X.view !== 'play' || !pay || !G.over || pay.dataset.seen) return; pay.dataset.seen = 1; if (still()) return; const t = [...pay.childNodes].find(n => n.nodeType === 3 && /You earned \d+ gold/.test(n.data)), full = t?.data, n = +(/\d+/.exec(full) || [0])[0];
    stars.forEach((s, i) => { s.classList.add('stampin'); s.style.animationDelay = .25 + i * .3 + 's'; wait(.35 + i * .3).then(() => s.isConnected && stamp(i, true)); }); if (n) wait(stars.length * .3 + .1).then(() => t.isConnected && (Sound.play('coin'), tween(.6, p => { t.data = full.replace(/\d+/, Math.round(n * p)); })));
  }).observe($('#dialog'), { attributes: true, attributeFilter: ['hidden'] });
  return { scout, moved, over };
}
