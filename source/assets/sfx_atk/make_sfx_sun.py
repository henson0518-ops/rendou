# 焚天隆奥义「拽下夕阳」的十四个声音（只用这个仓库里已有的 CC0 录音 + 现算的波形，不下载任何东西；工具函数借 make_sfx_lance.py 前半段的）
#   s1 上勾 / sa 抡链：四下呼呼声，一下比一下快、比一下高 / s2 扑出去甩：链子哗啦啦往外跑，中途套住人「噗」一下，最后扣上太阳
#   s3 绷直：从手这头一路「叮叮叮——铛」，鞋底在瓦上犁过去，接着是沉沉的绷紧声 / s4 第一下，纹丝不动 / sb 第二下，松了：天裂开一声
#   s5 过肩摔：一声发力，太阳从头顶呼地压过去，然后一路往下沉，地塌两次 / s6 链子把人弹上去、崩断、翻一圈、吸一口气
#   s7 一拳打进太阳：全场最重；定住时力气一直往里推，越推越紧；放开后第二重打穿 / sc 单膝落地、拳头擦着瓦刹住（轻）
#   s8 太阳砸在城后面 + 人啸着飞回来 / s9 斜着砸进地里 / sd 链子残段掉地上（很轻）
#   sw 从头垫到尾的火声：越拽越近 → 出拳那一刻抽空 → 掉下去 → 余火噼啪、慢慢静下来
# 每段的时间点照 03g_ult_red.js 的帧数和顿帧写死。用法：python3 make_sfx_sun.py → 写 ult_s*0.mp3，并放进 ../sfx_atk.json（旧的陨日那几个从 json 里拿掉）
import os
_h = os.path.dirname(os.path.abspath(__file__)); _s0 = open(os.path.join(_h, 'make_sfx_lance.py')).read(); exec(compile(_s0[:_s0.index("m = Mix(.75); m.a(whoosh(.5, .10")], os.path.join(_h, 'make_sfx_lance.py'), 'exec'))
R = np.random.default_rng(23); B = {}
def clink(f0, dec=.09, d=.4):   # 一节铁链磕一下：一排不成倍数的泛音，开头带一点刮擦
    t = T(d); y = sum(a * np.sin(2 * np.pi * f0 * q * t + q * 3) * np.exp(-t / (dec / q ** .6)) for q, a in ((1, .8), (1.58, .6), (2.24, .7), (2.92, .5), (4.1, .45), (5.43, .3))); return n1(y + .5 * bp(nz(d), 1800, 9000) * np.exp(-t / .006))
def rattle(d, n, up=0., lo=420, hi=1500, p0=-.3, p1=.4):   # 链子哗啦啦跑出去；up > 0 越跑越密
    y = np.zeros((int((d + .4) * SR)));
    for _ in range(n):
        u = R.random() ** (1 / (1 + up)); x = clink(lo * (hi / lo) ** R.random(), R.uniform(.02, .06), .22); i = int(u * d * SR); y[i:i + len(x)] += x[:len(y) - i] * R.uniform(.25, 1)
    return n1(y)
