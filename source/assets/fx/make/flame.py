# 会烧出形状的火（隆帝）：python3 flame.py 中间目录 [名字…]，最后打包成 ../fx_名字.webp
# 不是画一个图形再贴上去：形状只当“燃料”，热量从形状里冒出来，被风和乱流一路带走、撕碎、冷掉；所以边是断的、每帧都不一样，散的时候是真的散。
# 出来的是灰度亮度，颜色在游戏里按亮度套（FX_RAMP）。
import os
for _k in('OMP_NUM_THREADS','OPENBLAS_NUM_THREADS'):os.environ.setdefault(_k,'1')
import numpy as np,sys,scipy.ndimage as ni
from PIL import Image
from concurrent.futures import ProcessPoolExecutor as PP
f4=np.float32
def _vol(s,seed):
    v=ni.gaussian_filter(np.random.default_rng(seed).standard_normal((64,64,64)),s,mode='wrap');return (v/v.std()).astype(f4)
VA,VB,VC=_vol(2.6,1),_vol(1.4,2),_vol(2.6,3)
def nz(v,x,y,t):return ni.map_coordinates(v,[y%64,x%64,np.full_like(x,t%64)],order=1,mode='grid-wrap')
def smin(a,b,k):h=np.clip(.5+.5*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h)
def cap(X,Y,a,b,r0,r1=None):   # 胶囊：a→b，粗 r0→r1，返回有符号距离
    r1=r0 if r1 is None else r1;dx,dy=b[0]-a[0],b[1]-a[1];L=dx*dx+dy*dy+1e-6;t=np.clip(((X-a[0])*dx+(Y-a[1])*dy)/L,0,1);return np.hypot(X-a[0]-dx*t,Y-a[1]-dy*t)-(r0+(r1-r0)*t)
def ell(X,Y,c,r,an=0):
    x,y=X-c[0],Y-c[1];ca,sa=np.cos(an),np.sin(an);u,v=(x*ca+y*sa)/r[0],(-x*sa+y*ca)/r[1];k=np.hypot(u,v);return (k-1)*min(r)
def path(X,Y,P,r0,r1):   # 折线，逐渐变细
    n=len(P)-1;d=None
    for i in range(n):
        c=cap(X,Y,P[i],P[i+1],r0+(r1-r0)*i/n,r0+(r1-r0)*(i+1)/n);d=c if d is None else np.minimum(d,c)
    return d
def bez(p0,p1,p2,n=8):
    t=np.linspace(0,1,n+1)[:,None];return ((1-t)**2*np.array(p0)+2*t*(1-t)*np.array(p1)+t*t*np.array(p2)).tolist()
def sim(w,h,n,fuel,wind,loop=False,ss=1.5,sub=5,turb=2.6,cool=.05,warm=None,buoy=.6,fine=.55,seed=0,tear=.5,period=None):
    """fuel(X,Y,k)→燃料 0~1.4；wind(X,Y,k)→(u,v) 像素/小步；k 是帧号（小数）。loop：全部按 n 帧循环，先空转 warm 帧"""
    W,H=int(w*ss),int(h*ss);X,Y=np.meshgrid((np.arange(W,dtype=f4)+.5)/ss,(np.arange(H,dtype=f4)+.5)/ss);T=np.zeros((H,W),f4);gx,gy=np.meshgrid(np.arange(W,dtype=f4),np.arange(H,dtype=f4));out=[]
    per=period or n;zt=(64/per) if loop else 2.6;w0=(warm if warm is not None else n) if loop else 0
    for s in range((w0+n)*sub):
        k=(s+1)/sub-w0;kk=k%per if loop else k;tz=k*zt+seed*13
        # 乱流：两层势函数取旋度，跟着风一起漂
        e=.5;pa=nz(VA,X*.075+seed*7,Y*.075+tz*0,tz);pb=nz(VB,X*.13+11,Y*.13+seed*5,tz*1+20)
        P=pa*9+pb*3.2;v,u=np.gradient(P);u,v=v*ss,-u*ss   # (dP/dy, -dP/dx)
        a,b=wind(X,Y,kk);u=u*turb+a;v=v*turb+b-buoy*np.clip(T,0,1)*2.2
        T=ni.map_coordinates(T,[gy-v*ss,gx-u*ss],order=2,mode='constant',prefilter=True)
        c=cool*(1+tear*1.6*np.clip(nz(VB,X*.17+5,Y*.17+seed,tz*2+9),-.6,2));T=np.clip(T-c*(.35+.65*(1-np.clip(T,0,1))),0,1.6)
        F=fuel(X,Y,kk);F,B=F if isinstance(F,tuple) else (F,F);F=F.astype(f4)   # F 看得到的亮形状，B 往外冒的燃料（实心、软边，拖出来才像火不像重影）
        g=np.clip(.74+fine*nz(VB,X*.21,Y*.21,tz*2+40)*.5,.15,1.4);T=np.maximum(T,(B*g).astype(f4))
        if (s+1)%sub==0 and k>0.5-1e-6 and len(out)<n:out.append(shade(np.maximum(T,F*np.clip(g*.45+.6,.3,1.2)) if F is not B else T,ss,w,h))
    return out
