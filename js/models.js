/* The twelve fighters: chess pieces with faces, floating gauntlets and guns, plus every pose they can strike.
   Figures face +z. Right hand sits at -x. Weapons point along +y of the hand that holds them. */
THREE.ColorManagement.legacyMode = false;
const TEAM = [
  { name: 'Ivory', body: '#dfcba4', trim: '#d3a03c', cloth: '#12908a', eye: '#59fff0' },
  { name: 'Ebony', body: '#2d2733', trim: '#c3c8d4', cloth: '#c01f43', eye: '#ff5a6e' }];
const std = (color, roughness = .5, metalness = 0, more = {}) => new THREE.MeshStandardMaterial({ color, roughness, metalness, envMapIntensity: .4, ...more });
/* Surface patterns worked out in the shader from the shape itself, so carved pieces, gun skins and stonework need no image files.
   0 grain, 1 wood, 2 marble, 3 camouflage, 4 tiger, 5 lava, 6 galaxy, 7 scales, 8 damascus steel, 9 frost, 10 brickwork */
const PTIME = { value: 0 };
const PGLSL = `uniform float uK,uS,uPt; uniform vec3 uC2,uC3; varying vec3 vPp; vec3 pGlow = vec3(0.);
float ph(vec3 p){ p = fract(p*.3183099+.1); p *= 17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float pn(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(ph(i),ph(i+vec3(1,0,0)),f.x),mix(ph(i+vec3(0,1,0)),ph(i+vec3(1,1,0)),f.x),f.y),mix(mix(ph(i+vec3(0,0,1)),ph(i+vec3(1,0,1)),f.x),mix(ph(i+vec3(0,1,1)),ph(i+vec3(1,1,1)),f.x),f.y),f.z); }
float pf(vec3 p){ return pn(p)*.5+pn(p*2.1+3.)*.27+pn(p*4.3+7.)*.15+pn(p*9.)*.08; }
vec3 patt(vec3 c){ vec3 p=vPp*uS;
  if(uK<-.5) return c;
  if(uK<.5) return c*(.88+.2*pf(p*vec3(9.,3.,9.)));
  if(uK<1.5){ float r=length(p.xz+.12*pn(p*3.))*26.+pn(p*vec3(5.,1.2,5.))*5.; return mix(c*.66,c*1.08,smoothstep(.1,.9,.5+.5*sin(r)))*(.9+.15*pn(p*vec3(60.,5.,60.))); }
  if(uK<2.5){ float v=abs(sin(p.y*3.+p.x*2.+pf(p*4.)*9.)); return mix(mix(c,uC2,.75),c*(.93+.1*pn(p*6.)),smoothstep(.0,.2,v)); }
  if(uK<3.5){ float a=pf(p*7.),b=pf(p*7.+9.); return a>.53?uC2:b>.55?uC3:c; }
  if(uK<4.5){ float s=sin(p.y*34.+pf(p*6.)*11.+p.x*8.); return mix(uC2,c,smoothstep(-.35,-.1,s)); }
  if(uK<5.5){ float v=abs(pf(p*7.+vec3(0.,-uPt*.12,0.))-.5); float g=1.-smoothstep(.0,.07,v); pGlow=mix(uC3,uC2,g)*g*1.5; return c*(.7+.4*pn(p*20.)); }
  if(uK<6.5){ float n=pf(p*4.+uPt*.05); float st=step(.985,ph(floor(p*46.))); pGlow=mix(uC2,uC3,pn(p*3.+uPt*.1))*smoothstep(.45,.8,n)*.75+vec3(st)*(.6+.4*sin(uPt*3.+p.x*50.)); return c; }
  if(uK<7.5){ vec2 q=vec2(atan(p.x,p.z)*2.4+p.x*6.,p.y*15.); q.x+=mod(floor(q.y),2.)*.5; vec2 e=fract(q)-vec2(.5,0.); float d=length(e*vec2(1.1,.85)); return mix(c*1.15,uC2,smoothstep(.35,.62,d)); }
  if(uK<8.5){ float s=sin((p.y*5.+pf(p*5.)*4.)*9.); return mix(c,uC2,smoothstep(-.2,.6,s)); }
  if(uK<9.5){ float a=abs(pf(p*6.)-.5),b=abs(pn(p*13.)-.5); return mix(mix(c,uC2,.8),c,smoothstep(.0,.035,min(a,b*.6))); }
  vec2 q=vec2(p.x+p.z,p.y)*vec2(1.1,2.4); q.x+=mod(floor(q.y),2.)*.5; vec2 e=abs(fract(q)-.5); float m=max(smoothstep(.45,.485,e.x),smoothstep(.41,.47,e.y)); return mix(c*(.8+.35*ph(vec3(floor(q),1.)))*(.85+.3*pf(p*5.)),c*.45,m); }
`;
function pattern(m, k = 0, c2 = '#fff', c3 = '#fff', s = 1) {
  const u = m.pat = { uK: { value: k }, uS: { value: s }, uC2: { value: new THREE.Color(c2) }, uC3: { value: new THREE.Color(c3) }, uPt: PTIME };
  m.onBeforeCompile = q => {
    Object.assign(q.uniforms, u); q.vertexShader = 'varying vec3 vPp;\n' + q.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvPp = position;');
    q.fragmentShader = PGLSL + q.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb = patt(diffuseColor.rgb);').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += pGlow;');
  };
  m.customProgramCacheKey = () => 'pattern'; return m;
}
function setPattern(m, k = 0, c2 = '#fff', c3 = '#fff', s = 1) { const u = m.pat; u.uK.value = k; u.uC2.value.set(c2); u.uC3.value.set(c3); u.uS.value = s; }
const MAT = TEAM.map((t, i) => ({
  body: pattern(std(t.body, .34), -1), trim: std(t.trim, .3, .85, { envMapIntensity: 1 }), cloth: std(t.cloth, .6, 0, { side: THREE.DoubleSide }),
  dark: std('#15121a', .6), eye: new THREE.MeshBasicMaterial({ color: t.eye }),
  gun: pattern(std('#474d59', .35, .75, { envMapIntensity: 1 })), barrel: pattern(std('#dfe6ee', .22, .9, { envMapIntensity: 1.1 })), gtrim: std(t.trim, .3, .85, { envMapIntensity: 1 }), wood: pattern(std('#6d4326', .7), 1, '#000', '#000', 3), glow: new THREE.MeshBasicMaterial({ color: t.eye, transparent: true, opacity: .92 })
}));

