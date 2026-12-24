# 第三个角色十三招技能“自己的声音”（dt_*）：python3 make_sfx_dark_skill.py → 同目录 dt_*.mp3（build.py 会一起打包）。要 numpy、scipy、ffmpeg、fluidsynth
# 名字：招式 + o 起手 / m（n）中间 / t 打中以后；k1f1～4 是瞬影连斩每闪一次的那一下。什么时候放见 03l_dark.js 的 dkSnd 和 03_combat.js 里的 p.dt
# 主声音（charge、heavy、打击声）一点不碰，这些只在起手和空隙里，打中那一下让到没有
# 底料都是录音：sonic-pi-samples（CC0，apt 装 sonic-pi-samples）、仓库里的 CC0 录音（../sfx_ui/block）、FluidR3_GM（MIT，apt 装 fluid-soundfont-gm）
import os
__file__=os.path.abspath(__file__);_s=open(os.path.join(os.path.dirname(__file__),'make_sfx_dark_ult.py')).read();exec(_s[:_s.index('# ---- 零件')]);O={}   # 剪录音的工具和奥义那份共用
def sheath(v,up=1.):   # 刀擦着鞘口出来：刮瓜的细齿 + 镲边 + 一点钢的余音（钟的高音部分）
    x=glide(hpf(GUI,1500),1.25*up,2.1*up,.05)[:int(.09*SR)];m=M(.3);m.a(shape(x,[(0,-14),(.8,0),(1,-20)]),0,.7,-.4).a(panmove(shape(L('drum_cymbal_closed',1.25*up+.05*v,hp=3500,d=.1),[(0,-8),(.5,0),(1,-25)]),-.6,.4),.02,.8)
    m.a(dec(L('perc_bell2',2.6*up+.1*v,hp=2500,d=.24),.07),.045,.4,.2);return m.b
OT,MT,TT=-21.5,-25,-24.5
def P(k,x,tg,b=.05,a=.003,hp=120):x=fade(hpf(x,hp),a,b);O[k]=(x*10**((tg-band(x))/20),b)
cut_=lambda x,d:x[:int(d*SR)]
door=lambda r,d,**q:L('perc_door',r,d=d,fo=d*.6,**q)
def creak(d,seed,r0,r1,n0,n1,hp=250,src=None):   # 绷紧、卡着动：一粒粒的“嘎”，越来越密
    R=RN(seed);m=M(d+.1);S=[L('perc_door',1.,skip=.35,d=.5),GUI,L('vinyl_scratch',1.,skip=0)] if src is None else src;t=0
    while t<d:
        u=t/d;x=G_(S[R.integers(len(S))],(r0+(r1-r0)*u)*R.uniform(.92,1.08),.05,hp);m.a(x,t,.45+.55*u,R.uniform(-.5,.5));t+=1/(n0+(n1-n0)*u)*R.uniform(.8,1.2)
    return cut_(m.b,d+.05)
def swish(r0,r1,d,hp=500,p0=-.7,p1=.7,src='ambi_swoosh'):
    x=glide(L(src,1.,hp=hp,skip=0),r0,r1,d*.6);c=int(np.argmax(np.convolve(np.abs(x).mean(1),np.ones(1500),'same')));h=int(d/2*SR);x=x[max(0,c-h):c+h];return panmove(nm(x)*np.hanning(len(x))[:,None],p0,p1)
