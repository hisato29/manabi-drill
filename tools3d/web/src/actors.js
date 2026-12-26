// 主人公・ボスの体の動き（ポーズをつないで動かす）
import {THREE, V3, D2R, ELEM, Model, makeMat, load, clamp, lerp, ease, TIME} from './core.js';

/* ---------- ポーズ：骨ごとの角度（度）。x＝前後（マイナスで前へ）, y＝ひねり, z＝左右 ---------- */
export class Actor {
  constructor(model) { this.m = model; this.group = model.group; this.cur = {}; this.from = {}; this.q = []; this.t = 0; this.root = {y: 0}; this.idleK = 1; this.poses = {}; this.time = Math.random()*9; this.base = 'ready'; for (const n in model.bones) this.cur[n] = [0, 0, 0]; }
  pose(n) { return typeof n === 'string' ? this.poses[n] || {} : n; }
  set(n) { const p = this.pose(n); for (const b in this.cur) this.cur[b] = [...(p[b] || [0, 0, 0])]; this.root.y = p._y || 0; this.q = []; }
  // clip([['構え', 秒, なめらかさ], ...])
  clip(list) { this.q = list.map(([p, d, e]) => ({p: this.pose(p), d, e: ease[e || 'io']})); this._next(); }
  _next() { this.t = 0; this.from = {}; for (const b in this.cur) this.from[b] = [...this.cur[b]]; this.fromY = this.root.y; }
  back(d = .35) { this.clip([[this.base, d]]); }
  update(dt) {
    this.time += dt; const s = this.q[0];
    if (s) { this.t += dt; const k = s.e(clamp(this.t/s.d)); for (const b in this.cur) { const a = this.from[b], c = s.p[b] || [0, 0, 0]; for (let i = 0; i < 3; i++) this.cur[b][i] = lerp(a[i], c[i], k); } this.root.y = lerp(this.fromY, s.p._y || 0, k); if (this.t >= s.d) { this.q.shift(); if (this.q.length) this._next(); } }
    const B = this.m.bones, add = this.idle ? this.idle(this.time, this.idleK) : {};
    for (const b in this.cur) { const c = this.cur[b], a = add[b]; B[b].rotation.set((c[0]+(a ? a[0] : 0))*D2R, (c[1]+(a ? a[1] : 0))*D2R, (c[2]+(a ? a[2] : 0))*D2R); }
    const r = B[this.hip]; if (r) r.position.y = this.m.rest[this.hip].y+this.root.y+(add._y || 0);
  }
}
const mirror = p => { const o = {}; for (const k in p) { if (k.endsWith('*')) { const b = k.slice(0, -1), [x, y, z] = p[k]; o[b+'L'] = [x, y, z]; o[b+'R'] = [x, -y, -z]; } else o[k] = p[k]; } return o; };
const P = (...a) => mirror(Object.assign({}, ...a));