fire = lambda d, lo, hi, n=14: n1(move(nz(d) * (.7 + .3 * n1(bp(nz(d), 6, 26))), lo, hi, n))   # 火：带着抖的风
def gong(d, f0, dec): t = T(d); return n1(sum(a * np.sin(2 * np.pi * np.cumsum(f0 * q * (1 + .012 * np.sin(2 * np.pi * (3.1 + q) * t) * np.exp(-t / .8))) / SR + q) * np.exp(-t / (dec / q ** .5)) * (1 - np.exp(-t / (.004 + .02 * q))) for q, a in ((1, 1.), (1.48, .7), (2.13, .6), (2.89, .5), (3.7, .4), (5.1, .25))))
def thud(g=1., f0=150): q = T(.22); return n1(n1(bp(nz(.22), 110, 620) * env(q, .001, .045)) + 1.1 * np.tanh(2.6 * sweep(q, f0, 46, .03) * env(q, .001, .06)) + .35 * n1(bp(nz(.22), 700, 2600) * env(q, .0008, .010)))   # 打在身上：闷、短、有肉
def snap(d=.07): q = T(d); return n1(n1(bp(nz(d), 1500, 6200) * np.exp(-q / .0035)) + .8 * n1(bp(nz(d), 900, 3000) * np.where(q > .016, np.exp(-(q - .016) / .005), 0)) + .4 * np.sin(2 * np.pi * 1130 * q) * np.exp(-q / .008))   # 骨头那样短脆的一声「咔」
def clang(f0=310, d=.34): q = T(d); return n1(clink(f0, .16, d) + .7 * clink(f0 * 1.51, .09, d) + .6 * n1(bp(nz(d), 2200, 9000) * np.exp(-q / .004)))   # 铿
RX, RB, RU = rec('rx0.mp3'), rec('rb0.mp3'), rec('ru0.mp3'); G3 = rec('ult_r30.mp3', 0, 3.)
# 上勾：拳头顶上下巴（闷 + 一声脆），停四格，然后人才带着火被掀上去；脚下的瓦塌一圈
d = 34 * f; m = Mix(d); m.a(thud(1, 170), 0, 1.3); m.a(snap(), .002, .75, .15); m.a(boom(.4, 170, 44, .11), .004, .7); m.a(grains(.24, 22, 260, 1900, .017, 1.3) * np.exp(-T(.24) / .09), 1 * f, .5, -.2); m.a(RU, 4 * f, .55); q = 28 * f; u = T(q) / q; m.a(fire(q, lambda v: 160 + 500 * v, lambda v: 900 + 3600 * v) * np.exp(-u * 3) * np.minimum(1, u * 14), 4 * f, .75, np.linspace(-.3, .4, len(u))); B['s1'] = m.out(-11.5)
# 抡链：0 格起，尖端经过镜头前是第 11、21 格，经过背后是第 4.5、16.5 格
d = 27 * f; m = Mix(d)
for i, (a, w, g, p0, p1) in enumerate(((4.5, .055, .42, .5, -.4), (11.4, .046, .8, -.7, .6), (16.6, .034, .6, .5, -.5), (21.1, .028, 1.05, -.8, .7))): q = w * 7; x = whoosh(q, q / 2, 170 + 70 * i, 1300 + 650 * i, w); m.a(x, max(0, a * f - q / 2), g, np.linspace(p0, p1, len(x))); m.a(fire(q, lambda v: 200, lambda v: 1500 + 500 * i) * np.exp(-((T(q) - q / 2) / w) ** 2), max(0, a * f - q / 2), .5 * g)
q = rattle(24 * f, 30, .6, 380, 1100); m.a(q * np.linspace(.3, 1, len(q)), 1 * f, .26); B['sa'] = m.out(-14.5, .02)
# 扑出去甩：4.5 格套住人，10 格扣上太阳
d = 30 * f; m = Mix(d); m.a(whoosh(.42, .05, 260, 3200, .05), 0, 1.1, np.linspace(-.6, .5, int(.42 * SR))); q = rattle(16 * f, 40, .2); m.a(q * np.linspace(.6, 1, len(q)), 1 * f, .7, np.linspace(-.4, .6, len(q))); m.a(fire(.42, lambda v: 260, lambda v: 2600 - 900 * v) * env(T(.42), .02, .12), 0, .4); m.a(boom(.2, 170, 70, .045), 4.5 * f, .75, .3); m.a(n1(bp(nz(.12), 300, 2600) * env(T(.12), .001, .02)), 4.5 * f, .5, .3); m.a(boom(.25, 130, 60, .06), 10 * f, .5, .5); m.a(clink(520, .07), 10 * f, .7, .5); B['s2'] = m.out(-13)
# 绷直：铛；接着绷着的低吟（一直到第一下发力）
d = 38 * f; m = Mix(d)
for i in range(7): m.a(clink(430 * 1.09 ** i, .05, .2), .03 + i * .011, .16 + .03 * i, -.6 + .13 * i)
m.a(clang(262), 0, 1.25, .2); m.a(clink(236, .5, .62), 0, .7, .35); m.a(boom(.5, 120, 40, .15), 0, 1.15); q = 28 * f; u = T(q) / q; m.a(groan(q, 15, 26) * np.minimum(1, u / .15) * (.4 + .6 * u), 10 * f, .62, -.2); q = 15 * f; u = T(q) / q; m.a(n1(bp(nz(q), 500, 3800) * (.5 + .5 * np.abs(bp(nz(q), 20, 60)) / .1).clip(0, 1.4)) * np.sin(np.pi * u ** .6), 2 * f, .34, -.6); m.a(grains(15 * f, 30, 260, 1900, .02, 1.4), 2 * f, .5, -.6)
for a, g in ((20, .35), (23.5, .5)): m.a(clink(330 if g < .4 else 262, .14, .3), a * f, g, -.3)   # 转身，链子搭上肩
B['s3'] = m.out(-12)
# 扯一下：身子往后一沉，地裂，链子尖叫一声，太阳只哼了一声
d = 26 * f; m = Mix(d); m.a(boom(.4, 110, 42, .13), 0, 1.1, -.3); m.a(clang(338), 0, .95, .2); m.a(grains(.4, 34, 240, 1900, .018, 1.2) * np.exp(-T(.4) / .16), .01, .75, -.6); q = 20 * f; m.a(groan(q, 34, 19) * env(T(q), .02, .16), .02, .6, .3); m.a(n1(sweep(T(d), 58, 44, .3) * env(T(d), .05, .18)), .02, .7, .5); B['s4'] = m.out(-11.5)
# 第二下，松了：地平线那头「喀——」一声裂，链子一节节吃紧，太阳低低哼起来
d = 24 * f; q = T(d); m = Mix(d); m.a(boom(.4, 170, 34, .13, .05, 3.2), 0, 1.2, -.1); m.a(tear(.3, .07, 170), .01, .5, .45); m.a(grains(.38, 44, 220, 1900, .022, 1.3) * np.exp(-T(.38) / .15), .01, .85, .4); m.a(clang(286), 0, .95, .1); m.a(groan(20 * f, 18, 31) * env(T(20 * f), .02, .2), .02, .5, .2); m.a(n1(sweep(q, 46, 70, .3) * np.minimum(1, q / .06) * np.exp(-q / .3)), .02, .7, .4); B['sb'] = m.out(-10.8, .05)
# 过肩摔：0 格腰一甩，12～14 格太阳呼地从头顶过去，然后一路往下压；30、39 格他膝盖一沉、地塌一次；44 格链子绷到头
d = 45 * f; N = int(45 * f * SR); u = np.arange(N) / N; tq = np.arange(N) / SR; m = Mix(d); m.a(whoosh(.3, .05, 220, 2600, .035), 0, .8, -.3); m.a(boom(.6, 150, 36, .16, .05, 3.2), .02, 1.); m.a(tear(.3, .06, 160), .02, .35, .5); m.a(clink(222, .3, .4), .01, .5); x = rattle(9 * f, 22, 0, 380, 1300); m.a(x, 1 * f, .45, .2)
q = 30 * f; x = whoosh(q, 13 * f, 60, 1500, .105); m.a(x, 0, 1.5, np.linspace(.9, -.6, len(x))); x = n1(np.sin(2 * np.pi * np.cumsum(96 - 44 * T(q) / q) / SR) * np.exp(-((T(q) - 13 * f) / .15) ** 2)); m.a(x, 0, 1.1, np.linspace(.7, -.5, len(x)))
dr = sum(g * np.sin(2 * np.pi * np.cumsum(h * (1 + .35 * u ** 1.5) * (1 + .02 * np.sin(2 * np.pi * 5.3 * tq))) / SR + h) for h, g in ((41, 1.), (62, .7), (83, .55), (124, .4), (187, .25))); sw = np.interp(u * 45, [0, 8, 20, 28, 30, 33, 36, 43, 45], [0, .2, .5, .7, 0, 0, 0, 0, 0]); m.a(n1(np.tanh(1.8 * dr)) * sw, 0, .8, np.linspace(.4, 0, N)); m.a(fire(45 * f, lambda v: 90 + 60 * v, lambda v: 500 + 2600 * v ** 1.6, 24)[:N] * sw, 0, .8)
B['s5'] = m.out(-9.8, .02)
# 弹上去：链子「铮」地一收，人射上去；11 格链子崩断；12～25 格翻一圈；26～35 格拳头拉到身后吸一口气，然后一片静
d = 21 * f; N = int(d * SR); u = T(d) / d; m = Mix(d); m.a(clink(270, .22, .4), 0, .7, -.2); m.a(boom(.5, 190, 40, .12), 0, 1.2, -.3); m.a(grains(.4, 34, 260, 2200, .018, 1.3) * np.exp(-T(.4) / .14), 0, .65, -.4); x = whoosh(20 * f, 4 * f, 300, 4600, .075); m.a(x, 0, 1.15, np.linspace(-.4, .2, len(x))); x = rattle(9 * f, 24, .5, 500, 1800); m.a(x, 1 * f, .45)
for q, g in ((610, .8), (840, .6), (455, .5)): m.a(clink(q, .05, .2), 11 * f, g, .3)
m.a(tear(.12, .03, 160), 11 * f, .3, .3); x = rattle(6 * f, 9, -.4, 600, 2200); m.a(x, 12 * f, .28, .4)
for a, g in ((9.5, .5),): q = .22; m.a(whoosh(q, q / 2, 240, 2300, .04), a * f - q / 2, g, np.linspace(-.5, .5, int(q * SR)))
q = 9.5 * f; w = T(q) / q; cl = 1 - np.clip((w - .92) / .08, 0, 1); m.a(n1(move(nz(q), lambda v: 300, lambda v: 700 + 4400 * v)) * w ** 1.8 * cl, 9.5 * f, 1.); m.a(n1(sweep(T(q), 60, 120, .2)) * w ** 2 * cl, 9.5 * f, .5); B['s6'] = m.out(-10.4, .01)
# 打进太阳：0 格碰到——打在身上的闷响 + 骨头一样短脆的一声，然后五格几乎没声；5 格才炸，低低的轰隆一路往外滚；
# 18 格、29 格各加一次力（一次比一次重），36 格吸一口，40 格打穿：第二重最低，人带着火往右上飞远
d = 88 * f; m = Mix(d); m.a(thud(1, 190), 0, 2.3); m.a(snap(), 0, 1.5, .1); m.a(snap(.05), .028, .7, -.15); m.a(boom(.12, 210, 60, .035), 0, 1.4)
A = 5 * f; m.a(n1(bp(nz(.05), 1200, 12000) * env(T(.05), .0006, .012)), A, .75); m.a(boom(1.5, 120, 23, .46, .08, 3.4), A, 1.9); m.a(n1(bp(nz(.5), 130, 3000) * env(T(.5), .002, .08)), A, 1.05); m.a(RB, A, .6); m.a(G3[:int(1.2 * SR)] * np.exp(-T(1.2)[:len(G3[:int(1.2 * SR)])] / .35), A, .7); x = rattle(.4, 60, -.5, 500, 2600); m.a(x * np.exp(-np.arange(len(x)) / SR / .16), A + .01, .8, np.linspace(-.7, .7, len(x)))
q = 16 * f; u = T(q) / q; m.a(n1(move(nz(q), lambda v: 90, lambda v: 1500 - 1200 * v)) * np.exp(-u * 2.4), A, .7, np.linspace(-.2, .7, len(u)))   # 一圈波推出去
for a, g, f0 in ((18, .85, 150), (29, 1.15, 130)): m.a(thud(1, f0 + 20), a * f, g); m.a(boom(.42, f0, 32, .12, .05, 3.2), a * f, g * 1.15); m.a(n1(bp(nz(.25), 160, 2200) * env(T(.25), .002, .05)), a * f, .55 * g); q = 9 * f; m.a(groan(q, 22, 40) * np.sin(np.pi * T(q) / q), a * f, .38 * g)
q = 6 * f; u = T(q) / q; m.a(fire(q, lambda v: 200 + 500 * v, lambda v: 700 + 4200 * v ** 2) * u ** 2 * (1 - np.clip((u - .85) / .15, 0, 1)), 33.5 * f, .6)
L0 = 40 * f; m.a(snap(), L0, .7); m.a(boom(.75, 150, 20, .30, .08, 3.4), L0, 1.9); m.a(n1(bp(nz(.4), 130, 2600) * env(T(.4), .001, .08)), L0, 1.); m.a(tear(.3, .06, 170), L0, .35, .3); q = 46 * f; u = T(q) / q; m.a(fire(q, lambda v: 60 + 200 * v, lambda v: 3600 - 2700 * v ** .7, 18) * np.exp(-u * 1.7), L0, 1.05, np.linspace(.1, .8, len(u))); m.a(gong(.75, 58, .5), L0, .5); B['s7'] = m.out(-4.9, .1)
# 单膝落地，拳头和膝盖擦着瓦往前滑，越滑越慢
d = 32 * f; q = T(d); u = q / d; m = Mix(d); m.a(boom(.3, 140, 48, .07), 0, 1.); m.a(grains(.25, 18, 260, 1900, .018, 1.3) * np.exp(-T(.25) / .1), 0, .6); m.a(n1(bp(nz(d), 420, 3400)) * (.45 + .55 * np.abs(n1(bp(nz(d), 14, 70)))) * (1 - u) ** 1.6 * np.minimum(1, q / .02), 0, .7, np.linspace(-.5, 0, len(q))); m.a(grains(d, 40, 300, 2200, .016, 1.4) * (1 - u) ** 1.2, 0, .55, -.3); B['sc'] = m.out(-15, .1)
# 链子残段滑下来掉在瓦上：几节先后落地，轻轻的
d = 30 * f; m = Mix(d)
for i in range(7): m.a(clink(420 * (1 + .9 * R.random()), R.uniform(.03, .07), .25), (i * 1.7 + 2 * R.random()) * f, .9 * .8 ** i + .1, R.uniform(-.4, .1))
x = rattle(.18, 9, -.5, 500, 1500); m.a(x, 3 * f, .4, -.2); B['sd'] = m.out(-20, .1)
# 太阳砸在城后面：远一点、更低更长；瓦片石头落满城；3 格起人从火里啸着飞过来，22 格落地（下一个声音接过去）
d = 96 * f; m = Mix(d); m.a(boom(1.6, 130, 21, .55, .1, 3.6), 0, 1.7, .3); m.a(n1(bp(nz(.7), 90, 1700) * env(T(.7), .006, .14)), 0, 1.1, .3); m.a(G3[:int(1.5 * SR)] * np.exp(-T(3)[:int(1.5 * SR)] / .6), .02, .7, .2); m.a(boom(.9, 80, 24, .24), 9 * f, .7, .1); q = d - .05; t = T(q); m.a(grains(q, 150, 180, 1700, .026, 1.5) * np.exp(-t / .5) * np.minimum(1, t / .07), .05, .85, .3 * np.sin(4 * t)); m.a(fire(q, lambda v: 60, lambda v: 1500 - 1100 * v, 18) * np.exp(-t / .6), .05, .9, .3)
q = 19 * f; u = T(q) / q; m.a((np.sin(2 * np.pi * np.cumsum(1450 - 950 * u ** 1.3) / SR) * .4 + .25 * np.sin(2 * np.pi * np.cumsum(2210 - 1480 * u ** 1.3) / SR)) * u ** 1.5, 3 * f, .26, np.linspace(.7, .3, len(u))); m.a(fire(q, lambda v: 260, lambda v: 700 + 4600 * v ** 2) * u ** 1.7, 3 * f, .95, np.linspace(.7, .3, len(u))); B['s8'] = m.out(-5.6, .2)
# 斜着砸进地里：人先到（闷 + 脆 + 地砖碎），停三格，火柱才「轰」地冲上来；人在坑里蹭一小段停住；石子落下来；最后一声大锣的余音
d = 2.3; m = Mix(d); m.a(thud(1, 150), 0, 1.7); m.a(snap(), .004, .7); m.a(boom(.9, 140, 27, .22, .05, 3.4), 0, 1.7); m.a(grains(.28, 46, 220, 2400, .02, 1.1) * np.exp(-T(.28) / .08), .004, 1.1, .2); m.a(RX, 0, .35)
m.a(boom(.9, 80, 24, .24, .1, 3.), 3.5 * f, 1.); q = T(.75); m.a(fire(.75, lambda v: 110 + 260 * v, lambda v: 900 + 2600 * np.exp(-((v - .12) / .16) ** 2)) * np.minimum(1, q / .05) * np.exp(-q / .24), 3.5 * f, 1.15); q = T(.24); m.a(n1(bp(nz(.24), 380, 2600)) * (.4 + .6 * np.abs(n1(bp(nz(.24), 14, 70)))) * (1 - q / .24) ** 1.5, 4 * f, .4, np.linspace(.4, .1, len(q)))
m.a(grains(1., 56, 300, 2100, .017, 1.5) * np.minimum(1, T(1.) / .2) * np.exp(-T(1.) / .4), .12, .5); m.a(gong(2.2, 49, 1.3), .03, .45); B['s9'] = m.out(-6.2, .5)
# ---------- 连打：头三拳各一声重的，后面四种轮着来（闷肉、皮鼓、链子脆响、扇过去的「啪」）；鼓点另外一条，跟着每一拳的格数越打越密 ----------
def taiko(f0=92, dec=.16, d=.42): q = T(d); return n1(np.tanh(2.2 * sweep(q, f0 * 1.9, f0, .022) * env(q, .001, dec)) + .5 * n1(bp(nz(d), 180, 900) * np.exp(-q / .018)) + .25 * n1(bp(nz(d), 1400, 4200) * np.exp(-q / .004)))
def slap(d=.12): q = T(d); return n1(n1(bp(nz(d), 700, 4200) * np.exp(-q / .012)) + .6 * n1(bp(nz(d), 1800, 7600) * np.exp(-q / .003)))
d = .55; m = Mix(d); m.a(thud(1, 180), 0, 1.6); m.a(snap(), .002, .9, .1); m.a(boom(.5, 150, 40, .13), .002, 1.3); m.a(grains(.3, 20, 260, 2000, .018, 1.3) * np.exp(-T(.3) / .1), .02, .5, .4); B['f1'] = m.out(-9.5, .1)
d = .55; m = Mix(d); m.a(thud(1, 130), 0, 1.9); m.a(taiko(64, .22, .5), 0, 1.3); m.a(groan(.18, 30, 18), .03, .3, .2); m.a(n1(bp(nz(.3), 140, 900) * env(T(.3), .002, .07)), .004, .8); B['f2'] = m.out(-9.2, .1)
d = .6; m = Mix(d); m.a(thud(1, 210), 0, 1.4); m.a(snap(), 0, 1.3, -.1); m.a(clang(300), .004, .55, .3); m.a(boom(.5, 190, 38, .15), .002, 1.4); m.a(whoosh(.35, .06, 300, 3600, .05), .02, .45, np.linspace(0, .5, int(.35 * SR))); B['f3'] = m.out(-8.8, .1)
d = .15; m = Mix(d); m.a(thud(1, 170), 0, 1.7); m.a(snap(.05), .001, .6); B['f4'] = m.out(-12.5, .05)
d = .17; m = Mix(d); m.a(taiko(108, .07, .2), 0, 1.4); m.a(thud(.8, 140), 0, .9); B['f5'] = m.out(-12.5, .05)
d = .15; m = Mix(d); m.a(thud(1, 200), 0, 1.2); m.a(clang(360, .22), .002, .75, .2); m.a(snap(.05), .012, .7); B['f6'] = m.out(-12.6, .05)
d = .14; m = Mix(d); m.a(slap(), 0, 1.2); m.a(thud(1, 230), .001, 1.3); B['f7'] = m.out(-12.5, .05)
d = .22; m = Mix(d); m.a(boom(.22, 150, 44, .06, .04, 3.2), 0, 1.6); m.a(thud(1, 150), 0, 1.); m.a(n1(bp(nz(.2), 160, 1400) * env(T(.2), .001, .04)), 0, .7); B['f8'] = m.out(-11, .1)
HT = [0, 23, 44, 61, 75, 87, 98, 107, 115, 122, 129, 135, 141, 146, 151, 155, 159, 163, 167]   # 每一拳离第一拳几格
d = 178 * f; N = int(d * SR); m = Mix(d)
for i, h in enumerate(HT):
    u = i / 18; m.a(taiko(58 * 2 ** (u * .95), .17 - .1 * u, .4), h * f, .32 + 1.0 * u ** 1.3, .25 * (-1) ** i)
    if i < 14: m.a(taiko(74 + 3 * i, .045, .2), (h + (HT[i + 1] - h) * .5) * f, .22 + .04 * i, -.2 * (-1) ** i)   # 两拳之间的半拍
    if 2 < i < 9: m.a(taiko(74, .05, .2), (h + (HT[i + 1] - h) * .75) * f, .2, .3 * (-1) ** i)
