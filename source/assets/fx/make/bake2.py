# 火带、打击火贴图打包：python3 bake2.py 输出目录（先跑 sim2.py strip 和 sim2.py hit，生成 strip.npy / hit.npy）
import numpy as np, sys
from PIL import Image
a=np.load('strip.npy')[:20].astype(np.float32);n,h,w=a.shape[:3]
a[...,3]*=(1-np.clip((np.arange(n)-12)/8,0,1)[:,None,None]*.75)          # 尾巴的烟淡一点
y=np.arange(h);m=np.clip(y/7,0,1)*np.clip((h-1-y)/7,0,1);a[...,3]*=m[None,:,None]   # 上下边淡出
a=np.concatenate([a,a[:,:,:8]],2)      # 右边多留 8 像素接回开头，切片跨过接缝也不露线
c=2;H,W=h,w+8;s=np.zeros((H*((n+c-1)//c),W*c,4),np.uint8)
for i in range(n):s[i//c*H:i//c*H+H,i%c*W:i%c*W+W]=a[i].clip(0,255)
Image.fromarray(s).save(sys.argv[1]+'/fx_strip.webp','WEBP',quality=62,alpha_quality=66,method=6);print(s.shape)

# 打击火：15 段，每段 236×192，5 列；四边淡出，尾巴的烟淡掉
a=np.load('hit.npy')[:15,:,6:242].astype(np.float32);n,h,w=a.shape[:3];y=np.arange(h);x=np.arange(w)
m=np.clip(y/12,0,1)*np.clip((h-1-y)/12,0,1);mx=np.clip(x/8,0,1)*np.clip((w-1-x)/12,0,1);a[...,3]*=m[None,:,None]*mx[None,None]*(1-np.clip((np.arange(n)-10)/6,0,1))[:,None,None]
c=5;s=np.zeros((h*3,w*c,4),np.uint8)
for i in range(n):s[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=a[i].clip(0,255)
Image.fromarray(s).save(sys.argv[1]+'/fx_hit.webp','WEBP',quality=60,alpha_quality=62,method=6);print(s.shape)
# 火拳王（4 个姿势）、飞出去的火拳、流星、火龙卷前后半圈：sim2.py jab / hook / rise / slam / ffist / meteor / tw
import os
for k,(n0,n,c,w,h) in dict(jab=(1,9,3,300,256),hook=(1,9,3,300,256),rise=(1,9,3,300,256),slam=(1,9,3,300,256),ffist=(0,8,4,300,156),meteor=(0,8,4,320,160),twf=(0,8,4,224,312),twb=(0,8,4,224,312)).items():
    if not os.path.exists(k+'.npy'):continue
    a=np.load(k+'.npy')[n0:n0+n];s=np.zeros((h*-(-n//c),w*c,4),np.uint8)
    for i,f in enumerate(a):
        q=np.asarray(Image.fromarray(f).resize((w,h),Image.LANCZOS)).copy();e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None]/10,np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]/10).clip(0,1);q[...,3]=q[...,3]*e;s[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=q
    Image.fromarray(s).save(f'{sys.argv[1]}/fx_{k}.webp','WEBP',quality=52,alpha_quality=55,method=6);print(k,s.shape,os.path.getsize(f'{sys.argv[1]}/fx_{k}.webp')//1024,'KB')
