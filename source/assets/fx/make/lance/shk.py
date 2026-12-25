import numpy as np
from PIL import Image
from planet_ns import ns,fbm,ss
N=400;y,x=np.mgrid[0:N,0:N].astype(np.float32)/N*2-1;r=np.hypot(x,y);a=np.arctan2(y,x);S=lambda *q:np.stack(np.broadcast_arrays(*[np.asarray(v,np.float32) for v in q]),-1)
w=fbm(S(np.cos(a)*3,np.sin(a)*3,r*3),4)-.5;st=fbm(S(np.cos(a)*16,np.sin(a)*16,r*2.2),3)-.5;st2=ns(S(np.cos(a)*40,np.sin(a)*40,r*3))-.5
R=.90+.05*w+.03*st;f=ss(.035,.0,r-R)*ss(R-.55,R,r+.10*st);d=f*(.25+.9*ss(.75,1.,r/R))*np.clip(.55+1.3*st+.7*w+.5*st2,0,1.4)
l=np.clip(.35+.9*ss(.8,1.,r/R)+.6*st-.25*y,0,1);col=np.array([.12,.26,.66])*(1-l)[...,None]+np.array([.94,.98,1.])*l[...,None]
im=Image.fromarray((np.dstack([col,np.clip(d,0,1)])*255+.5).astype(np.uint8));im.save('shk.png');b=Image.new('RGB',im.size,(24,44,104));b.paste(im,(0,0),im);b.save('shk.jpg')
D='/tmp/w/gu/source/assets/fx/fx_gl_';import os
for n,k in(('ring',1),('cone',1),('shk',.9)):
    i=Image.open(n+'.png');i=i.resize((round(i.width*k),round(i.height*k)),Image.LANCZOS);i.save(D+n+'.webp',quality=74,alpha_quality=80,method=6);print(n,i.size,os.path.getsize(D+n+'.webp')//1024)
