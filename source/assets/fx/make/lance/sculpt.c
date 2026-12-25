// 通用雕塑渲染：读一份“零件单”（圆柱、椭球、方块、圆环，可以挖），糊成一个整体，按材质加皮毛 / 鳞 / 石头 / 铜 / 甲壳的细节，再打光。beasts.py 写零件单、调用它。
// 编译：gcc -O3 -march=native -ffast-math -fopenmp sculpt.c -lm -o sculpt
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef float F;typedef struct{F x,y,z;}V;
static inline V v(F x,F y,F z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}static inline V mul(V a,F s){return v(a.x*s,a.y*s,a.z*s);}static inline V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}static inline F len(V a){return sqrtf(dot(a,a));}static inline V nor(V a){return mul(a,1/(len(a)+1e-9f));}
static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;}static inline F mx(F a,F b){return a>b?a:b;}static inline F mn(F a,F b){return a<b?a:b;}static inline F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}static inline F mix(F a,F b,F t){return a+(b-a)*t;}static inline V mixv(V a,V b,F t){return add(mul(a,1-t),mul(b,t));}static inline F fr(F x){return x-floorf(x);}
static F hsh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*1610612741u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f*2-1;}
static F ns(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);F r=0;for(int i=0;i<8;i++){int u=i&1,w=i>>1&1,q=i>>2;r+=hsh(X+u,Y+w,Z+q)*(u?a:1-a)*(w?b:1-b)*(q?c:1-c);}return r;}
static F fbm(V p){return ns(p)*.55f+ns(mul(p,2.1f))*.28f+ns(mul(p,4.3f))*.17f;}
static F voro(V p,F*e){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F d1=9,d2=9,id=0;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){int a=X+i,b=Y+j,c=Z+k;V q=v(a+.5f+.42f*hsh(a,b,c),b+.5f+.42f*hsh(a+71,b,c),c+.5f+.42f*hsh(a,b+93,c));F d=len(sub(p,q));if(d<d1){d2=d1;d1=d;id=hsh(a+5,b+7,c);}else if(d<d2)d2=d;}*e=d2-d1;return id;}
typedef struct{int type,op,m,mir;F k,p[12];V c;F R;V ax,ay,az;}Prim;
typedef struct{int type;V a,b,e;F bump,spec,crack,emis,f;}Mat;
static F ZM=2.4f;static Prim P[1600];static int nP;static Mat M[24];static V Rx,Ry,Rz;static F ROCK=0;
static F prim(const Prim*q,V p,F*u){const F*a=q->p;*u=0;
  switch(q->type){
    case 0:{V A=v(a[0],a[1],a[2]),B=v(a[3],a[4],a[5]),d=sub(B,A),w=sub(p,A);F t=cl(dot(w,d)/(dot(d,d)+1e-9f),0,1);*u=t*len(d)+a[8];return len(sub(w,mul(d,t)))-mix(a[6],a[7],t);}   // 圆柱：a b r1 r2 起点路程
    case 1:{V w=sub(p,v(a[0],a[1],a[2]));w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));V A=v(w.x/a[3],w.y/a[4],w.z/a[5]),B=v(A.x/a[3],A.y/a[4],A.z/a[5]);F k0=len(A);*u=w.x;return k0*(k0-1)/(len(B)+1e-6f);}   // 椭球
    case 2:{V w=sub(p,v(a[0],a[1],a[2]));w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));*u=w.x;F r=a[9];V Q=v(fabsf(w.x)-a[3]+r,fabsf(w.y)-a[4]+r,fabsf(w.z)-a[5]+r);return len(v(mx(Q.x,0),mx(Q.y,0),mx(Q.z,0)))+mn(mx(Q.x,mx(Q.y,Q.z)),0)-r;}   // 方块
    case 3:{V w=sub(p,v(a[0],a[1],a[2]));w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));F r=sqrtf(w.x*w.x+w.z*w.z)-a[3];*u=atan2f(w.z,w.x);return sqrtf(r*r+w.y*w.y)-a[4];}   // 圆环（绕自己的 y 轴）
    case 4:{V w=sub(p,v(a[0],a[1],a[2]));w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));F r=sqrtf(w.x*w.x+w.z*w.z),h=fabsf(w.y)-a[4],R=a[3]+(a[5])*(1-(w.y/a[4])*(w.y/a[4]));F e=r-R;*u=atan2f(w.z,w.x);return mn(mx(e,h),0)+sqrtf(mx(e,0)*mx(e,0)+mx(h,0)*mx(h,0))-a[9];}   // 鼓身：半径 半高 鼓出
    case 5:{V w=sub(p,v(a[0],a[1],a[2]));w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));F y=w.y/a[4],r=sqrtf(w.x*w.x+w.z*w.z);*u=atan2f(w.z,w.x);F t=cl(y,0,1),R=a[3]*(1.0f-.18f*ss(0,.25f,t)-.10f*ss(.25f,.8f,t)-.62f*powf(cl((t-.72f)/.28f,0,1),2.2f));F e=r-R,h=mx(-y*a[4],(y-1)*a[4]);F d=mx(e*.85f,h);return a[5]>0?mx(d,-(mx((r-R+a[5])*.85f,(y-1)*a[4]+a[5]))):d;}   // 钟
  }return 9;}
