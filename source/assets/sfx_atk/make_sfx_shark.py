# 雷鲨的四个声音（只用这个仓库里已有的 CC0 录音 + 现算的波形，不下载任何东西）：
#   ga 按进地里：一掌闷响 + 往下钻的水声 / gf 背鳍劈开地面冲过去：石头裂开的轰隆 + 越来越急的电 / gq 咬住：两排牙“咔”地合上 + 破地的一炸 + 低吼 / gt 甩回来：大口撕扯的风 + 吼 + 雷
# 用法：python3 make_sfx_shark.py → 写 ga0.mp3 … gt1.mp3，并放进 ../sfx_atk.json
import numpy as np, subprocess, os, json, base64
from scipy.signal import butter, sosfilt
SR = 44100; H = os.path.dirname(os.path.abspath(__file__)); R = np.random.default_rng(5)
def rec(p):
    x = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(H, p), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True).stdout; y = np.frombuffer(x, np.float32).astype(float); return y / np.abs(y).max()
T = lambda d: np.arange(int(d * SR)) / SR
def bp(y, lo, hi, o=2): return sosfilt(butter(o, [max(20, lo) / (SR / 2), min(20000, hi) / (SR / 2)], 'band', output='sos'), y)
def nz(d): return R.standard_normal(int(d * SR))
def rate(y, r): i = np.arange(0, len(y) - 1, r); return np.interp(i, np.arange(len(y)), y)
def env(t, a, d, h=0.): return np.where(t < a, t / max(a, 1e-4), np.where(t < a + h, 1, np.exp(-(t - a - h) / d)))
def n1(y): return y / (np.abs(y).max() + 1e-9)
def sweep(t, f0, f1, k): f = f1 + (f0 - f1) * np.exp(-t / k); return np.sin(2 * np.pi * np.cumsum(f) / SR)
def boom(d, f0, f1, dec): t = T(d); return np.tanh(2.2 * sweep(t, f0, f1, .05) * env(t, .002, dec))
def water(d, rise):   # 钻水：滑动的窄带噪声 + 一串气泡
    t = T(d); y = np.zeros_like(t); N = nz(d)
    for i in range(6):
        c = (260 + 900 * i / 6) if rise else (1500 - 1200 * i / 6); y += bp(N, c * .7, c * 1.5) * np.exp(-((t - d * (i + .5) / 6) / (d / 7)) ** 2)
    for _ in range(int(d * 26)):
        a = R.random() * d * .85; k = T(.05); f = 260 + 700 * R.random(); b = np.sin(2 * np.pi * (f * k + f * 4 * k * k)) * np.exp(-k / .014); i = int(a * SR); m = min(len(k), len(t) - i); y[i:i + m] += b[:m] * (.10 + .15 * R.random()) * np.std(N) * .5
    return n1(y)
def growl(d, f0, f1):   # 低吼：锯齿喉音过两个共鸣，抖得很粗
    t = T(d); f = f0 + (f1 - f0) * t / d + 5 * np.sin(2 * np.pi * 9 * t) + 3 * bp(nz(d), 20, 60); ph = np.cumsum(f) / SR; s = 2 * (ph % 1) - 1 + .5 * (2 * ((ph * .5) % 1) - 1); s = s * (.6 + .4 * np.sin(2 * np.pi * (26 + 6 * t) * t)); return n1(np.tanh(1.8 * (.6 * bp(s, 70, 260) + 1.9 * bp(s, 420, 760) + 1.3 * bp(s, 1200, 2400))))
def clack(f): t = T(.12); return n1(sum(np.sin(2 * np.pi * f * q * t) * np.exp(-t / (.012 / q ** .5)) for q in (1, 1.53, 2.4, 3.7)) + .9 * bp(nz(.12), 1800, 7000) * np.exp(-t / .006) + .9 * np.sin(2 * np.pi * 150 * t) * np.exp(-t / .03))
def grind(d):   # 石头被顶开：一粒粒往前滚
    t = T(d); y = bp(nz(d), 60, 260) * .7
    for _ in range(int(d * 60)):
        i = int(R.random() * len(t) * .95); k = T(.04); f = 300 + 1300 * R.random(); b = bp(nz(.04), f * .7, f * 1.5) * np.exp(-k / (.004 + .01 * R.random())); m = min(len(k), len(t) - i); y[i:i + m] += b[:m] * (.8 + 1.6 * R.random())
    return n1(y)
