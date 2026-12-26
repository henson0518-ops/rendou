# 焚天隆奥义「拽下夕阳」第六版的声音：压迫感 + 打击感（用户 12-26：「音效要有压迫感和打击感」）。工具函数借 make_sfx_sun.py 前半段；同样只用仓库里的 CC0 录音 + 现算的波形
# 压迫感：pa 太阳越拽越近——它自己的心跳越跳越快、低吼慢慢张开、满城的瓦跟着抖，压到头顶前一口气抽空 / so 压到头顶：一声沉沉的号角一样的吼，地塌两次
#         fq 最后一拳前：别的全没了，只剩两下心跳，然后连心跳也停
# 打击感：每一下三层——碰到（指节和骨头，短、脆、中高频，手机也听得到）→ 打进去（中频一记闷肉 + 低音往下掉）→ 余震（太阳的石壳碎开、往下掉，比前两层轻得多）
#         七种打法各一个：ha 直拳 hb 掏肚子 hc 上勾 hd 砸 he 膝 hf 肘 hg 摆拳；f8 垫在最后三下底下；连打时底下那口气（fd）和火声（sw）在每一拳前后让开几格
# 用法：python3 make_sfx_sun2.py（先跑 make_sfx_sun.py，再跑这个，最后跑 make_sfx_sun3.py）→ 写 ult_*0.mp3，并放进 ../sfx_atk.json
import os, sys
_h2 = os.path.dirname(os.path.abspath(__file__)); _s2 = open(os.path.join(_h2, 'make_sfx_sun.py')).read(); __file__ = os.path.join(_h2, 'make_sfx_sun.py'); exec(compile(_s2[:_s2.index('# 上勾：拳头顶上下巴')], 'sun', 'exec')); R = np.random.default_rng(606); B = {}
exec(compile(_s2[_s2.index('def taiko('):_s2.index('d = .55; m = Mix(d); m.a(thud(1, 180)')], 'sun', 'exec')); HT = eval(_s2[_s2.index('HT = [') + 5:].split(']')[0] + ']')
HX, HH, JB, RL = rec('../sfx_hit/x0.mp3', .0255, .5), rec('../sfx_hit/h0.mp3', .0255, .4), rec('rj0.mp3', .032, .3), rec('../sfx_ko/red_land.mp3', .0255, 2.4)
def knock(f0=430, f1=150, dec=.05, d=.2, k=.018): q = T(d); return n1(np.tanh(3.2 * sweep(q, f0, f1, k) * env(q, .0008, dec)) + .7 * n1(bp(nz(d), 300, 1500) * env(q, .0006, .022)))   # 打进去：中频一记，小喇叭放得出的份量
def bone(d=.09, hi=5200):   # 指节碰到骨头：12 毫秒里挤三下
    q = T(d); y = np.zeros(len(q))
    for a, g in ((0, 1.), (.0045, .55), (.012, .7)): i = int(a * SR); y[i:] += g * bp(nz(d), 1100, hi)[:len(q) - i] * np.exp(-q[:len(q) - i] / .0032)
    return n1(n1(y) + .5 * (np.sin(2 * np.pi * 940 * q) + .6 * np.sin(2 * np.pi * 1610 * q)) * np.exp(-q / .007))
def stone(f0, dec=.028, d=.16): q = T(d); return n1(sum(a * np.sin(2 * np.pi * f0 * h * q + h * 2) * np.exp(-q / (dec / h ** .5)) for h, a in ((1, 1.), (1.47, .7), (2.09, .6), (2.76, .35), (3.9, .25))) + .8 * n1(bp(nz(d), f0 * .8, f0 * 5) * np.exp(-q / .004)))   # 一块石壳磕一下：闷的，不带金属味
def crush(d, n, lo=260, hi=1500, fall=.12, up=0.):   # 石壳碎开：先密后疏（up=1 反过来，越裂越密）
    y = np.zeros(int((d + .2) * SR))
    for _ in range(n):
        a = min(d, R.exponential(fall)); a = d - a if up else a; x = stone(lo * (hi / lo) ** R.random(), R.uniform(.01, .035)); i = int(a * SR); y[i:i + len(x)] += x[:len(y) - i] * R.uniform(.3, 1) * (np.exp(-a / fall / 1.6) if not up else np.exp(-(d - a) / fall / 1.6))
    return n1(y)
