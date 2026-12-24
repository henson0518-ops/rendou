# 音乐底层：MuseScore_General（MIT / CC0 / PD 真乐器采样）+ 自己写的混响、音箱、母带
import sys,os,random,subprocess,numpy as np,mido
from concurrent.futures import ThreadPoolExecutor
sys.path.insert(0,os.path.dirname(__file__))
from lib import F,peq,pan,SR,amp
SF='/usr/share/sounds/sf3/MuseScore_General_Full.sf3';FL='/usr/share/sounds/sf2/FluidR3_GM.sf2'
def midi(notes,prog,bank,bpm,f,seed=1,hum=.006,cc=None,drum=False,bend=None):
    """notes [(拍,音|[音],长,力度)]；cc [(拍,值)] 表情；bend [(拍,-1..1)] 弯音（满格 2 个半音）"""
    R=random.Random(seed);T=960;ev=[]
    for b,n,d,v in notes:
        o=max(0,b+R.gauss(0,hum)*bpm/60);v=int(max(1,min(127,v+R.gauss(0,3))))
        for q,m in enumerate(n if isinstance(n,(list,tuple)) else [n]):ev+= [(o+q*.004,2,m,v),(o+max(.05,d),0,m,0)]
    for b,v in cc or []:ev.append((b,1,11,int(max(0,min(127,v)))));ev.append((b,1,2,int(max(0,min(127,v)))))
    for b,v in bend or []:ev.append((b,3,0,int(max(-1,min(1,v))*8191)))
    ev.sort(key=lambda e:(e[0],e[1]));mf=mido.MidiFile(ticks_per_beat=T);t=mido.MidiTrack();mf.tracks.append(t);ch=9 if drum else 0
    t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)));t.append(mido.Message('control_change',channel=ch,control=0,value=0 if drum else bank))
    t.append(mido.Message('program_change',channel=ch,program=prog));last=0
    for b,k,a,v in ev:
        x=int(b*T);dt=max(0,x-last);last=max(x,last)
        t.append(mido.Message('note_on',channel=ch,note=a,velocity=v,time=dt) if k==2 else mido.Message('note_off',channel=ch,note=a,velocity=0,time=dt) if k==0 else mido.Message('control_change',channel=ch,control=a,value=v,time=dt) if k==1 else mido.Message('pitchwheel',channel=ch,pitch=v,time=dt))
    mf.save(f)
def play(notes,prog,bpm,sec,bank=0,sf=SF,gain=.5,**k):
    f=f'/tmp/ml_{os.getpid()}_{random.randrange(1<<40)}'
    midi(notes,prog,bank,bpm,f+'.mid',**k)
    r=subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-o','synth.dynamic-sample-loading=1','-o','synth.polyphony=512','-o','synth.midi-bank-select=gs' if k.get('drum') else 'synth.midi-bank-select=mma' if False else 'synth.midi-bank-select=gs','-g',str(gain),'-r',str(SR),'-O','float','-T','raw','-F',f+'.raw',sf,f+'.mid'],capture_output=True,text=True)
    x=np.fromfile(f+'.raw','<f4').reshape(-1,2).astype(float) if os.path.exists(f+'.raw') else None
    if x is None:raise Exception(r.stderr[-600:])
    n=int(sec*SR);y=np.zeros((n,2));y[:min(n,len(x))]=x[:n];os.remove(f+'.mid');os.remove(f+'.raw');return y
def allplay(J,w=4):
    with ThreadPoolExecutor(w) as ex:
        R={k:ex.submit(play,*a[0],**a[1]) for k,a in J.items()};return {k:v.result() for k,v in R.items()}
