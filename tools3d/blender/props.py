"""主人公・闘技場・ガチャマシン・カプセルを書き出す： python props.py 出力先 [hero arena gacha capsule]"""
import sys
from lib import *
import hero as H, shields as S, weapons as W, bosses as BS
def put(d):
    out = [join(v, k) for k, v in d.items() if flat([v])]; keep = {o.name for o in out}
    for o in list(bpy.data.objects):
        if o.name not in keep and o.type == 'MESH': bpy.data.objects.remove(o)
    return out
def hero():
    b = H.body(); b.name = 'S_body'; r = {'head': H.head(), 'hair': H.hair(), 'lowhair': H.lowhair()}
    for k, v in H.clothes().items(): r['c_'+k] = v
    for k, v in H.boots().items(): r['f_'+k] = v
    import bodies as B
    for k, v in lr({}).items(): pass
    obs = put({**r, 'S_body': [b]}); arm = rig('rig', H.J); sk = bpy.data.objects['S_body']
    hd = [o for o in obs if o.name == 'head']; ao(hd, .1, .6, .35); ao([o for o in obs if o not in hd], .1, .6, .35)   # 髪のかげが顔にすじになって出ないよう、頭だけ別に
    skin(sk, arm, H.SEG); return [arm]+obs
def stone(q, col='#7a7488', f=5, a=.02, div=2):
    if div: d = q.modifiers.new('u', 'SUBSURF'); d.subdivision_type = 'SIMPLE'; d.levels = div; bake(q)
    me = q.data; me.materials.clear(); me.materials.append(mat('vcol')); no = [v.normal.copy() for v in me.vertices]; c = np.ones((len(me.vertices), 4), 'f'); base = np.array(rgb(col))
    for i, v in enumerate(me.vertices): s = BS.N(v.co, f); v.co += no[i]*a*s; c[i, :3] = base*(1+.45*s+.3*BS.N(v.co, f*4))
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', c.ravel())
    if div: d = q.modifiers.new('d', 'DECIMATE'); d.ratio = .3; bake(q)
    smooth(q, 40); return q
def arena():
    """丸い石の闘技場。くずれた柱とアーチ、魔法陣、かがり火、遠くの山"""
    o = []; rng = np.random.RandomState(7); g = []
    for ring_, (r0, r1, n) in enumerate(((0, 1.6, 1), (1.65, 3.0, 12), (3.05, 4.5, 18), (4.55, 6.2, 26), (6.25, 8.0, 34))):   # しきつめた石
        for i in range(n):
            if n == 1: q = T(cyl(1.6, .16, 'steel', 32, bevel=.03), (0, 0, -.08))
            else:
                a0, a1 = 2*pi*i/n+.012, 2*pi*(i+1)/n-.012; k = 4; P = [(r0*math.cos(t), r0*math.sin(t)) for t in np.linspace(a0, a1, k)]+[(r1*math.cos(t), r1*math.sin(t)) for t in np.linspace(a1, a0, k)]
                q = T(T(prism(P, .16, 'steel', .025), rot=(-90, 0, 0)), (0, 0, -.08-rng.uniform(0, .035)))
            o.append(stone(q, ['#6f6a80', '#7d7890', '#666278'][rng.randint(3)], 2.5, .012, 0 if n > 1 else 0))
    g += [T(torus(1.5, .018, 'glow', 72, 4, flat=.4), (0, 0, .012)), T(torus(1.15, .012, 'glow', 60, 4, flat=.4), (0, 0, .012)), T(torus(4.52, .02, 'glow', 96, 4, flat=.4), (0, 0, .0))]
    for i in range(12): g.append(T(T(T(S.rune(i, .1), rot=(-90, 0, 0)), (0, 1.32, .012)), rot=(0, 0, 30*i)))
    g += [T(T(rim_(star(3, 1.12, .56), .012, 'glow'), rot=(-90, 0, 0)), (0, 0, .012), (0, 0, a)) for a in (0, 180)][:2]
    o.append(stone(T(cyl(9.6, .5, 'steel', 40, bevel=.05), (0, 0, -.5)), '#4a4658', 1.5, .05, 0))
    fire = []
    for i in range(12):   # 柱
        a = math.radians(30*i+15); r = 7.3; x, y = r*math.cos(a), r*math.sin(a); h = [4.6, 2.2, 4.9, 4.7, 1.3, 4.6, 3.2, 4.8, 4.9, 1.8, 4.6, 2.8][i]; full = h > 4.4
        o.append(stone(T(box(1.0, 1.0, .34, bevel=.04), (x, y, .17), (0, 0, math.degrees(a))), '#6a6478', 3, .03)); prof = [(.4, .3), (.44, .4), (.36, .5), (.33, h*.5), (.32, h-.3)]+([(.42, h-.2), (.46, h)] if full else [])
        c = lathe(prof, 'steel', 14)
        if not full:
            for v in c.data.vertices:
                if v.co.z > h-.5: v.co.z += .45*noise.noise(Vector((v.co.x*3+i, v.co.y*3, 0)))
        o.append(stone(T(c, (x, y, 0)), '#827c94', 3, .035, 1))
        if full: o.append(stone(T(box(.95, .95, .26, bevel=.04), (x, y, h+.12), (0, 0, math.degrees(a))), '#6a6478', 3, .03))
        else:
            for _ in range(4): q = rng.uniform(-1, 1, 2); o.append(stone(T(box(*rng.uniform(.25, .6, 3), bevel=.05), (x*.98+q[0], y*.98+q[1], .12), tuple(rng.uniform(0, 90, 3))), '#736d84', 3, .04, 2))
        if i % 3 == 0:   # かがり火
            fx, fy = 5.9*math.cos(a+.26), 5.9*math.sin(a+.26); o.append([T(lathe([(.09, 0), (.05, .1), (.045, .9), (.1, 1.0), (.28, 1.12), (.34, 1.3), (.3, 1.3), (.2, 1.18)], 'dark', 12, ang=30), (fx, fy, 0)), [T(tube([(.05, 0, .1), (.3, 0, .02), (.36, 0, 0)], .03, 'dark', 6), (fx, fy, 0), (0, 0, q)) for q in (0, 120, 240)]]); fire.append((fx, fy, 1.3))
    for i in (2, 7):   # 残ったアーチ
        a0, a1 = math.radians(30*i+15), math.radians(30*i+45); P = []; 
        for t in np.linspace(0, 1, 9): a = a0+(a1-a0)*t; P.append((7.3*math.cos(a), 7.3*math.sin(a), 5.1+.9*math.sin(pi*t)))
        o.append(stone(tube(P, .34, 'steel', 6, ang=20), '#746e86', 3, .04, 1))
    for i in range(40):   # 遠くのとがった山
        a = 2*pi*i/40+rng.uniform(-.05, .05); r = rng.uniform(17, 27); h = rng.uniform(4, 12); o.append(stone(T(lathe([(rng.uniform(2, 3.6), -4), (1.3, h*.45), (.5, h*.8), (0, h)], 'steel', 7, ang=10), (r*math.cos(a), r*math.sin(a), 0), (rng.uniform(-6, 6), rng.uniform(-6, 6), 0)), '#2c2a40', .8, .5, 1))
    for i in range(14):   # 宙にうかぶ岩
        a = rng.uniform(0, 2*pi); r = rng.uniform(9.5, 14); o.append(stone(T(box(*rng.uniform(.5, 1.6, 3), bevel=.1), (r*math.cos(a), r*math.sin(a), rng.uniform(1, 7)), tuple(rng.uniform(0, 90, 3))), '#4a465c', 2, .1, 2))
    r = put({'arena': o, 'runes': g}); ao([r[0]], .7, .8, .2); return r
