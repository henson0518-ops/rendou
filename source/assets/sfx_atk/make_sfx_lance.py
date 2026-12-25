# 惊雷安奥义「雷枪贯山」的十一个声音（只用这个仓库里已有的 CC0 录音 + 现算的波形，不下载任何东西；滤波用 FFT，不需要 scipy）
#   l1 往上抛 / l2 手抓住天雷 / l3 往下拔 / l4 连根扯出来（锵——）+ 抡过头顶 + 往后拉的「咯吱」+ 蹬地甩臂 / l5 脱手 + 飞出去的风
#   l6 枪尖顶上人 → 一路飞（屋顶一座座刷过去 → 钻云闷一下 → 云上的风越来越尖）/ l7 撞进山里：闷的一下、越钻越远，再是冰裂一样的细声
#   l8 打穿：雷从山背后炸开 → 上半座山磨着歪倒 → 砸上山脊 → 低而长的隆隆 / l9 尘浪从头上卷过去，人从天上啸着砸下来 / l0 砸进地里 + 滑一小段 + 大钟的余音
# 小声音（bit 那几行）：手攥住金箍「叮」一下、扯出来时碎电、瓦片被掀起来、冰一道道裂、石板翘起来。都很轻，只有近听才听得到
# 每段的时间点照 03h_ult_gold.js 的帧数和顿帧写死。用法：python3 make_sfx_lance.py → 写 ult_l*0.mp3，并放进 ../sfx_atk.json（旧的天雷坠那几个从 json 里拿掉；ult_g40.mp3 还是雷鲨、神兽声音的素材，文件留着）
import numpy as np, subprocess, os, json, base64
SR = 44100; H = os.path.dirname(os.path.abspath(__file__)); R = np.random.default_rng(11); f = 1 / 60
def rec(p, a=0, d=9.):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(H, p), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; y = np.frombuffer(x, np.float32).astype(float); return n1(y[int(a * SR):int((a + d) * SR)])
T = lambda d: np.arange(int(d * SR)) / SR
nz = lambda d: R.standard_normal(int(d * SR)); n1 = lambda y: y / (np.abs(y).max() + 1e-9)
def bp(y, lo, hi, o=2):   # 带通：频域里乘一条平滑的曲线
    n = len(y); m = 1 << int(np.ceil(np.log2(n + 2048))); F = np.fft.rfft(y, m); q = np.fft.rfftfreq(m, 1 / SR) + 1e-6; return np.fft.irfft(F / np.sqrt(1 + (lo / q) ** (2 * o)) / np.sqrt(1 + (q / hi) ** (2 * o)), m)[:n]
def move(y, lo, hi, n=14):   # 会移动的带通：lo / hi 是 0～1 的函数
    d = len(y); o = np.zeros(d); w = d // n
    for i in range(n + 1):
        c = i * w; a, b = max(0, c - w), min(d, c + w); u = min(1, c / d); g = 1 - np.abs(np.arange(a, b) - c) / w; o[a:b] += bp(y, lo(u), hi(u))[a:b] * g
    return o
rate = lambda y, r: np.interp(np.arange(0, len(y) - 1, r), np.arange(len(y)), y)
env = lambda t, a, d, h=0.: np.where(t < a, t / max(a, 1e-4), np.where(t < a + h, 1, np.exp(-np.maximum(0, t - a - h) / d)))
def sweep(t, f0, f1, k): q = f1 + (f0 - f1) * np.exp(-t / k); return np.sin(2 * np.pi * np.cumsum(q) / SR)
def boom(d, f0, f1, dec, k=.05, g=2.4): t = T(d); y = np.tanh(g * sweep(t, f0, f1, k) * env(t, .002, dec)); return n1(y + .35 * bp(np.tanh(4 * y), 160, 900))   # 低音里压出一点泛音，手机喇叭也听得到
def grains(d, n, lo, hi, ln, pw=1., up=0.):   # 一粒粒的碎声：石头 / 冰 / 电；up > 0 越来越密
    t = T(d); y = np.zeros(len(t))
    for _ in range(n):
        u = R.random() ** (1 / (1 + up)); i = int(u * len(t) * .96); k = T(ln * 3); c = lo * (hi / lo) ** R.random(); b = bp(nz(ln * 3), c * .7, c * 1.6) * np.exp(-k / (ln * (.3 + R.random()))); m = min(len(k), len(t) - i); y[i:i + m] += b[:m] * R.random() ** pw
    return n1(y)
