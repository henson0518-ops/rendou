import numpy as np
def hsh(x,y,z):
    n=(x*374761393+y*668265263+z*1610612741).astype(np.uint32);n=(n^(n>>13))*np.uint32(1274126177);return ((n^(n>>16))&0xffff).astype(np.float32)/65535
def ns(P):
    I=np.floor(P).astype(np.int64);f=(P-I).astype(np.float32);f=f*f*(3-2*f);r=0
    for i in range(8):
        u,v,w=i&1,i>>1&1,i>>2;r=r+hsh(I[...,0]+u,I[...,1]+v,I[...,2]+w)*(f[...,0] if u else 1-f[...,0])*(f[...,1] if v else 1-f[...,1])*(f[...,2] if w else 1-f[...,2])
    return r
def fbm(P,o=5):
    r=0;a=.5
    for i in range(o):r=r+a*ns(P);P=P*2.07+11.3;a*=.52
    return r
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
