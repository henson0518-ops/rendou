import dragon,math,numpy as np,subprocess
from dragon import *
from PIL import Image
CW,CH,N=176,112,8
def one(i,hot):
    s=D();L=.52;R=.40;r=.150;a=math.pi*i/N;P=[]
    for sg,ths in((1,np.linspace(-math.pi/2,math.pi/2,10)),(-1,np.linspace(math.pi/2,1.5*math.pi,10))):
        for th in ths:y=R*math.sin(th);P.append(np.array([L*sg+R*math.cos(th),y*math.cos(a),y*math.sin(a)]))
    P.append(P[0])
    for q in range(len(P)-1):s.cap(P[q],P[q+1],r,r,'rock',.0,0,1)
    m0=mats0(0);dragon.mats=lambda st=0:[l if not l.startswith('M 1 ') else ('M 1 2 .040 .030 .034 .125 .085 .075 0 0 0 1.5 .55 .55' if not hot else 'M 1 6 .5 .12 .04 .6 .2 .05 0 0 0 .8 1.35 1') for l in m0]
    render(s,'lk_%d%d'%(hot,i),(0,0,14,0,0,0,2*math.degrees(math.atan(.70/14)),0),CW*2,CH*2,2,hot=1.0,sky=(.10,.05,.06, .75,.22,.06, -.35,.85,.55, 2.2,1.35,.85, .6,.2,-.70, 3.4,1.5,.5))
mats0=dragon.mats
S=Image.new('RGBA',(CW*N,CH*2))
for h in(0,1):
    for i in range(N):one(i,h);S.paste(Image.open('lk_%d%d.png'%(h,i)).resize((CW,CH),Image.LANCZOS),(CW*i,CH*h))
S.save('link.png')