def shade(T,ss,w,h):
    t=ni.gaussian_filter(T,.5*ss);lo=ni.gaussian_filter(T,5*ss);gy,gx=np.gradient(ni.gaussian_filter(T,1.1*ss));li=np.clip((-gx*.45-gy*.9)*7*ss,-1,1)
    L=np.clip(t,0,1.3)**1.5*.80+(t-lo)*.80+li*.10*np.clip(t*2,0,1);A=np.clip((t-.10)/.24,0,1);A=A*A*(3-2*A)*np.clip(.55+t*.9,0,1)
    H,W=T.shape;f=lambda a:ni.zoom(a,(h/H,w/W),order=1,grid_mode=True,mode='nearest');e=np.minimum(np.minimum(np.arange(w),np.arange(w)[::-1])[None],np.minimum(np.arange(h),np.arange(h)[::-1])[:,None]);A=f(A)*np.clip(e/12,0,1);L=np.clip(f(L*np.clip(A.mean()*0+1,0,1)),0,1)
    return (np.dstack([L,L,L,A]).clip(0,1)*255).astype(np.uint8)
S={}
def art(f):S[f.__name__]=f;return f
rim=lambda d,w,inn=.35:np.clip(np.exp(-np.abs(d)/w)*(1.0)+(d<0)*inn,0,1.3)*(d<w*1.5)
ease=lambda a,b,t:(lambda q:q*q*(3-2*q))(np.clip((t-a)/(b-a),0,1))
# ---------- 火凤凰：往右飞，8 帧扇一次翅膀 ----------
def bird(X,Y,ph,op=1.):
    c=np.cos(ph*2*np.pi);s=np.sin(ph*2*np.pi);cx,cy=214,132+4*s
    body=path(X,Y,bez((cx+18,cy-8),(cx-20,cy+8),(cx-66,cy+4)),17,6);neck=path(X,Y,bez((cx+8,cy-6),(cx+34,cy-6),(cx+48,cy-26)),12,8);head=ell(X,Y,(cx+52,cy-29),(12,9),.2)
    beak=path(X,Y,bez((cx+60,cy-31),(cx+74,cy-30),(cx+79,cy-20),4),5,1);d=smin(smin(body,neck,8),smin(head,beak,3),5);F=rim(d,5,.62)
    for i in range(3):F=np.maximum(F,1.0*np.exp(-np.clip(path(X,Y,bez((cx+46,cy-36),(cx+30-i*8,cy-58-i*3),(cx+12-i*14,cy-54+i*9),5),3,.6),0,99)/2))   # 冠
    def wing(sx,sy,up,ln,z):
        G=np.zeros_like(X)
        for i in range(9):   # 羽：从翅膀前缘扇形排开
            q=i/8;a=up+q*1.35*(1 if up<0 else -1);l=ln*(1-.46*q)*op;bx,by=sx-30*q,sy+4*q;ex,ey=bx-np.cos(a)*l*.72+22*(1-q)*op,by+np.sin(a)*l
            mx,my=(bx+ex)/2+26*(1-q),(by+ey)/2+np.sin(a)*l*.16;d=path(X,Y,bez((bx,by),(mx,my),(ex,ey),6),8.5-3*q,2.2);G=np.maximum(G,np.exp(-np.clip(d,0,99)/3)*(1.12-.35*q)*(.55+.45*np.clip(-d/6+.3,0,1)))
        return G*z
    F=np.maximum(F,wing(cx+8,cy-8,-1.25-.42*c,128,1.1));F=np.maximum(F,wing(cx+2,cy+4,1.0-.36*c,92,.8))
    for i,(o,l) in enumerate([(-20,150),(4,172),(28,140)]):F=np.maximum(F,(.95-.1*i)*np.exp(-np.clip(path(X,Y,bez((cx-60,cy+4),(cx-60-l*.5,cy+o*.2+12*np.sin(ph*6.28+i*1.3)),(cx-60-l,cy+o+16*np.sin(ph*6.28+i*1.3+1.4)),9),6,2),0,99)/3))
    return F
