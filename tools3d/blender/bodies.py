"""からだ22種。主人公の体に合わせて、骨ごとの部品に分けて作る"""
from lib import *
import shields as S
TR = [(1.0, .152, .115, .008), (1.06, .146, .108, .006), (1.12, .143, .105, .004), (1.2, .155, .112, 0), (1.28, .172, .122, -.003), (1.35, .176, .12, 0), (1.4, .155, .1, .008), (1.43, .11, .082, .012), (1.452, .072, .068, .012)]
def tr(z, k=1):
    a = [np.interp(z, [r[0] for r in TR], [r[i] for r in TR]) for i in (1, 2, 3)]; return (z, a[0]*k, a[1]*k, a[2])
def torso(_, m, k=1, z0=1.0, z1=1.452, **q): return loft([tr(z, k) for z in np.linspace(z0, z1, 11)], m, 32, 2.35, sub=0, **q)
def collar(m, k=1, h=.05, w=.02): m = 'elem' if m == 'elemx' else m; return loft([(1.425, .096*k, .088*k, .012), (1.445+h*.4, .085*k, .08*k, .01), (1.45+h, .092*k+w*.5, .088*k+w*.4, .008)], m, 28, 2.1, 22, 338, solid=.009)
def front(z, x=0, k=1):   # 胸の表面の y
    _, rx, ry, cy = tr(z, k); q = min(.98, abs(x)/rx); return cy-ry*(1-q**2.35)**(1/2.35)
def strap(m, k=1.03): return tube([(-.13, front(1.36, .13, k), 1.385), (-.05, front(1.27, .05, k)-.004, 1.29), (.06, front(1.15, .06, k)-.004, 1.16), (.125, front(1.04, .11, k), 1.05)], .024, m, 8, curve=6, flat=.35, up=(0, 1, 0))
def belt(m='dleather', b='gold', z=1.0, k=1.06, gemm=True):
    _, rx, ry, cy = tr(1.0, k); o = [loft([(z-.022, rx, ry, cy), (z+.022, rx, ry, cy)], m, 32, 2.35, solid=.012, bevel=.003), T(prism([(-.034, -.028), (.034, -.028), (.034, .028), (-.034, .028)], .018, b, .005), (0, cy-ry-.004, z))]
    return o+([T(gem(.015), (0, cy-ry-.016, z))] if gemm else [])
def skirt(m, L=.25, fl=1.2, open_=0, z=1.0, k=1.03, n=48, fold=.04, solid=.01):
    _, rx, ry, cy = tr(1.0, k); a0, a1 = math.radians(open_), math.radians(360-open_); cl = open_ == 0
    def f(u, v):
        a = a0+(a1-a0)*u; g = 1+(fl-1)*v**.8; w = 1+fold*v*math.sin(a*9)
        return (rx*g*w*math.sin(a), cy-ry*(g+.12*v)*w*math.cos(a), z-L*v)
    return surf(f, n, 7, m, solid, cl)
def sleeve(m, short=False, k=1, wide=1, cuff=None):
    z1 = 1.19 if short else 1.12; o = [tube([(.182, .005, 1.415), (.202, .005, 1.37), (.208, .005, 1.27), (.215, .01, z1)], [.052*k, .066*k, .06*k, .053*k*wide], m, 14, curve=4)]
    if cuff: o.append(T(torus(.053*k*wide, .008, cuff), (.215, .01, z1)))
    return o
def lsleeve(m, k=1, wide=1.0, cuff=None):
    o = [tube([(.215, .01, 1.145), (.22, .005, 1.03), (.226, 0, .9)], [.05*k, .05*k*wide**.5, .043*k*wide], m, 14, curve=4)]
    if cuff: o.append(T(torus(.044*k*wide, .008, cuff), (.226, 0, .902)))
    return o
def bracer(m, t='gold', k=1, g=False):
    o = [tube([(.217, .008, 1.09), (.22, .003, 1.03), (.225, 0, .91)], [.053*k, .052*k, .038*k], m, 12, curve=3), T(torus(.053*k, .006, t), (.217, .008, 1.088)), T(torus(.039*k, .006, t), (.225, 0, .915))]
    return o+([T(T(gem(.016), rot=(0, 0, 90)), (.272*k, .003, 1.02))] if g else [])
