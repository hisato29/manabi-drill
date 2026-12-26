"""ボスを書き出す：python build_boss.py 出力先 [k1 k2 ...]（4つ並行）"""
import sys, os, subprocess
OUT = sys.argv[1]
def work(ids):
    import bosses; globals().update(vars(__import__("lib")))
    from PIL import Image
    for d in ids:
        r, arm, obs = bosses.make(d); export(f'{OUT}/raw/{d}.glb', [arm]+obs); print(d, sum(len(o.data.polygons) for o in obs), 'faces', file=sys.stderr, flush=True)
        for o in obs:
            for m in list(o.modifiers): o.modifiers.remove(m)
            o.parent = None
        e, a = math.radians(8), math.radians(26); dr = Vector((-math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e))); R = dr.to_track_quat('Z', 'Y').to_matrix()
        P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in obs])@np.array(R); lo, hi = P.min(0), P.max(0); c = R@Vector((lo+hi)/2); s = max((hi-lo)[:2])*1.03
        studio(int(os.environ.get('RES', 480)), int(os.environ.get('SPP', 32)), s, dr*12, c); bpy.data.lights['rimE'].color = rgb(r['pal']['c']); shot(f'/tmp/{d}.png'); Image.open(f'/tmp/{d}.png').save(f'{OUT}/icon/{d}.webp', quality=84, method=6)
if sys.argv[2:3] == ['-j']: work(sys.argv[3:]); os._exit(0)
ids = sys.argv[2:] or [f'k{i}' for i in range(1, 11)]
for x in ('raw', 'icon'): os.makedirs(f'{OUT}/{x}', exist_ok=True)
ps = [subprocess.Popen([sys.executable, __file__, OUT, '-j']+ids[k::4], env=dict(os.environ, THREADS='1'), stdout=subprocess.DEVNULL) for k in range(4) if ids[k::4]]
sys.exit(max([p.wait() for p in ps]))
