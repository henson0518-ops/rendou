# 打击加厚和 K.O. 声共用的小工具（和 ../sfx_ui/make_sfx_ui.py 开头那一段一样）
# 系统音效三套：每个声音只有一个主角（起音干净）+ 一点金属 / 木头的质感 + 尾巴；第一版的教训：层太多互相糊、偏闷
import io,contextlib,sys,json
import os;_h=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,os.path.join(_h,'../sfx_ui'))
from lib import *
import ui as U
from ui import nm,rs,dec,M,plate,phone,TA,TM,TH,WB,WL,CL,CH,CR,RS
SP='/usr/share/sonic-pi/samples/';RD=os.path.join(_h,'../sfx_atk/');_c={}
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
def band(x):
    y=F(x,'highpass',500);n=min(len(y),int(.3*SR));e=[np.sqrt((y[i:i+int(.05*SR)]**2).mean()) for i in range(0,max(1,len(y)-int(.05*SR)),int(.025*SR))];return 20*np.log10(max(e)+1e-9)
boom=lambda r=1.,d=2.2:nm(L('misc_cineboom',r,skip=2.55/1,d=d,fo=.5));imp=lambda r=1.,**k:L('perc_impact1',r,skip='on',**k);imp2=lambda r=1.,**k:L('perc_impact2',r,skip='on',**k)
