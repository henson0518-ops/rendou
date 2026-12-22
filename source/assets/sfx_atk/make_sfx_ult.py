# 奥义的大音效（第二版，按“打击感”重做）：同样全部用 BigSoundBank 的 CC0 真实录音拼（素材说明和工具函数见 make_sfx_atk.py）
#   另外用到：1023 远处爆炸、1806 / 1807 / 1808 近处爆炸、3180 / 3115 真雷声
# 打击感的做法：
#   1. 每一层都从起音那一下对齐，几层的“啪”叠在同一毫秒，不会糊成一片
#   2. 每一下 = 脆的“啪”（2～5kHz）+ 实的身体（150～500Hz，手机喇叭也放得出来）+ 往下掉的低频“咚”
#   3. 大招之前先有一段越吸越紧的声音，打中前 40 毫秒全静，再砸下来
#   4. 画面停住多久，声音里就留多久：先是打中的一声，停顿结束的那一刻爆炸才炸开（时间写死在 STOP 里，要和 03g / 03h 的顿帧一致）
# 用法：BSB_DIR=素材文件夹 python3 make_sfx_ult.py 输出文件夹 → mp3（44.1kHz 立体声 80kbps），并写回 ../sfx_atk.json 的 ult_*
import sys, os, subprocess, base64, glob, numpy as np
OUT = sys.argv[1]; sys.argv = ['make_sfx_atk.py', OUT, '7', '']
os.makedirs(OUT, exist_ok=True)
HERE = os.path.dirname(os.path.abspath(__file__))
exec(open(os.path.join(HERE, 'make_sfx_atk.py')).read().split("KINDS = [")[0])
F = 1 / 60
STOP = dict(up=20, land=26, bolt=16, gland=26)   # 顿帧（帧数）
def on(y, th=0.35):   # 裁到起音那一下
    e = np.abs(y).max(1); i = int(np.argmax(e > th * e.max())); return y[max(0, i - int(0.0008 * SR)):]
def drive(y, g): return np.tanh(norm(y) * g) / np.tanh(g)
def lpf(y, f): return biquad(biquad(y, 'lp', f), 'lp', f)
def hpf(y, f): return biquad(biquad(y, 'hp', f), 'hp', f)
def ramp(y, a, b, p=1.0): return y * (a + (b - a) * np.linspace(0, 1, len(y)) ** p)[:, None]
def fit(y, d):
    n = int(d * SR); return y[:n] if len(y) >= n else np.concatenate([y, np.zeros((n - len(y), 2))])
def crack(k=0):   # 脆的一下：真鞭子 / 近处爆炸的头 / 电网放电
    y = [lambda: seg('2962', 0.32, 0.5, 0.001, 0.05), lambda: seg('1807', 0, 0.2, 0.0005, 0.05), lambda: seg('1808', 0, 0.25, 0.0005, 0.05)][k % 3]()
    return envel(drive(hpf(on(y), 1700), 5), 0.0003, 0.03) * 1.5
def knuckle(i): a, t = [('2460', 0.06), ('2461', 0.05), ('2468', 0.07), ('0806', 1.08), ('0806', 2.15)][i % 5]; return on(norm(seg(a, t, 0.35, 0.001, 0.1)))
def body(i, r=0.8): return envel(drive(biquad(rate(knuckle(i), r), 'hp', 170), 7), 0.0005, 0.09) * 1.15   # 实的身体：压饱和，手机上也有肉
def drop(d=0.5, r0=1.5, r1=0.45, t=0.09):   # 往下掉的低频：真爆炸的低段，变速往下拐
    b = on(np.concatenate([seg('1806', 0, 0.74, 0.0005, 0.2)] * 3)); y = rate(b, lambda u: r1 + (r0 - r1) * np.exp(-u / t)); return envel(drive(lpf(fit(y, d), 120), 2.5), 0.001, d * 0.42)
