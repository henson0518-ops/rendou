# 雷枪：雷凝成的晶体拧成枪杆，黑铁包金的护手，枪头是一大片裂开的雷晶。枪尖朝 +x
import sys,os,math
import numpy as np
from god import S,MAT,render,N,eul
from PIL import Image
MAT.update(cr=(15,.010,.035,.13,.07,.20,.52,0,1.3,0,1.05,.20,.55,1.,1.),crb=(15,.012,.045,.17,.10,.27,.66,0,1.5,0,1.25,.24,.60,1.,.55),
 iron=(14,.050,.060,.085,.16,.19,.26,0,1.5,0,0,0,0,0,1),augd=(14,.42,.25,.07,.86,.60,.20,0,1.5,0,0,0,0,0,1),core=(8,.30,.65,1.,.95,1.,1.,0,0,0,0,0,0,0,1))
PER=1.5
def rope(s,x0,x1,mp=lambda p,r:(p,r),n=14,R=.115,r=.115):
    k=int(round((x1-x0)/PER*n))
    for j in range(3):
        P=[]
        for i in range(k+1):
            x=x0+(x1-x0)*i/k;a=x/PER*2*math.pi+j*2.0944;P.append(((x,R*math.cos(a),R*math.sin(a)),r*(1+.16*math.sin(x/PER*4*math.pi+j*2))))
        for (a,ra),(b,rb) in zip(P,P[1:]):a,ra=mp(a,ra);b,rb=mp(b,rb);s.cap(a,b,ra,rb,'cr',.012)
def shard(s,p,d,l,r,mp=lambda p,r:(p,r),m='crb'):
    p=np.array(p,float);d=N(d);a,ra=mp(tuple(p),r);b,rb=mp(tuple(p+d*l*.45),r*.80);c,rc=mp(tuple(p+d*l),.004);s.cap(a,b,ra,rb,m,.006);s.cap(b,c,rb,rc,m,.004)
def collar(s,x,g=1.,mp=lambda p,r:(p,r)):
    for dx,R,h,m in((-.17,.27,.035,'augd'),(0,.30,.13,'iron'),(.17,.27,.035,'augd')):
        c,q=mp((x+dx*g,0,0),g);c2,_=mp((x+dx*g+.1,0,0),g);e=eul(np.array(c2)-np.array(c));s.drum(c,R*q,h*q*np.linalg.norm(np.array(c2)-np.array(c))/.1/(q/g),.02*q/g,m,.004,rz=e[0],ry=e[1],rx=e[2])
    for i in range(6):
        a=i*math.pi/3+.3;p,q=mp((x,.315*g*math.cos(a),.315*g*math.sin(a)),.050*g);s.ell(p,(q,)*3,'core',0)
def headp(s,x,mp=lambda p,r:(p,r)):
    collar(s,x,1.25,mp);r=np.random.default_rng(8)
    # 护手：四片往前包的黑铁爪，边上镶金
    for j in range(4):
        a=j*math.pi/2+math.pi/2;c,n=math.cos(a),math.sin(a);pts=[(x+.05,.30,),(x+.25,.62),(x+.75,.66),(x+1.05,.47)]
        q=len(pts)-1;t=np.linspace(0,1,13);C=[sum(math.comb(q,i)*(1-u)**(q-i)*u**i*np.array(pts[i]) for i in range(q+1)) for u in t]
        for i in range(12):
            r0,r1=.105-.085*t[i],.105-.085*t[i+1];A,ra=mp((C[i][0],C[i][1]*c,C[i][1]*n),r0);B,rb=mp((C[i+1][0],C[i+1][1]*c,C[i+1][1]*n),r1);s.cap(A,B,ra,rb,'iron',.004)
            if 1<i<11:A,ra=mp((C[i][0],(C[i][1]+r0*.75)*c,(C[i][1]+r0*.75)*n),r0*.42);B,rb=mp((C[i+1][0],(C[i+1][1]+r1*.75)*c,(C[i+1][1]+r1*.75)*n),r1*.42);s.cap(A,B,ra,rb,'augd',.002)
    # 枪头：一片大雷晶，两边一道道往后斜的裂齿
    xs=np.linspace(0,1,15);W=lambda u:.46*(1-u)**.85*min(1,.55+u*3)*(1+.10*math.sin(u*17))+.004
    for u0,u1 in zip(xs,xs[1:]):
        for yy in(-.55,0,.55):
            w0,w1=W(u0),W(u1);A,ra=mp((x+.2+3.1*u0,yy*w0,0),w0*(.52 if yy else .62));B,rb=mp((x+.2+3.1*u1,yy*w1,0),w1*(.52 if yy else .62));s.cap(A,B,ra,rb,'crb',.02)
    for i in range(6):
        u=.10+.13*i;w=W(u)
        for sg in(1,-1):shard(s,(x+.2+3.1*u,sg*w*.75,0),(1.0,sg*(.62-.05*i),.10*((i%2)*2-1)),(.95-.10*i)*(1 if (i+(sg>0))%2 else .70),.105-.010*i,mp)
def scat(s,x0,x1,n,seed,mp=lambda p,r:(p,r),R=.20):
    r=np.random.default_rng(seed)
    for i in range(n):
        x=x0+(x1-x0)*(i+.2+.6*r.random())/n;a=r.uniform(0,6.28);shard(s,(x,R*.7*math.cos(a),R*.7*math.sin(a)),(1.2,math.cos(a),math.sin(a)),r.uniform(.22,.46),r.uniform(.045,.075),mp)
if __name__=='__main__':
    P=float(os.environ.get('PPU',110));SS=int(os.environ.get('SS',1))
    for w in sys.argv[1:]:
        if w=='lh':s=S('lh',(-.75,1.05,4.45,2.10),P,0,.10,0,0);rope(s,-1.5,.1);headp(s,0);scat(s,-.75,-.3,1,3)
        if w=='lm':s=S('lm',(0,.62,3.0,1.24),P,0,.10,0,0);rope(s,-1.5,4.5);collar(s,1.5,.92);scat(s,.2,1.2,3,5);scat(s,1.9,2.8,3,9)
        if w=='lt':s=S('lt',(-1.7,.62,1.7,1.24),P,0,.10,0,0);rope(s,-1.05,1.5);collar(s,-1.0,1.15);shard(s,(-1.1,0,0),(-1,.02,0),.62,.17);[shard(s,(-1.1,.12*math.cos(a),.12*math.sin(a)),(-1,.55*math.cos(a),.55*math.sin(a)),.40,.08) for a in(.2,1.8,3.2,4.7)]
        if w=='lc':   # 从后面追着看：枪杆粗的在眼前，枪头远远地缩在前面
            St=np.array([-2.05,-1.35]);VP=np.array([1.15,.62]);U=np.array([-.42,.82,.38]);V=np.array([.72,.40,.55])
            def mp(p,r):k=1/(1+.33*(p[0]+3.2));q=VP+(St-VP)*k;return (tuple(np.array([q[0],q[1],1.6-.42*(p[0]+3.2)])+k*1.75*(p[1]*U+p[2]*V)),r*k*1.75)
            s=S('lc',(-2.3,1.35,3.7,2.9),P,0,0,0,0);rope(s,-3.6,.1,mp);collar(s,-1.6,.95,mp);scat(s,-3.0,-1.9,3,5,mp);scat(s,-1.2,-.3,3,9,mp);headp(s,0,mp)
        im=render(s,SS,2.6);c=Image.new('RGB',im.size,(16,26,56));c.paste(im,(0,0),im);c.save('p_%s.jpg'%w,quality=90);print(w,im.size)
