"""アクセサリー22種。'item' は中心を原点にした飾り（アプリ側で体につける）、それ以外は体に直接つく"""
from lib import *
import shields as S, bodies as B, heads as H
def chain(w=.13, h=.17, z=.12, m='gold', n=17): return [T(T(torus(.013, .0042, m, 10, 5), s=(1.35, .8, 1)), (w*math.cos(a), 0, z+h*(1-math.sin(a)) if 0 else z+h*(1-abs(math.sin(a)))), (90 if i % 2 else 0, 0, 0)) for i, a in enumerate(np.linspace(pi, 2*pi, n))] if 0 else \
    [T(T(T(torus(.0135, .0042, m, 10, 5), s=(1.4, .85, 1)), rot=(90 if i % 2 else 20, 0, 0)), (x, 0, zz), (0, -math.degrees(math.atan2(dz, 1)), 0)) for i, x in enumerate(np.linspace(-w, w, n)) for zz, dz in [(z+h*(abs(x)/w)**1.7, h/w*1.7*(abs(x)/w)**.7*math.copysign(1, x))]]
def bail(z, m='gold'): return T(torus(.022, .007, m), (0, 0, z), (0, 90, 0))
def a01(): return [T(crystal(.26, .085, 'gem', 6), (0, 0, -.03)), T(torus(.1, .012, 'gold', 30, 8), (0, 0, -.03), (90, 0, 0)), [T(T(tube([(0, -.02, .1), (0, -.085, .02), (0, -.075, -.05)], [.012, .012, .001], 'gold', 6, curve=4), rot=(0, 0, a)), (0, 0, -.03)) for a in range(0, 360, 60)], bail(.105), chain(z=.115)]
def ringb(m, r=.13, w=.03, th=.016): return T(lathe([(r-th*.3, -w), (r+th, -w*.8), (r+th*1.3, 0), (r+th, w*.8), (r-th*.3, w), (r-th*.8, 0), (r-th*.3, -w)], m, 44, cap=False, ang=40), (0, 0, 0), (72, 0, 0))
def a02(): return [ringb('iron'), T(T(prism([(-.05, -.04), (.05, -.04), (.06, .0), (.05, .04), (-.05, .04), (-.06, 0)], .04, 'dark', .006), rot=(-90, 0, 0)), (0, .0, .15)), T(T(gem(.036), rot=(-70, 0, 0)), (0, -.005, .172))]
def a03(): return [T(shell(S.circ(.1, 9), .03, .05, 'iron', 3, ang=15), (0, 0, -.03)), T(gem(.05), (0, -.06, -.03)), T(torus(.1, .012, 'dleather', 24, 6), (0, 0, -.03), (90, 0, 0)), bail(.085, 'iron'), tube([(-.13, 0, .29), (-.08, 0, .16), (0, 0, .1), (.08, 0, .16), (.13, 0, .29)], .008, 'leather', 8, curve=6)]
def cuffpair(f): return lr({'fore': f})
def a04(): return cuffpair([tube([(.2235, .0015, .975), (.2255, .0, .905)], [.049, .046], 'leather', 20), T(torus(.049, .006, 'dleather'), (.2235, .0015, .972)), T(torus(.046, .006, 'dleather'), (.2255, 0, .908)), T(torus(.05, .006, 'elem'), (.2245, 0, .94)), T(gem(.018), (.2245, -.056, .94)), [T(ball(.006, 'bronze', n=6), (.2245+.05*math.sin(a), -.05*math.cos(a), .958)) for a in np.arange(1, 8)*pi/4]])
def grow(d, k=1.05):   # くつを、下のくつより少しだけ大きくする
    for n, v in d.items():
        for o in flat([v]):
            c = Vector((.1 if n[-1] == 'L' else -.1, .0, .0)); 
            for q in o.data.vertices: q.co.x = c.x+(q.co.x-c.x)*k; q.co.y = (q.co.y+.02)*k-.02
    return d
