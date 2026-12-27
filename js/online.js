/* How often a fight is sent, in milliseconds: often enough to look smooth, a third of the screen's own rate. */
const NETGAP = 50;
/* Lets something through at most once every NETGAP, sooner when it is urgent, and every so often even if nothing changed. */
function gate(quiet = 400) { let at = 0, was = ''; return (sig, urgent) => { const t = performance.now(); if (!urgent && (t - at < NETGAP || (sig === was && t - at < quiet))) return false; at = t; was = sig; return true; }; }
/* Online play. Two pages meet in a named room and each keeps one small object of absolute state there, so a lost message never matters.
   Whoever created the game runs the fights and shares what happens; the other page sends its controls and draws the result. */
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const num = (v, a = -1e6, b = 1e6) => { v = typeof v === 'number' || typeof v === 'string' ? +v : 0; return Math.max(a, Math.min(b, Number.isFinite(v) ? v : 0)); }, txt = v => typeof v === 'string' ? v : '';

/* Stand-in for the online room when the game runs from this computer: links tabs of one browser. */
function tabRoom(name) {
  const ch = new BroadcastChannel('duelchess.' + name), id = Math.random().toString(36).slice(2), all = new Map(), fns = new Set(); let mine = {}, due = 0;
  const cast = () => { due = 0; ch.postMessage({ id, p: mine }); }, fire = () => fns.forEach(f => f({ peers: api.peers() }));
  ch.onmessage = e => { const d = e.data; if (d.bye) all.delete(d.id); else { const fresh = !all.has(d.id); all.set(d.id, { peer: d.id, presence: d.p, sameTab: false, updatedAt: Date.now() }); if (fresh) cast(); } fire(); };
  const beat = setInterval(() => { cast(); for (const [k, p] of all) if (Date.now() - p.updatedAt > 6000) { all.delete(k); fire(); } }, 1000), bye = () => ch.postMessage({ id, bye: 1 }); addEventListener('pagehide', bye);
  const api = { presence: async p => { mine = { ...mine, ...p }; for (const k in mine) if (mine[k] === null) delete mine[k]; due = due || setTimeout(cast, 25); }, peers: () => [{ peer: id, presence: mine, sameTab: true }, ...all.values()], onPeers: f => { fns.add(f); setTimeout(fire); return () => fns.delete(f); }, leave: async () => { bye(); clearInterval(beat); clearTimeout(due); removeEventListener('pagehide', bye); ch.close(); } };
  cast(); return api;
}

