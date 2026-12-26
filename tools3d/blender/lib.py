"""Blender（bpy）で そうび・主人公・ボスを組み立てるための共通の部品。
座標は Z が上、正面は -Y。長さの単位はだいたいメートル（主人公の身長 1.8）。"""
import bpy, bmesh, math, os
import numpy as np
from mathutils import Matrix, Vector, Euler, noise
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree

pi = math.pi
ELEM = {  # 属性の色（gear.js の ELEM と同じ系統）
    'f': dict(c='#ff4a22', l='#ffb45a', d='#8a1606', g='#ff8a3a'),
    'i': dict(c='#2f9dff', l='#bfeaff', d='#0c3a88', g='#6cc8ff'),
    't': dict(c='#ffc21a', l='#fff0a0', d='#8a5c00', g='#ffe04a'),
    'g': dict(c='#22d070', l='#b4ffd4', d='#08582e', g='#5cf0a0'),
}

def rgb(h):
    if not isinstance(h, str): return tuple(h)
    v = [int(h[i:i+2], 16)/255 for i in (1, 3, 5)]
    return tuple(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4 for c in v)

# 名前: (色, 金属度, 粗さ, 発光の強さ)
MATS = {
    'steel':   ('#c9d1dc', 1, .24, 0), 'iron':  ('#8b9099', 1, .42, 0), 'bronze': ('#c98a4e', 1, .34, 0),
    'mithril': ('#d6ecff', 1, .15, 0), 'dark':  ('#3a4152', 1, .34, 0), 'black':  ('#1b1e2a', .7, .38, 0),
    'gold':    ('#ffcb5c', 1, .22, 0), 'plat':  ('#fff3d6', 1, .13, 0), 'white':  ('#f1efe9', 0, .5, 0),
    'leather': ('#7a4b2c', 0, .62, 0), 'dleather': ('#3a2418', 0, .6, 0), 'wood': ('#8a5a34', 0, .66, 0), 'dwood': ('#4a2e20', 0, .6, 0),
    'bone':    ('#efe3c6', 0, .5, 0), 'horn': ('#4a3d38', 0, .45, 0), 'cloth': ('#2b3246', 0, .88, 0), 'dcloth': ('#171a28', 0, .9, 0),
    'lcloth':  ('#d9d3c6', 0, .88, 0), 'skin': ('#f0c3a0', 0, .55, 0), 'hair': ('#2b3050', 0, .42, 0), 'face': ('#fbfbff', 0, .4, 0),
    'eye': ('#2f6fe0', 0, .2, .15), 'lip': ('#b8705c', 0, .5, 0), 'ink':     ('#0d0f1a', 0, .5, 0), 'glass': ('#e8f4ff', .1, .06, 0), 'vcol': ('#ffffff', 0, .6, 0), 'vmetal': ('#ffffff', .9, .38, 0),
    # 属性で色が変わる素材
    'elem':  ('@c', .55, .3, 0), 'elemd': ('@d', .6, .34, 0), 'ecloth': ('@c', 0, .8, 0), 'edcloth': ('@d', 0, .85, 0),
    'gem':   ('@c', .1, .06, .55), 'glow': ('@g', 0, .4, 1.5),
}
EXTRA = {}

def mat(name):
    m = bpy.data.materials.get(name)
    if m: return m
    col, met, rough, em = EXTRA.get(name) or MATS[name]
    m = bpy.data.materials.new(name); m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Metallic'].default_value = met; b.inputs['Roughness'].default_value = rough
    if name in ('gem', 'glass'): b.inputs['Coat Weight'].default_value = 1
    if name in ('vcol', 'vmetal', 'vwet') or name.startswith('v_'):
        a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'
        m.node_tree.links.new(a.outputs['Color'], b.inputs['Base Color'])
        q = m.node_tree.nodes.new('ShaderNodeMath'); q.operation = 'MULTIPLY_ADD'; q.inputs[1].default_value = -1.6; q.inputs[2].default_value = 1.6
        m.node_tree.links.new(a.outputs['Alpha'], q.inputs[0]); m.node_tree.links.new(q.outputs[0], b.inputs['Emission Strength']); m.node_tree.links.new(a.outputs['Color'], b.inputs['Emission Color'])
    m['em'] = em
    paint(m, name, 'f'); return m

