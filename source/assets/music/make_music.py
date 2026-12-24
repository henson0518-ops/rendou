# 「黑日之影」整首（用户 12-24 从三段试听里选的 3）。三条循环，144 拍 / 分钟，C 小调，三连音往前追：
#   menu 24 小节：主页 / 选人 / 结算。大提琴唱主旋律 → 影子段（钢琴 + 低声哼唱）→ 全员
#   fight 32 小节：对战。主题 → 答句 → 低音变奏（给打击声让位）→ 高潮
#   last 16 小节：决胜局 / 残血。和弦走法跟 fight 前 16 小节一样，互相换的时候不会打架；双踩、合唱、钟全上
# 用法：python3 make_music.py menu|fight|last（每条约一两分钟），再 python3 cut.py . 切成 mp3。要装：apt fluidsynth musescore-general-soundfont sonic-pi-samples，pip numpy scipy mido；ffmpeg
# 音源许可：MuseScore_General（MIT，部分 CC0 / 公有领域）、sonic-pi-samples（CC0）；火声和雷声是算出来的
# 做法：整条一次写完，余音绕回开头，母带连着转两圈取第二圈，所以整圈没有接缝；再切成 4 小节一块，块与块之间 50 毫秒互补淡入淡出（相加正好等于原来的声音）
from mix import *
bpm=144;B=60/bpm;t3=1/3;OUT=os.environ.get('OUT','/tmp/rendou-music/')
def add(T,k,n,**kw):
    if k not in T:T[k]=dict(n=[],**kw)
    T[k]['n']+=n
