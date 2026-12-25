# 雷枪第二版：高度场打光。枪杆是黑铁芯、两道雷绕着走；金箍刻回纹（六格，能转）；枪头分层：外刃、里刃、倒钩、金吞口，中间一道槽烧着白金色的光
import sys,math,numpy as np
from PIL import Image,ImageFilter,ImageDraw
from planet_ns import ns as ns0,fbm as fbm0,ss
Q=int(__import__('os').environ.get('SS',4))
P=int(__import__("os").environ.get("PPU",240));SS=Q
S3=lambda a,b,c=0:np.stack([a,b,a*0+c],-1)
up=lambda b,H,W:np.asarray(Image.fromarray(b.astype(np.float32),'F').resize((W,H),Image.BICUBIC))
def ns(p):H,W=p.shape[:2];return up(ns0(p[1::3,1::3]),H,W)
def fbm(p,o=5):H,W=p.shape[:2];return up(fbm0(p[1::3,1::3],o),H,W)
def grid(x0,y1,w,h):
    p=P*SS;x=x0+(np.arange(round(w*p))+.5)/p;y=y1-(np.arange(round(h*p))+.5)/p;return np.meshgrid(x.astype(np.float32),y.astype(np.float32))
def blur(a,s):
    if a.ndim==3:return np.dstack([blur(a[...,i],s) for i in range(a.shape[2])])
    H,W=a.shape;k=max(1,int(s//3));b=a
    if k>1:b=np.asarray(Image.fromarray(a.astype(np.float32),'F').resize((max(1,W//k),max(1,H//k)),Image.BOX))
    r=max(1,int(round(s/k)))
    for _ in range(3):
        for ax in(0,1):
            p=np.pad(b,[(r+1,r) if i==ax else (0,0) for i in(0,1)]);c=np.cumsum(p,axis=ax,dtype=np.float64);n=2*r+1;b=((c[n:]-c[:-n]) if ax==0 else (c[:,n:]-c[:,:-n]))/n
    b=b.astype(np.float32);return np.asarray(Image.fromarray(b,'F').resize((W,H),Image.BILINEAR)) if k>1 else b
def poly(X,Y,pts):   # 到边的距离：里面为正
    d=np.full(X.shape,9.,np.float32);ins=np.zeros(X.shape,bool);n=len(pts);xs=[p[0] for p in pts];ys=[p[1] for p in pts];q=.12;p0=P*SS;c0=max(0,int((min(xs)-q-X[0,0])*p0));c1=int((max(xs)+q-X[0,0])*p0);r0=max(0,int((Y[0,0]-max(ys)-q)*p0));r1=int((Y[0,0]-min(ys)+q)*p0);X0=X
    X=X[r0:r1,c0:c1];Y=Y[r0:r1,c0:c1];d=np.full(X.shape,9.,np.float32);ins=np.zeros(X.shape,bool)
    for i in range(n):
        (ax,ay),(bx,by)=pts[i],pts[(i+1)%n];ex,ey=bx-ax,by-ay;L=ex*ex+ey*ey+1e-12;t=np.clip(((X-ax)*ex+(Y-ay)*ey)/L,0,1);d=np.minimum(d,np.hypot(X-ax-t*ex,Y-ay-t*ey))
        c=((ay>Y)!=(by>Y));ins^=c&(X<(bx-ax)*(Y-ay)/((by-ay) if by!=ay else 1e-9)+ax)
    o=np.full(X0.shape,-9.,np.float32);o[r0:r1,c0:c1]=np.where(ins,d,-d);return o
def curve(p,n=10):   # 过点的顺滑曲线
    o=[];p=[np.array(q,float) for q in p]
    for i in range(len(p)-1):
        a=p[max(0,i-1)];b=p[i];c=p[i+1];d=p[min(len(p)-1,i+2)]
        for j in range(n):t=j/n;o.append(tuple(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3)))
    return o+[tuple(p[-1])]
def nrm(h,k=1.):
    gx=np.gradient(h,axis=1)*P*SS*k;gy=-np.gradient(h,axis=0)*P*SS*k;n=np.stack([-gx,-gy,np.ones_like(h)],-1);return n/np.linalg.norm(n,axis=-1,keepdims=True)
C=lambda *a:np.array(a,np.float32)
def metal(n,tint,dark=.10,warm=0.,rough=0.):   # 假的环境反光：上面一条冷白的天光、中间一道暗、下面一点蓝光反上来
    z=n[...,2];ry=2*z*n[...,1];rx=2*z*n[...,0];q=ry-.35*rx+rough
    e=.16+1.25*ss(.02,.50,q)*(1-.55*ss(.72,1.0,q))+.10*ss(.5,-.1,np.abs(q));lo=ss(-.15,-.8,ry)
    sp=np.clip((n*(C(-.30,.62,.72)/np.linalg.norm([-.30,.62,.72]))).sum(-1),0,1)
    c=np.asarray(tint)*e[...,None]*(1-dark)+C(.95,.98,1.06)*(.85*sp**38+.18*sp**8)[...,None]*(1 if not warm else C(1.,.88,.62));c=c+C(.10,.26,.70)*lo[...,None]*(LO if not warm else .22)
    return c
rim=lambda n,p=2.4:(1-np.clip(n[...,2],0,1))**p
class Cv:
    def __init__(s,X):s.c=np.zeros(X.shape+(3,),np.float32);s.a=np.zeros(X.shape,np.float32);s.e=np.zeros(X.shape+(3,),np.float32)
    def put(s,m,col,em=None,sh=.0):
        if sh:k=blur(m,sh*P*SS);s.c*=(1-.75*np.clip(k*1.25,0,1)*(1-m))[...,None];s.e*=(1-.6*np.clip(k,0,1)*(1-m))[...,None]
        s.c=s.c*(1-m[...,None])+col*m[...,None];s.e=s.e*(1-m[...,None])+(0 if em is None else em*m[...,None]);s.a=np.maximum(s.a,m)
    def out(s,gl=.10,k=.42,ga=1.):   # 光往旁边漏：照亮近处的铁
        g1=blur(s.e,gl*P*SS*.35);g2=blur(s.e,gl*P*SS*1.2);c=s.c*(1+1.5*np.minimum(g1+g2,1.4))+s.e+k*(g1*.7+g2*.8)
        c=1-np.exp(-c*1.45);c=np.clip(c,0,1)**(1/1.12);H,W=s.a.shape;q=np.dstack([c*s.a[...,None],s.a]).reshape(H//SS,SS,W//SS,SS,4).mean((1,3));a=q[...,3:];rgb=np.where(a>1e-3,q[...,:3]/np.maximum(a,1e-3),0)
        return Image.fromarray((np.clip(np.dstack([rgb,a]),0,1)*255+.5).astype(np.uint8))
px=1.5/(P*SS);aa=lambda d:ss(-px,px,d)
LO=.55
GOLD=C(1.15,.70,.20);IRON=C(.13,.165,.26);BLUE=C(.16,.42,1.35);HOT=C(1.5,1.62,1.75);AMB=C(1.9,1.05,.28)
# 回纹：一格一个方形的卷，刻在金子上
def fret():
    im=Image.new('L',(256,256),0);d=ImageDraw.Draw(im);w=20
    for q in([(20,236),(20,20),(236,20),(236,190),(80,190),(80,80),(178,80),(178,134),(132,134)],):
        d.line(q,fill=255,width=w,joint='curve')
        for p in q:d.rectangle((p[0]-w/2,p[1]-w/2,p[0]+w/2,p[1]+w/2),fill=255)
    d.rectangle((0,246,256,256),fill=255);return np.asarray(im.filter(ImageFilter.GaussianBlur(3))).astype(np.float32)/255
FR=fret();samp=lambda u,v:FR[((v%1)*255).astype(int),((u%1)*255).astype(int)]
def ringl(cv,X,Y,x0,w,R,rot,flare=.05,nf=8,hot=1.,til=.17,sh=.05):   # 金箍：中间一圈回纹，两边各一道鼓起来的边；从前面斜着看，右边露出圈口
    yy=np.clip(Y/R,-1,1);z=np.sqrt(1-yy*yy);u=(X-x0-til*R*z)/w   # -.5 .. .5
    prof=lambda u:R*(1-.10*ss(.30,.36,np.abs(u))*ss(.42,.36,np.abs(u))+.06*ss(.38,.44,np.abs(u)))+0*u
    Rm=prof(np.clip(u,-.5,.5))*(1.0);yy=np.clip(Y/Rm,-1,1);z=np.sqrt(np.clip(1-yy*yy,0,1));u=(X-x0-til*R*z)/w
    # 圈口（前面那个洞）
    ex=(X-(x0+w*.5))/(til*R*1.0);d0=(1-np.hypot(ex,Y/(R*.97)))*til*R;m0=aa(d0);cv.put(m0,np.broadcast_to(C(.05,.035,.02),X.shape+(3,)),np.broadcast_to(AMB*.35*hot,X.shape+(3,))*np.clip(1-np.hypot(ex,Y/R),0,1)[...,None],0)
    phi=np.arcsin(yy);v=(phi/(2*math.pi)*nf+rot);body=ss(.335,.32,np.abs(u));f=samp((u+.32)/.64*2,v)*body
    d=np.minimum((.5-np.abs(u))*w,(1-np.abs(Y/Rm))*R*2);m=aa(d)
    edge=ss(.37,.45,np.abs(u))*np.sqrt(np.clip(1-((np.abs(u)-.435)/.065)**2,0,1))
    h=Rm*z+.030*edge*w-.022*blur(f,2.2)+.004*ns(S3(X*60,phi*9));n=nrm(h);c=metal(n,GOLD,0,1);c=c*(1-.86*f)[...,None]*(.26+.74*ss(1.,.25,np.abs(yy)))[...,None]*(1-.5*ss(.36,.325,np.abs(u))*ss(.29,.325,np.abs(u)))[...,None]
    nn=np.clip(z,0,1);c=c+BLUE*.45*(rim(n,3)*ss(.55,1,np.abs(yy)))[...,None]
    cv.put(m,c,(AMB*.42*hot*(f**2*ss(.3,1.,z))[...,None]),sh)
def shaft(cv,X,Y,R,tw,x0=0,hot=1.):
    global LO   # 黑铁芯：六棱拧着走，两道雷嵌在槽里
    yy=np.clip(Y/R,-1,1);z=np.sqrt(1-yy*yy);phi=np.arcsin(yy);m=aa((1-np.abs(Y)/R)*R)
    a=phi-tw*X;fc=np.abs(((a/(math.pi/3))%1)-.5)*2;h=R*z-.022*fc**3+.006*(fbm(S3(X*9,phi*3),4)-.5)
    w=np.abs((((a+.4)/math.pi)%1)-.5)*math.pi;w=w+.10*(ns(S3(X*8,a*0+phi*4))-.5)+.05*(ns(S3(X*22,phi*9))-.5);g=ss(.30,.18,w);h=h-.030*g
    LO=.10;n=nrm(h);c=metal(n,C(.10,.115,.16))*(.34+.42*z)[...,None];LO=.55;c=c*(1-.8*g)[...,None]
    core=ss(.13,.02,w);e=BLUE*(.75*ss(.26,.05,w)*ss(0,.35,z))[...,None]+HOT*(1.0*core*ss(.1,.5,z)*(.55+.75*ns(S3(X*5,phi*2+7))))[...,None]
    e=e*hot+BLUE*(.62*ss(.84,1.,np.abs(yy)))[...,None]+HOT*(.50*ss(.94,1.,np.abs(yy)))[...,None];cv.put(m,c,e);return m
TW=2*math.pi*2/3
def mk(name):
    if name=='lm':   # 三个单位一节，左右接得上；箍不在里面
        X,Y=grid(0,.62,3.0625,1.2375);cv=Cv(X);shaft(cv,X,Y,.165+.035*np.cos(2*math.pi*X/3)**2,TW);return cv.out(.10,.6)
    if name=='lt':
        X,Y=grid(-1.7,.62,1.7,1.2375);cv=Cv(X);R=np.where(X>-.55,.165+.035*np.cos(2*math.pi*X/3)**2,.03);shaft(cv,X,Y,np.maximum(R,.02),TW)
        cv.a*=(X>-.62);cv.c*=(X>-.62)[...,None];cv.e*=(X>-.62)[...,None]
        for sg in(1,-1):
            d=poly(X,Y,curve([(-.55,.10*sg),(-.80,.30*sg),(-1.15,.42*sg),(-1.55,.40*sg)])+curve([(-1.55,.40*sg),(-1.18,.30*sg),(-.95,.12*sg),(-.80,.0)]));n=nrm(.10*np.minimum(d/.05,1.4));cv.put(aa(d),metal(n,IRON),BLUE*(ss(.05,.0,d)*1.1)[...,None]+HOT*(ss(.018,.0,d)*.6)[...,None],.03)
        d=poly(X,Y,[(-.40,.20)]+curve([(-.62,.21),(-.85,.13),(-1.2,.055),(-1.69,.0)])+curve([(-1.69,-.0),(-1.2,-.055),(-.85,-.13),(-.62,-.21)])+[(-.40,-.20)]);w=np.maximum(np.interp(X,[-1.69,-1.2,-.85,-.55],[.001,.055,.13,.20]),.001);n=nrm(w*(1-np.abs(Y)/w).clip(0,1)*.9);cv.put(aa(d),metal(n,IRON*.9),BLUE*(ss(.03,0,d)*.9)[...,None]+HOT*(ss(.02,0,np.abs(Y))*ss(-1.6,-.8,X)*.8)[...,None],.03)
        ringl(cv,X,Y,-.42,.34,.29,.3);return cv.out(.10,.6)
    if name=='lr':   # 转的金箍：六格
        o=[]
        for i in range(6):X,Y=grid(-.4,.45,.8,.9);cv=Cv(X);ringl(cv,X,Y,-.045,.50,.355,i/6);o.append(cv.out(.09,.6))
        im=Image.new('RGBA',(o[0].width*6,o[0].height));[im.paste(q,(i*q.width,0)) for i,q in enumerate(o)];return im
    if name=='lh':
        X,Y=grid(-.75,1.05,4.45,2.1);cv=Cv(X);sh=shaft(cv,X,Y,.165+.035*np.cos(2*math.pi*(X+.75-.0)/3)**2,TW);k=ss(.5,.45,X);cv.a*=k;cv.c*=k[...,None];cv.e*=k[...,None]
        crk=lambda s,o:np.abs(ns(S3(X*s+.6*ns(S3(X*5,Y*5,3)),Y*s*1.5+.6*ns(S3(X*5,Y*5,9)),o))-.5)
        def blade(p,bev,tint,ridge,edge=1.,vein=0,sh=.05,vk=.8,amb=0):
            d=poly(X,Y,p);h=.9*bev*np.minimum(d/bev,1)+ridge*(-np.abs(Y))+.003*(fbm(S3(X*5,Y*40),3)-.5);n=nrm(h);c=metal(n,tint);c=c*(.55+.7*fbm(S3(X*2.2,Y*7,2),3))[...,None]*(.45+.55*ss(.0,.16,d))[...,None]
            ek=edge*(.22+.95*ss(-.35,.55,n[...,1]-.3*n[...,0])*ss(.30,.62,fbm(S3(X*2.6,Y*2.6,5),3)));e=BLUE*(ss(.05,.0,d)*.6*edge)[...,None]+HOT*(ss(.018,.0,d)*ek)[...,None]
            if vein:v=ss(.055,.012,crk(2.6,1))*ss(.62,.45,fbm(S3(X*2.6,Y*3.9,1),2)+.0)*ss(.0,.10,d);v2=ss(.018,.0,crk(2.6,1))*ss(.0,.06,d);e=e+BLUE*(v*vk)[...,None]+HOT*(v2*vk*.9)[...,None];c=c*(1-.5*v)[...,None]
            if amb:e=e+AMB*(ss(.055,.035,d)*ss(.022,.035,d)*amb)[...,None]
            cv.put(aa(d),c,e,sh);return d
        sym=lambda q:q+[(x,-y) for x,y in q[::-1] if abs(y)>1e-6]
        for sg in(1,-1):   # 倒钩：后面一对大的，前面一对小的
            M=lambda q:[(x,y*sg) for x,y in q]
            blade(M(curve([(1.12,.30),(1.10,.62),(.72,.90),(.02,1.00),(-.50,.90)])+curve([(-.50,.90),(-.02,.82),(.38,.62),(.52,.30)])),.07,C(.17,.21,.34),0,.9,0,.05,.6,.34)
            blade(M(curve([(1.62,.30),(1.58,.56),(1.30,.74),(.92,.80)])+curve([(.92,.80),(1.12,.60),(1.18,.40),(1.15,.25)])),.05,C(.20,.27,.46),0,1.,0,.04)
        blade(sym([(.40,.14)]+curve([(.70,.30),(1.00,.44),(1.36,.55)],6)+curve([(1.44,.43),(1.62,.50),(1.84,.49)],6)+curve([(1.90,.385),(2.08,.41),(2.28,.375)],6)+curve([(2.32,.29),(2.62,.24),(2.95,.135),(3.31,.0)],8)),.075,C(.11,.18,.38),.30,1.15,1,.06)
        d=blade(sym([(.35,.12)]+curve([(.70,.22),(1.05,.285),(1.45,.265),(2.1,.175),(2.72,.0)],8)),.055,C(.10,.115,.17),.42,.15,0,.07,0,1.3)
        # 血槽：白得发烫，两边包一圈金
        w=np.interp(X,[.62,.80,1.4,2.2,2.95],[.0,.058,.062,.040,.004]);gd=w-np.abs(Y)+.012*(ns(S3(X*9,Y*0))-.5)*(w>.01);gm=ss(-.002,.008,gd)*(X>.62)*(X<2.95);cv.put(gm,np.zeros(X.shape+(3,),np.float32)+.02,AMB*(.95*ss(.0,.012,gd))[...,None]+HOT*(1.35*ss(.012,.030,gd))[...,None])
        halo=np.exp(-np.clip(-gd,0,1)/.028)*ss(.5,.8,X)*ss(3.0,2.4,X)*(1-gm)*cv.a;cv.e+=AMB*(halo*.30)[...,None]
        for sg in(1,-1):   # 里刃上刻的雷纹：一节一节往前追的小钩
            for i in range(5):
                x0=.95+.26*i;yb=np.interp(x0,[.7,1.05,1.45,2.1,2.7],[.22,.285,.265,.175,0])*.58*sg;d2=poly(X,Y,[(x0,yb*.62),(x0+.17,yb*.82),(x0+.06,yb*1.28),(x0+.09,yb*.92),(x0-.02,yb*.86)]);cv.e+=AMB*(ss(-.006,.006,d2)*.85)[...,None]
        # 金吞口：往前包住刀根的三瓣
        q=[(.20,.34)]+curve([(.42,.36),(.62,.33),(.86,.205),(1.10,.15)],6)+curve([(1.10,.15),(.86,.115),(.74,.085)],5)+curve([(.74,.085),(.98,.03),(1.20,.0)],5);d=poly(X,Y,sym(q));h=.055*np.sqrt(np.clip(d/.09,0,1))+.30*np.sqrt(np.clip(1-(Y/.42)**2,0,1));sw=ss(.012,.0,np.abs(np.sin(X*17+np.abs(Y)*26)*.03))*ss(.02,.04,d);h=h-.012*blur(sw,2);n=nrm(h);c=metal(n,GOLD,0,1)*(1-.45*sw)[...,None];cv.put(aa(d),c,AMB*(sw*.35)[...,None]+BLUE*(ss(.012,0,d)*.3)[...,None],.05)
        ringl(cv,X,Y,-.02,.52,.42,.15,til=.15,nf=9);ringl(cv,X,Y,-.42,.16,.31,.4,til=.15,nf=10)
        return cv.out(.10,.34)
if __name__=='__main__':
    for n in sys.argv[1:]:
        im=mk(n);im.save('n_%s.png'%n);b=Image.new('RGB',im.size,(20,34,78));b.paste(im,(0,0),im);b.save('n_%s.jpg'%n,quality=92);print(n,im.size)
