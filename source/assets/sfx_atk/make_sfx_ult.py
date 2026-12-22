# 奥义的大音效（第三版）：用户选的方向 = 「电影重击」的打击感 + 「动漫冲击」的声音
#   打中那一下：真枪声放慢（一个干净的起音，又厚又长）；停顿时：一声铁砧的长鸣悬在那里；停顿结束：大鼓 + 锣 + 镲一起炸开
#   前面的拳故意轻一点，最后砸下来才显得重；大招前先往里吸、全静一下再打
#   第二版的教训：层太多互相糊，尾巴 60 毫秒就没了，砸地在手机喇叭上和普通一拳一样响
# 素材全部来自 BigSoundBank（CC0，可商用、免署名），mp3 在 https://bigsoundbank.com/UPLOAD/mp3/编号.mp3：
#   枪声 0397 0437 0438 2854；门 1339 1501；拳 0444 2463 2465 2466；鼓 2333 2338 2340 2341；锣 1485；镲 2311 2312 2313；铁砧 3590
#   落石 1022；远处爆炸 1023；火 0930 1340；雷 3115 3180 3182；电 0550 0950 1252；大钟 0135；长鸣 1109 1110
# 用法：BSB_DIR=素材文件夹 python3 make_sfx_ult.py 输出文件夹 → mp3（44.1kHz 立体声 96kbps），并写回 ../sfx_atk.json 的 ult_*
# 顿帧时长写死在 STOP 里，要和 03g_ult_red.js / 03h_ult_gold.js 的一致
import sys, os, json, base64, subprocess, numpy as np
from scipy.signal import butter, sosfilt
from scipy.ndimage import maximum_filter1d
SR = 44100; D = os.environ.get('BSB_DIR', '/tmp/bsb_dl'); OUT = sys.argv[1]; HERE = os.path.dirname(os.path.abspath(__file__)); _c = {}
STOP = dict(up=32, land=44, bolt=28, gland=28, final=42); f = 1 / 60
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
# ---- 安皇（用户选的「天雷撕裂 + 神钟降临」合成：起音和停顿里是雷电撕开空气，放开以后的余音是大钟）----
R=np.random.default_rng(5)
SN=[hit('1252',t,.2,1.,.08) for t in (.12,1.68,3.24,4.8,6.36,7.92)]+[hit('0550',t,.12,1.,.05) for t in (.03,.53,1.12,1.83)]
def tear(d,dens=90,fall=.3,r=.8,lo=700):   # 闪电撕开空气：几十下真放电的“啪”密密地挤在一起，越往后越疏、越低
    m=M(d+.3);t=0.
    while t<d:
        x=SN[int(R.integers(len(SN)))];q=r*R.uniform(.7,1.4)*(1-.35*t/d);i=np.arange(0,len(x)-1,q);y=np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1);p=R.uniform(-.7,.7)
        m.a(y*[1-p*.6,1+p*.6],t,R.uniform(.3,1)*np.exp(-t/fall));t+=R.exponential(1/(dens*np.exp(-t/fall)+6))
    return sat(comp(F(m.b[:int(d*SR)],'hp',lo),-30,5,.04),3.5)*.8
def thun(i,t,d,r=1.):   # 真雷声本来闷在低频，手机喇叭放不出来：压出 300～1500Hz 的泛音
    y=hit(i,t,d,r,d*.4);return nm(comp(y,-28,5,.3)*.7+F(sat(F(y,'hp',90),9),'bp',[300,2200],1)*.8)
