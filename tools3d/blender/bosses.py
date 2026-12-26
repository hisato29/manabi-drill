"""ボス10体。{'pal':属性色のかわりの色, 'bones':骨, 'skin':[(なめらかな体, 骨の線)], 'hard':{骨:[固い部品]}} を返す"""
from lib import *
import shields as S, bodies as B, heads as H, weapons as W, hero as HE
N = lambda p, f, o=0: noise.noise(Vector((p.x*f+o, p.y*f, p.z*f)))
def rough(f=9, a=.012, f2=26, a2=.004):   # 岩や皮ふのでこぼこ
    def g(p, n): x, y = N(p, f), N(p, f2, 5); return (x*a+y*a2, 1+.35*x+.35*y)
    return g
def scaly(f=11, a=.012, glow=None, gf=2.2, gw=.05):   # うろこ。glow を渡すと溶岩のようなひび
    def g(p, n):
        d = noise.voronoi(Vector((p.x*f, p.y*f, p.z*f*.8)))[0]; e = d[1]-d[0]; q = min(1, e*2.2); r = [a*(q-.5), .5+.62*q+.2*N(p, 3)]
        if glow:
            c = noise.voronoi(Vector((p.x*gf+N(p, 3)*.3, p.y*gf, p.z*gf)))[0]; w = c[1]-c[0]
            if w < gw: k = 1-w/gw; r[0] -= .02*k; r.append((min(1, k*1.5), glow))
        return r
    return g
def cone(p, d, L, r, m='bone', bend=(0, 0, 0), k=8):
    p, d = Vector(p), Vector(d).normalized(); return tube([p-d*r*.5, p+d*L*.5+Vector(bend)*.35, p+d*L+Vector(bend)], [r, r*.68, .001], m, k, curve=4)
def eye(p, r=.03, m='glow', s=(1.4, .8, .8), rz=0, ry=0): return T(T(ball(r, m, s, 12), rot=(0, ry, rz)), p)
def sym(f): return [T(o, s=(s, 1, 1)) if s < 0 else o for s in (1, -1) for o in flat([f()])]
def wing(P0, P1, tips, m='memb', bone='wbone', r=.05, back=None, sag=.12, claw='bone'):
    """右の翼（+X）。[内側の部品], [外側の部品] を返す。P1（手首）で折れる"""
    P0, P1 = Vector(P0), Vector(P1); tips = [Vector(t) for t in tips]; back = Vector(back)
    def patch(a, b, sc=.2):
        def f(u, v):
            t = a.lerp(b, u); q = P1.lerp(t, v*(1-sc*math.sin(pi*u)*v)); q.y += sag*math.sin(pi*u)*math.sin(pi*min(1, v*.8+.1)); return q
        return surf(f, 7, 8, m, .008, ang=80)
    mid = P0.lerp(P1, .5)+Vector((.05, 0, -.1))
    def inner(u, v):   # 腕のつけ根から手首までの膜
        top = P0.lerp(P1, u); bot = back.lerp(tips[-1], u); q = top.lerp(bot, v*(1-.16*math.sin(pi*u)*v)); q.y += sag*math.sin(pi*u)*math.sin(pi*v*.8); return q
    a = [tube([P0, mid, P1], [r*1.5, r*1.1, r], bone, 10, curve=6), surf(inner, 9, 8, m, .008, ang=80), tube([P1, P1.lerp(tips[-1], .5)+Vector((0, .02, .03)), tips[-1]], [r*.8, r*.5, .004], bone, 7, curve=4)]
    b = [patch(tips[i], tips[i+1]) for i in range(len(tips)-1)]+[tube([P1, P1.lerp(t, .5)+Vector((0, -.01, .05)), t], [r*.85, r*.5, .004], bone, 7, curve=4) for t in tips[:-1]]
    b += [T(ball(r*1.25, bone), P1), cone(P1+Vector((0, 0, r)), (.2, -.3, 1), r*4, r*.7, claw)]; return a, b
def two(d, name, a, b=None):
    d[name+'L'] = flat([a]); d[name+'R'] = [mir(o) for o in flat([a])]
    if b: d['wing2L'] = flat([b]); d['wing2R'] = [mir(o) for o in flat([b])]
def lrb(b):   # 骨の左右を作る。名前の最後が * のもの
    o = {}
    for k, (p, par) in b.items():
        if k[-1] != '*': o[k] = (p, par); continue
        for s, c in ((1, 'L'), (-1, 'R')): o[k[:-1]+c] = ((p[0]*s, p[1], p[2]), par[:-1]+c if par and par[-1] == '*' else par)
    return o
def segs(b, extra=None, w=None):
    """骨の線：子の骨へ向かう線分"""
    o = {}
    for k, (p, _) in b.items():
        ch = [q for q, par in b.values() if par == k]; o[k] = [(p, c, (w or {}).get(k.rstrip('LR'), 1)) for c in ch] or [(p, p)]
    for k, v in (extra or {}).items():
        if k[-1] == '*':
            for s, c in ((1, 'L'), (-1, 'R')): o[k[:-1]+c] = [((q[0][0]*s, *q[0][1:]), (q[1][0]*s, *q[1][1:]), *q[2:]) for q in v]
        else: o[k] = v
    return o
def pal(c, l, d, g): return dict(c=c, l=l, d=d, g=g)

def b1():  # ダークウーズ：飲みこんだ剣や骨が見える、どろどろの魔物
    p = []; C, D, E = '#1f8f80', '#0c3f42', '#47d8b4'; a = lambda o, c=C: p.append((o, c))
    a(T(ball(.62, s=(1.15, .95, .62)), (0, 0, .36)), D); a(T(ball(.5, s=(1.05, .92, 1.1)), (0, 0, .72))); a(T(ball(.36, s=(1.05, .95, 1.15)), (0, -.03, 1.15))); a(tube([(0, 0, 1.3), (.04, .02, 1.6), (.14, .03, 1.78)], [.22, .1, .01]), E)
    rng = np.random.RandomState(5)
    for i in range(13): t = i/13*2*pi; r = .72+.18*rng.rand(); a(T(ball(.17+.1*rng.rand(), s=(1.3, 1.3, .55)), (r*math.cos(t), r*.88*math.sin(t), .07)), D)
    for s in (1, -1):
        a(tube([(.34*s, -.05, .85), (.72*s, -.14, .98), (.98*s, -.3, .74), (1.05*s, -.42, .42)], [.17, .13, .12, .15], curve=5)); 
        for q in (-.12, 0, .12): a(tube([(1.05*s, -.42, .44), ((1.07+q)*s, -.5, .27), ((1.06+q*1.6)*s, -.52, .12)], [.09, .055, .012], curve=3), E)
    for i in range(9): t = rng.uniform(0, 2*pi); a(tube([(.42*math.cos(t), .38*math.sin(t), .95-.1*rng.rand()), (.56*math.cos(t), .5*math.sin(t), .62), (.6*math.cos(t), .55*math.sin(t), .42)], [.03, .05, .07]), E)
    def g(q, n): x = N(q, 2.6); return (.035*x+.01*N(q, 8), 1+.5*x+.25*n.z)
    b = lrb({'body': ((0, 0, .1), None), 'chest': ((0, 0, .7), 'body'), 'head': ((0, 0, 1.1), 'chest'), 'arm*': ((.34, -.05, .85), 'chest'), 'fore*': ((.85, -.2, .9), 'arm*')})
    h = {'head': [], 'chest': [], 'body': []}
    for s in (1, -1): h['head'] += [eye((.15*s, -.325, 1.19), .068, s=(1.5, .6, .62), ry=-14*s), T(ball(.07, 'edcloth0', (1.7, .8, .5)), (.15*s, -.335, 1.25), (0, -20*s, 0)), eye((.14*s, -.37, 1.185), .022, 'ink', (.5, .6, 1.5))]
    h['head'] += [T(ball(.02, 'glow'), (.05, -.36, 1.33)), T(ball(.028, 'glow'), (-.07, -.33, 1.36))]
    m = [(x, .1-.05*math.cos(x*8)) for x in np.linspace(-.24, .24, 9)]
    h['chest'] += [T(prism([(x, z) for x, z in m]+[(x, -z*1.2) for x, z in m[::-1]], .1, 'ink', .02), (0, -.46, .88)), [cone((x, -.51, .88+.1*k-.05*k*math.cos(x*8)), (0, -.1, -k), .1+.03*(i % 2), .024, 'bone') for k in (1, -1) for i, x in enumerate(np.linspace(-.2, .2, 7))]]
    h['body'] += [T(W.w09(), (.5, .1, .95), (10, 158, 20)), T(skull(), (-.42, -.5, .42), (10, 20, -25)), T(ball(.05, 'bone'), (.5, -.52, .3)), tube([(.36, -.55, .22), (.55, -.52, .34)], .024, 'bone', 8), T(S.s05(), (-.62, .15, .62), (-30, 30, 40), .8)]
    h['body'] += [T(ball(r, 'glow', n=10), (x, y, z)) for x, y, z, r in ((.3, -.48, .55, .03), (-.22, -.52, .5, .022), (.12, -.55, .36, .026), (-.5, -.3, .8, .02), (.42, -.3, .98, .018))]
    return dict(pal=pal('#ffd84a', '#fff0a0', '#8a5a00', '#ffe24a'), bones=b, h=1.8, skin=[(organic(p, .032, 6, 15000, g, m='vwet'), segs(b, {'head': [((0, 0, 1.15), (.1, 0, 1.7))], 'fore*': [((.85, -.2, .9), (1.05, -.45, .3))]}))], hard=h)
