// 3Dガチャ：クランク → カプセル → 鼓動と色の昇格 → 開封。中身（レア度）は呼び出し側で決まっていて、ここは見せるだけ
import {THREE, V3, ELEM, load, plain, makeMat, clamp, lerp, rnd, ease, renderer, start, stop, D2R} from './core.js';
import {FX} from './fx.js';
import {snd} from './sound.js';
const v = (x, y, z) => new V3(x, y, z);
export const RARITY = ['N', 'R', 'SR', 'SSR', 'UR', 'LR'];
export const RCOL = {   // c=色 l=明るい色
  N: {c: '#4f8fe8', l: '#d6e8ff'}, R: {c: '#25c46e', l: '#c8ffe0'}, SR: {c: '#ffb81c', l: '#fff0b0'}, SSR: {c: '#c04cff', l: '#ffd8ff'}, UR: {c: '#ff2a48', l: '#ffd0c0'}, LR: {c: '#ffe9a8', l: '#ffffff'},
};
const RAIN = ['#ff4a5a', '#ffb02a', '#ffe94a', '#3fe07a', '#3fb0ff', '#b45aff'];
const BALLS = ['#4f8fe8', '#25c46e', '#ff5a8a', '#ffb81c', '#35c8d8', '#b45aff', '#ff6a3a'];
const SAY = {N: '', R: 'みどりに光った！', SR: '金色に光った…！', SSR: 'に、虹色…！？', UR: '真っ赤に燃えている…！！', LR: '世界が光に包まれた…！！'};
const BR = .125, GR = .655, GC = v(0, 1.8, 0);   // 玉の半径、ガラスの半径と中心
const FACE = {w: [0, .35, -.5], s: [0, -.3, 0], h: [0, -.35, 0], b: [0, -.3, 0], a: [.25, -.4, 0]};

