# 惊雷安其他技能的主角们（龙、蝎尾、虎、鼓、牛、熊、钟、石拳、山）：在这里拼零件、摆姿势，sculpt.c 渲。python3 beasts.py 中间目录 [名字…]
import sys,os,subprocess,json,hashlib,math
import numpy as np
from math import sin,cos,pi
here=os.path.dirname(os.path.abspath(__file__))
def lerp(a,b,t):return tuple(x+(y-x)*t for x,y in zip(a,b))
MAT=dict(  # 种类 暗色 亮色 起伏 反光 裂缝 自发光 发光色 大小
 tiger=(9,.35,.105,.014,.92,.66,.34,.008,.18,0,1.25,1.,.62,.16,1), tigerw=(1,.52,.38,.24,.98,.90,.76,.005,.15,0,0,0,0,0,1),
 bull=(1,.045,.026,.022,.13,.075,.045,.012,.45,.5,1.3,1.,.52,.12,1), bear=(1,.020,.022,.038,.050,.060,.105,.020,.42,0,1.1,1.,.72,.22,1), bearm=(1,.26,.19,.14,.44,.34,.26,.010,.35,0,0,0,0,0,1), moon=(8,1.,.66,.14,1.,.97,.80,0,0,0,0,0,0,0,1), clawm=(7,1.,.92,.70,1.,.95,.84,0,1,0,.8,1.,.72,.20,1), mouthc=(8,.05,.10,.34,.45,.85,1.,0,0,0,0,0,0,0,1),
 horn=(10,.09,.06,.05,.62,.42,.20,0,1.1,0,1.3,1.,.60,.18,1), hoof=(6,.05,.035,.03,.10,.07,.05,0,.9,0,0,0,0,0,1), claw=(7,.95,.90,.80,.95,.90,.80,0,1,0,0,0,0,0,1), nose=(4,.05,.03,.03,.10,.05,.05,0,1.2,0,0,0,0,0,1),
 mouth=(4,.30,.03,.03,.42,.07,.06,0,.8,0,.10,1.,.25,.1,1), eyeg=(8,1.,.42,.05,1.,.97,.75,0,0,0,0,0,0,0,1), eyec=(8,.1,.6,1.,1.,1.,1.,0,0,0,0,0,0,0,1), gold=(6,.72,.42,.09,1.,.76,.30,0,1.4,0,0,0,0,0,1),
 dscale=(2,.010,.090,.105,.035,.24,.25,0,.9,0,.42,.30,.95,1.,1), dskin=(11,.010,.060,.085,.03,.15,.19,0,.8,0,0,0,0,0,1), dbelly=(4,.45,.42,.26,.62,.56,.36,0,.6,0,0,0,0,0,1), dmane=(4,.03,.20,.42,.16,.62,.95,0,.6,0,.55,.10,.45,.95,1),
 chit=(4,.012,.008,.026,.045,.022,.085,0,1.5,0,0,0,0,0,1), venom=(8,.75,.10,1.,1.,.85,1.,0,0,0,0,0,0,0,1), chitl=(4,.040,.016,.080,.11,.045,.20,0,1.4,0,.0,.7,.2,1.,1),
 tgw=(1,.20,.085,.030,.66,.42,.20,.006,.15,0,0,0,0,0,1), mouthg=(8,.55,.10,.02,1.,.86,.42,0,0,0,0,0,0,0,1), tooth=(7,1.,.97,.86,1.,.95,.84,0,1,0,.55,1.,.62,.20,1), clawg=(8,1.,.50,.08,1.,.97,.84,0,0,0,0,0,0,0,1), eyeb=(8,1.,.62,.16,1.,1.,.94,0,0,0,0,0,0,0,1),
 rock=(3,.13,.095,.085,.27,.20,.17,.050,.18,.62,0,1.,.50,.14,1), rockb=(3,.10,.075,.075,.23,.175,.155,.085,.15,.50,0,1.,.50,.14,.62),
 bronze=(5,.44,.25,.085,.20,.27,.17,0,1.1,0,0,0,0,0,1), bronzef=(5,.52,.29,.085,.36,.22,.08,0,1.2,.35,0,0,0,0,0,1)[:9]+(0,0,0,0,0,1), bronzeb=(5,.80,.52,.18,.55,.38,.16,0,1.4,0,0,0,0,0,1), lacq=(6,.42,.022,.020,.58,.045,.030,0,1.1,0,0,0,0,0,1), skin=(12,.70,.62,.50,.74,.66,.52,0,.25,0,0,0,0,0,1), tomoe=(6,.30,.012,.012,.46,.025,.020,0,1.1,0,.5,.55,.03,.0,1))
class S:   # 一帧
    def __init__(s,name,box,ppu,yaw=0,pit=0,rol=0,mood=1):s.n=name;s.box=box;s.ppu=ppu;s.v=(yaw,pit,rol,mood);s.L=[];s.M={};s.T=None
    def m(s,n):
        if n not in s.M:s.M[n]=len(s.M)
        return s.M[n]
    def P(s,ty,p,m,k=.05,mir=0,op=0):
        ty_=ty
        p=list(p)+[0]*(12-len(p))
        if s.T:
            (ox,oy,oz),g=s.T[:2];o=(ox,oy,oz);f=lambda i:o[i%3]+(p[i]-o[i%3])*g
            if len(s.T)>2:   # 再转 r、搬到 (tx,ty)
                r,tx,ty2=s.T[2:];q=list(p)
                def f(i):
                    j=i//3*3;x,y=(q[j]-ox)*g,(q[j+1]-oy)*g;return (tx+x*cos(r)-y*sin(r),ty2+x*sin(r)+y*cos(r),oz+(q[j+2]-oz)*g)[i%3]
                if ty_!=0:p[8 if ty_==3 else 6]+=r
            if ty==0:p=[f(i) for i in range(6)]+[p[6]*g,p[7]*g]+p[8:]
            elif ty in(1,2):p=[f(i) for i in range(3)]+[x*g for x in p[3:6]]+p[6:9]+[p[9]*g]+p[10:]
            else:p=[f(i) for i in range(3)]+[x*g for x in p[3:6]]+p[6:]
            k*=g
        s.L.append('P %d %d %g %d %d '%(ty,op,k,s.m(m),mir)+' '.join('%.4f'%x for x in p))
        return s
    def cap(s,a,b,r1,r2,m,k=.05,mir=0,op=0,u=0):return s.P(0,[*a,*b,r1,r2,u],m,k,mir,op)
    def ell(s,c,r,m,k=.05,mir=0,op=0,rz=0,ry=0,rx=0):return s.P(1,[*c,*r,rz,ry,rx],m,k,mir,op)
    def box_(s,c,h,m,k=.02,mir=0,op=0,rz=0,ry=0,rx=0,r=.03):return s.P(2,[*c,*h,rz,ry,rx,r],m,k,mir,op)
    def tor(s,c,R,r,m,k=.02,mir=0,op=0,rz=0,ry=0,rx=0):return s.P(3,[*c,R,r,0,rz,ry,rx],m,k,mir,op)
    def drum(s,c,R,h,b,m,k=0,rz=0,ry=0,rx=0,r=.02,op=0):return s.P(4,[*c,R,h,b,rz,ry,rx,r],m,k,0,op)
    def bell(s,c,R,H,t,m,k=0,op=0):return s.P(5,[*c,R,H,t,0,0,0],m,k,0,op)
    def bez(s,pts,r1,r2,m,n=8,k=.03,mir=0,k0=None,pw=1.):   # 弯角、尾巴、毛
        p=np.array(pts,float);q=len(p)-1;t=np.linspace(0,1,n+1);C=sum(math.comb(q,i)*((1-t)**(q-i)*t**i)[:,None]*p[i] for i in range(q+1));u=0
        for i in range(n):
            R=lambda x:r1+(r2-r1)*x**pw
            s.cap(C[i],C[i+1],R(t[i]),R(t[i+1]),m,(k0 if i==0 and k0 is not None else k),mir,0,u);u+=np.linalg.norm(C[i+1]-C[i])
        return s
    def txt(s):return 'F %s %g %g %g %g %g %g %g %g %d\n'%(s.n,*s.box,s.ppu,*s.v)+''.join('M %d '%i+' '.join('%g'%x for x in MAT[n])+'\n' for n,i in s.M.items())+'\n'.join(s.L)+'\nE\n'