def blast(r, d): return envel(drive(biquad(fit(rate(on(seg('1806', 0, 0.74, 0.0005, 0.3)), r), d), 'hp', 110), 4), 0.0005, d * 0.4)
def boomtail(d, f=130): return envel(drive(lpf(fit(rate(on(whoomp(1.9)), 0.5), d), f), 3), 0.001, d * 0.4)   # 停顿时还在胸口里嗡的那一段低频（汽油轰放慢）
def room(y, d, hp=180, seed=3):   # 空间：同一下声音在空旷的地方荡开，停顿时不会一下子全没声
    n = int(d * SR); g = np.random.default_rng(seed).normal(size=(n, 2)) * np.exp(-np.arange(n) / (d * 0.26 * SR))[:, None]; g[:int(0.004 * SR)] = 0
    N = len(y) + n; m = 1 << (N - 1).bit_length(); o = np.stack([np.fft.irfft(np.fft.rfft(y[:, c], m) * np.fft.rfft(g[:, c], m), m)[:N] for c in range(2)], 1)
    return norm(biquad(biquad(o, 'hp', hp), 'lp', 3200))
def gap(m, a, b):   # 打中前的真空
    i, j = int(a * SR), int(b * SR); n = int(0.006 * SR); m.b[i:i+n] *= np.linspace(1, 0, n)[:, None]; m.b[i+n:j] = 0
def suck(y): return norm(y[::-1])   # 倒放：往里吸
S = {}
# ---- 隆帝 ----
def rp(i, big=0):   # 贴身重拳
    m = Mix(0.95 if big else 0.42); m.add(crack(i), 0, 0.5); m.add(body(i, 0.72 if big else 0.85), 0, 1.0); m.add(pan(knuckle(i + 1), 0), 0, 0.55); m.add(drop(0.6 if big else 0.28, 1.6, 0.5), 0, 1.0 if big else 0.75)
    fl = on(whoomp(0.7)); m.add(envel(biquad(rate(fl, 1.0 if big else 1.35), 'hp', 200), 0.002, 0.2 if big else 0.07), 0.012, 0.6 if big else 0.42)
    m.add(room(m.b[:int(0.12 * SR)].copy(), 0.8 if big else 0.3), 0, 0.5 if big else 0.3)
    if big: m.add(boomtail(0.7), 0, 0.5); m.add(blast(0.85, 0.7), 0, 0.7); m.add(crackle(0.8), 0.1, 0.35)
    return m