def paint(m, name, e):
    col, met, rough, em = EXTRA.get(name) or MATS[name]
    ele = col[0] == '@'
    c = rgb(ELEM[e][col[1]] if ele else col)
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*c, 1)
    b.inputs['Emission Color'].default_value = (*c, 1); b.inputs['Emission Strength'].default_value = em
    m.diffuse_color = (*c, 1)

def set_elem(e):
    for m in bpy.data.materials:
        n = m.name
        if n in EXTRA or n in MATS: paint(m, n, e)

def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)

# ---------------- メッシュを作る ----------------
def mk(verts, faces, m='steel', bevel=0, seg=2, ang=32, mats=None, sub=0, solid=0):
    me = bpy.data.meshes.new('m'); me.from_pydata([tuple(v) for v in verts], [], faces)
    ms = [m] if isinstance(m, str) else list(m)
    for x in ms: me.materials.append(mat(x))
    if mats is not None:
        for p, i in zip(me.polygons, mats): p.material_index = i
    me.validate(); ob = bpy.data.objects.new('o', me); bpy.context.scene.collection.objects.link(ob)
    bm = bmesh.new(); bm.from_mesh(me)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    if not solid: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free()
    if solid: d = ob.modifiers.new('s', 'SOLIDIFY'); d.thickness = solid; d.offset = 0
    if sub: d = ob.modifiers.new('u', 'SUBSURF'); d.levels = d.render_levels = sub
    if bevel:
        d = ob.modifiers.new('b', 'BEVEL'); d.width = bevel; d.segments = seg; d.limit_method = 'ANGLE'; d.angle_limit = math.radians(35); d.use_clamp_overlap = True
    if ob.modifiers: bake(ob)
    smooth(ob, ang); return ob

def bake(ob):
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(ob.evaluated_get(dg)); old = ob.data
    ob.modifiers.clear(); ob.data = me; bpy.data.meshes.remove(old)

def smooth(ob, ang=32):
    me = ob.data
    me.polygons.foreach_set('use_smooth', [True]*len(me.polygons))
    me.set_sharp_from_angle(angle=math.radians(ang))

def T(ob, loc=(0, 0, 0), rot=(0, 0, 0), s=1):
    """位置・回転（度）・大きさをメッシュに焼きこむ"""
    sc = (s, s, s) if isinstance(s, (int, float)) else s
    M = Matrix.Translation(loc) @ Euler([math.radians(a) for a in rot]).to_matrix().to_4x4() @ Matrix.Diagonal((*sc, 1))
    for o in flat([ob]):
        o.data.transform(M)
        if M.determinant() < 0: o.data.flip_normals()
    return ob

def dup(ob):
    if isinstance(ob, (list, tuple)): return [dup(o) for o in ob]
    o = ob.copy(); o.data = ob.data.copy(); bpy.context.scene.collection.objects.link(o); return o

def mir(ob):
    """左右（X）反転した写し"""
    return T(dup(ob), s=(-1, 1, 1))

def lathe(prof, m='steel', n=24, cap=True, **k):
    """(半径, 高さ) の列をZ軸まわりに回す"""
    v, f = [], []
    for r, z in prof:
        for i in range(n):
            a = 2*pi*i/n; v.append((max(r, 1e-6)*math.cos(a), max(r, 1e-6)*math.sin(a), z))
    for j in range(len(prof)-1):
        for i in range(n):
            f.append((j*n+i, j*n+(i+1) % n, (j+1)*n+(i+1) % n, (j+1)*n+i))
    if cap and prof[0][0] > 1e-4: f.append(tuple(range(n))[::-1])
    if cap and prof[-1][0] > 1e-4: f.append(tuple((len(prof)-1)*n+i for i in range(n)))
    return mk(v, f, m, **k)

def cyl(r, h, m='steel', n=20, r2=None, bevel=.004, **k):
    r2 = r if r2 is None else r2
    return lathe([(r, -h/2), (r2, h/2)], m, n, bevel=min(bevel, r*.4), **k)

