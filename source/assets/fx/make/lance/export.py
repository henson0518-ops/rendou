import numpy as np
from PIL import Image
D='/tmp/w/gu/source/assets/fx/'; import os
def sv(im,n,q=80,aq=80): im.save(D+f'fx_{n}.webp',quality=q,alpha_quality=aq,method=6); print(n,im.size,os.path.getsize(D+f'fx_{n}.webp')//1024,'KB')
rs=lambda f,k:(lambda i:i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS))(Image.open(f).convert('RGBA'))
for n in('lh','lm','lt'):
    im=rs(f'raw/{n}.png',160/205)
    if n=='lh': q=np.asarray(im).astype(np.float32).copy(); q[...,3]*=np.clip(np.arange(q.shape[1])/46.,0,1)[None]; im=Image.fromarray(q.astype(np.uint8))   # 接枪身那一头化开，看不出接缝
    sv(im,'gl_'+n,78)
sv(Image.open('raw/lc.png').convert('RGBA').crop((0,270,660,754)),'gl_lc',78)
a=Image.open('pk0.png').convert('RGBA');b=Image.open('pk1.png').convert('RGBA')
a=a.crop((0,0,1600,545));b=b.crop((0,0,1600,545))
A=np.asarray(a).astype(int);B=np.asarray(b).astype(int);d=(np.abs(A-B).max(2)>14);ys,xs=np.where(d[:540]);print('diff',xs.min(),xs.max(),ys.min(),ys.max())

def fade(im,x0):
    q=np.asarray(im).astype(np.float32).copy(); h,w=q.shape[:2]; y,x=np.mgrid[0:h,0:w]; X=x+x0
    f=(h-1-y-26*np.sin(X/61.)*np.sin(X/23.+2)-14*np.sin(X/9.7))/95.; f=np.clip(f,0,1); f=f*f*(3-2*f); q[...,3]*=np.where(y>h-140,f,1); return Image.fromarray(q.astype(np.uint8))
a=fade(a,0); b=fade(b,0)
sv(b,'gl_pk1',62); sv(a.crop((576,0,1168,545)),'gl_pk0',62)   # 只存会变的那一块
sv(Image.open('puff.png'),'gl_puff',76); sv(rs('vortex.png',.66),'gl_vtx',50)
sv(Image.open('b_city.png'),'gl_city',78); sv(Image.open('b_floor.png').crop((0,0,1600,140)),'gl_floor',74); sv(Image.open('b_roof.png').resize((944,448),Image.LANCZOS),'gl_roof',74); sv(Image.open('b_lan.png').resize((120,156),Image.LANCZOS),'gl_lan',78)
