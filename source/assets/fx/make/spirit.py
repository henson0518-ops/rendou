# 安皇的雷灵：立体造型（距离场雕出来，再打光）→ 灰度贴图。python3 spirit.py 输出目录 [名字…]
# 亮度 = 打光 + 轮廓光 + 身上的雷纹；颜色在游戏里按亮度套色（紫蓝雷 / 金），所以一张图两用。
import numpy as np, sys, os
from scipy import ndimage as ni
from PIL import Image
from concurrent.futures import ThreadPoolExecutor as TP
f4=np.float32
_v=np.random.default_rng(3).standard_normal((64,64,64)).astype(f4)
def _vol(s):
    v=ni.gaussian_filter(_v,s,mode='wrap');return v/v.std()
V1,V2=_vol(1.6),_vol(3.0)
def noise(P,f,v=V1):return ni.map_coordinates(v,[(P[...,i]*f*8+7*i)%64 for i in range(3)],order=1,mode='grid-wrap')
def fbm(P,f=1.0):return noise(P,f,V2)*.6+noise(P,f*2.1)*.3+noise(P,f*4.3)*.15
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def smax(a,b,k):return -smin(-a,-b,k)
def ell(P,c,r):
    q=(P-np.array(c,f4))/np.array(r,f4);k0=np.sqrt((q**2).sum(-1));k1=np.sqrt(((q/np.array(r,f4))**2).sum(-1))+1e-6;return k0*(k0-1)/k1
def cap(P,a,b,r1,r2=None):
    a=np.array(a,f4);b=np.array(b,f4);r2=r1 if r2 is None else r2;d=b-a;t=np.clip(((P-a)@d)/(d@d),0,1);return np.sqrt(((P-a-t[...,None]*d)**2).sum(-1))-(r1+(r2-r1)*t)
def box(P,c,h,r):
    q=np.abs(P-np.array(c,f4))-(np.array(h,f4)-r);return np.sqrt((np.maximum(q,0)**2).sum(-1))+np.minimum(q.max(-1),0)-r
def bez(P,pts,r1,r2,n=7,k=.02):   # 弯角、尾巴
    p=np.array(pts,f4);t=np.linspace(0,1,n+1);m=len(p)-1
    from math import comb
    C=sum(comb(m,i)*((1-t)**(m-i)*t**i)[:,None]*p[i] for i in range(m+1));d=None
    for i in range(n):
        q=cap(P,C[i],C[i+1],r1+(r2-r1)*t[i],r1+(r2-r1)*t[i+1]);d=q if d is None else smin(d,q,k)
    return d
def mz(f,P):   # 左右对称（z 正负）
    Q=P.copy();Q[...,2]=np.abs(Q[...,2]);return f(Q)
def rot(P,ax,a):
    c,s=np.cos(a),np.sin(a);Q=P.copy();i,j=[(1,2),(2,0),(0,1)][ax];Q[...,i]=c*P[...,i]+s*P[...,j];Q[...,j]=-s*P[...,i]+c*P[...,j];return Q
M={}
def model(w,h,ext,cy=0,**k):
    def d(f):M[f.__name__]=(f,w,h,ext,cy,k);return f
    return d
# 每个造型返回 (距离, 自发光)；发光可以是 None
@model(300,360,1.0,.06,fade=.34)
def palm(P):
    P=rot(P,1,-.82);P=rot(P,2,.06)
    d=box(P,(0,0,0),(.37,.40,.13),.11);d=smin(d,ell(P,(-.22,-.18,.10),(.19,.26,.12)),.08);d=smin(d,ell(P,(.2,-.22,.08),(.17,.24,.10)),.08);d=smin(d,ell(P,(0,.30,.09),(.36,.09,.08)),.06)
    for x,l,a in ((-.29,.60,-.10),(-.10,.70,-.02),(.10,.66,.05),(.28,.50,.14)):
        p0=np.array([x,.36,.0]);p1=p0+np.array([a*.4,l*.42,.02]);p2=p1+np.array([a*.35,l*.33,-.02]);p3=p2+np.array([a*.25,l*.26,-.05])
        g=smin(cap(P,p0,p1,.095,.085),cap(P,p1,p2,.087,.078),.03);g=smin(g,cap(P,p2,p3,.079,.062),.03);d=smin(d,g,.05)
    t=smin(cap(P,(-.26,-.18,.06),(-.52,.06,.12),.125,.10),cap(P,(-.52,.06,.12),(-.66,.34,.10),.10,.07),.04);d=smin(d,t,.09)
    d=smin(d,cap(P,(0,-.34,0),(0,-1.1,-.06),.24,.28),.14)
    d=smax(d,-cap(P,(-.30,.18,.27),(.30,.10,.27),.10),.05);d=smax(d,-cap(P,(-.06,-.36,.29),(-.24,.16,.26),.09),.05)   # 掌纹
    return d,None