def pants(m): return {'thigh': tube([(.092, .005, .95), (.098, 0, .74), (.1, -.004, .5)], [.093, .083, .06], m, 14, curve=4), 'shin': tube([(.1, -.004, .52), (.101, .012, .38), (.1, .012, .25)], [.06, .066, .056], m, 14, curve=4)}
def boot(m='leather', t='dleather', plate=None):
    d = {'shin': [tube([(.101, .012, .34), (.1, .01, .2), (.1, .012, .08)], [.066, .056, .05], m, 14, curve=4), T(torus(.066, .01, t), (.101, .012, .34))],
         'foot': [tube([(.1, .05, .05), (.1, .0, .056), (.102, -.08, .045), (.104, -.15, .034)], [.044, .054, .046, .03], m, 12, curve=4), T(prism([(-.045, -.17), (.045, -.17), (.055, -.08), (.045, .08), (-.045, .08), (-.055, -.08)], .018, t, .004), (.102, 0, .009), (-90, 0, 0))]}
    if plate: d['shin'] += [greave(plate)]; d['foot'] += [T(ball(.05, plate, (1.05, 1.6, .75), 14), (.103, -.085, .045))]
    return d
def greave(m, t='gold', g=True):
    o = [loft([(.12, .053, .052, .004), (.26, .066, .066, .004), (.42, .07, .07, .0), (.47, .06, .06, -.004)], m, 24, 2.2, -100, 100, solid=.01)]
    o += [shell([(0, .075), (.05, .04), (.045, -.03), (0, -.075), (-.045, -.03), (-.05, .04)], .03, .012, m, 3), ]; T(o[-1], (0, -.066, .5)); o += [T(rim_([(0, .075), (.05, .04), (.045, -.03), (0, -.075), (-.045, -.03), (-.05, .04)], .005, t), (0, -.07, .5))]
    if g: o.append(T(gem(.015), (0, -.106, .5)))
    return T(o, (.1, 0, 0))
rim_ = rim
def cuisse(m): return loft([(.56, .07, .07, 0), (.7, .09, .088, 0), (.84, .1, .1, .002)], m, 22, 2.2, -120, 120, solid=.01)
def knight_legs(m, t='gold', g=True): return {'thigh': [T(cuisse(m), (.098, 0, 0))], 'shin': [greave(m, t, g)], 'foot': [T(ball(.05, m, (1.05, 1.6, .75), 14), (.103, -.085, .045))]}
def pauldron(m, t='gold', k=1, layers=2, g=True, spike=None, wing=None):
    o = []
    for i in range(layers):
        q = k*(1-.1*i); z = 1.425-.052*i*k
        P = [(math.cos(a), math.sin(a)) for a in np.linspace(-.25, pi*.62, 9)]
        def f(u, v, q=q, z=z):   # 肩の外側をおおう半球
            a = pi*(u*1.0)-pi/2+0; b = v*pi*.52; return (.2+q*(.088*math.sin(b)*math.cos(a)+.0), .005+q*.092*math.sin(b)*math.sin(a), z+q*.07*math.cos(b)-.03*k)
        o.append(surf(f, 16, 7, m, .011)); e = [f(u, 1) for u in np.linspace(0, 1, 17)]; o.append(tube(e, .0075, t, 6))
    if g: o.append(T(T(gem(.02*k), rot=(0, 0, 90)), (.2+.082*k, .005, 1.425)))
    if spike: o += [tube([(.22, 0, 1.45), (.27*1.0, 0, 1.5+.02*k), (.28, 0, 1.55+.05*k)], [.026*k, .018*k, .001], spike, 8, curve=4), tube([(.25, 0, 1.43), (.31, 0, 1.45), (.35, 0, 1.5)], [.02*k, .013*k, .001], spike, 8, curve=4)]
    if wing: o += T(wingplate(4, .2*k, .03*k, wing, 62, 18, .014), (.2, .0, 1.44))
    return o
