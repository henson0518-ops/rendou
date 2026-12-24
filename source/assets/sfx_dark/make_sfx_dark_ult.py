# 第三个角色奥义里的“细节”和巨眼（du_*）：python3 make_sfx_dark_ult.py → 同目录 du_*.mp3（build.py 会一起打包）。要 numpy、scipy、ffmpeg、fluidsynth
# 用户定的主次：响指、每一刀、大裂口、最后一刀、爆炸这几声主角是 ult_d*（make_sfx_dark.py），一点不碰；这里的只在空隙和尾巴里出现，主声音一响就让开。
# 例外是巨眼：睁开（open → wide）、瞪着的心跳（hb）、闭上（shut）是那一段的主角。
# 底料都是录音：sonic-pi-samples（CC0，apt 装 sonic-pi-samples）、仓库里的 CC0 录音（../sfx_ko 等）、FluidR3_GM（MIT，apt 装 fluid-soundfont-gm），闭眼的风声和雪花是合成的
import numpy as np,subprocess,os,hashlib,sys,tempfile
from scipy.signal import butter,sosfilt,fftconvolve
SR=44100;SP='/usr/share/sonic-pi/samples/';HERE=os.path.dirname(os.path.abspath(__file__));RP=os.path.join(HERE,'../');TMP=os.path.join(tempfile.gettempdir(),'dark_gm');os.makedirs(TMP,exist_ok=True);SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
def F(x,t,f,o=2):return sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
nm=lambda x,p=1.:x*(p/(np.abs(x).max()+1e-9));RN=np.random.default_rng;db=lambda v:20*np.log10(max(v,1e-9))
Z=lambda d:np.zeros((int(d*SR),2));tt=lambda d:np.arange(int(d*SR))/SR;st=lambda m:np.stack([m,m],1)
def env(n,a,tau):t=np.arange(n)/SR;return (np.minimum(1,t/max(a,1e-5))*np.exp(-np.maximum(0,t-a)/tau))[:,None]
dec=lambda x,tau:x*np.exp(-np.arange(len(x))/(tau*SR))[:,None]
def rs(x,r):i=np.arange(0,len(x)-1,r);k=i.astype(int);u=(i-k)[:,None];return x[k]*(1-u)+x[np.minimum(k+1,len(x)-1)]*u
def glide(x,r0,r1,tau):   # 边放边变调
    n=len(x);t=np.arange(int(n/min(r0,r1)))/SR;r=r1+(r0-r1)*np.exp(-t/tau);p=np.cumsum(r);p=p[p<n-1];k=p.astype(int);u=(p-k)[:,None];return x[k]*(1-u)+x[k+1]*u
def fade(x,a=.002,b=.05):n=len(x);i=min(n,max(1,int(a*SR)));k=min(n,max(1,int(b*SR)));x=x.copy();x[:i]*=np.linspace(0,1,i)[:,None]**1.2;x[-k:]*=np.cos(np.linspace(0,np.pi/2,k))[:,None]**2;return x
sat=lambda x,g:np.tanh(nm(x)*g)/np.tanh(g)
class M:
    def __init__(s,d):s.b=Z(d)
    def a(s,x,t=0,g=1.,p=0):
        i=int(t*SR);n=min(len(x),len(s.b)-i)
        if n>0:s.b[i:i+n]+=x[:n]*g*np.array([min(1,1-p),min(1,1+p)])
        return s
_c={}
def raw(f):
    if f not in _c:_c[f]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
    return _c[f]
def L(f,r=1.,hp=0,lp=0,d=None,fo=.05,skip='on'):   # 借一段录音；skip='on' = 从起音开始
    q=SP+f+'.flac';x=raw(q if os.path.exists(q) else RP+f+'.mp3')
    if skip=='on':e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.2*e.max()))-40):]
    elif skip:x=x[int(skip*SR):]
    if d:x=x[:int(d*r*SR)+2]
    x=rs(x,r) if r!=1 else x.copy()
    if hp:x=F(x,'highpass',hp)
    if lp:x=F(x,'lowpass',lp)
    return nm(fade(x,.0005,min(fo,len(x)/SR*.6)))