const GEO = {};
const geo = (k, f) => GEO[k] || (GEO[k] = f());
const lathe = (k, pts, seg = 44) => geo(k, () => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), seg));
const curve = (...p) => new THREE.SplineCurve(p.map(q => new THREE.Vector2(q[0], q[1]))).getPoints(22).map(v => [Math.max(0, v.x), v.y]);
const BASE = [[0, 0], [.36, 0], [.385, .015], [.39, .05], [.375, .08], [.335, .1], [.33, .125], [.325, .16], [.29, .195]];
const PROFILE = {
  1: [...BASE, ...curve([.265, .21], [.17, .32], [.125, .47], [.12, .58]), [.2, .6], [.215, .62], [.2, .645], [.1, .67]],
  2: [...BASE, [.29, .22], [.3, .25], [.29, .29], [.22, .32], [0, .33]],
  3: [...BASE, ...curve([.26, .21], [.15, .36], [.11, .6], [.115, .82]), [.205, .845], [.22, .87], [.205, .895], [.12, .915], [.15, .935], [.1, .96]],
  4: [...BASE, ...curve([.3, .21], [.245, .3], [.215, .48], [.225, .68]), [.29, .73], [.31, .76], [.31, .95], [.24, .95], [.24, .88], [0, .88]],
  5: [...BASE, ...curve([.28, .21], [.16, .4], [.115, .72], [.12, .98]), [.21, 1.005], [.225, 1.03], [.21, 1.055], [.13, 1.08], [.155, 1.1], [.12, 1.125], ...curve([.12, 1.13], [.145, 1.24], [.225, 1.4]), [.19, 1.4], [.15, 1.36], [0, 1.4]],
  6: [...BASE, ...curve([.29, .21], [.18, .42], [.135, .78], [.14, 1.06]), [.23, 1.085], [.245, 1.11], [.23, 1.14], [.15, 1.165], [.175, 1.185], [.14, 1.21], ...curve([.14, 1.215], [.165, 1.33], [.225, 1.5]), [.2, 1.525], [.12, 1.56], [0, 1.575]]
};
const HEIGHT = { 1: 1.02, 2: 1.2, 3: 1.36, 4: 1.06, 5: 1.55, 6: 1.82 };
function mesh(g, m, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
  const o = new THREE.Mesh(g, m); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.castShadow = o.receiveShadow = true; return o;
}
const cyl = (a, b, h, s = 14) => geo('c' + [a, b, h, s], () => new THREE.CylinderGeometry(a, b, h, s));
const box = (x, y, z) => geo('b' + [x, y, z], () => new THREE.BoxGeometry(x, y, z));
const sph = (r, s = 18) => geo('s' + r + s, () => new THREE.SphereGeometry(r, s, Math.ceil(s * .7)));
const tor = (r, t) => geo('t' + r + t, () => new THREE.TorusGeometry(r, t, 8, 32));
const extrude = (k, shape, depth, bevel) => geo(k, () => { const g = new THREE.ExtrudeGeometry(shape(), { depth, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 3, curveSegments: 14 }); g.translate(0, 0, -depth / 2); return g; });