@art
def phx():   # 0–7 循环飞；8–13 打中以后散成羽毛一样的火
    a=sim(300,264,8,lambda X,Y,k:bird(X,Y,k/8),lambda X,Y,k:(-7.5+0*X,0*X),loop=True,turb=1.5,cool=.075,buoy=.25,tear=.6)
    return a
# ---------- 火拳：往右飞的一只火焰拳头 ----------
sm=lambda d,w:np.clip(.5-d/w,0,1)   # 软边实心
from PIL import ImageDraw
def lines(X,LS,z=2):   # LS：[(点列, 粗细, 亮度)]，画成一根根丝
    H,W=X.shape;sc=W/(X[0,-1]+X[0,0])*z;im=Image.new('F',(W*z,H*z),0);d=ImageDraw.Draw(im)
    for P,w,b in sorted(LS,key=lambda q:q[2]):
        n=len(P)-1
        for a in range(n):
            t=(a+.5)/n;ww=w*(.35+.65*np.sin(np.pi*min(1,.12+t*.88)))*sc;p,q=P[a],P[a+1];d.line([p[0]*sc,p[1]*sc,q[0]*sc,q[1]*sc],fill=float(b),width=max(1,int(round(ww))));r=ww/2;d.ellipse([q[0]*sc-r,q[1]*sc-r,q[0]*sc+r,q[1]*sc+r],fill=float(b))
    return np.asarray(im.resize((W,H),Image.BOX),dtype=f4)
# 拳手的身体用 spirit.py 那套立体雕法摆姿势、打光，再当燃料烧
import spirit as sp
def boxer3(P,pose,k):
    f=float(ease(1.0,3.0,k));L=lambda a,b:tuple(np.array(a)+(np.array(b)-np.array(a))*f);p=P
    #      前手：肘0 拳0 肘1 拳1                拳套方向0→1（xy 角）  身体前倾  转腰
    q={'jab':((.30,-.30,.52),(.42,.10,.62),(.80,.18,.42),(1.42,.24,.34),.9,.0,.12,.5),'hook':((-.42,-.05,.72),(-.62,.34,.80),(.60,.38,.66),(1.18,.14,.36),2.4,-.35,.16,1.0),'rise':((.34,-.34,.52),(.46,.16,.52),(-.34,.24,.66),(-.40,.80,.46),1.1,1.75,-.05,-.3),'slam':((-.16,.62,.60),(-.10,1.02,.52),(.66,.10,.55),(.92,-.52,.42),1.7,-1.1,.34,.6)}[pose]
    ln=.06+q[6]*f;ch=(ln*.8,-.10,0);hd=(ch[0]+.14+ln*.5,.66-ln*.2,.02);sN=(ch[0]+.06+.12*f,.20,.50);sF=(ch[0]-.02-.10*f,.18,-.50)
    d=ell3(p,(ch[0],.0,0),(.30,.36,.50));d=sp.smin(d,ell3(p,(ch[0]+.13,.04,.22),(.22,.20,.24)),.05);d=sp.smin(d,ell3(p,(ch[0]+.13,.04,-.22),(.22,.20,.24)),.05)
    d=sp.smin(d,ell3(p,(ch[0]*.6,-.42,0),(.22,.40,.33)),.12)
    for y in(-.30,-.45,-.60):
        for z in(.085,-.085):d=sp.smin(d,ell3(p,(ch[0]*.6+.17,y,z),(.085,.075,.085)),.025)
    d=sp.smin(d,sp.cap(p,(ch[0]*.6,-.60,0),(-.04,-1.3,0),.25,.24),.10);d=sp.smin(d,sp.cap(p,(ch[0],.26,.18),(hd[0]-.04,.46,.02),.12,.12),.10);d=sp.smin(d,sp.cap(p,(ch[0],.26,-.18),(hd[0]-.04,.46,.02),.12,.12),.10)
    d=sp.smin(d,ell3(p,sN,(.22,.22,.21)),.07);d=sp.smin(d,ell3(p,sF,(.22,.21,.20)),.07)
    h=ell3(p,hd,(.22,.265,.20));h=sp.smin(h,ell3(p,(hd[0]+.10,hd[1]-.12,.02),(.11,.09,.11)),.05);h=sp.smin(h,sp.cap(p,(hd[0]+.17,hd[1]+.02,.02),(hd[0]+.23,hd[1]-.05,.02),.035,.045),.03)
    bd=np.maximum(np.abs(p[...,1]-hd[1]-.09-(p[...,0]-hd[0])*.12)-.035,ell3(p,hd,(.24,.285,.22)));h=np.minimum(h,bd)
    for i in(0,1):h=np.minimum(h,sp.bez(p,[(hd[0]-.18,hd[1]+.08,.08),(hd[0]-.40,hd[1]+.12-.10*i,.10),(hd[0]-.62-.08*i,hd[1]-.02-.16*i+.05*np.sin(k*2+i),.12)],.040,.012,5))
    d=sp.smin(d,h,.02)
    def arm(s,e,w,an,sz):
        a=sp.smin(sp.cap(p,s,e,.17,.13),sp.cap(p,e,w,.135,.095),.05);x=np.array([np.cos(an),np.sin(an),0]);y=np.array([-np.sin(an),np.cos(an),0]);z=np.array([0,0,1.]);w=np.array(w);Q=p-w.astype(f4);U=np.stack([Q@x.astype(f4),Q@y.astype(f4),Q[...,2]],-1)/sz
        g=sp.smin(ell3(U,(.16,.03,0),(.27,.215,.20)),ell3(U,(.0,-.02,0),(.20,.18,.17)),.06);g=sp.smax(g,-(np.sqrt((U[...,0]-.20)**2+(U[...,1]+.19)**2)-.05),.05)
        t=sp.cap(U,(.02,.10,.17),(.24,.12,.19),.085,.07);g=sp.smin(g,t,.025);c=sp.smax(sp.cap(U,(-.26,0,0),(-.10,0,0),.165,.15),-(U[...,0]+.30),.02);g=sp.smin(g,c,.02);return sp.smin(a,g*sz,.015),g*sz
    (A0,G0)=arm(sN,L(q[0],q[2]),L(q[1],q[3]),q[4]+(q[5]-q[4])*f,1.32);(A1,G1)=arm(sF,(ch[0]+.34,-.22,-.40),(hd[0]+.20,.24,-.34),1.2,1.02)
    return np.minimum(sp.smin(d,A0,.03),A1),.20*(G0<.02)+.10*(G1<.02)+.35*(bd<.012)
