# 平A / 技能用的火焰（算一次，烘成贴图）：python3 sim2.py strip  沿轨迹铺的火带，左右能无缝接；python3 sim2.py hit  打中时往一个方向喷开的火（几十股大小、快慢都不同，边上是撕开的）。再用 bake2.py 拼图
import numpy as np, sys, os
kind=sys.argv[1]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sim.py'),encoding='utf-8').read()
# 共用 sim.py 的流体 / 渲染函数，只换网格大小和场景
head=src.split("fr=[]\nif kind=='boom'")[0]
head=head.replace("kind=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1","Q=1").replace("{'boom':(144,144,144),'ground':(176,112,128),'flame':(80,80,176)}[kind]","{'strip':(256,64,72),'hit':(208,136,72)}[kind]")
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
