# 第三个角色（暗·影刀）的整套音效：python3 make_sfx_dark.py → 同目录 *.mp3（build.py 会一起打包）。要 numpy、scipy、ffmpeg
# 影刀的声音 = 刀破开风的“唰” + 一点薄金属的颤音 + 底下一团闷闷的影子。大部分是合成的；重的几下垫了仓库里已有的 CC0 录音（../sfx_atk、../sfx_ko 的低频部分）。
# d?0/d?1 平A 和技能（每种两份）、dJ 跳 / dA 二段跳 / dL 落地、ult_d? 奥义、ko_dark_* K.O.
import numpy as np, subprocess, os, sys
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; H = os.path.dirname(os.path.abspath(__file__)); OUT = sys.argv[1] if len(sys.argv) > 1 else H
F = lambda x, t, f, o=2: sosfilt(butter(o, f, t, fs=SR, output='sos'), x, axis=0)
nm = lambda x, p=1.: x * (p / (np.abs(x).max() + 1e-9))
Z = lambda d: np.zeros((int(d * SR), 2))
RN = lambda seed: np.random.default_rng(seed)
dec = lambda x, t: x * np.exp(-np.arange(len(x)) / (t * SR))[:, None]
sat = lambda x, g: nm(np.tanh(nm(x) * g))
def rs(x, r): i = np.arange(0, len(x) - 1, r); return np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def pan(m, p): a = (p + 1) * np.pi / 4; return np.stack([m * np.cos(a), m * np.sin(a)], 1)
class M:   # 一条混音：a(声音, 第几秒, 音量, 左右)
    def __init__(s, d): s.b = Z(d)
    def a(s, x, t=0, g=1., p=0):
        i = int(t * SR); n = min(len(x), len(s.b) - i)
        if n > 0: s.b[i:i + n] += x[:n] * g * np.array([min(1, 1 - p), min(1, 1 + p)])
        return s
def smp(f, skip=0, d=1., r=1., hp=0, lp=0, fo=.1):   # 借一段已有的录音
    x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(H, '..', f + '.mp3'), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float)
    x = rs(x[int(skip * SR):], r)[:int(d * SR)].copy()
    if hp: x = F(x, 'highpass', hp)
    if lp: x = F(x, 'lowpass', lp)
    n = min(len(x), int(fo * SR)); x[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5; return nm(x)
def whoosh(d, f0, f1, pk=.5, seed=1, q=1.1, p0=-.5, p1=.5, f2=None):   # 刀破风：带通噪声扫频，从一边划到另一边；f2 = 过了最响处再往下掉到哪
    n = int(d * SR); x = RN(seed).standard_normal((n, 2)); o = np.zeros_like(x); B = 30; w = n // B + 1
    for i in range(B + 1):
        u = min(1, i / B); f = f0 * (f1 / f0) ** min(1, u / pk) if f2 else f0 * (f1 / f0) ** u
        if f2 and u > pk: f = f1 * (f2 / f1) ** ((u - pk) / (1 - pk))
        a = max(0, (i - 1) * w); b = min(n, (i + 1) * w)
        if b - a < 200: continue
        o[a:b] += F(F(x[a:b], 'highpass', f / q / 1.5, 1), 'lowpass', min(18000, f * q * 1.5), 1) * np.hanning(b - a)[:, None]
    t = np.linspace(0, 1, n); e = np.where(t < pk, (t / pk) ** 2.4, ((1 - t) / (1 - pk)) ** 2.); p = (p0 + (p1 - p0) * t)
    return nm(o * e[:, None] * np.stack([np.minimum(1, 1 - p), np.minimum(1, 1 + p)], 1))
def metal(f0, d, seed, br=.9, L=1.):   # 薄刀片的颤音：一堆不成倍数的振动，高的先灭，每个成对略错开 → 有“嗡嗡”的拍
    R = RN(seed); t = np.arange(int(L * SR)) / SR; o = np.zeros((len(t), 2))
    for k, r in enumerate([1, 1.52, 2.13, 2.76, 3.4, 4.17, 5.03, 6.1, 7.4]):
        f = f0 * r * (1 + R.normal(0, .015))
        if f > 17000: continue
        A = br ** k * (.5 + .5 * R.random()) / (1 + k * .1); T = d / (1 + .22 * k); p = R.uniform(-.6, .6)
        for df in (0, f * .0022): o += pan(np.sin(2 * np.pi * (f + df) * t + R.random() * 6.3) * np.exp(-t / T) * A, p) * .5
    return nm(o * np.minimum(1, t / .002)[:, None])
def thud(f0, f1, tau, d, g=2.5): t = np.arange(int(d * SR)) / SR; f = f1 + (f0 - f1) * np.exp(-t / .035); x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tau) * np.minimum(1, t / .0015); return nm(np.tanh(np.stack([x, x], 1) * g))
def slit(d, seed, hp=2600, lp=11000, tau=.02): n = int(d * SR); return nm(dec(F(F(RN(seed).standard_normal((n, 2)), 'highpass', hp), 'lowpass', lp), tau))   # 刀口切进去那一下“嚓”
def murk(d, seed, f=230, wob=7., up=False):   # 影子：闷闷的噪声团，会蠕动；up = 越聚越浓
    n = int(d * SR); t = np.arange(n) / SR; R = RN(seed); x = F(R.standard_normal((n, 2)), 'lowpass', f * 2.4, 2); y = F(F(R.standard_normal((n, 2)), 'highpass', f * 2), 'lowpass', f * 6)
    e = (t / d) ** 1.7 if up else np.exp(-t / (d * .32)) * np.minimum(1, t / .012); a = .62 + .38 * np.sin(2 * np.pi * wob * t * (1 + .6 * t / d) + seed)
    return nm((nm(x) + .4 * nm(y) * a[:, None]) * e[:, None])
