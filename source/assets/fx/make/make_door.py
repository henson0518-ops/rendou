#!/usr/bin/env python3
"""开场画面的两扇铁门（见 src/07j_door.js）：先做一张高低图，再按灯的位置算明暗，不是照片也不是贴图。

左扇火纹、右扇雷纹，正中一轮黑日浮雕，墨丝从门脚缠上来，门缝正好从「天」字中间过。
出两张同样大小的图：fx_doord（关着，只有门缝漏出来的光）、fx_doorl（雷劈下来，整扇照亮）。
图宽 1728（最宽的屏幕），窄屏只取中间，最外面 60 那条门框单独贴到屏幕边上，所以多宽的屏幕都看得到完整的框。
用法：pip install numpy scipy pillow；python3 make_door.py 思源宋体Black.otf 输出文件夹 d（关着的）或 l（照亮的）
"""
import sys
import numpy as np
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
S=1.25;W,H=2160,900;SS=1.5;Z=S*SS;OX=224   ;w,h_=int(W*SS),int(H*SS)   # OX：图的左边在对战坐标 -224
CX,CY,R=640,270,206
P=lambda x,y:((x+OX)*Z,y*Z)
def noise(s,seed,sx=1,sy=1):
    r=np.random.default_rng(seed).standard_normal((h_,w)).astype(np.float32);r=nd.gaussian_filter(r,(s*sy*SS,s*sx*SS));return r/r.std()
def mask(fn):
    m=Image.new('L',(w,h_),0);fn(ImageDraw.Draw(m));return np.asarray(m,np.float32)/255
def bevel(m,b,ht,ridge=False):
    d=nd.distance_transform_edt(m>.5)/Z
    t=np.clip(d/b,0,1);return ht*(t if ridge else np.sin(t*np.pi/2))
Y,X=np.mgrid[0:h_,0:w].astype(np.float32);X=X/Z-OX;Y=Y/Z
hgt=np.zeros((h_,w),np.float32)
rr=np.hypot(X-CX,Y-CY);an=np.arctan2(Y-CY,X-CX)
# 门板：外框、横档、竖板
def frame(d):
    for x0,x1 in [(-240,634),(646,1520)]:
        for y0,y1 in [(-20,58),(520,572),(664,740)]: d.rectangle([*P(x0,y0),*P(x1,y1)],fill=255)
        for a,b in ([(-240,-164),(608,634)] if x0<0 else [(646,672),(1444,1520)]): d.rectangle([*P(a,-20),*P(b,740)],fill=255)
F=mask(frame);hgt+=bevel(F,7,8)
pl=((X+1000)%64);inner=(F<.5);hgt-=np.where(inner,3*np.exp(-((pl-32)/2.0)**2),0)
# 铆钉
def studs(d,r):
    for y in (30,546,690):
        for i in range(24):
            for sg in (-1,1):
                x=640+sg*(44+i*60)
                if -160<x<1440: d.ellipse([*P(x-r,y-r),*P(x+r,y+r)],fill=255)
    for x in (-194,1474):
        for y in list(range(84,520,54))+[600,640]: d.ellipse([*P(x-r,y-r),*P(x+r,y+r)],fill=255)
st=mask(lambda d:studs(d,8.5));hgt+=bevel(st,8.5,7)
# 浮雕：火舌（左）、雷（右）、墨丝（下面往上缠）
rng=np.random.default_rng(5)
def lens(d,pts,wf,fill=255):
    pts=np.array(pts);t=np.gradient(pts,axis=0);n=np.stack([-t[:,1],t[:,0]],1);n/=np.linalg.norm(n,axis=1)[:,None]+1e-6
    u=np.linspace(0,1,len(pts));ww=np.array([wf(v) for v in u])[:,None]
    d.polygon([P(*p) for p in np.concatenate([pts+n*ww,(pts-n*ww)[::-1]])],fill=fill)