/* ---------- 主人公 ---------- */
const LEG = {thighL: [-24, 0, 4], shinL: [30, 0, 0], footL: [-6, 0, 0], thighR: [16, 0, -7], shinR: [20, 0, 0], footR: [-30, 0, 0], _y: -.045};
const LUNGE = {thighL: [-58, 0, 5], shinL: [62, 0, 0], footL: [-4, 0, 0], thighR: [38, 0, -6], shinR: [22, 0, 0], footR: [-40, 0, 0], _y: -.17};
const SH = {armL: [-30, 0, 16], foreL: [-82, 25, 0]};
const HP = {
  stand: P({'arm*': [2, 0, 9], 'fore*': [-12, 0, 0], armR: [-6, 0, -14], foreR: [-34, 0, 0], handR: [-14, 0, 0], armL: [-14, 0, 14], foreL: [-58, 14, 0], 'thigh*': [0, 0, 3]}),
  ready: P(LEG, SH, {hips: [6, -24, 0], chest: [6, -10, 0], head: [-8, 30, 0], armR: [-8, 0, -30], foreR: [-62, 0, 0], handR: [16, 0, 0]}),
  wind: P(LEG, SH, {hips: [0, -38, 0], chest: [-10, -32, 0], head: [0, 58, 0], armR: [-168, 0, -22], foreR: [-52, 0, 0], handR: [-18, 0, 0]}),
  cut: P(LUNGE, {hips: [14, 18, 0], chest: [26, 34, 0], head: [-26, -40, 0], armR: [-58, 0, 22], foreR: [-8, 0, 0], handR: [44, 0, 0], armL: [30, 0, 40], foreL: [-50, 0, 0]}),
  wind2: P(LEG, {hips: [6, 30, 0], chest: [10, 44, 0], head: [-6, -56, 0], armR: [-78, 0, 62], foreR: [-62, 0, 0], handR: [0, 0, 0], armL: [-20, 0, 40], foreL: [-60, 0, 0]}),
  cut2: P(LUNGE, {hips: [8, -40, 0], chest: [6, -46, 0], head: [-8, 70, 0], armR: [-84, 0, -64], foreR: [-6, 0, 0], handR: [40, 0, 0], armL: [-40, 0, 20], foreL: [-60, 0, 0]}),
  up: P(LUNGE, {hips: [-6, 8, 0], chest: [-18, 14, 0], head: [6, -10, 0], armR: [-176, 0, 6], foreR: [-10, 0, 0], handR: [26, 0, 0], armL: [20, 0, 46], foreL: [-30, 0, 0]}),
  thrustW: P(LEG, SH, {hips: [4, -50, 0], chest: [4, -30, 0], head: [-4, 74, 0], armR: [44, 0, -16], foreR: [-88, 0, 0], handR: [44, 0, 0]}),
  thrust: P(LUNGE, {hips: [16, 20, 0], chest: [22, 26, 0], head: [-30, -34, 0], armR: [-82, 0, 0], foreR: [-4, 0, 0], handR: [66, 0, 0], armL: [34, 0, 30], foreL: [-40, 0, 0]}),
  castW: P(LEG, {hips: [0, -10, 0], chest: [-8, -8, 0], head: [-14, 16, 0], armR: [-128, 0, -24], foreR: [-34, 0, 0], handR: [38, 0, 0], armL: [-60, 0, 30], foreL: [-60, 0, 0]}),
  cast: P(LUNGE, {hips: [10, 0, 0], chest: [18, 10, 0], head: [-26, -6, 0], armR: [-84, 0, -6], foreR: [-6, 0, 0], handR: [34, 0, 0], armL: [-96, 0, 8], foreL: [-4, 0, 0], handL: [-60, 0, 0]}),
  aim: P(LEG, {hips: [0, -62, 0], chest: [0, -14, 0], head: [0, 72, 0], armL: [-88, 76, 0], foreL: [0, 0, 0], armR: [-86, -28, 0], foreR: [-120, 0, 60], handR: [0, 0, 0]}),
  loose: P(LEG, {hips: [0, -62, 0], chest: [-4, -20, 0], head: [0, 76, 0], armL: [-90, 76, 0], foreL: [0, 0, 0], armR: [-70, -60, -20], foreR: [-100, 0, 40]}),
  xaim: P(LEG, {hips: [2, -20, 0], chest: [4, -6, 0], head: [-4, 24, 0], armR: [-86, 22, 0], foreR: [-4, 0, 0], armL: [-66, -30, 0], foreL: [-30, 0, 0]}),
  xkick: P(LEG, {hips: [-4, -24, 0], chest: [-8, -8, 0], head: [2, 26, 0], armR: [-108, 18, 0], foreR: [-22, 0, 0], armL: [-76, -30, 0], foreL: [-40, 0, 0]}),
  charge: P(LEG, {hips: [10, -6, 0], chest: [14, 0, 0], head: [12, 4, 0], armR: [-62, 0, 16], foreR: [-72, 0, 0], handR: [36, 0, 0], armL: [-6, 0, 34], foreL: [-54, 0, 0], _y: -.13, 'thigh*': [-30, 0, 16], 'shin*': [44, 0, 0], 'foot*': [-14, 0, 0]}),
  release: P(LEG, {hips: [-4, 0, 0], chest: [-14, 0, 0], head: [-14, 0, 0], armR: [-20, 0, -62], foreR: [-20, 0, 0], armL: [-20, 0, 62], foreL: [-20, 0, 0]}),
  guard: P(LEG, {hips: [10, 26, 0], chest: [10, 16, 0], head: [-6, -34, 0], armL: [-74, -18, 0], foreL: [-62, -30, 0], armR: [20, 0, -26], foreR: [-70, 0, 0], handR: [10, 0, 0], _y: -.14, thighL: [-46, 0, 6], shinL: [58, 0, 0], thighR: [20, 0, -8], shinR: [40, 0, 0]}),
  heal: P({hips: [0, 0, 0], chest: [-12, 0, 0], head: [-20, 0, 0], armR: [-30, 0, -34], foreR: [-40, 0, 0], armL: [-140, 0, 24], foreL: [-24, 0, 0], 'thigh*': [0, 0, 5]}),
  hurt: P({hips: [-16, 10, 0], chest: [-20, 24, 6], head: [18, -10, 8], armR: [18, 0, -50], foreR: [-50, 0, 0], armL: [-30, 0, 52], foreL: [-50, 0, 0], thighL: [-34, 0, 4], shinL: [30, 0, 0], thighR: [26, 0, -6], shinR: [30, 0, 0], _y: -.07}),
  down: P({hips: [34, 0, 0], chest: [34, 0, 0], head: [30, 0, 0], armR: [-60, 0, -10], foreR: [-30, 0, 0], handR: [40, 0, 0], armL: [-50, 0, 14], foreL: [-40, 0, 0], thighL: [-118, 0, 6], shinL: [104, 0, 0], thighR: [-36, 0, -4], shinR: [124, 0, 0], footR: [30, 0, 0], _y: -.46}),
  win: P({hips: [0, 0, 0], chest: [-10, 6, 0], head: [-14, 0, 0], armR: [-172, 0, -14], foreR: [-8, 0, 0], handR: [62, 0, 0], armL: [-6, 0, 30], foreL: [-70, 0, -40], thighL: [-6, 0, 6], thighR: [4, 0, -6]}),
};
const BANDHAIR = new Set(['band', 'tiara', 'goggles', 'crown']);   // 頭のまわりに輪がくるそうび
const HIDEHAIR = new Set(['hood', 'bandana', 'helmet', 'knight', 'horned', 'samurai', 'witch']);
const ACC = {amulet: ['chest', [0, 1.3, .155], .34], pendant: ['chest', [0, 1.3, .155], .34], fang: ['chest', [0, 1.3, .155], .36], watch: ['hips', [.12, .93, .13], .34], badge: ['chest', [.085, 1.35, .15], .3], medal: ['chest', [.085, 1.31, .155], .34], ring: ['handL', [.235, .79, .03], .1], orb: ['float', [.46, 1.72, -.16], .62]};
// 輪の高さで髪をしめて、ハチガネや王冠が髪にうまらないようにする
function tieHair(g) {
  const p = g.geometry.attributes.position, S = THREE.MathUtils.smoothstep;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = S(y, 1.635, 1.69)*(1-S(y, 1.75, 1.81)), r = Math.hypot(x/.126, (z+.01)/.139); if (r < .85 || !k) continue;
    const q = 1+k*((.85+.125*(1-Math.exp((.85-r)/.15)))/r-1); p.setX(i, x*q); p.setZ(i, (z+.01)*q-.01);
  }
}
export async function makeHero(eq) {   // eq = {w:{id,e,type}, s, h, b, a}
  const ks = 'wshba'.split('').filter(k => eq[k]), [H, ...gs] = await Promise.all([load('hero'), ...ks.map(k => load(eq[k].id.slice(0, 3)))]);
  const be = eq.b ? ELEM[eq.b.e] : ELEM.i, mat = makeMat({rim: '#7f9cff', rimK: .5}), cm = makeMat({rim: '#7f9cff', rimK: .4, cape: true}); cm.u = Object.assign(cm.u, {uFlash: mat.u.uFlash, uDis: mat.u.uDis, uTint: mat.u.uTint, uTintK: mat.u.uTintK, uRim: mat.u.uRim}); 
  const m = new Model(H, be, mat), a = new Actor(m); a.hip = 'hips'; a.poses = HP; a.mat = mat; a.cape = cm; a.eq = eq; m.group.rotation.order = 'YXZ';
  const put = (n, bone) => { const g = m.meshes[n]; if (!g) return; g.position.copy(m.rest[bone]).negate(); g.frustumCulled = false; m.bones[bone].add(g); };
  const hat = eq.h && eq.h.type; if (hat !== 'knight') put('head', 'head');   // 顔をすっかりおおう かぶと では顔を出さない
  put(HIDEHAIR.has(hat) ? 'lowhair' : 'hair', 'head'); if (BANDHAIR.has(hat) && m.meshes.hair) tieHair(m.meshes.hair);
  for (const n in m.meshes) { if (n.startsWith('c_') && !eq.b) put(n, n.slice(2)); if (n.startsWith('f_')) put(n, n.slice(2)); }
  ks.forEach((k, i) => { const g = eq[k], G = gs[i], pal = ELEM[g.e];
    for (const e of G.meshes) {
      const n = e.n.replace(/\.\d+$/, '');
      if (n === 'cape') { m.fix(G, e, 'chest', pal, cm); continue; }
      if (n !== 'item') { m.fix(G, e, n, pal); continue; }
      const o = new THREE.Group(); const me = m.fix(G, e, 'chest', pal); me.position.set(0, 0, 0); o.add(me);
      if (k === 'w') {
        a.weapon = o; const bow = g.type === 'bow', b = bow ? 'handL' : 'handR'; o.position.set(bow ? .003 : -.003, -.085, .012); m.bones[b].add(o);
        const M = new THREE.Matrix4(); if (bow) M.makeBasis(new V3(0, -1, 0), new V3(0, 0, 1), new V3(-1, 0, 0)); else if (g.type === 'xbow') M.makeBasis(new V3(-1, 0, 0), new V3(0, -1, 0), new V3(0, 0, 1)); else M.makeRotationX(90*D2R).multiply(new THREE.Matrix4().makeRotationY(-90*D2R));
        o.quaternion.setFromRotationMatrix(M); me.geometry.computeBoundingBox(); a.len = me.geometry.boundingBox.max.y;
      } else if (k === 's') { a.shield = o; o.scale.setScalar(.92); m.group.add(o); }
      else if (k === 'a') { const [bn, p, s] = ACC[g.type] || ACC.badge; o.scale.setScalar(s); if (bn === 'float') { a.orb = o; o.position.set(...p); m.group.add(o); } else { o.position.set(p[0]-m.rest[bn].x, p[1]-m.rest[bn].y, p[2]-m.rest[bn].z); m.bones[bn].add(o); } }
    } });
  m.shadow(); a.wtype = eq.w ? eq.w.type : null; a.elem = eq.w ? eq.w.e : 'n';
  a.idle = (t, k) => ({chest: [Math.sin(t*2.1)*1.6*k, 0, 0], head: [Math.sin(t*2.1-.6)*1.2*k, Math.sin(t*.7)*2*k, 0], armR: [Math.sin(t*2.1-.4)*2*k, 0, Math.sin(t*2.1)*-1.2*k], armL: [Math.sin(t*2.1-.3)*2*k, 0, Math.sin(t*2.1)*1.2*k], _y: Math.sin(t*2.1)*.006*k});
  const q = new THREE.Quaternion(), v = new V3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), up = a.update.bind(a); a.sh = {yaw: 72, pitch: 0, k: 0};
  a.update = dt => { up(dt); const back = a.wtype === 'bow';
    if (a.shield) {   // 盾はいつも立てて持つ。ぼうぎょのときは正面へ
      m.group.updateMatrixWorld(true); const s = a.shield;
      if (back) { m.bones.chest.getWorldPosition(v); m.group.worldToLocal(v); q.setFromRotationMatrix(m.bones.chest.matrixWorld); const gq = m.group.getWorldQuaternion(new THREE.Quaternion()).invert(); s.quaternion.copy(gq.multiply(q)).multiply(new THREE.Quaternion().setFromEuler(e.set(-8*D2R, Math.PI, 0))); s.position.copy(v).add(new V3(0, .12, -.2).applyQuaternion(s.quaternion.clone().multiply(new THREE.Quaternion().setFromEuler(e.set(0, Math.PI, 0))))); }
      else { m.bones.foreL.getWorldPosition(v); const h = m.bones.handL.getWorldPosition(new V3()); v.lerp(h, .72); m.group.worldToLocal(v); const yaw = lerp(a.sh.yaw, 4, a.sh.k)*D2R; s.quaternion.setFromEuler(e.set(-4*D2R, yaw, 0)); s.position.copy(v).add(new V3(Math.sin(yaw)*.1, 0, Math.cos(yaw)*.1)); }
    }
    if (a.orb) { a.orb.position.y = 1.72+Math.sin(a.time*1.6)*.05; a.orb.rotation.y += dt*.8; }
  };
  a.set('ready'); a.update(0); return a;
}
export function weaponLine(a, tip, base) {   // 刃先と根もとの世界座標（軌跡用）
  if (!a.weapon) { a.m.bonePos('handR', tip); a.m.bonePos('foreR', base); return; }
  a.weapon.updateWorldMatrix(true, false); tip.set(0, a.len || 1, 0).applyMatrix4(a.weapon.matrixWorld); base.set(0, (a.len || 1)*.3, 0).applyMatrix4(a.weapon.matrixWorld);
}