def choir(notes, d, seed, up=True):   # 影子的低吟：错开的锯齿过滤成人声似的“呜——”
    n = int(d * SR); t = np.arange(n) / SR; R = RN(seed); o = np.zeros((n, 2))
    for f in notes:
        for _ in range(4): g = f * (1 + R.normal(0, .006)); o += pan(((t * g + R.random()) % 1) * 2 - 1, R.uniform(-.8, .8))
    o = F(F(o, 'lowpass', 900), 'highpass', 90); return nm(o * ((t / d) ** 1.5 if up else np.exp(-t / (d * .4)) * np.minimum(1, t / .03))[:, None])
def ir(sec, lp=4200, seed=3): n = int(sec * SR); t = np.arange(n) / SR; h = F(F(RN(seed).standard_normal((n, 2)) * np.exp(-t * 6.9 / sec)[:, None], 'lowpass', lp), 'highpass', 220); h *= np.minimum(1, t / .006)[:, None]; return h / np.sqrt((h ** 2).sum(0))
ROOM, HALL = ir(.5, 6000), ir(2.2, 3800, 7)
def wet(x, h, g): r = np.stack([fftconvolve(x[:, c], h[:, c])[:len(x)] for c in (0, 1)], 1); return x + r * g * np.sqrt((x ** 2).sum() / ((r ** 2).sum() + 1e-9))
def cut(seed, d=.26, f0=700, f1=5200, f2=1500, ring=3300, rg=.2, low=130, lg=.5, pk=.36, side=1):   # 一刀：风 + 颤音 + 影子
    m = M(d + .12); m.a(whoosh(d, f0, f1, pk, seed, 1.15, -.5 * side, .5 * side, f2), 0, 1.).a(metal(ring, .07, seed + 3, .85, .3), d * pk * .8, rg).a(murk(d, seed + 5, low), d * .08, lg); return m.b

