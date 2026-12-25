# 电浪：地里炸出来的雷，像浪一样一排排立起来，但每一片都是闪电织的：根上粗、往上分叉变细，浪尖之间互相搭着弧，底下一层暗紫的电雾托着。
# crown 破地炸开的一圈（8 格），bow 背鳍两边翻开的（6 格，首尾相接）
import numpy as np, math
from PIL import Image, ImageDraw
from scipy import ndimage as ni
S=3
def smooth_noise(n,s,r):
    a=ni.gaussian_filter1d(r.standard_normal(n),s,mode='wrap');return a/a.std()
class Cv:   # 一层亮度：先画线，最后糊出光
    def __init__(s,w,h):s.w,s.h=w,h;s.im=Image.new('F',(w*S,h*S),0);s.d=ImageDraw.Draw(s.im);s.fog=np.zeros((h,w),np.float32)
    def line(s,P,w0,w1,v):
        n=len(P)-1
        for i in range(n):
            u=i/max(1,n);wd=max(1,(w0+(w1-w0)*u)*S);a,b=P[i],P[i+1];s.d.line((a[0]*S,a[1]*S,b[0]*S,b[1]*S),fill=float(v),width=int(round(wd)))
def jag(a,b,r,amp,lv):
    P=[a,b]
    for _ in range(lv):
        Q=[P[0]]
        for p,q in zip(P,P[1:]):k=r.uniform(-amp,amp);Q+=[((p[0]+q[0])/2-(q[1]-p[1])*k,(p[1]+q[1])/2+(q[0]-p[0])*k),q]
        P=Q
    return P