def leg(s,J,R,m,z,k=.07):   # 一条腿：关节、粗细
    for i in range(len(J)-1):s.cap((*J[i],z[i]),(*J[i+1],z[i+1]),R[i],R[i+1],m,k)
def paw(s,x,y,z,a,m,w=1.,cl=1,k=.04,cm='claw',cs=1.,sp=1.):
    c,n=cos(a),sin(a);s.ell((x,y,z),(.15*w,.085*w,.105*w),m,k,rz=a)
    for i in range(4):
        dz=(i-1.5)*.05*w*sp;s.ell((x+.10*w*c,y+.10*w*n,z+dz),(.055*w,.05*w,.032*w),m,.02,rz=a)
        if cl:
            b=a-.9;p0=(x+.14*w*c,y+.14*w*n+.005,z+dz);p1=(p0[0]+.075*w*cs*cos(a-.15),p0[1]+.075*w*cs*sin(a-.15),z+dz);p2=(p1[0]+.06*w*cs*cos(b),p1[1]+.06*w*cs*sin(b),z+dz*(1+.35*(sp>1)));s.cap(p0,p1,.018*w*cs,.012*w*cs,cm,.004);s.cap(p1,p2,.012*w*cs,.002,cm,.002)
TP=[   # 金虎扑一次的七个姿势。角度：从正下往前（右）为正；C 胸 H 胯 M 腰往上拱多少，hd 头抬，g 张嘴，f 前腿 [上,下,爪] 近/远，b 后腿 [上,中,下] 近/远，t 尾巴
 dict(C=(.40,-.20),H=(-.52,-.10),M=.10,hd=-.05,g=.12,f=((-42,52,0),(-20,62,0)),b=((62,-58,30),(50,-66,20)),t=((-.80,.02),(-1.15,.0),(-1.42,.38),(-1.30,.72))),
 dict(C=(.42,.26),H=(-.52,-.22),M=.02,hd=.02,g=.45,f=((38,112,.6),(62,122,.8)),b=((-28,-52,-30),(6,-60,-20)),t=((-.80,-.18),(-1.15,-.12),(-1.34,-.42),(-1.60,-.30))),
 dict(C=(.42,.12),H=(-.62,.04),M=-.02,hd=-.12,g=.62,f=((76,96,.1),(92,104,.3)),b=((-58,-82,-62),(-42,-74,-50)),t=((-.92,.12),(-1.26,.18),(-1.44,.02),(-1.70,.22))),
 dict(C=(.40,.20),H=(-.58,-.04),M=.0,hd=.06,g=.95,f=((116,158,1.3),(100,136,1.0)),b=((-34,-78,-40),(-10,-70,-26)),t=((-.88,.04),(-1.20,.16),(-1.30,.52),(-1.62,.60))),
 dict(C=(.44,.12),H=(-.56,.06),M=.05,hd=-.12,g=.90,f=((84,66,-.5),(94,88,-.1)),b=((-22,-74,-24),(8,-62,-10)),t=((-.86,.16),(-1.18,.34),(-1.36,.62),(-1.66,.58))),
 dict(C=(.44,-.02),H=(-.50,.22),M=.10,hd=-.36,g=.72,f=((48,8,-1.5),(62,24,-1.2)),b=((14,-66,-6),(-14,-80,-30)),t=((-.78,.36),(-1.10,.56),(-1.40,.48),(-1.62,.74))),
 dict(C=(.42,-.10),H=(-.50,.18),M=.12,hd=-.30,g=.40,f=((14,-14,-1.7),(28,0,-1.6)),b=((40,-48,24),(18,-60,4)),t=((-.78,.32),(-1.12,.42),(-1.38,.20),(-1.66,.36)))]