def a05(): return grow(add(lr(B.boot('leather', 'dleather')), lr({'shin': [[T(torus(r, .008, 'dleather'), (.1, .011, z)) for r, z in ((.063, .26), (.058, .18))], T(gem(.017), (.1, -.062, .31)), T(box(.03, .012, .024, 'bronze', .003), (.1, -.058, .22))]})))
def a06(): return {'hips': [B.belt('leather', 'bronze', .985, 1.17), [T(ball(.007, 'bronze', n=6), (.16*1.13*math.sin(a), .008-.12*1.15*math.cos(a), .985)) for a in (-1.2, -.9, -.6, .6, .9, 1.2)], T(box(.055, .035, .07, 'dleather', .01), (.175, -.04, .95), (0, 0, 60)), T(box(.057, .037, .03, 'leather', .008), (.176, -.041, .975), (0, 0, 60)), tube([(-.18, .01, .97), (-.2, .04, .85), (-.21, .1, .6)], [.022, .02, .012], 'dleather', 8, curve=4, flat=.5), T(torus(.022, .006, 'bronze'), (-.182, .012, .955))]}
def gaunt(m, t, g=True, claw=False):
    f = B.bracer(m, t, 1.14)+[T(lathe([(.05, 0), (.07, .07)], m, 20, solid=.008) if 0 else tube([(.219, .004, 1.04), (.216, .008, 1.12)], [.055, .074], m, 18, cap=False, solid=.008), (0, 0, 0)), T(torus(.074, .007, t), (.216, .008, 1.12))]
    h = [T(ball(.036, m, (.75, 1.15, 1.35), 14), (.228, -.003, .842)), tube([(.22, -.03, .86), (.206, -.054, .82), (.198, -.054, .785)], [.0165, .0148, .012], m, 8), T(shell([(-.04, .035), (.04, .035), (.045, -.02), (.0, -.04), (-.045, -.02)], .02, .014, m, 3), (.262, -.004, .845), (0, 0, 90)), [T(ball(.0155, m, (1, 1, 1.0), 10), (.243, -.032+.02*i, .812)) for i in range(4)], [tube([(.236, -.032+.02*i, .81), (.238, -.034+.02*i, .775)], [.0145, .0135], m, 8) for i in range(4)]]
    if claw: h += [tube([(.246, -.032+.02*i, .81), (.262, -.034+.02*i, .77), (.25, -.036+.02*i, .725)], [.012, .009, .001], t, 6, curve=3) for i in range(4)]
    if g: f.append(T(gem(.022), (.284, .002, 1.03), (0, 0, 90)))
    return lr({'fore': f, 'hand': h})
def a07(): return gaunt('iron', 'steel')
def a08(): return [face_([(0, .16), (.1, .13), (.13, .02), (.08, -.1), (0, -.17), (-.08, -.1), (-.13, .02), (-.1, .13)]), T(S.cross(.09, .012, 'steel', .02), (0, -.055, .01), (0, 45, 0)), T(prism(star(4, .07, .025), .02, 'gold', .004), (0, -.06, .0)), T(gem(.03), (0, -.08, .0))]
def face_(P, m='dark', i='elemd', t='gold'): return S.face(P, .035, m, i, t, .84, .011)
def a09():
    c = [tube([(.088*math.sin(a), .012-.094*math.cos(a), 1.452+.014*math.sin(2*a)) for a in np.linspace(0, 2*pi, 32)], .034, 'ecloth', 12), tube([(.08*math.sin(a), .008-.1*math.cos(a), 1.418+.01*math.cos(a)) for a in np.linspace(0, 2*pi, 32)], .026, 'elemd', 10), T(gem(.018), (0, -.122, 1.45))]
    c += [tube([(.05*s, .1, 1.45), (.1*s, .2, 1.43), (.12*s, .32, 1.36), (.2*s, .42, 1.3), (.22*s, .55, 1.18)], [.022, .038, .036, .034, .002], 'ecloth', 10, curve=6, flat=.2) for s in (1, -.5)]; return {'chest': c}