O = {}   # 名字 → (声音, 目标响度：500Hz 以上最响的 50 毫秒，手机喇叭听得到的那部分)
for i in (0, 1):
    s = 20 + i * 40; sd = 1 - 2 * i
    O[f'dj{i}'] = cut(s, .23, 620, 3700 + 400 * i, 1200, 3000 + 260 * i, .22, 170, .7, .34, sd), -17.5
    O[f'dh{i}'] = cut(s + 1, .33, 420, 3000 + 300 * i, 760, 2300 + 180 * i, .26, 120, .85, .4, sd), -17
    m = M(.62); m.a(cut(s + 2, .46, 260, 2900, 520, 1350, .3, 90, .9, .42, sd), 0, 1.).a(thud(120, 42, .12, .4), .17, .6).a(slit(.1, s + 3, 1800, 8000, .03), .18, .3); O[f'db{i}'] = m.b, -16
    m = M(.6); m.a(murk(.52, s + 4, 260, 9, True), 0, .9).a(choir([98, 146.8], .52, s, True), 0, .4).a(whoosh(.52, 300, 2600, .9, s + 6, 1.), 0, .55); O[f'ds{i}'] = m.b, -21   # 影子聚过来
    m = M(.62); m.a(thud(150, 46, .1, .35), 0, .8).a(murk(.55, s + 7, 340, 15), 0, 1.).a(whoosh(.4, 380, 2200, .3, s + 8, 1.2, 0, .3 * sd, 700), 0, .6).a(slit(.12, s + 9, 1500, 7000, .04), .01, .35); O[f'dg{i}'] = m.b, -17.5   # 影子从地上窜出来
    m = M(.85); R = RN(s)
    for k in range(7): m.a(cut(s + 10 + k, .15, 1200, 6800 + 300 * k, 2600, 3000 + 330 * k, .4, 160, .2, .3, 1 - 2 * (k % 2)), .028 * k + R.random() * .008, .55 + .06 * k)
    m.a(thud(170, 44, .14, .5, 3.2), .19, .95).a(smp('sfx_atk/ult_r30', .733, .55, 1.2, 0, 1400, .3), .19, .5).a(slit(.16, s + 19, 2200, 10000, .045), .19, .55); O[f'dv{i}'] = wet(m.b, ROOM, .16), -15.5   # 几道刀光一起爆开
    m = M(.3); m.a(slit(.14, s + 11, 2400, 10500, .02), 0, .9).a(metal(2700 + 320 * i, .05, s + 12, .88, .25), .002, .32).a(thud(210, 62, .06, .22), 0, .75).a(murk(.24, s + 13, 300), .004, .4); O[f'dx{i}'] = m.b, -19.5   # 砍中
for i in (0, 1):   # 拔刀斩：dl 一条细线划过去（很短很薄，几乎只有刀尖的声音）；dp 慢半拍，伤口爆开
    s = 700 + i * 30; sd = 1 - 2 * i
    m = M(.3); m.a(whoosh(.11, 2600, 8200, .55, s, 1.2, -.5 * sd, .5 * sd, 5200), 0, .7).a(slit(.06, s + 1, 4200, 13000, .012), .05, .6).a(metal(4300 + 420 * i, .09, s + 2, .82, .24), .05, .5); O[f'dl{i}'] = m.b, -20
    m = M(.46); R = RN(s + 3); m.a(thud(205, 48, .085, .32, 3.4), 0, 1.).a(slit(.16, s + 4, 1500, 9500, .035), 0, .85).a(cut(s + 5, .16, 1500, 6400, 2200, 2500 + 300 * i, .35, 150, .5, .2, sd), 0, .5).a(murk(.36, s + 6, 330, 12), .005, .5)
    for k in range(6): m.a(metal(2300 * 1.13 ** k, .035, s + 10 + k, .8, .14), .035 + .024 * k + R.random() * .012, .2, R.uniform(-.7, .7))   # 碎片
    O[f'dp{i}'] = m.b, -16