for i in range(7):MAT['tg%d'%i]=(9,.155,.036,.006,.40,.150,.035,.008,.22,i+.0,1.5,1.,.56,.11,1)
def tiger(name,q,ppu=128):
    p=TP[q];T='tg%d'%q;s=S(name,(-1.95,1.35,3.75,2.45),ppu,-.42,.06,.10,1);s.box=(-1.95,1.45,4.0,3.05);(cx,cy),(hx,hy)=p['C'],p['H'];mx_,my=(cx+hx)/2,(cy+hy)/2+p['M'];a1=math.atan2(cy-my,cx-mx_);a2=math.atan2(my-hy,mx_-hx)
    s.ell((cx,cy,0),(.44,.35,.28),T,.05,rz=a1);s.ell((mx_+.04,my,0),(.46,.265,.24),T,.14,rz=(a1+a2)/2);s.ell((hx,hy,0),(.36,.30,.25),T,.14,rz=a2);s.ell((cx+.10*cos(a1),cy+.02,.16),(.23,.30,.14),T,.08,1,rz=a1);s.ell((hx,hy-.06,.14),(.24,.28,.13),T,.08,1)
    nk=(cx+.52*cos(a1+.35),cy+.52*sin(a1+.35));s.cap((cx+.10*cos(a1),cy+.10,0),(*nk,0),.29,.235,T,.12)
    s.T=((.86,.32,0),1.30,p['hd']+a1*.35,nk[0]+.02,nk[1]);g=p['g'];W='tgw'
    s.ell((1.0,.40,0),(.235,.215,.215),T,.06);s.ell((.94,.30,.15),(.17,.20,.10),T,.06,1)
    s.ell((1.19,.355,0),(.165,.10,.135),W,.05);s.ell((1.215,.375,.055),(.10,.075,.065),W,.03,1);s.cap((1.02,.52,.0),(1.27,.435,0),.075,.055,T,.05);s.ell((1.325,.42,0),(.045,.036,.058),'nose',.012)
    s.ell((1.075,.512,.115),(.120,.036,.066),T,.02,1,rz=-.46)   # 眉
    J=(1.0,.25);a=-.12-g;R=lambda x,y:(J[0]+x*cos(a)-y*sin(a),J[1]+x*sin(a)+y*cos(a))
    s.cap((*R(0,-.02),0),(*R(.24,-.02),0),.115,.070,W,.05);s.ell((*R(.22,.0),0),(.085,.05,.09),W,.04,rz=a)
    s.ell((1.10,.245-.03*g,0),(.17,.05+.10*g,.095),'mouthg',.02,op=1,rz=a*.5);s.ell((*R(.12,.045),0),(.13,.025,.055),'mouth',.01,rz=a)
    for x,l,z in((.255,.19,.072),(.20,.07,.092),(.155,.06,.098),(.11,.05,.10),(.285,.055,.03)):s.cap((1.0+x,.295,z),(1.0+x+.012,.295-l,z*.98),.026 if l>.1 else .015,.002,'tooth',.004,1)
    for x,l,z in((.225,.145,.055),(.17,.055,.07),(.12,.05,.075),(.25,.045,.022)):s.cap((*R(x,.03),z),(*R(x+.01,.03+l),z),.022 if l>.1 else .013,.002,'tooth',.004,1)
    s.ell((1.145,.452,.122),(.056,.027,.040),'eyeb',0,1,rz=-.42);s.ell((.86,.60,.145),(.075,.095,.035),T,.03,1,rz=.45);s.ell((.885,.595,.170),(.040,.055,.020),'nose',.01,1,rz=.45)
    for i in range(9):
        a=1.9+i*.42;s.bez([(.90,.36+.13*sin(a),.10-.05*cos(a)),(.80,.36+.22*sin(a),.17),(.64,.35+.31*sin(a),.18)],.052,.005,W if i>3 else T,4,.03,1)   # 腮边的毛，往后炸开
    s.T=None;D=math.pi/180;K={}
    for n,(q3,z) in enumerate(zip(p['f'],(1,-1))):
        u,l,pa=q3;x0,y0=cx+.06,cy-.10;x1,y1=x0+.43*sin(u*D),y0-.43*cos(u*D);x2,y2=x1+.40*sin(l*D),y1-.40*cos(l*D);w=1.32 if z>0 else 1.2
        leg(s,[(x0,y0),(x1,y1),(x2,y2)],[.18,.115,.085],T,(.16*z,.22*z,.25*z));px,py=x2+.12*sin((l+18)*D),y2-.12*cos((l+18)*D);paw(s,px,py,.26*z,pa,T,w,cm='clawg',cs=1.55,sp=1.75);K['pn' if z>0 else 'pf']=(px+.34*cos(pa-.35),py+.34*sin(pa-.35),.26*z)
    for q3,z in zip(p['b'],(1,-1)):
        u,m,l=q3;x0,y0=hx-.02,hy-.10;P=[(x0,y0)]
        for an,L in((u,.40),(m,.40),(l,.24)):P.append((P[-1][0]+L*sin(an*D),P[-1][1]-L*cos(an*D)))
        leg(s,P,[.20,.13,.078,.058],T,(.15*z,.18*z,.17*z,.17*z));paw(s,P[-1][0]+.06*cos((l-60)*D),P[-1][1]-.05,.17*z,(l-20)*D,T,.92,0)
    s.bez([(*c,z) for c,z in zip(p['t'],(0,.02,.05,.0))],.075,.046,T,12,.03,k0=.06);K['tl']=(*p['t'][-1],0);s.K=K;return s
def bull(name,ph,ppu=140):
    s=S(name,(-1.72,1.02,3.35,2.1),ppu,-.50,.07,-.03,1);B='bull';h=.05*sin(ph)
    s.ell((.30,.22,0),(.56,.46,.36),B);s.ell((-.28,.10,0),(.66,.37,.33),B,.16);s.ell((-.82,.10,0),(.38,.36,.30),B,.16);s.ell((.26,.52,0),(.34,.26,.20),B,.14);s.ell((.46,.02,.20),(.26,.36,.18),B,.10,1);s.ell((-.82,.02,.17),(.27,.34,.17),B,.10,1)
    y=-.08+h;s.cap((.60,.22,0),(1.0,.06+y,0),.34,.24,B,.14);s.ell((.72,-.16+y*.5,0),(.22,.20,.11),B,.12)
    s.ell((1.10,.02+y,0),(.23,.22,.20),B,.07,rz=-.7);s.cap((1.12,-.06+y,0),(1.30,-.36+y,0),.165,.125,B,.06);s.ell((1.345,-.43+y,0),(.115,.095,.135),B,.05,rz=-.7);s.ell((1.40,-.44+y,.060),(.032,.024,.028),'nose',.012,1,op=0)
    s.tor((1.41,-.52+y,0),.062,.014,'gold',.002,rx=1.57,ry=.0);s.ell((1.10,.16+y,0),(.16,.13,.14),'bull',.05)
    s.bez([(1.02,.18+y,.14),(1.0,.26+y,.40),(1.20,.30+y,.60),(1.52,.52+y,.50)],.085,.010,'horn',10,.02,1,k0=.03,pw=1.2);s.tor((1.0,.225+y,.27),.075,.016,'gold',.004,1,rx=1.35,rz=.1)
    s.ell((1.165,.03+y,.165),(.036,.026,.026),'eyeg',0,1);s.ell((1.15,.085+y,.16),(.085,.030,.045),B,.02,1,rz=-.9);s.cap((.96,.10+y,.20),(.82,.08+y,.40),.055,.02,B,.03,1)
    for i in range(9):   # 脖子上的鬃
        a=i/8;s.cap((.98-.62*a,.26+y*.6+.42*a**.7,0),(.86-.66*a,.36+y*.6+.44*a**.7,.02*(i%2*2-1)),.085,.02,'bull',.05)
    def L(x0,ph2,z,front):
        a=.72*sin(ph2);b=max(0.,cos(ph2))*1.0+.15
        if front:hip=(x0,-.10);kn=(x0+.42*sin(a+.1),-.10-.42*cos(a+.1));an=(kn[0]+.40*sin(a-b),kn[1]-.40*cos(a-b));R=(.20,.115,.075)
        else:hip=(x0,-.08);kn=(x0+.42*sin(a+.35),-.08-.40*cos(a+.35));an=(kn[0]+.44*sin(a-.55-b*.5),kn[1]-.42*cos(a-.55-b*.5));R=(.23,.13,.075)
        an=(an[0],max(an[1],-.92));leg(s,[hip,kn,an],R,B,(z*.85,z,z));d=(sin(a-b*.6),-cos(a-b*.6));s.cap((*an,z),(an[0]+.10*d[0]+.03,an[1]+.10*d[1],z),.075,.095,'hoof',.015)
    L(.44,ph,.21,1);L(.44,ph+.9,-.19,1);L(-.84,ph+3.3,.20,0);L(-.84,ph+4.1,-.18,0)
    s.bez([(-1.16,.30,0),(-1.40,.36,0),(-1.42,.10+.2*h,0),(-1.62,.16+.15*sin(ph),0)],.05,.022,B,9,.03,k0=.05);s.ell((-1.62,.14+.15*sin(ph),0),(.10,.06,.05),'hoof',.02,rz=.4);return s
