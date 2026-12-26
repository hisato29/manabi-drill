"""主人公。骨の位置 J は そうび（bodies / heads / accs）と アプリ側でも使う。左手側（+X）が L"""
from lib import *
J = {'hips': ((0, 0, .95), None), 'chest': ((0, 0, 1.08), 'hips'), 'head': ((0, .01, 1.5), 'chest')}
for s, k in ((1, 'L'), (-1, 'R')):
    J.update({'arm'+k: ((.2*s, .005, 1.4), 'chest'), 'fore'+k: ((.215*s, .01, 1.13), 'arm'+k), 'hand'+k: ((.225*s, 0, .88), 'fore'+k),
              'thigh'+k: ((.095*s, 0, .92), 'hips'), 'shin'+k: ((.1*s, -.005, .5), 'thigh'+k), 'foot'+k: ((.1*s, .01, .09), 'shin'+k)})
J = {k: v for k, v in J.items()}
SUIT, SKIN = '#2a3048', '#f0c3a0'
# ---------------- 顔 ----------------
# 顔の雰囲気。環境変数 HERO_STYLE でえらぶ。open=目の開き tilt=目じりの上がり brow=まゆの上がりと太さ smile=口角
STYLES = {
    'cool':   dict(hair='#1d2236', iris=('#2c6fd8', '#0a1744', '#7fd0ff'), open=.9, tilt=.1, brow=(.05, .95), smile=.6, cut='side'),
    'fresh':  dict(hair='#6e4226', iris=('#b8752e', '#3a1a0c', '#ffcf7a'), open=1.06, tilt=.03, brow=(-.03, 1.0), smile=1.7, cut='up'),
    'prince': dict(hair='#8f9ab8', iris=('#5b6be0', '#1c1650', '#b9b4ff'), open=1.0, tilt=.06, brow=(-.02, .75), smile=1.1, cut='center'),
}
import os
ST = STYLES[os.environ.get('HERO_STYLE', 'cool')]
# 横に切った輪（高さ、半分の幅、前、後ろ）。あごは細く、頭の上半分は かぶと に合わせた大きさのまま
HEADR = [(1.494, .007, -.066, -.05), (1.4965, .0185, -.0775, -.036), (1.503, .03, -.0855, -.018), (1.514, .0428, -.0905, .004), (1.53, .0585, -.0945, .03), (1.547, .0725, -.0985, .056), (1.575, .0855, -.102, .084), (1.62, .0965, -.104, .106),
         (1.66, .1025, -.106, .118), (1.70, .1045, -.106, .12), (1.74, .1, -.098, .114), (1.775, .082, -.078, .095), (1.8, .052, -.046, .062), (1.812, .01, -.0, .02)]
_G = lambda v, c, s: math.exp(-((v-c)/s)**2)
def _curve(P):
    x, y = zip(*P); return lambda v: float(np.interp(v, x, y))
NOSE = _curve([(1.574, 0), (1.581, .0035), (1.587, .0125), (1.592, .0175), (1.5965, .0175), (1.604, .0145), (1.62, .0095), (1.637, .0055), (1.65, .0036), (1.664, .002), (1.68, 0)])
NOSEW = _curve([(1.58, .008), (1.59, .0078), (1.6, .0068), (1.62, .0056), (1.65, .0066), (1.68, .012)])
def relief(x, z):
    """顔の前がわの でこぼこ（前に出る量）。鼻すじ・小鼻・眉の骨・目のくぼみ・ほお骨・くちびる・あご先"""
    a = abs(x)
    d = NOSE(z)*_G(x, 0, NOSEW(z))+.0022*_G(a, .009, .005)*_G(z, 1.5865, .006)
    d += .0036*_G(z, 1.664, .012)*_G(a, .038, .034)-.0062*_G(z, 1.64, .0135)*_G(a, .04, .02)
    d += .0034*_G(z, 1.6, .02)*_G(a, .062, .02)-.003*_G(z, 1.555, .02)*_G(a, .055, .018)
    d += .004*_G(z, 1.5585, .0056)*_G(a, .004, .015)-.0022*_G(z, 1.5525, .0024)*_G(x, 0, .02)+.003*_G(z, 1.5455, .0052)*_G(x, 0, .0135)-.0014*_G(z, 1.534, .006)*_G(x, 0, .018)
    return d+.0022*_G(z, 1.514, .011)*_G(x, 0, .02)
