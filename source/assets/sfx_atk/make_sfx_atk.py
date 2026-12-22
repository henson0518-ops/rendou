# 用 BigSoundBank（https://bigsoundbank.com）的真实录音拼出 16 种平A / 技能属性音效（每种 2 份）。
# 素材全部是 CC0（公有领域，可商用、不用署名），每个素材页面都写着 "CC0 (public domain): Free and royalty-free"。
# 用到的素材编号（mp3 在 https://bigsoundbank.com/UPLOAD/mp3/编号.mp3）：
#   火：1340 / 1341 汽油起火（“轰”）、0987 大火噼啪、0930 喷灯（点火 + 火柱）、0057 燃气灶打火、1694 / 1695 淬火的“滋”
#   电：0952 短焊（起弧）、0950 长焊（持续电弧）、1252 电网放电（“啪”）、0134 电击、2118 霓虹灯 / 变压器嗡嗡、0086 变压器
#   打击：0806 / 2460 / 2461 / 2468 拳击（只取 280Hz 以下的低频当打击底）、1795～1802 挥动风声、2962 鞭子
# 用法：先把上面的素材下载到一个文件夹，python3 make_sfx_atk.py 输出文件夹 [随机种子]，
# 再把输出的 wav 响度调到约 -15 LUFS（ffmpeg volume + alimiter 0.89），转成 32kHz 立体声 48kbps mp3 放进这个文件夹（rj0.mp3、rj1.mp3 …），
# 最后重新生成 ../sfx_atk.json：{种类: [两份 mp3 的 data URI]}。随机种子不同，挑到的素材片段也不同。
import numpy as np, subprocess, sys, os, json, math
SR = 44100; SRC = os.environ.get('BSB_DIR', '/tmp/bsb_dl'); OUT = sys.argv[1] if len(sys.argv) > 1 else '/tmp/realsfx'
os.makedirs(OUT, exist_ok=True)
_cache = {}
def load(id_):
    if id_ not in _cache:
        raw = subprocess.run(['ffmpeg','-v','error','-i',f'{SRC}/{id_}.mp3','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout
        _cache[id_] = np.frombuffer(raw, dtype=np.float32).reshape(-1,2).astype(np.float64)
    return _cache[id_]
def seg(id_, t0, dur, fi=0.004, fo=0.03):
    x = load(id_); a = int(t0*SR); b = min(len(x), a+int(dur*SR)); y = x[a:b].copy()
    n = len(y); fi_n = max(1,int(fi*SR)); fo_n = max(1,int(fo*SR))
    y[:fi_n] *= np.linspace(0,1,fi_n)[:,None]; y[-fo_n:] *= np.linspace(1,0,min(fo_n,n))[:,None]
    return y
def norm(y, to=1.0):
    p = np.abs(y).max(); return y*(to/p) if p > 0 else y
def rate(y, r):   # 变速（同时变调）；r 可以是常数或随时间的函数（多普勒）
    n = len(y)
    if callable(r):
        t = np.zeros(n); acc = 0.0
        out_idx = []
        while acc < n-1 and len(out_idx) < n*3: out_idx.append(acc); acc += r(len(out_idx)/SR)
        idx = np.array(out_idx)
    else:
        idx = np.arange(0, n-1, r)
    return np.stack([np.interp(idx, np.arange(n), y[:,c]) for c in range(2)], 1)
def biquad(y, typ, f, q=0.707):
    w = 2*math.pi*f/SR; cs = math.cos(w); al = math.sin(w)/(2*q); a0 = 1+al
    if typ == 'lp': b = [(1-cs)/2, 1-cs, (1-cs)/2]
    elif typ == 'hp': b = [(1+cs)/2, -(1+cs), (1+cs)/2]
    else: b = [al, 0, -al]
    b = [v/a0 for v in b]; a1 = -2*cs/a0; a2 = (1-al)/a0
    out = np.zeros_like(y)
    for c in range(y.shape[1]):
        x = y[:,c]; o = out[:,c]; x1=x2=y1=y2=0.0
        for i in range(len(x)):
            v = b[0]*x[i]+b[1]*x1+b[2]*x2-a1*y1-a2*y2; x2=x1; x1=x[i]; y2=y1; y1=v; o[i]=v
    return out
def pan(y, p):   # p 常数或随时间的函数，-1 左 1 右；先合成单声道再摆位置
    m = y.mean(1); n = len(m); t = np.arange(n)/SR
    pp = np.vectorize(p)(t) if callable(p) else np.full(n, p)
    return np.stack([m*np.cos((pp+1)*math.pi/4), m*np.sin((pp+1)*math.pi/4)], 1)*1.41
def envel(y, att, dec, hold=0.0):
    n = len(y); t = np.arange(n)/SR
    e = np.where(t < att, t/max(att,1e-4), np.where(t < att+hold, 1.0, np.exp(-(t-att-hold)/dec)))
    return y*e[:,None]
class Mix:
    def __init__(s, L): s.b = np.zeros((int(L*SR),2))
    def add(s, y, at, g):
        a = int(at*SR); b = min(len(s.b), a+len(y))
        if b > a: s.b[a:b] += y[:b-a]*g
        return s
    def out(s, fade=0.04):
        y = s.b; n = int(fade*SR); y[-n:] *= np.linspace(1,0,n)[:,None]
        y = np.tanh(y*1.1); return norm(y, 0.93)
R = np.random.default_rng(int(sys.argv[2]) if len(sys.argv) > 2 else 7)
def rr(a, b): return a + (b-a)*R.random()
def pick(lst): return lst[int(R.random()*len(lst))]
# —— 常用素材片段 ——
WH_S = [('1797',0.18,0.32),('1799',0.12,0.34),('1802',0.05,0.3),('1798',0.15,0.3)]          # 短挥拳风
WH_L = [('1795',0.2,0.6),('1800',0.2,0.6),('1796',0.15,0.7),('1801',0.3,0.45)]              # 长一点的挥动
def whoosh(short=True):
    i, t, d = pick(WH_S if short else WH_L); return norm(seg(i, t, d, 0.002, 0.06))
def punch(low=True):  # 真拳头的低频“咚”：只留 300Hz 以下，打击感的底
    i, t = pick([('2460',0.08),('2461',0.07),('2468',0.09),('0806',1.1),('0806',2.17),('0806',3.2)])
    y = norm(seg(i, t, 0.35, 0.001, 0.12)); return norm(biquad(biquad(y,'lp',280),'lp',280)) if low else y
def whoomp(dur=0.9, t_off=0.0):   # 汽油点着的“轰”
    i, t = pick([('1340',0.22),('1341',0.54)])
    return norm(seg(i, t + t_off, dur, 0.003, 0.25))
def crackle(dur):   # 大火的噼啪：从一大段里随机取一截，去掉低频只留噼啪
    t = rr(0.7, 30); y = seg('0987', t, dur, 0.01, 0.1); return norm(biquad(y,'hp',900))
def jet(dur):       # 喷灯火柱
    t = rr(4.0, 30); return norm(seg('0930', t, dur, 0.02, 0.08))
def sizzle(dur):    # 淬火的“滋”
    i = pick(['1694','1695']); return norm(seg(i, rr(0.05, 0.25), dur, 0.005, 0.12))
def snap():         # 电网放电的“啪”
    t = pick([0.12,1.68,3.24,4.8,6.36,7.92]) - 0.01; return norm(seg('1252', t, 0.22, 0.0005, 0.08))
def weld(dur, burst=False):   # 电焊：burst 取起弧那一下，否则取持续的电弧噼啪
    if burst: t = pick([2.98,5.52,8.54,7.96]) - 0.01
    else: t = rr(0.6, 18)
    src = '0952' if burst else '0950'; return norm(biquad(seg(src, t, dur, 0.002, 0.05),'hp',250))
def shock(dur):     # 电击
    t = pick([1.62,4.24,9.54,10.92,11.76]) - 0.01; return norm(seg('0134', t, dur, 0.001, 0.1))
def hum(dur, r=1.0):  # 变压器 / 霓虹灯的嗡嗡
    y = seg('2118', rr(0.5, 8), dur/ r + 0.05, 0.02, 0.08); y = rate(y, r) if r != 1 else y; return norm(y[:int(dur*SR)])
def clunk():        # 变压器的“咚”
    t = pick([0.05,0.5,1.36,2.08]); return norm(seg('0086', t, 0.3, 0.002, 0.12))
def build(kind):
    p0 = rr(-0.25, 0.25)
    if kind == 'rj':   # 火刺拳：挥拳风 + 火一扑 + 两三颗火星
        m = Mix(0.42); m.add(pan(whoosh(), p0), 0, 0.55)
        f = norm(biquad(rate(whoomp(0.45), rr(1.25,1.45)),'hp',250)); m.add(pan(envel(f,0.005,0.08,0.02), p0), 0.03, 0.75)
        m.add(crackle(0.3), 0.06, 0.35); return m.out()
    if kind == 'rh':   # 火勾拳：长挥动 + 火从一边兜到另一边 + 闷拳底 + 余火
        d = pick([-1,1]); m = Mix(0.62); m.add(pan(whoosh(False), lambda t: d*(-0.7+2.8*min(1,t/0.5))), 0, 0.6)
        f = norm(rate(whoomp(0.6), rr(1.1,1.25))); m.add(pan(envel(f,0.01,0.12,0.05), lambda t: d*(-0.7+1.4*min(1,t/0.25))), 0.04, 0.8)
        m.add(pan(punch(),0), 0.1, 0.45); m.add(crackle(0.45), 0.14, 0.35); return m.out()
    if kind == 'ru':   # 火上勾 / 升龙：喷灯点火 + 火柱往上（越来越快变高） + 顶端一扑 + 火星
        m = Mix(0.8); ig = norm(seg('0930', rr(2.86,2.9), 0.5, 0.003, 0.1)); m.add(pan(ig, p0), 0, 0.6)
        f = norm(rate(whoomp(0.7), lambda t: 0.9 + 1.2*min(1, t/0.4))); m.add(pan(envel(f,0.01,0.18,0.12), p0), 0.03, 0.85)
        m.add(pan(whoosh(False), p0), 0.0, 0.4); m.add(pan(punch(),0), 0.04, 0.35); m.add(crackle(0.55), 0.2, 0.45); return m.out()
    if kind == 'rb':   # 炎·重拳 / 拳风：重拳底 + 汽油“轰” + 第二团火 + 火星雨
        m = Mix(0.95); m.add(pan(punch(),0), 0, 0.85); m.add(pan(whoosh(), p0), 0, 0.4)
        m.add(whoomp(0.85), 0.01, 0.95); m.add(norm(rate(whoomp(0.6, 0.05), 0.8)), 0.08, 0.4)
        m.add(crackle(0.7), 0.2, 0.45); return m.out()
    if kind == 'rr':   # 火拳突进：喷灯火柱被一下下的出拳切开，每段带一下风
        L = 0.7; m = Mix(L); j = jet(L); t = 0.0; gate = np.zeros(len(j))
        while t < L-0.12:
            d = rr(0.06, 0.085); a = int(t*SR); n = int(d*SR); gate[a:a+n] = np.maximum(gate[a:a+n], 0.25 + 0.75*np.exp(-np.arange(min(n,len(gate)-a))/(0.025*SR)))
            m.add(pan(norm(whoosh()[:int(0.12*SR)]), rr(-0.4,0.4)), t, 0.3); t += d
        m.add(pan(j*gate[:,None], lambda t: 0.25*math.sin(t*20)+p0), 0, 0.8); m.add(crackle(0.6), 0.05, 0.4); return m.out()
    if kind == 'rd':   # 流星火踵：喷灯火柱从高往低（多普勒）+ 长风声 + 火星
        m = Mix(0.7); j = norm(rate(jet(0.9), lambda t: 1.6 - 1.0*min(1, t/0.5))); m.add(pan(envel(j,0.06,0.2,0.25), lambda t: 0.6-1.2*min(1,t/0.5)), 0, 0.85)
        m.add(pan(whoosh(False), lambda t: 0.6-1.2*min(1,t/0.5)), 0, 0.5); m.add(crackle(0.55), 0.1, 0.4); return m.out()
    if kind == 'rm':   # 火焰地雷：燃气灶打火“嗒” + 一扑火 + 烧红的铁淬火“滋——”
        m = Mix(0.8); ig = norm(seg('0057', 2.2, 0.35, 0.001, 0.1)); m.add(pan(ig, p0), 0, 0.6)
        m.add(pan(sizzle(0.7), p0), 0.05, 0.75); m.add(crackle(0.5), 0.1, 0.25); return m.out()
    if kind == 'rx':   # 火焰命中：实打的“咚” + 一小团火 + 皮肤被烫的“滋”
        m = Mix(0.55); m.add(pan(punch(),0), 0, 0.8)
        f = norm(biquad(rate(whoomp(0.4), rr(1.3,1.5)),'hp',300)); m.add(pan(envel(f,0.003,0.07), p0), 0.01, 0.55)
        m.add(pan(sizzle(0.45), p0), 0.02, 0.5); m.add(crackle(0.4), 0.03, 0.3); return m.out()
    if kind == 'gj':   # 电掌：挥掌风 + 电网“啪” + 电焊起弧的一下滋
        m = Mix(0.42); m.add(pan(whoosh(), p0), 0, 0.45); m.add(pan(snap(), p0), 0.03, 0.85)
        m.add(pan(weld(0.18, True), p0), 0.035, 0.55); return m.out()
    if kind == 'gk':   # 电旋腿：长挥动 + 电弧绕一圈 + 中间两下“啪”
        d = pick([-1,1]); m = Mix(0.62); pz = lambda t: d*math.cos(t/0.45*math.pi)*0.8
        m.add(pan(whoosh(False), pz), 0, 0.6); m.add(pan(envel(weld(0.5),0.04,0.2,0.1), pz), 0.02, 0.7)
        m.add(pan(snap(), pz(0.12)), 0.12, 0.6); m.add(pan(snap(), pz(0.26)), 0.26, 0.45); return m.out()
    if kind == 'gg':   # 电摔：重拳底 + 变压器“咚” + 大电击 + 低沉的嗡嗡
        m = Mix(0.8); m.add(pan(punch(),0), 0, 0.7); m.add(pan(clunk(), p0), 0, 0.6)
        m.add(pan(shock(0.5), p0), 0.02, 0.8); m.add(pan(envel(hum(0.5, 0.7),0.02,0.18,0.08), 0), 0.02, 0.45); m.add(pan(snap(), -p0), 0.06, 0.4); return m.out()
    if kind == 'gs':   # 雷电突进：电弧越来越密（变速往上）+ 最后一下“啪”
        m = Mix(0.72); a = norm(rate(weld(0.6), lambda t: 0.8 + 1.0*min(1, t/0.45))); a = a*np.linspace(0.25,1,len(a))[:,None]
        m.add(pan(a, lambda t: p0 + 0.2*math.sin(t*25)), 0, 1.0); h = hum(0.5, 0.9); m.add(pan(h*np.linspace(0.1,1,len(h))[:,None], 0), 0, 0.45)
        m.add(pan(snap(), p0), 0.45, 0.5); m.add(pan(weld(0.2, True), p0), 0.46, 0.6); m.add(pan(punch(),0), 0.45, 0.4); return m.out()
    if kind == 'gw':   # 电鞭：真鞭子甩出去炸响 + 鞭梢放电 + 电弧沿鞭子跑回来
        m = Mix(0.75); w = norm(seg('2962', 0.32, 0.6, 0.01, 0.1)); m.add(pan(w, lambda t: -0.5+1.0*min(1,t/0.3)), 0, 0.55)
        m.add(pan(snap(), 0.5), 0.28, 0.45); m.add(pan(envel(weld(0.4),0.005,0.15,0.06), lambda t: 0.5-1.5*t), 0.29, 0.9); m.add(pan(whoosh(False), lambda t: -0.5+1.0*min(1,t/0.3)), 0, 0.45); return m.out()
    if kind == 'gl':   # 落雷：电焊蓄电 + 大电击叠电网“啪” + 低沉的雷（汽油轰压低）+ 电弧余响
        m = Mix(1.0); pre = weld(0.1); m.add(pan(pre*np.linspace(0.15,1,len(pre))[:,None], p0), 0, 0.45)
        m.add(pan(shock(0.6), p0), 0.08, 0.9); m.add(pan(snap(), -p0), 0.08, 0.8); m.add(pan(snap(), p0*0.5), 0.1, 0.6)
        th = norm(biquad(biquad(rate(whoomp(0.9), 0.6),'lp',180),'lp',180)); m.add(th, 0.09, 0.8); m.add(pan(punch(),0), 0.08, 0.5)
        m.add(pan(envel(weld(0.5),0.01,0.2,0.1), lambda t: math.sin(t*6)*0.6), 0.2, 0.35); return m.out()
    if kind == 'gb':   # 肌肉电流：重拳底 + 变压器“咚” + 压低的粗嗡嗡 + 零星电火花
        m = Mix(0.62); m.add(pan(punch(),0), 0, 0.75); m.add(pan(clunk(), p0), 0, 0.55)
        m.add(pan(envel(hum(0.55, 0.6),0.01,0.25,0.1), 0), 0, 0.6); m.add(pan(weld(0.3), -p0), 0.05, 0.3); m.add(pan(whoosh(), p0), 0, 0.35); return m.out()
    if kind == 'gx':   # 电击命中：实打的“咚” + 电网“啪” + 一小段电击余颤
        m = Mix(0.5); m.add(pan(punch(),0), 0, 0.8); m.add(pan(snap(), p0), 0.005, 0.8)
        m.add(pan(envel(shock(0.35),0.002,0.12), p0), 0.015, 0.5); return m.out()
KINDS = ['rj','rh','ru','rb','rr','rd','rm','rx','gj','gk','gg','gs','gw','gl','gb','gx']
def wav(y, f):
    y16 = (np.clip(y, -1, 1)*32767).astype('<i2'); n = len(y16); b = bytearray(44)
    import struct
    struct.pack_into('<4sI4s4sIHHIIHH4sI', b, 0, b'RIFF', 36+n*4, b'WAVE', b'fmt ', 16, 1, 2, SR, SR*4, 4, 16, b'data', n*4)
    open(f,'wb').write(bytes(b)+y16.tobytes())
for k in (sys.argv[3].split(',') if len(sys.argv) > 3 else KINDS):
    for v in range(2): wav(build(k), f'{OUT}/{k}{v}.wav')
print('ok')