def ball(r, m='steel', s=(1, 1, 1), n=20, **k):
    k2 = max(6, n//2)
    return T(lathe([(r*math.sin(pi*i/k2), -r*math.cos(pi*i/k2)) for i in range(k2+1)], m, n, **k), s=s)

def torus(R, r, m='steel', n=36, k=10, a0=0, a1=360, flat=1, **kw):
    full = abs(a1-a0) >= 359.9; v, f = [], []; N = n if full else n+1
    for i in range(N):
        a = math.radians(a0+(a1-a0)*i/n)
        for j in range(k):
            b = 2*pi*j/k; q = R+r*math.cos(b); v.append((q*math.cos(a), q*math.sin(a), r*flat*math.sin(b)))
    for i in range(n):
        for j in range(k):
            f.append((i*k+j, ((i+1) % N)*k+j, ((i+1) % N)*k+(j+1) % k, i*k+(j+1) % k))
    if not full: f += [tuple(range(k)), tuple(n*k+j for j in range(k))]
    return mk(v, f, m, **kw)

def box(x, y, z, m='steel', bevel=.006, **k):
    v = [(sx*x/2, sy*y/2, sz*z/2) for sx in (-1, 1) for sy in (-1, 1) for sz in (-1, 1)]
    return mk(v, [(0, 1, 3, 2), (4, 6, 7, 5), (0, 4, 5, 1), (2, 3, 7, 6), (0, 2, 6, 4), (1, 5, 7, 3)], m, bevel=bevel, **k)

def prism(pts, d, m='steel', bevel=.006, bulge=0, **k):
    """正面（XZ平面）の輪かくに厚み d をつける。凹んだ形もOK。bulge で前にふくらむ"""
    n = len(pts)
    ob = mk([(x, -d/2, z) for x, z in pts]+[(x, d/2, z) for x, z in pts],
            [tuple(range(n)), tuple(range(2*n-1, n-1, -1))]+[(i, i+n, (i+1) % n+n, (i+1) % n) for i in range(n)], m, bevel=bevel, **k)
    return ob

def smoothpts(p, n=6, closed=True):
    """Catmull-Rom で輪かくをなめらかに"""
    P = [np.array(q, float) for q in p]; N = len(P); out = []
    for i in range(N if closed else N-1):
        g = lambda j: P[j % N] if closed else P[max(0, min(N-1, j))]
        a, b, c, d = g(i-1), g(i), g(i+1), g(i+2)
        for t in np.arange(n)/n:
            out.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    if not closed: out.append(P[-1])
    return out

def tube(path, rad, m='steel', k=10, cap=True, flat=1, up=None, curve=0, **kw):
    """path にそった管。rad は数か、点ごとの太さ。flat で平たく"""
    P = [Vector(p) for p in path]
    if curve:
        q = smoothpts([tuple(p) for p in P], curve, False)
        if not isinstance(rad, (int, float)): rad = np.interp(np.linspace(0, 1, len(q)), np.linspace(0, 1, len(rad)), rad)
        P = [Vector(p) for p in q]
    n = len(P); R = [rad]*n if isinstance(rad, (int, float)) else list(rad)
    v, f = [], []; t0 = (P[1]-P[0]).normalized()
    nrm = Vector(up) if up else (Vector((0, 1, 0)) if abs(t0.y) < .9 else Vector((1, 0, 0)))
    nrm = (nrm-t0*nrm.dot(t0)).normalized()
    for i in range(n):
        t = (P[min(i+1, n-1)]-P[max(i-1, 0)]).normalized()
        nrm = (nrm-t*nrm.dot(t)).normalized(); b = t.cross(nrm)
        for j in range(k):
            a = 2*pi*j/k; v.append(P[i]+(b*math.cos(a)+nrm*math.sin(a)*flat)*max(R[i], 1e-4))
    for i in range(n-1):
        for j in range(k): f.append((i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j))
    if cap: f += [tuple(range(k))[::-1], tuple((n-1)*k+j for j in range(k))]
    kw.setdefault('ang', 50); return mk(v, f, m, **kw)

def surf(fn, nu, nv, m, solid=.008, closed=False, **k):
    """fn(u,v)（0..1）で決まる面に厚みをつける"""
    U = nu if closed else nu+1
    v = [fn(i/nu, j/nv) for i in range(U) for j in range(nv+1)]
    f = [(i*(nv+1)+j, ((i+1) % U)*(nv+1)+j, ((i+1) % U)*(nv+1)+j+1, i*(nv+1)+j+1) for i in range(nu) for j in range(nv)]
    k.setdefault('ang', 50); return mk(v, f, m, solid=solid, **k)

def gem(r, m='gem', s=(1, 1, 1), n=8):
    """カットした宝石（正面 -Y 向き）"""
    o = lathe([(r*.0, -r*.62), (r*.72, -r*.3), (r, 0), (r*.62, r*.42), (0, r*.42)], m, n, ang=5)
    return T(T(o, rot=(90, 0, 0)), s=s)

def crystal(h, r, m='gem', n=6):
    return lathe([(0, -h*.5), (r, -h*.18), (r*.92, h*.18), (0, h*.5)], m, n, ang=5)

def star(n, R, r, rot=90):
    return [((R if i % 2 == 0 else r)*math.cos(math.radians(rot)+pi*i/n), (R if i % 2 == 0 else r)*math.sin(math.radians(rot)+pi*i/n)) for i in range(2*n)]

def shell(pts, dome=.05, th=.02, m='steel', rings=5, bevel=0, **k):
    """輪かくの中をふくらませた板（盾など）。pts は中心から見て星形の輪かく"""
    n = len(pts); v = [(0, -dome-th/2, 0)]; f = []
    for j in range(1, rings+1):
        q = j/rings; v += [(x*q, -dome*(1-q*q)-th/2, z*q) for x, z in pts]
    f += [(0, 1+i, 1+(i+1) % n) for i in range(n)]
    for j in range(rings-1): f += [(1+j*n+i, 1+(j+1)*n+i, 1+(j+1)*n+(i+1) % n, 1+j*n+(i+1) % n) for i in range(n)]
    b = len(v); v += [(x, th/2, z) for x, z in pts]; o = 1+(rings-1)*n
    f += [(o+i, b+i, b+(i+1) % n, o+(i+1) % n) for i in range(n)]+[tuple(b+i for i in range(n))]
    return mk(v, f, m, bevel=bevel, **k)

def rim(pts, r, m='gold', y=0, **k):
    P = [(x, y, z) for x, z in pts]; n = len(P)
    # 角をそのまま残した閉じた管
    v, f = [], []; q = 8
    for i in range(n):
        a, b, c = [Vector(P[(i+d) % n]) for d in (-1, 0, 1)]; t1 = (b-a).normalized(); t2 = (c-b).normalized(); t = (t1+t2).normalized()
        nr = Vector((t.z, 0, -t.x)); g = min(1/max(.4, t.dot(t1)), 1.8)
        for j in range(q): an = 2*pi*j/q; v.append(b+nr*math.cos(an)*r*g+Vector((0, 1, 0))*math.sin(an)*r)
    for i in range(n):
        for j in range(q): f.append((i*q+j, ((i+1) % n)*q+j, ((i+1) % n)*q+(j+1) % q, i*q+(j+1) % q))
    k.setdefault('ang', 45); return mk(v, f, m, **k)

def loft(rows, m='cloth', n=24, sq=2.3, a0=0, a1=360, **k):
    """だ円の輪を積み重ねる。rows=(z, 横, 奥行き, 中心y)。a0..a1 は開いた形（0度が正面 -Y）"""
    full = a1-a0 >= 359; N = n if full else n+1; v, f = [], []
    for r in rows:
        z, rx, ry = r[:3]; cy = r[3] if len(r) > 3 else 0
        for i in range(N):
            a = math.radians(a0+(a1-a0)*i/n); s, c = math.sin(a), -math.cos(a)
            v.append((rx*math.copysign(abs(s)**(2/sq), s), cy+ry*math.copysign(abs(c)**(2/sq), c), z))
    for j in range(len(rows)-1):
        for i in range(n): f.append((j*N+i, j*N+(i+1) % N, (j+1)*N+(i+1) % N, (j+1)*N+i))
    if full and not k.get('solid'): f += [tuple(range(n))[::-1], tuple((len(rows)-1)*N+i for i in range(n))]
    k.setdefault('ang', 45); return mk(v, f, m, **k)

def lr(d):
    """{'arm':[..]} を左右両方の骨（armL=+X, armR=-X）に写す"""
    out = {}
    for k, v in d.items():
        v = flat([v]); out[k+'R'] = [mir(o) for o in v]; out[k+'L'] = v
    return out

def add(d, *more):
    for m in more:
        for k, v in m.items(): d[k] = flat([d.get(k, [])])+flat([v])
    return d

def blade(rows, m='steel', core=None, edge=None, core_w=.24, mid=.62):
    """刃。rows は (z, 半分の幅, 厚みの半分, 中心のx)。core＝中央の溝の素材、edge＝刃先の素材"""
    ms = [m, core or m, edge or m]; v, f, mi = [], [], []
    for r in rows:
        z, w, t = r[:3]; cx = r[3] if len(r) > 3 else 0
        for x, y in ((-w, 0), (-w*mid, -t), (-w*core_w, -t), (0, -t*(.55 if core else 1.12)), (w*core_w, -t), (w*mid, -t),
                     (w, 0), (w*mid, t), (w*core_w, t), (0, t*(.55 if core else 1.12)), (-w*core_w, t), (-w*mid, t)):
            v.append((cx+x, y, z))
    kind = [2, 0, 1, 1, 0, 2, 2, 0, 1, 1, 0, 2]
    for i in range(len(rows)-1):
        for j in range(12):
            f.append((i*12+j, i*12+(j+1) % 12, (i+1)*12+(j+1) % 12, (i+1)*12+j)); mi.append(kind[j])
    f += [tuple(range(12))[::-1], tuple((len(rows)-1)*12+j for j in range(12))]; mi += [0, 0]
    return mk(v, f, ms, mats=mi, ang=14)

def grip(z0, z1, r, m='dleather', wrap='leather', turns=7):
    """にぎり（革ひも巻き）"""
    a = T(cyl(r, z1-z0, m, 12), (0, 0, (z0+z1)/2)); N = turns*8
    b = tube([(r*1.02*math.cos(2*pi*i/8), r*1.02*math.sin(2*pi*i/8), z0+(z1-z0)*(i/N*.92+.04)) for i in range(N+1)], r*.24, wrap, 4)
    return [a, b]

def wingplate(n=4, L=.3, w=.05, m='gold', spread=55, base=10, th=.012, curve=.25):
    """羽の形の飾り（+X 向き）"""
    out = []
    for i in range(n):
        l = L*(1-.17*i); a = math.radians(base+spread*(1-i/max(1, n-1))); p = []
        for t in np.linspace(0, 1, 7):
            q = a+curve*(t-.4); p.append((l*t*math.cos(q), .004*i, l*t*math.sin(q)))
        o = tube(p, [w*.55, w*.9, w, w*.95, w*.8, w*.5, .002], m, 8, flat=th/w, up=(0, 1, 0), ang=40)
        T(o, (0, .006*i-.004, 0)); out.append(o)
    return out

# ---------------- まとめる・焼きこむ・書き出す ----------------
def flat(a):
    out = []
    for x in a: out += flat(x) if isinstance(x, (list, tuple)) else [x]
    return out

def join(obs, name):
    obs = flat(obs); arm = [x for o in obs for x in o.get('arm', [])]; bm = bmesh.new(); names = []
    for o in obs:
        idx = {}
        for i, m in enumerate(o.data.materials):
            if m.name not in names: names.append(m.name)
            idx[i] = names.index(m.name)
        n = len(bm.faces); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
        for f in bm.faces[n:]: f.material_index = idx.get(f.material_index, 0)
    me = bpy.data.meshes.new(name); 
    for n in names: me.materials.append(mat(n))
    bm.to_mesh(me); bm.free()
    for o in obs: bpy.data.objects.remove(o)
    ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob); 
    if arm: ob['arm'] = arm
    return ob

