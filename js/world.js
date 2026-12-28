/* The valley around the board and the arena, and the four seasons that recolour it. */
const ARENA = new THREE.Vector3(122, 0, 0), TABLE_Y = 1.3, MINI = .46; // centre of the hall, table height, scale of the board on the table
const SEASONS = {
  spring: { label: 'Spring', acc: '#ffb3cf', top: '#4f9fe0', hor: '#f9dfe6', fog: '#efdce4', near: 45, far: 260, sun: '#fff0dc', sunI: .92, sky: '#cfe4ff', gnd: '#b9c79a', hemi: .52, grassA: '#7fbf4d', grassB: '#a5d062', rock: '#a59d98', leaf: '#ff9fc4', leaf2: '#ffc9dc', pine: '#4f9152', water: '#4fb0c6', snow: 0, grow: 1, flower: '#ffffff', fall: 'petal', dir: [-16, 22, 12] },
  summer: { label: 'Summer', acc: '#ffdf5e', top: '#1c7fdb', hor: '#bfe8fa', fog: '#c4e6f2', near: 60, far: 300, sun: '#fff3cf', sunI: 1.08, sky: '#bfe1ff', gnd: '#9db066', hemi: .48, grassA: '#4fa03a', grassB: '#7dbb42', rock: '#a89c8a', leaf: '#3f9a3c', leaf2: '#69b544', pine: '#2c7547', water: '#1f9fc4', snow: 0, grow: 1, flower: '#ffd23f', fall: 'glow', dir: [12, 26, 13] },
  autumn: { label: 'Autumn', acc: '#ffa25c', top: '#5b87b8', hor: '#ffd9a8', fog: '#f0cfa6', near: 40, far: 240, sun: '#ffe2b8', sunI: 1.2, sky: '#d9d6e6', gnd: '#b08a55', hemi: .66, grassA: '#b0963f', grassB: '#cfae4b', rock: '#9c8d80', leaf: '#e0662a', leaf2: '#f0a52e', pine: '#4d7345', water: '#4a8ba0', snow: 0, grow: .35, flower: '#d9572b', fall: 'leaf', dir: [-20, 15, 14] },
  winter: { label: 'Winter', acc: '#a9e1ff', top: '#7fa8cf', hor: '#e6eef6', fog: '#dde8f1', near: 30, far: 210, sun: '#fff4ea', sunI: .8, sky: '#d8e8ff', gnd: '#aebccb', hemi: .56, grassA: '#dfe9f1', grassB: '#eef4f8', rock: '#8c93a0', leaf: '#c9d9e6', leaf2: '#e3edf5', pine: '#3f6b62', water: '#a5cfe0', snow: 1, grow: .02, flower: '#ffffff', fall: 'snow', dir: [15, 17, 14] },
  hell: { label: 'Hell', acc: '#ff8a4a', top: '#1a0508', hor: '#a8260f', fog: '#5a160e', near: 28, far: 200, sun: '#ffb27a', sunI: 1.05, sky: '#c9604a', gnd: '#5a1a10', hemi: .55, grassA: '#2e1a1a', grassB: '#4a221c', rock: '#241618', leaf: '#3a1d1a', leaf2: '#6a2418', pine: '#1f1416', water: '#ff5a14', snow: 0, grow: .3, flower: '#ff7a2a', fall: 'ember', dir: [-14, 17, 15], lava: 1 }
};
const SEASON_KEYS = ['spring', 'summer', 'autumn', 'winter'];
/* The same places at another hour or in other weather, for campaign levels: 'spring-rain' and so on. */
const SKIES = {
  dawn: s => ({ top: '#6f86c9', hor: '#ffc6a2', fog: '#f1cbb6', sun: '#ffcf9e', sunI: 1, dir: [-24, 10, 9] }), dusk: s => ({ top: '#40407f', hor: '#ff9560', fog: '#d98c6d', sun: '#ff9d62', sunI: 1.1, sky: '#c7a5c6', dir: [22, 9, 8] }),
  night: s => ({ top: '#0b1231', hor: '#2f3f74', fog: '#28345f', sun: '#a9c0ff', sunI: .7, sky: '#7c94d6', gnd: '#3c4668', hemi: .74, near: 30, far: 200, fall: s.snow ? 'snow' : 'glow' }),
  rain: s => ({ top: '#5f6d7e', hor: '#a9b4bf', fog: '#9aa6b2', sun: '#e2e8ef', sunI: .5, hemi: .72, near: 22, far: 140, fall: 'rain' }), storm: s => ({ top: '#333c49', hor: '#6f7b88', fog: '#64707c', sun: '#cfd9e6', sunI: .42, hemi: .66, near: 18, far: 110, fall: 'rain' }),
  mist: s => ({ top: '#b7bcb8', hor: '#dcd8cc', fog: '#d3cec2', sunI: .6, hemi: .74, near: 12, far: 62 }), blizzard: s => ({ top: '#9dafc1', hor: '#dfe7ee', fog: '#d4dee7', sunI: .5, hemi: .7, near: 13, far: 72, fall: 'blizzard' }),
  ash: s => ({ top: '#26211f', hor: '#7a5f57', fog: '#54443f', sun: '#ffd0a8', sunI: .95, sky: '#a58a80', fall: 'ash' }), blood: s => ({ top: '#3d0008', hor: '#ff4420', fog: '#8f2114', sun: '#ffb795', sunI: 1.05, sky: '#c4857a' })
};
for (const k of [...SEASON_KEYS, 'hell']) for (const v in SKIES) SEASONS[k + '-' + v] = { ...SEASONS[k], ...SKIES[v](SEASONS[k]) };
const COLS = ['top', 'hor', 'fog', 'sun', 'sky', 'gnd', 'grassA', 'grassB', 'rock', 'leaf', 'leaf2', 'pine', 'water', 'flower'], NUMS = ['near', 'far', 'sunI', 'hemi', 'snow', 'grow', 'lava'];

/* Merge everything under a group into one mesh per material. */
/* Things marked with userData.part can be hidden again one at a time: root.userData.parts lists where each lies in the merged meshes. */
function bake(root, cast = true) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(), by = new Map(), parts = {}, M = new THREE.Matrix4(), N = new THREE.Matrix3(), walk = (o, n) => { n = o.userData.part ?? n; if (o.isMesh) { by.has(o.material) || by.set(o.material, []); by.get(o.material).push([o, n]); } o.children.forEach(c => walk(c, n)); }; walk(root); root.clear();
  for (const [mat, l] of by) { // every corner goes straight into its place in the big mesh, without a copy of each part on the way
    let size = 0; for (const [m] of l) size += (m.geometry.index || m.geometry.attributes.position).count * 3; const P = new Float32Array(size), Q = new Float32Array(size), spans = []; let i = 0;
    for (const [m, n] of l) { const g = m.geometry, a = g.attributes.position.array, b = g.attributes.normal.array, ix = g.index && g.index.array, len = (g.index || g.attributes.position).count, e = M.multiplyMatrices(inv, m.matrixWorld).elements, f = N.getNormalMatrix(M).elements; if (n !== undefined) spans.push([n, i, len * 3]);
      for (let k = 0; k < len; k++, i += 3) { const v = (ix ? ix[k] : k) * 3, x = a[v], y = a[v + 1], z = a[v + 2], p = b[v], q = b[v + 1], r = b[v + 2], X = f[0] * p + f[3] * q + f[6] * r, Y = f[1] * p + f[4] * q + f[7] * r, Z = f[2] * p + f[5] * q + f[8] * r, d = Math.sqrt(X * X + Y * Y + Z * Z) || 1; P[i] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[i + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[i + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; Q[i] = X / d; Q[i + 1] = Y / d; Q[i + 2] = Z / d; } }
    const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.BufferAttribute(P, 3)); b.setAttribute('normal', new THREE.BufferAttribute(Q, 3)); const o = mesh(b, mat); for (const [n, a, len] of spans) (parts[n] || (parts[n] = [])).push([o, a, len]); o.castShadow = cast && !mat.isMeshBasicMaterial; root.add(o); }
  root.userData.parts = parts;
}
/* Where the village and its neighbours stand; trees keep clear of them. */
const HOMES = [[20, -13, -.7, 1], [25, -5, -1.3, 1.1], [18, -21, -.3, .95], [28, -17, -.9, 1.15], [-21, 12, 1.9, 1], [-17, 20, 2.5, 1.05], [-27, 19, 2.1, 1.1], [23, 17, -2.3, 1]], CASTLE = [-58, -8], MILL = [31, 7, -1.5];

