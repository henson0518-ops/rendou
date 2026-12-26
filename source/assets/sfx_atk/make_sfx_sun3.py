# 焚天隆奥义「拽下夕阳」第七版：爆炸和几下重击整个重做（用户 12-26：「打击和最重要的爆炸声音不够震撼」）
# 量出来的毛病：第六版的爆炸几乎全在 150Hz 以下，手机喇叭放不出来，比前面的连打还小声，一秒就没了；连打反而是全招最响
# 改法：不是调大声，是给它换身子——放在手机放得出的 150～4000Hz：炸裂一声 → 撕开的轰鸣 → 半拍后火球第二次炸 → 一层层滚远的隆隆 + 碎块；低音照留给耳机
#   fx 最后一拳 + 爆炸 / fs 砸地（土和石头，不是火）/ fu 双拳 / s1 上勾 / so 压到头顶 / f1～f3 头三拳 / f8 连打里踩重音的那几下
# 用法：先跑 make_sfx_sun.py、make_sfx_sun2.py，再 python3 make_sfx_sun3.py
import os, sys
_h3 = os.path.dirname(os.path.abspath(__file__)); _s3 = open(os.path.join(_h3, 'make_sfx_sun2.py')).read(); __file__ = os.path.join(_h3, 'make_sfx_sun2.py'); exec(compile(_s3[:_s3.index('# ---------- 压迫感 ----------')], 'sun2', 'exec')); R = np.random.default_rng(707); B = {}
R1, G5, G4 = rec('ult_r10.mp3', 0, 2.5), rec('ult_g50.mp3', 0, 5.), rec('ult_g40.mp3', 0, 2.1)
def fit(y, n): return y[:n] if len(y) >= n else np.pad(y, (0, n - len(y)))
def cut(y, a, b): return bp(y, a, b, 3)
def turb(d, lo, hi, amt): e = bp(nz(d), lo, hi); return np.clip(1 + amt * e / (e.std() + 1e-9), .15, 2.6)   # 火焰翻滚：忽大忽小
def roll(d, hits, lo, hi, dec):   # 一阵阵滚过来的隆隆：每一阵都是一小团噪声，越远越闷
    y = np.zeros(int(d * SR))
    for a, g, k in hits: n = int(min(d - a, dec * k * 7) * SR); q = np.arange(n) / SR; x = bp(R.standard_normal(n), lo, hi * (1 - .55 * a / d)); y[int(a * SR):int(a * SR) + n] += g * x / (np.abs(x).max() + 1e-9) * np.minimum(1, q / (.006 + .05 * a)) * np.exp(-q / (dec * k))
    return n1(y)
def smack(f0=300, dec=.045, d=.22): q = T(d); return n1(np.tanh(4 * (n1(bp(nz(d), 190, 950)) * np.exp(-q / dec) * np.minimum(1, q / .0006) + .8 * sweep(q, f0 * 1.7, f0 * .55, .02) * np.exp(-q / dec))) + .55 * bone(d))   # 重拳：中频厚厚一下
def master(m, lo, mid, hi, drive=1.6, fo=.2):   # 三段各自收齐再叠：低音压不住中频，手机里也站得住
    o = np.zeros_like(m.b)
    for c in (0, 1):
        for a, b, g, k in ((24, 150, lo, 1.2), (150, 1400, mid, 2.2), (1400, 13000, hi, 1.8)): y = bp(m.b[:, c], a, b, 3); s = np.abs(m.b).max() * 0 + max(np.abs(bp(m.b[:, 0], a, b, 3)).max(), 1e-9); o[:, c] += g * np.tanh(k * y / s) / np.tanh(k)
    n = int(fo * SR); o[-n:] *= np.linspace(1, 0, n)[:, None] ** 1.5; o /= np.abs(o).max(); return np.tanh(drive * o) / np.tanh(drive) * .93