def crackle(d, n, hi=9000):   # 电丝噼啪：一粒粒很短的
    t = T(d); y = np.zeros_like(t)
    for _ in range(n):
        i = int(R.random() * len(t) * .93); k = T(.012); b = bp(nz(.012), 1600 + 2400 * R.random(), hi) * np.exp(-k / (.0008 + .0025 * R.random())); m = min(len(k), len(t) - i); y[i:i + m] += b[:m] * (.3 + R.random() ** 2)
    return n1(y)
def splash(d, r=1.):   # 破地 / 钻回地里：一大片雷浆掀起来再落下
    t = T(d); y = bp(nz(d), 300 * r, 2600) * env(t, .012, .10) + .7 * bp(nz(d), 1800, 8000) * env(t, .03, .15) + .5 * bp(nz(d), 90, 420) * env(t, .004, .09)
    for _ in range(int(d * 46)):
        a = .10 + R.random() * (d - .2); k = T(.04); f = (500 + 1500 * R.random()) * r; b = np.sin(2 * np.pi * (f * k + f * 5 * k * k)) * np.exp(-k / .009); i = int(a * SR); m = min(len(k), len(t) - i); y[i:i + m] += b[:m] * .16 * R.random() * (1 - a / d)
    return n1(y)
def arc(d, f=118, hi=8500):   # 高压电弧：一秒一百多下的“滋——啪”，亮、扎、带一点嗡
    t = T(d); ph = np.cumsum(f * (1 + .10 * bp(nz(d), 20, 40) / .06 * .1 + .25 * np.exp(-t / .05))) / SR; g = np.exp(-(ph % 1) / .13) * (.45 + .55 * np.repeat(R.random(int(ph[-1]) + 2), 1)[ph.astype(int)]); return n1(bp(nz(d), 1500, hi) * g + .55 * bp(np.sign(np.sin(2 * np.pi * ph)) * g, 240, 2600))
class Mix:
    def __init__(s, d): s.b = np.zeros((int(d * SR), 2))
    def add(s, y, at, g, p=0.):
        p = np.broadcast_to(np.asarray(p, float), (len(y),)); a = int(at * SR); m = min(len(y), len(s.b) - a)
        s.b[a:a + m, 0] += y[:m] * g * np.cos((p[:m] + 1) * np.pi / 4) * 1.41; s.b[a:a + m, 1] += y[:m] * g * np.sin((p[:m] + 1) * np.pi / 4) * 1.41; return s
    def out(s, lufs):
        y = s.b; m = int(.06 * SR); y[-m:] *= np.linspace(1, 0, m)[:, None]; y = np.tanh(y * 1.15); k = bp(y.mean(1), 80, 9000); w = int(.05 * SR); e = np.sqrt(np.convolve(k ** 2, np.ones(w) / w, 'same').max()); y = y * 10 ** (lufs / 20) / e; p = np.abs(y).max(); return y if p < .94 else y * .94 / p