def skull(k=1): return T([ball(.11, 'bone', (.92, 1.1, .95)), T(box(.12, .1, .07, 'bone', .02), (0, -.06, -.09)), [T(ball(.03, 'ink'), (.042*s, -.1, -.01)) for s in (1, -1)], T(prism([(-.014, 0), (.014, 0), (0, .03)], .02, 'ink', 0), (0, -.112, -.055)), [T(box(.013, .012, .03, 'white', .003), (x, -.112, -.105)) for x in (-.04, -.02, 0, .02, .04)]], s=k)

def muscle(sc, col, dark, belly, hunch=.0, arm=1.0, leg=1.0, belly_r=1.0):
    """人型の筋肉質な体。sc=大きさ。腕の長さ arm、足の長さ leg"""
    p = []; a = lambda o, c=col: p.append((o, c)); H0 = .82*leg
    sh = (.33, .0-hunch, H0+.62); el = (.47, .03-hunch, H0+.62-.36*arm); wr = (.5, -.1-hunch, H0+.62-.7*arm); hd = (.51, -.14-hunch, H0+.62-.82*arm); hp = (.15, 0, H0); kn = (.19, -.08, H0*.52); an = (.2, .03, .09)
    a(T(ball(.2, s=(1.3, .95, .85)), (0, -.02-hunch*.9, H0+.5))); a(T(ball(.19, s=(1.05*belly_r, .95*belly_r, 1.1)), (0, -.02-hunch*.35, H0+.22)), belly); a(T(ball(.17, s=(1.15, 1, .8)), (0, .01, H0+.02)))
    a(tube([(0, .03-hunch, H0+.6), (0, -.03-hunch*1.4, H0+.78)], [.13, .1]))
    for s in (1, -1):
        X = lambda q: (q[0]*s, q[1], q[2])
        a(T(ball(.13, s=(1.1, .7, .8)), (.13*s, -.14-hunch, H0+.52)), belly); a(T(ball(.135), X(sh))); a(tube([X(sh), ((sh[0]+el[0])/2*s, sh[1]-.02, (sh[2]+el[2])/2), X(el)], [.11, .115, .075], curve=4)); a(tube([X(el), ((el[0]*.6+wr[0]*.4)*s, el[1]-.04, el[2]*.6+wr[2]*.4), X(wr)], [.078, .1, .058], curve=4))
        a(T(ball(.075, s=(.75, 1, 1.15)), X(hd)), dark)
        for i in range(4): q = -.055+.037*i; a(tube([(hd[0]*s, hd[1]+q, hd[2]-.04), ((hd[0]+.03)*s, hd[1]+q*1.2-.02, hd[2]-.11), ((hd[0]-.01)*s, hd[1]+q*1.2-.03, hd[2]-.165)], [.027, .025, .02]), dark)
        a(tube([X(hd), ((hd[0]-.05)*s, hd[1]-.07, hd[2]-.03), ((hd[0]-.075)*s, hd[1]-.1, hd[2]-.09)], [.035, .03, .02]), dark)
        a(tube([X(hp), ((hp[0]+kn[0])/2*s, -.06, (hp[2]+kn[2])/2), X(kn)], [.15, .135, .085], curve=4)); a(tube([X(kn), ((kn[0]+an[0])/2*s, .04, kn[2]*.6), X(an)], [.088, .092, .052], curve=4)); a(tube([(an[0]*s, .07, .06), (an[0]*s, -.08, .06), ((an[0]+.02)*s, -.2, .035)], [.06, .075, .055]), dark)
    b = lrb({'body': ((0, 0, H0), None), 'chest': ((0, -hunch*.4, H0+.3), 'body'), 'head': ((0, -.03-hunch*1.4, H0+.76), 'chest'), 'arm*': (sh, 'chest'), 'fore*': (el, 'arm*'), 'hand*': (wr, 'fore*'), 'thigh*': (hp, 'body'), 'shin*': (kn, 'thigh*'), 'foot*': (an, 'shin*')})
    ex = {'body': [((-.1, 0, H0), (.1, 0, H0)), ((0, 0, H0), (0, -.02, H0+.15))], 'chest': [((-.15, -hunch, H0+.48), (.15, -hunch, H0+.48)), ((0, -hunch*.5, H0+.35), (0, -hunch, H0+.6))], 'head': [((0, -.03-hunch*1.4, H0+.8), (0, -.1-hunch*1.6, H0+1.0))], 'hand*': [(wr, (hd[0], hd[1], hd[2]-.12))], 'foot*': [((an[0], .02, .05), (an[0], -.2, .03))]}
    sk = segs(b, ex); return p, b, sk, dict(sh=sh, el=el, wr=wr, hd=hd, hp=hp, kn=kn, an=an, H0=H0, neck=(0, -.03-hunch*1.4, H0+.78))
def scaleall(r, k):
    """体・骨・部品をまとめて大きくする"""
    r['bones'] = {n: (tuple(c*k for c in p), q) for n, (p, q) in r['bones'].items()}; r['h'] *= k; T([list(v) for v in r['hard'].values()], s=k)
    r['skin'] = [(T(o, s=k), {n: [tuple([tuple(c*k for c in e) for e in s[:2]])+tuple(s[2:]) for s in v] for n, v in sg.items()}) for o, sg in r['skin']]; return r

def b2():  # ゴブリンウォーリア
    G, D, L = '#5f8a34', '#3f5f22', '#8aa850'; p, b, sk, j = muscle(1, G, D, L, .1, 1.05, .82, 1.12); n = j['neck']; y, z = n[1], n[2]; a = lambda o, c=G: p.append((o, c))
    a(T(ball(.18, s=(1.05, 1.1, .95)), (0, y-.08, z+.14))); a(T(ball(.12, s=(1.1, .9, .7)), (0, y-.17, z+.05)), L); a(tube([(0, y-.24, z+.17), (0, y-.35, z+.1), (0, y-.38, z+.035)], [.035, .045, .02]), L); a(T(ball(.06, s=(2.4, .8, .6)), (0, y-.22, z+.215)), D)
    for s in (1, -1): a(tube([(.15*s, y-.06, z+.14), (.32*s, y+.0, z+.2), (.52*s, y+.08, z+.3)], [.06, .062, .006], flat=.45, curve=4), L)
    o = organic(p, .017, 5, 15000, rough(8, .012, 30, .004)); hd = {}
    hd['head'] = [sym(lambda: [eye((.072, y-.235, z+.17), .03, ry=20), eye((.072, y-.257, z+.168), .0095, 'ink', (1, 1, 1.5)), cone((.07, y-.24, z+.01), (.25, -.25, 1), .1, .017), T(torus(.028, .006, 'gold'), (.4, y+.03, z+.17), (20, 60, 0))]), T(box(.17, .03, .03, 'ink', .01), (0, y-.27, z+.02)), [cone((x, y-.275, z+.035), (0, -.1, -1), .035, .01) for x in (-.05, -.018, .018, .05)],
                  T(loft([(0, .195, .2), (.06, .19, .195), (.13, .13, .135), (.165, .02, .02)], 'iron', 24, 2), (0, y-.05, z+.21), (-10, 0, 0)), T(torus(.196, .018, 'dark', 30, 8), (0, y-.05, z+.215), (-10, 0, 0)), [T(ball(.012, 'steel', n=8), (.2*math.sin(t), y-.05-.2*math.cos(t), z+.215+.03*math.cos(t))) for t in np.arange(8)*pi/4], cone((0, y-.06, z+.36), (0, 0, 1), .15, .035, 'steel')]
    c = b['chest'][0]; H0 = j['H0']; sh = j['sh']
    hd['chest'] = [tube([(.27*math.cos(t)*1.0, -.1+.2*math.sin(t)-.05, H0+.56-.13*(math.sin(t) < 0)*abs(math.sin(t))) for t in np.linspace(0, 2*pi, 30)], .012, 'dleather', 6), [cone((.2*math.sin(t), -.36+.1*abs(math.sin(t)), H0+.42+.08*abs(math.sin(t))), (0, -.2, -1), .08, .018) for t in (-1.1, -.7, -.3, .3, .7, 1.1)], tube([(-.3, -.02, H0+.62), (-.05, -.3, H0+.42), (.22, -.2, H0+.12)], .035, 'leather', 8, curve=6, flat=.4, up=(0, 1, 0)), T(ball(.035, 'iron'), (-.02, -.31, H0+.4))]
    hd['armR'] = [T(shell(S.circ(.17, 20), .09, .02, 'iron'), (-.42, sh[1]-.02, sh[2]+.05), (0, 0, -90)), [T(cone((0, 0, 0), (-1, -.2+.0*i, .5-.5*i), .14, .03, 'steel'), (-.47, sh[1]-.02, sh[2]+.09-.07*i)) for i in range(3)]]
    hd['foreL'] = [T(tube([(0, 0, .09), (0, 0, -.09)], [.112, .088], 'dleather', 14), ((j['el'][0]*.45+j['wr'][0]*.55), j['el'][1]-.07, (j['el'][2]*.45+j['wr'][2]*.55))), T(torus(.1, .012, 'iron'), ((j['el'][0]*.45+j['wr'][0]*.55), j['el'][1]-.07, (j['el'][2]*.45+j['wr'][2]*.55)))]; hd['foreR'] = [mir(o) for o in hd['foreL']]
    hd['body'] = [B.skirt('leather', .0, 1)[0:0] if 0 else [], surf(lambda u, v: ((.23+.06*v)*math.sin(2*pi*u), .0-(.2+.06*v)*math.cos(2*pi*u), H0+.08-(.3+.06*math.sin(u*44))*v), 44, 5, 'dleather', .012, True), T(torus(.225, .035, 'leather', 30, 8, flat=1.1), (0, 0, H0+.07), s=(1, .88, 1)), T(skull(.7), (0, -.24, H0+.06))]
    q = j['hd']; hd['handR'] = T([tube([(0, 0, -.35), (.01, 0, .2), (-.01, 0, .75)], [.026, .024, .028], 'dwood', 10, curve=4), W.axehead(.6, .4, .4, 'iron', 'steel', th=.04), T(box(.1, .09, .2, 'dark'), (0, 0, .6)), T(tube([(0, 0, .6), (-.14, 0, .64), (-.24, 0, .56)], [.05, .035, .001], 'iron', 7, curve=4)), W.grip(-.12, .1, .03)], (-q[0], q[1]-.03, q[2]-.04), (62, 0, -78))
    return scaleall(dict(pal=pal('#ffb020', '#ffe08a', '#7a4a00', '#ffc23a'), bones=b, h=1.75, skin=[(o, sk)], hard=hd), 1.12)

