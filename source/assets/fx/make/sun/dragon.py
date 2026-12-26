# 熔岩巨龙的零件单：头（长吻、鹿角、獠牙、鬃毛、须）、身子（沿一条曲线，一排排黑岩鳞）、背刺、爪
import numpy as np,subprocess,math,sys
N=lambda a:np.asarray(a,float)/(np.linalg.norm(a)+1e-12)
MAT=['scale','rock','horn','eye','mane','throat','gum','claw','tooth','white']
def mats(stone=0):
    s=stone
    return ['M 0 1 .030 .020 .024 .085 .050 .046 0 0 0 .85 1 3.1' if not s else 'M 0 1 .10 .092 .088 .20 .175 .16 0 0 0 .22 1 3.1',
     'M 1 2 .034 .022 .024 .105 .060 .050 0 0 0 .6 1 1.35' if not s else 'M 1 2 .11 .10 .095 .22 .19 .17 0 0 0 .2 1 1.35',
     'M 2 3 .05 .032 .026 .20 .115 .070 0 0 0 1.0 1.2 5' if not s else 'M 2 3 .12 .11 .10 .24 .21 .18 0 0 0 .3 1.2 5',
     'M 3 4 1 .8 .4 1 .8 .4 3.6 2.3 .8 0 1 1',
     'M 4 5 .10 .02 .014 .18 .04 .02 0 0 0 .4 1.5 1' if not s else 'M 4 5 .10 .09 .085 .19 .16 .14 0 0 0 .2 1.0 1',
     'M 5 6 .3 .05 .02 .4 .08 .03 0 0 0 .3 1.6 1',
     'M 6 2 .14 .025 .020 .26 .05 .035 0 0 0 1.4 .5 2.2',
     'M 7 3 .06 .045 .040 .22 .16 .11 0 0 0 1.4 1.0 9',
     'M 8 7 .55 .44 .30 .92 .82 .62 0 0 0 1.3 0 1','M 9 4 1 1 1 1 1 1 6 4.6 2.6 0 1 1']
class D:
    def __init__(s):s.L=[];s.Q=[]
    def cap(s,a,b,r1,r2,m,k=.0,u0=0,u1=0,up=(0,1,0),up2=None,op=0):
        up2=up if up2 is None else up2;s.L.append('P 0 %d %d %.4f '%(MAT.index(m),op,k)+' '.join('%.5f'%x for x in[*a,*b,r1,r2,u0,u1,*up,*up2]))
    def ell(s,c,r,m,k=.0,ax=None,op=0):
        ax=np.eye(3) if ax is None else ax;s.L.append('P 1 %d %d %.4f '%(MAT.index(m),op,k)+' '.join('%.5f'%x for x in[*c,*r,*ax[0],*ax[1],*ax[2]]))
    def bez(s,pts,r0,r1,m,n=12,k=.0,pw=1.,ulen=True):
        p=cr(np.array(pts,float),n);u=np.linspace(0,1,len(p));
        for i in range(len(p)-1):s.cap(p[i],p[i+1],r1+(r0-r1)*(1-u[i])**pw,r1+(r0-r1)*(1-u[i+1])**pw,m,k,u[i],u[i+1])
        return p
def cr(P,n):   # 过点的光滑曲线
    P=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(1,len(P)-2):
        for t in np.linspace(0,1,n,endpoint=False):
            a,b,c,d=P[i-1:i+3];o.append(.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t**3))
    o.append(P[-2]);return np.array(o)
def body(s,pts,rad,n=14,ups=None,spine=True,m="scale",f=3.1,step=.07):
    """pts 从头往尾；rad(t) 粗细；ups 背朝哪"""
    p=cr(np.array(pts,float),40);L=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];T=L[-1];n=int(T/step);q=np.stack([np.interp(np.linspace(0,T,n+1),L,p[:,i]) for i in range(3)],1);t=np.gradient(q,axis=0);t/=np.linalg.norm(t,axis=1)[:,None]
    if ups is None:
        U=[N(np.array([0,1,0])-t[0]*t[0][1]+1e-3)]
        for i in range(1,len(q)):
            u=U[-1]-t[i]*np.dot(U[-1],t[i]);w=np.array([0,1,0])-t[i]*t[i][1];u=N(u)+.05*w;U.append(N(u))
    else:
        U0=cr(np.array(ups,float),40);U=np.stack([np.interp(np.linspace(0,1,n+1),np.linspace(0,1,len(U0)),U0[:,i]) for i in range(3)],1);U=np.array([N(u-tt*np.dot(u,tt)) for u,tt in zip(U,t)])
    U=np.array(U);R=np.array([rad(i/n) for i in range(n+1)])
    for i in range(n):s.cap(q[i],q[i+1],R[i],R[i+1],m,.0,i*step,(i+1)*step,U[i],U[i+1])
    if spine:
        r=np.random.default_rng(3);d=0
        while d<T-.3:
            i=min(int(d/step),n-1);h=R[i]*(.95+.25*r.random());b=q[i]+U[i]*R[i]*.86;tp=b+U[i]*h*.72+t[i]*h*.62;mid=b+U[i]*h*.48+t[i]*h*.18
            s.cap(b,mid,R[i]*.21,R[i]*.13,'horn',.03);s.cap(mid,tp,R[i]*.13,.006,'horn',.0);d+=R[i]*.62
    return q,t,U,R