/* ---------- guns: barrel along +y, sights towards -z, grip towards +z ---------- */
function gun(tip, ...parts) { const g = new THREE.Group(); g.add(...parts); g.userData = { tip }; return g; }
const grip = (M, z = .07, h = .16) => mesh(box(.05, .07, h), M.wood, 0, -.01, z, -.25);
const WEAPON = {
  1: M => gun(.36, mesh(box(.06, .3, .075), M.gun, 0, .15, -.02), mesh(cyl(.02, .02, .08), M.barrel, 0, .32, -.025, 0), grip(M), mesh(box(.064, .05, .02), M.gtrim, 0, .03, -.06)),
  2: M => gun(.6, mesh(box(.08, .38, .1), M.gun, 0, .17, -.02), mesh(cyl(.024, .024, .22), M.barrel, 0, .47, -.03), mesh(box(.05, .08, .26), M.gtrim, 0, .2, .13), grip(M), mesh(box(.05, .2, .05), M.gun, 0, -.12, 0), mesh(box(.085, .04, .03), M.cloth, 0, .3, -.075)),
  3: M => gun(1.02, mesh(box(.07, .42, .09), M.wood, 0, .16, 0), mesh(cyl(.02, .026, .66), M.barrel, 0, .68, -.02), mesh(cyl(.034, .034, .09), M.gtrim, 0, .98, -.02), grip(M), mesh(box(.06, .28, .11), M.wood, 0, -.2, .03), mesh(box(.074, .03, .1), M.gtrim, 0, .36, 0)),
  4: M => gun(.74, mesh(box(.12, .34, .13), M.gun, 0, .14, 0), mesh(cyl(.045, .05, .46), M.barrel, -.045, .5, -.03), mesh(cyl(.045, .05, .46), M.barrel, .045, .5, -.03), mesh(cyl(.13, .13, .11, 20), M.cloth, 0, .2, .14, 0, 0, Math.PI / 2), mesh(cyl(.05, .05, .12, 12), M.gtrim, 0, .2, .14, 0, 0, Math.PI / 2), mesh(box(.21, .05, .11), M.gtrim, 0, .68, -.03), grip(M, .1)),
  5(M) {
    const p = [mesh(cyl(.11, .11, .3, 20), M.gtrim, 0, .1, 0), mesh(cyl(.125, .125, .04, 20), M.cloth, 0, .26, 0), mesh(cyl(.12, .12, .05, 20), M.gtrim, 0, .74, 0), mesh(cyl(.035, .035, .62, 12), M.glow, 0, .5, 0), grip(M, .13), mesh(box(.06, .05, .1), M.gun, 0, .3, .14)];
    for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2; p.push(mesh(cyl(.026, .026, .56, 10), M.barrel, Math.sin(a) * .078, .52, Math.cos(a) * .078)); } return gun(.82, ...p);
  },
  6(M) { // twin gold barrels, wider and longer than anything else on the board
    const p = [mesh(box(.2, .32, .17), M.gtrim, 0, .13, 0), mesh(box(.212, .07, .182), M.gun, 0, .2, 0), mesh(cyl(.1, .1, .24, 20), M.cloth, 0, .1, .15, 0, 0, Math.PI / 2), mesh(cyl(.05, .05, .26, 12), M.gtrim, 0, .1, .15, 0, 0, Math.PI / 2), mesh(box(.3, .06, .15), M.gun, 0, .62, -.02), grip(M, .12, .2)];
    for (const x of [-.075, .075]) p.push(mesh(cyl(.052, .062, .72, 8), M.gtrim, x, .64, -.02), mesh(cyl(.072, .06, .1, 14), M.barrel, x, 1.02, -.02), mesh(tor(.062, .014), M.barrel, x, .42, -.02, Math.PI / 2), mesh(sph(.036, 10), M.eye, x, 1.05, -.02));
    return gun(1.1, ...p);
  }
};
const TWO_HANDS = { 2: .34, 3: .42, 4: .46, 5: .4, 6: .45 }; // how far along the barrel the left hand holds

