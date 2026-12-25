import numpy as np,os,sys,subprocess
from PIL import Image
D='/tmp/w/gu/source/assets/fx/fx_gl_'
def old(n):
    p='o_%s.webp'%n
    if not os.path.exists(p):open(p,'wb').write(subprocess.check_output(['git','-C','/tmp/w/gu','show','HEAD:source/assets/fx/fx_gl_%s.webp'%n]))
    return Image.open(p).convert('RGBA')
def fin(src,n,q):
    o=old(n);m=Image.open(src);k=m.width/o.width;H=round(545*k);m=m.crop((0,0,m.width,H));a=np.asarray(m).astype(np.float32);ob=np.asarray(o.resize(m.size,Image.BICUBIC))[...,3].astype(np.float32)
    y=np.arange(H)[:,None]/k;w=np.clip((y-440)/30,0,1);A=a[...,3]*(1-w)+np.minimum(a[...,3],ob)*w
    if n=='pk1':
        x=np.arange(m.width)[None]/k;A=A*np.where((x>580)&(x<1164),0,1)
    r=a[...,:3].copy();r[A<2]=(60,80,130) if n=='pk1' else r[A<2];o2=Image.fromarray(np.dstack([r,A]).astype(np.uint8));o2.save(D+n+'.webp',quality=q,alpha_quality=80,method=6);print(n,o2.size,os.path.getsize(D+n+'.webp')//1024);return o2
for n,s,q in(('pk0','m0.png',62),('pk1','m1.png',62)):
    if os.path.exists(s):
        i=fin(s,n,q);b=Image.new('RGB',i.size,(40,70,150));b.paste(i,(0,0),i);b.save('m_%s.jpg'%n,quality=90)
