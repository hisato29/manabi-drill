// 3D表示の土台：モデルの読みこみ・素材・描画（光のにじみつき）
import * as THREE from 'three';
import {gunzipSync} from 'fflate';
export {THREE};
export const V3 = THREE.Vector3, D2R = Math.PI/180;
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, t) => a+(b-a)*t, rnd = (a = 1, b) => b === undefined ? Math.random()*a : a+Math.random()*(b-a);
export const ease = {lin: t => t, in: t => t*t*t, out: t => 1-(1-t)**3, io: t => t < .5 ? 4*t*t*t : 1-(-2*t+2)**3/2, back: t => { const c = 1.9; return 1+(c+1)*(t-1)**3+c*(t-1)**2; }};
export const ELEM = {   // 属性の色（blender/lib.py と同じ）
  f: {c: '#ff4a22', l: '#ffb45a', d: '#8a1606', g: '#ff8a3a'}, i: {c: '#2f9dff', l: '#bfeaff', d: '#0c3a88', g: '#6cc8ff'},
  t: {c: '#ffc21a', l: '#fff0a0', d: '#8a5c00', g: '#ffe04a'}, g: {c: '#22d070', l: '#b4ffd4', d: '#08582e', g: '#5cf0a0'},
  n: {c: '#8fa4d8', l: '#e4ecff', d: '#2c3860', g: '#b8c8ff'},
};
const EM = {elem: 'c', elemd: 'd', ecloth: 'c', edcloth: 'd', gem: 'c', glow: 'g'}, GLOW = {gem: .75, glow: 2.2, maw: .3, memb: .16, eye: .2};
let BASE = '3d/';
export const setBase = b => { BASE = b; };

/* ---------- 読みこみ ---------- */
const files = new Map();
export function load(name) {
  if (!files.has(name)) files.set(name, fetch(`${BASE}m/${name}.m3`).then(r => { if (!r.ok) throw new Error(name+' '+r.status); return r.arrayBuffer(); }).then(b => {
    const u = gunzipSync(new Uint8Array(b)), n = new DataView(u.buffer, u.byteOffset).getUint32(0, true), H = JSON.parse(new TextDecoder().decode(u.subarray(4, 4+n)));
    H.buf = u.slice(4+n).buffer; return H;
  }).catch(e => { files.delete(name); throw e; }));
  return files.get(name);
}
// 1つのメッシュの頂点データを作る。素材ちがいの部品も、頂点ごとの色・質感にまとめて1回で描く
function geometry(H, e, pal) {
  const n = e.v, b = H.buf, p = new Uint16Array(b, e.p, n*3), o = new Int8Array(b, e.o, n*3), c = new Uint8Array(b, e.c, n*4), m = new Uint8Array(b, e.m, n);
  const pos = new Float32Array(n*3), nor = new Float32Array(n*3), col = new Float32Array(n*3), mre = new Float32Array(n*3), t = new THREE.Color();
  const mats = H.mats.map(([name, r, g, bl, me, ro]) => {
    const k = EM[name]; if (k) { t.set(pal[k]); [r, g, bl] = [t.r, t.g, t.b]; } if (name === 'face') { r = g = bl = .95; }
    return [r, g, bl, me, ro, GLOW[name] || 0, name.startsWith('v')];
  });
  for (let i = 0; i < n; i++) {
    const M = mats[m[i]]; let g = M[5]; for (let k = 0; k < 3; k++) { pos[i*3+k] = e.lo[k]+p[k*n+i]*e.s; nor[i*3+k] = o[k*n+i]/127; const q = c[k*n+i]/255; col[i*3+k] = M[k]*(g > .5 ? 1 : q*q); }
    if (M[6]) g = (1-c[3*n+i]/255)*2.2; mre[i*3] = M[3]; mre[i*3+1] = M[4]; mre[i*3+2] = g;
  }
  const G = new THREE.BufferGeometry(); G.setAttribute('position', new THREE.BufferAttribute(pos, 3)); G.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); G.setAttribute('color', new THREE.BufferAttribute(col, 3)); G.setAttribute('mre', new THREE.BufferAttribute(mre, 3));
  G.setIndex(new THREE.BufferAttribute(n < 65536 ? new Uint16Array(b, e.i, e.t) : new Uint32Array(b, e.i, e.t), 1));
  if (e.j !== undefined) { const j = new Uint8Array(b, e.j, n*4), w = new Uint8Array(b, e.w, n*4), J = new Uint8Array(n*4), W = new Float32Array(n*4); for (let i = 0; i < n; i++) { let s = 0; for (let k = 0; k < 4; k++) s += w[k*n+i]; for (let k = 0; k < 4; k++) { J[i*4+k] = j[k*n+i]; W[i*4+k] = w[k*n+i]/(s || 1); } } G.setAttribute('skinIndex', new THREE.BufferAttribute(J, 4)); G.setAttribute('skinWeight', new THREE.BufferAttribute(W, 4)); }
  return G;
}