def fib(n):
    g = pi*(3-5**.5); return [Vector((math.cos(g*i)*math.sqrt(1-z*z), math.sin(g*i)*math.sqrt(1-z*z), z)) for i in range(n) for z in [1-(2*i+1)/n]]
DIRS = fib(64)

def ao(obs, dist=.25, strength=.75, floor=.25):
    """まわりの形で暗くなる度合い（AO）を頂点カラーに焼く。元の頂点カラーがあれば掛ける"""
    V, F = [], []
    for o in obs:
        b = len(V); V += [v.co.copy() for v in o.data.vertices]; F += [[b+i for i in p.vertices] for p in o.data.polygons]
    tree = BVHTree.FromPolygons(V, F)
    for o in obs:
        me = o.data; at = me.color_attributes.get('Color'); n = len(me.vertices)
        cur = np.ones(n*4, 'f')
        if at: at.data.foreach_get('color', cur)
        else: at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
        cur = cur.reshape(-1, 4)
        for i, v in enumerate(me.vertices):
            nn = v.normal; p = v.co+nn*dist*.02; h = c = 0
            for d in DIRS:
                w = d.dot(nn)
                if w > .1:
                    c += w; r = tree.ray_cast(p, d, dist)
                    if r[0] is not None: h += w*(1-r[3]/dist)**.6
            cur[i, :3] *= max(floor, 1-strength*h/max(c, 1e-6))*cur[i, 3]+1-cur[i, 3]
        at.data.foreach_set('color', cur.ravel()); me.color_attributes.active_color = at
        me.color_attributes.render_color_index = 0

