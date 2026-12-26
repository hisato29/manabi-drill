"""たて22種。原点＝にぎる所、正面 -Y"""
from lib import *
circ = lambda r, n=32: [(r*math.sin(2*pi*i/n), r*math.cos(2*pi*i/n)) for i in range(n)]
sc = lambda p, k, dz=0: [(x*k, z*k+dz) for x, z in p]
def half(p): return p+[(-x, z) for x, z in p[::-1] if abs(x) > 1e-6]     # 右半分から左右対称の輪かくを作る
KITE = half([tuple(a) for a in smoothpts([(.0, .33), (.12, .315), (.25, .3), (.255, .1), (.21, -.12), (.11, -.3), (0, -.42)], 3, False)])
HEAT = half([(0, .3), (.24, .3)]+[tuple(a) for a in smoothpts([(.26, .28), (.262, .08), (.22, -.12), (.12, -.28), (0, -.38)], 3, False)])
SCUT = half([(0, .4), (.1, .39), (.2, .36), (.24, .32), (.25, 0), (.24, -.3), (.18, -.36), (0, -.42)])
FANG = half([(0, .3), (.1, .36), (.2, .32), (.31, .4), (.28, .18), (.24, .08), (.27, -.08), (.17, -.22), (.13, -.34), (0, -.48)])
def bolts(P, m='gold', r=.012, y=-.018): return [T(ball(r, m, n=8), (x, y, z)) for x, z in P]
def at(o, y, z=0, x=0): return T(o, (x, y, z))
def face(P, d, m='steel', inner='elem', trim='gold', k=.86, r=.014, th=.024): q = -d*(1-k*k)-th*.5; return [shell(P, d, th, m), at(shell(sc(P, k), d*k*k, .012, inner), q), at(rim(sc(P, k), .008, trim), q-.006), rim(P, r, trim)]
def cross(l, w, m, d=.02, top=.6): return prism([(w, l*top), (w, w), (l*.62, w), (l*.62, -w), (w, -w), (0.6*w, -l), (-.6*w, -l), (-w, -w), (-l*.62, -w), (-l*.62, w), (-w, w), (-w, l*top)], d, m, .005)
def backing(): return [tube([(-.09, .02, .0), (-.06, .07, 0), (.06, .07, 0), (.09, .02, 0)], .012, 'dleather', 6)]

def s01():  # ウッドシールド：板を並べて鉄でふちどる
    o = []
    for i in range(5):
        x = -.2+.1*i; h = math.sqrt(max(.0, .275**2-x*x))*2
        o.append(T(box(.096, .026, h*.97, 'wood' if i % 2 else 'dwood', .006), (x, -.01, 0)))
    return o+[rim(circ(.275), .018, 'iron'), T(lathe([(.075, 0), (.07, .02), (.045, .045), (0, .058)], 'iron', 20), (0, -.02, 0), (90, 0, 0)), T(box(.5, .012, .035, 'iron', .003), (0, -.026, .15)), T(box(.5, .012, .035, 'iron', .003), (0, -.026, -.15)), bolts([(x, z) for x in (-.17, 0, .17) for z in (.15, -.15)], 'steel', y=-.034), at(gem(.028), -.08), backing()]
def s02():  # レザーシールド
    a = [math.radians(30*i) for i in range(12)]
    return [shell(circ(.27), .05, .025, 'leather'), at(shell(circ(.17), .035, .012, 'dleather'), -.035), rim(circ(.27), .016, 'dleather'), at(rim(circ(.17), .008, 'elem'), -.045), bolts([(.225*math.cos(t), .225*math.sin(t)) for t in a], 'bronze', y=-.028), T(lathe([(.05, 0), (.04, .025), (0, .035)], 'bronze', 16), (0, -.078, 0), (90, 0, 0)), at(gem(.022), -.115), backing()]
def s03():  # バックラー：小さな鉄の円盾
    return [shell(circ(.2), .03, .02, 'steel'), T(lathe([(.1, 0), (.095, .03), (.06, .07), (0, .085)], 'iron', 24), (0, -.028, 0), (90, 0, 0)), rim(circ(.2), .013, 'dark'), at(rim(circ(.145), .007, 'elem'), -.036), [T(box(.012, .012, .08, 'dark', .003), (.15*math.sin(a), -.028, .15*math.cos(a)), (0, math.degrees(a), 0)) for a in np.arange(8)*pi/4], at(gem(.026), -.115), backing()]