ell3=lambda P,c,r:sp.ell(P,c,r)
def rotY(P,a):return sp.rot(P,1,a)
# ---------- 单独一只火拳：往右飞，8 帧循环 ----------
def glove3(P,yaw=-.62):   # 四根指头卷起来的拳头，拇指压在前面；第二个返回值：指缝暗、指节亮
    U=sp.rot(P-np.array([.10,0,0],f4),1,yaw)/1.75;d=sp.smin(ell3(U,(-.02,0,-.02),(.24,.27,.17)),sp.cap(U,(-.16,-.01,0),(-.62,-.02,0),.155,.20),.08);hot=np.full(U.shape[:-1],.62,f4);gap=np.full(U.shape[:-1],9,f4)
    for i in range(4):
        y=.205-.135*i;l=(.0,.035,.02,-.03)[i];r=.076
        g=np.minimum(np.minimum(sp.cap(U,(.02,y,-.14),(.27+l,y*1.02,-.12),r,r*1.08),sp.cap(U,(.27+l,y*1.02,-.12),(.27+l,y,.10),r*1.08,r)),sp.cap(U,(.27+l,y,.10),(.05,y,.15),r,r*.9));gap=np.minimum(gap,np.abs(np.abs(U[...,1]-y)-.0675)) if i<3 else gap;d=np.minimum(d,g)
    t=sp.smin(sp.cap(U,(-.16,.20,.08),(.02,.235,.22),.095,.085),sp.cap(U,(.02,.235,.22),(.20,.10,.27),.085,.072),.02)
    fr=(U[...,0]>.02)&(t>.012);hot=np.where(fr,.46+.62*np.clip(gap/.05,0,1),hot);hot=np.where(t<.012,1.15,hot);hot=np.where((t>.012)&(t<.05)&(U[...,0]>-.1),.36,hot);hot=np.where(U[...,0]<-.16,.85,hot)
    return np.minimum(d,t)*1.75,hot