/* ---------- figures ---------- */
function face(g, M, y, z, w = 1) {
  const v = mesh(sph(.1), M.dark, 0, y, z); v.scale.set(1.15 * w, .5, .55);
  g.add(v); for (const s of [-1, 1]) { const e = mesh(sph(.02, 10), M.eye, s * .05 * w, y, z + .05); e.scale.set(1, 1.25, .6); e.castShadow = false; g.add(e); }
}
/* Fuse a group's own meshes into one mesh per material, so a full board stays cheap to draw. */
function fuse(group, key) {
  const by = new Map(); for (const m of group.children.filter(c => c.isMesh)) { by.has(m.material) || by.set(m.material, []); by.get(m.material).push(m); group.remove(m); }
  let i = 0;
  for (const [mat, list] of by) {
    const g = geo('fuse' + key + i++, () => {
      const P = [], N = []; for (const m of list) { m.updateMatrix(); const q = (m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()).applyMatrix4(m.matrix); P.push(q.attributes.position.array); N.push(q.attributes.normal.array); }
      const join = a => { const o = new Float32Array(a.reduce((s, x) => s + x.length, 0)); let k = 0; for (const x of a) { o.set(x, k); k += x.length; } return new THREE.BufferAttribute(o, 3); };
      const b = new THREE.BufferGeometry(); b.setAttribute('position', join(P)); b.setAttribute('normal', join(N)); return b;
    });
    const o = mesh(g, mat); o.castShadow = !mat.isMeshBasicMaterial && !mat.plain && !(key.includes('-') && (mat === MAT[0].trim || mat === MAT[1].trim)); group.add(o);
  }
}
/* Troop levels show on the piece: see themes.js. A level 1 troop is the plain piece. */
const TROOPS = [null, null];
const CAPE = { 3: [.72, .86, .2], 5: [.9, 1.02, .2], 6: [1, 1.1, .2] };
const cone = (r, h, s = 8) => geo('k' + [r, h, s], () => new THREE.ConeGeometry(r, h, s)), gem = r => geo('g' + r, () => new THREE.OctahedronGeometry(r));
const round = (n, f, off = 0) => { for (let i = 0; i < n; i++) { const a = (i + off) / n * Math.PI * 2; f(a, Math.sin(a), Math.cos(a), i); } };
const ring = (r, t) => geo('r' + r + t, () => new THREE.TorusGeometry(r, t, 5, 22)); // lighter than tor: a full board of level 100 troops wears hundreds
const twirl = (f, t) => { if (f.orbit) { f.orbit.rotation.y = t * 1.1 + f.seed; f.orbit.position.y = Math.sin(t * 1.7 + f.seed) * .03; } };
function buildFigure(type, team, lv = TROOPS[team]?.[type] || 1) {
  const arm = keyOf(type, lv), tier = stageOf(lv), kit = LOOK[team].set, M = tier >= 3 ? { ...MAT[team], body: HIDEM[team] } : MAT[team], root = new THREE.Group(), body = new THREE.Group(), head = new THREE.Group(); root.add(body); body.add(head);
  const add = (...m) => body.add(...m), top = (...m) => head.add(...m);
  add(mesh(lathe('p' + type, PROFILE[type]), M.body), mesh(tor(.335, .014), M.trim, 0, .112, 0, Math.PI / 2));
  if (type === 1) {
    top(mesh(sph(.19, 28), M.body, 0, .82), mesh(lathe('kettle', [[.27, .84], [.275, .855], [.2, .885], [.18, .94], [.12, 1.0], [.03, 1.025], [0, 1.045]]), M.trim)); face(head, M, .8, .14);
  } else if (type === 2) {
    const h = extrude('horse', () => {
      const s = new THREE.Shape(); s.moveTo(-.2, .3);
      s.bezierCurveTo(-.3, .55, -.26, .85, -.09, 1.02); s.lineTo(-.06, 1.17); s.lineTo(.02, 1.03);
      s.bezierCurveTo(.12, .98, .2, .84, .31, .73); s.bezierCurveTo(.37, .67, .35, .57, .27, .56); s.bezierCurveTo(.2, .56, .16, .63, .07, .62);
      s.bezierCurveTo(.02, .55, .17, .47, .19, .3); s.closePath(); return s;
    }, .13, .045);
    top(mesh(h, M.body, 0, 0, 0, 0, -Math.PI / 2));
    for (let i = 0; i < 6; i++) { const a = i / 5; top(mesh(box(.05, .15, .12), M.cloth, 0, .42 + a * .58, -.265 + Math.max(0, a - .35) * .3 - Math.sin(a * 3) * .02, .25 - a * .9)); }
    for (const s of [-1, 1]) { const e = mesh(sph(.03, 10), M.eye, s * .112, .87, .09); e.scale.x = .5; const d = mesh(sph(.045, 12), M.dark, s * .1, .87, .09); d.scale.x = .5; top(d, e, mesh(sph(.014, 8), M.dark, s * .1, .66, .29)); }
    top(mesh(box(.235, .03, .16), M.trim, 0, .73, .21, .75), mesh(box(.24, .035, .4), M.trim, 0, .36, 0));
  } else if (type === 3) {
    top(mesh(lathe('mitre', curve([.1, .95], [.17, 1.05], [.155, 1.17], [.05, 1.3], [0, 1.32])), M.body), mesh(sph(.042), M.trim, 0, 1.335), mesh(box(.024, .24, .1), M.cloth, .05, 1.19, .1, -.35, 0, -.5), mesh(tor(.158, .013), M.trim, 0, 1.0, 0, Math.PI / 2)); face(head, M, 1.075, .115, .9);
  } else if (type === 4) {
    for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; top(mesh(box(.15, .12, .075), M.body, Math.sin(a) * .272, 1.0, Math.cos(a) * .272, 0, a)); }
    top(mesh(tor(.312, .014), M.trim, 0, .77, 0, Math.PI / 2)); add(mesh(tor(.23, .012), M.trim, 0, .36, 0, Math.PI / 2)); face(head, M, .855, .275, 1.3);
    for (const a of [Math.PI / 2, Math.PI, -Math.PI / 2]) add(mesh(box(.04, .13, .03), M.dark, Math.sin(a) * .215, .55, Math.cos(a) * .215, 0, a));
  } else {
    const q = type === 5, y = q ? 1.42 : 1.5, n = q ? 9 : 0;
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; top(mesh(sph(.03, 12), M.trim, Math.sin(a) * .212, y, Math.cos(a) * .212)); }
    if (q) top(mesh(sph(.055), M.trim, 0, 1.46), mesh(tor(.14, .013), M.trim, 0, 1.3 - .06, 0, Math.PI / 2));
    else top(mesh(box(.055, .24, .05), M.trim, 0, 1.68), mesh(box(.18, .055, .05), M.trim, 0, 1.705), mesh(tor(.222, .02), M.trim, 0, 1.5, 0, Math.PI / 2));
    face(head, M, q ? 1.2 : 1.29, q ? .125 : .145, 1);
  }
  if (tier) { add(...KITS[kit].base(M)); ADORN[type](tier, KITS[kit], M, add, top); } const fk = type + '-' + (tier && tier + kit);
  fuse(body, 'b' + fk); fuse(head, 'h' + fk); addHat(head, type, team);
  const orbit = null, H = HEIGHT[type], grand = tier >= 3 && type !== 1 && type !== 2 && type !== 4;
  let cape = null;
  if (type === 3 || type >= 5) {
    const [l, y, r] = CAPE[type], g = new THREE.PlaneGeometry(1, l, 8, 8); g.translate(0, -l / 2, 0);
    cape = mesh(g, grand ? CAPEM[team] : M.cloth, 0, y, 0); cape.userData = { l, r, rest: Float32Array.from(g.attributes.position.array) }; body.add(cape); flutter(cape, 0, 0); cape.visible = grand;
  }
  const hand = s => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; g.add(mesh(sph(.075, 14), M.body), mesh(tor(.058, .02), M.trim, 0, -.05, -.02, 1.2)); g.position.set(s * .42, H * .5, .12); g.visible = false; body.add(g); return g; };
  const R = hand(-1), L = hand(1), weapons = [WEAPON[arm](M)];
  R.add(weapons[0]); fuse(weapons[0], 'gun' + arm); R.add(mountSight(SIGHTON[team][type] || 'iron', arm, M));
  if (TWO_HANDS[arm]) R.add(mesh(sph(.07, 14), M.body, .03, TWO_HANDS[arm], .06));
  const fig = { type, arm, team, lv, bodyM: M.body, root, body, head, R, L, cape, grand, orbit, weapons, H, armed: 0, want: 0, two: !!TWO_HANDS[arm], pose: null, seed: Math.random() * 9 };
  setPose(fig, IDLE[type], 1); return fig;
}
const vA = new THREE.Vector3(), vB = new THREE.Vector3();
function flutter(c, t, wind) {
  const p = c.geometry.attributes.position, r = c.userData.rest, l = c.userData.l;
  for (let i = 0; i < p.count; i++) {
    const u = r[i * 3], v = -r[i * 3 + 1] / l, a = u * (1.9 - v * .5), rad = c.userData.r + v * (.2 + wind * .35);
    p.setXYZ(i, Math.sin(a) * rad, -v * l * (1 - wind * .18), -Math.cos(a) * rad - Math.sin(t * 5 + v * 4 + u * 3) * .035 * v * (1 + wind * 2));
  }
  p.needsUpdate = true; c.geometry.computeVertexNormals();
}

