// 熔岩巨龙：读零件单（圆柱段 / 椭球），用格子加速，透视镜头，鳞片 + 黑岩 + 缝里的熔岩光
#include "lib.h"
typedef struct{int t,m,op;F k;V a,b;F r1,r2,u0,u1;V up,up2;V ax,ay,az,rr;V c;F R;}Pr;
typedef struct{int ty;V c1,c2,e;F spec,em,f;}Mt;
static Pr P[6000];static int nP;static Mt M[24];static F MG=.34f,CS=.22f;static V lo,hi;static int gx,gy,gz;static int*gs,*gl;
static F prim(const Pr*q,V p,F*u,V*ct,F*t0){if(q->t==0){V d=sub(q->b,q->a),w=sub(p,q->a);F t=cl(dot(w,d)/(dot(d,d)+1e-9f),0,1);*t0=t;*u=mix(q->u0,q->u1,t);*ct=add(q->a,mul(d,t));return len(sub(p,*ct))-mix(q->r1,q->r2,t);}
 V w=sub(p,q->a);w=v(dot(w,q->ax),dot(w,q->ay),dot(w,q->az));V A=v(w.x/q->rr.x,w.y/q->rr.y,w.z/q->rr.z),B=v(A.x/q->rr.x,A.y/q->rr.y,A.z/q->rr.z);F k0=len(A);*u=w.x;*t0=0;*ct=q->a;return k0*(k0-1)/(len(B)+1e-6f);}
typedef struct{F d;int i;F u;V ct;F t;F g;}Hit;
// 鳞：错开的一排排，后一片压前一片。返回高低，*gap 是缝里有多深，*id 每片不一样
static F scale(F u,F a,F f,F*gap,F*id){F best=0,g=1;*id=0;F U=u*f,A0=a*f;int r0=(int)floorf(U);for(int r=r0-1;r<=r0+1;r++){F s=(r&1)*.5f;int c=(int)floorf(A0+s);for(int k=c;k<=c;k++){F x=U-r,y=A0+s-k-.5f;   // x：从根(0)到尖(1.5)
   if(x<0||x>1.62f)continue;F w=.62f*sqrtf(mx(0,1-powf(x/1.62f,3.2f)));F e=w-fabsf(y);if(e<=0)continue;F h=(.30f+.70f*x/1.62f)*ss(0,.10f,e)*ss(1.62f,1.52f,x)-.35f*fabsf(y)*fabsf(y)*1.2f+.10f*ss(.05f,.0f,fabsf(y));if(h>best){best=h;g=1-ss(0,.13f,mn(e,(1.62f-x)*.8f));*id=hsh(r,k,5);}}}
 *gap=best<=.02f?.45f:g;return best;}
static F surf(const Pr*q,const Mt*m,V p,V ct,F u,F t,F*gap,F*id,F*bel){V d=nor(sub(q->b,q->a)),up=nor(mixv(q->up,q->up2,t)),r=nor(sub(p,ct)),sd=cross(d,up);F a=atan2f(dot(r,sd),dot(r,up)),rad=mix(q->r1,q->r2,t);*bel=ss(2.25f,2.45f,fabsf(a));
 F f=m->f;if(*bel>.5f){F x=fr(u*f*.55f);*gap=ss(.10f,.0f,x)+ss(.93f,1.f,x)+ss(.10f,.0f,(fabsf(a)-2.35f))*.6f;*gap=cl(*gap,0,1);*id=hsh((int)floorf(u*f*.55f),3,3);return .55f*ss(0,.3f,x)*ss(1.02f,.80f,x);}
 F n=roundf(6.28318f*rad*f)/6.28318f;(void)n;F A=a*(m->em>=0?.62f*7/f:1);return scale(u,A,f,gap,id);}
