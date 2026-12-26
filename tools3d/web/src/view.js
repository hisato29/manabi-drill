// 主人公のステータス画面：指でまわせる3Dの主人公
import {THREE, V3, ELEM, makeMat, start, stop, clamp, D2R} from './core.js';
import {makeHero} from './actors.js';
import {FX} from './fx.js';
export class HeroView {
  constructor() { this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(30, 1, .1, 30); this.post = {bloom: .8, vig: 0}; this.maxDpr = 2; this.ry = -.35; this.vy = 0; this.idle = 9; this.key = ''; }
  async init() {
    const S = this.scene; S.add(new THREE.HemisphereLight('#aab8f0', '#2a2038', .7)); const k = new THREE.DirectionalLight('#fff0dc', 2.4); k.position.set(-2.5, 4, 4); k.castShadow = true; k.shadow.mapSize.set(512, 512); Object.assign(k.shadow.camera, {left: -1.6, right: 1.6, top: 2.4, bottom: -1, near: .5, far: 10}); k.shadow.normalBias = .03; S.add(k);
    this.rim = new THREE.DirectionalLight('#7a96ff', 3); this.rim.position.set(3, 3, -4); S.add(this.rim); const d = new THREE.Mesh(new THREE.CylinderGeometry(.8, .88, .1, 48), new THREE.MeshStandardMaterial({color: '#20264a', roughness: .3, metalness: .7})); d.position.y = -.05; d.receiveShadow = true; S.add(d);
    this.ring = new THREE.Mesh(new THREE.TorusGeometry(.76, .012, 6, 64).rotateX(Math.PI/2), new THREE.MeshBasicMaterial({color: '#7a96ff'})); S.add(this.ring); this.fx = new FX(S, this.camera); return this;
  }
  async wear(eq) {
    const key = JSON.stringify(eq); if (key === this.key) return; this.key = key; const H = await makeHero(eq); if (key !== this.key) { H.m.dispose(); return; } const old = this.H; if (old) old.m.dispose(); this.H = H; H.base = 'stand'; H.set('stand'); this.scene.add(H.group);
    const c = ELEM[H.elem]; this.rim.color.set(c.c); this.ring.material.color.set(c.c).multiplyScalar(1.8); if (old) { this.fx.pillar(new V3(0, 0, 0), c.c, c.l, .8, 3, .8, {k: .3}); this.fx.burst(new V3(0, .2, 0), {n: 50, c: c.c, c2: c.l, speed: 1, size: .12, life: 1, up: 2.4, r: .5, kind: 1}); }
  }
  drag(dx) { this.ry += dx*.012; this.vy = dx*.012*30; this.idle = 0; }
  update(dt) { this.idle += dt; if (this.idle > .05) { this.ry += this.vy*dt; this.vy *= Math.exp(-3*dt); } if (this.idle > 4 && !this.calm) this.ry += dt*.35; if (this.H) { this.H.group.rotation.y = this.ry; this.H.update(dt); } this.fx.update(dt); this.camera.position.set(0, 1.25, 4.7); this.camera.lookAt(0, .98, 0); this.camera.updateMatrixWorld(); }
  fit(w, h) { const a = w/h; this.camera.fov = 2*Math.atan(Math.tan(15.5*D2R)*Math.max(1, .72/a))/D2R; this.fx.vh = h*2; }
  attach(el) { if (this.el === el && el.querySelector('canvas')) return; this.el = el; start(this, el); }
  pause() { stop(this); }
}