def b3():  # ファントム：大鎌をもつ亡霊
    def robe(u, v):   # 上から下へ広がるぼろぼろの衣
        a = 2*pi*u; z = 1.62-1.45*v; r = .2+.28*v**.8+.05*math.sin(a*7)*v; z += .28*max(0, v-.7)/.3*(noise.noise(Vector((math.cos(a)*4, math.sin(a)*4, 0)))+.2); return (r*1.15*math.sin(a), .08*v*v*3-r*math.cos(a)*.85, z)
    def hood(u, v):
        a = math.radians(38+284*u); b = v*pi/2; q = math.cos(b)**.7 if v < 1 else .02; return ((.215+.02*math.cos(b))*q*math.sin(a), -.07-.24*q*math.cos(a)+.12*v**3, 1.62+.44*math.sin(b)-.05*(1-v)*math.cos(a))
    b = lrb({'body': ((0, 0, .9), None), 'chest': ((0, 0, 1.3), 'body'), 'head': ((0, -.02, 1.62), 'chest'), 'arm*': ((.24, 0, 1.52), 'chest'), 'fore*': ((.46, -.1, 1.24), 'arm*'), 'hand*': ((.56, -.36, 1.14), 'fore*')})
    h = {'head': [surf(hood, 34, 14, 'gcloth', .014), T(ball(.17, 'ink', (.95, .9, 1.15)), (0, -.03, 1.76)), T(loft([(0, .32, .22, .02), (.05, .25, .2, .0), (.09, .22, .21, -.03)], 'gcloth', 30, 2.1, solid=.012), (0, 0, 1.55)), sym(lambda: [eye((.065, -.19, 1.79), .034, s=(1.5, .7, .75), ry=20)]), T(skull(1.15), (0, -.07, 1.76)), T(prism(star(4, .05, .018), .014, 'gold', .002), (0, -.24, 1.57)), T(gem(.024), (0, -.255, 1.57))]}
    h['body'] = [surf(robe, 48, 16, 'gcloth', .01, True), surf(lambda u, v: tuple(Vector(robe(u, .15+.75*v))*1.0+Vector((.04*math.sin(2*pi*u), -.04*math.cos(2*pi*u), .05))), 48, 10, 'gcloth2', .008, True), [T(T(torus(.04, .011, 'iron', 12, 6), s=(1.5, .9, 1)), (.28*math.sin(t), -.26*math.cos(t)*.95+.02, 1.18-.1*math.cos(t)*0-.05*math.sin(t*1.5)), (90*(i % 2), 0, math.degrees(t))) for i, t in enumerate(np.linspace(-1.9, 1.9, 19))]]
    def arm():
        A, E, Hn = Vector((.22, 0, 1.53)), Vector((.46, -.1, 1.24)), Vector((.56, -.36, 1.14))
        up = [tube([A, A.lerp(E, .5)+Vector((.03, 0, .02)), E], [.12, .11, .1], 'gcloth', 14, curve=4), T(shell(S.half([(0, .13), (.1, .08), (.09, -.07), (0, -.13)]), .07, .014, 'dark', 3), (.27, -.0, 1.57), (0, -35, 90))]
        d = (Hn-E); sl = surf(lambda u, v: tuple(E+d*v*1.0+Vector((math.cos(2*pi*u)*(.09+.03*v), 0, math.sin(2*pi*u)*(.09+.05*v)-(.24*v*v*(math.sin(2*pi*u) < 0)*abs(math.sin(2*pi*u))*(1+.3*math.sin(u*50)))))), 28, 8, 'gcloth', .01, True)
        fo = [sl, tube([E, Hn], [.03, .022], 'bone', 8)]; ha = [T(ball(.045, 'bone', (.8, 1.1, .5)), Hn)]
        for i in range(4): q = Vector((-.045+.03*i, -.02, 0)); ha.append(tube([Hn+q*.6, Hn+q*1.3+Vector((0, -.09, .015)), Hn+q*1.6+Vector((0, -.16, -.03)), Hn+q*1.7+Vector((0, -.2, -.11))], [.014, .013, .011, .002], 'bone', 6, curve=3))
        return up, fo, ha+[tube([Hn+Vector((-.03, 0, 0)), Hn+Vector((-.08, -.05, -.02)), Hn+Vector((-.08, -.11, -.06))], [.013, .012, .002], 'bone', 6, curve=3)]
    u, f, a = arm(); two(h, 'arm', u); two(h, 'fore', f); two(h, 'hand', a)
    sc = [T(cyl(.017, 1.9, 'dwood', 10), (0, 0, .1)), blade([(0, .001, .001, .0), (.1, .03, .01, -.03), (.35, .075, .012, -.03), (.62, .1, .014, .06), (.72, .09, .014, .12)], 'dark', edge='glow', mid=.5)]; T(sc[1], (.72, 0, .9), (0, -98, 0)); sc += [T(box(.09, .06, .13, 'gold', .01), (0, 0, 1.0)), W.both(1.0, .03, d=.035), W.grip(-.25, .2, .02)]
    h['handR'] += T(sc, (-.56, -.42, 1.12), (4, 0, 12)); return scaleall(dict(pal=pal('#5ad0ff', '#c8f4ff', '#1a3a8a', '#7ae4ff'), bones=b, h=2.05, skin=[], hard=h, float=1), 1.12)

def b4():  # ガーゴイル
    G, D, L = '#6a6c7c', '#44464f', '#7f8290'; p, b, sk, j = muscle(1, G, D, L, .08, 1.0, .92); n = j['neck']; y, z = n[1], n[2]; a = lambda o, c=G: p.append((o, c))
    a(T(ball(.15, s=(1, 1.1, 1)), (0, y-.07, z+.13))); a(T(ball(.1, s=(1.0, 1.2, .7)), (0, y-.19, z+.06)), L); a(T(ball(.05, s=(2.6, .9, .6)), (0, y-.2, z+.19)), D); a(tube([(0, y-.23, z+.14), (0, y-.3, z+.1)], [.03, .034]), D)
    for s in (1, -1): a(tube([(.13*s, y-.04, z+.13), (.22*s, y+.03, z+.2), (.29*s, y+.08, z+.3)], [.04, .035, .004], flat=.5), D)
    T0 = [(0, .1, j['H0']-.02), (0, .32, j['H0']-.18), (0, .6, .45), (0, .9, .4), (0, 1.15, .62)]; a(tube(T0, [.1, .085, .065, .045, .02], curve=5)); a(T(ball(.06, s=(1.3, .6, 1.6)), (0, 1.17, .68)), D)
    b.update({'tail1': (T0[0], 'body'), 'tail2': (T0[2], 'tail1'), 'tail3': (T0[3], 'tail2')}); sk.update({'tail1': [(T0[1], T0[2])], 'tail2': [(T0[2], T0[3])], 'tail3': [(T0[3], T0[4])]})
    def g(q, nn): c = noise.voronoi(q*2.3)[0]; w = c[1]-c[0]; r = rough(7, .018, 24, .006)(q, nn); return (r[0]-(.018 if w < .05 else 0), r[1]*(.45 if w < .05 else 1), (.9, '#ff5a2a') if w < .012 else None)
    o = organic(p, .017, 4, 17000, g); H0 = j['H0']; hd = {}
    hd['head'] = [sym(lambda: [eye((.062, y-.225, z+.145), .024, ry=24), cone((.08, y-.02, z+.24), (.5, .1, .6), .36, .05, 'stone', (.02, -.12, .1)), cone((.05, y-.26, z+.015), (.1, -.15, 1), .09, .014), cone((.03, y-.275, z+.04), (0, -.1, -1), .07, .011)]), T(box(.13, .03, .025, 'ink', .008), (0, y-.27, z+.025)), T(shell(star(4, .055, .025), .02, .02, 'stone', 1), (0, y-.23, z+.25)), T(gem(.02), (0, y-.26, z+.25))]
    A, Bb = wing((.12, .12, H0+.56), (.95, .32, H0+1.15), [(1.85, .5, H0+1.0), (1.72, .52, H0+.35), (1.32, .5, H0-.05), (.8, .42, H0+.02)], 'smemb', 'stone', .05, (.14, .18, H0+.2), claw='stone'); two(hd, 'wing', A, Bb)
    b.update(lrb({'wing*': ((.12, .12, H0+.56), 'chest'), 'wing2*': ((.95, .32, H0+1.15), 'wing*')}))
    hd['handL'] = [cone((j['hd'][0]+.0, j['hd'][1]-.075+.043*i, j['hd'][2]-.16), (-.1, -.4, -1), .09, .018, 'stone') for i in range(4)]; hd['handR'] = [mir(o2) for o2 in hd['handL']]
    hd['footL'] = [cone((j['an'][0]+.045*i, -.25, .04), (0, -1, -.15), .1, .022, 'stone') for i in (-1, 0, 1)]; hd['footR'] = [mir(o2) for o2 in hd['footL']]
    hd['chest'] = [T(torus(.15, .025, 'dark', 24, 8), (0, y+.03, z-.04), (15, 0, 0)), [T(T(torus(.03, .009, 'dark', 12, 6), s=(1.5, 1, 1)), (.0+.012*i, y-.13-.012*i, z-.1-.05*i), (0, 75, 90*(i % 2))) for i in range(5)]]
    return scaleall(dict(pal=pal('#ff4a2a', '#ffb08a', '#7a1408', '#ff6a3a'), bones=b, h=2.1, skin=[(o, sk)], hard=hd), 1.2)

