# 夜城三样：远处一条街（窗户亮着、屋檐被雷光勾亮）、飞过去的大屋顶、灯笼
import numpy as np
from PIL import Image,ImageFilter
from planet_ns import *
def bl(a,r,ry=None):
    im=Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)); return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32)/255
# ---- 街 ----
m=np.asarray(Image.open('c_mid.png')).astype(np.float32)[285:675]/255; n=np.asarray(Image.open('c_near.png')).astype(np.float32)[160:495]/255
A=m[...,3]; C=m[...,:3].copy(); lum=C.max(2); win=((C[...,0]>.12)&(C[...,2]<.27)&(np.abs(C[...,0]-C[...,1])<.06)&(A>.9)).astype(np.float32)
sh=lambda a,d:np.vstack([np.zeros((d,a.shape[1]),np.float32),a[:-d]])
rim=np.clip(A-sh(A,2),0,1)*1.0+.45*np.clip(A-sh(A,5),0,1); rim*=(np.arange(A.shape[0])[:,None]<272)
# 屋顶之间也勾：亮度从亮到暗的上沿
yy=np.linspace(0,1,A.shape[0])[:,None]
C=C*(1.15)+np.array([.03,.06,.14])*(yy**1.2)[...,None]*.9+rim[...,None]*np.array([.42,.62,1.])*.75
g=bl(win,5)*1.1+bl(win,16)*1.3
C=C+win[...,None]*np.array([1.,.66,.28])*1.1+g[...,None]*np.array([1.,.45,.12])*.85
o=np.dstack([np.clip(C,0,1),A]); Image.fromarray((o*255).astype(np.uint8)).save('b_city.png')
# ---- 地面 ----
F=n[...,:3]; k=n.shape[0]; F=F*1.5; F=F+np.array([.02,.035,.08])*np.linspace(1,.2,k)[:,None,None]; al=n[...,3]
o=np.dstack([np.clip(F,0,1),al]); Image.fromarray((o*255).astype(np.uint8)).save('b_floor.png')
# ---- 大屋顶 ----
Wd,Hd=1100,560; y,x=np.mgrid[0:Hd,0:Wd].astype(np.float32); X=(x-Wd/2)/(Wd/2); Y=y/Hd
rt=.17+.03*X**2-.05*np.clip(np.abs(X)-.5,0,1)**2*4; ea=.60-.20*np.abs(X)**3.2
t=(Y-rt)/(ea-rt); wd=.60+.38*np.clip(t,0,1)**1.35; u=X/wd
on=(t>0)&(t<1)&(np.abs(u)<1); cy=np.abs(np.sin(np.pi*u*17)); col=np.sin(np.pi*((u*17)%1)); row=(t*11+.25*(col))%1
sl=.25+.75*col**1.5; sh2=.55+.45*(1-row)**.7; nz=ns(np.dstack([x/9,y/9,x*0+3])); L=sl*sh2*(.75+.5*nz)*(.55+.6*(1-t))*(1-.25*np.abs(X))
roof=np.array([.10,.135,.25])[None,None]*L[...,None]*2.1+np.array([.35,.52,.95])*(np.clip(col-.86,0,1)*5*sh2*(1-t*.6)*.35)[...,None]
out=np.zeros((Hd,Wd,4),np.float32); out[on,:3]=roof[on]; out[on,3]=1
# 正脊、垂脊
rd=(np.abs(Y-rt+.012)<.026)&(np.abs(X)<.63); q=(Y-rt+.038)/.05; out[rd,:3]=(np.array([.13,.17,.30])*(1.5-q[...,None]*1.1)+np.array([.4,.6,1.])*(q<.14)[...,None]*.7)[rd]; out[rd,3]=1
vr=(np.abs(np.abs(u)-.985)<.018)&(t>-.05)&(t<1.02); out[vr,:3]=np.array([.20,.27,.46]); out[vr,3]=1
# 檐口一排瓦当
ev=(Y>ea-.002)&(Y<ea+.030)&(np.abs(X)<.985); e2=np.sin(np.pi*((u*17)%1)); out[ev,:3]=(np.array([.13,.18,.33])*(0.5+1.0*e2[...,None])+np.array([.35,.5,.9])*((Y-ea)<.006)[...,None]*.7)[ev]; out[ev,3]=1
# 檐下：椽子、暖光的窗
ub=(Y>=ea+.030)&(Y<1.01)&(np.abs(X)<.80); d=(Y-ea-.03)/.4; wall=np.array([.045,.05,.09])[None,None]*np.ones((Hd,Wd,1)); beam=((X*30)%1<.45)&(d<.09); wall=np.where(beam[...,None],np.array([.10,.10,.17]),wall)
wx=(X*4.5+.5)%1; ww=(np.abs(wx-.5)<.40)&(d>.2); lat=((wx*10)%1<.16)|((d*17)%1<.13); wc=np.array([1.,.60,.22])*(.55+.45*np.exp(-((wx-.5)**2*6+(d-.55)**2*3)))[...,None]; wall=np.where(ww[...,None],np.where(lat[...,None],wall*1.4,wc),wall); wall*=np.clip(d*7,.25,1)[...,None]
out[ub,:3]=wall[ub]; out[ub,3]=1
def hb(a,n):   # 横着的动感模糊
    k=np.ones(n)/n; p=np.pad(a,((0,0),(n,n),(0,0))); c=np.cumsum(p,1); r=(np.roll(c,-(n//2),1)-np.roll(c,n-n//2,1))/n; return r[:,n:-n]
P=out.copy(); P[...,:3]*=P[...,3:]; P=np.pad(P,((0,0),(40,40),(0,0))); P=hb(P,17); a=np.clip(P[...,3:],1e-3,1); P[...,:3]/=a; P[...,3]=P[...,3]; Image.fromarray((np.clip(P,0,1)*255).astype(np.uint8)).save('b_roof.png')
# ---- 灯笼 ----
Wl,Hl=200,260; y,x=np.mgrid[0:Hl,0:Wl].astype(np.float32); dx=(x-100)/52; dy=(y-112)/60; r=np.hypot(dx,dy); z=np.sqrt(np.clip(1-r*r,0,1)); rib=np.abs(np.cos(np.arcsin(np.clip(dx/np.sqrt(np.clip(1-dy*dy,1e-3,1)),-1,1))*5))
b=(r<1); hot=np.exp(-((dx)**2*1.6+(dy-.15)**2*1.8)); c=np.array([.95,.20,.06])[None,None]*(.35+.65*z)[...,None]+np.array([1.,.72,.30])*hot[...,None]*.95; c*=(.72+.28*rib**.5)[...,None]
o=np.zeros((Hl,Wl,4),np.float32); gl=np.exp(-np.maximum(r-.6,0)**2*3.2)*.55; o[...,:3]=np.array([1.,.42,.12]); o[...,3]=gl*np.clip((100-np.abs(x-100))/30,0,1)*np.clip((Hl-y)/40,0,1)*np.clip(y/30,0,1)
a=np.clip((1-r)*30,0,1)[...,None]; o[...,:3]=o[...,:3]*(1-a)+c*a; o[...,3]=np.maximum(o[...,3],a[...,0])
for y0,y1,w in((46,58,20),(166,178,20)):
    s=(y>=y0)&(y<y1)&(np.abs(x-100)<w); o[s,:3]=(np.array([.75,.55,.22])*(1.1-np.abs(x-100)[...,None]/w*.7))[s]; o[s,3]=1
s=(y>=178)&(y<232)&(np.abs(x-100)<7)&((x.astype(int)%3)>0); o[s,:3]=[.75,.16,.06]; o[s,3]=1
s=(y<46)&(np.abs(x-100)<1.6); o[s,:3]=[.12,.10,.12]; o[s,3]=1
Image.fromarray((np.clip(o,0,1)*255).astype(np.uint8)).save('b_lan.png')
c=Image.new('RGB',(1600,1500),(24,44,100)); 
for f,p in(('b_city',(0,0)),('b_floor',(0,390)),('b_roof',(0,800)),('b_lan',(1250,900))): i=Image.open(f+'.png'); c.paste(i,p,i)
c.save('p2.jpg',quality=90)