/* ---------- 素材：金属・布・光る宝石を1つのシェーダーで。被弾の白光・ふちの光・消滅つき ---------- */
export const NOISE = `float h3(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fbm(vec3 p){return ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;}`;
export const TIME = {value: 0};
export function makeMat(opt = {}) {
  const u = {uTime: TIME, uFlash: {value: 0}, uFlashC: {value: new THREE.Color('#fff')}, uRim: {value: new THREE.Color(opt.rim || '#5a78c8')}, uRimK: {value: opt.rimK ?? .55}, uDis: {value: 0}, uDisC: {value: new THREE.Color('#ff9a4a')}, uTint: {value: new THREE.Color('#fff')}, uTintK: {value: 0}, uGlow: {value: 1}, uCape: {value: opt.cape ? 1 : 0}, uWind: {value: .3}};
  const m = new THREE.MeshStandardMaterial({vertexColors: true, side: opt.double === false ? THREE.FrontSide : THREE.DoubleSide, envMapIntensity: opt.env ?? 1, envMap: renderer().env}); m.u = u;   // envMap を直接わたさないと、素材ごとの映りこみの強さがきかない
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
      attribute vec3 mre; varying vec3 vMre; varying vec3 vOP; uniform float uTime,uCape,uWind;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
      vMre=mre; vOP=position; if(uCape>.5){ float k=clamp((1.4-position.y)/1.1,0.,1.); k*=k; transformed.z-=k*(uWind*.55+.09*sin(uTime*2.6+position.x*5.+position.y*4.)*(.5+uWind)); transformed.x+=k*.06*sin(uTime*1.9+position.y*3.); transformed.y+=k*uWind*.12; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
      varying vec3 vMre; varying vec3 vOP; uniform float uTime,uFlash,uRimK,uDis,uTintK,uGlow; uniform vec3 uFlashC,uRim,uDisC,uTint; ${NOISE}`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vMre.y;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vMre.x;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      diffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintK); float dz=0.; if(uDis>0.){ float nn=fbm(vOP*7.)*.72+clamp(vOP.y*.14,0.,.3); if(nn<uDis) discard; dz=smoothstep(.1,0.,nn-uDis); }`)
      .replace('#include <emissivemap_fragment>', `totalEmissiveRadiance+=vColor.rgb*vMre.z*uGlow+uDisC*dz*4.; { float fr=pow(1.-abs(dot(normalize(vNormal),normalize(vViewPosition))),3.); totalEmissiveRadiance+=uRim*fr*uRimK; totalEmissiveRadiance=mix(totalEmissiveRadiance,uFlashC*1.5,uFlash); }`);
  };
  m.customProgramCacheKey = () => 'uber'; return m;
}

/* ---------- モデルを組み立てる ---------- */
export class Model {
  constructor(H, pal, mat) {
    this.group = new THREE.Group(); this.mat = mat; this.pal = pal; this.bones = {}; this.rest = {}; this.meshes = {}; this.owned = [];
    const bs = H.bones.map(([n]) => { const b = new THREE.Bone(); b.name = n; this.bones[n] = b; return b; });
    H.bones.forEach(([n, p, x, y, z], i) => { const w = new V3(x, y, z); this.rest[n] = w; if (p === null) { bs[i].position.copy(w); this.group.add(bs[i]); } else { const q = H.bones[p]; bs[i].position.set(x-q[2], y-q[3], z-q[4]); bs[p].add(bs[i]); } });
    this.group.updateMatrixWorld(true); this.skeleton = bs.length ? new THREE.Skeleton(bs) : null;
    for (const e of H.meshes) {
      if (e.j !== undefined) { const m = new THREE.SkinnedMesh(geometry(H, e, pal), mat); m.bind(this.skeleton, new THREE.Matrix4()); m.frustumCulled = false; this.group.add(m); this.meshes[e.n] = m; this.owned.push(m); }
      else if (e.n.startsWith('P_')) this.fix(H, e, e.n.slice(2).replace(/\.\d+$/, ''), pal);
      else this.meshes[e.n] = new THREE.Mesh(geometry(H, e, pal), mat);
    }
    this.shadow();
  }
  fix(H, e, bone, pal, mat) { const b = this.bones[bone], m = new THREE.Mesh(geometry(H, e, pal), mat || this.mat); if (!b) return null; m.position.copy(this.rest[bone]).negate(); b.add(m); this.owned.push(m); m.castShadow = m.receiveShadow = true; m.frustumCulled = false; return m; }
  shadow() { this.group.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } }); }
  bonePos(n, out = new V3()) { return (this.bones[n] || this.group).getWorldPosition(out); }
  dispose() { this.group.traverse(o => { if (o.geometry) o.geometry.dispose(); }); this.group.removeFromParent(); if (this.skeleton) this.skeleton.dispose(); }
}
export function plain(H, pal, mat) { const g = new THREE.Group(), o = {}; for (const e of H.meshes) { const m = new THREE.Mesh(geometry(H, e, pal), mat); m.name = e.n; m.castShadow = m.receiveShadow = true; g.add(m); o[e.n] = m; } g.parts = o; return g; }