@model(300,360,1.0,.10,fade=.34)
def fist(P):
    P=rot(P,1,-.62);P=rot(P,0,-.10)
    d=box(P,(0,.06,-.02),(.42,.36,.28),.13)
    for i,x in enumerate((-.31,-.105,.105,.31)):
        y=.44-.03*abs(i-1.3)
        g=cap(P,(x,y,-.18),(x,y+.02,.26),.115,.12);g=smin(g,cap(P,(x,y,.28),(x,y-.36,.36),.115,.105),.03);g=smin(g,cap(P,(x,y-.36,.36),(x,y-.42,.2),.10,.09),.03);d=smin(d,g,.035)
    t=smin(cap(P,(-.40,-.12,.12),(-.34,-.08,.40),.13,.12),cap(P,(-.34,-.08,.42),(.10,-.02,.48),.12,.095),.04);d=smin(d,t,.05)
    d=smin(d,cap(P,(0,-.2,-.04),(.02,-1.2,-.06),.29,.36),.14)
    for z in range(3):d=smax(d,-(np.sqrt((P[...,1]+.62+z*.16)**2+(np.sqrt(P[...,0]**2+P[...,2]**2)-.34-z*.02)**2)-.022),.03)   # 缠手带
    return d,None
def P2(Q):return Q
@model(520,340,1.55,-.06,fx=(-1.5,-.5))
def bull(P):
    n=fbm(P*np.array([1,2.2,1.4],f4),1.2)*.016
    d=ell(P,(-.28,.04,0),(.66,.33,.30));d=smin(d,ell(P,(.16,.20,0),(.40,.36,.30)),.14);d=smin(d,ell(P,(-.78,.10,0),(.34,.32,.28)),.12)
    d=smin(d,cap(P,(.30,.18,0),(.74,.02,0),.29,.20),.12);d=smin(d,cap(P,(.76,.02,0),(1.04,-.28,0),.215,.155),.07);d=smin(d,ell(P,(1.07,-.33,0),(.145,.115,.15)),.04);d=smin(d,ell(P,(.42,-.12,0),(.26,.24,.17)),.12)
    def s(Q):
        e=bez(Q,[(.74,.16,.10),(.70,.34,.46),(1.06,.24,.60),(1.30,.56,.30)],.085,.008,9)
        e=np.minimum(e,cap(Q,(.68,.12,.14),(.52,.20,.34),.055,.02))
        f=smin(cap(Q,(.20,-.10,.17),(.46,-.46,.19),.14,.08),cap(Q,(.46,-.46,.19),(.24,-.66,.17),.07,.045),.05);f=smin(f,cap(Q,(.24,-.66,.17),(.16,-.72,.17),.06,.05),.02)
        f2=smin(cap(P2(Q),(.26,-.10,.12),(.66,-.40,.14),.13,.075),cap(P2(Q),(.66,-.40,.14),(.92,-.62,.14),.07,.045),.05);f=smin(f,f2,.03)
        g=smin(cap(Q,(-.82,-.02,.16),(-.98,-.36,.18),.18,.09),cap(Q,(-.98,-.36,.18),(-1.34,-.46,.17),.08,.045),.05);g=smin(g,cap(Q,(-1.34,-.46,.17),(-1.44,-.52,.17),.06,.05),.02)
        return e,smin(f,g,.02)
    e,l=mz(lambda Q:np.stack(s(Q)),P);d=smin(d,l,.09)-n;d=smin(d,e,.02)
    d=smin(d,bez(P,[(-1.06,.20,0),(-1.30,.30,0),(-1.28,.62,0),(-1.50,.66,0)],.045,.028,14,.05),.03)
    E=mz(lambda Q:np.exp(-((Q-np.array([.90,-.03,.185],f4))**2).sum(-1)/.0022),P)
    return d,E