def rock(x, y, z, m='rockm', bv=.05, seed=0, r=.03, n=3, col=None):
    """角ばった岩・鉄のかたまり"""
    q = box(x, y, z, 'vcol', bv, seg=2); d = q.modifiers.new('u', 'SUBSURF'); d.subdivision_type = 'SIMPLE'; d.levels = n; bake(q); me = q.data; c = np.ones((len(me.vertices), 4), 'f'); base = np.array(rgb(col or '#6f675c')); no = [v.normal.copy() for v in me.vertices]
    for i, v in enumerate(me.vertices):
        p = v.co+Vector((seed*3.1, seed*1.7, 0)); k = noise.voronoi(p*5)[0]; e = k[1]-k[0]; s = N(p, 6); v.co = v.co+no[i]*(r*s-(.02 if e < .07 else 0)); c[i, :3] = base*(1+.5*s+.25*N(p, 25))*(.4 if e < .07 else 1)
    at = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); at.data.foreach_set('color', c.ravel()); d = q.modifiers.new('d', 'DECIMATE'); d.ratio = .2 if max(x, y, z) > .3 else .08; bake(q); smooth(q, 30); return q
def b5():  # アイアンゴーレム
    b = lrb({'body': ((0, 0, 1.0), None), 'chest': ((0, 0, 1.2), 'body'), 'head': ((0, -.08, 1.95), 'chest'), 'arm*': ((.66, 0, 1.78), 'chest'), 'fore*': ((.86, 0, 1.22), 'arm*'), 'hand*': ((.92, -.05, .72), 'fore*'), 'thigh*': ((.27, 0, .95), 'body'), 'shin*': ((.3, -.02, .55), 'thigh*'), 'foot*': ((.31, 0, .16), 'shin*')})
    I = '#7a7f88'; R = '#6b6155'; h = {}
    h['chest'] = [T(rock(1.1, .62, .72, seed=1, col=R, bv=.12), (0, 0, 1.6)), T(prism(S.half([(0, .34), (.36, .3), (.48, .05), (.3, -.28), (0, -.38)]), .1, 'iron', .02), (0, -.32, 1.58), (6, 0, 0)), T(T(lathe([(.2, 0), (.19, .05), (.15, .07)], 'dark', 8, ang=20), rot=(90, 0, 0)), (0, -.36, 1.6)), T(T(gem(.14, n=6), (0, 0, 0)), (0, -.43, 1.6)), T(torus(.17, .014, 'glow', 40, 6), (0, -.44, 1.6), (90, 0, 0)), [T(ball(.026, 'steel', n=10), (x*s, -.39, z)) for s in (1, -1) for x, z in ((.3, 1.82), (.4, 1.62), (.27, 1.38))], [T(T(S.rune(i, .05), rot=(6, 0, 0)), (x, -.4, 1.78-abs(x)*.3)) for i, x in enumerate((-.24, .24))],
                  T(rock(.5, .4, .3, seed=4, col=R), (0, .28, 1.95), (20, 0, 0)), [T(crystal(.5+.1*i, .08, 'gem', 5), (x, .32, 2.1+.05*i), (-18, x*70, 0)) for i, x in enumerate((-.3, .06, .33))]]
    h['body'] = [T(rock(.62, .46, .34, seed=2, col=R), (0, 0, 1.06)), T(rock(.74, .5, .14, col=I, seed=3, bv=.03), (0, 0, .95)), T(prism(S.half([(0, .1), (.16, .08), (.12, -.14), (0, -.22)]), .08, 'iron', .015), (0, -.27, .92)), T(gem(.05), (0, -.33, .93))]
    h['head'] = [T(rock(.36, .36, .34, seed=5, col=R), (0, -.12, 2.1)), T(prism([(-.2, .16), (.2, .16), (.2, .03), (.05, -.0), (.04, -.13), (-.04, -.13), (-.05, 0), (-.2, .03)], .07, 'iron', .012), (0, -.31, 2.13)), sym(lambda: [T(box(.1, .05, .038, 'glow', .008), (.1, -.315, 2.115), (0, 10, 0)), T(rock(.1, .24, .2, seed=6, col=I), (.21, -.1, 2.1))]), T(prism([(-.03, 0), (.03, 0), (0, .24)], .2, 'iron', .01), (0, -.12, 2.24)), T(rock(.28, .2, .1, seed=7, col=R), (0, -.2, 1.94))]
    def arm(): return [T(rock(.42, .46, .4, seed=8, col=R, bv=.1), (.72, 0, 1.8)), T(shell(S.half([(0, .26), (.2, .18), (.22, -.1), (0, -.24)]), .13, .04, 'iron', 4), (.9, 0, 1.9), (0, -30, 90)), [cone((.9, -.12+.12*i, 2.03), (.5, 0, 1), .22, .05, 'steel') for i in range(3)], T(rock(.24, .26, .4, seed=9, col=R), (.8, 0, 1.45), (0, -12, 0)), T(torus(.17, .02, 'glow', 24, 6), (.84, 0, 1.3), (0, -12, 0))]
    def fore(): return [T(rock(.36, .38, .52, seed=10, col=R, bv=.09), (.9, -.02, .98)), T(loft([(-.13, .23, .24), (.13, .22, .23)], 'iron', 8, 2, bevel=.02, ang=20), (.9, -.02, .98)), T(T(S.rune(2, .07), (0, 0, 0)), (.92, -.28, .98)), T(gem(.05), (1.13, -.02, .98), (0, 0, 90))]
    def hand(): return [T(rock(.4, .42, .32, seed=11, col=R, bv=.08), (.92, -.06, .6)), [T(rock(.11, .16, .2, seed=12+i, col=I, bv=.03), (.92, -.2+.115*i, .41)) for i in range(4)], T(rock(.12, .14, .2, seed=17, col=I, bv=.03), (.71, -.2, .54), (0, 20, 0)), [cone((1.1, -.2+.115*i, .55), (1, 0, 0), .08, .035, 'steel') for i in range(4)]]
    two(h, 'arm', arm()); two(h, 'fore', fore()); two(h, 'hand', hand()); two(h, 'thigh', [T(rock(.34, .36, .44, seed=13, col=R), (.28, 0, .76))]); two(h, 'shin', [T(rock(.36, .38, .4, seed=14, col=R), (.31, 0, .4)), T(prism(S.half([(0, .16), (.13, .1), (.11, -.12), (0, -.18)]), .07, 'iron', .015), (.31, -.22, .46)), T(gem(.035), (.31, -.27, .47))]); two(h, 'foot', [T(rock(.42, .56, .2, seed=15, col=I, bv=.05), (.32, -.07, .11))])
    return dict(pal=pal('#3ad8ff', '#c0f6ff', '#0c4a7a', '#5ae6ff'), bones=b, h=2.45, skin=[], hard=h)

