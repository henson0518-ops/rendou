# 火焰月牙（隆帝第六下、烈焰拳风）：python3 bow.py 输出目录 → fx_bow.webp，8 帧循环，每帧 300×240，4 列，灰度亮度（游戏里再套色）
# 前沿是一道烧白的弧，往后是被风扯开的一缕缕火；噪声沿着飞行方向往后流，8 帧刚好绕一圈
import numpy as np,sys,scipy.ndimage as ni
from PIL import Image
r=np.random.default_rng(5)
def vol(s):
    v=ni.gaussian_filter(r.standard_normal((64,64,64)),s,mode='wrap');return (v/v.std()).astype(np.float32)
V1,V2=vol(1.6),vol(2.6)
def nz(x,y,z,v):return ni.map_coordinates(v,[x%64,y%64,z%64],order=1,mode='grid-wrap')
W,H,S=300,240,2;X,Y=np.meshgrid((np.arange(W*S)+.5)/S,(np.arange(H*S)+.5)/S-H/2);fr=[]
for i in range(8):
    p=i/8*64   # 往后流
    v=Y/104;v0=np.clip(np.abs(v),0,1);arc=284-128*v0**2.2          # 前沿的 x
    b=arc-X                                                       # 离前沿多远（往后为正）
    wx=nz(X*.10+p,Y*.16,X*0+9,V2);b2=b+10*wx*np.clip(b/40,0,1);yy=Y+7*nz(X*.12+p,Y*.12,X*0+30,V2)*np.clip(b/50,0,1)-Y*.0012*b.clip(0)
    core=30*(1-v0**2)**.8+3                                        # 实心的厚度
    tail=(70+150*(1-v0**1.5))*(.62+.5*np.clip(nz(X*0+p*1.0,yy*.13,X*0+17,V1)*.5+.5,0,1.3))
    st=nz(X*.085+p,yy*.42,X*0+3,V1)*.6+nz(X*.17+2*p,yy*.8,X*0+44,V1)*.4   # 顺着飞的方向拉长的火丝
    q=np.clip((b2-core)/tail,0,2);body=np.clip(1-(b2-core)/18,0,1)
    A=np.clip((.80+st*.50-q*1.20)*3,0,1);A=np.maximum(A,body*np.clip((1-v0)*6,0,1))*np.clip(b/2.5+.5,0,1);A=np.maximum(A,np.clip(1.3-b/(1.5+11*(1-v0**1.5)),0,1)*(b>-1)*np.clip(b/2+.6,0,1))*np.clip((1-np.abs(v))/.03,0,1)
    ew=2.5+6*(1-v0**1.6);L=np.maximum(1.0*np.exp(-(b/ew)**2),.30*np.exp(-(b2/core.clip(6)/1.3)**2)*(.9+.5*st)+np.clip(.50+.30*st-.44*q,0.04,1)*np.clip(b/12,.25,1))
    L=L-.26*np.clip(nz(X*.12+p,yy*.28,X*0+55,V2)-.15,0,1)*np.clip(b/14,0,1)   # 暗褶
    L=np.clip(L,0.02,1);A=np.clip(A,0,1)*np.clip(X/16,0,1)
    A*=np.clip((1-v0)*7+.35*st-.1,0,1)   # 两个尖角散成火丝，不是一刀切平
    L=(L*A).reshape(H,S,W,S).mean((1,3));A=A.reshape(H,S,W,S).mean((1,3));L=L/np.maximum(A,.01);fr.append((np.dstack([L,L,L,A]).clip(0,1)*255).astype(np.uint8))
o=np.zeros((H*2,W*4,4),np.uint8)
for i,f in enumerate(fr):o[i//4*H:i//4*H+H,i%4*W:i%4*W+W]=f
Image.fromarray(o).save(sys.argv[1]+'/fx_bow.webp','WEBP',quality=58,alpha_quality=60,method=6)