/* ---------- 描画 ---------- */
const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)), qs = new THREE.Scene(), qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); qs.add(quad); quad.frustumCulled = false;
const VS = 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const sm = (fs, u) => new THREE.ShaderMaterial({vertexShader: VS, fragmentShader: fs, uniforms: u, depthTest: false, depthWrite: false, toneMapped: false});
let R = null;
export function supported() { try { const c = document.createElement('canvas'); return !!c.getContext('webgl2') && !!window.WebAssembly; } catch (e) { return false; } }
export function renderer() {
  if (R) return R;
  const r = new THREE.WebGLRenderer({antialias: false, alpha: true, powerPreference: 'high-performance'}); r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.setClearColor(0, 0); r.toneMapping = THREE.NoToneMapping; r.info.autoReset = true;
  const env = envMap(r); R = {r, env, canvas: r.domElement, stage: null, q: 1, w: 0, h: 0, t: 0, slow: 0}; R.canvas.className = 'g3-canvas'; R.canvas.setAttribute('aria-hidden', 'true');
  const o = {type: THREE.HalfFloatType, depthBuffer: false}; R.main = new THREE.WebGLRenderTarget(4, 4, {type: THREE.HalfFloatType, samples: 4}); R.b = [0, 1, 2, 3].map(() => new THREE.WebGLRenderTarget(4, 4, o));
  R.bright = sm('varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=vec3(0);float a=0.;for(int i=0;i<4;i++){vec2 o=vec2(float(i%2)*2.-1.,float(i/2)*2.-1.);vec4 s=min(texture2D(t,v+o*d),vec4(8.));c+=s.rgb;}c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(.75,1.7,l),1.);}', {t: {value: null}, d: {value: new THREE.Vector2()}});
  R.blur = sm('varying vec2 v;uniform sampler2D t;uniform vec2 d;void main(){vec3 c=texture2D(t,v).rgb*.227;c+=(texture2D(t,v+d*1.385).rgb+texture2D(t,v-d*1.385).rgb)*.316;c+=(texture2D(t,v+d*3.231).rgb+texture2D(t,v-d*3.231).rgb)*.0703;gl_FragColor=vec4(c,1.);}', {t: {value: null}, d: {value: new THREE.Vector2()}});
  R.out = sm(`varying vec2 v;uniform sampler2D t,b1,b2;uniform float bloom,vig,rad,white,sat;uniform vec3 wc;uniform vec2 ctr;
    vec3 tm(vec3 c){vec3 h=.62+.38*(1.-exp(-(c-.62)/.62));return mix(c,h,step(.62,c));}
    void main(){vec4 s=texture2D(t,v);vec3 c=s.rgb;if(rad>.001){vec2 d=(ctr-v)*rad;for(int i=1;i<7;i++)c+=texture2D(t,v+d*float(i)/6.).rgb;c/=7.;}
    vec3 g=texture2D(b1,v).rgb*.55+texture2D(b2,v).rgb*.75;c+=g*bloom;float a=max(s.a,clamp(max(g.r,max(g.g,g.b))*bloom,0.,1.));vec2 q=v-.5;c*=1.-vig*smoothstep(.16,.75,dot(q,q)*1.6);
    c=mix(c,wc*1.1,white);c=tm(c);float l=dot(c,vec3(.3,.6,.1));c=mix(vec3(l),c,sat);c=mix(c*12.92,1.055*pow(max(c,vec3(0)),vec3(1./2.4))-.055,step(.0031308,c));gl_FragColor=vec4(c*(vig>0.?1.:a/max(a,.001)),vig>0.?1.:a);}`,
    {t: {value: null}, b1: {value: null}, b2: {value: null}, bloom: {value: .9}, vig: {value: 0}, rad: {value: 0}, white: {value: 0}, wc: {value: new THREE.Color('#fff')}, sat: {value: 1.08}, ctr: {value: new THREE.Vector2(.5, .5)}});
  R.canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); R.lost = true; if (R.stage && R.stage.onlost) R.stage.onlost(); });
  R.canvas.addEventListener('webglcontextrestored', () => { R.lost = false; });
  return R;
}
function envMap(r) {   // 金属にうつりこむ、夜空と光の板
  const s = new THREE.Scene(), g = new THREE.SphereGeometry(10, 32, 16); s.add(new THREE.Mesh(g, new THREE.ShaderMaterial({side: THREE.BackSide, vertexShader: 'varying vec3 p;void main(){p=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float y=p.y;vec3 c=mix(vec3(.02,.025,.05),vec3(.10,.12,.2),smoothstep(-.4,.05,y));c=mix(c,vec3(.62,.72,.98),smoothstep(.0,.9,y));gl_FragColor=vec4(c,1.);}'})));
  const pl = (x, y, z, w, h, k, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({color: new THREE.Color(c).multiplyScalar(k), side: THREE.DoubleSide})); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  pl(-5, 5, 5, 4, 5, 9, '#fff2dc'); pl(6, 3, 4, 2, 6, 5, '#a8c4ff'); pl(3, 4, -6, 4, 3, 8, '#c8dcff'); pl(-6, 1, -4, 2, 5, 4, '#ffb890'); pl(0, 8, 0, 6, 6, 3, '#dfe8ff');
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, .02).texture; p.dispose(); return t;
}
function pass(mat, target) { quad.material = mat; R.r.setRenderTarget(target); R.r.render(qs, qc); }
export function draw() {
  const S = R.stage; if (!S || R.lost) return; const el = R.canvas.parentElement; if (!el) return;
  const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; const dpr = Math.min(window.devicePixelRatio || 1, S.maxDpr || 1.75)*R.q, W = Math.max(8, Math.round(w*dpr)), Hh = Math.max(8, Math.round(h*dpr));
  if (W !== R.w || Hh !== R.h) { R.w = W; R.h = Hh; R.r.setPixelRatio(1); R.r.setSize(W, Hh, false); R.main.setSize(W, Hh); R.b.forEach((b, i) => b.setSize(Math.max(2, W >> (i < 2 ? 2 : 4)), Math.max(2, Hh >> (i < 2 ? 2 : 4)))); }
  S.camera.aspect = w/h; if (S.fit) S.fit(w, h); S.camera.updateProjectionMatrix(); S.scene.environment = R.env;
  R.r.setRenderTarget(R.main); R.r.clear(); R.r.render(S.scene, S.camera);
  const B = R.b; R.bright.uniforms.t.value = R.main.texture; R.bright.uniforms.d.value.set(1/W, 1/Hh); pass(R.bright, B[0]);
  const bl = (a, b, k) => { R.blur.uniforms.t.value = a.texture; R.blur.uniforms.d.value.set(k/b.width, 0); pass(R.blur, b); R.blur.uniforms.t.value = b.texture; R.blur.uniforms.d.value.set(0, k/b.height); };
  bl(B[0], B[1], 1); pass(R.blur, B[0]); bl(B[0], B[3], 1); pass(R.blur, B[2]); bl(B[2], B[3], 1.6); pass(R.blur, B[2]);
  const u = R.out.uniforms, p = S.post || {}; u.t.value = R.main.texture; u.b1.value = B[0].texture; u.b2.value = B[2].texture; u.bloom.value = p.bloom ?? .9; u.vig.value = p.vig ?? 0; u.rad.value = p.rad || 0; u.white.value = p.white || 0; if (p.wc) u.wc.value.set(p.wc); if (p.ctr) u.ctr.value.copy(p.ctr);
  pass(R.out, null);
}
let last = 0, raf = 0;
function loop(now) {
  raf = requestAnimationFrame(loop); const S = R.stage; if (!S || document.hidden) { last = now; return; } if (!R.canvas.isConnected) { stop(S); return; }
  const real = (now-last)/1000; last = now; const dt = Math.min(.05, real);
  if (real > 0 && real < .5) { R.slow = R.slow*.95+real*.05; if (R.slow > 1/33 && R.q > .5 && now-(R.qt || 0) > 1500) { R.q *= .82; R.qt = now; } }   // 重い端末では細かさを自動で下げる
  step(dt); draw();
}
export function step(dt) { TIME.value += dt; R.stage.update(dt); }
export const manual = {on: false};   // 動作確認用：自動で動かさず1コマずつ進める
export function start(S, el) { renderer(); R.stage = S; el.appendChild(R.canvas); R.w = 0; if (!raf && !manual.on) { last = performance.now(); R.slow = 1/60; raf = requestAnimationFrame(loop); } }
export function stop(S) { if (!R || (S && R.stage !== S)) return; R.stage = null; cancelAnimationFrame(raf); raf = 0; R.canvas.remove(); }
export const current = () => R && R.stage;
