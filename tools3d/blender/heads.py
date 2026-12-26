"""あたま22種。頭の中心は (0, .008, 1.66)。主人公の頭にそのままかぶさる大きさ"""
from lib import *
import shields as S
C = (0, .01, 1.66)
def dome(m, r=.13, z0=.03, z1=.165, k=1, sy=1.1, n=32, **q):   # 頭の上半分
    return T(loft([(z0+(z1-z0)*math.sin(t), r*math.cos(t)*k if t < 1.55 else .001, r*sy*math.cos(t)*k if t < 1.55 else .001) for t in np.linspace(0, pi/2, 10)], m, n, 2.1, **q), C)
def skirt(m, z0, z1, a, r0=.13, r1=.13, sy=1.1, n=26, **q): return T(loft([(z0, r0, r0*sy), ((z0+z1)/2, (r0+r1)/2*1.01, (r0+r1)/2*sy*1.01), (z1, r1, r1*sy)], m, n, 2.1, a, 360-a, solid=.01, **q), C)
def ring(m, z, r=.133, h=.02, sy=1.1, a=0, tilt=0, w=.012):
    q = loft([(-h/2, r, r*sy), (h/2, r, r*sy)], m, 40, 2.1, a, 360-a, solid=w, bevel=.003); return T(T(q, rot=(tilt, 0, 0)), (0, .01, 1.66+z))
def gemf(z, r, y=-.15, x=0, s=(1, 1, 1), m='gem'): return T(gem(r, m, s), (x, .01+y, 1.66+z))
def crest(m, h=.05, w=.022, y0=-.12, y1=.13): 
    a = np.linspace(-1.0, 2.2, 14); P = [(.142*math.sin(t-.0)*1.0, .03+.137*math.cos(t)) for t in a]
    v = [(0, 0, 0)]; pts = [(math.sin(t)*.147, .03+math.cos(t)*.137) for t in a]+[(math.sin(t)*(.147+h), .03+math.cos(t)*(.137+h)) for t in a[::-1]]
    return T(T(prism(pts, w, m, .004), rot=(0, 0, 90)), C)
def horns(m, L=1, up=1, r=.032, base=(.11, 0, .08), fwd=0, wrap=None):
    o = []
    for s in (1, -1):
        x, y, z = base; p = [(x*s, y, z), ((x+.07*L)*s, y-.01*fwd, z+.025), ((x+.115*L)*s, y-.04*fwd, z+.09*up), ((x+.1*L)*s, y-.09*fwd, z+.19*up)]
        o.append(T(tube(p, [r, r*.85, r*.55, .001], m, 12, curve=6), C)); 
        if wrap: o.append(T(T(torus(r*1.02, .007, wrap), rot=(0, 75*s, 0)), (x*s*1.06, y+.01, 1.66+z)))
    return o
def h01():  # レザーフード：先のとがったフード
    def f(u, v):
        a = math.radians(40+280*u); b = v*pi*.5; back = (1-math.cos(a))/2; q = math.cos(b)**.75 if v < 1 else 0.02
        return ((.136+.012*math.cos(b))*q*math.sin(a), .012-.148*q*math.cos(a)*(1+.12*back)+.07*v**3*1.0, 1.53+.06*(1-back)*(1-v)*0+.325*math.sin(b)**1.0*(1+.03*back))
    return {'head': [surf(f, 30, 14, 'leather', .012), [tube([f(u, v) for v in np.linspace(0, .93, 14)], .011, 'elem', 7) for u in (0, 1)], T(tube([(0, .06, .19), (0, .15, .17), (0, .22, .1), (0, .24, .0)], [.05, .05, .036, .001], 'leather', 10, curve=4), C)],
            'chest': [loft([(1.39, .2, .15, .01), (1.43, .175, .14, .012), (1.475, .13, .125, .014), (1.52, .128, .136, .014)], 'leather', 32, 2.2, solid=.012), T(gem(.018), (0, -.145, 1.42))]}