SEA=GM(122,[(52,127,0,3)],2.4)
# 1 隔空斩：刀尖在空中拉出一条细线 → 口子一丝丝裂开，越裂越快 → 布一样的碎边抖两下
m=M(.3);x=glide(hpf(GUI,2200),1.1,2.4,.12);m.a(shape(cut_(x,.2),[(0,-16),(.7,0),(1,-14)]),0,.8,-.3).a(dec(L('perc_bell2',3.1,hp=4000,d=.28),.09),.1,.5,.3);P('s1o',m.b,OT)
R=RN(601);m=M(.42);t=0
while t<.34:u=t/.34;m.a(shape(scr(.9+.7*u,.05,900,.02),[(0,-8),(.4,0),(1,-20)]),t,.35+.65*u,-.6+1.2*u);t+=.075-.05*u
P('s1m',m.b,MT);m=M(.6);m.a(scr(1.2,.12,900),0,.9,-.4).a(scr(1.45,.1,1200),.13,.6,.4).a(glass(.4,12,602,(1.2,2.6)),.06,.5);P('s1t',m.b,TT)
# 2 千刃：一把接一把出鞘 → 刀一圈圈定住，叮叮叮越来越快 → 碎刀片哗啦掉一地
m=M(.42)
for i,t in enumerate((0,.055,.1,.14)):m.a(sheath(i%2,1.+.12*i),t,.6+.13*i,(-.7,.6,-.3,.4)[i])
P('s2o',cut_(m.b,.36),OT);m=M(.42);t=0;i=0
while t<.33:m.a(dec(G_(SHUT if i%3 else TRI,1.05+.07*i,.09,2500),.03),t,.6+.04*i,.9*np.sin(i*1.9));t+=.055-.0022*i;i+=1
P('s2m',m.b,MT);P('s2t',glass(.75,46,611,(.8,2.3),1.5),TT,.15)
# 3 地刺：一掌按进地里 → 有东西在地下拱过去，石子一路跳 → 刺长出来，木头一样嘎嘎往上撑
m=M(.32);m.a(door(.8,.2,hp=120),0,1.).a(rocks(.2,6,620,(1.1,1.8),.03,1.,500),0,.6).a(cracks(.12,5,621,.9,.6,350,1.,.6,(4,2),.7,.3,(.02,.04)),.01,.6);P('d1o',m.b,OT)
d=.27;m=M(.36);x=nm(F(F(SEA,'highpass',150),'lowpass',900))[:int(d*SR)];m.a(panmove(shape(x,[(0,-12),(.7,0),(1,-8)]),-.8,.6),0,.7);R=RN(622)
for i in range(9):u=i/8;m.a(G_(L('elec_wood',1.),.9+.5*R.random(),.05,400),u*d,.4+.5*u,-.8+1.5*u)
P('d1m',m.b,MT);P('d1t',creak(.36,623,.75,1.5,26,60,300,[L('perc_door',1.,skip=.35,d=.5),L('elec_wood',1.)]),TT)
# 4 影抓：皮筋一样弹出去 → 一圈圈缠紧，绳子勒得吱吱响 → 松开，湿墨摊在地上
CU=GM(0,[(79,120,0,.5)],.55,True)
m=M(.28);x=glide(hpf(CU,250),.7,1.9,.07);m.a(shape(cut_(x,.16),[(0,-8),(.6,0),(1,-16)]),0,.7).a(scr(1.1,.12,500),.02,.8,.3);P('d3o',m.b,OT)
P('d3m',creak(.3,630,.7,1.35,22,48,350,[GUI,L('vinyl_scratch',1.,skip=0)]),MT)
m=M(.42);m.a(scr(.7,.12,300),0,1.).a(lpf(scr(.9,.09,300),2200),.09,.6,-.5).a(lpf(scr(1.05,.08,300),2600),.16,.4,.5).a(rocks(.25,4,631,(1.6,2.3),.1,1.,900),0,.3);P('d3t',m.b,TT)
# 5 挡反：斗篷一样的影子哗地竖起来 → 对方的力道被吸进去，倒着往里收 → 大刀绕一圈的风
CL=lambda r,d,hp=500:L('perc_swash',r,hp=hp,d=d,fo=d*.6)
m=M(.3);m.a(CL(.8,.18,350),0,1.,-.4).a(CL(1.05,.14,500),.07,.8,.3).a(CL(1.3,.1,700),.13,.5,-.1);P('d2o',m.b,OT-1)
x=REVC[int((1.02-.24)*SR):int(1.02*SR)];P('d2m',shape(hpf(x,700),[(0,-22),(.6,-8),(1,0)]),MT-1,.004);P('d2t',swish(.85,1.25,.38,450,-1,1),TT)
# 6 空中坠斩：一声往下掉的哨风 → 墨像瀑布冲下来 → 地砖裂开，石头弹起来
m=M(.3);m.a(shape(glide(L('perc_swoosh',1.,hp=900,skip=0),2.1,.8,.12)[:int(.22*SR)],[(0,-12),(.5,0),(1,-14)]),0,1.);P('a2o',m.b,OT)
x=nm(hpf(SEA,500))[:int(.24*SR)];P('a2m',shape(rs(x,1.25),[(0,-14),(.3,0),(1,-12)]),MT);m=M(.6);m.a(cracks(.14,9,650,.95,.6,300,.8,.9,(4,2,5),1.,.5,(.02,.06)),0,.9).a(rocks(.42,9,651,(.8,1.5),.06,1.2,300),0,.8);P('a2t',m.b,TT,.12)
# 7 瞬影连斩：吸一口气人就没了 → 每闪一次，左右交替一声很短的“噗” → 五道口子接连炸开
def puff(r,p,s):x=rev(G_(L('perc_swash',1.,hp=600),r,.07,600,.05));return panmove(x,p,-p)
m=M(.24);m.a(puff(1.2,-.8,0),0,.7).a(puff(1.5,.8,1),.05,.9).a(puff(1.8,-.6,2),.09,1.);P('k1o',m.b,OT)
for i in range(4):P(f'k1f{i+1}',puff(1.3+.22*i,(-.9,.9)[i%2],i),MT+.6*i,.01)
m=M(.7)
for i in range(5):m.a(cracks(.03,4,670+i,2.1-.2*i,1.5-.15*i,1000,1.,.5,(0,1),1.,.5,(.01,.03)),i*.048,.7+.07*i,(-.8,.8,-.4,.5,0)[i])
m.a(glass(.35,14,676,(1.,2.4)),.22,.5);P('k1t',m.b,TT)
# 8 背身斩：很重的大刀被拖起来，铁在地上刮 → 斩完，整把刀长长地嗡
m=M(.34);x=glide(hpf(L('drum_cymbal_hard',1.,d=1.),500),.38,.62,.2)[:int(.27*SR)];m.a(shape(x,[(0,-14),(.8,0),(1,-18)]),0,.8,-.4).a(creak(.24,680,.55,.8,30,46,300,[GUI]),0,.8);P('k2o',m.b,OT)
x=L('perc_bell',.62,hp=180,d=1.1,fo=.7);t=np.arange(len(x))/SR;P('k2t',dec(x,.38)*(.7+.3*np.sin(2*np.pi*7*t))[:,None],TT,.4)
# 9 影牢：一滴很深的墨掉下去 → 铁链一圈圈绕上来 → 越收越紧 → 笼子散架，铁条掉一地
m=M(.4);m.a(glide(L('tabla_ghe8',1.3,d=.35,fo=.25),1.5,.75,.05),0,1.).a(L('tabla_tun1',1.5,d=.3,fo=.25,hp=200),.015,.6);P('k3o',m.b,OT,.12)
def chain(d,seed,n0,n1,r=(.9,1.5)):
    R=RN(seed);m=M(d+.1);t=0;S=[L('sfx_ui/block',1.,hp=1200,d=.1),SHUT,L('perc_till',1.,hp=1200,d=.08)]
    while t<d:u=t/d;m.a(G_(S[R.integers(3)],R.uniform(*r),.035,1100),t,R.uniform(.35,1)*(.5+.5*u),.9*np.sin(u*9));t+=R.uniform(.7,1.3)/(n0+(n1-n0)*u)
    return m.b