def s04():  return [face(KITE, .06, 'bronze', 'elemd', 'bronze'), at(cross(.24, .022, 'bronze'), -.082, .02), at(gem(.034), -.1, .02), backing()]
def s05():
    return [shell(HEAT, .06, .026, 'iron'), rim(HEAT, .016, 'dark'), at(prism([(-.23, .12), (0, -.02), (.23, .12), (.23, .03), (0, -.12), (-.23, .03)], .02, 'elem', .005), -.062), bolts([(x, .25) for x in (-.2, -.1, 0, .1, .2)], 'steel', y=-.03), at(gem(.03), -.085, -.06), backing()]
def scales(P, m, m2, r=.05, d=.05, n=9):
    o = []; top = max(z for _, z in P); H = top-min(z for _, z in P)
    def inside(x, z):
        c = False
        for i in range(len(P)):
            (a, b), (e, f) = P[i], P[i-1]
            if (b > z) != (f > z) and x < (e-a)*(z-b)/(f-b)+a: c = not c
        return c
    for j in range(n+3):
        z = top-.03-j*r*1.0
        for i in range(-7, 8):
            x = (i+(j % 2)*.5)*r*1.18
            if inside(x*1.1, z-.01) and inside(x*1.1, z-r*.9):
                q = (x*x+z*z)/.12; y = -d*(1-min(1, q))-.02
                o.append(T(shell([(0, r*.7), (r*.55, r*.5), (r*.6, 0), (r*.35, -r*.55), (0, -r*.85), (-r*.35, -r*.55), (-r*.6, 0), (-r*.55, r*.5)], .012, .008, m if (i+j) % 3 else m2, 2), (x, y, z), (-14, 0, 0)))
    return o
def s06(): return [shell(KITE, .05, .02, 'dark'), scales(KITE, 'elemd', 'elem', .06), rim(KITE, .017, 'bronze'), at(gem(.036), -.1, .02), backing()]
def s07(): return [shell(circ(.28), .06, .024, 'steel'), [at(prism([(0, .0), (.03, .1), (.016, .25), (-.016, .25), (-.03, .1)], .014, 'elem', .003), -.05) if 0 else T(T(prism([(.0, .09), (.034, .13), (.02, .25), (-.02, .25), (-.034, .13)], .016, 'elem', .004), (0, -.045, 0)), rot=(0, a, 0)) for a in range(0, 360, 60)], T(lathe([(.09, 0), (.085, .02), (.05, .07), (0, .09)], 'gold', 24), (0, -.045, 0), (90, 0, 0)), rim(circ(.28), .017, 'gold'), at(gem(.03), -.14), backing()]
def s08(): return [shell(HEAT, .06, .024, 'steel'), at(shell(sc(half([(0, .3), (.24, .3), (.24, 0), (0, 0)]), .84), .02, .012, 'elem'), -.05), at(prism([(-.02, .27), (.02, .27), (.02, -.33), (-.02, -.33)], .02, 'gold', .004), -.066), at(prism([(-.22, .02), (.22, .02), (.22, -.02), (-.22, -.02)], .02, 'gold', .004), -.066), rim(HEAT, .014, 'gold'), at(prism(star(4, .07, .03), .024, 'gold', .005), -.08), at(gem(.028), -.1), backing()]
def s09():
    o = [shell(circ(.25), .05, .024, 'iron'), rim(circ(.25), .018, 'dark'), at(rim(circ(.16), .009, 'elem'), -.048), T(lathe([(.075, 0), (.06, .04), (.03, .1), (0, .2)], 'steel', 16, ang=20), (0, -.05, 0), (90, 0, 0))]
    for a in range(0, 360, 45): o += [T(T(lathe([(.03, 0), (0, .11)], 'steel', 8), (0, 0, .25)), rot=(0, a, 0)), T(T(lathe([(.02, 0), (0, .06)], 'steel', 8), rot=(90, 0, 0)), (.2*math.sin(math.radians(a+22.5)), -.03, .2*math.cos(math.radians(a+22.5))))]
    return o+[[at(gem(.018), -.05, .11*math.cos(a), .11*math.sin(a)) for a in np.arange(4)*pi/2+pi/4], backing()]