def dhead(p, a, C, D, L, c, sc=1, horns_=2, frill=True):
    """竜の頭。p の位置に -Y 向き。(体の部品を a で足し、固い部品と下あごを返す)"""
    c = Vector(c); q = lambda x, y, z: tuple(c+Vector((x, y, z))*sc)
    a(T(ball(.19*sc, s=(.95, 1.15, .9)), q(0, 0, 0)), C); a(tube([q(0, -.08, .02), q(0, -.3, -.01), q(0, -.52, -.03), q(0, -.6, -.04)], [.15*sc, .115*sc, .09*sc, .06*sc], flat=.75, curve=3), C); a(T(ball(.05*sc, s=(1.5, 1, .8)), q(0, -.58, .025)), D)
    for s in (1, -1): a(tube([q(.06*s, -.3, .09), q(.11*s, -.12, .15), q(.14*s, .06, .13)], [.025*sc, .045*sc, .03*sc]), D); a(T(ball(.08*sc), q(.12*s, .02, -.07)), C)
    jaw = organic([(tube([q(0, .02, -.12), q(0, -.2, -.155), q(0, -.42, -.15), q(0, -.53, -.135)], [.1*sc, .09*sc, .07*sc, .04*sc], flat=.5), C), (tube([q(0, -.1, -.19), q(0, -.4, -.185)], [.05*sc, .03*sc]), L)], .018*sc, 4, 1800, scaly(16/sc, .006))
    hard = [sym_at(c, lambda: [T(eye((0, 0, 0), .034*sc, s=(1.5, .7, .8), ry=18, rz=28), T0(.112*sc, -.165*sc, .075*sc)), T(ball(.013*sc, 'ink', (.6, 1, 1.9), 8), T0(.128*sc, -.19*sc, .076*sc)), T(ball(.012*sc, 'ink', n=8), T0(.035*sc, -.63*sc, .035*sc))]
             +[cone((x*sc, yy*sc, -.075*sc), (.1, -.1, -1), l*sc, .014*sc) for x, yy, l in ((.03, -.58, .08), (.062, -.52, .11), (.075, -.44, .07), (.085, -.36, .08), (.095, -.28, .06))]
             +([cone((.1*sc, .1*sc, .12*sc), (.35, .8, .5), .62*sc, .055*sc, 'horn', (.03, 0, .2*sc), 10), cone((.14*sc, .1*sc, .0), (.6, .8, .1), .34*sc, .038*sc, 'horn', (0, 0, .1*sc))] if horns_ > 1 else [cone((.1*sc, .1*sc, .12*sc), (.3, .8, .5), .45*sc, .045*sc, 'horn', (0, 0, .12*sc))])
             +([cone((.15*sc, .06*sc, (-.06-.05*i)*sc), (1, .6, -.1-.3*i), .16*sc, .022*sc, 'horn') for i in range(3)] if frill else []))]
    jw = [jaw, [cone(q(x*s, yy, -.12), (.05*s, -.1, 1), l*sc, .012*sc) for s in (1, -1) for x, yy, l in ((.03, -.5, .08), (.055, -.44, .09), (.07, -.34, .06), (.08, -.26, .06))], T(ball(.05*sc, 'maw', (.9, 3.4, .5)), q(0, -.22, -.1))]
    return hard, jw
T0 = lambda *a: a
def sym_at(c, f): return [T(o, tuple(c), s=(s, 1, 1)) for s in (1, -1) for o in flat([f()])]
def leg(a, C, D, P, r, toes=3, tl=.14):   # P=[つけ根, ひざ, くるぶし, つま先]
    a(T(ball(r*1.55, s=(.8, 1.2, 1.25)), P[0]), C); a(tube([P[0], (Vector(P[0])+Vector(P[1]))/2, P[1]], [r*1.5, r*1.35, r*.85], curve=4), C); a(tube([P[1], P[2]], [r*.88, r*.6], curve=2), C); a(tube([P[2], P[3]], [r*.62, r*.7]), D)
    for i in range(toes): t = (i-(toes-1)/2)*.5; a(tube([P[3], tuple(Vector(P[3])+Vector((math.sin(t)*tl, -math.cos(t)*tl, -.01)))], [r*.5, r*.34]), D)
    return [cone(tuple(Vector(P[3])+Vector((math.sin(t)*tl*.95, -math.cos(t)*tl*.95, 0))), (math.sin(t), -math.cos(t), -.35), r*1.0, r*.24, 'horn') for t in [(i-(toes-1)/2)*.5 for i in range(toes)]]
def spines(path, L0, L1, r, m='horn', n=14, lean=.5):
    P = smoothpts(path, 8, False); o = []
    for i in np.linspace(0, len(P)-2, n).astype(int): p, q = Vector(P[i][:3]), Vector(P[i+1][:3]); d = (q-p).normalized(); up = Vector((0, -d.z, d.y)); up = -up if up.z < -.2 else up; k = i/len(P); o.append(((tuple(p+up*P[i][3]*.9), tuple(up+d*lean), L0+(L1-L0)*k, r*(1-.5*k)), k))
    return [(cone(*x, m), k) for x, k in o]
def b6():  # ワイバーン：うでが翼になった飛竜
    C, D, L = '#2f7a4c', '#1c4a38', '#a8a860'; p = []; a = lambda o, c=C: p.append((o, c)); hd = {}
    a(T(ball(.34, s=(.92, 1.35, .95)), (0, .1, 1.28))); a(T(ball(.3, s=(1.0, 1.1, 1.05)), (0, -.2, 1.4))); a(T(ball(.26, s=(.85, 1.3, .85)), (0, -.12, 1.2)), L); 
    nk = [(0, -.35, 1.52), (0, -.58, 1.78), (0, -.62, 2.08), (0, -.78, 2.32)]; a(tube(nk, [.22, .155, .13, .14], curve=5)); a(tube([(x, y-.09, z-.05) for x, y, z in nk], [.17, .1, .08, .07], curve=5), L)
    tl = [(0, .45, 1.2), (0, .95, .95), (.12, 1.5, .72), (.35, 2.0, .7), (.62, 2.35, .95)]; a(tube(tl, [.24, .15, .1, .06, .025], curve=6))
    ha, jw = dhead(p, a, C, D, L, (0, -.88, 2.42), .95); hd['head'] = ha; hd['jaw'] = jw
    lg = lambda s: [(.22*s, .22, 1.12), (.32*s, -.05, .72), (.3*s, .22, .3), (.31*s, .1, .07)]
    cl = [leg(a, C, D, lg(s), .1, 3, .2) for s in (1, -1)]; hd['footL'], hd['footR'] = cl
    b = lrb({'body': ((0, .1, 1.25), None), 'chest': ((0, -.15, 1.38), 'body'), 'neck': (nk[0], 'chest'), 'neck2': (nk[2], 'neck'), 'head': ((0, -.8, 2.36), 'neck2'), 'jaw': ((0, -.86, 2.3), 'head'), 'tail1': (tl[0], 'body'), 'tail2': (tl[1], 'tail1'), 'tail3': (tl[2], 'tail2'), 'tail4': (tl[3], 'tail3'), 'thigh*': (lg(1)[0], 'body'), 'shin*': (lg(1)[1], 'thigh*'), 'foot*': (lg(1)[2], 'shin*'), 'wing*': ((.2, -.1, 1.55), 'chest'), 'wing2*': ((1.25, .0, 2.25), 'wing*')})
    A, Bb = wing((.2, -.1, 1.55), (1.25, .0, 2.25), [(2.75, .35, 2.45), (2.75, .4, 1.6), (2.3, .42, 1.0), (1.5, .4, .85)], 'memb', 'wbone', .075, (.22, .4, 1.2), .18); two(hd, 'wing', A, Bb)
    hd['chest'] = []; hd['neck'] = []; hd['neck2'] = []; hd['tail1'] = []; hd['tail2'] = []; hd['tail3'] = []; hd['body'] = []
    for o, k in spines([(*q, r) for q, r in zip(nk[::-1], (.13, .12, .15, .2))], .1, .16, .035, n=9): hd['neck2' if k < .45 else 'neck'].append(o)
    for o, k in spines([(0, -.15, 1.62, .1), (0, .2, 1.52, .1), (0, .5, 1.3, .16), (0, .95, .98, .14), (.12, 1.5, .73, .09), (.35, 2.0, .71, .05)], .17, .07, .04, n=13): hd['body' if k < .35 else 'tail1' if k < .6 else 'tail2' if k < .8 else 'tail3'].append(o)
    hd['tail4'] = [T(shell([(0, .3), (.13, .06), (.05, -.1), (-.05, -.1), (-.13, .06)], .03, .04, 'horn', 2, ang=15), (.68, 2.43, 1.05), (-60, 0, -45))]
    sk = segs(b, {'body': [((0, -.02, 1.25), (0, .3, 1.25), 1.6)], 'chest': [((0, -.2, 1.4), (0, -.3, 1.45), 1.4)], 'head': [((0, -.8, 2.4), (0, -1.4, 2.4))], 'jaw': [((0, 5, 0), (0, 5, 0))], 'foot*': [(lg(1)[2], lg(1)[3]), (lg(1)[3], (.31, -.1, .06))], 'tail4': [(tl[3], tl[4])], 'wing*': [((.24, -.1, 1.55), (.3, -.1, 1.58))], 'wing2*': [((9, 9, 9), (9, 9, 9))]})
    return dict(pal=pal('#ffc81a', '#fff0a0', '#7a5a00', '#ffd23a'), bones=b, h=2.7, skin=[(organic(p, .026, 4, 24000, scaly(12, .014)), sk)], hard=hd, memb=('#8a8a3a', '#24563c'))

