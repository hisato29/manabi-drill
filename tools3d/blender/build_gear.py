"""そうび全部を書き出す：3Dモデル（110個）と、4属性ぶんの画像（440枚）
  python build_gear.py 出力先 [id...]   （4つ並行で動く）"""
import sys, os, subprocess
OUT = sys.argv[1]
def finish(png, webp, e, rare):
    from PIL import Image, ImageFilter
    from lib import ELEM
    m = Image.open(png).convert('RGBA'); a = m.getchannel('A'); W = m.width
    c = tuple(int(ELEM[e]['c'][i:i+2], 16) for i in (1, 3, 5)); k = {'N': .35, 'R': .5, 'SR': .75, 'SSR': .95, 'UR': 1.1, 'LR': 1.2}[rare]
    g = a.resize((W//4, W//4)).filter(ImageFilter.GaussianBlur(W/4*.055)).resize((W, W), Image.BICUBIC).point(lambda v: min(255, int(v*k*.75)))
    h = Image.new('RGBA', (W, W), c+(0,)); h.putalpha(g); h.alpha_composite(m); h.save(webp, quality=82, method=6)
def rare(n): return 'N' if n < 10 else 'R' if n < 16 else 'SR' if n < 19 else 'SSR' if n < 21 else 'UR' if n == 21 else 'LR'
def work(ids):
    from lib import ao, export, shot; import icons
    for d in ids:
        obs = [o for _, o in icons.build(d)]; ao(obs, .12 if d[0] in 'wsa' else .1, .7, .3)
        export(f'{OUT}/raw/{d}.glb', obs); print(d, sum(len(o.data.polygons) for o in obs), file=sys.stderr, flush=True)
        icons.camera(d, 272, 24)
        for e in 'fitg': p = f'/tmp/ic_{d}{e}.png'; shot(p, e); finish(p, f'{OUT}/icon/{d}{e}.webp', e, rare(int(d[1:]))); os.remove(p)
if sys.argv[2:3] == ['-j']: work(sys.argv[3:]); os._exit(0)
ids = sys.argv[2:] or [f'{s}{i:02d}' for i in range(1, 23) for s in 'wshba']
for x in ('raw', 'icon'): os.makedirs(f'{OUT}/{x}', exist_ok=True)
ps = [subprocess.Popen([sys.executable, __file__, OUT, '-j']+ids[k::4], env=dict(os.environ, THREADS='1'), stdout=subprocess.DEVNULL) for k in range(4)]
sys.exit(max([p.wait() for p in ps]))