BP=[   # 月轮雷熊的五个姿势：hd 抬头 g 张嘴 L 上身往前探多少；近/远两条胳膊：[肘, 腕, 爪子朝哪]
 dict(hd=.10,g=.95,L=-.04,a=(((.74,.52),(1.22,.84),.95),((.50,1.10),(.80,1.68),1.2))),
 dict(hd=-.06,g=.80,L=.06,a=(((.76,.66),(1.24,.74),-.15),((.72,.88),(1.20,1.06),.15))),
 dict(hd=-.30,g=.30,L=.12,a=(((.72,.36),(1.08,.02),-1.2),((.80,.40),(1.20,.14),-1.5))),
 dict(hd=.42,g=1.0,L=-.10,a=(((.70,.44),(1.02,.30),-.5),((.78,.62),(1.18,.52),-.6))),
 dict(hd=.16,g=.9,L=.02,a=(((.80,.58),(1.28,.72),.5),((.66,1.00),(1.08,1.42),.8)))]
def bear(name,q,ppu=135):
    p=BP[q];L=p['L'];s=S(name,(-1.35,1.95,2.85,2.95),ppu,-.55,.04,0,0);s.box=(-1.35,2.3,3.25,3.3);B='bear'
    s.ell((0,-.25,0),(.60,.72,.52),B);s.ell((.06+L,.36,0),(.52,.46,.48),B,.16);s.ell((-.10+L,.62,0),(.38,.30,.34),B,.14);s.ell((.24+L*.5,.12,.20),(.34,.40,.26),B,.10,1)
    hx,hy=.14+L*1.3,.98;s.cap((.02+L,.66,0),(.20+L*1.3,1.02,0),.36,.30,B,.12);s.T=((.14,.98,0),1.30,p['hd'],hx,hy);s.ell((.26,1.18,0),(.31,.28,.28),B,.08)
    g=p['g']*.8;s.cap((.42,1.14,0),(.70,1.15,0),.165,.105,'bearm',.06);s.ell((.76,1.185,0),(.055,.045,.065),'nose',.015);J=(.36,1.02);a=-.10-g;R=lambda x,y:(J[0]+x*cos(a)-y*sin(a),J[1]+x*sin(a)+y*cos(a))
    s.cap((.30,1.30,0),(.62,1.24,0),.12,.075,B,.06)   # 鼻梁
    s.cap((*R(0,-.02),0),(*R(.30,-.01),0),.12,.07,'bearm',.05);s.ell((.55,1.02-.03*g,0),(.20,.05+.12*g,.10),'mouthg',.02,op=1,rz=a*.5);s.ell((*R(.17,.05),0),(.15,.025,.06),'mouth',.01,rz=a)
    for x,l,z in((.34,.15,.075),(.27,.05,.09),(.21,.05,.095),(.375,.045,.03)):s.cap((.36+x,1.075,z),(.36+x+.012,1.075-l,z),.024 if l>.1 else .013,.002,'tooth',.004,1)
    for x,l,z in((.28,.12,.055),(.21,.04,.07),(.15,.04,.075)):s.cap((*R(x,.04),z),(*R(x+.01,.04+l),z),.020 if l>.1 else .012,.002,'tooth',.004,1)
    s.ell((.482,1.255,.146),(.046,.024,.034),'moon',0,1,rz=-.35);s.ell((.44,1.305,.14),(.115,.036,.070),B,.02,1,rz=-.42);s.ell((.06,1.43,.21),(.135,.135,.06),B,.03,1);s.ell((.10,1.43,.262),(.080,.085,.040),'nose',.03,1,op=1)
    for i in range(6):a=2.1+i*.5;s.bez([(.10,1.10+.16*sin(a),.10-.06*cos(a)),(-.02,1.10+.27*sin(a),.20),(-.20,1.12+.36*sin(a),.24)],.085,.006,B,4,.04,1)   # 腮毛
    s.T=None
    for i in range(9):   # 后颈到肩背一层厚毛，往下披
        u=i/8;x,y=-.16+L*(1-u)-.40*u,1.06-1.15*u;s.bez([(x+.10,y+.04,.05*(i%2*2-1)),(x-.06,y-.02,.08*(i%2*2-1)),(x-.13-.03*(i%2),y-.20,.10*(i%2*2-1))],.15,.02,B,5,.06)
    m=[]   # 胸口一弯月牙，亮的
    for i in range(9):
        v=(i-4)/4*1.12;y=.10+.40*abs(v)**1.5;v+=.30;r=0.
        for ex,ey,ez,rx,ry,rz in((.06+L,.36,0,.52,.46,.48),(.24+L*.5,.12,.20,.34,.40,.26),(.24+L*.5,.12,-.20,.34,.40,.26),(0,-.25,0,.60,.72,.52)):   # 从中轴往外找皮在哪
            A=(cos(v)/rx)**2+(sin(v)/rz)**2;Bq=-ex*cos(v)/rx**2-ez*sin(v)/rz**2;Cq=(ex/rx)**2+(ez/rz)**2+((y-ey)/ry)**2-1;D2=Bq*Bq-A*Cq
            if D2>0:r=max(r,(-Bq+D2**.5)/A)
        m.append(((r+.045)*cos(v),y,(r+.045)*sin(v)))
    for i in range(8):r0=.082*(1-abs(i-4)/4)**.7+.006;r1=.082*(1-abs(i-3)/4)**.7+.006;s.cap(m[i],m[i+1],r0,r1,'moon',.012)
    K={}
    for (e,w,pa),z,n in zip(p['a'],(1,-1),('pn','pf')):
        sh=(.10+L,.52);zz=(.38,.52,.50) if z>0 else (.36,.48,.44);leg(s,[sh,e,w],[.27,.21,.155] if z>0 else [.26,.20,.15],B,[z*v for v in zz],.10);px,py=w[0]+.10*cos(pa),w[1]+.10*sin(pa);paw(s,px,py,z*zz[2],pa,B,1.6,cm='clawm',cs=1.5,sp=1.5);K[n]=(px+.40*cos(pa-.35),py+.40*sin(pa-.35),z*zz[2])
        s.cap((e[0]-.10,e[1]-.06,z*(zz[1]+.06)),(e[0]-.26,e[1]-.16,z*(zz[1]+.02)),.10,.012,B,.05)   # 肘上的毛
    K['tl']=(hx+.7,hy+.3,0);s.K=K;return s