def h02(): return {'head': [dome('ecloth', .131, .02, .163), ring('elemd', .032, .134, .03), [tube([(.02*s, .15, 1.69), (.05*s, .21, 1.68), (.07*s, .25, 1.6), (.11*s, .27, 1.53)], [.012, .026, .024, .002], 'ecloth', 8, curve=5, flat=.3) for s in (1, -.5)], T(ball(.022, 'elemd'), (0, .155, 1.69))]}
def h03(): return {'head': [ring('ecloth', .055, .131, .04), T(shell([(-.085, .026), (.085, .026), (.1, 0), (.085, -.026), (-.085, -.026), (-.1, 0)], .02, .012, 'steel', 3), (0, -.137, 1.715)), [T(ball(.006, 'dark', n=8), (x, -.146, 1.715+z)) for x in (-.07, .07) for z in (.015, -.015)], gemf(.055, .02, -.172), [tube([(.01*s, .15, 1.715), (.05*s, .22, 1.7), (.05*s, .3, 1.66), (.1*s, .36, 1.6)], [.01, .02, .02, .002], 'ecloth', 8, curve=5, flat=.25) for s in (1, -.6)]]}
def openhelm(m, t, a=62, k=1): return [dome(m, .134*k), ring(t, .03, .137*k, .026), skirt(m, -.105, .02, a, .124*k, .132*k), T(tube([(0, -.15*k, .04), (0, -.158*k, .0), (0, -.15*k, -.035)], [.016, .015, .009], t, 8, flat=.6), C)]
def h04(): return {'head': [openhelm('bronze', 'bronze', 66), crest('elem', .03, .02), gemf(.045, .02, -.165)]}
def h05(): return {'head': [openhelm('iron', 'steel', 50), T(loft([(.03+.137*math.cos(t), .009, .0) for t in (0, 1)], 'steel'), s=.001) if 0 else [], [T(tube([(math.sin(t)*.137*s, 0, .03+math.cos(t)*.137) for t in np.linspace(0, 1.45, 10)], .009, 'steel', 6), C) for s in (1, -1)], T(tube([(0, -math.sin(t)*.15, .03+math.cos(t)*.137) for t in np.linspace(-1.45, 1.45, 18)], .01, 'elem', 6), C), [T(ball(.008, 'steel', n=8), (.139*math.sin(a), .01-.153*math.cos(a), 1.69)) for a in np.arange(12)*pi/6+.26]]}
def h06(): return {'head': [ring('steel', .06, .132, .012, tilt=-6), [tube([(0, -.15, 1.755), (.03*s, -.147, 1.735), (.07*s, -.13, 1.75), (.12*s, -.07, 1.735)], [.004, .008, .007, .003], 'steel', 6, curve=5) for s in (1, -1)], T(shell(star(4, .034, .016), .008, .008, 'steel', 1), (0, -.152, 1.735)), gemf(.075, .022, -.168, s=(.8, 1, 1.3))]}
def hat(m, t, L=1, bend=.1, br=.27):
    f = lambda u, v: ((.13+(br-.13)*v)*math.sin(2*pi*u), .01-(.14+(br-.13)*v)*math.cos(2*pi*u), 1.735+.02*math.sin(2*2*pi*u)*v-.035*v*v)
    c = [(0, .01, 1.73), (0, .015, 1.79), (.01, .03, 1.87), (.03, .06, 1.94*1.0+.02*L), (.05+bend, .1, 1.97+.05*L), (.07+bend*1.9, .12, 1.95+.02*L)]
    return [surf(f, 40, 5, m, .01, True), tube(c, [.138, .118, .082, .052, .028, .002], m, 24, curve=6), tube([f(u, 1) for u in np.linspace(0, 1, 41)], .008, t, 6), T(loft([(-.018, .143, .148), (.02, .132, .138)], t, 32, 2.0), (0, .012, 1.758))]
def h07(): return {'head': [hat('cloth', 'elem'), T(prism([(-.03, -.026), (.03, -.026), (.03, .026), (-.03, .026)], .014, 'bronze', .004), (0, -.142, 1.758)), gemf(.098, .017, -.165)]}
def h08():
    o = [ring('dleather', .075, .133, .03)]
    for s in (1, -1): o += [T(T(lathe([(.044, 0), (.05, .01), (.05, .03), (.04, .038)], 'bronze', 20, ang=25), rot=(90, 0, 18*s)), (.05*s, -.118, 1.74)), T(T(lathe([(.038, 0), (.03, .008), (0, .012)], 'gem', 20), rot=(90, 0, 18*s)), (.0615*s, -.152, 1.74)), [T(ball(.005, 'steel', n=6), (.05*s+.046*math.cos(a), -.15-.0*s, 1.74+.046*math.sin(a))) for a in np.arange(6)*pi/3]]
    return {'head': o+[T(box(.03, .02, .016, 'bronze', .004), (0, -.148, 1.745))]}
