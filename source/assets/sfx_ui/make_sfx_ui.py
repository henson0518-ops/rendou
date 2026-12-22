# 系统音效三套：每个声音只有一个主角（起音干净）+ 一点金属 / 木头的质感 + 尾巴；第一版的教训：层太多互相糊、偏闷
import io,contextlib,sys,json
from lib import *
import ui as U
from ui import nm,rs,dec,M,plate,phone,TA,TM,TH,WB,WL,CL,CH,CR,RS
SP='/usr/share/sonic-pi/samples/';RD='/home/user/rendou/source/assets/sfx_atk/';_c={}
def L(f,r=1.,hp=0,lp=0,d=None,fo=.05,skip=0,p=1.):
    k=f
    if k not in _c:
        q=(SP+f+'.flac') if os.path.exists(SP+f+'.flac') else RD+f+'.mp3';_c[k]=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',q,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
    x=_c[k]
    if skip=='on':   # 从起音开始
        e=np.abs(x).max(1);x=x[max(0,int(np.argmax(e>.25*e.max()))-60):]
    elif skip:x=x[int(skip*SR):]
    x=rs(x,r) if r!=1 else x.copy()
    if hp:x=F(x,'highpass',hp)
    if lp:x=F(x,'lowpass',lp)
    if d:x=x[:int(d*SR)]
    n=min(len(x),int(fo*SR));x[-n:]*=(np.linspace(1,0,n)**1.5)[:,None];return nm(x,p)
def whoosh(d,f0,f1,pk=.7,seed=1,q=1.1):   # 一阵风：带通扫频的噪声，音量先慢后快再收
    R=np.random.default_rng(seed);n=int(d*SR);x=R.standard_normal((n,2));o=np.zeros_like(x);B=24;w=n//B+1
    for i in range(B+1):
        u=min(1,i/B);f=f0*(f1/f0)**u;a=max(0,(i-1)*w);b=min(n,(i+1)*w)
        if b-a<200:continue
        y=F(F(x[a:b],'highpass',f/q/1.5,1),'lowpass',min(18000,f*q*1.5),1);o[a:b]+=y*np.hanning(b-a)[:,None]
    t=np.linspace(0,1,n);e=np.where(t<pk,(t/pk)**2.6,((1-t)/(1-pk))**1.6);return nm(o*e[:,None])
def clash(f,d,seed,L_=1.4,br=.92,scr=.3):   # 刀剑相击：错开的两片金属 + 一声擦响
    a=plate(f,d,seed,br,L_);b=plate(f*1.347,d*.8,seed+1,br,L_);n=int(.09*SR);R=np.random.default_rng(seed);s=F(R.standard_normal((n,2)),'highpass',3500)*np.exp(-np.arange(n)/(.025*SR))[:,None];o=a+.55*np.roll(b,int(.006*SR),0);o[:n]+=nm(s)*scr*np.abs(o).max();return nm(o)
def draw(d=.42,seed=5):   # 拔刀：从低往高擦上去，最后一声轻响
    w=whoosh(d,1800,7800,.86,seed,.8);p=plate(2300,.5,seed+2,.95,1.1);o=np.zeros((int((d+1.)*SR),2));o[:len(w)]+=w*.8;i=int(d*.8*SR);o[i:i+min(len(p),len(o)-i)]+=p[:len(o)-i]*.24;return nm(o)
def sat(x,g):return nm(np.tanh(nm(x)*g))
def ch(notes,prog,bpm,L_,**k):return nm(render(notes,prog,bpm,L_,name=f'c{prog}',hum=.003,**k))
mid=ir(1.,5200,4);big=ir(2.8,4200,7,.02);room=ir(.45,6500,9,.004)
def fin(m,wet=0,h=None,pk=.92,ph=0,tail=.05):
    b=m.b if isinstance(m,M) else m
    if ph:b=phone(b,ph)
    if wet:b=b+rev(b,h)*wet*(np.sqrt((b**2).sum())/ (np.sqrt((rev(b,h)**2).sum())+1e-9))
    b=nm(b);n=int(tail*SR);b[-n:]*=np.linspace(1,0,n)[:,None];return b*pk