def dragon(name,gape,ppu=150):   # 龙头，朝右
    s=S(name,(-1.35,.98,2.62,1.72),ppu,-.42,.02,.0,0);D='dskin'
    s.cap((-.9,-.16,0),(-.10,-.02,0),.28,.31,'dscale',.05);s.ell((.0,.05,0),(.36,.29,.27),D,.10);s.ell((-.02,-.10,.15),(.26,.22,.14),D,.08,1)
    s.cap((.18,.04,0),(.86,-.01,0),.215,.140,D,.08);s.ell((.90,.07,0),(.155,.105,.150),D,.06);s.ell((.965,.115,.085),(.070,.055,.055),D,.03,1);s.ell((1.02,.110,.095),(.030,.024,.026),'nose',.01,1,op=1)
    for i in range(5):s.ell((.30+.12*i,.215-.028*i,0),(.055,.045,.040),D,.03)   # 鼻梁一节节
    s.cap((.02,.27,.13),(.40,.215,.155),.075,.045,D,.05,1);s.bez([(.10,.31,.15),(-.02,.42,.18),(-.16,.43,.19)],.035,.006,'dmane',4,.02,1)
    J=(-.02,-.13);a=-.02-gape;R=lambda x,y:(J[0]+x*cos(a)-y*sin(a),J[1]+x*sin(a)+y*cos(a))
    s.cap((*R(0,-.06),0),(*R(.78,-.055),0),.145,.075,D,.06);s.cap((*R(.0,-.13),0),(*R(.70,-.115),0),.10,.05,'dbelly',.04);s.ell((*R(.80,-.03),0),(.085,.065,.085),D,.04,rz=a)
    s.ell((.42,-.14-.12*gape,0),(.50,.045+.20*gape,.115),'mouth',.02,op=1,rz=a*.5);s.bez([(*R(.15,.0),0),(*R(.45,.05),0),(*R(.62,.14),0),(*R(.86,.10),0)],.055,.012,'mouth',7,.01)
    for i,(x,l) in enumerate(((.93,.20),(.80,.09),(.70,.08),(.60,.085),(.50,.075),(.40,.07),(.31,.06))):s.cap((x,-.085,.098+.012*min(i,3)),(x-.035,-.085-l,.098+.012*min(i,3)),.030 if l>.1 else .020,.002,'claw',.006,1)
    for i,(x,l) in enumerate(((.76,.16),(.64,.07),(.54,.07),(.44,.065),(.34,.06))):s.cap((*R(x,.0),.070+.015*min(i,3)),(*R(x-.02,l),.072+.015*min(i,3)),.026 if l>.1 else .018,.002,'claw',.006,1)
    s.ell((.225,.155,.205),(.056,.034,.036),'eyec',0,1)
    s.bez([(-.10,.26,.12),(-.30,.48,.18),(-.66,.40,.24),(-1.02,.74,.28)],.062,.010,'gold',12,.02,1,k0=.04);s.bez([(-.42,.45,.20),(-.50,.60,.21),(-.44,.74,.23)],.034,.006,'gold',5,.015,1);s.bez([(-.66,.475,.235),(-.80,.45,.27),(-.94,.50,.30)],.030,.006,'gold',5,.015,1)
    for i,(y,l,c,z) in enumerate(((.24,.95,.30,.02),(.14,1.05,.12,.14),(.02,1.0,-.02,.21),(-.12,.92,-.16,.23),(-.26,.78,-.34,.18),(.30,.7,.42,.05))):   # 鬃，往后飘
        w=.10*sin(i*2.3);s.bez([(-.10-.03*i,y,z),(-.38,y+c*.30+w,z+.06),(-.62,y+c*.55-w,z+.04),(-.20-l,y+c+w*.6,z+.02)],.082,.006,'dmane',9,.03,1,k0=.05)
    for i in range(3):s.bez([(*R(.70-.12*i,-.10),.03),(*R(.66-.14*i,-.26),.04),(*R(.52-.14*i,-.36),.04)],.030,.004,'dmane',4,.015,1)   # 胡子
    s.bez([(-.12,-.02,.27),(-.26,.10,.44),(-.52,.12,.50)],.10,.010,'dmane',5,.03,1);return s
def dbody(name,ppu=150,L=.72):   # 龙身：一节，左右接得上（两边各多摆一点，截中间）
    s=S(name,(-L/2,.62,L,1.05),ppu,.0,.10,0,0);u0=L/(1/11.)  # 鳞一排 1/11
    s.cap((-2.0,0,0),(2.0,0,0),.30,.30,'dscale',0)
    for i in range(-3,4):
        x=i*L/2;s.bez([(x+.10,.24,0),(x-.02,.42,0),(x-.24,.56,0)],.085,.008,'dmane',6,.03,k0=.05)
        s.cap((x+.05,.10,.26),(x-.13,.13,.36),.045,.006,'dmane',.03,1)
    return s
def seg(name,k,ppu=150):   # 蝎尾的一节：甲壳一圈圈隆起，关节缝里透着光；朝右
    s=S(name,(-.62,.52,1.24,1.02),ppu,-.12,.12,0,2);r=.30
    s.ell((-.36,0,0),(.10,r*.70,r*.70),'venom',0)   # 关节里的光
    s.ell((.0,0,0),(.42,r*.96,r*.90),'chit',.02)
    for x,w,q in((.27,.13,1.16),(.10,.13,1.07),(-.07,.13,.99),(-.23,.12,.90)):s.ell((x,0,0),(w,r*q,r*q*.95),'chit',.012)   # 一片叠一片
    for a in(-1.1,-.4,.35,1.05):   # 背棱上一颗颗的瘤和刺
        z,y=sin(a),cos(a)
        for i in range(4):s.ell((-.24+.17*i,y*r*(.96+.10*(i==3)),z*r*(.92+.08*(i==3))),(.050,.036,.036),'chitl',.03)
    s.bez([(.26,r*1.02,0),(.20,r*1.40,0),(.04,r*1.62,0)],.075,.006,'chit',6,.03,k0=.04);s.bez([(.24,r*.60,.20),(.20,r*.86,.34),(.06,r*.95,.42)],.050,.005,'chit',5,.03,1,k0=.03)
    s.tor((.37,0,0),r*.80,.050,'chitl',.03,rz=1.5708);s.ell((-.02,-r*.62,.0),(.30,.12,.20),'chitl',.05)
    return s