def GM(prog,notes,d,drum=False,cc=()):   # FluidR3 里的真乐器：notes=[(音高,力度,开始,长)]
    k=hashlib.md5(repr((prog,notes,d,drum,cc)).encode()).hexdigest();w=f'{TMP}/gm{k}.wav'
    if not os.path.exists(w):
        ch=9 if drum else 0;T=960;ev=[(0,bytes([0xC0|ch,prog]))]
        for c,v in cc:ev.append((0,bytes([0xB0|ch,c,v])))
        for n,v,s,l in[(a,b,c_,min(e_,d-c_-.01)) for a,b,c_,e_ in notes]:ev+=[(int(s*T),bytes([0x90|ch,n,v])),(int((s+l)*T),bytes([0x80|ch,n,0]))]
        ev.sort(key=lambda e:e[0]);ev.append((int(d*T),b'\xff\x2f\x00'));o=b'\x00\xff\x51\x03\x0f\x42\x40';p=0
        def vl(n):
            b=[n&127];n>>=7
            while n:b.append((n&127)|128);n>>=7
            return bytes(b[::-1])
        for t,e in ev:o+=vl(t-p)+e;p=t
        m=w[:-4]+'.mid';open(m,'wb').write(b'MThd\0\0\0\x06\0\0\0\x01'+T.to_bytes(2,'big')+b'MTrk'+len(o).to_bytes(4,'big')+o)
        subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g','0.7','-r',str(SR),'-F',w,SF,m],capture_output=True)
    x=raw(w)[:int(d*SR)].copy();return nm(fade(x,.0005,.05))
taiko=lambda n=43,v=120,d=1.2:GM(116,[(n,v,0,d)],d)
def noise(d,seed,hp=0,lp=0):x=RN(seed).standard_normal((int(d*SR),2));x=F(x,'highpass',hp) if hp else x;return F(x,'lowpass',lp) if lp else x
def swept(d,fs,q=1.2,seed=1,n=36):   # 噪声过一个会移动的带通；fs = [(位置0~1, 频率)...]
    N=int(d*SR);x=RN(seed).standard_normal((N,2));o=np.zeros_like(x);w=N//n+1
    for i in range(n+1):
        f=np.exp(np.interp(i/n,[a for a,_ in fs],[np.log(b) for _,b in fs]));a=max(0,(i-1)*w);b=min(N,(i+1)*w)
        if b-a<120:continue
        s0=max(0,a-400);y=F(F(x[s0:b],'highpass',f/(1+.6/q),2),'lowpass',min(19000,f*(1+.6/q)),2)[a-s0:];h=np.hanning(2*w+1)[(a-(i-1)*w):(a-(i-1)*w)+b-a];o[a:b]+=y*h[:,None]/np.sqrt((y**2).mean()+1e-12)
    return nm(o)
def shape(x,pts):   # 音量曲线（分贝打点）
    t=np.linspace(0,1,len(x));return x*(10**(np.interp(t,[a for a,_ in pts],[b for _,b in pts])/20))[:,None]