def tail(y,n):return y[::-1][-int(n*SR):]
bell=lambda r,d,fo=.6:hit('0135',2.02,d,r,fo)   # 真的教堂大钟，放慢就更沉
MO,CH,DV,GH=46*f,18*f,14*f,40*f;BO,LL,GL=STOP['bolt']*f,STOP['gland']*f,STOP['final']*f
gun=lambda:comp(hit('0437',.03,1.6,.55,.8),-30,6,.3)
def base(m,n=1.):m.a(gun(),0,1.);m.a(hit('0438',.03,.5,.75,.3),0,.8);m.a(drum('2340',.5,1.5,.05,1.,3),0,.8);return m
def top(m):base(m);m.a(comp(F(hit('0438',.03,.7,.95,.4),'hp',250),-30,6,.15),0,1.1);m.a(comp(F(hit('0397',1.02,1.,.8,.5),'hp',300),-30,6,.2),0,.9);m.a(tear(.3,320,.09,.9),0,.9);return m   # 最后那道天罚雷：起音再叠两声枪和一片放电，全场最响
def slam(m):m.a(comp(hit('0438',.03,.6,.62,.3),-28,5,.15),0,1.);m.a(comp(hit('1501',.21,.5,.6)),0,.7);m.a(drum('2338',.5,1.4,.04,.8,4),0,.9);m.a(F(hit('1022',4.67,.8,.9,.4),'hp',300),.05,.22);return m   # 抡人砸地：枪声放慢的脆＋门的闷＋鼓往下掉＋碎石
m=M(.6);m.a(comp(hit('1501',.21,.55,.62)),0,1.);m.a(drum('2338',.6,1.2,.04,.5,3),0,.7);m.a(F(hit('2465',.12,.2,.75),'hp',500),0,.5);m.a(tear(.22,120,.07),.01,.5);B['gp0']=(m.b,2.,.8)
m=M(1.5);m.a(comp(hit('2854',.07,1.,.65,.4)),0,1.);m.a(drum('2340',.55,1.2,.05,.8,3),0,.7);m.a(nm(up(sweep(fire(2.),1.2,.6,1.8),1,.15,.7)),.05,.4);m.a(tear(.5,100,.12),0,.45);B['g10']=(m.b,2.,.85)
m=slam(M(1.3));m.a(tear(.45,240,.12,.8,600),0,.8);m.a(bell(1.5,1.2,.7),0,.4);B['gs0']=(m.b,2.2,.8)   # 抡人砸地
m=M(1.3);m.a(tear(.35,300,.09,1.),0,1.2);m.a(hit('0438',.03,.4,.9,.2),0,.6);m.a(thun('3182',1.,1.,1.1),.03,.5);m.a(bell(1.8,1.2,.8),0,.5);B['gb0']=(m.b,2.2,.6)   # 月亮前的两道雷
b=nm(L('1109')[int(12*SR):int(14*SR)]);m=M(MO+.9);m.a(up(b[:int(MO*SR)],.05,1,1.2),0,.7);m.a(hit('1110',.09,MO+.8,1.,.5),.12,.6);m.a(up(thun('3182',1.,MO,1.),.3,1),0,.35);B['gm0']=(m.b,1.3,.42)   # 见到月亮
m=M(CH);m.a(cut(up(tear(CH,140,9.,1.2),.15,1,1.5),.05),0,1.);m.a(cut(tail(dec(bell(1.,.6),.12),CH),.05),0,.8);B['gc0']=(m.b,1.5,.62)   # 往里吸
m=M(3.2);m.a(tear(.9,260,.2),0,1.1);m.a(hit('0438',.03,.8,.8,.4),0,1.);m.a(drum('2341',.5,1.4,.05,1.,4),0,.7);m.a(bell(.8,2.8,1.4),0,.75);m.a(tear(1.,200,.3,.6,500),BO,.8);m.a(thun('3180',.7,2.2),BO,.8);m.a(bell(1.2,2.,1.),BO,.5);B['g20']=(m.b,2.5,1.)   # 引雷上身
m=M(DV);m.a(cut(up(tear(DV,170,9.,.9),.3,1),.06),0,1.);m.a(cut(up(tail(hit('1485',.09,.9,1.1,.05),DV),.15,1,1.4),.06),0,.7);m.a(cut(tail(dec(bell(.8,.8),.2),DV),.06),0,.6);B['g30']=(m.b,1.5,.48)   # 化成闪电往下劈
m=base(M(2.2),.9);m.a(tear(LL,220,.3,.8,600),0,.75);m.a(hit('1110',.09,1.2,1.,.4),.01,.4);m.a(tear(.6,260,.18,.7,500),LL,.9);m.a(drum('2341',.42,1.,.06,1.4,6),LL,.9);m.a(bell(.9,1.7,.9),LL,.9);B['g40']=(m.b,2.3,.9)   # 劈到地面
m=M(GH);m.a(cut(up(tear(GH,120,9.,1.1),.06,1,2.2),.09),0,.9);m.a(cut(up(tail(hit('1485',.09,1.2,.9,.05),GH),.06,1,2.),.09),0,.8);m.a(cut(up(tail(dec(bell(1.,1.2),.3),GH),.3,1),.09),0,.7);B['gh0']=(m.b,1.5,.58)   # 举手：越来越密，最后全静一下
m=top(M(5.2));m.a(tear(GL,200,.35,.7,600),0,.8);m.a(hit('1110',.09,1.6,.9,.5),.01,.6)   # 天罚雷：三次撕裂，第一次带着最沉的钟
for j,(t,q) in enumerate([(0,1.4),(.17,1.),(.4,1.2)]):m.a(tear(.5+.4*j,280,.16+.1*j,.8-.12*j,500),GL+t,q);m.a(hit('0438',.03,.5,.8-.1*j,.3),GL+t,.6*q)
m.a(drum('2341',.36,.9,.07,3.,7),GL,1.1);m.a(bell(.5,4.2,2.),GL,1.4);m.a(bell(.75,3.6,1.6),GL,.7);m.a(thun('3115',1.38,3.4,.9),GL+.4,.7);B['g50']=(m.b,3.1,1.)
J = {}
for k, (b, g, lv) in B.items():
    y = F(b, 'hp', 32); y = np.tanh(nm(y) * g) / np.tanh(g); n = int(.01 * SR); y[-n:] *= np.linspace(1, 0, n)[:, None]; p = f'{OUT}/ult_{k}.mp3'
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-i', '-', '-b:a', '96k', '-map_metadata', '-1', p], input=(y * lv * .96).astype('<f4').tobytes(), check=True)
    J.setdefault('ult_' + k[:-1], []).append('data:audio/mpeg;base64,' + base64.b64encode(open(p, 'rb').read()).decode())
p = os.path.join(HERE, '../sfx_atk.json'); S = {k: v for k, v in json.load(open(p)).items() if not k.startswith('ult_')}; S.update(J); json.dump(S, open(p, 'w'))