def cuirass(m, t='gold', k=1.1, abs_=True, inner='elem'):
    o = [torso('', m, k, 1.02, 1.42), T(torus(1, .0, 'gold', 3, 3), s=1) if 0 else []]
    for s in (1, -1):   # 胸板
        P = [tuple(a) for a in smoothpts([(.004, 1.39), (.07, 1.405), (.135, 1.385), (.152, 1.32), (.13, 1.25), (.07, 1.205), (.004, 1.185)], 3)]
        c = np.mean(P, axis=0); q = shell([(x-c[0], z-c[1]) for x, z in P], .009, .014, inner, 4)
        for v in q.data.vertices: v.co.y += front(v.co.z+c[1], v.co.x+c[0], k)-front(1.31, .07, k)
        T(q, (c[0], front(1.31, .07, k)-.004, c[1])); o.append(q if s > 0 else T(q, s=(-1, 1, 1)))
        o.append(tube([(x*s, front(z, x, k)-.006, z) for x, z in P+[P[0]]], .005, t, 5))
    if abs_:
        for z in (1.185, 1.13, 1.075): o.append(tube([(x, front(z-.02*(1-abs(x)/.12), x, k)-.003, z-.02*(1-abs(x)/.12)) for x in np.linspace(-.12, .12, 9)], .006, t if z == 1.185 else m, 6))
    return o
def tasset(m, t='gold', n=3, L=.17):
    o = []
    for a in ([-52, 0, 52] if n == 3 else [-75, -42, 42, 75]):
        P = [(-.06, .0), (.06, 0), (.07, -L*.6), (0, -L), (-.07, -L*.6)]; q = [shell([(x, z+L*.45) for x, z in P], .02, .012, m, 3), rim([(x, z+L*.45) for x, z in P], .006, t)]
        r = math.radians(a); T(q, (0, 0, -L*.45), (-14, 0, 0)); o.append(T(q, (.165*math.sin(r), -.125*math.cos(r)+.01, .985), (0, 0, a)))
    return o
def cape(m='ecloth', L=1.05, w=.2, fl=1.75, z=1.42, k=1, n=20, inner=None, torn=0):
    def f(u, v):
        x = 2*u-1; g = 1+(fl-1)*v**.8; b = .1+.05*(1-x*x)+.11*v
        e = 1-(torn*(.5+.5*math.sin(u*37))*v**4 if torn else 0)
        return (w*g*x*k, b-.06*x*x*(1-v)+.018*v*math.sin(x*11), z-.04*x*x*(1-v)-L*v*e)
    return surf(f, n, 14, m, .008)
def clasp(): return [tube([(-.13, -.055, 1.41), (0, -.125, 1.355), (.13, -.055, 1.41)], .007, 'gold', 6, curve=6)]+[T(T(prism(star(4, .032, .017), .014, 'gold', .003)), (x, -.09, 1.4)) for x in (-.105, .105)]+[T(gem(.02), (0, -.14, 1.35))]
def lace(z0, z1, k, m='leather'):
    o = []
    for z in np.arange(z0, z1, .035): o += [tube([(-.022, front(z, 0, k)-.006, z), (.022, front(z+.03, 0, k)-.006, z+.03)], .004, m, 5), tube([(.022, front(z, 0, k)-.006, z), (-.022, front(z+.03, 0, k)-.006, z+.03)], .004, m, 5)]
    return o
def vline(m, x=0, z0=1.02, z1=1.42, k=1.05, r=.007): return tube([(x, front(z, x, k)-.003, z) for z in np.linspace(z0, z1, 9)], r, m, 6)
def build(chest, hips, arms=None, legs=None, cape_=None, extra=None):
    d = {'chest': chest, 'hips': hips}; add(d, lr(arms or {}), lr(legs or {}), extra or {})
    if cape_: d['cape'] = [cape_]
    return d
