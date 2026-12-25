# 雷鲨：python3 shark.py 中间目录 →（要有 gcc） 编译 shark.c，按下面的动作表渲一套姿势，裁掉埋在地里的，拼成 ../fx_shark.webp，位置和标记点写进 ../../../src/03j_b_shark.js
# 渲过的帧（参数没变）不再渲。单位：鲨鱼身长约 3.6，游戏里 1 单位 = 175 像素
import sys,os,subprocess,json,hashlib
import numpy as np
from PIL import Image
here=os.path.dirname(os.path.abspath(__file__));od=sys.argv[1];os.makedirs(od,exist_ok=True)
U=175.;PPU=float(os.environ.get('PPU',176));SS=os.environ.get('SS','3')
#  段 时刻    角度   偏  翻身  弯v  弯l  波   张嘴 抬鼻 鳍
T=[('A',0,   .92,  .46,-.12, .12, .5, .8,1.02,.50, .70),
   ('A',1.6, .98,  .44,-.10, .05, .2, .8,1.05,.52, .85),
   ('A',3.0,1.04,  .40,-.08,-.05,-.2, .7, .92,.40, .95),
   ('A',4.2,1.10,  .34,-.05,-.10,-.5, .4, .40,.16,1.00),
   ('B',0,  1.08,  .32,-.05,-.10,-.5, .3, .30,.12, .95),
   ('B',4.6,1.13,  .42,-.14, .00, .5, .8, .31,.12, .80),
   ('B',9.0,1.10,  .37,-.09,-.05, .1,1.0, .33,.13, .90),
   ('C',0,   .96,  .16, .02,-.15,-.8, .2, .30,.10, .95),
   ('C',1.3,1.34,  .52,-.20, .10, .2,1.0, .32,.14, .80),
   ('C',2.6,1.72,  .74,-.34, .30, .9,1.6, .40,.20, .75),
   ('C',4.0,1.98,  .80,-.40, .35,1.3,1.6, .62,.32, .90),
   ('C',5.6,2.02,  .74,-.36, .20,1.2,1.2, .80,.40,1.05),
   ('D',2.0,1.62,  .62,-.25,-.10, .7, .5, .62,.28,1.10),
   ('D',4.6,1.14,  .48,-.12,-.45, .0,-.3, .40,.14,1.15),
   ('D',7.2, .56,  .38,-.02,-.70,-.7,-.9, .22,.06,1.20),
   ('D',9.8, .00,  .34, .05,-.70,-1.0,-.6,.14,.03,1.15),
   ('D',12.4,-.50, .36, .08,-.40,-.8, .3, .10,.02,1.00),
   ('D',15.0,-.90, .40, .08,-.05,-.2,1.2, .08,.02, .85),
   ('D',17.8,-1.16,.42, .05, .15, .5,1.5, .06,.02, .75),
   ('F',0,   .05,  .30, .05, .00,-.3, .4, .02,.02, .9),
   ('F',1,   .05,  .42, .05, .00, .0, .4, .02,.02, .9),
   ('F',2,   .05,  .54, .05, .00, .3, .4, .02,.02, .9)]
exe=od+'/shark'
if not os.path.exists(exe) or os.path.getmtime(exe)<os.path.getmtime(here+'/shark.c'):subprocess.check_call(['gcc','-O3','-march=native','-ffast-math','-fopenmp',here+'/shark.c','-lm','-o',exe])
src=open(here+'/shark.c','rb').read();fr=[]
def g(l,i):return l[i][0]
for k,(s,t,ro,ya,tw,kv,kl,ph,ga,li,pe) in enumerate(T):
    pp=PPU if s!='F' else 1.18*PPU
    box=(-2.35,2.05,4.6,4.2) if s!='F' else (-.80,.98,1.55,.66)
    ln=f"{box[0]} {box[1]} {box[2]} {box[3]} {pp} {ro} {ya} 0 {tw} {kv} {kl} {ph} {ga} {li} {pe} {k+1}"
    n=hashlib.md5(src+(ln+SS).encode()).hexdigest()[:12]
    if not os.path.exists(f'{od}/{n}.json'):
        open(od+'/j.txt','w').write(n+' '+ln+'\n');o=subprocess.check_output([exe,od+'/j.txt',od,SS]).decode();open(f'{od}/{n}.json','w').write(o);print('渲',s,t,flush=True)
    m=json.load(open(f'{od}/{n}.json'));b=open(f'{od}/{n}.raw','rb').read();w,h=np.frombuffer(b[:8],np.int32);a=np.frombuffer(b[8:],np.float32).reshape(h,w,5).copy()
    fr.append(dict(s=s,t=t,ro=ro,m=m,a=a,box=box,pp=pp))
# 埋在地里的不要：咬着的时候嘴在离地多高（游戏里 03j_spirit.js 的 skPos 要跟这里一致），再多留 40 像素
def depth(f):
    s,t=f['s'],f['t'];my=f['m']['mouth'][1]*U
    if s=='A':up=[70,104,112,104][min(3,int(t/1.4))]
    elif s=='B':up=230
    elif s=='C':up=236
    else:return -9e9
    return (my-up-40)/U   # 单位坐标里地面在哪