def paint_v(o, fn, m='vcol'):
    """点ごとに色をつける"""
    me = o.data; at = me.color_attributes.get('Color') or me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    c = np.ones((len(me.vertices), 4), 'f')
    if fn:
        me.materials.clear(); me.materials.append(mat(m))
        for i, v in enumerate(me.vertices): c[i, :3] = fn(v.co)
    at.data.foreach_set('color', c.ravel()); return o
mix = lambda a, b, k: [p+(q-p)*max(0, min(1, k)) for p, q in zip(a, b)]
_FACE = []
def face():
    """頭の形（こまかい網）。何回か使うのでとっておく"""
    if _FACE: return _FACE[0]
    R = np.array(smoothpts(HEADR, 6, False)); R = R[np.argsort(R[:, 0])]; n = 96
    zs = np.concatenate([np.linspace(1.4943, 1.5, 5)[:-1], np.linspace(1.5, 1.69, 84)[:-1], np.linspace(1.69, 1.812, 18)]); V, F = [], []
    # 前がわ（顔）に点を集める
    th = [pi*math.copysign(abs(t)**1.35, t) for t in np.linspace(-1, 1, n+1)[:-1]]
    for z in zs:
        w, f, b = (np.interp(z, R[:, 0], R[:, i]) for i in (1, 2, 3)); e = 2/2.25
        for t in th:
            s, c = math.sin(t), math.cos(t); x = w*math.copysign(abs(s)**e, s); y = (f+b)/2-(b-f)/2*math.copysign(abs(c)**e, c)
            V.append((x, y-(relief(x, z)*min(1, max(0, c*2.2)) if c > 0 else 0), z))
    m = len(zs)
    F = [(i*n+j, i*n+(j+1) % n, (i+1)*n+(j+1) % n, (i+1)*n+j) for i in range(m-1) for j in range(n)]+[tuple(range(n))[::-1], tuple((m-1)*n+j for j in range(n))]
    _FACE.append((V, F)); return _FACE[0]
def tree():
    V, F = face(); return BVHTree.FromPolygons([Vector(v) for v in V], F)