def export(path, obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs: o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_texcoords=False, export_yup=True,
        export_vertex_color='ACTIVE', export_all_vertex_colors=False, export_animations=False, export_skins=True, export_extras=False, export_apply=False)

# ---------------- 撮影 ----------------
def studio(res=256, samples=48, ortho=1.0, cam=(0, -5, 0), look=(0, 0, 0), exposure=0):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; c = sc.cycles
    c.samples = samples; sc.render.threads_mode = 'FIXED' if os.environ.get('THREADS') else 'AUTO'; sc.render.threads = int(os.environ.get('THREADS', 4)); c.use_denoising = True; c.device = 'CPU'; c.max_bounces = 5; c.sample_clamp_indirect = 4
    sc.render.film_transparent = True; sc.render.resolution_x = sc.render.resolution_y = res
    sc.view_settings.view_transform = 'Khronos PBR Neutral'; sc.view_settings.exposure = exposure
    w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; nt = w.node_tree; N = nt.nodes
    tc = N.new('ShaderNodeTexCoord'); sp = N.new('ShaderNodeSeparateXYZ'); ra = N.new('ShaderNodeValToRGB'); mp = N.new('ShaderNodeMapRange')
    mp.inputs[1].default_value = -1; mp.inputs[2].default_value = 1
    nt.links.new(tc.outputs['Generated'], sp.inputs[0]); nt.links.new(sp.outputs['Z'], mp.inputs[0]); nt.links.new(mp.outputs[0], ra.inputs[0]); nt.links.new(ra.outputs[0], N['Background'].inputs[0])
    e = ra.color_ramp.elements; e[0].color = (.01, .012, .03, 1); e[0].position = .25; e[1].color = (.75, .85, 1.1, 1); e[1].position = .95
    x = ra.color_ramp.elements.new(.5); x.color = (.05, .06, .11, 1); x = ra.color_ramp.elements.new(.56); x.color = (.28, .32, .45, 1)
    N['Background'].inputs[1].default_value = .9
    def area(name, loc, size, power, col):
        l = bpy.data.lights.new(name, 'AREA'); l.size = size; l.energy = power; l.color = col; o = bpy.data.objects.new(name, l); sc.collection.objects.link(o)
        o.location = Vector(look)+Vector(loc); o.rotation_euler = (-Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); return o
    k = max(ortho, .2)**2
    r = max(ortho, .2)
    area('key', (-2.2*r, -3*r, 3*r), 1.6*r, 260*k, (1, .95, .86)); area('fill', (3*r, -2.6*r, .4*r), 2.4*r, 70*k, (.6, .75, 1))
    area('rim', (2.0*r, 2.6*r, 2.4*r), 1.2*r, 330*k, (.75, .86, 1)); area('rimE', (-2.6*r, 2.2*r, -.6*r), 1.4*r, 260*k, (1, .5, .3))
    cd = bpy.data.cameras.new('c'); co = bpy.data.objects.new('cam', cd); sc.collection.objects.link(co); sc.camera = co
    cd.type = 'ORTHO'; cd.ortho_scale = ortho; co.location = Vector(look)+Vector(cam); co.rotation_euler = (-Vector(cam)).to_track_quat('-Z', 'Y').to_euler()
    return co

