/* Draws a gunfight in the great hall: first-person view, guns and scopes, bullets, fight HUD and player controls. */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];

const KEYS_TWO = [
  { KeyW: 'up', KeyS: 'down', KeyA: 'left', KeyD: 'right', KeyF: 'fire', KeyG: 'dash' },
  { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', KeyK: 'fire', KeyL: 'dash' }];
const MINIS = { 1: [[.36, 0], [.32, .14], [.14, .3], [.13, .55], [.2, .61], [.1, .66], [.17, .8], [.1, .94], [0, .98]], 2: [[.36, 0], [.32, .14], [.24, .3], [0, .34]], 3: [[.36, 0], [.32, .14], [.14, .36], [.12, .8], [.2, .86], [.09, .92], [.17, 1.08], [0, 1.34]], 4: [[.38, 0], [.34, .16], [.24, .32], [.22, .72], [.32, .82], [.32, 1.04], [.22, 1.04], [0, .96]], 5: [[.38, 0], [.32, .16], [.14, .4], [.12, .92], [.22, .98], [.1, 1.04], [.14, 1.2], [.24, 1.46], [0, 1.5]], 6: [[.38, 0], [.32, .16], [.16, .4], [.14, .96], [.25, 1.02], [.12, 1.08], [.16, 1.24], [.24, 1.44], [0, 1.48]] };
const DEBRIS = { table: '#8a5a38', shelf: '#8a5a38', crate: '#b07b45', barrel: '#8a5a38', tipped: '#8a5a38' };

const GLYPH = ['', '♟', '♞', '♝', '♜', '♛', '♚'].map(g => g && g + '\uFE0E');
const RUBBLE = { stone: ['#cfc6b4', '#a79c8c', '#d8ccb6'], crate: ['#a87443', '#7d5230', '#c99a63'], barrel: ['#8a5a38', '#5f3a22', '#ffb03a'], tipped: ['#7d5230', '#6b4029', '#b08a5c'], shelf: ['#6b4029', '#46291c', '#c9b28c'], sofa: ['#c0283f', '#7d1220', '#e8d9c4'], planter: ['#cfc6b4', '#5b4030', '#7a5a40'], rail: ['#7d5230', '#c99a3f', '#c9b28c'] }, D2 = (f, e) => Math.hypot(f.x - e.x, f.z - e.z);
const put = (el, v) => { v = String(v); if (el.textContent !== v) el.textContent = v; }; // writes only what changed, so the page is not laid out again for nothing
const vary = (el, k, v) => { const c = el.vary || (el.vary = {}); if (c[k] !== v) { c[k] = v; el.style.setProperty(k, v); } }, MOUSE = matchMedia('(any-pointer: fine)'); // the same for style values
const KEG = new THREE.MeshStandardMaterial({ color: '#b8322a', roughness: .55, metalness: .2 }); // the extra barrels of the Powder Keg card
const NEARBY = { len: .7, big: 1.25 }, CASTT = .62; // how long a fighter takes to use an ability, for show
/* One invisible speck of every kind of surface the effects are made of. A graphics card prepares each kind the first time it is drawn, which takes long enough to see. hall: also those that only appear there. */
function samples(hall) {
  const g = new THREE.Group(), G = new THREE.TetrahedronGeometry(1), add = m => { const o = new THREE.Mesh(G, m); o.frustumCulled = false; o.scale.setScalar(0); g.add(o); }, B = [false, true];
  for (const two of B) for (const clear of B) { const q = { side: two ? THREE.DoubleSide : THREE.FrontSide, transparent: clear, opacity: clear ? .5 : 1, depthWrite: !clear }; for (const fog of hall ? B : [false]) add(new THREE.MeshBasicMaterial({ ...q, fog })); for (const flatShading of B) { add(new THREE.MeshStandardMaterial({ ...q, flatShading })); if (hall) add(new THREE.MeshLambertMaterial({ ...q, flatShading })); } }
  return g;
}
class Arena {
  constructor(scene, camera, world) {
    Object.assign(this, { scene, camera, world, on: false, held: [{}, {}], hit: [{}, {}], stick: [0, 0], human: -1, aim: [{ a: 0, p: 0 }, { a: 0, p: 0 }], sens: 1, toggle: true, leantap: false, zoom: [0, 0], onunlock: null });
    this.chips = new Burst(scene, new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .6 }), 420);
    this.sparks = new Burst(scene, new THREE.OctahedronGeometry(.6), new THREE.MeshBasicMaterial({ fog: false }), 760); this.kos = new Knockouts(scene, this.sparks, this.chips); this.kos.thud = () => { if (this.on) this.shake = .9; };
    this.ammo = new Ammo(scene); this.brass = new Burst(scene, new THREE.CylinderGeometry(.34, .34, 1.5, 9), new THREE.MeshStandardMaterial({ roughness: .3, metalness: .7, envMapIntensity: 1.2 }), 70);
    this.flashG = new THREE.OctahedronGeometry(.17, 0); this.flashM = new THREE.MeshBasicMaterial({ color: '#ffe08a', fog: false, transparent: true, opacity: .9, blending: THREE.AdditiveBlending, depthWrite: false });
    this.objs = new Map(); this.minis = new THREE.Group(); this.plain = new THREE.Group(); scene.add(this.minis, this.plain); this.shake = 0; this.eye = new THREE.Vector3(); this.look = new THREE.Vector3();
    /* the player's own hands and gun are drawn last, in a small scene of their own, so they never poke into walls */
    this.vs = new THREE.Scene(); this.vc = new THREE.PerspectiveCamera(52, 1, .01, 20); const key = new THREE.DirectionalLight('#fff0d8', .9); key.position.set(-1, 3, 2); this.vs.add(new THREE.HemisphereLight('#ffffff', '#8a6a55', .55), key); this.bind();
  }
  get locked() { return document.pointerLockElement === $('#scene'); }
  lock() { if (this.human < 0 || this.locked || this.rep || this.D?.over) return; try { const p = $('#scene').requestPointerLock?.(); p?.catch?.(() => {}); } catch (e) {} }
  unlock() { this.letgo = true; if (this.locked) document.exitPointerLock(); }
  sightOf(i) { return SIGHTS[SIGHTON[this.teams[i]][this.D.f[i].t] || 'iron']; }
  /* Turn the view by a mouse or finger movement in pixels. */
  turn(i, dx, dy) { const A = this.aim[i], k = .0023 * this.sens / (1 + (this.sightOf(i).zoom - 1) * this.zoom[i]); A.a -= dx * k; A.p = Math.max(-1.3, Math.min(1.3, A.p - dy * k)); }
  bind() {
    addEventListener('keydown', e => { if (!this.on || this.paused) return; const m = this.maps(e.code); if (!m) return; e.preventDefault(); if (!e.repeat) this.press(m[0], m[1]); });
    addEventListener('keyup', e => { this.letUp(this.maps(e.code)); });
    addEventListener('blur', () => this.release());
    document.addEventListener('pointerlockerror', () => this.refused = true); document.addEventListener('pointerlockchange', () => { const l = this.locked; if (!l && this.was && !this.letgo && this.live && !this.paused) this.onunlock?.(); this.was = l; if (l) this.letgo = false; $('#duel').classList.toggle('locked', l); });
    /* Mouse buttons come from mouse events: a pointer only reports its first button, so shots fired with the right button down would be lost. */
    addEventListener('mousedown', e => { if (this.human < 0 || !this.on || this.paused || e.target !== $('#scene')) return; e.preventDefault(); this.lock(); const m = this.maps('Mouse' + e.button); if (m) this.press(...m); });
    addEventListener('mouseup', e => { if (this.human >= 0) this.letUp(this.maps('Mouse' + e.button)); });
    /* Mouse: captured, it turns freely. If capture is refused, moving still turns, and resting at the edge keeps turning. */
    let px = null, py = 0; this.edge = [0, 0]; this.initFx();
    addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || !this.on || this.human < 0 || this.paused) { px = null; return; }
      if (this.locked) { if (Math.abs(e.movementX) < 400) this.turn(this.human, e.movementX, e.movementY); this.edge = [0, 0]; return; }
      if (px !== null && this.live) this.turn(this.human, (e.clientX - px) * 1.6, (e.clientY - py) * 1.2); px = e.clientX; py = e.clientY; const u = px / innerWidth, v = py / innerHeight; this.edge = [u < .06 ? -1 : u > .94 ? 1 : 0, v < .03 ? -1 : v > .97 ? 1 : 0];
    });
    document.addEventListener('pointerleave', () => { px = null; this.edge = [0, 0]; });
    /* Touch: drag anywhere on the picture, or on the Shoot button, to look round. */
    const drag = el => { let id = null, x = 0, y = 0; el.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse' || !this.on || this.human < 0) return; id = e.pointerId; x = e.clientX; y = e.clientY; }); el.addEventListener('pointermove', e => { if (e.pointerId !== id || !this.on || this.human < 0) return; this.turn(this.human, (e.clientX - x) * 2.6, (e.clientY - y) * 2.2); x = e.clientX; y = e.clientY; }); for (const k of ['pointerup', 'pointercancel']) el.addEventListener(k, e => { if (e.pointerId === id) id = null; }); };
    drag($('#scene')); drag($('#act-fire'));
    for (const b of $$('#pad button,#powers button,#leans button')) {
      const a = b.dataset.a, tap = /^lean/.test(a); b.addEventListener('pointerdown', e => { e.preventDefault(); if (this.human < 0) return; if (tap) { this.leanTap(a); return; } /* on a phone a tap leans and another tap stands up, which leaves both thumbs free */ try { b.setPointerCapture(e.pointerId); } catch (x) {} if (a === 'scope') this.aimDown(true, true); else this.press(this.human, a); });
      for (const k of ['pointerup', 'pointercancel']) b.addEventListener(k, () => { if (this.human >= 0 && a !== 'scope' && !tap) this.held[this.human][a] = false; });
      b.addEventListener('contextmenu', e => e.preventDefault());
    }
    const s = $('#stick'), n = s.firstElementChild; let id = null;
    const mv = e => { const r = s.getBoundingClientRect(), R = r.width / 2; let x = (e.clientX - r.left - R) / (R * .7), y = (e.clientY - r.top - R) / (R * .7); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.stick = [x, y]; n.style.transform = `translate(${x * R * .55}px,${y * R * .55}px)`; };
    s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; try { s.setPointerCapture(id); } catch (x) {} mv(e); }); s.addEventListener('pointermove', e => { if (e.pointerId === id) mv(e); });
    for (const k of ['pointerup', 'pointercancel']) s.addEventListener(k, () => { id = null; this.stick = [0, 0]; n.style.transform = ''; });
  }
  /* The sight: click once to raise it and again to lower it, or hold, as the player prefers. */
  aimDown(on, toggle = this.toggle) { const h = this.held[this.human]; if (!h) return; if (!toggle) h.scope = on; else if (on) h.scope = !h.scope; }
  /* Leaning by taps: one leans, the next stands up. */
  leanTap(a) { const h = this.held[this.human], on = !h[a]; h.leanl = h.leanr = false; h[a] = on; }
  letUp(m) { if (!m) return; const [i, a] = m, me = i === this.human; if (a === 'scope' && me) this.aimDown(false); else if (!(me && this.leantap && /^lean/.test(a))) this.held[i][a] = false; }
  maps(code) { if (this.mode === 'two') { for (const i of [0, 1]) if (KEYS_TWO[i][code]) return [this.idx[i], KEYS_TWO[i][code]]; return null; } return this.human >= 0 && Keys.map[code] ? [this.human, Keys.map[code]] : null; }
  press(i, a) { if (this.rep) { if (a === 'fire' || a === 'dash') this.rep.skip = true; return; } if (a === 'scope' && i === this.human) this.aimDown(true); else if (this.leantap && i === this.human && /^lean/.test(a)) this.leanTap(a); else this.held[i][a] = true; if (this.on && this.D.over && this.done > 1.6 && (a === 'fire' || a === 'dash')) this.done = 99; /* skip the ending */ if (!this.live) { if (this.skipIntro && (a === 'fire' || a === 'dash')) this.skipIntro(); return; } this.hit[i][a] = true; }
  release() { this.held = [{}, {}]; this.hit = [{}, {}]; this.stick = [0, 0]; }

  /* o: {types:[attacker,defender], teams:[..], lv:[..], map, human:index or -1, mode:'one'|'two'|'watch', skill:[..], names:[..], board:squares still standing} */
  start(o) {
    Object.assign(this, { net: o.net || null, broke: false, landed: [], ghosts: this.ghosts || [], trail: 0, mode: o.mode, human: o.human, names: o.names, teams: o.teams, on: true, live: false, paused: false, t: 0, slow: 1, stop: 0, done: 0, fast: 1, skipIntro: null, zoom: [0, 0], marks: [0, 0], ouch: [0, 0], cast: [0, 0], score: { hurt: 0, head: 0, smash: 0, bang: 0, pow: 0 }, lost: 0, rep: null, tape: [], shown: false, wantReplay: o.replay !== false, letgo: false, auto: o.auto !== false, want: 0, wantT: 0 });
    this.idx = [o.teams.indexOf(0), o.teams.indexOf(1)]; const opt = { lv: o.lv, map: o.map, mod: o.mod, court: o.court, haz: o.haz, boss: o.boss, hp: o.hp, edge: o.edge }; this.laddered = 0; this.world.mood(o.mod);
    this.unprime(); if (!this.prime) this.prime = [samples(true), samples()]; this.primed = 6; this.prime.push(new THREE.Group()); this.scene.add(this.prime[0], this.prime[2]); this.vs.add(this.prime[1]); /* the first frames, behind the introduction, draw a speck of everything a fight can show, so nothing has to be got ready in the middle of it */
    this.D = o.net && !o.net.host ? new RemoteDuel(o.types[0], o.types[1], o.human, opt) : new Duel(o.types[0], o.types[1], opt); if (o.net?.host) this.D.past = []; navOf(this.D.nk); if (o.sp) this.D.special(o.sp); this.D.f.forEach((f, i) => { for (const k of [f.s.act.some(a => a?.k === 'guard') && 4, this.D.boss && i && 1]) if (k) { const q = buildFigure(k, o.teams[i], f.lv).root; q.scale.setScalar(0); q.traverse(m => { m.frustumCulled = false; }); this.prime[2].add(q); } }); /* helpers who may be called in */ this.brains = o.skill.map((s, i) => o.net || o.mode === 'two' || i === o.human ? null : makeBrain(s)); this.aim = this.D.f.map(f => ({ a: f.a, p: 0 }));
    this.ammo.ready(o.teams, this.D.f.map(f => f.s.key)); this.ammo.begin(0); this.ammo.end(true);
    this.figs = o.types.map((t, i) => { const f = buildFigure(t, o.teams[i], o.lv?.[i]); f.root.scale.setScalar(LOADOUT[t].scale); f.want = 1; this.scene.add(f.root);
      const B = f.bodyM; f.skin = B.clone(); f.skin.onBeforeCompile = B.onBeforeCompile; f.skin.customProgramCacheKey = B.customProgramCacheKey; f.glow = B.emissiveIntensity; f.root.traverse(m => { if (m.material === B) m.material = f.skin; }); f.flash = new THREE.Mesh(this.flashG, this.flashM); f.flash.position.y = f.weapons[0].userData.tip + .12; f.flash.visible = false; f.weapons[0].add(f.flash); return f; });
    this.mine = [0, 1].map(i => o.mode === 'two' || i === o.human ? this.ownGun(i) : null);
    this.world.setHall(this.D.map, o.hall || 0); this.setTraps(); this.setTable(o.board, o.live, o.squares); this.release(); this.world.focus(ARENA, 46); this.world.inside = true; this.view = o.human >= 0 ? o.human : this.idx[0];
    this.left = o.human >= 0 ? o.human : this.idx[0]; this.setup(); this.place(0, true);
    return new Promise(r => this.finish = r);
  }
  /* A first-person copy of a fighter's gun with both hands. */
  ownGun(i) {
    const t = this.D.f[i].s.key, M = MAT[this.teams[i]], g = new THREE.Group(), flip = new THREE.Group(), w = WEAPON[t](M), tip = w.userData.tip; fuse(w, 'gun' + t); flip.rotation.x = -Math.PI / 2; g.rotation.z = Math.PI; const turn = new THREE.Group(); turn.add(g); g.add(flip); flip.add(w); const sight = holdSight(SIGHTON[this.teams[i]][this.D.f[i].t] || 'iron', t, M); flip.add(sight.g); this.vs.add(sight.mark);
    const arm = (x, y, z, bx, bz) => { const a = mesh(cyl(.05, .075, .6), M.cloth, x + bx, y - .3, z + bz); a.rotation.set(-bz / .33, 0, bx / .33); return a; };
    flip.add(mesh(sph(.075, 14), M.body, 0, -.02, .1), arm(0, 0, .1, .05, .14)); const l = TWO_HANDS[t]; if (l) flip.add(mesh(sph(.07, 14), M.body, .02, l, .09), arm(.02, l, .09, -.17, .2));
    let pal = null; if (PAIRED[t]) { const o = new THREE.Group(), h = new THREE.Group(), r = new THREE.Group(), q = WEAPON[t](M); fuse(q, 'gun' + t); r.rotation.x = -Math.PI / 2; h.rotation.z = Math.PI; r.add(q, mountSight('iron', t, M), mesh(sph(.075, 14), M.body, 0, -.02, .1), arm(0, 0, .1, -.05, .14)); h.add(r); o.add(h); o.scale.setScalar(.62); o.visible = false; this.vs.add(o); pal = { g: o, w: q }; } // the gun in the left hand
    const f = new THREE.Mesh(this.flashG, this.flashM); f.position.y = tip + .1; w.add(f); this.vs.add(turn); turn.visible = false;
    /* the free hand, raised with a light in it when an ability is used */
    const spell = new THREE.Group(), add = (gm, o) => { const q = new THREE.Mesh(gm, new THREE.MeshBasicMaterial({ transparent: true, opacity: o, blending: THREE.AdditiveBlending, depthWrite: false })); q.position.y = .16; spell.add(q); return q; }, fore = mesh(cyl(.055, .085, .62), M.cloth, 0, -.33, .06); fore.rotation.x = .18; spell.add(mesh(sph(.085, 14), M.body), fore); spell.userData = { orb: add(sph(.075, 16), .95), halo: add(sph(.1, 16), .22), ring: add(geo('spellring', () => new THREE.TorusGeometry(.12, .008, 6, 30)), .9) }; spell.visible = false; this.vs.add(spell); return { spell, pal, g: turn, sight, w, f, tip, x: 0, y: 0, a: this.D.f[i].a, p: 0 };
  }
  /* The game in progress on the table. live: the real board's own pieces, copied exactly as they stand, with the two that are fighting picked out. */
  setTable(board, live, duel) {
    this.minis.children.forEach(m => m.isInstancedMesh ? m.dispose() : m.geometry.dispose()); this.minis.clear(); this.plain.children.forEach(m => m.geometry.dispose()); this.plain.clear(); if (!board) return; const k = MINI;
    if (live) {
      const kinds = new Map(), M = new THREE.Matrix4().makeTranslation(ARENA.x, TABLE_Y, 0).multiply(new THREE.Matrix4().makeScale(k, k, k)); live.updateMatrixWorld(true); const back = live.matrixWorld.clone().invert(), seen = o => { for (let p = o; p && p !== live; p = p.parent) if (!p.visible) return false; return true; };
      live.traverse(o => { if (!o.isMesh || !seen(o)) return; const id = o.geometry.uuid + o.material.uuid; if (!kinds.has(id)) kinds.set(id, [o.geometry, o.material, []]); kinds.get(id)[2].push(M.clone().multiply(back).multiply(o.matrixWorld)); });
      for (const [g, m, l] of kinds.values()) { const o = new THREE.InstancedMesh(g, m, l.length); l.forEach((x, i) => o.setMatrixAt(i, x)); o.frustumCulled = false; o.receiveShadow = true; this.minis.add(o); }
      for (const s of duel || []) { const o = new THREE.Mesh(new THREE.PlaneGeometry(k * .96, k * .96).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#ffd24a', transparent: true, opacity: .6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 })); o.position.set(ARENA.x + ((s & 7) - 3.5) * k, TABLE_Y + .004, (3.5 - (s >> 4)) * k); this.minis.add(o); }
    }
    /* a simple version for when it is far away */
    for (let s = 0; s < 128; s++) { const p = board[s], t = p & 7; if (!p || s & 0x88) continue; if (p === 7) { this.plain.add(mesh(box(.32, .3, .32), MAT[0].dark, ARENA.x + ((s & 7) - 3.5) * k, TABLE_Y + .15, (3.5 - (s >> 4)) * k)); continue; } const g = new THREE.Group(), b = MAT[p >> 3].body; g.scale.setScalar(k); g.position.set(ARENA.x + ((s & 7) - 3.5) * k, TABLE_Y, (3.5 - (s >> 4)) * k); g.rotation.y = p >> 3 ? 0 : Math.PI; this.plain.add(g);
      g.add(mesh(lathe('mini' + t, MINIS[t], 10), b)); if (t === 2) g.add(mesh(box(.22, .62, .3), b, 0, .6, 0, -.2), mesh(box(.18, .24, .46), b, 0, .84, .16, .3)); if (t === 6) g.add(mesh(box(.08, .3, .08), b, 0, 1.6), mesh(box(.24, .08, .08), b, 0, 1.62)); }
    bake(this.plain, false); this.plain.visible = !live;
  }
  /* Which of the two to draw from here, if the table is in view at all. */
  tableLod() { const C = this.camera, d = Math.hypot(C.position.x - ARENA.x, C.position.y - TABLE_Y, C.position.z), full = this.minis.children.length > 0; C.updateMatrixWorld(); const v = this.tv || (this.tv = new THREE.Vector3()), F = this.tf || (this.tf = new THREE.Frustum()), S = this.ts || (this.ts = new THREE.Sphere(new THREE.Vector3(ARENA.x, TABLE_Y + .5, 0), 3)); F.setFromProjectionMatrix((this.tm || (this.tm = new THREE.Matrix4())).multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); const see = F.intersectsSphere(S), zoomed = 66 / C.fov; this.minis.visible = see && full && d / zoomed < 15; this.plain.visible = see && !this.minis.visible; }
  setup() {
    const D = this.D, lv = f => f.lv > 1 ? ` <small>Level ${f.lv}</small>` : '';
    [this.left, 1 - this.left].forEach((i, s) => { const f = D.f[i], el = $(`#bar${s}`); el.dataset.team = this.teams[i]; el.querySelector('h3').innerHTML = `<i>${GLYPH[f.t]}</i>` + f.s.name + lv(f); el.querySelector('p').textContent = this.names[i]; });
    $$('#powers button').forEach((b, n) => { const a = this.human >= 0 && this.act(this.human, n); b.hidden = !a; if (a) { b.querySelector('b').textContent = a.n; b.querySelector('.ico').innerHTML = art(a.icon || a.k); b.setAttribute('aria-label', a.n); } }); $('#powers').hidden = this.human < 0; $('#feed').textContent = '';
    const me = this.human >= 0; $('#pad').hidden = !me; $('#leans').hidden = !me; $('#stick').hidden = !me; $('#keys2').hidden = this.mode !== 'two'; $('#watch').hidden = this.mode !== 'watch'; $('#fast').textContent = 'Speed up'; $('#duel').classList.toggle('split', this.mode === 'two');
    $$('.eye').forEach((el, n) => { const i = this.mode === 'two' ? this.idx[n] : n ? -1 : this.human; el.hidden = i < 0; el.dataset.i = i; });
    $('#vs').innerHTML = [this.left, 1 - this.left].map(i => { const p = D.f[i].s; return `<section data-team="${this.teams[i]}"><p>${i ? 'Defending' : 'Attacking'}</p><h2>${p.name}${lv(D.f[i])}</h2><p>${p.gun.name}</p><ul><li>${p.hp} health</li><li>${Math.round(dps(p.gun))} damage a second</li>${!i && D.edge ? `<li>Attacker\u2019s edge: ${Math.round(D.edge * 100)}% more damage</li>` : ''}${p.court ? `<li>Royal court of ${p.court}: ${Math.round(p.court * COURT_HP * 100)}% more health, ${Math.round(p.court * COURT_DMG * 100)}% more damage</li>` : ''}${p.act.filter(Boolean).map(a => `<li>${a.n}</li>`).join('')}</ul></section>`; }).join('<span>VS</span>') + (D.boss ? `<p class="mod boss">${D.boss.moves.map(m => `<span>${art(BOSSMOVES[m].icon)}<b>${BOSSMOVES[m].n}</b></span>`).join('')}${D.boss.second ? '<span><b>Gets up again once</b></span>' : ''}</p>` : '') + (MODS[D.mod] ? `<p class="mod"><b>${MODS[D.mod].n}</b> ${MODS[D.mod].t}</p>` : '');
    $('#clock').textContent = DUEL_TIME; this.bars(1);
  }
  /* What the nth ability button does for a fighter. The fourth is a seal, won from a king in Spring. */
  act(i, n) { const f = this.D.f[i], q = f.seal; return n < 3 ? f.s.act[n] : q ? { n: SEALS[q.m].n, icon: SEALS[q.m].icon, cd: q.max } : null; }
  async intro(wait) {
    $('#duel').hidden = false; $('#vs').hidden = false; Sound.play('horn'); this.lock();
    await Promise.race([wait(CALM ? 1.6 : 2.8), new Promise(r => this.skipIntro = r)]); this.skipIntro = null; $('#vs').hidden = true;
    if (this.net && this.on) { const n = this.net; n.arrived(); const c = $('#call'), slow = setTimeout(() => { if (this.net === n && !this.live) { c.textContent = 'Waiting for your opponent'; c.className = 'hold'; } }, 700); await n.ready(); clearTimeout(slow); if (this.net !== n) return; }
    if (!this.on) return; this.callout('Fight'); this.live = true; $('#duel').classList.add('live');
  }
  callout(t) { const c = $('#call'); c.textContent = t; c.className = ''; void c.offsetWidth; c.classList.add('go'); }
  input(i, dt) {
    const h = this.held[i], q = this.hit[i], o = {}, A = this.aim[i], D = this.D; let x = (h.right ? 1 : 0) - (h.left ? 1 : 0), y = (h.up ? 1 : 0) - (h.down ? 1 : 0);
    if (i === this.human) { x += this.stick[0]; y -= this.stick[1]; const k = 700 * dt / this.sens; if (h.turnl || h.turnr || h.tiltup || h.tiltdown) this.turn(i, ((h.turnr ? 1 : 0) - (h.turnl ? 1 : 0)) * k * 1.3, ((h.tiltdown ? 1 : 0) - (h.tiltup ? 1 : 0)) * k * .7); if (this.edge[0] || this.edge[1]) this.turn(i, this.edge[0] * k * 1.3, this.edge[1] * k * .5); }
    else if (D.sees(D.f[i], D.f[1 - i])) Object.assign(A, autoAim(D.f[i], D.f[1 - i], D, A.a, dt)); else { const f = D.f[i]; A.a += wrap(Math.atan2(D.f[1 - i].x - f.x, D.f[1 - i].z - f.z) - A.a) * (1 - Math.exp(-3 * dt)); A.p *= .9; }
    const c = Math.cos(A.a), s = Math.sin(A.a); o.mx = s * y - c * x; o.mz = c * y + s * x; o.a = A.a; o.p = A.p; o.scope = !!h.scope; o.fire = this.trigger(i, h, q, dt); o.dash = !!q.dash; o.lean = (h.leanr ? 1 : 0) - (h.leanl ? 1 : 0); o.use = q.use1 ? 1 : q.use2 ? 2 : q.use3 ? 3 : q.use4 ? 4 : 0; this.hit[i] = {}; return o;
  }
  /* With auto fire, holding the button keeps shooting. Without it every click is one shot, or three from the fast guns; a click just before the gun is ready still counts. */
  trigger(i, h, q, dt) {
    if (i !== this.human || this.auto) return !!(h.fire || q.fire); const f = this.D.f[i]; if (q.fire) { this.want = Math.min(6, f.s.gun.rate > 6 ? 3 : 1); this.wantT = .7; this.told = 0; } else if (h.fire && !this.D.over && (this.told = (this.told || 0) + dt) > 1.1 && !this.tipped) { this.tipped = true; this.tip('Click for each shot. Auto fire is an upgrade in Troops.'); }
    this.wantT -= dt; if (this.wantT <= 0) this.want = 0; return this.want > 0;
  }
  tip(t) { for (const o of $('#feed').children) if (o.textContent === t) o.remove(); const s = document.createElement('span'); s.dataset.team = 0; s.textContent = t; $('#feed').append(s); setTimeout(() => s.remove(), 4200); }
  /* How tense the fight is, for the music. */
  get heat() { const D = this.D; return D.over ? .2 : Math.min(1, .15 + (1 - Math.min(...D.f.map(f => f.hp / f.max))) * .75 + (D.f.some(f => f.t === 6) ? .2 : 0)); }
  tick(raw) {
    if (!this.on || this.paused) return; if (this.rep) return this.tickReplay(raw);
    const D = this.D; let dt = Math.min(raw, .1) * this.fast; this.t += dt; dt *= this.slow;
    if (this.live) {
      const n = Math.max(1, Math.ceil(dt / (1 / 60) - .01)), N = this.net, inp = [0, 1].map(i => this.brains[i] ? null : N && i !== this.human ? (N.host ? N.input(D) : NOINPUT) : this.input(i, raw));
      if (N && !N.host) { N.send(inp[this.human], D); const d = N.state(); if (d) D.apply(d); }
      for (let k = 0; k < n; k++) { D.step(dt / n, inp.map((v, i) => v ? (k ? { ...v, dash: false, use: 0 } : v) : this.brains[i](D.f[i], D.f[1 - i], D, dt / n))); this.record(); this.events(); }
      if (N && N.host) N.share(D);
      put($('#clock'), Math.max(0, Math.ceil(DUEL_TIME - D.t)));
    }
    this.place(dt); this.props(); this.effects(dt); this.bars(1 - Math.exp(-raw * 5)); this.hud(raw);
    if (D.over) { if (!this.done) this.unlock(); this.done += raw; this.slow = this.done < .8 ? .3 : 1; if (this.done > 2.3 && this.done < 50 && !this.shown) { this.shown = true; if (this.tape.length && this.startReplay()) return; } if (this.done > 4) { this.live = false; const f = this.finish; this.finish = null; f?.(D.winner); } }
  }
  place(dt, snap) {
    this.trail -= dt; this.figs.forEach((g, i) => { const f = this.D.f[i], e = this.t - .25 - i * .4; g.entry = this.live || this.D.over || CALM ? undefined : e; g.root.visible = this.live || e > 0; if (e > .42 && !this.landed[i]) { /* intro landing */ this.landed[i] = 1; if (!this.live && !CALM) { this.chips.emit(ARENA.x + f.x, .1, f.z, '#d8c3a0', 16, { v: 4, up: 1.4, life: .6, size: .1 }); this.shake = Math.max(this.shake, .5); Sound.play('big'); } }
      if (f.hurt > 0) { g.skin.emissive.set('#ffffff'); g.skin.emissiveIntensity = f.hurt * 3; } else { g.skin.emissive.copy(g.bodyM.emissive); g.skin.emissiveIntensity = g.glow; } g.flash.visible = f.kick > .55 && f.mode !== 'dead'; if (g.pair) g.weapons[handOf(g, f)].add(g.flash); if (g.flash.visible) { const q = (f.s.gun.dmg * f.s.gun.n > 14 ? 1.5 : .85) * (.7 + Math.random() * .6); g.flash.scale.set(q, q * 2.3, q); g.flash.rotation.y = Math.random() * 3; }
      if (f.mode === 'dash' && this.trail <= 0 && !CALM && i !== this.human) { this.trail = .05; this.ghost(g, i); } tickArms(g, dt || .001); g.root.position.set(ARENA.x + f.x + (f.lx || 0) * .35, f.y, f.z + (f.lz || 0) * .35); if (f.cloak > 0) g.root.visible = false; g.root.rotation.y = f.a; poseFighter(g, f, this.t, dt); if (f.lean) g.body.rotation.z += f.lean * Math.atan(.65 * leanBy(f) / (EYE * f.s.tall)); this.cast[i] = Math.max(0, this.cast[i] - dt); if (this.cast[i] > 0 && f.mode !== 'dead') { const q = Math.sin((1 - this.cast[i] / CASTT) * Math.PI); g.body.rotation.x -= q * .3; g.body.position.y += q * .22; g.body.scale.set(1 + q * .09, 1 + q * .13, 1 + q * .09); } if (f.mode === 'dead') { g.root.visible = f.mt < .34; if (!this.broke && f.mt >= .34) { this.broke = true; this.shake = .8; knockout(this, this.teams[i], ARENA.x + f.x, f.z, g.H * f.s.scale, 1.3, f.y + .055, this.D.f[1 - i].t, () => g.root.clone()); } } });
    this.ghosts = this.ghosts.filter(q => { q.l -= dt; q.m.opacity = Math.max(0, q.l) * 1.3; if (q.l > 0) return true; this.scene.remove(q.o); q.m.dispose(); return false; });
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
    this.mine.forEach((m, i) => m && this.hold(m, i, dt)); this.cam(dt, snap);
  }
  /* The gun in the player's hands: sways behind the view, bobs with each step, kicks, and comes up to the eye to scope. */
  hold(m, i, dt) {
    const f = this.D.f[i], z = this.zoom[i] += ((f.scope && f.mode === 'idle' && !this.D.over ? 1 : 0) - this.zoom[i]) * (1 - Math.exp(-14 * dt)), e = this.aim[i], k = 1 - Math.exp(-12 * dt), sp = Math.min(1, Math.hypot(f.vx, f.vz) / f.s.spd); m.a += wrap(e.a - m.a) * k; m.p += (e.p - m.p) * k; m.ph = (m.ph || 0) + dt * 9 * sp;
    const sx = Math.max(-.12, Math.min(.12, wrap(e.a - m.a) * .6)) * (1 - z * .93), sy = Math.max(-.1, Math.min(.1, (e.p - m.p) * .5)) * (1 - z * .93), b = (1 - z * .85) * sp, cs = this.cast[i] > 0 ? Math.sin((1 - this.cast[i] / CASTT) * Math.PI) : 0, dip = (f.mode === 'dash' ? .1 : 0) + cs * .13, g = m.g, jolt = f.kick * (KICK[f.s.key] * .8 + .03) * (1 - z * .86), left = m.pal ? handOf(this.figs[i], f) : 0, kick = left ? 0 : jolt, H = m.sight, O = H.S, [, along, high] = seatOf(H.id, f.s.key), ay = high * .62, az = along * .62 - O.d; // aiming puts the middle of the glass right in front of the eye
    H.far.visible = m.w.visible = !(O.dim && z > .72); H.mats.forEach(q => q.opacity = Math.min(1, (z - .55) * 2.6)); if (H.dim) { m.haze = Math.max(0, Math.min(1, (z - .5) / .35)); H.dim.visible = m.haze > 0; }
    const ln = (f.lean || 0) * (1 - z); g.position.set(.27 * (1 - z) + ln * (ln < 0 ? .09 : .03) + sx + Math.cos(m.ph) * .014 * b, -.25 + z * (.25 + ay) - sy - Math.abs(Math.sin(m.ph)) * .016 * b - dip, -.42 + z * (.42 + az) + kick); g.rotation.set(kick * 1.6 * (1 - z * .9) - sy, sx * 1.4 + .05 * (1 - z), -sx - dip * 2 - ln * .3); g.scale.setScalar(.62);
    if (m.pal) { const o = m.pal.g, j = left ? jolt : 0; o.position.set(-.27 + ln * (ln < 0 ? .03 : .09) + sx - Math.cos(m.ph) * .014 * b, -.25 - z * .4 - cs * .5 - sy - Math.abs(Math.cos(m.ph)) * .016 * b - dip, -.42 + j); o.rotation.set(j * 1.6 - sy, sx * 1.4 - .05, -sx + dip * 2 - ln * .3); m.pal.away = z > .9; (left ? m.pal.w : m.w).add(m.f); }
    m.spell.visible = cs > .02; if (m.spell.visible) { const c = this.castBy?.[i] || '#ffffff', s = m.spell; s.position.set(-.42 + cs * .06, -.74 + cs * .42, -.86 + cs * .04); s.rotation.set(.5 - cs * .7, 0, .35 - cs * .3); s.userData.orb.material.color.set(c); s.userData.halo.material.color.set(c); const k = .2 + cs * .4 + Math.sin(this.t * 38) * .03; s.userData.orb.scale.setScalar(k); s.userData.halo.scale.setScalar(k * 1.9); s.userData.ring.material.color.set(c); s.userData.ring.rotation.set(1.2, this.t * 7, 0); s.userData.ring.scale.setScalar(k * 1.3); }
    m.f.visible = f.kick > .6; if (m.f.visible) { const q = (f.s.gun.dmg * f.s.gun.n > 14 ? 1.25 : .7) * (.7 + Math.random() * .6); m.f.scale.set(q, q * 1.8, q); m.f.rotation.y = Math.random() * 3; } if (f.s.key === 5) m.w.turn.rotation.y += (f.firing ? 32 : 0) * dt;
  }
  ghost(g, i) { const o = g.root.clone(), m = new THREE.MeshBasicMaterial({ color: bulletColor(this.teams[i], this.t), transparent: true, opacity: .4, depthWrite: false, fog: false }); o.traverse(c => { if (c.isMesh) { c.material = m; c.castShadow = c.receiveShadow = false; } }); this.scene.add(o); this.ghosts.push({ o, m, l: .3 }); }
  /* Is this fighter being seen through right now? */
  through(i) { return this.live && !this.rep && !this.D.over && (this.mode === 'two' || i === this.human); }
  cam(dt, snap) {
    if (this.rep) return this.repCam(dt); const D = this.D, C = this.camera; if (this.through(this.view)) return this.fp(this.view, innerWidth / innerHeight);
    const v = D.f[this.view], o = D.f[1 - this.view], E = new THREE.Vector3(), L = new THREE.Vector3(); let fov = 50, k = 1 - Math.exp(-8 * dt / (this.slow || 1));
    if (!this.live && !D.over) { // sweep down the hall during the introduction
      const p = Math.min(1, this.t / 2.8), q = p * p * (3 - 2 * p), s = this.view ? -1 : 1; E.set((1 - q) * 26 * s, 12 - q * 8.4, (14 + q * (SPAWN - 9)) * s); L.set(0, 1.5, (-6 + q * SPAWN) * s); fov = 62; k = 1;
    } else if (D.over && this.done < 2.9) { // watch the loser go, from the clearest side
      const l = D.f[1 - D.winner], w = D.f[D.winner]; if (this.cut !== 'ko') { this.cut = 'ko'; k = 1; const to = Math.atan2(w.x - l.x, w.z - l.z); let best = -1; for (const r of [6.2, 5.2, 4.2]) for (const o of [0, .5, -.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) { const x = l.x + Math.sin(to + o) * r, z = l.z + Math.cos(to + o) * r; if (Math.abs(x) > ROOM || Math.abs(z) > ROOM || D.blocked(x, z, .5, l.y + .4)) continue; const q = Math.max(0, Math.min(1, ((w.x - l.x) * (x - l.x) + (w.z - l.z) * (z - l.z)) / (r * r))); if (Math.hypot(w.x - l.x - (x - l.x) * q, w.z - l.z - (z - l.z) * q) < 1.7 || Math.hypot(w.x - x, w.z - z) < 2.6) continue; const free = Math.min(1, D.cast(l.x, l.y + 1.2, l.z, x - l.x, 1.2, z - l.z)) * 10 + r * .2 - Math.abs(o) * .3; if (free > best) { best = free; this.koCam = [x, z]; } } if (best < 0) this.koCam = [l.x + Math.sin(to + 1.6) * 3.6, l.z + Math.cos(to + 1.6) * 3.6]; }
      E.set(this.koCam[0], l.y + 2.5, this.koCam[1]); L.set(l.x, l.y + 2.1, l.z); fov = 64;
    } else if (D.over) { if (this.cut === 'ko') { this.cut = true; k = 1; } const w = D.f[D.winner], a = w.a + Math.PI + this.done * .7; E.set(w.x + Math.sin(a) * 5.4, w.y + 3.2, w.z + Math.cos(a) * 5.4); L.set(w.x, w.y + 1.5, w.z); if (!this.cut) { this.cut = true; k = 1; } }
    else { const mx = (v.x + o.x) / 2, mz = (v.z + o.z) / 2, d = Math.hypot(v.x - o.x, v.z - o.z), r = 11 + d * .62 * Math.max(1, 1.2 / (innerWidth / innerHeight)); E.set(mx + r * .8, r + 2, mz); L.set(mx, .5 + (v.y + o.y) / 2, mz); k = 1 - Math.exp(-3 * dt); }
    if (!D.over) this.cut = false; E.x += ARENA.x; L.x += ARENA.x; if (snap) k = 1; this.eye.lerp(E, k); this.look.lerp(L, k); C.fov = fov; C.aspect = innerWidth / innerHeight; C.updateProjectionMatrix(); C.position.copy(this.eye); if (this.shake && !CALM) { const q = this.shake ** 2 * .3; C.position.x += (Math.random() - .5) * q; C.position.y += (Math.random() - .5) * q; } C.lookAt(this.look);
  }
  fp(i, aspect) {
    const f = this.D.f[i], A = this.aim[i], C = this.camera, m = this.mine[i], z = this.zoom[i], mag = 1 + (this.sightOf(i).zoom - 1) * z, q = CALM ? 0 : this.shake ** 2 * .03 / mag, a = A.a + (Math.random() - .5) * q, p = A.p + (Math.random() - .5) * q + f.kick * KICK[f.s.key] * .06 / Math.sqrt(mag), c = Math.cos(p);
    const y = f.y + f.s.tall * EYE - (f.mode === 'dash' && f.leap ? -.25 : 0) - (f.mode === 'dash' ? .25 : 0) - Math.abs(Math.sin(m?.ph || 0)) * .05 * (1 - z), base = aspect < 1 ? 84 : 66 + (f.mode === 'dash' ? 8 : 0), fov = 2 * Math.atan(Math.tan(base * Math.PI / 360) / mag) * 180 / Math.PI;
    C.fov = fov; C.aspect = aspect; C.updateProjectionMatrix(); C.position.set(ARENA.x + f.x + (f.lx || 0), y, f.z + (f.lz || 0)); C.lookAt(C.position.x + Math.sin(a) * c, y + Math.sin(p), C.position.z + Math.cos(a) * c); if (f.lean) C.rotateZ(-f.lean * (CALM ? .07 : .2) * (1 - z * .4)); // the head tips over with the lean
  }
  /* Draw the fight: one view, or one for each half of a shared screen. */
  render(R) {
    const split = this.mode === 'two' && this.through(0), W = innerWidth, H = innerHeight, list = split ? this.idx : [this.view]; this.vs.environment = this.scene.environment; R.autoClear = true;
    list.forEach((i, n) => {
      const w = split ? W / 2 : W, own = this.through(i); if (split) { this.fp(i, w / H); R.setScissorTest(true); R.setScissor(n * w, 0, w, H); R.setViewport(n * w, 0, w, H); }
      this.tableLod(); const g = this.figs[i].root, was = g.visible; if (own) g.visible = false; R.render(this.scene, this.camera); g.visible = was;
      if (own && this.mine[i]) { if (this.mine[i].haze > 0) { const q = R.getPixelRatio(); Haze.take(R, Math.floor(n * w * q), Math.floor(w * q), Math.floor(H * q), this.mine[i].haze); } this.mine.forEach((m, j) => { if (m) { m.g.visible = j === i; if (m.pal) m.pal.g.visible = j === i && !m.pal.away; if (j !== i) m.spell.visible = false; m.sight.mark.visible = j === i && this.zoom[i] > .55; } }); this.vc.aspect = w / H; this.vc.fov = w < H ? 66 : 52; this.vc.updateProjectionMatrix(); R.autoClear = false; R.clearDepth(); const sh = R.shadowMap.enabled; R.render(this.vs, this.vc); R.autoClear = true; }
    });
    if (split) { R.setScissorTest(false); R.setViewport(0, 0, W, H); } if (this.primed && !--this.primed) this.unprime();
  }
  unprime() { const p = this.prime; if (!p) return; this.scene.remove(p[0]); this.vs.remove(p[1]); if (p[2]) this.scene.remove(p.pop()); }
  /* Where a fighter's bullets appear to come from. */
  muzzle(i) {
    const hand = handOf(this.figs[i], this.D.f[i]), at = hand ? -.3 : .3;
    if (this.mode === 'one' && this.through(i)) { const f = this.D.f[i], a = f.a, z = this.zoom[i]; return new THREE.Vector3(ARENA.x + f.x + (f.lx || 0) + Math.sin(a) * .9 - Math.cos(a) * at * (1 - z), f.y + f.s.tall * EYE - .2 + Math.sin(f.p) * .9, f.z + (f.lz || 0) + Math.cos(a) * .9 + Math.sin(a) * at * (1 - z)); }
    const w = this.figs[i].weapons[hand]; w.updateWorldMatrix(true, false); return w.localToWorld(new THREE.Vector3(0, w.userData.tip, 0));
  }
  /* What the player did in this fight, for their achievements. */
  tally(e) {
    const T = this.score, h = this.human; if (e.k === 'hit') { if (e.i === h) T.hurt++; else if (e.head) T.head++; if (e.barrel === h && e.i !== h) T.bang++; if (e.lamp === h && e.i !== h) T.lamp = (T.lamp || 0) + 1; } else if (e.k === 'smash' && e.i === h) { T.smash++; if (e.of === 'statue2') T.rider = 1; } else if (e.k === 'power' && e.i === h && e.of !== 'second') T.pow++;
    else if (e.k === 'ko') { const f = this.D.f[h], o = this.D.f[1 - h]; Object.assign(T, { won: e.i !== h, me: f.t, foe: o.t, hp: f.hp / f.max, time: this.D.t, high: f.y - o.y > 1.2 }); }
  }
  events() {
    const D = this.D;
    for (const e of D.ev) { if (this.human >= 0) this.tally(e);
      const x = ARENA.x + (e.x || 0), z = e.z || 0, y = e.y || 0;
      if (this.hazardEvent(e, x, y, z) || this.bossEvent(e, x, y, z)) continue; if (e.k === 'shot') {
        const f = D.f[e.i], big = f.s.gun.dmg * f.s.gun.n > 14; if (e.i === this.human && this.want > 0) this.want--; Sound.gun(f.s.key); if (this.through(e.i)) { if (big) this.shake = Math.max(this.shake, .3); if (this.mode === 'one') this.aim[e.i].p += KICK[f.s.key] * .035; this.casing(e.i, f); continue; }
        if (f.cloak > 0) continue; const m = this.muzzle(e.i), c = Math.cos(f.a), s = Math.sin(f.a); this.sparks.emit(m.x, m.y, m.z, f.t === 5 ? bulletColor(this.teams[e.i], this.t) : '#ffe08a', big ? 9 : 3, { v: 2, up: 1, life: .14, size: big ? .2 : .12, g: 0, dx: s * 5, dz: c * 5, spread: .04 });
        this.casing(e.i, f);
      } else if (e.k === 'hit') {
        const h = y || D.f[e.i].y + 1.2; if (e.quiet) { if (this.through(e.i) && e.dmg >= .5) this.ouch[e.i] = Math.min(.5, this.ouch[e.i] + .14); if (e.fire) this.sparks.emit(x, h, z, '#ff8a2a', 8, { v: 1.2, up: 3, life: .5, size: .1, g: -2, spread: .4 }); if (this.mode !== 'two' && e.i !== this.human && e.dmg >= 1) this.pop(x, h + .5, z, Math.round(e.dmg), 'soft'); continue; }
        if (e.soak) { Sound.play('block'); this.sparks.emit(x, h, z, '#9fe8ff', 8, { v: 4, up: 2, life: .3, size: .1 }); this.marks[1 - e.i] = .7; continue; } const big = e.dmg >= 14; Sound.play(big ? 'big' : 'hit'); this.sparks.emit(x, h, z, e.head ? '#ffd24a' : '#fff2c0', big || e.head ? 14 : 5, { v: 4, up: 2, life: .25, size: .09 }); if (!this.through(e.i)) this.chips.emit(x, h, z, SKIN[this.teams[e.i]].body, big ? 8 : 2, { v: 2.5, up: 3, size: .09, dx: e.dx * 2, dz: e.dz * 2 });
        this.marks[1 - e.i] = e.head ? 1.5 : 1; this.marked = e.head; if (this.through(e.i)) { this.shake = Math.min(.9, this.shake + (big ? .45 : .16)); this.ouch[e.i] = Math.min(1, this.ouch[e.i] + .22 + e.dmg / D.f[e.i].max * 2.6); const el = this.eyeOf(e.i); if (el) { const D2 = D.f[1 - e.i], f = D.f[e.i], q = el.querySelector('.from'); q.style.transform = `rotate(${-wrap(Math.atan2(D2.x - f.x, D2.z - f.z) - this.aim[e.i].a)}rad)`; q.classList.remove('go'); void q.offsetWidth; q.classList.add('go'); } }
        if (this.mode !== 'two' && e.i !== this.human) this.pop(x, h + .5, z, Math.max(1, Math.round(e.dmg)), e.head ? 'big' : '');
      } else if (e.k === 'wood') { const stone = !DEBRIS[e.of]; this.chips.emit(x, y, z, stone ? '#cfc6b4' : DEBRIS[e.of], 3, { v: 2, up: 2, life: .6, size: .07 }); if (stone) this.sparks.emit(x, y, z, '#ffe6a8', 2, { v: 3, up: 2, life: .2, size: .06 }); Sound.play('wood'); }
      else if (e.k === 'crack') { const s = RUBBLE[e.of] || RUBBLE.stone; this.chips.emit(x, y, z, s[0], 12, { v: 2.6, up: 2.6, life: .7, size: .13 }); Sound.play('break'); }
      else if (e.k === 'smash') this.smash(e, x, y, z);
      else if (e.k === 'wall' || e.k === 'floor') this.chips.emit(x, Math.max(.05, y), z, '#d8cbb2', 2, { v: 1.5, up: 1.5, life: .5, size: .06 });
      else if (e.k === 'boom') { if (!e.small) { Sound.play('quake'); const own = this.human < 0 ? null : D.f[this.human], q = own ? Math.hypot(own.x - e.x, own.z - e.z) : 20; this.shake = Math.max(this.shake, Math.min(.9, 9 / (q + 6))); } this.blast(x, y, z, e.r, e.fire ? '#ff8a2a' : bulletColor(this.teams[e.i], this.t), e.small); }
      else if (e.k === 'miss') this.pop(x, y + .4, z, 'Missed', 'soft');
      else if (e.k === 'break') { Sound.play('break'); this.sparks.emit(x, y + 1.4, z, '#9fe8ff', 26, { v: 5, up: 4, life: .6, size: .12 }); }
      else if (e.k === 'guard') { Sound.gun(e.kind || 4); this.sparks.emit(x, y + 1.5, z, '#ffe08a', 8, { v: 3, up: 1, life: .16, size: .16, g: 0 }); }
      else if (e.k === 'chip') { Sound.play('hit'); this.chips.emit(x, y, z, SKIN[this.teams[1 - e.i]].body, 4, { v: 2.4, up: 3, size: .09 }); this.marks[e.i] = 1; this.marked = false; if (this.mode !== 'two' && e.i === this.human) this.pop(x, y + .5, z, Math.max(1, Math.round(e.dmg)), ''); }
      else if (e.k === 'fell') { this.chips.emit(x, y + 1, z, SKIN[this.teams[e.i]].body, 46, { v: 4, up: 5, life: 1.1, size: .16, floor: y }); Sound.play(e.shot ? 'ko' : 'pillar'); }
      else if (e.k === 'power') this.powered(e, x, y, z); else if (e.k === 'noroom') { if (e.i === this.human) this.tip('No room for a wall here'); }
      else if (e.k === 'dash') { Sound.play('dodge'); if (!this.through(e.i)) this.sparks.emit(x, y + .3, z, '#ffffff', 10, { v: 2, up: .7, life: .35, size: .08, g: 1 }); }
      else if (e.k === 'ko') { Sound.play('big'); this.shake = .8; this.callout(e.time ? 'Time' : this.human < 0 ? this.names[1 - e.i] + ' wins' : e.i === this.human ? 'Defeated' : 'Victory'); }
    }
    D.ev.length = 0;
  }
  /* Cover falls to pieces: lumps of what it was made of, dust, and for a shelf its books. */
  smash(e, x, y, z) {
    if (e.n !== undefined) this.world.breakCover(this.D.map, e.n); const own = this.human >= 0 && D2(this.D.f[this.human], e) < 14, S = RUBBLE[/^statue|ruin|bench|raised/.test(e.of) ? 'stone' : e.of] || RUBBLE.stone, n = Math.min(34, 12 + Math.round((e.w + e.d) * 5)), R = Math.random;
    const spread = () => [(R() - .5) * 2 * e.w, R() * e.h * .9, (R() - .5) * 2 * e.d], fly = v => () => { const a = R() * 6.283, q = 1 + R() * v; return [Math.cos(a) * q, 1.5 + R() * 5, Math.sin(a) * q]; };
    for (const [c, m, s] of [[S[0], n, .3], [S[1], Math.round(n * .7), .2]]) this.kos.lump.emit(x, y, z, c, m, { life: 2.4, size: s, g: 17, floor: y, spin: 6, at: spread, vel: fly(4) }); this.chips.emit(x, y + e.h * .4, z, S[2], 30, { v: 3, up: 3, life: 1, size: .15, g: 3, spread: Math.max(e.w, e.d) * .7, floor: y });
    if (e.of === 'shelf' || e.of === 'planter') this.kos.paper.emit(x, y, z, e.of === 'shelf' ? ['#f4ead2', '#8c2f39', '#1f6f6b', '#c08a3a', '#39406b'] : ['#4f8a45', '#7dbb42', '#ff9fc4'], 46, { life: 2.6, size: .16, g: 6, drag: 1.2, sway: 1, spin: 8, floor: y, lie: -Math.PI / 2, at: spread, vel: fly(3) });
    Sound.play('break'); Sound.play(S === RUBBLE.stone ? 'quake' : 'big'); if (own) this.shake = Math.max(this.shake, .5);
  }
  /* The empty case that jumps out of the gun. Crossbows, revolvers, cannons and magic leave none. */
  casing(i, f) { const k = f.s.key; if (k > 4 && k !== 6 && k !== 9) return; const m = this.muzzle(i), c = Math.cos(f.a), s = Math.sin(f.a), mine = this.through(i); this.brass.emit(m.x - s * (mine ? .3 : .6) - c * .05, m.y + .03, m.z - c * (mine ? .3 : .6) + s * .05, k === 4 ? '#d23a48' : '#f0bd55', 1, { v: .3, up: mine ? 1.9 : 2.6, life: 1.3, size: (k === 6 ? .07 : k === 4 ? .062 : .042) * (mine ? .7 : 1), g: 9, dx: -c * (mine ? 1.1 : 2.6), dz: s * (mine ? 1.1 : 2.6), spread: .01, spin: 16, floor: f.y }); }
  props() { // bullets: see ammo.js. The one the replay flies along with keeps its trail short, so it does not hide behind it
    const A = this.ammo; A.begin(this.t);
    for (const s of this.D.shots) {
      const f = this.D.f[s.o]; let o = this.objs.get(s.id); if (!o) { o = { x: 0, y: 0, z: 0, n: 0 }; if (!s.orb) { const m = this.muzzle(s.o); o.x = m.x - ARENA.x - f.x - (f.lx || 0); o.y = m.y - f.y - f.s.tall * EYE; o.z = m.z - f.z - (f.lz || 0); } this.objs.set(s.id, o); } // shots leave from the eyes, but are seen to come out of the gun
      o.n = A.turn; const k = Math.max(0, 1 - s.t * 7); A.shot(this.teams[s.o], !s.orb ? f.s.key : s.g.name === LOADOUT[1].gun.name ? 1 : s.g.name === LOADOUT[4].gun.name ? 4 : f.s.key, s, ARENA.x + s.x + o.x * k, s.y + o.y * k, s.z + o.z * k, this.rep?.id === s.id ? NEARBY : undefined);
    }
    for (const [id, o] of this.objs) if (o.n !== A.turn) this.objs.delete(id); A.end(this.primed > 0);
  }
  /* ---------- special abilities: what they look like ---------- */
  initFx() {
    const glow = (color, opacity, more = {}) => new THREE.MeshBasicMaterial({ color, transparent: true, opacity, depthWrite: false, fog: false, ...more }), ball = this.ballG = new THREE.SphereGeometry(1, 24, 16);
    this.bub = [0, 1].map(() => { const m = new THREE.Mesh(ball, glow('#8fe0ff', .22, { side: THREE.DoubleSide })); m.visible = false; this.scene.add(m); return m; }); this.ghostM = new THREE.Mesh(new THREE.CapsuleGeometry(.5, 1, 4, 12), glow('#ff3b52', .45, { depthTest: false })); this.ghostM.renderOrder = 9; this.ghostM.visible = false; this.scene.add(this.ghostM);
    this.bits = new Map(); this.blasts = []; this.bombM = std('#2a2d33', .4, .6); this.ringG = new THREE.RingGeometry(.86, 1, 40); this.discG = new THREE.CircleGeometry(1, 40); this.brickM = pattern(std('#b3a690', .9), 10, '#fff', '#fff', 1); this.glow = glow;
  }
  blast(x, y, z, r, c, small) { const m = new THREE.Mesh(this.ballG, this.glow(small ? '#ffc46a' : c, .5, { blending: THREE.AdditiveBlending })); m.position.set(x, y, z); this.scene.add(m); this.blasts.push({ m, r, l: 1 }); if (small) return; this.sparks.emit(x, y + .4, z, '#ffd27a', 26, { v: r * 1.6, up: 7, life: .6, size: .16 }); this.chips.emit(x, y + .2, z, '#b9ac94', 18, { v: r, up: 7, life: 1.1, size: .16 }); }
  powered(e, x, y, z) {
    const own = e.i === this.human, f = this.D.f[e.i]; this.cast[e.i] = CASTT; (this.castBy = this.castBy || [])[e.i] = CASTS.tint[e.of]; CASTS.dim(this.through(e.i) && !["mark", "sky", "kneel", "guard"].includes(e.of) ? .38 : 1); CASTS[e.of]?.(this, f, this.D.f[1 - e.i], e, bulletColor(this.teams[e.i], this.t), x, y, z); const col = bulletColor(this.teams[e.i], this.t), feed = $('#feed'), s = document.createElement('span'); s.dataset.team = this.teams[e.i]; s.textContent = own ? e.n : `${this.D.f[e.i].s.name}: ${e.n}`; feed.append(s); while (feed.childElementCount > 3) feed.firstChild.remove(); setTimeout(() => s.remove(), 2400);
    Sound.play({ nade: 'swing', heal: 'heal', second: 'heal', shield: 'mark', quake: 'heavy', mark: 'check', kneel: 'check', wall: 'pillar', guard: 'horn', cloak: 'dodge', blink: 'dodge', leap: 'heavy' }[e.of] || 'special');
    if (e.of === 'cloak' || e.of === 'blink') { this.chips.emit(x, y + 1.1, z, '#d9d3e6', 34, { v: 2.4, up: 2, life: 1, size: .3, g: -.6, spread: .6 }); if (e.tx !== undefined) this.sparks.emit(ARENA.x + e.tx, (e.ty || 0) + 1.2, e.tz, col, 26, { v: 3, up: 3, life: .5, size: .12, g: 0, spread: .5 }); }
    else if (!own) this.sparks.emit(x, y + 1.4, z, e.of === 'heal' || e.of === 'second' ? '#8dffa0' : col, 30, { v: 2.4, up: 5, life: .8, size: .13, g: 3, spread: .5 });
  }
  effects(dt) {
    const D = this.D, live = new Set(), have = (id, make) => { live.add(id); let o = this.bits.get(id); if (!o) { o = make(); this.bits.set(id, o); this.scene.add(o); } return o; };
    D.f.forEach((f, i) => {
      const b = this.bub[i], own = this.through(i), on = f.shield > 0 && !own && f.mode !== 'dead' && !f.cloak; b.visible = on; if (on) { b.position.set(ARENA.x + f.x, f.y + f.s.tall * .5, f.z); b.scale.set(f.s.rad + .75, f.s.tall * .66, f.s.rad + .75); b.material.opacity = .14 + .16 * f.shield / f.max; }
      if (!own && f.mode !== 'dead' && !f.cloak && Math.random() < dt * 30) { const X = ARENA.x + f.x, h = f.s.tall; if (f.buff) this.sparks.emit(X, f.y + .2, f.z, bulletColor(this.teams[i], this.t), 2, { v: .6, up: 3.4, life: .7, size: .12, g: 0, spread: .6 }); if (f.slowT > 0) this.sparks.emit(X, f.y + .4, f.z, '#a8e4ff', 1, { v: .5, up: .6, life: .6, size: .12, g: 1, spread: .6 }); if (f.burn > 0) this.sparks.emit(X, f.y + h * .5, f.z, '#ff8a2a', 2, { v: .5, up: 2.4, life: .5, size: .14, g: -1, spread: .5 }); }
    });
    const v = this.human >= 0 ? D.f[1 - this.human] : null, g = this.ghostM; g.visible = !!v && v.mark > 0 && v.mode !== 'dead' && this.live; if (g.visible) { g.position.set(ARENA.x + v.x, v.y + v.s.tall * .5, v.z); g.scale.set(v.s.rad * 1.2, v.s.tall / 2, v.s.rad * 1.2); g.material.opacity = .32 + .12 * Math.sin(this.t * 7); }
    for (const b of D.bombs) { const o = have(b.id, () => { const q = new THREE.Group(); q.add(new THREE.Mesh(this.ballG, this.bombM), new THREE.Mesh(this.ballG, this.glow('#ff5a3a', .9))); q.children[0].scale.setScalar(.22); q.children[1].scale.setScalar(.1); q.children[1].position.y = .17; return q; }); o.position.set(ARENA.x + b.x, b.y, b.z); o.rotation.x += dt * 9; this.sparks.emit(ARENA.x + b.x, b.y, b.z, '#ffb03a', 1, { v: .3, up: .4, life: .4, size: .09, g: 0 }); }
    this.hazardFx(dt, have); this.bossFx(dt, have); for (const s of D.strikes) { if (s.lamp !== undefined) continue; const o = have(s.id, () => { const q = new THREE.Group(), c = s.light ? '#ffe9a0' : '#ff5a3a', r = new THREE.Mesh(this.ringG, this.glow(c, .9, { side: THREE.DoubleSide })), k = new THREE.Mesh(this.discG, this.glow(c, .22, { side: THREE.DoubleSide })), f = new THREE.Mesh(s.light ? geo('ray', () => new THREE.CylinderGeometry(.5, .8, 16, 16, 1, true).translate(0, 8, 0)) : this.ballG, s.light ? this.glow(c, .5, { side: THREE.DoubleSide, blending: THREE.AdditiveBlending }) : this.bombM); r.rotation.x = k.rotation.x = -Math.PI / 2; r.scale.setScalar(s.r); q.add(r, k, f); q.position.set(ARENA.x + s.x, s.y + .1, s.z); return q; }), p = 1 - Math.max(0, s.t) / .85; o.children[1].scale.setScalar(Math.max(.01, s.r * p)); if (s.light) { o.children[2].scale.set(p * p * 1.6 + .02, 1, p * p * 1.6 + .02); } else { o.children[2].scale.setScalar(.38); o.children[2].position.y = 15 * (1 - p); } }
    for (const c of D.cover) if (c.id && c.kind === 'barrel') have(c.id, () => { const g = new THREE.Group(), M = MAT[0]; g.add(mesh(cyl(.68, .68, 1.36, 18), KEG, 0, .7, 0)); for (const y of [.12, .7, 1.28]) g.add(mesh(cyl(.72, .72, .1, 18), M.gun || M.dark, 0, y, 0)); return g; }).position.set(ARENA.x + c.x, 0, c.z); else if (c.id) { const o = have(c.id, () => { const m = mesh(box(+(c.w * 2).toFixed(2), 3, +(c.d * 2).toFixed(2)), this.brickM); this.chips.emit(ARENA.x + c.x, (c.b || 0) + .2, c.z, '#b9ac94', 26, { v: 3, up: 4, life: .9, size: .16, spread: 1.5 }); m.receiveShadow = true; m.userData.y = -3; return m; }), y = c.t < .5 ? -3 * (1 - c.t / .5) : 0; o.userData.y += (y - o.userData.y) * (1 - Math.exp(-14 * dt)); o.position.set(ARENA.x + c.x, (c.b || 0) + 1.5 + o.userData.y, c.z); }
    for (const q of D.guards) { // the king's rook, with its health over its head
      const o = have(q.id, () => { const kd = q.kind || 4, f = buildFigure(kd, this.teams[q.o], D.f[q.o].lv); f.root.scale.setScalar(kd === 1 ? 1.45 : 2); f.want = 1; f.born = 0; f.st = { mode: 'idle', mt: 0, vx: 0, vz: 0, a: 0, p: 0, kick: 0, hurt: 0, cool: 0, firing: false, t: kd, s: LOADOUT[kd] }; const bar = new THREE.Group(), a = new THREE.Mesh(geo('gbar', () => new THREE.PlaneGeometry(1, .09)), this.glow('#1c1018', .8)), b = new THREE.Mesh(geo('gbar'), this.glow(TEAM[this.teams[q.o]].eye, 1)); b.position.z = .01; bar.add(a, b); f.bar = bar; f.fill = b; bar.position.y = f.H + .32; f.root.add(bar); f.root.userData.f = f; this.chips.emit(ARENA.x + q.x, q.y + .3, q.z, '#d8c3a0', 34, { v: 4, up: 4, life: .9, size: .13 }); this.shake = Math.max(this.shake, .4); return f.root; }), f = o.userData.f;
      f.born += dt; Object.assign(f.st, { vx: q.vx, vz: q.vz, a: q.a, p: q.p, kick: q.kick, hurt: q.hurt }); tickArms(f, dt || .001); poseFighter(f, f.st, this.t, dt); const e = Math.min(1, f.born / .35); o.position.set(ARENA.x + q.x, q.y + (1 - e) * (1 - e) * 7, q.z); o.rotation.y = q.a; f.bar.rotation.y = Math.atan2(this.camera.position.x - o.position.x, this.camera.position.z - o.position.z) - q.a; const h = Math.max(.001, q.hp / q.max); f.fill.scale.x = h; f.fill.position.x = (h - 1) / 2; }
    for (const [id, o] of this.bits) if (!live.has(id)) { this.scene.remove(o); this.bits.delete(id); }
    this.blasts = this.blasts.filter(b => { b.l -= dt * 3; b.m.scale.setScalar(b.r * (1 - Math.max(0, b.l) ** 2 * .85)); b.m.material.opacity = Math.max(0, b.l) * .5; if (b.l > 0) return true; this.scene.remove(b.m); b.m.material.dispose(); return false; });
  }
  eyeOf(i) { return $$('.eye').find(e => !e.hidden && +e.dataset.i === i); }
  /* Crosshair, hit marker, scope and the pointer to an enemy who is out of view. */
  hud(dt) {
    const D = this.D; for (const el of $$('.eye')) {
      const i = +el.dataset.i; if (el.hidden || i < 0) continue; const f = D.f[i], o = D.f[1 - i], z = this.zoom[i], on = this.through(i); el.classList.toggle('off', !on); el.classList.toggle('scoped', z > .75); this.marks[i] = Math.max(0, this.marks[i] - dt * 4); if (!on) continue;
      const g = f.s.gun, sp = Math.hypot(f.vx, f.vz) / f.s.spd; vary(el, '--gap', (5 + g.spread * 260 * (1 - z * .7) + f.kick * 7 + sp * 3).toFixed(1) + 'px'); const hm = el.querySelector('.hitm'); hm.style.opacity = Math.min(1, this.marks[i]); hm.classList.toggle('head', this.marks[i] > 0 && !!this.marked);
      const off = wrap(Math.atan2(o.x - f.x, o.z - f.z) - this.aim[i].a), out = Math.abs(off) > (innerWidth / (this.mode === 'two' ? 2 : 1) < innerHeight ? .4 : .75), s = el.querySelector('.seek'); s.style.opacity = out && !o.cloak ? .9 : 0; for (const [k, on2] of [['warded', f.shield > 0], ['hidden2', f.cloak > 0], ['cold', f.slowT > 0], ['aglow', !!f.buff], ['alight', f.burn > 0]]) el.classList.toggle(k, on2); s.style.transform = `rotate(${-off}rad)`; vary(el, '--low', (Math.max(0, .45 - f.hp / f.max) * 2).toFixed(3)); this.ouch[i] = Math.max(0, this.ouch[i] - dt * (1.1 + this.ouch[i])); vary(el, '--ouch', (this.ouch[i] * (CALM ? .5 : 1)).toFixed(3));
    }
    if (this.human >= 0) { const f = D.f[this.human], o = D.f[1 - this.human]; $('#high').hidden = !(this.live && !D.over && f.y - o.y > 1.2); if (this.live && this.laddered < 1 && f.y < .5 && LADDERS[D.map].some(l => !l.b && Math.hypot(l.x - f.x, l.z - f.z) < 3.4)) { this.laddered = 1; this.tip('Walk into the ladder to climb it'); } }
    $('#scene').style.cursor = this.human >= 0 && this.live && !this.paused ? 'none' : '';
    if (this.human >= 0) $('#grab').hidden = this.refused || this.locked || !this.live || D.over || !MOUSE.matches;
  }
  pop(x, y, z, text, cls) {
    const v = new THREE.Vector3(x + (Math.random() - .5) * .5, y, z).project(this.camera); if (v.z > 1) return; const box = $('#pops'); if (box.childElementCount > 14) box.firstChild.remove();
    const s = document.createElement('span'); s.textContent = text; s.className = cls || ''; s.style.left = (v.x * .5 + .5) * 100 + '%'; s.style.top = (.5 - v.y * .5) * 100 + '%'; box.append(s); setTimeout(() => s.remove(), 850);
  }
  bars(k) {
    [this.left, 1 - this.left].forEach((i, s) => { const f = this.D.f[i], el = $(`#bar${s}`), h = f.hp / f.max; f.ghost = f.ghost === undefined ? h : Math.max(h, f.ghost + (h - f.ghost) * k * .5); vary(el, '--hp', h.toFixed(4)); vary(el, '--gh', f.ghost.toFixed(3)); put(el.querySelector('output'), Math.ceil(f.hp)); });
    if (this.human >= 0) { const f = this.D.f[this.human], b = $('#act-dash'); vary(b, '--c', (1 - f.dash / DASH_CD).toFixed(3)); b.classList.toggle('ready', !f.dash); $('#act-scope').classList.toggle('ready', !!f.scope); $('#lean-l').classList.toggle('ready', f.lean < -.3); $('#lean-r').classList.toggle('ready', f.lean > .3); $$('#powers button').forEach((b, n) => { const a = this.act(this.human, n); if (!a) return; const c = n < 3 ? f.acd[n] : f.seal.cd; vary(b, '--c', (1 - c / a.cd).toFixed(3)); b.classList.toggle('ready', c <= 0); put(b.querySelector('kbd'), c > 0 ? Math.floor((1 - c / a.cd) * 100) + '%' : Keys.short('use' + (n + 1))); const now = c <= 0; if (now && b.dataset.was === '0') { Sound.play('mark'); } b.dataset.was = now ? '1' : '0'; }); }
  }
  close() {
    if (this.rep) { this.D = this.rep.D; this.rep = null; } this.tape = []; $('#warn').hidden = true; $('#replay').hidden = true; $('#duel').classList.remove('replaying'); this.world.mood(''); this.kos.clear(); this.unlock(); this.net = null; this.figs?.forEach(f => f.skin?.dispose()); this.ghosts?.forEach(q => { this.scene.remove(q.o); q.m.dispose(); }); this.ghosts = []; this.mine?.forEach(m => { if (m) this.vs.remove(m.g, m.spell, m.sight.mark); if (m?.pal) this.vs.remove(m.pal.g); }); this.mine = [null, null];
    this.on = this.live = false; this.finish = null; this.world.inside = false; this.skipIntro?.(); this.figs?.forEach(f => this.scene.remove(f.root)); this.objs.clear(); this.ammo.clear(); for (const o of this.bits.values()) this.scene.remove(o); this.bits.clear(); this.blasts.forEach(b => this.scene.remove(b.m)); this.blasts = []; this.bub.forEach(b => b.visible = false); this.ghostM.visible = false; this.figs = null; this.slow = 1; this.setTable(null); this.camera.aspect = innerWidth / innerHeight; this.shake = 0; this.doors?.forEach(d => d.visible = false);
    $('#duel').hidden = true; $('#duel').classList.remove('live'); $('#vs').hidden = $('#high').hidden = true; $('#pops').textContent = ''; $('#grab').hidden = true; $('#scene').style.cursor = ''; $$('.eye').forEach(e => e.classList.add('off'));
  }
}