def b01(): return build([torso('', 'leather', 1.05), T(torus(.1, .012, 'elem', 28, 8), (0, .01, 1.425), s=(1, .88, 1)) if 0 else collar('elem', 1.02, .03), lace(1.22, 1.38, 1.05, 'lcloth'), strap('dleather', 1.08)], [skirt('leather', .24, 1.2, 8), belt('dleather', 'bronze')], {'arm': sleeve('lcloth', True, 1.02, 1.15), 'fore': bracer('dleather', 'leather')}, pants('cloth'))
def b02():
    c = [torso('', 'dleather', 1.05), shell2([(-.13, 1.38), (0, 1.36), (.13, 1.38), (.14, 1.22), (0, 1.17), (-.14, 1.22)], 'leather', 1.09), vline('elem', 0, 1.02, 1.2, 1.06), [T(ball(.009, 'bronze', n=8), (x, front(z, x, 1.12)-.006, z)) for x in (-.11, .11) for z in (1.24, 1.35)]]
    return build(c, [tasset('leather', 'dleather', 4, .15), belt('dleather', 'iron')], {'arm': [sleeve('dleather', True), pauldron('leather', 'dleather', .95, 2)], 'fore': bracer('leather', 'bronze')}, pants('cloth'))
def shell2(P, m, k=1.1, off=.004, th=.012, r=None, t='gold'):
    """胸の丸みにそった板"""
    P = [tuple(a) for a in P]; c = (sum(p[0] for p in P)/len(P), sum(p[1] for p in P)/len(P)); Q = []
    for i in range(len(P)):
        a, b = P[i], P[(i+1) % len(P)]; Q += [(a[0]+(b[0]-a[0])*q, a[1]+(b[1]-a[1])*q) for q in (0, .34, .67)]
    q = shell([(x-c[0], z-c[1]) for x, z in Q], .0, th, m, 4)
    for v in q.data.vertices: v.co.y += front(v.co.z+c[1], v.co.x+c[0], k)-off
    T(q, (c[0], 0, c[1])); smooth(q)
    return [q]+([tube([(x, front(z, x, k)-off-th*.5, z) for x, z in Q+[Q[0]]], r, t, 6)] if r else [])
def b03(): return build([torso('', 'lcloth', 1.06), collar('elem', 1.03, .03), [tube([(x0, front(z0, x0, 1.07)-.003, z0) for x0, z0 in zip(np.linspace(-.13*s, .1*s, 9), np.linspace(1.38, 1.05, 9))], .012, 'elem', 6, flat=.5) for s in (1, -1)]], [skirt('lcloth', .26, 1.25, 6), belt('elemd', 'bronze')], {'arm': sleeve('lcloth', False, 1.04, 1.1, 'elem'), 'fore': bracer('leather', 'dleather')}, pants('dcloth'))
def b04():
    c = [cuirass('dleather', 'leather', 1.08, True, 'leather'), [T(ball(.008, 'steel', n=8), (x, front(z, x, 1.12)-.012, z)) for x in (-.12, -.04, .04, .12) for z in (1.37, 1.25)], T(gem(.02), (0, front(1.3, 0, 1.1)-.012, 1.3))]
    return build(c, [tasset('dleather', 'leather', 3), belt('leather', 'iron')], {'arm': [sleeve('cloth', True), pauldron('dleather', 'steel', 1.05, 3)], 'fore': bracer('dleather', 'steel', 1.05)}, pants('dleather'))
def rings(z0, z1, k, m='iron'):
    o = []
    for z in np.arange(z0, z1, .021): _, rx, ry, cy = tr(z, k); o.append(loft([(z-.009, rx*.985, ry*.985, cy), (z, rx*1.02, ry*1.02, cy), (z+.009, rx*.985, ry*.985, cy)], m, 40, 2.35, ang=20))
    return o
