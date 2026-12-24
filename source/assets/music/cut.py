# 把三条整圈的循环切成 4 小节一块的 mp3。每块前后 50 毫秒互补淡入淡出，叠回去等于原来的声音；切口落在正拍前 60 毫秒，鼓点不会被切在两块中间
from ml import *
from scipy.signal import resample_poly
IN=os.environ.get('OUT','/tmp/rendou-music/');OUT=sys.argv[1];KB=sys.argv[2] if len(sys.argv)>2 else '80k';R=32000;bar=4*60/144;tot=0
os.makedirs(OUT,exist_ok=True)
for k,p,n in (('menu','m',6),('fight','f',8),('last','l',4)):
    x=np.load(IN+k+'.npy').astype(float);N=round(n*4*bar*R);y=np.stack([resample_poly(np.concatenate([x[-44100:,c],x[:,c],x[:44100,c]]),320,441) for c in(0,1)],1)[32000:32000+N]
    pre,ov=int(.06*R),int(.05*R);w=np.linspace(0,1,ov)[:,None]
    for i in range(n):
        a=round(i*4*bar*R);b=round((i+1)*4*bar*R);z=np.take(y,range(a-pre,b-pre+ov),axis=0,mode='wrap');z[:ov]*=w;z[-ov:]*=w[::-1]
        f=f'{OUT}/{p}{i}.mp3';subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ac','2','-ar',str(R),'-i','-','-c:a','libmp3lame','-b:a',KB,'-map_metadata','-1',f],input=z.astype('<f4').tobytes(),check=True);tot+=os.path.getsize(f)
print(tot//1024,'KB')
