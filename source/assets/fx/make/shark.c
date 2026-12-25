// 雷鲨的立体雕像：一条真鲨鱼的距离场，会弯腰、张嘴、甩尾；逐像素打光，直接出彩色图。
// 编译：gcc -O3 -march=native -ffast-math -fopenmp shark.c -lm -o shark      用法：./shark 参数文件（一行一帧） 输出目录（由 shark.py 调用）
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
typedef float F;typedef struct{F x,y,z;}V;
#define PI 3.14159265f
static inline V v(F x,F y,F z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}
static inline V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}
static inline V mul(V a,F s){return v(a.x*s,a.y*s,a.z*s);}
static inline F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}
static inline F len(V a){return sqrtf(dot(a,a));}
static inline V nor(V a){F l=len(a);return mul(a,1/(l+1e-9f));}
static inline F cl(F x,F a,F b){return x<a?a:x>b?b:x;}
static inline F mx(F a,F b){return a>b?a:b;}static inline F mn(F a,F b){return a<b?a:b;}
static inline F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}
static inline F mix(F a,F b,F t){return a+(b-a)*t;}
static inline F smin(F a,F b,F k){F h=cl(.5f+.5f*(b-a)/k,0,1);return b*(1-h)+a*h-k*h*(1-h);}
static inline F smax(F a,F b,F k){return -smin(-a,-b,k);}
static F ell(V p,V c,V r){p=sub(p,c);V a=v(p.x/r.x,p.y/r.y,p.z/r.z),b=v(a.x/r.x,a.y/r.y,a.z/r.z);F k0=len(a),k1=len(b)+1e-6f;return k0*(k0-1)/k1;}
static F hsh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*2147483647u*3;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f*2-1;}
static F ns(V p){int X=floorf(p.x),Y=floorf(p.y),Z=floorf(p.z);F a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);F r=0;for(int i=0;i<8;i++){int u=i&1,w=i>>1&1,q=i>>2;r+=hsh(X+u,Y+w,Z+q)*(u?a:1-a)*(w?b:1-b)*(q?c:1-c);}return r;}
static F fbm(V p){return ns(p)*.55f+ns(mul(p,2.1f))*.28f+ns(mul(p,4.3f))*.17f;}
// ---- 一帧的姿势 ----
typedef struct{F roll,yaw,pitch,twist,kv,kl,ph,gape,lift,pec;int fin;}Pose;
#define NS 30
typedef struct{Pose p;V c[NS],t[NS],u[NS],w[NS];F s[NS];V R[3];}Ctx;
#define HX .70f
#define HY -.10f
// 身体从鼻尖到尾巴根的粗细：x，背有多高，肚子多深，半宽
static const F PR[][4]={{1.60,.012,.012,.012},{1.54,.060,.050,.065},{1.43,.120,.100,.140},{1.25,.190,.155,.222},{1.05,.250,.215,.290},{.80,.308,.280,.330},{.50,.348,.320,.340},{.15,.365,.335,.330},{-.20,.335,.300,.295},{-.55,.255,.220,.220},{-.90,.160,.140,.135},{-1.20,.088,.078,.082},{-1.42,.060,.055,.075},{-1.60,.045,.045,.035}};
#define NP 14
static void prof(F x,F*o){
  if(x>=PR[0][0]){o[0]=PR[0][1];o[1]=PR[0][2];o[2]=PR[0][3];return;}if(x<=PR[NP-1][0]){o[0]=PR[NP-1][1];o[1]=PR[NP-1][2];o[2]=PR[NP-1][3];return;}
  int i=0;while(PR[i+1][0]>x)i++;F h=PR[i][0]-PR[i+1][0],t=(PR[i][0]-x)/h;
  for(int k=0;k<3;k++){F a=PR[i][k+1],b=PR[i+1][k+1];int j=i?i-1:0,q=i+2<NP?i+2:NP-1;F m0=(b-PR[j][k+1])/(PR[j][0]-PR[i+1][0]+1e-6f)*h,m1=(PR[q][k+1]-a)/(PR[i][0]-PR[q][0]+1e-6f)*h;if(!i)m0=(b-a)*1.6f;F t2=t*t,t3=t2*t;o[k]=(2*t3-3*t2+1)*a+(t3-2*t2+t)*m0+(-2*t3+3*t2)*b+(t3-t2)*m1;}
}
static F body(V p){F x=cl(p.x,-1.6f,1.595f),o[3];prof(x,o);F ry=p.y>0?o[0]:o[1],rz=o[2];F e=powf(powf(fabsf(p.y)/ry,2.15f)+powf(fabsf(p.z)/rz,2.15f),1/2.15f);F d=(e-1)*mn(ry,rz);if(e>1.6f)d=mx(d,(sqrtf(p.y*p.y+p.z*p.z)-mx(ry,rz))*.95f);F dx=p.x-x;return dx?sqrtf(mx(d,0)*mx(d,0)+dx*dx):d;}
static F poly(F x,F y,const F(*Q)[2],int n){F d=1e9,s=1;for(int i=0,j=n-1;i<n;j=i++){F ex=Q[j][0]-Q[i][0],ey=Q[j][1]-Q[i][1],wx=x-Q[i][0],wy=y-Q[i][1],t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),bx=wx-ex*t,by=wy-ey*t;d=mn(d,bx*bx+by*by);int a=y>=Q[i][1],b=y<Q[j][1],c=ex*wy>ey*wx;if((a&&b&&c)||(!a&&!b&&!c))s=-s;}return s*sqrtf(d);}
// 薄薄一片鳍：根厚边薄，前缘圆、后缘尖
static F blade(F a,F z,F t0){F th=t0*(.16f+.84f*ss(0,.17f,-a));F b=fabsf(z)-th;return mn(mx(a,b),0)+sqrtf(mx(a,0)*mx(a,0)+mx(b,0)*mx(b,0))-.006f;}
static const F DOR[][2]={{.30,.24},{.20,.40},{.08,.56},{-.05,.70},{-.17,.80},{-.27,.855},{-.335,.86},{-.345,.82},{-.32,.74},{-.300,.65},{-.295,.55},{-.310,.46},{-.345,.385},{-.41,.335},{-.43,.31},{-.36,.29},{-.26,.24},{0,.1}};
static const F CAU[][2]={{-1.40,.05},{-1.50,.13},{-1.62,.30},{-1.76,.50},{-1.92,.69},{-2.02,.76},{-2.055,.75},{-2.03,.66},{-2.00,.615},{-1.935,.585},{-1.87,.47},{-1.80,.32},{-1.755,.16},{-1.745,.02},{-1.765,-.12},{-1.80,-.26},{-1.85,-.40},{-1.875,-.47},{-1.85,-.49},{-1.78,-.44},{-1.67,-.31},{-1.56,-.17},{-1.46,-.07},{-1.36,-.04}};
static const F PEC[][2]={{.13,.05},{.12,-.10},{.06,-.28},{-.04,-.48},{-.17,-.68},{-.29,-.82},{-.36,-.87},{-.385,-.84},{-.36,-.72},{-.32,-.57},{-.285,-.42},{-.27,-.28},{-.28,-.16},{-.30,-.09},{-.22,.0},{-.10,.06}};
static const F D2[][2]={{-.86,.13},{-.93,.22},{-1.0,.265},{-1.04,.255},{-1.02,.20},{-1.05,.155},{-1.08,.14},{-1.0,.09}};
static const F AN[][2]={{-.90,-.11},{-.97,-.20},{-1.05,-.255},{-1.09,-.245},{-1.07,-.18},{-1.10,-.14},{-1.02,-.07}};
static const F PEL[][2]={{-.42,-.14},{-.50,-.27},{-.60,-.36},{-.65,-.36},{-.63,-.28},{-.68,-.20},{-.60,-.12}};
static F tooth(V p,V c,V tau,V n,V up,F w,F h,F th){V q=sub(p,c);F a=dot(q,tau)/w,b=dot(q,n)/th,H=dot(q,up)/h;F r=sqrtf(a*a+b*b);F e=H<0?-H*h:0;if(H<0)return mx((r-1)*th,e);F d=(powf(powf(fabsf(a),1.5f)+powf(fabsf(b),1.5f),1/1.5f)-(1-H))*th*.85f;return H>1?mx(d,(H-1)*h):d;}
typedef struct{F d;int m;F x,y,z,mo;}Hit;   // m：0 皮 1 牙 2 嘴里 3 眼
static Hit shape(V p,const Pose*o){   // 摆直了的鲨鱼
  Hit H={9,0,p.x,p.y,p.z,9};
  F fd=1e9;
  fd=blade(poly(p.x,p.y,DOR,18),p.z,.052f);
  if(p.x<.0f){fd=mn(fd,blade(poly(p.x,p.y,CAU,24),p.z,.040f));fd=mn(fd,blade(poly(p.x,p.y,D2,8),p.z,.018f));fd=mn(fd,blade(poly(p.x,p.y,AN,7),p.z,.018f));F za=fabsf(p.z);F zz=za-.10f-(-p.y-.14f)*.45f;fd=mn(fd,blade(poly(p.x,p.y,PEL,7),zz,.018f));}
  {F za=fabsf(p.z)-.20f,yy=p.y+.17f,c=cosf(o->pec),s=sinf(o->pec);F Y=c*yy-s*za,Z=s*yy+c*za;F tw=.25f;F X=p.x-.30f;Z-=X*tw;Z+=.10f*Y*Y;fd=mn(fd,blade(poly(X,Y,PEC,16),Z,.036f)*.9f);}
  F keel=ell(v(p.x,p.y,fabsf(p.z)),v(-1.30f,0,.04f),v(.30f,.022f,.085f));
  F d;
  if(p.x<.30f){d=body(p);}
  else{
    F bl=ss(.42f,.86f,p.x),a=o->lift*bl,c=cosf(a),s=sinf(a);V q=v(p.x-HX,p.y-HY,p.z),U=v(HX+c*q.x+s*q.y,HY-s*q.x+c*q.y,q.z);
    F up=body(U);F open=ss(.05f,.5f,o->gape+o->lift);
    F cut=mx(HY-.004f-U.y+.035f*ss(.9f,1.25f,U.x)*0,HX-.02f-U.x);cut=mx(cut,U.x-1.345f);   // 上颚下面切掉；鼻子底下留着
    // 眉骨、眼窝
    V e=v(U.x-1.075f,U.y-.055f,fabsf(U.z)-.268f);up=smin(up,ell(U.z<0?v(U.x,U.y,-U.z):U,v(1.065f,.100f,.236f),v(.13f,.030f,.055f)),.035f);
    up=smax(up,.046f-len(e),.020f);
    F ns1=ell(v(U.x,U.y,fabsf(U.z)),v(1.415f,-.030f,.128f),v(.034f,.011f,.030f));up=smax(up,-ns1,.012f);
    F U0=up;up=smax(up,-(-cut),.022f)>9?up:smax(up,cut*-1>0?-9:-9,.01f);up=U0;   // （占位）
    F rem=-mx(mx(U.y-(HY-.004f),HX-.02f-U.x),U.x-1.40f);up=smax(up,rem,.020f);
    F pal=ell(U,v(.98f,HY-.01f,0),v(.34f,.13f,.225f));up=smax(up,-pal,.03f);
    F ga=-o->gape;c=cosf(ga);s=sinf(ga);V L=v(HX+c*q.x+s*q.y,HY-s*q.x+c*q.y,q.z);
    F lo=body(v(L.x,L.y*1.05f,L.z*1.02f));lo=smax(lo,L.y-(HY-.006f),.022f);lo=smax(lo,(sqrtf((L.x-.66f)*(L.x-.66f)/(.64f*.64f)+L.z*L.z/(.345f*.345f))-1)*.345f,.05f);lo=mx(lo,HX-.20f-L.x);
    F sc=ell(L,v(.93f,HY+.015f,0),v(.33f,.095f,.205f));lo=smax(lo,-sc,.03f);
    F tg=ell(L,v(.86f,HY-.065f,0),v(.27f,.040f,.13f));
    F corner=ell(v(p.x,p.y,fabsf(p.z)),v(HX-.02f,HY-.03f,.215f),v(.10f,.09f+.08f*o->gape,.055f));
    d=smin(up,lo,.045f);d=smin(d,corner,.05f);
    F thr=ell(p,v(HX-.06f,HY-.015f-.04f*o->gape,0),v(.30f,.12f+.055f*o->gape,.185f));d=smax(d,-thr,.03f);
    H.mo=mn(mn(pal,sc),thr);
    // 牙床和牙
    if(p.x>.55f&&p.x<1.7f&&fabsf(p.y)<1.f){
      F g=1e9,T=1e9;F dr=.035f*open;
      for(int k=0;k<2;k++){V Q=k?L:U;F sg=k?1:-1,y0=k?HY-.012f:HY+.010f-dr,rx=k?.55f:.62f,rz=k?.25f:.268f;
        F zz=fabsf(Q.z),ph=atan2f(zz/rz,(Q.x-.725f)/rx);if(ph>PI*.5f+.25f)continue;F pc=mn(ph,PI*.5f);V gp=v(.725f+rx*cosf(pc),y0,rz*sinf(pc));V qq=v(Q.x-gp.x,(Q.y-gp.y)*.8f,zz-gp.z);g=mn(g,len(qq)-.030f);
        int n=k?10:11;F st=k?.150f:.138f;int i0=(int)(ph/st+.5f);
        for(int i=i0-1;i<=i0+1;i++)for(int row=0;row<2;row++){if(i<0||i>n)continue;F f=(i+row*.5f)*st;if(f>1.55f)continue;F big=(k?.80f:1.f)*(1-.55f*ss(.7f,1.5f,f))*(1-.12f*(i&1))*(row?.62f:1);
          V c0=v(.725f+(rx-row*.045f)*cosf(f),y0,(rz-row*.035f)*sinf(f)),ta=nor(v(-rx*sinf(f),0,rz*cosf(f))),no=nor(v(rz*cosf(f),0,rx*sinf(f)));V upv=nor(add(v(-.16f-row*.3f,sg,0),mul(no,k?.05f:.12f)));
          V zq=v(Q.x,Q.y,zz);T=mn(T,tooth(zq,c0,ta,no,upv,(k?.038f:.050f)*(.7f+.3f*big),(k?.145f:.175f)*big,.020f));if(!i&&!row){V z2=v(Q.x,Q.y,-zz);T=mn(T,tooth(z2,c0,ta,no,upv,.04f,.14f*big,.02f));}}
      }
      if(tg<g)g=tg;
      F sk=d;d=smin(d,g,.012f);if(g<sk+.004f||(H.mo<.030f&&o->gape+o->lift>.08f&&p.x>.42f))H.m=2;
      if(T<d){d=T;H.m=1;}
    }
    F ey=len(e)-.036f;if(ey<d){d=ey;H.m=3;}
    H.x=U.x;H.y=U.y;
  }
  d=smin(d,keel,.05f);
  // 五道鳃
  if(p.x>.05f&&p.x<.75f){for(int i=0;i<5;i++){F gx=.60f-.075f*i-.16f*(p.y+.02f)*(p.y+.02f)*4-.10f*p.y;F l=.185f-.014f*i;F q=mx(fabsf(p.x-gx)-.011f*(1-ss(.35f,1.f,fabsf(p.y+.03f)/l)),fabsf(p.y+.03f)-l);if(fabsf(p.z)>.12f)d=smax(d,-mx(q,-.035f+(-d)*0-(d+.030f)),.014f);}}
  F D=smin(d,fd,.035f);if(fd<d-.01f&&H.m!=1)H.m=0;H.d=D;return H;
}
static void setup(Ctx*C){   // 脊椎：头硬，后面一节节弯
  Pose*p=&C->p;V c=v(.45f,0,0);F av=0,al=0;F ds=2.55f/(NS-1);
  for(int i=0;i<NS;i++){F q=i/(F)(NS-1),w=ss(0,.35f,q);V t=v(cosf(av)*cosf(al),-sinf(av),sinf(al)*cosf(av));/* 朝头 */V side=nor(cross(t,v(0,1,0)));V up=cross(side,t);C->c[i]=c;C->t[i]=t;C->u[i]=up;C->w[i]=side;C->s[i]=.45f-i*ds;
    c=sub(c,mul(t,ds));av+=p->kv*w/(NS-1);al+=(p->kl*(.35f+.65f*q)+p->ph*sinf(q*5.2f+.4f)*1.2f)*w/(NS-1);}
  F cr=cosf(p->roll),sr=sinf(p->roll),cy=cosf(p->yaw),sy=sinf(p->yaw),cp=cosf(p->pitch),sp=sinf(p->pitch),ct=cosf(p->twist),st=sinf(p->twist);
  // 世界→鲨鱼：先绕 z 转回来（在画面里的角度），再绕 y（偏向镜头），再绕 x（翻身）
  V ex=v(cr,sr,0),ey=v(-sr,cr,0),ez=v(0,0,1);
  V X=add(mul(ex,cy),mul(ez,sy)),Z=add(mul(ex,-sy),mul(ez,cy)),Y=ey;
  V Y2=add(mul(Y,ct),mul(Z,st)),Z2=add(mul(Y,-st),mul(Z,ct));(void)cp;(void)sp;
  C->R[0]=X;C->R[1]=Y2;C->R[2]=Z2;
}
static V local(V P,const Ctx*C){   // 画面里的点 → 摆直的鲨鱼里的点
  V q=v(dot(P,C->R[0]),dot(P,C->R[1]),dot(P,C->R[2]));
  if(q.x>.45f&&1){V a=sub(q,C->c[0]);if(a.x>.25f)return q;}
  F bd=1e9;int bi=0;F bt=0;for(int i=0;i<NS-1;i++){V e=sub(C->c[i+1],C->c[i]),w=sub(q,C->c[i]);F t=dot(w,e)/dot(e,e);t=cl(t,i?0:-99,i==NS-2?9:1);V r=sub(w,mul(e,t));F d=dot(r,r);if(d<bd){bd=d;bi=i;bt=t;}}
  F t=cl(bt,0,1);V e=sub(C->c[bi+1],C->c[bi]);V cc=add(C->c[bi],mul(e,bt));V T=nor(add(mul(C->t[bi],1-t),mul(C->t[bi+1],t))),U=nor(add(mul(C->u[bi],1-t),mul(C->u[bi+1],t))),W=nor(add(mul(C->w[bi],1-t),mul(C->w[bi+1],t)));
  V r=sub(q,cc);F ds=C->s[0]-C->s[1];return v(C->s[bi]-bt*ds+dot(r,T),dot(r,U),-dot(r,W)*-1);
}
static F map(V P,const Ctx*C){return shape(local(P,C),&C->p).d;}
static V bent(V l,const Ctx*C){   // 摆直的点 → 画面（给游戏留的标记点）
  F ds=C->s[0]-C->s[1],f=(C->s[0]-l.x)/ds;V q;if(f<0)q=l;else{int i=mn(NS-2,(int)f);F t=f-i;V cc=add(C->c[i],mul(sub(C->c[i+1],C->c[i]),t));q=add(cc,add(mul(C->u[i],l.y),mul(C->w[i],l.z)));}
  return add(add(mul(C->R[0],q.x),mul(C->R[1],q.y)),mul(C->R[2],q.z));
}
static V jaw(V l,const Pose*o,int k){F a=k?-o->gape:o->lift,c=cosf(a),s=sinf(a),x=l.x-HX,y=l.y-HY;return v(HX+c*x-s*y,HY+s*x+c*y,l.z);}
// 长在身上的雷：一棵棵折线闪电，画在摆直的鲨鱼侧面；每一帧换一套，连起来就是电在身上乱窜。粗的是主干，细的是枝
#define MB 900
static F BL[MB][5];static int NB;static unsigned RS;
static F rn(){RS=RS*1664525u+1013904223u;return (RS>>8)/16777216.f;}
static void bolt(F x0,F y0,F x1,F y1,F w,F amp,int lv,int br){
  F P[65][2];int m=1<<lv;P[0][0]=x0;P[0][1]=y0;P[m][0]=x1;P[m][1]=y1;F L=hypotf(x1-x0,y1-y0);
  for(int s=m;s>1;s/=2)for(int i=0;i<m;i+=s){F*A=P[i],*B=P[i+s],*C=P[i+s/2];F l=hypotf(B[0]-A[0],B[1]-A[1]),q=(rn()-.5f)*amp*2;C[0]=(A[0]+B[0])/2-(B[1]-A[1])*q;C[1]=(A[1]+B[1])/2+(B[0]-A[0])*q;(void)l;}
  for(int i=0;i<m&&NB<MB;i++){F u=i/(F)m;F*q=BL[NB++];q[0]=P[i][0];q[1]=P[i][1];q[2]=P[i+1][0];q[3]=P[i+1][1];q[4]=w*(1-.55f*u);}
  for(int k=0;k<br;k++){int i=1+(int)(rn()*(m-2));F an=atan2f(P[i+1][1]-P[i][1],P[i+1][0]-P[i][0])+(rn()<.5f?-1:1)*(.5f+.6f*rn()),l=L*(.16f+.22f*rn());bolt(P[i][0],P[i][1],P[i][0]+cosf(an)*l,P[i][1]+sinf(an)*l,w*.52f,amp,mn(lv,3),br>2?1:0);}
}
static void storm(int seed){NB=0;RS=seed*7919u+17;for(int i=0;i<9;i++)rn();
  F j=rn();bolt(.86f,.20f,-.46f,.20f+.05f*j,.0125f,.17f,5,4);bolt(-.40f,.20f,-1.40f,.02f,.0105f,.16f,5,3);   // 背脊一条主雷
  bolt(.10f,-.02f,-1.10f,-.01f,.0075f,.20f,5,4);                                                      // 侧面一条
  bolt(.02f,.30f,-.29f,.82f,.0110f,.17f,4,3);bolt(-.24f,.30f,-.29f,.60f,.0060f,.2f,4,1);                // 背鳍
  bolt(-1.42f,.04f,-1.98f,.70f,.0105f,.13f,4,3);bolt(-1.46f,.0f,-1.84f,-.42f,.0085f,.14f,4,2);         // 尾巴
  bolt(.80f,.17f,1.12f,.13f,.0070f,.2f,3,1);bolt(1.12f,.10f,1.46f,.03f,.0060f,.2f,3,1);                 // 头顶到鼻尖
  for(int i=0;i<4;i++){F x=.42f-.42f*i-.1f*rn();bolt(x,.10f,x-.16f+.3f*rn(),-.24f+.05f*i,.0052f,.22f,4,1);}   // 往肚子窜的
}
int main(int n,char**a){
  FILE*f=fopen(a[1],"r");char od[400];snprintf(od,400,"%s",a[2]);char nm[64];F x0,y0,wd,hh,ppu;Pose p;int SS=n>3?atoi(a[3]):3;
  while(fscanf(f,"%63s %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %d",nm,&x0,&y0,&wd,&hh,&ppu,&p.roll,&p.yaw,&p.pitch,&p.twist,&p.kv,&p.kl,&p.ph,&p.gape,&p.lift,&p.pec,&p.fin)==17){
    Ctx C;C.p=p;setup(&C);storm(p.fin);int W=wd*ppu+.5f,H=hh*ppu+.5f;float*O=calloc(W*H*5,4);
    #pragma omp parallel for schedule(dynamic,2)
    for(int j=0;j<H;j++)for(int i=0;i<W;i++){F acc[5]={0};
      for(int sj=0;sj<SS;sj++)for(int si=0;si<SS;si++){
        V P=v(x0+(i+(si+.5f)/SS)/ppu,y0-(j+(sj+.5f)/SS)/ppu,2.1f);F nd=9;int hit=0;
        for(int k=0;k<150;k++){F d=map(P,&C);nd=mn(nd,d);if(d<.0022f){hit=1;break;}P.z-=mx(d*.62f,.0022f);if(P.z<-2.1f)break;}
        if(!hit)continue;
        F e=.0045f;V N=nor(v(map(v(P.x+e,P.y,P.z),&C)-map(v(P.x-e,P.y,P.z),&C),map(v(P.x,P.y+e,P.z),&C)-map(v(P.x,P.y-e,P.z),&C),map(v(P.x,P.y,P.z+e),&C)-map(v(P.x,P.y,P.z-e),&C)));
        V lp=local(P,&C);Hit h=shape(lp,&p);
        // 皮肤的小颗粒、旧伤疤
        if(h.m==0){V q=v(lp.x*26,lp.y*40,lp.z*40);F b=.05f;N=nor(add(N,v(b*ns(q),b*ns(v(q.x+31,q.y,q.z)),b*ns(v(q.x,q.y+17,q.z)))));}
        F ao=1;static const F qa[4]={.03f,.08f,.17f,.30f};for(int k=0;k<4;k++){F q=qa[k];ao-=mx(0,q-map(add(P,mul(N,q)),&C))/q*.23f;}ao=cl(ao,.08f,1);
        V Lk=nor(v(-.35f,.80f,.55f)),Lu=nor(v(.25f,-.90f,.30f)),Lb=nor(v(.90f,.15f,-.45f)),Lc=nor(v(-.9f,.1f,-.4f));
        F sh=1;{V q=add(P,mul(N,.02f));F t=.03f;for(int k=0;k<22;k++){F d=map(add(q,mul(Lk,t)),&C);if(d<.002f){sh=.0f;break;}sh=mn(sh,d*9/t);t+=mx(d*.8f,.02f);if(t>1.2f)break;}sh=.25f+.75f*sh;}
        F di=mx(dot(N,Lk),0)*sh,du=mx(dot(N,Lu),0),db=mx(dot(N,Lb),0),dc=mx(dot(N,Lc),0),fr=powf(1-cl(N.z,0,1),2.6f);V hv=nor(add(Lk,v(0,0,1)));F sp=powf(mx(dot(N,hv),0),46)*sh,sp2=powf(mx(dot(N,nor(add(Lu,v(0,0,1)))),0),26);
        V col;
        if(h.m==1){F g=ss(HY-.18f,HY+.02f,h.y);col=v(.80f,.88f,1.f);F s=.50f+.55f*di+.40f*du+.18f*fr;s*=.62f+.38f*ao;col=v(col.x*s+.9f*sp,col.y*s+.9f*sp,col.z*s*1.04f+.9f*sp);F gg=ss(HY-.02f,HY+.05f,h.y)+ss(HY-.05f,HY-.12f,h.y)*.0f;(void)gg;col=add(col,mul(v(.10f,.24f,.50f),(1-g)*.0f+.35f*fr));F zz=ss(.10f,.0f,fabsf(ns(v(lp.x*17+p.fin*3,lp.y*9,lp.z*15))));col=add(col,mul(v(.25f,.55f,1.f),zz*.55f));}
        else if(h.m==2){F deep=ss(1.12f,.62f,lp.x);F v1=fbm(v(lp.x*7,lp.y*9,lp.z*9));F s=.25f+.6f*di+.5f*du;col=v(.30f*s,.05f*s,.16f*s);F g=deep*(.8f+.6f*v1);col=add(col,v(.75f*g*g*g+.10f*g,.85f*g*g*g+.16f*g*g,1.15f*g*g+.25f*g));F cr=ss(.06f,.0f,fabsf(ns(v(lp.x*5+3,lp.y*7,lp.z*7))));col=add(col,mul(v(.45f,.62f,1.f),cr*.8f*deep));col=add(col,mul(v(.7f,.8f,1.f),sp*.7f+sp2*.4f));}
        else if(h.m==3){F q=ss(.20f,.85f,N.z);col=v(mix(.45f,1.f,q),mix(.75f,1.f,q),1.f);}
        else{
          F bn=lp.y+.035f*fbm(v(lp.x*3.4f,lp.z*3,1))+.02f*ns(v(lp.x*11,lp.y*9,lp.z*9))+.02f;F hd=ss(.6f,1.1f,h.x);F be=ss(-.02f-.03f*hd,-.10f-.03f*hd,(lp.x>.42f?h.y+.02f*fbm(v(lp.x*3.4f,lp.z*3,1)):bn));if(lp.x<-1.36f)be=0;   // 背深肚浅，中间一条参差的界线
          if(lp.y<-.24f&&lp.x>-.3f&&lp.x<.55f&&fabsf(lp.z)>.2f)be*=1-.86f*ss(-.24f,-.42f,lp.y);if(lp.y<-.17f&&lp.x<-.38f)be*=.35f;
          F mt=.5f+.5f*fbm(v(lp.x*2.2f,lp.y*3,lp.z*3)),fin=ns(v(lp.x*34,lp.y*34,lp.z*34));
          V dk=v(.014f+.014f*mt,.013f+.014f*mt,.046f+.040f*mt),lt=v(.17f+.05f*mt,.19f+.06f*mt,.40f+.10f*mt);V b=v(mix(dk.x,lt.x,be),mix(dk.y,lt.y,be),mix(dk.z,lt.z,be));b=mul(b,1+.16f*fin+.10f*ns(v(lp.x*70,lp.y*70,lp.z*70)));
          for(int k=0;k<4;k++){static const F S[4][4]={{.98f,.13f,.80f,.17f},{.93f,.16f,.79f,.21f},{.02f,.08f,-.20f,.15f},{-.03f,.02f,-.22f,.08f}};F ex=S[k][2]-S[k][0],ey=S[k][3]-S[k][1],wx=lp.x-S[k][0],wy=lp.y-S[k][1],t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey),0,1),r=hypotf(wx-ex*t,wy-ey*t+.01f*sinf(t*6));F q=ss(.010f,.003f,r)*(lp.z>0);b=v(mix(b.x,.16f,q*.6f),mix(b.y,.18f,q*.6f),mix(b.z,.30f,q*.6f));}   // 旧伤
          F amb=(.30f+.25f*N.y)*ao;
          col=v(b.x*(amb*.7f+1.75f*di),b.y*(amb*.8f+1.75f*di),b.z*(amb+1.85f*di));
          col=add(col,mul(v(.07f+b.x*.75f,.10f+b.y*.95f,.34f+b.z*1.05f),du*(.10f+.90f*ao)*.52f));          // 地上的雷往上照
          col=add(col,mul(v(.26f,.50f,1.f),db*db*.50f*ao+dc*dc*.34f*ao));
          col=add(col,mul(v(.46f,.74f,1.f),fr*(.20f+.80f*ao)*.88f));                                       // 边上一圈亮
          col=add(col,mul(v(.62f,.72f,1.f),(sp*.95f+sp2*.25f+.20f*powf(mx(dot(N,hv),0),9)*sh)*ao));
          if(lp.x>.05f&&lp.x<.75f&&fabsf(lp.y+.03f)<.19f&&lp.y<.5f){F q=1e9;for(int i=0;i<5;i++){F gx=.60f-.075f*i-.16f*(lp.y+.02f)*(lp.y+.02f)*4-.10f*lp.y;q=mn(q,fabsf(lp.x-gx));}F e2=ss(.21f,.12f,fabsf(lp.y+.03f)),g=ss(.017f,.004f,q)*e2;col=add(col,mul(v(.30f,.46f,1.f),g*.9f+.30f*expf(-q*46)*e2));F gl=ss(.009f,.002f,q)*e2;col=add(col,mul(v(.75f,.92f,1.f),gl*1.1f));}   // 鳃缝里透出来的雷光
          // 皮底下透出来的细雷：侧线一条，背上几道
          F lw=fabsf(lp.y-.055f-.012f*sinf(lp.x*9)-.010f*ns(v(lp.x*16,0,3)));F ll=ss(.011f,.002f,lw)*(lp.x<.70f&&lp.x>-1.45f&&lp.y<.4f)*(.55f+.45f*ns(v(lp.x*6,2,1)));F ln=fabsf(ns(v(lp.x*3.1f+.35f*ns(v(lp.x*9,lp.y*9,0)),lp.y*4.2f+.3f*ns(v(lp.x*8,lp.y*8,5)),lp.z*2.f)));F vn=ss(.030f,.004f,ln)*ss(.02f,.2f,ns(v(lp.x*1.7f+9,lp.y*2,lp.z*2))+.12f)*(1-be);
          F E=mx(0,ll)*.30f+vn*.22f;col=add(col,mul(v(.34f,.60f,1.f),E));
          {F c1=0,h1=0;for(int k=0;k<NB;k++){F*q=BL[k],ex=q[2]-q[0],ey=q[3]-q[1],wx=lp.x-q[0],wy=lp.y-q[1];if(fabsf(wx)>.45f||fabsf(wy)>.45f)continue;F t=cl((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-9f),0,1),r=hypotf(wx-ex*t,wy-ey*t);c1=mx(c1,ss(q[4]*1.15f,q[4]*.45f,r));h1=mx(h1,expf(-r/(q[4]*3.4f))*(.35f+q[4]*52));}
           F far=lp.z>-.02f||fabsf(lp.y)>.36f||lp.x<-1.4f?1:.25f;col=add(col,mul(v(.24f,.30f,1.05f),h1*.66f*far));col=v(mix(col.x,.93f,c1*far),mix(col.y,.98f,c1*far),mix(col.z,1.f,c1*far));}
          {F ed=1e9;ed=mn(ed,fabsf(poly(lp.x,lp.y,DOR,18)));if(lp.y<.30f)ed=1e9;if(lp.x<-1.40f)ed=mn(ed,fabsf(poly(lp.x,lp.y,CAU,24)));F q=.55f+.75f*ns(v(lp.x*13+p.fin*5,lp.y*13,p.fin));q=cl(q,0,1.2f);col=add(col,mul(v(.42f,.62f,1.f),ss(.045f,.0f,ed)*q*.95f));col=add(col,mul(v(.8f,.9f,1.f),ss(.014f,.0f,ed)*q*.9f));}   // 鳍和尾巴的边在放电
        }
        F gm=1/1.15f;acc[0]+=powf(cl(col.x,0,1),gm);acc[1]+=powf(cl(col.y,0,1),gm);acc[2]+=powf(cl(col.z,0,1),gm);acc[3]+=1;
        // 朝镜头那半边的嘴唇和牙：要盖在被咬的人前面
        F m=0;V g=nor(C.R[2]);(void)g;if(lp.z>.0f&&lp.x>.62f&&h.x<1.42f){if(h.m==1)m=1;else if(h.m==0){F a0=-p.gape;V q=v(lp.x-HX,lp.y-HY,0);F ly=HY-sinf(a0)*q.x+cosf(a0)*q.y;F u=fabsf(h.y-HY),l=fabsf(ly-HY);m=1-ss(.05f,.11f,mn(u,l));}else if(h.m==2)m=lp.z>.12f?1:0;}
        acc[4]+=m;
      }
      F q=1.f/(SS*SS);float*o=O+(j*W+i)*5;F A=acc[3]*q;if(acc[3]>0)for(int k=0;k<3;k++)o[k]=acc[k]/acc[3];o[3]=A;o[4]=acc[3]>0?acc[4]/acc[3]:0;}
    char fn[500];snprintf(fn,500,"%s/%s.raw",od,nm);FILE*g=fopen(fn,"wb");int hd[2]={W,H};fwrite(hd,4,2,g);fwrite(O,4,W*H*5,g);fclose(g);free(O);
    // 标记点：背脊、侧线、眼、上下牙尖、嘴中间、尾尖、鳍尖
    printf("{\"n\":\"%s\",\"w\":%d,\"h\":%d",nm,W,H);
    #define PT(P) printf("[%.3f,%.3f]",(P).x,(P).y)
    printf(",\"ridge\":[");for(int i=0;i<=12;i++){F x=1.25f-i*(2.65f/12),o[3];prof(x,o);V l=v(x,o[0],0);if(x>.42f)l=jaw(l,&p,0);if(i)printf(",");PT(bent(l,&C));}
    printf("],\"side\":[");for(int i=0;i<=12;i++){F x=.72f-i*(2.1f/12),o[3];prof(x,o);if(i)printf(",");PT(bent(v(x,.055f,o[2]*.98f),&C));}
    printf("],\"belly\":[");for(int i=0;i<=10;i++){F x=.6f-i*(2.0f/10),o[3];prof(x,o);if(i)printf(",");PT(bent(v(x,-o[1],0),&C));}
    printf("],\"eye\":");PT(bent(jaw(v(1.075f,.055f,.305f),&p,0),&C));printf(",\"nose\":");PT(bent(jaw(v(1.60f,0,0),&p,0),&C));
    printf(",\"ut\":");PT(bent(jaw(v(1.27f,HY-.14f,0),&p,0),&C));printf(",\"lt\":");PT(bent(jaw(v(1.2f,HY+.10f,0),&p,1),&C));
    {V u=jaw(v(1.02f,HY,0),&p,0),l=jaw(v(1.02f,HY,0),&p,1);printf(",\"mouth\":");PT(bent(mul(add(u,l),.5f),&C));}
    printf(",\"tail\":");PT(bent(v(-2.03f,.74f,0),&C));printf(",\"tailb\":");PT(bent(v(-1.87f,-.47f,0),&C));printf(",\"dor\":");PT(bent(v(-.33f,.86f,0),&C));printf(",\"root\":");PT(bent(v(-.1f,0,0),&C));printf("}\n");fflush(stdout);
  }
  return 0;}
