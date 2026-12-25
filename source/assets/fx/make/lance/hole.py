# 山洞：石壁往里塌，边缘跟着岩层一块块崩开，越往里越深；两张：左边是石头（冷光），右边是里面的金光照出来的那一层（游戏里按亮度叠上去）
import numpy as np,os
from PIL import Image
from planet_ns import ns,fbm,ss,hsh
W,H=360,320;SS=2;w,h=W*SS,H*SS;y,x=np.mgrid[0:h,0:w].astype(np.float32);x=(x-w*.5)/(100*SS);y=(y-h*.5)/(100*SS)   # 单位 1 = 洞的半径
S=lambda *q:np.stack(np.broadcast_arrays(*[np.asarray(v,np.float32) for v in q]),-1)
def vor(X,Y,sd):
    I=np.floor(X).astype(int);J=np.floor(Y).astype(int);d1=np.full(X.shape,9.);d2=d1.copy();id=np.zeros(X.shape)
    for i in(-1,0,1):
        for j in(-1,0,1):
            a=hsh(I+i,J+j,I*0+sd);b=hsh(I+i,J+j,I*0+sd+7);d=np.hypot(X-(I+i+.15+.7*a),Y-(J+j+.15+.7*b));k=hsh(I+i,J+j,I*0+sd+3);n=d<d1;d2=np.where(n,d1,np.minimum(d2,d));id=np.where(n,k,id);d1=np.where(n,d,d1)
    return id,d2-d1
wp=.10*(fbm(S(x*3,y*3,1),4)-.5);st=.24*x;X=x+wp;Y=y+wp-st   # 岩层斜着走
id1,e1=vor(X*2.3,Y*4.0,1);id2,e2=vor(X*5,Y*9,2);r=np.hypot(x/1.10,y/.90);an=np.arctan2(y,x)
R=.80+.34*(id1-.5)+.16*(id2-.5)+.12*(fbm(S(np.cos(an)*1.6,np.sin(an)*1.6,4),3)-.5)
# 一圈圈往里塌：每一圈的边都是碎石块的边
dep=np.zeros_like(x)
for k,(rk,dz) in enumerate(((1.05,.22),(.82,.42),(.62,.65),(.43,1.0),(.27,1.3))):
    i3,e3=vor(X*(2.6+.8*k),Y*(4.6+1.4*k),11+k);cx,cy=.07*k,-.012*k;rr=np.hypot((x-cx)/1.10,(y-cy)/.90);dep+=dz*ss(.028,-.028,rr-rk*(.98*R+.30*(i3-.5)))
rough=.085*fbm(S(X*5,Y*13,2),5)+.05*np.abs(ns(S(X*3,Y*26,5))-.5)+.07*(id1-.5)*ss(1.7,.9,r)*ss(0,.12,e1)
z=-dep+rough;gx=np.gradient(z,axis=1)*100*SS;gy=np.gradient(z,axis=0)*100*SS;n=np.stack([-gx*.55,-gy*.55,np.ones_like(z)],-1);n/=np.linalg.norm(n,axis=-1,keepdims=True)
L=np.array([-.50,-.66,.56]);di=np.clip((n*L).sum(-1),0,1);b=.34+.55*fbm(S(X*4,Y*14,7),4)+.18*(id2-.5);T=np.asarray(Image.open('m0.png').convert('RGB').crop((round(296*1.6-180),round(412*1.6-160),round(296*1.6+180),round(412*1.6+160))).resize((w,h),Image.BICUBIC)).astype(np.float32)/255;T=T**1.5
o=np.exp(-dep*2.1);ew=ss(1.30,.95,r+.3*(id1-.5))[...,None];col=np.array([.115,.135,.21])*b[...,None]*(.10+2.5*di**1.4*o)[...,None]+np.array([.03,.055,.15])*(b*o*.5)[...,None];col=col*ew+T*(.35+1.0*di)[...,None]*(1-ew);snow=0*ss(.80,.93,n[...,2])*ss(.95,1.25,r)*ss(.50,.62,fbm(S(x*5,y*5,8),4));col=col*(1-snow[...,None])+np.array([.62,.72,.95])*(.4+.9*di)[...,None]*snow[...,None]
# 里面的金光：光源在洞底偏右，照到每一圈的侧壁和外面翻起来的石头
P=np.array([.28,-.05,-2.1]);v=np.stack([P[0]-x,P[1]-y,P[2]-z],-1);d=np.linalg.norm(v,axis=-1);v/=d[...,None];P2=np.array([.10,.0,.35]);v2=np.stack([P2[0]-x,P2[1]-y,P2[2]-z],-1);d2=np.linalg.norm(v2,axis=-1);v2/=d2[...,None]
g=np.clip((n*v).sum(-1),0,1)/(d*d*.35+.12)*1.1+np.clip((n*v2).sum(-1),0,1)/(d2*d2+.25)*.03+ss(1.9,3.3,dep)*1.3*np.exp(-(((x-.22)/.26)**2+((y+.02)/.2)**2))+.25*ss(1.2,2.8,dep);g=g*(.35+1.3*b)*(.25+.75*ss(.02,.35,1-n[...,2]))*1.35
ge=np.array([1.5,.62,.13])*g[...,None]+np.array([1.,.92,.7])*np.clip(g-.9,0,2)[...,None]*.10
a=np.clip(ss(1.52,1.10,r+.34*(id1-.5)+.10*(id2-.5)),0,1);a2=ss(1.7,.8,r)
gm=lambda c:np.clip(c,0,1)**(1/1.5)
def out(c,a):q=np.dstack([gm(c)*a[...,None],a]).reshape(H,SS,W,SS,4).mean((1,3));al=q[...,3:];return np.dstack([np.where(al>1e-3,q[...,:3]/np.maximum(al,1e-3),0),al])
A=out(col,a);B=out(ge,np.ones_like(a));lum=np.clip(B[...,:3].max(-1),1e-4,1);B=np.dstack([B[...,:3]/lum[...,None],lum*out(ge,a2)[...,3]])
im=Image.fromarray((np.hstack([A,B])*255+.5).astype(np.uint8));im.save('hole.png')
D='/tmp/w/gu/source/assets/fx/fx_gl_hole.webp';im.save(D,quality=60,alpha_quality=60,method=6);print(im.size,os.path.getsize(D)//1024)
pr=Image.new('RGB',(W*3,H),(70,84,120));l=Image.fromarray((A*255).astype(np.uint8));e=Image.fromarray((B*255).astype(np.uint8));pr.paste(l,(0,0),l);pr.paste(l,(W,0),l)
q=np.asarray(pr).astype(np.float32);q[:,W:2*W]+=np.asarray(e)[...,:3].astype(np.float32)*(np.asarray(e)[...,3:]/255.);pr=Image.fromarray(np.clip(q,0,255).astype(np.uint8));pr.save('hole.jpg',quality=92)