def h09(): return {'head': [dome('leather', .134), ring('iron', .03, .137, .026), skirt('leather', -.08, .02, 75, .126, .132), horns('bone', .8, .8, .026, wrap='iron'), T(tube([(0, -math.sin(t)*.15, .03+math.cos(t)*.137) for t in np.linspace(-1.45, 1.45, 18)], .009, 'iron', 6), C), gemf(.035, .02, -.16)]}
def knight(m, t, slit='glow', beak=.035, k=1.03):
    o = [dome(m, .134*k), T(loft([(-.15, .082*k, .1*k, -.005), (-.12, .108*k, .125*k), (-.04, .13*k, .144*k), (.032, .134*k, .147*k)], m, 32, 2.1), C), T(loft([(-.18, .115, .12, -.0), (-.15, .09, .105)], t, 32, 2.1, solid=.01), C), ring(t, .034, .138*k, .018)]
    for s in (1, -1):   # 面ほおと目のすきま
        P = [(0, -.147*k-beak, .012), (.07*s, -.128*k-beak*.45, .016), (.128*s, -.05, .02), (.124*s, -.052, -.08), (.07*s, -.11*k-beak*.4, -.12), (0, -.118*k-beak*.8, -.14)]
        o.append(T(mk(P, [(0, 1, 4, 5), (1, 2, 3, 4)], m, solid=.012, bevel=.003, ang=20), C)); o += [T(tube([(a[0], a[1]-.004, a[2]) for a in P[:3]], .007, t, 6), C), T(tube([(.012*s, -.147*k-beak*.75, .024), (.07*s, -.133*k-beak*.3, .029), (.112*s, -.085, .03)], .0065, slit, 6), C)]
        for i in range(4): o.append(T(ball(.006, 'ink', n=6), (.028*s+.014*i*s, -.137-beak*.72+.0115*i, 1.6-.0*i-.012*(i % 2))))
    return o
