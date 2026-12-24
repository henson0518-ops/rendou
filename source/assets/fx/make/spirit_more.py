# 惊雷安后来换的两招：雷蝎尾（scorp）、皮带飞膝的金虎（tiger）。先雕立体，再顺着明暗描成丝，和 spirit.py / strand.py 同一套
# 用法：python3 spirit_more.py 中间目录 → 丝写进 ../../../src/03j_a_strands.js，光团贴到 ../fx_spirit.webp 最下面（重跑会先去掉旧的）
import sys,os,re,base64
import numpy as np
from PIL import Image
from spirit import *
from spirit import M
import strand
f4=np.float32
A=lambda *a:np.array(a)
@model(460,460,1.35,.0)
def scorp(P):   # 一条从背后翻过头顶的蝎尾
    pts=[(-.92,-1.28),(-1.04,-.92),(-1.08,-.50),(-1.0,-.08),(-.80,.32),(-.48,.64),(-.08,.84),(.34,.86),(.68,.68)]
    d=None;E=np.zeros(P.shape[:-1],f4)
    for i in range(len(pts)-1):
        a=A(*pts[i],0.);b=A(*pts[i+1],0.);m=(a+b)/2;v=b-a;L=np.linalg.norm(v);an=np.arctan2(v[1],v[0]);r=.215-.013*i
        Q=rot(P-m.astype(f4),2,an)
        g=ell(Q,(0,0,0),(L*.62,r,r*.92));g=smax(g,np.abs(Q[...,0])-L*.47,.05)
        g=smin(g,ell(Q,(L*.36,0,0),(L*.13,r*1.12,r*1.0)),.03)      # 关节一圈凸起
        for k in(-1,0,1):g=smin(g,cap(Q,(-L*.40,r*.86*np.cos(k*.75),r*.86*np.sin(k*.75)),(L*.40,r*.98*np.cos(k*.75),r*.98*np.sin(k*.75)),.022,.030),.02)   # 背棱
        d=g if d is None else smin(d,g,.02)
        E=np.maximum(E,.9*np.exp(-(np.abs(Q[...,0]+L*.5)/.028)**2)*(np.abs(Q[...,1])<r*1.05))
    b=ell(P,(.90,.42,0),(.20,.27,.20));b=smin(b,ell(P,(.80,.56,0),(.15,.15,.15)),.05);d=smin(d,b,.02)
    st=bez(P,[(.96,.24,0),(1.12,.02,0),(1.10,-.26,0),(.86,-.52,0)],.115,.006,12,.02);d=smin(d,st,.05)
    d=np.minimum(d,bez(P,[(.86,.26,.10),(.84,.10,.14),(.90,.02,.14)],.035,.006,4))
    return d-noise(P,1.6)*.008,E
