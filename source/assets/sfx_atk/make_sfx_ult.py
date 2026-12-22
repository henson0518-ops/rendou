# 奥义的大音效（第三版）：用户选的方向 = 「电影重击」的打击感 + 「动漫冲击」的声音
#   打中那一下：真枪声放慢（一个干净的起音，又厚又长）；停顿时：一声铁砧的长鸣悬在那里；停顿结束：大鼓 + 锣 + 镲一起炸开
#   前面的拳故意轻一点，最后砸下来才显得重；大招前先往里吸、全静一下再打
#   第二版的教训：层太多互相糊，尾巴 60 毫秒就没了，砸地在手机喇叭上和普通一拳一样响
# 素材全部来自 BigSoundBank（CC0，可商用、免署名），mp3 在 https://bigsoundbank.com/UPLOAD/mp3/编号.mp3：
#   枪声 0397 0437 0438 2854；门 1339 1501；拳 0444 2463 2465 2466；鼓 2333 2338 2340 2341；锣 1485；镲 2311 2312 2313；铁砧 3590
#   落石 1022；远处爆炸 1023；火 0930 1340；雷 3115 3180；电 0950 1252；挥动 1795
# 用法：BSB_DIR=素材文件夹 python3 make_sfx_ult.py 输出文件夹 → mp3（44.1kHz 立体声 96kbps），并写回 ../sfx_atk.json 的 ult_*
# 顿帧时长写死在 STOP 里，要和 03g_ult_red.js / 03h_ult_gold.js 的一致
import sys, os, json, base64, subprocess, numpy as np
from scipy.signal import butter, sosfilt
from scipy.ndimage import maximum_filter1d
SR = 44100; D = os.environ.get('BSB_DIR', '/tmp/bsb_dl'); OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); _c = {}
STOP = dict(up=32, land=44, bolt=28, gland=44); f = 1 / 60
def L(i):
    if i not in _c: _c[i] = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{D}/{i}.mp3', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'], capture_output=True).stdout, np.float32).reshape(-1, 2).astype(float)
    return _c[i]
def nm(y,p=1.):return y*(p/(np.abs(y).max()+1e-9))
def hit(i,t,d,r=1.,fo=.05,th=.3):   # 从 t 附近的那一下起音开始取 d 秒（变速后长度）
    x=L(i);a=max(0,int((t-.06)*SR));y=x[a:a+int((d*(r if not callable(r) else 2)+.12)*SR)];e=np.abs(y).max(1);n0=int(.25*SR);k=int(np.argmax(e>th*e[:n0+1].max()));y=y[max(0,k-40):]
    if callable(r):
        idx=[];p=0.
        while p<len(y)-1 and len(idx)<d*SR:idx.append(p);p+=r(len(idx)/SR)
        idx=np.array(idx)
    else:idx=np.arange(0,len(y)-1,r)[:int(d*SR)]
    y=np.stack([np.interp(idx,np.arange(len(y)),y[:,c]) for c in(0,1)],1);n=min(len(y),int(fo*SR));y[-n:]*=(np.linspace(1,0,n)**1.5)[:,None];return nm(y)
def F(y,t,f,o=2):return sosfilt(butter(o,f,t,fs=SR,output='sos'),y,axis=0)
def comp(y,thr=-24,ratio=4,rel=.12):   # 压缩：把尾巴和身体提起来，听着更厚
    e=maximum_filter1d(np.abs(y).max(1),int(.004*SR));k=np.exp(-1/(rel*SR));o=np.empty_like(e);v=0.
    for i,q in enumerate(e):v=q if q>v else v*k+q*(1-k);o[i]=v
    db=20*np.log10(o+1e-6);g=np.where(db>thr,(thr-db)*(1-1/ratio),0);return nm(y*(10**(g/20))[:,None])
def sat(y,g):return np.tanh(nm(y)*g)/np.tanh(g)
class M:
    def __init__(s,d):s.b=np.zeros((int(d*SR),2))
    def a(s,y,t,g):
        i=int(t*SR);n=min(len(y),len(s.b)-i)
        if n>0:s.b[i:i+n]+=y[:n]*g
        return s
