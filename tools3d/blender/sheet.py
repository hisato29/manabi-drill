"""確認用：モデルを並べて撮る（4つ並行）  python sheet.py out.png 幅 id..."""
import sys, os, subprocess
from PIL import Image
def one(res, job):
    from lib import shot; import icons
    for x in job:
        d, e = x.split(':'); icons.build(d); icons.camera(d, res, 16); shot(f'/tmp/s_{d}.png', e)
if sys.argv[1] == '-j': one(int(sys.argv[2]), sys.argv[3:]); os._exit(0)
out, res, ids = sys.argv[1], int(sys.argv[2]), sys.argv[3:]
jobs = [f'{d}:{"fitg"[i % 4]}' for i, d in enumerate(ids)]
for j in jobs:
    if os.path.exists(f'/tmp/s_{j[:-2]}.png'): os.remove(f'/tmp/s_{j[:-2]}.png')
ps = [subprocess.Popen([sys.executable, __file__, '-j', str(res)]+jobs[k::4], env=dict(os.environ, THREADS='1'), stdout=subprocess.DEVNULL) for k in range(4) if jobs[k::4]]
[p.wait() for p in ps]
c = min(6, len(ids)); W = Image.new('RGB', (c*res, -(-len(ids)//c)*res), (16, 20, 36))
for i, d in enumerate(ids):
    p = f'/tmp/s_{d}.png'
    if os.path.exists(p): m = Image.open(p); W.paste(m, (i % c*res, i//c*res), m)
    else: print('なし', d)
W.save(out)