static Hit map(V p,int det){Hit h={MG*.8f,-1,0,p,0,0};if(p.x<=lo.x||p.y<=lo.y||p.z<=lo.z||p.x>=hi.x||p.y>=hi.y||p.z>=hi.z){V c=v(cl(p.x,lo.x,hi.x),cl(p.y,lo.y,hi.y),cl(p.z,lo.z,hi.z));h.d=len(sub(p,c))+.03f;return h;}
 int c=((int)((p.z-lo.z)/CS)*gy+(int)((p.y-lo.y)/CS))*gx+(int)((p.x-lo.x)/CS);F best=9;int first=1;for(int j=gs[c];j<gs[c+1];j++){const Pr*q=P+gl[j];F u,t;V ct;F d=prim(q,p,&u,&ct,&t);if(first){h.d=9;first=0;}
  if(q->op){F a=-d,k=q->k,tt=cl(.5f-.5f*(h.d-a)/k,0,1);F nd=mix(h.d,a,tt)+k*tt*(1-tt);if(a>h.d){h.i=gl[j];h.u=u;h.ct=ct;h.t=t;}h.d=nd;continue;}
  if(d<best){best=d;h.i=gl[j];h.u=u;h.ct=ct;h.t=t;}F k=q->k;if(k>0&&h.d<8){F tt=cl(.5f+.5f*(h.d-d)/k,0,1);h.d=mix(h.d,d,tt)-k*tt*(1-tt);}else h.d=mn(h.d,d);}
 if(h.d>MG*.8f)h.d=MG*.8f;
 if(det&&h.d<.12f&&h.i>=0){const Mt*m=M+P[h.i].m;if(m->ty==1&&P[h.i].t==0){F g,id,b;F s=surf(P+h.i,m,p,h.ct,h.u,h.t,&g,&id,&b);h.d-=s*.42f/m->f*1.0f-.01f;}else if(m->ty==2){h.d-=.035f*fbm(mul(p,3.2f*m->f),4)+.010f*(1-4*fabsf(ns(mul(p,2.4f*m->f))))*0;}else if(m->ty==3){h.d-=.012f*sinf(h.u*42)*ss(.02f,.07f,mix(P[h.i].r1,P[h.i].r2,h.t));}}
 return h;}