P('k3m',chain(.25,690,26,44),MT);P('k3n',creak(.42,691,.6,1.3,16,48,300,[L('perc_door',1.,skip=.35,d=.5),GUI]),MT)
m=M(.7);m.a(chain(.45,692,46,12,(.7,1.2)),0,1.).a(rocks(.45,7,693,(1.2,1.9),.08,1.,600),0,.5);P('k3t',m.b,TT,.12)
# 10 刀浪：刀口贴水划开 → 一道浪卷过去 → 浪打碎，水花落下
m=M(.26);m.a(shape(swish(1.5,2.1,.2,1100,-.8,.4,'perc_swoosh'),[(0,0),(1,0)]),0,.9).a(cut_(shape(rs(hpf(SEA,1500),1.5),[(0,-20),(.06,0),(1,-20)]),.18),0,.5);P('kd1o',m.b,OT)
d=.34;x=nm(hpf(SEA,300))[int(.3*SR):int((.3+d*1.1)*SR)];P('kd1m',panmove(shape(rs(x,1.1),[(0,-20),(.75,0),(1,-10)]),-.9,.8),MT,.03)
R=RN(702);m=M(.6);m.a(shape(nm(hpf(SEA,900))[:int(.5*SR)],[(0,-6),(.1,0),(1,-34)]),0,.9)
for i in range(11):m.a(G_(L('tabla_ke1',1.),R.uniform(1.4,2.6),.03,900),.1+.4*R.random()**1.3,R.uniform(.2,.7),R.uniform(-.9,.9))
P('kd1t',m.b,TT,.1)
# 11 影遁：人化成一口气 → 影子贴着地绕到背后，只听见布角扑动，从左到右 → 背后一刀，衣服裂开
m=M(.3);m.a(shape(glide(L('ambi_swoosh',1.,hp=700,skip=.35),1.5,.9,.1)[:int(.24*SR)],[(0,-12),(.3,0),(1,-22)]),0,1.);P('kd2o',m.b,OT-.5)
m=M(.32)
for i in range(6):m.a(CL(1.25+.08*i,.055,900),i*.045,.5+.1*i,-.9+.36*i)
P('kd2m',m.b,MT);m=M(.4);m.a(shape(scr(.95,.2,600),[(0,-3),(.3,0),(1,-14)]),0,1.,.4).a(swish(1.2,.8,.24,700,.8,-.6),.05,.5);P('kd2t',m.b,TT)
# 12 黑月坠：大刀在头顶画一整圈，风绕着人转 → 月亮沉下来，一声往下弯的钟 → 一圈碎石同时落
m=M(.34);m.a(swish(.9,1.3,.17,450,-1,1),0,.9).a(swish(1.2,1.7,.15,600,1,-1),.12,1.);P('ka2o',m.b,OT)
P('ka2m',shape(cut_(glide(L('perc_bell2',1.,hp=250,d=.7),1.15,.6,.14),.27),[(0,-10),(.3,0),(1,-12)]),MT-.5,.03);m=M(.8);m.a(rocks(.55,18,720,(.55,1.1),.0,.9,220),0,1.).a(cracks(.2,8,721,.7,.5,250,.8,1.,(4,2),1.,.5,(.03,.07)),0,.6);P('ka2t',m.b,TT,.15)
# 13 双手影抓：左一下右一下弹出去 → 两边拉扯 → 从中间撕成两半
m=M(.34);y=shape(cut_(glide(hpf(CU,200),.42,1.05,.06),.13),[(0,-8),(.6,0),(1,-16)]);m.a(y,0,.8,-.9).a(scr(.72,.11,350),.015,.7,-.9).a(rs(y,1.18),.085,.75,.9).a(scr(.88,.11,400),.1,.75,.9);P('kd3o',m.b,OT)
a=creak(.13,730,.6,1.,30,50,300);b=creak(.13,731,.75,1.3,34,60,300);m=M(.36);m.a(panmove(a,-.9,-.9),0,.9).a(panmove(b,.9,.9),.14,1.);P('kd3m',m.b,MT);x=scr(.6,.3,350);m=M(.5);m.a(panmove(x,0,-1),0,.9).a(panmove(rs(x,1.12),0,1),.012,.9).a(lpf(scr(.8,.1,300),2400),.27,.5);P('kd3t',m.b,TT)
_B={'48k':'d1m d1o d1t d2o d2t d3t k2t k3o ka2o ka2t kd2o kd3t','64k':'a2t d2m d3m d3o k2o kd1t kd2m kd2t kd3o','128k':'k3m s2m s2o s2t'}   # 每一段用刚好听不出差别的码率（频段误差平均不到 1.4 分贝），高音多的给高一点
BR=lambda k:next((b for b,v in _B.items() if k in v.split()),'80k')
if __name__=='__main__':
    wav=len(sys.argv)>1   # 加一个参数：原样存 wav 到那个文件夹，拿来对比
    for k,(x,b) in O.items():
        out=['-c:a','pcm_s16le',f'{sys.argv[1]}/{k}.wav'] if wav else ['-b:a',BR(k),'-map_metadata','-1','-id3v2_version','0','-write_xing','0',f'{HERE}/dt_{k}0.mp3']
        subprocess.run(['ffmpeg','-v','error','-y','-f','f64le','-ac','2','-ar',str(SR),'-i','-']+out,input=(x if wav else np.concatenate([x,Z(.03)])).tobytes())