# ---------- 熔岩坑：地裂开、烧红、鼓起来，再结成黑壳；10 帧一次，斜着看的扁圆 ----------
@art
def lava():
    w,h,o=340,96,[];r=np.random.default_rng(6);Z=2;X,Y=np.meshgrid((np.arange(w*Z)+.5)/Z,(np.arange(h*Z)+.5)/Z);C=np.stack([r.uniform(-10,w+10,150),r.uniform(-10,h*3.4,150)],1);U,V=(X-w/2)/(w/2),(Y-h/2)/(h/2)
    rd=np.hypot(U*1.08,V*1.08)+.10*nz(VA,X.astype(f4)*.05,Y.astype(f4)*.15,3)
    for i in range(10):
        q=C+np.stack([np.sin(i*.5+C[:,1])*3,np.cos(i*.5+C[:,0])*3],1);D=np.sort(np.stack([np.hypot(X-a,Y*3.4-b) for a,b in q]),0)[:2];e=D[1]-D[0];op=[.35,.7,1,1,1,.95,.86,.7,.45,.2][i];gap=[2.5,5,9,13,15,14,11,8,5,3][i]*np.clip(1.25-rd,0,1);reach=[.45,.8,1,1,1,1,.97,.9,.8,.7][i]
        hot=np.clip(1.15-e/np.maximum(gap,.01)*.6,0,1.2);bub=np.clip(nz(VB,X.astype(f4)*.10,Y.astype(f4)*.30,i*4.),0,2)*.25*(e<gap*1.4);L=np.clip(hot*(.85+bub)*op+.35*np.clip(.55-rd,0,1)*op,0,1);A=np.clip((reach*.92-rd)*6,0,1)*np.clip(np.minimum(X,w-X)/14,0,1)*np.clip(np.minimum(Y,h-Y)/7,0,1)*np.clip(.62+hot,0,1)*np.clip(op*3,0,1)
        f=lambda a:a.reshape(h,Z,w,Z).mean((1,3));A2=f(A);L2=f(L*A)/np.maximum(A2,.01);o.append((np.dstack([L2,L2,L2,A2]).clip(0,1)*255).astype(np.uint8))
    return o
@art
def wheel():   # 风火轮：五条火臂卷成一个轮，中间是空的（人在里面滚）
    w=h=300
    def fuel(X,Y,k):
        x,y=X-w/2,Y-h/2;r=np.hypot(x,y);a=np.arctan2(y,x);F=np.zeros_like(X)
        for i in range(5):
            b=i*2*np.pi/5+k*2*np.pi/5/8*2;t=np.mod(b-a,2*np.pi)/2.3;R=88-46*np.clip(t,0,1)**1.0;d=np.abs(r-R);F=np.maximum(F,(t<1)*np.exp(-(d/(9*(1-t).clip(0.05)+2))**2)*(1.25-.7*t))
        F=np.maximum(F,1.0*np.exp(-((r-92)/5)**2)*(.75+.35*np.sin(a*5-k*2*np.pi/8*2)));F=F*np.clip(.75+.7*nz(VB,X*.09,Y*.09,k*3.),.1,1.4);return F*.62,F*.95
    def wind(X,Y,k):
        x,y=X-w/2,Y-h/2;r=np.hypot(x,y)+1;s=5.2*np.clip(r/100,0,1.1);return -y/r*s+x/r*2.1,x/r*s+y/r*2.1-.6
    return sim(w,h,8,fuel,wind,loop=True,turb=3.0,cool=.062,buoy=.5,tear=.8,seed=3)
def job(a):
    n,od=a;fr=S[n]();np.save(f'{od}/{n}.npy',np.array(fr));return n,len(fr),fr[0].shape
if __name__=='__main__':
    od=sys.argv[1];nm=[n for n in sys.argv[2:] or S if n in S]
    with PP(4) as ex:
        for r in ex.map(job,[(n,od) for n in nm]):print(*r,flush=True)
    dst=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..');tot=0
    for n,c in dict(phx=4,lava=2,wheel=4).items():
        if not os.path.exists(f'{od}/{n}.npy'):continue
        a=np.load(f'{od}/{n}.npy');k,h,w=a.shape[:3];o=np.zeros((h*-(-k//c),w*c,4),np.uint8)
        for i in range(k):o[i//c*h:i//c*h+h,i%c*w:i%c*w+w]=a[i]
        f=f'{dst}/fx_{n}.webp';Image.fromarray(o).save(f,'WEBP',quality=40,alpha_quality=38,method=6);tot+=os.path.getsize(f);print(n,k,c,w,h,os.path.getsize(f)//1024,'KB')
    print(tot//1024,'KB')
