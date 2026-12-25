# 惊雷安其他招式的细节声音（只用这个仓库里已有的 CC0 录音 + 现算的波形，不下载任何东西）。每招一种材质，听声音就分得出是哪招：
#   wd 皮带龙：鳞片一节节刮过 + 龙吟 / wq 蝎尾竖起来：甲壳一节节咔咔扣上 / ws 毒针扎进去：甲壳一响 + 滋滋冒毒 / wu 看破：八面小鼓从左滚到右 / wo 大鼓一下（看破成功、变身蓄力）
#   wt 飞膝：虎吼 / wl 雷霆落：天雷劈到地 + 雷浆溅开 / wb 蛮牛：喷鼻 + 四蹄 / wr 熊抱：熊吼 / wk 震地踏：石棱顶出来 / wf 擎天：石拳破地 / wc 金钟落下 / wn 金钟被打响 / wm 泰山拔起来 / wy 泰山砸地崩开
# 用法：python3 make_sfx_beast.py → 写 wd0.mp3 …，并放进 ../sfx_atk.json
import os, sys, json, base64, subprocess
H = os.path.dirname(os.path.abspath(__file__)); src = open(os.path.join(H, 'make_sfx_shark.py'), encoding='utf-8').read().split("def build(k, v):")[0]; exec(src)
def roar(d, f0, f1, F, rasp=30, wet=.5):   # 兽吼：锯齿喉音过几个共鸣 + 喉咙里的气流，抖得粗；F=[(中心, 宽, 大小)…]
    t = T(d); u = t / d; f = f0 + (f1 - f0) * u ** 1.4 + f0 * .22 * np.sin(np.pi * np.minimum(1, u * 2.2)) + 4 * bp(nz(d), 20, 50); ph = np.cumsum(f) / SR; s = (2 * (ph % 1) - 1) + .7 * (2 * ((ph * .5 + .2) % 1) - 1) + .35 * (2 * ((ph * 1.503) % 1) - 1)
    am = .55 + .45 * np.sign(np.sin(2 * np.pi * np.cumsum(rasp + 9 * bp(nz(d), 20, 40)) / SR)) * (.6 + .4 * R.random()); am = bp(am, 20, 400) + .6; s = s * am + wet * nz(d) * am * .8
    y = sum(g * bp(s, c - w, c + w) for c, w, g in F); return n1(np.tanh(2.0 * n1(y)))
def shell(f): t = T(.07); return n1(sum(a * np.sin(2 * np.pi * f * q * t) * np.exp(-t / (.007 / q ** .4)) for q, a in ((1, 1), (1.71, .7), (2.9, .5), (4.6, .3))) + .7 * bp(nz(.07), 2200, 9000) * np.exp(-t / .003))
def scrape(d, n, f0, f1):   # 一节节刮过去：鳞片
    t = T(d); y = np.zeros_like(t)
    for i in range(n):
        u = i / n; a = int((.02 + .9 * u) * d * SR); k = T(.03); c = f0 + (f1 - f0) * u; b = bp(nz(.03), c * .7, c * 1.6) * env(k, .003, .007) + .3 * np.sin(2 * np.pi * c * .8 * k) * np.exp(-k / .006); m = min(len(k), len(t) - a); y[a:a + m] += b[:m] * (.6 + .4 * R.random())
    return n1(y)
def drum(f, dec, slap=.5, d=None):   # 太鼓：皮先绷高再落下来 + 鼓槌的木头声
    d = d or dec * 5; t = T(d); y = sweep(t, f * 1.55, f, .028) * np.exp(-t / dec) + .42 * np.sin(2 * np.pi * f * 1.59 * t) * np.exp(-t / (dec * .45)) + .22 * np.sin(2 * np.pi * f * 2.3 * t) * np.exp(-t / (dec * .3)); y = np.tanh(1.7 * y); y += slap * n1(bp(nz(d), 260, 1900)) * np.exp(-t / .012) + slap * .6 * n1(bp(nz(d), 2000, 6500)) * np.exp(-t / .004); return n1(y * np.minimum(1, t / .0012))
def bell(f, d, dec, bright=1.):   # 钟：不成整数的泛音，每个都配一个差一点点的，听起来会慢慢地颤
    t = T(d); y = np.zeros_like(t)
    for q, a, k in ((.5, .55, 1.5), (1, 1, 1.), (1.19, .62, .8), (1.51, .35, .6), (2.0, .72, .55), (2.62, .38 * bright, .36), (3.02, .32 * bright, .3), (4.12, .30 * bright, .2), (5.43, .22 * bright, .13), (6.8, .16 * bright, .09)): y += a * (np.sin(2 * np.pi * f * q * t) + .7 * np.sin(2 * np.pi * (f * q + 1.1 + q * .5) * t + q)) * np.exp(-t / (dec * k))
    y = n1(y); y += .35 * bright * n1(bp(nz(d), 900, 6500)) * np.exp(-t / .006); return n1(y * np.minimum(1, t / .0015))
