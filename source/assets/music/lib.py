# 用 FluidR3 GM（MIT）采样 + 自己写的音箱 / 混响 / 母带，离线做音乐
import mido, subprocess, numpy as np, os, random
from scipy.signal import butter, sosfilt, fftconvolve, iirpeak, lfilter
SR=44100; SF='/usr/share/sounds/sf2/FluidR3_GM.sf2'
def render(notes, prog, bpm, bars_sec, drum=False, name='x', gain=.6, bends=None, seed=1, hum=.004, bank=0):
    """notes: [(拍, 音, 长(拍), 力度)]；返回 [n,2]"""
    R=random.Random(seed); T=480; ev=[]
    for b,n,d,v in notes:
        o=max(0,b+R.gauss(0,hum)*bpm/60*.5); v=int(max(1,min(127,v+R.gauss(0,3))))
        ns=n if isinstance(n,(list,tuple)) else [n]
        for q,m in enumerate(ns): ev.append((o+q*.002,1,int(m),v)); ev.append((o+d,0,int(m),0))
    for b,p in (bends or []): ev.append((b,2,p,0))
    ev.sort(key=lambda e:(e[0],e[1])); mf=mido.MidiFile(ticks_per_beat=T); t=mido.MidiTrack(); mf.tracks.append(t)
    ch=9 if drum else 0; t.append(mido.MetaMessage('set_tempo',tempo=mido.bpm2tempo(bpm)))
    t.append(mido.Message('program_change',channel=ch,program=prog)); last=0
    for b,k,n,v in ev:
        tk=int(b*T); dt=max(0,tk-last); last=max(last,tk)
        if k==1:t.append(mido.Message('note_on',channel=ch,note=n,velocity=v,time=dt))
        elif k==0:t.append(mido.Message('note_off',channel=ch,note=n,velocity=0,time=dt))
        else:t.append(mido.Message('pitchwheel',channel=ch,pitch=n,time=dt))
    f=f'/tmp/m_{name}_{os.getpid()}'; mf.save(f+'.mid')
    subprocess.run(['fluidsynth','-ni','-q','-R','0','-C','0','-g',str(gain),'-r',str(SR),'-F',f+'.wav',SF,f+'.mid'],check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f+'.wav','-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)
    n=int(bars_sec*SR); y=np.zeros((n,2)); y[:min(n,len(x))]=x[:n]; os.remove(f+'.mid');os.remove(f+'.wav'); return y
def F(x,t,f,o=2): return sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def peq(x,f0,db,q=1.):   # RBJ 峰值均衡
    A=10**(db/40);w=2*np.pi*f0/SR;al=np.sin(w)/(2*q);b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A];return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
def amp(x,g=40.,lo=110,tight=720):   # 高增益音箱：收紧低频 → 两级失真 → 箱体
    x=x.mean(1); x=x/(np.sqrt((x**2).mean())+1e-9)*.08; y=F(x,'highpass',lo); y=peq(y,tight,6,.7)
    y=np.tanh(y*g*.35+.08); y=F(y,'highpass',90); y=np.tanh(y*g*.22); y=F(y,'highpass',85)
    y=peq(y,120,3,1.2);y=peq(y,420,-5,1.);y=peq(y,1600,2,1.);y=peq(y,2900,5,1.);y=F(y,'lowpass',4800,4);return F(y,'lowpass',6500,2)
def pan(m,p): a=(p+1)*np.pi/4; return np.stack([m*np.cos(a),m*np.sin(a)],1)
def ir(sec,dark=4500,seed=3,pre=.012):
    R=np.random.default_rng(seed);n=int(sec*SR);t=np.arange(n)/SR;h=R.standard_normal((n,2))*np.exp(-t*6.9/sec)[:,None];h=F(h,'lowpass',dark);h=F(h,'highpass',180);h*=np.minimum(1,t/.004)[:,None];z=np.zeros((int(pre*SR),2));h=np.concatenate([z,h]);return h/np.sqrt((h**2).sum(0).mean())
def rev(x,h): return np.stack([fftconvolve(x[:,c],h[:,c])[:len(x)] for c in(0,1)],1)
def rms(x): 
    e=np.sqrt(np.convolve((x**2).mean(1),np.ones(4410)/4410,'same'));return np.sqrt((e[e>e.max()*.15]**2).mean())
def lvl(x,db): return x*(10**(db/20)/(rms(x)+1e-9))
def comp(x,thr=-16,ratio=3,at=.008,rel=.14,key=None):
    k=np.abs(key if key is not None else x).max(1);hop=16;k=k[:len(k)//hop*hop].reshape(-1,hop).max(1);a=np.exp(-hop/(at*SR));r=np.exp(-hop/(rel*SR));o=np.empty_like(k);v=0.
    for i,q in enumerate(k): c=a if q>v else r; v=v*c+q*(1-c); o[i]=v
    d=20*np.log10(o+1e-7);g=np.where(d>thr,(thr-d)*(1-1/ratio),0);g=np.interp(np.arange(len(x)),np.arange(len(g))*hop,g);return x*(10**(g/20))[:,None]
def lufs(f):
    o=subprocess.run(['ffmpeg','-hide_banner','-nostats','-i',f,'-af','ebur128','-f','null','-'],capture_output=True,text=True).stderr;return float(o.split('Integrated loudness:')[1].split('I:')[1].split('LUFS')[0])
def save(x,f):
    subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(SR),'-i','-',f],input=x.astype('<f4').tobytes(),check=True)
def master(x,f,target=-14.):
    x=F(x,'highpass',32);x=peq(x,300,-1.5,.8);x=peq(x,9000,2,.6);x=comp(x/np.abs(x).max(),-14,2.2,.02,.2)
    save(x,f);g=target-lufs(f)
    for _ in range(3):
        y=x*10**(g/20);y=np.where(np.abs(y)>.7,np.sign(y)*(.7+.27*np.tanh((np.abs(y)-.7)/.27)),y);save(y,f);g+=target-lufs(f)
    return y