export class Gacha {
  constructor() {
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(40, 1, .1, 60); this.t = 0; this.waits = []; this.tw = []; this.post = {bloom: .9, vig: .6, rad: 0, white: 0, wc: '#fff'};
    this.cam = {p: v(.9, 1.9, 6.6), l: v(0, 1.45, 0), f: 40, tp: v(.9, 1.9, 6.6), tl: v(0, 1.45, 0), tf: 40, k: 3}; this.skipping = false; this.dim = 1; this.dimT = 1; this.a = 1; this.shiver = 0; this.live = true;
  }
  /* results=[{r, id(そうび) , ticket:{big,small}}]。best=目玉の番号 */
  async init(results, best) {
    this.res = results; this.best = best; const S = this.scene; this.items = results.map(() => null);
    const [G, C] = await Promise.all([load('gacha'), load('capsule')]); this.C = C;
    S.fog = new THREE.FogExp2('#080a1c', .045); S.add(this.hemi = new THREE.HemisphereLight('#8fa4e8', '#1c1430', .55));
    const k = this.key = new THREE.DirectionalLight('#fff0dc', 2.3); k.position.set(-3, 6, 5); k.castShadow = true; k.shadow.mapSize.set(1024, 1024); Object.assign(k.shadow.camera, {left: -3.5, right: 3.5, top: 4, bottom: -3, near: 1, far: 16}); k.shadow.bias = -.001; k.shadow.normalBias = .03; S.add(k);
    this.rim = new THREE.DirectionalLight('#6a8cff', 3); this.rim.position.set(4, 3, -5); S.add(this.rim); this.spot = new THREE.PointLight('#fff', 0, 9, 1.5); S.add(this.spot);
    this.room(); this.fx = new FX(S, this.camera);
    this.mat = makeMat({rim: '#7a96ff', rimK: .5}); const M = this.M = plain(G, {c: '#3a6cff', l: '#d8e4ff', d: '#1c2a78', g: '#7cc4ff'}, this.mat); S.add(M); M.parts.glass.visible = false;
    this.glass = new THREE.Mesh(M.parts.glass.geometry, new THREE.MeshPhysicalMaterial({color: '#a8c8ff', roughness: .04, metalness: 0, transparent: true, opacity: .16, envMapIntensity: 2.2, depthWrite: false, specularIntensity: 1})); this.glass.renderOrder = 3; M.add(this.glass);
    this.pivot = new THREE.Group(); this.pivot.position.set(0, .8, 0); const cr = M.parts.crank; cr.position.set(0, -.8, 0); this.pivot.add(cr); M.add(this.pivot);
    this.balls(); this.stage3 = new THREE.Group(); S.add(this.stage3); return this;
  }
  room() {
    const S = this.scene, sky = new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), new THREE.ShaderMaterial({side: THREE.BackSide, depthWrite: false, fog: false, uniforms: {c: this.skyC = {value: new THREE.Color('#3450c8')}, K: this.skyK = {value: 1}, T: this.skyT = {value: 0}}, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying vec3 p;uniform vec3 c;uniform float K,T;float h(vec2 q){return fract(sin(dot(q,vec2(12.98,78.2)))*43758.5);}void main(){float a=atan(p.x,-p.z);float y=p.y;vec3 k=mix(vec3(.012,.014,.045),vec3(.004,.005,.018),smoothstep(0.,.8,y));float b=pow(max(0.,sin(a*9.+sin(T*.15)*.6)),6.)*smoothstep(.75,.0,abs(y-.1))*.16;k+=c*(exp(-abs(y-.05)*5.)*.24+b)*K;vec2 g=vec2(a*42.,y*42.),i=floor(g);float s=step(.985,h(i))*smoothstep(.35,.0,length(fract(g)-.5));k+=s*(.5+.5*sin(T*2.+h(i.yx)*40.))*.8;gl_FragColor=vec4(k,1.);}'}));
    sky.renderOrder = -5; S.add(sky);
    const f = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, .3, 72), new THREE.MeshStandardMaterial({color: '#161a38', roughness: .22, metalness: .75, envMap: renderer().env, envMapIntensity: .5})); f.position.y = -.15; f.receiveShadow = true; S.add(f);
    const g = new THREE.Mesh(new THREE.CylinderGeometry(14, 14, .1, 64), new THREE.MeshStandardMaterial({color: '#0b0d20', roughness: .4, metalness: .5, envMap: renderer().env, envMapIntensity: .3})); g.position.y = -.32; g.receiveShadow = true; S.add(g);
    const ring = (r, w, c) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, w, 6, 96).rotateX(Math.PI/2), this.ringM = this.ringM || new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(2.4)})); m.position.y = .005; S.add(m); }; ring(3.38, .018, '#5a8cff'); ring(2.5, .01, '#5a8cff'); ring(1.25, .012, '#5a8cff');
  }
  balls() {   // ガラスの中の玉。かんたんな物理で本当にころがる
    const n = 34, top = new THREE.SphereGeometry(BR, 18, 8, 0, 6.2832, 0, Math.PI/2), bot = new THREE.SphereGeometry(BR, 18, 8, 0, 6.2832, Math.PI/2, Math.PI/2), mk = c => { const m = new THREE.InstancedMesh(top, new THREE.MeshPhysicalMaterial({color: c, roughness: .18, metalness: .1, clearcoat: 1, envMap: renderer().env}), n); m.frustumCulled = false; this.M.add(m); return m; };
    this.bT = mk('#fff'); this.bB = mk('#e8ecff'); this.bB.geometry = bot; this.bl = Array.from({length: n}, (_, i) => { const a = i*2.4, r = .4*Math.sqrt((i%11)/11); this.bT.setColorAt(i, new THREE.Color(BALLS[i%BALLS.length])); return {p: v(Math.cos(a)*r, -.35+Math.floor(i/11)*.24, Math.sin(a)*r), o: v(0, 0, 0), q: new THREE.Quaternion().random(), k: 1}; }); for (const b of this.bl) b.o.copy(b.p); this.agit = 0; for (let i = 0; i < 120; i++) this.roll(1/60);
  }
  roll(dt) {
    const L = this.bl, R = GR-BR, t = v(0, 0, 0), A = this.agit; for (const b of L) { t.copy(b.p).sub(b.o).multiplyScalar(.985); const sp = t.length(); if (sp > .06) t.multiplyScalar(.06/sp); b.o.copy(b.p); b.p.add(t); b.p.y -= 7*dt*dt; if (A && Math.random() < .3) { b.p.x += rnd(-A, A)-b.p.z*A*.8; b.p.y += rnd(0, A*2.2); b.p.z += rnd(-A, A)+b.p.x*A*.8; } }
    for (let it = 0; it < 4; it++) { for (let i = 0; i < L.length; i++) for (let j = i+1; j < L.length; j++) { const a = L[i].p, b = L[j].p; t.copy(b).sub(a); const d = t.length() || 1e-3; if (d < BR*2) { t.multiplyScalar((BR*2-d)/d/2*.9); a.sub(t); b.add(t); } } for (const b of L) { const d = b.p.length(); if (d > R) b.p.multiplyScalar(R/d); if (b.p.y < -.5) b.p.y = -.5; } }
    const m = new THREE.Matrix4(), ax = v(0, 0, 0), q = new THREE.Quaternion(), s = v(1, 1, 1); L.forEach((b, i) => { t.copy(b.p).sub(b.o); const d = Math.hypot(t.x, t.z); if (d > 1e-4) { ax.set(t.z/d, 0, -t.x/d); b.q.premultiply(q.setFromAxisAngle(ax, d/BR)); } m.compose(t.copy(b.p).add(GC), b.q, s); this.bT.setMatrixAt(i, m); this.bB.setMatrixAt(i, m); }); this.bT.instanceMatrix.needsUpdate = this.bB.instanceMatrix.needsUpdate = true;
  }
  /* ---- 時間 ---- */
  wait(t) { return this.skipping ? Promise.resolve() : new Promise(r => this.waits.push({t, r})); }
  tween(t, f, e = 'io') { if (this.skipping) { f(1, 0); return Promise.resolve(); } return new Promise(r => this.tw.push({t: 0, d: t, f, e: ease[e], r})); }
  skip() { if (this.shown || this.skipping) return; this.skipping = true; this.fx.clear(); for (const w of this.waits.splice(0)) w.r(); for (const w of this.tw.splice(0)) { w.f(1, 0); w.r(); } }
  update(dt) {
    this.t += dt; this.skyT.value = this.t; for (const w of [...this.waits]) { w.t -= dt; if (w.t <= 0) { this.waits.splice(this.waits.indexOf(w), 1); w.r(); } }
    for (const w of [...this.tw]) { w.t += dt; const k = clamp(w.t/w.d); w.f(w.e(k), dt); if (k >= 1 && this.tw.includes(w)) { this.tw.splice(this.tw.indexOf(w), 1); w.r(); } }
    if (this.M.visible) { this.acc = Math.min(.05, (this.acc || 0)+dt); while (this.acc > 1/60) { this.acc -= 1/60; this.roll(1/60); } const a = this.agit; this.M.rotation.z = a ? Math.sin(this.t*47)*a*.45 : 0; this.M.position.x = a ? Math.sin(this.t*61)*a*.5 : 0; }
    this.dim += (this.dimT-this.dim)*Math.min(1, dt*4); this.hemi.intensity = .55*this.dim; this.key.intensity = 2.3*lerp(.3, 1, this.dim); this.rim.intensity = 3*lerp(.35, 1, this.dim); this.skyK.value = lerp(.25, 1, this.dim); this.mat.envMapIntensity = lerp(.05, 1, this.dim); this.bT.material.envMapIntensity = this.bB.material.envMapIntensity = this.mat.envMapIntensity;
    if (this.caps) for (const c of this.caps) this.capUp(c, dt); if (this.show) this.showUp(dt);
    this.fx.update(dt); if (Math.random() < dt*9) this.fx.burst(v(rnd(-3, 3), rnd(0, .4), rnd(-3, 2)), {n: 1, c: '#6a96ff', c2: '#e0ecff', speed: .1, size: .07, life: 4, up: .55, drag: .05, a: .8});
    const c = this.cam, k = 1-Math.exp(-c.k*dt), s = this.fx.shakeV; c.p.lerp(c.tp, k); c.l.lerp(c.tl, k); c.f += (c.tf-c.f)*k; const C = this.camera; C.position.set(c.p.x+Math.sin(this.t*.6)*.06+rnd(-s, s)*.5, c.p.y+Math.sin(this.t*.8)*.03+rnd(-s, s)*.5, c.p.z); C.lookAt(c.l); C.rotation.z += rnd(-s, s)*.05; C.updateMatrixWorld();
    this.post.rad = this.fx.post.rad; this.post.white = Math.max(this.black || 0, this.fx.post.white); this.post.wc = this.black ? '#02030a' : this.fx.post.wc;
  }
  fit(w, h) { const a = this.a = w/h; this.camera.fov = 2*Math.atan(Math.tan(this.cam.f*D2R/2)*Math.max(1, .8/a))/D2R; this.fx.vh = h*Math.min(2, window.devicePixelRatio || 1)*.95; }
  shot(p, l, f, k = 3, cut) { const c = this.cam; c.tp.copy(p); c.tl.copy(l); c.tf = f; c.k = k; if (cut) { c.p.copy(p); c.l.copy(l); c.f = f; } }
  /* ---- カプセル ---- */
  capsule(r, s = .2) {
    const mat = makeMat({rim: RCOL[r].c, rimK: .7}), g = plain(this.C, {c: RCOL[r].c, l: RCOL[r].l, d: RCOL[r].c, g: RCOL[r].l}, mat); g.scale.setScalar(s); this.scene.add(g); const c = {g, mat, s, pulse: 0, up: g.parts.up, dn: g.parts.down, r, hot: 0}; mat.u.uTint.value.set(RCOL[r].c); (this.caps = this.caps || []).push(c); return c;
  }
  paint(c, r) {   // 色を変える（上のふたの色はモデルを作り直さず、部品ごと入れかえる）
    const n = plain(this.C, {c: RCOL[r].c, l: RCOL[r].l, d: RCOL[r].c, g: RCOL[r].l}, c.mat); for (const k of ['up', 'down']) { const o = k === 'up' ? c.up : c.dn; o.geometry.dispose(); o.geometry = n.parts[k].geometry; } c.r = r; c.mat.u.uRim.value.set(RCOL[r].c);
  }
  capUp(c, dt) {
    c.pulse *= Math.exp(-6*dt); const j = c.hot*.03; c.g.scale.setScalar(c.s*(1+c.pulse*.22)); if (c.float) { const h = c.home; c.g.position.set(h.x+rnd(-j, j), h.y+Math.sin(this.t*2.2+(c.ph || 0))*.03+rnd(-j, j), h.z); c.g.rotation.y += dt*(.7+c.hot*7); c.g.rotation.z = Math.sin(this.t*1.4)*.09+rnd(-j, j)*2; }
    c.mat.u.uGlow.value = 1+c.hot*1.5+c.pulse; c.mat.u.uRimK.value = .6+c.pulse*1.6+c.hot*1.2; if (c.r === 'SSR') { c.mat.u.uRim.value.setHSL(this.t*.7%1, .9, .6); c.mat.u.uTint.value.setHSL(this.t*.55%1, 1, .42); c.mat.u.uTintK.value = .85; } else c.mat.u.uTintK.value = 0;
  }
  drop(c) { const i = this.caps.indexOf(c); if (i >= 0) this.caps.splice(i, 1); c.g.traverse(o => o.geometry && o.geometry.dispose()); c.g.removeFromParent(); }
  col(r) { return r === 'SSR' ? {c: RAIN[Math.floor(rnd(6))], l: '#ffffff'} : RCOL[r]; }
  many(p, r, o) { for (let i = 0; i < 6; i++) { const c = r === 'SSR' ? {c: RAIN[i], l: '#fff'} : RCOL[r]; this.fx.burst(p, {...o, n: Math.ceil(o.n/6), c: c.c, c2: c.l}); } }
  /* ---- 進行 ---- */
  async play() {
    this.item(this.best).catch(() => {});   // 出てくるものは、まわしている間に読みこんでおく
    try { await (this.res.length > 1 ? this.ten() : this.one()); } catch (e) { if (this.live) console.warn(e); } if (!this.live) return; await this.reveal();
  }
  async crank(n, d) {
    snd('crank'); this.agit = .012; if (this.onsay) this.onsay('ガチャ…ガチャ…'); await this.tween(d, k => { this.pivot.rotation.z = -k*Math.PI*2*n; if (this.skipping) return; }, 'io'); this.agit = .004;
  }
  async one() {
    const f = this.fx, best = this.res[this.best].r, ti = RARITY.indexOf(best); this.shot(v(.95, 1.75, 6.4), v(0, 1.5, 0), 40, 3, true); await this.wait(.25); this.shot(v(-.7, 1.25, 4.3), v(0, 1.2, 0), 40, 1.8); await this.crank(1, .75); if (this.skipping) return;
    this.shot(v(.35, 1.5, 3.6), v(0, 1.35, 0), 42, 2.4); await this.wait(.16); await this.crank(1, .65); this.agit = 0; if (this.skipping) return;
    this.shot(v(.75, .75, 3.7), v(0, .42, .8), 42, 3.6); snd('roll'); if (this.onsay) this.onsay('……'); await this.wait(.4); if (this.skipping) return;
    const path = this.path(ti), c = this.capsule(path[0], .13), from = v(0, .42, .6), to = v(.05, .13, 1.55); c.g.position.copy(from); snd('drop'); f.dust(v(0, .1, 1), 5, '#8890c0', .8, .35);
    await this.tween(.75, k => { const y = k < .45 ? lerp(from.y, .13, (k/.45)**2) : .13+.14*Math.abs(Math.sin((k-.45)/.55*Math.PI*2))*(1-k); c.g.position.set(lerp(from.x, to.x, k), y, lerp(from.z, to.z, k)); c.g.rotation.x = k*9; }, 'lin'); if (this.skipping) return; await this.wait(.22);
    c.g.rotation.x %= Math.PI*2; const rx = c.g.rotation.x; this.dimT = .12; this.shot(v(0, 1.62, 5.3), v(0, 1.5, 1.6), 34, 2.6); await this.tween(.8, k => { c.g.position.set(lerp(to.x, 0, k), lerp(.13, 1.5, k), lerp(to.z, 1.9, k)); c.s = lerp(.13, .36, k); c.g.rotation.x = rx*(1-k); c.g.rotation.y = k*Math.PI*2; }); if (this.skipping) return;
    c.home = v(0, 1.5, 1.9); c.float = true; await this.tease(c, path);
  }
  path(ti) {   // 色がどう上がっていくか。いきなり本当の色のときも、だんだん昇格するときもある
    const g = RARITY; if (ti === 0) return ['N']; if (ti === 1) return Math.random() < .5 ? ['N', 'R'] : ['R']; if (ti === 2) return Math.random() < .55 ? ['N', 'R', 'SR'] : Math.random() < .5 ? ['R', 'SR'] : ['SR']; if (ti === 3) return Math.random() < .6 ? ['R', 'SR', 'SSR'] : ['SR', 'SSR']; if (ti === 4) return ['R', 'SR', 'SSR', 'UR']; return ['N', 'R', 'SR', 'SSR', 'UR', 'LR'].slice(Math.random() < .5 ? 0 : 2);
  }
  async beat(c, k = 1) { snd('heart'); c.pulse = k; const p = c.g.position, q = RCOL[c.r]; this.spot.position.set(p.x, p.y, p.z+1); this.spot.color.set(q.c); this.fx.ring(p.clone(), q.c, q.l, 1.1*k+.5, .6, {face: true, k: .7}); this.fx.light(p.clone().add(v(0, 0, .8)), q.c, 14*k); this.cam.f = Math.max(28, this.cam.f-1.6*k); await this.wait(.19); c.pulse = Math.max(c.pulse, .6*k); }
  async tease(c, path) {
    const f = this.fx, P = c.home, best = path[path.length-1], ti = RARITY.indexOf(best); if (this.onsay) this.onsay(''); let z = 5.3;
    for (let i = 0; i < path.length; i++) {
      if (i) {   // 昇格
        const r = path[i], q = RCOL[r], n = RARITY.indexOf(r); c.hot = .5; snd('crackle'); await this.wait(.3); if (this.skipping) return; c.hot = i*.12; this.paint(c, r); c.pulse = 1.6; snd('up', n); f.flash(q.c, .14+n*.02); f.shake(.05+n*.02); f.glow(P, q.c, q.l, 1.3+n*.1, .45, {flare: true, k: .45}); f.ring(P, q.c, q.l, 2+n*.3, .7, {face: true, k: .6}); this.many(P, r, {n: 40+n*16, speed: 3.4+n*.5, size: .15, life: 1, kind: 1, drag: 2.4}); this.skyC.value.set(q.c); this.rim.color.set(q.c); if (this.onsay) this.onsay(SAY[r], q.c);
      }
      z = Math.max(4.1, z-.3); this.shot(v(rnd(-.2, .2), 1.55, z), v(0, 1.5, 1.6), 34, 2.2); const n = i === path.length-1 ? 1+(ti > 1 ? 1 : 0) : 1; for (let j = 0; j < n; j++) { await this.wait(.34); if (this.skipping) return; await this.beat(c, .75+.14*i+j*.12); if (this.skipping) return; } await this.wait(.26); if (this.skipping) return;
    }
    // 開く直前：光があふれ、ふるえが大きくなり、いっしゅん静まりかえる
    const d = .7+ti*.14, q = RCOL[best]; snd('rise', d); snd('crackle'); this.shot(v(0, 1.52, Math.max(3.9, z-.5)), v(0, 1.5, 1.6), 32, 1.6); f.every(d, (k, dt) => { if (Math.random() < dt*(26+ti*8)) { const e = this.col(best); f.burst(P, {n: 2, c: e.c, c2: e.l, speed: .1, r: 1.6, size: .16, life: .45, to: P, kind: 1}); } }); let nx = 0;
    await this.tween(d, k => { c.hot = .3+k*1.1; c.gap = k; c.up.position.y = k*k*.16; c.mat.u.uFlash.value = k*k*.2; c.mat.u.uFlashC.value.set(q.l); this.spot.position.copy(P).z += .9; this.spot.color.set(q.c); this.spot.intensity = k*22; if (k > nx) { nx += .22; const e = this.col(best); f.rays(P, e.c, e.l, 1.3+k*1.5, .5, {k: .8}); f.shake(.02+k*.04); } }, 'lin'); if (this.skipping) return;
    this.spot.intensity = 0; c.hot = 0; c.mat.u.uFlash.value = 0; this.black = .5; await this.wait(ti > 1 ? .34 : .14); this.black = 0;
  }
  async ten() {
    const f = this.fx, n = this.res.length, wide = this.a > .95, col = wide ? 5 : 3, rows = Math.ceil(n/col), sx = wide ? .92 : .84, sy = wide ? .95 : .82, cs = [];
    this.shot(v(.95, 1.75, 6.4), v(0, 1.5, 0), 40, 3, true); await this.wait(.2); this.shot(v(-.6, 1.3, 4.4), v(0, 1.25, 0), 40, 2); await this.crank(2, 1.1); this.agit = .016; if (this.skipping) return; this.dimT = .5; this.shot(v(0, 1.7, 7.4), v(0, 1.55, 1.2), 40, 2.6); if (this.onsay) this.onsay('10連ガチャ！');
    const ps = this.res.map((r, i) => { const row = Math.floor(i/col), m = Math.min(col, n-row*col); return v((i%col-(m-1)/2)*sx, 1.6+((rows-1)/2-row)*sy, 1.9); }); const jobs = [];
    for (let i = 0; i < n; i++) {
      const r = this.res[i].r, t = RARITY.indexOf(r), hide = i === this.best && t > 2 ? 'SR' : r, c = this.capsule(hide, .1); cs.push(c); c.ph = i; c.g.position.set(0, .42, .6); snd('drop'); const a = v(0, .42, .6), b = ps[i];
      jobs.push(this.tween(.62, k => { c.g.position.lerpVectors(a, b, k); c.g.position.z += Math.sin(k*Math.PI)*1.1; c.g.position.y += Math.sin(k*Math.PI)*.35; c.s = lerp(.1, .27, k); c.g.rotation.x = (1-k)*8; }, 'out').then(() => { c.home = b; c.float = true; if (t > 1 && !this.skipping) { snd('up', 2); c.pulse = 1; f.ring(b, RCOL[hide].c, RCOL[hide].l, .8, .5, {face: true}); } })); await this.wait(.11); if (this.skipping) return;
    }
    this.agit = 0; await Promise.all(jobs); await this.wait(.35); if (this.skipping) return; if (this.onsay) this.onsay('');
    const left = this.res.map((_, i) => i).filter(i => i !== this.best).sort((a, b) => RARITY.indexOf(this.res[a].r)-RARITY.indexOf(this.res[b].r) || a-b);
    for (const i of left) { const c = cs[i], r = this.res[i].r, t = RARITY.indexOf(r), q = RCOL[r]; if (t > 1) { await this.beat(c, .8); await this.wait(.2); if (this.skipping) return; } snd('pop'); if (t > 1) snd('get', t); this.pop(c, r, .35+t*.12); this.icon(i, ps[i]); if (t > 1) { f.flash(q.l, .15); f.shake(.06); } await this.wait(t > 1 ? .45 : .14); if (this.skipping) return; }
    await this.wait(.4); if (this.skipping) return; const c = cs[this.best], a = c.home.clone(); c.float = false; this.dimT = .12; for (const s of this.icons || []) this.tween(.4, k => { s.material.opacity = 1-k; }); this.shot(v(0, 1.62, 5.3), v(0, 1.5, 1.6), 34, 2.6);
    await this.tween(.6, k => { c.g.position.lerpVectors(a, v(0, 1.5, 1.9), k); c.s = lerp(.27, .36, k); }); if (this.skipping) return; c.home = v(0, 1.5, 1.9); c.float = true; const ti = RARITY.indexOf(this.res[this.best].r); await this.tease(c, ti > 2 ? this.path(ti).filter(x => RARITY.indexOf(x) > 1) : [this.res[this.best].r]);
  }
  pop(c, r, k) { const f = this.fx, p = c.g.position.clone(), q = this.col(r); f.ring(p, q.c, q.l, 1.6*k+.3, .4, {face: true}); f.glow(p, q.c, q.l, 1.4*k, .3); this.many(p, r, {n: 40*k, speed: 6*k, size: .16, life: .6, kind: 1, drag: 2}); this.drop(c); }
  icon(i, p) { const r = this.res[i]; if (!r.icon) return; const m = new THREE.Mesh(new THREE.PlaneGeometry(.72, .72), new THREE.MeshBasicMaterial({transparent: true, depthWrite: false, opacity: 0})); m.position.copy(p); m.renderOrder = 5; this.scene.add(m); (this.icons = this.icons || []).push(m); const set = t => { t.colorSpace = THREE.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true; this.tween(.3, k => { m.material.opacity = Math.min(1, k); m.scale.setScalar(.6+.4*k); }, 'back'); }; if (r.icon instanceof HTMLCanvasElement) set(new THREE.CanvasTexture(r.icon)); else new THREE.TextureLoader().load(r.icon, set, undefined, () => {}); }
  /* ---- 中身 ---- */
  item(i) {
    if (this.items[i]) return this.items[i]; const r = this.res[i]; return this.items[i] = (async () => {
      const g = new THREE.Group(); let o, s = 'w'; if (r.ticket) { const t = new THREE.CanvasTexture(r.ticket); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const e = new THREE.MeshStandardMaterial({color: '#b8862a', metalness: .9, roughness: .3}), m = new THREE.MeshStandardMaterial({map: t, metalness: .25, roughness: .45}); o = new THREE.Mesh(new THREE.BoxGeometry(2, 1, .05), [e, e, e, e, m, m]); s = 't'; }
      else { s = r.id[0]; const H = await load(r.id.slice(0, 3)); this.imat = makeMat({rim: RCOL[r.r].c, rimK: .5}); o = plain(H, ELEM[r.id[3]], this.imat); }
      const b = new THREE.Box3().setFromObject(o), c = b.getCenter(v(0, 0, 0)), z = b.getSize(v(0, 0, 0)); o.position.sub(c); const w = new THREE.Group(); w.add(o); const L = Math.max(z.y, Math.hypot(z.x, z.z)*.82); w.scale.setScalar((s === 'w' ? 2.05 : s === 'b' ? 2.1 : s === 't' ? 1.35 : 1.55)/L); const q = FACE[s] || [0, 0, 0]; w.rotation.set(0, 0, q[2]); g.add(w); g.kind = s; return g;
    })();
  }
  async reveal() {
    const R = this.res[this.best], r = R.r, t = RARITY.indexOf(r), f = this.fx, q = RCOL[r], P = v(0, 1.5, 1.9); let g; try { g = await this.item(this.best); } catch (e) { g = null; } if (!this.live) return; this.shown = true; this.skipping = false; this.black = 0; this.spot.intensity = 0;
    for (const c of [...(this.caps || [])]) { if (c.float && c.home && c.home.distanceTo(P) < .01) { const u = c.up, d = c.dn; this.caps.splice(this.caps.indexOf(c), 1); const uv = v(rnd(-.5, .5), 7, -1.5), dv = v(rnd(-.4, .4), -4, .5); this.tween(1.1, (k, dt) => { u.position.addScaledVector(uv, dt); uv.y -= 9*dt; u.rotation.x -= dt*7; d.position.addScaledVector(dv, dt*2); d.rotation.x += dt*5; c.g.scale.setScalar(c.s*(1-k*k)); }, 'lin').then(() => c.g.removeFromParent()); } else this.drop(c); } for (const s of this.icons || []) s.removeFromParent();
    this.M.visible = t < 1; this.dimT = .55; this.skyC.value.set(q.c); this.rim.color.set(q.l); this.ringM.color.set(q.c).multiplyScalar(2.2); snd('pop'); if (t > 1) snd('boom'); snd('get', t); f.flash(q.l, .26+t*.03); f.shake(.08+t*.04); f.post.rad = .1+t*.03;
    f.glow(P, q.c, q.l, 1.7+t*.2, .45, {flare: true, k: .6}); for (let i = 0; i <= Math.min(3, t); i++) { const e = r === 'SSR' ? {c: RAIN[i*2%6], l: '#fff'} : q; f.after(i*.12, () => f.ring(P, e.c, e.l, 2.6+i*.6, .8, {face: true})); } this.many(P, r, {n: 60+t*44, speed: 5+t*.8, size: .17, life: 1.3, kind: 1, drag: 1.9, grav: 1}); f.sparks(P, 40+t*30, q.l, 7+t, {g: 5});
    const fl = v(0, .01, 1.9); f.pillar(fl, q.c, q.l, .9+t*.08, 7, 1.3, {k: .3+t*.02}); const back = v(0, 1.5, .9), ry = (c, l, s, k) => { const m = f.rays(back, c, l, s, 1e6, {k}); const e = f.list.find(x => x.m === m); e.up = () => { e.kv = .5; }; e.kv = .5; };
    if (r === 'SSR') { ry('#ff5a9a', '#ffe0a0', 2.6, .5); ry('#4ab0ff', '#d0ffe8', 3.2, .4); } else ry(q.c, q.l, 2+t*.24, .22+t*.07); f.magic(fl.clone().setY(.02), q.c, q.l, 1.5+t*.12, 1e6); { const e = f.list[f.list.length-1]; e.up = () => {}; e.kv = .5; }
    this.shot(v(0, 1.75, 6.6), v(0, 1.5, 1.6), 36, 5, true); this.shot(v(0, 1.62, 5.55), v(0, 1.42, 1.6), 36, 2.4);
    if (g) { this.show = {g, t: 0, r}; g.position.copy(P); this.scene.add(g); if (this.imat) { this.imat.u.uFlash.value = 1; this.imat.u.uFlashC.value.set(q.l); } } const at = t; f.every(1e6, (k, dt) => { if (Math.random() < dt*(3+at*3.5)) { const e = this.col(r); f.burst(v(rnd(-1.5, 1.5), rnd(.2, 2.6), 1.9+rnd(-.6, .5)), {n: 1, c: e.c, c2: '#fff', speed: .1, size: rnd(.12, .26), life: 1, kind: 1, up: .3}); } if (at > 2 && Math.random() < dt*20) f.burst(v(rnd(-2.6, 2.6), 4, rnd(.5, 2.8)), {n: 1, c: RAIN[Math.floor(rnd(6))], speed: .4, size: .13, life: 3.4, grav: .7, drag: 1, kind: 3, spin: 6}); });
    if (this.onshow) this.onshow(R); await this.wait(.7);
  }
  showUp(dt) { const s = this.show, k = clamp((s.t += dt)/.75), e = ease.back(k), g = s.g; g.scale.setScalar(Math.max(.001, e)); const y = (1-ease.out(k))*-9; g.rotation.y = g.kind === 't' ? y+Math.sin(s.t*1.1)*.5 : g.kind === 'b' || g.kind === 'h' || g.kind === 's' ? y+Math.sin(s.t*.9)*.75 : y+Math.sin(s.t*1.0)*1.05+.1; g.position.y = 1.5+Math.sin(s.t*1.5)*.04; if (this.imat) this.imat.u.uFlash.value *= Math.exp(-4.5*dt); }
  attach(el) { this.el = el; start(this, el); }
  dispose() { this.live = false; stop(this); this.waits.splice(0); this.tw.splice(0); this.scene.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) for (const m of [].concat(o.material)) { if (m.map) m.map.dispose(); m.dispose(); } }); }
}