for i in range(3): S[f'ult_rp{i}'] = (rp(i), 1.9)
S['ult_rx0'] = (rp(3, 1), 2.0)
d = 19 * F; m = Mix(d); m.add(suck(envel(rate(on(whoomp(1.0)), 1.2), 0.001, 0.12))[-int((d - 0.045) * SR):], 0, 0.9); m.add(ramp(fit(rate(jet(1.0), lambda u: 0.8 + 3.2 * min(1, u / d)), d), 0.05, 1, 1.6), 0, 0.7); gap(m, d - 0.045, d); S['ult_rc0'] = (m, 1.6)
# 上勾：停 20 帧只有“啪—咚”，放开的一刻火柱冲天
t = STOP['up'] * F; m = Mix(2.1); m.add(crack(1), 0, 1.0); m.add(crack(0), 0.004, 0.6); m.add(body(3, 0.62), 0, 1.1); m.add(blast(0.8, 0.45), 0, 0.9); m.add(drop(0.6, 1.8, 0.42), 0, 1.2)
m.add(room(m.b[:int(0.15 * SR)].copy(), 1.5), 0, 0.6); m.add(boomtail(t + 0.1), 0, 0.6); m.add(blast(0.62, 1.0), t, 0.75); m.add(on(whoomp(1.2)), t, 0.95); m.add(envel(fit(rate(jet(2.4), lambda u: 0.7 + 1.6 * min(1, u / 0.7)), 1.4), 0.02, 0.35, 0.4), t, 0.7); m.add(pan(norm(rate(whoosh(False), 0.6)), 0), t, 0.5); m.add(crackle(1.2), t + 0.15, 0.4); S['ult_r10'] = (m, 1.9)
# 太阳：越烧越大 48 帧，俯冲 16 帧往下尖啸，落地前真空
g, e = 48 * F, 64 * F; m = Mix(e); m.add(ramp(fit(norm(rate(whoomp(1.6), 0.6)), g), 0.12, 0.8, 1.5), 0, 0.7); m.add(ramp(fit(jet(1.2), g), 0.08, 0.8, 1.8), 0, 0.7); m.add(ramp(fit(crackle(1.2), g), 0.5, 1), 0, 0.45)
m.add(ramp(fit(rate(jet(2.0), lambda u: 2.6 - 1.5 * min(1, u / 0.27)), e - g), 0.4, 1, 1.2), g, 1.0); m.add(ramp(fit(norm(rate(whoosh(False), 0.8)), e - g), 0.3, 1), g, 0.8); gap(m, e - 0.05, e); S['ult_r20'] = (m, 1.5)
# 砸地：停 26 帧（炸裂的一声 + 低频往下掉），然后整个炸开，后面是滚过去的隆隆声
t = STOP['land'] * F; m = Mix(4.0); [m.add(crack(k), 0.003 * k, 1.0 - 0.2 * k) for k in range(3)]; m.add(body(4, 0.5), 0, 1.1); m.add(blast(0.7, 0.5), 0, 1.1); m.add(drop(0.75, 2.0, 0.36, 0.12), 0, 1.3)
m.add(room(m.b[:int(0.15 * SR)].copy(), 1.5), 0, 0.6); m.add(boomtail(t + 0.1), 0, 0.6); m.add(blast(0.5, 1.7), t, 1.1); m.add(on(norm(seg('1807', 0, 0.26, 0.0005, 0.1))), t, 0.7); m.add(drop(1.3, 1.0, 0.33, 0.2), t, 1.1); m.add(on(whoomp(1.5)), t + 0.01, 0.9); m.add(norm(rate(whoomp(2.0), 0.55)), t + 0.06, 0.6); m.add(on(norm(rate(seg('1023', 0.1, 3.0, 0.004, 0.8), 0.8))), t + 0.05, 0.55); m.add(envel(crackle(3.2), 0.1, 1.1, 0.4), t + 0.2, 0.45); S['ult_r30'] = (m, 2.1)
# ---- 安皇 ----
m = Mix(0.6); m.add(body(2, 0.62), 0, 1.0); m.add(knuckle(4), 0, 0.7); m.add(crack(0), 0, 0.5); m.add(drop(0.45, 1.3, 0.5), 0, 0.9); m.add(clunk(), 0.004, 0.5); m.add(envel(shock(0.4), 0.001, 0.07), 0.006, 0.45); m.add(room(m.b[:int(0.12 * SR)].copy(), 0.5), 0, 0.4); S['ult_gp0'] = (m, 1.9)
m = Mix(1.3); m.add(crack(2), 0, 0.6); m.add(body(1, 0.55), 0, 1.0); m.add(blast(0.8, 0.6), 0, 0.9); m.add(drop(0.6, 1.5, 0.45), 0, 1.0); m.add(on(snap()), 0.003, 0.4)
m.add(room(m.b[:int(0.12 * SR)].copy(), 0.8), 0, 0.4); m.add(envel(fit(rate(jet(1.6), lambda u: 0.7 + 1.1 * min(1, u / 0.6)), 1.2), 0.03, 0.3, 0.3), 0.02, 0.4)
[m.add(pan(norm(rate(whoosh(False), r)), (-1) ** k * 0.3), at, 0.75 - 0.15 * k) for k, (at, r) in enumerate([(0.05, 0.62), (0.28, 0.5), (0.52, 0.45)])]; S['ult_g10'] = (m, 1.8)
d = 18 * F; m = Mix(d); m.add(suck(envel(on(seg('3180', 0.1, 1.0, 0.001, 0.2)), 0.001, 0.13))[-int((d - 0.045) * SR):], 0, 1.0); m.add(ramp(fit(rate(weld(1.2), lambda u: 0.7 + 1.9 * min(1, u / d)), d), 0.08, 1, 1.4), 0, 0.8); gap(m, d - 0.045, d); S['ult_gc0'] = (m, 1.6)
t = STOP['bolt'] * F; m = Mix(2.3); m.add(on(snap()), 0, 1.0); m.add(crack(1), 0, 1.0); m.add(crack(2), 0.005, 0.7); m.add(body(3, 0.6), 0, 0.8); m.add(drop(0.6, 2.0, 0.42), 0, 1.0); m.add(envel(on(shock(0.5)), 0.0005, 0.12), 0, 0.7)
m.add(room(m.b[:int(0.15 * SR)].copy(), 1.2), 0, 0.5); m.add(on(norm(seg('3180', 0.1, 2.0, 0.001, 0.8))), t, 1.1); m.add(blast(0.6, 1.0), t, 0.7); m.add(weld(0.6), t, 0.4); S['ult_g20'] = (m, 2.0)
d = 24 * F; m = Mix(d); m.add(ramp(fit(rate(weld(1.4), lambda u: 0.8 + 1.8 * min(1, u / d)), d), 0.35, 1), 0, 0.8); m.add(ramp(fit(rate(jet(1.4), lambda u: 2.4 - 1.4 * min(1, u / d)), d), 0.2, 1, 1.4), 0, 0.8)
[m.add(pan(norm(rate(whoosh(), 0.9 + 0.12 * k)), (-1) ** k * 0.6), k * 0.075, 0.5 + 0.1 * k) for k in range(5)]; gap(m, d - 0.05, d); S['ult_g30'] = (m, 1.6)
t = STOP['gland'] * F; m = Mix(4.3); m.add(on(snap()), 0, 0.8); [m.add(crack(k), 0.003 * k, 1.0 - 0.2 * k) for k in range(3)]; m.add(body(4, 0.48), 0, 1.2); m.add(blast(0.72, 0.5), 0, 1.0); m.add(drop(0.75, 2.0, 0.36, 0.12), 0, 1.3); m.add(clunk(), 0.002, 0.5)
m.add(room(m.b[:int(0.15 * SR)].copy(), 1.5), 0, 0.6); m.add(boomtail(t + 0.1), 0, 0.6); m.add(on(norm(seg('3115', 1.38, 3.6, 0.001, 1.2))), t, 1.2); m.add(blast(0.55, 1.4), t, 0.9); m.add(drop(1.3, 1.0, 0.33, 0.2), t, 1.1); m.add(on(shock(0.6)), t, 0.6); m.add(envel(weld(2.2), 0.05, 0.6, 0.3), t + 0.2, 0.3); S['ult_g40'] = (m, 2.1)
J = {}
for k, (m, g) in S.items():
    y = m.b - m.b.mean(0); y = biquad(y, 'hp', 30); y = y - 0.45 * biquad(y, 'bp', 130, 1.0); y = np.tanh(norm(y) * g) / np.tanh(g) * 0.92
    n = int((0.02 if k[4:6] in ('rc', 'r2', 'gc', 'g3') else 0.35 * len(y) / SR) * SR); y[-n:] *= (np.linspace(1, 0, n) ** 1.5)[:, None]
    f = f'{OUT}/{k}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '80k', '-map_metadata', '-1', f], input=y.astype('<f4').tobytes(), check=True)
    J.setdefault(k[:-1], []).append('data:audio/mpeg;base64,' + base64.b64encode(open(f, 'rb').read()).decode())
p = os.path.join(HERE, '../sfx_atk.json'); D = json.load(open(p)); D = {k: v for k, v in D.items() if not k.startswith('ult_')}; D.update(J); json.dump(D, open(p, 'w'))
