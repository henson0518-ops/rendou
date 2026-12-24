# 用采样音源 + 自己写的音箱，离线做音乐（底层）
import numpy as np
from scipy.signal import butter, sosfilt, lfilter
SR=44100
def F(x,t,f,o=2): return sosfilt(butter(o,f,t,fs=SR,output='sos'),x,axis=0)
def peq(x,f0,db,q=1.):   # RBJ 峰值均衡
    A=10**(db/40);w=2*np.pi*f0/SR;al=np.sin(w)/(2*q);b=[1+al*A,-2*np.cos(w),1-al*A];a=[1+al/A,-2*np.cos(w),1-al/A];return lfilter(np.array(b)/a[0],np.array(a)/a[0],x,axis=0)
def amp(x,g=40.,lo=110,tight=720):   # 高增益音箱：收紧低频 → 两级失真 → 箱体
    x=x.mean(1); x=x/(np.sqrt((x**2).mean())+1e-9)*.08; y=F(x,'highpass',lo); y=peq(y,tight,6,.7)
    y=np.tanh(y*g*.35+.08); y=F(y,'highpass',90); y=np.tanh(y*g*.22); y=F(y,'highpass',85)
    y=peq(y,120,3,1.2);y=peq(y,420,-5,1.);y=peq(y,1600,2,1.);y=peq(y,2900,5,1.);y=F(y,'lowpass',4800,4);return F(y,'lowpass',6500,2)
def pan(m,p): a=(p+1)*np.pi/4; return np.stack([m*np.cos(a),m*np.sin(a)],1)
