#!/usr/bin/env python3
"""暗黑汶帝跳跃用的影烟、尘土、地面圈、扯长的影子：全部是算出来的噪声，有厚度、有受光面，没有描边。
输出 ../fx_jump.webp（768×1104，画法在 src/03t_dark_jump.js）。用法：python3 source/assets/fx/make/jump_smoke.py（要 numpy、Pillow）

排法：左上 384×768 = 影烟，右上 384×768 = 尘土：横 4 种样子，竖 8 个年纪（刚冒出来 → 快散了），一格 96
      y 768 起 192 高 = 贴地往外冲的一圈，4 个年纪；y 960 起三条 320×72 的丝：0 飘带、1 和 2 扯长的影子（左边是根）"""
import os
import numpy as np
from PIL import Image

i = np.arange(4096); q = np.sin(i * 127.1 + 311.7) * 43758.5453; R = q - np.floor(q)
C = {'ink': [[7, 4, 14], [30, 17, 52], [96, 60, 134], [206, 138, 160]], 'dust': [[58, 36, 48], [118, 78, 86], [190, 138, 132], [255, 212, 182]]}   # 暗 → 中 → 受光（晚霞）


def N(x, y):   # 平滑噪声
    x, y = np.broadcast_arrays(np.asarray(x, float), np.asarray(y, float)); a, b = np.floor(x).astype(int), np.floor(y).astype(int); f, g = x - a, y - b; u, v = f * f * (3 - 2 * f), g * g * (3 - 2 * g)
    h = lambda p, s: R[((s & 63) << 6) + (p & 63)]
    m = h(a, b) + (h(a + 1, b) - h(a, b)) * u; n = h(a, b + 1) + (h(a + 1, b + 1) - h(a, b + 1)) * u
    return m + (n - m) * v


def F(x, y, o):   # 几层叠起来
    a, s, n = 0.5, 0, 0
    for _ in range(o):
        s = s + a * N(x, y); n += a; x = x * 2.03 + 17.3; y = y * 2.03 + 9.1; a *= 0.5
    return s / n


def S(a, b, x):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def paint(P, l, al):   # 明暗 l（0～1）套色，al 透明度
    l = np.clip(l, 0, 0.999) * 3; k = l.astype(int); f = (l - k)[..., None]; P = np.array(P, float)
    return np.concatenate([P[k] + (P[k + 1] - P[k]) * f, 255 * np.clip(al, 0, 1)[..., None]], -1)


def grid(w, h):
    return np.meshgrid((np.arange(w) + 0.5) / w * 2 - 1, (np.arange(h) + 0.5) / h * 2 - 1)


def smoke(kind, s, k, n=96):
    e, sf, (u, v) = k / 7, 0.7 if kind == 'ink' else 0.25, grid(n, n); r = np.hypot(u, v)
    wx = F(u * 1.5 + s * 9 + 5, v * 1.5 + e * 0.5, 2) - 0.5; wy = F(u * 1.5 + s * 5 + 40, v * 1.5 - e * 0.5 + 7, 2) - 0.5; X, Y = u + wx * 0.45, v + wy * 0.45
    f = F(X * 2.3 + s * 13, Y * 2.3 + 3 + e * 0.8, 4 if kind == 'ink' else 3)
    b = abs(2 * N(X * 2.6 + s * 7 + 50, Y * 2.6 + 30 + e * 0.6) - 1) * 0.6 + abs(2 * N(X * 5.5 + s * 3 + 9, Y * 5.5 + 13 - e) - 1) * 0.32 * sf + abs(2 * N(X * 11 + 21, Y * 11 + s * 9) - 1) * 0.12 * sf * sf   # 一鼓一鼓的烟
    d = 1 - (np.hypot(X, Y) / 0.86) ** 2 + (f - 0.5) * (1.3 + 1.6 * e) + (b - 0.35) * 0.5 - e * 0.42
    H = np.where(r > 1, 0, np.maximum(0, d) * 0.5 + b * 0.62 + f * 0.2); A = np.where(r > 1, 0, S(-0.1, 1.05, d) * S(1, 0.62, r) * (1 - 0.35 * e))
    j = np.arange(n); g = lambda dx, dy: H[np.clip(j + dy, 0, n - 1)][:, np.clip(j + dx, 0, n - 1)]
    return paint(C[kind], 0.32 + (g(0, 3) - g(0, -3)) * 0.7 + (g(3, 0) - g(-3, 0)) * 0.3 + 0.3 * (0.5 - j[:, None] / n), A)


def ring(k, n=192):
    e, (u, v) = k / 3, grid(n, n); r, a = np.hypot(u, v), np.arctan2(v, u); ca, sa = np.cos(a) * 4, np.sin(a) * 4
    st = F(ca * 1.9 + 20 + r * 3.4, sa * 1.9 + 5 - k * 0.3 + r * 2.2, 3); rim = 0.62 + 0.6 * (F(ca * 0.8 + 3, sa * 0.8 + 9, 2) - 0.5); w = 0.24 + 0.1 * e
    al = np.exp(-((r - rim) / np.where(r > rim, w * 0.75, w * 1.5)) ** 2) * S(0.24 + 0.24 * e, 0.78 + 0.12 * e, st) * S(1, 0.84, r)
    return paint(C['ink'], 0.18 + 0.55 * st + 0.25 * (r - rim), np.minimum(1, al * 1.15) * 235 / 255)


def silk(q, w0=320, h0=72):
    taf = q > 1; u = (np.arange(w0) + 0.5) / w0; v = ((np.arange(h0) + 0.5) / h0 * 2 - 1)[:, None]
    w = 0.16 + 0.78 * (1 - u) ** 2.6 + 0.08 * u * u if taf else 0.92 * np.sin(np.pi * u ** 1.5) ** 0.7 + 0.02; en = S(0, 0.05, u) * S(1, 0.94, u) if taf else S(0, 0.35, u) * S(1, 0.9, u)
    y = v / w + 0.3 * (F(u * 3 + q * 7, 4.5, 2) - 0.5); f = F(u * 2.6 + q * 11, y * 3.2 + 20, 4); g = F(u * 3.4 + 60 + q * 5, y * 6.5 + 11, 3); br = F(u * 6 + q * 3, y * 4 + 40, 3); ay = abs(y)
    al = en * S(1, 0.2, ay + 0.6 * (f - 0.5)) * S(0.3, 0.62, f * 0.55 + g * 0.6 - 0.1 * ay + (0.12 * (1 - u) if taf else 0)) * (0.7 + 0.3 * br) * (ay <= 1.15)
    return paint(C['ink'], (0.2 if taf else 0.1) + 1.15 * (g - 0.36) - 0.14 * y, al)


O = np.zeros((1104, 768, 4))
for s in range(4):
    for k in range(8):
        for x0, kind in ((0, 'ink'), (384, 'dust')): O[k * 96:k * 96 + 96, x0 + s * 96:x0 + s * 96 + 96] = smoke(kind, s, k)
    O[768:960, s * 192:s * 192 + 192] = ring(s)
for (x, y), q in zip(((0, 960), (384, 960), (0, 1032)), (0, 2, 3)): O[y:y + 72, x:x + 320] = silk(q)
out = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'fx_jump.webp')
Image.fromarray(np.round(O).astype(np.uint8), 'RGBA').save(out, quality=55, alpha_quality=50, method=6); print(os.path.getsize(out) // 1024, 'KB')