def quad(a, C, D, z=1.0, k=1, r=.12, y0=-.38, y1=.62, w=.27, paw=.17):
    F = lambda s: [(w*s, y0+.02, z+.02), ((w+.07)*s, y0+.08, z*.52), ((w+.05)*s, y0-.02, .14*k), ((w+.05)*s, y0-.08, .07*k)]; Bk = lambda s: [(w*.95*s, y1-.05, z), ((w+.08)*s, y1-.12, z*.54), ((w+.05)*s, y1+.12, z*.3), ((w+.05)*s, y1+.0, .07*k)]
    return F, Bk, [leg(a, C, D, F(s), r, 3, paw) for s in (1, -1)]+[leg(a, C, D, Bk(s), r*1.12, 3, paw) for s in (1, -1)]
def b7():  # キマイラ：獅子の体・山羊の頭・蛇の尾・竜の翼
    C, D, L, M = '#a8702e', '#7a4a1e', '#d8b070', '#4a1e12'; p = []; a = lambda o, c=C: p.append((o, c)); hd = {}
    a(T(ball(.32, s=(1.0, 1.2, 1.05)), (0, -.32, 1.12))); a(tube([(0, -.3, 1.1), (0, .1, 1.05), (0, .6, 1.08)], [.33, .27, .29], curve=4)); a(T(ball(.22, s=(1, 1, 1.1)), (0, -.5, 1.02)), L)
    F, Bk, cl = quad(a, C, D, 1.02, 1, .125); a(tube([(0, -.5, 1.3), (0, -.72, 1.5)], [.24, .2])); Hc = Vector((0, -.85, 1.6)); a(T(ball(.2, s=(1, 1.05, 1)), tuple(Hc))); a(T(ball(.12, s=(1.05, 1.1, .8)), (0, -1.05, 1.54)), L); a(T(ball(.045, s=(1.2, .8, .8)), (0, -1.17, 1.6)), M); a(T(ball(.05, s=(2.7, .9, .6)), (0, -1.0, 1.71)), D)
    for s in (1, -1): a(T(ball(.06, s=(1, .5, 1)), (.16*s, -.8, 1.79)), D)
    # 山羊の頭
    G = '#8a8078'; a(tube([(.1, -.25, 1.35), (.2, -.32, 1.72), (.22, -.42, 1.95)], [.15, .1, .09], curve=4), G); a(T(ball(.1, s=(.9, 1.2, 1)), (.22, -.47, 2.0)), G); a(tube([(.22, -.5, 2.0), (.22, -.7, 1.9)], [.08, .055]), G)
    tl = [(0, .82, 1.12), (0, 1.15, 1.2), (-.12, 1.4, 1.55), (-.3, 1.3, 1.95), (-.42, 1.02, 2.12)]; a(tube(tl, [.09, .085, .08, .075, .06], curve=6), '#3f7a34'); a(T(ball(.09, s=(1.1, 1.5, .7)), (-.46, .92, 2.13)), '#4f8a3a')
    b = lrb({'body': ((0, .3, 1.05), None), 'chest': ((0, -.1, 1.08), 'body'), 'neck': ((0, -.5, 1.3), 'chest'), 'head': ((0, -.75, 1.52), 'neck'), 'jaw': ((0, -.92, 1.5), 'head'), 'goat': ((.12, -.28, 1.45), 'chest'), 'goat2': ((.22, -.4, 1.9), 'goat'), 'tail1': (tl[0], 'body'), 'tail2': (tl[1], 'tail1'), 'tail3': (tl[2], 'tail2'), 'tail4': (tl[3], 'tail3'), 'arm*': (F(1)[0], 'chest'), 'fore*': (F(1)[1], 'arm*'), 'hand*': (F(1)[2], 'fore*'), 'thigh*': (Bk(1)[0], 'body'), 'shin*': (Bk(1)[1], 'thigh*'), 'foot*': (Bk(1)[2], 'shin*'), 'wing*': ((.16, -.05, 1.35), 'chest'), 'wing2*': ((.95, .2, 2.05), 'wing*')})
    hd['handL'], hd['handR'], hd['footL'], hd['footR'] = cl
    mane = []; rng = np.random.RandomState(1)
    for ring_, (R, L0, yy) in enumerate(((.17, .3, -.8), (.21, .36, -.7), (.24, .4, -.58), (.26, .42, -.46))):
        n = 15+ring_*2
        for i in range(n): t = 2*pi*(i+.5*(ring_ % 2))/n; d = Vector((math.sin(t), .75+.25*rng.rand(), math.cos(t))).normalized(); q = Vector((0, yy, 1.57-.06*ring_))+Vector((math.sin(t), 0, math.cos(t)))*R*.8; mane.append(tube([q, q+d*L0*.5+Vector((0, 0, .02)), q+d*L0*(.85+.3*rng.rand())+Vector((0, .02, -.1))], [.065, .06, .002], 'mane' if rng.rand() < .7 else 'mane2', 7, curve=3, flat=.6))
    hd['neck'] = mane[32:]; hd['head'] = mane[:32]+[sym(lambda: [eye((.082, -1.02, 1.655), .032, ry=22), T(ball(.011, 'ink', (.7, 1, 1.7), 8), (.082, -1.045, 1.655)), cone((.05, -1.13, 1.52), (0, -.1, -1), .13, .02), cone((.026, -1.15, 1.51), (0, -.1, -1), .05, .01)])]
    jaw = organic([(tube([(0, -.9, 1.44), (0, -1.1, 1.43)], [.09, .06], flat=.6), L)], .02, 3, 800, rough()); hd['jaw'] = [jaw, T(ball(.06, 'maw', (1, 1.5, .5)), (0, -1.03, 1.475)), [cone((.045*s, -1.12, 1.45), (0, -.1, 1), .08, .014) for s in (1, -1)], [tube([(.03*x, -1.05, 1.4), (.035*x, -1.08, 1.27), (.02*x, -1.04, 1.16)], [.03, .024, .001], 'mane', 6) for x in (-1, 0, 1)]]
    hd['goat2'] = [[tube([(.22+.05*s, -.42, 2.08), (.22+.13*s, -.3, 2.25), (.22+.2*s, -.12, 2.2), (.22+.24*s, -.1, 2.02), (.22+.28*s, -.22, 1.95)], [.04, .038, .03, .02, .001], 'horn', 9, curve=5), eye((.22+.075*s, -.52, 2.03), .02), tube([(.22+.08*s, -.42, 2.0), (.22+.2*s, -.4, 1.94)], [.03, .004], 'mane2', 6, flat=.4)] for s in (1, -1)]+[tube([(.22, -.68, 1.87), (.22, -.68, 1.72)], [.03, .001], 'lcloth', 6)]
    hd['tail4'] = [[eye((-.46+.06*s, .86, 2.17), .018), cone((-.47+.03*s, .82, 2.1), (0, -.3, -1), .07, .009)] for s in (1, -1)]+[tube([(-.47, .8, 2.1), (-.48, .7, 2.09), (-.5, .63, 2.12)], [.008, .007, .001], 'mane2', 5)]
    A, Bb = wing((.16, -.05, 1.35), (.95, .2, 2.05), [(1.95, .5, 2.2), (1.95, .55, 1.55), (1.6, .55, 1.1), (1.0, .5, 1.0)], 'memb', 'wbone', .055, (.18, .35, 1.25), .14); two(hd, 'wing', A, Bb)
    sk = segs(b, {'body': [((0, .15, 1.05), (0, .7, 1.08), 1.5)], 'chest': [((0, -.1, 1.08), (0, -.45, 1.12), 1.6)], 'head': [((0, -.8, 1.58), (0, -1.15, 1.58))], 'jaw': [((9, 9, 9), (9, 9, 9))], 'goat2': [((.22, -.4, 1.95), (.22, -.7, 1.92))], 'tail4': [(tl[3], (-.46, .85, 2.13))], 'hand*': [(F(1)[2], (F(1)[3][0], F(1)[3][1]-.15, .06))], 'foot*': [(Bk(1)[2], Bk(1)[3]), (Bk(1)[3], (Bk(1)[3][0], Bk(1)[3][1]-.15, .06))], 'wing*': [((.18, -.05, 1.35), (.24, -.03, 1.38), .5)], 'wing2*': [((9, 9, 9), (9, 9, 9))]})
    return scaleall(dict(pal=pal('#ff6a1a', '#ffc08a', '#7a2408', '#ff8a3a'), bones=b, h=2.2, skin=[(organic(p, .022, 5, 20000, rough(12, .008, 40, .004)), sk)], hard=hd, memb=('#7a2a1a', '#5a3420')), 1.1)

def humanoid(parts, k, skin=True, body=None):
    """主人公と同じ骨に、よろいを着せて大きくしたボス"""
    b = {('body' if n == 'hips' else n): (p, 'body' if q == 'hips' else q) for n, (p, q) in HE.J.items()}; sg = {('body' if n == 'hips' else n): v for n, v in HE.SEG.items()}
    h = {('body' if n == 'hips' else n): v for n, v in parts.items()}
    return b, sg, h