def shift(n,o):return [(o+q[0],*q[1:]) for q in n]
# ---------------- 主页 ----------------
def menu():
    T={};CA=[(36,[48,55,60,63]),(32,[48,56,60,63]),(37,[49,56,61,65]),(31,[50,55,59,62])];CB=[(41,[48,53,56,60]),(36,[48,55,60,63]),(32,[48,56,60,63]),(31,[50,55,59,62])]
    MA=[(0,63,1.95),(2,62,1.3),(3+t3,60,.64),(4,55,3.9),(8,56,1.95),(10,60,1.3),(11+t3,63,.64),(12,68,3.9),(16,65,1.95),(18,63,1.3),(19+t3,61,.64),(20,56,1.9),(22,61,1.9),(24,59,1.95),(26,62,1.3),(27+t3,65,.64),(28,67,4)]
    MB=[(0,60,1.95),(2,65,1.3),(3+t3,67,.64),(4,68,3.9),(8,67,1.95),(10,63,1.3),(11+t3,62,.64),(12,60,3.9),(16,63,1.95),(18,60,1.3),(19+t3,63,.64),(20,68,3.9),(24,67,1.95),(26,65,1.3),(27+t3,62,.64),(28,59,4)]
    MC=MA[:-4]+[(24,59,1.95),(26,62,1.3),(27+t3,65,.64),(28,71,4)]
    ch=CA+CB+CA;mel=MA+shift(MB,32)+shift(MC,64);cc=[(0,96)]+sum([arc(s,d,84,122) for s,_,d in mel if d>1.8],[]);full=lambda s:s<32 or s>=64
    T['vc']=dict(mel=1,n=[(s,n,d,112) for s,n,d in mel],p=42,lay=[(49,40,.8),(49,30,.5)],db=-17.5,pan=-.08,hall=.42,eq=[(1500,4,.8),(2800,2,.8)],cc=cc)
    T['vla']=dict(mel=1,n=[(s,n+12,d,100) for s,n,d in mel if 16<=s<32 or 48<=s<64],p=49,b=20,lay=[(49,25,.7),(53,0,.4)],db=-21,pan=.25,hall=.5,cc=cc)
    T['hn']=dict(mel=1,n=[(s,n,d,108) for s,n,d in mel if s>=64],p=60,lay=[(57,0,.4)],db=-20,pan=.12,hall=.42,eq=[(1500,3,.8)],cc=cc)
    T['vn']=dict(mel=1,n=[(s,[n+12,n+24],d,108) for s,n,d in mel if s>=64],p=49,b=20,lay=[(49,25,.8)],db=-19.5,pan=-.25,hall=.45,eq=[(2600,2,.8)],cc=cc)
    T['pno']=dict(mel=1,n=[(s,[n+12,n+24],d,96 if full(s) else 106) for s,n,d in mel],p=0,db=-21.5,pan=.1,hall=.5,eq=[(2500,3,.8)])
    # 影子段的钢琴分解和弦：一圈圈往下绕
    T['arp']=dict(n=[(32+i*8+k*t3*2,c[[3,2,1,0,1,2][k%6]]+12,1.1,72+(8 if k%6==0 else 0)+i*3) for i,(r,c) in enumerate(CB) for k in range(12)],p=0,lay=[(46,0,.6)],db=-25,pan=-.35,hall=.5)
    T['org']=dict(n=[(i*8,[r,r+12]+c,7.95,100) for i,(r,c) in enumerate(ch) if i not in(4,5)],p=19,b=8,lay=[(19,0,.7)],db=-23.5,hall=.45,w=1.4)
    T['cho']=dict(n=[(i*8,c[:3],7.9,112) for i,(r,c) in enumerate(ch) if i not in(4,5)],p=52,db=-21.5,hall=.6,eq=[(600,3,.8)],cc=sum([swell(i*8,i*8+7.5,66,124) for i in range(12)],[]))
    T['ooh']=dict(n=[(i*8,[c[1]+12,c[2]+12,c[3]+12],7.9,100) for i,(r,c) in enumerate(ch) if 4<=i<8],p=53,lay=[(49,20,.3)],db=-24,hall=.65,pan=.15,cc=sum([swell(i*8,i*8+7.5,60,116) for i in range(12)],[]))
    T['chh']=dict(n=[(i*8+4,[c[2]+12,c[3]+12],3.9,104) for i,(r,c) in enumerate(ch) if i<4]+[(i*8,[c[1]+12,c[2]+12,c[3]+12],7.9,112) for i,(r,c) in enumerate(ch) if i>=8],p=53,lay=[(52,0,.7)],db=-23.5,hall=.7,pan=.2,cc=sum([swell(i*8,i*8+7.8,46,122) for i in range(12)],[]))
    T['low']=dict(n=[(i*8,[r if r>=32 else r+12,r+12],8.05,110) for i,(r,c) in enumerate(ch)],p=49,b=50,lay=[(58,0,.4)],db=-20.5,hall=.15)
    T['ost']=dict(n=[(i*8+k*t3,(c[0] if k%3==0 else c[1] if k%3==1 else (c[2] if k%6==2 else c[3])),.26,(100 if k%6==0 else 72)+(i%4)*4-(10 if 4<=i<6 else 0)) for i,(r,c) in enumerate(ch) for k in range(24)],p=48,b=30,lay=[(45,40,1.),(48,40,.6)],db=-22.5,pan=-.35,room=.25,hall=.25,eq=[(2000,4,.8)])
    T['trem']=dict(n=[(i*8+4,[c[3]+24,c[3]+25] if i%2 else [c[2]+24,c[3]+24],3.9,104) for i,(r,c) in enumerate(ch) if i not in(4,5)],p=44,b=20,db=-27,pan=.5,hall=.5,cc=sum([swell(i*8+4,i*8+7.9,25,124) for i in range(12)],[]))
    T['bell']=dict(n=[(i*8,[r+24,r+36],7.5,116) for i,(r,c) in enumerate(ch)]+[(i*8+4,[r+31],3.5,84) for i,(r,c) in enumerate(ch) if i not in(4,5)],p=14,b=8,lay=[(14,0,.7)],db=-23.5,hall=.6)
    bd=[(i*8+o,36,1.5,v-(22 if 4<=i<6 else 0)) for i in range(12) for o,v in (((0,127),(t3*2,84),(4,112),(6+2*t3,96),(7,112)) if i not in(4,5) else ((0,127),(t3*2,84)))]
    for e in (28,60,92):bd+=[(e+k*t3,36,.8,92+k*3) for k in range(12)]
    bd+=[(64+i*8+o,36,1.,v) for i in range(3) for o,v in ((2,92),(2+2*t3,84),(5,96))]
    T['bd']=dict(n=bd,p=116,b=8,lay=[(116,0,.8)],db=-15.5,hall=.4,drive=1.8,eq=[(65,3,1),(1900,4,.7)])
    T['tim']=dict(n=[(e+k*t3/2,43,.2,56+k*3) for e in (28,92) for k in range(24)]+[(i*8+x,(r if r>=36 else r+12),1.5,v) for i,(r,c) in enumerate(ch) if i not in(4,5) for x,v in ((0,116),(2,70),(4,98),(6,76))],p=47,db=-22.5,hall=.35)
    T['cym']=dict(n=[(0,49,4,110),(16,49,4,114),(48,49,4,96),(64,49,4,118),(64,57,4,104),(80,49,4,116)],p=48,drum=True,db=-24.5,hall=.45)
    D=96*B+4.5;fx=fxbus(D);w=smp(SP+'ambi_dark_woosh.flac',.8);cy=smp(SP+'drum_cymbal_soft.flac',.7)[::-1]
    for b,g in ((0,.55),(64,.6)):put(fx,CINE(.8),b*B,g)
    for b in (0,16,64,80):put(fx,boom(85,30,2.),b*B,.48)
    for b in (8,16,24,32,40,48,72,80,88):put(fx,w,b*B,.2,True)
    for b,s,g in ((16,24,.15),(48,27,.11),(64,25,.16),(80,26,.16)):put(fx,thunder(2.4,s),b*B,g)
    for b,s in ((24,22),(56,23),(88,28)):put(fx,fire(2.4,s),b*B,.12,True)
    for b in (32,64,96):put(fx,cy,b*B,.33 if b!=32 else .18,True)
    env=lambda t:np.interp(t,[0,7,8,15,16,31,33,44,48,60,63,64,95,96],[-2.6,-2,-1.6,-.5,0,0,-1.2,-1.2,-.6,0,0,.6,.6,.6])
    return T,96,[(fx,.3)],-15.2,env