def mailsleeve(m, k=1): return [T(torus(.057*k-.0*i, .0085, m, 18, 6), (.2+.0015*i, .005, 1.4-.019*i)) for i in range(12)]
def b05(): return build([torso('', 'black', 1.03), rings(1.02, 1.42, 1.05), collar('iron', 1.0, .02), shell2([(-.05, 1.36), (.05, 1.36), (.05, 1.26), (0, 1.22), (-.05, 1.26)], 'elem', 1.1, .006, .012, .005, 'steel')], [skirt('iron', .2, 1.18, 0, fold=.02), belt('dleather', 'steel')], {'arm': [sleeve('black', True), mailsleeve('iron')], 'fore': bracer('leather', 'iron')}, pants('cloth'))
def b06(): return build([cuirass('bronze', 'bronze', 1.1, True, 'bronze'), T(gem(.026), (0, front(1.3, 0, 1.1)-.012, 1.3)), collar('elem', 1.0, .02)], [skirt('elemd', .2, 1.2, 0), tasset('bronze', 'bronze', 4, .15), belt('dleather', 'bronze')], {'arm': [sleeve('elemd', True), pauldron('bronze', 'bronze', 1, 2)], 'fore': bracer('bronze', 'bronze')}, {'shin': greave('bronze', 'bronze'), **{'thigh': pants('cloth')['thigh']}})
def lapel(m, k=1.09): return [shell2([(.015*s, 1.2), (.05*s, 1.405), (.11*s, 1.4), (.1*s, 1.32), (.06*s, 1.28)], m, k, .008, .01) for s in (1, -1)]
def b07(): return build([torso('', 'leather', 1.07), lapel('dleather'), collar('dleather', 1.08, .07, .05), [T(ball(.011, 'bronze', n=8), (x, front(z, x, 1.09)-.005, z)) for x in (-.05, .05) for z in (1.08, 1.15)], vline('elem', 0, 1.02, 1.2, 1.08)], [skirt('leather', .5, 1.55, 14), belt('dleather', 'bronze')], {'arm': sleeve('leather', False, 1.08), 'fore': lsleeve('leather', 1.08, 1.15, 'elem')}, pants('dcloth'))
def b08(): return build([torso('', 'dcloth', 1.04), clasp(), collar('dcloth', 1.15, .06, .05), strap('dleather', 1.06)], [skirt('dcloth', .2, 1.15, 10), belt('dleather', 'steel')], {'arm': sleeve('dcloth', False), 'fore': bracer('dleather', 'elem')}, pants('dcloth'), cape('dcloth', 1.1, .21, 1.7), {'chest': [tube([(-.2, .03, 1.41), (-.1, .1, 1.43), (0, .12, 1.435), (.1, .1, 1.43), (.2, .03, 1.41)], .022, 'elem', 8, curve=4)]})
def robe(m, t, k=1.07, L=.78, fl=1.75, wide=1.6, open_=0): return dict(chest=[torso('', m, k), collar(t, 1.05, .04)], hips=[skirt(m, L, fl, open_, fold=.05), belt(t, 'gold')], arms={'arm': sleeve(m, False, 1.08), 'fore': lsleeve(m, 1.05, wide, t)}, legs=pants('dcloth'))
def hem(m, L, fl, r=.011, k=1.04, open_=0):
    _, rx, ry, cy = tr(1.0, 1.03); return tube([(rx*fl*(1+.05*math.sin(a*9))*math.sin(a), cy-ry*(fl+.12)*(1+.05*math.sin(a*9))*math.cos(a), 1.0-L+.01) for a in np.linspace(math.radians(open_), 2*pi-math.radians(open_), 64)], r, m, 6)
def b09():
    r = robe('cloth', 'elem'); r['chest'] += [vline('elem', x, 1.02, 1.42, 1.08, .009) for x in (-.045, .045)]; r['hips'] += [hem('elem', .78, 1.75)]; return build(**r)