def panmove(x,p0,p1):p=np.linspace(p0,p1,len(x));return x*np.stack([np.minimum(1,1-p),np.minimum(1,1+p)],1)
def thud(f0,f1,tau,d,g=3.,k=.025):t=tt(d);f=f1+(f0-f1)*np.exp(-t/k);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t/tau)*np.minimum(1,t/.0012);return nm(st(np.tanh(x*g)))
def ir(sec,lp=5000,seed=3,hp=220):n=int(sec*SR);t=np.arange(n)/SR;h=F(F(RN(seed).standard_normal((n,2))*np.exp(-t*6.9/sec)[:,None],'lowpass',lp),'highpass',hp)*np.minimum(1,t/.004)[:,None];return h/np.sqrt((h**2).sum(0))
ROOM,HALL,CAVE=ir(.45,7000),ir(1.6,5200,7),ir(2.8,2600,9,120)
def wet(x,h,g):r=np.stack([fftconvolve(x[:,c],h[:,c])[:len(x)] for c in(0,1)],1);return x+r*g*np.sqrt((x**2).sum()/((r**2).sum()+1e-9))
rev=lambda x:x[::-1].copy()
# ---- 收尾：手机喇叭放不出低音，力度要靠 400～3000Hz ----
def peq(x,f,g,q=1.):
    A=10**(g/40);w=2*np.pi*f/SR;al=np.sin(w)/2/q;c=np.cos(w);b=np.array([1+al*A,-2*c,1-al*A]);a=np.array([1+al/A,-2*c,1-al/A]);return sosfilt(np.array([[*(b/a[0]),1,a[1]/a[0],a[2]/a[0]]]),x,axis=0)
def tilt(x,lo,drive,mid=4,xo=230):a=F(x,'lowpass',xo,2);b=x-a;p=nm(peq(peq(b,750,mid,.8),2300,mid*.7,.8));return nm(F(a,'highpass',38))*lo+np.tanh(p*drive)/np.tanh(drive)
def band(x,f=500,w=.05):
    y=F(x,'highpass',f,4) if f else x;y=y.mean(1);w=int(w*SR);y=np.pad(y,(0,max(0,w+1-len(y))));c=np.cumsum(np.r_[0,y**2]);return db(np.sqrt((c[w:]-c[:-w]).max()/w))
def level(x,tg,cap=.95,mx=None):   # 调到手机频段最响 50 毫秒 = tg；顶住了就圆滑收一收
    for _ in range(5):
        x=x*10**((tg-band(x))/20);p=np.abs(x).max()
        if p>cap:x=np.where(np.abs(x)>.6,np.sign(x)*(.6+(cap-.6)*np.tanh((np.abs(x)-.6)/(cap-.6))),x)
    return x

# ---- 剪录音的小工具 ----
O={}
def put(k,x,tg,b=.05,a=.0006):O[k]=(level(fade(x,a,b),tg,cap=.8),b)
def lv(x):return nm(x)
hpf=lambda x,f:F(x,'highpass',f);lpf=lambda x,f:F(x,'lowpass',f)
TRI=GM(0,[(81,127,0,1.2)],1.3,True);SHUT=GM(0,[(80,127,0,.3)],.3,True);GUI=GM(0,[(74,127,0,.5)],.45,True);REVC=GM(119,[(60,127,0,2)],1.45)
def G_(src,r,d,hp=0,fo=None):   # 从录音里剪一粒
    x=rs(src,r)[:int(d*SR)] if r!=1 else src[:int(d*SR)].copy();x=hpf(x,hp) if hp else x;return nm(fade(x,.0004,fo or d*.7))
SN=[L('perc_snap2',1.),L('drum_snare_hard',1.,hp=900),L('perc_till',1.,hp=700,d=.3),L('drum_cymbal_closed',1.,hp=1500),L('elec_wood',1.),L('tabla_ke3',1.) ,L('perc_snap',1.)]
def cracks(d,n,seed,r0,r1,hp=900,late=.8,w=.9,idx=(0,1,2,3),g0=1.,g1=.35,l=(.012,.05)):   # 一串“劈啪”，越裂越开：声音从中间往两边跑
    R=RN(seed);m=Z(d+.1);M_=M(d+.1)
    for i in range(n):
        u=(i/max(1,n-1))**late if n>1 else 0;u=min(1,max(0,u+R.uniform(-.02,.02)));x=G_(SN[idx[R.integers(len(idx))]],np.exp(np.interp(u,[0,1],np.log([r0,r1])))*R.uniform(.82,1.2),R.uniform(*l),hp);M_.a(x,u*d,(g0+(g1-g0)*u)*R.uniform(.55,1),(-1 if i%2 else 1)*min(w,.15+u))
    return M_.b
