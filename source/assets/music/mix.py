from ml import *
SP='/usr/share/sonic-pi/samples/'
HALL=hall(2.9,5200,5);ROOM=hall(1.3,7000,8,.01)
# 一轨 = dict(n=音符,p=音色,b=音色组,db=电平,pan=左右,w=宽度,hall=大厅量,room=房间量,hp/lp=滤波,eq=[(频率,分贝,q)],drive=压厚,cc=表情,drum,lay=[(音色,组,比例)]叠层)
def mix(T,bpm,sec,extra=None):
    J={}
    for k,t in T.items():
        if not t['n']:continue
        for i,(p,b,g) in enumerate([(t['p'],t.get('b',0),1.)]+t.get('lay',[])):
            J[(k,i)]=((t['n'] if not i or 'tr' not in t else [(a,[m+t['tr'] for m in (n if isinstance(n,(list,tuple)) else [n])],d,v) for a,n,d,v in t['n']],p,bpm,sec),dict(bank=b,sf=t.get('sf',SF),seed=11*i+len(k)+t.get('seed',0),hum=t.get('hum',.006)+.004*i,cc=t.get('cc'),bend=t.get('bend'),drum=t.get('drum',False)))
    R=allplay(J);dry=np.zeros((int(sec*SR),2));H=dry.copy();M=dry.copy();me=dry.copy();ot=dry.copy();tab=[]
    for k,t in T.items():
        if not t['n']:continue
        ls=[(1.)]+[g for _,_,g in t.get('lay',[])];x=sum(R[(k,i)]/(rms(R[(k,i)])+1e-9)*g for i,g in enumerate(ls))*.1
        if t.get('amp'):x=np.stack([amp(x,t['amp'])]*2,1)
        if 'hp' in t:x=F(x,'highpass',t['hp'])
        if 'lp' in t:x=F(x,'lowpass',t['lp'])
        for e in t.get('eq',[]):x=peq(x,*e)
        if 'drive' in t:x=np.tanh(L(x,-14)*t['drive'])
        x=L(x,t['db']);x=wide(x,t.get('pan',0),t.get('w',1.));dry+=x;(me if t.get('mel') else ot).__iadd__(x);tab.append((k,round(phone(x)+60)));H+=x*t.get('hall',0);M+=x*t.get('room',0)
    print('旋律比伴奏(500Hz以上)',round(phone(me)-phone(ot),1),'dB |',' '.join(f'{a}:{b}' for a,b in sorted(tab,key=lambda q:-q[1])),flush=True)
    if extra:
        for x,h in extra:dry[:len(x)]+=x[:len(dry)];H[:len(x)]+=x[:len(dry)]*h
    return dry+rev(H,HALL)*.9+rev(M,ROOM)*.7
def swell(a,b,lo=40,hi=120,n=10,p=1.6):return [(a+(b-a)*i/n,lo+(hi-lo)*(i/n)**p) for i in range(n+1)]
def arc(a,d,lo=70,hi=118,n=8):return [(a+d*i/n,lo+(hi-lo)*np.sin(np.pi*min(1,(i/n)*.62+.12))) for i in range(n+1)]
def fxbus(sec):return np.zeros((int(sec*SR),2))
def fire(d=1.6,seed=1):   # 一股火从左边烧上来
    R=np.random.default_rng(seed);n=int(d*SR);t=np.arange(n)/n;w=R.standard_normal((n,2));fl=np.repeat(R.random(int(d*28)+2),SR//28)[:n];fl=np.convolve(fl,np.ones(900)/900,'same');y=F(w,'lowpass',900)*1.6+F(F(w,'highpass',900),'lowpass',5200)*.55;y*=((t**2.2)*(1-t)**.5*2.6*(.55+.7*fl))[:,None];return wide(y/np.abs(y).max(),-.55)
def thunder(d=2.2,seed=2):   # 右边劈一道电：先裂、后滚
    R=np.random.default_rng(seed);n=int(d*SR);t=np.arange(n)/SR;w=R.standard_normal((n,2));c=np.zeros(n)
    for q in np.concatenate([[0],np.cumsum(R.exponential(.022,9))]):c+=np.where(t>=q,np.exp(-(t-q)*70),0)*R.uniform(.4,1)
    y=F(w,'highpass',1200)*c[:,None]*.7+F(w,'lowpass',240)*(np.minimum(1,t/.05)*np.exp(-t*2.1)*(.6+.4*np.sin(t*23+np.sin(t*9)*3)))[:,None]*2.6;return wide(y/np.abs(y).max(),.5)
CINE=lambda r=1.:smp(SP+'misc_cineboom.flac',r)
def ramp(B,D):   # 开头轻一点，第三段最满
    t=np.arange(int(D*SR))/SR/B;return 10**(np.interp(t,[0,7,8,15,16,D/B],[-3.2,-2.2,-1.8,-.6,0,0])/20)[:,None]