def click(f, tau, seed): t = np.arange(int(.12 * SR)) / SR; n = RN(seed).standard_normal((len(t), 2)); return nm(F(F(n, 'highpass', f * .7), 'lowpass', f * 1.5) * np.exp(-t / tau)[:, None] + .5 * np.stack([np.sin(2 * np.pi * f * t) * np.exp(-t / tau)] * 2, 1))
m = M(.7); m.a(click(1250, .004, 201), 0, .35).a(click(2150, .008, 202), .018, 1.).a(click(980, .012, 203), .018, .5); O['dn0'] = wet(m.b, HALL, .5), -14   # 响指：指头一擦、一声脆响，在空地里弹开
m = M(.55); m.a(whoosh(.13, 1500, 4600, .85, 801, 1.4, -.2, .2), 0, .28).a(metal(3700, .05, 802, .8, .14)[::-1], 0, .12).a(click(1700, .005, 803), .128, .8).a(click(2900, .009, 804), .14, 1.).a(thud(190, 70, .045, .16), .13, .6).a(metal(2050, .16, 805, .84, .4), .134, .3); O['dk0'] = wet(m.b, HALL, .3), -16   # 收刀：推进去，第 0.13 秒「咔」
m = M(.95); m.a(thud(140, 36, .2, .7, 3.6), 0, 1.).a(slit(.24, 811, 1100, 8200, .06), 0, .75).a(cut(812, .3, 700, 5600, 1100, 1700, .5, 100, .7, .16), 0, .7).a(whoosh(.5, 380, 2700, .9, 813, 1.1, .5, -.1), .1, .5).a(murk(.6, 814, 240, 9), .02, .7).a(choir([73.4, 110], .5, 815, True), .06, .3).a(thud(105, 52, .05, .2), .56, .5).a(slit(.07, 816, 2600, 9000, .015), .56, .4); O['dr0'] = wet(m.b, ROOM, .2), -15.5   # 撕开一小道虚空：炸开 → 往回吸 → 合上
m = M(.75); R = RN(211)
for k in range(11): m.a(metal(2500 * 1.07 ** k * (1 + R.normal(0, .02)), .06, 212 + k, .84, .28), .045 * k + R.random() * .012, .5 + .03 * k, R.uniform(-.7, .7)).a(whoosh(.07, 2000, 5200, .7, 230 + k), max(0, .045 * k - .03), .3)
O['dw0'] = wet(m.b, ROOM, .2), -19   # 影刀一把一把定住
m = M(.62); m.a(murk(.5, 301, 300, 6), 0, .9).a(whoosh(.5, 420, 1900, .28, 302, 1.1, -.2, .3, 500), 0, .8).a(thud(110, 50, .06, .2), 0, .5); O['dJ0'] = m.b, -16
m = M(.5); m.a(whoosh(.36, 700, 3100, .3, 303, 1.1, .3, -.3, 900), 0, 1.).a(murk(.34, 304, 380, 10), 0, .5); O['dA0'] = m.b, -16.5
m = M(.45); m.a(thud(120, 44, .08, .3), 0, .9).a(murk(.4, 305, 260, 8), 0, 1.).a(slit(.1, 306, 900, 4200, .03), 0, .3); O['dL0'] = m.b, -18
# ---- 奥义「一刀」：前面越安静越好；撕开三下 → 吸 → 静 → 影刀 → 合上 ----
def ease(x, a=.02, b=.2): n = len(x); e = np.ones(n); i = int(a * SR); k = int(b * SR); e[:i] = np.sin(np.linspace(0, np.pi / 2, i)) ** 2; e[-k:] *= np.cos(np.linspace(0, np.pi / 2, k)) ** 2; return x * e[:, None]   # 头尾圆滑进出
def tear(d, seed, f0=420, f1=5200, n=90, g=1.):   # 撕：一大把细小的断裂挤在一起，越撕越快越尖，底下是布被扯开的沙声
    R = RN(seed); m = M(d + .15); m.a(whoosh(d, f0 * 1.4, f1, .82, seed + 1, 1.5, -.5, .5), 0, .7)
    for k in range(n):
        u = R.random() ** .75; L = .03 + .05 * R.random(); f = f0 * (f1 / f0) ** u * (.6 + .8 * R.random()); x = F(F(RN(seed * 7 + k).standard_normal((int(L * SR), 2)), 'highpass', f * .6), 'lowpass', min(15000, f * 2.2)); m.a(dec(x, .006 + .012 * R.random()), u * d, g * (.12 + .5 * R.random() ** 2), R.uniform(-.6, .6))
    return nm(m.b)
def suck(d, seed, f0=150, f1=900, wob=2.3):   # 吸：风一直往里抽，带一点呼呼的起伏
    n = int(d * SR); t = np.arange(n) / SR; x = RN(seed).standard_normal((n, 2)); o = np.zeros_like(x); B = 24; w = n // B + 1
    for i in range(B + 1):
        f = f0 * (f1 / f0) ** (i / B); a = max(0, (i - 1) * w); b = min(n, (i + 1) * w)
        if b - a > 200: o[a:b] += F(F(x[a:b], 'highpass', f * .7), 'lowpass', f * 2.1) * np.hanning(b - a)[:, None]
    return nm(o * (.7 + .3 * np.sin(2 * np.pi * wob * t * (1 + .25 * t)))[:, None])