typedef struct{F d;int i;F u;}Hit;
static F detail(V p,const Mat*m){if(m->type==3){F e;V q=mul(p,3.1f*m->f);q=add(q,v(.35f*ns(mul(p,4)),.35f*ns(add(mul(p,4),v(9,0,0))),0));F id=voro(q,&e);return m->bump*(.55f*id*ss(0,.25f,e)+.6f*fbm(mul(p,2.2f*m->f))-.9f*ss(.12f,.0f,e));}
  if(m->type==1)return m->bump*(.6f*ns(v(p.x*9,p.y*22,p.z*16))+.4f*ns(v(p.x*17,p.y*40,p.z*30)));return 0;}
static Hit map(V w){V p=v(dot(w,Rx),dot(w,Ry),dot(w,Rz));Hit h={9,-1,0};F best=9;
  for(int i=0;i<nP;i++){const Prim*q=P+i;V s=p;if(q->mir)s.z=fabsf(s.z);F b=len(sub(s,q->c))-q->R;if(!q->op&&b>h.d+q->k+.12f)continue;if(q->op&&b>.3f)continue;F u,d=prim(q,s,&u);const Mat*m=M+q->m;if(m->bump&&(m->type==3||m->type==1)&&d<.25f)d-=detail(s,m);
    if(q->op){F a=-d,k=q->k,t=cl(.5f-.5f*(h.d-a)/k,0,1);F nd=h.d*(1-t)+a*t+k*t*(1-t);if(a>h.d-.004f){h.i=i;h.u=u;best=a;}h.d=nd;}
    else{F k=q->k;F nd;if(k>0&&h.d<8){F t=cl(.5f+.5f*(h.d-d)/k,0,1);nd=h.d*(1-t)+d*t-k*t*(1-t);}else nd=mn(h.d,d);if(d<best){best=d;h.i=i;h.u=u;}h.d=nd;}}
  return h;}