def _dr(P,op):
    n=noise(P*np.array([1,1,1],f4),2.4)*.007
    d=ell(P,(-.22,.10,0),(.36,.28,.24));d=smin(d,cap(P,(-.05,.13,0),(.78,.20,0),.20,.105),.10);d=smin(d,ell(P,(.80,.25,0),(.13,.09,.12)),.05)
    J=rot(P-np.array([-.16,-.06,0],f4),2,-.62 if op else -.10);J=np.stack([J[...,0],J[...,1],J[...,2]],-1)
    d=smin(d,smin(cap(J,(-.05,-.02,0),(.80,-.05,0),.13,.07),cap(J,(.72,-.07,0),(.70,-.24,0),.05,.01),.04),.05)
    d=smax(d,-cap(P,(.10,-.02,0),(.9,.0,0),.045,.05),.03) if op else d
    def s(Q):
        e=ell(Q,(.06,.30,.13),(.24,.065,.07));e=np.minimum(e,ell(Q,(.84,.27,.10),(.05,.05,.04)))
        h=bez(Q,[(-.16,.30,.12),(-.42,.52,.18),(-.78,.46,.22),(-1.22,.78,.26)],.085,.008,9);h=np.minimum(h,bez(Q,[(-.52,.47,.18),(-.60,.66,.20),(-.76,.80,.22)],.05,.008,5))
        for i,(y,l) in enumerate(((.26,.62),(.10,.72),(-.06,.70),(-.20,.56),(-.32,.38))):h=np.minimum(h,bez(Q,[(-.30,y*.8,.16),(-.30-l*.5,y*1.1-.02,.24),(-.32-l,y*1.7+.07,.20)],.085,.006,6))
        t=None
        for x in (.26,.38,.50,.62,.74):
            q=cap(Q,(x,.06+.05*x,.09-.03*x),(x+.015,-.06-(.07 if x>.7 else 0)+.05*x,.09-.03*x),.030,.003);t=q if t is None else np.minimum(t,q)
        return np.stack([e,np.minimum(h,t)])
    e,h=mz(s,P);d=smin(d,e,.04)
    Jz=J.copy();Jz[...,2]=np.abs(Jz[...,2])
    for x in (.34,.48,.62,.74):h=np.minimum(h,cap(Jz,(x,.03,.05),(x+.01,.14,.05),.026,.003))
    d=smin(d-n,h,.02)
    E=mz(lambda Q:np.exp(-((Q-np.array([.10,.205,.20],f4))**2).sum(-1)/.0030),P)
    return d,E