def sting(name,ppu=150):   # 毒囊 + 弯钩，朝右，钩子往下弯
    s=S(name,(-.60,.62,1.75,1.55),ppu,-.12,.06,0,2)
    s.ell((-.36,.02,0),(.10,.17,.17),'venom',0);s.ell((.02,.04,0),(.40,.33,.31),'chit',.03);s.ell((.16,.06,0),(.30,.31,.29),'chit',.05);s.ell((-.16,.04,0),(.18,.29,.27),'chitl',.04)
    s.ell((.10,.02,.17),(.24,.20,.155),'chitl',.04,1)
    for q in(-.13,.0,.13):s.bez([(q-.02,.20-abs(q)*.4,.285),(q+.05,.03,.335),(q-.02,-.15+abs(q)*.4,.285)],.020,.008,'venom',6,.0,1)   # 毒囊上透光的三道缝
    s.bez([(.34,.12,0),(.66,.26,0),(.98,.10,0),(1.02,-.42,0),(.82,-.80,0)],.185,.004,'chit',16,.03,k0=.08,pw=.9);s.bez([(.74,.10,.055),(.92,-.05,.07),(.95,-.35,.05),(.86,-.66,.015)],.030,.008,'venom',9,.0,1)
    s.bez([(.30,.30,0),(.42,.46,0),(.60,.52,0)],.07,.006,'chit',5,.03);s.bez([(.10,.36,.05),(.12,.50,.08),(.0,.58,.10)],.05,.005,'chit',4,.03,1);return s
def drum(name,yaw,hot=0,ppu=110):   # 雷神鼓：朱漆鼓身、两圈金钉、金色三巴纹、铁环
    s=S(name,(-1.12,1.12,2.24,2.24),ppu,yaw,.12,0,3)
    s.drum((0,0,0),.80,.36,.16,'lacq',0,rx=1.5708,r=.02);s.drum((0,0,.40),.80,.025,0,'skin',.0,rx=1.5708,r=.02)
    for z in(.30,-.30):s.tor((0,0,z),.865,.035,'gold',0,rx=1.5708)
    for i in range(22):a=i/22*2*pi;s.ell((.835*cos(a),.835*sin(a),.385),(.040,.040,.045),'gold',.004);s.ell((.90*cos(a),.90*sin(a),.17),(.035,.035,.035),'gold',.004)
    for i in range(3):a=i*2*pi/3+pi/2;s.tor((.98*cos(a),.98*sin(a),.0),.085,.022,'bronzeb',0,ry=.0,rx=1.2,rz=a)
    return s
def bell(name,ppu=150):   # 金钟：古铜，一圈圈的箍、乳钉、莲花口
    s=S(name,(-.95,1.42,1.9,2.52),ppu,.0,.10,0,1);R,H=.74,1.95
    s.bell((0,-1.0,0),R,H,.0,'bronze',0)
    rr=lambda t:R*(1-.18*min(1,t/.25)**2*(3-2*min(1,t/.25))-.10*max(0,min(1,(t-.25)/.55))-.62*max(0,(t-.72)/.28)**2.2)
    for t,w in((.02,.055),(.07,.030),(.30,.030),(.345,.018),(.62,.030),(.665,.018),(.84,.026)):s.tor((0,-1.0+H*t,0),rr(t)+.005,w,'bronzeb',.01)
    for i in range(12):   # 口沿莲瓣、上面一圈乳钉、中间竖棱
        a=i/12*2*pi+.13;s.ell((rr(.03)*1.02*cos(a),-1.0+.03,rr(.03)*1.02*sin(a)),(.12,.055,.12),'bronzeb',.03);
        for t in(.705,.745,.785):s.ell((rr(t)*1.01*cos(a+(t*60%2)*.13),-1.0+H*t,rr(t)*1.01*sin(a+(t*60%2)*.13)),(.034,.034,.034),'bronzeb',.01)
    for i in range(6):a=i/6*2*pi+.26;s.cap((rr(.36)*cos(a),-1.0+H*.36,rr(.36)*sin(a)),(rr(.60)*cos(a),-1.0+H*.60,rr(.60)*sin(a)),.022,.018,'bronzeb',.01)
    for i in range(6):   # 六块方框里的字（一道道的铭文）
        a=i/6*2*pi+.26+pi/6
        for j in range(5):
            for k in range(3):q=a+(k-1)*.17;t=.39+j*.045;s.ell((rr(t)*cos(q),-1.0+H*t,rr(t)*sin(q)),(.030,.018,.030),'bronzeb',.004)
    s.tor((0,1.03,0),.17,.055,'bronzeb',.03,rx=1.5708);s.ell((0,.93,0),(.26,.08,.26),'bronzeb',.03);s.bez([(-.16,.98,0),(-.30,1.10,0),(-.26,1.22,0)],.05,.012,'bronzeb',4,.03);s.bez([(.16,.98,0),(.30,1.10,0),(.26,1.22,0)],.05,.012,'bronzeb',4,.03);return s
def rfist(name,mat='rock',ppu=120):   # 石拳，拳心朝人，往上顶
    s=S(name,(-.98,1.05,1.95,3.0),ppu,-.62,-.06,0,1);m=mat;s.box_((0,.08,-.02),(.46,.40,.32),m,.10,r=.14)
    for i,x in enumerate((-.34,-.115,.115,.34)):
        y=.50-.035*abs(i-1.3);s.cap((x,y,-.20),(x,y+.02,.24),.130,.135,m,.03);s.cap((x,y,.28),(x,y-.36,.38),.128,.115,m,.035);s.cap((x,y-.36,.38),(x,y-.44,.22),.105,.095,m,.03);s.ell((x,y+.05,.20),(.10,.09,.10),m,.03)
    s.cap((-.44,-.12,.14),(-.38,-.06,.44),.145,.13,m,.05);s.cap((-.38,-.06,.45),(.12,.0,.54),.135,.105,m,.04)
    s.cap((0,-.22,-.04),(.03,-1.9,-.06),.32,.52,m,.14);return s
def peak(name,seed,h=1.7,ppu=100):   # 山：一座主峰带几座小的
    s=S(name,(-1.35,1.45,2.7,3.05),ppu,.3,.06,0,1);r=np.random.default_rng(seed)
    def cone(x,z,H,R):s.cap((x,-.95+R*.55,z),(x+r.uniform(-.06,.06),-1.0+H,z),R,.05,'rockb',.07)
    v=r.uniform(-.16,.16);cone(v,0,2.15,.92);cone(-.52+v,.25,1.35+v*2,.62);cone(.55,.20,1.55-v*2,.60);cone(.30,.55,1.15,.40);cone(-.22,.62,1.0,.38);cone(-.85,.1,.80,.40);cone(.88,.05,.95,.40);cone(.02,.75,.72,.30);cone(.62,.50,.85,.34);cone(-.62,.52,.72,.34)
    for x,z,H,R in((0,.1,.75,.55),(-.45,.2,.55,.45),(.48,.15,.60,.45),(-.88,.1,.32,.33),(.90,.05,.38,.32),(.22,.45,.55,.32),(-.22,.45,.42,.32),(.62,.4,.35,.26),(-.60,.42,.40,.26)):s.cap((x,-.80,z),(x*.86+r.uniform(-.05,.05),-.80-H-.12,z*.6),R,.03,'rockb',.05)   # 底下是从地里拔出来的断茬
    return s
