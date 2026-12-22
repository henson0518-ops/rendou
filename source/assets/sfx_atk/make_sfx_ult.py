# 奥义的大音效：同样全部用 BigSoundBank 的 CC0 真实录音拼（素材说明和工具函数见 make_sfx_atk.py）
#   另外用到：1023 远处爆炸、1806 / 1807 / 1808 近处爆炸、3180 / 3115 / 3179 真雷声
# 用法：BSB_DIR=素材文件夹 python3 make_sfx_ult.py 输出文件夹 → wav，再转 32kHz 立体声 mp3，加进 ../sfx_atk.json 的 ult_* 里
import sys, os, runpy, numpy as np
OUT = sys.argv[1]; sys.argv = ['make_sfx_atk.py', OUT, '7', '']
os.makedirs(OUT, exist_ok=True)
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'make_sfx_atk.py')).read().split("KINDS = [")[0]
exec(src)
def wav(y, f):
    import subprocess
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', f], input=np.clip(y, -1, 1).astype('<f4').tobytes(), check=True)
def ramp(y, a, b, p=1.0):
    return y * (a + (b - a) * np.linspace(0, 1, len(y)) ** p)[:, None]
def low(y, f): return norm(biquad(biquad(y, 'lp', f), 'lp', f))
def boom(r, dur):   # 近处爆炸放慢：又低又沉的主体
    return norm(rate(np.concatenate([seg('1806', 0, 0.74, 0.001, 0.3), np.zeros((int(SR*0.1), 2))]), r)[:int(dur*SR)])
S = {}
# 隆帝：上勾打上天（拳到 + 火柱轰地冲上去）
m = Mix(1.7); m.add(punch(), 0, 1.0); m.add(whoomp(0.9), 0.0, 0.9); m.add(norm(rate(whoomp(1.2), 0.7)), 0.03, 0.7)
j = norm(rate(jet(2.2), lambda t: 0.8 + 1.1*min(1, t/1.0))); m.add(pan(envel(j[:int(1.5*SR)], 0.05, 0.5, 0.35), 0), 0.04, 0.55); m.add(crackle(1.3), 0.2, 0.5); S['ult_r1'] = m.out(0.4)
# 隆帝：太阳越烧越大（从一点火苗涨到满耳朵的火），最后俯冲的呼啸
m = Mix(1.15); a = norm(rate(whoomp(1.6), 0.62)); m.add(ramp(a[:int(1.1*SR)], 0.15, 1, 1.4), 0, 0.75)
m.add(ramp(jet(1.1), 0.1, 1, 1.8), 0, 0.75); m.add(ramp(crackle(1.1), 0.5, 1), 0, 0.6); m.add(ramp(norm(rate(whoomp(1.0), lambda t: 0.6 + 0.9*min(1, t/0.6)))[:int(0.45*SR)], 0.2, 1, 2), 0.7, 0.8); S['ult_r2'] = m.out(0.05)
# 隆帝：砸地大爆炸 + 长长的隆隆声和落下来的火
m = Mix(3.6); m.add(norm(seg('1807', 0, 0.26, 0.0005, 0.1)), 0, 0.8); m.add(boom(0.55, 1.5), 0.0, 1.0); m.add(low(boom(0.34, 2.4), 150), 0.02, 1.0); m.add(punch(), 0, 0.8)
m.add(whoomp(1.4), 0.03, 0.8); m.add(norm(rate(whoomp(2.0), 0.55)), 0.08, 0.75); far = norm(rate(seg('1023', 0.1, 3.0, 0.02, 0.8), 0.8)); m.add(far, 0.1, 0.6)
cr = crackle(3.2); m.add(envel(cr, 0.15, 1.3, 0.5), 0.25, 0.65); S['ult_r3'] = m.out(1.2)
# 安皇：蹬地起跳冲上云（闷响 + 长风声）
m = Mix(1.2); m.add(punch(), 0, 0.9); m.add(boom(0.75, 0.7), 0, 0.5); m.add(snap(), 0.02, 0.35)
for k, (at, r) in enumerate([(0.02, 0.62), (0.25, 0.5), (0.5, 0.45)]): m.add(pan(norm(rate(whoosh(False), r)), (-1)**k*0.3), at, 0.6 - 0.12*k)
S['ult_g1'] = m.out(0.4)
# 安皇：天雷劈到身上（炸耳的一下 + 雷滚过去）
m = Mix(2.0); m.add(snap(), 0, 0.7); m.add(shock(0.5), 0.0, 0.7); m.add(norm(seg('3180', 0.1, 2.0, 0.001, 0.8)), 0.0, 1.0); m.add(weld(0.6), 0.1, 0.35); S['ult_g2'] = m.out(0.7)
# 安皇：带着雷柱旋转下坠（电弧越来越密越来越高）
m = Mix(0.75); m.add(ramp(norm(rate(weld(1.2), lambda t: 0.8 + 1.4*min(1, t/0.45)))[:int(0.6*SR)], 0.4, 1), 0, 0.8); m.add(ramp(norm(rate(jet(1.0), lambda t: 0.8 + 1.2*min(1, t/0.45)))[:int(0.6*SR)], 0.2, 1, 1.5), 0, 0.5); m.add(pan(norm(rate(whoosh(False), 0.9)), lambda t: np.sin(t*24)*0.7), 0.05, 0.5); m.add(ramp(hum(0.6, 1.1), 0.2, 1), 0, 0.4); S['ult_g3'] = m.out(0.06)
# 安皇：砸地，最大的一声雷 + 地里的低频 + 残电
m = Mix(3.9); m.add(norm(seg('1807', 0, 0.26, 0.0005, 0.1)), 0, 0.7); m.add(punch(), 0, 0.9); m.add(shock(0.6), 0, 0.6); m.add(snap(), 0.01, 0.6); m.add(low(boom(0.36, 2.2), 150), 0, 1.0); m.add(boom(0.6, 1.2), 0, 0.6)
m.add(norm(seg('3115', 1.38, 3.8, 0.001, 1.2)), 0.0, 1.0); w = weld(2.2); m.add(envel(w, 0.1, 0.7, 0.3), 0.35, 0.3); S['ult_g4'] = m.out(1.3)
for k, y in S.items(): wav(y, f'{OUT}/{k}.wav')