def s10(): return [face(KITE, .065, 'mithril', 'elem', 'mithril', .8), [T(o, (0, -.085, -.02), s=(s, 1, 1)) for s in (1, -1) for o in wingplate(4, .19, .032, 'mithril', 62, 8)], at(gem(.045), -.11, 0), backing()]
def lion():  # 獅子の紋章
    o = [prism(star(11, .16, .09), .026, 'gold', .005), T(ball(.07, 'gold', (1, .55, 1.1)), (0, -.02, 0)), T(ball(.034, 'gold', (1.2, .9, .8)), (0, -.055, -.028))]
    return o+[T(ball(.009, 'gem', n=8), (x, -.055, .02)) for x in (-.027, .027)]+[T(ball(.017, 'gold', (1,.6,1), n=10), (x, -.02, .062)) for x in (-.05, .05)]+[T(ball(.01, 'ink', n=8), (0, -.086, -.018))]
def s11(): return [face(HEAT, .06, 'steel', 'elemd', 'gold', .87), at(lion(), -.09, .02), bolts([(-.2, .25), (.2, .25)], y=-.03), at(prism([(-.13, 0), (0, -.05), (.13, 0), (.13, -.04), (0, -.09), (-.13, -.04)], .02, 'gold', .004), -.06, -.16), backing()]
def s12(): return [shell(circ(.27), .02, .03, 'gold'), at(shell(circ(.215), .035, .012, 'glass'), -.02), at(rim(circ(.22), .012, 'gold'), -.03), rim(circ(.27), .013, 'gold'), at(rim(circ(.245), .005, 'glow'), -.022), [T(T(gem(.032), (0, -.03, .265)), rot=(0, a, 0)) for a in (0, 90, 180, 270)], [T(T(lathe([(.02, 0), (0, .07)], 'gold', 6), (0, 0, .27)), rot=(0, a, 0)) for a in (45, 135, 225, 315)], backing()]
def s13(): return [face(SCUT, .07, 'dark', 'steel', 'gold', .88, .016), at(prism([(-.035, .34), (.035, .34), (.035, -.36), (-.035, -.36)], .024, 'elem', .005), -.075), [at(prism([(-.2, .03), (.2, .03), (.2, -.03), (-.2, -.03)], .022, 'dark', .005), -.062, z) for z in (.2, -.2)], bolts([(x, z) for x in (-.16, .16) for z in (.2, -.2)], y=-.078), T(lathe([(.075, 0), (.06, .035), (0, .05)], 'gold', 6, ang=15), (0, -.09, 0), (90, 0, 0)), at(gem(.036), -.145), backing()]
def rune(i, s=.03, m='glow'):
    P = [[(0, -1), (0, 1), (.6, .4), (0, 0)], [(-.5, -1), (0, 1), (.5, -1)], [(-.5, 1), (.5, .2), (-.5, -.2), (.5, -1)], [(0, -1), (0, 1)], [(-.5, -1), (-.5, 1), (.5, 0), (-.5, 0)], [(-.5, 1), (0, 0), (.5, 1), (0, 0), (0, -1)], [(-.6, 0), (0, 1), (.6, 0), (0, -1), (-.6, 0)], [(-.5, -1), (.5, 1), (.5, -1), (-.5, 1)]][i % 8]
    return [tube([(a[0]*s, 0, a[1]*s), (b[0]*s, 0, b[1]*s)], s*.17, m, 5) for a, b in zip(P, P[1:])]
def s14():
    o = [shell(circ(.27), .04, .026, 'dark'), at(shell(circ(.12), .03, .014, 'elemd'), -.045), rim(circ(.27), .016, 'gold'), at(rim(circ(.125), .01, 'gold'), -.045), at(rim(circ(.24), .004, 'glow'), -.028)]
    for i in range(8): o.append(T(T(rune(i, .034), (0, -.045, .185)), rot=(0, 45*i, 0)))
    return o+[at(T(crystal(.13, .036)), -.08), backing()]
