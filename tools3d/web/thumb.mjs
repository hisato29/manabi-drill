// ガチャの画面に置く、マシンの絵（3d/icon/gacha.webp）を作る： node thumb.mjs （リポジトリを 8123 番で配信しておく）
import {createRequire} from 'module'; import fs from 'fs'; const require = createRequire(import.meta.url); let pw; try { pw = require('playwright'); } catch { pw = require('/opt/node22/lib/node_modules/playwright'); }
const b = await pw.chromium.launch({args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']}), p = await b.newPage({viewport: {width: 330, height: 440}, deviceScaleFactor: 2});
await p.route('**/t.html', r => r.fulfill({contentType: 'text/html', body: '<!doctype html><body style="margin:0"><div id="s" style="width:330px;height:440px"></div>'})); await p.goto('http://localhost:8123/t.html');
const d = await p.evaluate(async () => {
  const G = await import('/game3d.js'); G.core.manual.on = true; const g = new G.Gacha(); await g.init([{r: 'N', id: 'w01f'}], 0); g.scene.children.filter(o => o.isMesh).forEach(o => { o.visible = false; }); g.maxDpr = 2; g.post.vig = 0; g.post.bloom = .7; g.scene.fog = null;
  g.shot(new G.core.V3(1.5, 2.2, 6.2), new G.core.V3(0, 1.5, 0), 31, 3, true); g.attach(document.getElementById('s')); g.agit = .01; for (let i = 0; i < 40; i++) G.core.step(1/60); g.agit = 0; for (let i = 0; i < 90; i++) G.core.step(1/60); G.core.draw(); return G.core.renderer().canvas.toDataURL('image/webp', .86);
}); fs.writeFileSync(process.argv[2], Buffer.from(d.split(',')[1], 'base64')); await b.close();
