# 焚天隆的铁壳火雷：雕一个压在地上的铁疙瘩，从斜上方看下去渲出来。左格＝冷的铁（有颜色），右格＝会发光的缝和炉心（游戏里按烧到几成叠加）
# 用法：python3 mine.py → ../fx_mine.webp
import numpy as np,os
from PIL import Image
from spirit import noise,smin,smax,rot,V2,f4
A=lambda *a:np.array(a,f4)
def shape(P):   # y 朝上，地面 y=0；半径约 1
    x,y,z=P[...,0],P[...,1],P[...,2];r=np.hypot(x,z);a=np.arctan2(z,x)
    n=noise(P,1.7)*.012+noise(P,5.)*.005
    base=smax(np.abs(y-.13)-.13,r-1.0,.07)                                   # 厚底盘
    rim=np.sqrt((r-.86)**2+(y-.27)**2)-.085;base=smin(base,rim,.04)            # 一圈卷起来的边
    dome=np.sqrt((x/.72)**2+((y-.18)/.50)**2+(z/.72)**2);dome=(dome-1)*.46     # 中间的壳
    seg=np.abs(np.mod(a/(2*np.pi)*8+.5,1)-.5)*2*np.pi*r/8                      # 离最近一条缝多远
    cut=np.maximum(.045-seg,.30-r);dome=smax(dome,-np.maximum(-cut,-(.64-r))-.0,.02) if 0 else dome
    g=np.clip(1-seg/.052,0,1)*(r>.24)*(r<.70);dome=dome+.075*g                # 八条往外裂的缝
    core=np.sqrt(x*x+(y-.60)**2*2.2+z*z)-.235;cup=np.abs(r-.27)-.045;cup=smax(cup,np.abs(y-.64)-.075,.03)
    d=smin(base,dome,.03);d=np.maximum(d,-(np.sqrt(x*x+(y-.78)**2+z*z)-.25));d=smin(d,cup,.03);d=np.minimum(d,core+.05)
    k=np.mod(a/(2*np.pi)*8,1)-.5;ra=k*2*np.pi/8;cx=r*np.cos(ra)-.86;cz=r*np.sin(ra)
    d=smin(d,np.sqrt(cx**2+((y-.36)*1.2)**2+cz**2)-.066,.015)                 # 铆钉
    q=np.mod(a/(2*np.pi)*4+.5,1)-.5;ra=q*2*np.pi/4;X=r*np.cos(ra);Z=r*np.sin(ra);claw=np.sqrt(np.maximum(np.abs(X-.98)-.13,0)**2+np.maximum(np.abs(y-.09)-.05,0)**2+np.maximum(np.abs(Z)-.10,0)**2)-.05
    d=smin(d,claw,.03)                                                       # 四只爪扣住地面
    glow=(y>.14)*np.maximum(g*(dome<.09),np.exp(-(np.maximum(core+.05,0)/.012)))*(r<.72)
    glow=np.maximum(glow,.75*np.exp(-((r-.745)/.022)**2)*(y<.33)*(y>.16))      # 壳和底盘之间一圈漏光
    return d-n,glow
def render(W=290,H=145,ss=3):
    w,h=W*ss,H*ss;sc=2.42/w;X,Y=np.meshgrid((np.arange(w)+.5)*sc-1.21,(h-np.arange(h)-.5)*sc-.37);t=.30;c,s=np.cos(t),np.sin(t)   # 斜着看下去约 17 度
    U=A(0,c,-s);D=A(0,-s,-c);O=np.stack([X.ravel(),Y.ravel()*0,X.ravel()*0],-1).astype(f4)+Y.ravel()[:,None].astype(f4)*U-D*2.6;N=len(O);T=np.zeros(N,f4);al=np.arange(N);hit=np.zeros(N,bool)
    for i in range(150):
        d=shape(O[al]+D*T[al][:,None])[0];q=d<.002;hit[al[q]]=True;T[al]+=np.maximum(d*.7,.0015);al=al[(~q)&(T[al]<5)]
        if not len(al):break
    I=np.where(hit)[0];P=O[I]+D*T[I][:,None];e=.004;E3=np.eye(3,dtype=f4);g=np.stack([shape(P+E3[k]*e)[0]-shape(P-E3[k]*e)[0] for k in range(3)],-1);g/=np.linalg.norm(g,axis=1)[:,None]+1e-6
    ao=np.ones(len(I),f4)
    for q in(.04,.10,.22):ao-=np.clip(q-shape(P+g*q)[0],0,None)*(.9/q)*.30
    ao=np.clip(ao,.1,1);ao*=np.clip(.35+P[:,1]*2.2,.35,1)
    L=A(-.45,.80,.42);L/=np.linalg.norm(L);hv=L-D;hv/=np.linalg.norm(hv);di=np.clip(g@L,0,1);sp=np.clip(g@hv,0,1);rim=np.clip(1+g@D,0,1)**2.6;up=np.clip(g[:,1],0,1)
    ru=np.clip(noise(P,2.4)*1.2+noise(P,6.)*.7+.02,0,1)[:,None]          # 锈和黑铁混着
    al=A(.085,.075,.088)*(1-ru)+A(.17,.080,.052)*ru
    col=al*(.42+2.3*di[:,None]*A(1.,.90,.80)+.30*up[:,None]*A(.8,.6,.9))*ao[:,None]+(sp**30*.55+sp**7*.09)[:,None]*A(1.,.85,.7)*ao[:,None]+(rim*.42*ao)[:,None]*A(1.,.55,.38)
    gl=shape(P)[1];C=np.zeros((N,4),f4);G=np.zeros((N,4),f4);C[I,:3]=np.clip(col,0,1)**(1/1.55);C[I,3]=1
    near=np.clip(gl,0,1)[:,None];G[I,:3]=np.clip(near**.8*A(1.,.62,.20)*1.05+near**3*A(.0,.30,.55),0,1);G[I,3]=1
    # 缝里的光映到旁边的铁上
    import scipy.ndimage as ni
    g2=G[:,:3].reshape(h,w,3);bl=ni.gaussian_filter(g2,(6*ss,8*ss,0))*2.6+ni.gaussian_filter(g2,(2*ss,2*ss,0))*.6;m=C[:,3].reshape(h,w);nl=np.zeros((h*w),f4);nl[I]=.35+.65*di;bl=bl*nl.reshape(h,w)[...,None]*A(1.,.42,.16)*m[...,None]
    Gt=np.clip(g2+bl,0,1);f=lambda a:a.reshape(H,ss,W,ss,-1).mean((1,3));a=f(m[...,None]);c0=f(C[:,:3].reshape(h,w,3)*m[...,None])/np.maximum(a,.01);g0=f(Gt)
    o=np.zeros((H,W*2,4));o[:,:W]=np.dstack([c0,a]);k=g0.max(-1,keepdims=True);o[:,W:]=np.dstack([g0/np.maximum(k,.01),k]);return (o.clip(0,1)*255).astype(np.uint8)
if __name__=='__main__':
    f=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../fx_mine.webp');im=render();Image.fromarray(im).save(f,'WEBP',quality=82,alpha_quality=85,method=6);print(im.shape,os.path.getsize(f)/1024,'KB')