@model(400,320,1.25,.06,fx=(-1.3,-.55))
def dragon(P):return _dr(P-np.array([.1,0,0],f4),True)
@model(400,320,1.25,.06,fx=(-1.3,-.55))
def dragon2(P):return _dr(P-np.array([.1,0,0],f4),False)
def _bear(P,cl):
    P=P+np.array([.14,0,0],f4)
    P=rot(P,1,-.16);n=(noise(P*np.array([1.6,.7,1.6],f4),2.2)*.6+noise(P*np.array([2.4,.9,2.4],f4),4)*.4)*.017
    d=ell(P,(-.10,-.62,0),(.60,.80,.52));d=smin(d,ell(P,(-.06,.02,0),(.52,.44,.56)),.16);d=smin(d,cap(P,(0,.20,0),(.22,.50,0),.36,.30),.12)
    d=smin(d,ell(P,(.24,.60,0),(.32,.29,.29)),.08);d=smin(d,cap(P,(.42,.62,0),(.74,.62,0),.165,.105),.06)
    j=cap(P,(.34,.42,0),(.66,.26,0),.12,.07);d=smin(d,j,.05)
    def s(Q):
        e=ell(Q,(.06,.90,.20),(.11,.11,.07));S=(.02,.10,.50);el,pw=((.50,.02,.62),(.98,.06,.26)) if cl else ((.40,-.06,.80),(.92,.20,.74))
        a=smin(cap(Q,S,el,.27,.19),cap(Q,el,pw,.19,.155),.09);a=smin(a,ell(Q,pw,(.18,.18,.17)),.06);c=None
        for i in range(4):
            z=(i-1.5)*.085;p=np.array(pw)+(np.array([.12,.06-.02*i,z]) if not cl else np.array([.12,.09-.06*i,-.05]));dv=np.array([.18,-.12,-.03]) if not cl else np.array([.08,-.05,-.17])
            q=bez(Q,[p,p+dv*.6+np.array([.05,.04,0]),p+dv],.036,.004,4);c=q if c is None else np.minimum(c,q)
        for x in (.56,.66):c=np.minimum(c,cap(Q,(x,.52,.07),(x+.01,.40,.07),.03,.003))
        c=np.minimum(c,cap(Q,(.58,.33,.05),(.59,.43,.05),.026,.003))
        return np.stack([smin(e,a,.02),c])
    b,c=mz(s,P);d=smin(d,b,.10)-n;d=np.minimum(d,c)
    E=mz(lambda Q:np.exp(-((Q-np.array([.44,.70,.19],f4))**2).sum(-1)/.0024),P)
    return d,E
@model(400,420,1.26,-.10,fade=.42)
def bear(P):return _bear(P,False)
@model(400,420,1.26,-.10,fade=.42)
def bear2(P):return _bear(P,True)
@model(420,360,1.3,.02,step=.42)
def mount(P):
    x,y,z=P[...,0],P[...,1],P[...,2];Q=np.stack([x,z*0+.3,z],-1);r=np.sqrt(x*x*.8+z*z)
    rg=1-np.abs(noise(Q,.62,V2))*.62;r2=1-np.abs(noise(Q,1.5,V2))*.6;r3=1-np.abs(noise(Q,3.4))*.5
    H=(1.02*np.exp(-(r/.40)**1.35)+.62*np.exp(-(((x-.52)**2+(z-.1)**2)/.045)**.62)+.50*np.exp(-(((x+.55)**2+(z+.05)**2)/.055)**.62))*(.46+.34*rg+.22*r2+.10*r3)-.24+.05*r2
    B=-.26-.62*np.clip(1-(r/1.02)**1.5,0,1)*(.55+.5*r2+.16*r3)
    d=np.maximum(y-H,B-y);d=smax(d,r-.90+.13*noise(Q,1.1,V2),.16);return d*.62,None
@model(320,400,1.12,.02)
def bell(P):
    x,y,z=P[...,0],P[...,1],P[...,2];r=np.sqrt(x*x+z*z);a=np.arctan2(x,z)
    t=np.clip((y+.95)/1.55,0,1);R=.58+.17*np.exp(-t*7)+.04*np.exp(-((t-.45)/.3)**2);R=np.where(y>.45,np.sqrt(np.clip(1-((y-.45)/.42)**2,0,1))*.60,R)
    b=0
    for yy,w in ((-.90,.05),(-.66,.022),(-.12,.022),(.02,.03),(.46,.03)):b=b+.030*np.exp(-((y-yy)/w)**2)
    m=np.abs(np.mod(a/(np.pi/2)+.5,1)-.5)*2;b=b+.020*np.clip((m-.88)/.06,0,1)*(np.abs(y+.38)<.28)
    u=np.mod(a/(np.pi/2)+0,1);gx=np.mod(u*5,1)-.5;gy=np.mod((y-.06)/.125,1)-.5;b=b+.050*np.clip(1-(gx*gx*3.4+gy*gy*3.4)*2,0,1)*((y>.06)&(y<.43)&(u>.1)&(u<.9))
    d=(np.sqrt((np.maximum(r-R-b,0))**2+np.maximum(-.97-y,0)**2)+np.minimum(np.maximum(r-R-b,-.97-y),0))
    d=np.where(y>.86,np.maximum(d,y-.88),d);h=np.sqrt((np.sqrt(x*x+(y-.98)**2)-.15)**2+z*z)-.045;return smin(d,h,.03)*.7,None
