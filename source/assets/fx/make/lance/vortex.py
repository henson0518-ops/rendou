import numpy as np
from PIL import Image,ImageFilter
from planet_ns import ns,fbm,ss
S3=lambda a,b,c:np.stack([a,b,a*0+c],-1)
N=220;y,x=np.mgrid[0:N,0:N].astype(np.float32)/N*2-1;C=[]
for k in range(4):   # 雪雾团：一坨一坨往外鼓
    r=np.hypot(x,y*1.05);bl=0;den=0;lit=0;rg=np.random.default_rng(k+3)
    w=fbm(S3(x*2+k*9,y*2,3),4)-.5;h=np.zeros_like(x)-1
    for i in range(46):
        a=rg.uniform(0,6.28);d=rg.uniform(0,.55)**.8;R=rg.uniform(.16,.42)*(1.1-d);cx,cy=np.cos(a)*d,np.sin(a)*d;q=((x+w*.35-cx)**2+(y+w*.35-cy)**2)/R**2;h=np.maximum(h,np.where(q<1,np.sqrt(np.clip(1-q,0,1))*R+(.3-d*.4),-1))
    h=h+.05*(fbm(S3(x*7+k*5,y*7,1),5)-.5);gx=np.gradient(h,axis=1)*N/2;gy=np.gradient(h,axis=0)*N/2;n=1/np.sqrt(1+gx**2+gy**2);l=np.clip((gx*.55+gy*.75)*n*.55+.62*n,0,1.2);al=ss(-.05,.42,h+.12*w)*ss(1.,.62,r)*.96
    l=l*.75+.22;col=np.array([.16,.23,.42])*(1-l)[...,None]+np.array([.90,.95,1.0])*l[...,None];B=lambda a,q:np.asarray(Image.fromarray((np.clip(a,0,1)*255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(q))).astype(np.float32)/255;C.append(np.dstack([B(col,1.6),B(al,4)]))
Image.fromarray((np.hstack(C)*255).astype(np.uint8)).save('puff.png')
M=760;y,x=np.mgrid[0:M,0:M].astype(np.float32)/M*2-1;r=np.hypot(x,y);a=np.arctan2(y,x);sw=2.6*np.log(r+.06);ca,sa=np.cos(sw),np.sin(sw);X=x*ca-y*sa;Y=x*sa+y*ca
b=fbm(S3(X*4+7,Y*4,2),6);b2=fbm(S3(X*4+7+.10,Y*4+.10,2),6);arm=.5+.5*np.cos(a*3+sw*-3+1.6*b)
den=ss(.22,.50,b*.75+arm*.38)*ss(1.,.62,r+.22*(b-.5))*ss(.085,.17,r);sh=np.clip((b-b2)*6+.5,0,1.3);rim=np.exp(-r*3.1)
c=np.array([.035,.06,.14])*(.4+1.2*sh)[...,None]+np.array([.40,.62,1.2])*(rim*(.25+.9*sh))[...,None]+np.array([.10,.17,.38])*(sh*arm)[...,None]
Image.fromarray((np.dstack([np.clip(1-np.exp(-c*1.7),0,1)**(1/1.35),np.clip(den,0,1)])*255).astype(np.uint8)).save('vortex.png')