static V LT[8];static V LC[8];static F LR[8];static int nL;static V SKYT={.05f,.02f,.03f},SKYB={.55f,.16f,.04f},KEYD={-.4f,.75f,.55f},KEYC={1.5f,.75f,.42f},RIMD={.6f,.3f,-.75f},RIMC={2.6f,1.1f,.4f};static F HOT=1,COLD=0;
static F shadow(V o,V d,F T){F s=1,t=.05f;for(int k=0;k<34;k++){F h=map(add(o,mul(d,t)),0).d;if(h<.003f)return 0;s=mn(s,h*9/t);t+=cl(h,.03f,.4f);if(t>T)break;}return s;}
static F T0=0,T1=1e8;int main(int n,char**A){ninit();if(getenv("T0"))T0=atof(getenv("T0"));if(getenv("T1"))T1=atof(getenv("T1"));FILE*f=fopen(A[1],"r");int W=atoi(A[3]),H=atoi(A[4]),SS=atoi(A[5]);V cp={0,0,10},ct={0,0,0},cu={0,1,0};F fov=40;char t[8];
 while(fscanf(f,"%7s",t)==1){
  if(t[0]=='C'){fscanf(f,"%f %f %f %f %f %f %f %f",&cp.x,&cp.y,&cp.z,&ct.x,&ct.y,&ct.z,&fov,&cu.x);cu=v(sinf(cu.x),cosf(cu.x),0);}
  else if(t[0]=='M'){int i;fscanf(f,"%d",&i);Mt*m=M+i;fscanf(f,"%d %f %f %f %f %f %f %f %f %f %f %f %f",&m->ty,&m->c1.x,&m->c1.y,&m->c1.z,&m->c2.x,&m->c2.y,&m->c2.z,&m->e.x,&m->e.y,&m->e.z,&m->spec,&m->em,&m->f);}
  else if(t[0]=='L'){fscanf(f,"%f %f %f %f %f %f %f",&LT[nL].x,&LT[nL].y,&LT[nL].z,&LC[nL].x,&LC[nL].y,&LC[nL].z,&LR[nL]);nL++;}
  else if(t[0]=='S'){fscanf(f,"%f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f",&SKYT.x,&SKYT.y,&SKYT.z,&SKYB.x,&SKYB.y,&SKYB.z,&KEYD.x,&KEYD.y,&KEYD.z,&KEYC.x,&KEYC.y,&KEYC.z,&RIMD.x,&RIMD.y,&RIMD.z,&RIMC.x,&RIMC.y,&RIMC.z,&HOT,&COLD);}
  else if(t[0]=='P'){Pr*q=P+nP++;memset(q,0,sizeof*q);fscanf(f,"%d %d %d %f",&q->t,&q->m,&q->op,&q->k);if(q->t==0){fscanf(f,"%f %f %f %f %f %f %f %f %f %f %f %f %f %f %f %f",&q->a.x,&q->a.y,&q->a.z,&q->b.x,&q->b.y,&q->b.z,&q->r1,&q->r2,&q->u0,&q->u1,&q->up.x,&q->up.y,&q->up.z,&q->up2.x,&q->up2.y,&q->up2.z);q->c=mul(add(q->a,q->b),.5f);q->R=len(sub(q->a,q->b))/2+mx(q->r1,q->r2);}
   else{fscanf(f,"%f %f %f %f %f %f %f %f %f %f %f %f %f %f %f",&q->a.x,&q->a.y,&q->a.z,&q->rr.x,&q->rr.y,&q->rr.z,&q->ax.x,&q->ax.y,&q->ax.z,&q->ay.x,&q->ay.y,&q->ay.z,&q->az.x,&q->az.y,&q->az.z);q->c=q->a;q->R=mx(q->rr.x,mx(q->rr.y,q->rr.z));}}}
 fclose(f);KEYD=nor(KEYD);RIMD=nor(RIMD);
 lo=v(1e9,1e9,1e9);hi=v(-1e9,-1e9,-1e9);for(int i=0;i<nP;i++){Pr*q=P+i;if(q->op)continue;V e=v(q->R+MG,q->R+MG,q->R+MG),a=sub(q->c,e),b=add(q->c,e);lo=v(mn(lo.x,a.x),mn(lo.y,a.y),mn(lo.z,a.z));hi=v(mx(hi.x,b.x),mx(hi.y,b.y),mx(hi.z,b.z));}
 {F v3=(hi.x-lo.x)*(hi.y-lo.y)*(hi.z-lo.z);CS=mx(.10f,cbrtf(v3/1.2e6f));}gx=(hi.x-lo.x)/CS+1;gy=(hi.y-lo.y)/CS+1;gz=(hi.z-lo.z)/CS+1;int nc=gx*gy*gz;gs=calloc(nc+2,4);
 F hd=CS*.87f;for(int pass=0;pass<2;pass++){for(int i=0;i<nP;i++){Pr*q=P+i;F m=q->R+MG+hd+q->k;int x0=cl((q->c.x-m-lo.x)/CS,0,gx-1),x1=cl((q->c.x+m-lo.x)/CS,0,gx-1),y0=cl((q->c.y-m-lo.y)/CS,0,gy-1),y1=cl((q->c.y+m-lo.y)/CS,0,gy-1),z0=cl((q->c.z-m-lo.z)/CS,0,gz-1),z1=cl((q->c.z+m-lo.z)/CS,0,gz-1);
   for(int z=z0;z<=z1;z++)for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){V c=v(lo.x+(x+.5f)*CS,lo.y+(y+.5f)*CS,lo.z+(z+.5f)*CS);F u,tt;V cc;F d=q->t==0?prim(q,c,&u,&cc,&tt):len(sub(c,q->c))-q->R;if(d>MG+hd+q->k*.5f)continue;int k=(z*gy+y)*gx+x;if(pass==0)gs[k+1]++;else gl[gs[k]+gs[nc+1]*0+(gs[k+1]>=0?0:0)]=i,gs[k]++;}}
  if(pass==0){for(int k=0;k<nc;k++)gs[k+1]+=gs[k];gl=malloc(4*(gs[nc]+1));}else{for(int k=nc;k>0;k--)gs[k]=gs[k-1];gs[0]=0;}}
 fprintf(stderr,"prims %d grid %dx%dx%d cs %.3f refs %d\n",nP,gx,gy,gz,CS,gs[nc]);
 V fw=nor(sub(ct,cp)),rt=nor(cross(fw,cu)),up=cross(rt,fw);F tn=tanf(fov*.5f*3.14159f/180);
 // 投影点：给画面上放人、放火用
 {char nm[300];snprintf(nm,300,"%s.pts",A[2]);FILE*g=fopen(nm,"w");FILE*h=fopen(A[1],"r");char L[400];while(fgets(L,400,h))if(L[0]=='Q'){char id[40];V q;sscanf(L+1,"%39s %f %f %f",id,&q.x,&q.y,&q.z);V w=sub(q,cp);F z=dot(w,fw);fprintf(g,"%s %.1f %.1f %.2f\n",id,W*.5f+dot(w,rt)/z/tn*H*.5f,H*.5f-dot(w,up)/z/tn*H*.5f,H*.5f/tn/z);}fclose(g);fclose(h);}
 F*O=calloc((size_t)W*H*4,4);