@model(200,200,1.0,0)
def drum(P):
    x,y,z=P[...,0],P[...,1],P[...,2];r=np.sqrt(x*x+y*y);a=np.arctan2(y,x)
    body=np.maximum(r-(.86-.0*z),np.abs(z)-.22)-.04;st=.05*np.clip(1-((np.mod(a/(2*np.pi/18),1)-.5)**2*5+((r-.80)/.05)**2*1.0)*1.0,0,1);d=body-st-.05*np.clip((r-.72)/.04,0,1)
    E=np.zeros_like(x)
    for k in range(3):   # 三巴纹：圆头，尾巴顺着外圈甩过去
        b=k*2.0944+.5;hd=.155-np.sqrt((x-.27*np.cos(b))**2+(y-.27*np.sin(b))**2)
        t=np.mod(a-b,2*np.pi)/2.6;R=.27+.24*np.clip(t,0,1)**.6;tl=np.where(t<1,.15*np.clip(1-t,0,1)**.8-np.abs(r-R),-1);E=np.maximum(E,np.clip(np.maximum(hd,tl)/.02,0,1))
    return d,E*.75*(z>.1)
def render(name):
    f,w,h,ext,cy,k=M[name];ss=2;W,H=w*ss,h*ss;sc=ext*2/W
    X,Y=np.meshgrid((np.arange(W)+.5)*sc-ext,(H/2-np.arange(H)-.5)*sc+cy);N=W*H
    O=np.stack([X.ravel(),Y.ravel(),np.full(N,1.4)],-1).astype(f4);z=O[:,2].copy();alive=np.arange(N);hit=np.zeros(N,bool);mn=np.full(N,9.,f4);st=k.get('step',.85)
    for i in range(110):
        P=O[alive];P[:,2]=z[alive];d=f(P)[0];mn[alive]=np.minimum(mn[alive],d);h1=d<.0025;hit[alive[h1]]=True;z[alive]-=np.maximum(d*st,.002);alive=alive[(~h1)&(z[alive]>-1.4)]
        if not len(alive):break
    I=np.where(hit)[0];P=O[I];P[:,2]=z[I];e=.004;g=np.stack([f(P+np.eye(3,dtype=f4)[a]*e)[0]-f(P-np.eye(3,dtype=f4)[a]*e)[0] for a in range(3)],-1);g/=np.linalg.norm(g,axis=1)[:,None]+1e-6
    ao=np.ones(len(I),f4)
    for q in (.04,.10,.2):ao-=np.clip(q-f(P+g*q)[0],0,None)*(.9/q)*.24
    ao=np.clip(ao,.12,1);L=np.array([-.45,.72,.53]);L/=np.linalg.norm(L);L2=np.array([.85,-.1,.1]);L2/=np.linalg.norm(L2)
    di=np.clip(g@L,0,1);rim=np.clip(1-g[:,2],0,1)**2.2;b=np.clip(g@L2,0,1)**2
    hv=np.array([0,0,1.])+L;hv/=np.linalg.norm(hv);sp=np.clip(g@hv,0,1)**38
    ve=np.abs(noise(P+.13*noise(P,1.7)[...,None],1.05,V2));ve2=np.abs(noise(P,2.3,V2));vein=np.clip(1-ve/.13,0,1)**1.6*np.clip(noise(P,.5,V2)*.9+.85,0,1)+.65*np.clip(1-ve2/.11,0,1)**2*np.clip(noise(P,.7,V2)*1.2+.45,0,1)
    if k.get('vein',1)==0:vein=vein*0
    lum=.02+.32*di**1.8*ao+.95*rim**1.25*(.3+.7*ao)+.22*b+.40*sp+.75*vein;lum=lum*(.35+.65*ao)
    E=f(P)[1];
    if E is not None:lum=lum+1.4*E
    out=np.zeros(N,f4);A=np.zeros(N,f4);out[I]=np.clip(lum,0,1);A[I]=1
    A=A.reshape(H,W);out=out.reshape(H,W)
    fd=k.get('fade')
    if k.get('fx'):   # 往后散成一缕一缕的
        a0,a1=k['fx'];q=np.clip((X-a0)/(a1-a0),0,1);nz=noise(np.stack([X*.35,Y*1.5,X*0],-1).reshape(-1,3).astype(f4),1.6).reshape(H,W);A*=np.clip((q*2.6-1.0-nz*.55)*1.6+.5,0,1)*(q<1)+(q>=1)
    if fd:nz=noise(np.stack([X*1.5,Y*.4,X*0],-1).reshape(-1,3).astype(f4),1.6).reshape(H,W);q=np.clip((np.arange(H)[::-1]/H)/fd,0,1)[:,None];A*=np.clip((q*2.4-.7-nz*.5)*1.4+.5,0,1)*(q<1)+(q>=1)
    out=(out*A).reshape(h,ss,w,ss).mean((1,3));A=A.reshape(h,ss,w,ss).mean((1,3));out=out/np.maximum(A,.01)
    return name,(np.dstack([out,out,out,A]).clip(0,1)*255).astype(np.uint8)
