# 用法：python3 make_sfx_ko.py → ko/*.wav；游戏里用的是第 3 版（3_red_ko → red_go.mp3，80kbps 立体声）
# K.O. 声三版：每版两人各三段（hit 致命一拳→停顿时往里吸 / ko 停顿放开、慢镜头 / land 人砸到地上）
import sys,os;sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sfx_hit'))
from kit import *
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../sfx_hit/make_sfx_hit.py')).read().split("O={}")[0].split("import *",1)[1].replace("OUT=A0[1] if len(A0)>1 else 'hit';os.makedirs(OUT,exist_ok=True);",""))
FZ=.34;f=1/60
S=lambda k,t=0,d=1.,r=1.,**q:L('ult_'+k,r,skip=t+1e-4,d=d,fo=q.pop('fo',.2),**q)
def swell(x,d,a=.05,p=1.8,cut=.035):   # 越来越响，最后一下子收干净
    x=x[-int(d*SR):] if len(x)>=int(d*SR) else np.concatenate([np.zeros((int(d*SR)-len(x),2)),x]);x=x*(a+(1-a)*np.linspace(0,1,len(x))**p)[:,None];n=int(cut*SR);x[-n:]*=np.linspace(1,0,n)[:,None]**2;return nm(x)
taiko=lambda f0,f1,tau,d,g=3.2:nm(thud(f0,f1,tau,d,g)+.5*nm(sat(rs(TA,.7),1.8))[:int(d*SR)] if len(rs(TA,.7))>=int(d*SR) else thud(f0,f1,tau,d,g))
gong=lambda r,d:nm(dec(rs(CH,r),d*.42)[:int(d*SR)])
rg=lambda d:nm(dec(S('r20',0,1.07)[::-1],.45)[:int(d*SR)])   # 倒回来 = 真锣一声
bel=lambda f0,d:nm(plate(f0,d*.5,91,.8,d)+.6*plate(f0*2.003,d*.3,93,.86,d)[:int(d*SR)])   # 大钟
firet=lambda d,seed=1:nm(np.concatenate([L('rr0',.8,d=.8,fo=.3),np.zeros((int(d*SR),2))])[:int(d*SR)]+.0)
crackle=lambda d,seed=3:(lambda m:[m.a(dec(L('perc_snap',.7+R_.random()*1.3,hp=900,skip='on'),.008),t,.25+.6*R_.random()*(1-t/d)) for R_ in [np.random.default_rng(seed)] for t in np.cumsum(R_.exponential(.045,int(d/.03))) if t<d-.1] and nm(m.b))(M(d))
P={}
def put(v,c,k,m,ph):P[f'{v}_{c}_{k}']=(m,ph)
# ---- 1 一击定胜负：干脆、短、留白 ----
m=M(FZ);m.a(S('rx0',0,.3,.9,fo=.15),0,1.).a(thud(200,46,.13,.3,3.6),0,.8).a(swell(S('rc0',0,.32,1.),.26),.08,.42);put(1,'red','hit',m,-9)
m=M(1.1);m.a(S('r30',.733,1.0,1.25,fo=.6),0,.8).a(whoosh(.8,2600,260,.08,3),.0,.35);put(1,'red','ko',m,-15)
m=M(2.4);m.a(taiko(150,42,.3,1.1),0,1.).a(gong(.5,2.3),.004,.55).a(rg(1.),0,.4).a(S('r10',.533,1.2,.9,fo=.7),0,.45).a(crackle(1.8),.25,.13);put(1,'red','land',m,-9.5)
m=M(FZ);m.a(S('g20',0,.3,1.05,fo=.15),0,1.).a(thud(210,52,.12,.3,3.6),0,.7).a(swell(S('gh0',.2,.38,1.),.26),.08,.42);put(1,'gold','hit',m,-9)
m=M(1.1);m.a(S('gb0',.0,1.,.95,fo=.6),0,.8).a(whoosh(.7,5200,700,.06,5),0,.28);put(1,'gold','ko',m,-15)
m=M(2.6);m.a(taiko(140,44,.26,1.),0,.8).a(bel(196,2.6),.002,.95).a(S('g40',.467,1.4,.95,fo=.8),0,.6);put(1,'gold','land',m,-9.5)
# ---- 2 慢镜头：低、沉、拉得长 ----
m=M(FZ);m.a(S('r30',0,.32,.8,fo=.12),0,1.).a(thud(170,38,.16,.33,4.4),0,.9).a(swell(S('r20',.4,.6,1.),.28,.03,2.2),.06,.55);put(2,'red','hit',m,-9)
m=M(1.6);m.a(boom(.72,1.6),0,1.).a(F(S('r30',.733,1.6,.62,fo=.9),'lowpass',1800),0,.8).a(L('ambi_dark_woosh',.7,d=1.5,fo=.8),0,.5);put(2,'red','ko',m,-15.5)
m=M(3.2);m.a(taiko(130,34,.42,1.6,4.),0,1.).a(taiko(120,36,.3,1.2),.42,.42).a(gong(.36,3.1),.004,.75).a(F(S('r30',.733,2.6,.8,fo=1.4),'lowpass',3200),0,.6).a(crackle(2.6,5),.4,.12);put(2,'red','land',m,-9.5)
m=M(FZ);m.a(S('gs0',0,.3,.85,fo=.12),0,1.).a(thud(180,42,.15,.33,4.),0,.8).a(swell(S('gm0',.5,.6,1.),.28,.03,2.),.06,.5);put(2,'gold','hit',m,-9)
m=M(1.6);m.a(F(S('g50',.7,1.6,.7,fo=.9),'lowpass',2400),0,.75).a(boom(.8,1.5),0,.7).a(L('ambi_glass_rub',.6,d=1.5,fo=.8),0,.25);put(2,'gold','ko',m,-15.5)
m=M(3.6);m.a(taiko(120,36,.36,1.3,3.6),0,.8).a(bel(98,3.6),.002,1.).a(bel(147,3.),.42,.4).a(S('g50',.7,3.,.82,fo=1.6),0,.6);put(2,'gold','land',m,-9.5)
# ---- 3 连环炸：一声接一声，最热闹 ----
m=M(FZ);m.a(S('r10',0,.3,1.1,fo=.12),0,1.).a(crack(77,.09,1000),0,.7).a(thud(230,55,.1,.3,3.2),0,.7).a(swell(L('rb0',1.4,skip='on',d=.6)[::-1],.24),.09,.5);put(3,'red','hit',m,-8.5)
m=M(1.3)
for i,(t,g) in enumerate([(0,1.),(.17,.6),(.31,.75)]):m.a(S('r30',.733,.8,1.3+.12*i,fo=.5),t,g).a(crack(80+i,.07,1200),t,.35*g)
put(3,'red','ko',m,-13)
m=M(2.6);m.a(taiko(170,46,.2,.8),0,1.).a(taiko(170,46,.2,.8),.13,.7).a(taiko(160,40,.3,1.1),.27,1.).a(S('r30',.733,2.,1.05,fo=1.),.27,.8).a(gong(.6,2.2),.27,.5).a(rg(1.),0,.5).a(crackle(1.8,9),.45,.15);put(3,'red','land',m,-8.5)
m=M(FZ);m.a(S('gb0',0,.3,1.1,fo=.12),0,.9).a(crack(87,.09,1300),0,.8).a(thud(230,58,.1,.3,3.2),0,.7).a(bel(392,.34),0,.35).a(swell(S('gc0',0,.3,1.),.24),.09,.5);put(3,'gold','hit',m,-8.5)
m=M(1.3)
for i,(t,g) in enumerate([(0,1.),(.14,.55),(.33,.8)]):m.a(S('g20',0,.44,1.15+.1*i,fo=.3),t,g).a(S('gb0',.0,.5,1.2,fo=.3),t,.4*g)
put(3,'gold','ko',m,-13)
m=M(2.8);m.a(bel(294,1.6),0,.6).a(bel(220,2.6),.14,.6).a(bel(147,2.6),.28,.9).a(S('g40',0,.44,1.1),0,.6).a(S('g50',.7,2.2,1.05,fo=1.2),.28,.85).a(taiko(150,44,.26,1.),.28,.8);put(3,'gold','land',m,-8.5)
os.makedirs('ko',exist_ok=True)
for k,(m,tg) in P.items():
    x=m.b;x=x*.9/np.abs(x).max();a=F(x,'lowpass',240);b=x-a;x=F(a,'highpass',38)*.55+peq(b,900,3,.7)
    for _ in range(3):
        x=x*10**((tg-3-band(x))/20)
        if np.abs(x).max()>.95:x=np.where(np.abs(x)>.6,np.sign(x)*(.6+.36*np.tanh((np.abs(x)-.6)/.36)),x)
    n=int(.05*SR) if 'hit' not in k else 300;x[-n:]*=np.linspace(1,0,n)[:,None]
    save(x,f'ko/{k}.wav');fr=np.fft.rfftfreq(len(x),1/SR);q=abs(np.fft.rfft(x.mean(1)))**2;print(k.ljust(12),'手机',round(band(x),1),'峰',round(np.abs(x).max(),2),'重心',int((q*fr).sum()/q.sum()),[int(10*np.log10((x[i:i+4410]**2).mean()+1e-9)) for i in range(0,len(x)-4409,8820)])