def b10(): return build([torso('', 'dark', 1.03), rings(1.02, 1.42, 1.06, 'mithril'), collar('mithril', 1.0, .03), shell2([(-.1, 1.39), (.1, 1.39), (.08, 1.27), (0, 1.2), (-.08, 1.27)], 'elem', 1.12, .006, .014, .007, 'mithril'), T(gem(.026), (0, front(1.32, 0, 1.12)-.022, 1.32))], [skirt('mithril', .22, 1.2, 0, fold=.02), tasset('elemd', 'mithril', 4, .14), belt('elemd', 'mithril')], {'arm': [sleeve('dark', True), mailsleeve('mithril'), pauldron('mithril', 'mithril', .92, 1)], 'fore': bracer('mithril', 'mithril', 1, True)}, {**pants('dcloth')})
def plate(m, t, inner, k=1.0, layers=3, spike=None, wing=None, sk=None, abs_=True): return dict(chest=[cuirass(m, t, 1.11, abs_, inner), T(gem(.03*k), (0, front(1.31, 0, 1.11)-.016, 1.31)), collar(m, 1.06, .05, .03), T(rim_([(.0, .0)]*3, .001, t), s=.001) if 0 else []], hips=[skirt(sk or 'dcloth', .22, 1.2), tasset(m, t, 3), tasset(m, t, 4, .15), belt('dleather', t)], arms={'arm': [sleeve('black', True), pauldron(m, t, k, layers, True, spike, wing)], 'fore': bracer(m, t, 1.08, True)}, legs=add({k2: [v] for k2, v in pants('dcloth').items()}, knight_legs(m, t)))
def b11(): return build(**plate('steel', 'dark', 'steel', 1.18, 3))
def b12():
    r = robe('edcloth', 'gold', L=.8, fl=1.8, wide=1.8); r['chest'] += [vline('gold', x, 1.02, 1.42, 1.08, .008) for x in (-.05, .05)]+[T(T(S.rune(i, .02, 'gold')), (0, front(z, 0, 1.08)-.006, z)) for i, z in enumerate((1.37, 1.29, 1.21))]; r['hips'] += [hem('gold', .8, 1.8)]
    r['arms']['arm'] += [T(T(prism(star(4, .035, .016), .012, 'gold', .003), rot=(0, 0, 90)), (.275, .005, 1.36))]; return build(**r)
def b13():
    c = [torso('', 'dcloth', 1.05), [shell2([(.0, 1.25), (.02*s, 1.42), (.09*s, 1.41), (.1*s, 1.3)], 'black', 1.08, .006, .01) for s in (1, -1)], tube([(.09*math.sin(a), .012-.092*math.cos(a), 1.445+.012*math.sin(a*2)) for a in np.linspace(0, 2*pi, 30)], .028, 'ecloth', 10), [tube([(.03*s, .1, 1.45), (.09*s, .2, 1.42), (.12*s, .3, 1.32), (.17*s, .36, 1.24)], [.02, .034, .03, .002], 'ecloth', 8, curve=5, flat=.25) for s in (1, -.6)], strap('elemd', 1.07)]
    return build(c, [skirt('dcloth', .2, 1.15, 12), loft([tr2(z, 1.1) for z in (.975, 1.03)], 'ecloth', 32, 2.35, bevel=.006), T(prism(star(4, .05, .018, 45), .008, 'steel', .002), (.08, -.128, 1.0)), T(gem(.012), (.08, -.134, 1.0))], {'arm': [sleeve('dcloth', False), T(pauldron('black', 'dark', .9, 2, False), (0, 0, 0))], 'fore': [bracer('black', 'steel'), [T(box(.01, .03, .12, 'steel', .003), (.27, .003, 1.01))]]}, pants('dcloth'))
def tr2(z, k): r = tr(1.0, k); return (z, r[1], r[2], r[3])
def b14(): return build([torso('', 'edcloth', 1.08), shell2([(-.11, 1.36), (.11, 1.36), (.12, 1.24), (0, 1.17), (-.12, 1.24)], 'steel', 1.13, .008, .016, .007), T(gem(.028), (0, front(1.29, 0, 1.13)-.03, 1.29)), collar('edcloth', 1.12, .09, .06)], [skirt('edcloth', .56, 1.6, 16), belt('dleather', 'gold'), hem('gold', .56, 1.6, .008, open_=16)], {'arm': [sleeve('edcloth', False, 1.08), pauldron('steel', 'gold', 1.02, 2)], 'fore': [lsleeve('edcloth', 1.05), bracer('steel', 'gold', 1.12)]}, add({k: [v] for k, v in pants('dcloth').items()}, {'shin': greave('steel')}))
def b15():
    r = plate('steel', 'gold', 'elem', 1.12, 3, sk='elemd'); r['chest'] += [T(S.cross(.075, .009, 'gold', .014), (0, front(1.31, 0, 1.11)-.01, 1.3))]; return build(**r, cape_=cape('ecloth', 1.05))