def scales(w=256,h=96):   # 龙身：一节 256 像素，左右能接上；上边是背鳍，中间鳞片，下边腹甲
    S=2;X,Y=np.meshgrid((np.arange(w*S)+.5)/S,(np.arange(h*S)+.5)/S);v=(Y-h*.56)/(h*.36);b=np.abs(v)<1;nz=np.sqrt(np.clip(1-v*v,0,1));vv=np.arcsin(np.clip(v,-1,1))
    L=np.zeros_like(X)
    row=vv/.36;ri=np.floor(row);L0=np.full_like(X,-1.)
    for k in (0,1,2):   # 叠鳞
        rr=ri+1-k;cx=(np.floor((X+(rr%2)*8)/16)+.5)*16-(rr%2)*8;q=np.sqrt(((X-cx)/9)**2+((row-rr+.2)/1.15)**2);m=(q<1)&(L0<0);L=np.where(m,.16+.55*np.clip(q,0,1)**5+.12*(1-q),L);L0=np.where(m,1,L0)
    L=L*(.35+.65*nz)+.9*(1-nz)**2.2
    bl=v>.52;bx=np.mod(X/12.8,1);L=np.where(bl,(.30+.45*bx**4)*(.4+.6*nz)+.7*(1-nz)**2,L)
    f=np.mod(X/25.6,1);fin=(Y<h*.56-h*.36*.86)&(Y>h*.56-h*.36*.86-(1-np.abs(f*1.5-.55)*1.5).clip(0)*h*.24);L=np.where(fin&~b,.35+.6*f,L)
    n1=np.abs(np.sin(X/256*2*np.pi*2+2.2*np.sin(X/256*2*np.pi*3+1)+v*2.6));L=L+.7*np.clip(1-n1/.10,0,1)**1.5*b
    A=(b|fin).astype(float);L=(L*A).reshape(h,S,w,S).mean((1,3));A=A.reshape(h,S,w,S).mean((1,3));L=L/np.maximum(A,.01)
    return (np.dstack([L,L,L,A]).clip(0,1)*255).astype(np.uint8)
