// node shoot.mjs out.jpg w h  'JSスクリプト(B,snap)' ; snapで撮ったコマを並べる
import {createRequire} from 'module'; const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
import fs from 'fs'; import {execFileSync} from 'child_process';
const [out, w, h, eq, boss, code] = process.argv.slice(2);
const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}); const p = await b.newPage({viewport: {width: +w, height: +h}});
p.on('console', m => { if (!/GPU stall|Autoplay/.test(m.text())) console.log(m.text().slice(0, 900)); }); p.on('pageerror', e => console.log('ERR', e.stack.slice(0, 700)));
await p.route('**/t.html', r => r.fulfill({contentType: 'text/html', body: `<!doctype html><body style="margin:0;background:#111"><div id="s" style="width:${w}px;height:${h}px"></div>`})); await p.goto('http://localhost:8123/t.html');
const n = await p.evaluate(async ([eq, boss, code]) => {
  const G = await import('/game3d.js?'+Date.now()); window.G = G; G.core.manual.on = true; const el = document.getElementById('s'); window.F = []; const snap = () => { G.core.draw(); F.push(G.core.renderer().canvas.toDataURL('image/jpeg', .85)); };
  const go = async (t, every) => { let k = 0; for (let i = 0; i < t*60; i++) { G.core.step(1/60); for (let j = 0; j < 6; j++) await null; await new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); k += 1/60; if (every && k >= every-1e-6) { k = 0; snap(); } } };
  const Eq = {}; for (const s of eq.split(',').filter(Boolean)) { const [id, type] = s.split(':'); Eq[id[0]] = {id, type, e: id[3]}; } G.setSound(() => false);
  let B = null; if (boss) { B = new G.Battle(); const t = performance.now(); await B.init(Eq, boss); B.attach(el); B.warm(); await go(.3); console.log('load', Math.round(performance.now()-t), 'tris', G.core.renderer().r.info.render.triangles); }
  await (new (Object.getPrototypeOf(async function(){}).constructor)('G', 'B', 'go', 'snap', 'el', 'Eq', code))(G, B, go, snap, el, Eq); return F.length;
}, [eq, boss, code]);
const fr = await p.evaluate(() => F); fs.rmSync('/tmp/fr', {recursive: true, force: true}); fs.mkdirSync('/tmp/fr'); fr.forEach((f, i) => fs.writeFileSync(`/tmp/fr/${String(i).padStart(3, '0')}.jpg`, Buffer.from(f.split(',')[1], 'base64'))); await b.close();
execFileSync('python3', ['-c', `
import sys,glob
from PIL import Image
f=sorted(glob.glob('/tmp/fr/*.jpg'));c=int(sys.argv[2]);ims=[Image.open(x) for x in f]
if ims:
  w,h=ims[0].size;W=Image.new('RGB',(c*w,-(-len(ims)//c)*h))
  for i,m in enumerate(ims):W.paste(m,(i%c*w,i//c*h))
  W.save(sys.argv[1],quality=85)`, out, process.env.COLS || '3']); console.log(n, 'コマ');