def a10(): return grow(add(lr(B.boot('elemd', 'gold')), lr({'shin': [[T(o, (.165, .02, .26), (0, 0, 60)) for o in wingplate(4, .17, .028, 'white', 55, 10, .012)], T(gem(.02), (.1, -.065, .3)), T(torus(.055, .006, 'glow'), (.1, .011, .13))]})), 1.06)
def a11(): return [ringb('gold', .13, .036, .02), T(T(lathe([(.06, 0), (.07, .02), (.05, .045)], 'gold', 8, ang=20), s=1), (0, 0, .14)), T(T(gem(.056, n=10), rot=(-90, 0, 0)), (0, 0, .2)), [T(tube([(.056, 0, .16), (.066, 0, .2), (.045, 0, .235)], .008, 'gold', 6, curve=3), rot=(0, 0, a)) for a in (45, 135, 225, 315)], [T(gem(.014), (.135*math.sin(a), -.03, .135*math.cos(a)), (0, 0, 0)) for a in (.62, -.62)]]
def a12(): return [T(face_([(0, .15), (.09, .12), (.12, 0), (0, -.18), (-.12, 0), (-.09, .12)], 'steel', 'elemd', 'gold'), (0, 0, -.04)), T(gem(.05, s=(.8, 1, 1.2)), (0, -.075, -.03)), T(rim_([(0, .09), (.055, .06), (.065, 0), (0, -.1), (-.065, 0), (-.055, .06)], .005, 'glow'), (0, -.052, -.04)), bail(.13), chain(z=.14)]
rim_ = rim
def a13(): return [shell(S.circ(.14), .03, .024, 'dark'), S.rim(S.circ(.14), .014, 'gold'), T(rim_(S.circ(.115), .004, 'glow'), (0, -.028, 0)), [T(T(T(S.rune(i, .015), (0, -.034, .09)), rot=(0, 60*i, 0))) for i in range(6)], T(gem(.05), (0, -.055, 0)), T(torus(.055, .008, 'gold'), (0, -.045, 0), (90, 0, 0)), [T(o, (.12*s, 0, .02), s=(s, 1, 1)) for s in (1, -1) for o in wingplate(3, .13, .024, 'gold', 40, 5)]]
def a14():
    o = [T(lathe([(.14, -.03), (.155, -.01), (.155, .012), (.14, .03), (.13, .028), (.0, .028)], 'gold', 40, ang=30), rot=(90, 0, 0)), T(lathe([(.128, 0), (0, .001)], 'white', 40), (0, -.032, 0), (90, 0, 0)), T(lathe([(.022, 0), (.022, .03), (.03, .035), (.03, .06), (.022, .065)], 'gold', 14, ang=20), (0, 0, .15)), T(torus(.04, .008, 'gold'), (0, 0, .245), (90, 0, 0))]
    o += [T(T(box(.008 if i % 3 else .014, .006, .018 if i % 3 else .03, 'ink' if i % 3 else 'elem', .001), (0, -.036, .108)), rot=(0, 30*i, 0)) for i in range(12)]
    return o+[T(T(prism([(-.008, -.02), (.008, -.02), (.002, .095), (-.002, .095)], .006, 'dark', 0), (0, -.044, 0)), rot=(0, 52, 0)), T(T(prism([(-.01, -.02), (.01, -.02), (.003, .065), (-.003, .065)], .006, 'dark', 0), (0, -.04, 0)), rot=(0, -58, 0)), T(gem(.018), (0, -.055, 0)), T(torus(.147, .005, 'glow', 44, 6), (0, -.024, 0), (90, 0, 0)), chain(.13, .12, .28)]
def a15(): return gaunt('dark', 'gold', True, True)
def a16(): return [tube([(.01, 0, .1), (-.005, 0, .0), (-.02, 0, -.12), (.03, 0, -.27)], [.062, .058, .038, .001], 'bone', 16, curve=6), T(lathe([(.066, -.05), (.074, -.03), (.07, .02), (.045, .05), (.02, .06)], 'gold', 16, ang=25), (.01, 0, .12)), T(gem(.036), (.01, -.08, .1)), [tube([(.01+.06*s, -.04, .08), (.05*s, -.055, .0), (.01*s-.01, -.045, -.07)], [.01, .009, .001], 'gold', 6, curve=4) for s in (1, -1)], T(torus(.05, .006, 'glow'), (-.006, 0, -.03)), bail(.2), chain(z=.215)]
def galaxy(r=.1, m='glow'):
    return [T(tube([(r*(.12+.85*t)*math.cos(q+t*4.4), -.004*math.sin(t*9), r*(.12+.85*t)*math.sin(q+t*4.4)) for t in np.linspace(0, 1, 18)], [.013*(1-t*.8) for t in np.linspace(0, 1, 18)], m, 6)) for q in (0, 2.09, 4.19)]
def a17():
    rng = np.random.RandomState(3); o = [T(lathe([(.135, 0), (.12, .02), (0, .028)], 'ink', 36), (0, .0, -.04), (90, 0, 0)), T(torus(.14, .014, 'gold', 44, 10), (0, 0, -.04), (90, 0, 0)), T(galaxy(.115), (0, -.034, -.04)), T(ball(.022, 'glow'), (0, -.034, -.04)), T(torus(.165, .005, 'gold', 44, 6), (0, 0, -.04), (78, 24, 0))]
    o += [T(ball(rng.uniform(.003, .006), 'white', n=6), (.12*r*math.cos(a), -.03, -.04+.12*r*math.sin(a))) for a, r in zip(rng.uniform(0, 6.28, 22), rng.uniform(.3, .9, 22)**.5)]
    return o+[T(gem(.016), (.165*math.cos(a), 0, -.04+.165*math.sin(a))) for a in (.6, 2.5, 4.7)]+[bail(.125), chain(z=.14)]