saw = lambda f0, q: 2 * ((f0 * q + R.random()) % 1) - 1
def roar(d, f0, lo, hi, shake=6.):   # 太阳的低吼：几条错开一点的锯齿，嘴慢慢张开（滤波往上走）
    q = T(d); w = 1 + .010 * np.sin(2 * np.pi * shake * q); y = sum(g * saw(f0 * h, np.cumsum(w) / SR) for h, g in ((1, 1.), (1.007, .9), (1.498, .7), (2.003, .6), (2.99, .3))); return n1(np.tanh(1.6 * n1(move(y, lo, hi, 20))) * (1 + .22 * n1(bp(nz(d), 5, 16))))
def heart(f0=92, gap=6.5 * f, d=.5):   # 咚——哒：低，但带着泛音，手机也听得到
    y = np.zeros(int(d * SR))
    for a, k, g in ((0, 1., 1.), (gap, 1.22, .62)): q = T(.26); x = n1(np.tanh(4 * sweep(q, f0 * 2.1 * k, f0 * .5 * k, .03) * env(q, .003, .07)) + .55 * n1(bp(nz(.26), 180, 700) * env(q, .002, .025))); i = int(a * SR); y[i:i + len(x)] += (x * g)[:len(y) - i]
    return n1(y)
gate = lambda n, hits, pre, dep, back: (lambda t: np.prod([1 - dep * np.clip(np.where(t < h, 1 + (t - h) / pre, np.exp(-(t - h) / back)), 0, 1) for h in hits], 0))(np.arange(n) / SR / f)   # 每一拳前后让开：拳前 pre 格收掉，拳后 back 格慢慢回来
hush = lambda y, a, b: y * (1 - np.clip((np.arange(len(y)) / SR / f - a) / (b - a), 0, 1))
# ---------- 压迫感 ----------
# 太阳越拽越近（76 格绷直起，到 152 格压到头顶）
d = 76 * f; q = T(d); u = q / d; m = Mix(d); m.a(hush(roar(d, 41, lambda v: 40 + 60 * v, lambda v: 160 + 1500 * v ** 1.8) * (.1 + .9 * u ** 1.7) * gate(len(q), (17, 41, 54, 63.5, 70), 2.5, .6, 4), 72, 74.5), 0, 1., np.linspace(.4, 0, len(q)))
for a, g in ((17, .75), (41, .95), (54, 1.1), (63.5, 1.2), (70, 1.3)): m.a(heart(92, (7 - 3 * a / 70) * f, .3)[:int((74.5 - a) * f * SR) if a > 60 else None], a * f, 1.9 * g, .3 - .3 * a / 70)
x = np.zeros(len(q)); 
for i in range(150): a = 74 * f * R.random() ** .55; y = stone(900 * 3.4 ** R.random(), .008, .05); i = int(a * SR); k = min(len(y), len(x) - i); x[i:i + k] += y[:k] * R.uniform(.2, 1) * (a / d) ** 2
m.a(hush(x, 72, 74.5), 0, .38, .5 * np.sin(9 * q)); x = groan(d, 13, 40) * u ** 2; m.a(hush(x[:len(q)], 72, 74.5), 0, .3, -.2); B['pa'] = m.out(-11, .01)
# 压到头顶：地「咚」地塌下去，跟着是太阳的一声吼；6 格后膝盖再沉一次，满城的瓦跳起来
d = 1.15; q = T(d); m = Mix(d); m.a(boom(1., 110, 25, .3, .07, 3.4), 0, 2.); m.a(knock(330, 95, .09, .3, .03), 0, 1.5); m.a(HX, 0, .7); m.a(crush(.4, 26, 200, 900, .1), .01, .9, -.2)
m.a(roar(d, 49, lambda v: 60, lambda v: 1900 * np.exp(-2.2 * v) + 240, 4.5) * np.minimum(1, q / .018) * np.exp(-q / .42), .004, 1.35); m.a(boom(.5, 100, 30, .14), 7 * f, .9, -.2); m.a(knock(260, 90, .06), 7 * f, .7, -.3); x = grains(.6, 80, 900, 4200, .010, 1.6) * np.minimum(1, T(.6) / .05) * np.exp(-T(.6) / .22); m.a(x, 4 * f, .34, np.linspace(-.7, .7, len(x))); B['so'] = m.out(-7.2, .25)
# 最后一拳前：声音往回抽掉，两下心跳（486、498 格），505 格以后什么都没有
d = 30 * f; m = Mix(d); q = 4 * f; m.a(fire(q, lambda v: 300, lambda v: 3800 - 3000 * v) * (1 - T(q) / q) ** 2, 0, .22)
for a, g, k in ((3, 1., 88), (14.5, 1.35, 96)): m.a(hush(heart(k, 5.5 * f, 8.5 * f), 7, 8.4), a * f, g)
q = 21 * f; m.a((np.sin(2 * np.pi * 2950 * T(q)) + .5 * np.sin(2 * np.pi * 2958 * T(q))) * np.sin(np.pi * T(q) / q) ** 1.5, 1 * f, .018); B['fq'] = m.out(-13.5, .02)
# ---------- 连打 ----------
def strike(d, body, contact, after, bg=1., cg=1., ag=.4, low=1., lf=(170, 46, .07)):
    m = Mix(d); m.a(contact, 0, cg, .06); m.a(body, .001, bg); m.a(n1(np.tanh(2.6 * sweep(T(min(d, .3)), lf[0], lf[1], .028) * env(T(min(d, .3)), .001, lf[2]))), .001, low * .85); m.a(after, .035, ag, R.uniform(-.4, .4)); return m