# ---------------- 打架 ----------------
FA=[(36,[60,63,67]),(32,[60,63,68]),(41,[60,65,68]),(31,[59,62,67]),(36,[60,63,67]),(37,[61,65,68]),(41,[60,65,68]),(31,[59,65,67])]
FB=[(32,[60,63,68]),(34,[58,62,65]),(36,[60,63,67]),(36,[60,63,67]),(41,[60,65,68]),(37,[61,65,68]),(31,[59,62,67]),(31,[59,65,67])]
NA=[(0,75,.95),(1,74,.64),(1+2*t3,72,.32),(2,67,1.9),(4,68,.95),(5,72,.64),(5+2*t3,75,.32),(6,80,1.9),(8,80,.95),(9,79,.64),(9+2*t3,77,.32),(10,72,1.9),(12,71,.95),(13,74,.64),(13+2*t3,77,.32),(14,79,1.9),(16,79,.95),(17,78,.64),(17+2*t3,79,.32),(18,75,1.9),(20,77,.95),(21,75,.64),(21+2*t3,73,.32),(22,68,1.9),(24,68,.64),(24+2*t3,71,.32),(25,74,.64),(25+2*t3,77,.32),(26,80,1.9),(28,79,.95),(29,77,.64),(29+2*t3,74,.32),(30,71,.95),(31,67,.95)]
NB=[(0,72,.95),(1,75,.64),(1+2*t3,77,.32),(2,80,1.9),(4,82,.95),(5,80,.64),(5+2*t3,77,.32),(6,74,1.9),(8,75,.95),(9,79,.64),(9+2*t3,82,.32),(10,84,1.9),(12,84,.64),(12+2*t3,82,.32),(13,79,.95),(14,75,1.9),(16,77,.95),(17,80,.64),(17+2*t3,82,.32),(18,84,1.9),(20,85,.95),(21,84,.64),(21+2*t3,80,.32),(22,77,1.9),(24,79,.95),(25,77,.64),(25+2*t3,74,.32),(26,71,1.9),(28,74,.64),(28+2*t3,77,.32),(29,79,.95),(30,83,1.9)]
def build(secs,target):   # secs：每 8 小节一段 (和弦, 旋律, 样子)  样子：a 主题 b 答句 low 低音变奏 top 高潮 x 最后关头
    T={};mel={k:[] for k in 'vln hn pno tp lo'.split()};N={k:[] for k in 'gal hi org bs gu cho pad st dr bd bell tom run'.split()}
    for s,(CH,M,k) in enumerate(secs):
        O=s*32;big=k in('top','x')
        for b,n,d in M:
            o=O+b
            if k=='low':
                mel['lo'].append((o,n-24,d,116));mel['hn'].append((o,n-12,d,104))
                if b>=16:mel['vln'].append((o,[n],d,108))
                mel['pno'].append((o,[n,n+12],d,104))
            else:
                mel['vln'].append((o,[n,n+12] if n<82 else [n-12,n],d,120));mel['hn'].append((o,n-12,d,120));mel['pno'].append((o,[n+12,n+24] if n<80 else [n,n+12],d,112))
                if big:mel['tp'].append((o,n if n<=80 else n-12,d,116))
        for i,(r,c) in enumerate(CH):
            o=O+i*4;R=r+12;soft=k=='low' and i<4;last8=i==7;hi=k!='a' and not soft or i>=4 and not soft
            for q in range(12):
                N['gal'].append((o+q*t3,R+(0 if q%3!=1 else (12 if q%6==1 else 7)),.24,(120 if q%3==0 else 92)-(8 if soft else 0)))
                if hi:N['hi'].append((o+q*t3,c[[0,1,2,1][q%4]]+12,.24,108 if q%3==0 else 86))
            for q in range(4):
                N['bs']+=[(o+q,r if r>=31 else r+12,.6,122),(o+q+2*t3,r if r>=31 else r+12,.3,104)]
                if not soft:N['gu']+=[(o+q,[R,R+7],.5,120),(o+q+t3,[R,R+7],.18,104),(o+q+2*t3,[R,R+7],.25,110)]
            if k!='low':N['org']+=[(o,[r,R]+c,1.9,112),(o+2,[r,R]+c,1.9,108)]
            else:N['org'].append((o,[r,R]+c,3.9,96))
            if k in('a','b'):N['cho']+=[(o+x,c,d,120) for x,d in (((0,.9),(1+2*t3,.3),(2,1.8)) if i%2==0 else ((0,.9),(1,.9),(2,.6),(2+2*t3,.3),(3,.9)))]
            else:N['pad'].append((o,c+[c[0]+12] if big else c,3.9,118 if big else 98))
            if not soft:N['st']+=[(o+x,[r+12,r+19,r+24],.3,118) for x in ((0,1+2*t3,2) if i%2==0 else (0,1,2,2+2*t3,3))]
            if i%2==0 or big:N['bell'].append((o,[r+24,r+36],3.5,116))
            N['bd']+=[(o+x,36,1,v) for x,v in ((0,127),(1+2*t3,104),(2,116))]
            if soft:   # 低音变奏前半：大鼓和通鼓一问一答，镲收掉
                N['tom']+=[(o+q*t3,[43,45,43,41,45,43,48,45,43,41,43,45][q],.3,(112 if q%3==0 else 78)) for q in range(12)]
                N['dr']+=[(o+q*t3,36,.2,116) for q in (0,2,6,8)]+[(o+3*t3*3,38,.2,112),(o+1,37,.2,84)]
            else:
                for q in range(12):
                    if last8 and q>=6:
                        N['dr'].append((o+q*t3,[38,48,47,38,45,43][q-6],.3,110+q));N['dr'].append((o+q*t3,36,.2,112));continue
                    if i==3 and q>=9 and s%2:N['dr'].append((o+q*t3,[48,45,43][q-9],.3,112));continue
                    if q%3!=1 or i>=6 or big and i%2:N['dr'].append((o+q*t3,36,.2,122 if q%6==0 else 104))
                    if q in(3,9):N['dr'].append((o+q*t3,38,.2,124))
                    if q%3==0:N['dr'].append((o+q*t3,51 if (i>=4 or k!='a') else 42,.2,98))
                    elif q%3==2:N['dr'].append((o+q*t3,46 if (i>=4 or big) else 42,.2,74))
            if i%(1 if k=='x' and i in(0,4,6) else 4 if not big else 2)==0 and not (soft and i):N['dr'].append((o,49 if i%4==0 else 57,3,118))
        if big:   # 弦乐往上冲的跑动，每 4 小节末尾一次
            for e,base in ((12,[62,63,65,67,68,71,72,74,75,77,79,80]),(28,[59,60,62,63,65,67,68,71,72,74,77,79])):N['run']+=[(O+e+2+q/6,base[q]+12,.16,92+q*3) for q in range(12)]
    T['vln']=dict(mel=1,n=mel['vln'],p=48,b=20,lay=[(48,25,.8),(48,30,.6)],db=-17,pan=-.15,hall=.28,eq=[(2600,3,.8)])
    T['hn']=dict(mel=1,n=mel['hn'],p=61,lay=[(60,0,.9),(57,0,.5)],db=-18.5,pan=.15,hall=.28,eq=[(1500,3,.8)])
    T['pno']=dict(mel=1,n=mel['pno'],p=1,db=-23,pan=.25,hall=.25)
    T['tp']=dict(mel=1,n=mel['tp'],p=56,lay=[(61,8,.6)],db=-21.5,pan=.2,hall=.3)
    T['lo']=dict(mel=1,n=mel['lo'],p=48,b=40,lay=[(57,0,.7),(48,30,.6),(42,0,.5)],db=-17.5,pan=-.05,hall=.28,eq=[(1500,5,.8)])
    T['gal']=dict(n=N['gal'],p=48,b=40,lay=[(48,30,.8),(45,40,.5)],db=-19,pan=-.3,room=.25,hall=.1,eq=[(1900,5,.8)])
    T['hi']=dict(n=N['hi'],p=48,b=25,lay=[(48,20,.6)],db=-23,pan=.5,room=.25,hall=.15,eq=[(3200,3,.8)])
    T['run']=dict(n=N['run'],p=48,b=20,lay=[(48,25,.7)],db=-23,pan=-.4,room=.25,hall=.3)
    T['org']=dict(n=N['org'],p=19,lay=[(18,0,.35),(19,8,.6)],db=-22,hall=.3,w=1.4)
    T['bs']=dict(n=N['bs'],p=34,db=-19.5,drive=2.2,lp=3000)
    T['gL']=dict(n=N['gu'],p=28,db=-24.5,amp=40,pan=-.75,w=0,room=.15);T['gR']=dict(n=N['gu'],p=28,seed=6,hum=.01,db=-24.5,amp=36,pan=.75,w=0,room=.15)
    T['cho']=dict(n=N['cho'],p=52,lay=[(52,0,.7)],db=-19.5,hall=.4,w=1.3,eq=[(1800,4,.8)])
    T['pad']=dict(n=N['pad'],p=52,lay=[(53,0,.4)],db=-20.5,hall=.45,w=1.3,eq=[(1800,4,.8)])
    T['st']=dict(n=N['st'],p=57,lay=[(58,0,.6),(61,0,.6)],db=-22,pan=.2,hall=.3)
    T['dr']=dict(n=N['dr'],p=16,drum=True,lay=[(48,0,.6)],db=-15,room=.3,hall=.1,drive=1.5,eq=[(65,3,1),(350,-3,1),(4500,3,.8)],hum=.003)
    T['tom']=dict(n=N['tom'],p=116,lay=[(117,8,.8)],db=-19,room=.35,hall=.2,drive=1.6,eq=[(2200,5,.8)],w=1.4)
    T['bd']=dict(n=N['bd'],p=116,b=8,lay=[(116,0,.8)],db=-18,hall=.3,drive=1.8,eq=[(1900,4,.8)])
    T['bell']=dict(n=N['bell'],p=14,b=8,db=-26,hall=.5)
    n=len(secs)*32;D=n*B+4.5;fx=fxbus(D)
    for s,(_,_,k) in enumerate(secs):
        put(fx,CINE(.9),s*32*B,.45 if s%2==0 or k in('top','x') else .3);put(fx,boom(105,36,1.1),s*32*B,.4);put(fx,thunder(1.8,24+s),(s*32+16)*B,.14);put(fx,fire(1.8,40+s),(s*32+32)*B,.10,True)
    return T,n,[(fx,.2)],target,None
def fight():return build([(FA,NA,'a'),(FB,NB,'b'),(FA,NA,'low'),(FB,NB,'top')],-14.4)
def last():return build([(FA,NA,'x'),(FB,NB,'x')],-13.9)
def run(k):
    T,n,ex,tg,env=dict(menu=menu,fight=fight,last=last)[k]();L_=round(n*B*SR);D=n*B+4.5;x=mix({a:t for a,t in T.items() if t['n']},bpm,D,ex)
    y=x[:L_].copy();t=x[L_:];y[:len(t)]+=t                    # 余音绕回开头
    if env:y*=(10**(env(np.arange(L_)/SR/B)/20))[:,None]
    z=master(np.concatenate([y,y,y]),tg)[L_:2*L_];np.save(OUT+k+'.npy',z.astype('f4'));save(z,OUT+k+'.wav');print(k,round(L_/SR,2),'秒',round(lufs(z),1),flush=True)
if __name__=='__main__':os.makedirs(OUT,exist_ok=True);run(sys.argv[1])
