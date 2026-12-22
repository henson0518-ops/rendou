# 三维云海：一堆球 + 噪声侵蚀，光从上方打，正面看过去
import numpy as np
from scipy import ndimage as ni
from PIL import Image
f4=np.float32;NX,NY,NZ=832,110,325;R=np.random.default_rng(12)
S=np.full((NX,NY,NZ),-26,f4)
X=np.arange(NX,dtype=f4)[:,None,None];Y=np.arange(NY,dtype=f4)[None,:,None];Z=np.arange(NZ,dtype=f4)[None,None,:]
top=lambda x:1.625*(118+20*np.sin(x/NX*2*np.pi+1)+14*np.sin(x/NX*4*np.pi+2.4)+9*np.sin(x/NX*10*np.pi))
for i in range(620):
    x=R.uniform(0,NX);y=R.uniform(6,NY-6);h=top(x)*(.55+.45*y/NY);z=h-abs(R.normal(0,26)) if i<230 else R.uniform(0,h);r=R.uniform(13,44)
    if i<230 and R.uniform()<.6: r*=.62;z=h+R.uniform(-6,13)
    xs=(np.arange(int(x-r-14),int(x+r+15)));ys=np.arange(max(0,int(y-r-14)),min(NY,int(y+r+15)));zs=np.arange(max(0,int(z-r-14)),min(NZ,int(z+r+15)))
    d=(r-np.sqrt((xs[:,None,None]-x)**2+(ys[None,:,None]-y)**2+(zs[None,None,:]-z)**2)).astype(f4)
    I=np.ix_(xs%NX,ys,zs);S[I]=np.maximum(S[I],d)
S=np.maximum(S,(top(X)*(.55+.45*Y/NY)-98-Z).astype(f4))
n=0
for sc,am,k in [(9,5.0,1),(4.5,3.2,2),(2.3,2.0,3),(1.2,1.0,4)]:
    q=ni.gaussian_filter(np.random.default_rng(k).standard_normal((NX,NY,NZ),dtype=f4),sc,mode='wrap');n=n+am*(1-1.25*np.abs(q/q.std()))
D=np.clip((S+n)*.2,0,1)
sh=np.exp(-np.cumsum(D[:,:,::-1],2)[:,:,::-1]*.068)*.62+np.exp(-np.cumsum(D,0)*.03)*.0+np.exp(-ni.gaussian_filter(D,(8,8,8))*2.2)*.26+.07
rgb=np.zeros((NX,NZ),f4);tr=np.ones((NX,NZ),f4)
for j in range(NY):
    a=1-np.exp(-D[:,j]*.26);rgb+=tr*a*sh[:,j]*(1.12-.004*j);tr*=1-a
al=1-tr;L=rgb/np.maximum(al,.02);L=np.clip(L/np.percentile(L[al>.5],99.3),0,1)**.85
im=np.dstack([L.T[::-1]]*3+[al.T[::-1]])
Image.fromarray((np.clip(im,0,1)*255).astype(np.uint8)).resize((1664,650),1).save('cloud_hi.png')
