# 安皇的雷灵不贴图：python3 strand.py 中间目录（spirit.py 渲好的 *.png）→ ../../../src/03j_a_strands.js
# 顺着立体雕像的明暗走向描出一根根丝，游戏里每帧用电、金火、碎石现场织出来（03j_spirit.js 的 spDraw）
import numpy as np,scipy.ndimage as ni,sys,os,base64
from PIL import Image
def strands(name,**k):
    im=np.asarray(Image.open(f'{OD}/{name}.png').convert('RGBA')).astype(float)/255;return trace(im[...,0],im[...,3],**k)
def trace(l,a,N=170,seed=1,L=46,step=3.,sep=7.):
    H,W=a.shape;g=ni.gaussian_filter(l*a+.0*a,2.2);gy,gx=np.gradient(g+.35*ni.gaussian_filter(a,3))
    Jxx,Jyy,Jxy=[ni.gaussian_filter(q,4.5) for q in(gx*gx,gy*gy,gx*gy)];th=.5*np.arctan2(2*Jxy,Jxx-Jyy)+np.pi/2;tx,ty=np.cos(th),np.sin(th);mag=np.hypot(gx,gy);sc=mag/np.percentile(mag[a>.3],95)+.55*l;sc=sc*(a>.45)
    r=np.random.default_rng(seed);occ=np.zeros((H,W));O=[];ys,xs=np.where(a>.5);w=sc[ys,xs]**1.5;w/=w.sum();tr=0
    for i in r.choice(len(ys),6000,p=w):
        if len(O)>=N:break
        y,x=ys[i],xs[i]
        if occ[y,x]:continue
        P=[]
        for sg in(1,-1):
            px,py,dx,dy=float(x),float(y),0,0;Q=[]
            for k in range(L):
                iy,ix=int(py),int(px)
                if not(0<=iy<H and 0<=ix<W) or a[iy,ix]<.35:break
                if k>3 and occ[iy,ix]:break
                ux,uy=tx[iy,ix],ty[iy,ix]
                if k==0:ux*=sg;uy*=sg
                elif ux*dx+uy*dy<0:ux,uy=-ux,-uy
                if k>0 and ux*dx+uy*dy<.55:break
                dx,dy=ux,uy;Q.append((px,py));px+=ux*step;py+=uy*step
            P=(Q[::-1] if sg==1 else P[:-1])+([] if sg==1 else Q) if sg==1 else P+Q[1:]
        if len(P)<6:continue
        b=np.mean([l[int(q[1]),int(q[0])] for q in P])
        for q in P:
            y0,x0=int(q[1]),int(q[0]);R=int(sep*.5);occ[max(0,y0-R):y0+R+1,max(0,x0-R):x0+R+1]=1
        P=np.array(P)[::3] if len(P)>9 else np.array(P)[::2];O.append((P,b))
    return O,W,H

def chunks(name,n,seed=4):   # 石头：在轮廓里均匀撒点，每点一块
    im=np.asarray(Image.open(f'{OD}/{name}.png').convert('RGBA')).astype(float)/255;l=ni.gaussian_filter(im[...,0],3);a=im[...,3];H,W=a.shape;r=np.random.default_rng(seed);ys,xs=np.where(ni.minimum_filter(a,7)>.5);c=r.choice(len(ys),2500);C=np.stack([xs[c],ys[c]],1).astype(float);P=[C[0]];D=np.hypot(*(C-P[0]).T)
    while len(P)<n:i=int(D.argmax());P.append(C[i]);D=np.minimum(D,np.hypot(*(C-C[i]).T))
    return [(x/W*255,y/H*255,l[int(y),int(x)]*255) for x,y in P]
if __name__=='__main__':
    OD=sys.argv[1];o=[];tot=0
    for n in ['bull','bear','bear2','mount','palm','fist','dragon','dragon2','bell','drum','eye']:
        if n=='eye':
            import spirit;Image.fromarray(spirit.eye()).save(f'{OD}/eye.png')
        O,W,H=strands(n,N={'eye':150,'drum':130}.get(n,170));B=bytearray()
        for P,b in O:
            P=P[:60];B+=bytes([len(P),int(b*255)])
            for x,y in P:B+=bytes([int(np.clip(x/W*255,0,255)),int(np.clip(y/H*255,0,255))])
        K=bytearray()
        if n in('mount','fist'):
            for x,y,l in chunks(n,104 if n=='mount' else 84):K+=bytes([int(x),int(y),int(l)])
        o.append(f"  {n}: [{W}, {H}, '{base64.b64encode(bytes(B)).decode()}', '{base64.b64encode(bytes(K)).decode()}']");tot+=len(B)
    fn=os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../../src/03j_a_strands.js');open(fn,'w').write("// 自动生成（assets/fx/make/strand.py），别手改。雷灵的丝：[宽, 高, 丝（点数, 亮度, x, y, …）, 石块（x, y, 亮度）]\nconst SPS = {\n"+',\n'.join(o)+"\n};\n");print(tot,os.path.getsize(fn))