def glass(d,n,seed,f=(1.1,3.2),late=1.6,g=1.,hp=2500):   # 玻璃渣：三角铁剪成的小碎粒
    R=RN(seed);m=M(d+.2)
    for _ in range(n):m.a(G_(TRI if R.random()<.7 else SHUT,R.uniform(*f),R.uniform(.03,.13),hp),(R.random()**late)*d,g*R.uniform(.15,1)**1.3,R.uniform(-.95,.95))
    return m.b
def rocks(d,n,seed,r=(.6,1.5),t0=0,late=1.2,hp=140):   # 石块落地：门板、木头、手鼓的短敲，越来越疏越来越轻
    R=RN(seed);m=M(d+.3);S=[L('perc_door',1.,d=.12),L('elec_wood',1.,d=.12),L('tabla_te_m',1.,d=.12),L('drum_tom_hi_hard',1.,d=.13),L('tabla_ke1',1.)]
    for _ in range(n):
        u=R.random()**late;x=G_(S[R.integers(5)],R.uniform(*r),.11,hp);p=R.uniform(-.9,.9);g=(1-.75*u)*R.uniform(.3,1);t=t0+u*(d-t0);m.a(x,t,g,p)
        for j in range(R.integers(0,3)):t+=.05/(j+1)+.02;g*=.45;m.a(rs(x,1.1+.1*j),t,g,p)   # 弹两下
    return m.b
def scr(r,d,hp=350,sk=0):return L('vinyl_scratch',r,hp=hp,d=d,skip=sk,fo=d*.4)
# ---- 零件：先做厚的，下面再挑、再削 ----
# 1 响指后：唱片倒转，整个世界的声音越转越慢、停住
x=L('vinyl_rewind',1.,skip=.05,d=2.3,hp=250);x=glide(x,3.6,1.1,.33)[:int(.62*SR)];m=M(.7);m.a(shape(x,[(0,-6),(.1,0),(.75,-3),(1,-30)]),0,1.).a(L('perc_till',.5,hp=200,d=.1),.55,.8);put('stop',panmove(m.b,.5,-.3),-13.5,.04)
# 4 前六刀：六种东西被切开，裂声从刀口往两边跑
C=[]
m=M(.3);m.a(G_(SHUT,2.1,.05,3000),0,.6).a(cracks(.12,6,51,2.6,3.6,3500,1.,1.,(0,3),.8,.3,(.005,.014)),.012,1.);C.append(m)                               # 发丝一样的细裂
m=M(.32);m.a(scr(1.35,.17,700),0,1.,-.3).a(L('perc_swash',1.7,hp=900,d=.12),.05,.6,.5);C.append(m)                                                          # 布
m=M(.45);m.a(cracks(.05,5,53,1.5,2.,2200,1.,.6,(0,1)),0,.7).a(glass(.26,26,54),.012,1.);C.append(m)                                                          # 玻璃
m=M(.35);m.a(cracks(.09,7,55,.95,.6,350,1.2,.7,(4,5,2),1.,.6,(.02,.05)),0,1.).a(L('elec_wood',.62,d=.09),.02,.7,.4);C.append(m)                                # 木头、骨头
bl=L('perc_bell',1.,hp=500,d=1.);m=M(.4);m.a(shape(glide(bl,2.9,1.15,.07)[:int(.3*SR)],[(0,0),(1,-26)]),0,.9,-.4).a(G_(GUI,1.4,.16,1200),.01,.7,.5);C.append(m)  # 铁皮被扯弯
m=M(.6);m.a(cracks(.2,16,57,1.2,.7,500,.8,1.,(0,1,2,4),1.,.5,(.02,.06)),0,1.).a(scr(.8,.2,300),.03,.7).a(glass(.36,20,58),.08,.55);C.append(m)               # 整片崩开
for k,m in enumerate(C):put(f'c{k+1}',m.b,-12.2+.25*k,.06)
# 6 七把影刀：同一道裂缝越来越严重。第1把一声细裂，第7把整片天塌
for k in range(7):
    q=k/6;n=(2,4,7,11,16,24,40)[k];dd=(.05,.08,.12,.15,.17,.2,.42)[k];m=M(.95);m.a(cracks(dd,n,70+k,2.3-1.5*q,2.5-1.95*q,1800-1550*q,.75,1.,(0,3) if k<2 else (0,1,2) if k<4 else (1,2,4,5),1.,.45,(.008+.02*q,.02+.06*q)),0,1.)
    if k>=2:m.a(glass(.12+.05*k,8+4*k,80+k,(1.4-.1*k,3.2-.2*k)),.02,.35+.03*k)
    if k>=4:m.a(rocks(.2+.1*(k-4)*1.6,6*(k-3),90+k,(.5,1.)),.02,.5+.1*(k-4))
    if k==6:m.a(scr(.42,.4,200),.02,.7).a(L('perc_impact2',.6,d=.5,fo=.4,hp=110),.03,.7)
    put(f'v{k+1}',m.b,-12.6+.35*k,.08)