def b16():
    r = plate('dark', 'gold', 'elemd', 1.2, 3, spike='bone', sk='dcloth'); P = [(-.11, 1.2), (.11, 1.2), (.12, 1.02), (-.12, 1.02)]
    for j, z in enumerate(np.arange(1.05, 1.22, .035)):
        for i in range(-3, 4):
            x = (i+(j % 2)*.5)*.036; r['chest'].append(T(shell([(0, .02), (.018, .008), (.012, -.018), (0, -.028), (-.012, -.018), (-.018, .008)], .008, .005, 'elem', 1), (x, front(z, x, 1.12)-.012, z), (-12, 0, 0)))
    r['chest'] += [T(T(S.dragonhead('dark', 'gold', .62)), (0, front(1.33, 0, 1.11)-.02, 1.33))]; return build(**r, cape_=cape('edcloth', 1.0, torn=.12))
def b17():
    r = robe('dcloth', 'gold', 1.09, .84, 1.95, 2.1); rng = np.random.RandomState(4)
    for _ in range(26):
        a, v = rng.uniform(-1.3, 1.3), rng.uniform(.15, .95); g = 1+.95*v**.8; _z, rx, ry, cy = tr(1.0, 1.03); r['hips'].append(T(T(prism(star(4, .024*rng.uniform(.6, 1.3), .008), .006, 'glow', .001), rot=(0, 0, math.degrees(a))), (rx*g*1.07*math.sin(a), cy-ry*(g+.12*v)*1.07*math.cos(a), 1-.84*v)))
    r['chest'] += [collar('elem', 1.25, .12, .12), shell2([(-.06, 1.4), (.06, 1.4), (.05, 1.05), (-.05, 1.05)], 'elemd', 1.1, .006, .01, .008), T(gem(.036), (0, front(1.32, 0, 1.12)-.02, 1.32))]; r['hips'] += [hem('gold', .84, 1.95, .013), shell_strip('elemd', 'gold', .7)]
    r['arms']['arm'] += [pauldron('gold', 'gold', .95, 2)]; return build(**r, cape_=cape('edcloth', 1.1, .2, 1.8))
def shell_strip(m, t, L, w=.055):
    _, rx, ry, cy = tr(1.0, 1.03); f = lambda u, v: ((2*u-1)*w*(1+.35*v), cy-ry*(1+.8*v**.8*(L/.8)+.14*v)-.018, .985-L*v); return [surf(f, 6, 10, m, .009), [tube([f(u, v) for v in np.linspace(0, 1, 12)], .006, t, 5) for u in (0, 1)], T(prism([(-.09, .0), (.09, 0), (0, -.09)], .012, m, .002), f(.5, 1)) if 0 else []]
def b18(): return build([torso('', 'black', 1.08), lapel('elem', 1.11), collar('black', 1.25, .14, .13), T(rim_([(0, 0)]*3, .001), s=.001) if 0 else [], shell2([(-.03, 1.2), (.03, 1.2), (.04, 1.04), (-.04, 1.04)], 'dark', 1.1, .006, .012, .005, 'elem'), clasp()], [skirt('black', .72, 1.85, 20, fold=.06), hem('elem', .72, 1.85, .009, open_=20), belt('dark', 'elem'), belt('dleather', 'dark', .96, 1.12, False)], {'arm': [sleeve('black', False, 1.08), pauldron('black', 'elem', 1.08, 3, True, 'dark')], 'fore': [lsleeve('black', 1.05), bracer('dark', 'elem', 1.12, True)]}, add({k: [v] for k, v in pants('dcloth').items()}, {'shin': greave('black', 'elem')}), cape('dcloth', 1.0, .16, 1.5, torn=.25))
def b19():
    r = plate('plat', 'gold', 'white', 1.2, 3, wing='white', sk='white'); r['chest'] += [T(S.cross(.09, .01, 'gold', .014), (0, front(1.31, 0, 1.11)-.012, 1.3)), T(torus(.05, .005, 'glow'), (0, front(1.31, 0, 1.11)-.02, 1.31), (90, 0, 0))]; r['hips'] += [shell_strip('elem', 'gold', .42)]; return build(**r, cape_=cape('ecloth', 1.12, .21, 1.85))
