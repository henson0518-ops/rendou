# 打击加厚 + 隆帝第六下两声：一下干净的「咚」（低音往下掉，带失真，小喇叭也有份量）+ 一声短促的脆裂
import sys;A0=sys.argv;from kit import *
OUT=A0[1] if len(A0)>1 else 'hit';os.makedirs(OUT,exist_ok=True);RNG=np.random.default_rng(7)
def thud(f0,f1,tau,d,g):   # 低音「咚」：音高快速往下掉，过一点失真长出泛音
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t/.022);x=np.sin(2*np.pi*np.cumsum(f)/SR)*np.minimum(1,t/.0012)*np.exp(-t/tau);x=np.tanh(x*g)/np.tanh(g);return np.stack([x,x],1)
def crack(seed,d=.07,lo=1400):   # 脆裂：真录音的响指 / 木头 / 硬军鼓，只留中高频
    R=np.random.default_rng(seed);a=dec(L('perc_snap2',.8+.12*R.random(),hp=lo,skip='on'),.03);b=dec(L('elec_wood',.62+.1*R.random(),hp=600,skip='on'),.025);c=dec(L('drum_snare_hard',.78+.1*R.random(),hp=900,skip='on'),d)
    m=M(.5);m.a(a,0,.6).a(b,.001,.7).a(c,.002,.8);n=5+int(R.random()*3);t=.012
    for i in range(n):   # 后面跟几粒越来越小的碎响
        t+=.006+R.random()*.02;m.a(dec(L('perc_snap',1.2+R.random(),hp=2000,skip='on'),.006),t,.38*(1-i/n))
    return nm(m.b)
fireb=lambda i,r=1.,d=.6:L(i,r,skip='on',d=d,fo=.2)
O={}
for i in range(2):
    k=1+.07*i
    m=M(.3);m.a(thud(210*k,72*k,.055,.28,2.6),0,1.).a(crack(10+i,.035),0,.62);O[f'm{i}']=m.b
    m=M(.46);m.a(thud(200*k,56*k,.1,.44,3.4),0,1.).a(nm(dec(L('drum_bass_hard',.8*k,skip='on'),.11)),0,.5).a(crack(20+i,.055),0,.8).a(imp2(.9*k,lp=5000,d=.35),0,.4);O[f'h{i}']=m.b
    m=M(.85);m.a(thud(190*k,44*k,.17,.8,4.2),0,1.).a(imp(.82*k,d=.8),0,.55).a(crack(30+i,.09,1100),0,.95).a(dec(crack(40+i,.05),.05),.034,.5).a(boom(1.25*k,.8),.01,.35);O[f'x{i}']=m.b
    # 隆帝第六下：打中 = 重拳 + 火一下子爆开；落地 = 更低、更闷的一声火爆，尾己火苗往外滚
    m=M(.75);m.a(thud(230*k,62*k,.09,.4,3.4),0,.95).a(crack(50+i,.06),0,.7).a(fireb(f'rb{i}',.92,.7),0,.9).a(F(fireb('ult_r30',1.5*k,.6),'highpass',180),.004,.55);O[f'r{i}']=m.b
    m=M(1.15);m.a(thud(140*k,40*k,.2,.7,4.4),0,1.).a(F(fireb('ult_r30',.95*k,1.1),'lowpass',2600),0,.75).a(imp(.68*k,d=.9),0,.4).a(fireb(f'rm{i}',.7,.9),.03,.45);O[f'd{i}']=m.b
def tilt(x,lo,hi):   # 低音让出一点位置，中高频抬起来：小喇叭放不出 200Hz 以下，份量要靠 400～3000Hz 这一段
    a=F(x,'lowpass',260,2);b=x-a;return nm(a)*lo+nm(np.tanh(nm(peq(peq(b,750,5,.8),2300,4,.8))*hi))*.95
W=dict(m=(.42,1.8),h=(.42,2.4),x=(.34,4.2),r=(.5,2.4),d=(.6,2.6))
O={k:tilt(x,*W[k[0]]) for k,x in O.items()}
T=dict(m=-15.5,h=-11.5,x=-7.6,r=-11,d=-12.5)   # 手机频段（500Hz 以上）最响 50 毫秒
for k,x in O.items():
    x=x.mean(1,keepdims=True)
    for _ in range(3):
        g=10**((T[k[0]]-band(x))/20);x=x*g;p=np.abs(x).max()
        if p>.93:x=np.where(np.abs(x)>.6,np.sign(x)*(.6+.34*np.tanh((np.abs(x)-.6)/.34)),x)
    n=int(.04*SR);x[-n:]*=np.linspace(1,0,n)[:,None]
    f=f'{OUT}/{k}';save(np.repeat(x,2,1),f+'.wav');subprocess.run(['ffmpeg','-v','error','-y','-i',f+'.wav','-ac','1','-b:a','80k','-write_xing','0','-map_metadata','-1',f+'.mp3'],check=True)
    print(k,'手机',round(band(x),1),'全频',round(20*np.log10(np.sqrt((x[:int(.05*SR)]**2).mean())),1),'峰',round(np.abs(x).max(),2),'秒',round(len(x)/SR,2),os.path.getsize(f+'.mp3'))