def s15():
    o = [shell(circ(.15, 6), .06, .03, 'gem', 3, ang=8), at(rim(circ(.155, 6), .013, 'mithril'), -.01)]
    for i in range(6):
        o.append(T(T(shell([(0, .2), (.075, .06), (.055, -.09), (-.055, -.09), (-.075, .06)], .035, .024, 'gem', 1, ang=8), (0, -.01, .235)), rot=(0, 60*i, 0)))
        o.append(T(T(shell([(0, .12), (.035, .0), (0, -.08), (-.035, 0)], .03, .02, 'mithril', 1, ang=8), (0, -.02, .25)), rot=(0, 60*i+30, 0)))
    return o+[at(gem(.05, 'glow'), -.08), backing()]
def dragonhead(m='elemd', h='gold', s=1):
    o = [T(ball(.075, m, (1, .8, 1.15), 12), (0, -.01, .03)), T(lathe([(.058, 0), (.05, .06), (.036, .11), (.012, .13)], m, 10), (0, -.03, .0), (155, 0, 0)), T(prism([(-.05, .0), (.05, 0), (.03, -.02), (0, .02), (-.03, -.02)], .03, m, .004), (0, -.075, .05), (20, 0, 0))]
    for q in (1, -1):
        o += [tube([(.045*q, 0, .08), (.1*q, .0, .15), (.09*q, -.02, .24)], [.024, .018, .001], h, 8, curve=5), tube([(.06*q, 0, .03), (.13*q, 0, .05), (.17*q, 0, .1)], [.02, .012, .001], h, 7, curve=4), tube([(.055*q, 0, -.01), (.1*q, 0, -.02), (.13*q, 0, .01)], [.015, .009, .001], h, 6, curve=4)]
        o += [T(ball(.012, 'glow', (1.5, 1, .7), 8), (.036*q, -.07, .036), (0, 25*q, 0)), T(ball(.008, 'ink', n=6), (.015*q, -.075, -.085)), T(lathe([(.007, 0), (0, .035)], 'bone', 6), (.028*q, -.055, -.07), (180, 0, 0))]
    return T(o, s=s)
def s16(): return [shell(FANG, .06, .028, 'dark'), scales(sc(FANG, .92), 'elemd', 'elem', .062, .06), rim(FANG, .015, 'gold'), at(dragonhead('dark', 'gold', 1.25), -.1, -.0), backing()]
def s17():
    o = [face(SCUT, .07, 'steel', 'dark', 'gold', .84, .018)]
    for z in (.22, -.02, -.26): o.append(at(prism([(-.2, .05), (0, .02), (.2, .05), (.2, -.01), (0, -.05), (-.2, -.01)], .024, 'steel', .005), -.07, z))
    for s in (1, -1): o += [T(lathe([(.032, -.38), (.032, .36), (.044, .37), (.044, .4), (0, .47)], 'gold', 8, ang=20), (.235*s, -.01, 0)), at(T(gem(.022), (0, 0, 0)), -.055, .0, .235*s)]
    return o+[at(prism(star(4, .15, .06), .034, 'gold', .007), -.1, .03), at(gem(.055), -.125, .03), at(cross(.2, .014, 'glow', .02), -.088, .03), backing()]
def s18():
    o = [shell(circ(.18), .04, .03, 'glass'), at(rim(circ(.185), .014, 'gold'), -.01)]
    for i in range(10):
        o.append(T(T(tube([(0, 0, .17), (.03, -.02, .25), (.02, -.01, .33), (.065, 0, .4)], [.034, .04, .026, .001], ['gem', 'elem', 'mithril'][i % 3], 8, curve=4, flat=.35), (0, 0, 0)), rot=(0, 36*i, 0)))
    return o+[at(rim(circ(.27), .006, 'gold'), -.01), at(prism(star(5, .1, .045), .02, 'gold', .004), -.055), at(gem(.036), -.075), backing()]
def s19():
    P = half([(0, .42), (.08, .36), (.24, .38), (.23, .1), (.27, -.05), (.2, -.3), (0, -.46)])
    return [face(P, .075, 'plat', 'white', 'gold', .84, .017), at(cross(.27, .03, 'gold', .03), -.1, .06), at(cross(.23, .011, 'glow', .03), -.108, .06), at(gem(.05), -.13, .06), [T(o, (.15*s, -.015, .2), s=(s, 1, 1)) for s in (1, -1) for o in wingplate(5, .3, .042, 'white', 60, 5, .016)], at(rim(circ(.13), .007, 'gold'), -.09, .06), backing()]