m = M(2.1); m.a(whoosh(.62, 5200, 170, .12, 601, 1.2, 0, 0), 0, .7).a(thud(96, 36, .26, 1., 2.2), .02, .75).a(ease(murk(1.5, 602, 190, 3), .02, .7), .02, .45).a(ease(metal(1180, .9, 603, .7, 1.7), .12, .6), .1, .12); O['ult_dg0'] = ease(wet(m.b, HALL, .45), .006, .6), -18   # 时间停住：风声一下被抽走，剩一声闷响和空空的回音
m = M(1.3); m.a(thud(96, 31, .2, .8, 3.2), 0, 1.).a(ease(F(slit(.1, 611, 180, 1300, .022), 'lowpass', 1500), .002, .03), 0, .55).a(ease(F(slit(.16, 612, 1200, 4200, .04), 'lowpass', 4600), .01, .06), .02, .07).a(smp('sfx_ko/red_land', .27, .8, .7, 0, 420, .6), .0, .5).a(ease(murk(1.1, 614, 70, 2.2), .02, .6), .03, .22); O['ult_de0'] = ease(wet(m.b, HALL, .6), .002, .6), -20   # 时间停住以后，他一步一步走过来：每一步都很沉，在空空的地方回响
m = M(1.1)   # 心跳：咚、咚，很低，别的什么都没有
for t, g in ((0, 1.), (.217, .62)): m.a(thud(78, 38, .11, .5, 2.6), t, g).a(ease(F(slit(.07, 615 + int(t * 10), 120, 420, .02), 'lowpass', 500), .003, .02), t, .4 * g)
O['ult_dh0'] = ease(wet(m.b, HALL, .18), .004, .4), -25
# 奥义的响指：比千刃那声厚得多。先是指头擦过去，一声又脆又实的响，底下带一记闷鼓，然后在空地里来回弹三次、越来越远
m = M(2.4); m.a(ease(whoosh(.05, 2600, 5200, .8, 241, 1.3, 0, 0), .01, .01), 0, .22); t0 = .045
m.a(click(2050, .007, 242), t0, .9).a(click(1080, .02, 243), t0, .95).a(click(560, .034, 244), t0 + .001, .8).a(thud(230, 58, .11, .5, 3.), t0, .95).a(smp('sfx_atk/ult_r30', .733, .4, 1.5, 0, 900, .25), t0, .35)
for k, (dt, g) in enumerate(((.17, .42), (.36, .26), (.62, .15))): m.a(F(click(1500 - 300 * k, .02 + .008 * k, 245 + k) + .6 * click(620, .03, 248 + k), 'lowpass', 3400 - 800 * k), t0 + dt, g, (-.6, .6, -.3)[k])
O['ult_dn0'] = ease(wet(m.b, HALL, .55), .001, .7), -13.5
t9 = np.arange(int(1.5 * SR)) / SR; bell = np.stack([sum(a * np.sin(2 * np.pi * f * (1 + c * .0007) * t9) * np.exp(-t9 / T) for f, a, T in ((3136, 1., .62), (6290, .42, .3), (8790, .2, .16), (4704, .16, .4))) for c in (-1, 1)], 1) * np.minimum(1, t9 / .0015)[:, None]
sw = whoosh(.5, 420, 3800, .94, 623, 1.0, -.4, .4); m = M(1.6); m.a(ease(slit(.05, 621, 3500, 12000, .012), .002, .02), 0, .35).a(nm(bell), .012, .8).a(ease(sw, .2, .03), .235, .16); O['ult_dq0'] = ease(wet(m.b, HALL, .4), .002, .4), -21   # 收刀：叮。0.73 秒后切开，前面有一口气吸进去
for k in (0, 1):   # 收刀后在他身上爆开的几刀：刀口“嚓”、肉里“咚”、一点薄铁颤音，短而实
    m = M(.62); m.a(cut(701 + k, .2, 1500, 9000, 2100, 3100 + 500 * k, .5, 150, .3, .07, 1 - 2 * k), 0, .75).a(slit(.13, 703 + k, 1500, 9000, .028), .006, .95).a(thud(210 - 20 * k, 52, .085, .32, 3.6), .004, .72).a(smp('sfx_atk/ult_rp0', .0, .4, .92 + .1 * k, 0, 2600, .15), .0, .6).a(ease(tear(.3, 721 + k, 420, 4400 + 500 * k, 90), .02, .14), .035, .4); O['ult_dx' + str(k)] = ease(wet(m.b, ROOM, .16), .001, .22), -10.5