def shot(path, e=None):
    if e: set_elem(e); bpy.data.lights['rimE'].color = rgb(ELEM[e]['c'])
    bpy.context.scene.render.filepath = path; bpy.context.scene.render.image_settings.file_format = 'PNG'
    bpy.context.scene.render.image_settings.color_mode = 'RGBA'; bpy.ops.render.render(write_still=True)

# ---------------- 生き物の体（つなぎ目のない1つの形にする） ----------------
def organic(parts, voxel=.02, iters=6, target=9000, bump=None, name='body', m='vcol'):
    """parts=[(ob, 色)] を1つに溶かし合わせ、近い部品の色を頂点に塗る。bump(co,no)->(ずらし量,色の倍率)"""
    pos, col = [], []
    for o, c in parts:
        c = rgb(c)
        for v in o.data.vertices: pos.append(v.co.copy()); col.append(c)
    kd = KDTree(len(pos))
    for i, p in enumerate(pos): kd.insert(p, i)
    kd.balance()
    ob = join([o for o, _ in parts], name)
    d = ob.modifiers.new('r', 'REMESH'); d.mode = 'VOXEL'; d.voxel_size = voxel; d.use_smooth_shade = True
    d = ob.modifiers.new('s', 'SMOOTH'); d.factor = .5; d.iterations = iters
    bake(ob); me = ob.data
    mul = np.ones(len(me.vertices)); gl = {}; nos = [v.normal.copy() for v in me.vertices]
    if bump:
        for i, v in enumerate(me.vertices):
            r = bump(v.co, nos[i]); v.co = v.co+nos[i]*r[0]; mul[i] = r[1]
            if len(r) > 2 and r[2]: gl[i] = r[2]
    me.update(); at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    a = np.ones((len(me.vertices), 4), 'f')
    for i, v in enumerate(me.vertices):
        c = np.zeros(3); w = 0
        for _, j, q in kd.find_n(v.co, 6): k = 1/(q+voxel*.4)**2; c += np.array(col[j])*k; w += k
        a[i, :3] = c/w*mul[i]
        if i in gl: g, col2 = gl[i]; a[i, :3] = a[i, :3]*(1-g)+np.array(rgb(col2))*g; a[i, 3] = 1-g
    at.data.foreach_set('color', a.ravel())
    if len(me.polygons)*2 > target:
        d = ob.modifiers.new('d', 'DECIMATE'); d.ratio = target/(len(me.polygons)*2); bake(ob)
    ob.data.materials.clear(); ob.data.materials.append(mat(m)); smooth(ob, 75); return ob