cells=[]
for i,f in enumerate(fr):
    a=f['a'];x0,y0,_,_=f['box'];pp=f['pp'];h,w=a.shape[:2]
    if f['s']!='F':
        Y=y0-(np.arange(h)+.5)/pp;a[Y<depth(f),:,3]=0
    else:   # 背鳍：底下往地里化掉
        Y=y0-(np.arange(h)+.5)/pp;a[...,3]*=np.clip((Y-.335)/.05,0,1)[:,None]
    def cut(A,tag):
        ys,xs=np.where(A>.02);xa,xb,ya,yb=max(0,xs.min()-1),xs.max()+2,max(0,ys.min()-1),ys.max()+2
        c=np.dstack([a[ya:yb,xa:xb,:3],A[ya:yb,xa:xb]]);cells.append(dict(i=i,tag=tag,im=c,ox=x0+xa/pp,oy=y0-ya/pp,pp=pp))
    cut(a[...,3],0)
    if f['s'] in 'ABC':cut(a[...,3]*a[...,4],1)
import plasma   # 雷浆：破地的一圈、背鳍两边的浪
WV={}
for nm,L,(cx,cy) in (('crown',plasma.crown()[:8],(180,177)),('bow',plasma.bow(6),(276,109))):
    WV[nm]=[]
    for o in L:
        ys,xs=np.where(o[...,3]>.03);ya,yb,xa,xb=ys.min(),ys.max()+1,xs.min(),xs.max()+1;c=dict(i=-1,tag=9,im=o[ya:yb,xa:xb],wx=xa-cx,wy=ya-cy);cells.append(c);WV[nm].append(c)
W=1600;F0=[(0,0,W,9999)]   # 装箱：留下的空位里挑最低的放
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
for c in cells:
    h,w=c['im'].shape[:2];O[c['y']:c['y']+h,c['x']:c['x']+w]=c['im']
im=Image.fromarray((O.clip(0,1)*255+.5).astype(np.uint8));dst=os.environ.get('OUT') or os.path.join(here,'../fx_shark.webp');im.save(dst,'WEBP',quality=int(os.environ.get('Q',42)),alpha_quality=70,method=6)
r=lambda p:[round(p[0]*U),round(-p[1]*U)]
def fl(L):return [v for p in L for v in r(p)]
J=[]
for i,f in enumerate(fr):
    m=f['m'];c={k['tag']:k for k in cells if k['i']==i};q=lambda k:[k['x'],k['y'],k['im'].shape[1],k['im'].shape[0],round(k['ox']*U),round(-k['oy']*U),round(k['im'].shape[1]/k['pp']*U),round(k['im'].shape[0]/k['pp']*U)]
    o=dict(s=f['s'],t=f['t'],r=round(f['ro'],2),c=q(c[0]))
    if 1 in c:o['f']=q(c[1])
    o.update(m=r(m['mouth']),e=r(m['eye']),n=r(m['nose']),u=r(m['ut']),l=r(m['lt']),k=r(m['tail']),b=r(m['tailb']),d=r(m['dor']),g=fl(m['ridge'][::2]),i=fl(m['side'][::2]));J.append(o)
js=os.environ.get('JS') or os.path.join(here,'../../../src/03j_b_shark.js')
open(js,'w',encoding='utf-8').write('// 自动生成（assets/fx/make/shark.py），别手改。雷鲨每一帧：s 哪一段、t 时刻、r 身体角度、c 整条在图上的位置 [x,y,宽,高, 画在哪 x,y,宽,高]、f 盖在人前面的嘴；其余是标记点（离身体中心多远，y 往下）：\n// m 嘴中间 e 眼 n 鼻尖 u 上牙 l 下牙 k 尾巴上尖 b 下尖 d 背鳍尖 g 背脊 i 侧线\nconst SKF = [\n'+',\n'.join('  '+json.dumps(o,separators=(',',':'),ensure_ascii=False).replace('"s":"','s:"') .replace('"t":','t:').replace('"r":','r:').replace('"c":','c:').replace('"f":','f:').replace('"m":','m:').replace('"e":','e:').replace('"n":','n:').replace('"u":','u:').replace('"l":','l:').replace('"k":','k:').replace('"b":','b:').replace('"d":','d:').replace('"g":','g:').replace('"i":','i:') for o in J)+'\n];\n// 雷浆：[x, y, 宽, 高, 离落点多远 x, y]\nconst SKW = '+json.dumps({n:[[c['x'],c['y'],c['im'].shape[1],c['im'].shape[0],int(c['wx']),int(c['wy'])] for c in L] for n,L in WV.items()},separators=(',',':'))+';\n')
print(O.shape,os.path.getsize(dst)//1024,'KB',os.path.getsize(js)//1024,'KB')