def eye(w=360,h=220):   # 天眼：睁开的一只眼。眼皮是一圈圈的褶，虹膜是往外放射的丝，竖瞳；外圈往外窜火丝
    S=2;X,Y=np.meshgrid(((np.arange(w*S)+.5)/S-w/2)/(w*.40),((np.arange(h*S)+.5)/S-h/2)/(w*.40))
    nz=lambda f,o=0:fbm(np.stack([X*f+o,Y*f,X*0+o],-1).reshape(-1,3).astype(f4)).reshape(X.shape)
    n1=nz(1.2,3);n2=nz(2.6,9);q=np.clip(1-np.abs(X)**1.9,0,1);up=.40*q**.86;lo=.33*q**.92;sd=np.where(Y<0,-Y-up,Y-lo)+.012*n2   # <0 在眼睛里
    sd=np.where(np.abs(X)>1,np.maximum(sd,np.abs(X)-1),sd);th=np.arctan2(Y,X);r=np.hypot(X,Y+.01)
    lid=np.clip(1-np.abs(sd)/.030,0,1)**1.3+.75*np.clip(1-np.abs(sd-.075-.03*n1)/.022,0,1)**1.6*np.clip(1.15-np.abs(X),0,1)+.45*np.clip(1-np.abs(sd-.15-.05*n1)/.018,0,1)**1.6*np.clip(1-np.abs(X),0,1)
    ra=np.clip(np.sin(th*23+n1*3)*.5+.5,0,1)**5*np.clip(1-sd/.34,0,1)**1.4*(sd>0)*np.clip(.7+n2,0,1)
    R=.35;ir=np.clip((R-r)/.02,0,1);fib=np.clip(.5+.5*np.sin(th*46+4*n2+6*r),0,1)**2*.5+np.clip(.5+.5*np.sin(th*17+3*n1),0,1)**3*.4
    slit=np.clip((np.abs(X)-.052*np.sqrt(np.clip(1-(Y/.27)**2,0,1)))/.02,0,1);I=(.16+fib*(.30+.55*(r/R))+.45*np.clip(1-np.abs(r-R*.93)/.035,0,1)+.75*np.clip(1-np.abs(np.abs(X)-.06)/.05,0,1)*(np.abs(Y)<.25))*slit
    sc=.13+.12*(.5+n1)+.55*np.exp(-((r-R).clip(0)/.10))+.35*np.clip(1-np.abs(nz(1.9,21))/.07,0,1)**2*np.clip(r-.3,0,1)*1.6;ins=np.clip(-sd/.012,0,1);sh=np.clip((-sd+.02)/.16,0,1)
    L=ins*(sc*(1-ir)+I*ir)*(.25+.75*sh)+lid+.8*ra;A=np.clip(np.maximum(ins,np.clip(lid*1.3,0,1)),0,1);A=np.maximum(A,np.clip(ra*1.2,0,1));A=np.maximum(A,.55*np.clip(1-sd/.22,0,1)**1.5)
    e=np.clip((1.22-np.abs(X))/.1,0,1)*np.clip((h/w/.8-.02-np.abs(Y))/.08,0,1);A=A*e;L=np.clip(L,0,1)
    L=(L*A).reshape(h,S,w,S).mean((1,3));A=A.reshape(h,S,w,S).mean((1,3));L=L/np.maximum(A,.01);return (np.dstack([L,L,L,A]).clip(0,1)*255).astype(np.uint8)
def pack(od,dst):   # 拼成一张 + 位置表
    N=['bear','bear2','mount','palm','fist','bull','dragon','dragon2','bell','drum','scales','eye'];S={};R=[['bear','bear2','mount','palm'],['bull','dragon','dragon2','drum'],['fist','bell','scales','eye']];y=0;tab={};W=0
    for row in R:
        x=0;hh=0
        for n in row:
            im=Image.fromarray(globals()[n]()) if n in('scales','eye') else Image.open(f'{od}/{n}.png');S[n]=(im,x,y);tab[n]=[x,y,im.width,im.height];x+=im.width+2;hh=max(hh,im.height)
        W=max(W,x);y+=hh+2
    o=Image.new('RGBA',(W,y));[o.paste(im,(x,yy)) for im,x,yy in S.values()];o=o.resize((W//4*1,y//4*1),Image.LANCZOS);o.save(dst,'WEBP',quality=62,alpha_quality=60,method=6)   # 只当“里面的一团光”用，四分之一大小就够，清楚的线条在 strand.py
    print(tab,o.size,os.path.getsize(dst)//1024,'KB')
if __name__=='__main__':
    od=sys.argv[1];nm=[n for n in sys.argv[2:] or M if n in M]
    with TP(4) as ex:
        for n,im in ex.map(render,nm):Image.fromarray(im).save(f'{od}/{n}.png')
    pack(od,os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fx_spirit.webp'))