def head(s,pos,X,Y,g=1.,jaw=.55,mane=1,seed=1):
    """pos 头和脖子接的地方；X 嘴朝哪；Y 头顶朝哪"""
    X=N(X);Y=N(np.asarray(Y,float)-X*np.dot(X,Y));Z=np.cross(X,Y);B=np.stack([X,Y,Z]);pos=np.asarray(pos,float)
    w=lambda a,b,c:pos+g*(a*X+b*Y+c*Z);r=np.random.default_rng(seed)
    def E(c,rr,m='rock',k=.10,rz=0,mir=0,op=0,jw=0):
        for z in((1,-1) if mir else(1,)):
            ca,sa=math.cos(rz+jw),math.sin(rz+jw);ax=np.stack([ca*X+sa*Y,-sa*X+ca*Y,Z]);C=J(c) if jw else c;s.ell(w(C[0],C[1],C[2]*z),[v*g for v in rr],m,k*g,ax,op)
    def C(a,b,r1,r2,m='rock',k=.07,mir=0,jw=0,u=(0,1)):
        for z in((1,-1) if mir else(1,)):
            p,q=(J(a),J(b)) if jw else (a,b);s.cap(w(p[0],p[1],p[2]*z),w(q[0],q[1],q[2]*z),r1*g,r2*g,m,k*g,*u)
    def Bz(P,r0,r1,m,n=9,k=.02,mir=0,pw=1.,jw=0):
        o=None
        for z in((1,-1) if mir else(1,)):o=s.bez([w(*(lambda p:(p[0],p[1],p[2]*z))(J(p) if jw else p)) for p in P],r0*g,r1*g,m,n,k*g,pw)
        return o
    HG=(-.02,-.20,0)
    def J(p):
        a=-jaw;x,y=p[0]-HG[0],p[1]-HG[1];return (HG[0]+x*math.cos(a)-y*math.sin(a),HG[1]+x*math.sin(a)+y*math.cos(a),p[2])
    # 头骨、长吻
    E((-.02,.10,0),(.56,.40,.44),k=.12);C((.20,.08,0),(1.18,.0,0),.33,.215,k=.12);E((.72,.10,0),(.55,.17,.25),k=.10,rz=-.09)
    E((1.36,.10,0),(.21,.185,.235),k=.09);E((1.36,.14,.135),(.15,.125,.115),k=.05,mir=1);E((1.50,.17,.135),(.075,.055,.050),'throat',.015,mir=1,op=1)   # 鼻头 + 鼻孔
    Bz([(1.24,.24,.10),(1.36,.31,.17),(1.47,.24,.22),(1.44,.10,.24)],.045,.035,'rock',5,.04,1)
    for i,x in enumerate((.62,.77,.92,1.07)):Bz([(x-.02,.275-.045*i,0),(x+.02,.25-.045*i,.12),(x-.02,.12-.04*i,.255-.012*i)],.058,.035,'rock',5,.04,1)   # 鼻梁上一道道褶
    Bz([(1.44,-.10,.14),(1.18,-.17,.245),(.86,-.12,.300),(.52,-.19,.345),(.20,-.20,.43)],.075,.055,'gum',7,.045,1)   # 上唇
    # 眉骨、眼
    Bz([(.74,.27,.13),(.52,.40,.25),(.22,.43,.40),(-.10,.42,.50)],.115,.075,'rock',6,.05,1)
    for i in range(5):t=i/4;Bz([(.62-.62*t,.40+.03*t,.20+.26*t),(.44-.66*t,.60+.10*t,.28+.33*t),(.20-.72*t,.66+.16*t,.33+.42*t)],.060,.004,'horn',5,.02,1)
    E((.43,.215,.300),(.165,.105,.085),'rock',.02,mir=1,op=1,rz=-.18);E((.43,.212,.275),(.118,.078,.075),'eye',.0,mir=1,rz=-.18);E((.455,.212,.342),(.022,.072,.020),'claw',.0,mir=1,rz=-.12)
    Bz([(.62,.17,.27),(.43,.11,.345),(.22,.14,.39)],.040,.035,'rock',5,.03,1)
    # 颧骨 + 往后的一排刺
    E((-.02,-.05,.40),(.30,.21,.13),k=.08,mir=1);Bz([(.45,.03,.33),(.15,-.02,.47),(-.18,.06,.50)],.085,.07,'rock',5,.05,1)
    for i,(y,z,l,uy) in enumerate(((.30,.40,.72,.45),(.12,.50,.80,.20),(-.06,.50,.74,-.05),(-.22,.44,.62,-.30))):Bz([(-.16,y,z),(-.16-.45*l,y+uy*.35*l,z+.30*l),(-.16-l,y+uy*l+.10,z+.42*l)],.105,.004,'horn',7,.03,1)
    # 鹿角：主干带三个叉
    Bz([(-.02,.40,.20),(-.30,.74,.32),(-.74,.98,.46),(-1.22,1.06,.56),(-1.72,1.30,.60)],.120,.006,'horn',9,.05,1,.8)
    Bz([(-.36,.78,.34),(-.34,1.05,.40),(-.52,1.36,.42)],.066,.004,'horn',7,.02,1);Bz([(-.86,1.00,.49),(-.86,1.26,.62),(-1.08,1.54,.68)],.056,.004,'horn',7,.02,1);Bz([(-1.12,1.05,.54),(-1.42,.98,.70),(-1.72,1.02,.86)],.046,.004,'horn',7,.02,1)
    # 下巴
    C((-.02,-.30,.30),(1.02,-.40,.13),.135,.105,k=.08,mir=1,jw=1);E((.50,-.42,0),(.62,.095,.20),k=.08,jw=1);E((1.12,-.40,0),(.18,.115,.165),k=.08,jw=1)
    Bz([(1.20,-.30,.09),(.90,-.27,.20),(.50,-.24,.28),(.12,-.20,.38)],.058,.05,'gum',6,.035,1,jw=1)
    for i in range(4):t=i/3;Bz([(1.10-.75*t,-.48,.10+.14*t),(1.00-.80*t,-.70-.05*t,.13+.20*t),(.78-.90*t,-.86-.06*t,.14+.26*t)],.058,.004,'horn',5,.02,1,jw=1)
    # 嘴里：喉咙烧着
    E((.30,-.17,0),(.52,.10,.27),'throat',.02);E((.02,-.26,0),(.26,.24,.26),'throat',.03);C((.15,-.31,0),(.85,-.32,0),.16,.10,'throat',.03,jw=1)
    Bz([(.15,-.24,0),(.55,-.21,0),(.92,-.24,0),(1.22,-.12,0)],.105,.018,'gum',7,.02,pw=.6,jw=1)
    # 牙
    U=cr(np.array([(1.46,-.10,.085),(1.36,-.13,.19),(1.16,-.17,.232),(.86,-.13,.285),(.52,-.20,.33),(.26,-.21,.40)]),20);Lw=cr(np.array([(1.27,-.28,.045),(1.20,-.27,.12),(.90,-.24,.20),(.50,-.21,.28),(.18,-.18,.36)]),20)
    ut=[(.02,.12),(.11,.15),(.20,.36),(.31,.16),(.39,.20),(.48,.27),(.57,.17),(.65,.20),(.73,.15),(.81,.14),(.89,.11)];lt=[(.03,.11),(.12,.15),(.235,.34),(.35,.16),(.45,.22),(.55,.17),(.65,.16),(.75,.13),(.86,.10)]
    for t,l in ut:p=U[int(t*(len(U)-1))];Bz([tuple(p+[0,.03,0]),tuple(p+[.02,-l*.55,.015]),tuple(p+[-.035-.06*l,-l,-.01])],.030+.085*l,.003,'tooth',5,.004,1,.75)
    for t,l in lt:p=Lw[int(t*(len(Lw)-1))];Bz([tuple(p+[0,-.03,0]),tuple(p+[.025,l*.55,.02]),tuple(p+[-.02-.06*l,l,.015])],.030+.080*l,.003,'tooth',5,.004,1,.75,jw=1)
    # 须
    for z in(1,-1):s.bez([w(1.40,.06,.22*z),w(1.66,.30,.44*z),w(1.30,.74,.66*z),w(.50,.92,.95*z),w(-.45,.80,1.25*z),w(-1.35,1.08,1.36*z),w(-2.0,.95,1.5*z)],.036*g,.004*g,'mane',12,.01*g,.8)
    if mane:   # 鬃毛：脖子后面三层往后翻卷的火鬃
        for L in range(5):
            for i in range(17):
                a=(i-8)/8*2.45+r.uniform(-.10,.10);R0=.40+.03*L;b=(-.26-.15*L,.06+R0*math.cos(a),(R0+.03)*math.sin(a));l=(.62+.62*r.random())*(1.05-.10*abs(a))*(1,1.15,1.3,1.35,1.3)[L];o=np.array([-.80,.60*math.cos(a)+.16,.68*math.sin(a)]);o/=np.linalg.norm(o);sw=r.choice([-1,1])*r.uniform(.05,.13);sd=np.array([0,-math.sin(a),math.cos(a)])
                P=[np.array(b)+o*l*t+sd*c*sw+np.array([-.30,.10,0])*l*t*t for t,c in((0,0),(.28,1),(.58,-1),(.82,.9),(1.05,2.1))];Bz([tuple(x) for x in P],.105,.002,'mane',6,.02,0,1.15)
    s.Q+=[('horn',w(-.35,.95,.0)),('eye',w(.45,.21,.33)),('mouth',w(1.0,-.45,0)),('throat',w(.2,-.25,0)),('top',w(.05,.52,0)),('nose',w(1.5,.2,0))]
    for i in range(9):a=(i-4)/4*2.2;s.Q.append(('m%d'%i,w(-1.0,.06+.8*math.cos(a),.8*math.sin(a))))
