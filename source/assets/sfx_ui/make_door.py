#!/usr/bin/env python3
"""开场铁门的声音 door.mp3（见 src/07j_door.js）：雷劈在门缝上 → 铁门被震响 → 门往里推开的低沉铁磨声 → 门从两边擦过去的一阵风，慢慢收进音乐里。
雷声、劈地声用游戏里已有的录音（../sfx_atk/ult_g10、../sfx_dark/ult_de0，来源见各自的说明），铁门的震响、磨声、风是算出来的。
时间要和 07j_door.js 的 DR_T 对上：0 秒雷劈下来，0.2 秒门和镜头一起起步，1.9 秒门转到底（1.65 秒前后从两边擦过去），2.43 秒镜头停，按键跟着升上来。
用法：pip install numpy scipy；python3 make_door.py
"""
import os, subprocess, numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
SR = 44100; HERE = os.path.dirname(os.path.abspath(__file__)); N = int(3.4 * SR); T = np.arange(N) / SR; R = np.random.default_rng(4)
F = lambda x, k, f, o=2: sosfilt(butter(o, f, k, fs=SR, output='sos'), x, axis=0)
nm = lambda x: x / (np.abs(x).max() + 1e-9)
def load(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(HERE, f), '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).astype(float)
out = np.zeros((N, 2))
def add(x, t, g, pan=0.):
    if x.ndim == 1: x = np.stack([x, x], 1)
    i = int(t * SR); n = min(len(x), N - i); out[i:i + n] += nm(x)[:n] * g * [1 - max(0, pan), 1 + min(0, pan)]
bump = lambda a, b, p=1.: np.where((T > a) & (T < b), np.sin(np.pi * np.clip((T - a) / (b - a), 0, 1)) ** p, 0)
# 一大块铁的回响：几条不成倍数的音，越高收得越快；左右差一点点
def iron(d, k=1., seed=1):
    r = np.random.default_rng(seed); t = np.arange(int(d * SR)) / SR; y = np.zeros((len(t), 2))
    for i, f in enumerate([58, 97, 143, 211, 287, 402, 566, 811, 1190, 1730]):
        for c in (0, 1): y[:, c] += np.sin(2 * np.pi * f * k * (1 + r.uniform(-.004, .004)) * t + r.uniform(0, 6)) * np.exp(-t / (.75 / (1 + i * .55))) * .8 ** i
    return y * np.minimum(1, t / .002)[:, None]
# 0 秒：雷 + 铁门震响 + 往下掉的一沉
add(load('../sfx_atk/ult_g10.mp3'), 0, .95); add(load('../sfx_dark/ult_de0.mp3'), .0, .35)
add(iron(1.8), .004, .5); t = T[:int(.7 * SR)]; add(np.sin(2 * np.pi * np.cumsum(44 + 70 * np.exp(-t / .04)) / SR) * np.exp(-t / .22), 0, .6)
# 0.2～1.9 秒：门轴磨着推开，跟着门转的快慢走（起步慢、中间密、快到底时收）。一下一下打滑，敲在铁的回响上；底下一层石头一样的闷滚
v = np.clip((T - .2) / 1.7, 0, 1); spd = 4 * v * (1 - v)   # 门转的快慢
im = np.zeros((N, 2)); a = .24
while a < 1.86: im[int(a * SR)] += R.uniform(.35, 1) * np.array([R.uniform(.5, 1), R.uniform(.5, 1)]); a += R.uniform(.6, 1.4) / (12 + 30 * spd[int(a * SR)])
ir = iron(.35, .82, 7) * np.exp(-np.arange(int(.35 * SR)) / SR / .07)[:, None]; ir /= np.sqrt((ir ** 2).sum())
g = np.stack([fftconvolve(im[:, c], ir[:, c])[:N] for c in (0, 1)], 1); add(np.tanh(nm(F(g, 'highpass', 180)) * 3) * (spd ** .7)[:, None], 0, .46)
add(F(F(R.standard_normal((N, 2)), 'lowpass', 230), 'highpass', 45) * (spd ** .8 * (.7 + .3 * np.sin(2 * np.pi * np.cumsum(9 + 6 * T) / SR)))[:, None], 0, .42)
# 风和火从门缝里涌过来，一路接到底，没有断开的地方：门从耳边擦过去那一下（1.65 秒前后）最响，人停下（2.4 秒）以后慢慢收进音乐里；左边暖一点、右边亮一点
w = R.standard_normal((N, 2)); air = np.interp(T, [0, .25, .9, 1.65, 2.1, 2.6, 3.3], [0, .12, .45, 1, .5, .2, 0]); air = F(air, 'lowpass', 6)
add(np.stack([F(w[:, 0], 'bandpass', [260, 1500]), F(w[:, 1], 'bandpass', [420, 3000])], 1) * air[:, None], 0, .42)
# 擦过去的风压：低低的一阵，音高跟着走近、走远滑一下
k = np.exp(-((T - 1.65) / .26) ** 2); add(F(R.standard_normal((N, 2)), 'lowpass', 420) * k[:, None], 0, .34)
# 雷的余音慢慢滚远，垫在最底下
add(F(R.standard_normal((N, 2)), 'lowpass', 150, 3) * (np.exp(-T / 1.1) * (.6 + .4 * np.sin(T * 21 + 2 * np.sin(T * 8))) * np.minimum(1, T / .05))[:, None], 0, .4)
# 手机喇叭放不出最低的那些：中频提一提，低频让一让，免得在手机上只剩一声轻响
y = F(out, 'highpass', 34); lo = F(y, 'lowpass', 260); y = lo * .62 + (y - lo) * 1.9; y = np.tanh(nm(y) * 2.3) / np.tanh(2.3) * .84; y *= np.interp(T, [0, .16, .42, .9, 1.65, 2.1, 3.4], [1, .9, .27, .28, .44, .34, .3])[:, None]   # 雷只响头一下，后面的磨门声退到音乐下面
k = int(.6 * SR); y[-k:] *= (np.linspace(1, 0, k) ** 1.5)[:, None]
subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '80k', '-map_metadata', '-1', os.path.join(HERE, 'door.mp3')], input=y.astype('<f4').tobytes(), check=True)
