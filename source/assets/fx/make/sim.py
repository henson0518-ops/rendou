# 三维烟火模拟（算一次，烘成贴图）：python3 sim.py boom|ground|flame
import numpy as np, sys
from scipy import fft, ndimage as ni
from concurrent.futures import ThreadPoolExecutor as TP
from PIL import Image
kind=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1
NX,NY,NZ={'boom':(144,144,144),'ground':(176,112,128),'flame':(80,80,176)}[kind]
NX,NY,NZ=[int(n*Q)//2*2 for n in (NX,NY,NZ)]
rng=np.random.default_rng(7); pool=TP(4); f4=np.float32
X,Y,Z=np.meshgrid(np.arange(NX,dtype=f4),np.arange(NY,dtype=f4),np.arange(NZ,dtype=f4),indexing='ij')
kx=2*np.pi*fft.fftfreq(NX)[:,None,None];ky=2*np.pi*fft.fftfreq(NY)[None,:,None];kz=2*np.pi*fft.rfftfreq(NZ)[None,None,:]
k2=(2-2*np.cos(kx))+(2-2*np.cos(ky))+(2-2*np.cos(kz));k2[0,0,0]=1;k2=k2.astype(f4)
def noise(sc,s,shape=None):
    shape=shape or (NX,NY,NZ); r=np.random.default_rng(s).standard_normal(shape).astype(f4)
    n=ni.gaussian_filter(r,sc,mode='wrap'); return n/n.std()
def curl(sc,s):
    a,b,c=noise(sc,s),noise(sc,s+1),noise(sc,s+2); g=np.gradient
    return (2*Q)**2*np.stack([g(c,axis=1)-g(b,axis=2),g(a,axis=2)-g(c,axis=0),g(b,axis=0)-g(a,axis=1)])
u=np.zeros((3,NX,NY,NZ),f4); T=np.zeros((NX,NY,NZ),f4); S=np.zeros_like(T); A=np.zeros_like(T)
def proj(u,div=None):
    d=(u[0]-np.roll(u[0],1,0))+(u[1]-np.roll(u[1],1,1))+(u[2]-np.roll(u[2],1,2))
    if div is not None: d=d-div
    p=fft.irfftn(-fft.rfftn(d,workers=4)/k2,s=d.shape,workers=4).astype(f4)
    u[0]-=np.roll(p,-1,0)-p;u[1]-=np.roll(p,-1,1)-p;u[2]-=np.roll(p,-1,2)-p
def adv(fs,dt):
    c=np.stack([X-dt*u[0],Y-dt*u[1],Z-dt*u[2]])
    np.clip(c[0],0,NX-1,c[0]);np.clip(c[1],0,NY-1,c[1]);np.clip(c[2],0,NZ-1,c[2])
    return list(pool.map(lambda f:ni.map_coordinates(f,c,order=1,mode='nearest'),fs))
def conf(eps):
    g=np.gradient; w=np.stack([g(u[2],axis=1)-g(u[1],axis=2),g(u[0],axis=2)-g(u[2],axis=0),g(u[1],axis=0)-g(u[0],axis=1)])
    m=np.sqrt((w**2).sum(0)); n=np.stack(g(m)); n/=np.sqrt((n**2).sum(0))+1e-4
    u[:]+=eps*2*Q*np.cross(n,w,axis=0).astype(f4)
cx,cy=NX/2,NY/2;V=2*Q
def ramp(t):   # 温度→颜色（线性光）
    p=np.array([0,.12,.28,.45,.62,.8,1.0]); c=np.array([[0,0,0],[.10,.006,.002],[.55,.035,.006],[1.4,.17,.012],[2.3,.55,.05],[3.2,1.35,.2],[4.2,2.9,1.0]])
    return np.stack([np.interp(t,p,c[:,i]) for i in range(3)],-1).astype(f4)
def render(T,S,up=1,kS=.09,kT=.05,em=.085):
    # 沿 Y 看过去；光从左上打；返回 HxW RGBA
    det=1+.0*T
    T=np.clip(T,0,1);S=np.clip(S,0,None)
    sh=np.cumsum(S[:,:,::-1],2)[:,:,::-1]*.05
    sh2=np.cumsum(S,0)*.035
    L=np.exp(-sh)*.55+np.exp(-sh2)*.35+.10
    C=ramp(T); a=1-np.exp(-(S*kS+np.clip(T-.12,0,1)*kT*2.0))
    glow=ni.gaussian_filter(np.clip(T-.3,0,1),6)[...,None]*np.array([1.1,.30,.06],f4)
    rgb=np.zeros((T.shape[0],T.shape[2],3),f4); tr=np.ones(T.shape[::2],f4)
    smoke=np.array([.115,.085,.082],f4)
    for j in range(T.shape[1]):
        s=S[:,j];col=smoke*(L[:,j,:,None]*1.0)+glow[:,j]*.55
        aa=a[:,j]; w=(1-np.exp(-s*kS))
        rgb+=tr[...,None]*(col*w[...,None]+C[:,j]*(em*(T[:,j]>.02))[...,None])
        tr*=1-aa
    rgb=np.transpose(rgb,(1,0,2))[::-1];al=(1-tr).T[::-1]
    return rgb,al
def save(fr,name,cell):
    # fr: list of (rgb,al)；色调映射 + 合成一张大图（直通 alpha）
    n=len(fr);out=[]
    for rgb,al in fr:
        m=1-np.exp(-rgb*1.25); m=np.clip(m,0,1)**(1/2.0)
        lum=m.max(-1); a=np.clip(np.maximum(al,np.clip(lum*1.15-.04,0,1)),0,1)
        c=np.clip(m/np.maximum(a[...,None],.02),0,1)
        im=np.dstack([c,a]);h,w=a.shape
        pm=np.dstack([m*1.0,a]);pm=np.stack([ni.zoom(pm[...,i],(cell[1]/h,cell[0]/w),order=3) for i in range(4)],-1);pm=np.clip(pm,0,1)
        # 轻锐化
        bl=np.stack([ni.gaussian_filter(pm[...,i],1.3) for i in range(4)],-1);pm=np.clip(pm+(pm-bl)*.7,0,1)
        a=pm[...,3];c=np.clip(pm[...,:3]/np.maximum(a[...,None],.02),0,1);out.append((np.dstack([c,a])*255+.5).astype(np.uint8))
    np.save(name+'.npy',np.stack(out))
    k=int(np.ceil(np.sqrt(n)));H,W=cell[1],cell[0];sheet=np.zeros((H*((n+k-1)//k),W*k,4),np.uint8)
    for i,o in enumerate(out): sheet[i//k*H:i//k*H+H,i%k*W:i%k*W+W]=o
    Image.fromarray(sheet).save(name+'.png')
    bg=Image.new('RGBA',(W*k,sheet.shape[0]),(38,24,48,255));bg.alpha_composite(Image.fromarray(sheet));bg.convert('RGB').save(name+'_prev.png')
fr=[]
if kind=='boom':
    r0=13*Q;n1=noise(5*Q,1);n2=noise(2.2*Q,4)
    R=np.sqrt((X-cx)**2+(Y-cy)**2+(Z-NZ*.42)**2)
    m=np.clip((r0*(1+.30*n1+.12*n2)-R)/2+.5,0,1);T=m*1.0;S=m*.5
    d=np.stack([X-cx,Y-cy,Z-NZ*.42])/(R+1);jet=np.clip(1+.55*noise(7*Q,9),.2,2.6)
    u=(d*m*2.6*V*jet).astype(f4)+curl(4*Q,20)*m*1.4
    steps=104;every=4;cn=np.clip(1+.5*noise(4*Q,77),.2,2.2)
    for i in range(steps):
        dt=1.0;cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.4*Q);cl=np.clip(1.25+1.1*cl/cl.std(),.1,4);hot=np.clip(T-.35,0,1)
        div=hot*(.95*np.exp(-i/6.5))*cn
        u[2]+=dt*(T*.032*Q-S*.004);conf(.16)
        if i%6==0 and i<50:u+=curl(3*Q,40+3*i)*np.clip(T+S*.3,0,1)*.10
        proj(u,div)
        r=adv([u[0],u[1],u[2],T,S],dt);u=np.stack(r[:3])*.985;T,S=r[3],r[4]
        T=np.maximum(0,T-(.0062+.028*(T<.5)*T)*cl-.004*(i>40));S=S*.985+np.clip(.55-T,0,1)*(T>.05)*.09
        if i>60:S*=.965
        if i%every==0:fr.append(render(T,S));print(i,T.max(),S.max(),abs(u).max(),flush=True)
    save(fr,'boom',(256,256))
if kind=='ground':
    n1=noise(5*Q,int(sys.argv[3]) if len(sys.argv)>3 else 11);n1=.5*(n1+n1[::-1])*1.3;n2=noise(2.2*Q,4);r=np.sqrt((X-cx)**2+(Y-cy)**2);R=np.sqrt(((X-cx)*.62)**2+((Y-cy)*.8)**2+(Z*1.1)**2);cn=np.clip(1+.6*noise(4*Q,77),.2,2.4)
    m=np.clip((13*Q*(1+.3*n1+.12*n2)-R)/2+.5,0,1);T=m*1.0;S=m*.6
    u=np.stack([(X-cx)/(R+1)*3.4*V,(Y-cy)/(R+1)*2.6*V,(np.clip(1-r/(8*Q),0,1)*3.4+.5)*V]).astype(f4)*m*np.clip(1+.5*noise(6*Q,9),.2,2.5)+curl(4*Q,20)*m*1.4
    floor=np.clip(1-Z/(3*Q),0,1)
    for i in range(112):
        hot=np.clip(T-.35,0,1);cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.4*Q);cl=np.clip(1.2+1.0*cl/cl.std(),.1,4);div=hot*(.82*np.exp(-i/9))*cn
        # 地面：镜像挡板（靠近地面竖直速度归零）
        u[2]+=T*.075*Q-S*.003;conf(.17)
        if i<20:u[2]+=np.clip(1-r/(11*Q),0,1)*(T>.1)*.44*Q*cn;T=np.maximum(T,np.clip(1.15-R/(9*Q),0,1))
        if i%6==0 and i<50:u+=curl(3*Q,40+3*i)*np.clip(T+S*.3,0,1)*.10
        for _ in range(2):
            u[2]*=1-floor*(u[2]<0)*1.0;proj(u,div)
        rr=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(rr[:3])*.985;T,S=rr[3],rr[4]
        dust=np.exp(-((r-(10+i*1.5)*Q)/(5*Q))**2)*np.exp(-Z/(4*Q))*np.clip(1+.6*n2,0,3)*(i<26)*.10;S=S+dust
        T=np.maximum(0,T-(.0056+.026*(T<.5)*T)*cl-.004*(i>44));S=S*.986+np.clip(.55-T,0,1)*(T>.05)*.085
        if i>66:S*=.965
        if i%4==0:fr.append(render(T,S));print(i,T.max(),S.max(),abs(u).max(),flush=True)
    save(fr,'ground',(352,256))
if kind=='flame':
    N=24;ev=3;warm=130;tot=warm+N*ev*2;
    r=np.sqrt((X-cx)**2+(Y-cy)**2)
    for i in range(tot):
        g=ni.gaussian_filter(np.random.default_rng(1000+i//2).standard_normal((NX,NY)),3.2*Q);g/=g.std()
        g2=ni.gaussian_filter(np.random.default_rng(5000+i//5).standard_normal((NX,NY)),5*Q);g2/=g2.std()
        rs=np.sqrt(r**2+((Z-24*Q)*1.0)**2);src=np.clip((14*Q*(1+.35*g2+.15*g)[:,:,None]-rs)/3+.3,0,1)
        T=np.maximum(T,src*1.0);u[2]+=T*.095*Q;u[2]+=src*.10
        u[0]-=(X-cx)*.0006*(T>.1);u[1]-=(Y-cy)*.0006*(T>.1)
        conf(.13);proj(u,src*.08)
        rr=adv([u[0],u[1],u[2],T],1.0);u=np.stack(rr[:3])*.99;T=rr[3]
        T=np.maximum(0,T-.0098-.014*(T<.55));u[2][:,:,-14:]*=.9;T[:,:,:int(8*Q)]*=.6;T[:,:,-10:]*=.8;u[2][:,:,:6]*=.5
        if i>=warm and (i-warm)%ev==0:fr.append(render(T,S,kT=.085,em=.062/Q))
        if i%20==0:print(i,T.max(),abs(u).max(),flush=True)
    out=[]
    for i in range(N):   # 首尾交叉淡化成循环
        w=i/N;a,b=fr[i+N],fr[i];out.append((a[0]*(1-w)+b[0]*w,a[1]*(1-w)+b[1]*w)) if False else out.append((fr[i][0]*w+fr[i+N][0]*(1-w),fr[i][1]*w+fr[i+N][1]*(1-w)))
    save(out,'flame',(128,256))