def b8():  # デスナイト
    r = B.plate('black', 'elem', 'dark', 1.42, 3, spike='dark', sk='dcloth'); r['hips'] += [B.shell_strip('dcloth', 'elem', .5)]; r['chest'] += [T(skull(.62), (0, -.17, 1.3))]; r['chest'] = [o for o in flat(r['chest'])]
    d = B.build(**r, cape_=B.cape('dcloth', 1.2, .24, 1.9, torn=.32)); add(d, {'head': [H.knight('black', 'elem', 'glow', .045, 1.05), H.horns('dark', 1.5, 1.35, .04, (.1, .01, .09), 1.0, 'elem'), H.horns('dark', .8, .4, .024, (.12, .02, .02), .6), H.crest('dark', .06, .016), [T(eye((.05*s, -.17, 1.688), .013, s=(2, .5, .8), ry=14*s)) for s in (1, -1)]]})
    HE.SUIT = '#14161f'; sk = HE.body(); add(d, A_gaunt('black', 'elem'), H_boots())
    sw = [blade([(.16, .05, .022), (.22, .1, .024), (.5, .078, .022), (.95, .09, .022), (1.15, .07, .02), (1.5, .001, .001)], 'black', core='glow', edge='steel', core_w=.16, mid=.72)]
    for s in (1, -1): sw += [W.spikes((.34, .5, .66, .82), .075, .075, 'dark', s, up=-.05), tube([(0, 0, .14), (.13*s, 0, .13), (.24*s, 0, .2), (.26*s, 0, .33)], [.04, .034, .026, .001], 'dark', 8, curve=5, flat=.7), tube([(.05*s, 0, .12), (.14*s, 0, .05), (.13*s, 0, -.05)], [.024, .018, .001], 'dark', 6, curve=4)]
    sw += [T(skull(.62), (0, -.03, .16)), W.both(.24, .03, d=.034), W.grip(-.24, .1, .022, 'black', 'elemd', 12), W.pommel(-.27, .04, 'dark')]
    add(d, {'handR': T(sw, (-.226, -.01, .8), (78, 0, 0))}); b, sg, h = humanoid(d, 1); return scaleall(dict(pal=pal('#8a3aff', '#d0a8ff', '#36107a', '#b06aff'), bones=b, h=1.95, skin=[(sk, sg)], hard=h), 1.3)
def A_gaunt(m, t):
    import accs; return accs.gaunt(m, t, True, True)
def H_boots(): return lr(B.boot('black', 'dark'))

def b9():  # ヘルドラゴン：体じゅうに溶岩が走る巨竜
    C, D, L = '#7a1c1c', '#3a1014', '#c8782e'; p = []; a = lambda o, c=C: p.append((o, c)); hd = {}
    a(T(ball(.5, s=(1.0, 1.15, 1.05)), (0, -.3, 1.5))); a(tube([(0, -.25, 1.48), (0, .35, 1.4), (0, 1.0, 1.42)], [.5, .44, .42], curve=4)); a(T(ball(.4, s=(.95, 1.1, 1.05)), (0, -.48, 1.38)), L); a(tube([(0, -.3, 1.2), (0, .8, 1.16)], [.33, .3]), L)
    F, Bk, cl = quad(a, C, D, 1.35, 1.25, .19, -.42, 1.0, .42, .27); hd['handL'], hd['handR'], hd['footL'], hd['footR'] = cl
    nk = [(0, -.65, 1.72), (0, -1.0, 2.1), (0, -1.02, 2.6), (0, -1.22, 2.98)]; a(tube(nk, [.36, .27, .215, .22], curve=5)); a(tube([(x, y-.13, z-.08) for x, y, z in nk], [.28, .18, .13, .12], curve=5), L)
    tl = [(0, 1.35, 1.38), (0, 2.1, 1.05), (.25, 2.9, .75), (.7, 3.5, .75), (1.2, 3.8, 1.1)]; a(tube(tl, [.38, .26, .18, .11, .04], curve=6))
    ha, jw = dhead(p, a, C, D, L, (0, -1.38, 3.14), 1.5); hd['head'] = ha+[sym(lambda: [cone((.1, -1.2, 3.42), (.25, .5, 1), .5, .06, 'horn', (0, -.12, .1))]), [cone((0, -1.6-.2*i, 3.33-.03*i), (0, .3, 1), .15-.03*i, .035, 'horn') for i in range(3)]]; hd['jaw'] = jw
    b = lrb({'body': ((0, .6, 1.4), None), 'chest': ((0, -.05, 1.45), 'body'), 'neck': (nk[0], 'chest'), 'neck2': (nk[2], 'neck'), 'head': ((0, -1.25, 3.04), 'neck2'), 'jaw': ((0, -1.36, 2.96), 'head'), 'tail1': (tl[0], 'body'), 'tail2': (tl[1], 'tail1'), 'tail3': (tl[2], 'tail2'), 'tail4': (tl[3], 'tail3'), 'arm*': (F(1)[0], 'chest'), 'fore*': (F(1)[1], 'arm*'), 'hand*': (F(1)[2], 'fore*'), 'thigh*': (Bk(1)[0], 'body'), 'shin*': (Bk(1)[1], 'thigh*'), 'foot*': (Bk(1)[2], 'shin*'), 'wing*': ((.28, .05, 1.85), 'chest'), 'wing2*': ((1.6, .4, 3.05), 'wing*')})
    A, Bb = wing((.28, .05, 1.85), (1.6, .4, 3.05), [(3.7, 1.0, 3.4), (3.8, 1.1, 2.3), (3.2, 1.15, 1.5), (2.0, 1.0, 1.3)], 'memb', 'wbone', .11, (.3, .8, 1.7), .3); two(hd, 'wing', A, Bb)
    for n in ('chest', 'neck', 'neck2', 'tail1', 'tail2', 'tail3', 'body'): hd[n] = []
    for o, k in spines([(*q, r) for q, r in zip(nk[::-1], (.2, .2, .25, .33))], .2, .34, .07, n=9): hd['neck2' if k < .45 else 'neck'].append(o)
    for o, k in spines([(0, -.35, 1.95, .1), (0, .35, 1.78, .1), (0, 1.0, 1.75, .1), (0, 1.35, 1.4, .36), (0, 2.1, 1.05, .25), (.25, 2.9, .75, .17), (.7, 3.5, .75, .1)], .38, .13, .08, n=17): hd['chest' if k < .12 else 'body' if k < .42 else 'tail1' if k < .62 else 'tail2' if k < .82 else 'tail3'].append(o)
    hd['tail4'] = [cone(tuple(Vector((1.2, 3.8, 1.1))+Vector((0, 0, 0))), d, l, .07, 'horn') for d, l in (((.7, .4, .7), .5), ((1, -.3, .3), .36), ((-.2, .9, .4), .36), ((.4, .2, -1), .26))]
    sk = segs(b, {'body': [((0, .3, 1.4), (0, 1.1, 1.42), 1.5)], 'chest': [((0, -.05, 1.45), (0, -.5, 1.5), 1.5)], 'head': [((0, -1.3, 3.1), (0, -2.2, 3.1))], 'jaw': [((9, 9, 9), (9, 9, 9))], 'tail4': [(tl[3], tl[4])], 'hand*': [(F(1)[2], (F(1)[3][0], F(1)[3][1]-.25, .06))], 'foot*': [(Bk(1)[2], Bk(1)[3]), (Bk(1)[3], (Bk(1)[3][0], Bk(1)[3][1]-.25, .06))], 'wing*': [((.3, .05, 1.85), (.4, .08, 1.95), .5)], 'wing2*': [((9, 9, 9), (9, 9, 9))]})
    return dict(pal=pal('#ff7a1a', '#ffd08a', '#7a2400', '#ff9a2a'), bones=b, h=3.5, skin=[(organic(p, .036, 4, 34000, scaly(7.5, .03, '#ff7a18', 1.7, .045)), sk)], hard=hd, memb=('#b83a16', '#4a1418'))

DEMONR = [(1.488, .02, -.085, -.03), (1.5, .042, -.099, .0), (1.52, .064, -.104, .03), (1.55, .083, -.106, .065), (1.585, .095, -.105, .092), (1.62, .101, -.103, .108), (1.66, .105, -.106, .118),
         (1.70, .106, -.106, .12), (1.74, .1, -.098, .114), (1.775, .082, -.078, .095), (1.8, .052, -.046, .062), (1.812, .01, -.0, .02)]