def hall(sec=2.6,dark=5200,seed=5,pre=.022):   # 大厅：几下早反射 + 越来越暗的尾巴
    R=np.random.default_rng(seed);n=int(sec*1.1*SR);t=np.arange(n)/SR;w=R.standard_normal((n,2))
    a=F(w,'lowpass',dark)*np.exp(-t*6.9/(sec*.55))[:,None];b=F(w,'lowpass',1700)*np.exp(-t*6.9/sec)[:,None]*1.5;h=a+b;h*=np.minimum(1,t/.03)[:,None]**.7;h=F(h,'highpass',150)
    for i in range(14):
        d=int((.008+.07*R.random())*SR);h[d,R.integers(0,2)]+=R.choice([-1,1])*(1-d/SR/.09)*np.abs(h).max()*1.6
    h=np.concatenate([np.zeros((int(pre*SR),2)),h]);return h/np.sqrt((h**2).sum(0).mean())
def rms(x):
    c=np.concatenate([[0],np.cumsum((x**2).mean(1))]);e=np.sqrt(np.maximum(0,c[4410:]-c[:-4410])/4410)[::64];m=e>e.max()*.2;return np.sqrt((e[m]**2).mean())
def L(x,db):return x*(10**(db/20)/(rms(x)+1e-9))
def wide(x,p,w=1.):   # 摆到左右某个位置，同时保留一点原本的宽度
    m=x.mean(1);s=(x[:,0]-x[:,1])/2*w;return pan(m,p)*1.2+np.stack([s,-s],1)
from scipy.signal import oaconvolve
def rev(x,h):return np.stack([oaconvolve(x[:,c],h[:,c])[:len(x)] for c in (0,1)],1)
def comp(x,thr=-16,ratio=2,at=.02,rel=.18):   # 每 128 个采样算一次
    k=np.abs(x).max(1);h=128;k=k[:len(k)//h*h].reshape(-1,h).max(1);a,r=np.exp(-h/(at*SR)),np.exp(-h/(rel*SR));o=np.empty_like(k);v=0.
    for i,q in enumerate(k):c=a if q>v else r;v=v*c+q*(1-c);o[i]=v
    d=20*np.log10(o+1e-7);g=np.where(d>thr,(thr-d)*(1-1/ratio),0);return x*(10**(np.interp(np.arange(len(x)),np.arange(len(g))*h,g)/20))[:,None]
def smp(f,rate=1.):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-af',f'asetrate={int(44100*rate)},aresample={SR}','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float);return x/np.abs(x).max()
def put(o,x,t,g=1.,r=False):   # r：声音的结尾对着 t
    i=int(t*SR)-(len(x) if r else 0);a=max(0,-i);i=max(0,i);k=min(len(x)-a,len(o)-i)
    if k>0:o[i:i+k]+=x[a:a+k]*g
def boom(f0=95,f1=34,d=1.6,drive=2.2):   # 大鼓底下那一记低频
    t=np.arange(int(d*SR))/SR;f=f1+(f0-f1)*np.exp(-t*16);y=np.sin(2*np.pi*np.cumsum(f)/SR)*np.exp(-t*3.4/d*1.6);y=np.tanh(y*drive)/np.tanh(drive);y*=np.minimum(1,t/.002);return np.stack([y,y],1)
def lufs(x):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-f','f32le','-ac','2','-ar',str(SR),'-i','-','-af','ebur128=framelog=quiet','-f','null','-'],input=x.astype('<f4').tobytes(),capture_output=True).stderr.decode();return float(o.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def master(x,target,air=1.5):
    x=F(x,'highpass',30);x=peq(x,260,-1.5,.8);x=peq(x,3200,1,.7);x=peq(x,9500,air,.6);x=comp(x/np.abs(x).max(),-13,2,.025,.18);g=target-lufs(x)
    for _ in range(4):
        y=x*10**(g/20);a=np.abs(y);y=np.where(a>.72,np.sign(y)*(.72+.24*np.tanh((a-.72)/.24)),y);g+=target-lufs(y)
    return y
def save(x,f):subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',f],input=x.astype('<f4').tobytes(),check=True)
def phone(x):y=F(x,'highpass',500,4);return 20*np.log10(rms(y)+1e-9)
