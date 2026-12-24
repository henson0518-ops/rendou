from lib import *
import sys, json, base64
# 太鼓决斗（用户选定）：一条长时间线上排 11 个 4 小节的段落，段与段之间空 2 小节放余音；一起混音、一起母带，再切开。
# 游戏里按小节线接起来放（见 src/01b_music.js）。音源：FluidR3 GM 采样（MIT 许可）
bpm=132;BAR=4*60/bpm;TK=116;SEG=['t0','t1','t2','f0','f1','f2','f3','f4','l0','l1','l2'];GAP=2;N=len(SEG);S=(N*(4+GAP))*BAR
T={k:[] for k in 'od sm rim tm sp sh fl cy vo ho wd pd kt'.split()}
A=[38,38,34,36];B=[38,38,34,33];rA={0:[(0,62),(.75,62),(1.5,65),(2,67),(2.75,65),(3,62)],1:[(0,62),(.75,62),(1.5,69),(2,67),(2.5,65),(3,67),(3.5,65)],2:[(0,58),(.75,58),(1.5,62),(2,65),(2.75,62),(3,58)],3:[(0,60),(.75,60),(1.5,64),(2,67),(2.5,65),(3,64),(3.5,60)]}
rB=dict(rA);rB[3]=[(0,57),(.75,57),(1.5,61),(2,64),(2.5,62),(3,61),(3.5,57)]
FULL=[1,.35,.5,1,.35,.5,.9,.35,1,.35,.5,.95,.4,.6,.85,.7];HALF=[1,0,.4,.8,0,.4,.8,0,1,0,.4,.8,0,.5,.7,.5]
def seg(i,root,riff,lv=2,mel=None,drum='n',fill=True,crash=True):   # lv：0 只有鼓和低音 1 加三味线 2 全员 3 全员加旋律
    for q in range(4):
        o=(i*(4+GAP)+q)*4;r=root[q]
        if drum!='solo':
            for t,v in [(0,127),(1.5,104),(2.5,112)]+([(3.5,98)] if q%2 else []):T['od'].append((o+t,[36,43],1.2,v))
        pat=FULL if lv>=2 else HALF
        for k,v in enumerate(pat):
            if v:T['sm'].append((o+k/4,[55] if k%2==0 else [58],.3,int(54+66*v)))
        if lv>=3:
            for k in range(8):T['rim'].append((o+k/2+.25,64,.2,86))
        if fill and q==3:
            for k in range(8):T['sm'].append((o+2+k/4,[50-k//2*2],.3,92+k*4));T['tm'].append((o+2+k/4,r+12 if k%2 else r,.3,86+k*5))
        T['tm']+=[(o,r,1.5,112),(o+2.5,r,1,96)]
        if lv>=2:
            for k in range(16):
                if k%4!=1 or lv>2:T['sp'].append((o+k/4,[r+12,r+24] if k%4==0 else [r+12+(0 if k%8<4 else 3 if r in(38,33) else 4)],.16,112 if k%4==0 else 84))
            T['vo'].append((o,[r+24,r+31,r+36] if q%2==0 else [r+24,r+28 if r in(34,36,33) else r+27,r+36],3.6,82 if lv<3 else 100))
        if riff:
            for t,n in riff[q]:T['sh'].append((o+t,n if lv<3 else [n,n+12],.4,118 if t in(0,1.5,2) else 98))
        if mel and q in mel:
            for t,n,d in mel[q]:T['fl'].append((o+t,n,d*.96,112));T['ho'].append((o+t,[n-12],d,104))
    if crash:o=i*(4+GAP)*4;T['cy']+=[(o,49,3,116),(o,57,3,96)]
M1={0:[(0,74,1.5),(1.5,77,.5),(2,79,1.5),(3.5,77,.5)],1:[(0,74,2.5),(2.5,72,.5),(3,69,1)],2:[(0,70,1.5),(1.5,74,.5),(2,77,1.5),(3.5,74,.5)],3:[(0,76,2),(2,79,2)]}
M2={0:[(0,81,1.5),(1.5,79,.5),(2,77,1),(3,74,1)],1:[(0,77,1),(1,79,.5),(1.5,81,2.5)],2:[(0,82,1.5),(1.5,81,.5),(2,77,2)],3:[(0,76,1),(1,79,1),(2,84,1),(3,81,1)]}
M3={0:[(0,86,1),(1,84,.5),(1.5,81,1.5),(3,79,1)],1:[(0,81,.75),(.75,79,.75),(1.5,77,.5),(2,74,2)],2:[(0,82,1),(1,81,.5),(1.5,77,1.5),(3,74,1)],3:[(0,81,1),(1,85,1),(2,88,2)]}
# 一直铺着的两层：长弦乐（每小节的音拖过小节线，接得上）和筝的分解和弦（八分音符不停），鼓再稀、旋律再歇，底下也不会空
def bed(i,root,k=1.,den=1):
    for q in range(4):
        o=(i*(4+GAP)+q)*4;r=root[q];mi=r in(38,);tr=(3 if mi else 4)
        T['pd'].append((o,[r+24,r+31,r+36,r+36+tr],4.35,int(84*k)));ar=[0,7,12,12+tr,19,12+tr,12,7]
        for j in range(8*den):T['kt'].append((o+j/2/den,r+24+ar[j%8],1.1,int((96 if j%4==0 else 78)*k)))
# —— 主页 / 选人：鼓放慢成心跳，三味线拨几下，尺八慢慢吹 ——
def calm(i,root,plk,mel):
    for q in range(4):
        o=(i*(4+GAP)+q)*4;r=root[q]
        T['od']+=[(o,[36,43],1.2,104),(o+.75,[36],1.,64)]+([(o+3.5,[43],.6,70)] if q%2 else [])
        for k,v in ((4,60),(7,44),(10,56),(12,64),(14,48),(15,52)):T['sm'].append((o+k/4,[58],.3,v))
        T['tm'].append((o,r,3.6,92));T['vo'].append((o,[r+24,r+31],3.8,64))
        for t,n in plk[q]:T['sh'].append((o+t,n,.7,96))
        for t,n,d in mel.get(q,[]):T['fl'].append((o+t,n,d*.98,100))
P0={0:[(0,62),(1.5,69),(2.5,67)],1:[(0,65),(1.5,62),(3,60)],2:[(0,58),(1.5,65),(2.5,62)],3:[(0,60),(1.5,67),(3,64)]};P1={**P0,3:[(0,57),(1.5,64),(2.5,61),(3.25,57)]}
calm(0,A,P0,{0:[(0,74,2.5),(2.5,72,1.5)],1:[(0,69,4)],2:[(0,70,2),(2,72,2)],3:[(0,67,2),(2,69,2)]});calm(1,B,P1,{0:[(0,74,3)],1:[(0,77,1.5),(1.5,74,2.5)],2:[(0,72,1),(1,74,1),(2,70,2)],3:[(0,69,4)]});calm(2,A,P0,{0:[(0,81,2),(2,79,2)],1:[(0,77,1),(1,79,.5),(1.5,74,2.5)],2:[(0,77,2),(2,74,1),(3,72,1)],3:[(0,76,3)]})
# —— 对战 ——
seg(3,A,rA,1);seg(4,B,rB,2);seg(5,A,rA,3,M1);seg(7,B,rB,3,M2)
# f3：大鼓对打的一段，左右一问一答；三味线、弦乐和旋律照样在，只是换成低一点的线条
seg(6,B,rB,2,None)
for q in range(4):
    o=(6*(4+GAP)+q)*4
    T['wd']+=[(o+t,76 if j%2 else 77,.2,v) for j,(t,v) in enumerate(((.5,86),(1,96),(1.25,78),(2,108),(2.25,84),(2.75,94),(3.5,100)))]
for q,m in {0:[(0,69,1.5),(1.5,72,.5),(2,74,2)],1:[(0,72,1),(1,69,1),(2,67,2)],2:[(0,70,2),(2,65,2)],3:[(0,69,1.5),(1.5,73,.5),(2,76,2)]}.items():
    for t,n,d in m:T['fl'].append(((6*(4+GAP)+q)*4+t,n,d*.98,112));T['ho'].append(((6*(4+GAP)+q)*4+t,[n-12],d,96))
# —— 决胜局 / 残血：底鼓翻倍、合唱上来、旋律高八度 ——
for i,rt,rf,ml in ((8,A,rA,{0:[(0,81,3),(3,79,1)],1:[(0,77,1.5),(1.5,81,2.5)],2:[(0,82,3),(3,81,1)],3:[(0,79,1.5),(1.5,76,.5),(2,84,2)]}),(9,B,rB,M3),(10,[38,39,34,33],{**rB,1:[(0,63),(.75,63),(1.5,67),(2,70),(2.5,67),(3,63),(3.5,67)]},M2 if 0 else {0:[(0,86,2),(2,81,2)],1:[(0,87,2),(2,82,2)],2:[(0,86,1.5),(1.5,82,2.5)],3:[(0,85,2),(2,88,2)]})):
    seg(i,rt,rf,3,ml)
    for q in range(4):
        o=(i*(4+GAP)+q)*4;r=rt[q];T['od']+=[(o+t,[36],.5,v) for t,v in ((.75,92),(1,104),(2,112),(3,104),(3.75,90))]
        T['ho']+=[(o+t,[r+12,r+19,r+24],.4,112) for t in ((0,) if q%2==0 else (0,1.5,2.5))];T['vo'].append((o,[r+36,r+43],3.6,96))
    T['cy'].append(((i*(4+GAP)+2)*4,49,2,96))
for i,(rt,k) in enumerate(((A,1),(B,1),(A,1),(A,1.1),(B,1),(A,1),(B,1.1),(B,1),(A,1),(B,1),([38,39,34,33],1))):bed(i,rt,k)
P=dict(bpm=bpm,bars_sec=S);from concurrent.futures import ThreadPoolExecutor as X
J=dict(OD=(T['od'],TK,dict(name='od',hum=.005)),S1=(T['sm'],TK,dict(name='sm',seed=2,hum=.005)),S2=(T['sm'],117,dict(name='sm2',seed=3,hum=.006)),RM=([(b,75,d,v) for b,n,d,v in T['rim']],0,dict(drum=True,name='rm')),WD=(T['wd'],0,dict(drum=True,name='wd')),
 TM=(T['tm'],47,dict(name='tm')),P1=(T['sp'],45,dict(name='sp')),P2=(T['sp'],48,dict(name='sp2',seed=6)),P3=(T['sp'],43,dict(name='sp3',seed=7)),SH=(T['sh'],106,dict(name='sh',hum=.003)),SH2=(T['sh'],105,dict(name='sh2',seed=11)),CY=(T['cy'],48,dict(drum=True,name='cy')),VO=(T['vo'],52,dict(name='vo')),FL=(T['fl'],77,dict(name='fl')),PD=(T['pd'],49,dict(name='pd',hum=.002)),PD2=(T['pd'],48,dict(name='pd2',seed=21,hum=.004)),KT=(T['kt'],107,dict(name='kt',hum=.004)),H1=(T['ho'],60,dict(name='ho')),H2=(T['ho'],61,dict(name='ho2',seed=9)))
with X(4) as x:R={k:f.result() for k,f in {k:x.submit(render,a[0],a[1],**a[2],**P) for k,a in J.items()}.items()}
SM=R['S1']+.6*R['S2'];SP=R['P1']*.5+R['P2']+.8*R['P3'];HO=R['H1']+R['H2'];big=ir(2.4,3800,7,.02);mid=ir(1.3,5500,8)
# 电平以「对战」那几段为准（主页那几段鼓轻，本来就该小声）
def rms(x,a=3,b=8):
    x=x[int(a*6*BAR*SR):int(b*6*BAR*SR)];e=np.sqrt(np.convolve((x**2).mean(1),np.ones(4410)/4410,'same'));return np.sqrt((e[e>e.max()*.15]**2).mean())
def lvl(x,db):return x*(10**(db/20)/(rms(x)+1e-9))
OD=np.tanh(lvl(R['OD'],-12)*2.2)/1.6;OD=peq(OD,75,4,1);OD=peq(OD,1800,4,.8);SM=peq(SM,2200,4,.8);SM=np.tanh(lvl(SM,-14)*2)/1.6
SH=np.tanh(lvl(R['SH'],-14)*2.4)/1.8;SH=peq(SH,2500,3,.9)
mix=lvl(OD,-12.5)+lvl(rev(OD,big),-24)+lvl(SM,-17)+lvl(rev(SM,mid),-28)+lvl(R['TM'],-21)+lvl(SP,-20)+lvl(rev(SP,mid),-30)+lvl(R['CY'],-25)+lvl(R['VO'],-26)+lvl(rev(R['VO'],big),-28)+lvl(R['RM'],-29)
W=lvl(R['WD'],-22);W=np.stack([W[:,0]*.5,W[:,1]],1);mix+=W+rev(W,mid)*.25
SS=lvl(pan(SH.mean(1),-.25)+.5*pan(R['SH2'].mean(1),.45),-17.5);mix+=SS+lvl(rev(SS,mid),-29)
FL=lvl(R['FL'],-20);n=int(3*6*BAR*SR);FL[:n]*=.8;MM=FL+lvl(HO,-18);mix+=MM+lvl(rev(MM,big),-25)
PD=R['PD']+.7*R['PD2'];PD=peq(PD,900,3,.7);KT=pan(R['KT'].mean(1),.3);mix+=lvl(PD,-22.5)+lvl(rev(PD,big),-29)+lvl(KT,-23.5)+lvl(rev(KT,mid),-31)
# 逐段把「手机喇叭听得到的那一段」拉平：主页比对战轻一点，其余段落上下不超过 2 分贝
from pb import env
TG=dict(t=-22.5,f=-19.8,l=-18.8);mm=mix/np.abs(mix).max();mm=mm*10**((-14-0)/20)/1.;rel=[]
for i,k in enumerate(SEG):
    a=int(i*6*BAR*SR);rel.append(np.median(env(mix[a:a+int(4*BAR*SR)]))-TG[k[0]])
m0=np.median(rel)
for i,k in enumerate(SEG):
    a=int((i*6-.4)*BAR*SR);a=max(0,a);b=int((i*6+5.6)*BAR*SR);mix[a:b]*=10**(np.clip(m0-rel[i],-5,6)/20)
y=master(mix,'song.wav')
out=os.path.dirname(os.path.abspath(__file__))+'/';ln=int((4*BAR+1.7)*SR);f=int(.5*SR);tot=0
for i,k in enumerate(SEG):
    a=int(i*6*BAR*SR);z=y[max(0,a-int(.012*SR)):a+ln].copy()   # 每段开头多留 12 毫秒，人手的提前量不会被切掉
    if i==0:z=np.concatenate([np.zeros((int(.012*SR),2)),z])
    z[-f:]*=np.linspace(1,0,f)[:,None]**2;save(z,f'seg_{k}.wav')
    subprocess.run(['ffmpeg','-v','error','-y','-i',f'seg_{k}.wav','-ar','32000','-b:a','64k','-map_metadata','-1',out+k+'.mp3'],check=True);tot+=os.path.getsize(out+k+'.mp3')
    print(k,round(lufs(f'seg_{k}.wav'),1),end='  ')
print(tot//1024,'KB')
