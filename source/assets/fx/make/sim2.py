# 平A / 技能用的火焰（算一次，烘成贴图）：python3 sim2.py strip  沿轨迹铺的火带，左右能无缝接；python3 sim2.py jab|hook|rise|slam 拳王附身时身后的火拳王（拳手的立体造型当燃料，每一小步都在烧）；python3 sim2.py hit  打中时往一个方向喷开的火（几十股大小、快慢都不同，边上是撕开的）。再用 bake2.py 拼图
import numpy as np, sys, os
kind=sys.argv[1]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sim.py'),encoding='utf-8').read()
# 共用 sim.py 的流体 / 渲染函数，只换网格大小和场景
head=src.split("fr=[]\nif kind=='boom'")[0]
head=head.replace("kind=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1","Q=1").replace("{'boom':(144,144,144),'ground':(176,112,128),'flame':(80,80,176)}[kind]","{'strip':(256,64,72),'hit':(208,136,72),'ffist':(184,72,96),'meteor':(192,88,96),'tw':(112,112,156)}.get(kind,(176,104,150))")
exec(head)
fr=[]
if kind=='strip':
    def adv(fs,dt):   # x 方向首尾相接
        c=np.stack([X-dt*u[0],Y-dt*u[1],Z-dt*u[2]]);np.clip(c[1],0,NY-1,c[1]);np.clip(c[2],0,NZ-1,c[2]);c[0]=np.mod(c[0],NX)
        return list(pool.map(lambda f:ni.map_coordinates(np.concatenate([f,f[:1]],0),c,order=1,mode='nearest'),fs))
    n1=noise(5,1);n2=noise(2.2,4);R=np.sqrt((Y-cy)**2+(Z-NZ/2)**2)
    m=np.clip((10.5*(1+.16*n1+.06*n2)-R)/2+.5,0,1);T=m*1.0;S=m*.25
    u[0]=m*2.1*(1+.35*n1);u+=curl(3.2,20)*np.clip(m*1.2,0,1)*1.5+curl(7,60)*np.clip(1-R/26,0,1)*.7
    N=24
    for i in range(N*2):
        cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.2,mode='wrap');cl=np.clip(1.25+1.15*cl/cl.std(),.05,4)
        hot=np.clip(T-.35,0,1);div=hot*.16*np.exp(-i/5)
        conf(.20)
        if i%5==0 and i<34:u+=curl(2.6,40+3*i)*np.clip(T,0,1)*.16
        proj(u,div);r=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(r[:3])*.975;T,S=r[3],r[4]
        T=np.maximum(0,T-(.0105+.034*(T<.55)*T)*cl-.006*(i>26));S=S*.96+np.clip(.5-T,0,1)*(T>.05)*.05
        if i%2==0:fr.append(render(T,S*.6,kT=.085,em=.078));print(i,T.max(),flush=True)
    save(fr,'strip',(256,72))