def head():
    MATS['hair'] = (ST['hair'], *MATS['hair'][1:]); V, F = face(); h = mk(V, F, 'skin', ang=180); dg = tree(); sk = rgb(SKIN)
    if sum((p.center-Vector((0, .01, 1.65))).dot(p.normal) for p in h.data.polygons) < 0: h.data.flip_normals()
    def skin_c(p):
        a = abs(p.x); c = list(sk)
        if p.y > -.02: return c
        c = mix(c, rgb('#d98f74'), .28*_G(a, .062, .02)*_G(p.z, 1.597, .015))              # ほお
        c = mix(c, rgb('#c98468'), .16*_G(p.z, 1.656, .008)*_G(a, .03, .02))            # まぶたの上のかげ
        c = mix(c, rgb('#c07a60'), .25*_G(p.z, 1.578, .0045)*_G(p.x, 0, .012))             # 鼻の下
        c = mix(c, rgb('#c98468'), .22*_G(a, .0125, .004)*_G(p.z, 1.61, .022))             # 鼻すじのわき
        c = mix(c, rgb('#d98d7c'), .35*_G(p.z, 1.546, .0045)*_G(p.x, 0, .0145)+.25*_G(p.z, 1.5575, .0035)*_G(p.x, 0, .016))  # くちびる
        return mix(c, rgb('#b9775c'), .4*_G(p.z, 1.536, .0045)*_G(p.x, 0, .014)+.4*max(0, min(1, (1.508-p.z)/.012)))
    o = [paint_v(h, skin_c)]
    def y(x, z):
        r = dg.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return r[0].y if r[0] else -.08
    def band(xs, lo, hi, off, m=None, fn=None, k=5):
        """下の線 lo(x) と上の線 hi(x) の間を、顔の面にそってうめる"""
        V = [(x, y(x, z)-off, z) for x in xs for z in (lo(abs(x))+(hi(abs(x))-lo(abs(x)))*j/k for j in range(k+1))]; n = len(xs)
        q = mk(V, [(i*(k+1)+j, (i+1)*(k+1)+j, (i+1)*(k+1)+j+1, i*(k+1)+j+1) for i in range(n-1) for j in range(k)], m or 'vcol', ang=180)
        if sum(p.normal.y for p in q.data.polygons) > 0: q.data.flip_normals()
        o.append(paint_v(q, fn)); return q
    sp = lambda P: _curve(sorted(map(tuple, smoothpts(P, 8, False))))
    # 目：切れ長で、目じりが少し上がる
    E = lambda P: [(.0435+(x-.0435)*1.1, 1.638+(z-1.638)*1.17*ST['open']+ST['tilt']*(x-.044)) for x, z in P]; ea, eb = E([(.0187, 0)])[0][0], E([(.0693, 0)])[0][0]
    up = sp(E([(.0185, 1.6315), (.024, 1.6395), (.033, 1.6462), (.044, 1.6485), (.055, 1.6472), (.064, 1.6425), (.0695, 1.6378)]))
    lo = sp(E([(.0185, 1.6315), (.025, 1.6282), (.034, 1.6262), (.044, 1.6258), (.055, 1.6282), (.064, 1.6328), (.0695, 1.6378)]))
    ex, ez, er, eh = .0425, 1.6385, .0132, .0158
    white, shade = rgb('#fbfcff'), rgb('#a9b4d0')
    def iris(p):
        dx, dz = (abs(p.x)-ex)/er, (p.z-ez)/eh; r = math.hypot(dx, dz)
        c = mix(rgb(ST['iris'][0]), rgb(ST['iris'][1]), (dz+.45)*1.1); c = mix(c, rgb(ST['iris'][2]), 1.15*_G(dz, -.66, .26)*_G(dx, 0, .55))
        c = mix(c, [v*.5 for v in rgb(ST['iris'][1])], (r-.8)*7); return mix(c, rgb('#060914'), (.47-math.hypot(dx, dz*.9))*14)
    for s in (1, -1):
        X = lambda a, b, n: [s*v for v in np.linspace(a, b, n)]
        band(X(ea, eb, 32), lo, up, .0006, fn=lambda p: mix(white, shade, (p.z-(up(abs(p.x))-.0075))/.006))
        t = lambda f, sg: (lambda x: f(x, ez+sg*eh*math.sqrt(max(0, 1-((x-ex)/er)**2))))
        band(X(ex-er*.995, ex+er*.995, 22), t(lambda x, z: max(lo(x), z), -1), t(lambda x, z: min(up(x), z), 1), .0014, fn=iris, k=16)
        for hx, hz, r in ((.0046, .0056, .0038), (-.005, -.0072, .0018)):   # ひとみの光（左右とも同じがわ）
            cx = s*ex-hx; band([cx+r*v for v in np.linspace(-.98, .98, 9)], lambda x, cx=cx, r=r, hz=hz: ez+hz-r*1.15*math.sqrt(max(0, 1-((x-abs(cx))/r)**2)), lambda x, cx=cx, r=r, hz=hz: ez+hz+r*1.15*math.sqrt(max(0, 1-((x-abs(cx))/r)**2)), .0022, 'face')
        # 上まつげ：目じりに向かって太く、はねる
        th = _curve([(.0138, .0004), (.022, .0026), (.04, .0042), (.06, .005), (.068, .004), (.0776, .0003)])
        L = sp(E([(.0165, 1.6302), (.0185, 1.6315), (.024, 1.6392), (.033, 1.6456), (.044, 1.6478), (.055, 1.6463), (.064, 1.6418), (.0695, 1.6388), (.0745, 1.6402)]))
        band(X(.0139, .0775, 36), L, lambda x: L(x)+th(x), .0026, 'ink', k=3)
        band(X(.04, .0715, 16), lambda x: lo(x)-.0013*math.sin(pi*(x-.04)/.0315)-.0001, lambda x: lo(x)+.0002, .0014, 'ink', k=2)     # 下まつげ
        F2 = lambda x: up(x)+.0084-.0012*(x-.044)/.02; band(X(.026, .066, 18), F2, lambda x: F2(x)+.0011*math.sin(pi*min(1, max(0, (x-.026)/.04)))+.0001, .0008, fn=lambda p: rgb('#a8644c'), k=1)     # ふたえ
        # まゆ：まっすぐ上がって、目じりの手前でおれる
        bk, bw = ST['brow']; bl = sp([(x, z+bk*(x-.045)-(1-ST['open'])*.012) for x, z in ((.0145, 1.6568), (.03, 1.662), (.046, 1.6675), (.06, 1.6712), (.07, 1.6695), (.0815, 1.6635))]); bt = _curve([(.0145, .0052), (.022, .0084), (.045, .0084), (.062, .0062), (.0815, .0003)])
        band(X(.0145, .0815, 26), bl, lambda x: bl(x)+bt(x)*bw, .0016, fn=lambda p: [v*.55 for v in rgb(ST['hair'])], k=3)
        o += [paint_v(T(ball(.02, 'skin', (.38, .8, 1.42), 14), (.0995*s, .012, 1.627), (8, 0, 20*s)), lambda p: mix(sk, rgb('#c07a60'), .5*_G(p.z, 1.627, .012)*(abs(p.x) < .107)))]
    # 口：かた方の口角だけ少し上げる
    ml = sp([(x, 1.5525+(z-1.5525)*(ST['smile'] if abs(x) > .01 else 1)) for x, z in ((-.0225, 1.5548), (-.0135, 1.5525), (-.005, 1.5528), (0, 1.5522), (.005, 1.5528), (.0145, 1.5536), (.0245, 1.5585))]); mt = _curve([(-.0225, .0002), (-.015, .0012), (0, .0015), (.016, .0013), (.0245, .0002)])
    xs = np.linspace(-.0225, .0245, 26); V = [(x, y(x, z)-.0009, z) for x in xs for z in (ml(x)-mt(x)*.5, ml(x)+mt(x)*.5)]
    q = mk(V, [(2*i, 2*i+2, 2*i+3, 2*i+1) for i in range(25)], 'ink', ang=180); q.data.flip_normals() if q.data.polygons[5].normal.y > 0 else None
    o.append(paint_v(q, lambda p: rgb('#6e3530'))); return o