def rig(name, bones):
    """bones={名前:(位置, 親)}。どの骨も向きをそろえるので、アプリ側では体の軸でそのまま回せる"""
    a = bpy.data.armatures.new(name); o = bpy.data.objects.new(name, a); bpy.context.scene.collection.objects.link(o)
    bpy.context.view_layer.objects.active = o; bpy.ops.object.mode_set(mode='EDIT')
    for n, (p, par) in bones.items():
        b = a.edit_bones.new(n); b.head = p; b.tail = Vector(p)+Vector((0, 0, .1)); b.roll = 0
        if par: b.parent = a.edit_bones[par]
    bpy.ops.object.mode_set(mode='OBJECT'); return o

def skin(ob, arm, segs, power=5):
    """segs={骨:[(端1,端2),...]}：近い骨ほど強く動かされるように重みをつける"""
    n = len(ob.data.vertices); P = np.array([v.co for v in ob.data.vertices]); names = list(segs); D = np.zeros((len(names), n))
    for i, b in enumerate(names):
        best = np.full(n, 1e9)
        for s in segs[b]:
            a, c = np.array(s[0], float), np.array(s[1], float); r = s[2] if len(s) > 2 else 1
            ab = c-a; t = np.clip(((P-a)@ab)/max(ab@ab, 1e-9), 0, 1); best = np.minimum(best, np.linalg.norm(P-(a+t[:, None]*ab), axis=1)/r)
        if 'arm' in ob:   # 腕と、胴・脚は、たがいに引っぱり合わない
            f = np.array(ob['arm'], bool); lo = P[:, 2] < 1.2
            if b[:4] in ('fore', 'hand'): best = best+(~f & lo)*9
            elif b[:3] != 'arm' and b[:3] != 'che': best = best+(f & lo)*9
        D[i] = best
    W = 1/(D+1e-3)**power; o = np.argsort(-W, axis=0)[3:]; np.put_along_axis(W, o, 0, 0); W /= W.sum(0)
    for i, b in enumerate(names):
        g = ob.vertex_groups.new(name=b)
        for j in np.nonzero(W[i] > .01)[0]: g.add([int(j)], float(W[i, j]), 'REPLACE')
    d = ob.modifiers.new('a', 'ARMATURE'); d.object = arm; ob.parent = arm

def hold(ob, arm, bone):
    """固い部品を1本の骨に固定する"""
    g = ob.vertex_groups.new(name=bone); g.add(list(range(len(ob.data.vertices))), 1, 'REPLACE')
    d = ob.modifiers.new('a', 'ARMATURE'); d.object = arm; ob.parent = arm