def demon_head():
    """魔王の顔（主人公とは別の顔）"""
    h = loft([(z, w, (b-f)/2, (b+f)/2) for z, w, f, b in DEMONR], 'skin', 32, 2.15, sub=1, ang=80)
    T(h, s=1); dg = BVHTree.FromPolygons([v.co for v in h.data.vertices], [p.vertices for p in h.data.polygons])
    def y(x, z):
        r = dg.ray_cast(Vector((x, -1, z)), Vector((0, 1, 0))); return r[0].y if r[0] else -.08
    def decal(pts, m, off=.0015):
        cx = sum(p[0] for p in pts)/len(pts); cz = sum(p[1] for p in pts)/len(pts); n = len(pts)
        V = [(cx, y(cx, cz)-off, cz)]+[(cx+(a-cx)*q, y(cx+(a-cx)*q, cz+(b-cz)*q)-off, cz+(b-cz)*q) for q in (.5, 1) for a, b in pts]
        F = [(0, 1+i, 1+(i+1) % n) for i in range(n)]+[(1+i, 1+n+i, 1+n+(i+1) % n, 1+(i+1) % n) for i in range(n)]
        o = mk(V, F, m, ang=180)
        if sum(p.normal.y for p in o.data.polygons) > 0: o.data.flip_normals()
        return o
    o = [h]; ell = lambda cx, cz, a, b, n=14: [(cx+a*math.cos(2*pi*i/n), cz+b*math.sin(2*pi*i/n)) for i in range(n)]
    for s in (1, -1):
        X = lambda P: [(x*s, z) for x, z in P]; Q = lambda P: [tuple(a) for a in smoothpts(P, 4)]
        eye = Q([(.02, 1.634), (.032, 1.648), (.05, 1.6515), (.066, 1.644), (.063, 1.633), (.044, 1.626), (.028, 1.6275)])
        o += [decal(X(eye), 'face', .001), decal(X(ell(.0435, 1.6385, .0108, .0128)), 'eye', .0022), decal(X(ell(.0435, 1.638, .0052, .007)), 'ink', .003), decal(X(ell(.0475, 1.6435, .003, .0032, 8)), 'face', .004)]
        o += [decal(X([(.0185, 1.6345), (.031, 1.650), (.05, 1.6545), (.067, 1.6465), (.073, 1.6435), (.069, 1.653), (.052, 1.661), (.03, 1.656)]), 'ink', .0035)]
        o += [decal(X([(.017, 1.666), (.05, 1.6815), (.075, 1.673), (.05, 1.6745), (.019, 1.6595)]), 'hair', .003), decal(X([(.03, 1.6255), (.045, 1.6235), (.061, 1.6295), (.045, 1.6215)]), 'ink', .002)]
        o += [T(ball(.02, 'skin', (.45, .8, 1.35), 12), (.106*s, .008, 1.632), (0, 0, 14*s))]
    o += [tube([(0, -.1, 1.648), (0, -.109, 1.618), (0, -.121, 1.599), (0, -.1, 1.59)], [.004, .0075, .0095, .005], 'skin', 8, curve=4, ang=80), decal([(-.021, 1.5585), (-.008, 1.5605), (0, 1.5595), (.008, 1.5605), (.024, 1.5605), (.009, 1.556), (-.009, 1.5555)], 'lip', .0015)]
    return o
def b10():  # 魔王ゼノヴァ
    r = B.plate('black', 'gold', 'elemd', 1.4, 3, wing='elemd', sk='dcloth'); r['hips'] += [B.skirt('dcloth', .86, 2.0, 24, fold=.07), B.hem('elem', .86, 2.0, .01, open_=24), B.shell_strip('elemd', 'gold', .6)]; y = B.front(1.31, 0, 1.11)
    r['chest'] += [T(gem(.055, s=(.8, 1, 1.3)), (0, y-.03, 1.3)), T(prism(star(4, .11, .04), .014, 'gold', .003), (0, y-.01, 1.3)), T(loft([(1.4, .16, .12, .02), (1.5, .17, .14, .05), (1.66, .24, .18, .09)], 'dcloth', 30, 2.1, 62, 298, solid=.012)), tube([(.24*math.sin(t), .09-.18*math.cos(t), 1.66) for t in np.linspace(math.radians(62), math.radians(298), 30)], .01, 'gold', 6)]
    d = B.build(**r, cape_=B.cape('edcloth', 1.36, .25, 2.2, torn=.14)); HE.SUIT = '#14101f'; HE.SKIN = '#cbbfe0'; sk = HE.body(); add(d, A_gaunt('black', 'gold'), H_boots())
    hd = demon_head()
    for o in flat(hd):
        for i, m in enumerate(o.data.materials):
            q = {'skin': 'pale', 'eye': 'glow', 'face': 'ink', 'hair': 'ink'}.get(m.name)
            if q: o.data.materials[i] = mat(q)
    hair = [tube([(x, .02, 1.79), (x*1.7, .1, 1.72), (x*2.0, .14, 1.45), (x*2.6, .18, 1.12+.1*abs(x)*8)], [.04, .055, .05, .001], 'whair', 8, curve=5, flat=.5) for x in np.linspace(-.1, .1, 9)]+[loft([(1.66, .108, .09, .035), (1.72, .115, .112, .014), (1.77, .1, .1, .012), (1.812, .05, .05, .014)], 'whair', 24, 2.1, sub=1)]
    hair += [tube([(.02*s, -.09, 1.8), (.09*s, -.11, 1.74), (.118*s, -.08, 1.6), (.12*s, -.09, 1.42)], [.02, .032, .026, .001], 'whair', 8, curve=5, flat=.45) for s in (1, -1)]
    crown = [H.ring('gold', .085, .124, .02), [cone((.12*math.sin(t), .01-.13*math.cos(t), 1.75), (math.sin(t)*.35, -math.cos(t)*.35, 1), .16 if i % 2 == 0 else .1, .017, 'gold') for i, t in enumerate(np.linspace(-1.2, 1.2, 7))], H.gemf(.09, .028, -.145, s=(.8, 1, 1.4)), H.horns('horn', 1.8, 1.65, .046, (.09, .02, .1), .8, 'gold'), H.horns('horn', 1.1, .7, .026, (.115, .03, .05), -.8, 'gold')]
    add(d, {'head': [hd, hair, crown]}); b, sg, h = humanoid(d, 1)
    A, Bb = wing((.1, .13, 1.36), (.78, .3, 2.1), [(1.75, .5, 2.35), (1.75, .55, 1.65), (1.42, .55, 1.12), (.9, .48, .9)], 'memb', 'wbone', .042, (.12, .2, 1.0), .12); two(h, 'wing', A, Bb); b.update(lrb({'wing*': ((.1, .13, 1.36), 'chest'), 'wing2*': ((.78, .3, 2.1), 'wing*')}))
    st = [T(cyl(.018, 1.9, 'black', 10), (0, 0, .1)), T(ball(.09, 'gem', n=24), (0, 0, 1.22)), T(torus(.13, .009, 'gold', 40, 8), (0, 0, 1.22), (75, 20, 0)), [T(tube([(0, 0, .98), (.12, 0, 1.05), (.17, 0, 1.24), (.07, 0, 1.46)], [.026, .024, .018, .001], 'horn', 8, curve=5), rot=(0, 0, q)) for q in (0, 120, 240)], [T(torus(.024, .009, 'gold'), (0, 0, z)) for z in (.92, .4, -.3, -.8)], cone((0, 0, -.85), (0, 0, -1), .2, .03, 'gold'), T(skull(.5), (0, -.03, .98))]
    h['handR'] = h.get('handR', [])+T(st, (-.226, -.03, .8)); return scaleall(dict(pal=pal('#ff2a6a', '#ffb0c8', '#6a0a3a', '#ff4a8a'), bones=b, h=2.05, skin=[(sk, sg)], hard=h, memb=('#7a1440', '#1c1428')), 1.5)
ALL = {f'k{i}': globals()[f'b{i}'] for i in range(1, 11)}
def make(d):
    """ボスを組み立てて (設定, 骨組み, [メッシュ]) を返す"""
    reset(); EXTRA.clear(); EXTRA.update({'gcloth': ('#34346e', 0, .85, 0), 'gcloth2': ('#1e1e48', 0, .85, 0), 'stone': ('#5c5e6c', 0, .8, 0), 'edcloth0': ('#0c3f42', .1, .15, 0), 'maw': ('#a02a3a', 0, .35, .25), 'mane': ('#5a2412', 0, .7, 0), 'mane2': ('#8a4a1c', 0, .7, 0), 'smemb': ('#4a4a58', 0, .75, 0), 'pale': ('#cbbfe0', 0, .5, 0), 'whair': ('#d8d4ee', 0, .4, 0), 'memb': ('#6a3a2a', 0, .6, .12), 'wbone': ('#3a2a2a', 0, .5, 0), 'vwet': ('#ffffff', .15, .12, 0)})
    M = {'k6': ('#8a8a3a', '#24563c'), 'k7': ('#7a2a1a', '#5a3420'), 'k9': ('#b83a16', '#4a1418'), 'k10': ('#8a1446', '#1c1428')}.get(d)
    if M: EXTRA['memb'] = (M[0], 0, .6, .12); EXTRA['wbone'] = (M[1], 0, .5, 0)
    HE.SUIT, HE.SKIN = '#2a3048', '#f0c3a0'; r = ALL[d](); ELEM['x'] = r['pal']; set_elem('x')
    arm = rig('rig', r['bones']); obs = []; hard = [(k, join(v, 'P_'+k)) for k, v in r['hard'].items() if flat([v])]; keep = {o.name for _, o in hard}|{o.name for o, _ in r['skin']}|{'rig'}
    for o in list(bpy.data.objects):
        if o.name not in keep: bpy.data.objects.remove(o)
    ao([o for _, o in hard]+[o for o, _ in r['skin']], .3, .75, .22)
    for o, s in r['skin']: skin(o, arm, {k: v for k, v in s.items() if k in r['bones']}); o.name = 'S_'+o.name; obs.append(o)
    return r, arm, obs+[o for _, o in hard]
