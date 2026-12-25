# 雪雾团：从游戏里那张三维算出来的云里取四团，边缘化开、染成雪的颜色；漩涡单独见 vortex
import numpy as np
from PIL import Image,ImageFilter
from planet_ns import *
c=np.asarray(Image.open('/tmp/w/gu/source/assets/fx/fx_cloud.webp').convert('RGBA')).astype(np.float32)/255
N=176;R=88;y,x=np.mgrid[0:N,0:N].astype(np.float32);u=(x-R)/R;v=(y-R)/R;C=[]
for i,(cx,cy) in enumerate(((92,118),(500,160),(742,150),(1410,118))):
    q=np.zeros((N,N,4),np.float32);ys=np.clip(np.arange(cy-R,cy+R),0,299);xs=np.clip(np.arange(cx-R,cx+R),0,1663);q=c[ys][:,xs].copy();q[(np.arange(cy-R,cy+R)<0)]=0
    w=fbm(np.dstack([u*2.2+i*7,v*2.2+3,u*0+i]),4);r=np.hypot(u,v)+(w-.5)*.7;m=ss(.92,.38,r)
    l=q[...,:3].mean(2);l=np.where(q[...,3]>.05,l,.8);l=.75+.27*l;l=l*(1-.14*v);col=np.dstack([l*.82,l*.92,l*1.06]);al=np.clip(q[...,3]*1.1,0,1)*m
    C.append(np.dstack([np.clip(col,0,1),al]))
Image.fromarray((np.hstack(C)*255).astype(np.uint8)).save('puff.png')