# ---------------- 髪 ----------------
HC = Vector((0, .012, 1.675)); _T = []
def scalp(az, el, off=0):
    """頭の中心から見た向き（az: 0=正面、+90=左手がわ。el: 0=てっぺん、90=真横）の、頭の表面から off だけ外の点"""
    if not _T: _T.append(tree())
    a, e = math.radians(az), math.radians(el); d = Vector((math.sin(a)*math.sin(e), -math.cos(a)*math.sin(e), math.cos(e)))
    r = _T[0].ray_cast(HC, d); return (r[0] if r[0] else HC+d*.1)+d*off
def lock(P, w, h=.32, n=12, tw=0, root=.55):
    """髪のたば。P は (az, el, off) の並び、または最後だけ点。先がとがり、まん中に山のある平たい形"""
    Q = [scalp(*p) if not isinstance(p, Vector) else p for p in P]; Q = [Vector(q) for q in smoothpts([tuple(q) for q in Q], 5, False)]
    t = np.linspace(0, len(Q)-1, n); Q = [Q[int(i)].lerp(Q[min(len(Q)-1, int(i)+1)], i-int(i)) for i in t]; V, F, k = [], [], 7
    for i, q in enumerate(Q):
        u = i/(n-1); d = (Q[min(i+1, n-1)]-Q[max(0, i-1)]).normalized(); o = q-HC; o = (o-d*o.dot(d)).normalized(); b = d.cross(o)
        if tw: a = tw*u; b, o = b*math.cos(a)+o*math.sin(a), o*math.cos(a)-b*math.sin(a)
        r = w*(root+(1-root)*math.sin(min(1, u*2.2)*pi/2))*(1 if u < .45 else max(0, 1-((u-.45)/.55)**1.7)); r = max(r, 2e-4)
        for x, y in ((-1, -.1), (-.62, .55), (-.2, .92), (.22, .78), (.6, .6), (1, -.1), (0, -.45)): V.append(q+b*x*r+o*y*r*h*2)
    F = [(i*k+j, i*k+(j+1) % k, (i+1)*k+(j+1) % k, (i+1)*k+j) for i in range(n-1) for j in range(k)]+[tuple(range(k))[::-1], tuple((n-1)*k+j for j in range(k))]
    o = mk(V, F, 'hair', ang=42)
    if sum(p.normal.dot(p.center-sum((Vector(v) for v in V[(i//k)*k:(i//k)*k+k]), Vector())/k) for i, p in enumerate(list(o.data.polygons)[:(n-1)*k])) < 0: o.data.flip_normals()
    return o
# はえぎわ：向きごとの、髪がおわる角度（0=正面 180=後ろ）
LINE = _curve([(0, 63), (25, 64), (45, 72), (58, 88), (68, 104), (76, 108), (84, 88), (100, 88), (112, 104), (130, 128), (180, 141)])
def cap(off):
    """頭にそった髪の土台"""
    N, M = 56, 16; V, F = [scalp(0, 0, off(0, 0))], []
    for j in range(1, M+1):
        for i in range(N):
            az = 360*i/N; a = az if az <= 180 else 360-az; e = LINE(a)*j/M; V.append(scalp(az, e, off(a, e/LINE(a)) if j < M else .0005))
    F = [(0, 1+i, 1+(i+1) % N) for i in range(N)]+[(1+(j-1)*N+i, 1+j*N+i, 1+j*N+(i+1) % N, 1+(j-1)*N+(i+1) % N) for j in range(1, M) for i in range(N)]
    o = mk(V, F, 'hair', ang=180)
    if o.data.polygons[0].normal.z < 0: o.data.flip_normals()
    return o
def hair():
    """毛先の動く短い髪。前髪は ST['cut'] で 左わけ・立ち上げ・まん中わけ"""
    o = [cap(lambda a, u: (.013+.027*(1-u)**1.1)*(1-u**4)+.001)]; L = lambda *a, **k: o.append(lock(*a, **k)); cut = ST['cut']
    if cut == 'side':   # わけ目から右（-）へ大きく流す。かた目に少しかかる
        P = 26
        for az, el, w, up in ((-70, 122, .021, .033), (-57, 114, .023, .039), (-43, 117, .021, .042), (-31, 107, .024, .044), (-17, 111, .021, .044), (-5, 99, .019, .041), (5, 109, .0125, .036)):
            L([(P-12+az*.3, 10, .036), (P*.45+az*.45, 44, up+.004), (az*.9, 74, up*.86), (az-4, el, .012)], w)
        for az, el, w, up in ((15, 80, .0125, .044), (24, 91, .015, .043), (34, 95, .017, .041), (43, 106, .02, .04), (55, 110, .021, .039), (68, 121, .021, .033)): L([(P+az*.3, 10, .036), (P+(az-P)*.5, 44, up+.003), (az*.97, 74, up*.86), (az+4, el, .012)], w)
    elif cut == 'up':   # ひたいを出して、前から上へ立ち上げる
        for i, az in enumerate(range(-62, 63, 12)):
            k = (i*3 % 5)/5; L([(az, 63+4*k+abs(az)*.12, .0015), (az*.97+4, 52, .026), (az*.85+9, 34, .05+.008*k), (az*.7+20, 18+6*k, .062+.018*k)], .02, .36, root=.12)
        for i, az in enumerate(range(-50, 51, 20)): k = (i*2 % 3)/3; L([(az, 48, .02), (az+4, 32, .048), (az+8, 14, .062), (az+30, 12+8*k, .076+.012*k)], .022, .36, root=.2)
        for az, el, w in ((-46, 104, .017), (-33, 95, .015), (-21, 101, .013), (-9, 86, .011), (16, 82, .01), (30, 93, .013), (43, 101, .016), (57, 110, .018), (-59, 112, .018)): L([(az*.7, 30, .04), (az*.85, 52, .042), (az, el, .012)], w, root=.2)
    else:               # まん中でわけて、両わきへ流す
        for s in (1, -1):
            for az, el, w, up in ((6, 71, .011, .043), (14, 82, .013, .044), (25, 92, .016, .045), (41, 107, .021, .046), (53, 116, .022, .043), (66, 126, .021, .037)):
                L([(3+s*(3+az*.25), 9, .038), (3+s*az*.42, 40, up+.004), (s*az*.84, 70, up*.9), (s*az, el, .014)], w)
    for s in (1, -1):   # 横：もみあげと、耳にかかる毛、外にはねる毛
        L([(62*s, 40, .014), (70*s, 72, .024), (72*s, 104, .014), (62*s, 131, .007)], .017); L([(78*s, 40, .014), (84*s, 72, .027), (84*s, 100, .022), (77*s, 124, .012)], .022)
        L([(94*s, 40, .014), (99*s, 72, .028), (101*s, 98, .024), (105*s, 120, .022)], .023); L([(112*s, 42, .014), (116*s, 76, .028), (118*s, 104, .024), (124*s, 130, .024)], .024)
        L([(84*s, 28, .014), (88*s, 56, .035), (92*s, 80, .04), (97*s, 100, .052)], .021); L([(106*s, 28, .014), (110*s, 58, .036), (112*s, 84, .043), (118*s, 108, .057)], .022)
    for az in range(-160, 181, 20):   # 後ろ：えりあしへ
        if abs(az) < 126: continue
        L([(az, 40, .014), (az, 76, .028), (az*1.01, 108, .024), (az*1.02, 143+(az//20 % 2)*7, .024)], .026); L([(az+10, 24, .014), (az+10, 58, .038), (az+10, 86, .042), (az+12, 112, .05)], .024)
    # てっぺん：つむじから外へ、毛先が立つ
    for i, az in enumerate(range(-165, 181, 24)):
        if abs(az) < 40: continue
        k = (i*7 % 5)/5; back = abs(az)/180; L([(az-22, 6, .036), (az-10, 24, .042), (az, 42, .043), (az+9, 60+9*k, .044+.014*back+.008*k)], .022+.004*k, .34)
    for i, az in enumerate(range(-150, 181, 36)):
        if abs(az) < 65 and cut != 'up' or abs(az) < 40: continue
        k = (i*3 % 4)/4; back = abs(az)/180; L([(az-60, 4, .042), (az-26, 13, .05), (az-6, 28, .052), (az+10, 44+7*k, .05+.02*back+.01*k)], .021+.004*k, .36)
    return o

def lowhair():
    """かぶとの中におさまる髪（かぶと・ぼうしのとき）"""
    o = [cap(lambda a, u: .0065*(1-u**4)+.0005)]; L = lambda *a, **k: o.append(lock(*a, **k))
    for az, el, w in ((-58, 108, .014), (-44, 100, .014), (-30, 98, .0145), (-15, 95, .0135), (0, 99, .011), (30, 89, .011), (44, 98, .014), (58, 108, .014)): L([(az*.7+6, 55, .005), (az*.85+3, 74, .009), (az, el, .006)], w, .26)
    for s in (1, -1):
        L([(66*s, 70, .006), (72*s, 100, .01), (64*s, 126, .007)], .0145, .26); L([(82*s, 72, .006), (84*s, 100, .013), (78*s, 122, .011)], .017, .26); L([(104*s, 76, .006), (108*s, 102, .014), (110*s, 124, .014)], .02, .28)
    for az in range(-165, 181, 30):
        if abs(az) > 120: L([(az, 76, .006), (az, 104, .014), (az*1.01, 143, .016)], .026, .28)
    return o

def away(z): return .12*min(1, max(0, (1.3-z)/.2))
def body():
    p = []; a = lambda o, c=SUIT: p.append((o, c))
    a(T(ball(.1, s=(1.55, 1.0, 1.3)), (0, .0, 1.33))); a(T(ball(.1, s=(1.2, .86, 1.4)), (0, .005, 1.14))); a(T(ball(.1, s=(1.38, 1.0, 1.0)), (0, .01, .96)))
    a(tube([(0, .02, 1.4), (0, .012, 1.47), (0, .005, 1.54)], [.062, .048, .05]), SKIN); a(tube([(-.18, .01, 1.4), (0, .02, 1.435), (.18, .01, 1.4)], [.05, .062, .05]))
    for s in (1, -1):
        n0 = len(p); a(T(ball(.066), (.195*s, .005, 1.395))); a(tube([(.2*s, .005, 1.4), (.208*s, .005, 1.27), (.215*s, .01, 1.13)], [.055, .052, .041])); a(tube([(.215*s, .01, 1.13), (.219*s, .004, 1.06), (.225*s, 0, .9)], [.041, .045, .029]))
        a(T(ball(.034, s=(.7, 1.1, 1.3)), (.226*s, -.003, .84)), SKIN)
        for i in range(4): a(tube([(.232*s, -.032+.02*i, .825), (.234*s, -.034+.02*i, .775), (.214*s, -.036+.02*i, .752)], [.0125, .0118, .010], k=8), SKIN)
        a(tube([(.218*s, -.03, .86), (.206*s, -.052, .82), (.198*s, -.052, .785)], [.014, .0125, .010], k=8), SKIN)
        for o, _ in p[n0:]:   # 手と太ももがくっつかないように、いったん腕をはなしてから溶かし合わせる
            for q in o.data.vertices: q.co.x += s*away(q.co.z)
        a(tube([(.09*s, .005, .93), (.097*s, 0, .72), (.1*s, -.005, .5)], [.086, .076, .053])); a(tube([(.1*s, -.005, .5), (.101*s, .014, .36), (.1*s, .01, .1)], [.053, .058, .036]))
        a(tube([(.1*s, .03, .055), (.1*s, -.05, .045), (.104*s, -.13, .032)], [.042, .04, .028]))
    b = organic(p, .0095, 5, 9000, name='body'); arm = []
    for q in b.data.vertices:
        d = away(q.co.z); f = d > 0 and abs(q.co.x) > .155+d*.75; arm.append(int(f))
        if f: q.co.x -= math.copysign(d, q.co.x)
    b.data.update(); b['arm'] = arm; return b
def clothes():
    """からだのそうびがないときの服"""
    import bodies as B
    d = {'chest': [B.torso('#', 'cloth'), B.collar('elemx', 1.02), B.strap('dleather')], 'hips': [B.skirt('cloth', .22, 1.12), B.belt('dleather', 'bronze')]}
    add(d, lr({'arm': B.sleeve('cloth', short=True), 'fore': B.bracer('dleather', 'leather')})); return d
def boots():
    import bodies as B; return lr(B.boot('leather', 'dleather'))
SEG = {'hips': [((-.05, 0, .97), (.05, 0, .97), 1.3)], 'chest': [((0, 0, 1.14), (0, 0, 1.4), 1.5), ((-.1, 0, 1.36), (.1, 0, 1.36))], 'head': [((0, 0, 1.5), (0, 0, 1.7))]}
for s, k in ((1, 'L'), (-1, 'R')):
    p = lambda n: J[n+k][0]
    SEG.update({'arm'+k: [(p('arm'), p('fore'))], 'fore'+k: [(p('fore'), p('hand'))], 'hand'+k: [(p('hand'), (.226*s, 0, .75))], 'thigh'+k: [((.097*s, 0, .84), p('shin'))], 'shin'+k: [(p('shin'), p('foot'))], 'foot'+k: [((.1*s, .02, .05), (.1*s, -.12, .04))]})
