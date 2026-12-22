# 火带贴图打包：python3 bake2.py 输出目录（先跑 sim2.py strip 生成 strip.npy）
import numpy as np, sys
from PIL import Image
a=np.load('strip.npy')[:20].astype(np.float32);n,h,w=a.shape[:3]
a[...,3]*=(1-np.clip((np.arange(n)-12)/8,0,1)[:,None,None]*.75)          # 尾巴的烟淡一点
y=np.arange(h);m=np.clip(y/7,0,1)*np.clip((h-1-y)/7,0,1);a[...,3]*=m[None,:,None]   # 上下边淡出
a=np.concatenate([a,a[:,:,:8]],2)      # 右边多留 8 像素接回开头，切片跨过接缝也不露线
c=2;H,W=h,w+8;s=np.zeros((H*((n+c-1)//c),W*c,4),np.uint8)
for i in range(n):s[i//c*H:i//c*H+H,i%c*W:i%c*W+W]=a[i].clip(0,255)
Image.fromarray(s).save(sys.argv[1]+'/fx_strip.webp','WEBP',quality=62,alpha_quality=66,method=6);print(s.shape)