q = 170 * f; u = T(q) / q; cut = 1 - np.clip((u - .97) / .03, 0, 1); m.a(n1(move(nz(q), lambda v: 180 + 900 * v ** 2, lambda v: 600 + 5200 * v ** 2)) * (.12 + .88 * u ** 1.7) * cut, 0, 1.05)   # 底下一口气越吸越紧
m.a(n1(sum(g * np.sin(2 * np.pi * np.cumsum(55 * h * 2 ** (u * 1.25)) / SR + h) for h, g in ((1, 1.), (2, .5), (3, .35)))) * (.1 + .9 * u ** 1.5) * cut, 0, .6); B['fd'] = m.out(-13, .02)
# 双拳：前面静半拍，然后太阳「喀——」地整颗裂开
d = 70 * f; m = Mix(d); m.a(thud(1, 170), 0, 2.); m.a(thud(1, 120), .012, 1.5); m.a(snap(), 0, 1.1); m.a(boom(.9, 170, 28, .24, .05, 3.2), .002, 1.8); m.a(tear(.5, .12, 190), 3 * f, .6, .3); m.a(grains(.6, 70, 300, 3400, .02, 1.2) * np.exp(-T(.6) / .2), 3 * f, .85, .2); m.a(clang(205, .5), 2 * f, .5, .3); m.a(gong(1.1, 62, .7), 1 * f, .4); B['fu'] = m.out(-8, .3)
# 抓住链子抡一整圈：0 链子一扯，14 起呼——呼——两声，一声比一声近，69 砸下来
d = 70 * f; m = Mix(d); m.a(clang(250), 0, .9, -.2); q = rattle(12 * f, 16, .4); m.a(q, 1 * f, .6, .1); m.a(groan(14 * f, 16, 30), 2 * f, .5, 0)
for a, w, g, lo, hi, p0, p1 in ((29, .11, .8, 80, 1500, .6, -.6), (50, .085, 1.15, 95, 2300, -.7, .6)): q = w * 7; x = whoosh(q, q / 2, lo, hi, w); m.a(x, max(0, a * f - q / 2), g * 1.4, np.linspace(p0, p1, len(x))); q = w * 6; m.a(n1(np.sin(2 * np.pi * np.cumsum(70 + 26 * T(q) / q) / SR) * np.exp(-((T(q) - q / 2) / w) ** 2)), max(0, a * f - q / 2), g, np.linspace(p0, p1, int(q * SR)))
q = 17 * f; u = T(q) / q; m.a(fire(q, lambda v: 120 + 200 * v, lambda v: 900 + 4200 * v) * u ** 1.6, 52 * f, 1.5, np.linspace(.2, .4, len(u))); m.a(n1(np.sin(2 * np.pi * np.cumsum(900 - 560 * u) / SR)) * u ** 2, 52 * f, .18, .3); m.b *= (1 - np.clip((np.arange(len(m.b)) / SR / f - 65.5) / 1.5, 0, 1))[:, None]; B['fg'] = m.out(-11.5, .01)
# 连人带太阳砸进地里：最低最闷的一声，地往下塌；6 格后满城的瓦哗啦跳起来
d = 78 * f; m = Mix(d); m.a(boom(1.2, 130, 22, .4, .08, 3.6), 0, 2.2); m.a(thud(1, 120), 0, 1.5); m.a(n1(bp(nz(.5), 90, 1500) * env(T(.5), .002, .11)), 0, 1.3); m.a(RX, 0, .4); m.a(grains(.5, 70, 180, 1900, .026, 1.1) * np.exp(-T(.5) / .16), .01, 1.2, -.1); m.a(boom(.8, 80, 24, .22), 14 * f, .8)
x = grains(.8, 110, 900, 4400, .010, 1.6) * np.minimum(1, T(.8) / .06) * np.exp(-T(.8) / .3); m.a(x, 7 * f, .5, np.linspace(-.7, .7, len(x))); m.a(G3[:int(1. * SR)] * np.exp(-T(1.)[:len(G3[:int(1. * SR)])] / .35), .02, .5); B['fs'] = m.out(-7.5, .5)
# 声音往下掉：火一缕缕吸进拳头，越吸越细，最后六格什么都没有
d = 30 * f; q = 19 * f; u = T(q) / q; m = Mix(d); m.a(n1(move(nz(q), lambda v: 260 + 1500 * v, lambda v: 1400 + 6200 * v)) * np.sin(np.pi * np.minimum(1, u * .62 + .02)) ** 1.5 * (1 - np.clip((u - .9) / .1, 0, 1)), 0, 1.); m.a(n1(np.sin(2 * np.pi * np.cumsum(46 + 60 * u ** 2) / SR)) * u * (1 - np.clip((u - .9) / .1, 0, 1)), 0, .6)
for a, g in ((2, .7), (4.6, .45)): m.a(taiko(46, .1, .3), a * f, g)
B['fq'] = m.out(-17, .02)
# 最后一拳：碰到时又闷又脆的一下，六格几乎没声；6、14 格两次往里压；24 格太阳爆开，全场最重最长，气浪从中间滚到两边
d = 4.2; m = Mix(d); m.a(thud(1, 190), 0, 2.4); m.a(thud(1, 110), .004, 1.6); m.a(snap(), 0, 1.6, .1); m.a(snap(.05), .03, .7, -.15); m.a(boom(.14, 220, 56, .04), 0, 1.6)
for a, g, f0 in ((6, .7, 150), (14, .95, 130)): m.a(boom(.34, f0, 32, .1, .05, 3.2), a * f, g * 1.1); m.a(thud(1, f0), a * f, g * .8); q = 8 * f; m.a(groan(q, 20, 44) * np.sin(np.pi * T(q) / q), a * f, .45 * g)
q = 8 * f; u = T(q) / q; m.a(fire(q, lambda v: 200 + 700 * v, lambda v: 800 + 5200 * v ** 2) * u ** 2 * (1 - np.clip((u - .85) / .15, 0, 1)), 15.5 * f, .7)
A = 24 * f; m.a(boom(3.4, 140, 24, 1.05, .09, 3.6), A, 2.7); tt2 = T(3.2); m.a(n1(sum(g * np.sin(2 * np.pi * h * tt2 + h) for h, g in ((36, 1.), (54, .6), (72, .35)))) * np.minimum(1, tt2 / .05) * np.exp(-tt2 / 1.1) * (1 + .25 * np.sin(2 * np.pi * 3.1 * tt2)), A + .03, 1.1); m.a(n1(bp(nz(.7), 120, 3600) * env(T(.7), .001, .12)), A, 1.25); m.a(n1(bp(nz(.06), 1200, 12000) * env(T(.06), .0006, .014)), A, .9); m.a(tear(.45, .1, 190), A, .45, .2); m.a(RB, A, .7); m.a(G3[:int(2. * SR)] * np.exp(-T(2.)[:len(G3[:int(2. * SR)])] / .7), A + .01, .9)
q = 1.3; u = T(q) / q; w = n1(move(nz(q), lambda v: 70, lambda v: 1900 - 1500 * v)) * np.minimum(1, u / .06) * np.exp(-u * 2.6); m.a(w, A + .06, 1., np.linspace(0, -.9, len(u))); m.a(w[::1], A + .08, 1., np.linspace(0, .9, len(u)))
x = grains(1.6, 130, 260, 3000, .02, 1.4) * np.minimum(1, T(1.6) / .15) * np.exp(-T(1.6) / .6); m.a(x, A + .15, .7, np.linspace(-.6, .6, len(x))); m.a(gong(2.4, 44, 1.5), A, .45); B['fx'] = m.out(-6, .7)
# 从头垫到尾（15 格起，690 格长）
d = 684 * f; N = int(d * SR); tt = np.arange(N) / SR / f + 15; key = lambda *K: np.interp(tt, [k[0] for k in K], [k[1] for k in K]); m = Mix(d)
def flow(lo, hi, st=.1):
    y = nz(d); w = int(st * SR); o = np.zeros(N)
    for i in range(N // w + 2):
        c = min(N - 1, i * w); a, b = max(0, c - w), min(N, c + w); g = np.clip(1 - np.abs(np.arange(a, b) - i * w) / w, 0, 1); o[a:b] += bp(y[a:b], lo[c], hi[c]) * g
    return o / (np.abs(o).max() + 1e-9)
fl = 1 + .3 * n1(bp(nz(d), 3, 17)) + .2 * n1(bp(nz(d), .3, 1.5))
LV = ((0, .05), (14, .28), (76, .4), (113, .5), (152, .9), (168, .8), (188, .3), (300, .4), (356, .62), (362, .05), (368, .04), (374, .7), (397, .4), (440, .8), (450, 1), (460, .6), (484, .3), (496, .05), (502, .004), (536, .02), (541, 1), (575, .75), (620, .42), (660, .16), (700, .04))
m.a(flow(key((0, 60), (700, 60)), key((0, 240), (76, 420), (113, 520), (150, 1100), (188, 700), (356, 1900), (374, 900), (450, 1700), (484, 500), (538, 2200), (580, 900), (640, 600), (700, 260))) * fl * key(*LV), 0, 1.)
m.a(flow(key((0, 700), (700, 900)), key((0, 1700), (113, 2200), (180, 3600), (356, 5000), (374, 3000), (450, 4200), (538, 3800), (600, 2600), (700, 1300))) * fl * key(*LV) * .42, 0, 1.)
_hit = [28, 107, 152] + [190 + h for h in HT] + [369, 452, 514, 538]; _g = np.ones(N)
for h in _hit: _g *= 1 - .85 * np.clip(np.where(tt < h, 1 + (tt - h) / 3.5, np.exp(-(tt - h) / (3. if 190 < h < 369 else 6.))), 0, 1)   # 每一下重击前后，火声让开几格
t = tt * f; m.a(n1(sum(g * np.sin(2 * np.pi * h * t + h + .6 * np.sin(2 * np.pi * .7 * t)) for h, g in ((43, 1.), (65, .6), (87, .5), (130, .3)))) * key(*LV) * .7, 0, 1.)
for i in range(60): a = 575 + 115 * R.random() ** 1.2; m.a(n1(bp(nz(.02), 1500, 7000) * np.exp(-T(.02) / .003)), (a - 15) * f, .12 * R.uniform(.3, 1) * (1 - (a - 575) / 140), R.uniform(-.7, .7))   # 余火噼啪
m.b *= _g[:, None]; B['sw'] = m.out(-17.5, .5)
for k in ('s1', 's4', 's7', 's8', 's9', 'sd', 'f1', 'f2', 'f3', 'f4', 'f5', 'f6', 'f7', 'f8', 'fd', 'fu', 'fs', 'fq', 'fx'): B.pop(k, None)   # 前几版的，或者第六版在 make_sfx_sun2.py 里重做了
if __name__ == '__main__':
    j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j))
    for k in ('ult_rx', 'ult_rc', 'ult_r1', 'ult_r2', 'ult_r3', 'ult_s4', 'ult_s7', 'ult_s8', 'ult_s9', 'ult_sd'): D.pop(k, None)
    for k, y in B.items():
        p = os.path.join(H, f'ult_{k}0.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '80k' if k in ('fx', 'fs', 'fu') else '56k' if k == 'sw' else '64k', '-map_metadata', '-1', p], input=y.astype(np.float32).tobytes(), check=True); D['ult_' + k] = ['data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()]; print(k, round(len(y) / SR, 2), os.path.getsize(p))
    json.dump(D, open(j, 'w'))
