# 雪山第二版：和 peak.py 同一座山（同样的公式，轮廓不变），采样更密，重新打光：岩层、冰面、雪檐、投影
import numpy as np,sys,os
from PIL import Image
from planet_ns import ns,fbm,ss
S3=lambda a,b,c=None:np.stack([a,b,a*0 if c is None else c],-1).astype(np.float32)
def make(x0,x1,sc,ssn):   # x0..x1：原图里的哪一段；sc：放大几倍；ssn：再多采几倍缩回去
    q=sc*ssn;W=round((x1-x0)*q);Z=round(520*max(1,q*.8));zq=Z/520;x=(x0+(np.arange(W)+.5)/q)[None].repeat(Z,0).astype(np.float32);z=((np.arange(Z)+.5)/zq)[:,None].repeat(W,1).astype(np.float32)
    def rid(X,Y,o=8):
        r=0;a=.5;w=1
        for i in range(o):
            n=1-np.abs(2*ns(S3(X,Y,X*0+i*7.3))-1);n=n*n*w;w=np.clip(n*1.8,0,1);r=r+a*n;X=X*2.03+3.1;Y=Y*2.03+1.7;a*=.5
        return r
    def pk(cx,cz,h,rx,rz):d=np.sqrt(((x-cx)/rx)**2+((z-cz)/rz)**2);return h*np.clip(1-d,0,None)**1.12
    def N0(h,q,zq):a=np.gradient(h,axis=1)*q;b=np.gradient(h,axis=0)*zq;return 1.15/np.sqrt(a*a+b*b+1.3225)
    env=np.maximum.reduce([pk(880,280,800,690,400),pk(330,330,430,480,330),pk(1330,340,470,470,330),pk(-20,400,360,480,300),pk(1640,380,370,430,300),pk(620,190,250,360,200),pk(1160,180,230,340,200)])
    h=env*(.60+.52*rid(x/210,z/210+4))+38*rid(x/90,z/90);h=np.minimum(h,735)
    # 岩层：一层层的硬石头往外凸、软石头往里凹，斜着走；只影响打光，不动轮廓
    warp=26*(fbm(S3(x/70,z/70),4)-.5)+7*(ns(S3(x/11,h/14))-.5);warp=warp+34*(ns(S3(x/160,z/160+5))-.5);h9=h+.24*x+warp;lay=h9/19.+1.3*(ns(S3(h9/37,h9*0+7))-.5);vis=ss(.40,.62,fbm(S3(x/44+3,h/30),3));fr=lay-np.floor(lay);idl=np.floor(lay);hard=ns(S3(idl*7.7,idl*0+3));pre=np.clip(ss(.47,.66,N0(h,q,zq)),0,1);bump=(ss(.0,.10+.3*(1-hard),fr)*ss(1.,.60,fr))*(.5+4.6*hard*vis)*(1-.9*pre)
    det=6*(rid(x/26,h/40+z/60,4)-.4)+2.2*(fbm(S3(x/5,h/6),3)-.5)
    H=h+bump+det;gx=np.gradient(H,axis=1)*q;gz=np.gradient(H,axis=0)*zq;g0x=np.gradient(h,axis=1)*q;g0z=np.gradient(h,axis=0)*zq
    N=lambda a,b:(lambda n:n/np.linalg.norm(n,axis=-1,keepdims=True))(np.stack([-a,np.ones_like(a)*1.15,b],-1))
    n=N(gx,gz);n0=N(g0x,g0z);L=np.array([-.66,.52,.54]);L/=np.linalg.norm(L);di=np.clip((n*L).sum(-1),0,1);bk=np.clip((n*np.array([.86,.30,-.1])).sum(-1),0,1)
    # 投影：朝着光往回走，被挡住就暗
    sh=np.ones_like(h)
    for k in range(1,26):
        d=k*(3+k*.55);dx=int(round(d*.77*q));dz=int(round(d*.63*zq));o=np.full_like(h,-1e3)
        if dx<W and dz<Z:o[dz:,dx:]=h[:Z-dz,:W-dx]
        sh=np.minimum(sh,1-ss(0,26,o-(h+d*.80)))
    m=max(1,round(5*q));cs=lambda a,r,ax:(lambda c:(np.take(c,np.clip(np.arange(a.shape[ax])+r,0,a.shape[ax]-1),ax)-np.take(c,np.clip(np.arange(a.shape[ax])-r,0,a.shape[ax]-1),ax))/(2*r))(np.cumsum(a,ax,dtype=np.float64))
    ao=np.clip(1-ss(0,34,cs(cs(h,m*2,1),m*2,0)-h),.25,1).astype(np.float32)
    sn=ns(S3(x/22,z/22));ledge=ss(.80,.98,fr)*hard*vis;snow=np.clip(ss(.47,.66,n0[...,1]+.13*(sn-.5)+.12*(n[...,1]-n0[...,1]))+.75*ledge*ss(.26,.42,n0[...,1]),0,1)*ss(170,330,h+70*ns(S3(x/40,z/40)))
    ice=.8*ss(.55,.70,fbm(S3(x/62+9,h/110),4))*ss(.46,.28,n0[...,1])*ss(150,300,h)*(1-snow)
    rk=np.array([.085,.095,.140])*(.62+.75*hard+.5*(ns(S3(x/7,h/9))-.5))[...,None]*(1-(.70*ss(.07,.0,fr)+.25*ss(.90,1.,fr))*vis)[...,None]
    st=ns(S3(x/3.2,h/60));b=rk*(1-snow[...,None])+np.array([.62,.70,.88])*(.90+.2*fbm(S3(x/9,z/9),3))[...,None]*snow[...,None];b=b*(1-ice[...,None])+np.array([.085,.165,.31])*(.45+1.1*st)[...,None]*ice[...,None]
    di=di*(.10+.90*sh);amb=np.array([.105,.150,.330])*(.35+.65*ao)[...,None]*(.6+.6*np.clip(n[...,1],0,1))[...,None]
    c=b*(1.62*di**1.1)[...,None]*np.array([1.0,1.0,1.10])+b*amb*2.1+b*bk[...,None]*ao[...,None]*np.array([.22,.46,1.05])*.75
    hv=L+np.array([0,.1,1.]);hv/=np.linalg.norm(hv);sp=np.clip((n*hv).sum(-1),0,1);c+=(ice*(sp**26*.8+.10*sp**5*st)*(.2+.8*sh))[...,None]*np.array([.70,.88,1.])+(snow*sp**14*.12*sh)[...,None]
    fog=((z/520)*.36+ss(150,20,h)*.35)[...,None];c=c*(1-fog)+np.array([.07,.12,.26])*fog
    HH=round(600*q);O=np.zeros((HH,W,4),np.float32);top=np.full(W,HH,int);Y=((759-h*.98-z*.10)*q)
    for k in range(Z):
        yk=np.clip(Y[k],0,HH-1).astype(int)
        for i in np.nonzero(yk<top)[0]:O[yk[i]:top[i],i,:3]=c[k,i];O[yk[i]:top[i],i,3]=1;top[i]=yk[i]
    O[...,:3]=np.clip(O[...,:3],0,1)**(1/1.55);A=O[...,3:];O[...,:3]*=A;O=O[:HH//ssn*ssn,:W//ssn*ssn].reshape(HH//ssn,ssn,W//ssn,ssn,4).mean((1,3));O[...,:3]/=np.maximum(O[...,3:],1e-3);return O
def im(O):return Image.fromarray((np.clip(O,0,1)*255+.5).astype(np.uint8))
w=sys.argv[1];SC=1.6
if w=='0':
    O=make(576,1168,SC,2);old=np.asarray(Image.open('src2/pk0.png').convert('RGBA'));print(O.shape,old.shape);im(O).save('m0.png')
else:im(make(0,1600,1.,2)).save('m1.png')
