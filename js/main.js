/* Game flow: menu, board play, computer opponent, duels, saving. */
{
  const LEVELS = [
    { n: 'Squire', skill: .25, t: 'Squire sees simple captures. In a gunfight it hesitates and often misses.' },
    { n: 'Soldier', skill: .45, t: 'Soldier looks three moves ahead and shoots at a steady pace.' },
    { n: 'Captain', skill: .65, t: 'Captain looks five moves ahead, aims well and dashes away from bullets.' },
    { n: 'Warlord', skill: .85, t: 'Warlord thinks for two seconds a move and leads its shots.' },
    { n: 'Master', skill: 1, t: 'Master thinks for over four seconds a move, rarely misses and dodges almost everything.' }];
  const store = { get(k) { try { return JSON.parse(localStorage.getItem('duelchess.' + k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem('duelchess.' + k, JSON.stringify(v)); } catch (e) {} } };
  const cfg = Object.assign({ opp: 'ai', level: 1, side: 0, season: 'cycle', duel: 'fight', sound: true, music: true }, store.get('cfg')); cfg.q = cfg.q || { opp: cfg.opp === 'net' ? 'ai' : cfg.opp, level: cfg.level, side: cfg.side }; // q: the quick game's own choices
  /* Computer rivals for ranked games: name, rating, look. */
  const RIVALS = [['Rusty Pike', 150, {}], ['Old Barnaby', 280, { set: 'oak' }], ['Thistle', 420, { gun: 'camo' }], ['Captain Crumb', 560, { gun: 'brass', hat: 'party' }], ['Sir Wobble', 700, { set: 'candy', bullet: 'duck', trail: 'bubbles' }], ['Lady Briar', 860, { set: 'jade', gun: 'crimson' }], ['Iron Maud', 1020, { set: 'marble', gun: 'damascus', hat: 'horns' }], ['The Falconer', 1180, { gun: 'tiger', bullet: 'arrow', trail: 'ember' }], ['Count Vesper', 1350, { gun: 'midnight', bullet: 'silver', trail: 'violet', hat: 'top' }], ['Grey Warden', 1520, { set: 'frost', gun: 'frost', bullet: 'shard', trail: 'ice' }], ['Duchess Rook', 1700, { set: 'gold', gun: 'dragon' }], ['The Alchemist', 1880, { set: 'jade', gun: 'neon', hat: 'wizard' }], ['Obsidian King', 2100, { set: 'star', gun: 'lava', ko: 'fireworks' }]]
    .map(([n, elo, look]) => ({ n, elo, look, level: elo < 350 ? 0 : elo < 700 ? 1 : elo < 1100 ? 2 : elo < 1600 ? 3 : 4, skill: Math.min(1, .2 + elo / 2100 * .8) }));
  const G = { S: null, log: [], dead: [[], []], seen: {}, hist: [], last: null, base: null, rec: [], paid: false, ply: 0, busy: false, over: null, run: 0, sel: -1, cur: -1, figs: new Map(), moves: [] };
  let view = 'menu', T = 0, stage = null, rk = null, net = null, table = null; // stage: the campaign level being played; rk: the rated opponent
  const lvl = () => stage ? stage.level : rk ? rk.level : cfg.level, skill = () => stage ? stage.skill : rk ? rk.skill : LEVELS[cfg.level].skill, watching = () => cfg.duel === 'watch' && !stage && !rk;
  const odds = () => stage ? table || (table = oddsTable(stage.force || Wallet.me.troops, stage.troops)) : ODDS, oddsOf = (side, a, d, S = G.S) => Chess.win(S, side, a, d, odds());

  /* ---------- scene ---------- */
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas: $('#scene'), antialias: true, powerPreference: 'high-performance' }); } catch (e) { $('#load').textContent = 'This game needs WebGL, which is turned off or unavailable in this browser.'; throw e; }
  renderer.outputEncoding = THREE.sRGBEncoding; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.shadowMap.autoUpdate = false; renderer.debug.checkShaderErrors = false; // without the check the browser prepares shaders side by side, not one after another
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, .1, 900), world = makeWorld(scene, renderer);
  /* Start near the sharpness this computer settled on last time, one step up in case it was only busy then. */
  const SHARP = Math.min(devicePixelRatio || 1, 2), SOFT = .7; let ratio = Math.max(SOFT, Math.min(SHARP, (store.get('sharp') || SHARP) * 1.15));
  const arena = new Arena(scene, camera, world);
  const pieces = new THREE.Group(), marks = new THREE.Group(); scene.add(pieces, marks);
  const pos = s => new THREE.Vector3((s & 7) - 3.5, 0, 3.5 - (s >> 4)), face0 = team => team ? 0 : Math.PI;
  const orbit = { yaw: 0, pitch: .7, dist: 13, gy: 0, gp: .7, zoom: 1, tgt: new THREE.Vector3(0, .1, 0), gt: new THREE.Vector3(0, .1, 0), push: 0 };

  const LEFT = ['menu', 'quick', 'map', 'spring', 'rank', 'online', 'camp', 'awards'];
  function resize() {
    const w = innerWidth, h = innerHeight; renderer.setPixelRatio(ratio); renderer.setSize(w, h, false); camera.aspect = w / h;
    if (arena.on) camera.clearViewOffset(); else if (LEFT.includes(view) && w > 900) camera.setViewOffset(w, h, -w * (view === 'camp' ? .215 : .17), 0, w, h); else if (view === 'arm' && w > 700) camera.setViewOffset(w, h, w * .5 - Math.max(150, (w - Math.min(700, w * .7) - Math.min(48, w * .03)) / 2), 0, w, h); else if (view === 'shop' && w > 700) camera.setViewOffset(w, h, w * .17, 0, w, h); else if (view !== 'play' && w <= 700) camera.setViewOffset(w, h, 0, h * .3, w, h); else camera.clearViewOffset();
    camera.fov = 42; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize);

  /* ---------- timing ---------- */
  const tweens = [];
  const tween = (d, f, ease = p => p * p * (3 - 2 * p)) => new Promise(r => { f(0); tweens.push({ d: Math.max(.001, d), t: 0, f, ease, r }); });
  const wait = d => tween(d, () => {});
  const wipe = async on => { $('#wipe').classList.toggle('on', on); await wait(.3); };

  /* ---------- square markers ---------- */
  const mk = draw => { const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }); };
  const MARK = {
    dot: mk(x => { x.fillStyle = 'rgba(18,144,138,.85)'; x.beginPath(); x.arc(64, 64, 19, 0, 7); x.fill(); x.strokeStyle = '#fff'; x.lineWidth = 5; x.stroke(); }),
    hit: mk(x => { x.strokeStyle = '#e0234c'; x.lineWidth = 13; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.stroke(); }),
    sel: mk(x => { x.fillStyle = 'rgba(35,190,180,.5)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#d6fffb'; x.lineWidth = 9; x.strokeRect(5, 5, 118, 118); }),
    last: mk(x => { x.fillStyle = 'rgba(255,214,90,.42)'; x.fillRect(0, 0, 128, 128); }),
    check: mk(x => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(255,20,60,.95)'); g.addColorStop(1, 'rgba(255,20,60,.25)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); }),
    cur: mk(x => { x.strokeStyle = '#fff'; x.lineWidth = 7; for (const [a, b, c, d] of [[6, 6, 1, 1], [122, 6, -1, 1], [6, 122, 1, -1], [122, 122, -1, -1]]) { x.beginPath(); x.moveTo(a + 34 * c, b); x.lineTo(a, b); x.lineTo(a, b + 34 * d); x.stroke(); } })
  };
  Object.assign(MARK, { pre: mk(x => { x.fillStyle = 'rgba(214,48,62,.55)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffb3ac'; x.lineWidth = 7; x.strokeRect(5, 5, 118, 118); }), predot: mk(x => { x.fillStyle = 'rgba(214,48,62,.8)'; x.beginPath(); x.arc(64, 64, 15, 0, 7); x.fill(); x.strokeStyle = '#ffd9d4'; x.lineWidth = 4; x.stroke(); }) });
  Object.assign(MARK, { flag: mk(x => { x.fillStyle = 'rgba(255,205,60,.34)'; x.fillRect(0, 0, 128, 128); x.strokeStyle = '#ffd24a'; x.lineWidth = 9; x.strokeRect(7, 7, 114, 114); }), prize: mk(x => { x.strokeStyle = '#ff2f55'; x.lineWidth = 7; x.beginPath(); x.arc(64, 64, 55, 0, 7); x.stroke(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; x.beginPath(); x.moveTo(64 + Math.cos(a) * 40, 64 + Math.sin(a) * 40); x.lineTo(64 + Math.cos(a) * 63, 64 + Math.sin(a) * 63); x.stroke(); } }), march: mk(x => { x.fillStyle = 'rgba(255,205,60,.26)'; x.fillRect(0, 0, 128, 128); }) });
  /* What the level's goal is about, marked on the board: the flag square, the hunted pieces, the row to reach. */
  function goalMarks(st, put) { if (!st) return; const g = st.goal; if (st.flag) put('flag', st.flag, .003); if (g.k === 'hunt') for (let s = 0; s < 128; s++) if (!(s & 0x88) && G.S.b[s] === (g.t | 8)) put('prize', s, .007); if (g.k === 'march' || g.k === 'promote') for (let f = 0; f < 8; f++) { const s = ((g.n || 8) - 1) * 16 + f; if (G.S.b[s] !== WALL) put('march', s, .003); } }
  const mg = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  function drawMarks() {
    marks.clear(); if (!G.S || view === 'menu') return; if (view === 'camp') return campMarks();
    const put = (k, s, y) => { const m = new THREE.Mesh(mg, MARK[k]); m.position.copy(pos(s)); m.position.y = y; m.renderOrder = y * 1000; marks.add(m); };
    goalMarks(stage, put); if (tut && !tut.camp && STEPS[tut.n].at !== undefined) put('flag', STEPS[tut.n].at, .0035); if (tut && !tut.camp && STEPS[tut.n].king) put('flag', G.S.k[1], .0035); if (G.last) for (const s of G.last) put('last', s, .004);
    for (const c of [0, 1]) if (!G.over && G.S.k[c] >= 0 && Chess.inCheck(G.S, c)) put('check', G.S.k[c], .006);
    if (G.sel >= 0) { put('sel', G.sel, .008); for (const m of G.moves) if (Chess.from(m) === G.sel && (!Chess.promo(m) || Chess.promo(m) === 5)) put(Chess.isCap(G.S, m) ? 'hit' : 'dot', Chess.to(m), .01); }
    if (premovable()) { for (const p of G.pre) { put('pre', p.f, .0085); put('pre', p.t, .0085); } if (G.psel >= 0) { put('sel', G.psel, .009); for (const t of preMoves(G.psel)) put('predot', t, .0105); } }
    if (G.cur >= 0 && (!G.busy || premovable())) put('cur', G.cur, .012);
  }

  /* ---------- premoves: while the other side thinks, line up moves of your own. They are played one by one as your turns come round, and dropped as soon as one no longer fits. ---------- */
  Object.assign(G, { pre: [], psel: -1 });
  const premovable = () => view === 'play' && !G.over && !arena.on && !tut && cfg.opp !== 'two' && !!G.S && G.S.side !== cfg.side;
  const preBoard = () => { const b = new Uint8Array(G.S.b); for (const { f, t } of G.pre) { b[t] = b[f]; b[f] = 0; } return b; };
  const preClear = () => { if (!G.pre.length && G.psel < 0) return false; G.pre = []; G.psel = -1; if (G.S && view === 'play') drawMarks(); return true; };
  /* Every square a piece could reach if the way were clear: what stands there now may well have moved or been taken by then. */
  function preMoves(s) {
    const b = preBoard(), p = b[s], t = p & 7, me = p >> 3, out = new Set(), add = q => { if (!(q & 0x88) && b[q] !== WALL && q !== s) out.add(q); }, D = [17, 15, -17, -15], O = [16, 1, -16, -1]; if (!p || p === WALL) return [];
    if (t === 1) { const d = me ? -16 : 16; add(s + d); if (s >> 4 === (me ? 6 : 1)) add(s + 2 * d); add(s + d - 1); add(s + d + 1); } else if (t === 2) [33, 31, 18, 14, -33, -31, -18, -14].forEach(d => add(s + d));
    else if (t === 6) { [...D, ...O].forEach(d => add(s + d)); const c = me ? G.S.castle >> 2 : G.S.castle; if (s === (me ? 116 : 4)) { if (c & 1) add(s + 2); if (c & 2) add(s - 2); } }
    else for (const d of [...(t !== 4 ? D : []), ...(t !== 3 ? O : [])]) for (let q = s + d; !(q & 0x88) && b[q] !== WALL; q += d) add(q);
    if (G.S.open >> (me ^ 1) & 1 || lone(me ^ 1)) add(G.S.k[me ^ 1]); return [...out];
  }
  function preChoose(s) {
    if (s < 0) return void preClear(); const own = preBoard()[s], mineAt = own && own !== WALL && own >> 3 === cfg.side;
    if (G.psel >= 0 && preMoves(G.psel).includes(s)) { G.pre.push({ f: G.psel, t: s }); G.psel = -1; Sound.play('place'); }
    else if (mineAt && s !== G.psel) { G.psel = s; Sound.play('pick'); } else { if (G.pre.length && G.psel < 0) G.pre = []; G.psel = -1; }
    drawMarks();
  }
  /* Your turn: play the next premove if it is still allowed. A piece only picked up stays in your hand. */
  function preRun() {
    const q = G.pre.shift(), hand = G.psel; G.psel = -1; if (!q) { if (hand >= 0 && G.S.b[hand] && G.S.b[hand] >> 3 === cfg.side) choose(hand); return false; }
    const m = G.moves.find(m => Chess.from(m) === q.f && Chess.to(m) === q.t && (!Chess.promo(m) || Chess.promo(m) === 5)); if (!m) { G.pre = []; Sound.play('bad'); return false; }
    const run = G.run, ply = G.ply; G.busy = true; wait(.12).then(() => { if (run === G.run && ply === G.ply && view === 'play' && !G.over) { if (!friendly()) Awards.add('pre'); play(m); } }); return true;
  }

  /* ---------- pieces on the board ---------- */
  function sync() {
    pieces.clear(); G.figs.clear();
    for (let s = 0; s < 128; s++) if (!(s & 0x88) && G.S.b[s]) { const p = G.S.b[s]; if (p === WALL) { const o = (Spring.on && spring.prop(s)) || blockModel(campStage().w, s); o.position.copy(pos(s)); o.userData.sq = s; pieces.add(o); } else addPiece(p & 7, p >> 3, s); }
    if (G.S.flag) { const o = flagModel(), p = pos(G.S.flag); o.position.set(p.x + .36, 0, p.z - .36); o.userData.sq = G.S.flag; pieces.add(o); } if (Spring.on) spring.decor(); drawDead();
  }
  function addPiece(t, team, s) { const f = buildFigure(t, team); if (t === 6 && team === cfg.side && Wallet.me.asc.n && cfg.opp !== 'two') f.root.add(markOf(Wallet.me.asc.n)); f.root.position.copy(pos(s)); f.root.rotation.y = face0(team); pieces.add(f.root); G.figs.set(s, f); return f; }
  let deadG = new THREE.Group(); scene.add(deadG);
  function drawDead() {
    deadG.clear();
    G.dead.forEach((l, team) => l.forEach((t, i) => { const f = buildFigure(t, team); f.root.scale.setScalar(.62); f.root.position.set((team ? 1 : -1) * (5.45 + (i >= 8 ? .58 : 0)), -.45, (team ? 1 : -1) * (2.5 - (i % 8) * .7)); f.root.rotation.y = team ? -Math.PI / 2 : Math.PI / 2; deadG.add(f.root); }));
  }
  const shatter = (f, by) => { const p = f.root.position; knockout(arena, f.team, p.x, p.z, f.H, .5, .01, by, () => f.root.clone()); pieces.remove(f.root); };
  const settle = f => { const r = f.root; arena.chips.emit(r.position.x, .04, r.position.z, '#e6d8ba', f.type === 4 || f.type === 6 ? 9 : 5, { v: 1.5, up: .7, life: .4, size: .045 }); tween(.38, (e, p) => { const s = .17 * Math.cos(p * 10) * (1 - p) ** 2; r.scale.set(1 + s * .5, 1 - s, 1 + s * .5); }, p => p).then(() => r.scale.set(1, 1, 1)); };

  /* Each piece has its own way of crossing the board. */
  function travel(f, a, b) {
    const d = a.distanceTo(b), n = Math.max(1, Math.round(d)), y0 = face0(f.team), r = f.root, B = f.body, dur = { 1: .3 + n * .2, 2: .75, 3: .35 + n * .11, 4: .4 + n * .15, 5: .35 + n * .1, 6: .75 }[f.type];
    let step = -1;
    return tween(dur, (e, p) => {
      r.position.lerpVectors(a, b, e); r.position.y = 0; B.position.y = 0; r.rotation.y = y0; B.rotation.set(0, 0, 0); { const q = f.type !== 2 && p < .16 ? Math.sin(p / .16 * Math.PI) * .14 : f.type !== 2 && f.type !== 4 ? -Math.sin(p * Math.PI) * .05 : 0; r.scale.set(1 + q * .5, 1 - q, 1 + q * .5); }
      const env = Math.sin(p * Math.PI);
      if (f.type === 1) { const h = Math.abs(Math.sin(p * Math.PI * n * 2)); r.position.y = h * .16; B.rotation.x = env * .16; B.rotation.z = Math.sin(p * Math.PI * n * 2) * .07; }
      else if (f.type === 2) { const q = Math.max(0, Math.min(1, (p - .16) / .68)); r.position.lerpVectors(a, b, q); r.position.y = Math.sin(q * Math.PI) * 1.75; B.rotation.x = p < .16 ? -p * 3.4 : -.55 + q * 1.1; if (p > .84) { const s = Math.sin((p - .84) / .16 * Math.PI) * .16; r.scale.set(1 + s, 1 - s, 1 + s); B.rotation.x = .55 * (1 - (p - .84) / .16); } }
      else if (f.type === 3) { r.position.y = env * .16; B.rotation.y = e * Math.PI * 2; if (p > .02 && p < .98) arena.sparks.emit(r.position.x, .12, r.position.z, TEAM[f.team].eye, 1, { v: .3, up: .5, life: .6, size: .06, g: 0 }); }
      else if (f.type === 4) { const s = Math.floor(p * n * 1.5); B.rotation.z = Math.sin(p * Math.PI * n * 1.5) * .09; r.position.y = Math.abs(Math.sin(p * Math.PI * n * 1.5)) * .05; if (s !== step && p < 1) { step = s; arena.chips.emit(r.position.x, .05, r.position.z, '#c9b795', 4, { v: 1.2, up: .8, life: .5, size: .05 }); } }
      else if (f.type === 5) { r.position.y = env * .42; B.rotation.y = e * Math.PI * 4; B.rotation.x = env * .12; if (p > .02 && p < .98) arena.sparks.emit(r.position.x, .3 + env * .4, r.position.z, TEAM[f.team].trim, 2, { v: .7, up: .6, life: .6, size: .06, g: 2 }); }
      else { B.rotation.z = Math.sin(p * Math.PI * 4) * .08; r.position.y = Math.abs(Math.sin(p * Math.PI * 4)) * .06; B.rotation.x = env * .06; }
    }).then(() => { r.position.copy(b); B.rotation.set(0, 0, 0); r.scale.set(1, 1, 1); settle(f); });
  }

  /* ---------- computer opponent (runs off the main thread) ---------- */
  let worker = null, jobs = {}, jid = 0;
  const makeWorker = () => new Worker(URL.createObjectURL(new Blob([`const C=(${ChessCore})();onmessage=e=>{const d=e.data;d.S.b=new Uint8Array(d.S.b);postMessage({id:d.id,r:C.think(d.S,d.level,d.odds,d.seen,d.ms)})}`], { type: 'text/javascript' })));
  try { worker = makeWorker(); worker.onmessage = e => { jobs[e.data.id]?.(e.data.r); delete jobs[e.data.id]; }; worker.onerror = () => { worker = null; for (const k in jobs) jobs[k](local()); jobs = {}; }; } catch (e) { worker = null; }
  const local = () => Chess.think(Chess.clone(G.S), Math.min(lvl(), 3), odds(), G.seen);
  const ask = () => new Promise(r => { if (!worker) return setTimeout(() => r(local()), 60); jobs[++jid] = r; worker.postMessage({ id: jid, S: Chess.pack(G.S), level: lvl(), odds: odds(), seen: G.seen }); });

  /* ---------- turns ---------- */
  const mine = side => cfg.opp === 'two' || side === cfg.side;
  const foe = () => cfg.opp === 'net' ? net ? net.nickname : 'Opponent' : stage ? stage.sp && stage.boss ? stage.n : WORLDS[stage.w].guard : rk ? rk.n : LEVELS[cfg.level].n, nameOf = side => cfg.opp === 'two' ? TEAM[side].name : side === cfg.side ? 'You' : foe();
  const snap = () => ({ S: Chess.pack(G.S), log: [...G.log], dead: G.dead.map(d => [...d]), seen: { ...G.seen }, last: G.last, ply: G.ply, hold: G.hold, base: G.base, rec: G.rec.map(r => [...r]), ...(G.X ? { X: JSON.parse(JSON.stringify(G.X)) } : {}) }); // X: what a Spring level keeps track of
  const load = o => { G.S = { ...o.S, b: new Uint8Array(o.S.b), k: [...o.S.k] }; G.log = [...o.log]; G.dead = o.dead.map(d => [...d]); G.seen = { ...o.seen }; G.last = o.last; G.ply = o.ply; G.hold = o.hold || 0; G.base = o.base || Chess.pack(G.S); G.rec = (o.rec || []).map(r => [...r]); G.X = o.X ? JSON.parse(JSON.stringify(o.X)) : null; };
  const slot = () => stage?.sp ? 'springgame' : 'game'; // Spring keeps its unfinished game apart
  const save = () => cfg.opp !== 'net' && !stage?.tut && store.set(slot(), G.over ? null : { stage: stage ? stage.i : -1, ...(stage?.sp ? { sp: stage } : {}), daily: stage?.daily || 0, rk, fair: G.fair ? 1 : 0, cfg: { opp: cfg.opp, level: cfg.level, side: cfg.side }, now: snap(), hist: G.hist.slice(-12) });

  /* G.fair: no move undone and no fight walked out on, which the hardest achievements ask for. A saved game is marked while a fight is on, so loading it again shows. */
  const midFight = () => { const g = cfg.opp !== 'net' && !stage?.tut && store.get(slot()); if (g) { g.mid = 1; store.set(slot(), g); } }, onMaster = () => cfg.opp === 'ai' && !stage && !rk && cfg.level === 4 && !watching();
  /* o.stage: a campaign level. o.rk: a rated opponent. Neither: an even, unrated game. */
  function begin(saved, o = {}) {
    G.fair = !saved || (saved.fair !== 0 && !saved.mid); G.run++; arena.close(); tweens.length = 0; $('#wipe').classList.remove('on'); table = null; let L = null; stage = saved ? saved.sp ? saved.sp : saved.daily ? dailyOf(saved.daily) : STAGES[saved.stage] || null : o.stage || null; rk = saved ? saved.rk || null : o.rk || null;
    if (!saved) { if (Wallet.me.pend) Wallet.rated(Wallet.me.pend, 0); if (rk) { Wallet.me.pend = rk.elo; Wallet.save(); } if (stage) { cfg.opp = 'ai'; cfg.side = 0; } else if (rk && !rk.net) { cfg.opp = 'ai'; cfg.side = Math.random() < .5 ? 0 : 1; } }
    if (saved) { Object.assign(cfg, saved.cfg); load(saved.now); G.hist = saved.hist; } else { load({ S: Chess.pack(stage ? stage.tut ? lessonStart() : stageStart(stage, stage.sp ? (L = Spring.lineup(stage)).field : stage.field || Wallet.me.field) : Chess.start()), log: [], dead: [[], []], seen: {}, last: null, ply: 0 }); if (L) { G.X = Spring.begin(G.S, stage, L.who); G.base = Chess.pack(G.S); } G.hist = []; G.seen[Chess.key(G.S)] = 1; }
    if (stage && G.S.flag === undefined) { G.S.flag = stage.flag; G.S.prize = stage.goal.k === 'hunt' ? stage.goal.t : 0; } G.told = 0; G.pre = []; G.psel = -1; $('#news').hidden = true; G.over = null; G.paid = G.busy = false; G.sel = G.cur = -1; if (!saved && stage?.goal.k === 'flag') note(`Move a piece onto the gold square with the flag. Still there after ${stage.goal.n} of their moves in a row? Then it is yours.`); show('play'); dress(); sync(); orbit.gy = orbit.yaw = 0; frameSide(true); orbit.zoom = 1; orbit.gp = .7; season(); if (!saved) save(); if (L) spring.started(); if (saved?.mid && rk && !rk.net) return finish('You left during a fight', cfg.side ^ 1); turn();
  }
  function frameSide(now) { const s = cfg.opp === 'two' ? G.S.side : cfg.side, y = s ? Math.PI : 0; orbit.gy = orbit.yaw + wrap(y - orbit.yaw); if (now) orbit.yaw = orbit.gy; }
  function season(want) { const k = want || (stage ? stage.season : cfg.season === 'cycle' ? SEASON_KEYS[Math.floor(G.ply / 8) % 4] : cfg.season); if (k !== world.season) { world.setSeason(k); document.documentElement.style.setProperty('--acc', SEASONS[k].acc); if (view === 'play') Sound.play('season'); } }

  /* What just happened on the flag square, in words. was: the count before this move, on: who stood there. Called after either side's move. */
  const holder = () => { const p = G.S.flag ? G.S.b[G.S.flag] : 0; return !p || p === WALL ? -1 : p >> 3; };
  function flagSay(was, on) {
    const n = stage.goal.n, now = holder(), left = n - G.hold; if (G.S.open & 2) return;
    if (G.S.side === 1) { if (now === 0 && on !== 0) note(`You are on the flag square. Stay there through their next move to score ${G.hold + 1} of ${n}.`); else if (now !== 0 && was) note('Nobody is guarding the flag. Your count goes back to 0.'); return; } // you have just moved
    if (G.hold && left > 0) { Sound.play('mark'); note(`You held the flag: ${G.hold} of ${n}. Keep a piece there for ${left > 1 ? left + ' more of their moves' : 'one more of their moves'}.`); } else if (now === 1 && on !== 1) note(`They are on the flag square${was || on === 0 ? ', so your count is back to 0' : ''}. Beat that piece to get it back.`);
  }
  async function turn() {
    const run = G.run, st = Chess.status(G.S); G.moves = Chess.legal(G.S); G.sel = -1;
    /* Nothing but taking a king ends a game well. Reaching a level's goal opens the enemy king; going in circles opens both. */
    if (stage) { const g = aim(); if (g.lost) return finish(g.lost, 1); if (g.won && !(G.S.open & 2)) { G.S.open |= 2; G.moves = Chess.legal(G.S); Sound.play('win'); note(`${g.won}. Their king is open: send any piece to take it.`); } }
    for (const s of [0, 1]) if (lone(s) && !(G.told & 1 << s)) { G.told |= 1 << s; if (!stage?.tut) note(cfg.opp !== 'two' && s === cfg.side ? 'Your king is alone, so any piece can attack it now.' : 'That king is alone. Any piece can attack it from anywhere.'); }
    if (st === 'stuck') return finish('Nobody can move', -1);
    if (st === 'fifty' || (G.seen[Chess.key(G.S)] >= 3 && stage?.goal.k !== 'hold')) { if (G.S.open === 3) return finish('Neither side would finish it', -1); G.S.open = 3; G.S.half = 0; G.seen = {}; G.moves = Chess.legal(G.S); Sound.play('horn'); note('This is going nowhere, so both kings step into the open. Any piece can attack them.'); }
    if (st === 'mate') { Sound.play('check'); note(mine(G.S.side) && cfg.opp !== 'two' ? 'Checkmate, but it is not over. Your king is trapped, so get ready to fight.' : 'Checkmate. The king is trapped: now take it.'); } else if (st === 'check') Sound.play('check');
    if (cfg.opp === 'two') frameSide(); G.busy = !mine(G.S.side); hud(); drawMarks(); if (!G.busy && cfg.opp !== 'two' && !(cfg.opp === 'net' && Array.isArray(net.mv) && net.mv[0] === tag() + 1) && preRun()) return;
    if (cfg.opp === 'net') {
      const want = tag() + 1, fits = v => Array.isArray(v) && v[0] === want && G.moves.includes(v[1]); if (!G.busy) { if (fits(net.mv)) play(net.mv[1]); return; }
      const got = await net.until(() => fits(net.partner.mv) && [net.partner.mv[1]]); if (run === G.run) play(got[0]); return;
    }
    if (!G.busy) return;
    const t0 = T, r = await ask(); if (run !== G.run) return; if (T - t0 < .55) await wait(.55 - (T - t0)); if (run !== G.run) return; play(r.m);
  }

  /* How the level's goal stands: won or lost with a reason, or a short count for the board. */
  function aim() {
    const { k, n, t } = stage.goal, used = Math.floor(G.ply / 2), foes = G.dead[1], mine = G.dead[0].length;
    if (k === 'rout') return foes.length >= n ? { won: 'You broke their army' } : { say: `${foes.length} of ${n}` };
    if (k === 'hunt') { const c = foes.filter(x => x === t).length; return c >= n ? { won: n > 1 ? `The last ${LOADOUT[t].name.toLowerCase()} is beaten` : `The ${LOADOUT[t].name.toLowerCase()} is beaten` } : { say: n > 1 ? `${c} of ${n}` : '' }; }
    if (k === 'hold') return used >= n ? { won: 'You held out' } : { say: `${n - used} to go` };
    if (k === 'flag') return G.hold >= n ? { won: 'The flag is yours' } : { say: `${G.hold} of ${n}` };
    if (k === 'march') { const r = (G.S.k[0] >> 4) + 1; return r >= n ? { won: 'Your king got through' } : { say: `on row ${r}` }; }
    if (k === 'promote') return G.log.some((l, i) => !(i & 1) && l.s.includes('=') && l.r !== 'lost') ? { won: 'Your pawn got across' } : { say: '' };
    if (k === 'race') return used >= n ? { lost: 'Time ran out' } : { say: `${n - used} left` };
    if (k === 'few') return mine > n ? { lost: 'You lost too many pieces' } : { say: `${mine} lost` };
    return { say: '' };
  }
  async function play(m) {
    const run = G.run, S = G.S, side = S.side, a = Chess.from(m), b = Chess.to(m), cs = Chess.capSquare(S, m), att = G.figs.get(a), def = Chess.isCap(S, m) ? G.figs.get(cs) : null, note = { s: Chess.san(S, m), r: '' }, held = G.hold, stood = holder();
    if (cfg.opp === 'net') { if (side === cfg.side) net.set({ mv: net.mv = [tag() + 1, m] }); netSave(); }
    G.busy = true; G.sel = -1; G.hist.push(snap()); if (G.hist.length > 400) G.hist.shift(); hideCard(); marks.clear(); hud(); let won = true, slain = -1, home = false; // home: a beaten attacker who got away, see the Fighting Retreat card
    if (!def) { await travel(att, pos(a), pos(b)); if (run !== G.run) return; Sound.play('place'); }
    else {
      const A = pos(a), D = pos(cs), mid = A.clone().lerp(pos(b), Math.max(.3, 1 - .85 / A.distanceTo(D))); att.want = def.want = 1;
      const keep = { gt: orbit.gt.clone(), zoom: orbit.zoom }; orbit.gt.copy(D).lerp(mid, .5); orbit.gt.y = .6; orbit.push = .5;
      await travel(att, A, mid); if (run !== G.run) return; await wait(.3); if (run !== G.run) return;
      won = await fight(att, def, run, a, cs); if (run !== G.run) return; const back = !won && !!stage?.sp && spring.retreat(att);
      orbit.push = .35; await wait(.35); if (run !== G.run) return;
      if (won) { shatter(def, att.type); await wait(.3); if (run !== G.run) return; await travel(att, mid, pos(b)); att.want = 0; Sound.play('place'); } else if (back) { def.want = att.want = 0; await travel(att, mid, A); home = true; } else { shatter(att, def.type); def.want = 0; await wait(.7); }
      if (run !== G.run) return; orbit.gt.copy(keep.gt); orbit.push = 0; note.r = won ? 'won' : 'lost'; const l = won ? def : att; if (!back) G.dead[l.team].push(l.type); if (l.type === 6) slain = l.team;
    }
    if (Chess.flag(m) === 2) { const k = b > a, ra = k ? b + 1 : b - 2, rb = k ? b - 1 : b + 1, rook = G.figs.get(ra); await travel(rook, pos(ra), pos(rb)); if (run !== G.run) return; G.figs.delete(ra); G.figs.set(rb, rook); }
    if (won) { Chess.make(S, m); if (def) G.figs.delete(cs); G.figs.delete(a); G.figs.set(b, att); if (Chess.promo(m)) { arena.sparks.emit(pos(b).x, .4, pos(b).z, TEAM[side].trim, 60, { v: 2, up: 4, life: 1, size: .09 }); Sound.play('win'); pieces.remove(att.root); addPiece(Chess.promo(m), side, b); } } else { const p = S.b[a]; Chess.fail(S, m); if (home) S.b[a] = p; else G.figs.delete(a); }
    if (stage?.sp && !home) { await spring.moved({ a, b, cs, m, side, won, fought: !!def, rook: Chess.flag(m) === 2 ? b > a ? [b + 1, b - 1] : [b - 2, b + 1] : null, king: (won ? att : def)?.type === 6 }); if (run !== G.run) return; }
    G.last = [a, b]; G.ply++; if (S.flag && !S.side) G.hold = holder() === 0 ? G.hold + 1 : 0; if (S.flag && stage?.goal.k === 'flag') flagSay(held, stood); G.log.push(note); G.rec.push([m, won ? 1 : 0]); G.seen[Chess.key(S)] = (G.seen[Chess.key(S)] || 0) + 1; drawDead();
    if (net && cfg.opp === 'net') netPush();
    if (slain >= 0) return finish('The king has fallen', slain ^ 1); if (stage?.sp) spring.board();
    save(); season(); turn();
  }

  const TOUCH = matchMedia('(pointer: coarse)').matches && !matchMedia('(any-pointer: fine)').matches; // no shared keyboard: two-player duels play themselves
  async function fight(att, def, run, from, at) {
    const teams = [att.team, def.team], mode = cfg.opp === 'net' ? 'one' : watching() || (TOUCH && cfg.opp === 'two') ? 'watch' : cfg.opp === 'two' ? 'two' : 'one', human = mode === 'one' ? teams.indexOf(cfg.side) : -1;
    let link = null, hp;
    if (cfg.opp === 'net') { // the page that made the game runs the fight, the other one follows it
      const n = net, id = tag() + 1; let c = 0, seen = null, ended = false, holes = 0, trig = false, stamp = -1, came = 0, late = 0; const mayState = gate(150), mayInput = gate(), had = n.host && n.fr?.[0] === id ? n.fr : null; let kept = 0; hp = had ? had.slice(2) : undefined; n.set({ in: null, rdy: null }); link = { host: n.host, arrived: () => n.set({ rdy: id }), ready: () => n.until(() => n.partner.rdy === id || n.away > 25), share: D => { if (had && had[1] >= 0 && !D.over) D.end(had[1]); if (D.over ? !ended : performance.now() - kept > 1000) { kept = performance.now(); n.fr = [id, D.over ? D.winner : -1, ...D.f.map(f => f.hp / f.max)]; netSave(); } const now = (D.over && !ended) || D.gone.length !== holes; if (!mayState(D.t, now)) return; ended = D.over; holes = D.gone.length; n.set({ d: packDuel(D, id) }); }, state: () => n.partner.d?.n === id ? n.partner.d : null,
        send: (o, D) => { if (o.dash) c++; const q = [id, r2(o.mx), r2(o.mz), o.fire ? 1 : 0, c, r4(o.a), r4(o.p), o.scope ? 1 : 0, o.lean || 0]; if (mayInput(q.join(), o.dash || o.fire !== trig)) { trig = o.fire; const f = D.f[human], e = D.f[1 - human]; q.push(r2(D.seen || 0), r2(f.x), r2(f.y), r2(f.z), r2(e.x), r2(e.z)); n.set({ in: q }); } }, input: D => { const q = n.partner.in; if (!Array.isArray(q) || q[0] !== id || n.away > 1) return NOINPUT; const k = num(q[4]), dash = seen !== null && k > seen; seen = k; const at = num(q[9], 0, 999); if (at !== stamp) { stamp = at; came = D.t; late = at ? D.t - at + .08 : 0; } return { sees: at && q.length > 14 ? q.slice(10, 15).map(v => num(v, -60, 60)) : null, late: Math.max(0, Math.min(.45, late + Math.min(.05, D.t - came))), mx: num(q[1], -1, 1), mz: num(q[2], -1, 1), fire: !!q[3], dash, a: num(q[5], -1e4, 1e4), p: num(q[6], -1.3, 1.3), scope: !!q[7], lean: num(q[8], -1, 1) }; } };
    }
    if (stage?.sp) { await spring.spot(human); if (run !== G.run) return; }
    await wipe(true); if (run !== G.run) return;
    $('#hud').style.visibility = 'hidden'; pieces.visible = deadG.visible = false;
    const master = human >= 0 && onMaster() && G.fair; if (human >= 0) { midFight(); if (master) Awards.start(); }
    const bossAt = stage?.boss || stage?.kit ? teams.findIndex((t, i) => t !== cfg.side && [att, def][i].type === 6) : -1, boss = bossAt < 0 ? null : { ...(stage.kit || bossOf(stage)), i: bossAt };
    const res = arena.start(spring.arm({ net: link, hp, boss, edge: true, replay: !stage?.tut, haz: !stage?.tut, map: cfg.opp === 'net' ? tag() % PLAYMAPS : stage ? (stage.map + G.dead[0].length + G.dead[1].length) % PLAYMAPS : Math.random() * PLAYMAPS | 0, mod: stage ? stage.mod : '', auto: !stage || !!stage.daily || human < 0 || !!Wallet.me.auto[[att, def][human].type], hall: stage ? stage.world : cfg.opp === 'net' ? tag() % 6 : Math.random() * 6 | 0, lv: stage ? teams.map((t, i) => t === cfg.side ? stage.force ? stage.force[[att, def][i].type] : Ascend.force([att, def][i].type) : foeLv(stage, [att, def][i].type)) : [1, 1], types: [att.type, def.type], court: teams.map(t => courtOf(G.S.b, t)), teams, human, mode, skill: mode === 'watch' ? [.8, .8] : [skill(), skill()], names: teams.map((t, i) => i === bossAt ? stage.kit && !stage.sp ? 'Boss king' : stage.n : nameOf(t)), board: G.S.b, live: pieces, squares: [from, at] }, { att, def, from, at, human }));
    wipe(false); arena.intro(wait); const w = await res; if (run !== G.run) return; if (stage?.sp) spring.fought(w, human, from, at);
    const score = arena.score; if (human >= 0) Sound.play(w === human ? 'win' : 'lose'); await wipe(true); if (run !== G.run) return; if (human >= 0 && !stage?.tut && !stage?.sp && !friendly() && score.me) Awards.fight({ ...score, master, rookie: stage?.w === 4 && !stage.daily && levelOf(Wallet.me.troops[score.me]) === 1 });
    arena.close(); board(); wipe(false); return w === 0;
  }
  function board() { $('#hud').style.visibility = ''; pieces.visible = deadG.visible = true; world.inside = false; world.focus(new THREE.Vector3(), 9); resize(); }

  /* Has this side nothing left but its king? */
  const lone = s => { let n = 0; for (let q = 0; q < 128; q++) if (!(q & 0x88) && G.S.b[q] && G.S.b[q] !== WALL && G.S.b[q] >> 3 === s) n++; return n < 2; };
  /* A line of news over the board. */
  let noteT = 0; function note(t) { const e = $('#news'); e.textContent = t; e.hidden = false; noteT = T + 5; }
  function finish(why, winner) {
    G.over = { why, winner }; G.busy = true; save(); hud(); drawMarks();
    const t = winner < 0 ? 'Draw' : cfg.opp === 'two' ? TEAM[winner].name + ' wins' : winner === cfg.side ? 'You win' : foe() + ' wins'; Sound.play(winner < 0 || (cfg.opp !== 'two' && winner !== cfg.side) ? 'lose' : 'win');
    const run = G.run; if (winner >= 0) for (const f of G.figs.values()) if (f.team === winner) cheer(f, run);
    const d = G.log.filter(l => l.r).length, r0 = Wallet.me.elo, P = pay(winner), won = winner === cfg.side, r1 = Wallet.me.elo, A = rankOf(r0), B = rankOf(r1); G.end = [stage && won ? stage.n + ' cleared' : t, `<p>${esc(why)} after ${Math.ceil(G.ply / 2)} moves and ${d} ${d === 1 ? 'fight' : 'fights'}.</p>`
      + (P.daily ? `<p class="dayline">${P.daily}</p>` : '') + (stage && won && !stage.daily ? `<ul class="goals">${goals(stage, P.got)}</ul>` : '') + (P.say?.length ? `<ul class="spsay">${P.say.map(q => `<li>${q}</li>`).join('')}</ul>` : '')
      + (stage && won && stage.k === 99 ? `<p class="earned">${stage.w < 3 ? `${WORLDS[stage.w].n} is conquered. ${WORLDS[stage.w + 1].n} is open.` : stage.w === 3 ? 'All four seasons are conquered. The ground splits, and hell opens.' : 'Hell is conquered. There is nobody left to beat.'}</p>` : '')
      + (rk ? `<div class="rankup">${badge(r1, 72)}<div><b>${A.name === B.name ? B.name : r1 > r0 ? 'Up to ' + B.name : 'Down to ' + B.name}</b><p>Rating ${r0} to ${r1} (${r1 < r0 ? '−' : '+'}${Math.abs(r1 - r0)})</p></div></div>` : '')
      + (P.coins || P.gems ? `<p class="earned">${[P.coins && `<i class="coin"></i>You earned ${P.coins} gold`, P.gems && `<i class="gem"></i>${P.coins ? '' : 'You earned '}${P.gems} ${P.gems > 1 ? 'gems' : 'gem'}`].filter(Boolean).join(' and ')}</p>` : cfg.opp === 'net' && !rk ? '<p>Friendly games are just for fun. They do not pay gold, gems or achievements.</p>' : '')]; if (net && rk) net.set({ elo: r1 });
    if (won && !stage?.tut) { if (rk) Awards.add('online'); if (cfg.opp === 'net') ; else if (onMaster()) { Awards.add('master'); if (G.fair) Awards.master(G.dead[cfg.side].length, lone(cfg.side)); } else if (stage?.i === 499) { if (Wallet.me.asc.n >= 10) Awards.add('hellten'); if (G.fair && !G.dead[0].length) Awards.add('hellzero'); } } if (!stage?.tut) { Wallet.save(); Awards.check(); }
    if (cfg.opp === 'net') { ses.set(null); net?.set({ fin: [net.gn, winner] }); } wait(1.4).then(() => { if (run === G.run && view === 'play') endDialog(); });
  }
  function endDialog() {
    preClear(); if (stage?.sp) return spring.over(); if (stage?.tut) return lessonOver(G.over.winner === 0); if (stage?.daily) return dialog(G.end[0], [G.end[1]], [['Back to challenges', () => show('trials')], ['Menu', () => show('menu')]]); const st = stage, won = G.over.winner === cfg.side, again = () => begin(null, { stage: st });
    dialog(G.end[0], [G.end[1]], st ? won ? [['Shop round', () => openCamp(st.i + 1)], ['Map', () => openMap(st.i, st.i + 1)]] : [['Shop round', () => openCamp(st.i)], ['Try again', again], ['Map', () => openMap(st.i)]]
      : [...(cfg.opp === 'net' && rk ? [['Find a match', () => { show('rank'); guard(findMatch); }]] : []), cfg.opp === 'net' ? ['Rematch', rematch] : rk ? ['Next match', () => show('rank')] : ['Play again', () => begin()], ['Menu', () => show(rk ? 'rank' : 'menu')]]);
  }
  /* The three stars of a campaign level. */
  const goals = (st, got) => ['Win the level', ...st.extra.map(starText)].map((t, i) => `<li class="${got[i] ? 'got' : ''}"><i class="star"></i>${t}</li>`).join('');
  /* Coins: for the result, plus a little for each fight you fought and won. Paid once a game, so undoing the last move earns nothing extra. */
  const friendly = () => cfg.opp === 'two' || (cfg.opp === 'net' && !rk); // a game with a friend, on one computer or two: no gold, gems or achievements
  function pay(winner) {
    if (stage?.tut) return { coins: 0, got: [] }; if (stage?.daily) { if (G.paid) return { coins: 0, got: [] }; G.paid = true; const won = winner === cfg.side, g = Trials.settle(stage.daily, won); return { coins: g ? 100 : 0, gems: g, got: [], daily: g ? `That makes ${Trials.streak} ${Trials.streak > 1 ? 'days' : 'day'} in a row.` : won ? 'This one was from an earlier day, so it does not count.' : 'Your streak starts again. There is a new challenge tomorrow.' }; }
    const won = winner === cfg.side, got = [won, ...(stage ? stage.extra.map(([k, n]) => won && (k === 'fast' ? Math.ceil(G.ply / 2) <= n : k === 'few' ? G.dead[0].length <= n : G.log.filter((l, i) => l.r === (i & 1 ? 'lost' : 'won')).length >= n)) : [])]; if (stage?.sp) return spring.pay(won, got, winner); if (friendly() || G.paid) return { coins: 0, got }; G.paid = true; if (rk) Wallet.rated(rk.elo, winner < 0 ? .5 : won ? 1 : 0);
    if (G.ply < (cfg.opp === 'net' ? 10 : 2)) return { coins: 0, got }; const was = stage ? Wallet.me.stars[stage.i] || 0 : 0, now = got.filter(Boolean).length, base = stage ? stage.reward : rk ? 0 : [60, 100, 150, 220, 320][lvl()]; let n = Math.round(won ? base * (was ? .35 : 1) : base * (winner < 0 ? .4 : .3)); if (stage && now > was) { n += stage.perStar * (now - was); Wallet.me.stars[stage.i] = now; }
    if (!watching() || cfg.opp === 'net') { let s = G.base.side; for (const l of G.log.slice(-G.rec.length)) { if ((l.r === 'won' && s === cfg.side) || (l.r === 'lost' && s !== cfg.side)) n += stage ? stage.perWin : 10; s ^= 1; } } if (stage) n = Ascend.gain(n); const gems = stage ? won && !was && stage.boss ? stage.k === 99 ? 10 : 2 : 0 : !won ? 0 : rk ? 2 : lvl() > 2 ? 1 : 0; if (rk) n = 0; /* ranked pays in rating and gems, never gold */ Wallet.earn(n, gems); return { coins: n, gems, got };
  }
  async function cheer(f, run) { f.want = 1; for (let i = 0; i < 6 && run === G.run; i++) { await wait(Math.random() * .3); await tween(.45, (e, p) => { f.root.position.y = Math.sin(p * Math.PI) * .35; }); } }

  /* ---------- selecting and moving ---------- */
  const ray = new THREE.Raycaster(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hitV = new THREE.Vector3();
  function squareAt(x, y) {
    ray.setFromCamera(new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), camera);
    if (view === 'camp' && campSel >= 0 && ray.ray.intersectPlane(plane, hitV)) { const f = Math.floor(hitV.x + 4), r = Math.floor(4 - hitV.z); if (f >= 0 && f < 8 && r >= 0 && r < ROWS && !Wallet.me.field[r * 8 + f]) return r * 16 + f; } // marked squares win over pieces standing in front of them
    const h = ray.intersectObjects(pieces.children, true)[0];
    if (h) { let o = h.object; while (o.parent !== pieces) o = o.parent; if (o.userData.sq !== undefined) return o.userData.sq; for (const [s, f] of G.figs) if (f.root === o) return s; }
    if (!ray.ray.intersectPlane(plane, hitV)) return -1; const f = Math.floor(hitV.x + 4), r = Math.floor(4 - hitV.z); return f < 0 || f > 7 || r < 0 || r > 7 ? -1 : r * 16 + f;
  }
  function choose(s) {
    if (premovable()) return preChoose(s); if (view !== 'play' || G.busy || G.over || s < 0) return; if (tut && !lessonLets(s)) return Sound.play('bad');
    if (G.sel >= 0) {
      const l = G.moves.filter(m => Chess.from(m) === G.sel && Chess.to(m) === s);
      if (l.length > 1) { const S = G.S.side; return dialog('Promote your pawn', [], [5, 4, 3, 2].map(p => [LOADOUT[p].name, () => play(l.find(m => Chess.promo(m) === p)), GLYPH[p]]), 'promo'); }
      if (l.length) return void play(l[0]);
    }
    const p = G.S.b[s], own = p && p !== WALL && p >> 3 === G.S.side; const was = G.figs.get(G.sel); if (was) was.want = 0;
    if (own && s !== G.sel) { G.sel = s; G.figs.get(s).want = 1; Sound.play('pick'); if (!G.moves.some(m => Chess.from(m) === s)) Sound.play('bad'); card(s); } else { if (p && !own && G.sel >= 0) Sound.play('bad'); G.sel = -1; hideCard(); }
    drawMarks();
  }
  let ptr = new Map(), drag = 0, pinch = 0, hov = null;
  const cv = $('#scene');
  cv.addEventListener('contextmenu', e => e.preventDefault());
  cv.addEventListener('pointerdown', e => {
    Sound.wake(); cv.focus({ preventScroll: true });
    if (arena.on) return; // the arena listens to the mouse itself
    ptr.set(e.pointerId, [e.clientX, e.clientY, squareAt(e.clientX, e.clientY)]); drag = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {}
  });
  /* On the board the left button picks pieces and the right one turns the view. A finger does both. */
  const onBoard = () => view === 'play' || view === 'camp';
  cv.addEventListener('pointermove', e => {
    const p = ptr.get(e.pointerId); if (!p) { hov = [e.clientX, e.clientY]; return; } if (e.pointerType === 'mouse' && onBoard() && !(e.buttons & 2)) return;
    const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; drag += Math.abs(dx) + Math.abs(dy);
    if (ptr.size === 2) { const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) orbit.zoom = Math.max(.55, Math.min(1.7, orbit.zoom * pinch / d)); pinch = d; }
    else if (drag > 7 && view !== 'menu') { orbit.gy -= dx * .0065; orbit.gp = Math.max(.22, Math.min(1.5, orbit.gp + dy * .005)); }
  });
  const up = e => { if (ptr.has(e.pointerId) && onBoard() && ptr.get(e.pointerId)[2] !== squareAt(e.clientX, e.clientY)) drag = Math.max(drag, 8); /* let go over another square: not a click */ if (e.type === 'pointerup' && e.button === 2) { ptr.delete(e.pointerId); if (drag < 8) preClear(); return; } if (ptr.delete(e.pointerId) && e.type === 'pointerup' && drag < 8 && !ptr.size && view === 'map') { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); const i = map.pick(ray); if (i >= 0) walk(i); } else if (e.type === 'pointerup' && view === 'spring' && drag < 8 && !ptr.size) { ray.setFromCamera(new THREE.Vector2(e.clientX / innerWidth * 2 - 1, 1 - e.clientY / innerHeight * 2), camera); spring.pick(ray); } else if (e.type === 'pointerup' && drag < 8 && !ptr.size && view === 'camp') { G.cur = -1; campPick(squareAt(e.clientX, e.clientY)); } else if (e.type === 'pointerup' && drag < 8 && !ptr.size && view === 'play') { G.cur = -1; choose(squareAt(e.clientX, e.clientY)); } if (ptr.size < 2) pinch = 0; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', () => hov = null);
  cv.addEventListener('wheel', e => { e.preventDefault(); orbit.zoom = Math.max(.55, Math.min(1.7, orbit.zoom * Math.exp(e.deltaY * .001))); }, { passive: false });
  addEventListener('keydown', e => {
    Sound.wake();
    if (e.code === 'Escape') { if (!$('#dialog').hidden) return; if (view === 'play' && !arena.on && (G.pre.length || G.psel >= 0)) { preClear(); return; } if (arena.on && arena.live) pause(); else if (view === 'play' && G.sel >= 0) choose(G.sel); return; }
    if (arena.on || (view !== 'play' && view !== 'camp') || document.activeElement !== cv || !$('#dialog').hidden) return;
    const st = { ArrowUp: [0, 1], ArrowDown: [0, -1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[e.code];
    if (st) { e.preventDefault(); const f = Math.cos(orbit.yaw) < 0 ? -1 : 1; if (G.cur < 0) G.cur = f > 0 ? 0x14 : 0x64; else { const n = G.cur + f * (st[0] + st[1] * 16); if (!(n & 0x88)) G.cur = n; } drawMarks(); if (G.sel >= 0) card(G.cur); }
    else if ((e.code === 'Enter' || e.code === 'Space') && G.cur >= 0) { e.preventDefault(); view === 'camp' ? campPick(G.cur) : choose(G.cur); }
  });
  let lastHov = -2;
  function hover() {
    if (view === 'camp' && hov && !ptr.size) { const s = squareAt(...hov), p = s >= 0 ? G.S.b[s] : 0; cv.style.cursor = (p && p < WALL) || (campSel >= 0 && s >= 0 && s >> 4 < ROWS) ? 'pointer' : ''; return; }
    if (hov && !ptr.size && premovable()) { const s = squareAt(...hov), p = s >= 0 ? preBoard()[s] : 0; lastHov = -3; cv.style.cursor = (p && p !== WALL && p >> 3 === cfg.side) || (G.psel >= 0 && s >= 0 && preMoves(G.psel).includes(s)) ? 'pointer' : ''; return; }
    if (!hov || view !== 'play' || arena.on || G.busy || ptr.size) { if (lastHov !== -2) { lastHov = -2; cv.style.cursor = ''; } return; }
    const s = squareAt(...hov); if (s === lastHov) return; lastHov = s; const p = s >= 0 ? G.S.b[s] : 0, tgt = G.sel >= 0 && G.moves.some(m => Chess.from(m) === G.sel && Chess.to(m) === s); cv.style.cursor = tgt || (p && p !== WALL && p >> 3 === G.S.side) ? 'pointer' : '';
    if (tgt && p) card(s); else if (G.sel >= 0) card(G.sel); else if (p) card(s); else if (s === G.S.flag && s > 0) flagCard(); else hideCard();
  }

  /* ---------- HUD ---------- */
  const ic = k => art({ list: 'scroll', undo: 'undo', cam: 'cam', season: 'leaf', sound: 'sound', mute: 'mute', music: 'music', nomusic: 'nomusic', menu: 'gear' }[k]);
  $$('[data-art]').forEach(b => b.insertAdjacentHTML('afterbegin', art(b.dataset.art))); $$('[data-medal]').forEach(b => b.insertAdjacentHTML('afterbegin', `<i class="nd md">${art(b.dataset.medal)}</i>`));
  $('#tools').innerHTML = [['log', 'list', 'Moves', 'narrow'], ['undo', 'undo', 'Undo'], ['cam', 'cam', 'Reset view'], ['season', 'season', 'Season'], ['snd', 'sound', 'Sound'], ['mus', 'music', 'Music'], ['menu', 'menu', 'Menu']].map(([id, i, t, c]) => `<button type="button" id="t-${id}" class="${c || ''}" title="${t}" aria-label="${t}">${ic(i)}<span>${t}</span></button>`).join('');
  const stat = (n, a, max, b = a, u = '') => `<div class="stat"><span>${n}</span><i style="--v:${(a / max).toFixed(3)};--w:${(b / max).toFixed(3)}"></i><em>${Math.round(a)}${Math.round(b) > Math.round(a) ? ` <b>+${Math.round(b) - Math.round(a)}</b>` : ''}</em></div>`;
  const stats = (s, n = s) => stat('Health', s.hp, 330, n.hp) + stat('Damage', dps(s.gun), 125, dps(n.gun)) + (s.arm > .004 ? stat('Armor', s.arm * 100, 45, (n.arm || 0) * 100) : '') + stat('Speed', s.spd * 10, 85) + stat('Bullet speed', s.gun.speed, 140); // n: the same piece one level up
  const lvOf = p => TROOPS[p >> 3]?.[p & 7] || 1, tagLv = p => levelOf(lvOf(p)) > 1 ? ` <small>Level ${levelOf(lvOf(p))}</small>` : '';
  function card(s) {
    const p = G.S.b[s], c = $('#card'); if (!p) return; if (p === WALL) { c.innerHTML = '<h2>Blocked square</h2><p>Nothing can stop here or slide through. Knights jump over it.</p>'; c.hidden = false; return; } const n = courtOf(G.S.b, p >> 3), L = troop(p & 7, lvOf(p), n), a = G.sel >= 0 ? G.S.b[G.sel] : 0;
    if (a && s !== G.sel && G.moves.some(m => Chess.from(m) === G.sel && Chess.to(m) === s)) { const A = LOADOUT[a & 7], o = Math.round(oddsOf(a >> 3, a & 7, p & 7) * 100); c.innerHTML = `<h2>${A.name} against ${L.name}</h2><p>Chance to win if you are evenly matched</p><div class="odds ${a >> 3 ? 'flip' : ''}"><span style="width:${Math.max(16, Math.min(84, o))}%">${o}%</span><span>${100 - o}%</span></div>`; }
    else c.innerHTML = `<h2>${L.name}${tagLv(p)}</h2><p>${L.gun.name}</p>${stats(L)}${L.court ? `<p class="court">Stronger for each of the ${L.court} ${L.court > 1 ? 'pieces' : 'piece'} still standing with it. Clear them first and it weakens.</p>` : ''}${s === G.S.flag && s > 0 && stage?.goal.k === 'flag' ? `<p class="court">On the flag square. ${flagLine()}</p>` : ''}`;
    c.hidden = false;
  }
  const flagLine = () => { const n = stage.goal.n; return G.S.open & 2 ? 'The flag is yours. Now take their king.' : holder() === 0 ? `Your piece is holding it: ${G.hold} of ${n}.` : `${holder() === 1 ? 'They are standing on it' : 'Nobody is on it'}: 0 of ${n}.`; };
  function flagCard() { if (stage?.goal.k !== 'flag') return; const c = $('#card'); c.innerHTML = `<h2>Flag square</h2><p>Keep any piece here. After each of their moves you score 1 if you are still on it, or go back to 0 if you are not. At ${stage.goal.n} in a row, their king opens to attack from anywhere.</p><p class="court">${flagLine()}</p>`; c.hidden = false; }
  $('#mission').onclick = e => { if (stage && e.target.closest('button')) { $('#news').hidden = true; dialog(goalText(stage)[0], [brief(stage).replace(/^<p class="aim">.*?<\/p>/, '')], [['Got it', null]]); } };
  function hideCard() { $('#card').hidden = true; }
  function hud() {
    const near = cfg.opp === 'two' ? 0 : cfg.side;
    [[0, near], [1, near ^ 1]].forEach(([i, t]) => { const p = $('#plate' + i), lost = G.dead[t ^ 1].slice().sort((a, b) => b - a); p.dataset.team = t; p.classList.toggle('turn', !G.over && G.S.side === t); p.innerHTML = `<b>${GLYPH[6]}</b><strong>${esc(nameOf(t))}${t === cfg.side && cfg.opp !== 'two' && Wallet.me.asc.n ? ` <em class="asc" title="Ascension ${Wallet.me.asc.n}">${ROMAN(Wallet.me.asc.n)}</em>` : ''}</strong><small>${lost.length ? lost.map(x => `<i>${GLYPH[x]}</i>`).join('') : stage ? t === cfg.side ? esc(stage.n) : `Level ${stage.lv} troops` : rk ? `${rankOf(t === cfg.side ? Wallet.me.elo : rk.elo).name}, ${t === cfg.side ? Wallet.me.elo : rk.elo}` : TEAM[t].name}</small>`; });
    const ms = $('#mission'); ms.hidden = !stage || !!stage.tut; if (stage) { const a = G.over ? { say: '' } : G.S.open & 2 ? { say: 'done, now take the king' } : aim(); ms.innerHTML = `${goalIcon(stage.goal.k)}<div><b>${goalText(stage)[0]}${a.say ? ` <em>${a.say}</em>` : ''}</b>${stage.mod ? `<small>In fights: ${MODS[stage.mod].n.toLowerCase()}</small>` : ''}</div><button type="button" aria-label="How this goal works" title="How this goal works">?</button>`; }
    const st = $('#status'), chk = Chess.inCheck(G.S), exp = !G.over && G.S.k[G.S.side ^ 1] >= 0 && (Chess.inCheck(G.S, G.S.side ^ 1) || !!(G.S.open >> (G.S.side ^ 1) & 1) || lone(G.S.side ^ 1)), me = mine(G.S.side);
    st.classList.toggle('hot', !G.over && (chk || exp));
    st.textContent = G.over ? G.over.why : exp && me ? 'Their king is exposed. Strike!' : exp ? 'Your king is exposed' : chk ? (cfg.opp === 'two' ? TEAM[G.S.side].name + ' is in check' : me ? 'You are in check' : foe() + ' is in check') : cfg.opp === 'two' ? TEAM[G.S.side].name + ' to move' : me ? 'Your move' : cfg.opp === 'net' ? foe() + ' to move' : foe() + ' is thinking…';
    const ol = $('#log ol'), n = G.log.length; let h = ''; for (let i = 0; i < n; i += 2) h += `<li><i>${i / 2 + 1}</i>${[G.log[i], G.log[i + 1]].map(l => l ? `<span class="${l.r}">${l.s}</span>` : '<span></span>').join('')}</li>`; ol.innerHTML = h || '<p>No moves yet</p>'; ol.scrollTop = 1e6;
    $('#t-undo').hidden = cfg.opp === 'net' || (!!stage && !spring.undoCard()) || !!rk; $('#t-season').hidden = !!stage; $('#t-undo').disabled = stage?.sp ? !spring.mayUndo() : !G.hist.length || (G.busy && !G.over);
  }
  function undo() {
    if (stage?.sp) return spring.undo();
    if (cfg.opp === 'net' || stage || rk || !G.hist.length || (G.busy && !G.over)) return; G.fair = false; G.run++; G.pre = []; G.psel = -1; tweens.length = 0; let s; do s = G.hist.pop(); while (cfg.opp === 'ai' && s.S.side !== cfg.side && G.hist.length); load(s); G.over = null; G.busy = false; orbit.push = 0; orbit.gt.set(0, .1, 0); hideCard(); sync(); save(); season(); turn();
  }
  $('#t-undo').onclick = undo; $('#t-cam').onclick = () => { orbit.gp = .7; orbit.zoom = 1; frameSide(); }; $('#t-log').onclick = () => $('#log').classList.toggle('open');
  $('#t-season').onclick = () => { cfg.season = SEASON_KEYS[(SEASON_KEYS.indexOf(world.season) + 1) % 4]; store.set('cfg', cfg); season(); form(); };
  const mute = () => { Sound.on = cfg.sound; $('#t-snd').innerHTML = ic(cfg.sound ? 'sound' : 'mute') + '<span>Sound</span>'; }; $('#t-snd').onclick = () => { cfg.sound = !cfg.sound; store.set('cfg', cfg); mute(); Sound.play('pick'); };
  const tune = () => { Music.toggle(cfg.music); $('#t-mus').innerHTML = ic(cfg.music ? 'music' : 'nomusic') + '<span>Music</span>'; }; $('#t-mus').onclick = () => { cfg.music = !cfg.music; store.set('cfg', cfg); tune(); }; tune();
  $('#t-menu').onclick = quit;
  $('#watch').onclick = () => { arena.fast = arena.fast === 1 ? 3 : 1; $('#fast').textContent = arena.fast === 1 ? 'Speed up' : 'Normal speed'; };
  const CONTROLS = () => `<ul id="ctl"><li><b>Move</b> with ${Keys.walk()}.</li><li><b>Aim</b> with the mouse${Object.keys(LOOKKEYS).every(c => Keys.map[c] === LOOKKEYS[c]) ? ', or the arrow keys' : ''}. On a phone, drag the picture.</li><li><b>Shoot</b> with ${Keys.say('fire')}. In the campaign, each click is one shot until you buy auto fire in that piece\u2019s upgrade tree. Bullets go exactly where you point, and take a moment to get there.</li><li><b>Look through your sight</b> with ${Keys.say('scope')}. ${arena.toggle ? 'Press once to raise it and again to lower it.' : 'It stays up while you hold.'} It steadies your shots but slows your steps. Better scopes are in each piece\u2019s upgrade tree.</li><li><b>Dash</b> with ${Keys.say('dash')}. Bullets pass through you while you dash.</li><li><b>Lean</b> left with ${Keys.say('leanl')} and right with ${Keys.say('leanr')}. ${arena.leantap ? 'Press once to lean and again to stand up.' : 'You lean while you hold.'} On a phone, tap the lean buttons. You can see and shoot round the edge of cover while only your head and shoulders show, but you walk slower.</li><li><b>Special abilities</b> with ${Keys.say('use1')}, ${Keys.say('use2')} and ${Keys.say('use3')}, in the campaign. A troop has its first from the start and learns the others in its upgrade tree. They start empty: some charge when you hit the enemy, others while you stay close.</li><li><b>Climb</b> by walking up stairs or straight into a ladder. Shots from above do 15% more damage.</li></ul><p>Hits to the head do half as much damage again. The yellow arrow points to an enemy behind you. Step behind cover to break their aim.</p>`;
  const pick2 = (name, t, on, a, b) => `<fieldset><legend>${t}</legend><div class="seg">${[[0, a], [1, b]].map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${+on === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`;
  /* The most frames drawn in a second. 0: as many as the screen can show. */
  const RATES = [30, 45, 60, 75, 90, 120, 144, 165, 240, 0], rateName = r => r ? r + ' FPS' : 'Unlimited', rateAt = () => Math.max(0, RATES.indexOf(cfg.fps || 0));
  const sensBox = () => `${TOUCH ? '' : `<button type="button" id="tokeys">Change keys</button>${pick2('leanhow', 'Leaning', arena.leantap, 'Hold', 'Toggle')}${pick2('scopehow', 'Scope', arena.toggle, 'Hold', 'Toggle')}`}<label class="field sens">Aim speed<input type="range" id="sens" min=".3" max="3" step=".1" value="${arena.sens}"></label><label class="field sens">Frame rate limit: <span id="fpsnow">${rateName(RATES[rateAt()])}</span><input type="range" id="fps" min="0" max="${RATES.length - 1}" step="1" value="${rateAt()}" aria-valuetext="${rateName(RATES[rateAt()])}"><small>Your screen's refresh rate is the most you will see. A lower limit saves battery and heat.</small></label><label class="check"><input type="checkbox" id="showreplay" ${arena.replays ? 'checked' : ''}> Show the kill replay after a fight</label><label class="check"><input type="checkbox" id="showfps" ${cfg.showfps ? 'checked' : ''}> Show an FPS counter</label>`;
  const settings = () => dialog('Settings', [`<div id="opts">${sensBox()}</div>`], [['Done', null]]);
  /* The key screen, and back to wherever it was opened from. A fight online goes on meanwhile, so it may be over by then. */
  function keyScreen() { const fight = arena.on; arena.release(); dialog('Change keys', ['<div id="keybox"></div>'], [['Done', () => { Keys.stop(); if (!fight) settings(); else if (arena.on) pause(); }]]); Keys.open($('#keybox')); }
  Keys.load(cfg.keys); Keys.changed = () => { cfg.keys = JSON.stringify(Keys.set) === JSON.stringify(KEYSET) ? null : Keys.set; store.set('cfg', cfg); arena.release(); if (tut) $('#coach p').textContent = said((tut.camp ? SHOPSTEPS : STEPS)[tut.n]); };
  function pause() { arena.unlock(); if (net) return dialog('Online fights keep going', [CONTROLS(), sensBox()], [['Back to the fight', null], ['Resign', quit]]); arena.paused = true; arena.release(); if (sparring) return dialog('Paused', [CONTROLS() + sensBox()], [['Resume', () => { arena.paused = false; arena.lock(); }], runStop ? ['Give up', runStop] : ['Stop practising', () => endSpar()]]); dialog('Paused', [arena.mode === 'one' ? CONTROLS() + sensBox() : 'The duel is waiting for you.'], [['Resume', () => { arena.paused = false; arena.lock(); }], rk ? ['Resign the game', () => { arena.paused = false; halt(); finish('You resigned', cfg.side ^ 1); }] : [stage?.sp ? 'Leave to the map' : 'Leave to menu', () => { const at = stage?.sp; G.hist.length && load(G.hist.pop()); save(); if (at) spring.open(at); else show('menu'); }]]); }
  /* A rated game left unfinished has to be settled before another one starts. */
  const guard = f => Wallet.me.pend ? dialog('Give up your ranked game?', ['<p>You have a ranked game you have not finished. Starting another game counts it as a loss.</p>'], [['Go back', null], ['Give it up', () => { Wallet.rated(Wallet.me.pend, 0); if (store.get('game')?.rk) store.set('game', null); ses.set(null); if (view === 'rank') rankDraw(); f(); }]]) : f();
  $('#pause').onclick = pause; arena.onunlock = () => { if ($('#dialog').hidden) pause(); };
  $('#dbody').addEventListener('input', e => { if (e.target.id === 'fps') { cfg.fps = RATES[+e.target.value] || 0; due = 0; store.set('cfg', cfg); $('#fpsnow').textContent = rateName(cfg.fps); e.target.setAttribute('aria-valuetext', rateName(cfg.fps)); } if (e.target.id === 'sens') { arena.sens = cfg.sens = +e.target.value; store.set('cfg', cfg); } if (e.target.name === 'scopehow' || e.target.name === 'leanhow') { const on = e.target.value === '1'; if (e.target.name === 'scopehow') { arena.toggle = on; cfg.hold = !on; } else arena.leantap = cfg.leantap = on; arena.release(); store.set('cfg', cfg); if ($('#ctl')) $('#ctl').outerHTML = CONTROLS().match(/^<ul[^]*?<\/ul>/)[0]; } if (e.target.id === 'showfps') { cfg.showfps = e.target.checked; store.set('cfg', cfg); meter(); } if (e.target.id === 'showreplay') { arena.replays = cfg.replay = e.target.checked; store.set('cfg', cfg); } }); arena.replays = cfg.replay ?? !CALM; arena.sens = +cfg.sens || 1; arena.toggle = !cfg.hold; arena.leantap = !!cfg.leantap;
  $('#dbody').addEventListener('click', e => { if (e.target.closest('#tokeys')) keyScreen(); }); $('#toset').onclick = settings;

  let dlgBack = null;
  function dialog(title, body, btns, cls = '') {
    dlgBack = document.activeElement; $('#dtitle').textContent = title; $('#dbody').innerHTML = body.join(''); const r = $('#dbtns'); r.className = 'row ' + cls; r.textContent = '';
    btns.forEach(([t, f, g], i) => { const b = document.createElement('button'); b.type = 'button'; if (g) { const x = document.createElement('i'); x.textContent = g; b.append(x); } b.append(t); if (!i) b.className = 'main'; b.onclick = () => { $('#dialog').hidden = true; (arena.on ? cv : dlgBack)?.focus?.(); f?.(); }; r.append(b); });
    $('#dialog').hidden = false; r.firstChild.focus({ preventScroll: true }); $('#dialog .body').scrollTop = 0;
  }

  /* ---------- menu ---------- */
  const FORM = [
    ['opp', 'Opponent', [['ai', 'Computer'], ['two', TOUCH ? 'Same screen' : 'Same keyboard']]],
    ['level', 'Computer level', LEVELS.map((l, i) => [i, l.n])],
    ['side', 'You play', [[0, 'Ivory, first'], [1, 'Ebony, second']]],
    ['season', 'Season', [['cycle', 'Changing'], ...SEASON_KEYS.map(k => [k, SEASONS[k].label])]],
    ['duel', 'Duels', [['fight', 'Fight them yourself'], ['watch', 'Watch them play out']]]];
  function form() {
    $('#setup').innerHTML = FORM.filter(([k]) => cfg.opp === 'ai' || (k !== 'level' && k !== 'side' && (k !== 'duel' || cfg.opp === 'two'))).map(([k, t, o]) => `<fieldset><legend>${t}</legend><div class="seg">${o.map(([v, l]) => `<label><input type="radio" id="f-${k}-${v}" name="${k}" value="${v}" ${String(cfg[k]) === String(v) ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></fieldset>`).join('');
    $('#leveltext').textContent = cfg.opp === 'ai' ? LEVELS[cfg.level].t : TOUCH ? 'Pass the screen between turns. Duels play out on their own.' : 'Both players share the keyboard. The board turns to face whoever is moving.';
  }
  $('#setup').addEventListener('submit', e => e.preventDefault());
  $('#setup').addEventListener('change', e => { const k = e.target.name, v = e.target.value; cfg[k] = k === 'level' || k === 'side' ? +v : v; if (k in cfg.q) cfg.q[k] = cfg[k]; store.set('cfg', cfg); form(); $('#' + e.target.id)?.focus(); if (k === 'season') season(); });
  $('#play').onclick = () => { Sound.wake(); guard(() => begin()); }; $('#toquick').onclick = () => { Sound.wake(); show('quick'); }; $('#quickback').onclick = () => show('menu');
  $('#toonline').onclick = () => { Sound.wake(); guard(() => { show('online'); openLobby(); }); }; $('#torank').onclick = () => { Sound.wake(); show('rank'); }; $('#tomap').onclick = () => { Sound.wake(); if (!Wallet.me.tut && !Wallet.me.stars.length) dialog('First time here?', ['<p>The tutorial takes about two minutes. It covers taking a piece, winning a gunfight and spending gold.</p>'], [['Start the tutorial', lesson], ['Skip it', () => { Wallet.me.tut = 1; Wallet.save(); openMap(); }]]); else openMap(); }; $('#totut').onclick = () => { Sound.wake(); guard(lesson); }; $('#resume').onclick = () => { Sound.wake(); const g = store.get('game'); if (g) begin(g); };
  $('#tohelp').onclick = () => dialog('How to play', ['<p>Normal chess rules, with one change: capturing starts a gunfight. The more a piece is worth, the better its gun. If the attacker wins, the capture goes through. If the defender wins, it stays and the attacker is removed. Attacking gives a small edge: ' + Math.round(ATTACK * 100) + '% more damage in that fight.</p><p style="margin:10px 0">The only way to win is to take the enemy king in a fight. Checkmate traps the king but does not end the game. Once a king has no army left, any piece can attack it from anywhere. The king has the strongest gun on the board, but a king that attacks can still lose.</p><p style="margin-bottom:10px"><b>Campaign:</b> 100 levels in each of the four seasons, then 100 more in hell. You start with three pawns and a king. After every level there is a shop round, where gold buys more pieces or improves the ones you have. Every kind of piece has its own upgrade tree. Attack, Skill and Guard climb side by side and join for one last upgrade, and the square ones teach abilities. A piece looks grander at levels 10, 30, 60 and 100. A king is stronger for every piece still standing with it. Every level has its own goal, shown at the top of the board. Reaching it opens the enemy king to attack from anywhere. <b>Flag squares:</b> in some levels one square in the middle has a gold frame and a flag. Put any piece on it and stay. After each enemy move you score 1 if your piece is still there, and drop back to 0 if it is not. Three in a row opens their king. The count is shown at the top of the board. Gems are rarer and buy looks in the shop. Every kind of piece also has a second weapon to buy, with a tree of its own. Every tenth level is held by a boss king with special moves. After 100 levels you can ascend: the campaign starts over, and you get crowns for blessings that last for good. All of that counts in the campaign only. <b>Challenges:</b> a new level every day, an endless run of fights, and the boss kings one on one. <b>In the hall:</b> shoot down a chandelier to crush whoever is under it, stay off the trapdoors, and keep out of fire. <b>Ranked:</b> even games that move your rating, from Copper V to Champion.</p><p style="margin-bottom:10px">On the board, click a piece and then a square. Hold the right mouse button and drag to turn the view, and scroll to zoom. On a phone, drag with one finger and pinch with two. While the other side thinks, click moves of your own to line them up. A right click clears them.</p>', CONTROLS()], [['Got it', null]]);
  function show(v) {
    if (v !== 'arm') trying = false; if (Spring.on && !['spring', 'arm', 'camp', 'play'].includes(v)) Spring.leave();
    if (tut && !(v === 'play' || v === 'camp' || (v === 'arm' && tut.camp))) lessonStop(); for (const k in PREVIEW) delete PREVIEW[k];
    if (v === 'menu' || v === 'map' || v === 'rank' || v === 'camp' || v === 'trials' || v === 'spring') {
      dropNet(); seek = null; if (cfg.opp === 'net' || stage || view === 'camp') G.over = G.over || {}; if (v === 'camp') { cfg.opp = 'ai'; cfg.side = 0; } G.run++; arena.close(); tweens.length = 0; $('#wipe').classList.remove('on'); stage = rk = null; board(); G.busy = true; G.sel = -1; hideCard(); orbit.push = 0; orbit.gt.set(0, .1, 0); if (!G.S || G.over) load({ S: Chess.pack(Chess.start()), log: [], dead: [[], []], seen: {}, last: null, ply: 0 }); G.over = null; view = v; dress(); sync(); $('#log').classList.remove('open');
      if (v === 'menu') { const g = store.get('game'), M = Wallet.me, at = Math.min(499, M.stars.length); $('#menucoins').textContent = M.gems; $('#menugold').textContent = M.coins; $('#tospring small').textContent = spring.line(); $('#resume').hidden = !g?.now?.log?.length && !(g?.rk && M.pend); $('#resume small').textContent = !g ? '' : g.daily ? 'Daily challenge' : STAGES[g.stage] ? `${levelTag(g.stage)}: ${STAGES[g.stage].n}` : g.rk ? `Ranked game against ${g.rk.n}` : g.cfg?.opp === 'two' ? 'Two players' : `Quick game against ${LEVELS[g.cfg?.level]?.n || 'the computer'}`; $('#tomap small').textContent = M.stars.length > 499 ? 'All 500 levels cleared' : `${levelTag(at)}: ${STAGES[at].n}`; $('#torank small').textContent = `${rankOf(M.elo).name}, rating ${M.elo}`; $('#torank span').innerHTML = badge(M.elo, 46); $('#toawards small').textContent = `${M.got.length} of ${ALLAWARDS.length}`; { const s = Trials.today, n = Trials.streak; $('#totrials small').textContent = s === 2 ? `Daily won. ${n} ${n > 1 ? 'days' : 'day'} in a row` : s === 3 ? 'Daily, endless and boss fights' : n ? `Daily waiting. Keep your ${n}-day streak` : 'A new daily is waiting'; } $('#toaccount').dataset.cloud = Wallet.cloud; const due = Ascend.due; $('#toascend').classList.toggle('ready', due > 0); $('#toascend small').textContent = M.asc.c ? `${M.asc.c} ${M.asc.c > 1 ? 'crowns' : 'crown'} to spend` : due ? 'Ready' : M.asc.n ? `Ascension ${ROMAN(M.asc.n)}` : `${Ascend.cleared} of ${Ascend.FROM} levels`; }
    }
    if (v === 'quick') { Object.assign(cfg, cfg.q); form(); } for (const k of ['quick', 'map', 'spring', 'rank', 'camp', 'awards', 'ascend', 'account', 'trials']) $('#' + k).hidden = v !== k; if (v === 'trials') trials.draw(); if (v === 'account') { $('#codebox').hidden = true; $('#accsay').textContent = ''; $('#codein input').value = ''; accountDraw(); } if (v === 'menu' && Wallet.other) clash(); if (v === 'awards') awardsDraw(); if (v === 'ascend') ascendDraw(); Awards.check(); if (map) map.g.visible = v === 'map'; spring.vis(v === 'spring'); if (v !== 'map' && v !== 'spring' && v !== 'arm' && (view === 'map' || view === 'spring')) season(); if (v === 'rank') { netUi(false); rankDraw(true); }
    if (v !== 'play') { G.pre = []; G.psel = -1; } view = v; document.body.dataset.view = v; $('#arm').hidden = v !== 'arm'; $('#shop').hidden = v !== 'shop'; $('#online').hidden = v !== 'online'; if (v === 'play') { board(); cv.focus({ preventScroll: true }); } if (v === 'arm' || v === 'shop') { world.focus(ARENA, 14); world.inside = true; world.setHall(-1, 0); armTeam = 0; dress(); if (v === 'shop') pickItem(shopK, Wallet.worn(shopK, armT)); else armShow(armT); } else if (armF) { scene.remove(armF.root); armF = null; } marks.clear(); resize();
  }

  /* ---------- armoury ---------- */
  let armPull = 0, armF = null, armT = 1, armTeam = 0, burst = 0, armKo = 0; const armS = { mode: 'idle', mt: 0, vx: 0, vz: 0, a: 0, kick: 0, hurt: 0, cool: 0, firing: false, s: LOADOUT[1] };
  let armBack = () => show('menu'); $('#toarm').onclick = () => { Sound.wake(); armBack = () => show('menu'); show('arm'); }; $('#armback').onclick = () => armBack();

  function openTroops(at, t = armT) { armBack = () => openCamp(at); armT = t; show('arm'); }
  /* The four upgrades: an icon for each, what a level is worth, and what to say after buying one. */
  /* Looking at a second weapon before paying for it: the figure holds it, and its whole tree can be read. Nothing here touches the save. */
  let trying = false; const peeking = t => trying && !Wallet.me.arms[t], treeOf = t => peeking(t) ? grown(t + ALT) : Wallet.me.troops[t], forceOf = t => peeking(t) ? { ...Ascend.force(t), k: undefined, x: undefined, ...grown(t + ALT) } : Ascend.force(t), stepPrice = (t, id) => peeking(t) ? Ascend.price(stepCost(t + ALT, id, 0)) : Wallet.price(t, id);
  const K = t => keyOf(t, treeOf(t)), nodeName = (t, q) => q.ab < 0 ? K(t) > ALT ? ALTNODE[q.id][0] : q.n : SKILLS[K(t)][TEACH[K(t)][q.ab]].n, nodeIcon = (t, q) => art(q.ab < 0 ? K(t) > ALT ? ALTNODE[q.id][1] : q.icon : abIcon(SKILLS[K(t)][TEACH[K(t)][q.ab]])), short = p => p < 1000 ? p : p < 10000 ? +(p / 1000).toFixed(1) + 'k' : Math.round(p / 1000) + 'k';
  let armNode = 'A1'; // the circle whose details are shown
  const after = (t, id, was) => { const q = Wallet.me.troops[t], N = NODE[id], full = q.n[id] === N.ranks, got = full && N.ab >= 0, st = stageOf(q), up = st > stageOf(was); return { grand: got || up, say: `${got ? `New ability: ${nodeName(t, N)}.` : `${LOADOUT[t].name} is now level ${levelOf(q)}.`}${up ? ` New look: ${lookName(Wallet.me.eq.set, t, st - 1).toLowerCase()}.` : ''}` }; };
  /* Scopes: one circle in the tree, and a list on its card. The one picked there shows on the gun, and can be tried in a practice fight before it is bought. */
  let scopeI = 'iron';
  function scopeCard(t) {
    const on = Wallet.worn('sight', t), it = SHOP.sight.items[scopeI], have = Wallet.has('sight', scopeI, t), p = Wallet.tagged('sight', scopeI, t), foc = document.activeElement?.dataset?.sc;
    $('#armcard').innerHTML = `<h3>${it.n}</h3><div class="scopes" role="group" aria-label="Scopes">${Object.entries(SHOP.sight.items).map(([i, o]) => `<button type="button" data-sc="${i}" class="${i === on ? 'on' : Wallet.has('sight', i, t) ? '' : 'buy'}" aria-pressed="${i === scopeI}" aria-label="${o.n}, ${i === on ? 'in use' : Wallet.has('sight', i, t) ? 'owned' : Wallet.tagged('sight', i, t) + ' gold'}">${sightIcon(i)}<em>${SIGHTS[i].zoom}x</em></button>`).join('')}</div><p>${it.t}</p><p class="cost">${scopeI === on ? 'In use' : have ? 'Owned' : `<i class="coin"></i>${p}`}</p>`;
    if (foc) $(`#armcard [data-sc="${foc}"]`)?.focus({ preventScroll: true }); const b = $('#armbuy'); b.disabled = scopeI === on; b.textContent = scopeI === on ? 'In use' : have ? 'Fit it' : 'Buy'; b.classList.toggle('poor', !have && !Wallet.can(p));
  }
  function scopeBuy() {
    const t = armT, p = Wallet.tagged('sight', scopeI, t); let say = `Your ${LOADOUT[t].name.toLowerCase()} now uses it.`; if (scopeI === Wallet.worn('sight', t)) return; if (Wallet.has('sight', scopeI, t)) { Wallet.equip('sight', scopeI, t); Sound.play('place'); } else if (Wallet.buy('sight', scopeI, t)) { Sound.play('coin'); say = 'Bought and fitted. You can swap scopes here any time.'; } else { Sound.play('bad'); $('#armsay').textContent = `You need ${p - Wallet.me.coins} more gold.`; return; }
    armShow(t); $('#armsay').textContent = say; $('#armtree [data-n="Z"]')?.classList.add('pop');
  }
  $('#armcard').onclick = e => { const b = e.target.closest('[data-sc]'); if (!b || scopeI === b.dataset.sc) return; scopeI = b.dataset.sc; Sound.play('pick'); armShow(armT, true); };
  const armBuy = () => { const t = armT, W = ARMS[t]; if (Wallet.buyArm(t)) { trying = false; armNode = 'A1'; Sound.play('coin'); Sound.play('win'); armShow(t); $('#armsay').textContent = `The ${W.gun.name.toLowerCase()} is yours. Your ${LOADOUT[t].gun.name.toLowerCase()} keeps its upgrades.`; Awards.check(); } else { Sound.play('bad'); $('#armsay').textContent = `You need ${W.price - Wallet.me.coins} more gold.`; } };
  const raise = id => {
    if (id === 'Z') return scopeBuy(); if (peeking(armT) && id !== 'F') return armBuy(); const free = id === 'F' ? Wallet.autoCost(armT) : Wallet.price(armT, id), was = Wallet.me.troops[armT]; if (!free) return; const auto = id === 'F'; if (!(auto ? Wallet.buyAuto(armT) : Wallet.upgrade(armT, id))) { Sound.play('bad'); $('#armsay').textContent = `You need ${free - Wallet.me.coins} more gold.`; return; }
    Awards.check(); Sound.play('coin'); armShow(armT); const h = armF.H * armF.root.scale.x; for (let i = 0; i < 5; i++) arena.sparks.emit(ARENA.x, h * (i + .5) / 5, 5.6, i % 2 ? '#ffd24a' : '#fff2c0', 14, { v: 2.4, up: 4, life: .9, size: .1, g: 3, spread: .5 }); burst = auto ? 1.4 : .7; const r = auto ? { grand: true, say: 'Auto fire is on. Hold the button to keep shooting.' } : after(armT, id, was); $('#armsay').textContent = r.say; if (r.grand) Sound.play('win'); $(`#armtree [data-n="${id}"]`)?.classList.add('pop');
  };
  /* The two weapons of a kind of piece. The second is bought once; each has its own tree. */
  function gunsDraw(t) { const q = Wallet.me.troops[t], own = Wallet.me.arms[t], see = peeking(t), L = [troop(t, q.alt ? Wallet.me.spare[t] : q), troop(t, q.alt ? q : own ? Wallet.me.spare[t] : grown(t + ALT))]; $('#armguns').innerHTML = L.map((l, i) => `<button type="button" data-g="${i}" aria-pressed="${see ? !!i : !!q.alt === !!i}"><b>${l.gun.name}</b><small>${i && !own ? see ? 'Preview' : `Preview <i class="coin"></i>${ARMS[t].price}` : !!q.alt === !!i ? 'In use' : `Level ${levelOf(i === (q.alt ? 1 : 0) ? q : Wallet.me.spare[t])}`}</small></button>`).join(''); }
  $('#armguns').onclick = e => {
    const b = e.target.closest('button'), t = armT; if (!b || b.getAttribute('aria-pressed') === 'true') return; if (Wallet.me.arms[t]) { Wallet.swap(t); armNode = 'A1'; Sound.play('place'); armShow(t); return; }
    trying = b.dataset.g === '1'; armNode = trying ? 'W' : 'A1'; Sound.play('pick'); armShow(t);
  };
  $('#armtree').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (armNode !== b.dataset.n) { Sound.play('pick'); scopeI = Wallet.worn('sight', armT); } armNode = b.dataset.n; armShow(armT, true); };

  $('#armbuy').onclick = () => { Sound.wake(); raise(armNode); };
  $('#armreset').onclick = () => { const t = armT, p = Wallet.prune(t, true); if (!p) return; dialog(`Start the ${LOADOUT[t].name.toLowerCase()} tree over?`, [`<p>Every upgrade for this weapon goes${Ascend.rank('auto') ? '' : ', auto fire too'}, and you get ${p} gold back. That is 80% of what you spent. Scopes stay yours.</p>`], [['Keep it', null], ['Start over', () => { Wallet.prune(t); armNode = 'A1'; Sound.play('pillar'); armShow(t); }]]); };
  /* What the next step of a circle changes, in numbers. */
  function gains(t, id) {
    const q = treeOf(t), N = NODE[id], r = q.n[id] || 0, full = r >= N.ranks, L = troop(t, q), n = full ? {} : { ...q.n }, add = i => NODE[i].need.forEach(j => { add(j); n[j] = NODE[j].ranks; }); add(id); const A = troop(t, grown(K(t), full ? { ...n, [id]: r - 1 } : { ...n, [id]: r })), g = grown(K(t), { ...n, [id]: full ? r : r + 1 }), B = troop(t, g), out = [], row = (k, a, b, u = '') => { if (b - a > .04) out.push(`<li>${k} <b>+${+(b - a).toFixed(b - a < 10 ? 1 : 0)}${u}</b></li>`); };
    row('Damage a second', dps(A.gun), dps(B.gun)); row('Health', A.hp, B.hp); row('Damage blocked', A.arm * 100, B.arm * 100, '%'); row('Speed', (A.spd / L.spd) * 100, (B.spd / L.spd) * 100, '%'); if (N.more.dash) out.push(`<li>Dash recharges <b>+${Math.round(N.more.dash / N.ranks * 100)}%</b></li>`); if (N.give.s) out.push(`<li>Every ability <b>+${Math.ceil(N.give.s / N.ranks)} ${N.give.s / N.ranks > 1 ? 'levels' : 'level'}</b></li>`); return out.join('');
  }
  function treeDraw(t) {
    const see = peeking(t), q = treeOf(t), a = Wallet.autoCost(t), y = r => (r - .5) / ROWS_UP * 97, lines = []; if (armNode !== 'F' && armNode !== 'Z' && !(armNode === 'W' && see) && !NODE[armNode]) armNode = 'A1'; const more = Object.keys(SIGHTS).filter(i => !Wallet.has('sight', i, t)), fit = Wallet.worn('sight', t) !== 'iron';
    for (const N of NODES) for (const i of N.need) { const P = NODE[i], on = q.n[i] === P.ranks, x1 = P.x, y1 = 100 - y(P.row), x2 = N.x, y2 = 100 - y(N.row), m = (y1 + y2) / 2; lines.push([on, BRANCHES[P.b][1], y1 === y2 ? `M${x1} ${y1}H${x2}` : `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`]); } lines.push([!a, '#ff7a5c', `M11 ${100 - y(2)}H25`]); lines.sort((p, q) => p[0] - q[0]);
    const pipe = k => lines.map(([on, c, d]) => k < 2 || on ? `<path class="p${k}" style="--b:${c}" d="${d}"/>` : '').join(''), tag = (id, s, p) => s === 'open' || s === 'poor' ? `<em><i class="coin"></i>${short(p)}</em>` : '';
    const node = (id, x, row, c, icon, name, state, pips, big) => `<button type="button" data-n="${id}" class="nd ${state}${big}${x > 80 ? ' lf' : ''}" style="left:${x}%;bottom:${y(row)}%;--b:${c}" aria-pressed="${armNode === id}" aria-label="${name}, ${{ full: 'owned', open: 'available', poor: 'not enough gold yet', shut: 'locked', see: 'preview' }[state]}">${icon}${pips}</button>`, foc = document.activeElement?.closest?.('#armtree') && document.activeElement.dataset.n;
    $('#armtree').innerHTML = `<div class="lane" style="--b:#ff7a5c;left:1.500%"></div><div class="lane" style="--b:#ffd24a;left:34.500%"></div><div class="lane" style="--b:#58b8ff;left:67.500%"></div><div class="lane top"></div><div class="rays ${q.n.M11 ? 'lit' : ''}"></div><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">${pipe(0) + pipe(1) + pipe(2) + pipe(3)}</svg>` + NODES.map(N => { const r = q.n[N.id] || 0, p = stepPrice(t, N.id), s = see ? 'see' : r >= N.ranks ? 'full' : !p ? 'shut' : Wallet.can(p) ? 'open' : 'poor'; return node(N.id, N.x, N.row, BRANCHES[N.b][1], nodeIcon(t, N), nodeName(t, N), s, N.ranks > 1 ? `<i class="pips">${Array.from({ length: N.ranks }, (_, i) => `<u class="${i < r ? 'on' : ''}"></u>`).join('')}</i>` + tag(N.id, s, p) : tag(N.id, s, p), N.id === 'M11' ? ' crown' : N.ab >= 0 ? ' skill' : ''); }).join('')
      + node('F', 25, 2, '#ff7a5c', art('auto'), 'Auto fire', !a ? 'full' : Wallet.can(a) ? 'open' : 'poor', a ? tag('F', 'open', a) : '', ' extra') + node('Z', 11, 9.95, '#ff7a5c', art('far'), 'Scopes', fit || !more.length ? 'full' : more.some(i => Wallet.can(Wallet.tagged('sight', i, t))) ? 'open' : 'poor', '<b class="cap">Scopes</b>', ' scope') + ['A', 'S', 'G'].map(b => `<span style="left:${{ A: 17, S: 50, G: 83 }[b]}%;--b:${BRANCHES[b][1]}">${BRANCHES[b][0]}</span>`).join(''); if (foc) $(`#armtree [data-n="${foc}"]`)?.focus({ preventScroll: true });
    $('#armreset').disabled = see || !Wallet.prune(t, true); if (armNode === 'Z') return scopeCard(t);
    const W = ARMS[t], buyIt = () => { const b = $('#armbuy'); b.disabled = false; b.innerHTML = `Buy <i class="coin"></i>${W.price}`; b.classList.toggle('poor', !Wallet.can(W.price)); };
    if (armNode === 'W') { $('#armcard').innerHTML = `<h3>${W.gun.name}</h3><p>${W.note}</p><small>Click any circle to see what it does. Try the weapon with the buttons below.</small>`; return buyIt(); }
    const id = armNode, F = id === 'F', N = NODE[id], r = F ? a ? 0 : 1 : q.n[id] || 0, max = F ? 1 : N.ranks, price = F ? a : stepPrice(t, id), i = !F && N.ab >= 0 ? TEACH[K(t)][N.ab] : -1, S = i >= 0 && SKILLS[K(t)][i], k = SLOTAT.indexOf(i), L = troop(t, q), c = F ? '#ff7a5c' : BRANCHES[N.b][1];
    const need = F || see || r >= max ? [] : N.need.filter(x => (q.n[x] || 0) < NODE[x].ranks), why = F || see || r >= max || need.length ? '' : Wallet.away?.why(t, id) || ''; $('#armcard').innerHTML = `<div class="nd full${S ? ' skill' : ''}" style="--b:${c}">${F ? art('auto') : nodeIcon(t, N)}</div><h3>${F ? 'Auto fire' : nodeName(t, N)}${k >= 0 ? ` <kbd>${Keys.tip('use' + (k + 1))}</kbd>` : ''}</h3><p>${F ? `Hold the button to keep shooting. Without it, a click fires ${L.gun.rate > 6 ? 'three shots' : 'one shot'}.` : S ? skillText(K(t), i, q.s + (r ? 0 : N.give.s || 0), L.dm) : ''}</p>${S?.a ? `<small>${S.a.by === 'near' ? 'Charges while you are close to the enemy.' : 'Charges when you hit the enemy.'}</small>` : ''}${F ? '' : `<ul>${gains(t, id)}</ul>`}`
      + (r >= max ? '<p class="cost">Owned</p>' : need.length ? `<p class="cost">Needs ${need.map(x => nodeName(t, NODE[x])).join(' and ')}</p>` : why ? `<p class="cost">${why}</p>` : `<p class="cost"><i class="coin"></i>${price}${max > 1 ? ` <span>${see ? `${max} steps, this is the first` : `step ${r + 1} of ${max}`}</span>` : ''}</p>`); if (see && !F) return buyIt(); const b = $('#armbuy'); b.disabled = !price; b.textContent = r >= max ? 'Owned' : need.length || why ? 'Locked' : 'Upgrade!'; b.classList.toggle('poor', !!price && !Wallet.can(price));
  }
  /* A fight for its own sake: your piece against a copy of itself, at the same level. Nothing is won or lost. */
  let sparring = false;

  async function practice() {
    Sound.wake(); const t = armT, lv = forceOf(t), run = ++G.run, from = view; await wipe(true); if (run !== G.run || view !== from) return; if (armNode === 'Z') SIGHTON[0][t] = scopeI; view = 'spar'; document.body.dataset.view = view; $('#arm').hidden = true; if (armF) { scene.remove(armF.root); armF = null; } sparring = true;
    const res = arena.start({ map: Math.random() * PLAYMAPS | 0, hall: Math.random() * 6 | 0, auto: !!Wallet.me.auto[t], lv: [lv, lv], types: [t, t], teams: [0, 1], human: 0, mode: 'one', skill: [.4, .4], names: ['You', 'Sparring partner'], board: Chess.start().b }); resize(); wipe(false); arena.intro(wait);
    const w = await res; if (run !== G.run) return; Sound.play(w ? 'lose' : 'win'); await wipe(true); if (run === G.run) endSpar(w ? 'Your sparring partner won that one.' : 'You won the practice fight.');
  }
  function endSpar(say) { G.run++; sparring = false; arena.close(); tweens.length = 0; $('#wipe').classList.remove('on'); show('arm'); if (say) $('#armsay').textContent = say; }
  $('#armtry').onclick = practice;
  /* A single fight away from the board, for the challenges. Gives { w, hp, foe, time }, or null if the player left. stop: what giving up does. */
  let runStop = null;
  async function duel(o, stop) {
    Sound.wake(); const run = ++G.run; await wipe(true); if (run !== G.run) return null; arena.close(); $('#trials').hidden = true; $('#dialog').hidden = true; view = 'spar'; document.body.dataset.view = view; sparring = true; runStop = stop; $('#hud').style.visibility = 'hidden';
    TROOPS[0] = TROOPS[1] = null; wear(0, Wallet.look); wear(1, o.look || PLAIN); SIGHTON[0] = { ...Wallet.me.sights }; SIGHTON[1] = {}; const { look, quick, skill: k, ...more } = o, res = arena.start({ teams: [0, 1], human: 0, mode: 'one', board: Chess.start().b, ...more, replay: !quick || !!o.boss, skill: [k, k] }); resize(); wipe(false); arena.intro(wait);
    const w = await res; if (run !== G.run) return null; const D = arena.D, out = { w, hp: D.f[0].hp / D.f[0].max, foe: D.f[1].hp / D.f[1].max, time: D.t }; Sound.play(w ? 'lose' : 'win'); if (arena.score.me) Awards.fight(arena.score); return out;
  }
  const leaveDuel = to => { G.run++; sparring = false; runStop = null; arena.close(); tweens.length = 0; $('#wipe').classList.remove('on'); $('#hud').style.visibility = ''; show(to || 'trials'); };
  const daily = () => { const g = store.get('game'), day = dayNow(); if (g?.daily === day && Trials.today === 1) return begin(g); if (Trials.today) return; guard(() => { Trials.begin(day); begin(null, { stage: dailyOf(day) }); }); };
  const trials = makeTrials({ $, art, dialog, show, esc, duel, leave: leaveDuel, daily, kept: () => store.get('game')?.daily === dayNow() && Trials.today === 1 });
  const spring = makeSpring({ $, $$, art, dialog, show, esc, G, scene, pieces, arena, camera, world, tween, wait, store, load, sync, save, turn, note, pos, addPiece, begin, guard, goals, season, duel, leaveDuel, openCamp: () => openCamp(0), nodeName, nodeIcon, get stage() { return stage; }, get view() { return view; }, get mapC() { return mapC; }, get T() { return T; }, get tweens() { return tweens; }, forge(t) { armBack = () => spring.open(0, 'forge'); armT = t; armNode = 'A1'; show('arm'); } });
  $('#totrials').onclick = () => { Sound.wake(); show('trials'); };
  $('#armtabs').innerHTML = [1, 2, 3, 4, 5, 6].map(t => `<button type="button" data-t="${t}" aria-label="${LOADOUT[t].name}">${GLYPH[t]}</button>`).join('');
  $('#armtabs').onclick = e => { const b = e.target.closest('button'); if (b) armShow(+b.dataset.t); };
  $('#armfire').onclick = () => { Sound.wake(); burst = 1.1; };
  function armShow(t, only) {
    if (t !== armT) { scopeI = Wallet.worn('sight', t); if (trying) { trying = false; armNode = 'A1'; } } const s = view === 'arm' && armNode === 'Z' ? scopeI : undefined; if (view === 'arm' && (PREVIEW.sight !== s || (s && t !== armT))) { if (s) PREVIEW.sight = s; else delete PREVIEW.sight; armT = t; dress(); only = false; } if (only) return treeDraw(t);
    armT = t; burst = 0; if (armF) scene.remove(armF.root); const own = view === 'arm', lv = own ? forceOf(t) : shopK === 'set' ? shopLv : 1, L = troop(t, lv); armF = buildFigure(t, armTeam, lv); armF.want = 1; armF.root.scale.setScalar(L.scale); armF.root.position.set(ARENA.x, 0, 5.6); scene.add(armF.root);
    armS.s = L; $('#arm h2').textContent = `${L.name} upgrades`; $('#armgear').textContent = `${L.gun.name}: ${Math.round(dps(L.gun))} damage a second, ${L.hp} health`; const st = stageOf(lv); $('#armlv').innerHTML = own && peeking(t) ? '<b>Preview</b> Not yours yet. It starts at level 1.' : `<b>Level ${levelOf(lv)}</b>${st < 4 ? ` New look at ${LOOKAT[st]}: ${lookName(Wallet.me.eq.set, t, st).toLowerCase()}` : ''}`;
    if (own) { const old = $('#arm').dataset.t; gunsDraw(t); treeDraw(t); if (old !== String(t)) { $('#arm').dataset.t = t; $('#armbox').scrollTop = 1e4; } } $('#armcoins').textContent = Wallet.me.coins; $('#armsay').textContent = '';
    $$('#armtabs button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === t));
  }
  /* On the shelves with bullets and trails one bullet hangs in the hall, much larger than life. Test fire sends it off, and the next one comes in. */
  const ammoShelf = () => view === 'shop' && (shopK === 'bullet' || shopK === 'trail'); let showing = false, fly = -1, shed = 0, room = null, roomT = 0;
  function ammoTick(dt) {
    showing = true; armF.root.visible = false; const A = arena.ammo, g = LOADOUT[armT].gun, a = 1.2, sx = Math.sin(a), sz = Math.cos(a), narrow = innerWidth < 701; if (burst > 0) { burst = 0; fly = 0; Sound.gun(armT); } let k = 0; if (fly >= 0) { fly += dt; if (fly < .32) k = 90 * fly * fly; else if (fly < 1.1) k = -7 * (1 - (fly - .32) / .78) ** 3; else fly = -1; }
    const X = ARENA.x + .55 + sx * k, Y = 1.62 + Math.sin(T * 1.6) * .05, Z = 5.6 + sz * k, long = { quarrel: .5, arrow: .5 }[Ammo.roundOf(armTeam, armT)] || 1; A.begin(T); A.shot(armTeam, armT, { p: 0, a, sx, sy: 0, sz, t: T, g: { size: .3, speed: 60, n: 1 } }, X, Y, Z, { len: 2.5, slow: .1, big: long }); A.end(false);
    if ((shed += dt) > .085) { shed = 0; const q = .3 + Math.random() * .5; A.drop(LOOK[armTeam].trail, X - sx * q, Y + (Math.random() - .5) * .16, Z - sz * q, -sx * 2.6, -sz * 2.6, 1.25); }
    /* stand so that it hangs in the middle of whatever the shop leaves free: beside it, or above it on a phone */
    if (!room || (roomT -= dt) <= 0) { const b = $('#shop').getBoundingClientRect(); roomT = .4; room = narrow ? [1, Math.max(.2, b.top / innerHeight)] : [Math.max(.2, b.left / innerWidth), 1]; }
    const tan = Math.tan(camera.fov * Math.PI / 360), D = Math.max(2.2, 1.9 / (tan * camera.aspect * room[0]), .8 / (tan * room[1])), rx = (narrow ? 0 : 1 - room[0] - .34) * tan * camera.aspect * D, ry = (narrow ? 1 - room[1] - .6 : 0) * tan * D; /* .34 and .6: the picture itself is already moved over that much, see resize */ camera.position.set(ARENA.x - .2 + rx, 1.75, 5.6 + D); camera.lookAt(ARENA.x - .2 + rx, 1.6 - ry, 5.6);
  }
  function armTick(dt) {
    if (ammoShelf()) return ammoTick(dt);
    if (armKo > 0 && (armKo -= dt) <= 0) armF.root.visible = true; burst -= dt; armS.cool -= dt; armS.kick *= Math.exp(-12 * dt); armS.firing = burst > 0;
    if (burst > 0 && armS.cool <= 0) { armS.cool = 1 / armS.s.gun.rate; armS.kick = 1; Sound.gun(armT); const w = armF.weapons[handOf(armF, armS)]; w.updateWorldMatrix(true, false); const m = w.localToWorld(new THREE.Vector3(0, w.userData.tip, 0)), a = armF.root.rotation.y; arena.sparks.emit(m.x, m.y, m.z, armT > 4 || view === 'shop' ? bulletColor(armTeam, T) : '#ffe08a', 10, { v: 1.5, up: 1, life: .2, size: .14, g: 0, dx: Math.sin(a) * 9, dz: Math.cos(a) * 9, spread: .04 }); }
    tickArms(armF, dt); poseFighter(armF, armS, T, dt); armF.root.rotation.y = .3 + Math.sin(T * .4) * .3;
    const h = (armF.H + (LOOK[armTeam].hat === 'none' ? 0 : .32)) * armF.root.scale.x, d = (3.1 + h * .9) * (innerWidth < 700 ? 1.45 : view === 'arm' ? Math.max(1, Math.min(1.7, 1.7 - (innerWidth - 1000) / 800)) : 1) * (1 + .45 * (armPull += ((armKo > .5 ? 1 : 0) - armPull) * (1 - Math.exp(-5 * dt)))); camera.position.set(ARENA.x - .3, 2, 5.6 + d); camera.lookAt(ARENA.x, h * .52, 5.6); if (view === 'arm' && armNode === 'Z') sightCam();
  }

  /* ---------- looks: whose wardrobe goes on which side ---------- */
  const PREVIEW = {};
  function dress() { const me = { ...Wallet.look, ...PREVIEW }; if (PREVIEW.ko) me.kos = { ...me.kos, [armT]: PREVIEW.ko }; const s = cfg.opp === 'two' ? 0 : cfg.side, st = stage || (view === 'camp' ? campStage() : null); TROOPS[0] = TROOPS[1] = null; const mineS = view === 'shop' || view === 'arm' ? armTeam : s; SIGHTON[mineS] = { ...Wallet.me.sights }; SIGHTON[mineS ^ 1] = {}; if (PREVIEW.sight) SIGHTON[mineS][armT] = PREVIEW.sight; if (view === 'shop' || view === 'arm') { wear(armTeam, me); wear(armTeam ^ 1, PLAIN); return; } wear(s, Wallet.look); wear(s ^ 1, net && cfg.opp === 'net' ? net.partner.look : st ? WORLDS[st.w].look : rk ? rk.look : PLAIN); if (st) { TROOPS[s] = st.force || Ascend.forces(); TROOPS[s ^ 1] = Object.fromEntries([1, 2, 3, 4, 5, 6].map(t => [t, foeLv(st, t)])); } }

  /* ---------- achievements ---------- */
  let awardTier = -1; // the tier being looked at; to begin with, the first with something left to do
  function awardsDraw() {
    const M = Wallet.me, has = a => M.got.includes(a.id), of = i => ALLAWARDS.filter(a => a.tier === i), num = v => v.toLocaleString('en-US'); if (awardTier < 0) awardTier = Math.max(0, TIERS.findIndex((t, i) => !of(i).every(has)));
    const T = TIERS[awardTier], L = of(awardTier); $('#awardsum').innerHTML = `<b>${M.got.length} of ${ALLAWARDS.length}</b> unlocked. Each one pays gems for the shop.`; $('#awards').dataset.tier = T.id;
    $('#awardtabs').innerHTML = TIERS.map((t, i) => { const l = of(i), n = l.filter(has).length; return `<button type="button" role="tab" data-tier="${t.id}" data-i="${i}" aria-selected="${i === awardTier}"><i class="nd md">${art(t.icon)}</i><b>${t.n}</b><small>${n === l.length ? 'All done' : `${n} of ${l.length}`}</small></button>`; }).join('');
    $('#awardlist').innerHTML = `<p class="say">${T.t}${awardTier > 2 ? ' Goals that name Master count in quick games on Master, as long as you do not undo a move or leave during a fight.' : ''}</p><ul>${L.map(a => { const got = has(a), n = Awards.count(a); return `<li class="${got ? 'got' : ''}"><i class="nd md ${got ? '' : 'shut'}">${art(a.icon)}</i><div><b>${a.n}</b><p>${a.t}</p>${got || a.goal < 2 ? '' : `<div class="to"><i style="--v:${(n / a.goal).toFixed(3)}"></i></div>`}</div><em>${got ? 'Done' : `<i class="gem"></i>${a.gems}${a.goal > 1 ? `<small>${num(n)} / ${num(a.goal)}</small>` : ''}`}</em></li>`; }).join('')}</ul>`;
  }
  $('#awardtabs').onclick = e => { const b = e.target.closest('button'); if (!b) return; awardTier = +b.dataset.i; Sound.play('pick'); awardsDraw(); $('#awards .body').scrollTop = 0; $(`#awardtabs [data-i="${awardTier}"]`).focus({ preventScroll: true }); };
  $('#toawards').onclick = () => { Sound.wake(); show('awards'); }; $('#awardback').onclick = () => show('menu');

  /* ---------- account ---------- */
  const HOME = 'https://claude.ai/artifact/8Xp6KGqM2oiotrnLiBRmzz', CLOUDS = { // the copy of the game with accounts, and what each state of saving is called
    off: ['Not signed in', window.claude ? 'Sign in to Claude and open the game again, and your progress will be kept with your account. Until then it stays in this browser.' : 'This copy of the game keeps your progress in this browser only.'], wait: ['Signing you in…', 'This can take a few seconds.'],
    on: ['Signed in', 'You are signed in with your Claude account. Progress saves by itself and follows you to any computer.'], clash: ['Two saves found', 'Pick which one to carry on with.'], error: ['Could not reach your account', 'Your progress is safe in this browser. The game tries again every half a minute.'] };
  const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.round(s / 60)} min ago` : s < 86400 ? `${Math.round(s / 3600)} h ago` : new Date(t).toLocaleDateString(); };
  const tellSave = M => { const n = Math.min(499, M.stars.length); return `${M.asc.n ? `Ascension ${ROMAN(M.asc.n)}, ` : ''}${levelTag(n).toLowerCase().replace(/^./, c => c.toUpperCase())}. ${M.stars.reduce((a, b) => a + b, 0)} stars, ${M.coins} gold, ${M.gems} gems, rating ${M.elo}, ${M.got.length} ${M.got.length === 1 ? 'achievement' : 'achievements'}.`; };
  function accountDraw() {
    const c = Wallet.cloud, mine = Login.on && !window.claude, [n, t] = mine && c === 'on' ? ['Signed in as ' + esc(Login.me?.name || 'you'), 'Progress saves by itself and follows you to any computer you sign in on.'] : mine && c === 'off' ? ['Not signed in', 'Your progress is in this browser only. Sign in to play on any computer and join the leaderboard.'] : CLOUDS[c], here = /^(localhost|127\.0\.0\.1)$/.test(location.hostname); $('#accme').dataset.cloud = c; $('#accme').innerHTML = `<i class="nd md">${art(c === 'on' ? 'shield' : c === 'error' || c === 'clash' ? 'reset' : 'friends')}</i><div><h3>${n}</h3><p>${t}</p></div>`;
    $('#accsave').textContent = tellSave(Wallet.me) + (c === 'on' && Wallet.savedAt ? ` Last saved ${ago(Wallet.savedAt)}.` : ''); $('#accnow').hidden = c !== 'on'; $('#accpick').hidden = c !== 'clash'; $('#accgo').hidden = c !== 'off' || !here || !!window.claude || mine; $('#login').hidden = !mine || c !== 'off'; $('#lme').hidden = !mine || c === 'off' || c === 'wait'; if ($('#lme').hidden) $('#lsure').hidden = true; $('#accreset').disabled = c === 'wait' || c === 'clash' || (c === 'error' && !Wallet.doc) || !Wallet.begun(Wallet.me); $('#accundo').hidden = c === 'wait' || c === 'clash' || !Wallet.before(); $('#accmax').disabled = !!Wallet.me.test || c === 'wait' || c === 'clash' || (c === 'error' && !Wallet.doc);
  }
  function clash() { if (!Wallet.other || !$('#dialog').hidden) return; dialog('Which save is yours?', [`<p>Your account and this browser have different progress. Pick the one to carry on with.</p><ul class="trade"><li class="keep"><b>In your account</b>${tellSave(Wallet.other)}</li><li class="win"><b>In this browser</b>${tellSave(Wallet.me)}</li></ul>`], [['Use my account', () => Wallet.pick(true)], ['Use this browser', () => Wallet.pick(false)]]); }
  Wallet.idle = () => view === 'menu' || view === 'account'; Wallet.drawn = () => { if (view === 'account') accountDraw(); };
  $('#toaccount').onclick = () => { Sound.wake(); show('account'); }; $('#accback').onclick = () => show('menu'); $('#accpick').onclick = clash; $('#accgo').onclick = () => open(HOME, '_blank', 'noopener');
  $('#accnow').onclick = async () => { $('#accsay').textContent = 'Saving…'; clearTimeout(Wallet.soon); Wallet.soon = 0; await Wallet.push(); for (let i = 0; Wallet.saving && i < 40; i++) await new Promise(r => setTimeout(r, 250)); $('#accsay').textContent = Wallet.cloud === 'on' && Wallet.me.base === Wallet.me.t ? 'Saved to your account.' : 'That did not go through. The game will try again by itself.'; accountDraw(); };
  $('#accreset').onclick = () => dialog('Reset your save?', [`<p>Everything goes back to the start${Wallet.cloud === 'off' ? '' : ', in your account too'}.</p><ul class="trade"><li class="lose"><b>You lose</b>${tellSave(Wallet.me)} Your army, upgrades, shop items, blessings and crowns go too.</li></ul><p>This browser keeps your old save, so you can bring it back from this screen until you replace another one.</p>`], [['Keep my save', null], ['Reset it', () => { store.set('game', null); ses.set(null); Wallet.reset(); Sound.play('lose'); show('account'); $('#accsay').textContent = 'Your save is reset. You are back at the start.'; }]]);
  $('#accmax').onclick = () => dialog('Max out your save?', [`<p>For testing. Every level, star, achievement, upgrade, weapon and shop item is yours, with 1,000,000 gold and 100,000 gems.</p><ul class="trade"><li class="keep"><b>Put aside</b>${tellSave(Wallet.me)}</li></ul><p>Your save is kept in this browser. Press Bring back old save to return to it.</p>`], [['Keep my save', null], ['Max it out', () => { store.set('game', null); ses.set(null); Wallet.adopt(Wallet.maxed()); Sound.play('win'); show('account'); $('#accsay').textContent = 'Everything is unlocked. Bring back old save returns you to where you were.'; }]]);
  $('#accundo').onclick = () => { const o = Wallet.before(); if (o) dialog('Bring back your old save?', [`<ul class="trade"><li class="win"><b>Your old save</b>${tellSave(o)}</li><li class="lose"><b>What you have now</b>${tellSave(Wallet.me)}</li></ul><p>They change places, so you can switch back again.</p>`], [['Keep what I have', null], ['Bring it back', () => { store.set('game', null); ses.set(null); Wallet.adopt(o); Sound.play('win'); show('account'); $('#accsay').textContent = 'Your old save is back.'; }]]); };
  $('#codeout').onclick = async () => { const s = await Wallet.code(), i = $('#codebox textarea'); $('#codebox').hidden = false; i.value = s; let ok = true; try { await navigator.clipboard.writeText(s); } catch (e) { ok = false; i.focus(); i.select(); } $('#accsay').textContent = ok ? 'Copied. Paste it into Load a save code on the other copy.' : 'Press Ctrl+C to copy the code below.'; };
  $('#codein').onsubmit = async e => { e.preventDefault(); const o = await Wallet.decode($('#codein input').value); if (!o) { Sound.play('bad'); $('#accsay').textContent = 'That is not a complete save code. Copy all of it and try again.'; return; } dialog('Load this save?', [`<p>It takes the place of the progress you have here.</p><ul class="trade"><li class="win"><b>The save you are loading</b>${tellSave(o)}</li><li class="lose"><b>What you have now</b>${tellSave(Wallet.me)}</li></ul>`], [['Keep what I have', null], ['Load it', () => { store.set('game', null); Wallet.adopt(o); Sound.play('win'); show('account'); $('#accsay').textContent = 'Loaded. You carry on from that save.'; }]]); };

  /* ---------- signing in on the game's own website ---------- */
  let fresh = false, busy = false, wants = ''; // fresh: the form makes a new account. wants: what the password is being asked for
  function loginDraw() { $('#login h3').textContent = fresh ? 'Create an account' : 'Sign in'; $('#lgo').textContent = busy ? 'One moment…' : fresh ? 'Create account' : 'Sign in'; $('#lgo').disabled = busy; $('#lswap').textContent = fresh ? 'I have an account' : 'Create an account'; $('#lforgot').hidden = fresh; $('#lword').autocomplete = fresh ? 'new-password' : 'current-password'; const [a, b] = $$('#login small'); a.textContent = fresh ? 'Pick a name of 3 to 18 letters and numbers. Use an email instead if you want to be able to reset a forgotten password.' : ''; b.textContent = fresh ? 'At least 8 characters, and not one you use anywhere else.' : ''; }
  async function loginDo(work, say) { if (busy) return false; busy = true; say.textContent = ''; loginDraw(); $('#lyes').disabled = true; let ok = true; try { await work(); } catch (e) { ok = false; Sound.play('bad'); say.textContent = Login.says(e); } busy = false; $('#lyes').disabled = false; loginDraw(); return ok; }
  $('#lswap').onclick = () => { fresh = !fresh; $('#lsay').textContent = ''; loginDraw(); $('#lname').focus(); }; $('#lsee').onchange = e => $('#lword').type = e.target.checked ? 'text' : 'password';
  $('#login').onsubmit = async e => {
    e.preventDefault(); const n = $('#lname').value.trim(), w = $('#lword').value, say = $('#lsay'); if (!Login.named(n)) return say.textContent = 'A name has 3 to 18 letters, numbers or underscores. An email address works too.'; if (fresh && w.length < 8) return say.textContent = 'Pick a password of at least 8 characters.';
    if (!await loginDo(() => fresh ? Login.create(n, w) : Login.signIn(n, w), say)) return; $('#lword').value = ''; $('#lsee').checked = false; $('#lword').type = 'password'; fresh = false; loginDraw(); await Wallet.remote(); if (!Wallet.me.nick && !n.includes('@') && Wallet.cloud === 'on') { Wallet.me.nick = n; Wallet.save(); Wallet.flush(); } Wallet.topAt = 0;
    if (Wallet.cloud === 'on') { Sound.play('win'); $('#accsay').textContent = 'You are signed in.'; } else if (Wallet.other) clash();
  };
  $('#lforgot').onclick = async () => { const n = $('#lname').value.trim(), say = $('#lsay'); if (!n.includes('@') || !Login.named(n)) return say.textContent = 'Type the email address of your account above, then press this again. An account made with only a username cannot be reset by email.'; if (await loginDo(() => Login.forgot(n).catch(e => { if (e.code !== 'EMAIL_NOT_FOUND') throw e; }), say)) say.textContent = 'If that address has an account, a link to pick a new password is on its way to it.'; };
  const signedOut = text => { store.set('game', null); ses.set(null); Wallet.gone(); Wallet.topAt = 0; show('account'); $('#accsay').textContent = text; };
  $('#lout').onclick = async () => { if (busy) return; busy = true; $('#accsay').textContent = 'Saving first…'; const ok = await Wallet.leave(); busy = false; const go = () => { Login.drop(); signedOut('You are signed out.'); }; if (ok) return go(); $('#accsay').textContent = ''; dialog('Sign out without saving?', [`<p>Your latest progress is not in your account yet. If you sign out now, this is lost:</p><ul class="trade"><li class="lose"><b>In this browser</b>${tellSave(Wallet.me)}</li></ul>`], [['Stay signed in', null], ['Sign out', go]]); };
  const sure = (what, title, text, yes) => { wants = what; $('#lsure').hidden = false; $('#lsure h3').textContent = title; $('#lsure .hint').textContent = text; $('#lnewbox').hidden = what !== 'pass'; $('#lnew').required = what === 'pass'; $('#lsure input[name=username]').value = Login.me?.name || ''; $('#lyes').textContent = yes; $('#lyes').className = what === 'del' ? 'red' : 'main'; $('#lold').value = $('#lnew').value = $('#lsure2').textContent = ''; $('#lold').focus(); };
  $('#lpass').onclick = () => sure('pass', 'Change password', 'Other computers will have to sign in again.', 'Change it'); $('#ldel').onclick = () => sure('del', 'Delete account', 'This deletes your account, the progress saved in it and your place on the leaderboard for good. Copy your save code first if you may want your progress back.', 'Delete for good'); $('#lnot').onclick = () => $('#lsure').hidden = true;
  $('#lsure').onsubmit = async e => { e.preventDefault(); const say = $('#lsure2'), old = $('#lold').value, w = $('#lnew').value; if (wants === 'pass' && w.length < 8) return say.textContent = 'Pick a password of at least 8 characters.'; if (!await loginDo(() => wants === 'pass' ? Login.change(old, w) : Login.erase(old), say)) return; $('#lold').value = $('#lnew').value = ''; $('#lsure').hidden = true; if (wants === 'del') signedOut('Your account is deleted.'); else $('#accsay').textContent = 'Your password is changed.'; };
  loginDraw();

  /* ---------- ascension ---------- */
  const crowns = n => `${art('crown')}${n}`;
  function ascendDraw() {
    const A = Wallet.me.asc, n = Ascend.cleared, due = Ascend.due, more = Ascend.PER - n % Ascend.PER; $('#ascme').innerHTML = `<div class="sun ${A.n ? 'lit' : ''}"><i></i><b>${A.n ? ROMAN(A.n) : art('crown')}</b></div><div><h3>${A.n ? `Ascension ${ROMAN(A.n)}` : 'Not ascended yet'}</h3><p>${A.n ? `Enemies are up to ${Math.min(20, A.n) * Ascend.HARDER} levels stronger, most of all in hell.` : 'Start the campaign over, stronger than before.'}</p></div><p class="purse">${crowns(A.c)}</p>`;
    $('#ascsay').innerHTML = due ? `You have cleared <b>${n}</b> levels, worth <b>${due} crowns</b>.${n < 500 ? ` Clear ${more} more for another.` : ' That is the most there is.'}` : `Clear <b>${Ascend.FROM} campaign levels</b> to ascend.`;
    $('#ascbar i').style.setProperty('--v', Math.min(1, n / Ascend.FROM).toFixed(3)); $('#ascbar').hidden = due > 0; const b = $('#ascgo'); b.disabled = !due; b.innerHTML = due ? `Ascend for ${crowns(due)}` : `${n} of ${Ascend.FROM} levels`;
    $('#blesslist').innerHTML = BLESS.map(q => { const r = Ascend.rank(q.id), max = q.cost.length, p = Ascend.next(q.id); return `<li class="${r ? 'got' : ''}"><i class="nd md ${r ? '' : 'shut'}">${art(q.icon)}</i><div><b>${q.n}</b><p>${q.t(Math.max(1, r))}${p && r ? ` <span>Next: ${q.t(r + 1)}</span>` : ''}${p && q.now ? ` <span>${q.now}</span>` : ''}</p>${max > 1 ? `<i class="pips">${q.cost.map((_, i) => `<u class="${i < r ? 'on' : ''}"></u>`).join('')}</i>` : ''}</div>${p ? `<button type="button" data-b="${q.id}" class="${A.c >= p ? 'gold' : ''}" aria-label="${q.n}, ${p} crowns">${crowns(p)}</button>` : '<em>Full</em>'}</li>`; }).join('');
  }
  $('#toascend').onclick = () => { Sound.wake(); show('ascend'); $('#ascend .body').scrollTop = 0; }; $('#ascback').onclick = () => show('menu');
  $('#blesslist').onclick = e => { const b = e.target.closest('button'); if (!b) return; const id = b.dataset.b, ok = Ascend.buy(id); Sound.play(ok ? 'coin' : 'bad'); if (!ok) { const p = Ascend.next(id), c = Wallet.me.asc.c; $('#ascnote').textContent = `You need ${p - c} more ${p - c > 1 ? 'crowns' : 'crown'}. They come from ascending.`; return; } $('#ascnote').textContent = `${BLESS.find(q => q.id === id).n} is yours for good.`; Awards.check(); ascendDraw(); $(`#blesslist [data-b="${id}"]`)?.focus({ preventScroll: true }); };
  $('#ascgo').onclick = () => { const c = Ascend.due; if (!c) return; dialog(`Rise to Ascension ${ROMAN(Wallet.me.asc.n + 1)}?`, [`<p>Your campaign starts over from the first level.</p><ul class="trade"><li class="lose"><b>You give up</b>Campaign progress, gold, your army and its upgrades${Ascend.rank('auto') ? '' : ', auto fire'}</li><li class="keep"><b>You keep</b>Gems, shop looks, scopes, rank, achievements and blessings</li><li class="win"><b>You get</b>${c} crowns and ${Ascend.GEMS} gems</li></ul><p>Enemies get up to ${Ascend.HARDER} levels stronger each time. This cannot be undone.</p>`], [['Not yet', null], ['Ascend', rite]]); };
  /* The ceremony. */
  function rite() {
    const g = store.get('game'); if (g && g.stage >= 0) store.set('game', null); const c = Ascend.go(); if (!c) return; const e = document.createElement('div'); e.id = 'rite'; e.innerHTML = `<i class="r1"></i><i class="r2"></i><div>${art('crown')}<b>Ascension ${ROMAN(Wallet.me.asc.n)}</b><p>${c} crowns to spend</p></div>`; document.body.append(e); Sound.play('horn'); setTimeout(() => Sound.play('win'), 900);
    let done = false; const end = () => { if (done) return; done = true; e.classList.add('out'); setTimeout(() => e.remove(), 500); show('ascend'); $('#ascend .body').scrollTop = 0; $('#ascnote').textContent = 'Spend your crowns on blessings. They last through every ascension.'; Awards.check(); }; e.onclick = end; setTimeout(end, 4200);
  }
  /* A banner for each one as it is won, one after the other; a long list is summed up. */
  const toasts = []; let toasting = false; Awards.show = l => { if (l.length > 3) toasts.push({ icon: 'trophy', n: `${l.length} achievements`, t: 'For everything you have already done', gems: l.reduce((a, b) => a + b.gems, 0), tier: Math.max(...l.map(a => a.tier)), many: 1 }); else toasts.push(...l); if (!toasting) toastNext(); };
  function toastNext() { const a = toasts.shift(), e = $('#toast'); toasting = !!a; if (!a) { e.hidden = true; return; } e.dataset.tier = TIERS[a.tier].id; e.innerHTML = `<i class="nd md">${art(a.icon)}</i><div><small>${a.many ? 'Achievements unlocked' : `${TIERS[a.tier].n} achievement unlocked`}</small><b>${a.n}</b><p>${a.t}</p></div><em><i class="gem"></i>+${a.gems}</em>`; e.hidden = false; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in'); Sound.play('win'); setTimeout(toastNext, 4000); }

  /* ---------- shop ---------- */
  let shopK = 'set', shopI = 'classic', shopLv = 1; // shopLv: the level a piece skin is shown at
  $('#shopwho').innerHTML = $('#armtabs').innerHTML; $('#shopwho').onclick = e => { const b = e.target.closest('button'); if (!b) return; armT = +b.dataset.t; pickItem(shopK, PERPIECE[shopK] ? Wallet.worn(shopK, armT) : shopI); };
  $('#shoplv').innerHTML = `<span>See it at level</span>${[1, ...LOOKAT].map(l => `<button type="button" data-l="${l}">${l}</button>`).join('')}`; $('#shoplv').onclick = e => { const b = e.target.closest('button'); if (b) { shopLv = +b.dataset.l; armShow(armT); shopDraw(); } };
  $('#toshop').onclick = () => { Sound.wake(); show('shop'); }; $('#shopback').onclick = () => show('menu');
  $('#shoptabs').innerHTML = Object.entries(SHOP).filter(([, c]) => !c.gold).map(([k, c]) => `<button type="button" data-k="${k}">${c.name}</button>`).join('');
  $('#shoptabs').onclick = e => { const b = e.target.closest('button'); if (b) pickItem(b.dataset.k, Wallet.worn(b.dataset.k, armT)); };
  $('#shopitems').onclick = e => { const b = e.target.closest('button'); if (b) pickItem(shopK, b.dataset.i); };
  $('#shopteam').onclick = () => { armTeam ^= 1; dress(); armShow(armT); shopDraw(); };
  $('#shoptry').onclick = () => { Sound.wake(); if (shopK === 'ko') { armKo = 3.2; armF.root.visible = false; arena.kos.clear(); const g = armF.root; knockout(arena, armTeam ^ 1, ARENA.x, 5.6, armF.H * armF.root.scale.x, .75, 0, armT, () => g.clone()); } else burst = 1.1; };

  /* Close in on the gun, so the sight on it can be seen properly. */
  function sightCam() { const w = armF.weapons[0], p = w.localToWorld(new THREE.Vector3(...seatOf(scopeI, armF.arm))), n = innerWidth < 700 ? 1.5 : 1.05; camera.position.set(p.x - .55 * n, p.y + .5 * n, p.z + 1.25 * n); camera.lookAt(p.x, p.y - .06, p.z); return 0; }
  $('#shopbuy').onclick = () => { const p = SHOP[shopK].items[shopI].p; if (Wallet.has(shopK, shopI, armT)) { Wallet.equip(shopK, shopI, armT); Sound.play('place'); } else if (Wallet.buy(shopK, shopI, armT)) { Sound.play('coin'); Awards.check(); } else { Sound.play('bad'); $('#shopnote').textContent = `You need ${p - Wallet.me.gems} more ${p - Wallet.me.gems > 1 ? 'gems' : 'gem'}.`; return; } delete PREVIEW[shopK]; if (PERPIECE[shopK]) { PREVIEW[shopK] = shopI; dress(); } shopDraw(); };
  function pickItem(k, i) { for (const x in PREVIEW) delete PREVIEW[x]; shopK = k; shopI = i; PREVIEW[k] = i; dress(); armShow(armT); shopDraw(); if (k === 'bullet' || k === 'trail') { burst = 0; fly = .5; } }
  /* Every item on the shelf is shown by a photo of the real thing, as the chosen piece would wear it. */
  const shots = makeShots(scene, renderer, arena, new THREE.Vector3(ARENA.x, 0, 5.6)), shotOf = i => { const w = { ...Wallet.look, ...PREVIEW }, o = { k: shopK, i, t: armT, team: armTeam, lv: shopLv }; o.key = [shopK, i, ...(shopK === 'set' ? [armT, shopLv] : shopK === 'ko' ? [armTeam] : shopK === 'gun' ? [armT, armTeam, w.set] : shopK === 'bullet' ? [armT, armTeam, w.set, w.trail] : shopK === 'trail' ? [armT, armTeam, w.set, w.bullet] : [armT, armTeam, w.set])].join(); return o; };
  function shotTick() {
    if (view !== 'shop' || !shots.left) return; const o = shots.next(o => { const look = { ...Wallet.look, ...PREVIEW, [o.k]: o.i, ...(o.k === 'set' ? { hat: 'none' } : {}) }; if (o.k === 'ko') look.kos = {}; wear(o.team, look); wear(o.team ^ 1, o.k === 'set' ? look : PLAIN); });
    dress(); n = 0; hang();
  }
  const hang = () => $$('#shopitems .pic:empty').forEach(m => { const c = shots.get(m.dataset.key); if (c) m.append(c); });
  function shopDraw() {
    const box = $('#shopitems'), foc = document.activeElement?.dataset?.i, eq = Wallet.worn(shopK, armT), have = Wallet.has(shopK, shopI, armT), per = PERPIECE[shopK], who = LOADOUT[armT].name, it = SHOP[shopK].items[shopI]; $('#coins').textContent = Wallet.me.gems; $$('#shopwho button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.t === armT)); $('#shoplv').hidden = shopK !== 'set'; $$('#shoplv button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.l === shopLv)); $$('#shoptabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.k === shopK));
    const pics = Object.fromEntries(Object.keys(SHOP[shopK].items).map(i => [i, shotOf(i)])); shots.want(Object.values(pics));
    box.innerHTML = Object.entries(SHOP[shopK].items).map(([i, o]) => `<button type="button" data-i="${i}" aria-pressed="${i === shopI}"><span class="pic" data-key="${pics[i].key}"></span><b>${o.n}</b><small>${i === eq ? per ? 'In use' : 'Wearing' : Wallet.has(shopK, i, armT) ? 'Owned' : `<i class="gem"></i>${o.p}`}</small></button>`).join(''); hang(); if (foc) box.querySelector(`[data-i="${foc}"]`)?.focus();
    const b = $('#shopbuy'); b.disabled = shopI === eq; b.innerHTML = per && have ? shopI === eq ? 'In use' : `Give to ${who}` : shopI === eq ? 'Wearing it' : have ? 'Wear it' : `Buy for <i class="gem"></i>${it.p}`; $('#shoptry').textContent = shopK === 'ko' ? 'Show knockout' : 'Test fire'; const about = (it.t ? it.t + ' ' : shopI === 'issue' ? `Every gun fires a round of its own. This ${who.toLowerCase()} fires ${ROUNDS[armT][1]}. ` : '') + (per ? `Bought for one kind of piece at a time: this one is for your ${who.toLowerCase()}${shopK === 'ko' ? ', and plays when it wins a fight' : ''}. ` : shopK === 'set' && KITS[shopI] ? `At level 100 this ${who.toLowerCase()} has: ${lookName(shopI, armT, 3).toLowerCase()}. ` : ''); $('#shopnote').innerHTML = `${about}<span class="how${about ? '' : ' only'}">Gems come from campaign kings, ranked wins, and beating Warlord or Master.</span>`;
  }
  Wallet.changed = () => { Ascend.foes(); if (view === 'ascend') ascendDraw(); if (view === 'trials') trials.draw(); if (view === 'account') accountDraw(); if (view === 'shop') shopDraw(); if (view === 'menu') show('menu'); if (view === 'rank') rankDraw(true); };

  /* ---------- campaign map ---------- */
  let map = null, isle = -1;
  /* ---------- shop round: the army on the board, and gold to spend on it before the next level ---------- */
  let campAt = 0; const campStage = () => stage || (Spring.on ? Spring.stage(spring.next()) : STAGES[campAt]);
  function openCamp(at) { if (tut && !tut.camp) lessonStop(); campAt = Math.max(0, Math.min(499, Wallet.me.stars.length, at)); show('camp'); $('#camp h2').textContent = Spring.on ? 'Barracks' : 'Shop round'; season(campStage().season); $('#campsay').textContent = 'Buy pieces, or open an upgrade tree. Click a piece on the board to move or dismiss it.'; campSel = G.cur = -1; orbit.gy = orbit.yaw = 0; orbit.gp = .92; orbit.zoom = innerWidth > 900 ? 1.16 : 1; orbit.gt.set(0, .1, .4); campDraw(true); $('#campplay').focus({ preventScroll: true }); }
  function campDraw(fresh) {
    const M = Wallet.me, st = campStage(), act = document.activeElement?.dataset?.do; if (fresh) { dress(); G.S = stageStart(st, M.field); G.X = null; G.dead = [[], []]; G.last = null; sync(); campMarks(); if (Spring.on) spring.camp(); }
    $('#campgold').textContent = Wallet.me.coins; $('#campsize').textContent = `${Wallet.size} of ${Wallet.cap} places filled${Spring.on ? `. Up to ${FIGHTERS} take part in a level` : ''}`; $('#campnext').innerHTML = `Next is <b>${st.sp ? '' : levelTag(campAt) + ': '}${esc(st.n)}</b>. ${st.boss ? 'A king\u2019s castle. ' : ''}You face ${foeText(st)}`; $('#campaim').innerHTML = brief(st) + (st.goal.k === 'promote' && !M.army[1] ? '<p class="modline"><b>You have no pawns.</b> Buy one, or beat their king instead.</p>' : ''); $('#campplay').textContent = st.sp ? 'Play' : `Play level ${st.k + 1}`;
    $('#camprows').innerHTML = [6, 5, 4, 3, 2, 1].map(t => { const lv = M.troops[t], n = M.army[t], c = Wallet.cost(t), name = LOADOUT[t].name;
      const up = Wallet.ready(t), all = NODES.every(q => lv.n[q.id] === q.ranks); return `<li><button type="button" class="who" data-do="see${t}" aria-label="${name}, details"><i>${GLYPH[t]}</i><span><b>${name}${t < 6 ? ` ×${n}` : ''}</b><small>Level ${levelOf(lv)}</small></span></button>`
        + (t < 6 ? `<button type="button" data-do="buy${t}" ${c ? '' : 'disabled'} aria-label="Buy a ${name}">${c ? `<span class="bw">Buy </span><i class="coin"></i>${c}` : n >= MOST[t] ? 'Max' : Wallet.away && !Wallet.away.has(t) ? 'Not yet yours' : 'Army full'}</button>` : '<span class="nobuy">Only one</span>') + `<button type="button" class="up ${up ? 'go' : ''}" data-do="see${t}">${art('crown')}<span>Upgrades</span>${all ? '<em>Full</em>' : up ? `<em>${up} ready</em>` : ''}</button></li>`; }).join('');
    if (act) $(`#camprows [data-do="${act}"]`)?.focus();
  }
  const campPoof = t => { for (const [s, f] of G.figs) if (!f.team && (t < 0 ? f.type === -t : s === t)) { const p = pos(s); arena.sparks.emit(p.x, .5, p.z, '#ffd24a', 16, { v: 1.4, up: 3, life: .8, size: .07, g: 3, spread: .25 }); settle(f); } };
  $('#camprows').onclick = e => { const b = e.target.closest('button'), m = /^(see|buy)(\d)$/.exec(b?.dataset.do || ''); if (!m) return; Sound.wake(); const t = +m[2], k = m[1]; if (k === 'see') return openTroops(campAt, t);
    const need = Wallet.cost(t), at = Wallet.recruit(t), ok = at >= 0, r = null; if (ok) Awards.check();
    $('#campsay').textContent = !ok ? `You need ${need - Wallet.me.coins} more gold.` : k === 'buy' ? `A ${LOADOUT[t].name.toLowerCase()} joins on ${named(sqOf(at))}. Click a square to stand it somewhere else.` : r.say; Sound.play(ok ? r?.grand ? 'win' : 'coin' : 'bad'); if (at >= 0) campSel = sqOf(at); campDraw(ok); if (ok) campPoof(k === 'buy' ? sqOf(at) : -t); };
  $('#campplay').onclick = () => { Sound.wake(); if (Spring.on) return spring.play(spring.next()); guard(() => begin(null, { stage: STAGES[campAt] })); lessonStop(); }; $('#campmap').onclick = () => Spring.on ? spring.open(0, 'barracks') : openMap(campAt);
  /* Setting the army out: click a piece of yours, then the square it should stand on. */
  let campSel = -1; const sqOf = q => (q >> 3) * 16 + (q & 7), qOf = s => (s >> 4) * 8 + (s & 7), named = s => 'abcdefgh'[s & 7] + ((s >> 4) + 1), tell = s => $('#campsay').textContent = s;
  function campMarks() {
    marks.clear(); const put = (k, s, y) => { const m = new THREE.Mesh(mg, MARK[k]); m.position.copy(pos(s)); m.position.y = y; m.renderOrder = y * 1000; marks.add(m); };
    goalMarks(campStage(), put); if (campSel >= 0) { put('sel', campSel, .008); for (let q = 0; q < ROWS * 8; q++) if (!Wallet.me.field[q]) put('dot', sqOf(q), .01); } if (G.cur >= 0) put('cur', G.cur, .012);
    const b = $('#campsell'), t = campSel >= 0 ? Wallet.me.field[qOf(campSel)] : 0; b.disabled = !t || t === 6; b.innerHTML = t && t < 6 ? `Dismiss ${LOADOUT[t].name.toLowerCase()} <i class="coin"></i>+${Wallet.refund(t)}` : 'Dismiss';
  }
  function campPick(s) {
    if (G.busy === 'camp' || s < 0) { campSel = -1; return campMarks(); } const F = Wallet.me.field, p = G.S.b[s], own = p && p < WALL, home = s >> 4 < ROWS;
    if (campSel >= 0 && s !== campSel && home) {
      const a = campSel, was = F[qOf(s)], f = G.figs.get(a), o = G.figs.get(s); Wallet.move(qOf(a), qOf(s)); campSel = -1; marks.clear(); G.busy = 'camp'; const run = G.run; tell(was ? `${LOADOUT[F[qOf(s)]].name} and ${LOADOUT[was].name.toLowerCase()} change places.` : `${LOADOUT[F[qOf(s)]].name} moves to ${named(s)}.`);
      Promise.all([tween(.32, e => { f.root.position.lerpVectors(pos(a), pos(s), e); f.root.position.y = Math.sin(e * Math.PI) * .6; }), o ? tween(.32, e => { o.root.position.lerpVectors(pos(s), pos(a), e); o.root.position.y = Math.sin(e * Math.PI) * .25; }) : 0]).then(() => { if (run !== G.run || view !== 'camp') return; G.busy = true; Sound.play('place'); campDraw(true); }); return;
    }
    if (own) { campSel = s === campSel ? -1 : s; if (campSel >= 0) { Sound.play('pick'); tell(`${LOADOUT[p].name} on ${named(s)}. Click a square in your first ${ROWS} rows to move it${p === 6 ? '' : ', or dismiss it'}.`); } }
    else if (campSel >= 0) { Sound.play('bad'); tell(`Your pieces have to start in the first ${ROWS} rows.`); } else if (p === WALL) tell('Nothing can stop on this square or slide through it. Knights jump over it.'); else if (p) tell(`Their ${LOADOUT[p & 7].name.toLowerCase()}, level ${campStage().troops[p & 7]}.`); campMarks();
  }
  $('#campsell').onclick = () => { if (campSel < 0) return; const s = campSel, t = Wallet.dismiss(qOf(s)); if (!t) { Sound.play('bad'); return tell('Your king needs at least one piece.'); } const p = pos(s); arena.sparks.emit(p.x, .4, p.z, '#ffd24a', 24, { v: 1.6, up: 3, life: .8, size: .07, g: 3, spread: .2 }); Sound.play('coin'); campSel = -1; tell(`The ${LOADOUT[t].name.toLowerCase()} on ${named(s)} leaves your army.`); campDraw(true); };
  $('#camptidy').onclick = () => { Wallet.arrange(); campSel = -1; Sound.play('place'); tell('Your army is back in its usual places.'); campDraw(true); };

  function openMap(at = Math.min(499, Wallet.me.stars.length), next) { if (!map) map = new CampaignMap(scene); show('map'); map.refresh(Wallet.me.stars); map.jump(Math.max(0, Math.min(map.open, at))); isle = -1; if (next !== undefined) map.go(next); mapDraw(); $('#mapplay').focus({ preventScroll: true }); }
  function walk(i) { if (i > map.open) { Sound.play('bad'); $('#mapfoe').textContent = `Clear level ${STAGES[map.open].k + 1} first.`; return; } const was = map.goal; map.go(i); if (map.goal !== was) Sound.play('pick'); mapDraw(); }
  function mapDraw() {
    const i = map.goal, st = STAGES[i], M = Wallet.me, s = M.stars[i] || 0, g = store.get('game'), kept = g?.stage === i && g.now?.log?.length, avg = Object.values(M.troops).reduce((a, b) => a + levelOf(b), 0) / 6;
    $('#mapseasons').innerHTML = WORLDS.map((W, w) => `<button type="button" data-w="${w}" aria-pressed="${w === st.w}" class="${w * 100 > map.open ? 'locked' : ''}">${W.n}</button>`).join('');
    $('#mapworld').textContent = `${WORLDS[st.w].n}, level ${st.k + 1} of 100`; $('#map h2').textContent = st.n; $('#mapaim').innerHTML = brief(st); $('#mapfoe').innerHTML = `${WORLDS[st.w].guard}: ${foeText(st)} Yours average level ${Math.round(avg)}.${st.k === 99 ? ' The way to ' + (st.w < 4 ? WORLDS[st.w + 1].n.replace('Hell', 'hell') : 'the end') + ' lies behind this king.' : ''}`;
    $('#mapgoals').innerHTML = goals(st, [s > 0, s > 1, s > 2]); $('#mappay').innerHTML = s ? `Clearing it again pays <i class="coin"></i>${Ascend.gain(st.reward * .35)}` : `Pays <i class="coin"></i>${Ascend.gain(st.reward)}, plus <i class="coin"></i>${Ascend.gain(st.perStar)} for each star${st.boss ? ` and <i class="gem"></i>${st.k === 99 ? 10 : 2} for the king` : ''}`; $('#mapstars').textContent = `${M.stars.reduce((a, b) => a + b, 0)}`; $('#mapcoins').textContent = Wallet.me.coins;
    $('#mapplay').textContent = kept ? 'Continue level' : `Play level ${st.k + 1}`; $('#mapagain').hidden = !kept; $('#mapprev').disabled = !i; $('#mapnext').disabled = i >= map.open;
  }
  const playStage = fresh => { Sound.wake(); const i = map.goal, g = store.get('game'); if (!fresh && g?.stage === i && g.now?.log?.length) return begin(g); guard(() => begin(null, { stage: STAGES[i] })); };
  $('#mapplay').onclick = () => playStage(); $('#mapagain').onclick = () => playStage(true); $('#mapprev').onclick = () => walk(map.goal - 1); $('#mapnext').onclick = () => walk(map.goal + 1); $('#mapback').onclick = () => show('menu'); $('#maptroops').onclick = () => { Sound.wake(); openCamp(map.goal); }; $('#mapseasons').onclick = e => { const b = e.target.closest('button'); if (!b) return; const w = +b.dataset.w, go = () => { map.jump(Math.min(map.open, w * 100 + (w === STAGES[map.open].w ? 99 : 0))); mapDraw(); }; if (w * 100 <= map.open) return go(); Sound.play('bad'); $('#mapfoe').textContent = `Clear every level of ${WORLDS[w - 1].n.toLowerCase()} to open ${WORLDS[w].n.toLowerCase()}.`; };
  addEventListener('keydown', e => { if (view !== 'map' || !$('#dialog').hidden) return; const d = { ArrowRight: 1, ArrowUp: 1, KeyD: 1, KeyW: 1, ArrowLeft: -1, ArrowDown: -1, KeyA: -1, KeyS: -1 }[e.code]; if (d) { e.preventDefault(); if (!e.repeat) walk(Math.max(0, map.goal + d)); } else if (e.code === 'Enter' && document.activeElement.tagName !== 'BUTTON') { e.preventDefault(); playStage(); } });
  function mapTick(dt) { map.tick(dt, T, camera); const w = STAGES[map.at].w; if (w !== isle) { isle = w; season(WORLDS[w].season); } const p = map.tok.root.position; world.focus(mapC.set(p.x + map.g.position.x, 50, p.z), 14); }
  const mapC = new THREE.Vector3();

  /* ---------- tutorial: one capture, one gunfight and one shop round, each step waiting for the player to do it ---------- */
  const LESSON = { i: -1, tut: 1, w: 0, k: 0, boss: false, lv: 1, army: [0, 1, 0, 0, 0, 0, 1], kind: 'mixed', form: 'line', goal: { k: 'mate' }, flag: 0, blocks: [], mod: '', troops: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1, 6: 1 }, star: 0, extra: [['fast', 99], ['few', 9]], n: 'Tutorial', level: 0, map: 0, world: 1, season: 'spring', skill: .02, reward: 0 };
  let tut = null; const ME = 0x03, IT = 0x63;
  function lessonStart() { const f = Array(ROWS * 8).fill(0); f[3] = 4; f[4] = 6; const S = stageStart(null, f); S.b[IT] = 9; S.b[0x76] = 14; S.k[1] = 0x76; return S; }
  const STEPS = [
    { say: 'This is your rook. Click it to pick it up.', at: ME, lets: s => s === ME, ok: () => G.sel === ME },
    { say: 'The red ring marks an enemy you can take. Click the pawn.', at: IT, lets: s => s === IT, ok: () => arena.on },
    { say: 'Taking a piece starts a gunfight. Whoever wins keeps the square.', ok: () => arena.live },
    { say: TOUCH ? 'Drag the left circle to walk.' : () => `Walk with ${Keys.walk()}.`, ok: t => (t.walk += Math.hypot(t.me.vx, t.me.vz) * t.dt) > 5 },
    { say: TOUCH ? 'Drag the picture to look round.' : 'Look round with the mouse.', ok: t => { const a = arena.aim[arena.human].a; t.turn += Math.abs(wrap(a - (t.last ?? a))); t.last = a; return t.turn > .9; } },
    { say: TOUCH ? 'Press Scope to raise your sight.' : () => `Raise your sight with ${Keys.say('scope')}. ${arena.toggle ? 'Press again to lower it.' : 'It stays up while you hold.'}`, ok: t => t.me.scope },
    { say: TOUCH ? 'Tap a lean button to peek round cover. Tap it again to stand up.' : () => `${arena.leantap ? 'Press' : 'Hold'} ${Keys.say('leanr')} to lean right, or ${Keys.say('leanl')} to lean left. ${arena.leantap ? 'Press it again to stand up. ' : ''}You can shoot round a wall while most of you stays hidden.`, ok: t => (t.lean = (t.lean || 0) + (Math.abs(t.me.lean) > .6 ? t.dt : 0)) > .4 },
    { say: TOUCH ? 'Find the pawn and press Shoot. Hit it three times.' : () => `Find the pawn and shoot with ${Keys.say('fire')}. Each press is one shot, and you can shoot with your sight up too. Hit it three times.`, ok: t => t.hits >= 3 },
    { say: TOUCH ? 'Press Dash. Bullets pass through you while you dash.' : () => `Dash with ${Keys.say('dash')}. Bullets pass through you while you dash.`, ok: t => t.me.mode === 'dash' },
    { say: 'Now finish it. This time it shoots back, so use the walls and crates.', go: () => { arena.brains[1 - arena.human] = makeBrain(.02); }, ok: () => !arena.on || arena.D.over },
    { say: 'You won, so your rook takes the square.', lets: () => false, ok: () => !arena.on && !G.busy && G.S.side === 0 && !G.S.b[ME] },
    { say: 'You win by taking the king, never by checkmate. This one has no army left, so any piece can attack it from anywhere. Click your rook.', at: IT, lets: s => s === IT, ok: () => G.sel === IT },
    { say: 'Now click the king.', king: 1, lets: s => s === G.S.k[1], ok: () => arena.on },
    { say: 'Beat the king and the game is yours. It has the strongest gun, so keep moving and use cover.', ok: () => false }];
  const SHOPSTEPS = [
    { say: 'After every level comes a shop round. Gold buys more pieces. Buy another pawn.', at: '[data-do=buy1]', ok: t => Wallet.me.army[1] > t.pawns },
    { say: 'Each kind of piece has an upgrade tree. Open the one for your pawns.', at: '#camprows li:last-child .up', ok: () => view === 'arm' && armT === 1 },
    { say: 'Attack, Skill and Guard climb side by side and join at the top. The square ones teach abilities. Pick Attack or Skill in the bottom row and press Upgrade.', at: '#armbuy', ok: t => Object.values(Wallet.me.troops[1].n).length > t.gun },
    { say: 'That upgrade works for every pawn you own. Press Done to go back to your army.', at: '#armback', ok: () => view === 'camp' },
    { say: 'You choose where everyone stands. Click a piece on the board, then a square in your first three rows.', at: null, ok: t => JSON.stringify(Wallet.me.field) !== t.field },
    { say: 'Every level has its own goal, shown here. Reaching it opens their king to attack from anywhere, and taking the king wins.', at: '#campaim' },
    { say: 'That is everything. Press Play when you are ready.', at: '#campplay', last: 1 }];
  function lesson() { lessonStop(); begin(null, { stage: LESSON }); tut = { n: 0, walk: 0, turn: 0, hits: 0, fights: 0 }; lessonSay(); }
  const lessonLets = s => { const q = !tut.camp && STEPS[tut.n]; return !q || !q.lets || q.lets(s); };
  const said = q => typeof q.say === 'function' ? q.say() : q.say;
  function lessonSay() {
    $$('.point').forEach(e => e.classList.remove('point')); const L = tut.camp ? SHOPSTEPS : STEPS, q = L[tut.n], all = STEPS.length + SHOPSTEPS.length; $('#coach').hidden = false; $('#coach p').textContent = said(q); $('#coachn').textContent = `${tut.n + 1 + (tut.camp ? STEPS.length : 0)} of ${all}`; $('#coachnext').hidden = !tut.camp; $('#coachnext').textContent = q.last ? 'Got it' : 'Next'; $('#coachskip').hidden = !!q.last;
    if (typeof q.at === 'string') { const e = $(q.at); e?.classList.add('point'); e?.scrollIntoView?.({ block: 'nearest' }); } q.go?.(); drawMarks();
  }
  function lessonNext() { tut.n++; if (tut.n >= (tut.camp ? SHOPSTEPS : STEPS).length) return lessonStop(); Sound.play('mark'); lessonSay(); }
  function lessonStop() { if (!tut) return; tut = null; $('#coach').hidden = true; $$('.point').forEach(e => e.classList.remove('point')); if (!Wallet.me.tut) { Wallet.me.tut = 1; Wallet.save(); } }
  function lessonOver(won) {
    if (!won) return dialog('That one got away', ['<p>It happens. Step behind a wall when it shoots, and lead your shots a little.</p>'], [['Try again', lesson], ['Skip the tutorial', () => { lessonStop(); openMap(0); }]]);
    if (!tut) tut = {}; if (!Wallet.me.tut) { Wallet.me.tut = 1; Wallet.earn(140); } Object.assign(tut, { camp: 1, n: 0 }); openCamp(Wallet.me.stars.length); Object.assign(tut, { pawns: Wallet.me.army[1], gun: Object.values(Wallet.me.troops[1].n).length, field: JSON.stringify(Wallet.me.field) }); lessonSay();
  }
  /* Watches the player: moves on when a step is done, and keeps the enemy harmless until the last one. */
  function lessonTick(dt) {
    if (tut.camp) { if (view !== 'camp' && view !== 'arm') return lessonStop(); const q = SHOPSTEPS[tut.n]; if (q.at && !$('.point')) $(q.at)?.classList.add('point'); if (tut.n < 4) tut.field = JSON.stringify(Wallet.me.field); if (q.ok?.(tut)) lessonNext(); return; }
    tut.dt = dt; if (arena.on && arena.D) {
      const D = arena.D, i = Math.max(0, arena.human), foe = D.f[1 - i]; tut.me = D.f[i]; if (!tut.set) { tut.set = 1; tut.hp = foe.hp; foe.x = 4; foe.z = 21; foe.a = 0; arena.brains[1 - i] = () => ({ mx: 0, mz: 0 }); }
      if (foe.t === 6 && !tut.weak) { tut.weak = 1; foe.hp = foe.max * .45; arena.brains[1 - i] = makeBrain(.02); }
      if (tut.n < 9) { D.t = 0; if (foe.hp < tut.hp - .01) tut.hits++; foe.hp = tut.hp = foe.max; D.f[i].hp = D.f[i].max; }
    }
    if (STEPS[tut.n].ok(tut)) lessonNext();
  }
  $('#coachnext').onclick = () => { if (tut) lessonNext(); }; $('#coachskip').onclick = () => { const c = tut?.camp; lessonStop(); if (!c) openMap(0); };

  /* ---------- ranked ---------- */
  let seek = null, board50 = null; // seek: this page's place in the queue
  async function rankDraw(fetch) {
    const M = Wallet.me, r = rankOf(M.elo); if (document.activeElement !== $('#rnick')) $('#rnick').value = M.nick; $('#rankrejoin').hidden = !ses.get()?.rk; $('#rankme').innerHTML = `${badge(M.elo, 92)}<div><h2>${r.name}</h2><p>Rating <b>${M.elo}</b>, best ${M.best}</p><p>${M.w} won, ${M.l} lost</p>${r.next ? `<div class="to"><i style="--v:${((M.elo - r.from) / (r.to - r.from)).toFixed(3)}"></i></div><p>${r.to - M.elo} to ${r.next}</p>` : '<p>The highest rank there is</p>'}</div>`;
    $('#ranks').innerHTML = RANKS.map(([n, e]) => `<div class="${n === r.n ? 'on' : ''}">${badge(e, 40)}<b>${n}</b><small>${e}${n === 'Champion' ? '+' : ''}</small></div>`).join(''); Board.start(true).catch(() => {}); ladderDraw(); if (fetch) { board50 = await Wallet.top(); if (view === 'rank') ladderDraw(); }
  }
  /* The leaderboard: everyone whose rating is known and everyone who has the game open, or only the second. Test saves are listed without a place. */
  let ladderWas = '', ladderTab = '', ladderAt = 0; Board.changed = () => { if (view === 'rank') ladderDraw(); }; $$('#laddertabs input').forEach(i => i.onchange = ladderDraw);
  function ladderDraw() {
    const M = Wallet.me, tab = $('#laddertabs input:checked').value, here = Board.here(), who = new Map(); if (tab === 'all') for (const p of board50 ? board50.map(p => ({ code: p.id, n: txt(p.nick).trim().slice(0, 18), e: Math.round(num(p.elo, 100, 4000)), w: Math.round(num(p.w, 0, 1e6)), l: Math.round(num(p.l, 0, 1e6)) })) : Board.list()) if (p.code !== Board.id) who.set(p.code, p); for (const p of here) who.set(p.code, { ...p, on: 1 });
    const l = [...who.values()].map(p => ({ ...p, n: p.n || 'Player' })); l.push({ n: M.nick || 'You', e: M.elo, w: M.w, l: M.l, x: M.test, me: 1, on: Board.ready }, ...(tab === 'all' ? RIVALS.map(b => ({ n: b.n, e: b.elo, bot: 1 })) : [])); l.sort((a, b) => b.e - a.e || (a.me ? -1 : b.me ? 1 : 0)); const low = board50?.length >= 50 ? Math.min(...board50.map(p => num(p.elo, 100, 4000))) : 0; // below the 50th nobody's place is known
    $('#laddertabs label:last-child span').textContent = Board.ready ? `Online now (${here.length + 1})` : 'Online now'; const alone = Login.on && !window.claude && !Login.me, tell = tab === 'on' ? (Board.ready ? here.length ? '' : 'Nobody else has the game open right now.' : Board.going ? 'Connecting to the other players…' : 'This copy of the game cannot see other players.') : alone ? 'Sign in from the Account screen to put your rating on this list.' : ''; $('#laddersay').hidden = !tell; $('#laddersay').textContent = tell;
    let place = 0; const html = l.map(p => `<li class="${p.me ? 'me' : ''}"><i>${p.x || p.e < low ? '–' : ++place}</i>${badge(p.e, 26)}<b>${p.on ? '<em class="live" role="img" aria-label="Online now" title="Online now"></em>' : ''}${esc(p.n)}${p.me && M.nick ? ' (you)' : ''}</b><small class="${p.bot ? 'bot' : ''}">${p.bot ? 'Computer' : p.x ? 'Test save' : `${p.w} won, ${p.l} lost`}</small><strong>${p.e}</strong></li>`).join(''), ol = $('#ladder'), fresh = !ol.clientHeight || !ladderWas || ladderTab !== tab || Math.abs(ol.scrollTop - ladderAt) < 2; if (html !== ladderWas) ol.innerHTML = ladderWas = html; ladderTab = tab; if (!fresh) return; /* news about others leaves the list where the player scrolled it to */ const me = ol.querySelector('.me'); ol.scrollTop = me.offsetTop - ol.offsetTop - ol.clientHeight / 2 + 20; ladderAt = ol.scrollTop;
  }
  const newCode = () => Array.from({ length: 5 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join(''), myRk = () => ({ rk: 1, state: { elo: Wallet.me.elo, rk: 1 } });
  /* to: the player this page has settled on. no: players it just failed to reach, so the queue tries somebody else first. */
  const offer = () => Online.offer({ code: seek.code, rk: 1, elo: Wallet.me.elo, id: seek.id, to: seek.to, no: seek.no.map(n => n[0]) }), queue = () => { Object.assign(seek, { code: newCode(), pair: '', at: 0, to: '' }); offer(); };
  async function findMatch() {
    Sound.wake(); nick(); $('#ranksay').textContent = 'Connecting…'; const k = await Online.connect(); if (view !== 'rank') return; if (!k) return $('#ranksay').textContent = 'Playing other people works from the game\u2019s claude.ai link while signed in. Computer rivals count for your rating too.'; listen();
    $('#ranksay').textContent = k === 'tabs' ? 'This copy only finds players in other tabs on this computer.' : ''; seek = { t: Date.now(), id: newCode() + newCode(), no: [] }; queue(); netUi(true); seekTick();
  }
  /* Everyone in the queue sorts it the same way and pairs neighbours, so two pages pick each other without a referee. */
  function seekTick() {
    if (!seek || view !== 'rank') return; const now = Date.now(), s = Math.floor((now - seek.t) / 1000); $('#rankwaiting').textContent = net ? 'Found someone. Joining…' : Online.ready ? `Looking for a player near ${Wallet.me.elo}. ${s} s${s > 20 ? '. Nobody yet. A computer rival is ready any time.' : ''}` : `Joining the queue. ${s} s${s > 20 ? '. This is taking longer than it should. Check your internet, or play a computer rival.' : ''}`;
    if (net) { if (!net.opp && now - seek.at > (Online.kind === 'peer' ? 14000 : 10000)) { seek.no.push([seek.foe, now]); net.set({ end: [net.gn, 'cancel'] }); dropNet(); queue(); } return; }
    if (seek.no.length && now - seek.no[0][1] > 30000) { seek.no.shift(); offer(); }
    const l = [{ code: seek.code, elo: Wallet.me.elo, id: seek.id, to: '', no: seek.no.map(n => n[0]) }, ...Online.seekers()].sort((a, b) => a.elo - b.elo || (a.code < b.code ? -1 : 1)), [p, first] = pairUp(l, seek.code), key = p ? p.code : '', asked = p?.to === seek.code; if (key !== seek.pair) { seek.pair = key; seek.at = now; if (!asked) return; } if (!key || (!asked && now - seek.at < 1500)) return;
    seek.at = now; seek.foe = p.id; seek.to = key; offer(); tryOpen(newMatch(!first ? { code: key, ...myRk() } : { code: seek.code, host: true, side0: Math.random() < .5 ? 0 : 1, ...myRk() }));
  }
  /* The two closest ratings meet first, then the next two. Whoever has settled on somebody is left alone, and a player who has settled on this page is taken at once. Gives the player this page meets, and whether this page hosts. */
  function pairUp(l, me) {
    const I = l.findIndex(p => p.code === me), ok = (a, b) => !a.no.includes(b.id) && !b.no.includes(a.id), h = l.findIndex(p => p.to === me && ok(p, l[I])); if (h >= 0) return [l[h], I < h];
    const busy = new Set(l.flatMap(p => p.to ? [p.code, p.to] : [])); busy.delete(me); const f = l.filter(p => !busy.has(p.code)), all = [];
    for (let i = 0; i < f.length; i++) for (let j = i + 1; j < f.length; j++) if (ok(f[i], f[j])) all.push([f[j].elo - f[i].elo, i, j]); all.sort((a, b) => a[0] - b[0] || a[1] - b[1] || a[2] - b[2]);
    const met = new Set(); for (const [, i, j] of all) { if (met.has(i) || met.has(j)) continue; if (f[i].code === me) return [f[j], true]; if (f[j].code === me) return [f[i], false]; met.add(i).add(j); } return [null, false];
  }
  function stopSeek() { if (seek && net?.rk) net.set({ end: [net.gn, 'cancel'] }); seek = null; dropNet(); Online.offer(null); netUi(false); $('#ranksay').textContent = ''; }
  const playRival = () => { Sound.wake(); nick(); const e = Wallet.me.elo, l = RIVALS.map(b => [Math.abs(b.elo - e) + Math.random() * 160, b]).sort((a, b) => a[0] - b[0]); if (seek) stopSeek(); guard(() => begin(null, { rk: l[0][1] })); };
  $('#rankfind').onclick = () => guard(findMatch); $('#rankbot').onclick = $('#rankbot2').onclick = playRival; $('#rankstop').onclick = stopSeek; $('#rankback').onclick = () => { stopSeek(); show('menu'); };

  /* ---------- online ---------- */
  let lobbyOff = null, askedAway = false; const ses = { get() { try { return JSON.parse(sessionStorage.getItem('duelchess.net')); } catch (e) { return null; } }, set(v) { try { v ? sessionStorage.setItem('duelchess.net', JSON.stringify(v)) : sessionStorage.removeItem('duelchess.net'); } catch (e) {} } };
  const tag = () => net.gn * 1000 + G.ply, say = t => $('#netsay').textContent = t;
  function netSave() { if (net) ses.set({ code: net.code, host: net.host, side0: net.side0, gn: net.gn, cid: net.cid, opp: net.opp, mv: net.mv, fr: net.fr, rk: rk && net.rk ? rk : null, now: snap() }); }
  function listen() { if (!lobbyOff) lobbyOff = Online.lobby.onPeers(() => view === 'online' ? lobbyDraw() : seekTick(), () => { lobbyOff = null; Online.going = null; if (seek) stopSeek(); $('#ranksay').textContent = 'The connection dropped. Try again.'; say('The connection dropped. Go back to the menu and open this again.'); }); }
  async function openLobby() {
    $('#nick').value = Wallet.me.nick; $('#rejoin').hidden = !ses.get(); netUi(false); say('Connecting…'); const k = await Online.connect(); if (view !== 'online') return;
    $('#netmain').hidden = !k; $('#gamesbox').hidden = k === 'peer'; say(k === 'peer' ? 'Create a game and send your friend the link. It opens the game and joins you straight away.' : k === 'room' ? 'Create a game and send your friend its code, or pick one from the list. They need to have this page open too.' : k ? 'This copy only links tabs on this computer. To play someone on another computer, you both need to open the online version.' : 'Online play is not available here. Open the game from its claude.ai link while signed in, then try again.');
    if (k) { listen(); lobbyDraw(); }
  }
  let lobbyWas = ''; function lobbyDraw() { const l = Online.games().slice(0, 12), k = JSON.stringify(l); if (k === lobbyWas && $('#games').childElementCount) return; lobbyWas = k; const u = $('#games'); u.textContent = ''; if (!l.length) { const p = document.createElement('p'); p.textContent = 'Nobody is waiting for a game right now.'; u.append(p); } for (const g of l) { const b = document.createElement('button'); b.type = 'button'; b.textContent = `Play ${g.nick}`; b.onclick = () => join(g.code); u.append(b); } }
  function netUi(waiting) { $('#rankmain').hidden = $('#netmain').hidden = waiting; $('#rankwait').hidden = $('#netwait').hidden = !waiting; }
  const nick = () => { const v = $(view === 'rank' ? '#rnick' : '#nick').value.trim().slice(0, 18); if (v !== Wallet.me.nick) { Wallet.me.nick = v; Wallet.save(); } return v || 'Player'; };
  function newMatch(o) { net?.close(); net = new Match({ nick: nick(), look: Wallet.look, ...o }); const me = net; net.onstart = () => me === net && netBegin(); net.onfull = () => { if (me !== net) return; dropNet(); if (seek) return queue(); netUi(false); say('That game already has two players.'); }; return net; }
  async function tryOpen(m) { try { await m.open(); return true; } catch (e) { if (m === net) { dropNet(); if (seek) { queue(); return false; } netUi(false); say('Could not connect to that game. Try again in a moment.'); } return false; } }
  $('#netnew').onclick = async () => { Sound.wake(); const code = newCode(), m = newMatch({ code, host: true, side0: Math.random() < .5 ? 0 : 1 }); netUi(true); $('#netcode').textContent = code.toUpperCase(); $('#netwaiting').textContent = Online.kind === 'peer' ? 'Getting your link ready…' : 'Waiting for someone to join…'; $('#netlink').hidden = Online.kind !== 'peer'; $('#netlink input').value = `${location.origin}${location.pathname}#join-${code}`; if (await tryOpen(m) && m === net && !m.opp) { $('#netwaiting').textContent = 'Waiting for someone to join…'; Online.offer({ code, nick: m.nick }); } };
  $('#netcopy').onclick = async () => { const i = $('#netlink input'); try { await navigator.clipboard.writeText(i.value); $('#netcopy').textContent = 'Copied'; } catch (e) { i.focus(); i.select(); $('#netcopy').textContent = 'Press Ctrl+C'; } setTimeout(() => $('#netcopy').textContent = 'Copy link', 2500); };
  /* A link that ends in #join-abc12 goes straight into that game. */
  const invited = () => { const c = /^#join-([a-z0-9]{5})$/.exec(location.hash)?.[1]; if (!c) return false; history.replaceState?.(null, '', location.pathname + location.search); Sound.wake(); show('online'); openLobby().then(() => { if (Online.kind && view === 'online') join(c); }); return true; }; addEventListener('hashchange', () => { if (view !== 'play') invited(); });
  async function join(code) { Sound.wake(); code = String(code).trim().toLowerCase(); if (!/^[a-z0-9]{5}$/.test(code)) return say('A game code has five letters and numbers.'); if (ses.get()?.code === code) return $('#rejoin').onclick(); const m = newMatch({ code }); netUi(true); $('#netlink').hidden = true; $('#netcode').textContent = code.toUpperCase(); $('#netwaiting').textContent = 'Joining…'; if (await tryOpen(m)) setTimeout(() => { if (m === net && !m.opp) { dropNet(); netUi(false); say('No open game has that code. Check it with your friend.'); } }, Online.kind === 'peer' ? 20000 : 8000); }
  $('#netjoin').onsubmit = e => { e.preventDefault(); join($('#code').value); }; $('#netcancel').onclick = () => { dropNet(); netUi(false); }; $('#netback').onclick = () => { dropNet(); show('menu'); };
  $('#rnick').onchange = () => { nick(); if (Wallet.me.w + Wallet.me.l) Wallet.post(); };
  $('#rejoin').onclick = $('#rankrejoin').onclick = async () => { Sound.wake(); const s = ses.get(), v0 = view, tell = v0 === 'rank' ? t => $('#ranksay').textContent = t : say; if (!s) return; tell('Connecting…'); const k = await Online.connect(); if (view !== v0) return; if (!k) return tell('Could not connect. Try again in a moment.'); tell(''); listen(); const m = newMatch({ code: s.code, host: s.host, side0: s.side0, gn: s.gn, cid: s.cid, opp: s.opp, mv: s.mv, fr: s.fr, ...(s.rk ? myRk() : {}) }); netUi(true); $('#rankwaiting').textContent = 'Waiting for your opponent to come back…'; $('#netcode').textContent = s.code.toUpperCase(); $('#netwaiting').textContent = 'Waiting for your opponent to come back…'; if (!await tryOpen(m)) { if (!net) { ses.set(s); tell('Could not connect to that game. Try again in a moment.'); } return; } await m.until(() => m.partner.cid); if (m === net) netBegin(s.now, s.rk); };
  function dropNet() { if (!net) return; Online.offer(null); net.close(); if (net.on) ses.set(null); net = null; }
  /* What happened while this page was away: the moves that lead from the board it remembers to the one the opponent shows. A board no legal moves lead to is not believed. */
  function catchUp(now, goal, n) {
    if (n > 2) return now; const like = S => S.b.join() + [S.side, S.castle, S.ep], end = like(goal), step = (S, m, won) => { const B = Chess.clone(S); (won ? Chess.make : Chess.fail)(B, m); return B; };
    const walk = (S, k) => { if (!k) return like(S) === end ? [] : null; for (const m of Chess.legal(S)) for (const won of Chess.isCap(S, m) ? [1, 0] : [1]) { const r = walk(step(S, m, won), k - 1); if (r) return [[m, won], ...r]; } return null; };
    let S = Chess.clone({ ...now.S, b: new Uint8Array(now.S.b) }); const path = walk(S, n); if (!path) return now; const o = { ...now, log: [...now.log], dead: now.dead.map(d => [...d]), seen: { ...now.seen }, rec: now.rec.map(r => [...r]) };
    for (const [m, won] of path) { const cap = Chess.isCap(S, m), p = S.b[won ? Chess.capSquare(S, m) : Chess.from(m)]; o.log.push({ s: Chess.san(S, m), r: cap ? won ? 'won' : 'lost' : '' }); if (cap) o.dead[p >> 3].push(p & 7); S = step(S, m, won); o.rec.push([m, won]); o.last = [Chess.from(m), Chess.to(m)]; o.ply++; const k = Chess.key(S); o.seen[k] = (o.seen[k] || 0) + 1; }
    if (S.open !== goal.open) o.seen = {}; S.open = goal.open; S.half = goal.half; o.S = Chess.pack(S); return o;
  }
  function netBegin(now, was) { net.on = true; net.back = !!now;
    Online.offer(null); seek = null; if (net.rk) net.set({ elo: Wallet.me.elo }); if (net.rk && document.hidden) document.title = 'Match found! Duel chess'; const vs = net.rk ? was || { net: 1, n: net.nickname, elo: num(net.partner.elo, MINELO, 4000) || MINELO } : null; cfg.opp = 'net'; cfg.side = net.side0 ^ net.gn & 1; askedAway = false; net.ended = false; if (!now) net.mv = null; net.set({ gn: net.gn, mv: net.mv, end: null, fin: null, rm: null, d: null, rdy: null, in: null });
    if (now) { const st = net.partner.st, S = st && num(st.g) > net.gn * 1000 + now.ply && unpackS(st); if (S) now = catchUp(now, S, num(st.g) - net.gn * 1000 - now.ply); }
    begin(now && { cfg: { opp: 'net', side: cfg.side }, now, hist: [], rk: vs }, { rk: vs }); Sound.play('horn'); netPush();
  }
  function netPush() { if (!net) return; net.set({ st: { g: tag(), ...packS(G.S) } }); netSave(); }
  function netTick() { // things the opponent can do at any time
    if (!net || !net.opp || cfg.opp !== 'net' || view !== 'play') return; const p = net.partner;
    if (net.away > 20) net.lapse = 1; // only someone whose connection really broke can have lost while away
    if (!G.over && Array.isArray(p.end) && p.end[0] === net.gn) { if (p.end[1] === 'claim' && !net.back && !net.lapse) return; if (p.end[1] === 'cancel') { if (rk && !G.ply) { const n = net.nickname; Wallet.me.pend = 0; Wallet.save(); show('rank'); $('#ranksay').textContent = `${n} stopped before the game began, so nothing was counted.`; } return; } halt(); if (p.end[1] === 'claim') return finish(`You were away too long, so ${net.nickname} claimed the win`, cfg.side ^ 1); return finish(p.end[1] === 'left' ? `${net.nickname} left the game` : `${net.nickname} resigned`, cfg.side); }
    if (!G.over && (net.back || net.lapse) && Array.isArray(p.fin) && p.fin[0] === net.gn && (p.fin[1] === 0 || p.fin[1] === 1)) { halt(); return finish('The game ended while you were away', p.fin[1]); }
    if (G.over && net.state.rm === net.gn + 1 && p.rm !== net.gn + 1 && p.gn !== net.gn + 1 && net.away > 5) { net.set({ rm: null }); return dialog('Your opponent has left', [], [['Menu', () => show('menu')]]); }
    if (!G.over && net.away > 25 && !askedAway && $('#dialog').hidden) { askedAway = true; dialog(net.nickname + ' has lost connection', ['<p>They can come back with the Rejoin button on their online page.</p>'], [['Keep waiting', () => setTimeout(() => askedAway = false, 30000)], ['Claim the win', () => { if (net && net.away > 5) { net.set({ end: [net.gn, 'claim'] }); halt(); finish('Your opponent lost connection', cfg.side); } }]]); }
    if (G.over && net.state.rm === net.gn + 1 && (p.rm === net.gn + 1 || p.gn === net.gn + 1)) { net.gn++; $('#dialog').hidden = true; return netBegin(); }
    const s = G.over && p.rm === net.gn + 1 ? net.nickname + ' wants a rematch' : ''; if (s && $('#status').textContent !== s) $('#status').textContent = s;
  }
  function halt() { G.run++; arena.close(); tweens.length = 0; $('#wipe').classList.remove('on'); orbit.push = 0; orbit.gt.set(0, .1, 0); board(); sync(); }
  setInterval(() => { netTick(); seekTick(); }, 300);
  const rematch = () => { if (!net || net.away > 5) return dialog('Your opponent has left', [], [['Menu', () => show('menu')]]); net.set({ rm: net.gn + 1 }); $('#status').textContent = `Waiting for ${net.nickname} to accept…`; };
  function quit() { if (stage?.sp) return spring.open(stage.sp); if (stage) return openMap(stage.i); if (!net || G.over) return show(rk ? 'rank' : 'menu'); dialog('Leave this game?', ['<p>Leaving gives your opponent the win.</p>'], [['Keep playing', null], ['Resign', () => { net?.set({ end: [net.gn, 'resign'] }); if (!G.over) { halt(); finish('You resigned', cfg.side ^ 1); } }]]); }

  /* ---------- frame ---------- */
  let fid = 1.5;
  function fidget(dt) { // idle life on the board
    for (const f of G.figs.values()) { const was = f.armed; twirl(f, T); tickArms(f, dt); if (f.armed > 0) { const s = Math.sin(T * 4); setPose(f, IDLE[f.type], 1); f.body.position.y = f.armed * (.08 + s * .025); if (f.cape) flutter(f.cape, T, .1); } else if (was > 0) { f.body.position.y = 0; f.body.rotation.set(0, 0, 0); } }
    if ((fid -= dt) > 0 || CALM) return; fid = .5 + Math.random() * 1.3; const l = [...G.figs.values()].filter(f => !f.armed && !f.want && !f.busy); if (!l.length || (G.busy && view === 'play')) return; const f = l[Math.random() * l.length | 0]; f.busy = true;
    tween(.9, (e, p) => { if (f.armed || f.want) return; const s = Math.sin(p * Math.PI), H = f.head; H.rotation.set(0, 0, 0); H.position.y = 0; if (f.type === 1) H.position.y = Math.abs(Math.sin(p * Math.PI * 2)) * .06; else if (f.type === 2) H.rotation.x = Math.sin(p * Math.PI * 4) * .09; else if (f.type === 3) H.rotation.x = s * .12; else if (f.type === 4) H.rotation.y = s * .5; else if (f.type === 5) H.rotation.y = e * Math.PI * 2; else H.rotation.y = Math.sin(p * Math.PI * 2) * .35; }).then(() => { f.busy = false; f.head.rotation.set(0, 0, 0); f.head.position.y = 0; });
  }
  const eye = new THREE.Vector3();
  function boardCam(dt) {
    const k = 1 - Math.exp(-6 * dt); const turning = LEFT.includes(view) && view !== 'camp'; if (turning) { orbit.gy = orbit.yaw + dt * .06; orbit.gp = .5; }
    orbit.yaw += (orbit.gy - orbit.yaw) * (turning ? 1 : k); orbit.pitch += (orbit.gp - orbit.pitch) * k; orbit.tgt.lerp(orbit.gt, k);
    const asp = camera.aspect, fit = turning ? 13.5 * Math.max(1, .85 / asp) : Math.max(12.9, 5.1 / (Math.tan(.3665) * asp) + 3.2), want = fit * orbit.zoom * (1 - orbit.push); orbit.dist += (want - orbit.dist) * k;
    const c = Math.cos(orbit.pitch); eye.set(Math.sin(orbit.yaw) * c, Math.sin(orbit.pitch), Math.cos(orbit.yaw) * c).multiplyScalar(orbit.dist).add(orbit.tgt); camera.position.copy(eye); camera.lookAt(orbit.tgt);
  }
  function tick(dt) {
    T += dt; Music.set(arena.on && arena.live, arena.on ? arena.heat : 0, !!(arena.on && arena.D?.boss));
    for (let i = tweens.length - 1; i >= 0; i--) { const w = tweens[i]; if (!w) continue; w.t += dt; const p = Math.min(1, w.t / w.d); w.f(w.ease(p), p); if (p >= 1) { const j = tweens.indexOf(w); if (j >= 0) tweens.splice(j, 1); w.r(); } }
    if (noteT && T > noteT) { noteT = 0; $('#news').hidden = true; } if (tut) lessonTick(dt);
    if (arena.on) arena.tick(dt); else if (view === 'arm' || view === 'shop') armTick(dt); else if (view === 'map') mapTick(dt); else if (view === 'spring') spring.tick(dt); else { boardCam(dt); fidget(dt); hover(); }
    arena.chips.tick(dt); arena.sparks.tick(dt); arena.brass.tick(dt); arena.ammo.tick(dt); if (showing && !ammoShelf()) { showing = false; arena.ammo.clear(); } arena.kos.tick(dt); world.update(dt, T, arena.on || view === 'arm' || view === 'shop' ? ARENA : view === 'map' || view === 'spring' ? mapC : orbit.tgt, camera);
  }
  /* The FPS counter: pictures drawn over the last half second, and how long the slowest of them took to come. */
  let drawn = 0, since = 0, worst = 0; function meter() { $('#fpsbox').hidden = !cfg.showfps; $('#fpsbox').textContent = '-- FPS'; drawn = since = worst = 0; }
  function count(now, gap) { if (!cfg.showfps) return; if (!since || gap > 1000) { since = now; drawn = worst = 0; return; } drawn++; worst = Math.max(worst, gap); if (now - since < 500) return; const r = Math.round(drawn * 1000 / (now - since)); $('#fpsbox').innerHTML = `<b>${r}</b> FPS <small>${Math.round(worst)} ms</small>`; $('#fpsbox').dataset.is = r >= 55 ? 'good' : r >= 30 ? 'fair' : 'poor'; since = now; drawn = worst = 0; }
  let prev = 0, slow = 0, n = 0, turns = 0, seenView = '', still = 0, due = 0; // due: when the next frame may be drawn, if there is a limit
  const draw = () => { if (arena.on) arena.render(renderer); else renderer.render(scene, camera); };
  /* Shadows are drawn again every other frame, or every fourth while nothing on the board moves. */
  function shade() { const v = view + arena.on; still = tweens.length || arena.on ? 0 : still + 1; if (v !== seenView || ++turns % (still > 20 && view === 'play' ? 4 : 2) === 0) renderer.shadowMap.needsUpdate = true; seenView = v; }
  /* Three.js throws a shader away when the last thing using it goes, and has to make it again for the next puff of smoke. Hold on to them all: there are only a few dozen. */
  let held = 0; const hoard = () => { const P = renderer.info.programs; if (P.length === held) return; for (const p of P) if (!p.kept) { p.kept = true; p.usedTimes++; } held = P.length; };
  function loop(now) {
    requestAnimationFrame(loop); const f = document.hasFocus(); if (cfg.fps) { if (now < due - 1.5) return; due = Math.max(due + 1000 / cfg.fps, now); } if (!f && now - prev < 9.5) return; // behind another window every second frame of a fast screen will do, which leaves room for whatever is in front
    const raw = Math.max(.001, (now - prev) / 1000 || .016); count(now, now - prev); prev = now; tick(Math.min(.1, raw)); shotTick(); shade(); draw(); hoard(); if (warmed || n < 40 || view !== 'menu') void 0; else warm(); pace(Math.min(.05, raw), f);
  }
  /* Slower machines get a softer picture. own: the sharpness this computer manages with the game in front. Behind another window frames can be slow for reasons that have nothing to do with the game,
     so whatever is given up there is only lent, and comes back with the first click. And if a softer picture turns out not to be any faster (a laptop saving its battery draws thirty times a second whatever it is given), the sharp one returns. */
  let own = ratio, front = document.hasFocus(), trial = null, stuck = false; const sharpen = r => { ratio = r; n = 41; slow = 0; resize(); if (front) { own = r; store.set('sharp', r); } };
  function pace(dt, f) {
    if (f !== front) { front = f; trial = null; stuck = false; n = Math.min(n, 41); slow = 0; if (f && ratio !== own) sharpen(own); return; }
    if (n === 900 && front) store.set('sharp', ratio); if (++n <= 60) return; slow = slow * .95 + dt * .05; const lim = Math.max(arena.on ? .0185 : .0215, cfg.fps ? 1.15 / cfg.fps : 0);
    if (!stuck && slow > lim && ratio > SOFT && n > (arena.on ? 90 : 150)) { trial = trial || { r: ratio, slow }; sharpen(Math.max(SOFT, ratio * .84)); }
    else if (trial && n === 220) { if (slow > lim && slow > trial.slow * .92) { stuck = true; sharpen(trial.r); } trial = null; }
  }
  /* A page nobody can see is not drawn at all, and everything here used to stop with it. A small clock on the side keeps going what should not wait: an online fight, the computer's move, pieces on their way.
     A fight against the computer is paused instead. */
  let beat = null, last = 0, ran = 0;
  const unseen = () => { const t = performance.now(); if (document.hidden && (seek || net) && t - ran > 300) { ran = t; netTick(); seekTick(); } let d = Math.min(.6, (t - last) / 1000); last = t; if (!document.hidden || view !== 'play' || (arena.on && !arena.net && arena.mode !== 'watch')) return; for (; d > .001; d -= .1) tick(Math.min(.1, d)); };
  document.addEventListener('visibilitychange', () => {
    beat?.terminate(); beat = null; if (!document.hidden) { document.title = 'Duel chess'; prev = performance.now(); n = Math.min(n, 41); slow = 0; return; }
    if (arena.on && arena.live && !arena.net && !arena.rep && !arena.D.over && !arena.paused && arena.mode !== 'watch' && $('#dialog').hidden) pause();
    try { const u = URL.createObjectURL(new Blob(['setInterval(() => postMessage(0), 40)'], { type: 'text/javascript' })); beat = new Worker(u); URL.revokeObjectURL(u); last = performance.now(); beat.onmessage = unseen; } catch (e) { beat = null; }
  });
  /* While the menu is up, have the browser get the hall's shaders ready in the background, so the first fight does not start with a stutter. */
  let warmed = false;
  function warm() {
    warmed = true; const hall = world.hall, was = hall.visible, held = [], g = new THREE.Group(); hall.visible = true;
    try { for (const t of [1, 5]) for (const s of [0, 1]) { const f = buildFigure(t, s); g.add(f.root); held.push(f.weapons[0].clone()); } g.add(samples(true)); held.push(samples()); arena.ammo.ready([0, 1], [1, 5]); arena.ammo.begin(0); arena.ammo.end(true); scene.add(g); renderer.compile(scene, camera); arena.vs.environment = scene.environment; arena.vs.add(...held); renderer.compile(arena.vs, arena.vc); } catch (e) {}
    arena.vs.remove(...held); scene.remove(g); arena.ammo.clear(); hall.visible = was;
  }

  Ascend.foes(); mute(); $('#load').remove(); world.focus(new THREE.Vector3(), 9); { const k = cfg.season === 'cycle' ? 'spring' : cfg.season; world.setSeason(k, true); document.documentElement.style.setProperty('--acc', SEASONS[k].acc); }
  const boot = d => { show('menu'); if (invited()) return; if (d?.playing) { const g = store.get('game'); if (g) begin(g); } };
  window.claude?.hot?.snapshot?.(() => ({ playing: view === 'play' && !G.over })); if (window.claude?.hot?.ready) window.claude.hot.ready(boot); else boot(window.claude?.hot?.data ?? {});
  meter(); requestAnimationFrame(loop); setTimeout(() => Board.start().catch(() => {}), 4000);
  window.game = { spring, G, cfg, arena, orbit, world, renderer, begin, choose, play, show, tick, get net() { return net; }, finish, join, load, openMap, openTroops, openCamp, walk, store, lesson, get tut() { return tut; }, practice, trials, daily, RIVALS, get map() { return map; }, get stage() { return stage; }, preMoves, squareAt, pos, get rk() { return rk; }, sync, turn, fight, draw };
}