#pragma omp parallel for schedule(dynamic,1)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){F ac[4]={0};for(int s=0;s<SS*SS;s++){F X=(i+(s%SS+.5f)/SS-W*.5f)/(H*.5f)*tn,Y=-(j+(s/SS+.5f)/SS-H*.5f)/(H*.5f)*tn;V d=nor(add(fw,add(mul(rt,X),mul(up,Y))));
   // 进盒子
   F ta=0,tb=1e9;{F*o=&cp.x,*D=&d.x,*l=&lo.x,*h=&hi.x;for(int k=0;k<3;k++){F iv=1/(fabsf(D[k])<1e-7f?1e-7f:D[k]),a=(l[k]-o[k])*iv,b=(h[k]-o[k])*iv;if(a>b){F q=a;a=b;b=q;}ta=mx(ta,a);tb=mn(tb,b);}}{F c=1/mx(.2f,dot(d,fw));ta=mx(ta,T0*c);tb=mn(tb,T1*c);}if(ta>=tb)continue;
   F t=ta+.001f;Hit h;int ok=0;F eps=.0011f;for(int k=0;k<300;k++){h=map(add(cp,mul(d,t)),1);if(h.d<eps*mx(1,t*.35f)){ok=h.i>=0;break;}t+=mx(h.d*.62f,.002f);if(t>tb)break;}if(!ok)continue;
   V p=add(cp,mul(d,t));F e=.0016f*mx(1,t*.3f);V N=nor(v(map(v(p.x+e,p.y,p.z),1).d-map(v(p.x-e,p.y,p.z),1).d,map(v(p.x,p.y+e,p.z),1).d-map(v(p.x,p.y-e,p.z),1).d,map(v(p.x,p.y,p.z+e),1).d-map(v(p.x,p.y,p.z-e),1).d));
   const Pr*q=P+h.i;const Mt*m=M+q->m;F tnz=.5f+fbm(mul(p,4),4),fine=ns(mul(p,34));V b=mixv(m->c1,m->c2,cl(tnz+.2f*fine,0,1));V em=v(0,0,0);F gl=m->spec,sh=36;F heat=ss(-.30f,.40f,fbm(add(mul(p,.62f),v(3,5,1)),3)+.05f);
   if(m->ty==1&&q->t==0){F g,id,bel;surf(q,m,p,h.ct,h.u,h.t,&g,&id,&bel);b=mul(b,(.72f+.45f*(id*.5f+.5f))*(1-.55f*g));if(bel>.5f)b=add(mul(b,1.1f),v(.05f,.022f,.012f));F hh=g*(.22f+1.0f*heat+.45f*bel)*HOT;em=mul(fire(hh*.95f),1.15f*m->em);b=mul(b,1-.9f*COLD*0);}
   else if(m->ty==2){F e2;V w=mul(p,3.0f*m->f);w=add(w,v(.45f*ns(mul(p,5)),.45f*ns(add(mul(p,5),v(9,1,0))),.4f*ns(add(mul(p,5),v(0,7,2)))));voro(w,&e2,0);F c=ss(.10f,.0f,e2);b=mul(b,1-.6f*c);em=mul(fire(c*(.10f+1.05f*heat)*HOT*.95f),1.1f*m->em);N=nor(add(N,mul(v(ns(mul(p,19)),ns(add(mul(p,19),v(5,0,0))),ns(add(mul(p,19),v(0,5,0)))),.16f)));}
   else if(m->ty==3){F u=(h.u-q->u0+0)*0+h.u;F th=ss(.55f,.0f,fr(u*.0f)+u*0);(void)th;b=mul(b,.8f+.35f*fine);F tip=ss(.16f,.0f,mix(q->r1,q->r2,h.t)*m->f);em=mul(fire(.75f*tip*HOT),m->em);}   // 角 / 爪：尖上发红
   else if(m->ty==4){em=mul(m->e,m->em*(HOT>.05f?1:0)+.0f);}   // 眼、发光
   else if(m->ty==5){F u=h.u;F k=ss(0,1,u);F s2=1-1.6f*fabsf(ns(v(p.x*9,p.y*9,p.z*9)));em=mul(fire((.17f+.52f*k*k+.20f*mx(0,s2)*k)*HOT),m->em);b=mul(b,1-.5f*k);}   // 鬃毛：越到尖越亮
   else if(m->ty==6){F lv=dot(N,mul(d,-1));em=mul(fire((.45f+.5f*lv+.25f*fbm(mul(p,7),3))*HOT),m->em);}   // 喉咙
   F ao=1;static const F qa[4]={.04f,.10f,.20f,.27f};for(int k=0;k<4;k++)ao-=mx(0,qa[k]-map(add(p,mul(N,qa[k])),0).d)/qa[k]*.24f;ao=cl(ao,.05f,1);V o=add(p,mul(N,.012f)),R=sub(d,mul(N,2*dot(d,N)));F nv=mx(-dot(d,N),0),fz=powf(1-nv,4);
   F ks=mx(dot(N,KEYD),0);if(ks>0)ks*=shadow(o,KEYD,5);F rs=mx(dot(N,RIMD),0);if(rs>0)rs*=shadow(o,RIMD,2.5f);
   V c=had(b,mul(mixv(SKYB,SKYT,.5f+.5f*N.y),ao*1.4f));c=add(c,mul(had(b,KEYC),ks*1.6f));c=add(c,mul(had(add(b,v(.03f,.03f,.03f)),RIMC),rs*1.3f));
   V hk=nor(sub(KEYD,d)),hr=nor(sub(RIMD,d));c=add(c,mul(KEYC,gl*powf(mx(dot(N,hk),0),sh)*ks*1.3f));c=add(c,mul(RIMC,gl*powf(mx(dot(N,hr),0),20)*rs));
   c=add(c,mul(mixv(SKYB,SKYT,.5f+.5f*R.y),gl*(.10f+.9f*fz)*ao*1.6f));
   for(int k=0;k<nL;k++){V l=sub(LT[k],p);F D=len(l);l=mul(l,1/D);F w=mx(dot(N,l)*.8f+.2f,0)/(1+D*D/(LR[k]*LR[k]));if(w>.01f){c=add(c,mul(had(b,LC[k]),w*(.3f+.7f*ao)));V hh=nor(sub(l,d));c=add(c,mul(LC[k],gl*.5f*powf(mx(dot(N,hh),0),24)*w));}}
   c=add(c,em);ac[0]+=aces(c.x);ac[1]+=aces(c.y);ac[2]+=aces(c.z);ac[3]+=1;}
  F*o=O+((size_t)j*W+i)*4;for(int k=0;k<3;k++)o[k]=ac[3]>0?ac[k]/ac[3]:0;o[3]=ac[3]/(SS*SS);}
 char fn[300];snprintf(fn,300,"%s.raw",A[2]);save(fn,O,W,H);return 0;}