/* ---------- ボス ---------- */
const HL = {'thigh*': [-14, 0, 6], 'shin*': [24, 0, 0], 'foot*': [-10, 0, 0], _y: -.05};
const WG = {'wing*': [0, 34, 6], 'wing2*': [0, 38, -8]}, WO = {'wing*': [0, -4, 20], 'wing2*': [0, -4, 6]}, WF = {'wing*': [0, -30, -16], 'wing2*': [0, -20, -20]};
const HUMAN = {
  ready: P(HL, WG, {chest: [10, 0, 0], head: [-6, 0, 0], armR: [-14, 0, -16], foreR: [-44, 0, 0], armL: [-20, 0, 18], foreL: [-52, 0, 0]}),
  wind: P(HL, WO, {body: [-4, -22, 0], chest: [-8, -30, 0], head: [4, 40, 0], armR: [-158, 0, -26], foreR: [-46, 0, 0], armL: [-46, 0, 26], foreL: [-50, 0, 0]}),
  hit: P(HL, WF, {body: [14, 16, 0], chest: [32, 34, 0], head: [-30, -30, 0], armR: [-52, 0, 20], foreR: [-10, 0, 0], armL: [30, 0, 40], foreL: [-40, 0, 0], thighL: [-46, 0, 6], shinL: [50, 0, 0], thighR: [26, 0, -6], shinR: [24, 0, 0], _y: -.14}),
  smashW: P(HL, WO, {body: [-8, 0, 0], chest: [-20, 0, 0], head: [-4, 0, 0], 'arm*': [-172, 0, 12], 'fore*': [-40, 0, 0], _y: .02}),
  smash: P(HL, WF, {body: [20, 0, 0], chest: [44, 0, 0], head: [-34, 0, 0], 'arm*': [-64, 0, 4], 'fore*': [-6, 0, 0], 'thigh*': [-50, 0, 14], 'shin*': [58, 0, 0], _y: -.26}),
  charge: P(HL, WO, {chest: [16, 0, 0], head: [10, 0, 0], 'arm*': [-24, 0, 52], 'fore*': [-74, 0, 0], 'thigh*': [-34, 0, 16], 'shin*': [48, 0, 0], _y: -.16}),
  roar: P(HL, WO, {body: [-4, 0, 0], chest: [-20, 0, 0], head: [-26, 0, 0], jaw: [24, 0, 0], 'arm*': [-10, 0, 62], 'fore*': [-34, 0, 0]}),
  guard: P(HL, {'wing*': [0, -52, 0], 'wing2*': [0, -62, 0], chest: [18, 0, 0], head: [14, 0, 0], 'arm*': [-78, -16, 0], 'fore*': [-74, -34, 0], _y: -.14, 'thigh*': [-32, 0, 10], 'shin*': [46, 0, 0]}),
  hurt: P(HL, WO, {body: [-14, 0, 0], chest: [-22, 18, 0], head: [16, -14, 0], armR: [10, 0, -52], foreR: [-46, 0, 0], armL: [-12, 0, 56], foreL: [-46, 0, 0]}),
  die: P(WG, {body: [46, 0, 0], chest: [30, 0, 0], head: [34, 0, 0], 'arm*': [-50, 0, 8], 'fore*': [-26, 0, 0], thighL: [-128, 0, 8], shinL: [100, 0, 0], thighR: [-60, 0, -6], shinR: [130, 0, 0], _y: -.55}),
};
const GHOST = {...HUMAN,
  ready: P({chest: [8, 0, 0], head: [4, 0, 0], armR: [0, 0, 6], foreR: [0, 0, 0], armL: [0, 0, 10]}), wind: P({body: [-8, -30, 0], chest: [-10, -30, 0], head: [6, 40, 0], armR: [-70, 0, -40], foreR: [-40, 0, 0], armL: [-20, 0, 30]}), hit: P({body: [20, 30, 0], chest: [26, 44, 0], head: [-20, -40, 0], armR: [-30, 40, 30], foreR: [10, 0, 0], armL: [30, 0, 40]}),
  smashW: P({body: [-14, 0, 0], chest: [-14, 0, 0], head: [-10, 0, 0], 'arm*': [-90, 0, 30], 'fore*': [-30, 0, 0], _y: .3}), smash: P({body: [24, 0, 0], chest: [24, 0, 0], head: [-30, 0, 0], 'arm*': [-30, 0, 0], 'fore*': [6, 0, 0]}), charge: P({chest: [16, 0, 0], head: [14, 0, 0], 'arm*': [-30, 0, 40], 'fore*': [-30, 0, 0], _y: .12}), roar: P({chest: [-16, 0, 0], head: [-18, 0, 0], 'arm*': [-20, 0, 60], _y: .15}),
  guard: P({chest: [18, 0, 0], head: [16, 0, 0], 'arm*': [-40, -30, -10], 'fore*': [-50, -40, 0]}), hurt: P({body: [-18, 0, 0], chest: [-18, 20, 0], head: [16, -16, 0], 'arm*': [-30, 0, 50]}), die: P({body: [30, 0, 10], chest: [30, 0, 0], head: [30, 0, 0], _y: -.4})};