def curve(a,m,b,n):return [tuple((1-t)**2*a[k]+2*t*(1-t)*m[k]+t*t*b[k] for k in(0,1)) for t in np.linspace(0,1,n)]
def tongue(cv,a,m,b,w,v,r,br):   # 一道往上窜的雷：沿着弯走，抖着，分叉
    C=curve(a,m,b,5);P=[C[0]]
    for p,q in zip(C,C[1:]):P+=jag(p,q,r,.20,2)[1:]
    cv.line(P,w,w*.30,v);L=math.hypot(b[0]-a[0],b[1]-a[1])
    for _ in range(br):
        i=int(r.integers(len(P)//4,len(P)-2));p,q=P[i],P[i+1];an=math.atan2(q[1]-p[1],q[0]-p[0])+r.choice([-1,1])*r.uniform(.35,1.0);l=L*r.uniform(.14,.36)*(1.15-i/len(P));e=(p[0]+math.cos(an)*l,p[1]+math.sin(an)*l);B=jag(p,e,r,.22,3);cv.line(B,w*.5,w*.2,v*.85)
        if l>16:
            p=B[4];an+=r.uniform(-.8,.8);cv.line(jag(p,(p[0]+math.cos(an)*l*.45,p[1]+math.sin(an)*l*.45),r,.22,2),w*.3,w*.15,v*.7)
    return P
def finish(cv,fade,B=None):
    A=np.asarray(cv.im,np.float32).reshape(cv.h,S,cv.w,S).mean((1,3));g1=ni.gaussian_filter(A,1.5);g2=ni.gaussian_filter(A,4.5);g3=ni.gaussian_filter(A,11)
    f=cv.fog;core=np.clip(A*1.25+g1*.35,0,1);mid=np.clip(g1*1.5+g2*1.6,0,1);out=np.clip(g2*1.7+g3*2.4+f,0,1)
    ba,be,bf=B if B else (0*out,)*3;c=np.array([.17,.10,.58])*(ba*1.05)[...,None]+np.array([.36,.38,1.])*(be*.62+bf*.70)[...,None]+np.array([.20,.13,.62])*out[...,None]*1.05+np.array([.30,.42,1.])*mid[...,None]*.85+np.array([.95,.98,1.])*core[...,None]
    A0=np.clip(core+mid*.75+out*.50+ba*.72,0,1);return np.dstack([np.clip(c/np.maximum(A0,.02)[...,None],0,1),A0*fade]).astype(np.float32)
def mass(px,py,m,w,h):   # 珠子 → 有厚薄的一层电浆：边上亮、里头暗紫透光，丝丝往上拉
    D=np.histogram2d(py*2,px*2,bins=(h*2,w*2),range=((0,h),(0,w*1)),weights=m)[0] if 0 else np.histogram2d(py,px,bins=(h,w),range=((0,h),(0,w)),weights=m)[0]
    a=ni.gaussian_filter(D,(2.2,1.3))*.25;b=ni.gaussian_filter(D,3.2)*.25;f=a*.55+b*.75;al=1-np.exp(-f*2.6);gx,gy=np.gradient(np.log1p(b*10));e=np.clip(np.hypot(gx,gy)*3.0,0,1);fi=np.clip((a-b)*5.0,0,1.3)
    return al,e*al,fi*al
def crown(n=8,w=360,h=190,seed=5):
    q0=np.random.default_rng(seed+3);N=90000;M=900;A=smooth_noise(M,8,q0)*.62+smooth_noise(M,2.8,q0)*.38;F=smooth_noise(M,1.3,q0);Bn=smooth_noise(M,8,q0);R=60;PB=[]
    th=q0.uniform(0,2*np.pi,N);i=(th/(2*np.pi)*M).astype(int);e=q0.uniform(0,1,N)**1.15;amp=np.clip(.66+.30*A[i],.22,1.45);str_=np.clip(F[i]*1.5-1.35,0,1.6)
    th2=th+q0.normal(0,.010+.022*(1-e),N)
    for f in range(n):
        t=1.6+f*2.3;tt=np.clip(t-e*4.5,0,None);vz=(1-.62*e)*amp*15.5;z=vz*tt-.5*1.02*tt**2;zz=np.clip(z,0,None)/110.   # 冲到顶往外翻、再落下来
        rr=R+(1.7+.5*Bn[i])*tt+34*zz**2*(1-.4*e);ok=(z>-1)&(tt>0);x=w/2+np.cos(th2)*rr+q0.normal(0,.7,N);y=h-13-z+np.sin(th2)*rr*.17+q0.normal(0,.7,N)
        PB.append(mass(x[ok],y[ok],(.40*np.clip(1.25-.055*t,.15,1.2)*np.ones(N))[ok],w,h))
    r=np.random.default_rng(seed);K=26;th0=np.sort((np.arange(K)+r.uniform(-.3,.3,K))/K*2*np.pi);H=np.clip(.74+.34*smooth_noise(K,.8,r),.34,1.35);wd=r.uniform(.30,.62,K);wd[::5]=1.05;R=60;O=[];Nz=ni.gaussian_filter(r.standard_normal((h,w)),(9,5));Nz/=Nz.std()
    for f in range(n):
        rr=np.random.default_rng(seed*100+f);t=1.6+f*2.3;cv=Cv(w,h);k=np.clip(1.62*t/9.5-(t/9.5)**2*.66,0,1.05);T=[]   # 冲到顶，再慢慢矮下去
        for i in np.argsort(np.sin(th0)):
            th=th0[i];z=(132 if wd[i]>1 else 104)*H[i]*k;a=(w/2+math.cos(th)*R,h-13+math.sin(th)*R*.17);ou=(1.6*t+26*(z/110)**1.6)*math.cos(th);b=(a[0]+ou+rr.uniform(-4,4),a[1]-z);m=(a[0]+ou*.25,a[1]-z*.62);v=(1.0 if wd[i]>1 else .82)*(1.12-.055*t)
            P=tongue(cv,a,m,b,2.6*wd[i],v,rr,5 if wd[i]>1 else 2);T.append((th,P))
            yy,xx=np.mgrid[0:h,0:w];u=np.clip((a[1]-yy)/max(z*.8,1),0,1.3);cx=a[0]+ou*.5*u**1.3;cv.fog+=(np.exp(-((xx-cx)/(10+7*u))**2)*(yy<a[1]+3)*np.clip(1-u,0,1)**.7*.16*(1.1-.05*t)).astype(np.float32)
        T.sort(key=lambda q:q[0])
        for i in range(K):   # 浪与浪之间搭着的弧
            if rr.random()<.72:
                P,Q=T[i][1],T[(i+1)%K][1];u=rr.uniform(.25,.7);cv.line(jag(P[int(u*(len(P)-1))],Q[int((u+rr.uniform(-.1,.1))*(len(Q)-1))],rr,.2,3),1.1,.8,.62)
        for s in range(2):   # 贴地一圈
            q=[(w/2+math.cos(x)*(R+2*t)+rr.normal(0,1.5),h-13+math.sin(x)*(R+2*t)*.17+rr.normal(0,1.2)) for x in np.linspace(0,2*np.pi,60)];cv.line(q,1.3,1.3,.6)
        cv.fog=np.clip(cv.fog*(1+.35*Nz),0,.95);yy=np.arange(h)[:,None];O.append(finish(cv,np.clip((h-1-yy)/9.,0,1)*np.clip(1.45-(f/(n-1))**2*1.0,0,1),PB[f]))
    return O
def bow(n=6,w=300,h=120,seed=9):   # 往右冲；一道道从鳍前头立起来，往后倒、变细、灭掉
    q0=np.random.default_rng(seed+3);N=80000;P=10.;M=420;A=smooth_noise(M,10,q0)*.62+smooth_noise(M,3.2,q0)*.38;F=smooth_noise(M,1.4,q0);b=q0.uniform(0,3*P,N);i=(np.mod(b,P)/P*M).astype(int);u=q0.uniform(0,1,N);PB=[]
    amp=np.clip(.80+.28*A[i],.3,1.5);str_=np.clip(F[i]*1.5-1.35,0,1.6)
    for f in range(n):
        t=np.mod(b+f/n*P,3*P);t=np.floor(b/P)*P+np.mod(np.mod(b,P)+f/n*P,P)+0*b if False else np.mod(b+f/n*P,3*P)
        vz=(1-.75*u)*amp*9.4;z=vz*t-.5*.70*t*t;zz=np.clip(z,0,None)/62.;x=w-24-t*8.4-26*zz**2*(1-.5*u)+q0.normal(0,.7,N);y=h-11-z+.22*t+q0.normal(0,.7,N);ok=(z>-1)
        PB.append(mass(x[ok],y[ok],(.42*np.clip(1.2-.03*t,.2,1.2)*np.clip(t/1.2,0,1))[ok],w,h))
    r=np.random.default_rng(seed);K=9;P=3.4;Hh=np.clip(.86+.26*smooth_noise(K,.6,r),.55,1.3);O=[];Nz=ni.gaussian_filter(r.standard_normal((h,w)),(6,9));Nz/=Nz.std()
    for f in range(n):
        rr=np.random.default_rng(seed*100+f);cv=Cv(w,h);T=[];yy,xx=np.mgrid[0:h,0:w]
        for i in range(K):
            t=(i+f/n)*P;u=t/(K*P);z=100*(math.sin(min(1,u*1.55+.16)**.8*math.pi)**.8)*(.8+.4*uh(i));x=w-26-t*7.6;a=(x,h-11);b=(x-14-z*.55,h-11-z);m=(x+4,h-11-z*.75);fa=min(1,t/1.4)*(1-u**2.2);tongue(cv,a,m,b,(2.7 if i%3==0 else 1.2)*(1-.5*u),fa*1.05,rr,4);T.append((a,b,fa))
            q=np.clip((h-11-yy)/max(z*.85,1),0,1.2);cv.fog+=(np.exp(-((xx-(x-(14+z*.5)*q**1.4))/(15+8*q))**2)*(yy<h-8)*np.clip(1-q,0,1)**.7*.18*fa).astype(np.float32)
        for (a,b,fa),(a2,b2,fb) in zip(T,T[1:]):
            u=rr.uniform(.35,.8);cv.line(jag((a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u),(a2[0]+(b2[0]-a2[0])*u*.8,a2[1]+(b2[1]-a2[1])*u*.8),rr,.2,3),1.2,.8,.7*min(fa,fb))
        cv.line(jag((w-22,h-12),(30,h-10),rr,.05,6),1.8,.7,.85);cv.fog=np.clip(cv.fog*(1+.3*Nz),0,.95);O.append(finish(cv,np.clip((h-1-np.arange(h)[:,None])/8.,0,1)*np.clip(np.arange(w)[None]/w/.25,0,1),PB[f]))
    return O
def uh(i):return (math.sin(i*127.1+3.7)*43758.5)%1
if __name__=='__main__':
    def sheet(O,k):
        rows=[];bg=np.array([.35,.16,.25])
        for i in range(0,len(O),k):
            R=O[i:i+k]+[np.zeros_like(O[0])]*(k-len(O[i:i+k]));rows.append(np.concatenate([o[...,:3]*o[...,3:]+bg*(1-o[...,3:]) for o in R],1))
        return np.concatenate(rows)
    a=sheet(crown(),4);b=sheet(bow(),4);W=max(a.shape[1],b.shape[1]);p=lambda q:np.pad(q,((0,0),(0,W-q.shape[1]),(0,0)))
    Image.fromarray((np.concatenate([p(a),p(b)]).clip(0,1)*255).astype(np.uint8)).save('/tmp/w/v2/p.jpg',quality=92)