m=M(1.25);t=0;s=1
for i,T in enumerate((.34,.26,.2,.15,.12,.09)):
    x=L('ambi_swoosh',.8+.17*i,hp=260,skip=0);c=int(np.argmax(np.convolve(np.abs(x).mean(1),np.ones(2000),'same')));h=int(T*.62*SR);x=x[max(0,c-h):c+h];x=nm(x)*np.hanning(len(x))[:,None];y=L('perc_swoosh',.9+.22*i,hp=900,skip=0);c=int(np.argmax(np.convolve(np.abs(y).mean(1),np.ones(1500),'same')));y=y[max(0,c-h):c+h];y=nm(y)*np.hanning(len(y))[:,None];m.a(panmove(x,-.95*s,.95*s),t,.75+.06*i).a(panmove(y,-s,s),t+.02,.6+.05*i);s=-s;t+=T*.92
put('spin',m.b[:int(1.22*SR)],-12.5,.02,.02)
x=L('sfx_ko/red_land',.6,lp=900,hp=90,d=1.,fo=.8);y=L('perc_impact1',.55,lp=1100,hp=90,d=.8,fo=.6);m=M(3.4)
for t,g,p in((.0,1.,-.7),(.52,.6,.75),(1.02,.34,-.5)):m.a(x,t,g*.8,p).a(y,t,g,p)
e=np.stack([fftconvolve(m.b[:,c],CAVE[:,c])[:len(m.b)] for c in(0,1)],1);put('echo',nm(e)*.8+nm(m.b)*.35,-17,1.,.02)
# ---- 细节：削掉和主声音同频段的部分，压到很轻，下一记主声音前收干净 ----
Q3=dict(O);O.clear()
import base64,json
def cutoff(x,t,b=.04):return fade(x[:int(t*SR)],.004,b)          # 到点收干净
def pk(k,x,tg,b=.04,a=.004):x=fade(x,a,b);O[k]=(x*10**((tg-band(x))/20),b)
o3=lambda k:Q3[k][0]
# 前六刀：砍下去之后才听到的一小声余响，六种不同
for k,(l,h) in enumerate(((.12,3000),(.11,1800),(.13,3500),(.10,900),(.13,3000),(.22,2200))):x=o3(f'c{k+1}');pk(f'c{k+1}',cutoff(hpf(x,h),l),-27.5)
# 大裂口：撕裂声全部留给原声；等它撕完，才有三块碎石从两边被吸进去
m=M(1.6)
for i,t in enumerate((.0,.42,.86)):x=rev(G_(L('perc_door',1.,d=.4),.9+.2*i,.26,500,.25));s=scr(.95+.15*i,.14,900);x[-len(s):]+=.7*s[:len(x)];m.a(panmove(x,-1 if i%2 else 1,.6 if i%2 else -.6),t,1.)
pk('wind',m.b[:int(1.25*SR)],-28)
# 七把影刀：裂纹越来越密，但都是后面的碎响
for k in range(7):pk(f'v{k+1}',cutoff(hpf(o3(f'v{k+1}')[int(.012*SR):],2600-180*k),(.09,.1,.1,.11,.11,.11,.36)[k]),-28+.2*k)
# 旋涡：风绕着走，去掉低的部分
pk('spin',hpf(o3('spin'),900)[:int(1.*SR)],-26)
# 爆炸：主声音过去以后，碎石落地、远处回声
R=RN(130);pk('rub',hpf(rocks(1.6,22,130,(.8,1.9),0,1.,700)[:int(1.75*SR)],700)*.9+glass(1.6,12,131,(.8,2.),1.1)[:int(1.75*SR)]*.25,-24,.3);pk('echo',hpf(o3('echo'),220)[:int(1.8*SR)],-27,1.3)
# ---- 巨眼 ----
pk('stop',hpf(cutoff(o3('stop'),.34,.12),900),-27,.12)
lvl=lambda x,tg,c=.8:level(x,tg,cap=c)
# 睁开：两扇很重的皮被硬撑开。门板的“嘎——”从低往上爬、越来越绷，一层层湿的粘连被扯断；瞪开前 3 格猛地收住
D=1.1;R=RN(401);m=M(D+.02)
g=glide(L('perc_door',1.,skip=.35,d=2.,hp=110),.55,1.25,.8)[:int(D*SR)];cb=glide(hpf(GM(43,[(28,127,0,1.9),(29,127,0,1.9),(35,118,0,1.9)],2.),130),.62,1.3,.9)[:int(D*SR)]
u=np.linspace(0,1,len(cb));gr=np.interp(np.cumsum(9+24*u)/SR%1,[0,.12,.55,1],[1,.95,.25,.2]);m.a(np.tanh(2.5*nm(shape(cb,[(0,-18),(.5,-6),(.93,0),(1,-10)])*gr[:,None])),0,.75);m.a(shape(g,[(0,-14),(.6,-4),(1,0)]),0,.5)   # 一格一格卡着撑开
t=.03
while t<D-.09:u=t/D;x=scr(R.uniform(.42,.6)+.35*u,.06+.05*R.random(),300,.02+.08*R.random());m.a(shape(x,[(0,-9),(.45,0),(1,-22)]),t,.55+.55*u,R.uniform(-.8,.8));t+=.125-.07*u+.015*R.random()
b=L('misc_burp',.5,skip=.13,d=.5,hp=110,lp=1800,fo=.2);m.a(b,.03,.55);x=m.b[:int((D-.03)*SR)];O['open']=(fade(lvl(.35*hpf(x,60)+hpf(x,240),-17.5),.03,.018),.018)
# 猛地瞪开：湿的一声“啪”撕到底 + 沉的一记 + 铜管短短一吼
m=M(1.1);m.a(scr(.8,.13,300),0,.9).a(cracks(.05,5,402,1.1,.7,400,1.,.6,(1,2,4),1.,.6,(.02,.05)),0,.7).a(L('drum_tom_lo_hard',.6,d=.5,fo=.4),.004,1.).a(L('perc_impact1',.7,d=.5,fo=.4,hp=90),.004,.7)
br=GM(58,[(26,127,0,.8),(27,127,0,.8),(33,127,0,.8),(38,127,0,.8)],1.);tb=GM(57,[(38,127,0,.8),(39,127,0,.8),(45,127,0,.8)],1.);m.a(shape(br+.8*tb,[(0,0),(.25,-3),(.6,-16),(1,-44)]),.006,.75);O['wide']=(lvl(fade(hpf(m.b,60),.0006,.3),-15),.3)
# 心跳：真鼓皮，咚——哒；手机也听得到的那一下皮响。一次比一次近
def heart(g,near):
    m=M(.5);a=L('drum_tom_lo_soft',.66,d=.34,fo=.26);b=L('tabla_ghe1',.72,d=.3,fo=.22);s=L('drum_tom_mid_soft',.62,d=.16,fo=.12);k=lpf(L('perc_door',.62,d=.1,fo=.07),900+900*near);m.a(a,0,1.).a(s,0,.8).a(k,0,.5+.4*near).a(b,13/60,.42).a(rs(s,1.18),13/60,.6).a(rs(k,1.25),13/60,.4+.2*near);y=np.tanh(nm(m.b)*g);return hpf(.5*y,55)+hpf(y,260)