function makeWorld(scene, renderer) {
  const world = { inside: false };
  let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + seed / 2147483647 * (b - a); };
  const U = { uT: { value: 0 }, uSnow: { value: 0 }, uGrow: { value: 1 } };
  const S = {}; for (const k of COLS) S[k] = new THREE.Color(SEASONS.spring[k]); for (const k of NUMS) S[k] = SEASONS.spring[k] ?? 0; S.dir = new THREE.Vector3();

  function patch(m, o = {}) {
    m.onBeforeCompile = s => {
      Object.assign(s.uniforms, U);
      s.vertexShader = 'uniform float uT,uGrow;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        ${o.grow ? 'transformed *= uGrow;' : ''}
        ${o.wind ? `#ifdef USE_INSTANCING
        vec3 ip = instanceMatrix[3].xyz; transformed.x += sin(uT*1.3 + ip.x*.6 + ip.z*.4) * ${o.wind.toFixed(3)} * max(position.y+.5,0.);
        #endif` : ''}`);
      s.fragmentShader = 'uniform float uSnow;\n' + s.fragmentShader.replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.86,.92,.98), smoothstep(.45,.75, dot(normal, normalize((viewMatrix*vec4(0.,1.,0.,0.)).xyz))) * uSnow * ${(o.snow ?? 1).toFixed(2)});`);
    };
    m.customProgramCacheKey = () => JSON.stringify(o); return m;
  }
  const lam = (color, o, more) => patch(new THREE.MeshLambertMaterial({ color, flatShading: true, ...more }), o);

  /* sky */
  const skyU = { top: { value: S.top }, hor: { value: S.hor }, sun: { value: S.sun }, dir: { value: S.dir } };
  const skyMat = new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: skyU,
    vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform vec3 top,hor,sun,dir; varying vec3 v; void main(){ vec3 d=normalize(v); float h=clamp(d.y,0.,1.); vec3 c=mix(hor,top,pow(h,.55)); float s=max(dot(d,normalize(dir)),0.); c+=sun*(pow(s,900.)*2.+pow(s,12.)*.16); gl_FragColor=vec4(c,1.);
      #include <encodings_fragment>
    }` });
  const sky = new THREE.Mesh(new THREE.SphereGeometry(420, 32, 20), skyMat); sky.frustumCulled = false; scene.add(sky);
  scene.fog = new THREE.Fog(S.fog, S.near, S.far);
  const envScene = new THREE.Scene(); envScene.add(new THREE.Mesh(new THREE.SphereGeometry(50, 24, 16), skyMat));
  const pm = new THREE.PMREMGenerator(renderer); let env = null;
  function bakeEnv() { const e = pm.fromScene(envScene, .02); scene.environment = e.texture; if (env) env.dispose(); env = e; GLOW.uLo.value.copy(S.hor); GLOW.uHi.value.copy(S.hor).lerp(S.top, .78); }

  /* light */
  const hemi = new THREE.HemisphereLight(S.sky, S.gnd, .5), sun = new THREE.DirectionalLight(S.sun, 1);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .02; sun.shadow.camera.near = 1; sun.shadow.camera.far = 200;
  scene.add(hemi, sun, sun.target);
  function focus(v, r) { sun.target.position.copy(v); const c = sun.shadow.camera; c.left = c.bottom = -r; c.right = c.top = r; c.updateProjectionMatrix(); reach = r > 15 ? 2.6 : 1; aim(); }
  let reach = 1; const aim = () => sun.position.copy(sun.target.position).addScaledVector(S.dir, reach);

  /* terrain */
  const n2 = (x, z) => Math.sin(x * .061 + 1.3) * Math.cos(z * .053) + Math.sin(x * .021 - z * .034) * 1.6 + Math.sin((x + z) * .13) * .35;
  const sm = (a, b, x) => { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
  const LAKE = [-27, -30, 17], LAKE2 = [104, -84, 18];
  function height(x, z) {
    const r = Math.min(Math.hypot(x, z), Math.max(0, Math.hypot(x - ARENA.x, z - ARENA.z) - 54)), c = Math.hypot(x - 45, z);
    let h = -1.05 + (n2(x, z) + 1.2) * sm(9, 40, r) * 1.25;
    for (const l of [LAKE, LAKE2]) { const d = Math.hypot(x - l[0], (z - l[1]) * 1.25); h = h * sm(l[2] * .7, l[2] * 1.5, d) + -3.2 * (1 - sm(l[2] * .7, l[2] * 1.5, d)); }
    const m = sm(118, 200, c), ridge = Math.abs(Math.sin(x * .035 + 2) * Math.cos(z * .041 + .7)) * 46 + Math.abs(Math.sin(x * .09 + z * .07)) * 14;
    return h + m * (10 + ridge);
  }
  const tg = new THREE.PlaneGeometry(560, 560, 170, 170); tg.rotateX(-Math.PI / 2); tg.translate(45, 0, 0);
  const tp = tg.attributes.position, tc = new Float32Array(tp.count * 3), tw = new Float32Array(tp.count * 2);
  for (let i = 0; i < tp.count; i++) { const x = tp.getX(i) + rnd(-1, 1), z = tp.getZ(i) + rnd(-1, 1), y = height(x, z); tp.setXYZ(i, x, y, z); tw[i * 2] = rnd(0, .6) + .2 + n2(x * 2, z * 2) * .12; tw[i * 2 + 1] = sm(9, 24, y + rnd(-3, 3)) + (y < -1.9 ? .5 : 0); }
  tg.setAttribute('color', new THREE.BufferAttribute(tc, 3)); tg.computeVertexNormals();
  const terrain = new THREE.Group(); scene.add(terrain);
  { // in five by five tiles that share their corners, so the ground behind the camera costs nothing
    const m = lam('#ffffff', { snow: .8 }, { vertexColors: true }), all = tg.index.array, N = 170, K = 5, v = new THREE.Vector3(); for (let r = 0; r < K; r++) for (let c = 0; c < K; c++) { const l = [], b = new THREE.Box3(), g = new THREE.BufferGeometry(); for (let y = Math.round(r * N / K); y < Math.round((r + 1) * N / K); y++) for (let x = Math.round(c * N / K); x < Math.round((c + 1) * N / K); x++) for (let i = 0, at = (y * N + x) * 6; i < 6; i++) { const k = all[at + i]; l.push(k); b.expandByPoint(v.fromBufferAttribute(tp, k)); }
      for (const k of ['position', 'normal', 'color']) g.setAttribute(k, tg.attributes[k]); g.setIndex(new THREE.BufferAttribute(new Uint16Array(l), 1)); g.boundingBox = b; g.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); const o = new THREE.Mesh(g, m); o.receiveShadow = true; terrain.add(o); }
  }
  function paint() {
    const A = S.grassA, B = S.grassB, R = S.rock;
    for (let i = 0; i < tp.count; i++) { const g = Math.max(0, Math.min(1, tw[i * 2])), r = Math.min(1, tw[i * 2 + 1]), j = i * 3; tc[j] = (A.r + (B.r - A.r) * g) * (1 - r) + R.r * r; tc[j + 1] = (A.g + (B.g - A.g) * g) * (1 - r) + R.g * r; tc[j + 2] = (A.b + (B.b - A.b) * g) * (1 - r) + R.b * r; }
    tg.attributes.color.needsUpdate = true;
  }
  /* water */
  const wm = new THREE.MeshStandardMaterial({ color: S.water, roughness: .12, metalness: .15, envMapIntensity: 1.1, transparent: true, opacity: .9 });
  for (const l of [LAKE, LAKE2]) { const w = new THREE.Mesh(new THREE.CircleGeometry(l[2] * 1.5, 48), wm); w.rotation.x = -Math.PI / 2; w.position.set(l[0], -1.75, l[1]); w.receiveShadow = true; scene.add(w); }

  /* scattered things */
  const big2 = (m, s) => { m.scale.setScalar(s); return m; }, O = new THREE.Object3D(), C = new THREE.Color(), NOOKS = [[-13, 5, 3.4], [-11, -9, 3.6], [12.5, 8.5, 3.8], [2, -14.5, 4.4], [-4, 14.5, 4], [13, -2.5, 2.4], [-18, -2, 4], [10, 17, 4], [-24, 5, 4], [6, -24, 5]]; // places kept free of trees for the things below
  const clear = (x, z, r) => Math.hypot(x, z) > r && (Math.abs(x - ARENA.x) > 47 || Math.abs(z) > 47) && !NOOKS.some(n => Math.hypot(x - n[0], z - n[1]) < n[2]) && Math.hypot(x - CASTLE[0], z - CASTLE[1]) > 19 && Math.hypot(x - MILL[0], z - MILL[1]) > r * .28 + 1 && HOMES.every(h => Math.hypot(x - h[0], z - h[1]) > 4) && [LAKE, LAKE2].every(l => Math.hypot(x - l[0], (z - l[1]) * 1.25) > l[2] * 1.35);
  function spots(n, r0, r1) { const o = []; let g = 0; while (o.length < n && g++ < n * 30) { const c = rnd() < .55 ? 0 : ARENA.x, a = rnd(0, 6.283), r = r0 + (c ? 47 : 0) + (r1 - r0) * rnd() ** 1.4, x = c + Math.cos(a) * r, z = Math.sin(a) * r; if (clear(x, z, r0)) o.push([x, height(x, z), z]); } return o; }
  function inst(g, m, list, shadow = true) {
    const im = new THREE.InstancedMesh(g, m, list.length);
    list.forEach((p, i) => { O.position.set(p.x, p.y, p.z); O.rotation.set(p.rx || 0, p.ry || 0, p.rz || 0); O.scale.set(p.s, p.sy || p.s, p.sz || p.s); O.updateMatrix(); im.setMatrixAt(i, O.matrix); if (p.c) im.setColorAt(i, C.setScalar(p.c)); });
    /* A shape of its own with the same corners, only to say how far the whole lot reaches: what lies outside the picture is skipped. */
    const own = new THREE.BufferGeometry(), b = new THREE.Box3(), V = new THREE.Vector3(); if (!g.boundingSphere) g.computeBoundingSphere(); own.index = g.index; own.attributes = g.attributes; own.groups = g.groups; let reach = 0; for (const p of list) { b.expandByPoint(V.set(p.x, p.y, p.z)); reach = Math.max(reach, p.s, p.sy || 0, p.sz || 0); } own.boundingSphere = b.getBoundingSphere(new THREE.Sphere()); own.boundingSphere.radius += reach * (g.boundingSphere.radius + g.boundingSphere.center.length()) + .5; im.geometry = own;
    im.castShadow = shadow; im.receiveShadow = true; scene.add(im); return im;
  }
  /* The same things in slices, like a cake: n round the board and half as many, rounded down, round the hall. */
  const slices = (l, n) => { const o = new Map(); for (const p of l) { const far = p.x > ARENA.x / 2, k = Math.floor((Math.atan2(p.z, p.x - (far ? ARENA.x : 0)) / 6.2832 + .5) * (far ? n >> 1 : n)) + (far ? 100 : 0); o.has(k) || o.set(k, []); o.get(k).push(p); } return [...o.values()]; };
  const lump = (d, j) => { const g = new THREE.IcosahedronGeometry(1, d), p = g.attributes.position, m = {}; for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(); const s = m[k] || (m[k] = 1 + rnd(-j, j)); p.setXYZ(i, p.getX(i) * s, p.getY(i) * s, p.getZ(i) * s); } g.computeVertexNormals(); return g; };
  const leafM = lam(S.leaf, { wind: .05, snow: .9 }), leaf2M = lam(S.leaf2, { wind: .05, snow: .9 }), pineM = lam(S.pine, { wind: .03, snow: .95 }), barkM = lam('#6f4d38', { snow: .3 }), rockM = lam(S.rock, { snow: 1 }), stoneM = patch(dull('#c4b9a5'), { snow: .55 }), darkStone = patch(dull('#8f8579'), { snow: .55 });
  const trunks = [], bl = [], bl2 = [], pt = [], pc = [];
  spots(240, 15, 96).forEach(([x, y, z], i) => {
    if (i % 5 < 3) {
      const h = rnd(2.2, 3.6), s = rnd(1.1, 1.8), to = i % 2 ? bl : bl2; trunks.push({ x, y: y + h / 2 - .2, z, s: 1, sy: h, rz: rnd(-.08, .08), ry: rnd(0, 6) });
      for (let k = 0; k < 5; k++) { const a = k * 1.4 + rnd(0, 1), q = k ? s * .75 : 0; to.push({ x: x + Math.cos(a) * q, y: y + h + (k ? rnd(-.3, .6) : .8) * s * .6, z: z + Math.sin(a) * q, s: s * (k ? rnd(.6, .85) : 1), ry: rnd(0, 6), c: rnd(.85, 1.12) }); }
    } else { const s = rnd(1.1, 2); pt.push({ x, y: y + .4 * s, z, s: 1, sy: s }); for (let k = 0; k < 4; k++) pc.push({ x, y: y + (1.3 + k * .95) * s, z, s: s * (1.25 - k * .27), sy: s * 1.5, ry: rnd(0, 6), c: rnd(.85, 1.1) }); }
  });
  /* Only what stands near the board can throw a shadow on it; the rest of the forest skips that work. */
  const forest = [], grove = (g, m, l) => { const near = l.filter(p => Math.hypot(p.x, p.z) < 30), way = p => Math.hypot(p.x - ARENA.x, p.z - ARENA.z), off = l.filter(p => Math.hypot(p.x, p.z) >= 30).sort((a, b) => way(a) - way(b)); for (const l of slices(near, 3)) forest.push(inst(g, m, l)); for (const l of slices(off, 3)) { const o = inst(g, m, l, false); o.userData = { all: l.length, some: l.filter(p => way(p) < 82).length }; forest.push(o); } }; // some: how many can be seen from the hall's windows
  grove(new THREE.CylinderGeometry(.13, .24, 1, 7), barkM, trunks.concat(pt)); const blob = lump(1, .1);
  grove(blob, leafM, bl); grove(blob, leaf2M, bl2); grove(new THREE.ConeGeometry(1, 1, 9), pineM, pc);
  grove(lump(1, .22), rockM, spots(110, 11, 85).map(([x, y, z]) => { const s = rnd(.25, 1.2); return { x, y: y + s * .2, z, s, sy: s * rnd(.5, .9), ry: rnd(0, 6), c: rnd(.85, 1.1) }; }));
  const grassM = lam(S.grassB, { wind: .25, grow: 1, snow: 0 }), flowerM = lam(S.flower, { wind: .1, grow: 1, snow: 0 }), bladeG = new THREE.ConeGeometry(.05, .42, 3, 1, true); bladeG.translate(0, .2, 0);
  for (const l of slices(spots(4200, 9, 42).map(([x, y, z]) => ({ x, y, z, s: rnd(.7, 1.5), ry: rnd(0, 6), rz: rnd(-.3, .3), c: rnd(.75, 1.05) })), 4)) inst(bladeG, grassM, l, false);
  const budG = new THREE.IcosahedronGeometry(.085, 0); for (const l of slices(spots(900, 9.2, 36).map(([x, y, z]) => ({ x, y: y + .24, z, s: rnd(.8, 1.5) })), 4)) inst(budG, flowerM, l, false);

  /* clouds */
  const cloudM = new THREE.MeshLambertMaterial({ color: '#ffffff', flatShading: true, fog: false, transparent: true, opacity: .92 }), clouds = [];
  for (let i = 0; i < 9; i++) { const g = new THREE.Group(); for (let k = 0; k < 5; k++) { const m = new THREE.Mesh(blob, cloudM), s = rnd(4, 9); m.scale.set(s * 1.5, s * .55, s); m.position.set(k * 7 - 14, rnd(-1, 1.5), rnd(-4, 4)); g.add(m); } bake(g, false); g.children[0].receiveShadow = false; g.position.set(rnd(-200, 260), rnd(62, 95), rnd(-240, 200)); scene.add(g); clouds.push(g); }

  /* plaza and plinth */
  const add = (g, m, x, y, z, ry = 0) => { const o = mesh(g, m, x, y, z, 0, ry); scene.add(o); return o; };
  /* These lie on top of each other. Drawn from the top down, what is covered is never coloured in: the board first, then the wood, the steps, the trees, the ground and the sky (see the end of makeWorld). */
  add(new THREE.CylinderGeometry(8.6, 9, .5, 8), stoneM, 0, -.92, 0, Math.PI / 8).renderOrder = 1.5; add(new THREE.CylinderGeometry(7.5, 7.7, .3, 8), darkStone, 0, -.6, 0, Math.PI / 8).renderOrder = 1.4;
  const wood = std('#4a2c22', .5); add(new THREE.BoxGeometry(9.5, .42, 9.5), wood, 0, -.235, 0).renderOrder = 1.2; add(new THREE.BoxGeometry(9.9, .16, 9.9), std('#b98a3a', .35, .8), 0, -.42, 0).renderOrder = 1.3;
  const cv = document.createElement('canvas'); cv.width = cv.height = 2048; const g = cv.getContext('2d'), Q = 2048 / 9.3;
  g.fillStyle = '#53301f'; g.fillRect(0, 0, 2048, 2048);
  for (let i = 0; i < 90; i++) { g.strokeStyle = `rgba(${i % 2 ? '20,8,4' : '150,95,60'},.09)`; g.lineWidth = rnd(2, 9); g.beginPath(); const y = rnd(0, 2048); g.moveTo(0, y); g.bezierCurveTo(700, y + rnd(-30, 30), 1400, y + rnd(-30, 30), 2048, y); g.stroke(); }
  g.strokeStyle = '#c9983f'; g.lineWidth = 9; g.strokeRect(.58 * Q, .58 * Q, 8.14 * Q, 8.14 * Q);
  for (let r = 0; r < 8; r++) for (let f = 0; f < 8; f++) {
    const x = (.65 + f) * Q, y = (.65 + r) * Q, li = (r + f) % 2 === 0; g.save(); g.beginPath(); g.rect(x, y, Q + 1, Q + 1); g.clip(); const v = rnd(-5, 5);
    g.fillStyle = li ? `rgb(${228 + v},${210 + v},${176 + v})` : `rgb(${138 + v},${91 + v},${68 + v})`; g.fillRect(x, y, Q + 1, Q + 1);
    for (let k = 0; k < 4; k++) { g.strokeStyle = li ? 'rgba(150,120,80,.13)' : 'rgba(50,20,10,.15)'; g.lineWidth = rnd(1, 5); g.beginPath(); g.moveTo(x + rnd(-40, 80), y - 9); g.bezierCurveTo(x + rnd(0, Q), y + 70, x + rnd(0, Q), y + 140, x + rnd(0, Q + 40), y + Q + 9); g.stroke(); } g.restore();
  }
  g.fillStyle = '#e9c878'; g.font = '600 62px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) { const p = (1.15 + i) * Q, a = 'abcdefgh'[i], n = 8 - i; for (const [t, x, y, r] of [[a, p, 9.01 * Q, 0], [a, p, .29 * Q, Math.PI], [n, .29 * Q, p, 0], [n, 9.01 * Q, p, Math.PI]]) { g.save(); g.translate(x, y); g.rotate(r); g.fillText(t, 0, 0); g.restore(); } }
  const tx = new THREE.CanvasTexture(cv); tx.encoding = THREE.sRGBEncoding; tx.anisotropy = 8;
  const top = new THREE.Mesh(new THREE.PlaneGeometry(9.3, 9.3), new THREE.MeshStandardMaterial({ map: tx, roughness: .42, envMapIntensity: .22 })); top.rotation.x = -Math.PI / 2; top.position.y = 0; top.receiveShadow = true; top.renderOrder = 1.1; scene.add(top);

  /* pillars, lanterns and team banners: around the board and around the arena */
  const lampM = new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), flags = [];
  function pillar(cx, cz, a, r, team, h = 3.2) {
    const x = cx + Math.sin(a) * r, z = cz + Math.cos(a) * r, y = -.7;
    add(box(.95, .4, .95), stoneM, x, y + .1, z, a); add(cyl(.32, .38, h, 10), stoneM, x, y + h / 2, z); add(box(.9, .26, .9), stoneM, x, y + h, z, a);
    const lamp = add(sph(.2), lampM, x, y + h + .38, z); lamp.castShadow = false; add(geo('cap', () => new THREE.ConeGeometry(.36, .3, 4)), darkStone, x, y + h + .68, z, a);
    if (team >= 0) { const fg = new THREE.PlaneGeometry(.8, 1.8, 4, 8); fg.translate(0, -.9, 0); const f = mesh(fg, MAT[team].cloth, x - Math.sin(a) * .5, y + h - .2, z - Math.cos(a) * .5, 0, a); f.userData = { rest: Float32Array.from(fg.attributes.position.array), s: rnd(0, 6) }; scene.add(f); flags.push(f); }
  }
  for (let i = 0; i < 4; i++) pillar(0, 0, Math.PI / 4 + i * Math.PI / 2, 8.1, i === 0 || i === 3 ? 0 : 1, 1.7);
  /* ---------- the valley: a village, a castle, a windmill, boats, balloons and birds ---------- */
  const val = new THREE.Group(), wallM = lam('#efe3cc', { snow: .1 }), roofM = lam('#b2523a', { snow: 1 }), roof2 = lam('#4f6d86', { snow: 1 }), plank = lam('#7a5237', { snow: .5 }), keep = lam('#b9ae9d', { snow: .7 }), paneM = new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), hedge = lam('#3f7a3c', { snow: .9 }), clothA = lam(TEAM[0].cloth, { snow: 0 }, { side: THREE.DoubleSide }), clothB = lam(TEAM[1].cloth, { snow: 0 }, { side: THREE.DoubleSide });
  const at = (x, z, ry = 0, s = 1, y = height(x, z)) => { const g = new THREE.Group(); g.position.set(x, y, z); g.rotation.y = ry; g.scale.setScalar(s); val.add(g); return g; }, roofG = geo('roof', () => { const s = new THREE.Shape(); s.moveTo(-1.75, 0); s.lineTo(0, 1.55); s.lineTo(1.75, 0); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 4.4, bevelEnabled: false }); g.translate(0, 0, -2.2); return g; });
  HOMES.forEach(([x, z, ry, s], i) => { // half-timbered cottages
    const g = at(x, z, ry, s), r = i % 3 === 1 ? roof2 : roofM; g.add(mesh(box(3, 2.6, 4), wallM, 0, 1.1, 0), mesh(roofG, r, 0, 2.4, 0), mesh(box(.55, 1.9, .55), keep, .8, 3.3, -1), mesh(box(.8, 1.5, .1), plank, 0, .65, 2.03), mesh(box(1.1, .12, 1), plank, 0, .02, 2.4));
    for (const q of [-1, 1]) { g.add(mesh(box(.14, 2.6, .14), plank, q * 1.5, 1.1, 2), mesh(box(.14, 2.6, .14), plank, q * 1.5, 1.1, -2), mesh(box(.55, .6, .06), paneM, q * 1, 1.45, 2.02), mesh(box(.7, .1, .14), plank, q * 1, 1.1, 2.06)); for (const w of [-1, 1]) g.add(mesh(box(.06, .7, .7), paneM, q * 1.52, 1.4, w), mesh(box(.12, .1, .9), plank, q * 1.55, 1, w), mesh(box(.12, .1, 4), plank, q * 1.53, 2.3, 0)); }
    for (let k = 0; k < 4; k++) g.add(mesh(sph(.3, 8), hedge, -1.9 + k * .35 + (k > 1 ? 2.6 : 0), 0, 2.4));
  });
  { // a castle on the hillside
    const g = at(CASTLE[0], CASTLE[1], .5, 1.5), tower = (x, z, r, h, c) => { g.add(mesh(cyl(r, r * 1.1, h, 12), keep, x, h / 2 - 2, z), mesh(cyl(r * 1.18, r * 1.05, .9, 12), keep, x, h - 1.8, z), mesh(geo('spire' + r, () => new THREE.ConeGeometry(r * 1.3, r * 2.6, 12)), c, x, h - 1.4 + r * 1.3, z)); for (let k = 0; k < 4; k++) g.add(mesh(box(.3, .8, .3), paneM, x + Math.sin(k * 1.57) * r * .92, h * .6 - 1, z + Math.cos(k * 1.57) * r * .92)); g.add(mesh(cyl(.05, .05, 2), plank, x, h + r * 2.6 - .8, z), mesh(box(1.3, .7, .04), clothB, x + .7, h + r * 2.6 - .1, z)); };
    tower(-7, 7, 2, 11, roof2); tower(7, 7, 2, 11, roof2); tower(-7, -7, 2, 13, roof2); tower(7, -7, 2, 13, roof2); tower(0, -2, 3.2, 19, roofM);
    for (const q of [-1, 1]) g.add(mesh(box(1.4, 8, 14), keep, q * 7, 2, 0), mesh(box(14, 8, 1.4), keep, 0, 2, q * 7)); for (let k = -5; k < 6; k += 2) g.add(mesh(box(1, 1, 1.5), keep, k, 6.4, 7), mesh(box(1.5, 1, 1), keep, 7, 6.4, k), mesh(box(1.5, 1, 1), keep, -7, 6.4, k)); g.add(mesh(box(3, 4.6, .3), plank, 0, .3, 7.7));
  }
  const mill = at(MILL[0], MILL[1], MILL[2], 1.15); mill.add(mesh(cyl(1.25, 1.9, 6.4, 10), wallM, 0, 2.7, 0), mesh(geo('cap2', () => new THREE.ConeGeometry(1.7, 1.7, 10)), roofM, 0, 6.7, 0), mesh(box(.9, 1.7, .2), plank, 0, .6, 1.75), mesh(box(.6, .7, .2), paneM, 0, 3.6, 1.5));
  const sails = new THREE.Group(); { const g = new THREE.Group(); for (let i = 0; i < 4; i++) { const q = new THREE.Group(); q.rotation.z = i * Math.PI / 2; q.add(mesh(box(.12, 3.9, .1), plank, 0, 1.95, 0), mesh(box(.85, 2.9, .04), wallM, .45, 2.3, 0)); g.add(q); } sails.add(g); const m = new THREE.Vector3(0, 5.6, 1.75).applyAxisAngle(new THREE.Vector3(0, 1, 0), MILL[2]).multiplyScalar(1.15); sails.position.copy(mill.position).add(m); sails.rotation.y = MILL[2]; bake(sails); scene.add(sails); }
  { const g = at(-13.5, -17, .9, 1, -1.62); for (let i = 0; i < 9; i++) g.add(mesh(box(1.7, .1, .5), plank, 0, .1, -i * .58)); for (const i of [0, 4, 8]) for (const q of [-1, 1]) g.add(mesh(cyl(.09, .09, 1.9, 7), plank, q * .8, -.2, -i * .58)); } // a jetty on the lake
  const boats = [[-20, -23, .6], [-30, -34, 2.2], [92, -62, 1]].map(([x, z, r], i) => { const g = new THREE.Group(), hull = geo('hull', () => { const q = new THREE.SphereGeometry(1, 14, 8, 0, 6.2832, Math.PI / 2, Math.PI / 2); q.scale(.62, .55, 1.5); return q; }); g.add(mesh(hull, lam(i % 2 ? '#a8452f' : '#3f6f86', { snow: 0 }, { side: THREE.DoubleSide }), 0, .1, 0), mesh(box(1, .06, .3), plank, 0, 0, .2), mesh(cyl(.05, .05, 2.6), plank, 0, 1.2, -.2)); const sail = new THREE.PlaneGeometry(1.2, 1.7); g.add(mesh(sail, wallM, .02, 1.6, .45, 0, Math.PI / 2)); bake(g); g.position.set(x, -1.7, z); g.rotation.y = r; scene.add(g); return g; });
  { // the way from the plaza to the village: stepping stones, fence and lamp posts
    for (let i = 0; i < 26; i++) { const t = i / 25, x = 8 + t * 14, z = -3 - Math.sin(t * 2.6) * 7; val.add(mesh(cyl(.42, .46, .16, 7), keep, x + rnd(-.25, .25), height(x, z) + .03, z + rnd(-.25, .25), 0, rnd(0, 6))); if (i % 5 === 2) { const g = at(x + .9, z + 1, 0); g.add(mesh(cyl(.05, .07, 1.9, 7), plank, 0, .9, 0), mesh(box(.3, .34, .3), paneM, 0, 1.95, 0), mesh(geo('cap3', () => new THREE.ConeGeometry(.28, .22, 4)), plank, 0, 2.22, 0)); } }
    for (let i = 0; i < 22; i++) { const a = 1.9 + i * .075, x = Math.sin(a) * 13.2, z = Math.cos(a) * 13.2, g = at(x, z, a + Math.PI / 2); g.add(mesh(box(.1, .95, .1), plank, 0, .4, 0)); if (i < 21) for (const y of [.35, .7]) g.add(mesh(box(.05, .09, 1.02), plank, 0, y, .5, 0, .03)); }
    for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2, x = Math.sin(a) * 7.9, z = Math.cos(a) * 7.9; for (const q of [-1.6, 1.6]) { const g = new THREE.Group(); g.position.set(x + Math.cos(a) * q, -.7, z - Math.sin(a) * q); g.add(mesh(cyl(.36, .24, .55, 12), stoneM, 0, .28, 0), mesh(sph(.38, 9), hedge, 0, .72, 0)); for (let k = 0; k < 7; k++) g.add(mesh(sph(.07, 6), flowerM, Math.sin(k * 2.4) * .3, .82 + (k % 3) * .1, Math.cos(k * 2.4) * .3)); val.add(g); } }
  }
  /* ---------- close to the board: a camp, a market, a garden, sheep, and the ruins of an older and larger game ---------- */
  const hay = lam('#d9b24e', { snow: .8 }), wool = lam('#f4efe4', { snow: 0 }), snout = lam('#3b3036', { snow: 0 }), mossy = lam('#a49d8d', { snow: .8 }), red = lam('#c4453a', { snow: .4 }), soil = lam('#6a4730', { snow: .8 }), capM = lam('#d24a3a', { snow: .4 }), flowers = ['#ff7f9f', '#ffd23f', '#8f7bff', '#ff9a4a'].map(c => lam(c, { snow: .3 })), green = lam('#5f9c45', { snow: .9 }), ember = new THREE.MeshBasicMaterial({ color: '#ff8a35' });
  const relic = (type, x, z, s, ry, rx = 0, rz = 0, sink = 0) => { const g = new THREE.Group(), y = height(x, z); g.position.set(x, y - sink, z); g.rotation.set(rx, ry, rz, 'YXZ'); g.scale.setScalar(s); g.add(mesh(lathe('p' + type, PROFILE[type]), mossy)); if (type === 6) g.add(mesh(box(.055, .24, .05), mossy, 0, 1.68), mesh(box(.18, .055, .05), mossy, 0, 1.705)); if (type === 4) for (let i = 0; i < 6; i++) if (i !== 2) { const a = (i + .5) / 6 * 6.283; g.add(mesh(box(.15, .12, .075), mossy, Math.sin(a) * .272, 1, Math.cos(a) * .272, 0, a)); } if (type === 5) g.add(mesh(sph(.055), mossy, 0, 1.46)); val.add(g); return g; };
  relic(6, -13, 5, 3.6, .6, 0, 1.36, -.9); relic(4, -18, -2, 3.8, .3, .12, .1, .5); relic(3, 13.4, 9.4, 2.8, -.5, 0, -.18, .5); relic(5, 6, -24, 4.6, .2, .08, -.12, .8); relic(1, -24, 5, 4, 0, .3, .2, .7); relic(1, 10.5, 17.5, 3, 1, -1.2, 0, -.7);
  { const g = at(-11, -9, .8); // a campfire with logs to sit on, a tent and a kettle
    for (let i = 0; i < 9; i++) { const a = i * .698; g.add(mesh(geo('peb', () => new THREE.DodecahedronGeometry(.17)), mossy, Math.sin(a) * .62, .05, Math.cos(a) * .62)); } for (let i = 0; i < 4; i++) g.add(mesh(cyl(.06, .07, .9, 6), plank, 0, .16, 0, 1.1, i * .785)); for (let i = 0; i < 3; i++) g.add(mesh(geo('flame' + i, () => new THREE.ConeGeometry(.2 - i * .04, .7 - i * .12, 6)), ember, i * .14 - .14, .5, i % 2 * .12)); for (const [x, z, r] of [[1.6, .2, 0], [-1.3, .9, .9], [.1, -1.6, 1.6]]) g.add(mesh(cyl(.2, .2, 1.5, 9), plank, x, .16, z, Math.PI / 2, 0, r)); for (const s of [-1, 1]) g.add(mesh(cyl(.035, .035, 1.5, 6), plank, s * .7, .7, 0, 0, 0, s * .12)); g.add(mesh(cyl(.03, .03, 1.5, 6), plank, 0, 1.38, 0, 0, 0, Math.PI / 2), mesh(sph(.2, 10), snout, 0, 1.02, 0)); const t = new THREE.ConeGeometry(1.35, 1.9, 4); g.add(mesh(t, clothA, -2.6, .9, -1.6, 0, .6), mesh(geo('door', () => new THREE.CircleGeometry(.5, 3)), snout, -1.98, .52, -.98, -.42, .8, Math.PI / 2)); }
  { const g = at(12.5, 6.4, -1.9); // a fruit stall
    g.add(mesh(box(2.6, .9, 1), plank, 0, .4, 0), mesh(box(2.8, .1, 1.2), wallM, 0, .9, 0)); for (const q of [-1, 1]) g.add(mesh(cyl(.05, .05, 2.3, 6), plank, q * 1.25, 1.1, .5), mesh(cyl(.05, .05, 2, 6), plank, q * 1.25, 1, -.5)); for (let i = 0; i < 7; i++) g.add(mesh(box(.4, .05, 1.6), i % 2 ? wallM : red, -1.2 + i * .4, 2.2, 0, .18)); for (let b = 0; b < 3; b++) { g.add(mesh(box(.7, .16, .7), plank, -.85 + b * .85, 1.02, 0)); for (let i = 0; i < 7; i++) g.add(mesh(sph(.11, 7), [flowers[1], capM, green][b], -.85 + b * .85 + (i % 3 - 1) * .18, 1.16 + (i > 5 ? .1 : 0), (i % 2 - .5) * .3)); } g.add(mesh(cyl(.32, .26, .8, 10), plank, 1.9, .35, .3)); }
  { const g = at(2, -14.5, 0); // a kitchen garden inside a low fence
    for (let r = 0; r < 4; r++) { g.add(mesh(box(5.2, .16, .6), soil, 0, .02, -1.5 + r)); for (let i = 0; i < 9; i++) { const x = -2.3 + i * .57, z = -1.5 + r; if (r === 0) g.add(mesh(sph(.2, 7), green, x, .22, z)); else if (r === 1) g.add(mesh(cyl(.02, .03, .8, 5), green, x, .45, z), mesh(sph(.13, 7), flowers[1], x, .88, z)); else if (r === 2) g.add(mesh(sph(.17, 7), flowers[3], x, .18, z), mesh(cyl(.02, .02, .14, 5), green, x, .36, z)); else g.add(mesh(cyl(.02, .02, .4, 5), green, x, .25, z), mesh(sph(.09, 6), flowers[i % 3], x, .47, z)); } } for (let i = 0; i < 13; i++) for (const s of [-1, 1]) g.add(mesh(box(.08, .7, .06), wallM, -3 + i * .5, .3, s * 2.3)); for (const s of [-1, 1]) g.add(mesh(box(6.1, .07, .05), wallM, 0, .45, s * 2.3)); g.add(mesh(cyl(.05, .05, 1.9, 6), plank, 3.3, .9, .4), mesh(box(1.3, .1, .1), plank, 3.3, 1.35, .4), mesh(sph(.22, 9), hay, 3.3, 1.95, .4), mesh(geo('strawhat', () => new THREE.ConeGeometry(.36, .35, 10)), hay, 3.3, 2.2, .4), mesh(box(.5, .75, .28), red, 3.3, 1.15, .4)); }
  { const g = at(-4, 14.5, .3); // a wishing well and a cart of hay
    g.add(mesh(cyl(.85, .95, .9, 14), stoneM, 0, .35, 0), mesh(cyl(.7, .7, .02, 14), new THREE.MeshBasicMaterial({ color: '#16303c' }), 0, .81, 0), mesh(geo('wellroof', () => new THREE.ConeGeometry(1.25, .9, 4)), roofM, 0, 2.6, 0, 0, Math.PI / 4), mesh(cyl(.07, .07, 1.7, 8), plank, 0, 1.75, 0, 0, 0, Math.PI / 2), mesh(cyl(.16, .13, .28, 9), plank, 0, 1.2, 0)); for (const s of [-1, 1]) g.add(mesh(box(.12, 1.6, .12), plank, s * .8, 1.5, 0)); g.add(mesh(box(2, .5, 1.2), plank, 3.4, .75, .6), mesh(sph(.75, 9), hay, 3.4, 1.15, .6), mesh(sph(.5, 8), hay, 3.9, 1.1, .4)); for (const s of [-1, 1]) for (const x of [2.8, 4]) g.add(mesh(tor(.36, .06), plank, x, .4, .6 + s * .68), mesh(box(.68, .05, .05), plank, x, .4, .6 + s * .68), mesh(box(.05, .68, .05), plank, x, .4, .6 + s * .68)); g.add(mesh(cyl(.04, .04, 1.6, 6), plank, 1.7, .55, .6, 0, 0, 1.4)); }
  const sheep = [[-15, 12, .4], [-17, 13.6, 2], [-13.6, 14.8, 4], [-18.4, 10.4, 1], [17, 14, 3], [18.6, 12.4, 5], [15.5, -9, 2.4], [-20.5, -7, .8]].map(([x, z, r], i) => { const g = new THREE.Group(); for (let k = 0; k < 7; k++) g.add(mesh(sph(.3, 7), wool, (k % 3 - 1) * .26, .62 + (k > 4 ? .2 : 0), (k % 2 - .5) * .3 + (k > 4 ? .1 : 0))); g.add(mesh(box(.24, .28, .34), snout, .62, .78, 0, 0, Math.PI / 2)); for (const s of [-1, 1]) for (const q of [-1, 1]) g.add(mesh(cyl(.05, .05, .4, 5), snout, s * .28, .2, q * .17)); bake(g); g.position.set(x, height(x, z), z); g.rotation.y = r; g.userData = { r, s: i * 1.7, y: g.position.y }; scene.add(g); return g; });
  { const pts = [], cols = [[], [], [], []]; for (let i = 0; i < 90; i++) { const a = rnd(0, 6.283), r = rnd(9.6, 22), x = Math.cos(a) * r, z = Math.sin(a) * r; if (height(x, z) < -1.4) continue; if (i % 5 === 0) for (let k = 0; k < 4; k++) pts.push([x + rnd(-.5, .5), z + rnd(-.5, .5), rnd(.5, 1.1)]); else for (let k = 0; k < 7; k++) cols[i % 4].push([x + rnd(-.7, .7), z + rnd(-.7, .7)]); }
    for (const [x, z, s] of pts) { const y = height(x, z); val.add(mesh(cyl(.05, .07, .26 * s, 6), wallM, x, y + .1 * s, z), big2(mesh(geo('mush', () => new THREE.SphereGeometry(.17, 9, 5, 0, 7, 0, 1.6)), capM, x, y + .22 * s, z), s)); } cols.forEach((l, i) => l.forEach(([x, z]) => { const y = height(x, z); val.add(mesh(cyl(.012, .012, .3, 4), green, x, y + .14, z), mesh(geo('bloom', () => new THREE.IcosahedronGeometry(.1, 0)), flowers[i], x, y + .32, z)); })); }
  for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + .2, r = 10.3; if (Math.abs(Math.sin(a * 2)) < .3) continue; const x = Math.cos(a) * r, z = Math.sin(a) * r, g = at(x, z, -a); if (i % 3) for (let k = 0; k < 5; k++) g.add(mesh(sph(.34 + (k % 2) * .1, 8), green, (k % 3 - 1) * .3, .2 + (k > 2 ? .2 : 0), (k - 2) * .24)); else g.add(mesh(box(.5, .12, 1.8), plank, 0, .5, 0), mesh(box(.1, .5, 1.8), plank, .24, .85, 0), mesh(box(.4, .5, .12), mossy, 0, .22, .7), mesh(box(.4, .5, .12), mossy, 0, .22, -.7)); }
  { const off = new THREE.Group(); val.children.filter(g => Math.hypot(g.position.x, g.position.z) > 24).forEach(g => off.add(g)); bake(val); bake(off, false); scene.add(val, off); }
  const balloons = [['#e8505b', '#ffe1a8', 34, 24, -46], ['#2f8fd0', '#ffffff', -46, 30, -20], ['#f2b13c', '#c0283f', 60, 34, 40]].map(([a, b, x, y, z], i) => { const g = new THREE.Group(), m1 = new THREE.MeshLambertMaterial({ color: a }), m2 = new THREE.MeshLambertMaterial({ color: b }); for (let k = 0; k < 10; k++) { const s = new THREE.Mesh(geo('gore', () => { const q = new THREE.SphereGeometry(3, 3, 14, 0, Math.PI / 5), p = q.attributes.position; for (let j = 0; j < p.count; j++) if (p.getY(j) < 0) { const u = 1 + p.getY(j) / 3 * .62; p.setX(j, p.getX(j) * u); p.setZ(j, p.getZ(j) * u); p.setY(j, p.getY(j) * 1.35); } q.computeVertexNormals(); return q; }), k % 2 ? m1 : m2); s.rotation.y = k * Math.PI / 5; g.add(s); } g.add(mesh(box(.9, .7, .9), plank, 0, -6, 0)); for (const q of [-1, 1]) for (const w of [-1, 1]) g.add(mesh(cyl(.02, .02, 2), plank, q * .5, -4.8, w * .5, w * .1, 0, -q * .1)); bake(g, false); g.position.set(x, y, z); g.userData = { x, y, z, s: i * 2.1 }; scene.add(g); return g; });
  const birdG = new THREE.BufferGeometry(); birdG.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, 0, .25, -.75, .12, -.1, 0, 0, -.12, 0, 0, .25, 0, 0, -.12, .75, .12, -.1]), 3)); const birds = new THREE.InstancedMesh(birdG, new THREE.MeshBasicMaterial({ color: '#3c3a48', side: THREE.DoubleSide }), 26); birds.frustumCulled = false; scene.add(birds);

  /* ---------- the great hall where duels are fought ----------
     Walls and ceiling only show from inside, so an outside camera sees straight in. */
  const ax = ARENA.x, HW = 42, HH = 17, hall = new THREE.Group(); hall.position.set(ax, 0, 0); scene.add(hall);
  const put = (g, m, x, y, z, ry = 0, cast = false) => { const o = mesh(g, m, x, y, z, 0, ry); o.castShadow = cast; hall.add(o); return o; };
  const plaster = pattern(dull('#8f3f3a'), 0, '#fff', '#fff', .25), oak = c => pattern(dull(c), 1, '#000', '#000', .35), panel = oak('#6b4029'), beam = oak('#46291c'), gold = std('#c99a3f', .35, .8), glassGlow = new THREE.MeshBasicMaterial({ color: '#ffe2a0' }), marble = pattern(dull('#e4ddd0', { shine: 40 }, .4, .5), 2, '#9b9184', '#fff', .28), darkMarble = pattern(dull('#4a4550', { shine: 40 }, .4, .5), 2, '#8d8797', '#fff', .28), brick = pattern(dull('#a79c8c'), 10, '#fff', '#fff', 1), carpet = dull('#174f52'), drape = [0, 1].map(i => dull(TEAM[i].cloth, { side: THREE.DoubleSide })), steel = std('#aab4c2', .3, .85, { envMapIntensity: 1 });
  let floorM;
  { // a marble floor laid out like a chessboard
    const c = document.createElement('canvas'); c.width = c.height = 1024; const q = c.getContext('2d');
    for (let r = 0; r < 2; r++) for (let k = 0; k < 2; k++) { const li = (r + k) % 2, x = k * 512, y = r * 512; q.save(); q.beginPath(); q.rect(x, y, 512, 512); q.clip(); q.fillStyle = li ? '#e6dcc8' : '#6d5a58'; q.fillRect(x, y, 512, 512); for (let i = 0; i < 26; i++) { q.strokeStyle = li ? `rgba(150,130,105,${rnd(.05, .28)})` : `rgba(215,195,185,${rnd(.04, .2)})`; q.lineWidth = rnd(1, 5); q.beginPath(); let a = x + rnd(-60, 570), b = y - 10; q.moveTo(a, b); while (b < y + 530) { a += rnd(-50, 50); b += rnd(20, 70); q.lineTo(a, b); } q.stroke(); } q.strokeStyle = 'rgba(40,25,20,.75)'; q.lineWidth = 5; q.strokeRect(x, y, 512, 512); q.restore(); }
    const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(HW / 3, HW / 3); t.anisotropy = 8;
    floorM = dull('#ffffff', { map: t, shine: 45 }, .35, .7); const f = mesh(new THREE.PlaneGeometry(HW * 2, HW * 2), floorM, 0, 0, 0, -Math.PI / 2); f.castShadow = false; f.renderOrder = 1; hall.add(f); // after everything that stands on it
    const rug = (w, d, m, y, x = 0, z = 0) => { const o = mesh(new THREE.PlaneGeometry(w, d), m, x, y, z, -Math.PI / 2); o.castShadow = false; o.renderOrder = .9 - y; hall.add(o); }; const trim = dull('#c79a45');
    rug(5.4, HW * 2, trim, .012); rug(4.9, HW * 2, carpet, .02); rug(12, 12, trim, .026); rug(11.4, 11.4, carpet, .034); rug(10, 10, trim, .042); rug(9.7, 9.7, carpet, .05);
  }
  const WIN = [-34.2, -22.8, -11.4, 0, 11.4, 22.8, 34.2], WW = 2.9, WB = 3.2, WT = 12.6, shell = new THREE.Group(); hall.add(shell);
  function wall(ry, windows) {
    const g = new THREE.Group(); g.rotation.y = ry; shell.add(g); const s = new THREE.Shape(); s.moveTo(-HW, 0); s.lineTo(HW, 0); s.lineTo(HW, HH); s.lineTo(-HW, HH); s.closePath();
    if (windows) for (const x of WIN) { const h = new THREE.Path(); h.moveTo(x - WW, WB); h.lineTo(x + WW, WB); h.lineTo(x + WW, WT - WW); h.absarc(x, WT - WW, WW, 0, Math.PI, false); h.closePath(); s.holes.push(h); }
    const at = (geom, m, x, y, z = 0, rx = 0, rz = 0) => { const o = mesh(geom, m, x, y, -HW + z, rx, 0, rz); g.add(o); return o; };
    at(new THREE.ShapeGeometry(s, 20), plaster, 0, 0); at(new THREE.PlaneGeometry(HW * 2, 2.6), panel, 0, 1.3, .05); at(new THREE.PlaneGeometry(HW * 2, .2), gold, 0, 2.66, .08); at(new THREE.PlaneGeometry(HW * 2, 1), beam, 0, HH - .5, .06); at(new THREE.PlaneGeometry(HW * 2, .16), gold, 0, HH - 1.1, .08);
    for (let i = 0; i < 25; i++) at(new THREE.PlaneGeometry(2.7, 1.7), beam, -HW + 1.9 + i * 3.28, 1.35, .07);
    if (windows) for (const x of WIN) { at(new THREE.TorusGeometry(WW, .15, 6, 24, Math.PI), gold, x, WT - WW); for (const e of [-WW, -WW / 3, WW / 3, WW]) at(box(.12, WT - WW - WB, .16), gold, x + e, (WT - WW + WB) / 2); at(box(WW * 2 + .5, .2, .6), panel, x, WB, .15); for (const y of [5.3, 7.5, WT - WW]) at(box(WW * 2, .1, .14), gold, x, y); for (const q of [-1, 1]) for (let k = 0; k < 4; k++) at(cyl(.2 + (k % 2) * .06, .26 + (k % 2) * .06, WT - 1.2, 8), drape[0], x + q * (WW + .45 + k * .3), WT / 2 + .9, .3); at(cyl(.09, .09, WW * 2 + 4, 8), gold, x, WT + .5, .4, 0, Math.PI / 2); }
    return at;
  }
  wall(0, true); wall(Math.PI, true); const side = wall(Math.PI / 2, false), plain = wall(-Math.PI / 2, false);
  { // a great fireplace and two storeys of books on one side, hangings and armour on the other
    side(box(9, 5.6, 1.2), brick, 0, 2.8, .5); side(box(10, .5, 1.8), panel, 0, 5.8, .7); side(box(5, 3.6, .1), dull('#17100f'), 0, 1.8, 1.12); side(box(5.6, .4, .5), stoneM, 0, 3.75, 1.2); side(box(5.4, 5.4, .1), gold, 0, 9.6, .1); side(box(5, 5, .1), carpet, 0, 9.6, .16);
    for (const [y, r] of [[8.9, 1.15], [10.6, .68], [11.5, .3]]) side(new THREE.CircleGeometry(r, 28), gold, 0, y, .25); side(box(2.8, .4, .1), gold, 0, 7.9, .25);
    const fire = [0, 1, 2, 3, 4, 5, 6].map(i => { const f = mesh(new THREE.ConeGeometry(.45, 2.1, 7), new THREE.MeshBasicMaterial({ color: i % 2 ? '#ffb03a' : '#ff6a2a' }), -HW + 1.4, .9, 1.5 - i * .5); f.castShadow = false; hall.add(f); return f; }); hall.userData.fire = fire;
    const books = []; for (const c of [-32.3, -14.2, 14.2, 32.3]) { for (const y0 of [0, 7]) { side(box(17, 6.4, .8), beam, c, y0 + 3.2, .2); for (let r = 0; r < 5; r++) { side(box(16.6, .12, 1), panel, c, y0 + .5 + r * 1.22, .3); let x = c - 8.1; while (x < c + 8) { const w = rnd(.14, .34), h = rnd(.65, 1); if (rnd() < .93) books.push([x + w / 2, y0 + .56 + r * 1.22 + h / 2, w, h]); x += w + .02; } } } side(box(18, .3, 2.2), panel, c, 6.75, 1); for (let k = 0; k < 19; k++) side(cyl(.06, .06, 1), gold, c - 8.8 + k * .98, 7.4, 2); side(box(18, .14, .2), gold, c, 7.95, 2); for (const x of [-8, 0, 8]) side(cyl(.16, .2, 6.7), panel, c + x, 3.3, 1.9); }
    const bm = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, .6), dull('#ffffff'), books.length), P = ['#8c2f39', '#1f6f6b', '#c08a3a', '#39406b', '#6b4a2f', '#d9c7a3']; books.forEach((b, i) => { O.position.set(b[0], b[1], -HW + .5); O.rotation.set(0, 0, 0); O.scale.set(b[2], b[3], 1); O.updateMatrix(); bm.setMatrixAt(i, O.matrix); bm.setColorAt(i, C.set(P[Math.random() * 6 | 0])); });
    bm.rotation.y = Math.PI / 2; bm.frustumCulled = false; hall.add(bm);
    for (const [x, t] of [[-33, 1], [-22, 0], [-11, 1], [0, 0], [11, 1], [22, 0], [33, 1]]) { plain(new THREE.PlaneGeometry(4.8, 9.4), gold, x, 8.6, .06); plain(new THREE.PlaneGeometry(4.4, 9), drape[t], x, 8.6, .1); plain(new THREE.CircleGeometry(1.4, 4), gold, x, 8.8, .14); plain(new THREE.CircleGeometry(.9, 28), drape[t ^ 1], x, 8.8, .18); }
    for (const x of [-38, -27.5, -16.5, -5.5, 5.5, 16.5, 27.5, 38]) { // suits of armour on guard
      plain(box(1.5, .5, 1.3), stoneM, x, .25, 1); for (const q of [-1, 1]) { plain(cyl(.17, .14, 1.4), steel, x + q * .24, 1.2, 1); plain(cyl(.12, .1, 1.2), steel, x + q * .56, 2.3, 1.05); plain(sph(.24, 12), steel, x + q * .52, 2.95, 1); } plain(cyl(.42, .3, 1.2, 14), steel, x, 2.45, 1); plain(sph(.27, 14), steel, x, 3.45, 1); plain(box(.36, .07, .1), beam, x, 3.48, 1.26); plain(geo('plume', () => new THREE.ConeGeometry(.12, .7, 8)), drape[1], x, 3.95, .95); plain(cyl(.04, .04, 4.6), panel, x + .82, 2.6, 1.15); plain(geo('tipp', () => new THREE.ConeGeometry(.12, .5, 6)), steel, x + .82, 5.1, 1.15);
    }
    for (const x of [-40, -28.5, -17.1, -5.7, 5.7, 17.1, 28.5, 40]) for (const s of [0, 1]) { const m = mesh(box(1, HH, .9), panel, x, HH / 2, s ? HW - .3 : -HW + .3), l = mesh(sph(.28, 12), glassGlow, x, 6.4, s ? HW - 1.1 : -HW + 1.1), b = mesh(cyl(.3, .12, .3, 10), gold, x, 6.05, s ? HW - 1.1 : -HW + 1.1); shell.add(m, l, b); }
  }
  const ceilM = pattern(dull('#8a6242'), 0, '#fff', '#fff', .3); { const c = mesh(new THREE.PlaneGeometry(HW * 2, HW * 2), ceilM, 0, HH, 0, Math.PI / 2); shell.add(c); for (let i = -7; i < 8; i++) shell.add(mesh(new THREE.PlaneGeometry(HW * 2, .9), beam, 0, HH - .06, i * 5.4, Math.PI / 2), mesh(new THREE.PlaneGeometry(.9, HW * 2), beam, i * 5.4, HH - .05, 0, Math.PI / 2)); }
  bake(shell, false); shell.children.forEach(o => { if (o.material === plaster || o.material === ceilM) o.renderOrder = 1; }); // the bare walls and ceiling come after all that hangs on them
  /* the table with the game on it, in the middle of the hall */
  put(box(4.7, .22, 4.7), wood, 0, TABLE_Y - .13, 0, 0, true); put(box(4.4, .3, 4.4), panel, 0, TABLE_Y - .38, 0, 0, true); put(box(3.4, .8, 3.4), panel, 0, .42, 0, 0, true); put(box(3.7, .14, 3.7), gold, 0, .1, 0);
  for (const x of [-1, 1]) for (const z of [-1, 1]) put(cyl(.17, .24, TABLE_Y - .3, 10), wood, x * 1.95, (TABLE_Y - .3) / 2, z * 1.95, 0, true);
  { const b = new THREE.Mesh(new THREE.PlaneGeometry(9.3 * MINI, 9.3 * MINI), top.material); b.rotation.x = -Math.PI / 2; b.position.y = TABLE_Y - .012; b.receiveShadow = true; hall.add(b); }
  /* cover: every solid thing in the fight rules gets a body that fills the same space */
  const bookM = ['#8c2f39', '#1f6f6b', '#c08a3a', '#39406b', '#d9c7a3'].map(c => dull(c)), crateM = oak('#a87443'), slat = oak('#7d5230'), statueM = pattern(dull('#d8d0c0'), 2, '#a89f8f', '#fff', .5);
  const palmM = dull('#4f8a45'), LOOKS = { wood: { side: panel, edge: gold, top: carpet, lip: beam }, stone: { side: brick, edge: stoneM, top: stoneM, lip: brick }, cargo: { side: dull('#b5532f'), edge: steel, top: crateM, lip: dull('#8c3c22') } }, bloomM = [dull('#ff9fc4'), dull('#fff2d8')], BUILD = {
    shelf(g, c) { const long = c.w > c.d, L = Math.max(c.w, c.d), D = Math.min(c.w, c.d), q = new THREE.Group(); if (!long) q.rotation.y = Math.PI / 2; g.add(q); q.add(mesh(box(L * 2, c.h, D * .5), beam, 0, c.h / 2, 0), mesh(box(L * 2, .16, D * 2), panel, 0, c.h - .08, 0), mesh(box(L * 2, .3, D * 2), panel, 0, .15, 0)); for (const e of [-1, 1]) q.add(mesh(box(.14, c.h, D * 2), panel, e * (L - .07), c.h / 2, 0)); for (let r = 0; r < 4; r++) { const y = .3 + r * .75; if (r) q.add(mesh(box(L * 2 - .2, .07, D * 1.9), panel, 0, y, 0)); for (const e of [-1, 1]) { let x = -L + .2; while (x < L - .35) { const w = rnd(.1, .24), h = rnd(.42, .62); if (rnd() < .9) q.add(mesh(box(+w.toFixed(1) || .1, 1, .3), bookM[rnd(0, 5) | 0], x + w / 2, y + .04 + h / 2, e * (D * .62))), q.children[q.children.length - 1].scale.y = h; x += w + .02; } } } },
    crate(g, c) { const s = c.w * 2, n = c.h > 1.8 ? 2 : 1, h = c.h / n; for (let k = 0; k < n; k++) { const q = new THREE.Group(); q.position.y = k * h; g.add(q); q.add(mesh(box(s * .94, h * .96, s * .94), crateM, 0, h / 2, 0)); for (const e of [-1, 1]) for (const w of [-1, 1]) q.add(mesh(box(.16, h, .16), slat, e * (c.w - .08), h / 2, w * (c.w - .08)), mesh(box(s, .15, .12), slat, 0, h / 2 + e * (h / 2 - .08), w * (c.w - .06)), mesh(box(.12, .15, s), slat, w * (c.w - .06), h / 2 + e * (h / 2 - .08), 0)); for (const w of [-1, 1]) q.add(mesh(box(.13, Math.hypot(s, h) * .84, .05), slat, 0, h / 2, w * c.w * .96, 0, 0, Math.atan2(s, h) * w)); } },
    barrel(g, c) { g.add(mesh(lathe('barrel', [[0, 0], [.58, 0], [.7, .35], [.74, .7], [.7, 1.05], [.58, 1.4], [.54, 1.4], [.54, 1.34], [0, 1.34]], 20), crateM, 0, 0, 0)); for (const y of [.2, .48, .92, 1.2]) g.add(mesh(tor(y > .3 && y < 1.1 ? .72 : .655, .03), steel, 0, y, 0, Math.PI / 2)); },
    tipped(g, c) { const long = c.d > c.w; const q = new THREE.Group(); if (!long) q.rotation.y = Math.PI / 2; g.add(q); const L = Math.max(c.w, c.d) * 2; q.add(mesh(box(.18, c.h, L), slat, 0, c.h / 2, 0), mesh(box(.24, .12, L), panel, 0, c.h - .06, 0), mesh(box(.24, .12, L), panel, 0, .06, 0)); for (const e of [-1, 1]) for (const y of [.25, c.h - .25]) q.add(mesh(cyl(.07, .05, .9), panel, .45, y, e * (L / 2 - .25), 0, 0, Math.PI / 2)); },
    bench(g, c) { g.add(mesh(box(c.w * 2, c.h - .16, c.d * 2 - .16), brick, 0, (c.h - .16) / 2, 0), mesh(box(c.w * 2, .18, c.d * 2), stoneM, 0, c.h - .09, 0)); const long = c.w > c.d; for (const e of [-1, 1]) g.add(mesh(sph(.2, 12), stoneM, long ? e * (c.w - .25) : 0, c.h + .12, long ? 0 : e * (c.d - .25))); },
    ruin(g, c) { const long = c.w > c.d, L = Math.max(c.w, c.d), D = Math.min(c.w, c.d), q = new THREE.Group(); if (!long) q.rotation.y = Math.PI / 2; g.add(q); const n = Math.round(L * 2 / .8); for (let i = 0; i < n; i++) { const h = c.h * (1 - .18 * (i % 3 === 1) - .1 * (i % 2)); q.add(mesh(box(L * 2 / n, h, D * 2), brick, -L + (i + .5) * L * 2 / n, h / 2, 0)); } for (let i = 0; i < 5; i++) q.add(mesh(box(.34, .24, .3), brick, rnd(-L, L), .12, (i % 2 ? 1 : -1) * (D + .15), 0, rnd(0, 3))); },
    column(g, c) { const H = HH; g.add(mesh(box(2, .5, 2), stoneM, 0, .25, 0), mesh(cyl(.95, 1, .4, 24), marble, 0, .7, 0), mesh(cyl(.72, .84, H - 2, 24), marble, 0, H / 2, 0), mesh(cyl(1.1, .75, .7, 24), marble, 0, H - 1.2, 0), mesh(box(2.3, .5, 2.3), stoneM, 0, H - .6, 0)); for (const y of [1.05, H - 1.7]) g.add(mesh(tor(.86, .07), gold, 0, y, 0, Math.PI / 2)); const f = new THREE.PlaneGeometry(1.1, 3.4); for (const e of [0, 1]) g.add(mesh(f, drape[e], 0, 6.5, e ? -.92 : .92, 0, e ? Math.PI : 0)); },
    statue(g, c, type) { g.add(mesh(box(c.w * 2, .2, c.d * 2), stoneM, 0, .1, 0), mesh(box(c.w * 1.8, .7, c.d * 1.8), darkMarble, 0, .5, 0), mesh(box(c.w * 2, .16, c.d * 2), stoneM, 0, .9, 0)); const f = buildFigure(type, 0, 1), k = c.w / .4; f.root.scale.setScalar(k); f.root.position.y = .97; f.root.rotation.y = c.z > 0 ? Math.PI : 0; const keepers = []; f.root.traverse(m => { if (m.isMesh) { let v = true; for (let p = m; p; p = p.parent) v = v && p.visible; if (v) { m.material = statueM; keepers.push(m); } } }); f.root.updateMatrixWorld(true); const s = new THREE.Group(); for (const m of keepers) { const n = mesh(m.geometry, statueM); n.applyMatrix4(m.matrixWorld); s.add(n); } g.add(s); },
    planter(g, c) { g.add(mesh(cyl(1.42, 1.2, .95, 14), stoneM, 0, .47, 0), mesh(cyl(1.5, 1.5, .16, 14), stoneM, 0, .98, 0), mesh(cyl(1.3, 1.3, .04, 14), beam, 0, 1.06, 0)); for (let i = 0; i < 9; i++) { const a = i * .698, r = i ? .72 : 0; g.add(mesh(sph(.52, 8), i % 2 ? palmM : hedge, Math.sin(a) * r, 1.3 + (i ? 0 : .35), Math.cos(a) * r)); } for (let i = 0; i < 14; i++) { const a = i * 2.4; g.add(mesh(sph(.09, 6), bloomM[i % 2], Math.sin(a) * 1.05, 1.42 + (i % 3) * .14, Math.cos(a) * 1.05)); } },
    sofa(g, c) { const long = c.d > c.w, L = Math.max(c.w, c.d), q = new THREE.Group(); if (!long) q.rotation.y = -Math.PI / 2; if (long ? c.x > 0 : c.z > 0) q.scale.x = -1; g.add(q); q.add(mesh(box(1.4, .5, L * 2), drape[1], 0, .42, 0), mesh(box(.34, 1.3, L * 2), drape[1], -.56, .65, 0), mesh(box(1.5, .14, L * 2 + .02), gold, 0, .1, 0)); for (const s of [-1, 1]) q.add(mesh(box(1.45, .86, .36), drape[1], 0, .5, s * (L - .18)), mesh(cyl(.2, .2, 1.46, 12), drape[1], 0, .95, s * (L - .2), 0, 0, Math.PI / 2)); for (const z of [-.9, .9]) q.add(mesh(box(.95, .2, 1.5), carpet, .12, .74, z * L / 2.4)); q.traverse(m => { if (m.isMesh) m.material = m.material; }); },
    table() {},
    /* high ground: a solid platform, one stair, a low wall */
    deck(g, c) {
      const L = LOOKS[c.look], W = c.w * 2, D = c.d * 2; g.add(mesh(box(+(W - .16).toFixed(2), c.h - .16, +(D - .16).toFixed(2)), L.side, 0, (c.h - .16) / 2, 0), mesh(box(W, .16, D), L.lip, 0, c.h - .08, 0), mesh(box(+(W - .5).toFixed(2), .02, +(D - .5).toFixed(2)), L.top, 0, c.h + .005, 0));
      for (const s of [-1, 1]) { g.add(mesh(box(W, .1, .06), L.edge, 0, c.h - .26, s * (c.d - .06)), mesh(box(.06, .1, D), L.edge, s * (c.w - .06), c.h - .26, 0)); const nx = Math.max(1, Math.round(W / 1.7)), nz = Math.max(1, Math.round(D / 1.7)), h = c.h - .75; if (h < .5) continue;
        if (c.look === 'cargo') { for (let i = 0; i < W / .55; i++) g.add(mesh(box(.2, +h.toFixed(2), .08), L.lip, -c.w + .28 + i * .55, h / 2 + .2, s * (c.d - .05))); for (let i = 0; i < D / .55; i++) g.add(mesh(box(.08, +h.toFixed(2), .2), L.lip, s * (c.w - .05), h / 2 + .2, -c.d + .28 + i * .55)); }
        else { for (let i = 0; i < nx; i++) g.add(mesh(box(+(W / nx - .4).toFixed(2), +h.toFixed(2), .06), L.lip, -c.w + (i + .5) * W / nx, h / 2 + .25, s * (c.d - .06))); for (let i = 0; i < nz; i++) g.add(mesh(box(.06, +h.toFixed(2), +(D / nz - .4).toFixed(2)), L.lip, s * (c.w - .06), h / 2 + .25, -c.d + (i + .5) * D / nz)); } }
    },
    step(g, c) { const L = LOOKS[c.look]; g.add(mesh(box(+(c.w * 2).toFixed(2), +(c.h - .07).toFixed(3), +(c.d * 2).toFixed(2)), L.side, 0, (c.h - .07) / 2, 0), mesh(box(+(c.w * 2 + .06).toFixed(2), .07, +(c.d * 2 + .06).toFixed(2)), L.edge, 0, c.h - .035, 0)); const long = c.w > c.d; g.add(mesh(box(long ? +(c.w * 1.5).toFixed(2) : .82, .012, long ? .82 : +(c.d * 1.5).toFixed(2)), L.top, 0, c.h + .004, 0)); },
    rail(g, c) { const L = LOOKS[c.look], long = c.w > c.d, l = Math.max(c.w, c.d) * 2, h = c.h - c.b, q = new THREE.Group(); if (!long) q.rotation.y = Math.PI / 2; q.position.y = c.b; g.add(q); q.add(mesh(box(+l.toFixed(2), h - .1, .12), L.side, 0, (h - .1) / 2, 0), mesh(box(+l.toFixed(2), .1, .34), L.edge, 0, h - .05, 0)); const n = Math.max(1, Math.round(l / 2.2)); for (let i = 0; i <= n; i++) q.add(mesh(box(.3, h, .3), L.lip, -l / 2 + .15 + i * (l - .3) / n, h / 2, 0), mesh(sph(.13, 10), L.edge, -l / 2 + .15 + i * (l - .3) / n, h + .09, 0)); }
  };
  /* A ladder leans on its platform: two poles, rungs, and a painted strip on the floor so it is easy to find. */
  const rungM = dull('#ffc93c'), poleM = dull('#e0862f'); function ladderAt(g, l) { const q = new THREE.Group(), H = l.h - l.b; q.position.set(l.x + l.nx * .14, l.b, l.z + l.nz * .14); q.rotation.y = Math.atan2(l.nx, l.nz); g.add(q); for (const s of [-1, 1]) q.add(mesh(box(.11, +(H + .95).toFixed(2), .11), poleM, s * .56, (H + .95) / 2, 0)); for (let y = .3; y < H + .1; y += .42) q.add(mesh(cyl(.05, .05, 1.1, 8), rungM, 0, y, 0, 0, 0, Math.PI / 2)); q.add(mesh(box(1.5, .02, .3), rungM, 0, .065, .95)); }
  const layouts = MAPS.map((m, i) => { const g = new THREE.Group(); for (const l of LADDERS[i]) ladderAt(g, l); m.forEach((c, n) => { const q = new THREE.Group(); if (TOUGH[c.kind]) q.userData.part = n; q.position.set(c.x, 0, c.z); if (c.b && c.kind !== 'rail') { q.position.y = c.b; c = { ...c, h: c.h - c.b }; } g.add(q); const s = /^statue(\d)/.exec(c.kind); if (s) BUILD.statue(q, c, +s[1]); else BUILD[c.kind](q, c); }); bake(g); g.visible = false; hall.add(g); return g; });
  /* a different hall for each part of the campaign: walls, floor, carpet and light */
  const HALLS = [['#8f3f3a', '#ffffff', '#174f52', '#ffd9a0'], ['#47663f', '#f3f6dc', '#6b2f3c', '#ffe6a8'], ['#c19a5c', '#fff0d0', '#7a2f24', '#ffe0a0'], ['#71301f', '#ffd9bd', '#3a2333', '#ffb070'], ['#5f7f9c', '#e4f3ff', '#234a72', '#d8ecff'], ['#3d2b55', '#e6d8ff', '#7a1f3c', '#ffcf8a'], ['#3a1210', '#8f7572', '#5e0f0a', '#ff7a3a']];
  /* A broken piece of cover folds up into nothing; the hall is made whole again for the next fight. */
  const resend = (P, a, len) => { const r = P.updateRange, e = r.count < 0 ? a + len : Math.max(r.offset + r.count, a + len); r.offset = r.count < 0 ? a : Math.min(r.offset, a); r.count = e - r.offset; P.needsUpdate = true; }; // send only this stretch, and whatever else is waiting: a whole hall is most of a megabyte
  let broken = []; world.breakCover = (map, n) => { for (const [o, a, len] of layouts[map]?.userData.parts[n] || []) { const P = o.geometry.attributes.position; broken.push([P, a, P.array.slice(a, a + len)]); P.array.fill(-50, a, a + len); resend(P, a, len); } };
  world.mendHall = () => { for (const [P, a, old] of broken) { P.array.set(old, a); resend(P, a, old.length); } broken = []; };
  world.setHall = (map, k = 0) => { world.mendHall(); world.hangLamps(); layouts.forEach((g, i) => g.visible = i === map); const h = HALLS[k % HALLS.length]; plaster.color.set(h[0]); floorM.color.set(h[1]); carpet.color.set(h[2]); lampL.color.set(h[3]); };
  /* lamps */
  const lampL = new THREE.PointLight('#ffd9a0', .7, 88, 1.1); lampL.position.set(0, 11, 0); const fireL = new THREE.PointLight('#ff8a3c', 1.2, 30, 1.6); fireL.position.set(-HW + 4, 2.6, 0); hall.add(lampL, fireL);
  const chandelier = new THREE.Group(); hall.add(chandelier);
  LAMPS.forEach(([x, z, s], n) => { const q = new THREE.Group(); q.userData.part = n; chandelier.add(q); q.add(mesh(new THREE.TorusGeometry(s, .1, 8, 40), gold, x, 12, z, Math.PI / 2), mesh(new THREE.TorusGeometry(s * .55, .08, 8, 30), gold, x, 12.9, z, Math.PI / 2), mesh(cyl(.05, .05, 4), gold, x, 14, z)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; q.add(mesh(sph(.17, 8), glassGlow, x + Math.sin(a) * s, 12.3, z + Math.cos(a) * s)); if (i % 2) q.add(mesh(sph(.15, 8), glassGlow, x + Math.sin(a) * s * .55, 13.15, z + Math.cos(a) * s * .55)); } }); bake(chandelier, false);
  /* One that has been shot down: gone from the ceiling, and a loose one to fall. */
  let fallen = []; world.dropLamp = n => { if (fallen.some(q => q[3] === n)) return; for (const [o, a, len] of chandelier.userData.parts[n] || []) { const P = o.geometry.attributes.position; fallen.push([P, a, P.array.slice(a, a + len), n]); P.array.fill(-50, a, a + len); resend(P, a, len); } }; world.hangLamps = () => { for (const [P, a, old] of fallen) { P.array.set(old, a); resend(P, a, old.length); } fallen = []; };
  world.lampModel = s => { const g = new THREE.Group(); g.add(mesh(geo('lt' + s, () => new THREE.TorusGeometry(s, .1, 8, 40).rotateX(Math.PI / 2)), gold), mesh(geo('li' + s, () => new THREE.TorusGeometry(s * .55, .08, 8, 30).rotateX(Math.PI / 2)), gold, 0, .9), mesh(cyl(.05, .05, 3), gold, 0, 1.6)); for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; g.add(mesh(sph(.17, 8), glassGlow, Math.sin(a) * s, .3, Math.cos(a) * s)); } return g; };
  hall.visible = false;

  /* falling petals, leaves, snow, or drifting summer light */
  function sprite(draw) { const c = document.createElement('canvas'); c.width = c.height = 64; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; return t; }
  const oval = (col, a, b) => sprite(x => { x.fillStyle = col; x.beginPath(); x.ellipse(32, 32, a, b, 0, 0, 7); x.fill(); });
  const FALL = {
    petal: { tex: oval('#ffb0cf', 26, 15), n: 340, s: .15, v: -.75, sway: .8, spin: 1 }, snow: { tex: oval('#ffffff', 26, 26), n: 700, s: .1, v: -1.2, sway: .4, spin: 0 },
    leaf: { tex: sprite(x => { x.fillStyle = '#e8792f'; x.beginPath(); x.moveTo(32, 2); x.quadraticCurveTo(62, 28, 32, 62); x.quadraticCurveTo(2, 28, 32, 2); x.fill(); x.strokeStyle = '#a8431a'; x.lineWidth = 3; x.beginPath(); x.moveTo(32, 6); x.lineTo(32, 62); x.stroke(); }), n: 260, s: .24, v: -1, sway: 1.2, spin: 1 },
    rain: { tex: oval('#dcebf8', 1.6, 31), n: 640, s: .55, v: -15, sway: .1, spin: 0 }, blizzard: { tex: oval('#ffffff', 26, 26), n: 700, s: .12, v: -3.6, sway: 2.4, spin: 0 }, ash: { tex: oval('#a0948e', 24, 18), n: 420, s: .1, v: -.5, sway: .9, spin: 1 },
    ember: { tex: oval('#ff8a3a', 18, 18), n: 420, s: .085, v: .95, sway: .9, spin: 0 },
    glow: { tex: oval('#fff6b8', 20, 20), n: 130, s: .075, v: .18, sway: .7, spin: 0 } };
  const pm2 = new THREE.MeshBasicMaterial({ map: FALL.petal.tex, transparent: true, side: THREE.DoubleSide, depthWrite: false }), parts = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1), pm2, 700), pd = [];
  parts.frustumCulled = false; scene.add(parts); for (let i = 0; i < 700; i++) pd.push([rnd(-17, 17), rnd(0, 13), rnd(-17, 17), rnd(0, 6.28), rnd(.6, 1.4)]);
  let fall = FALL.petal;

  let name = '', tr = null;
  function apply() {
    scene.fog.color.copy(S.fog); scene.fog.near = S.near; scene.fog.far = S.far; hemi.color.copy(S.sky); hemi.groundColor.copy(S.gnd); hemi.intensity = S.hemi * .72; sun.color.copy(S.sun); sun.intensity = S.sunI * .92;
    leafM.color.copy(S.leaf); leaf2M.color.copy(S.leaf2); pineM.color.copy(S.pine); rockM.color.copy(S.rock); grassM.color.copy(S.grassB); flowerM.color.copy(S.flower); wm.color.copy(S.water); wm.emissive.copy(S.water).multiplyScalar(S.lava); cloudM.color.set('#ffffff').lerp(C.set('#3a1614'), S.lava);
    U.uSnow.value = S.snow; U.uGrow.value = S.grow; paint(); aim(); shade();
  }
  /* Fog or darkness in the hall, for a fight that calls for it. */
  let mood = '';
  function shade() { lampL.intensity = mood === 'dark' ? .13 : .7; if (mood === 'fog') { scene.fog.color.set('#b9bdc9'); scene.fog.near = 3; scene.fog.far = 29; } else if (mood === 'dark') { hemi.intensity *= .2; sun.intensity *= .07; scene.fog.color.set('#07060c'); scene.fog.near = 4; scene.fog.far = 40; } }
  world.mood = k => { k = k === 'fog' || k === 'dark' ? k : ''; if (k === mood) return; mood = k; apply(); };
  function setSeason(k, now) {
    if (k === name) return; name = k; const to = SEASONS[k], a = {}, b = {};
    for (const c of COLS) { a[c] = S[c].clone(); b[c] = new THREE.Color(to[c]); } for (const c of NUMS) { a[c] = S[c]; b[c] = to[c] ?? 0; }
    a.dir = S.dir.clone(); b.dir = new THREE.Vector3(...to.dir); tr = { a, b, p: now ? 1 : 0, to, swapped: false }; if (now) blend(1);
  }
  function blend(p) {
    const e = p * p * (3 - 2 * p), { a, b, to } = tr; for (const c of COLS) S[c].lerpColors(a[c], b[c], e); for (const c of NUMS) S[c] = a[c] + (b[c] - a[c]) * e; S.dir.lerpVectors(a.dir, b.dir, e);
    if (p >= .5 && !tr.swapped) { tr.swapped = true; fall = FALL[to.fall]; pm2.map = fall.tex; }
    apply(); if (p >= 1) { tr = null; bakeEnv(); }
  }
  function update(dt, t, at, cam) {
    const inn = world.inside, high = at.y > 20; enter(inn); if (!inn && !tr && wait && !--wait) ready(); if (high !== !!crowd || (crowd && world.pieces.visible)) gather(high); if (owed && !inn) { owed = false; world.pieces.visible = true; } hall.visible = inn; if (inn) { chandelier.visible = cam.position.y < HH; hall.userData.fire.forEach((f, i) => f.scale.set(1, .8 + .35 * Math.sin(t * 9 + i * 2), 1)); fireL.intensity = .75 + Math.sin(t * 11) * .1 + Math.sin(t * 17) * .08; }
    U.uT.value = t; PTIME.value = t; if (!inn) { sails.rotation.z = t * .55; boats.forEach((b, i) => { b.position.y = -1.72 + Math.sin(t * 1.1 + i) * .05; b.rotation.z = Math.sin(t * .9 + i * 2) * .06; }); balloons.forEach(b => { const u = b.userData; b.position.set(u.x + Math.sin(t * .05 + u.s) * 14, u.y + Math.sin(t * .3 + u.s) * 1.2, u.z + Math.cos(t * .04 + u.s) * 9); });
    }
    if (!inn) for (const s of sheep) { const u = s.userData, q = Math.sin(t * .23 + u.s); s.rotation.y = u.r + Math.sin(t * .11 + u.s) * .8; s.rotation.z = q > .55 ? -(q - .55) * .5 : 0; s.position.y = u.y + (q < -.8 ? Math.abs(Math.sin(t * 9)) * .16 : 0); }
    if (!inn) for (let i = 0; i < 26; i++) { const fl = i % 2, k = i >> 1, a = t * .16 + fl * 3 - Math.ceil(k / 2) * .045, R = 30 + fl * 12 + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 1.1; O.position.set(Math.sin(a) * R - 5, 15 + fl * 6 + Math.sin(t + i) * .4, Math.cos(a) * R - 6); O.rotation.set(0, a + Math.PI / 2, 0); O.scale.set(1, 1 + Math.sin(t * 9 + i * 1.7) * 4, 1); O.updateMatrix(); birds.setMatrixAt(i, O.matrix); } birds.instanceMatrix.needsUpdate = true; sky.position.copy(cam.position);
    if (tr) { tr.p = Math.min(1, tr.p + dt / 2.6); blend(tr.p); }
    for (const c of clouds) { c.position.x += dt * 1.1; if (c.position.x > 290) c.position.x = -230; }
    const fade = tr ? Math.abs(tr.p - .5) * 2 : 1;
    parts.count = fall.n; pm2.opacity = fade;
    for (let i = 0; i < fall.n; i++) {
      const p = pd[i]; p[1] += fall.v * p[4] * dt; if (p[1] < -.4) p[1] += 13; if (p[1] > 13) p[1] -= 13;
      O.position.set(at.x + p[0] * (inn ? 4 : 1) + Math.sin(t * .6 + p[3]) * fall.sway, p[1], at.z + p[2] * (inn ? 4 : 1) + Math.cos(t * .5 + p[3] * 2) * fall.sway);
      if (fall.spin) O.rotation.set(t * p[4] + p[3], p[3] * 3, t * .8 * p[4]); else O.quaternion.copy(cam.quaternion);
      O.scale.setScalar(fall.s * p[4] * (fall === FALL.glow ? .6 + .5 * Math.sin(t * 2 + p[3] * 4) : 1)); if (O.position.distanceToSquared(cam.position) < 14 || (inn && Math.abs(O.position.x - at.x) < HW + 1 && Math.abs(O.position.z - at.z) < HW + 1)) O.scale.setScalar(0); O.updateMatrix(); parts.setMatrixAt(i, O.matrix);
    }
    parts.instanceMatrix.needsUpdate = true;
    if (!inn) for (const f of flags) { const p = f.geometry.attributes.position, r = f.userData.rest; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(t * 2.4 + r[i * 3 + 1] * 2.5 + r[i * 3] + f.userData.s) * .09 * -r[i * 3 + 1]); p.needsUpdate = true; }
  }
  /* Inside the hall most of the valley cannot be seen: keep only what shows through the windows, and draw it last. */
  const kids = scene.children.filter(o => !o.isLight && o !== hall && o !== parts && o !== sun.target), trees = forest.filter(o => o.userData.all), views = new Set([sky, terrain, ...clouds, ...balloons, ...trees]), hidden = kids.filter(o => !views.has(o)); let within = false; views.forEach(o => o.traverse(m => m.renderOrder = 2)); terrain.traverse(m => m.renderOrder = 2.5); sky.renderOrder = 3; layouts.forEach(g => g.traverse(m => m.renderOrder = -1));
  function enter(inn) { if (inn === within) return; within = inn; hidden.forEach(o => o.visible = !inn); trees.forEach(o => { o.count = inn ? o.userData.some : o.userData.all; o.visible = o.count > 0; }); }
  /* From the islands of a map the chess pieces are specks far below. There each kind of part is drawn once for all pieces that have it, instead of piece by piece. world.pieces: the group they stand in, set by main.js. */
  let crowd = null, owed = false; function gather(on) { // owed: straight from the map into the hall the pieces stay hidden, and come back when the hall is left
    if (crowd) { scene.remove(crowd); crowd.children.forEach(o => o.dispose()); crowd = null; owed = !on; } if (!on) return;
    const P = world.pieces, kinds = new Map(), go = o => { if (!o.visible) return; if (o.isMesh) { const k = o.geometry.id + ',' + o.material.id; kinds.has(k) || kinds.set(k, []); kinds.get(k).push(o); } o.children.forEach(go); }; if (!P || !P.visible || !P.children.length) return; P.updateMatrixWorld(true); P.children.forEach(go);
    crowd = new THREE.Group(); for (const l of kinds.values()) { const q = l[0].geometry, g = geo('far' + q.id + ',' + l[0].material.id, () => { const b = new THREE.BufferGeometry(); b.index = q.index; b.attributes = q.attributes; return b; }), o = new THREE.InstancedMesh(g, l[0].material, l.length), B = new THREE.Box3(), v = new THREE.Vector3(); l.forEach((m, i) => { o.setMatrixAt(i, m.matrixWorld); B.expandByPoint(v.setFromMatrixPosition(m.matrixWorld)); }); g.boundingSphere = B.getBoundingSphere(new THREE.Sphere()); g.boundingSphere.radius += 2; o.receiveShadow = true; crowd.add(o); } /* the sphere says how far these reach, so they are skipped when out of the picture */ scene.add(crowd); P.visible = false;
  }
  /* One speck of every kind of surface the maps are made of. Two seconds in, the browser gets them ready, so that opening a map for the first time does not stop the game. */
  let wait = 120; function ready() {
    const g = new THREE.Group(), G = new THREE.TetrahedronGeometry(1), map = FALL.petal.tex, o = { transparent: true, depthWrite: false }, two = { side: THREE.DoubleSide }, bare = new THREE.MeshLambertMaterial(), S2 = THREE.MeshStandardMaterial, B2 = THREE.MeshBasicMaterial, copy = new THREE.InstancedMesh(G, bare, 1);
    for (const flatShading of [false, true]) for (const m of [{}, two]) { for (const K of [THREE.MeshLambertMaterial, S2]) g.add(new THREE.Mesh(G, new K({ flatShading, ...m }))); g.add(new THREE.InstancedMesh(G, new THREE.MeshLambertMaterial({ flatShading, ...m }), 1), new THREE.InstancedMesh(G, new S2({ flatShading, ...m }), 1)); }
    g.add(copy, new THREE.Mesh(G, new B2({ map, ...o })), new THREE.InstancedMesh(G, new B2(), 1), new THREE.InstancedMesh(G, new B2(two), 1), new THREE.Mesh(G, new B2({ ...o, ...two })), new THREE.Mesh(G, new B2(o)), new THREE.Sprite(new THREE.SpriteMaterial({ map, ...o })), new THREE.InstancedMesh(G, pattern(std('#fff')), 1));
    { const q = G.clone(); q.setAttribute('color', new THREE.BufferAttribute(new Float32Array(48), 4)); g.add(new THREE.Mesh(q, new B2({ map, vertexColors: true, ...o }))); } scene.add(g); try { renderer.compile(scene, new THREE.PerspectiveCamera()); } catch (e) {} scene.remove(g);
  }
  return Object.defineProperty(Object.assign(world, { setSeason, update, focus, sun, hall }), 'season', { get: () => name });
}