def rim_(p, r, m): return rim(p, r, m)
def gacha():
    """ガチャマシン。クランク・ガラス玉・カプセルの出口がある、魔法の宝物庫"""
    d = {}
    oct_ = lambda r, z0, z1, m, r2=None, **k: T(lathe([(r, z0), (r2 or r, z1)], m, 8, bevel=.02, ang=20, **k), rot=(0, 0, 22.5))
    base = [oct_(.86, 0, .14, 'dark'), oct_(.78, .14, .22, 'gold'), oct_(.66, .22, 1.02, 'elemd', .62), oct_(.72, 1.02, 1.12, 'gold'), oct_(.78, 1.12, 1.2, 'dark', .66), T(lathe([(.6, 0), (.52, .06), (.5, .1)], 'gold', 32), (0, 0, 1.2))]
    for i in range(8):
        a = math.radians(45*i+22.5); base += [T(cyl(.045, .8, 'gold', 10), (.665*math.cos(a), .665*math.sin(a), .62)), T(ball(.07, 'gold'), (.72*math.cos(a), .72*math.sin(a), 1.12))]
        base.append(T(tube([(.7, 0, .16), (.9, 0, .12), (.98, 0, .03)], [.08, .06, .02], 'gold', 8, curve=4), rot=(0, 0, 45*i+22.5)))
    y = -.61
    base += [T(prism(S.half([(0, .19), (.15, .17), (.2, .02), (.18, -.15), (0, -.17)]), .08, 'gold', .015), (0, y, .42)), T(prism(S.half([(0, .13), (.1, .12), (.14, .0), (.13, -.1), (0, -.11)]), .1, 'ink', .01), (0, y-.01, .42)), tube([(-.17, y-.06, .3), (-.12, y-.22, .27), (.12, y-.22, .27), (.17, y-.06, .3)], .025, 'gold', 8, curve=4), T(prism(S.half([(0, .1), (.16, .08), (.14, -.08), (0, -.1)]), .03, 'dark', .008), (0, y-.12, .27), (90, 0, 0))]
    base += [T(T(lathe([(.19, 0), (.18, .04), (.12, .06)], 'gold', 24, ang=30), rot=(90, 0, 0)), (0, y-.0, .8)), T(torus(.155, .008, 'glow', 32, 6), (0, y-.05, .8), (90, 0, 0)), [T(T(S.rune(i, .05), (0, -.6, 0)), (0, 0, z), (0, 0, q)) for i, (q, z) in enumerate(((45, .75), (45, .5), (-45, .75), (-45, .5), (90, .62), (-90, .62)))], [T(T(gem(.05), (0, -.61, .95)), rot=(0, 0, q)) for q in (45, -45, 90, -90, 180)]]
    base += [T(o, (.42*s, -.42, 1.12), (0, 0, 20*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(6, .85, .11, 'gold', 70, 12, .03)+T(wingplate(4, .5, .08, 'elem', 50, 18, .03), (0, -.03, 0))]
    top = [T(lathe([(.42, 0), (.44, .05), (.3, .14), (.14, .2), (.1, .26)], 'gold', 32, ang=30), (0, 0, 2.38)), T(torus(.43, .03, 'gold', 40, 8), (0, 0, 2.4)), [T(cone_([(.4, 0, 2.42), (.47, 0, 2.55), (.42, 0, 2.72)], .05), rot=(0, 0, 45*i)) for i in range(8)], T(crystal(.44, .13), (0, 0, 2.86)), T(torus(.2, .014, 'gold', 40, 8), (0, 0, 2.86), (70, 15, 0)), T(torus(.24, .007, 'glow', 40, 6), (0, 0, 2.86), (105, -20, 0))]
    for a in range(4): top.append(T(tube([(.52, 0, 1.24), (.76, 0, 1.5), (.79, 0, 1.85), (.62, 0, 2.2), (.42, 0, 2.42)], [.045, .032, .028, .032, .045], 'gold', 8, curve=6), rot=(0, 0, 45+90*a)))
    d['base'] = base+top
    d['glass'] = [T(ball(.68, 'glass', n=40), (0, 0, 1.8))]
    d['crank'] = [T(o, (0, -.69, .8)) for o in flat([T(box(.36, .05, .075, 'gold', .015)), T(ball(.07, 'gem', (1, .7, 1))), [T(T(lathe([(.03, 0), (.045, .06), (.05, .12), (.03, .15)], 'dark', 12), rot=(90, 0, 0)), (.15*s, -.02, 0)) for s in (1, -1)]])]
    r = put(d); ao([o for o in r if o.name != 'glass'], .3, .65, .3); return r
def cone_(p, r): return tube(p, [r, r*.7, .002], 'gold', 8, curve=4)
def capsule():
    """カプセルの上と下。レア度の色は 'elem'（アプリ側で変える）"""
    hemi = lambda m, s: T(lathe([(1.0*math.cos(t), math.sin(t)) for t in np.linspace(0, pi/2, 12)], m, 36), s=(1, 1, s))
    up = [hemi('elem', 1), T(torus(1.005, .045, 'gold', 48, 8), (0, 0, .03)), [T(tube([(math.cos(t)*1.015, 0, math.sin(t)*1.015) for t in np.linspace(.03, pi/2, 12)], .03, 'gold', 6), rot=(0, 0, 90*i)) for i in range(4)], T(prism(star(8, .2, .1), .06, 'gold', .01), (0, 0, 1.03), (90, 0, 0)), T(crystal(.34, .1), (0, 0, 1.18)), [T(T(gem(.1, s=(.8, 1, 1.2)), (0, -1.0, 0)), (0, 0, .42*0+.28), (-14, 0, 45+90*i)) for i in range(4)]]
    dn = [hemi('dark', -1), T(torus(1.005, .045, 'gold', 48, 8), (0, 0, -.04)), [T(tube([(math.cos(t)*1.012, 0, -math.sin(t)*1.012) for t in np.linspace(.05, pi/2, 12)], .024, 'gold', 6), rot=(0, 0, 45*i)) for i in range(8)], T(torus(.97, .014, 'glow', 48, 6), (0, 0, -.22), s=(1.02, 1.02, 1))]
    return put({'up': up, 'down': dn})
if __name__ == '__main__':
    import os
    OUT = sys.argv[1]
    for n in sys.argv[2:] or ['hero', 'arena', 'gacha', 'capsule']:
        reset(); obs = globals()[n](); export(f'{OUT}/raw/{n}.glb', obs); print(n, sum(len(o.data.polygons) for o in obs if o.type == 'MESH'), file=sys.stderr)
        P = np.concatenate([np.array([v.co for v in o.data.vertices]) for o in obs if o.type == 'MESH'])
        if n == 'arena': studio(700, 12, 13, Vector((0, -11, 3.4)), (0, 0, 2)); c = bpy.context.scene.camera; c.data.type = 'PERSP'; c.data.lens = 26
        else: lo, hi = P.min(0), P.max(0); studio(700, 16, max(hi-lo)*1.1, Vector((-1.6, -5, 1.0)), (lo+hi)/2)
        if n == 'gacha': bpy.data.objects['glass'].hide_render = True
        shot(f'/tmp/{n}.png', 'i')
    os._exit(0)
