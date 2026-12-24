/* How a piece looks as it levels up. Four clear steps, at levels 10, 30, 60 and 100, and never a halo or anything flying round it.
   The piece decides where a part goes: a pawn earns a shield and a helmet crest, a knight a mane and a horn, a bishop a staff, a rook a gate and spires,
   a queen a collar and a tall crown, a king a mantle and a great crown. The skin decides what it is made of and what shape it has. */
const LOOKAT = [10, 30, 60, 100], stageOf = lv => LOOKAT.filter(l => levelOf(lv) >= l).length;
const lit = (color, more = {}) => new THREE.MeshBasicMaterial({ color, ...more }), big = (m, x, y = x, z = x) => { m.scale.set(x, y, z); return m; }, LR = [-1, 1], P = Math.PI;
const slab = (k, pts, depth = .02) => geo('x' + k, () => { const s = new THREE.Shape(); pts.forEach((p, i) => s[i ? 'lineTo' : 'moveTo'](p[0], p[1])); s.closePath(); return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2); });
const star = (r, d = .02) => slab('star' + r, Array.from({ length: 10 }, (_, k) => { const a = k * P / 5, q = k % 2 ? r * .45 : r; return [Math.sin(a) * q, Math.cos(a) * q]; }), d);
const leafG = geo('leafy', () => { const q = new THREE.Shape(); q.moveTo(0, 0); q.bezierCurveTo(.1, .06, .09, .2, 0, .3); q.bezierCurveTo(-.09, .2, -.1, .06, 0, 0); return new THREE.ExtrudeGeometry(q, { depth: .012, curveSegments: 6, bevelEnabled: false }).translate(0, 0, -.006); }), petalG = geo('petaly', () => { const g = new THREE.SphereGeometry(.1, 10, 7); g.scale(.75, 1.45, .28); g.translate(0, .13, 0); return g; });
/* A tapering chain of segments along a curve: horns, roots and claws. */
const chain = (key, mat, n, at, r0, r1) => Array.from({ length: n }, (_, k) => { const a = new THREE.Vector3(...at(k / n)), b = new THREE.Vector3(...at((k + 1) / n)), l = a.distanceTo(b), o = mesh(geo(`seg${r0},${r1},${n},${k}`, () => new THREE.CylinderGeometry(r0 + (r1 - r0) * (k + 1) / n, r0 + (r1 - r0) * k / n, 1, 7)), mat); o.position.copy(a).lerp(b, .5); o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.sub(a).normalize()); o.scale.y = l * 1.12; return o; });
/* Move a handful of parts together. ry turns first, then rx tips outward, then rz rolls. */
const PQ = new THREE.Object3D(); PQ.rotation.order = 'YXZ';
function set(parts, x, y, z, { rx = 0, ry = 0, rz = 0, s = 1 } = {}) { PQ.position.set(x, y, z); PQ.rotation.set(rx, ry, rz); PQ.scale.setScalar(s); PQ.updateMatrix(); const M4 = PQ.matrix.clone(); for (const m of parts) m.applyMatrix4(M4); return parts; }
const KM = { leaf: std('#7f9a3c', .7), acorn: std('#b9772f', .45), bark: std('#6b4426', .9), white: std('#fbf8f2', .35), gilt: std('#e9b949', .25, .9, { envMapIntensity: 1 }), pink: std('#ff6fa8', .3), mint: std('#7fe0c0', .3), jade: std('#3f9f72', .18, .1), ice: std('#bfe8ff', .08, .1, { emissive: '#2f86b5', emissiveIntensity: .3 }), snow: std('#ffffff', .9), ruby: std('#c21f3f', .15, .2), night: std('#2a1f63', .3, .3), starry: lit('#ffe9a8'), violet: std('#a98bff', .25, .5), coal: std('#1a1113', .6), lava: lit('#ff7a2a') };
for (const k in KM) KM[k].side = THREE.DoubleSide;
/* tine(M, h): something tall that stands on its foot and faces +z; crowns, crests, manes and spires are made of these.
   sign(M, r): the skin's emblem, facing +z. foot(M): what the base stands on. skin: pattern kind, two colours, scale, tint and how much of it, metal, roughness, glow, for the finish from level 60. */