x = strike(.6, knock(400, 130, .07), bone(), crush(.35, 16, 260, 1500, .1), 1.5, 1.2, .55, 1.3, (190, 42, .12)); x.a(JB, 0, .8); x.a(HX, 0, .7); B['f1'] = x.out(-9.5, .15)
x = strike(.6, knock(290, 95, .1, .3, .03), n1(bp(nz(.12), 260, 1300) * env(T(.12), .001, .03)), crush(.35, 14, 200, 900, .11), 1.8, .9, .5, 1.6, (150, 38, .15)); x.a(groan(.16, 32, 20), .03, .25); x.a(HX, 0, .6); B['f2'] = x.out(-9.2, .15)
x = strike(.65, knock(480, 150, .07), bone(.1, 6500), crush(.4, 20, 300, 1900, .12), 1.5, 1.5, .55, 1.4, (210, 40, .13)); x.a(whoosh(.35, .05, 300, 3600, .05), .02, .4, np.linspace(0, .5, int(.35 * SR))); x.a(HX, 0, .7); B['f3'] = x.out(-8.8, .15)
B['ha'] = strike(.2, knock(470, 170, .032), bone(.06), crush(.12, 5, 500, 1800, .05), 1.4, 1.2, .3, .9, (190, 60, .034)).out(-10.4, .05)
B['hb'] = strike(.24, knock(280, 105, .055, .22, .025), n1(bp(nz(.1), 240, 1100) * env(T(.1), .001, .022)), crush(.14, 5, 260, 800, .06), 1.8, .8, .3, 1.2, (150, 52, .05)).out(-10.5, .06)
x = strike(.24, knock(560, 210, .035, .2, .03), bone(.07, 7000), crush(.14, 5, 600, 2200, .06), 1.2, 1.4, .3, .9, (170, 72, .036)); x.a(whoosh(.16, .03, 500, 4200, .03), .01, .35); B['hc'] = x.out(-10.8, .05)
B['hd'] = strike(.26, knock(340, 90, .06, .24, .022), stone(420, .03), crush(.2, 11, 240, 1200, .07), 1.6, 1.1, .5, 1.3, (170, 46, .06)).out(-10.4, .06)
B['he'] = strike(.2, knock(360, 140, .04), stone(690, .014, .08), crush(.12, 4, 400, 1200, .05), 1.6, .9, .25, 1.1, (160, 58, .038)).out(-10.8, .05)
B['hf'] = strike(.2, knock(520, 180, .03), bone(.08, 8200), crush(.14, 7, 600, 2400, .05), 1.2, 1.7, .35, .9, (200, 60, .034)).out(-10.4, .05)
x = strike(.2, knock(430, 160, .034), slap(), crush(.12, 4, 450, 1500, .05), 1.4, .9, .25, .9, (180, 62, .034)); x.a(whoosh(.1, .02, 600, 3600, .02), 0, .3); B['hg'] = x.out(-10.8, .05)
m = Mix(.26); m.a(boom(.26, 150, 40, .07, .04, 3.4), 0, 1.7); m.a(knock(300, 100, .06, .22, .025), 0, 1.2); m.a(crush(.2, 12, 220, 1000, .08), .02, .5); B['f8'] = m.out(-11, .08)
# 底下那条：鼓点跟着每一拳；一口气越吸越紧，每拳前后让开，拳头才跳得出来；最后几格全收
d = 178 * f; N = int(d * SR); m = Mix(d)
for i, h in enumerate(HT):
    v = i / 18; m.a(taiko(58 * 2 ** (v * .95), .14 - .08 * v, .35), h * f, .34 + .22 * v, .25 * (-1) ** i)
    if i < 12: m.a(taiko(74 + 3 * i, .04, .2), (h + (HT[i + 1] - h) * .5) * f, .2 + .02 * i, -.2 * (-1) ** i)