def claw(s,sh,el,wr,fd,pn,g=1.):
    sh,el,wr=[np.asarray(x,float) for x in(sh,el,wr)];s.cap(sh,el,.30*g,.20*g,'scale',.08*g,0,np.linalg.norm(el-sh),(0,0,1));s.cap(el,wr,.21*g,.13*g,'scale',.05*g,0,np.linalg.norm(wr-el),(0,0,1));s.cap(el,el+N(el-wr)*.28*g+N(el-sh)*.2*g,.10*g,.005,'horn',.03*g)
    fd=N(fd);pn=N(np.asarray(pn,float)-fd*np.dot(pn,fd));sd=np.cross(fd,pn);s.ell(wr+fd*.10*g,[.19*g]*3,'rock',.06*g)
    for i,a in enumerate((-.62,-.20,.20,.62)):
        d=N(fd*math.cos(a)+sd*math.sin(a));p1=wr+d*.42*g-pn*.10*g;p2=p1+d*.24*g+pn*.14*g;p3=p2+d*.12*g+pn*.36*g;s.cap(wr+d*.1*g,p1,.105*g,.085*g,'rock',.03*g);s.cap(p1,p2,.085*g,.075*g,'rock',.02*g);s.bez([p2-d*.02*g,p2+d*.12*g+pn*.14*g,p3],.075*g,.004*g,'claw',6,.01*g,.8)
    d=-fd;p1=wr+d*.20*g+pn*.08*g;p2=p1+pn*.36*g+fd*.1*g;s.bez([wr,p1,p2],.09*g,.005*g,'claw',6,.02*g,.8)
def render(s,name,cam,W=1920,H=1080,SS=2,sky=None,stone=0,lights=(),hot=1.):
    sky=sky or (.05,.02,.03, .60,.17,.04, -.45,.80,.45, 1.6,.85,.50, .7,.35,-.70, 3.0,1.25,.42)
    t=['C '+' '.join('%.4f'%x for x in cam)]+mats(stone)+['S '+' '.join(map(str,sky))+' %g %g'%(hot,stone)]+['L '+' '.join('%.4f'%x for x in l) for l in lights]+s.L+['Q%s %.4f %.4f %.4f'%(k,*p) for k,p in s.Q]
    open(name+'.txt','w').write('\n'.join(t)+'\n');subprocess.check_call(['./drg',name+'.txt',name,str(W),str(H),str(SS)]);subprocess.check_call([sys.executable,'raw.py',name+'.raw'])