def shape(y, *K): t = np.arange(len(y)) / SR; return y * np.interp(t, [k[0] for k in K], [k[1] for k in K])[:, None]
def wide(m, mk, at, g):   # 左右各来一份不同的，声音就撑得很开
    for p in (-.75, .75): m.a(mk(), at, g, p)
# ---------- 爆炸 ----------
D = 3.5; m = Mix(D); q = T(D)
for a, g in ((0, 1.5), (.009, 1.), (.021, 1.3)): m.a(n1(bp(nz(.09), 700, 11000) * np.exp(-T(.09) / .011)), a, g)   # 炸裂：三声挤在一起
m.a(smack(260, .09, .5), 0, 2.4); m.a(HX, 0, 1.2)
wide(m, lambda: n1(move(nz(D), lambda v: 150, lambda v: 700 + 3600 * np.exp(-v * 6))) * turb(D, 7, 26, .38) * np.minimum(1, q / .004) * (np.exp(-q / .34) + .30 * np.exp(-q / 1.15)), 0, 2.2)   # 撕开的轰鸣
wide(m, lambda: n1(np.tanh(3 * fit(rate(cut(R1, 140, 6000), R.uniform(.78, .9)), int(D * SR)))), 0, 1.3); m.a(n1(np.tanh(3 * fit(cut(G3, 130, 5000), int(D * SR)))), .012, 1.2)   # 真爆炸录音，掏掉低音、压厚
m.a(crush(1.4, 170, 260, 2300, .34), .015, 1.5, -.1)   # 太阳整颗裂开
b2 = .30; wide(m, lambda: n1(move(nz(2.6), lambda v: 130, lambda v: 480 + 2100 * np.exp(-v * 4))) * turb(2.6, 5, 18, .42) * np.minimum(1, T(2.6) / .07) * np.exp(-T(2.6) / .5), b2, 1.9); m.a(n1(np.tanh(3 * fit(rate(cut(G5, 130, 3800), .85), int(2.8 * SR)))), b2, 1.4); m.a(smack(190, .16, .8), b2, 1.3)   # 半拍后火球第二次炸开
wide(m, lambda: roll(D, [(.62, .9, 1.), (.88, .75, 1.2), (1.2, .7, 1.1), (1.46, .55, 1.4), (1.85, .5, 1.3), (2.3, .36, 1.5), (2.7, .25, 1.4)], 140, 1500, .15), 0, 1.5)   # 一阵一阵滚远
m.a(roar(2.2, 74, lambda v: 130, lambda v: 2200 * np.exp(-2. * v) + 300, 5.) * np.minimum(1, T(2.2) / .1) * np.exp(-T(2.2) / .6), .05, 1.1)
x = crush(2.6, 90, 380, 2600, 1.0)[:int(2.6 * SR)]; m.a(x, .55, .55, .6 * np.sin(5 * T(2.6)[:len(x)])); x = grains(2.7, 260, 500, 4200, .02, 1.4) * np.minimum(1, T(2.7) / .3) * np.exp(-T(2.7) / 1.1); m.a(x, .4, .5, np.linspace(-.7, .7, len(x)))   # 碎块、瓦片落满城
for a, g in ((62, .8), (81, .7), (93, .6), (112, .5)): m.a(stone(R.uniform(260, 420), .06, .35), a * f, g, R.uniform(-.6, .6)); m.a(smack(170, .05), a * f, .55 * g, R.uniform(-.5, .5))   # 大块的壳一块块掉回地上（和 RD_FALL 同一格）
m.a(boom(3.4, 140, 25, 1., .09, 3.6), 0, 2.6); m.a(n1(sum(g * np.sin(2 * np.pi * h * q + h) for h, g in ((37, 1.), (55, .7), (74, .45)))) * np.minimum(1, q / .05) * np.exp(-q / 1.), .03, 1.1)
blast = shape(master(m, .62, 1., .62, 2.4, .8), (0, 1), (.2, .92), (.285, .5), (.31, .94), (.5, .84), (.75, .62), (1.1, .5), (1.6, .36), (2.2, .26), (2.8, .18), (3.5, .1))   # 先炸、收一口、再炸，然后一路滚远；不是一堵平的墙
# 最后一拳碰到：重、短、马上收干净；两次往里压，石壳越裂越密，最后两格抽空
d = 24 * f; m = Mix(d); m.a(bone(.12, 8000), 0, 1.7); m.a(smack(330, .07, .3), 0, 2.6); m.a(knock(460, 85, .08, .25, .03), 0, 1.8); m.a(HX[:int(.16 * SR)] * np.exp(-T(.16) / .05), 0, 1.4); m.a(JB[:int(.2 * SR)], 0, .9); m.a(boom(.2, 200, 46, .06), 0, 1.6)
for a, g in ((6, .5), (14, .75)): m.a(boom(.3, 140, 34, .09, .05, 3.2), a * f, g); m.a(smack(230, .05), a * f, 1. * g); m.a(crush(.12, 10, 300, 1500, .05), a * f, .7 * g); z = 7 * f; m.a(groan(z, 18, 40) * np.sin(np.pi * T(z) / z), a * f, .5 * g)
x = crush(14 * f, 46, 400, 2400, .07, 1)[:int(14 * f * SR)]; m.a(x, 7 * f, .6); m.b *= (1 - np.clip((np.arange(len(m.b)) / SR / f - 21.) / 1., 0, 1))[:, None]; hit = master(m, .6, 1., .55, 2.2, .002)
B['fx'] = np.concatenate([hit, blast])
# ---------- 砸地：土和石头。先「哐」地一下实的，再整片地塌下去，一层一层 ----------
D = 1.75; m = Mix(D); q = T(D); m.a(smack(240, .1, .5), 0, 2.6); m.a(HX, 0, 1.4); m.a(knock(300, 75, .12, .45, .035), 0, 1.6); m.a(n1(bp(nz(.08), 500, 6000) * np.exp(-T(.08) / .014)), 0, 1.)
wide(m, lambda: n1(move(nz(D), lambda v: 140, lambda v: 420 + 1900 * np.exp(-v * 7))) * turb(D, 9, 30, .4) * np.minimum(1, q / .004) * (np.exp(-q / .2) + .22 * np.exp(-q / .7)), 0, 1.9); m.a(n1(np.tanh(3 * fit(cut(RL, 130, 4000), int(D * SR)))), .002, 1.3)
m.a(crush(1.1, 120, 180, 1300, .26), .012, 1.9, -.1)
for a, g in ((9, .8), (16, 1.), (27, .55)): m.a(smack(190, .09, .4), a * f, g, .3); m.a(boom(.6, 90, 26, .17), a * f, .9 * g, .3); m.a(crush(.4, 22, 200, 1000, .1), a * f, .9 * g, .2)
x = grains(1.2, 150, 800, 4400, .012, 1.5) * np.minimum(1, T(1.2) / .06) * np.exp(-T(1.2) / .42); m.a(x, 7 * f, .55, np.linspace(-.7, .7, len(x))); m.a(boom(1.4, 120, 22, .4, .08, 3.6), 0, 2.2); B['fs'] = shape(master(m, .66, 1., .5, 2.2, .5), (0, 1), (.13, .8), (.15, .92), (.3, .7), (.6, .46), (1.75, .2))
# ---------- 双拳：两拳一前一后，太阳的壳整颗裂开 ----------
D = 1.3; m = Mix(D); q = T(D); m.a(bone(.1, 7000), 0, 1.5); m.a(smack(320, .08, .4), 0, 2.4); m.a(smack(250, .08, .4), .03, 1.8); m.a(HX, 0, 1.2); m.a(JB, .03, .9); m.a(knock(380, 95, .1, .35, .03), 0, 1.4)
wide(m, lambda: n1(move(nz(D), lambda v: 180, lambda v: 500 + 2500 * np.exp(-v * 6))) * np.minimum(1, q / .01) * np.exp(-q / .16), .035, 1.); m.a(crush(.9, 90, 260, 1900, .2), 2.5 * f, 1.8, .2); m.a(crush(.9, 26, 500, 2400, .4), 9 * f, .5, -.3); m.a(boom(.9, 170, 28, .22, .05, 3.2), .002, 1.8); B['fu'] = master(m, .6, 1., .5, 2., .4)
# ---------- 上勾：拳头顶上下巴，四格后空气「呼」地被掀开 ----------
D = .8; m = Mix(D); m.a(bone(.1, 7500), 0, 1.6); m.a(smack(340, .07, .35), 0, 2.4); m.a(JB, 0, 1.); m.a(HX, 0, 1.); m.a(boom(.5, 180, 40, .13), 0, 1.5); m.a(crush(.3, 18, 260, 1300, .1), .02, .7, -.2)
z = 40 * f; u = T(z) / z; m.a(fire(z, lambda v: 160 + 420 * v, lambda v: 1100 + 3200 * v) * np.exp(-u * 3.4) * np.minimum(1, u * 14), 4 * f, 1.5, np.linspace(-.3, .4, len(u))); m.a(whoosh(.5, .09, 220, 2600, .08), 3 * f, .9); B['s1'] = master(m, .6, 1., .5, 1.8, .3)
# ---------- 太阳压到头顶：地塌一声，太阳低吼 ----------
D = 1.3; m = Mix(D); q = T(D); m.a(smack(200, .12, .5), 0, 2.2); m.a(HX, 0, 1.); m.a(crush(.6, 46, 200, 1100, .15), .01, 1.3, -.2); m.a(roar(D, 61, lambda v: 110, lambda v: 2400 * np.exp(-2.2 * v) + 300, 4.5) * np.minimum(1, q / .018) * np.exp(-q / .45), .004, 1.9); m.a(smack(170, .09, .4), 7 * f, 1., -.3); m.a(boom(1., 110, 26, .28, .07, 3.4), 0, 1.9); m.a(boom(.5, 100, 30, .14), 7 * f, .8)
x = grains(.8, 90, 900, 4200, .010, 1.6) * np.minimum(1, T(.8) / .05) * np.exp(-T(.8) / .28); m.a(x, 4 * f, .45, np.linspace(-.7, .7, len(x))); B['so'] = master(m, .62, .95, .36, 1.9, .3)
# ---------- 连打：头三拳各一声重的；后面踩重音的那几下加一层 ----------
for k, f0, hi, c0, c1 in (('f1', 320, 5200, 260, 1500), ('f2', 230, 2600, 200, 900), ('f3', 360, 8000, 300, 1900)): m = Mix(.65); m.a(bone(.1, hi), 0, 1.3 if k != 'f2' else .6); m.a(smack(f0, .07 if k != 'f2' else .1, .35), 0, 2.4); m.a(JB, 0, .9); m.a(HX, 0, .9); m.a(crush(.4, 26, c0, c1, .12), .03, 1.1, .3); m.a(boom(.5, 170, 42, .12), 0, 1.5); B[k] = master(m, .58, 1., .46, 1.6, .25)
m = Mix(.3); m.a(smack(260, .055, .28), 0, 2.2); m.a(JB, 0, .7); m.a(boom(.28, 150, 44, .07, .04, 3.2), 0, 1.3); m.a(crush(.2, 14, 240, 1300, .07), .015, .8); B['f8'] = master(m, .55, 1., .4, 1.6, .1)
if __name__ == '__main__':
    j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j))
    for k, y in B.items():
        p = os.path.join(H, f'ult_{k}0.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '96k' if k == 'fx' else '80k', '-map_metadata', '-1', p], input=y.astype(np.float32).tobytes(), check=True); D['ult_' + k] = ['data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()]; print(k, round(len(y) / SR, 2), os.path.getsize(p))
    json.dump(D, open(j, 'w'))