def spike(name,seed,ppu=110):   # 从地里顶出来的石棱，一簇
    s=S(name,(-1.62,1.30,3.24,2.1),ppu,.2,.05,0,1);r=np.random.default_rng(seed)
    for x,l,a,z,w in((0,1.72,.08,0,.44),(-.32,1.28,-.22,.12,.36),(.34,1.34,.27,.10,.36),(-.60,.74,-.52,.05,.22),(.62,.78,.54,.0,.22),(-.80,.50,-.86,.16,.15),(.84,.48,.90,.14,.15),(-.98,.30,-1.05,.26,.10),(1.0,.28,1.05,.24,.10),(.12,.95,.15,.36,.32),(-.18,.76,-.12,.38,.30)):
        x+=r.uniform(-.10,.10);l*=r.uniform(.82,1.04);a+=r.uniform(-.13,.13)
        s.cap((x,-.95,z),(x+l*sin(a),-.75+l*cos(a),z),w,.008,'rock',.03)
    return s

def frames():
    A=pi/2
    return [dragon('dh0',.62,112),dragon('dh1',.95,112),dragon('dh2',.10,112),dbody('db',112),seg('sg',0,125),sting('st',125),
     *[tiger('tg%d'%i,i,122) for i in range(7)]]+[bull('bl%d'%i,i*A,122) for i in range(4)]+[bear('br%d'%i,i,118) for i in range(5)]+\
     [drum('dr0',-.38,0,62),drum('dr1',-.14,0,150),bell('be',138),rfist('fr','rock',150),fistg('fg'),peak('pk0',3,ppu=150)]+[spike('sp%d'%i,4+i*3,125) for i in range(3)]
def fistg(name):
    s=rfist(name,'bronzef',118);s.v=(-.62,-.06,-pi/2+.0,1);s.box=(-1.95,1.0,3.0,2.0);return s
# 长在身上的雷：自己在身子里找最长的几条路，一条粗的主干带细枝，芯白、外面一圈各自的颜色；每一格都换一套，连着放就是电在身上窜
VOLT=dict(dh=((.35,1.,1.),3,1.0),db=((.35,1.,1.),0,.8),sg=((.80,.32,1.),1,.75),st=((.80,.32,1.),2,.8),tg=((1.,.74,.16),0,.6),bl=((1.,.80,.22),3,1.15),br=((1.,.80,.26),2,.9),dr=((1.,.86,.36),2,.8),be=((1.,.93,.55),3,.9),fr=((1.,.80,.24),3,1.2),fg=((1.,.90,.45),3,1.1),pk=((1.,.80,.24),4,1.25),sp=((1.,.80,.24),3,1.1))
def volt(a,ppu,col,n,k,seed):
    from scipy import ndimage as ni
    from PIL import Image,ImageDraw
    h,w=a.shape[:2];r=np.random.default_rng(seed)
    if n==0:return a
    M=ni.binary_erosion(a[...,3]>.6,iterations=max(2,int(ppu*.035)));ys,xs=np.where(M);S=3;im=Image.new('F',(w*S,h*S),0);d=ImageDraw.Draw(im)
    if len(xs)<50:return a
    ins=lambda p:0<=int(p[1])<h and 0<=int(p[0])<w and M[int(p[1]),int(p[0])]
    def jag(p,q,amp,lv):
        P=[p,q]
        for _ in range(lv):
            Q=[P[0]]
            for u,v in zip(P,P[1:]):z=r.uniform(-amp,amp);Q+=[((u[0]+v[0])/2-(v[1]-u[1])*z,(u[1]+v[1])/2+(v[0]-u[0])*z),v]
            P=Q
        return P
    def draw(P,w0,w1,v):
        for i,(p,q) in enumerate(zip(P,P[1:])):
            if ins(p) and ins(q):d.line((p[0]*S,p[1]*S,q[0]*S,q[1]*S),fill=float(v),width=max(1,int(round((w0+(w1-w0)*i/len(P))*S))))
    C=[]
    for _ in range(420):
        i,j=r.integers(len(xs),size=2);p,q=(xs[i],ys[i]),(xs[j],ys[j]);L=math.hypot(p[0]-q[0],p[1]-q[1]);t=np.linspace(0,1,24);f=np.mean([ins((p[0]+(q[0]-p[0])*u,p[1]+(q[1]-p[1])*u)) for u in t]);C.append((L*f**3,p,q,L))
    C.sort(key=lambda c:-c[0]);U=[]
    for sc,p,q,L in C:
        m=((p[0]+q[0])/2,(p[1]+q[1])/2)
        if any(math.hypot(m[0]-e[0],m[1]-e[1])<.20*math.hypot(w,h)**1. for e in U):continue
        U.append(m);k0=(1. if len(U)==1 else .55)*ppu/125*k;P=jag(p,q,.17,5);draw(P,2.5*k0,1.1*k0,1)
        for _ in range(4 if len(U)==1 else 2):
            i=int(r.integers(3,len(P)-4));an=math.atan2(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0])+r.choice([-1,1])*r.uniform(.5,1.2);l=L*r.uniform(.15,.34);B=jag(P[i],(P[i][0]+math.cos(an)*l,P[i][1]+math.sin(an)*l),.22,3);draw(B,1.3*k0,.6*k0,.9)
        if len(U)>=n:break
    A=np.asarray(im,np.float32).reshape(h,S,w,S).mean((1,3));g1=ni.gaussian_filter(A,1.3*ppu/125);g2=ni.gaussian_filter(A,4.2*ppu/125);c=np.array(col);o=a.copy();rgb=o[...,:3]*(1-.35*np.clip(g2*3,0,1))[...,None];rgb=rgb+c*np.clip(g1*1.1+g2*1.35,0,1)[...,None]*.9;core=np.clip(A*1.3+g1*.2,0,1)[...,None];o[...,:3]=np.clip(rgb*(1-core)+(np.array([1,1,1.])*.8+c*.2)*core,0,1);return o
import math
def rim(a,ox,oy,ppu,n=16):   # 轮廓上均匀的一圈点（离中心多远，单位身长，y 往下），给游戏里窜在外面的电用
    ys,xs=np.where(a[...,3]>.5);cx,cy=xs.mean(),ys.mean();an=np.arctan2(ys-cy,xs-cx);rr=np.hypot(xs-cx,ys-cy);O=[]
    for i in range(n):
        q=-math.pi+(i+.5)/n*2*math.pi;m=np.abs((an-q+math.pi)%(2*math.pi)-math.pi)<math.pi/n;j=np.where(m)[0]
        if not len(j):continue
        j=j[np.argmax(rr[j])];O+=[round(ox+xs[j]/ppu,2),round(-oy+ys[j]/ppu,2)]
    return O
def scr(s,p):
    yaw,pit,rol=s.v[:3];x,y,z=p;x,z=cos(yaw)*x+sin(yaw)*z,-sin(yaw)*x+cos(yaw)*z;y,z=cos(pit)*y-sin(pit)*z,sin(pit)*y+cos(pit)*z;x,y=cos(rol)*x-sin(rol)*y,sin(rol)*x+cos(rol)*y;return [round(x,2),round(-y,2)]