def _cat(P,k):   # 扑出去的四脚兽：k 0 狼 1 虎
    P=rot(P,2,.12);n=(noise(P*np.array([1.,2.6,1.6],f4),2.2)*.6+noise(P*np.array([1.6,4.,2.4],f4),3.4)*.4)*(.020 if k==0 else .010)
    t=1.0 if k else .86
    d=ell(P,(-.22,.02,0),(.56,.21*t,.20*t));d=smin(d,ell(P,(.20,.04,0),(.33,.27*t,.22*t)),.12);d=smin(d,ell(P,(-.66,.03,0),(.26,.23*t,.20*t)),.12)
    d=smin(d,cap(P,(.36,.12,0),(.70,.28,0),.205*t,.155*t),.10)
    H=(.84,.34,0);
    if k==0:
        d=smin(d,ell(P,H,(.185,.150,.145)),.06);up=cap(P,(.92,.36,0),(1.24,.30,0),.088,.056);lo=cap(P,(.88,.22,0),(1.12,.06,0),.062,.032);d=smin(d,up,.04);d=smin(d,ell(P,(1.26,.315,0),(.038,.034,.036)),.015);d=smin(d,lo,.03)
    else:
        d=smin(d,ell(P,H,(.215,.200,.205)),.06);up=smin(ell(P,(1.03,.34,0),(.150,.105,.115)),ell(P,(1.13,.345,0),(.05,.045,.05)),.03);lo=cap(P,(.90,.16,0),(1.08,.07,0),.085,.055);d=smin(d,up,.05);d=smin(d,lo,.04)
    d=d-n
    def s(Q):
        if k==0:e=smin(cap(Q,(.78,.44,.08),(.66,.66,.12),.062,.008),cap(Q,(.74,.42,.09),(.66,.60,.11),.05,.01),.02)
        else:e=ell(Q,(.76,.52,.14),(.075,.085,.045))
        # 前腿往前扑
        f=smin(cap(Q,(.30,-.04,.15),(.62,-.22,.20),.14*t,.085*t),cap(Q,(.62,-.22,.20),(1.02,-.18,.22),.075*t,.055*t),.04);f=smin(f,ell(Q,(1.08,-.19,.22),(.105*t,.062*t,.075*t)),.03)
        g=smin(cap(Q,(-.66,-.02,.13),(-.72,-.30,.17),.17*t,.10*t),cap(Q,(-.72,-.30,.17),(-1.04,-.36,.16),.08*t,.050*t),.04);g=smin(g,cap(Q,(-1.04,-.36,.16),(-1.24,-.52,.16),.050*t,.045*t),.03)
        c=None
        for i in range(3):
            z=.17+.05*i;q=bez(Q,[(1.14,-.17,z),(1.24,-.17,z),(1.27,-.25,z)],.026,.004,4);c=q if c is None else np.minimum(c,q)
        for x,l,w in((1.18,.11,.028),(1.08,.06,.018),(1.0,.06,.018)):c=np.minimum(c,cap(Q,(x-(.06 if k else 0),.27,.045),(x-(.055 if k else -.005),.27-l,.045),w,.003))
        c=np.minimum(c,cap(Q,(1.08-(.04 if k else 0),.09,.03),(1.085-(.04 if k else 0),.18,.035),.022,.003))
        if k==0:
            for i in range(7):   # 颈毛
                a=i/6;c=np.minimum(c,bez(Q,[(.66-.36*a,.40-.16*a,.06+.08*a),(.50-.36*a,.52-.16*a,.09+.08*a),(.30-.36*a,.52-.20*a,.10+.08*a)],.050,.006,5))
        return np.stack([smin(e,smin(f,g,.02),.02),c])
    b,c=mz(s,P);d=smin(d,b,.07);d=smin(d,c,.018)
    if k==0:tl=bez(P,[(-.86,.08,0),(-1.14,.20,0),(-1.34,.04,0),(-1.62,.16,0)],.085,.02,12,.05);tl=smin(tl,ell(P,(-1.30,.09,0),(.24,.10,.09)),.06)
    else:tl=bez(P,[(-.86,.08,0),(-1.20,.02,0),(-1.30,.50,0),(-1.56,.46,0)],.060,.042,14,.03)
    d=smin(d,tl-n,.04)
    ey=(1.00,.415,.095) if k==0 else (.965,.405,.150)
    E=mz(lambda Q:np.exp(-((Q-np.array(ey,f4))**2).sum(-1)/.0012),P)
    if k:   # 虎纹
        for a,b in(((1.02,.31),(.80,.24)),((1.02,.34),(.78,.31)),((1.02,.29),(.84,.17))):E=np.maximum(E,.8*np.exp(-(cap(np.stack([P[...,0],P[...,1],P[...,2]*0],-1),(a[0],a[1],0),(b[0],b[1],0),.0)/.012)**2))
        x=P[...,0]+.10*np.sin(P[...,1]*9)+.05*noise(P,1.2);st=np.clip(1-np.abs(np.mod(x/.155,1)-.5)/.17,0,1)*np.clip((P[...,1]+.16)/.12,0,1)*(P[...,0]<1.0)*np.where(P[...,0]>.74,np.clip((P[...,1]-.38)/.05,0,1),1);E=np.maximum(E,.75*st)
    return d,E
@model(560,340,1.62,.0,fx=(-1.62,-1.0))
def tiger(P):return _cat(P,1)
TOP=291   # 原来那张图的高（spirit.py 拼的）
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor as PP
    od=sys.argv[1];here=os.path.dirname(os.path.abspath(__file__));N={'scorp':(190,7.),'tiger':(300,4.6)}
    with PP(2) as ex:
        for n,im in ex.map(render,N):Image.fromarray(im).save(f'{od}/{n}.png')
    strand.OD=od;js=os.path.join(here,'../../../src/03j_a_strands.js');s=open(js,encoding='utf-8').read();at=os.path.join(here,'../fx_spirit.webp');im0=Image.open(at).convert('RGBA').crop((0,0,382,TOP));ims=[];x=0
    for n,(k,sep) in N.items():
        O,w,h=strand.strands(n,N=k,sep=sep);B=bytearray()
        for P,b in O:
            P=P[:60];B+=bytes([len(P),int(b*255)])
            for a,c in P:B+=bytes([int(np.clip(a/w*255,0,255)),int(np.clip(c/h*255,0,255))])
        s=re.sub(r"\n  %s: \[.*"%n,'',s);s=s.rstrip().rstrip(';').rstrip('}').rstrip().rstrip(',')+f",\n  {n}: [{w}, {h}, '{base64.b64encode(bytes(B)).decode()}', '']\n}};\n"
        i=Image.open(f'{od}/{n}.png').resize((w//4,h//4),Image.LANCZOS);ims.append((i,x));print(f'SPR.{n} = [{x*4}, {(TOP+2)*4}, {w}, {h}]',len(O),len(B));x+=i.width+2
    o=Image.new('RGBA',(382,TOP+2+max(i.height for i,_ in ims)));o.paste(im0,(0,0));[o.paste(i,(a,TOP+2)) for i,a in ims]
    o.save(at,'WEBP',quality=62,alpha_quality=60,method=6);open(js,'w',encoding='utf-8').write(s);print(o.size,os.path.getsize(at)//1024,'KB')