q = 171 * f; u = T(q) / q; n = len(u); gt = gate(n, HT[1:], 3., .95, 3.6) * (1 - np.clip((u - .965) / .02, 0, 1)); m.a(n1(move(nz(q), lambda v: 180 + 900 * v ** 2, lambda v: 600 + 5200 * v ** 2)) * (.12 + .88 * u ** 1.7) * gt, 0, .8)
m.a(roar(q, 55, lambda v: 50, lambda v: 240 + 1900 * v ** 2, 7.)[:n] * (.1 + .9 * u ** 1.6) * gt, 0, .75); B['fd'] = m.out(-15.5, .02)
# 双拳：碰到 → 两拳一前一后打进去 → 太阳的石壳整颗裂开，哗啦往下掉
d = 74 * f; m = Mix(d); m.a(bone(.1, 7000), 0, 1.6); m.a(knock(380, 95, .11, .35, .03), 0, 2.); m.a(knock(300, 80, .1, .3, .03), .014, 1.5); m.a(HX, 0, 1.1); m.a(JB, .012, .7); m.a(boom(.9, 170, 27, .24, .05, 3.2), .002, 1.9)
m.a(crush(.6, 60, 220, 1500, .16), 2.5 * f, 1.3, .2); m.a(crush(.9, 26, 500, 2400, .4), 9 * f, .4, -.3); q = T(.7); m.a(n1(bp(nz(.7), 180, 1500)) * np.minimum(1, q / .02) * np.exp(-q / .16), 3 * f, .8); m.a(gong(1.1, 62, .7), 1 * f, .35); B['fu'] = m.out(-7.2, .3)
# 连人带太阳砸进地里：先是极低极闷的一下，中间一记「哐」，再是地一层层塌、满城的瓦跳起来
d = 82 * f; m = Mix(d); m.a(boom(1.25, 120, 21, .42, .08, 3.6), 0, 2.3); m.a(knock(300, 72, .13, .45, .035), 0, 2.); m.a(HX, 0, 1.); m.a(RL[:int(1.2 * SR)] * np.exp(-T(1.2)[:len(RL[:int(1.2 * SR)])] / .35), .002, .8); m.a(n1(bp(nz(.5), 160, 1500) * env(T(.5), .002, .09)), 0, 1.2); m.a(crush(.7, 60, 170, 900, .17), .012, 1.4, -.1)
for a, g in ((9, .75), (16, .95)): m.a(boom(.6, 90, 25, .17), a * f, g, .3); m.a(knock(230, 75, .08, .3, .03), a * f, .7 * g, .3)
x = grains(.85, 110, 900, 4400, .010, 1.6) * np.minimum(1, T(.85) / .06) * np.exp(-T(.85) / .3); m.a(x, 7 * f, .42, np.linspace(-.7, .7, len(x))); B['fs'] = m.out(-7.4, .5)
# 最后一拳：碰到（最脆最闷的一下）→ 五格没声 → 两次往里压，石壳越裂越密 → 抽空两格 → 太阳爆开：全场最重、最长
d = 4.3; m = Mix(d); m.a(bone(.12, 8000), 0, 2.1); m.a(knock(460, 80, .1, .3, .03), 0, 2.6); m.a(HX[:int(.16 * SR)] * np.exp(-T(.16) / .04), 0, 1.3); m.a(boom(.16, 210, 50, .05), 0, 1.8); m.a(thud(1, 110), .004, 1.4)
for a, g in ((6, .8), (14, 1.1)): m.a(boom(.34, 140, 32, .1, .05, 3.2), a * f, g); m.a(knock(300, 95, .06, .2, .03), a * f, 1.2 * g); m.a(crush(.12, 9, 260, 1300, .05), a * f, .7 * g); q = 7 * f; m.a(groan(q, 18, 40) * np.sin(np.pi * T(q) / q), a * f, .5 * g)
x = crush(15 * f, 46, 400, 2300, .07, 1)[:int(15 * f * SR)]; m.a(x, 7 * f, .75); q = 6.5 * f; u = T(q) / q; m.a(fire(q, lambda v: 200 + 700 * v, lambda v: 800 + 5200 * v ** 2) * u ** 2, 15.5 * f, .7)
A = 24 * f; m.a(boom(3.5, 140, 24, 1.05, .09, 3.6), A, 2.7); q = T(3.3); m.a(n1(sum(g * np.sin(2 * np.pi * h * q + h) for h, g in ((36, 1.), (54, .6), (72, .4), (108, .25)))) * np.minimum(1, q / .05) * np.exp(-q / 1.1) * (1 + .25 * np.sin(2 * np.pi * 3.1 * q)), A + .03, 1.1)
m.a(knock(360, 66, .2, .6, .045), A, 2.6); m.a(HX, A, 1.4); m.a(RL * np.exp(-T(3)[:len(RL)] / .7), A, 1.3); m.a(n1(bp(nz(.8), 200, 3400) * env(T(.8), .001, .13)), A, 1.7); m.a(n1(bp(nz(.06), 1200, 11000) * env(T(.06), .0006, .014)), A, 1.1); m.a(RB, A, .8); m.a(crush(1.1, 90, 180, 1500, .28), A + .02, 1.4); m.a(G3[:int(2. * SR)] * np.exp(-T(2.)[:len(G3[:int(2. * SR)])] / .7), A + .01, .9)
q = 1.3; u = T(q) / q; w = n1(move(nz(q), lambda v: 90, lambda v: 2300 - 1800 * v)) * np.minimum(1, u / .06) * np.exp(-u * 2.6); m.a(w, A + .06, 1.1, np.linspace(0, -.9, len(u))); m.a(w, A + .08, 1.1, np.linspace(0, .9, len(u)))
q = T(1.6); m.a(roar(1.6, 37, lambda v: 50, lambda v: 1500 * np.exp(-2.4 * v) + 200, 4.) * np.minimum(1, q / .12) * np.exp(-q / .5), A + 3 * f, .8)   # 太阳最后一声吼，塌下去
x = grains(1.8, 130, 260, 3000, .02, 1.4) * np.minimum(1, T(1.8) / .15) * np.exp(-T(1.8) / .65); m.a(x, A + .15, .6, np.linspace(-.6, .6, len(x)))
for a, g in ((62, .5), (81, .4), (93, .3), (112, .22)): m.a(stone(R.uniform(230, 420), .05, .3), A + a * f, g, R.uniform(-.7, .7)); m.a(boom(.25, 110, 45, .05), A + a * f, .8 * g, R.uniform(-.5, .5))   # 太阳的碎块一块块掉在地上
m.a(gong(2.4, 44, 1.5), A, .4); B['fx'] = m.out(-5.4, .7)
for k in ('f1', 'f2', 'f3', 'f8', 'fu', 'fs', 'fx', 'so'): B.pop(k, None)   # 第七版在 make_sfx_sun3.py 里重做了
if __name__ == '__main__':
    j = os.path.join(H, '../sfx_atk.json'); D = json.load(open(j)); only = sys.argv[1:]
    for k in ('ult_f4', 'ult_f5', 'ult_f6', 'ult_f7'): D.pop(k, None)
    for k, y in B.items():
        if only and k not in only: continue
        p = os.path.join(H, f'ult_{k}0.mp3'); subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-ar', '32000', '-b:a', '80k' if k in ('fx', 'fs', 'fu', 'so') else '64k', '-map_metadata', '-1', p], input=y.astype(np.float32).tobytes(), check=True); D['ult_' + k] = ['data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode()]; print(k, round(len(y) / SR, 2), os.path.getsize(p))
    json.dump(D, open(j, 'w'))