def pw(root,t=0,d=.6,v=122):return (t,[root,root+7,root+12],d,v)
def gtr(notes,bpm,L_):
    a,b=[amp(render(notes,p,bpm,L_,name=f'g{q}',seed=q,gain=.5,hum=.003),34) for q,p in ((3,30),(4,29))]   # 左右各录一遍，才宽
    n=min(len(a),len(b));z=np.stack([a[:n]+.35*b[:n],b[:n]+.35*a[:n]],1);return nm(z*np.exp(-np.arange(n)/(.95*SR))[:,None])
A={};B={};C={}
# ============ A 太鼓武士：拍子木、刀、大太鼓，和音乐同一套乐器 ============
cl=nm(dec(nm(rs(CL,.82)),.05)+.6*dec(L('elec_wood',1.35,hp=500,skip='on'),.03)[:len(CL)] if len(L('elec_wood',1.35,skip='on'))>=len(CL) else dec(nm(rs(CL,.82)),.05))
hyo=lambda r=1.:nm(dec(rs(CL,.7*r),.07))   # 拍子木：两块硬木一拍
m=M(.22);m.a(hyo(1.15),0,1.).a(dec(plate(3100,.05,3,.7,.2),.03),.001,.16);A['select']=fin(m,.12,room,.8)
m=M(1.1);m.a(hyo(),0,.75).a(draw(.2,8),.03,.5).a(dec(TA,.22),.2,1.);A['ok']=fin(m,.16,mid,ph=.9)
m=M(.4);m.a(hyo(.72),0,1.).a(dec(TH,.05),0,.4).a(whoosh(.24,2400,500,.25,3),.02,.22);A['back']=fin(m,.1,room,.8)
m=M(2.6);m.a(draw(.4,5),0,.6).a(sat(TA,2.6),.42,1.).a(clash(980,.75,21,1.9),.42,.62).a(nm(rs(CH,.6)),.42,.35);A['vs']=fin(m,.22,big,ph=.8)
m=M(2.2);m.a(dec(TA,.2),0,.7).a(sat(TA,1.8),.19,1.).a(nm(rs(CH,.42))[:int(1.9*SR)],.19,.42);A['round']=fin(m,.2,big,ph=.8)
m=M(2.3)
for i,(t,g) in enumerate([(0,.4),(.12,.46),(.22,.54),(.3,.62),(.365,.7)]):m.a(hyo(1+.03*i),t,g)
m.a(sat(TA,3.2),.45,1.15).a(clash(700,.6,33,1.7,.9),.45,.5).a(nm(CR),.45,.4).a(ch([(0,[38,45,50,57],.45,124)],61,60,1.6),.45,.42);A['fight']=fin(m,.18,big,ph=1.)
m=M(.34);m.a(dec(F(TA,'highpass',150),.05),0,.9).a(dec(clash(840,.1,41,.33,.82,.35),.07),0,.6).a(dec(hyo(.8),.02),0,.35);A['block']=fin(m,.08,room,ph=.6)
m=M(.8);m.a(dec(sat(TA,3),.13),0,1.).a(dec(clash(520,.3,43,.7,.86,.4),.16),0,.62);A['blockH']=fin(m,.14,mid,ph=.9)
m=M(1.6);m.a(clash(1560,.62,51,1.6,.95,.5),0,1.).a(dec(F(TA,'highpass',220),.05),0,.5).a(plate(3300,.4,53,.8,1.),.03,.18);A['parry']=fin(m,.24,mid)
m=M(.9);m.a(whoosh(.13,900,5200,.8,6),0,.45).a(dec(sat(TA,2.4),.11),.1,1.).a(dec(clash(1120,.22,55,.6,.9),.12),.1,.5);A['counter']=fin(m,.12,mid,ph=.8)
v=[(0,[62,69],.3,108),(.5,[62,69],.3,108),(.75,[64,71],.3,112),(1.,[62,69,74,81],2.8,124)];w=[(0,[38],.4,112),(.5,[38],.3,112),(.75,[40],.3,112),(1.,[26,38,50],2.4,122)];s=[(1+i*.125,n,.25,112) for i,n in enumerate([74,76,79,81,86])]
m=M(3.6);m.a(ch(v,61,120,3.6),0,.75).a(ch(w,48,120,3.6),0,.4).a(TA,0,.7).a(TA,.25,.55).a(TA,.375,.62).a(sat(TA,2.4),.5,1.2).a(CR,.5,.42).a(ch(s,106,120,3.6),0,.4).a(clash(980,.8,61,1.8),.5,.24);A['win']=fin(m,.18,big,ph=.6)
v=[(0,69,.8,100),(1,67,.6,94),(1.7,65,.5,90),(2.3,62,2.4,98)];m=M(3.6);m.a(sat(TA,1.6),0,.8).a(ch(v,77,120,3.6),.1,.8).a(ch([(b,n-24,d,x) for b,n,d,x in v],48,120,3.6),.1,.42).a(nm(rs(CH,.34))[:int(2.2*SR)],1.25,.5).a(TA,1.25,.7);A['lose']=fin(m,.28,big,ph=.5)
# ============ B 电影重击：低沉的轰、金属长鸣、先吸后砸，和奥义同一个世界 ============
boom=lambda r=1.,d=2.2:nm(L('misc_cineboom',r,skip=2.55/1,d=d,fo=.5));imp=lambda r=1.,**k:L('perc_impact1',r,skip='on',**k);imp2=lambda r=1.,**k:L('perc_impact2',r,skip='on',**k)
def braam(n,d,v=1.):   # 预告片那种“呜——”：低音铜管 + 失真，慢慢张开
    t=[(0,[n,n+12],d,122),(0,[n+7],d,110)];x=ch(t,57,60,d+1.2)+ch(t,58,60,d+1.2,seed=5)+.8*ch(t,43,60,d+1.2,seed=8);x=sat(x,3.4);k=np.linspace(0,1,len(x))[:,None];return nm(F(x,'lowpass',900)*(1-k)**1.5+F(x,'lowpass',3600)*np.exp(-np.arange(len(x))/(d*.55*SR))[:,None])
