# 气浪：枪尖前面被压紧的气锥（cone），和枪杆穿过的一圈圈气环（ring：远半圈、近半圈分开存，枪从中间穿过去）。体积云打光
import numpy as np,sys
from PIL import Image
from planet_ns import ns,fbm,ss
S=lambda *a:np.stack(np.broadcast_arrays(*[np.asarray(q,np.float32) for q in a]),-1)
def march(W,H,x0,x1,y0,y1,zs,den,L):
    x=np.linspace(x0,x1,W,dtype=np.float32);y=np.linspace(y1,y0,H,dtype=np.float32);X,Y=np.meshgrid(x,y);T=np.ones((H,W),np.float32);C=np.zeros((H,W),np.float32);dz=abs(zs[1]-zs[0])
    J=np.random.default_rng(1).random(X.shape).astype(np.float32)*dz
    for z in zs:   # 从近到远
        Z=z-J;d=den(X,Y,Z);m=d>1e-3
        if not m.any():continue
        l=np.clip(.55+(d-den(X+L[0]*.09,Y+L[1]*.09,Z+L[2]*.09))*.9,0.08,1.25);a=1-np.exp(-d*dz);C+=T*a*l;T*=1-a
    A=1-T;return np.where(A>1e-3,C/np.maximum(A,1e-3),0),A
def save(n,l,a,sharp=1.):
    l=np.clip(l,0,1);col=np.array([.10,.22,.58])*(1-l)[...,None]+np.array([.93,.97,1.])*l[...,None];im=(np.dstack([col**.9,np.clip(a,0,1)])*255+.5).astype(np.uint8);return Image.fromarray(im)
L=np.array([-.35,.75,.55]);L/=np.linalg.norm(L)
which=sys.argv[1]
if which=='ring':   # 环绕 x 轴，半径 1；斜着看（绕 y 转一点），屏幕上宽是高的三成多
    t=.40;c,s=np.cos(t),np.sin(t)
    def den(X,Y,Z):
        x=X*c-Z*s;z=X*s+Z*c;r=np.hypot(Y,z);an=np.arctan2(Y,z);q=np.hypot((x)/1.5,(r-.80)/1.)   # 环的截面：迎风那边（x 正）紧，背风那边拖着丝
        w=fbm(S(np.cos(an)*3.4,np.sin(an)*3.4,x*1.6+r*2.),3)-.5;w2=fbm(S(np.cos(an)*12,np.sin(an)*12,x*4+5*r),3)-.5
        tail=np.clip(-x,0,1)*.9;rr=.085+.04*w+tail*.16;return np.clip((rr+.13*w+.17*w2-np.hypot(np.maximum(x,0)*1.6+np.maximum(-x,0)*.36,(r-.80+tail*.10)))*13,0,1)*ss(-.75,.02,x+.35*w+.3*w2)*(4.2+9*ss(-.02,.06,x))
    o=[]
    for zs in(np.linspace(-.01,-1.1,56),np.linspace(1.1,.01,56)):l,a=march(190,360,-.62,.42,-1.05,1.05,zs,den,L);o.append(save('r',l,a))
    im=Image.new('RGBA',(380,360));im.paste(o[0],(0,0));im.paste(o[1],(190,0));im.save('ring.png')
else:   # 气锥：一层薄壳往后张开，尖上最紧最亮，往后散成水汽
    def den(X,Y,Z):
        r=np.hypot(Y,Z);an=np.arctan2(Y,Z);u=-X;R=.92*np.sqrt(np.clip(u,0,None)+.0009);w=fbm(S(np.cos(an)*2.6,np.sin(an)*2.6,u*2.4),4)-.5;st=ns(S(np.cos(an)*11,np.sin(an)*11,u*1.6))-.5
        th=.020+.085*np.clip(u,0,1.2)**1.2;return np.clip(1-np.abs(r-R*(1+.10*w*u)-.06*st*u)/th,0,1)*np.clip(.42+1.9*w+1.0*st+.8*np.exp(-u*5),0,1.3)*ss(1.55,.45,u+.5*w)*(u>-.01)*(2.6+16*np.exp(-u*7))
    l,a=march(420,420,-1.55,.06,-1.16,1.16,np.linspace(1.16,-1.16,80),den,L);save('c',l*1.05,a).save('cone.png')
    
for n in['ring','cone']:
    try:im=Image.open(n+'.png');b=Image.new('RGB',im.size,(24,44,104));b.paste(im,(0,0),im);b.save(n+'.jpg')
    except Exception:pass