if kind=='hit':
    ox,oy,oz=26,NY/2,NZ/2;R0=np.random.default_rng(5);n1=noise(2.6,1);n2=noise(5.5,4)
    P=np.stack([X-ox,(Y-oy),(Z-oz)])
    M=110
    for b in range(M):
        th=R0.normal(0,.36);ph=R0.normal(0,.40);d=np.array([np.cos(th)*np.cos(ph),np.sin(th),np.sin(ph)*np.cos(th)]);d/=np.linalg.norm(d)
        L=R0.uniform(9,46)*(1-.45*abs(ph));r=R0.uniform(1.3,3.6);v=R0.uniform(3.5,10.5)*(1-.3*abs(ph))
        t=np.clip(P[0]*d[0]+P[1]*d[1]+P[2]*d[2],0,L);q=np.sqrt((P[0]-t*d[0])**2+(P[1]-t*d[1])**2+(P[2]-t*d[2])**2)
        rr=r*(1-.6*t/L)*(1+.5*n1);m=np.clip((rr-q)/1.6+.5,0,1)
        T=np.maximum(T,m*R0.uniform(.75,1.5));w=m*(.35+.65*t/L)
        for k in range(3):u[k]=u[k]*(1-m)+d[k]*v*w
    T*=np.clip(.92+.42*n1+.25*n2,.12,1.25);S=(T>.05)*.22*(1+.5*n1).clip(0)
    u+=curl(1.8,20)*np.clip(T,0,1)*.9+curl(3.4,30)*np.clip(T,0,1)*1.3
    for i in range(38):
        cl=ni.gaussian_filter(np.random.default_rng(300+i//4).standard_normal(T.shape,dtype=f4),2.3);cl=np.clip(1.2+1.25*cl/cl.std(),.03,4)
        hot=np.clip(T-.3,0,1);div=hot*.14*np.exp(-i/5)*np.clip(1+.6*n2,.1,2)
        u[2]+=T*.03;u[0]+=T*.05*np.exp(-i/9);conf(.24)
        if i%4==0 and i<28:u+=curl(2.8,40+3*i)*np.clip(T+S*.2,0,1)*.20
        proj(u,div);e=.125*np.exp(-i/5.2);u0=u.copy();fd=[u0[0],u0[1],u0[2],T,S];u+=P*np.array([1.12,.8,.72],f4)[:,None,None,None]*e;r=adv(fd,1.0);u=np.stack(r[:3])*.965;T,S=r[3],r[4]   # e：整团往外撑开，越来越慢
        T=np.maximum(0,T-(.0042+.024*(T<.5)*T)*cl-.006*(i>24));S=S*.965+np.clip(.5-T,0,1)*(T>.05)*.055
        if i%2==0:fr.append(render(T,S*.8,kT=.17,em=.105));print(i,round(float(T.max()),2),flush=True)
    save(fr,'hit',(288,192))
if kind in('jab','hook','rise','slam'):
    import flame as fl
    sc=3.0/176;G=np.stack([(X-NX/2)*sc+.18,(Z-NZ/2)*sc+(.26 if kind=='rise' else .10 if kind=='slam' else .02),-(Y-NY/2)*sc],-1).reshape(-1,3).astype(f4)
    fd=np.clip((Z-6)/42,0,1);N=30;n2=noise(4.5,4)
    for i in range(N):
        k=i/3.2+.4;on=float(1-fl.ease(6.2,7.2,k))
        if on>0:
            q=np.array_split(G,8);R=list(pool.map(lambda g:fl.boxer3(fl.rotY(g,-.46),kind,k),q));d=np.concatenate([r[0] for r in R]).reshape(T.shape)/sc;hot=np.clip(.46+2.3*np.concatenate([r[1] for r in R]).reshape(T.shape),0,1.15)
            sh=np.exp(-np.abs(d+1.0)/1.5)+.30*(d<-1);fu=noise(3.0,50+i//2);sh=sh*np.clip(.92+.50*fu,.10,1.5)*fd*on*min(1,(i+1)/4)*hot
            m=np.clip(sh,0,1);T=np.maximum(T,sh*1.15);u=u*(1-m*.55);u[2]+=m*.35
        cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.0);cl=np.clip(1.2+1.2*cl/cl.std(),.05,4)
        u[2]+=T*.42;u[0]-=T*.14;conf(.30)
        if i%3==0:u+=curl(2.4,40+i)*np.clip(T,0,1)*.30
        proj(u,None if False else np.clip(T-.5,0,1)*.05);r=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(r[:3])*.95;T,S=r[3],r[4]
        T=np.maximum(0,T-(.030+.075*(T<.6)*T)*cl-.02*(k>7));S=S*.93+np.clip(.45-T,0,1)*(T>.05)*.03
        if i%3==2:fr.append(render(T,S*.5,kT=.34,em=.15));print(i,round(float(T.max()),2),flush=True)
    save(fr,kind,(352,300))
if kind=='ffist':   # 一只往右飞的火拳：拳套当燃料，迎面的风把火往后扯；12 帧里最后 4 帧和开头叠起来，接成循环
    import flame as fl
    sc=1.72/96;G=np.stack([(X-128)*sc,(Z-NZ/2)*sc,-(Y-NY/2)*sc],-1).reshape(-1,3).astype(f4)
    R=list(pool.map(fl.glove3,np.array_split(G,8)));d=np.concatenate([r[0] for r in R]).reshape(T.shape)/sc;hot=np.concatenate([r[1] for r in R]).reshape(T.shape);inn=np.clip((X-20)/60,0,1);u[0]-=2.2
    for i in range(46):
        sh=np.exp(-np.abs(d+.6)/1.1)*hot*np.clip(.95+.40*noise(3.0,50+i//2),.10,1.5);m=np.clip(np.exp(-np.abs(d+.6)/1.5)+(d<-1),0,1);T=np.where(d<1.2,np.minimum(T,.24+sh*1.3),T);T=np.maximum(T,sh*1.1);u*=1-m*.4;u[0]-=m*1.1
        cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.0);cl=np.clip(1.2+1.2*cl/cl.std(),.05,4)
        u[0]+=(-2.6-u[0])*.10;u[2]+=T*.10;conf(.34)
        if i%3==0:u+=curl(2.4,40+i)*np.clip(T,0,1)*.45
        proj(u,np.clip(T-.5,0,1)*.04);r=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(r[:3])*.97;T,S=r[3],r[4]
        T=np.maximum(0,T-(.017+.040*(T<.6)*T)*cl);S=S*.93+np.clip(.45-T,0,1)*(T>.05)*.03
        if i>=22 and i%2==1:fr.append(render(T,S*.5,kT=.34,em=.15));print(i,flush=True)
    o=[]
    for i in range(8):
        if i<4:w=(i+.5)/4;a,b=fr[i],fr[i+8];o.append((a[0]*w+b[0]*(1-w),a[1]*w+b[1]*(1-w)))
        else:o.append(fr[i])
    save(o,kind,(300,156))
def loop(fr,n=8):   # 最后几帧和开头叠起来，接成循环
    o=[]
    for i in range(n):
        if i<4:w=(i+.5)/4;a,b=fr[i],fr[i+n];o.append((a[0]*w+b[0]*(1-w),a[1]*w+b[1]*(1-w)))
        else:o.append(fr[i])
    return o
def cool(i,k,base,hi):   # 一团快一团慢地凉下来，边才是撕开的
    global T,S
    cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),k);cl=np.clip(1.2+1.25*cl/cl.std(),.04,4);T=np.maximum(0,T-(base+hi*(T<.6)*T)*cl);S=S*.93+np.clip(.45-T,0,1)*(T>.05)*.03
if kind=='meteor':   # 往右砸的流星：黑壳裂着缝的石核，前面压出一道激波，火从两边往后撕
    ox,oy,oz=146,NY/2,NZ/2;P=np.stack([X-ox,Y-oy,Z-oz]);R=np.sqrt((P**2).sum(0));n1=noise(3.4,1);n2=noise(7,2);r0=16.5*(1+.10*n2);d=R-r0;crack=np.exp(-np.abs(n1)/.30);rr=np.sqrt(P[1]**2+P[2]**2)
    sx=P[0]-(27-rr**2/46);shock=np.exp(-np.abs(sx)/1.3)*np.clip(1-rr/36,0,1);core=np.exp(-np.abs(d+.5)/1.3)*(.10+1.25*crack);u[0]-=2.6
    for i in range(46):
        f=np.clip(1+.55*noise(2.6,50+i//2),.05,1.8);T=np.where(d<.8,np.minimum(T,.20+core),T);T=np.maximum(T,core);T=np.maximum(T,shock*.95*f);m=np.clip((d<1)+0,0,1);u*=1-m
        rim=np.exp(-np.abs(d-2.5)/2.5)*np.clip(rr/r0,.25,1)**1.5/(1+np.exp((P[0]-2-.35*rr)/3.5));T=np.maximum(T,rim*1.05*f);u[0]+=(-3.4-u[0])*.12*(1-m);u[2]+=T*.10;conf(.36)
        if i%3==0:u+=curl(2.6,40+i)*np.clip(T,0,1)*.55/(1+np.exp((P[0]-2)/3))
        proj(u,np.clip(T-.5,0,1)*.05);r=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(r[:3])*.98;T,S=r[3],r[4];cool(i,2.2,.012,.030)
        if i>=22 and i%2==1:fr.append(render(T,S*.5,kT=.30,em=.14));print(i,flush=True)
    save(loop(fr),kind,(320,160))
if kind=='tw':   # 火龙卷：三股火绕着轴拧上去，越往上越粗；前半圈、后半圈各出一套，人站在中间
    P0,P1=X-NX/2,Y-NY/2;v=Z/NZ;rr=np.sqrt(P0**2+P1**2)+1e-3;th=np.arctan2(P1,P0);om=2*np.pi/3/16;fb=[];RC=8+30*v**1.15
    for i in range(48):
        f=np.clip(1+.55*noise(2.8,50+i//2),.05,1.8);sh=0
        for a in range(3):
            ph=th-om*i-a*2*np.pi/3+v*7.5;ph=np.arctan2(np.sin(ph),np.cos(ph));q=np.sqrt((ph*RC*.62)**2+((rr-RC*(1+.10*np.sin(v*9+a+i*.13)))*1.15)**2);sh=np.maximum(sh,np.exp(-(q/(3.2+3.0*v))**2)*(1.12-.35*v))
        base=np.exp(-((rr-9)/7)**2-(Z/9)**2)*1.1;sh=np.maximum(sh,base)*f*min(1,(i+1)/6)*np.clip((NZ-6-Z)/22,0,1);T=np.maximum(T,sh)
        w=np.exp(-np.maximum(0,rr-RC-3)/10);sp=om*np.minimum(rr,RC*1.25);tg=np.stack([-P1/rr*sp,P0/rr*sp,1.7+0*rr]);u+=(tg-u)*.30*w;u[2]+=T*.10;conf(.34)
        if i%3==0:u+=curl(2.6,40+i)*np.clip(T,0,1)*.55
        proj(u,np.clip(T-.5,0,1)*.05);r=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(r[:3])*.98;T,S=r[3],r[4];cool(i,2.2,.026,.050)
        if i>=24 and i%2==1:
            g=np.clip((NY/2-Y)/4+.5,0,1);fr.append(render(T*g,S*.5*g,kT=.34,em=.15));fb.append(render(T*(1-g),S*.5*(1-g),kT=.34,em=.15));print(i,round(float(T.max()),2),flush=True)
    save(loop(fr),'twf',(224,312));save(loop(fb),'twb',(224,312))