m=M(.26);m.a(dec(imp2(1.7,lp=3800),.03),0,1.).a(dec(plate(1650,.08,71,.7,.25),.05),.002,.3);B['select']=fin(m,.08,room,.8)
m=M(1.3);m.a(whoosh(.2,500,3200,.88,9),0,.5).a(imp(.9),.17,1.).a(dec(TA,.2),.17,.7).a(plate(610,.45,73,.86,1.),.17,.2);B['ok']=fin(m,.18,mid,ph=.8)
m=M(.45);m.a(dec(imp2(1.15,lp=2400),.06),0,1.).a(whoosh(.3,1500,260,.2,13),.02,.35);B['back']=fin(m,.1,room,.8)
m=M(3.);m.a(whoosh(.5,300,4200,.93,17),0,.75).a(L('ult_r10',1.,skip='on',d=2.2,fo=.6),.48,1.).a(boom(1.,2.4),.48,.8).a(braam(26,1.4),.48,.4);B['vs']=fin(m,.12,big,ph=.7)
m=M(2.5);m.a(imp(.7),0,.8).a(braam(26,1.3),0,.75).a(boom(1.1,2.),0,.75).a(plate(330,.9,77,.84,2.),0,.16);B['round']=fin(m,.16,big,ph=.9)
m=M(2.7);m.a(whoosh(.42,240,6000,.95,19),0,.85).a(L('ult_r30',1.12,skip='on',d=2.,fo=.7),.42,1.).a(imp(.75),.42,.8).a(braam(38,.9),.42,.45).a(nm(CR),.42,.25);B['fight']=fin(m,.1,big,ph=.9)
m=M(.34);m.a(dec(imp2(1.05),.07),0,1.).a(dec(plate(470,.1,81,.8,.3),.05),0,.35);B['block']=fin(m,.06,room,ph=.5)
m=M(.9);m.a(imp(.78,d=.7),0,1.).a(dec(plate(300,.25,83,.86,.8),.14),0,.55).a(dec(TA,.1),0,.6);B['blockH']=fin(m,.12,mid,ph=.8)
m=M(1.8);m.a(L('perc_bell2',1.5,hp=300,skip='on',d=1.6,fo=.8),.0,.9).a(plate(1240,.8,85,.93,1.7),0,.6).a(dec(imp(1.1),.09),0,.7).a(whoosh(.35,7000,900,.05,23),.01,.25);B['parry']=fin(m,.22,mid)
m=M(1.);m.a(whoosh(.12,700,4200,.9,27),0,.5).a(imp(.95,d=.8),.1,1.).a(dec(plate(720,.3,87,.9,.7),.16),.1,.4);B['counter']=fin(m,.12,mid,ph=.8)
v=[(0,[50,57,62],1.1,112),(1.25,[50,57,64,69],1.,118),(2.5,[50,57,62,69,74],3.,126)];m=M(4.);m.a(ch(v,61,120,4.),0,.6).a(ch(v,60,120,4.),0,.5).a(ch([(b,[x-12 for x in n[:2]],d,q) for b,n,d,q in v],48,120,4.),0,.5).a(imp(.8),0,.7).a(imp(.8),.625,.75).a(L('ult_r10',1.,skip='on',d=2.4,fo=.8),1.25,.7).a(boom(1.,2.4),1.25,.7);B['win']=fin(m,.18,big,ph=.5)
m=M(3.8);m.a(imp(.62),0,.9).a(boom(.8,3.),0,.8).a(L('ambi_dark_woosh',.8,d=3.4,fo=.8),0,.6).a(ch([(0,[38,45,50],1.6,100),(1.8,[34,41,46],3.,96)],48,120,3.8),.15,.55).a(ch([(.6,62,1.2,84),(1.8,58,3.,84)],60,120,3.8),.15,.4);B['lose']=fin(m,.25,big,ph=.6)
# ============ C 街机爆裂：又快又脆，电吉他、金属擦响、带一点电 ============
zap=lambda d=.2,s=1:nm(L('gj0',1.25,hp=700,skip='on',d=d,fo=.08))
m=M(.2);m.a(dec(L('perc_snap2',1.25,hp=700,skip='on'),.03),0,1.).a(dec(plate(2650,.06,91,.8,.2),.04),.004,.42).a(dec(plate(3950,.06,92,.7,.16),.04),.03,.3);C['select']=fin(m,.08,room,.8)
m=M(1.);m.a(whoosh(.14,1200,8200,.8,31),0,.6).a(dec(L('sn_dolf',.9,skip='on'),.09),.11,.85).a(gtr([pw(38,0,.5)],60,.9),.11,.62).a(dec(clash(1900,.25,93,.7,.9),.14),.11,.3);C['ok']=fin(m,.12,mid,ph=.6)
m=M(.32);m.a(dec(L('perc_snap',.9,hp=500,skip='on'),.04),0,1.).a(whoosh(.2,5200,900,.15,33),.01,.45);C['back']=fin(m,.08,room,.8)
m=M(2.6);m.a(whoosh(.3,600,9000,.95,35),0,.7).a(gtr([pw(38,0,1.8)],60,2.2),.3,.75).a(L('drum_splash_hard',.9,skip='on',d=2.,fo=.7),.3,.45).a(dec(L('drum_bass_hard',.9,skip='on'),.2),.3,.9).a(L('gl0',1.,skip='on'),.3,.7);C['vs']=fin(m,.12,mid,ph=.7)
m=M(1.8);m.a(gtr([pw(38,0,.12),pw(38,.17,.12),pw(41,.34,1.2)],60,1.7),0,.85)
for i in range(3):m.a(dec(L('drum_snare_hard',1.,skip='on'),.09),i*.17,.6).a(dec(L('drum_bass_hard',1.,skip='on'),.12),i*.17,.7)
m.a(L('drum_splash_hard',1.,skip='on',d=1.3,fo=.6),.34,.35);C['round']=fin(m,.1,mid,ph=.5)
m=M(2.2);m.a(whoosh(.3,400,8000,.9,37),0,.7)
for i in range(4):m.a(dec(L('drum_snare_hard',1.+.04*i,skip='on'),.05),i*.07,.35+.12*i)
m.a(gtr([pw(50,0,1.4)],60,1.8),.3,.8).a(gtr([(0,[74,81],1.2,120)],60,1.8),.3,.35).a(L('ult_g20',1.1,skip='on',d=1.6,fo=.6),.3,.75).a(dec(L('drum_bass_hard',.8,skip='on'),.25),.3,1.).a(L('drum_splash_hard',1.,skip='on',d=1.7,fo=.6),.3,.45);C['fight']=fin(m,.08,mid,ph=.7)
m=M(.26);m.a(dec(L('sn_dub',1.1,hp=200,skip='on'),.04),0,1.).a(dec(clash(1350,.07,95,.25,.88,.5),.04),0,.6);C['block']=fin(m,.05,room,ph=.3)
m=M(.7);m.a(dec(L('elec_filt_snare',.8,skip='on'),.12),0,.9).a(dec(L('drum_bass_hard',.8,skip='on'),.12),0,.9).a(dec(clash(760,.22,97,.6,.9,.5),.12),0,.6);C['blockH']=fin(m,.1,room,ph=.6)
m=M(1.3);m.a(clash(2300,.5,99,1.3,.93,.7),0,1.).a(zap(.4),.0,.7).a(dec(L('drum_snare_hard',1.2,skip='on'),.05),0,.6).a(whoosh(.3,9000,2000,.05,39),.02,.35);C['parry']=fin(m,.18,mid)
m=M(.8);m.a(whoosh(.09,1500,8000,.85,41),0,.5).a(dec(L('sn_dolf',.8,skip='on'),.1),.07,1.).a(gtr([pw(50,0,.22)],60,.5),.07,.6).a(zap(.3),.07,.4);C['counter']=fin(m,.08,room,ph=.6)
bp=160;n=[pw(38,0,.4),pw(38,.75,.2),pw(41,1.,.4),pw(43,1.5,.4),pw(45,2.,.4),pw(50,2.5,3.5)];ld=[(2.5,74,.25,118),(2.75,77,.25,118),(3.,79,.25,120),(3.25,81,.25,120),(3.5,86,3.,124)];m=M(3.4);m.a(gtr(n,bp,3.4),0,.8).a(gtr(ld,bp,3.4),0,.42)
for t in (0,.75,1,1.5,2,2.5):m.a(dec(L('drum_bass_hard',.95,skip='on'),.14),t*60/bp,.8)
for t in (1,2,2.25,2.5):m.a(dec(L('drum_snare_hard',1.,skip='on'),.09),t*60/bp,.6)
m.a(L('drum_splash_hard',.95,skip='on',d=2.2,fo=.8),2.5*60/bp,.5);C['win']=fin(m,.12,mid,ph=.4)
x=gtr([pw(38,0,3.4)],60,3.6);r=np.interp(np.arange(len(x))/SR,[0,.35,2.4,3.6],[1.,1.,.5,.42]);ix=np.cumsum(r);ix=ix[ix<len(x)-1];x=np.stack([np.interp(ix,np.arange(len(x)),x[:,c]) for c in(0,1)],1)
m=M(3.);m.a(x[:int(2.9*SR)]*np.exp(-np.arange(int(2.9*SR))/(1.1*SR))[:,None],0,.85).a(dec(L('drum_bass_hard',.7,skip='on'),.3),0,1.).a(L('vinyl_backspin',.6,skip='on',d=1.4,fo=.5) if 0 else L('bass_drop_c',.9,skip='on',d=2.,fo=.7),.1,.4).a(L('drum_splash_hard',.6,skip='on',d=2.4,fo=.9),0,.3);C['lose']=fin(m,.16,mid,ph=.6)
SETS=dict(A=A,B=B,C=C)
def band(x):   # 手机喇叭能放出来的那一段有多响
    y=F(x,'highpass',500);n=min(len(y),int(.3*SR));e=[np.sqrt((y[i:i+int(.05*SR)]**2).mean()) for i in range(0,max(1,len(y)-int(.05*SR)),int(.025*SR))];return 20*np.log10(max(e)+1e-9)
TGT=dict(select=-24,ok=-17,back=-24,vs=-13.5,round=-15,fight=-12.5,block=-18.5,blockH=-15.5,parry=-13.5,counter=-15,win=-15.5,lose=-17)   # 各声音在手机频段里该有多响（最响的 50 毫秒）
os.makedirs('ui3',exist_ok=True)
for s,O in SETS.items():
    print(s,end=' ')
    for k,x in O.items():
        g=10**((TGT[k]-band(x))/20);y=x*g;p=np.abs(y).max()
        if p>.98:y=np.where(np.abs(y)>.7,np.sign(y)*(.7+.28*np.tanh((np.abs(y)-.7)/.28)),y)
        save(y,f'ui3/{s}_{k}.wav');cen=np.abs(np.fft.rfft(y.mean(1)))**2;fr=np.fft.rfftfreq(len(y),1/SR);print(f'{k}:{band(y):.0f}/pk{p:.2f}/{(cen*fr).sum()/cen.sum():.0f}Hz',end=' ')
    print()