/* Playing from an ordinary website: the two browsers talk straight to each other. A free public service (PeerJS) only introduces them, using the game code. */
const peerLib = () => window.Peer ? Promise.resolve() : new Promise((r, j) => { const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/peerjs@1.5.4/dist/peerjs.min.js'; s.onload = r; s.onerror = () => j(new Error('peerjs')); document.head.append(s); });
async function peerRoom(name, host) {
  await peerLib(); const id = 'duelchess-' + name, all = new Map(), fns = new Set(), lines = new Set(); let mine = {}, dead = false, P = null, line = null;
  const fire = () => fns.forEach(f => f({ peers: api.peers() })), send = d => { for (const c of lines) try { c.send(d); } catch (e) {} };
  const hook = c => { const drop = () => { if (!lines.delete(c) && !all.has(c.peer)) return; all.delete(c.peer); fire(); if (!host && !dead) setTimeout(call, 1200); };
    c.on('open', () => { lines.add(c); c.send({ full: mine }); }); c.on('close', drop); c.on('error', drop);
    c.on('data', d => { if (!d || typeof d !== 'object' || (host && lines.size > 3)) return; const q = all.get(c.peer) || { peer: c.peer, presence: {}, sameTab: false }; q.updatedAt = Date.now(); if (d.full && typeof d.full === 'object') q.presence = { ...d.full }; else if (d.p && typeof d.p === 'object') { q.presence = { ...q.presence, ...d.p }; for (const k in q.presence) if (q.presence[k] === null) delete q.presence[k]; } else if (all.has(c.peer)) return; all.set(c.peer, q); fire(); }); };
  const call = () => { if (dead || !P || P.destroyed || lines.size) return; line = P.connect(id, { reliable: true }); hook(line); setTimeout(() => { if (!dead && !lines.size) call(); }, 5000); };
  const api = { presence: async p => { mine = { ...mine, ...p }; for (const k in mine) if (mine[k] === null) delete mine[k]; send({ p }); }, peers: () => [{ peer: 'me', presence: mine, sameTab: true }, ...all.values()], onPeers: f => { fns.add(f); setTimeout(fire); return () => fns.delete(f); }, leave: async () => { dead = true; clearInterval(beat); send({ full: {} }); setTimeout(() => P?.destroy(), 200); } };
  const beat = setInterval(() => { send({ hb: 1 }); for (const [k, q] of all) if (Date.now() - q.updatedAt > 9000) { all.delete(k); for (const c of lines) if (c.peer === k) { lines.delete(c); try { c.close(); } catch (e) {} } fire(); if (!host) setTimeout(call, 200); } }, 2500);
  await new Promise((r, j) => { const late = setTimeout(() => j(new Error('timeout')), 15000), start = () => { P = host ? new Peer(id) : new Peer(); P.on('open', () => { clearTimeout(late); r(); if (!host) call(); }); P.on('connection', hook); P.on('disconnected', () => { if (!dead && !P.destroyed) setTimeout(() => { try { P.reconnect(); } catch (e) {} }, 1500); }); P.on('error', e => { if (dead) return; if (e.type === 'unavailable-id') { P.destroy(); setTimeout(start, 2000); } else if (e.type === 'peer-unavailable') setTimeout(call, 1500); }); }; start(); });
  return api;
}
/* A list of players on an ordinary website. It needs no server of its own: the first page to join keeps the list, and everyone after that
   connects to it. When the keeper leaves or their connection drops, one of the others takes over.
   tidy: checks one player's entry, which has a code of its own. beat, quiet: how often to say hello, and after how much silence somebody is gone. gap: how long the keeper gathers news before passing it on.
   most: how many can visit. slow: wait longer after each failed try. book, learn: something every page remembers and swaps when it joins; learn says whether any of it was new. */
function peerStar(name, { tidy, beat = 2500, quiet = 12000, gap = 40, most = 60, slow = false, book = null, learn = null }) {
  let ver = 1, fails = 0; const id = 'duelchess-' + name, fns = new Set(), lines = new Map(); let mine = null, P = null, run = 0, on = false, up = false, keeper = false, line = null, heard = 0, others = [], share = 0, off = 0, late = 0;
  const fire = () => fns.forEach(f => f({ peers: api.peers() })), put = (c, d) => { try { if (c.open) c.send(d); } catch (e) {} }, soon = () => 200 + Math.random() * 900;
  const spread = () => { share = 0; if (!keeper) return; const l = [], had = new Set([mine?.code]); for (const [c, q] of lines) if (q.o && !had.has(q.o.code)) { had.add(q.o.code); l.push([c, q.o]); } others = l.map(q => q[1]); for (const [c, q] of lines) { const d = { l: [...(mine ? [mine] : []), ...l.filter(q => q[0] !== c).map(q => q[1])].slice(0, 120) }; if (book && q.b !== ver) { q.b = ver; d.b = book(); } put(c, d); } fire(); };
  const tell = () => { if (keeper) share = share || setTimeout(spread, gap); else if (up) put(line, { o: mine || 0 }); };
  const stop = now => { run++; clearTimeout(late); clearTimeout(share); share = 0; for (const c of lines.keys()) put(c, { bye: 1 }); if (!keeper && up) put(line, { o: 0 }); const p = P; P = line = null; on = up = keeper = false; others = []; lines.clear(); if (p) now ? p.destroy() : setTimeout(() => p.destroy(), 300); };
  const again = ms => { stop(); fire(); if (!mine) return; on = true; const r = run; setTimeout(() => r === run && start(), slow ? ms * Math.min(16, 1.6 ** fails++) : ms); };
  /* Ask for the keeper's name. If it is free this page is the keeper; if it is taken, somebody else is, and this page visits them. */
  async function start() {
    on = true; const r = ++run, live = () => r === run; try { await peerLib(); } catch (e) { if (live()) again(4000); return; } if (!live()) return;
    const p = P = new Peer(id); late = setTimeout(() => live() && !up && again(soon()), 12000);
    p.on('open', () => { if (!live()) return; clearTimeout(late); up = keeper = true; fails = 0; tell(); fire(); }); p.on('connection', c => live() ? greet(c) : c.close());
    p.on('disconnected', () => { if (live()) setTimeout(() => { try { if (live() && !p.destroyed) p.reconnect(); } catch (e) {} }, 1000); });
    p.on('error', e => { if (!live()) return; if (e.type === 'unavailable-id') { if (keeper) return again(soon()); clearTimeout(late); p.destroy(); visit(r); } else if (!up || p.destroyed) again(2000 + soon()); });
  }
  function greet(c) {
    const gone = () => { if (lines.delete(c)) tell(); }; c.on('open', () => { if (!keeper || lines.size >= most) return c.close(); lines.set(c, { o: null, at: Date.now() }); }); c.on('close', gone); c.on('error', gone);
    c.on('data', d => { const q = lines.get(c); if (!q) return; q.at = Date.now(); if (d && typeof d === 'object' && 'o' in d) { q.o = tidy(d.o); if (learn && Array.isArray(d.b) && learn(d.b)) ver++; tell(); } });
  }
  function visit(r) {
    const live = () => r === run, lost = () => { if (live()) again(soon()); }, p = P = new Peer(); late = setTimeout(() => !up && lost(), 9000); p.on('error', () => !up && lost());
    p.on('open', () => { if (!live() || line) return; const c = line = p.connect(id, { reliable: true }); c.on('open', () => { if (!live()) return; clearTimeout(late); up = true; heard = Date.now(); put(c, { o: mine || 0, ...(book ? { b: book() } : {}) }); fire(); }); c.on('close', lost); c.on('error', lost);
      c.on('data', d => { if (!live() || !d || typeof d !== 'object') return; heard = Date.now(); fails = 0; if (d.bye) return lost(); if (learn && Array.isArray(d.b)) learn(d.b); if (Array.isArray(d.l)) { others = d.l.slice(0, 120).map(tidy).filter(o => o && o.code !== mine?.code); fire(); } }); });
  }
  setInterval(() => { if (!up) return; const now = Date.now(); if (!keeper) return now - heard > quiet ? again(soon()) : put(line, { hb: 1 }); for (const [c, q] of lines) if (now - q.at > quiet) { lines.delete(c); try { c.close(); } catch (e) {} tell(); } else put(c, { hb: 1 }); }, beat);
  addEventListener('pagehide', () => { if (!on) return; stop(true); again(500); });
  const api = {
    presence: async p => { if (!('open' in p)) return; clearTimeout(off); mine = tidy(p.open); if (mine && !on) return start(); tell(); if (!mine) off = setTimeout(stop, 1200); },
    peers: () => [{ peer: 'me', presence: { open: mine }, sameTab: true }, ...others.map(o => ({ peer: o.code, presence: { open: o }, sameTab: false }))], onPeers: f => { fns.add(f); setTimeout(fire); return () => fns.delete(f); }, ready: () => up
  };
  return api;
}
/* The ranked queue. Nobody is in it who is not looking for a match. */
const peerQueue = name => peerStar(name, { tidy: o => !o?.rk || !/^[a-z0-9]{5}$/.test(o.code) ? null : { code: o.code, rk: 1, elo: num(o.elo, 100, 4000), id: txt(o.id).slice(0, 12), to: /^[a-z0-9]{5}$/.test(o.to) ? o.to : '', no: (Array.isArray(o.no) ? o.no : []).slice(0, 8).map(v => txt(v).slice(0, 12)) } });
const atHome = () => /^(localhost|127\.0\.0\.1)$/.test(location.hostname), byPeer = () => !window.claude?.use && !!window.RTCPeerConnection && (!atHome() || location.search.includes('peer'));
const Online = {
  kind: '', lobby: null, going: null, joinRoom: null,
  connect() {
    return this.going || (this.going = (async () => {
      let ns = null; if (window.claude?.use) ns = await Promise.race([window.claude.use('room').catch(() => null), new Promise(r => setTimeout(r, 25000))]);
      if (ns) { this.kind = 'room'; this.lobby = ns; this.joinRoom = n => ns.join(n); }
      else if (byPeer()) { this.kind = 'peer'; this.lobby = peerQueue(atHome() ? 'ranked-test' : 'ranked-1'); this.joinRoom = peerRoom; }
      else if (atHome() && window.BroadcastChannel) { this.kind = 'tabs'; this.lobby = tabRoom('lobby'); this.joinRoom = async n => tabRoom(n); }
      else this.going = null; return this.kind;
    })());
  },
  open(rk) { return (this.lobby?.peers() || []).filter(p => !p.sameTab && /^[a-z0-9]{5}$/.test(p.presence?.open?.code || '') && !!p.presence.open.rk === rk); },
  seekers() { return this.open(true).map(p => ({ code: p.presence.open.code, elo: num(p.presence.open.elo, 100, 4000), id: txt(p.presence.open.id), to: txt(p.presence.open.to), no: Array.isArray(p.presence.open.no) ? p.presence.open.no : [] })); },
  get ready() { return this.lobby?.ready ? this.lobby.ready() : !!this.lobby; },
  games() { return this.open(false).map(p => ({ code: p.presence.open.code, nick: (txt(p.presence.open.nick) || 'Someone').slice(0, 18) })); },
  offer(o) { this.lobby?.presence({ open: o }).catch(() => {}); }
};

/* Who is playing right now, and the leaderboard. Every open page tells the others its name, rating and results. On an ordinary website there is no shared database,
   so each page also remembers the players it has heard of and swaps that list with the others: the board fills up again from whoever is around.
   An entry: code (who), n name, e rating, w and l results, t when it was last news, x a test save, which has no place on the board. */
const Board = {
  star: null, room: null, book: new Map(), was: '', changed: () => {}, going: false,
  get pid() { if (this.myid) return this.myid; let p = ''; try { p = localStorage.getItem('duelchess.pid') || ''; } catch (e) {} if (!/^[a-z0-9]{12}$/.test(p)) { p = Array.from({ length: 12 }, () => 'abcdefghjkmnpqrstuvwxyz23456789'[Math.random() * 31 | 0]).join(''); try { localStorage.setItem('duelchess.pid', p); } catch (e) {} } return this.myid = p; },
  get id() { return Wallet.uid || this.pid; },
  tidy(o) { const code = txt(o?.code).slice(0, 90), t = num(o?.t, 0, 1e15); return code.length < 4 || !t || t > Date.now() + 864e5 ? null : { code, n: txt(o.n).trim().slice(0, 18), e: Math.round(num(o.e, 100, 4000)), w: Math.round(num(o.w, 0, 1e6)), l: Math.round(num(o.l, 0, 1e6)), t, ...(o.x ? { x: 1 } : {}) }; },
  /* Take in what others know. The latest word on a player counts, nobody else can say anything about this page's own player, and whoever has not been seen for two months is forgotten. */
  learn(l, quiet) {
    let news = false; const old = Date.now() - 5184e6; for (const q of l.slice(0, 200)) { const p = this.tidy(q), was = p && this.book.get(p.code); if (!p || p.x || p.code === this.id || p.t < old || (was ? was.t >= p.t : !(p.w + p.l))) continue; this.book.set(p.code, p); news = true; }
    if (news && !quiet) { for (const [k, p] of this.book) if (p.t < old) this.book.delete(k); if (this.book.size > 200) this.book = new Map(this.known().slice(0, 200).map(p => [p.code, p])); try { localStorage.setItem('duelchess.board', JSON.stringify(this.known())); } catch (e) {} } return news;
  },
  known() { return [...this.book.values()].sort((a, b) => b.e - a.e); },
  /* Everyone who has a result, best first. */
  list() { return this.known().filter(p => p.w + p.l && p.code !== this.id).slice(0, 100); },
  /* The other players who have the game open now. */
  here() { const l = this.star ? this.star.peers().filter(p => !p.sameTab).map(p => p.presence.open) : this.room ? this.room.peers().filter(p => !p.sameTab).map(p => this.tidy(p.presence?.me)) : [], had = new Set([this.id]); return l.filter(p => p && !had.has(p.code) && had.add(p.code)); },
  get ready() { return this.star ? this.star.ready() : !!this.room; },
  /* Tell the others when the name, rating or results of this player change. */
  sync() { const M = Wallet.me, s = [this.id, M.nick, M.elo, M.w, M.l, M.test].join('|'); if (s === this.was || !(this.star || this.room)) return; this.was = s; const me = this.tidy({ code: this.id, n: M.nick, e: M.elo, w: M.w, l: M.l, t: Date.now(), x: M.test }); if (this.star) this.star.presence({ open: me }); else this.room.presence({ me })?.catch?.(() => {}); },
  /* On a website this runs from the start. On claude.ai and between tabs it uses the room the queue is in, from when the ranked screen is opened. */
  async start(asked) {
    if (this.going) return this.sync(); const heard = () => { if (this.star) this.learn(this.here()); this.changed(); };
    if (byPeer()) { this.going = true; try { this.learn(JSON.parse(localStorage.getItem('duelchess.board')) || [], true); } catch (e) {} this.star = peerStar(atHome() ? 'board-test' : 'board-1', { tidy: o => this.tidy(o), beat: 8000, quiet: 26000, gap: 1000, most: 120, slow: true, book: () => this.known().slice(0, 100), learn: l => this.learn(l) }); this.star.onPeers(heard); }
    else { if (!asked) return; this.going = true; const k = await Online.connect(); if (!k || k === 'peer') return this.going = false; this.room = Online.lobby; this.room.onPeers(heard, () => { this.room = null; this.going = false; this.was = ''; }); }
    this.sync(); clearInterval(this.timer); this.timer = setInterval(() => this.sync(), 4000); this.changed();
  }
};

/* One game's connection. */
class Match {
  constructor(o) { Object.assign(this, { code: '', host: false, side0: 0, gn: 0, opp: null, dead: false, room: null, state: {}, last: null, seen: 0, cid: Math.random().toString(36).slice(2, 12) }, o); this.born = Date.now(); }
  async open() {
    const r = await Online.joinRoom('g-' + this.code, this.host); if (this.dead) return r.leave(); this.room = r;
    r.onPeers(() => this.pump(), () => { if (!this.dead) setTimeout(() => this.dead || this.open().catch(() => {}), 1500); });
    this.set({ ...this.state, cid: this.cid, born: this.born, host: this.host, side0: this.side0, nick: this.nick, look: this.look, opp: this.opp }); this.timer = this.timer || setInterval(() => this.pump(), 400);
  }
  set(p) { Object.assign(this.state, p); this.room?.presence({ ...p }).catch(() => {}); }
  others() { return (this.room?.peers() || []).filter(p => !p.sameTab && p.presence && typeof p.presence.cid === 'string'); }
  get partner() { // the newest page that belongs to the opponent; their last known state while they are away
    let b = null; for (const p of this.others()) if (p.presence.cid === this.opp && (!b || num(p.presence.born, 0, 1e15) > num(b.born, 0, 1e15))) b = p.presence; if (b) { this.last = b; this.seen = Date.now(); } return this.last || {};
  }
  get away() { return this.seen ? Math.max(0, Date.now() - this.seen - 1500) / 1000 : 0; }
  pump() {
    if (this.dead) return; const l = this.others();
    if (!this.opp) {
      if (this.host) { const g = l.find(p => !p.presence.host); if (g) { this.opp = g.presence.cid; this.set({ opp: this.opp }); } }
      else { const h = l.find(p => p.presence.host === true); if (h) { if (h.presence.opp === this.cid) { this.opp = h.presence.cid; this.side0 = h.presence.side0 ? 0 : 1; this.set({ opp: this.opp }); } else if (h.presence.opp) return this.onfull?.(); } }
      if (this.opp) { void this.partner; this.onstart?.(); }
    } else void this.partner;
  }
  get nickname() { return txt(this.partner.nick).slice(0, 18) || 'Opponent'; }
  /* Resolve once check() gives something; never after the match is closed. */
  until(check) { return new Promise(r => { const go = () => { if (this.dead) return clearInterval(i); const v = check(); if (v) { clearInterval(i); r(v); } }; const i = setInterval(go, 40); go(); }); }
  close() { if (this.dead) return; this.dead = true; clearInterval(this.timer); const r = this.room; setTimeout(() => { try { r?.leave()?.catch?.(() => {}); } catch (e) {} }, 700); }
}

/* ---------- positions and fights on the wire ---------- */
const packS = S => { let b = ''; for (let r = 0; r < 128; r += 16) for (let f = 0; f < 8; f++) b += S.b[r + f].toString(16); return { b, m: [S.side, S.castle, S.ep, S.half, S.open | 0] }; };
function unpackS(o) {
  if (!/^[0-9a-f]{64}$/.test(o?.b || '') || !Array.isArray(o.m)) return null; const S = { b: new Uint8Array(128), side: o.m[0] ? 1 : 0, castle: num(o.m[1], 0, 15) | 0, ep: num(o.m[2], -1, 127) | 0, half: num(o.m[3], 0, 200) | 0, open: num(o.m[4] || 0, 0, 3) | 0, k: [-1, -1] };
  for (let i = 0; i < 64; i++) { const s = (i >> 3) * 16 + (i & 7), p = parseInt(o.b[i], 16); if ((p & 7) > 6) return null; S.b[s] = p & 7 ? p : 0; if ((p & 7) === 6) S.k[p >> 3] = s; } return S.k[0] < 0 || S.k[1] < 0 ? null : S;
}
const MODES = ['idle', 'dash', 'win', 'dead'], r2 = v => Math.round(v * 100) / 100, r4 = v => Math.round(v * 1e4) / 1e4;
const packDuel = (D, tag) => ({ n: tag, t: r2(D.t), w: D.over ? D.winner : -1, o: D.t >= DUEL_TIME ? 1 : 0, f: D.f.map(f => [r2(f.x), r2(f.z), r2(f.vx), r2(f.vz), r4(wrap(f.a)), r2(f.hp), MODES.indexOf(f.mode), r2(f.dash), r2(f.dx), r2(f.dz), f.firing ? 1 : 0, r4(f.p), f.scope ? 1 : 0, r2(f.y), r2(f.lean)]), ...(D.gone.length ? { b: D.gone } : {}), ...(D.down.length ? { l: D.down } : {}), ...(D.fires.length ? { q: D.fires.map(q => [q.id, r2(q.x), r2(q.z), r2(q.y), r2(q.r)]) } : {}), s: D.shots.filter(s => s.t < .3).slice(-40).map(s => [s.id, s.o, r2(s.x), r2(s.y), r2(s.z), r4(wrap(s.a)), r4(s.p)]) });
/* The visiting page's copy of a fight: runs its own mover at once so controls feel immediate, and is steadily pulled to the shared state. */
class RemoteDuel extends Duel {
  constructor(a, b, me, o) { super(a, b, o); this.me = me; this.at = null; this.maxId = 0; }
  apply(d) {
    if (d === this.at || !Array.isArray(d.f) || d.f.length !== 2 || !Array.isArray(d.s) || !d.s.every(Array.isArray) || !d.f.every(q => Array.isArray(q) && q.length > 14 && q.every(Number.isFinite))) return; const first = !this.at, back = !first && num(d.t) < num(this.at.t) - .5; this.at = d; if (back) { this.over = false; this.winner = -1; this.f.forEach(f => f.mode = 'idle'); this.maxId = 0; this.shots = []; } this.t = this.seen = num(d.t, 0, 999); /* seen: the moment of the fight this page is showing */
    d.f.forEach((q, i) => {
      const f = this.f[i], v = q.map(x => num(x)); f.gx = v[0]; f.gz = v[1]; f.wx = v[2]; f.wz = v[3]; f.ga = v[4]; f.gp = v[11] || 0; f.gy = Math.max(0, Math.min(20, v[13] || 0)); f.firing = !!v[10]; if (i !== this.me) f.scope = !!v[12]; f.wl = Math.max(-1, Math.min(1, v[14] || 0));
      const hp = Math.max(0, Math.min(f.max, v[5])); if (hp < f.hp - .01 && !first) { f.hurt = .16; const o = this.f[1 - i], l = Math.hypot(f.x - o.x, f.z - o.z) || 1; this.ev.push({ k: 'hit', i, x: f.x, y: f.y + f.s.tall * .6, z: f.z, dx: (f.x - o.x) / l, dz: (f.z - o.z) / l, dmg: f.hp - hp }); } f.hp = hp;
      if (MODES[v[6]] === 'dash' && f.mode === 'idle' && i !== this.me) { f.mode = 'dash'; f.mt = 0; f.dx = v[8]; f.dz = v[9]; this.ev.push({ k: 'dash', i, x: f.x, y: f.y, z: f.z }); } if (i !== this.me || Math.abs(f.dash - v[7]) > .5) f.dash = Math.max(0, Math.min(DASH_CD, v[7]));
      if (first || back || Math.hypot(f.gx - f.x, f.gz - f.z) > 3.5) { f.x = f.gx; f.z = f.gz; f.y = f.gy; f.vy = 0; }
    });
    /* Only fresh bullets are sent. From there each page flies them itself, so a long burst costs next to nothing. */
    const fired = new Set(), top = this.maxId; for (const q of d.s.slice(0, 60)) { const id = num(q[0]), o = q[1] ? 1 : 0; if (id <= top) continue; fired.add(o); const a = num(q[5]), p = num(q[6], -1.5, 1.5), c = Math.cos(p); this.maxId = Math.max(this.maxId, id); this.shots.push({ id, o, x: num(q[2], -60, 60), y: num(q[3], -2, 40), z: num(q[4], -60, 60), a, p, sx: Math.sin(a) * c, sy: Math.sin(p), sz: Math.cos(a) * c, t: 0, g: this.f[o].s.gun }); }
    for (const o of fired) { this.f[o].kick = 1; this.ev.push({ k: 'shot', i: o }); }
    if (Array.isArray(d.b)) for (const n of d.b.slice(0, 120)) if (!this.gone.includes(n)) { const c = this.cover.find(c => c.n === n && c.max); if (c) this.smash(c); }
    if (Array.isArray(d.l)) for (const n of d.l.slice(0, 9)) if (LAMPS[n] && !this.down.includes(n)) { this.down.push(n); this.lamps[n] = 0; const [x, z, r] = LAMPS[n]; this.ev.push({ k: 'crash', n, i: 0, x, y: this.top(x, z), z, r: r + 1.5 }); }
    this.fires = (Array.isArray(d.q) ? d.q.slice(0, 12) : []).filter(Array.isArray).map(q => ({ id: 'f' + num(q[0]), x: num(q[1], -40, 40), z: num(q[2], -40, 40), y: num(q[3], 0, 12), r: num(q[4], 0, 5) }));
    if ((d.w === 0 || d.w === 1) && !this.over) this.end(d.w, !!d.o);
  }
  /* Only the page that runs the fight decides what breaks and who that hurts. */
  dent() {} bang() {}
  step(dt, inputs) {
    if (!this.at) return; this.seen += dt;
    this.f.forEach((f, i) => { const mine = i === this.me, v = f.s.spd, inp = mine ? { ...inputs[i], fire: false } : { mx: (f.wx || 0) / v, mz: (f.wz || 0) / v, scope: false, lean: f.wl }, sc = f.scope, on = f.firing; this.fighter(f, this.f[1 - i], inp, dt); f.firing = on; if (!mine) f.scope = sc; const k = 1 - Math.exp(-(mine ? 5 : 14) * dt); f.gx += (f.wx || 0) * dt; f.gz += (f.wz || 0) * dt; f.x += (f.gx - f.x) * k; f.z += (f.gz - f.z) * k; if (!mine || Math.abs(f.gy - f.y) > 1.6) { f.y += ((f.gy || 0) - f.y) * k; f.vy = 0; } if (!mine) { f.a += wrap(f.ga - f.a) * k; f.p += (f.gp - f.p) * k; } });
    this.shots = this.shots.filter(s => {
      const L = s.g.speed * dt, dx = s.sx * L, dy = s.sy * L, dz = s.sz * L, foe = this.f[1 - s.o]; s.t += dt; const t = this.cast(s.x, s.y, s.z, dx, dy, dz); if (t <= 1) { this.ev.push({ k: 'wood', x: s.x + dx * t, y: s.y + dy * t, z: s.z + dz * t, of: this.struck.kind }); return false; }
      if (foe.mode !== 'dead' && !foe.inv && this.pass(s, dx, dy, dz, foe) < 1) return false; s.x += dx; s.y += dy; s.z += dz; if (s.y < 0) { this.ev.push({ k: 'floor', x: s.x, y: 0, z: s.z }); return false; } return Math.abs(s.x) < ROOM + 1.5 && Math.abs(s.z) < ROOM + 1.5 && s.t < 2.5;
    });
  }
}