const OOZE = {ready: {}, wind: P({chest: [-18, -20, 0], head: [-16, 0, 0], armR: [-130, 0, -30], foreR: [-30, 0, 0]}), hit: P({chest: [34, 24, 0], head: [20, 0, 0], armR: [-40, 0, 30], foreR: [20, 0, 0]}), smashW: P({chest: [-22, 0, 0], head: [-26, 0, 0], 'arm*': [-150, 0, 20], _y: .2}), smash: P({chest: [36, 0, 0], head: [30, 0, 0], 'arm*': [-40, 0, 10], _y: -.12}),
  charge: P({chest: [10, 0, 0], head: [14, 0, 0], 'arm*': [-20, 0, 40], _y: -.06}), roar: P({chest: [-16, 0, 0], head: [-22, 0, 0], 'arm*': [-40, 0, 60], _y: .1}), guard: P({chest: [14, 0, 0], head: [30, 0, 0], 'arm*': [-50, -50, -20], _y: -.12}), hurt: P({chest: [-26, 10, 0], head: [-24, 0, 0], 'arm*': [-20, 0, 46]}), die: P({chest: [30, 0, 0], head: [50, 0, 0], _y: -.3})};
const DRAKE = {
  ready: P(WG, {neck: [8, 0, 0], head: [-6, 0, 0], jaw: [4, 0, 0]}), wind: P(WO, {body: [-10, 0, 0], neck: [-30, 0, 0], neck2: [-14, 0, 0], head: [26, 0, 0], jaw: [14, 0, 0]}), hit: P(WF, {body: [12, 0, 0], neck: [52, 0, 0], neck2: [22, 0, 0], head: [-50, 0, 0], jaw: [38, 0, 0], _y: -.08}),
  smashW: P(WO, {body: [-22, 0, 0], chest: [-8, 0, 0], neck: [-34, 0, 0], neck2: [-20, 0, 0], head: [30, 0, 0], jaw: [8, 0, 0], 'arm*': [-30, 0, 6], 'fore*': [-30, 0, 0], _y: .06}), smash: P(WO, {body: [4, 0, 0], neck: [36, 0, 0], neck2: [14, 0, 0], head: [-34, 0, 0], jaw: [44, 0, 0]}),
  charge: P(WO, {neck: [-22, 0, 0], neck2: [-8, 0, 0], head: [30, 0, 0], jaw: [16, 0, 0], _y: -.1}), roar: P(WO, {body: [-10, 0, 0], neck: [-24, 0, 0], neck2: [-10, 0, 0], head: [-14, 0, 0], jaw: [46, 0, 0]}), guard: P({'wing*': [0, -58, -10], 'wing2*': [0, -64, -14], neck: [-26, 0, 0], neck2: [30, 0, 0], head: [22, 0, 0], _y: -.1}),
  hurt: P(WO, {body: [-10, 0, 0], neck: [-26, 24, 0], head: [-16, 10, 0], jaw: [30, 0, 0]}), die: P(WG, {body: [10, 0, 14], neck: [58, 0, 10], neck2: [24, 0, 0], head: [10, 0, 0], jaw: [24, 0, 0], _y: -.4, 'thigh*': [-30, 0, 10], 'shin*': [50, 0, 0], 'arm*': [30, 0, 10]})};