def a18():
    o = []
    for s in (1, -1): o += [T(w, (.05*s, .13, 1.33), (0, 0, 14*s), (s, 1, 1)) for w in wingplate(8, .56, .062, 'white', 100, -30, .016)+T(wingplate(6, .34, .05, 'lcloth', 84, -20, .014), (0, -.014, .01))+T(wingplate(4, .19, .034, 'elem', 62, -8, .014), (0, -.026, .015))]
    return {'chest': o+[T(shell(star(4, .07, .04), .02, .02, 'gold', 2), (0, .15, 1.33), (0, 0, 180)), T(ball(.03, 'gem'), (0, .165, 1.33))]}
def a19():
    o = [T(ball(.13, 'gem', n=32), (0, 0, .03)), T(lathe([(.13, 0), (.12, .02), (.07, .035), (.05, .06), (.085, .095), (.09, .1)], 'gold', 28, ang=30), (0, 0, -.2)), T(torus(.165, .008, 'gold', 48, 8), (0, 0, .03), (75, 25, 0)), T(torus(.15, .004, 'glow', 48, 6), (0, 0, .03), (100, -30, 0))]
    return o+[T(tube([(.075, 0, -.1), (.135, 0, -.05), (.142, 0, .03), (.12, 0, .1)], [.014, .013, .01, .001], 'gold', 7, curve=5), rot=(0, 0, a)) for a in (30, 150, 270)]+[T(crystal(.05, .011), (.2*math.cos(a), 0, .05+.17*math.sin(a))) for a in (.4, 2.3, 3.6)]
def a20(): return [T(lathe([(.13, -.012), (.14, 0), (.13, .012), (0, .02)], 'gold', 40, ang=30), (0, 0, -.06), (90, 0, 0)), T(torus(.125, .009, 'plat', 40, 8), (0, -.016, -.06), (90, 0, 0)), T(prism(star(5, .1, .043), .036, 'elem', .007), (0, -.02, -.06)), T(gem(.036), (0, -.05, -.06)), [T(o, (.1*s, .01, -.05), s=(s, 1, 1)) for s in (1, -1) for o in wingplate(5, .2, .034, 'gold', 66, 0)], prism([(-.07, .29), (.07, .29), (.045, .09), (0, .075), (-.045, .09)], .016, 'ecloth', .004), T(prism([(-.016, .292), (.016, .292), (.01, .09), (-.01, .09)], .02, 'white', .002)), T(box(.17, .026, .026, 'gold', .006), (0, 0, .295))]
def heart(k=1): return [(k*.0118*(16*math.sin(t)**3), k*.0118*(13*math.cos(t)-5*math.cos(2*t)-2*math.cos(3*t)-math.cos(4*t))) for t in np.linspace(0, 2*pi, 32, endpoint=False)]
def a21():
    P = [(x, z+.0) for x, z in heart(.75)]; f = shell(P, .085, .01, 'gem', 4, ang=12); b = T(shell(P, .085, .01, 'gem', 4, ang=12), s=(1, -1, 1))
    return [T(f, (0, 0, .02)), T(b, (0, 0, .02)), T(rim_(P, .014, 'gold'), (0, 0, .02)), [T(o, (.1*s, .01, .06), s=(s, 1, 1)) for s in (1, -1) for o in wingplate(6, .28, .042, 'gold', 78, -6, .016)], T(torus(.23, .008, 'gold', 60, 8), (0, 0, .0), (78, 18, 0)), T(torus(.215, .004, 'glow', 60, 6), (0, 0, .0), (100, -24, 0)), T(prism(star(4, .05, .016), .02, 'plat', .002), (0, -.1, .06)), T(crystal(.12, .026), (0, 0, -.23))]
def a22():
    o = [T(ball(.12, 'gem', n=32)), T(prism(star(8, .2, .1), .02, 'plat', .004), (0, .03, 0)), T(prism(star(8, .26, .06, 112.5), .014, 'gold', .003), (0, .045, 0)), T(prism(star(4, .085, .024), .03, 'glow', .002), (0, -.118, 0))]
    o += [T(torus(.18, .009, 'plat', 60, 8), rot=(72, 25, 0)), T(torus(.2, .005, 'glow', 60, 6), rot=(105, -28, 0)), T(torus(.3, .008, 'gold', 72, 8), (0, .05, 0), (90, 0, 0))]
    return o+[T(o2, (.13*s, .06, -.02), s=(s, 1, 1)) for s in (1, -1) for o2 in wingplate(7, .4, .05, 'plat', 96, -16, .018)]+[T(T(crystal(.09, .017, 'gem' if i % 2 else 'gold', 4), (0, .05, .33)), rot=(0, 30*i, 0)) for i in range(12)]
ALL = {f'a{i:02d}': globals()[f'a{i:02d}'] for i in range(1, 23)}
