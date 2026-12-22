# 月亮：球面高度场（几千个环形山 + 月海 + 辐射纹），侧光打出明暗，再压成贴图
import numpy as np
from scipy import ndimage as ni
from PIL import Image
f=np.float32;N=1200;R=np.random.default_rng(21)
v,u=np.mgrid[-1.004:1.004:N*1j,-1.004:1.004:N*1j].astype(f);r2=u*u+v*v;z=np.sqrt(np.clip(1-r2,0,1));P=np.stack([u,v,z],-1);inside=r2<1
def sph(sc,s):
    q=ni.gaussian_filter(np.random.default_rng(s).standard_normal((112,112,112)).astype(f),sc,mode='wrap');q/=q.std();return ni.map_coordinates(q,[(P[...,i]*48+56)%112 for i in (0,1,2)],order=3,mode='wrap')
h=np.zeros((N,N),f);alb=np.zeros((N,N),f)
low=sph(12,int(__import__('sys').argv[1]) if len(__import__('sys').argv)>1 else 1)+.42*sph(6,2)+.26*sph(3,3)+.14*sph(1.4,4)
mare=1/(1+np.exp(-(low+.35*u*-1-.12)*3.2))         # 月海：低频噪声圈出来的暗斑
n=5200;rad=.0042*(R.uniform(size=n)**(-1/2.05));rad=np.clip(rad,0,.095);order=np.argsort(-rad)
for i in order:
    a=R.uniform(0,2*np.pi);q=np.sqrt(R.uniform())*.995;c=np.array([q*np.cos(a),q*np.sin(a)]);cz=np.sqrt(max(0,1-q*q));C=np.array([c[0],c[1],cz],f);k=rad[i]
    m=mare[int((c[1]+1.004)/2.008*(N-1)),int((c[0]+1.004)/2.008*(N-1))]
    if k<.05 and R.uniform()<m*.72:continue
    if k>.1 and R.uniform()<.6:continue
    x0,x1=[int(np.clip((c[0]+s*k*2.4+1.004)/2.008*N,0,N)) for s in(-1,1)];y0,y1=[int(np.clip((c[1]+s*k*2.4+1.004)/2.008*N,0,N)) for s in(-1,1)]
    if x1-x0<2 or y1-y0<2:continue
    p=P[y0:y1,x0:x1];d=np.sqrt(((p-C)**2).sum(-1))/k;fresh=R.uniform()
    bowl=np.where(d<1,(d*d-1)*(.62 if k<.05 else .36),0);bowl=np.maximum(bowl,-.30 if k>.05 else -.5)
    rim=np.exp(-((d-1)/.17)**2)*.24+np.where(d>1,np.exp(-(d-1)*3.0)*.12,0)
    peak=np.exp(-(d/.16)**2)*.2 if k>.06 else 0
    amp=k*(.35+.65*fresh)
    if k>.03:h[y0:y1,x0:x1]*=1-.75*np.clip(1.05-d,0,1)     # 新坑盖掉旧地形
    h[y0:y1,x0:x1]+=(bowl+rim+peak)*amp
    if fresh>.72:alb[y0:y1,x0:x1]+=np.exp(-(d/1.3)**2)*.10
for a,q,k,s in [(1.9,.62,.030,3),(-.5,.55,.022,5),(3.6,.35,.017,8)]:   # 辐射纹
    C=np.array([q*np.cos(a),q*np.sin(a),np.sqrt(1-q*q)],f);d=np.sqrt(((P-C)**2).sum(-1));e1=np.cross(C,[0,1,0]);e1/=np.linalg.norm(e1);e2=np.cross(C,e1);th=np.arctan2(P@e2.astype(f),P@e1.astype(f))
    ry=sum(np.clip(np.cos(th*mm+R.uniform(0,6)),0,1)**14*R.uniform(.4,1) for mm in (5,7,11,13));alb+=np.clip(ry,0,1.4)*np.exp(-d/(k*11))*.21*(d>k)*(1+.3*sph(1.2,40+s));alb+=np.exp(-(d/k/2.2)**2)*.25
h+=(.0028*sph(2,11)+.0016*sph(1,12))*(1-.6*mare)
hh=ni.gaussian_filter(h,.7);gy,gx=np.gradient(hh,2.008/N)
T=np.stack([gx,gy,np.zeros_like(gx)],-1);T-=(T*P).sum(-1,keepdims=True)*P
Nn=P-T*.62;Nn/=np.linalg.norm(Nn,axis=-1,keepdims=True)
L=np.array([-.56,-.34,.755]);L/=np.linalg.norm(L)
nl=np.clip((Nn@L.astype(f)),0,1);nz=np.clip(Nn[...,2],0.02,1)
lam=nl/(nl+nz*.55)*1.45*np.clip(nl*6,0,1)       # 月面反光（Lommel-Seeliger，边缘不会太暗）
A=np.clip(.74-.40*mare+alb*1.25+.045*sph(1.5,31)+.035*sph(3,33)+.03*sph(.8,34),.15,1.15)
I=lam*A*.95+.012
col=I[...,None]*np.array([.985,.985,1.0])*(1+np.stack([mare*-.02,mare*0,mare*.05],-1))+np.array([.012,.02,.045])*(1-lam[...,None].clip(0,1))
col=np.clip(col,0,1.25);col=1-np.exp(-col*1.55);col=np.clip(col/.86,0,1)**(1/1.55)
al=np.clip((1-np.sqrt(r2))*N/2.008/1.6,0,1)
im=Image.fromarray((np.dstack([col.clip(0,1),al])*255).astype(np.uint8)).resize((600,600),Image.LANCZOS);im.save('moon.png')
bg=Image.new('RGBA',(700,700),(6,10,24,255));bg.alpha_composite(im,(50,50));bg.convert('RGB').save('t.png')
