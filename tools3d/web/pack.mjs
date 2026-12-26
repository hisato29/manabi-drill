// Blender が書き出した GLB を、アプリ用の小さなファイル（.m3）にまとめる： node pack.mjs 出力先 入力.glb...
// 中身は gzip( ヘッダの長さ u32 | JSON | 位置 int16・向き int8・色 u8・素材番号 u8・骨 u8・三角形 u16/u32 )
import {NodeIO} from '@gltf-transform/core'; import {KHRONOS_EXTENSIONS} from '@gltf-transform/extensions';
import {gzipSync} from 'zlib'; import fs from 'fs'; import path from 'path';
const io = new NodeIO().registerExtensions(KHRONOS_EXTENSIONS), [out, ...files] = process.argv.slice(2);
fs.mkdirSync(out, {recursive: true}); let total = 0;
const round = (a, k = 1e4) => a.map(v => Math.round(v * k) / k);
for (const f of files) {
  const doc = await io.read(f), H = {mats: [], bones: [], meshes: []}, bufs = []; let off = 0;
  const push = a => { const pad = (4 - off % 4) % 4; if (pad) { bufs.push(Buffer.alloc(pad)); off += pad; } const o = off; bufs.push(Buffer.from(a.buffer, a.byteOffset, a.byteLength)); off += a.byteLength; return o; };
  const mi = new Map(); const matId = m => { if (!mi.has(m)) { mi.set(m, H.mats.length); H.mats.push([m.getName(), ...round([...m.getBaseColorFactor().slice(0, 3), m.getMetallicFactor(), m.getRoughnessFactor()])]); } return mi.get(m); };
  const skin = doc.getRoot().listSkins()[0], joints = skin ? skin.listJoints() : [];
  for (const j of joints) { let p = null; for (const q of joints) if (q.listChildren().includes(j)) p = joints.indexOf(q); H.bones.push([j.getName(), p, ...round(j.getWorldTranslation())]); }
  for (const n of doc.getRoot().listNodes()) {
    const m = n.getMesh(); if (!m) continue;
    const P = [], N = [], C = [], M = [], J = [], W = [], I = []; let base = 0; const sk = !!n.getSkin(), jl = sk ? n.getSkin().listJoints().map(j => joints.indexOf(j)) : null, seen = new Map();
    for (const p of m.listPrimitives()) {
      const g = s => p.getAttribute(s), pa = g('POSITION'), na = g('NORMAL'), ca = g('COLOR_0'), ja = g('JOINTS_0'), wa = g('WEIGHTS_0'), id = matId(p.getMaterial()), map = [];
      for (let i = 0; i < pa.getCount(); i++) {
        const a = pa.getElement(i, []), b = na.getElement(i, []), c = ca ? ca.getElement(i, []) : [1, 1, 1, 1]; if (c.length < 4) c.push(1);
        const cq = c.map((v, k) => k < 3 ? Math.round(255 * Math.sqrt(Math.min(1, Math.max(0, v)))) : Math.round(255 * v)), nq = b.map(v => Math.round(v * 40)), key = [...round(a), ...nq, ...cq.map(v => v >> 2), id].join();
        if (seen.has(key)) { map.push(seen.get(key)); continue; } seen.set(key, base); map.push(base++);
        P.push(...a); N.push(...b.map(v => Math.round(v * 40) / 40 * 127)); C.push(...cq); M.push(id);
        if (sk) { const j = ja.getElement(i, []), w = wa.getElement(i, []); J.push(...j.map((v, k) => w[k] > 0 ? jl[v] : 0)); W.push(...w.map(v => Math.round(v * 255))); }
      }
      const ix = p.getIndices().getArray(); for (let i = 0; i < ix.length; i += 3) { const t = [map[ix[i]], map[ix[i + 1]], map[ix[i + 2]]]; if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) I.push(...t); }
    }
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9]; P.forEach((v, i) => { lo[i % 3] = Math.min(lo[i % 3], v); hi[i % 3] = Math.max(hi[i % 3], v); });
    const s = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2], 1e-6) / 65535, col = (a, k, T) => { const o = new T(a.length), n = a.length / k; for (let c = 0; c < k; c++) for (let i = 0; i < n; i++) o[c * n + i] = a[i * k + c]; return o; }; // 成分ごとに並べると圧縮がきく
    const e = {n: n.getName(), v: base, t: I.length, lo: round(lo, 1e6), s};
    e.p = push(col(P.map((v, i) => Math.round((v - lo[i % 3]) / s)), 3, Uint16Array)); e.o = push(col(N.map(Math.round), 3, Int8Array)); e.c = push(col(C, 4, Uint8Array)); e.m = push(Uint8Array.from(M)); e.i = push(base < 65536 ? Uint16Array.from(I) : Uint32Array.from(I));
    if (sk) { e.j = push(col(J, 4, Uint8Array)); e.w = push(col(W, 4, Uint8Array)); }
    H.meshes.push(e);
  }
  let js = Buffer.from(JSON.stringify(H)); js = Buffer.concat([js, Buffer.alloc((4 - js.length % 4) % 4, 32)]); const len = Buffer.alloc(4); len.writeUInt32LE(js.length);
  const z = gzipSync(Buffer.concat([len, js, ...bufs]), {level: 9}); fs.writeFileSync(path.join(out, path.basename(f, '.glb') + '.m3'), z); total += z.length;
  if (files.length < 20) console.log(path.basename(f), (z.length / 1024).toFixed(0) + 'KB', H.meshes.reduce((a, m) => a + m.t / 3, 0) + '三角形', H.meshes.length + '個');
}
console.log(files.length, '個', (total / 1048576).toFixed(2) + 'MB');