def s20():
    P = half([(0, .3), (.07, .34), (.16, .3), (.2, .1), (.17, -.12), (.09, -.32), (0, -.45)]); o = [face(P, .065, 'gold', 'elemd', 'gold', .82, .015)]
    for s in (1, -1):
        o += [T(x, (.13*s, -.0, .02), s=(s, 1, 1)) for x in wingplate(7, .42, .056, 'elem', 105, -22, .018)]+[T(x, (.09*s, -.022, .04), s=(s, 1, 1)) for x in wingplate(5, .25, .036, 'gold', 80, -8, .014)]
        o.append(tube([(.03*s, 0, -.36), (.09*s, 0, -.48), (.06*s, 0, -.58)], [.02, .024, .001], 'elem', 7, curve=4, flat=.5))
    b = [tube([(0, 0, -.16), (.0, -.03, 0), (.012, -.02, .1), (-.01, -.05, .17)], [.03, .055, .034, .03], 'gold', 10, curve=5), T(lathe([(.02, 0), (0, .05)], 'plat', 6), (-.012, -.07, .165), (105, 0, 0)), [tube([(0, -.03, .19), (.03*k, .0, .25), (.06*k, 0, .28)], [.01, .009, .001], 'glow', 5, curve=3) for k in (-1, 0, 1)]]
    return o+[at(b, -.07), at(gem(.034), -.15, .0), backing()]
def s21():
    P = half([(0, .5), (.09, .4), (.2, .44), (.29, .3), (.25, .06), (.3, -.1), (.2, -.36), (0, -.54)])
    o = [face(P, .08, 'black', 'dark', 'gold', .86, .019), at(rim(circ(.155), .012, 'gold'), -.1, .03), at(rim(circ(.125), .007, 'glow'), -.105, .03), at(prism(star(8, .125, .05), .026, 'gold', .005), -.1, .03), at(gem(.066), -.13, .03)]
    for s in (1, -1): o += [T(x, (.2*s, .0, .22), s=(s, 1, 1)) for x in wingplate(5, .28, .04, 'gold', 75, 0, .018)]+[tube([(.05*s, -.085, -.12), (.12*s, -.065, -.22), (.05*s, -.055, -.36)], .008, 'glow', 6, curve=5), T(crystal(.16, .03), (.37*s, -.02, -.06)), T(crystal(.11, .022), (.33*s, -.02, -.24))]
    return o+[at(gem(.03), -.05, .42), backing()]
def s22():
    P = half([(0, .54), (.1, .42), (.22, .46), (.3, .3), (.26, .06), (.31, -.12), (.2, -.4), (0, -.6)])
    o = [face(P, .09, 'plat', 'mithril', 'gold', .86, .02), at(prism(star(8, .19, .08), .03, 'plat', .006), -.11, .04), at(prism(star(8, .13, .06, 67.5+45), .03, 'gold', .006), -.12, .04), at(gem(.075), -.145, .04), at(rim(circ(.2), .009, 'glow'), -.1, .04)]
    for s in (1, -1): o += [T(x, (.2*s, .01, .2), s=(s, 1, 1)) for x in wingplate(7, .42, .052, 'plat', 108, -28, .02)]+[T(x, (.21*s, -.016, .2), s=(s, 1, 1)) for x in wingplate(5, .26, .036, 'gem', 80, -10, .016)]+[T(crystal(.15, .028), (.42*s, -.02, -.18)), tube([(.05*s, -.09, -.16), (.13*s, -.07, -.26), (.05*s, -.055, -.42)], .009, 'glow', 6, curve=5)]
    o += [T(torus(.4, .008, 'gold', 72, 8), (0, .04, .04), (90, 0, 0)), T(torus(.43, .004, 'glow', 72, 6), (0, .04, .04), (90, 0, 0)), [T(T(crystal(.09, .018, 'gold', 4), (0, .04, .43)), (0, 0, .04), (0, a, 0)) for a in range(0, 360, 30)]]
    return o+[at(gem(.034), -.05, .46), backing()]
ALL = {f's{i:02d}': globals()[f's{i:02d}'] for i in range(1, 23)}