for k in (0, 1):   # 虚空里飞来的影刀：先有一小口风，扎进去更闷更沉
    m = M(.75); m.a(cut(711 + k, .26, 700, 6200, 1100, 1900 + 300 * k, .5, 110, .55, .09, 2 * k - 1), 0, .75).a(slit(.16, 713 + k, 900, 7000, .04), .006, .8).a(thud(170 - 16 * k, 42, .13, .45, 3.8), .004, .72).a(murk(.6, 715 + k, 150, 9), .01, .4).a(smp('sfx_atk/ult_rp0', .0, .42, .78 + .08 * k, 0, 1800, .15), 0, .55).a(ease(tear(.36, 731 + k, 260, 3000 + 400 * k, 100), .02, .16), .035, .44); O['ult_dv' + str(k)] = ease(wet(m.b, ROOM, .2)[:int(.5 * SR)], .001, .3), -11
m = M(2.8); B = 10 / 60   # 撕开：先是一条细缝“嘶”地划过整个天空，憋住，第 10 帧才整片崩开：很低很沉的一声，厚的东西被扯裂；然后一直往里吸，影刀出来前收干净
m.a(ease(slit(.16, 637, 2400, 10000, .05), .002, .04), 0, .42).a(tear(.13, 631, 700, 4200, 60), 0, .3)
for t, d, f0, f1, g in ((B, .5, 120, 2600, 1.), (B + .05, .62, 300, 5200, .62), (B + .34, .5, 160, 1900, .5)): m.a(tear(d, 632 + int(t * 100), f0, f1, int(240 * d) + 40), t, g)
m.a(thud(150, 27, .3, 1.2, 4.6), B, 1.35).a(thud(96, 34, .3, 1., 3.4), B + .3, .55).a(smp('sfx_atk/ult_r30', .733, 1.0, .6, 0, 1300, .8), B, .8).a(smp('sfx_ko/red_land', .27, .9, .62, 0, 1000, .7), B + .02, .7).a(slit(.3, 639, 500, 6500, .08), B, .7)
m.a(ease(suck(2.0, 634, 110, 800), .3, .5), .45, .3).a(ease(murk(1.9, 635, 95, 2.4, True), .3, .5), .45, .24).a(ease(choir([34.6, 51.9, 82.4], 1.9, 636), .3, .5), .45, .17); O['ult_dc0'] = ease(wet(m.b, HALL, .28)[:int(2.5 * SR)], .001, .6), -10.5
T = 14 / 60; m = M(2.6)   # 影刀砍穿：前面是真的没声音，这一下从零直接到顶；先是刀，后面才是很空的回响
m.a(slit(.5, 663, 900, 11000, .13), 0, 1.).a(cut(662, .34, 1800, 11000, 1600, 3400, .6, 110, .3, .06), 0, .8).a(metal(1240, 1.2, 664, .86, 1.9), .004, .5).a(thud(190, 30, .5, 1.7, 4.4), 0, 1.15).a(smp('sfx_atk/ult_r30', .733, 1.9, .72, 0, 3000, 1.2), 0, .9).a(smp('sfx_ko/red_land', .27, 1.6, .74, 0, 900, 1.), .01, .6).a(ease(choir([41.2, 61.7, 92.5], 2.1, 665, False), .12, 1.), .14, .26).a(ease(suck(1.6, 666, 220, 140, 1.3), .5, .8), .45, .14); O['ult_dk0'] = ease(wet(m.b, HALL, .3), .001, .9), -9.5
m = M(3.4)   # 砸到地上：被扯下来的一阵风，第 0.233 秒整个人砸进地里，碎石弹起来再落下
m.a(ease(whoosh(.26, 420, 4200, .95, 671, 1.3, 0, 0), .05, .01), 0, .6).a(thud(210, 32, .42, 1.6, 4.4), T, 1.15).a(slit(.34, 672, 420, 5200, .09), T, 1.).a(smp('sfx_ko/red_land', .27, 1.8, .88, 0, 2200, 1.), T, .9).a(smp('sfx_atk/ult_r30', .733, 2.2, .82, 0, 2600, 1.2), T, .8).a(ease(murk(1.6, 674, 170, 3), .02, .9), T + .05, .35)
R9 = RN(675)
for k in range(44): u = R9.random() ** 1.5; f = 220 + 1100 * R9.random(); m.a(dec(F(F(RN(676 + k).standard_normal((int(.12 * SR), 2)), 'highpass', f), 'lowpass', f * 3), .012 + .024 * R9.random()), T + .3 + 1.7 * u, (.14 + .42 * R9.random() ** 2) * (1 - .6 * u), R9.uniform(-.7, .7))
O['ult_d10'] = ease(wet(m.b, HALL, .26), .02, 1.), -9.8
# ---- K.O.：连环三刀，最后一声沉钟 ----
m = M(.34); m.a(slit(.14, 501, 1800, 9500, .035), 0, 1.).a(thud(230, 52, .1, .3, 3.4), 0, .8).a(metal(2100, .12, 502, .86, .3), .002, .5); x = m.b; w = whoosh(.24, 500, 4200, .94, 503, 1., 0, 0); m.a(w, .1, .5); O['ko_dark_hit'] = m.b, -12
m = M(1.3)
for k, (t, g) in enumerate([(0, 1.), (.15, .65), (.31, .85)]): m.a(cut(511 + k, .28, 900, 6200, 1500, 2300 + 380 * k, .5, 120, .4, .18, 1 - 2 * (k % 2)), t, g).a(slit(.14, 521 + k, 1800, 9000, .04), t + .04, .6 * g).a(thud(180, 44, .1, .4, 3.), t + .04, .7 * g)
O['ko_dark_go'] = wet(m.b, HALL, .22), -16.3
m = M(2.8); m.a(smp('sfx_ko/red_land', 0, .5, .92, 0, 1500, .2), 0, .9).a(thud(150, 36, .4, 1.4, 3.8), .27, 1.).a(metal(196, 1.5, 531, .8, 2.5), .27, .75).a(metal(294, 1.0, 532, .8, 2.3), .275, .35).a(slit(.3, 533, 1000, 6500, .08), .27, .5).a(murk(2.2, 534, 200, 3.5), .28, .5).a(choir([49, 73.4], 2.3, 535, False), .3, .35); O['ko_dark_land'] = wet(m.b, HALL, .24), -12.3

