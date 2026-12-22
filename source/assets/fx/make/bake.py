# 拼图 + 压成 webp：丢掉尾巴几帧淡烟，火舌底部淡出
import numpy as np,json,base64,io,os
from PIL import Image
out={}
def sheet(a,n,c):
    a=a[:n];h,w=a.shape[1:3];s=np.zeros((h*((n+c-1)//c),w*c,4),np.uint8)
    for i in range(n): s[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=a[i]
    return s
def edge(a,t,b,l,r):   # 边缘淡出，贴图边上不露直线
    h,w=a.shape[1:3];y=np.arange(h);x=np.arange(w);m=np.ones((h,w))
    if t:m*=np.clip(y/t,0,1)[:,None]
    if b:m*=np.clip((h-1-y)/b,0,1)[:,None]
    if l:m*=np.clip(x/l,0,1)[None];m*=np.clip((w-1-x)/r,0,1)[None]
    a=a.copy();a[...,3]=(a[...,3]*m).astype(np.uint8);return a
fl=edge(np.load('flame.npy'),14,34,8,8)
bo=edge(np.load('hi/boom.npy'),10,10,10,10);gr=edge(np.load('hi/ground.npy'),26,9,16,16)
def tail(a,k,n):
    a=a.copy()
    for i in range(k,n):a[i][...,3]=(a[i][...,3]*(1-(i-k+1)/(n-k+1))).astype(np.uint8)
    return a
S={'fx_flame':(sheet(fl,24,6),58),'fx_boom':(sheet(tail(bo,15,22),22,6),58),'fx_ground':(sheet(tail(gr,17,24),24,6),58)}
c=Image.open('cloud_hi.png');c=np.array(c)[126:426];m=np.clip((299-np.arange(300))/100,0,1)[:,None];c=c.copy();c[...,3]=(c[...,3]*m).astype(np.uint8);S['fx_cloud']=(c,56);S['fx_moon']=(np.array(Image.open('moon.png')),68);S['fx_sun']=(np.array(Image.open('sun.png')),66)
tot=0
for k,(im,q) in S.items():
    b=io.BytesIO();Image.fromarray(im).save(b,'WEBP',quality=q,alpha_quality=60,method=6);v=b.getvalue();tot+=len(v);print(k,im.shape,len(v)//1024,'KB');open('/home/user/rendou/source/assets/fx/'+k+'.webp','wb').write(v)
print('total',tot//1024)