def cr(P0,n=40):
    P0=np.array(P0,float);P0=np.vstack([2*P0[0]-P0[1],P0,2*P0[-1]-P0[-2]]);o=[]
    for i in range(1,len(P0)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=P0[i-1:i+3];o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    o.append(P0[-2]);return np.array(o)
rel=np.zeros_like(hgt)
def stamp(fn,b,ht,ridge=True):
    global rel
    m=mask(fn);e=bevel(m,b,ht,ridge);rel=np.where(m>.5,np.maximum(rel*.35+0,0)*0+e+np.minimum(rel,ht*.5)*.4,rel)
for k in range(56):   # 火：一条条 S 形往右上卷
    x0=-165+rng.uniform(0,615);y0=512;L=rng.uniform(190,560)*(1-.2*(x0+165)/615);le=rng.uniform(.15,.5)
    pts=cr([[x0,y0],[x0+rng.uniform(-34,10),y0-L*.3],[x0+L*le*.6+rng.uniform(0,40),y0-L*.62],[x0+L*le+rng.uniform(-10,60),y0-L]])
    ww=rng.uniform(11,25);stamp(lambda d:lens(d,pts,lambda u:ww*(1-u)**.75*(.55+.45*np.sin(min(1,u*3)*np.pi/2))),14,9)
def zig(x0,y0,x1,y1,amp,seed,lv=4):
    r=np.random.default_rng(seed);p=[np.array([x0,y0],float),np.array([x1,y1],float)]
    for _ in range(lv):
        q=[p[0]]
        for a,b in zip(p,p[1:]): d=b-a;q+=[(a+b)/2+np.array([-d[1],d[0]])*r.uniform(-.5,.5)*amp,b]
        p=q
    return np.array(p)
for k,(a,b,c,d,ww) in enumerate([(1440,60,1230,300,9),(1430,330,1200,500,8),(1290,70,850,250,12),(1290,240,850,330,10),(1200,70,1090,515,10),(1290,400,900,500,9),(1010,70,870,170,8),(1300,140,1180,516,7),(960,240,1010,512,7),(1080,300,1270,470,6)]):
    z=zig(a,b,c,d,.42,k*7+2);stamp(lambda q:lens(q,z,lambda u:ww*(1-.65*u)),10,9)
    for j in range(3):
        i=rng.integers(3,len(z)-3);v=z[i];e=v+rng.uniform(-110,110,2);zz=zig(*v,*e,.5,k*9+j,3);stamp(lambda q:lens(q,zz,lambda u:ww*.5*(1-u)+.6),6,6)
hgt+=np.where(F<.5,rel,0)
# 黑日：外圈、内圈、里面一圈圈卷着的丝
out=(rr<R+26);hgt=np.where(out,0,hgt)
ring=np.clip(1-np.abs(rr-(R+14))/12,0,1);hgt+=np.where(out,np.sin(ring*np.pi/2)*13,0)
teeth=np.clip(np.cos(an*48),0,1)**.5*np.clip(1-np.abs(rr-(R+14))/7,0,1);hgt+=teeth*3
dish=(rr<R);hgt=np.where(dish,-6+10*(rr/R)**2,hgt)
sw=np.zeros_like(hgt)
for a,b,c in [(5,.030,1),(9,.045,.7),(17,.02,.4)]: sw+=c*np.abs(np.sin(an*a/2+rr*b*3+a))**3
hgt+=np.where(dish,sw*3.4*np.clip((rr/R-.25)*2,0,1),0)
# 墨丝，从门脚缠上来压在黑日边上
for sg in (-1,1):
    for x0,x1,x2,x3,ww in [(40,190,245,190,17),(95,270,310,236,12),(20,120,150,96,10),(160,330,350,262,8)]:
        pts=cr([[640+sg*x0,516],[640+sg*x1*.86,470],[640+sg*x2,CY+90],[640+sg*x3,CY-40]]);m=mask(lambda d:lens(d,pts,lambda u:ww*(1-u)**.7+.4));hgt=np.where(m>.5,bevel(m,9,12,True)+6,hgt)
# 字
f=ImageFont.truetype(sys.argv[1],int(150*Z));G=mask(lambda d:d.text(P(640,CY-14),'逆天决',font=f,fill=255,anchor='mm'))
if sys.argv[3]=='l':G=G*0   # 被照亮的那张不刻字：雷一劈，字离开门面，自己飞去主页标题的位置（07j_door.js）
Gd=nd.distance_transform_edt(G>.5)/Z;bed=nd.gaussian_filter(G,10*SS)
hgt=np.where(G>.5,16+np.minimum(Gd,13)*1.15,hgt*(1-np.clip(bed*1.6,0,.8)))
hgt=nd.gaussian_filter(hgt,.6*SS)
hgt+=noise(12,1)*.7+noise(3.5,2)*.22+noise(.9,3)*.05
r=np.random.default_rng(8);sc=Image.new('L',(w,h_),0);q=ImageDraw.Draw(sc)
for i in range(90):
    x,y=r.uniform(0,w),r.uniform(0,h_);a=r.normal(-.5,.7);l=r.uniform(10,80)*SS;q.line([x,y,x+np.cos(a)*l,y+np.sin(a)*l],fill=int(r.uniform(60,255)),width=1)
hgt-=nd.gaussian_filter(np.asarray(sc,np.float32)/255,.5*SS)*1.6
seam=np.abs(X-640);hgt-=30*np.clip(1-seam/5,0,1)
gy,gx=np.gradient(hgt,1/Z);nz=1/np.sqrt(1+gx*gx+gy*gy);nx=-gx*nz;ny=-gy*nz
# 凹处暗：高低图和自己模糊后的差
ao=np.clip(1-(nd.gaussian_filter(hgt,7*Z/2)-hgt)*.07,.18,1.15);wear=np.clip((hgt-nd.gaussian_filter(hgt,3*Z/2))*.35,0,1)
grime=np.clip(.75+.16*noise(30,5)+.10*noise(6,6),.3,1.15)
alb=np.array([.30,.29,.34],np.float32)*(1-wear[...,None])+np.array([.80,.60,.36],np.float32)*wear[...,None]
alb*=np.where(dish,.42,1)[...,None];gold=nd.gaussian_filter(G,.6*SS)[...,None];alb=alb*(1-gold)+np.array([.86,.70,.46],np.float32)*gold
def light(px,py,pz,col,Rr,kd=1,ks=1,sh=30,line=False):
    lx=px-X;ly=(0*Y if line else py-Y);n=np.sqrt(lx*lx+ly*ly+pz*pz);lx=lx/n;ly=ly/n;lz=pz/n;att=1/(1+(n/Rr)**2)
    df=np.clip(nx*lx+ny*ly+nz*lz,0,1)**1.3;hz=lz+1;m=np.sqrt(lx*lx+ly*ly+hz*hz);sp=np.clip((nx*lx+ny*ly+nz*hz)/m,0,1)**sh
    return (att*ao*grime)[...,None]*(kd*df[...,None]*alb+ks*sp[...,None]*(alb*.7+.12))*np.array(col,np.float32)
def save(rgb,name):
    rgb=np.clip(1-np.exp(-rgb*1.7),0,1)**(1/1.8);rgb[seam<1.6]=0
    Image.fromarray((rgb*255+.5).astype(np.uint8)).resize((W,H),Image.LANCZOS).save(f'{sys.argv[2]}/{name}.webp',quality=70,method=6)
amb=alb*(ao*.016)[...,None]*np.array([.8,.85,1.2],np.float32)
# 没碰：门缝里漏出来的光（左扇暖、右扇冷），上头一点天光
warm=(X<640);C=np.where(warm[...,None],np.array([1.0,.50,.20],np.float32),np.array([.34,.56,1.0],np.float32))
if sys.argv[3]=='d':save(amb+light(640,0,46,1.0*np.ones(3),70,1.1,1.6,line=True)*C*1.7+light(640,-190,260,[.62,.66,.95],290,.9,1.1)+light(640,CY-150,210,[.95,.9,1.05],210,.35,1.0)*(1+gold*1.6),'fx_doord')
else:save(amb+light(640,0,70,np.ones(3),230,1.2,1.9,line=True)*C*2.6+light(640,-60,200,[.8,.9,1.3],420,1,1.5),'fx_doorl')