int main(int n,char**A){FILE*f=fopen(A[1],"r");int SS=n>3?atoi(A[3]):3;if(n>4)ZM=atof(A[4]);char t[8],nm[64];F x0,y0,W0,H0,ppu,yaw,pit,rol;int mood;
  while(fscanf(f,"%7s",t)==1){
    if(t[0]=='F'){fscanf(f,"%63s %f %f %f %f %f %f %f %f %d",nm,&x0,&y0,&W0,&H0,&ppu,&yaw,&pit,&rol,&mood);nP=0;memset(M,0,sizeof M);continue;}
    if(t[0]=='M'){int i;fscanf(f,"%d",&i);Mat*m=M+i;fscanf(f,"%d %f %f %f %f %f %f %f %f %f %f %f %f %f %f",&m->type,&m->a.x,&m->a.y,&m->a.z,&m->b.x,&m->b.y,&m->b.z,&m->bump,&m->spec,&m->crack,&m->emis,&m->e.x,&m->e.y,&m->e.z,&m->f);if(!m->f)m->f=1;continue;}
    if(t[0]=='P'){Prim*q=P+nP++;fscanf(f,"%d %d %f %d %d",&q->type,&q->op,&q->k,&q->m,&q->mir);for(int i=0;i<12;i++)fscanf(f,"%f",q->p+i);F*a=q->p;
      if(q->type==0){q->c=v((a[0]+a[3])/2,(a[1]+a[4])/2,(a[2]+a[5])/2);q->R=len(sub(v(a[0],a[1],a[2]),v(a[3],a[4],a[5])))/2+mx(a[6],a[7]);}
      else{q->c=v(a[0],a[1],a[2]);q->R=q->type==3?a[3]+a[4]:q->type==2?len(v(a[3],a[4],a[5])):q->type==1?mx(a[3],mx(a[4],a[5])):q->type==4?hypotf(a[3]+a[5],a[4])+a[9]:hypotf(a[3],a[4]);
        F rz=a[6],ry=a[7],rx=a[8],c=cosf(rz),s=sinf(rz),cy=cosf(ry),sy=sinf(ry),cx=cosf(rx),sx=sinf(rx);   // 自己的朝向：先 x 再 y 再 z
        
#define RT(X,Y,Z) ({V o=v(X,cx*(Y)-sx*(Z),sx*(Y)+cx*(Z));o=v(cy*o.x+sy*o.z,o.y,-sy*o.x+cy*o.z);v(c*o.x-s*o.y,s*o.x+c*o.y,o.z);})
        q->ax=RT(1,0,0);q->ay=RT(0,1,0);q->az=RT(0,0,1);}
      continue;}
    if(t[0]!='E')continue;
    {F cy=cosf(yaw),sy=sinf(yaw),cp=cosf(pit),sp=sinf(pit),cr=cosf(rol),sr=sinf(rol);   // 物体→画面：先绕 y，再绕 x，再绕 z
      #define G(X,Y,Z) ({V o=v(cy*(X)+sy*(Z),Y,-sy*(X)+cy*(Z));o=v(o.x,cp*o.y-sp*o.z,sp*o.y+cp*o.z);v(cr*o.x-sr*o.y,sr*o.x+cr*o.y,o.z);})
      Rx=G(1,0,0);Ry=G(0,1,0);Rz=G(0,0,1);}
    int W=W0*ppu+.5f,H=H0*ppu+.5f;float*O=calloc(W*H*4,4);
    #pragma omp parallel for schedule(dynamic,2)
    for(int j=0;j<H;j++)for(int i=0;i<W;i++){F ac[4]={0};
      for(int sj=0;sj<SS;sj++)for(int si=0;si<SS;si++){V w=v(x0+(i+(si+.5f)/SS)/ppu,y0-(j+(sj+.5f)/SS)/ppu,ZM);int ok=0;Hit h;
        for(int k=0;k<260;k++){h=map(w);if(h.d<.0025f){ok=1;break;}w.z-=mx(h.d*.66f,.0025f);if(w.z<-ZM)break;}
        if(!ok||h.i<0)continue;F e=.005f;V N=nor(v(map(v(w.x+e,w.y,w.z)).d-map(v(w.x-e,w.y,w.z)).d,map(v(w.x,w.y+e,w.z)).d-map(v(w.x,w.y-e,w.z)).d,map(v(w.x,w.y,w.z+e)).d-map(v(w.x,w.y,w.z-e)).d));
        V p=v(dot(w,Rx),dot(w,Ry),dot(w,Rz));const Prim*q=P+h.i;V s=p;if(q->mir)s.z=fabsf(s.z);const Mat*m=M+q->m;V nl=v(dot(N,Rx),dot(N,Ry),dot(N,Rz));
        F tn=.5f+.5f*fbm(mul(p,2.6f)),fine=ns(mul(p,38));V b=mixv(m->a,m->b,m->type==1||m->type==9?ss(.25f,-.75f,nl.y)*.8f+.2f*tn:tn);if(m->type==1||m->type==9){V bs=v(0,0,0);F ws=0;V ca=m->a,cb=m->b,sa=v(0,0,0),sb2=v(0,0,0);F d0=prim(q,s,&(F){0});for(int k=0;k<nP;k++){const Prim*r=P+k;const Mat*mk=M+r->m;if(r->op||(mk->type!=1&&mk->type!=9))continue;V z=p;if(r->mir)z.z=fabsf(z.z);if(len(sub(z,r->c))-r->R>d0+.2f)continue;F u2,dd=prim(r,z,&u2);F w=expf(-mx(0,dd-d0)/.045f);sa=add(sa,mul(mk->a,w));sb2=add(sb2,mul(mk->b,w));ws+=w;}if(ws>0){ca=mul(sa,1/ws);cb=mul(sb2,1/ws);}(void)bs;b=mixv(ca,cb,ss(.25f,-.75f,nl.y)*.8f+.2f*tn);}F gl=m->spec,shn=34;V em=mul(m->e,m->emis);F dark=1;
        F ua=0;V dir=v(1,0,0),c0=v(0,0,0);if(q->type==0){V a0=v(q->p[0],q->p[1],q->p[2]),b0=v(q->p[3],q->p[4],q->p[5]);dir=nor(sub(b0,a0));c0=add(a0,mul(dir,dot(sub(s,a0),dir)));V r=nor(sub(s,c0));V up=fabsf(dir.y)>.92f?v(-1,0,0):v(0,1,0);V sd=nor(cross(dir,up));up=cross(sd,dir);ua=atan2f(dot(r,sd),dot(r,up));}
        if(m->type==1||m->type==9){   // 毛：顺着往后倒，一缕一缕；9 是虎，加黑条
          V q1=v(p.x*13+3*p.y,p.y*34-9*p.x,p.z*28);F a=ns(q1),c=ns(mul(q1,2.3f)),g2=ns(mul(q1,4.7f));N=nor(add(N,mul(add(mul(Ry,a*.6f+c*.6f+g2*.4f),mul(Rx,c*.4f)),.15f)));b=mul(b,1+.24f*a+.26f*c+.22f*g2);shn=14;if(m->type==1&&m->crack>0){F ln=fabsf(ns(add(mul(p,3.0f*m->f),mul(v(ns(mul(p,8)),ns(add(mul(p,8),v(5,0,0))),0),.16f))));F mk=ss(-.05f,.35f,ns(add(mul(p,1.5f),v(4,7,1))));F v1=ss(.055f,.008f,ln)*mk;em=mul(m->e,m->emis*v1);em=add(em,mul(v(.9f,.8f,.5f),ss(.016f,.0f,ln)*mk*.8f));}else if(m->type==1)em=v(0,0,0);
          if(m->type==9){F x=p.x*1.02f+.09f*sinf(p.y*8)+.09f*ns(mul(p,3.4f)),y=p.y;F st=ss(.30f,.12f,fabsf(fr(x/.185f)-.5f)*(1.25f+.6f*ns(mul(p,6))))*ss(-.75f,-.25f,nl.y+.25f*ns(mul(p,5)));F st2=ss(.085f,.015f,fabsf(fr(x/.185f)-.5f)*(1.25f+.6f*ns(mul(p,6))))*ss(-.70f,-.2f,nl.y+.25f*ns(mul(p,5)));b=mixv(b,v(.030f,.012f,.012f),st*.97f*m->f);em=mul(m->e,m->emis*st2*ss(-.25f,.45f,ns(mul(p,4)))*ss(-.3f,.5f,nl.y+.4f));}
        }
        if(m->type==2){   // 鳞：一排排错开，边上翘起来亮
          F u=h.u*m->f*11,a=ua*3.4f/1.5708f*1.4f;F r=floorf(u),bx=fr(u),sh=fmodf(fabsf(r),2)*.5f,ay=fr(a+sh)-.5f;F ds=hypotf((bx-.1f)*.95f,ay*1.55f);F ed=ss(.62f,.80f,ds);int bel=cosf(ua)<-.52f;if(bel){F bb=fr(u*.5f);ed=ss(.80f,.97f,bb);b=mixv(b,m->e,.45f);}else b=mul(b,.72f+.75f*ss(.9f,.2f,ds));N=nor(add(N,mul(add(mul(Rx,dir.x),add(mul(Ry,dir.y),mul(Rz,dir.z))),(bel?.30f:.36f)*(ds-.4f))));dark=1-.72f*ed;em=mul(m->e,m->emis*ss(.72f,.86f,ds)*!bel);gl*=1+.5f*fine;}
        if(m->type==3){F e2;V qq=mul(p,3.1f*m->f);qq=add(qq,v(.35f*ns(mul(p,4)),.35f*ns(add(mul(p,4),v(9,0,0))),0));F id=voro(qq,&e2);b=mul(b,.75f+.35f*id+.22f*fine);F c=ss(.13f,.0f,e2);F hot=c*ss(-.15f,.5f,fbm(add(mul(p,1.5f),v(3,1,7)))+m->crack-.6f);em=add(em,mul(v(1.f,.44f+.4f*hot,.10f+.45f*hot*hot),hot*1.5f*(m->crack>0)));dark=1-.55f*c*(1-hot);b=mixv(b,mul(b,1.6f),ss(.35f,.9f,nl.y)*.6f);}
        if(m->type==10){F u=ss(.05f,.62f,h.u);em=mul(m->e,m->emis*powf(u,1.6f));em=add(em,mul(v(.5f,.45f,.3f),powf(u,4)));b=mul(b,.7f+.45f*ss(.3f,.7f,fr(h.u*22)));}
        if(m->type==11){F e2;F id=voro(v(p.x*9,p.y*13,p.z*13),&e2);F c=ss(.16f,.03f,e2);b=mul(b,1+.35f*id);b=mul(b,1-.55f*c);N=nor(add(N,mul(add(mul(Ry,ns(mul(p,17))),mul(Rx,ns(mul(p,15)))),.08f)));shn=60;}
        if(m->type==4){F u=h.u*m->f;F r=ss(.86f,1.f,cosf(ua*5));b=mul(b,1+.3f*fbm(mul(p,7)));N=nor(add(N,mul(add(mul(Ry,ns(mul(p,17))),mul(Rx,ns(mul(p,15)))),.10f)));(void)u;(void)r;shn=60;}   // 甲壳
        if(m->type==5){F pt=ss(-.1f,.45f,fbm(mul(p,3.3f)));b=mixv(b,m->b,pt*.7f);N=nor(add(N,mul(add(mul(Ry,ns(mul(p,30))),mul(Rx,ns(mul(p,27)))),.06f)));shn=26;}   // 铜
        if(m->type==13){F e2;V qq=mul(p,2.2f*m->f);qq=add(qq,v(.55f*ns(mul(p,3.1f)),.55f*ns(add(mul(p,3.1f),v(9,0,0))),.4f*ns(add(mul(p,3.3f),v(0,7,0)))));voro(qq,&e2);F mk=ss(-.12f,.38f,ns(add(mul(p,1.15f),v(4,7,1))));F c=ss(.085f,.012f,e2)*mk,co=ss(.030f,.0f,e2)*mk;F pt=fbm(mul(p,5.5f*m->f));b=mixv(m->a,m->b,cl(.5f+.9f*pt,0,1));b=mul(b,1+.18f*fine);N=nor(add(N,mul(add(mul(Ry,ns(mul(p,21))),mul(Rx,ns(mul(p,19)))),.09f)));F e3;voro(mul(p,9*m->f),&e3);b=mul(b,1-.35f*ss(.10f,.0f,e3));em=add(mul(m->e,m->emis*c),mul(v(.85f,.95f,1.f),m->emis*co*.9f));dark=1-.6f*c;shn=30;}
        if(m->type==14){F g=ns(v(h.u*16,p.y*16,p.z*16));F ln=ss(.10f,.02f,fabsf(fr(h.u*5+.5f*ns(mul(p,4)))-.5f));b=mul(b,1+.25f*g);b=mul(b,1-.55f*ln);N=nor(add(N,mul(Ry,.25f*ln)));shn=60;}
        if(m->type==15){F eq;V pp=v(p.x*1.6f,p.y*4.2f,p.z*4.2f);pp=add(pp,v(.3f*ns(mul(p,5)),.3f*ns(add(mul(p,5),v(3,0,0))),0));F id=voro(mul(pp,m->f),&eq);V fc=nor(v(hsh((int)(id*977),3,5)*.5f,hsh((int)(id*977),7,1),hsh((int)(id*977),2,9)));N=nor(add(N,add(add(mul(Rx,fc.x*.45f),mul(Ry,fc.y*.45f)),mul(Rz,fc.z*.45f))));F deep=cl(N.z,0,1);F tk=fabsf(ns(add(v(p.x*1.3f,p.y*3.4f,p.z*3.4f),mul(v(ns(mul(p,4.1f)),ns(add(mul(p,4.1f),v(5,2,0))),0),.75f))));F vn=ss(.10f,.015f,tk),co=ss(.035f,.0f,tk);F t2=fabsf(ns(add(v(p.x*3.1f,p.y*7.f,p.z*7.f+4),mul(v(ns(mul(p,9.f)),ns(add(mul(p,9.f),v(5,2,0))),0),.6f))));F v2=ss(.05f,.0f,t2)*.55f;b=mixv(m->a,m->b,.35f+.65f*(.5f+.5f*id));em=add(mul(m->e,m->emis*(vn*.75f+v2+.20f*deep*deep)),mul(v(.92f,.97f,1.f),m->emis*co*1.1f));em=mul(em,.45f+.75f*deep);em=add(em,mul(v(.55f,.80f,1.f),.35f*ss(.10f,.0f,eq)));shn=90;gl=m->spec;}
        if(m->type==12){F r=hypotf(p.x,p.y),a=atan2f(p.y,p.x),q=0;for(int k=0;k<3;k++){F B=k*2.0944f+.4f;F hd=.165f-hypotf(p.x-.31f*cosf(B),p.y-.31f*sinf(B));F t=fmodf(a-B+12.5664f,6.28318f)/2.35f,R=.31f+.27f*powf(cl(t,0,1),.65f);F tl=t<1?.165f*powf(1-t,.8f)-fabsf(r-R):-1;q=mx(q,ss(-.008f,.010f,mx(hd,tl)));}F ring=ss(.016f,.006f,fabsf(r-.665f));b=mul(m->a,.86f+.22f*tn);b=mixv(b,v(.36f,.012f,.016f),q);b=mixv(b,v(.60f,.38f,.10f),ring);b=mul(b,1-.35f*ss(.58f,.80f,r));em=v(0,0,0);gl=.25f+.6f*q;}
        if(m->type==6){b=mul(b,1+.22f*ns(v(h.u*14,p.y*5,p.z*5)));shn=70;}
        F ao=1;static const F qa[4]={.03f,.08f,.18f,.32f};for(int k=0;k<4;k++)ao-=mx(0,qa[k]-map(add(w,mul(N,qa[k]))).d)/qa[k]*.235f;ao=cl(ao,.06f,1);
        V Lk=nor(v(-.40f,.78f,.55f)),Lu=nor(v(.20f,-.90f,.32f)),Lb=nor(v(.90f,.20f,-.45f)),Lc=nor(v(-.92f,.05f,-.35f));
        F sh=1;{V o=add(w,mul(N,.025f));F T=.04f;for(int k=0;k<20;k++){F d=map(add(o,mul(Lk,T))).d;if(d<.002f){sh=0;break;}sh=mn(sh,d*9/T);T+=mx(d*.8f,.025f);if(T>1.1f)break;}sh=.22f+.78f*sh;}
        F di=mx(dot(N,Lk),0)*sh,du=mx(dot(N,Lu),0),db=mx(dot(N,Lb),0),dc=mx(dot(N,Lc),0),fz=powf(1-cl(N.z,0,1),2.6f);F sp=powf(mx(dot(N,nor(add(Lk,v(0,0,1)))),0),shn)*sh,sb=powf(mx(dot(N,nor(add(Lk,v(0,0,1)))),0),7)*sh,su=powf(mx(dot(N,nor(add(Lu,v(0,0,1)))),0),24);
        V ck=mood==3?v(1.f,.96f,.88f):mood==1?v(1.f,.90f,.72f):mood==2?v(1.f,.86f,.92f):v(.86f,.94f,1.f),cu=mood==3?v(.85f,.38f,.14f):mood==1?v(1.f,.33f,.08f):mood==2?v(.75f,.22f,1.f):v(.22f,.45f,1.f),cr=mood==3?v(1.f,.80f,.46f):mood==1?v(1.f,.70f,.36f):mood==2?v(.86f,.62f,1.f):v(.46f,.80f,1.f);
        V am=v(.13f+.08f*N.y,.10f+.08f*N.y,.17f+.09f*N.y);
        V col=had(b,add(mul(ck,2.0f*di),mul(am,1.6f*ao)));col=add(col,mul(had(add(b,v(.06f,.06f,.06f)),cu),du*(.10f+.90f*ao)*1.25f));col=add(col,mul(cr,(db*db*.42f+dc*dc*.26f)*ao*(.35f+.65f*gl)));col=add(col,mul(cr,fz*(.2f+.8f*ao)*(.45f+.55f*gl)));col=add(col,mul(ck,(sp*1.05f+sb*.10f)*gl*ao));col=add(col,mul(cu,su*.30f*gl*ao));
        if(m->type==7){F k=.42f+.60f*di+.35f*du;col=add(mul(b,k*(.5f+.5f*ao)),mul(ck,.55f*sp));}
        col=mul(col,dark);if(m->type==8){F k=ss(.1f,.95f,N.z);col=mixv(mul(m->a,.9f),m->b,k);em=v(0,0,0);}
        col=add(col,em);F gm=1/1.15f;F tm=1.f;ac[0]+=powf(cl(col.x*tm,0,1),gm);ac[1]+=powf(cl(col.y*tm,0,1),gm);ac[2]+=powf(cl(col.z*tm,0,1),gm);ac[3]+=1;}
      F*o=O+(j*W+i)*4;for(int k=0;k<3;k++)o[k]=ac[3]>0?ac[k]/ac[3]:0;o[3]=ac[3]/(SS*SS);}
    char fn[500];snprintf(fn,500,"%s/%s.raw",A[2],nm);FILE*g=fopen(fn,"wb");int hd[2]={W,H};fwrite(hd,4,2,g);fwrite(O,4,W*H*4,g);fclose(g);free(O);}
  return 0;}
