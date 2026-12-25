# 雪山：两张。0 好好的；1 被雷枪打穿（中间一个洞、山顶塌掉一大块，断口是新鲜的黑石头）
import numpy as np,sys
from PIL import Image
from planet_ns import ns,fbm,ss
W,H=1600,760;Z=520;hole=(872,412,88);S3=lambda a,b,c=None:np.stack([a,b,a*0 if c is None else c],-1)
x=np.arange(W)[None].repeat(Z,0).astype(np.float32);z=np.arange(Z)[:,None].repeat(W,1).astype(np.float32)
def rid(X,Y,o=8):
    r=0;a=.5;w=1
    for i in range(o):
        n=1-np.abs(2*ns(S3(X,Y,X*0+i*7.3))-1);n=n*n*w;w=np.clip(n*1.8,0,1);r=r+a*n;X=X*2.03+3.1;Y=Y*2.03+1.7;a*=.5
    return r
def pk(cx,cz,h,rx,rz):d=np.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2);return h*np.clip(1-d,0,None)**1.12
env=np.maximum.reduce([pk(880,280,800,690,400),pk(330,330,430,480,330),pk(1330,340,470,470,330),pk(-20,400,360,480,300),pk(1640,380,370,430,300),pk(620,190,250,360,200),pk(1160,180,230,340,200)])
R1=rid(x/210,z/210+4);h0=env*(.60+.52*R1)+38*rid(x/90,z/90);h0=np.minimum(h0,735+.0*h0)
nz=fbm(S3(x/46,z/46),5);cut=500-.42*(x-905)+150*(nz-.5)+50*(np.abs(((x+z*.4)/70)%1-.5)-.25);reg=(x>690)&(x<1120);h1=np.where(reg&(h0>cut),np.minimum(h0,np.maximum(cut,0)),h0)
def shade(h,brk):
    gx=np.gradient(h,axis=1);gz=np.gradient(h,axis=0);n=np.stack([-gx,np.ones_like(h)*1.15,gz],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True);L=np.array([-.62,.55,.56]);L/=np.linalg.norm(L);di=np.clip((n*L).sum(-1),0,1);bk=np.clip((n*np.array([.8,.35,-.2])).sum(-1),0,1)
    snow=ss(.50,.76,n[...,1]+.10*(ns(S3(x/22,z/22))-.5))*ss(190,380,h+60*ns(S3(x/40,z/40)))*(1-brk)
    b=np.array([.10,.115,.16])*(.8+.5*ns(S3(x/18,z/18)))[...,None];b=b*(1-snow[...,None])+np.array([.60,.68,.84])*snow[...,None];b=b*(1-.45*brk[...,None])
    c=b*(.10+1.65*di**1.1)[...,None]*np.array([.80,.92,1.25])+b*bk[...,None]*np.array([.25,.5,1.1])*.55
    cr=ss(.05,.0,np.abs(ns(S3(x/30,z/30,x*0+3))-.5))*brk;c=c+cr[...,None]*np.array([.25,.6,1.3])*.9;fog=(np.linspace(0,1,Z)[:,None]*.42)[...,None];return c*(1-fog)+np.array([.07,.12,.26])*fog
def paint(h,c):
    O=np.zeros((H,W,4),np.float32);top=np.full(W,H,int);Y=(H-1-h*.98-z*.10)
    for k in range(Z):
        yk=np.clip(Y[k],0,H-1).astype(int)
        for i in np.nonzero(yk<top)[0]:O[yk[i]:top[i],i,:3]=c[k,i];O[yk[i]:top[i],i,3]=1;top[i]=yk[i]
    return O
def save(O,f):Image.fromarray((np.clip(O,0,1)**(1/np.array([1.5,1.5,1.5,1]))*255).astype(np.uint8)).crop((0,0,W,650)).save(f)
w=sys.argv[1]
if w=='0':save(paint(h0,shade(h0,x*0)),'pk0.png')
else:
    brk=(h0-h1>2).astype(np.float32);c=shade(h1,brk);hx,hy,hr=hole;dd=np.sqrt((x-hx)**2+((H-1-h1*.98-z*.10)-hy)**2);c=c+np.exp(-np.clip(dd-hr,0,None)/30)[...,None]*np.array([.12,.27,.60])
    O=paint(h1,c);yy,xx=np.mgrid[0:H,0:W].astype(np.float32);an=np.arctan2(yy-hy,xx-hx);jr=hr*(1+.16*(ns(S3(np.cos(an)*3.5+9,np.sin(an)*3.5+9))-.5)+.09*(ns(S3(np.cos(an)*14+9,np.sin(an)*14+9))-.5));r=np.hypot(xx-hx,yy-hy)
    r2=np.hypot(xx-hx-16,yy-hy+12)/.92;wall=(r<jr)&(r2>jr);q=np.clip((r2-jr)/26,0,1);tx=ns(S3(xx/9,yy/9));W3=(np.array([.75,.88,1.])*(1-q)[...,None]+np.array([.08,.26,.80])*q[...,None])*(.45+.8*tx)[...,None];O[wall,:3]=W3[wall];O[(r<jr)&~wall]=0
    # 从洞口往外裂开的缝
    cx=np.abs(ns(S3(np.cos(an)*5+20+.35*ns(S3(xx/60,yy/60)),np.sin(an)*5+20))-.5)*r;ck=ss(5.5,.8,cx)*ss(330,110,r+120*(ns(S3(xx/50,yy/50))-.5))*(r>jr);O[...,:3]=O[...,:3]*(1-.85*ck[...,None])+(ss(2.2,.0,cx)*ck*np.exp(-np.clip(r-hr,0,None)/110))[...,None]*np.array([.6,.9,1.3])
    edge=np.exp(-np.abs(r-jr)/3.)*(O[...,3]>0);O[...,:3]+=edge[...,None]*np.array([.6,.78,1.])*.7;save(O,'pk1.png')