def build(k, v):
    r = 1 + .05 * (v - .5)
    if k == 'ga':   # 掌压到地 → 雷钉进去 → 往下钻
        m = Mix(.62); m.add(boom(.4, 170 * r, 46, .11), 0, .55); m.add(clack(420 * r), 0, .25); m.add(crackle(.16, 22), 0, .55, -.1); m.add(arc(.30, 130 * r) * env(T(.30), .002, .08), .01, .50, .15); m.add(splash(.42, .8), .01, .32); m.add(water(.46, False), .05, .5); m.add(rec('gs%d.mp3' % v)[:int(.4 * SR)], 0, .35); return m.out(-9)
    if k == 'gf':   # 鳍劈开地面：石头、两边翻开的浪、电珠落地
        d = .66; t = T(d); m = Mix(d); up = np.linspace(.35, 1, len(t)); pan = np.linspace(-.35, .35, len(t)); m.add(grind(d) * up, 0, .62, pan); m.add(sweep(t, 60, 105 * r, .4) * up * .8, 0, .22); e = rate(rec('gs%d.mp3' % v), 1.18 * r)[:len(t)]; m.add(e * np.linspace(.5, 1, len(e)), 0, .42, pan[:len(e)])
        w = n1(sum(bp(nz(d), c, c * 2.4) * (.55 + .45 * np.sin(2 * np.pi * (7.5 * t + i * .37))) for i, c in enumerate((380, 900, 2100)))); m.add(w * up, 0, .42, pan); m.add(water(d, True) * up, 0, .34, pan); m.add(crackle(d, 60) * up, 0, .42, pan); m.add(arc(d, 104 * r) * up * (.55 + .45 * np.sin(2 * np.pi * 9 * t)), 0, .40, pan); return m.out(-12)
    if k == 'gq':   # 地先炸开、浪掀起来，过四格上下牙才合上，然后低吼、牙缝里滋滋响
        m = Mix(.86); m.add(boom(.5, 190 * r, 36, .13), 0, .5); m.add(splash(.5, 1 * r), 0, .62); m.add(clack(610 * r), .062, 1.15, -.15); m.add(clack(455 * r), .084, 1.4, .15); t = T(.3); m.add(n1(bp(nz(.3), 500, 5200) * env(t, .002, .05)), .064, .6); m.add(growl(.62, 78 * r, 58) * env(T(.62), .03, .22, .12), .11, .8); m.add(crackle(.6, 60) * env(T(.6), .05, .24, .15), .13, .46); m.add(n1(bp(nz(.1), 900, 11000)) * np.exp(-T(.1) / .012), .092, .8); m.add(arc(.52, 122 * r) * env(T(.52), .003, .15, .06), .095, .62, -.1); m.add(rec('gl%d.mp3' % v)[int(.08 * SR):int(.6 * SR)], .0, .30); return m.out(-7.5)
    if k == 'gt':   # 甩头：风从远到近扫过来、吼一声、放电；半秒后一头扎回地里
        m = Mix(1.25); t = T(.5); m.add(n1(sum(bp(nz(.5), c, c * 2.2) * np.exp(-((t - .05 - .05 * i) / .06) ** 2) for i, c in enumerate((240, 420, 760, 1300)))), 0, 1.0, np.linspace(.6, -.6, len(t))); m.add(clack(520 * r), 0, .9); m.add(boom(.6, 150 * r, 34, .19), .01, .5); m.add(growl(.7, 92 * r, 50) * env(T(.7), .02, .22, .16), .0, .95); m.add(crackle(.6, 56) * env(T(.6), .003, .2), 0, .5); m.add(arc(.46, 136 * r) * env(T(.46), .003, .13, .05), .01, .55, np.linspace(.5, -.5, int(.46 * SR))); m.add(arc(.34, 90 * r) * env(T(.34), .02, .10), .80, .22, .45); m.add(crackle(.4, 14), .80, .24, .45); m.add(rec('ult_g40.mp3')[int(.02 * SR):int(.8 * SR)] * env(T(.78), .002, .2, .1)[:int(.78 * SR)], .0, .38); m.add(splash(.6, .75), .50, .42, .45); m.add(boom(.4, 110 * r, 34, .12), .50, .22, .4); return m.out(-7)
j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j))
for k in ('ga', 'gf', 'gq', 'gt'):
    D[k] = []
    for v in (0, 1):
        f = os.path.join(H, f'{k}{v}.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', f], input=build(k, v).astype(np.float32).tobytes(), check=True); b = open(f, 'rb').read(); D[k].append('data:audio/mpeg;base64,' + base64.b64encode(b).decode()); print(k, v, len(b))
json.dump(D, open(j, 'w'))