def up(y,a,b,p=1.5):return y*(a+(b-a)*np.linspace(0,1,len(y))**p)[:,None]
def dec(y,t):return y*np.exp(-np.arange(len(y))/(t*SR))[:,None]
def cut(y,d):n=int(d*SR);y=y.copy();y[-n:]=0;return y
f=1/60;UP,LAND=32*f,44*f
fire = lambda d, t=8.: nm(L('0930')[int(t*SR):int((t+d)*SR)])
arc = lambda d, t=3.: nm(F(L('0950')[int(t*SR):int((t+d)*SR)], 'hp', 250))
def sweep(x, d, r0, r1, p=2):   # 变速扫上去 / 扫下来
    i = np.cumsum(r0 + (r1 - r0) * np.linspace(0, 1, int(d*SR)) ** p); i = i[i < len(x) - 1]; return np.stack([np.interp(i, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def snap(d=.2): return hit('1252', 1.68, d, 1., .08)
ring = lambda r, t, d=1.5: dec(F(hit('3590', 2.3, d, r, .2), 'hp', 700), t)   # 停顿时悬着的金属长鸣
drum = lambda i, lo, hi, t, d, g: sat(hit(i, .1, d, lambda u: lo + hi * np.exp(-u / t)), g)   # 大鼓：打下去音高往下掉
B = {}
PU = [.21, 1.16, 2.23]
# ---- 隆帝 ----
for i in range(3):   # 贴身重拳：门的闷响当身体，鼓给一点“咚”
    m = M(.42); m.a(comp(hit('1501', .21, .4, .8 + .05 * i)), 0, 1.); m.a(F(hit(['2463', '2465', '2466'][i], .12, .2, .8), 'hp', 500), 0, .55); m.a(drum('2333', .75, 1.1, .03, .3, 4), 0, .6); B[f'rp{i}'] = (m.b, 1.8, .62)
m = M(1.); m.a(comp(hit('0397', 1.02, .9, .95, .5), -30, 6, .2), 0, 1.); m.a(drum('2338', .6, 1.3, .04, .9, 3), 0, .75); m.a(dec(hit('2311', .04, .9), .25), 0, .25); B['rx0'] = (m.b, 2., .85)
d = 19 * f; y = dec(hit('2312', .05, .5, 1.2), .12)[::-1]; m = M(d); m.a(cut(y[-int(d*SR):], .055), 0, 1.); m.a(cut(up(sweep(fire(1.4), d, .7, 3.), .05, 1), .055), 0, .6); B['rc0'] = (m.b, 1.3, .6)
t = STOP['up'] * f; m = M(2.6); m.a(comp(hit('0397', 1.02, 1.6, .72, .8), -28, 5, .2), 0, 1.); m.a(drum('2341', .5, 1.4, .05, 1., 4), 0, .6); m.a(ring(1.3, .6, 1.2), .004, .5)
m.a(drum('2341', .6, .5, .05, 1.2, 4), t, .9); m.a(dec(hit('2313', .07, 1.5, .9), .45), t, .5); m.a(F(hit('1340', .22, 1.4, .85, .5), 'hp', 150), t, .8); B['r10'] = (m.b, 2.3, 1.)
g, d = 48 * f, 64 * f; y = hit('1485', .09, 1.3, .8, .05); m = M(d); m.a(cut(up(y[::-1][-int(d*SR):], .1, 1, 1.5), .07), 0, 1.); m.a(cut(up(fire(d), .05, .8, 2), .07), 0, .8); B['r20'] = (m.b, 1.4, .6)
t = STOP['land'] * f; m = M(4.6); m.a(comp(hit('0437', .03, 1.6, .55, .8), -30, 6, .3), 0, 1.); m.a(hit('0438', .03, .5, .75, .3), 0, .8); m.a(drum('2340', .5, 1.5, .05, 1., 3), 0, .8); m.a(ring(.9, 1., 1.6), .006, .6)
m.a(drum('2341', .36, .9, .07, 3., 7), t, 1.2); m.a(comp(hit('0397', 1.02, 2.4, .5, 1.4), -30, 6, .4), t, 1.4); m.a(comp(hit('1485', .09, 3.4, .55, 1.5), -28, 4, .3), t, .6); m.a(dec(hit('2313', .07, 3., .75, 1.), .8), t, .6); m.a(comp(hit('1023', .1, 3.2, .75, 1.2), -30, 5, .4), t + .03, .5); m.a(hit('1022', 4.67, 2.6, .8, 1.), t + .4, .15); B['r30'] = (m.b, 2.4, 1.)
# ---- 安皇（同一套骨架，颜色换成电和雷）----
m = M(.6); m.a(comp(hit('1501', .21, .55, .62)), 0, 1.); m.a(drum('2338', .6, 1.2, .04, .5, 3), 0, .7); m.a(F(hit('2465', .12, .2, .75), 'hp', 500), 0, .5); m.a(F(snap(), 'hp', 1200), .01, .35); B['gp0'] = (m.b, 2., .8)
m = M(1.5); m.a(comp(hit('2854', .07, 1., .65, .4)), 0, 1.); m.a(drum('2340', .55, 1.2, .05, .8, 3), 0, .7); m.a(nm(up(sweep(fire(2.), 1.2, .6, 1.8), 1, .15, .7)), .05, .45); m.a(hit('1795', .5, 1., .55, .3), .04, .5); B['g10'] = (m.b, 2., .85)
d = 18 * f; y = dec(hit('2312', .05, .5, 1.1), .12)[::-1]; m = M(d); m.a(cut(y[-int(d*SR):], .055), 0, 1.); m.a(cut(up(sweep(arc(1.4), d, .7, 2.6), .08, 1), .055), 0, .7); B['gc0'] = (m.b, 1.3, .6)
t = STOP['bolt'] * f; m = M(2.9); m.a(comp(hit('0438', .03, .9, .7, .4), -28, 5, .2), 0, 1.); m.a(snap(), 0, .6); m.a(drum('2341', .5, 1.4, .05, 1., 4), 0, .6); m.a(ring(1.45, .6, 1.2), .004, .5); m.a(comp(nm(hit('3180', .1, 2.2, 1., .9))), t, 1.); m.a(drum('2341', .6, .5, .05, 1.1, 4), t, .7); m.a(dec(hit('2313', .07, 1.4), .4), t, .35); B['g20'] = (m.b, 2.3, 1.)
d = 24 * f; y = hit('1485', .09, .9, 1.1, .05); m = M(d); m.a(cut(up(y[::-1][-int(d*SR):], .15, 1, 1.4), .06), 0, .9); m.a(cut(up(sweep(arc(1.8), d, .8, 2.4), .3, 1), .06), 0, .7); m.a(cut(up(sweep(fire(1.8), d, 2.4, 1.), .2, 1), .06), 0, .5); B['g30'] = (m.b, 1.4, .6)
t = STOP['gland'] * f; m = M(4.8); m.a(comp(hit('0437', .03, 1.6, .55, .8), -30, 6, .3), 0, 1.); m.a(hit('0438', .03, .5, .75, .3), 0, .8); m.a(snap(), 0, .5); m.a(drum('2340', .5, 1.5, .05, 1., 3), 0, .8); m.a(ring(1., 1., 1.6), .006, .6)
m.a(drum('2341', .36, .9, .07, 3., 7), t, 1.2); m.a(comp(hit('3115', 1.38, 3.6, .9, 1.3), -30, 5, .4), t, 1.4); m.a(comp(hit('1485', .09, 3.4, .55, 1.5), -28, 4, .3), t, .55); m.a(dec(hit('2313', .07, 3., .75, 1.), .8), t, .5); m.a(dec(arc(1.6), .5), t + .25, .15); B['g40'] = (m.b, 2.4, 1.)
J = {}
for k, (b, g, lv) in B.items():
    y = F(b, 'hp', 32); y = np.tanh(nm(y) * g) / np.tanh(g); n = int(.01 * SR); y[-n:] *= np.linspace(1, 0, n)[:, None]; p = f'{OUT}/ult_{k}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '96k', '-map_metadata', '-1', p], input=(y * lv * .96).astype('<f4').tobytes(), check=True)
    J.setdefault('ult_' + k[:-1], []).append('data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode())
p = os.path.join(HERE, '../sfx_atk.json'); S = {k: v for k, v in json.load(open(p)).items() if not k.startswith('ult_')}; S.update(J); json.dump(S, open(p, 'w'))
