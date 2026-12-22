from lib import *
import sys
P=lambda n,prog,d,drum=False,v=110,L=2.5,bpm=60:render([(0,n,d,v)] if not isinstance(n,list) or not isinstance(n[0],tuple) else n,prog,bpm,L,drum=drum,name=f'u{prog}{drum}',hum=0,seed=2)
nm=lambda x,p=1.:x*(p/(np.abs(x).max()+1e-9))
def rs(x,r):   # 变速（降调）
    i=np.arange(0,len(x)-1,r);return np.stack([np.interp(i,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
def dec(x,t):return x*np.exp(-np.arange(len(x))/(t*SR))[:,None]
class M:
    def __init__(s,d):s.b=np.zeros((int(d*SR),2))
    def a(s,x,t,g):
        i=int(t*SR);n=min(len(x),len(s.b)-i);s.b[i:i+n]+=x[:n]*g;return s
def plate(f0,d,seed,bright=1.,L=1.2):   # 金属板模态合成：一堆不成倍数的振动一起敲响，高的先灭（真金属的声音结构）
    R=np.random.default_rng(seed);t=np.arange(int(L*SR))/SR;o=np.zeros((len(t),2));ra=[1,1.48,2.09,2.56,3.18,3.91,4.73,5.6,6.7,8.1,9.7,11.6]
    for k,r in enumerate(ra):
        f=f0*r*(1+R.normal(0,.012));A=(bright**k)*(.5+.5*R.random())/(1+k*.12);T=d/(1+.32*k);p=R.uniform(-.5,.5)
        for q,df in enumerate((0,f*.0015)):   # 每个振动成对，略微错开 → 有“嗡嗡”的拍
            s=np.sin(2*np.pi*(f+df)*t+R.random()*6.3)*np.exp(-t/T)*A;o+=pan(s,p)*.5
    k=np.zeros_like(o);n=int(.004*SR);k[:n]=R.standard_normal((n,2))*np.linspace(1,0,n)[:,None]**2;return nm(o+F(k,'highpass',2000)*1.2)
TA=nm(P([36,43],116,2));TM=nm(P(50,116,1));TH=nm(P(58,116,.6));WB=nm(P(76,0,.3,True));WL=nm(P(77,0,.3,True));CL=nm(P(75,0,.3,True));CH=nm(P(52,16,2.4,True,L=3));CR=nm(P(49,48,2.4,True,L=3));RS=nm(P(37,16,.3,True))
mid=ir(1.,5000,4);big=ir(2.6,3600,7,.02)
def fin(m,wet=.0,h=None,pk=.9,trim=None):
    b=m.b if isinstance(m,M) else m
    if wet:b=b+rev(b,h)*wet
    b=nm(b,pk);n=int(.03*SR);b[-n:]*=np.linspace(1,0,n)[:,None];return b
def phone(b,k=1.):   # 手机小喇叭放不出 400Hz 以下：把鼓的中频（鼓皮、鼓边）压缩提上来，再削一点最低的
    q=comp(nm(F(F(b,'highpass',380),'lowpass',4200)),-30,6,.001,.08);return nm(peq(nm(b),70,-3,.8)+nm(q)*.75*k)
O={}
m=M(.16);m.a(dec(WB,.03),0,1.).a(dec(F(TH,'highpass',160),.03),.0,.5).a(plate(2100,.05,3,.8,.15),.002,.12);O['select']=fin(m,.06,mid)          # 点选：木头一敲 + 一点金属
m=M(.55);m.a(dec(TM,.1),0,1.).a(dec(WL,.05),0,.55).a(plate(900,.16,5,.82,.5),.004,.28);O['ok']=fin(phone(m.b),.12,mid)                                      # 确认（开战、再来一局）
m=M(.3);m.a(dec(F(TH,'lowpass',900),.04),0,.8).a(dec(F(TM,'lowpass',700),.06),.085,1.).a(dec(RS,.02),0,.3);O['deny']=fin(phone(m.b,.7))
m=M(2.);m.a(TA,0,1.).a(rs(CH,.42)[:int(1.9*SR)],.005,.5).a(TA,.42,.0);b=m.b;O['round']=fin(phone(b,.6),.22,big)                                              # 第 N 回合：大鼓 + 低锣
m=M(1.9)
for i,(t,g) in enumerate([(0,.45),(.09,.6),(.18,.78)]):m.a(dec(TM if i<2 else TA,.12),t,g)
hit=nm(render([(0,[38,50,57,62],.5,120)],55,60,2,name='oh',hum=0)+.8*render([(0,[38,45,50,57],.5,120)],61,60,2,name='br',hum=0))
m.a(TA,.3,1.2).a(nm(np.tanh(TA*3)),.3,.6).a(CR,.3,.42).a(hit,.3,.5).a(plate(420,.5,9,.86,1.4),.3,.22);O['fight']=fin(phone(m.b,1.2),.16,big)                          # 开战：三连鼓冲进去 → 一声炸开
def ch(notes,prog,bpm,L):return nm(render(notes,prog,bpm,L,name=f'c{prog}',hum=.003))
v=[(0,[62,66,69],.45,104),(.5,[64,69,73],.45,108),(1.,[66,69,74,78],2.6,122)];m=M(3.4);w=[(0,[38],.5,110),(.5,[45],.5,110),(1.,[38,50],2.4,120)]
m.a(ch(v,61,120,3.4),0,.7).a(ch(v,48,120,3.4),0,.45).a(ch(w,47,120,3.4),0,.8).a(TA,0,.7).a(TA,.25,.7).a(TA,.5,1.1).a(CR,.5,.4);O['win']=fin(m,.16,big)
v=[(0,69,.9,96),(1,67,.9,92),(2,62,2.6,96)];m=M(3.);m.a(ch(v,77,120,3.),0,.75).a(ch([(b,n-24,d,x) for b,n,d,x in v],48,120,3.),0,.5).a(TA,0,.5).a(rs(CH,.36)[:int(2.*SR)],1.,.28).a(TA,1.,.8);O['lose']=fin(m,.3,big)
m=M(.3);m.a(dec(F(TM,'highpass',220),.035),0,1.).a(dec(CL,.018),0,.3).a(plate(620,.07,12,.75,.28),0,.38);O['block']=fin(m,.05,mid)                     # 普通防御：手臂护具挡住，闷而硬
m=M(.6);m.a(dec(np.tanh(TA*2.5),.1),0,1.).a(plate(380,.18,15,.8,.55),0,.5).a(dec(CH,.05),0,.25);O['blockH']=fin(phone(m.b),.1,mid)
m=M(1.1);m.a(plate(1480,.42,21,.93,1.1),0,1.).a(plate(2230,.3,22,.9,.9),.012,.5).a(dec(F(TM,'highpass',300),.04),0,.55);O['parry']=fin(m,.18,mid)        # 完美防御：刀剑弹开的“锵——”
m=M(.7);m.a(dec(np.tanh(TA*2),.09),0,1.).a(dec(CH,.06),0,.5).a(plate(560,.22,30,.84,.6),.01,.5);O['counter']=fin(phone(m.b),.12,mid)
VOL=dict(select=.32,ok=.5,deny=.45,round=.75,fight=.85,win=.6,lose=.55,block=.5,blockH=.6,parry=.85,counter=.5)
if __name__=='__main__':
    os.makedirs('/home/user/lab/mus/ui',exist_ok=True)
    for k,x in O.items():save(x*VOL[k],f'/home/user/lab/mus/ui/{k}.wav')
    y=np.concatenate([np.concatenate([x*VOL[k],np.zeros((int(3.6*SR)-len(x),2))]) for k,x in O.items()]);y=np.concatenate([np.zeros((int(.05*SR),2)),y]);save(y,'/tmp/ui_all.wav');import json;json.dump(list(O),open('/tmp/names.json','w'))