def rubble(d, n, lo, hi, late=.0):   # 石块：大小不一地滚落
    t = T(d); y = .55 * bp(nz(d), 45, 220) * env(t, .01, d * .35)
    for _ in range(n):
        u = R.random() ** 1.5; a = int((late + u * (d - late - .08)) * SR); k = T(.075); f = lo * (hi / lo) ** R.random(); b = (bp(nz(.075), f * .6, f * 1.7) + .5 * np.std(k) * np.sin(2 * np.pi * f * k)) * np.exp(-k / (.004 + .016 * R.random())); m = min(len(k), len(t) - a); y[a:a + m] += b[:m] * (1.4 + 2.2 * R.random()) * (1 - .6 * u)
    return n1(y)
def whoosh(d, c0, c1): t = T(d); return n1(sum(bp(nz(d), c0 * (c1 / c0) ** (i / 5) * .75, c0 * (c1 / c0) ** (i / 5) * 1.5) * np.exp(-((t - d * (i + .7) / 6.5) / (d / 6)) ** 2) for i in range(6)))
def build(k):
    if k == 'wd':
        m = Mix(.78); m.add(scrape(.26, 15, 1500, 3400), 0, .55, np.linspace(-.5, .5, int(.26 * SR))); m.add(whoosh(.3, 300, 1500), 0, .45); d = .62; t = T(d); m.add(roar(d, 205, 118, ((380, 130, 1.), (900, 240, .9), (2100, 420, .55)), 38, .35) * env(t, .05, .17, .16), .06, .78); m.add(crackle(.4, 26) * env(T(.4), .01, .16), .08, .35); return m.out(-10.5)
    if k == 'wq':
        m = Mix(.40)
        for i in range(8): m.add(shell(880 + 95 * i), .012 + .028 * i, .55 + .05 * i, -.5 + .09 * i)
        m.add(grind(.24) * np.linspace(.4, 1, int(.24 * SR)), 0, .32, -.4); m.add(crackle(.3, 16), .04, .25, -.2); return m.out(-14)
    if k == 'ws':
        m = Mix(.74); m.add(shell(1250), 0, .9); m.add(shell(640), .012, .9); m.add(boom(.3, 210, 58, .07), 0, .5); t = T(.62); hiss = n1(bp(nz(.62), 3200, 9500) * (.5 + .5 * np.abs(bp(nz(.62), 20, 90)) / .08).clip(0, 2.2)) * env(t, .015, .17, .05); m.add(hiss, .03, .85); m.add(water(.5, False) * env(T(.5), .02, .16), .05, .34); m.add(rec('gs1.mp3')[:int(.36 * SR)], 0, .4); return m.out(-10)
    if k == 'wu':
        m = Mix(.62)
        for i in range(8): m.add(drum(150 + 13 * i, .045, .55, .2), .02 + .0333 * i * 1.6, .42 + .055 * i, -.75 + 1.5 * i / 7)
        return m.out(-12.5)
    if k == 'wo': m = Mix(1.0); m.add(drum(78, .22, .8, .98), 0, .8); m.add(drum(196, .11, .7, .5), .003, .6); m.add(drum(330, .05, .5, .25), .003, .35); t = T(.8); m.add(n1(bp(nz(.8), 60, 300)) * env(t, .02, .16), .01, .18); return m.out(-9)
    if k == 'wt':
        m = Mix(.88); d = .80; t = T(d); m.add(roar(d, 128, 74, ((330, 120, 1.), (720, 200, 1.05), (1500, 380, .6), (3000, 700, .25)), 29, .6) * env(t, .035, .20, .26), 0, .95, np.linspace(-.3, .3, len(t))); m.add(whoosh(.34, 220, 1300), 0, .42); return m.out(-9.5)
    if k == 'wl':
        m = Mix(1.05); m.add(n1(bp(nz(.14), 700, 11000)) * np.exp(-T(.14) / .018), 0, .9); m.add(boom(.7, 150, 34, .22), .004, .75); m.add(rec('gl0.mp3'), 0, .6); m.add(rec('ult_g40.mp3')[int(.02 * SR):int(.9 * SR)] * env(T(.88), .002, .26, .1)[:int(.88 * SR)], 0, .42); m.add(splash(.62, .85), .04, .5); m.add(crackle(.8, 52) * env(T(.8), .01, .3), .08, .32); return m.out(-8)
    if k == 'wb':
        m = Mix(.72); t = T(.26); m.add(n1(bp(nz(.26), 260, 2400) * (.6 + .4 * np.sin(2 * np.pi * 34 * t))) * env(t, .02, .06, .05), 0, .55)
        for i, a in enumerate((.03, .085, .20, .255, .37, .425, .54)): m.add(drum(74 + 9 * (i % 2), .035, .9, .16), a, .62 + .05 * i, (-1) ** i * .3); m.add(clack(300 + 40 * (i % 3)), a, .22)
        d = .5; m.add(roar(d, 92, 70, ((240, 90, 1.), (560, 150, .8), (1100, 260, .35)), 22, .35) * env(T(d), .05, .13, .14), .10, .5); return m.out(-10)
    if k == 'wr':
        m = Mix(.92); d = .86; m.add(roar(d, 88, 52, ((230, 90, 1.1), (520, 170, 1.1), (1150, 320, .6), (2400, 500, .2)), 24, .7) * env(T(d), .05, .22, .28), 0, 1.); m.add(sweep(T(.7), 70, 42, .3) * env(T(.7), .04, .2, .2), 0, .28); return m.out(-9.5)
    if k == 'wk':
        m = Mix(1.0); m.add(boom(.6, 120, 32, .18), 0, .62); m.add(rubble(.92, 60, 260, 2200), 0, .85, 0)
        for i in range(5): m.add(clack(250 + 46 * i), .02 + .065 * i, .62 - .05 * i, -.2 + .2 * i)
        return m.out(-9)
    if k == 'wf':
        m = Mix(.9); m.add(boom(.55, 140, 38, .16), 0, .6); m.add(rubble(.8, 44, 200, 1500), .0, .8); m.add(sweep(T(.42), 44, 130, .22) * env(T(.42), .05, .09, .14), .02, .42); m.add(whoosh(.36, 180, 900), .01, .4); m.add(clack(210), .0, .7); m.add(clack(330), .05, .5); return m.out(-9)
    if k == 'wc': m = Mix(1.1); m.add(bell(233, 1.08, .32, .9), .06, .8); m.add(boom(.3, 120, 48, .07), .06, .5); m.add(whoosh(.12, 400, 1600), 0, .2); return m.out(-13)
    if k == 'wn': m = Mix(1.75); m.add(bell(174, 1.72, .60, 1.5), 0, .9); m.add(bell(349, 1.0, .26, 1.6), 0, .42); m.add(boom(.5, 170, 50, .12), 0, .5); m.add(clack(520), 0, .5); return m.out(-9)
    if k == 'wm': m = Mix(.56); m.add(bp(rubble(.54, 40, 300, 2200), 160, 5000) * 1.6, 0, .9); m.add(sweep(T(.5), 38, 62, .2) * env(T(.5), .08, .1, .22), 0, .28); return m.out(-13)
    if k == 'wy': m = Mix(1.35); m.add(boom(.9, 110, 27, .30), 0, .85); m.add(clack(180), 0, .8); m.add(bp(rubble(1.3, 110, 240, 2600, .03), 140, 6000) * 1.5, 0, 1.); m.add(n1(bp(nz(1.1), 120, 900)) * env(T(1.1), .06, .30), .05, .22); return m.out(-8)
if __name__ == '__main__':
    j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j)); tot = 0
    for k in 'wd wq ws wu wo wt wl wb wr wk wf wc wn wm wy'.split():
        R = np.random.default_rng(sum(map(ord, k)) * 7); f = os.path.join(H, k + '0.mp3'); y = build(k); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '48k', '-map_metadata', '-1', f], input=y.astype(np.float32).tobytes(), check=True); b = open(f, 'rb').read(); tot += len(b); D[k] = ['data:audio/mpeg;base64,' + base64.b64encode(b).decode()]
        g = y.mean(1); S = np.abs(np.fft.rfft(g)) ** 2; q = np.fft.rfftfreq(len(g), 1 / SR); print(k, '手机听得到的占 %d%%' % (100 * S[q > 250].sum() / S.sum()), '%.2fs' % (len(g) / SR), 'peak %.2f' % np.abs(y).max(), 'rms %.3f' % g.std(), 'centroid %d' % ((S * q).sum() / S.sum()), len(b))
    json.dump(D, open(j, 'w')); print('total', tot)