def arc(d, q=118, hi=9000): t = T(d); ph = np.cumsum(q * (1 + .25 * np.exp(-t / .05) + .06 * bp(nz(d), 8, 30))) / SR; g = np.exp(-(ph % 1) / .13) * (.45 + .55 * R.random(int(ph[-1]) + 2)[ph.astype(int)]); return n1(bp(nz(d), 1500, hi) * g + .4 * bp(np.sign(np.sin(2 * np.pi * ph)), 200, 1600))
def tear(d, fall=.3, dens=110):   # 雷撕开空气：几十下真放电挤在一起，越往后越疏
    y = np.zeros(int((d + .4) * SR)); t = 0.
    while t < d:
        x = SN[int(R.integers(len(SN)))]; x = rate(x, R.uniform(.55, 1.2) * (1 - .3 * t / d)); i = int(t * SR); m = min(len(x), len(y) - i); y[i:i + m] += x[:m] * R.uniform(.3, 1) * np.exp(-t / fall); t += R.exponential(1 / (dens * np.exp(-t / fall) + 7))
    return n1(np.tanh(3 * n1(bp(y[:int(d * SR)], 450, 12000))))
def shing(d, f0, bend=.0, dec=.6):   # 拔刀那种「锵——」：一排不成倍数的金属泛音，慢慢往上滑
    t = T(d); y = sum(a * np.sin(2 * np.pi * np.cumsum(f0 * q * (1 + bend * (1 - np.exp(-t / .12)))) / SR + q) * np.exp(-t / (dec / q ** .45)) for q, a in ((1, .7), (1.41, .5), (2.09, .8), (2.76, .6), (3.44, .5), (4.62, .45), (5.93, .3), (7.3, .2))); return n1(y * (1 - np.exp(-t / .004)) + .5 * bp(nz(d), 3000, 11000) * np.exp(-t / .05) * np.abs(y).max())
def whoosh(d, pk, lo, hi, w=.12): t = T(d); e = np.where(t < pk, np.exp(-((t - pk) / w) ** 2), np.exp(-((t - pk) / (w * 1.7)) ** 2)); return n1(move(nz(d), lambda u: lo * (.6 + 1.4 * np.exp(-((u * d - pk) / w) ** 2)), lambda u: hi * (.5 + np.exp(-((u * d - pk) / w) ** 2))) * e)
def groan(d, f0, f1):   # 又粗又硬的东西被硬扯出来：一卡一卡的摩擦
    t = T(d); q = f0 * (f1 / f0) ** (t / d); ph = np.cumsum(q * (1 + .12 * bp(nz(d), 5, 22) / .05 * .05)) / SR; s = np.exp(-(ph % 1) / .16); return n1(bp(s * (1 + .8 * nz(d)), 180, 1100) + .7 * bp(s * nz(d), 1100, 4200) + .35 * bp(s, 60, 180))
class Mix:
    def __init__(s, d): s.b = np.zeros((int(d * SR), 2))
    def a(s, y, at, g, p=0.):
        p = np.broadcast_to(np.asarray(p, float), (len(y),)); a = int(at * SR); m = min(len(y), len(s.b) - a)
        if m > 0: s.b[a:a + m, 0] += y[:m] * g * np.cos((p[:m] + 1) * np.pi / 4) * 1.41; s.b[a:a + m, 1] += y[:m] * g * np.sin((p[:m] + 1) * np.pi / 4) * 1.41
        return s
    def out(s, db, fo=.06):   # db：最响那 0.4 秒要多响；中高频提一点（手机喇叭），再圆滑地压到那个响度
        y = np.stack([bp(s.b[:, c], 34, 14000, 3) + .8 * bp(s.b[:, c], 260, 5200) for c in (0, 1)], 1); m = int(fo * SR); y[-m:] *= np.linspace(1, 0, m)[:, None]; y /= np.abs(y).max(); w = int(.4 * SR); lo, hi = .3, 40.
        def loud(q): k = [np.convolve(bp(q[:, c], 60, 16000) ** 2, np.ones(w) / w, 'same').max() for c in (0, 1)]; return 10 * np.log10(sum(k) + 1e-12) - .7
        for _ in range(12):
            g = (lo * hi) ** .5; q = np.tanh(y * g) * .92
            if loud(q) < db: lo = g
            else: hi = g
        return q