const KITS = {
  classic: { adj: 'golden', body: 'Polished armor', foot: 'Stepped golden base', skin: [-1, '#fff', '#fff', 1, '#c9b48a', .22, .45, .16, 0],
    tine: (M, h) => [mesh(cone(.028, h, 10), M.trim, 0, h / 2, 0), mesh(sph(.026, 10), M.trim, 0, h, 0)], sign: (M, r) => [big(mesh(cyl(1, 1, 1, 24), M.trim, 0, 0, 0, P / 2), r, .03, r), big(mesh(cyl(1, 1, 1, 24), M.cloth, 0, 0, .012, P / 2), r * .78, .03, r * .78), big(mesh(gem(.1), M.trim, 0, 0, .035), r * 4.2, r * 4.2, r * 2)],
    base: M => [mesh(ring(.4, .026), M.trim, 0, .026, 0, P / 2), mesh(ring(.345, .02), M.trim, 0, .105, 0, P / 2)] },
  oak: { adj: 'oaken', body: 'Mossy bark', foot: 'Spreading roots', skin: [3, '#76913f', '#8d5b31', .8, '#8a5a30', .2, 0, .85, 0],
    tine: (M, h) => [big(mesh(leafG, KM.leaf, 0, h * .12, 0), h * 3.1, h * 3, 1), mesh(cyl(.01, .016, 1, 6), KM.bark, 0, h * .3, 0)].map((m, i) => { if (i) m.scale.y = h * .6; return m; }), sign: (M, r) => [...[-1, 0, 1].map(q => big(mesh(leafG, KM.leaf, 0, -r * .5, q ? 0 : .012, 0, 0, -q * .85), r * 5, r * 4.6, 1)), big(mesh(sph(.1, 12), KM.acorn, 0, -r * .15, .035), r * 4.2, r * 5, r * 3)],
    base: M => { const o = []; round(7, (a, s, c, i) => o.push(...chain('r', KM.bark, 4, p => [s * (.27 + p * .2) + Math.cos(a + i) * p * .05, .15 * (1 - p) ** 1.6 + .012, c * (.27 + p * .2) - Math.sin(a + i) * p * .05], .06, .018))); return o; } },
  marble: { adj: 'marble', body: 'Gilded veins', foot: 'Square plinth', skin: [2, '#d9a53a', '#d9a53a', 1.2, '#ffffff', .1, 0, .1, 0],
    tine: (M, h) => [mesh(cyl(.02, .036, 1, 4), KM.white, 0, h * .42, 0, 0, P / 4), mesh(cone(.03, .07, 4), KM.gilt, 0, h * .84 + .03, 0, 0, P / 4)].map((m, i) => { if (!i) m.scale.y = h * .84; return m; }), sign: (M, r) => { const o = [big(mesh(cyl(1, 1, 1, 24), KM.white, 0, 0, 0, P / 2), r * .7, .03, r * .7)]; for (const s of LR) for (let i = 0; i < 5; i++) { const a = .35 + i * .55; o.push(big(mesh(leafG, KM.gilt, s * Math.sin(a) * r * .8, -Math.cos(a) * r * .8, .015, 0, 0, s * (a - .5) + (s < 0 ? 0 : 0)), r * 1.9, r * 1.9, 1)); } return o; },
    base: M => [mesh(box(.8, .06, .8), KM.white, 0, .03, 0), mesh(box(.7, .05, .7), KM.white, 0, .085, 0), mesh(box(.72, .012, .72), KM.gilt, 0, .062, 0)] },
  candy: { adj: 'candy', body: 'Bold candy stripes', foot: 'Dripping icing', skin: [4, '#ff5c9c', '#fff', .5, '#ffffff', .35, 0, .18, 0],
    tine: (M, h) => [mesh(cyl(.011, .011, 1, 8), KM.white, 0, h * .4, 0), big(mesh(cyl(1, 1, 1, 18), KM.pink, 0, h * .86, 0, P / 2), h * .2, .03, h * .2), big(mesh(ring(.1, .022), KM.white, 0, h * .86, .012), h * 1.2, h * 1.2, 1)].map((m, i) => { if (!i) m.scale.y = h * .8; return m; }), sign: (M, r) => [big(mesh(cyl(1, 1, 1, 24), KM.white, 0, 0, 0, P / 2), r, .035, r), big(mesh(ring(.1, .02), KM.pink, 0, 0, .018), r * 8, r * 8, 1), big(mesh(ring(.1, .035), KM.mint, 0, 0, .02), r * 4.2, r * 4.2, 1)],
    base: M => { const o = [mesh(ring(.37, .045), KM.white, 0, .075, 0, P / 2)]; round(12, (a, s, c, i) => o.push(big(mesh(sph(.055, 9), KM.white, s * .39, i % 3 ? .045 : .02, c * .39), .85, i % 3 ? 1 : 1.5, .7), ...(i % 2 ? [mesh(sph(.018, 6), i % 4 === 1 ? KM.pink : KM.mint, s * .375, .125, c * .375)] : []))); return o; } },
  jade: { adj: 'jade dragon', body: 'Dragon scales', foot: 'Lotus flower', skin: [7, '#1d5a42', '#fff', .85, '#4fae80', .45, .05, .2, 0],
    tine: (M, h) => chain('j', M.trim, 5, p => [0, h * p, h * .42 * Math.sin(p * 2.2)], .034, .006), sign: (M, r) => [big(mesh(tor(.1, .032), KM.jade), r * 7.4, r * 7.4, 1), big(mesh(ring(.1, .012), M.trim, 0, 0, .026), r * 9.6, r * 9.6, 1), big(mesh(gem(.1), M.trim, 0, 0, 0), r * 3.6, r * 3.6, r * 2)],
    base: M => { const o = []; round(11, (a, s, c) => o.push(...set([mesh(petalG, KM.jade)], s * .33, .0, c * .33, { ry: a, rx: .95 }))); round(11, (a, s, c) => o.push(...set([big(mesh(petalG, M.trim), .7)], s * .31, .05, c * .31, { ry: a, rx: .5 })), .5); return o; } },
  frost: { adj: 'ice', body: 'Frozen solid', foot: 'Jagged ice', skin: [9, '#ffffff', '#fff', 1.5, '#7cc8f2', .4, 0, .05, .28],
    tine: (M, h) => [mesh(cone(.045, h, 5), KM.ice, 0, h / 2, 0), mesh(cone(.028, h * .55, 5), KM.ice, .035, h * .25, .01, 0, 0, -.35)], sign: (M, r) => [...[0, 1, 2].map(i => big(mesh(box(1, 1, 1), KM.ice, 0, 0, 0, 0, 0, i * P / 3), r * .16, r * 2, .025)), ...[0, 1, 2, 3, 4, 5].map(i => { const a = i * P / 3; return big(mesh(box(1, 1, 1), KM.snow, Math.sin(a) * r * .62, Math.cos(a) * r * .62, .01, 0, 0, -a + P / 2), r * .13, r * .5, .02); }), big(mesh(gem(.1), KM.snow, 0, 0, .02), r * 3.4, r * 3.4, r * 1.6)],
    base: M => { const o = []; round(10, (a, s, c, i) => o.push(...set([mesh(cone(.06, i % 2 ? .2 : .32, 5), KM.ice, 0, i % 2 ? .08 : .13, 0)], s * .34, 0, c * .34, { ry: a, rx: .85 }))); return o; } },
  gold: { adj: 'jewelled gold', body: 'Mirror gold', foot: 'Heap of coins', skin: [-1, '#fff', '#fff', 1, '#ffbf2e', .6, .8, .24, .07],
    tine: (M, h) => [mesh(slab('ray' + h, [[0, 0], [.045, h * .3], [0, h], [-.045, h * .3]], .025), KM.gilt), mesh(gem(.026), KM.ruby, 0, h * .32, .018)], sign: (M, r) => { const o = [big(mesh(cyl(1, 1, 1, 24), KM.gilt, 0, 0, 0, P / 2), r * .62, .035, r * .62), big(mesh(gem(.1), KM.ruby, 0, 0, .025), r * 3.8, r * 3.8, r * 2)]; round(10, (a, s, c) => o.push(big(mesh(slab('sunray', [[-.03, 0], [.03, 0], [0, .1]]), KM.gilt, s * r * .62, c * r * .62, 0, 0, 0, -a), r * 6, r * 5, 1))); return o; },
    base: M => { const o = [mesh(cyl(.42, .42, .035, 32), KM.gilt, 0, .018, 0)]; round(12, (a, s, c, i) => o.push(mesh(cyl(.075, .075, .022, 14), KM.gilt, s * .37, .05 + (i % 3) * .022, c * .37, .25 * Math.sin(i * 2), 0, .25 * Math.cos(i * 3)), ...(i % 4 ? [] : [mesh(gem(.035), KM.ruby, s * .41, .075, c * .41)]))); return o; } },
  star: { adj: 'starlit', body: 'Night sky', foot: 'Ring of stars', skin: [6, '#ff7be8', '#7df0ff', 1.2, '#1a1250', .62, .2, .2, .08],
    tine: (M, h) => [mesh(cyl(.008, .012, 1, 6), KM.violet, 0, h * .4, 0), mesh(star(.062), KM.starry, 0, h * .86, 0)].map((m, i) => { if (!i) m.scale.y = h * .8; else m.scale.setScalar(.65 + h * 1.1); return m; }), sign: (M, r) => [big(mesh(cyl(1, 1, 1, 24), KM.night, 0, 0, 0, P / 2), r, .03, r), big(mesh(star(.1), KM.starry, r * .22, r * .1, .02), r * 4.6, r * 4.6, 1), big(mesh(geo('crescent', () => new THREE.TorusGeometry(.075, .02, 6, 16, 3.6).rotateZ(1.3)), KM.violet, 0, 0, .02), r * 8, r * 8, 1)],
    base: M => { const o = [mesh(ring(.4, .024), KM.night, 0, .03, 0, P / 2)]; round(8, (a, s, c, i) => o.push(...set([big(mesh(star(.07), i % 2 ? KM.violet : KM.starry), 1)], s * .42, .065, c * .42, { ry: a }))); return o; } },
  hell: { adj: 'infernal', body: 'Cracked lava', foot: 'Burning claws', skin: [5, '#ff9a3a', '#ff3a10', .62, '#2a1214', .72, 0, .55, 0],
    tine: (M, h) => { const o = chain('h', KM.coal, 5, p => [0, h * p, h * .3 * Math.sin(p * 3)], .04, .012); o.push(...chain('hl', KM.lava, 1, p => [0, h * (1 + p * .16), h * (.042 - p * .06)], .016, .003)); return o; }, sign: (M, r) => [mesh(slab('fiend' + r, [[0, -r], [r * .62, -r * .1], [r, r * .95], [r * .34, r * .42], [-r * .34, r * .42], [-r, r * .95], [-r * .62, -r * .1]], .03), KM.coal), ...LR.map(s => mesh(slab('slit' + r, [[-r * .2, 0], [r * .2, r * .14], [r * .14, -r * .1]], .02), KM.lava, s * r * .3, r * .05, .018, 0, s < 0 ? P : 0))],
    base: M => { const o = [mesh(ring(.36, .022), KM.lava, 0, .05, 0, P / 2)]; round(8, (a, s, c) => o.push(...chain('c', KM.coal, 3, p => [s * (.3 + p * .16), .13 * (1 - p * p) + .01, c * (.3 + p * .16)], .055, .012))); return o; } }
};
for (const k in KM) KM[k].plain = true; // small parts throw no shadows
/* What each step is called, for the troops screen. */
const PARTS = { 1: ['shield', 'shoulder guards', 'helmet crest'], 2: ['chest plate', 'mane', 'horn'], 3: ['stole', 'cape', 'staff'], 4: ['gate', 'buttresses', 'spires'], 5: ['collar', 'cape', 'tall crown'], 6: ['mantle', 'cape', 'great crown'] };
const lookName = (set, t, i) => { const K = KITS[set], [a, b, c] = PARTS[t], A = K.adj[0].toUpperCase() + K.adj.slice(1); return [K.foot, `${A} ${a}`, `${K.body} and ${b}`, `${A} ${c}`][i]; };
/* From level 60 the body takes the skin's finest finish. One for each side. */
const HIDEM = TEAM.map(() => pattern(std('#fff', .3), -1)), CAPEM = TEAM.map(t => pattern(std(t.cloth, .55, 0, { side: THREE.DoubleSide }), -1));
function dressHide(team, id) {
  const [k, c2, c3, s, tint, mix, metal, rough, glow] = KITS[id].skin, H = HIDEM[team], C = CAPEM[team]; H.color.copy(MAT[team].body.color).lerp(new THREE.Color(tint), mix * (team && id !== 'star' && id !== 'hell' ? .55 : 1)); H.metalness = metal; H.roughness = rough; H.envMapIntensity = metal > .5 ? 1.1 : .5; H.emissive.copy(H.color); H.emissiveIntensity = glow; setPattern(H, k, c2, c3, s);
  setPattern(C, { star: 6, hell: 5, jade: 7, frost: 9, oak: 3, candy: 4, marble: 2 }[id] || -1, { oak: '#6f8a3a', gold: '#f2c14e', marble: '#e9d9a8', candy: '#ffffff' }[id] || c2, c3, { jade: 2, gold: .8 }[id] || 1.2);
}
/* Where the parts go. n: the step reached, 1 to 4. */
const ADORN = {
  1(n, K, M, add, top) {
    if (n >= 2) add(...set([big(mesh(cyl(1, 1, 1, 24), M.body, 0, 0, -.02, P / 2), .165, .03, .19), ...K.sign(M, .125)], .235, .42, .13, { ry: .75 }));
    if (n >= 3) for (const s of LR) add(big(mesh(geo('dome', () => new THREE.SphereGeometry(.12, 16, 7, 0, 7, 0, 1.6)), M.trim, s * .2, .585, 0, 0, 0, -s * .5), 1, .85, 1.15), ...set(K.tine(M, .13), s * .25, .67, 0, { ry: s * P / 2, rx: .6 }));
    if (n >= 4) for (let i = 0; i < 5; i++) top(...set(K.tine(M, .34 - Math.abs(i - 1.5) * .05), 0, .98 - (i - 2) ** 2 * .012, .12 - i * .075, { ry: P, rx: (i - 1) * .24 }));
  },
  2(n, K, M, add, top) {
    if (n >= 2) { for (const s of LR) add(mesh(box(.02, .16, .3), M.trim, s * .24, .34, .02, 0, 0, s * .2)); top(...set([mesh(box(.2, .19, .035), M.trim, 0, 0, -.02), ...K.sign(M, .1)], 0, .46, .235, { rx: -.1 })); }
    if (n >= 3) for (let i = 0; i < 7; i++) { const a = i / 6; top(...set(K.tine(M, .24 - Math.abs(i - 3) * .015), 0, .44 + a * .62, -.27 + Math.max(0, a - .35) * .33, { ry: P, rx: 1.25 - a * .95 })); }
    if (n >= 4) { top(...set(K.tine(M, .46), 0, .97, .17, { rx: .62 })); for (const s of LR) top(...set(K.tine(M, .2), s * .07, 1.02, .03, { ry: s * P / 2, rx: .45 })); }
  },
  3(n, K, M, add, top) {
    if (n >= 2) { for (const s of LR) for (let i = 0; i < 5; i++) add(mesh(box(.058, .12, .018), M.cloth, s * .06, .77 - i * .105, .12 + i * i * .0052, -.05 - i * .07)); add(...set(K.sign(M, .075), 0, .79, .15, { rx: -.05 })); }
    if (n >= 4) { add(mesh(cyl(.016, .02, 1.42, 8), M.trim, .4, .71, .06), ...set(K.sign(M, .15), .4, 1.5, .06), ...set(K.tine(M, .16), .4, 1.62, .06)); top(...set(K.tine(M, .24), 0, 1.33, 0)); }
  },
  4(n, K, M, add, top) {
    if (n >= 2) { add(mesh(box(.2, .26, .04), M.wood, 0, .34, .235, -.12), mesh(geo('arch', () => new THREE.TorusGeometry(.105, .024, 6, 14, P)), M.trim, 0, .46, .222)); for (const s of LR) add(mesh(box(.026, .24, .045), M.trim, s * .1, .34, .24, -.12)); top(...set(K.sign(M, .1), 0, .69, .285)); }
    if (n >= 3) round(4, (a, s, c) => add(...set([mesh(box(.1, .4, .13), M.body, 0, .2, 0, -.12), mesh(box(.12, .03, .15), M.trim, 0, .41, -.02, -.12)], s * .29, .08, c * .29, { ry: a })), .5);
    if (n >= 4) round(6, (a, s, c, i) => top(...set(K.tine(M, i % 2 ? .3 : .46), s * .272, 1.05, c * .272, { ry: a, rx: .06 })), .5);
  },
  5(n, K, M, add, top) {
    if (n >= 2) { for (let i = -3; i < 4; i++) add(...set(K.tine(M, .34 - Math.abs(i) * .03), Math.sin(i * .42) * .16, 1.0, -.07 - Math.cos(i * .42) * .05, { ry: P + i * -.42, rx: .5 })); add(...set(K.sign(M, .075), 0, .87, .14)); }
    if (n >= 4) round(8, (a, s, c, i) => top(...set(K.tine(M, i ? i % 2 ? .22 : .34 : .5), s * .21, 1.4, c * .21, { ry: a, rx: .22 })));
  },
  6(n, K, M, add, top) {
    if (n >= 2) { add(mesh(geo('mantle', () => new THREE.LatheGeometry([[.13, 1.1], [.2, 1.1], [.29, 1.0], [.33, .88], [.3, .86], [.16, .98]].map(p => new THREE.Vector2(...p)), 28)), M.cloth), mesh(ring(.315, .03), KM.white, 0, .87, 0, P / 2), ...set(K.sign(M, .1), 0, .95, .3, { rx: -.35 })); }
    if (n >= 4) { round(7, (a, s, c, i) => top(...set(K.tine(M, i ? .34 : .46), s * .21, 1.52, c * .21, { ry: a, rx: .2 }))); top(...set(K.sign(M, .085), 0, 1.44, .23, { rx: .15 })); for (const s of LR) add(...set(K.tine(M, .2), s * .29, 1.03, 0, { ry: s * P / 2, rx: .7 })); }
  }
};