for k,(g,n,v) in enumerate(((1.4,0,-25.5),(1.6,.2,-23.5),(2.4,.8,-18.5),(3.,1.,-17))):O[f'hb{k+1}']=(lvl(fade(heart(g,n),.0006,.12),v),.12)
# 压着：低音弦一直抖着往上逼，后面一丝玻璃擦出来的尖音；闭眼那一刻断掉
s=GM(44,[(40,127,0,1.3),(41,127,0,1.3),(47,122,0,1.3)],1.35);m=M(1.2);m.a(shape(hpf(glide(s,.94,1.12,1.2)[:int(1.17*SR)],220),[(0,-20),(.35,-7),(.97,0),(1,-20)]),0,1.).a(shape(L('ambi_glass_rub',1.7,hp=2500,skip=0,d=1.17),[(0,-34),(1,-9)]),0,.35);O['press']=(lvl(m.b,-23),.02)
# 闭上：两片眼皮刷地压下来，越来越快，碰上时又湿又沉的一声“啪嗒——咚”，后面一点石头落槽的余响
d=23/60;m=M(1.15);x=glide(hpf(L('perc_door',1.,skip=.35,d=1.2),160),1.5,.55,.16)[:int(d*SR)];m.a(shape(x,[(0,-14),(.7,-3),(1,0)]),0,1.)
w=glide(L('vinyl_scratch',.42,hp=250,skip=0,d=.34,fo=.02),1.2,.75,.2)[:int(d*SR)];m.a(shape(np.pad(w,((max(0,int(d*SR)-len(w)),0),(0,0))),[(0,-14),(.6,-3),(1,0)]),0,1.);sw=swept(d,[(0,2600),(1,420)],1.,403);m.a(shape(sw,[(0,-30),(.6,-12),(.95,0),(1,-6)]),0,.3)
m.a(scr(.55,.1,160),d-.012,.9).a(L('drum_tom_lo_hard',.52,d=.6,fo=.5),d,1.).a(L('perc_impact2',.7,d=.45,fo=.35,hp=80),d,.8).a(L('perc_door',.72,d=.35,fo=.28,hp=90),d+.006,.9).a(lpf(rs(scr(.5,.07,300),1.),2500),d+.05,.4);O['shut']=(lvl(fade(hpf(m.b,60),.01,.3),-14.8),.3)
if __name__=='__main__':
    if len(sys.argv)>1:   # 加一个参数：原样存 wav 到那个文件夹，拿来对比
        for k,(x,b) in O.items():subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ac','2','-ar',str(SR),'-i','-','-c:a','pcm_s16le',f'{sys.argv[1]}/{k}.wav'],input=x.tobytes())
    else:   # 又细又碎的那几种高音多，码率给高一点
        for k,(x,b) in O.items():
            x=np.concatenate([x,Z(.03)]);subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ac','2','-ar',str(SR),'-i','-','-b:a','128k' if k[0] in 'cv' or k in('stop','rub','spin') else '64k','-map_metadata','-1','-id3v2_version','0','-write_xing','0',os.path.join(HERE,f'du_{k}0.mp3')],input=x.tobytes())
