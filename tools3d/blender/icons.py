"""アイコン撮影：モデルを組み立て、画面いっぱいに入るカメラを置く"""
from lib import *
import weapons
MODS = dict(weapons.ALL)
def hero(d):
    import hero as H, bodies as B
    b = 'b'+d[4:6]; h = d[6:]; r = {'body': [H.body()], 'head': H.head()+(H.lowhair() if h and h[1:] not in ('02','03','06','08','14','17','19','21','22') else H.hair())}
    if h: add(r, MODS[h]())
    add(r, H.boots(), H.clothes() if d == 'hero' else MODS[b]()); return r
for _i in range(1, 23): MODS[f'hero{_i:02d}'] = None
MODS['hero'] = None
try:
    import shields; MODS.update(shields.ALL)
except ImportError: pass
try:
    import heads; MODS.update(heads.ALL)
except ImportError: pass
try:
    import bodies; MODS.update(bodies.ALL)
except ImportError: pass
try:
    import accs; MODS.update(accs.ALL)
except ImportError: pass
def build(d):
    """[(骨の名前, メッシュ)] を返す。骨がないもの（武器・たてなど）は 'item'"""
    reset(); r = hero(d) if d.startswith('hero') else MODS[d]()
    if not isinstance(r, dict): r = {'item': r}
    out = [(k, join(v, k)) for k, v in r.items() if flat([v])]; keep = {o.name for _, o in out}
    for o in list(bpy.data.objects):   # 使わなかった部品を消す
        if o.name not in keep: bpy.data.objects.remove(o)
    return out
VIEW = {'w': (8, 25, 45), 's': (6, 24, 0), 'h': (10, 28, 0), 'b': (6, 26, 0), 'a': (14, 24, 0)}   # 見おろし・横からの角度・傾き
def camera(d, res=256, samples=48):
    el, az, tilt = (4, 24, 0) if d.startswith('hero') else VIEW[d[0]]; obs = [o for o in bpy.data.objects if o.type == 'MESH']
    if d[0] == 'a':   # うでにつける物は、左右を寄せて立てる
        for o in obs:
            if o.name[:4] in ('fore', 'hand'): T(T(o, (-.13 if o.name[4] == 'L' else .13, 0, -.93)), rot=(180, 0, 0) if o.name.startswith('zz') else (0, 0, 0))
            if o.name[:4] in ('shin', 'foot'): T(o, (-.02 if o.name[4] == 'L' else .02, .05 if o.name[4] == 'R' else 0, 0))
    if d[0] == 'b':   # からだは上半身を大きく見せる
        for o in list(obs):
            if o.name[:4] in ('thig', 'shin', 'foot'): obs.remove(o); bpy.data.objects.remove(o)
            elif o.name[:3] in ('arm', 'for'): sgn = 1 if o.name[-1] == 'L' else -1; T(T(T(o, (-.2*sgn, 0, -1.4)), rot=(0, -13*sgn, 0)), (.205*sgn, 0, 1.4))
    if tilt:
        for o in obs: T(o, rot=(0, tilt, 0))
    e, a = math.radians(el), math.radians(-az); dr = Vector((math.sin(a)*math.cos(e), -math.cos(a)*math.cos(e), math.sin(e)))
    r = dr.to_track_quat('Z', 'Y').to_matrix(); P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in obs])@np.array(r)
    lo, hi = P.min(0), P.max(0); c = r@Vector((lo+hi)/2); s = max((hi-lo)[:2])*1.06
    return studio(res, samples, s, dr*5, c)
