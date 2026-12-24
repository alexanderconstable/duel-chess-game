/* Photographs for the shop's shelves: every item is the real thing, built, lit and drawn by the game itself. One is taken per frame, just before the
   normal picture is drawn over it, and kept. The subject stands on a layer of its own, so nothing else in the hall gets into the photo. */
const SHOTAT = { shatter: .34, confetti: .62, petals: .8, trapdoor: .74, melt: 1.12, balloons: 1.25, ice: .8, bats: .62, ghost: 1.35, coins: .62, thunder: .34, fireworks: .98, hole: 1.05, ufo: 1.25, stomp: .62 }; // the moment of each knockout that shows best
function makeShots(scene, renderer, arena, at) {
  const LAYER = 5, W = 232, H = 164, kept = new Map(), cam = new THREE.PerspectiveCamera(26, W / H, .05, 60), stage = new THREE.Group(), back = new THREE.Color(), size = new THREE.Vector4(), box3 = new THREE.Box3(), v = new THREE.Vector3(); let list = [], kos = null, sparks, chips;
  cam.layers.set(LAYER); stage.position.copy(at); stage.visible = false; scene.add(stage);
  /* Look at the point (x, y, 0), with room for w by h around it, from a little to the side and above. */
  const aim = (x, y, w, h, side = 0, up = .1) => { const d = Math.max(h, w * H / W) / 2 / Math.tan(cam.fov * Math.PI / 360); cam.position.set(at.x + x + d * side, at.y + y + d * up, at.z + d); cam.lookAt(at.x + x, at.y + y, at.z); };
  const floor = r => { const m = mesh(new THREE.CylinderGeometry(r, r, .04, 40), std('#8fa3cc', .9), 0, -.021, 0); m.castShadow = false; return m; };
  /* The gun out of a piece's hands, lying barrel to the right. A scope would only hide the skin. */
  const gunOf = (t, team) => { const f = buildFigure(t, team, 1), w = f.weapons[0], g = new THREE.Group(); g.add(w); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, -1), new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, -1, 0))); return { g, tip: w.userData.tip }; };
  const SET = {
    /* both sides of the board in the skin, at the level picked */
    set({ t, lv }) { const F = [0, 1].map(s => buildFigure(t, s, lv)), h = F[0].H * 1.08; F.forEach((f, s) => { f.root.position.set((s ? 1 : -1) * .4, 0, 0); f.root.rotation.y = s ? -.2 : .3; stage.add(f.root); }); stage.updateMatrixWorld(true); box3.makeEmpty(); F.forEach(f => box3.expandByObject(f.head)); const top = Math.max(h, box3.max.y - at.y) * 1.03; aim(0, top / 2 - .01, 1.72, top * 1.06, 0, .12); },
    gun({ t, team }) { const { g } = gunOf(t, team), p = new THREE.Group(); p.add(g); p.rotation.set(.12, -.42, .1); stage.add(p); stage.updateMatrixWorld(true); box3.setFromObject(p); box3.getCenter(v).sub(at); const x = v.x, y = v.y, z = v.z; box3.getSize(v); p.position.set(-x, -y, -z); aim(0, 0, v.x * 1.1 + v.z * .5, v.y * 1.16, 0, .16); },
    /* a gun going off, with the shots drawn as they are in a fight */
    bullet({ t, team, i }) {
      const { g, tip } = gunOf(t, team), n = i === 'rainbow' ? 3 : 2, k = .085, p = new THREE.Group(); g.position.x = -tip; p.add(g);
      for (let j = 0; j < n; j++) { const c = bulletColor(team, .05 + j * 1.28 / 3), a = new THREE.Mesh(arena.shotG, new THREE.MeshBasicMaterial({ color: c, fog: false })), b = new THREE.Mesh(arena.shotG, arena.coreM), l = k * 3.4; a.scale.set(l, k, k); b.scale.set(l * .62, k * .5, k * .5); const o = new THREE.Group(); o.add(a, b); b.position.z = k * .7; o.position.x = .36 + j * (n > 2 ? .4 : .62); if (n > 2) o.scale.x = .72; p.add(o); }
      for (let j = 0; j < 16; j++) { const a = j * 2.4, r = .035 + (j % 5) * .022, m = new THREE.Mesh(arena.flashG, new THREE.MeshBasicMaterial({ color: j % 3 ? bulletColor(team, j / 16) : '#fff6d8', fog: false })); m.scale.setScalar(.09 + (j % 4) * .05); m.position.set(.03 + (j % 7) * .03, Math.sin(a) * r, Math.cos(a) * r); p.add(m); }
      p.rotation.z = .16; stage.add(p); aim(.5, .09, 1.62, .9, 0, .05);
    },
    hat({ t, team }) { const f = buildFigure(t, team, 1), [y, , s] = HATSEAT[t]; f.root.rotation.y = .32; stage.add(f.root); const h = .78 * Math.max(.95, s); aim(0, y + .02 * s, h * W / H, h, 0, .12); },
    /* the effect itself, run with the sound off as far as its best moment, on a pawn of the other side */
    ko({ team, i }) {
      if (!kos) { sparks = new Burst(stage, new THREE.OctahedronGeometry(.6), new THREE.MeshBasicMaterial({ fog: false }), 760); chips = new Burst(stage, new THREE.TetrahedronGeometry(1), new THREE.MeshStandardMaterial({ roughness: .5, envMapIntensity: .6 }), 420); kos = new Knockouts(stage, sparks, chips); kos.held = [sparks.m, chips.m, ...kos.pools.map(p => p.m)]; }
      stage.add(...kos.held, floor(1.5)); const f = buildFigure(1, team ^ 1, 1), h = f.H, on = Sound.on; f.root.traverse(m => m.layers.set(LAYER)); Sound.on = false;
      try { kos.play(i, 0, 0, 0, h, .5, SHOP.ko.items[i].c, { ...SKIN[team ^ 1], foe: team }, () => f.root.clone()); for (let s = 0; s < SHOTAT[i]; s += 1 / 40) { kos.tick(1 / 40); sparks.tick(1 / 40); chips.tick(1 / 40); } } finally { Sound.on = on; }
      const [tall, y] = { balloons: [2.7, 1.5], ufo: [2.5, 1.15], fireworks: [2.5, 1.7], stomp: [2.75, 1.25], hole: [1.8, .78], confetti: [2.3, 1.2], coins: [2, .95], petals: [1.5, .75], bats: [1.8, .85], ghost: [1.9, .85], thunder: [1.9, .9] }[i] || [1.55, .68]; aim(0, y, tall * 1.1, tall, 0, .2);
    }
  };
  function take(key, o) {
    const clear = renderer.getClearAlpha(), bg = scene.background, dpr = renderer.getPixelRatio(), cv = renderer.domElement, w = Math.min(W, cv.width), h = Math.min(H, cv.height); renderer.getClearColor(back); renderer.getViewport(size);
    try {
      stage.visible = true; SET[o.k](o); stage.traverse(m => m.layers.set(LAYER)); scene.traverse(l => { if (l.isLight) l.layers.enable(LAYER); }); cam.updateMatrixWorld();
      scene.background = null; renderer.setClearColor('#3d5486', 1); renderer.setViewport(0, 0, w / dpr, h / dpr); renderer.setScissor(0, 0, w / dpr, h / dpr); renderer.setScissorTest(true); renderer.shadowMap.needsUpdate = true; renderer.render(scene, cam); renderer.shadowMap.needsUpdate = true; const pic = document.createElement('canvas'); pic.width = W; pic.height = H; pic.getContext('2d').drawImage(cv, 0, cv.height - h, w, h, 0, 0, W, H); kept.set(key, pic); // a canvas, not an image file: making files is slow
    } finally {
      renderer.setScissorTest(false); renderer.setViewport(size); renderer.setClearColor(back, clear); scene.background = bg; stage.visible = false; if (kos) { const L = kos.pools.concat(sparks, chips); kos.clear(); for (const p of L) { for (const x of p.p) if (x.l > 0) x.l = 1e-6; p.tick(.001); } }
      stage.traverse(m => { if (m.isMesh && m.geometry.type === 'PlaneGeometry' && !m.isInstancedMesh) m.geometry.dispose(); }); stage.clear();
    }
  }
  return {
    get: key => kept.get(key), want(l) { list = l.filter(o => !kept.has(o.key)); }, get left() { return list.length; },
    /* Takes the next photo. dressed(o) puts the item on; the caller puts everything back afterwards. */
    next(dressed) { const o = list.shift(); dressed(o); try { take(o.key, o); } catch (e) { console.warn('No picture of ' + o.key, e); kept.set(o.key, document.createElement('canvas')); } return o; }
  };
}
