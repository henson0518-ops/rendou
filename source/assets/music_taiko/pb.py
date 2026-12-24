# 手机喇叭能放出来的那一段（500Hz 以上）每 0.2 秒有多响；找出听起来像断掉的洞
import sys,numpy as np
from lib import *
def env(x,hp=500,w=.2):
    y=F(x,'highpass',hp,4);n=int(w*SR);return np.array([20*np.log10(np.sqrt((y[i:i+n]**2).mean())+1e-6) for i in range(0,len(y)-n+1,n//2)])
if __name__=='__main__':
    for f in sys.argv[1:]:
        x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-f','f32le','-ac','2','-ar',str(SR),'-'],capture_output=True).stdout,np.float32).reshape(-1,2).astype(float)[:int(7.27*SR)]
        e=env(x);print(os.path.basename(f),'中位',round(np.median(e),1),'最低',round(e.min(),1),'低于中位 9dB 的占比',round((e<np.median(e)-9).mean()*100),'%')