const SETS = {k1: OOZE, k3: GHOST, k6: DRAKE, k7: DRAKE, k9: DRAKE};
const BPAL = {k1: ['#ffd84a', '#fff0a0', '#8a5a00', '#ffe24a'], k2: ['#ffb020', '#ffe08a', '#7a4a00', '#ffc23a'], k3: ['#5ad0ff', '#c8f4ff', '#1a3a8a', '#7ae4ff'], k4: ['#ff4a2a', '#ffb08a', '#7a1408', '#ff6a3a'], k5: ['#3ad8ff', '#c0f6ff', '#0c4a7a', '#5ae6ff'], k6: ['#ffc81a', '#fff0a0', '#7a5a00', '#ffd23a'], k7: ['#ff6a1a', '#ffc08a', '#7a2408', '#ff8a3a'], k8: ['#8a3aff', '#d0a8ff', '#36107a', '#b06aff'], k9: ['#ff7a1a', '#ffd08a', '#7a2400', '#ff9a2a'], k10: ['#ff2a6a', '#ffb0c8', '#6a0a3a', '#ff4a8a']};
export const bossPal = k => { const p = BPAL[k]; return {c: p[0], l: p[1], d: p[2], g: p[3]}; };
export async function makeBoss(k) {
  const H = await load(k), pal = bossPal(k), mat = makeMat({rim: pal.c, rimK: .75}), m = new Model(H, pal, mat), a = new Actor(m); a.hip = 'body'; a.mat = mat; a.pal = pal; a.key = k; a.poses = SETS[k] || HUMAN; m.group.rotation.order = 'YXZ';
  for (const n in m.meshes) if (n === 'P_cape') { const c = makeMat({rim: pal.c, cape: true}); m.meshes[n].material = c; }
  for (const e of H.meshes) if (e.n === 'P_cape') { a.cape = makeMat({rim: pal.c, rimK: .5, cape: true}); for (const x of ['uFlash', 'uDis', 'uTint', 'uTintK', 'uDisC']) a.cape.u[x] = mat.u[x]; m.fix(H, e, 'chest', pal, a.cape); }
  const drake = a.poses === DRAKE, ooze = k === 'k1', ghost = k === 'k3', S = Math.sin;
  a.idle = (t, w) => { const f = S(t*(drake ? 2.2 : 1.7)); const o = {chest: [f*2*w, 0, 0], head: [S(t*1.7-.8)*2*w, S(t*.6)*5*w, 0], neck: [S(t*1.3)*3*w, S(t*.8)*4*w, 0], neck2: [S(t*1.3-.7)*3*w, S(t*.8-.6)*4*w, 0], goat: [S(t*1.9)*5, S(t*1.1)*8, 0], goat2: [S(t*1.9-1)*5, 0, 0], jaw: [Math.max(0, S(t*1.7))*3, 0, 0],
      wingL: [0, f*-5, f*7*w], wingR: [0, f*5, f*-7*w], wing2L: [0, S(t*2.2-.8)*-7, S(t*2.2-.8)*6], wing2R: [0, S(t*2.2-.8)*7, S(t*2.2-.8)*-6], armL: [S(t*1.7-.5)*3*w, 0, f*2*w], armR: [S(t*1.7-.9)*3*w, 0, -f*2*w], _y: f*.012*w};
    for (let i = 1; i < 5; i++) o['tail'+i] = [S(t*1.2-i*.7)*4, S(t*1.5-i*.8)*(9+i*2), 0]; if (ghost) o._y = .1+S(t*1.4)*.07; if (ooze) { o.armL = [S(t*1.5)*8, 0, S(t*1.3)*7]; o.armR = [S(t*1.5+1)*8, 0, -S(t*1.3+1)*7]; o.foreL = [S(t*1.5-.8)*9, 0, 0]; o.foreR = [S(t*1.5+.2)*9, 0, 0]; } return o; };
  if (ooze) { const up = a.update.bind(a); a.update = dt => { up(dt); const s = S(a.time*2.4)*.028+a.root.y*.7; m.bones.body.scale.set(1-s*.6, 1+s, 1-s*.6); }; }
  a.set('ready'); a.update(0); const bb = new THREE.Box3(), box = new THREE.Box3(); m.group.updateMatrixWorld(true); for (const o of m.owned) { if (/wing/.test(o.parent && o.parent.name)) continue; o.geometry.computeBoundingBox(); box.copy(o.geometry.boundingBox); if (!o.isSkinnedMesh) box.applyMatrix4(o.matrixWorld); bb.union(box); }
  a.height = bb.max.y; a.box = bb; return a;
}