/* ---------- poses: [px,py,pz,rx,ry,rz] per hand relative to the shoulder, body [lean, twist, side, lift] ---------- */
/* IDLE: gun held low and ready on the board. AIM: gun levelled at the enemy. */
const pose = (x, y, z, rx, ry = 0) => [x, y, z, rx, ry, 0, -.05, -.02, .14, 0, 0, 0, 0, 0, 0, 0];
const IDLE = { 1: pose(.08, -.04, .16, 1.0), 2: pose(.14, -.02, .14, .85), 3: pose(.14, -.06, .14, .75), 4: pose(.14, -.1, .22, .95), 5: pose(.16, -.1, .2, 1.05), 6: pose(.12, -.12, .22, .95) };
const AIM = { 1: pose(.2, .1, .34, 1.57), 2: pose(.2, .02, .24, 1.57), 3: pose(.24, .08, .2, 1.57), 4: pose(.2, -.04, .28, 1.57), 5: pose(.18, -.06, .28, 1.57), 6: pose(.18, -.06, .28, 1.57) };
const tmpP = new Array(16);
function setPose(fig, target, k) {
  if (!fig.pose) fig.pose = [...target];
  const p = fig.pose, y = fig.H * (fig.type === 2 ? .47 : .5);
  for (let i = 0; i < 16; i++) p[i] += (target[i] - p[i]) * k;
  const wide = fig.type === 4 ? .47 : .42;
  fig.R.position.set(-wide + p[0], y + p[1], .1 + p[2]); fig.R.rotation.set(p[3], p[4], p[5]);
  fig.L.position.set(wide + p[6], y + p[7], .1 + p[8]); fig.L.rotation.set(p[9], p[10], p[11]);
  fig.body.rotation.set(p[12], p[13], p[14]); fig.body.position.y = p[15];
}
/* Weapons grow into the hands when a piece is picked up on the board or enters the hall. */
function tickArms(fig, dt) {
  if (fig.armed === fig.want) return;
  fig.armed += Math.sign(fig.want - fig.armed) * Math.min(dt * 5, Math.abs(fig.want - fig.armed));
  const v = fig.armed > .01, s = Math.max(.01, fig.armed * (1 + .35 * Math.sin(fig.armed * Math.PI)));
  fig.R.visible = v; fig.L.visible = v && !fig.two; fig.R.scale.setScalar(s); fig.L.scale.setScalar(s); if (fig.cape) { fig.cape.visible = v || fig.grand; fig.cape.scale.y = fig.grand ? 1 : s; }
}
/* Pose for a fighter, driven by the simulation state. Every piece walks, recoils, falls and celebrates in its own way.
   Leaning runs on springs, so a body swings past its target and settles instead of sliding there. */
