# 砸下来时拖着的雷火尾巴：头朝右，一缕缕往后撕，芯白、中间金、外面蓝
import numpy as np,os
from PIL import Image
from planet_ns import ns,fbm,ss
W,H=640,240;y,x=np.mgrid[0:H*2,0:W*2].astype(np.float32);u=1-(x+.5)/(W*2);v=((y+.5)/(H*2)-.5)*2
S=lambda *q:np.stack(np.broadcast_arrays(*[np.asarray(a,np.float32) for a in q]),-1)
w=.16+.62*np.clip(u,0,1)**.62;v2=v+.30*u**.8*(fbm(S(u*5,v*1.5,3),4)-.5)*1.6;q=v2/w
r1=1-np.abs(2*fbm(S(u*4.2+1.2*q*q,q*2.6,1),5)-1.0);r2=1-np.abs(2*ns(S(u*9,q*6.5+2*fbm(S(u*5,q*2,8),3),5))-1)
body=np.exp(-q*q*2.2);fil=np.clip(r1,0,1)**3*1.1+.55*np.clip(r2,0,1)**5;fade=ss(1.,.12,u+.30*(fbm(S(q*3,u*1.5,9),3)-.5))
I=(body*np.exp(-u*3.3)*1.5+fil*body*1.25*(.35+.65*np.exp(-u*1.2)))*fade*ss(0,.03,u+.03*(1-np.abs(v)*6))
head=np.exp(-((u-.05)/.07)**2-(v/.18)**2);I=I+head*1.3
c=np.array([.14,.38,1.25])*I[...,None]*1.3+np.array([1.5,.80,.16])*(np.clip(I-.42,0,3)*1.15)[...,None]+np.array([.6,.9,1.1])*(np.clip(I-1.0,0,3))[...,None]
c=1-np.exp(-c*1.5);a=np.clip(c.max(-1),0,1);c=c/np.maximum(a,1e-3)[...,None];im=np.dstack([c,a]).reshape(H,2,W,2,4).mean((1,3))
i=Image.fromarray((np.clip(im,0,1)*255+.5).astype(np.uint8));p='/tmp/w/gu/source/assets/fx/fx_gl_met.webp';i.save(p,quality=66,alpha_quality=75,method=6);print(i.size,os.path.getsize(p)//1024);b=Image.new('RGB',i.size,(60,30,70));b.paste(i,(0,0),i);b.save('met.jpg')