def b20():
    rng = np.random.RandomState(2); st = []
    for _ in range(34): x, v = rng.uniform(-.85, .85), rng.uniform(.08, .95); g = 1+.95*v**.8; st.append(T(prism(star(4, rng.uniform(.012, .035), .007), .006, 'glow', .001), (.22*g*x, .1+.05*(1-x*x)+.11*v-.06*x*x*(1-v)+.012, 1.42-.04*x*x*(1-v)-1.12*v)))
    return build([torso('', 'edcloth', 1.06), cuirass('dark', 'gold', 1.08, False, 'elemd'), clasp(), collar('dcloth', 1.2, .1, .1)], [skirt('dcloth', .3, 1.3, 12), hem('gold', .3, 1.3, .008, open_=12), belt('dleather', 'gold'), shell_strip('elemd', 'gold', .4)], {'arm': [sleeve('edcloth', False), pauldron('gold', 'gold', 1.0, 2)], 'fore': bracer('gold', 'gold', 1.05, True)}, add({k: [v] for k, v in pants('dcloth').items()}, {'shin': greave('dark')}), [cape('dcloth', 1.12, .22, 1.95), st])
def b21():
    r = plate('black', 'gold', 'elemd', 1.32, 3, wing='gold', sk='edcloth'); y = front(1.31, 0, 1.11)
    r['chest'] += [T(torus(.062, .009, 'gold'), (0, y-.014, 1.31), (90, 0, 0)), T(prism(star(8, .085, .04), .014, 'gold', .003), (0, y-.008, 1.31)), T(gem(.044), (0, y-.03, 1.31)), [tube([(.07*s, front(1.2, .07, 1.11)-.006, 1.2), (.09*s, front(1.12, .09, 1.11)-.006, 1.12), (.03*s, front(1.05, .03, 1.11)-.006, 1.05)], .005, 'glow', 5, curve=4) for s in (1, -1)]]
    r['hips'] += [shell_strip('elemd', 'gold', .5), [T(crystal(.12, .02), (.26*s, .02, .86)) for s in (1, -1)]]; return build(**r, cape_=cape('ecloth', 1.15, .22, 1.95))
def b22():
    r = plate('plat', 'gold', 'mithril', 1.36, 3, wing='plat', sk='white'); y = front(1.31, 0, 1.11)
    r['chest'] += [T(prism(star(8, .105, .045), .016, 'gold', .003), (0, y-.012, 1.31)), T(gem(.05), (0, y-.036, 1.31)), T(torus(.27, .008, 'gold', 60, 8), (0, .2, 1.45), (90, 0, 0)), T(torus(.295, .004, 'glow', 60, 6), (0, .2, 1.45), (90, 0, 0)), [T(T(T(crystal(.11, .02, 'gem' if a % 60 else 'gold', 4), (0, 0, .31)), rot=(0, a, 0)), (0, .2, 1.45)) for a in range(0, 360, 30)]]
    r['chest'] += [T(w, (.06*s, .15, 1.36), s=(s, 1, 1)) for s in (1, -1) for w in wingplate(6, .5, .05, 'plat', 80, -14, .02)+T(wingplate(4, .32, .035, 'gem', 55, -4, .016), (0, .03, 0))]
    r['hips'] += [shell_strip('elem', 'gold', .55)]; return build(**r, cape_=cape('ecloth', 1.18, .22, 2.0))
ALL = {f'b{i:02d}': globals()[f'b{i:02d}'] for i in range(1, 23)}