def bit(m, seed, fn):   # 后来加的小声音：用自己的随机数，不去动前面那些主声音的随机顺序
    global R; keep = R; R = np.random.default_rng(seed); fn(m); R = keep
_z = rec('gl0.mp3'); _g = rec('gx0.mp3'); _s = rec('gs0.mp3'); SN = [n1(x[i:i + int(.09 * SR)] * np.exp(-T(.09) / .025)) for x in (_z, _g, _s) for i in np.argsort(-np.abs(x))[::max(1, len(x) // 4)][:4] if i + int(.09 * SR) < len(x)]
thunder = lambda r, a=0., d=3.: rate(rec('ult_g40.mp3', a, d), r)
B = {}
m = Mix(.75); m.a(whoosh(.5, .10, 180, 1500, .07), 0, .9, np.linspace(-.2, .3, int(.5 * SR))); m.a(boom(.4, 150, 52, .10), 0, .7); m.a(bp(nz(.7), 90, 320) * env(T(.7), .25, .2), 0, .10); m.a(rate(rec('gw0.mp3'), .8), .02, .35); B['l1'] = m.out(-12)
# 抓住：一道雷直直钉进手里，跟着手里一直有电在挣
m = Mix(.95); m.a(tear(.34, .09, 260), 0, 1.); m.a(boom(.55, 210, 44, .14), 0, .8); m.a(n1(rec('gl0.mp3')), 0, .6); t = T(.85); m.a(arc(.85, 96) * env(t, .02, .25, .3) * (.6 + .4 * np.sin(2 * np.pi * 13 * t)), .06, .5, .2); m.a(move(nz(.9), lambda u: 120 + 160 * u, lambda u: 500 + 900 * u) * env(T(.9), .5, .2), 0, .10, -.3); bit(m, 21, lambda m: m.a(shing(.34, 880, .02, .10), .015, .16, .2)); B['l2'] = m.out(-10)
# 往下拔：先「咚」一沉，跟着一长串卡着的摩擦，里面带冰一样的脆裂
m = Mix(.8); m.a(boom(.6, 130, 38, .16), 0, 1.); m.a(groan(.55, 26, 54) * env(T(.55), .01, .16, .2), 0, .75, .1); m.a(grains(.5, 26, 1800, 6500, .010, 1.5) * np.linspace(1, .3, int(.5 * SR)), .01, .35, -.2); m.a(shing(.7, 310, .05, .22), .01, .16); m.a(arc(.4, 80) * env(T(.4), .005, .12), 0, .28, .3); B['l3'] = m.out(-10)
# 扯出来：锵——；枪抡过头顶（一大片风，26 格最响）；往后拉时又低又紧地「咯——吱」越绷越高（36～62 格）；64 格蹬地，手臂带着风甩出来，70 格脱手（下一个声音接过去）
d = 78 * f; m = Mix(d); m.a(boom(.9, 190, 34, .22), 0, 1.); m.a(shing(1.0, 420, .16, .5), 0, .62, .15); m.a(shing(.9, 663, .2, .35), .01, .28, -.25); m.a(tear(.5, .14, 200), 0, .75); m.a(groan(.25, 60, 130) * env(T(.25), .003, .08), 0, .4)
m.a(whoosh(.8, .36, 120, 850, .15), 4 * f, 1.0, np.linspace(.5, -.5, int(.8 * SR))); m.a(whoosh(.7, .33, 650, 3200, .10), 6 * f, .3, np.linspace(.6, -.6, int(.7 * SR)))
L = 32 * f; t = T(L); u = t / L; e = np.minimum(1, u / .25) * (.45 + .55 * u); q = 13 * (34 / 13) ** (u ** 1.3); ph = np.cumsum(q * (1 + .10 * n1(bp(nz(L), 4, 14)))) / SR; tick = np.exp(-(ph % 1) / .07)   # 绷紧的「咯吱」：一格一格，越来越密、越来越高
body = sum(g * np.sin(2 * np.pi * np.cumsum(h * (1 + .55 * u ** 1.6)) / SR + h) for h, g in ((92, 1.), (187, .7), (301, .5), (468, .35)))
m.a(n1(body * tick) * e, 34 * f, .62, -.15); m.a(n1(bp(nz(L) * tick, 260, 1500)) * e, 34 * f, .34, -.1); m.a(n1(body) * e * u, 34 * f, .20); m.a(arc(L, 128) * u ** 2.2, 34 * f, .30, .2)
m.a(boom(.22, 120, 48, .06), 64 * f, .5, -.2); q = 14 * f; m.a(n1(move(nz(q), lambda v: 200 + 900 * v ** 2, lambda v: 900 + 4600 * v ** 2)) * np.interp(T(q), [0, 6.5 * f, q], [0, 1, .3]) ** 1.8, 63 * f, .85, np.linspace(-.8, .2, int(q * SR))); bit(m, 22, lambda m: m.a(grains(.42, 12, 2400, 7600, .006, 1.6), .05, .17, .25)); B['l4'] = m.out(-9, .05)
# 脱手：全场最尖、最重的一下（0 格就是脱手那一格），飞出去的风直接从里面长出来，一路升到顶上人（25 格）
d = 48 * f; m = Mix(d); m.a(n1(bp(nz(.05), 1500, 13000) * env(T(.05), .0006, .009)), 0, 1.5); m.a(boom(.75, 330, 36, .19, .035, 3.4), 0, 1.5); m.a(tear(.34, .075, 340), 0, 1.15); m.a(shing(.8, 560, -.16, .34), 0, .42, .3); m.a(grains(.35, 24, 500, 2600, .012), .015, .35, -.4)
t = T(d); g = np.interp(t / f, [0, 3, 9, 24, 29, 40, 48], [0, .75, .62, 1., .55, .25, 0]); m.a(n1(move(nz(d), lambda v: 160 + 260 * min(v, .52), lambda v: 1300 + 4200 * min(v, .52), 24)) * g, 0, 1.0, np.linspace(-.5, .7, len(t))); m.a(arc(d, 104) * g, 0, .3, .2)
for i in range(5): m.a(whoosh(.16, .07, 380, 3000, .022), (2.5 + 4.2 * i) * f, .42, np.linspace(.6, -.8, int(.16 * SR)))   # 枪身上一个个鼓箍从镜头前刷过去
B['l5'] = m.out(-6.8, .1)
# 顶上 + 飞
t0, tc, te = 7 * f, 57 * f, 103 * f; d = te + 3 * f; m = Mix(d); m.a(boom(.7, 170, 36, .17), 0, 1.15); m.a(rec('hit_h0.mp3') if os.path.exists(os.path.join(H, 'hit_h0.mp3')) else rate(rec('gg0.mp3'), .85), 0, .8); m.a(tear(.22, .06, 260), 0, .55)
L = te - t0 + .1; t = T(L); u = t / L; c = (tc - t0 + .1) / L
eng = move(nz(L), lambda v: 70 + 60 * v, lambda v: 700 + 500 * v if v < c - .06 else 260 if v < c + .06 else 700 + 2600 * ((v - c) / (1 - c)) ** 2, 26); m.a(n1(eng) * np.minimum(1, t / .1) * (.75 + .45 * u ** 2), t0 - .1, .85)
m.a(arc(L, 88) * np.minimum(1, t / .1) * np.where(np.abs(u - c) < .08, .25, 1) * (.5 + .5 * u), t0 - .1, .26)
for i in range(5): p = np.linspace(.9, -.9, int(.26 * SR)); m.a(whoosh(.26, .11, 260 + 60 * i, 2400, .035) , (13 + 6.6 * i) * f, .62 - .05 * i, p)   # 屋顶一座一座刷过去
for i in range(6): m.a(grains(.07, 5, 1300, 3000, .008), (12 + 5 * i) * f, .16, np.linspace(.8, -.5, int(.07 * SR)))   # 灯笼磕一下
m.a(whoosh(.5, .2, 90, 520, .1), tc - .2, .9)   # 扎进云里
w = T(te - tc); v = w / w[-1]; m.a(np.sin(2 * np.pi * np.cumsum(900 + 1500 * v ** 2 + 20 * np.sin(2 * np.pi * 7 * w)) / SR) * v ** 2, tc, .10); bit(m, 23, lambda m: [m.a(grains(.13, 7, 700, 2100, .012, 1.4), (15 + 6.6 * i) * f, .24, np.linspace(.7, -.7, int(.13 * SR))) for i in range(5)]); B['l6'] = m.out(-9.5)
# 撞进山：第一下是闷的（石头里面传出来的）；5 格后枪钻进去，声音越来越远、越来越闷；15 格起只剩冰一样细的裂声，越爬越密，断在打穿之前（40 格）
d = 40 * f; m = Mix(d); m.a(bp(boom(.6, 130, 27, .2, .07, 3.), 24, 420), 0, 1.5); m.a(n1(bp(nz(.3), 120, 700) * env(T(.3), .001, .06)), 0, .9); m.a(rate(rec('hit_x0.mp3'), .6) if os.path.exists(os.path.join(H, 'hit_x0.mp3')) else rate(rec('gg0.mp3'), .5), 0, .5)
q = 20 * f; u = np.linspace(0, 1, int(q * SR)); m.a(n1(move(groan(q, 60, 30) + .6 * nz(q), lambda v: 90, lambda v: 1500 - 1230 * min(1, v * 1.4))) * (1 - u) ** 1.2, 4 * f, .75); m.a(grains(.3, 30, 300, 1800, .014) * np.linspace(1, 0, int(.3 * SR)), .02, .5)
q = 25 * f; u = np.linspace(0, 1, int(q * SR)); m.a(grains(q, 70, 2600, 9500, .005, 2.2, 1.4) * (.25 + .75 * u), 14 * f, .42, .5 * np.sin(np.linspace(0, 9, len(u)))); m.a(shing(q, 1240, .1, .5) * u ** 1.5, 14 * f, .07, .3); m.a(arc(q, 70, 6000) * u ** 2, 14 * f, .10, -.2); bit(m, 24, lambda m: [m.a(shing(.12, 2300 + 420 * i, -.06, .03), (17 + 5.5 * i) * f, .07, (-.4, .5, -.1, .3)[i]) for i in range(4)]); B['l7'] = m.out(-7.5, .02)
# 打穿：全场最响。0 雷从山背后炸开；4 格起上半座磨着下半座，嘎嘎地歪；20 格左边的尖峰先垮；60 格主峰砸上山脊（第二重）；后面低而长的隆隆，越来越远，尘浪的风盖上来
L0 = 60 * f; d = L0 + 74 * f; m = Mix(d); m.a(boom(1.6, 230, 24, .5, .09, 3.6), 0, 1.7); m.a(n1(bp(nz(.5), 220, 5000) * env(T(.5), .001, .07)), 0, 1.1); m.a(tear(1.0, .3, 230), .015, 1.2, .2); m.a(thunder(.62, 0, 1.6), .01, .75)
q = 54 * f; u = np.linspace(0, 1, int(q * SR)); m.a(groan(q, 17, 9) * (.35 + .65 * u) * np.minimum(1, u / .08), 5 * f, .85, -.1); m.a(bp(groan(q, 31, 44), 300, 2600) * u ** 1.4, 5 * f, .32, .3); m.a(grains(q, 60, 260, 1900, .02, 1.6, .6), 5 * f, .5, -.35)
m.a(boom(.6, 90, 32, .16), 24 * f, .5, -.5); m.a(grains(.6, 34, 220, 1500, .024, 1.3) * np.exp(-T(.6) / .25), 24 * f, .6, -.5)
m.a(boom(1.5, 150, 22, .46, .1, 3.4), L0, 1.55, .25); m.a(n1(bp(nz(.45), 130, 2600) * env(T(.45), .002, .09)), L0, .95, .3); m.a(boom(.8, 84, 26, .2), L0 + 9 * f, .8, .1); m.a(boom(.8, 70, 24, .22), L0 + 21 * f, .75, -.2)
q = d - L0; t = T(q); e = np.minimum(1, t / .06) * np.exp(-t / .62); m.a(n1(move(nz(q), lambda v: 40, lambda v: 760 - 560 * v, 18)) * np.minimum(1, t / .1) * np.exp(-t / 1.0), L0, 1.0); m.a(grains(q, 170, 160, 1300, .03, 1.5) * e, L0, 1.1, .3 * np.sin(5 * t)); m.a(rate(thunder(.45, .2, 2.2), 1.), L0 + .06, .4); m.b *= np.interp(np.arange(len(m.b)) / SR, [0, L0 + 26 * f, d], [1, 1, .25])[:, None]; B['l8'] = m.out(-4.6, .45)
# 尘浪从头上卷过去（0 格盖住镜头），沙石打在身上沙沙响；19 格起人从天上砸下来，尖啸着往下掉，34 格落地
d = 36 * f; m = Mix(d); t = T(d); g = np.interp(t / f, [0, 5, 14, 26, 36], [.4, 1, .75, .3, .1]); m.a(n1(move(nz(d), lambda v: 130 + 160 * np.sin(np.pi * v), lambda v: 700 + 2600 * np.sin(np.pi * min(1, v * 1.3)) ** 2, 18)) * g, 0, .95, np.linspace(.7, -.7, len(t))); m.a(grains(d, 90, 1800, 7000, .004, 2.) * g, 0, .22, np.linspace(.6, -.6, len(t)))
q = 16 * f; u = np.linspace(0, 1, int(q * SR)); m.a((np.sin(2 * np.pi * np.cumsum(1700 - 1150 * u ** 1.3) / SR) * .45 + .3 * np.sin(2 * np.pi * np.cumsum(2590 - 1720 * u ** 1.3) / SR)) * u ** 1.6, 18 * f, .34, np.linspace(.8, .3, len(u))); m.a(n1(move(nz(q), lambda v: 300, lambda v: 900 + 5200 * v ** 2)) * u ** 1.8, 18 * f, .95, np.linspace(.8, .3, len(u))); m.a(arc(q, 110) * u ** 1.5, 18 * f, .3, .4); B['l9'] = m.out(-10.5, .03)
# 砸进地里：一声重的，跟着贴地滑一小段；大钟的余音
s = 18 * f; d = 2.3; m = Mix(d); m.a(boom(1.0, 190, 28, .26, .05, 3.4), 0, 1.5); m.a(n1(bp(nz(.35), 160, 2600) * env(T(.35), .001, .05)), 0, .9); m.a(tear(.22, .06, 220), 0, .4); q = T(.34); m.a(n1(move(nz(.34), lambda v: 200, lambda v: 2600 - 1700 * v)) * np.exp(-q / .1) * np.minimum(1, q / .02), .03, .5, np.linspace(.35, .1, len(q))); m.a(grains(.8, 40, 350, 2200, .016, 1.5) * np.exp(-T(.8) / .3), .05, .4); y = rec('ult_g50.mp3', .7, 2.3); q = np.arange(len(y)) / SR; m.a(bp(y, 60, 1400) * np.minimum(1, q / .05) * np.exp(-q / .9), s, .5); bit(m, 25, lambda m: [m.a(grains(.16, 6, 420, 1500, .018, 1.3), (5 + 5 * i) * f, .26 - .05 * i, -.5 + .5 * i) for i in range(3)]); B['l0'] = m.out(-6.2, .6)
# 从头垫到尾的一条：风 + 闷雷 + 枪上的电。照片子的格数走（顿帧也算进去）：天压下来 → 云里打雷 → 拔枪 → 飞出去越来越尖 → 钻云闷一下 → 钻进山里只剩一丝 → 打穿 → 山塌 → 尘浪卷过来 → 落地后慢慢静下来
d = 600 * f; N = int(d * SR); tt = np.arange(N) / SR / f; key = lambda *K: np.interp(tt, [k[0] for k in K], [k[1] for k in K]); m = Mix(d)
def flow(lo, hi, st=.1):   # 一直在动的风：频带跟着关键点慢慢滑，不分段
    y = nz(d); w = int(st * SR); o = np.zeros(N)
    for i in range(N // w + 2):
        c = min(N - 1, i * w); a, b = max(0, c - w), min(N, c + w); g = np.clip(1 - np.abs(np.arange(a, b) - i * w) / w, 0, 1); o[a:b] += bp(y[a:b], lo[c], hi[c]) * g
    return o / (np.abs(o).max() + 1e-9)
gust = 1 + .28 * n1(bp(nz(d), .25, 1.6)) ; hush = key((316, 1), (322, .6), (338, .22), (355, .2), (357, 1))
low = flow(key((0, 60), (186, 60), (193, 90), (260, 90), (600, 60)), key((0, 260), (60, 420), (186, 460), (193, 900), (258, 1100), (268, 420), (278, 700), (300, 1500), (316, 1400), (330, 500), (357, 900), (420, 900), (446, 1300), (464, 1500), (484, 900), (500, 420), (600, 260)))
m.a(low * gust * key((0, .05), (10, .3), (40, .42), (60, .4), (150, .42), (182, .3), (187, .34), (192, .74), (212, .8), (217, .58), (229, 1), (300, 1), (316, 1), (324, .6), (357, .7), (415, .8), (440, .95), (464, 1.15), (482, .75), (495, .6), (502, .32), (552, .18), (600, 0)) * hush, 0, .9, .25 * np.sin(tt / 60 * 1.7))
high = flow(key((0, 700), (187, 700), (193, 1100), (264, 700), (300, 2200), (400, 1100), (440, 1300), (600, 700)), key((0, 1600), (187, 1600), (194, 3200), (262, 2800), (270, 1000), (282, 3000), (300, 5200), (316, 4800), (330, 2200), (360, 2600), (420, 2600), (446, 3400), (464, 4200), (484, 3000), (510, 1300), (600, 900)))
m.a(high * gust * key((0, 0), (40, .05), (182, .05), (187, .07), (192, .3), (212, .36), (217, .2), (229, .42), (252, .42), (266, .2), (296, .5), (314, .5), (322, .2), (357, .26), (420, .24), (446, .4), (464, .5), (482, .3), (500, .08), (600, 0)) * hush, 0, .8, -.3 * np.sin(tt / 60 * 1.3))
rum = np.zeros(N); src = [thunder(.5, .1, 2.6), thunder(.42, .3, 2.6), thunder(.58, 0, 2.8)]; pos = 20 * f; i = 0   # 闷雷一声接一声，前后都叠着，听不出接口
while pos < 545 * f: x = bp(src[i % 3], 38, 700); q = np.arange(len(x)) / len(x); x = x * np.sin(np.pi * q) ** .8; a = int(pos * SR); n = min(len(x), N - a); rum[a:a + n] += x[:n]; pos += len(x) / SR * .42; i += 1
m.a(n1(rum) * key((0, 0), (14, .1), (34, .6), (70, .75), (200, .75), (240, .5), (262, .8), (282, .45), (300, .4), (316, .4), (330, .12), (355, .12), (357, .8), (440, .7), (470, .5), (500, .28), (560, .1), (600, 0)), 0, .8, .2 * np.sin(tt / 60 * .9 + 1))
for at, r0, g, p in ((44, .8, .3, -.5), (66, .95, .26, .5), (128, .7, .24, .6), (388, .7, .26, .5)): m.a(thunder(r0, 0, 1.8) * np.exp(-np.arange(len(thunder(r0, 0, 1.8))) / SR / .7), at * f, g, p)
hum = arc(d, 74); m.a(hum * key((0, 0), (72, 0), (90, .12), (200, .16), (226, .2), (300, .22), (318, .24), (332, .03), (354, .06), (357, .2), (376, .0), (600, 0)), 0, .7, .1); B['lw'] = m.out(-15, .5)
if __name__ == '__main__':
    j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j))
    for k in ('ult_gs', 'ult_gb', 'ult_gm', 'ult_gc', 'ult_gh', 'ult_g1', 'ult_g2', 'ult_g3', 'ult_g4', 'ult_g5'): D.pop(k, None)
    for k, y in B.items():
        p = os.path.join(H, f'ult_{k}0.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '80k' if k in ('l8', 'l0', 'l4') else '56k' if k == 'lw' else '64k', '-map_metadata', '-1', p], input=y.astype(np.float32).tobytes(), check=True); D['ult_' + k] = ['data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()]; print(k, round(len(y) / SR, 2), os.path.getsize(p) // 1024, 'KB')
    json.dump(D, open(j, 'w'))