def plume(m, L=.3, w=.05): return [T(tube([(0, .0, .16), (0, .06, .2+.12*L), (.0, .16, .17+.1*L), (.01, .15+.3*L, .02), (0, .13+.45*L, -.12)], [.012, w*.7, w, w*.75, .002], m, 12, curve=6, flat=.45, up=(1, 0, 0)), C), T(lathe([(.02, 0), (.026, .02), (.016, .04)], 'gold', 12), (0, .01, 1.815))]
def h10(): return {'head': [knight('mithril', 'mithril'), [T(o, (.135*s, .0, 1.7), (0, 0, 60*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(3, .14, .024, 'mithril', 40, 25)], gemf(.075, .022, -.143)]}
def h11(): return {'head': [knight('steel', 'gold', 'ink'), plume('ecloth', .5), gemf(.07, .02, -.146)]}
def h12(): return {'head': [openhelm('dark', 'gold', 48), horns('bone', 1.35, 1.25, .042, wrap='gold'), crest('dark', .02, .03), gemf(.045, .028, -.165), [T(shell([(0, .05), (.03, .0), (.02, -.06), (-.02, -.06), (-.03, 0)], .008, .01, 'dark', 2), (.112*s, -.085, 1.6), (0, 0, 52*s)) for s in (1, -1)]]}
def h13():
    o = [dome('dark', .136), ring('gold', .03, .139, .02)]
    for i in range(10): a = i*pi/5; o.append(T(tube([(math.sin(a)*.138*math.sin(t), -math.cos(a)*.152*math.sin(t), .03+math.cos(t)*.139) for t in np.linspace(.2, 1.5, 8)], .005, 'gold', 5), C))
    for i in range(4): o.append(T(loft([(-.035*i-.03, .15+.014*i, .16+.014*i), (-.035*i+.008, .137+.014*i, .148+.014*i)], 'elem' if i % 2 else 'elemd', 30, 2.0, 68, 292, solid=.008), C))
    for s in (1, -1):
        o += [tube([(.012*s, -.155, 1.72), (.06*s, -.18, 1.8), (.11*s, -.17, 1.9), (.1*s, -.15, 2.0)], [.014, .02, .018, .001], 'gold', 8, curve=5, flat=.4), T(shell([(0, .045), (.035, .03), (.03, -.03), (-.02, -.04)], .008, .01, 'elemd', 2), (.15*s, -.07, 1.69), (0, 0, 60*s), (s, 1, 1)) if 0 else []]
    return {'head': o+[loft([(1.682, .14, .185, -.0), (1.702, .137, .152, .01)], 'dark', 24, 2.1, -58, 58, solid=.008), T(prism(star(8, .034, .02), .012, 'gold', .003), (0, -.163, 1.725)), gemf(.065, .02, -.18), T(lathe([(.02, 0), (.026, .012), (.01, .03)], 'gold', 12), (0, .01, 1.825))]}
def h14(): return {'head': [ring('gold', .055, .133, .022, tilt=-5), [T(T(S.rune(i, .011)), (.137*math.sin(a), .01-.151*math.cos(a), 1.715), (0, 0, math.degrees(a))) for i, a in enumerate((-.9, -.6, .6, .9))], [T(o, (.03*s, -.148, 1.72), (0, 0, 20*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(3, .11, .018, 'gold', 40, 12)], gemf(.075, .03, -.165, s=(.8, 1, 1.35)), [T(crystal(.05, .011), (.1*s, -.105, 1.672)) for s in (1, -1)]]}
def h15():
    return {'head': [hat('edcloth', 'gold', 1.3, .06, .31), [T(T(prism(star(4, .022, .008), .006, 'glow', .001), rot=(-10, 0, 0)), (x, y, z)) for x, y, z in ((-.05, -.1, 1.83), (.04, -.085, 1.86), (0, -.06, 1.92), (.05, -.12, 1.8))], T(prism(star(8, .045, .026), .014, 'gold', .003), (0, -.142, 1.76)), gemf(.1, .024, -.166), T(crystal(.08, .018), (.2, .125, 1.95)), [T(torus(.0075, .0025, 'gold', 8, 4), (.19, .122, 2.0), (90, 0, 0))]]}
def h16():
    o = [dome('dark', .137), skirt('dark', -.1, .02, 55, .13, .136), ring('gold', .03, .14, .016), horns('horn', 1.25, 1.3, .036, (.09, .03, .11), -1.4, 'gold'), horns('horn', .7, .5, .022, (.115, .03, .03), -1.2)]
    o += [T(loft([(0, .062, .05), (.05, .055, .045, -.03), (.1, .04, .035, -.055), (.125, .015, .015, -.06)], 'dark', 16, 2.2), (0, -.1, 1.72), (75, 0, 0))]   # 竜の鼻先
    for s in (1, -1): o += [T(ball(.016, 'glow', (1.5, 1, .7), 10), (.052*s, -.15, 1.755), (0, 22*s, 25*s)), T(ball(.007, 'ink', n=6), (.017*s, -.222, 1.768)), [T(lathe([(.008, 0), (0, .04)], 'bone', 6), (x*s, y, 1.69), (180, 0, 0)) for x, y in ((.026, -.21), (.042, -.17), (.052, -.13))], tube([(.03*s, -.17, 1.775), (.06*s, -.14, 1.79), (.09*s, -.07, 1.83)], [.008, .013, .001], 'gold', 6, curve=4)]
    for i in range(6): t = -.5+i*.42; o.append(T(T(lathe([(.02, 0), (0, .06)], 'elem', 6, ang=20), rot=(-math.degrees(t), 0, 0)), (0, .01+.15*math.sin(t), 1.69+.137*math.cos(t))))
    return {'head': o+[T(S.scales([(.1, .08), (-.1, .08), (-.1, -.05), (.1, -.05)], 'elemd', 'elem', .03, .0), s=.001) if 0 else []]}
def crown(m, n, h, r=.128, gm=True, h2=None, t='gold', z=.055):
    o = [ring(m, z, r, .035, w=.012), ring(t, z-.018, r*1.02, .008), ring(t, z+.018, r*1.02, .008)]
    for i in range(n):
        a = 2*pi*i/n; H = h if i % 2 == 0 or not h2 else h2; w = r*2.5/n
        q = [shell([(0, H), (w*.35, H*.45), (w, 0), (-w, 0), (-w*.35, H*.45)], .006, .011, m, 2), T(ball(.0095, t, n=10), (0, 0, H+.004))]
        if gm and H == h: q.append(T(gem(.013, s=(.8, 1, 1.5)), (0, -.014, H*.38)))
        T(q, rot=(14, 0, 0)); o.append(T(T(q, (0, -r*1.07, 0), (0, 0, 0)), (0, .01, 1.66+z+.015), (0, 0, math.degrees(a)), (1, 1, 1)))
    return o
def h17(): return {'head': [crown('gold', 10, .085, h2=.05), gemf(.055, .022, -.152), [T(crystal(.045, .01), (.135*math.sin(a), .01-.147*math.cos(a), 1.715)) for a in np.arange(1, 6)*pi/3]]}
def h18(): return {'head': [openhelm('steel', 'gold', 44), crest('gold', .015, .016), [T(o, (.128*s, -.0, 1.69), (0, 0, 62*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(6, .27, .042, 'white', 66, 22, .014)], [T(o, (.136*s, -.02, 1.685), (0, 0, 62*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(3, .13, .026, 'gold', 44, 24, .014)], [T(gem(.018), (.146*s, -.03, 1.69), (0, 0, 80*s)) for s in (1, -1)], gemf(.045, .026, -.166, s=(.8, 1, 1.3)), plume('ecloth', .35, .035)]}
def arches(m, h=.13, r=.128): return [T(tube([(math.sin(t)*r*math.cos(b), math.sin(t)*r*1.07*math.sin(b), .06+h*math.cos(t)**.8) for t in np.linspace(0, pi/2-.01, 12)], .009, m, 6), (0, .01, 1.66)) for b in np.arange(4)*pi/2+pi/4]
def h19(): return {'head': [crown('gold', 8, .1, .13, h2=.07), T(loft([(.06, .118, .126), (.12, .124, .132), (.165, .09, .096), (.185, .02, .02)], 'ecloth', 28, 2.0), (0, .01, 1.66)), arches('gold', .14), T(ball(.022, 'gold'), (0, .01, 1.872)), T(prism(star(4, .036, .014), .012, 'gold', .003), (0, .01, 1.915)), gemf(.058, .03, -.158, s=(.85, 1, 1.25)), ring('white', .032, .132, .018, w=.022)]}
def h20(): return {'head': [knight('plat', 'gold', 'glow', .04), [T(o, (.134*s, .0, 1.7), (0, 0, 66*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(6, .3, .046, 'white', 72, 16, .016)+T(wingplate(3, .14, .028, 'gold', 44, 24, .014), (0, -.012, 0))], crest('gold', .03, .014), T(torus(.13, .007, 'gold', 48, 8), (0, .03, 1.96), (12, 0, 0)), T(torus(.13, .0035, 'glow', 48, 6), (0, .03, 1.972), (12, 0, 0)), gemf(.075, .028, -.15, s=(.85, 1, 1.3))]}
def h21(): return {'head': [crown('black', 10, .13, .132, h2=.07), [T(o, (.128*s, .02, 1.72), (0, 0, 60*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(5, .24, .034, 'gold', 60, 28, .014)], gemf(.07, .036, -.165, s=(.8, 1, 1.4)), T(crystal(.12, .03), (0, .01, 1.9)), T(torus(.075, .006, 'gold', 40, 6), (0, .01, 1.9), (72, 0, 0)), T(torus(.06, .004, 'glow', 40, 6), (0, .01, 1.9), (105, 20, 0))]}
def h22(): return {'head': [crown('plat', 12, .15, .134, h2=.085), [T(o, (.13*s, .02, 1.71), (0, 0, 60*s), (s, 1, 1)) for s in (1, -1) for o in wingplate(7, .33, .042, 'plat', 84, 14, .016)+T(wingplate(4, .19, .028, 'gem', 56, 18, .014), (0, -.014, 0))], gemf(.075, .042, -.17, s=(.8, 1, 1.45)), T(prism(star(8, .07, .03), .02, 'gold', .003), (0, .01, 1.96)), T(gem(.026), (0, -.004, 1.96)), T(torus(.2, .008, 'gold', 60, 8), (0, .12, 1.8), (90, 0, 0)), T(torus(.222, .004, 'glow', 60, 6), (0, .12, 1.8), (90, 0, 0)), [T(T(crystal(.085, .016, 'gold' if i % 2 else 'gem', 4), (0, 0, .24)), (0, .12, 1.8), (0, 30*i, 0)) for i in range(12)]]}
ALL = {f'h{i:02d}': globals()[f'h{i:02d}'] for i in range(1, 23)}
