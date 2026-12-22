# 平A / 技能用的火焰（算一次，烘成贴图）：python3 sim2.py strip|jet  （strip：沿轨迹铺的火带，左右能无缝接；jet：往右喷出去的一股火）
import numpy as np, sys, os
kind=sys.argv[1]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sim.py'),encoding='utf-8').read()
# 共用 sim.py 的流体 / 渲染函数，只换网格大小和场景
head=src.split("fr=[]\nif kind=='boom'")[0]
head=head.replace("kind=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1","Q=1").replace("{'boom':(144,144,144),'ground':(176,112,128),'flame':(80,80,176)}[kind]","{'strip':(256,64,72),'jet':(216,96,104)}[kind]")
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
if kind=='jet':
    ax=16;r=np.sqrt((Y-cy)**2+(Z-NZ/2)**2);cn=np.clip(1+.5*noise(4,77),.2,2.2);n1=noise(4.5,1)
    u+=curl(4,20)*.10
    for i in range(64):
        k=np.exp(-(i/8)**4)
        g=ni.gaussian_filter(np.random.default_rng(900+i//2).standard_normal((NX,NY,NZ),dtype=f4),3);g/=g.std()
        s=np.clip((6.2*(1+.30*g)*(1 if i<7 else .7)-np.sqrt(r**2+((X-ax)*.45)**2))/2+.5,0,1)*(i<13)
        T=np.maximum(T,s);u[0]=u[0]*(1-s*.8)+s*.8*17*k;u[1]+=s*.7*g;u[2]+=s*.7*np.roll(g,7,2)
        hot=np.clip(T-.35,0,1);div=hot*(.20*np.exp(-i/8))*cn
        cl=ni.gaussian_filter(np.random.default_rng(300+i//3).standard_normal(T.shape,dtype=f4),2.4);cl=np.clip(1.25+1.1*cl/cl.std(),.05,4)
        u[2]+=T*.028;conf(.19)
        if i%5==0 and i<44:u+=curl(3,40+3*i)*np.clip(T+S*.3,0,1)*.13
        proj(u,div);rr=adv([u[0],u[1],u[2],T,S],1.0);u=np.stack(rr[:3])*.982;T,S=rr[3],rr[4]
        T=np.maximum(0,T-(.0088+.034*(T<.5)*T)*cl-.006*(i>34));S=S*.975+np.clip(.5-T,0,1)*(T>.05)*.06
        if i%3==2:fr.append(render(T,S*.6,kT=.09,em=.095));print(i,T.max(),abs(u[0]).max(),flush=True)
    save(fr,'jet',(256,128))
