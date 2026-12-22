# 平A / 技能用的火焰（算一次，烘成贴图）：python3 sim2.py strip  （沿轨迹铺的火带，左右能无缝接），再用 bake2.py 拼成一张
import numpy as np, sys, os
kind=sys.argv[1]
src=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'sim.py'),encoding='utf-8').read()
# 共用 sim.py 的流体 / 渲染函数，只换网格大小和场景
head=src.split("fr=[]\nif kind=='boom'")[0]
head=head.replace("kind=sys.argv[1]; Q=float(sys.argv[2]) if len(sys.argv)>2 else 1","Q=1").replace("{'boom':(144,144,144),'ground':(176,112,128),'flame':(80,80,176)}[kind]","{'strip':(256,64,72)}[kind]")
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