if __name__=='__main__':
    from PIL import Image
    od=sys.argv[1];os.makedirs(od,exist_ok=True);SS=os.environ.get('SS','3');exe=od+'/sculpt';src=open(here+'/sculpt.c','rb').read()
    if not os.path.exists(exe) or os.path.getmtime(exe)<os.path.getmtime(here+'/sculpt.c'):subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-w',here+'/sculpt.c','-lm','-o',exe])
    cells=[];tab={};KP={}
    for s in frames():
        if hasattr(s,'K'):KP[s.n]={k:scr(s,v) for k,v in s.K.items()}
        t=s.txt();h=hashlib.md5(src+(t+SS).encode()).hexdigest()[:12];n=s.n;t=t.replace('F '+n+' ','F '+h+' ',1)
        if not os.path.exists(f'{od}/{h}.raw'):open(od+'/j.txt','w').write(t);subprocess.check_call([exe,od+'/j.txt',od,SS]);print('渲',n,flush=True)
        b=open(f'{od}/{h}.raw','rb').read();w,hh=np.frombuffer(b[:8],np.int32);a=np.frombuffer(b[8:],np.float32).reshape(hh,w,4).copy()
        G={'br':1.42,'bl':1.30,'pk':1.38,'fr':1.38,'sp':1.38}.get(n[:2])   # 压深：游戏里的天很亮，身子要沉下去，亮的（电、裂缝、月牙）不动
        if G:g1=np.clip((np.maximum(a[...,0]*.62,a[...,1])-.42)/.30,0,1)[...,None];a[...,:3]=np.clip(a[...,:3],0,1)**(G-(G-1)*g1)
        if n[:2]=='br':   # 胸口的月牙和眼睛晕开一圈
            from scipy import ndimage as ni
            hot=np.clip((a[...,0]-.8)/.15,0,1)*np.clip((a[...,0]-a[...,2])/.2,0,1)*a[...,3];a[...,:3]=np.clip(a[...,:3]+np.array([1.,.62,.14])*((ni.gaussian_filter(hot,2.5)*.6+ni.gaussian_filter(hot,8))*.6)[...,None],0,1)
        if n[:2]=='tg':
            from scipy import ndimage as ni
            hot=np.clip((a[...,1]-.62)/.3,0,1)*a[...,3];g1=np.clip((np.maximum(a[...,0]*.55,a[...,1])-.30)/.35,0,1);a[...,:3]=np.clip(a[...,:3],0,1)**(1.30-.30*g1[...,None])*(1.02-.02*g1[...,None]);g1=ni.gaussian_filter(hot,2.2)+ni.gaussian_filter(hot,6)*.9;a[...,:3]=np.clip(a[...,:3]+np.array([1.,.46,.07])*(g1*.5)[...,None],0,1)
        q=VOLT[n[:2]];a=volt(a,s.ppu,*q,sum(map(ord,n))*31)
        if n[:2] in('br',):a[...,3]*=np.clip((hh-np.arange(hh))/(hh*.16),0,1)[:,None]
        if n=='fr':a[...,3]*=np.clip((hh-np.arange(hh))/(hh*.06),0,1)[:,None]
        if n=='fg':a[...,3]*=np.clip(np.arange(w)/(w*.40),0,1)[None]**1.4
        if n=='db':xa,xb,ya,yb=0,w,*(lambda y:(y.min(),y.max()+1))(np.where(a[...,3]>.02)[0])
        else:ys,xs=np.where(a[...,3]>.02);xa,xb,ya,yb=max(0,xs.min()-1),xs.max()+2,max(0,ys.min()-1),ys.max()+2
        c=dict(n=n,im=a[ya:yb,xa:xb],ox=s.box[0]+xa/s.ppu,oy=s.box[1]-ya/s.ppu,ppu=s.ppu);cells.append(c)
    W=1600;F0=[(0,0,W,9999)]
    for c in sorted(cells,key=lambda c:-max(c['im'].shape[:2])):
        h,w=c['im'].shape[0]+2,c['im'].shape[1]+2;x,y=min(((f[1]+h,f[1],f[0]) for f in F0 if f[2]>=w and f[3]>=h))[2:0:-1];c['x'],c['y']=x,y;N=[]
        for fx,fy,fw,fh in F0:
            if x>=fx+fw or x+w<=fx or y>=fy+fh or y+h<=fy:N.append((fx,fy,fw,fh));continue
            if x>fx:N.append((fx,fy,x-fx,fh))
            if x+w<fx+fw:N.append((x+w,fy,fx+fw-x-w,fh))
            if y>fy:N.append((fx,fy,fw,y-fy))
            if y+h<fy+fh:N.append((fx,y+h,fw,fy+fh-y-h))
        F0=[f for i,f in enumerate(N) if not any(j!=i and g[0]<=f[0] and g[1]<=f[1] and g[0]+g[2]>=f[0]+f[2] and g[1]+g[3]>=f[1]+f[3] and (g!=f or j<i) for j,g in enumerate(N))]
    H=max(c['y']+c['im'].shape[0] for c in cells);O=np.zeros((H,W,4),np.float32)
    for c in cells:h,w=c['im'].shape[:2];O[c['y']:c['y']+h,c['x']:c['x']+w]=c['im']
    dst=os.environ.get('OUT') or os.path.join(here,'../fx_beast.webp');Image.fromarray((O.clip(0,1)*255+.5).astype(np.uint8)).save(dst,'WEBP',quality=int(os.environ.get('Q',42)),alpha_quality=90,method=6)
    js=os.environ.get('JS') or os.path.join(here,'../../../src/03j_c_beast.js')
    open(js,'w',encoding='utf-8').write('// 自动生成（assets/fx/make/beasts.py），别手改。每张：[图上 x, y, 宽, 高, 离中心多远 x, y, 画多宽, 多高]，后四个的单位是“身长单位”，乘上想画的大小用\nconst BST = {\n'+',\n'.join('  %s: [%d, %d, %d, %d, %.3f, %.3f, %.3f, %.3f]'%(c['n'],c['x'],c['y'],c['im'].shape[1],c['im'].shape[0],c['ox'],-c['oy'],c['im'].shape[1]/c['ppu'],c['im'].shape[0]/c['ppu']) for c in cells)+'\n};\n// 轮廓上的一圈点：游戏里电贴着边窜、往外放用\nconst BRM = '+json.dumps({c['n']:rim(c['im'],c['ox'],c['oy'],c['ppu']) for c in cells},separators=(',',':')).replace('"','')+';\n// 金虎的近爪 pn、远爪 pf、尾尖 tl 在哪\nconst BKP = '+json.dumps(KP,separators=(',',':')).replace('"','')+';\n')
    print(O.shape,os.path.getsize(dst)//1024,'KB')