def band(x): y = F(x, 'highpass', 500); w = int(.05 * SR); return 20 * np.log10(max(np.sqrt((y[i:i + w] ** 2).mean()) for i in range(0, max(1, len(y) - w), w // 2)) + 1e-9)
def out(k, x, tg):
    a = F(x, 'lowpass', 240); x = F(a, 'highpass', 40) * .75 + (x - a)   # 最低的那段手机放不出来，削一点，省得顶住音量
    for _ in range(4):
        x = x * 10 ** ((tg - band(x)) / 20)
        if np.abs(x).max() > .93: x = np.where(np.abs(x) > .6, np.sign(x) * (.6 + .33 * np.tanh((np.abs(x) - .6) / .33)), x)
    n = int(.03 * SR); x[-n:] *= np.linspace(1, 0, n)[:, None]; big = k.startswith(('ult', 'ko'))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '44100' if big else '32000', '-b:a', '64k' if big else '48k', '-map_metadata', '-1', '-id3v2_version', '0', '-write_xing', '0', os.path.join(OUT, k + '.mp3')], input=x.astype('<f4').tobytes(), check=True)
    fr = np.fft.rfftfreq(len(x), 1 / SR); q = abs(np.fft.rfft(x.mean(1))) ** 2; print(k.ljust(13), '手机响度', round(band(x), 1), '峰', round(np.abs(x).max(), 2), '重心', int((q * fr).sum() / q.sum()), 'Hz', round(len(x) / SR, 2), '秒')
ONLY = sys.argv[2].split(',') if len(sys.argv) > 2 else None   # 只重做其中几个：第二个参数写名字，逗号隔开
for k, (x, tg) in O.items():
    if not ONLY or k in ONLY: out(k, x, tg)