const GAIT = [0, 12, 9, 7, 6.5, 8, 7.5], HOP = [0, .17, .3, .07, .11, .1, .12], KICK = [0, .1, .05, .16, .22, .035, .09];
function poseFighter(fig, f, t, dt) {
  const T = fig.type, sp = Math.hypot(f.vx, f.vz), out = tmpP, base = AIM[T], c = Math.cos(f.a), s = Math.sin(f.a), fw = (f.vx * s + f.vz * c) / f.s.spd, sd = (f.vx * c - f.vz * s) / f.s.spd; let k = 16, spin = 0, sq = 0, lx = 0, lz = 0, stiff = 150;
  for (let i = 0; i < 16; i++) out[i] = base[i];
  twirl(fig, t); const bob = Math.sin(t * 3 + fig.seed), W = fig.sway || (fig.sway = { x: 0, z: 0, vx: 0, vz: 0, ph: fig.seed, on: false });
  if (f.mode !== fig.was) { fig.was = f.mode; fig.fall = Math.random() < .5 ? -1 : 1; W.x -= Math.round(W.x / 6.2832) * 6.2832; }
  if (f.mode === 'idle') {
    out[3] -= f.p || 0;
    const m = Math.min(1, sp / f.s.spd), e = fig.entry; W.ph += dt * GAIT[T] * m; const hop = Math.abs(Math.sin(W.ph)), low = (1 - hop) ** 3;
    out[1] += bob * .012 + (hop - .5) * m * .05; out[15] += .02 * (1 - m) + bob * .008 * (1 - m) + hop * HOP[T] * m; sq = low * m * (T === 2 ? .13 : T === 4 ? .07 : .1) + bob * .008;
    lx = fw * .2; lz = -sd * .24; if (T === 1 || T === 4 || T === 6) lz += Math.sin(W.ph) * .08 * m; if (T === 2) lx += Math.cos(W.ph * 2) * .13 * m; if (T === 3 || T === 5) lz += Math.sin(t * 2.2 + fig.seed) * .03;
    const kick = f.kick * KICK[fig.arm]; out[2] -= kick; out[3] -= kick * 1.9; lx -= kick * .8; sq += f.kick * KICK[T] * .25; if (f.hurt > 0) { lz += Math.sin(t * 70) * .09; lx -= .14; } k = 26;
    if (e !== undefined && e < 1.7) { // drop in from above, land heavily, twirl the gun
      const fall = Math.min(1, Math.max(0, e / .42)); if (e < .42) { out[15] = 6 * (1 - fall * fall); sq = -.2; } else { const q = (e - .42) / .4; if (q < 1) sq = .3 * Math.cos(q * 7) * (1 - q); if (e > .85 && !fig.two) out[3] -= Math.min(1, (e - .85) / .6) * Math.PI * 2; else if (e > .85) { out[1] += Math.sin(Math.min(1, (e - .85) / .7) * Math.PI) * .25; out[3] -= Math.sin(Math.min(1, (e - .85) / .7) * Math.PI) * .9; } } k = 1000;
    }
  } else if (f.mode === 'dash') { const df = f.dx * s + f.dz * c, ds = f.dx * c - f.dz * s; lx = df * .75; lz = -ds * .75; out[15] = .14; sq = -.14; k = 30; stiff = 420; if (T === 3 || T === 5) spin = f.mt / DASH_LEN * Math.PI * 2; if (T === 1) lx += df * f.mt / DASH_LEN * Math.PI * 2; }
  else if (f.mode === 'win') {
    out[1] = .5; out[2] = .05; out[3] = .1; k = 9; const w = f.mt, hop = Math.abs(Math.sin(w * 6));
    if (T === 1) { out[15] = hop * .5; sq = (1 - hop) ** 3 * .16; spin = Math.floor(w * 6 / Math.PI) % 2 ? (w * 6 % Math.PI) * 2 : 0; }
    else if (T === 2) { lx = -.55 + Math.sin(w * 9) * .1; out[15] = .12 + Math.abs(Math.sin(w * 4.5)) * .15; }
    else if (T === 3) { out[15] = .3 + Math.sin(w * 3) * .08; spin = w * 3; } else if (T === 4) { const q = Math.abs(Math.sin(w * 4)); out[15] = q * .35; sq = (1 - q) ** 3 * .15; lz = Math.sin(w * 4) * .12; }
    else if (T === 5) { spin = w * 5; out[15] = .15; lz = .08; } else { out[2] = .3; out[3] = .6 + Math.sin(w * 5) * .25; lx = -.16; out[15] = Math.abs(Math.sin(w * 3)) * .1; }
  } else { lx = -1.45; lz = fig.fall * .5; out[1] = .25; out[3] = -.4; out[15] = .1 + Math.max(0, .3 - f.mt) * .5; k = 10; stiff = 60; spin = fig.fall * f.mt * 3; }
  const h = Math.min(dt, .033), damp = 2 * Math.sqrt(stiff) * .45; W.vx += ((lx - W.x) * stiff - W.vx * damp) * h; W.vz += ((lz - W.z) * stiff - W.vz * damp) * h; W.x += W.vx * h; W.z += W.vz * h;
  setPose(fig, out, 1 - Math.exp(-k * dt)); fig.body.rotation.set(W.x, spin, W.z); fig.body.scale.set(1 + sq * .55, 1 - sq, 1 + sq * .55);
  if (fig.arm === 5) { fig.whirl = (fig.whirl || 0) + ((f.firing ? 32 : 0) - (fig.whirl || 0)) * (1 - Math.exp(-6 * dt)); fig.weapons[0].rotation.y += fig.whirl * dt; }
  if (fig.cape) flutter(fig.cape, t, Math.min(1, sp / 8 + (f.mode === 'dash' ? .6 : 0)));
}
