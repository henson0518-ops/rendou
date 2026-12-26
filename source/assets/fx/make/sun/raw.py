import sys,numpy as np
from PIL import Image
def load(f):
    b=open(f,'rb').read();w,h=np.frombuffer(b[:8],np.int32);return np.frombuffer(b[8:],np.float32).reshape(h,w,4)
if __name__=='__main__':
    for f in sys.argv[1:]:
        a=load(f).clip(0,1).copy();a[...,:3]=a[...,:3]**(1/1.12);Image.fromarray((a*255+.5).astype(np.uint8)).save(f[:-4]+'.png')
