import numpy as np
from scipy import ndimage as ni
from PIL import Image
f4=np.float32
def per(w,h,sc,s):  # 横向可平铺的噪声
    r=np.random.default_rng(s).standard_normal((h,w)).astype(f4)
    n=ni.gaussian_filter(r,(sc*.8,sc),mode=('reflect','wrap'));return n/n.std()
W,H=1024,400
y=np.linspace(0,1,H,dtype=f4)[:,None]
wx=per(W,H,34,1)*16+per(W,H,12,2)*5;wy=per(W,H,34,3)*12+per(W,H,12,4)*4
yy,xx=np.mgrid[0:H,0:W].astype(f4)
def warp(n):return ni.map_coordinates(n,[np.clip(yy+wy,0,H-1),(xx+wx)%W],order=1,mode='wrap')
def billow(s,sc0,o=5):
    a=0;amp=1;t=0
    for i in range(o):
        a=a+amp*(1-np.abs(per(W,H,sc0/2**i,s+i))*.9);t+=amp;amp*=.52
    return a/t

R=np.random.default_rng(8);P=160
pv,pu=np.mgrid[-1:1:P*1j,-1:1:P*1j].astype(f4)
def puff(k):
    n=ni.gaussian_filter(np.random.default_rng(k).standard_normal((P,P)),9);n/=n.std();m=ni.gaussian_filter(np.random.default_rng(k+99).standard_normal((P,P)),4);m/=m.std()
    m2=ni.gaussian_filter(np.random.default_rng(k+199).standard_normal((P,P)),2);m2/=m2.std()
    r=np.sqrt(pu**2+pv**2)+n*.10+m*.045+m2*.02;h=np.sqrt(np.clip(1-r*r,0,1))
    hh=ni.gaussian_filter(h,3)+n*.03+m*.018+m2*.006;gy,gx=np.gradient(hh*P/2);nz=1/np.sqrt(gx**2+gy**2+1);L=np.clip((gy*.62+gx*.2+.42)*nz,0,1)
    return np.clip((1-r)*2.6,0,1)**1.4,L
PF=[puff(i) for i in range(10)]
C=np.zeros((H,W,2),f4)
items=[]
base=lambda x:150+34*np.sin(x/W*2*np.pi+1)+26*np.sin(x/W*4*np.pi+2.1)
for i in range(330):
    t=(i/330);x=R.uniform(0,W);yy0=base(x)+t*250+R.uniform(-14,14);sz=R.uniform(34,96)*(1+t*.5)*(1.3 if R.uniform()<.15 else 1);items.append((yy0,x,sz,R.integers(10),R.uniform()<.5))
items.sort(key=lambda q:q[0])
for yy0,x,sz,k,fl in items:
    n=int(sz*2);A,L=PF[k];A=ni.zoom(A,n/P,order=1);L=ni.zoom(L,n/P,order=1)
    if fl:A=A[:,::-1];L=L[:,::-1]
    n=A.shape[0];ys=np.arange(n)+int(yy0-n/2);xs=(np.arange(n)+int(x-n/2))%W;ok=(ys>=0)&(ys<H)
    dep=np.clip(1-(yy0-120)/330,.0,1);lum=(L*.80+.16)*(.34+.66*dep)
    I=np.ix_(ys[ok],xs);a_=A[ok];C[I[0],I[1],0]=C[I[0],I[1],0]*(1-a_)+lum[ok]*a_;C[I[0],I[1],1]=C[I[0],I[1],1]*(1-a_)+a_
L=np.clip(C[...,0]/np.maximum(C[...,1],.01),0,1);a=C[...,1]
Image.fromarray((np.dstack([L*255,L*255,L*255,a*255])).astype(np.uint8)).save('cloud.png')
# 太阳：球面贴图
N=320;v,u=np.mgrid[-1:1:N*1j,-1:1:N*1j].astype(f4);r=np.sqrt(u*u+v*v);z=np.sqrt(np.clip(1-r*r,0,1))
M=96;vol=np.random.default_rng(3).standard_normal((M,M,M)).astype(f4)
def n3(sc,k):
    q=ni.gaussian_filter(np.roll(vol,k,0),sc,mode='wrap');q/=q.std();return ni.map_coordinates(q,[(u*M*.42+M/2)%M,(v*M*.42+M/2)%M,(z*M*.42+M/2)%M],order=3,mode='wrap')
def mk(k):
    w1=n3(5,k)
    f=sum((1-np.abs(n3(sc,k+7*i))*1.0)*am for i,(sc,am) in enumerate([(7,.45),(3.6,.9),(1.8,.45),(1.0,.28)]))/2.08
    f=(f-.25)*1.5+w1*.02
    t=np.clip(.56+f*.44+(1-z)*.22,0,1.1)
    p=[0,.25,.45,.62,.8,1.0];cs=np.array([[60,6,0],[150,24,2],[232,74,8],[255,140,28],[255,206,92],[255,246,206]])
    c=np.stack([np.interp(t,p,cs[:,i]) for i in range(3)],-1)
    al=np.clip((1-r)*N/2/1.5,0,1)
    return np.dstack([c,al*255]).astype(np.uint8)
Image.fromarray(mk(0)).save('sun.png')
bg=Image.new('RGBA',(1024,760),(24,18,44,255));bg.alpha_composite(Image.open('cloud.png'));bg.alpha_composite(Image.open('sun.png'),(20,420));bg.convert('RGB').save('t.png')
