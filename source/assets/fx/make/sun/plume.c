// 立体的烟、火、云。模式 0 喷发的火柱（从 y=0 冲上去、顶上摊开）；1 一大片压着的云（光在云后面 / 下面）；2 贴地滚开的一团
#include "lib.h"
static int md;static F A1=1,A2=1;static V LP={0,1,0};
static F den(V p,F*T){*T=0;F y=p.y;
 if(md==0){if(y<-.05f)return 0;F r=hypotf(p.x,p.z);F hY=A1;F w=.46f+.05f*y+.55f*expf(-y*1.3f)+1.9f*ss(hY*.52f,hY*1.0f,y)*ss(hY*1.42f,hY,y);F cap=ss(hY*1.30f,hY*1.0f,y);
   V q=v(p.x*2.1f,p.y*1.75f-.55f*r,p.z*2.1f);V wv=v(ns(mul(p,1.1f)),ns(add(mul(p,1.1f),v(7,2,1))),ns(add(mul(p,1.1f),v(1,9,4))));q=add(q,mul(wv,.55f));F b=bil(q,6),b2=bil(add(mul(q,.40f),v(3,1,4)),3);F s=(w-r)/(.30f+.30f*w)+(b-.36f)*2.3f+(b2-.36f)*2.1f;s=mn(s,((w-r)/(.30f+.30f*w)+.55f)*2.5f);F d=ss(.0f,.22f,s)*cap;
   F u=r/w;F up=mx(0,1-y/(hY*.92f));*T=(1.25f*powf(mx(0,1.02f-u),.8f)*(.35f+.65f*up)+.9f*up*1.6f*mx(0,.34f-b)+.55f*expf(-y*1.6f)+.35f*ss(hY*.5f,hY*.8f,y)*mx(0,.9f-u)*0)*ss(-.05f,.55f,up+.12f);return d;}
 if(md==1){F b=bil(v(p.x*.55f,p.y*1.0f,p.z*.55f),6),b2=bil(add(mul(p,.17f),v(3,1,4)),3);F u=(p.y-A1);F s=.75f-fabsf(u)/.95f+(.38f-b)*2.0f+(.36f-b2)*2.2f;F X=p.x-LP.x,Z=p.z-LP.z;if(A2>0){F r=sqrtf(X*X+Z*Z);s-=2.4f*ss(A2*1.35f,A2*.6f,r+.5f*(b2-.4f));}return ss(0,.30f,s);}
 if(md==2){if(y<-.05f)return 0;F r=hypotf(p.x,p.z*1.25f);V q=v(p.x*2.3f,p.y*2.3f,p.z*2.3f);V wv=v(ns(mul(p,1.3f)),ns(add(mul(p,1.3f),v(7,2,1))),ns(add(mul(p,1.3f),v(1,9,4))));q=add(q,mul(wv,.5f));F b=bil(q,6),b2=bil(add(mul(q,.40f),v(3,1,4)),3);F rr=A1;F dome=1-hypotf(r/rr,y/(rr*A2));F roll=1-hypotf(r-rr*.95f,y-.10f)/(.42f);F s=mx(dome*1.9f,roll)+(b-.36f)*2.1f+(b2-.36f)*1.9f;s=mn(s,(mx(dome,roll)+.22f)*3.f);*T=1.5f*mx(0,dome*1.1f+.02f)+.8f*1.6f*mx(0,.34f-b)*ss(1.1f,.3f,r/rr)+.25f*expf(-y*3)*ss(1.3f,.5f,r/rr);return ss(0,.22f,s);}
 return 0;}
int main(int n,char**A){ninit();md=atoi(A[1]);int W=atoi(A[2]),H=atoi(A[3]);const char*fn=A[4];V cp=v(atof(A[5]),atof(A[6]),atof(A[7])),ct=v(atof(A[8]),atof(A[9]),atof(A[10]));F fov=atof(A[11]);A1=atof(A[12]);A2=atof(A[13]);LP=v(atof(A[14]),atof(A[15]),atof(A[16]));V LCc=v(atof(A[17]),atof(A[18]),atof(A[19])),AM=v(atof(A[20]),atof(A[21]),atof(A[22]));F hot=atof(A[23]);
 V fw=nor(sub(ct,cp)),rt=nor(cross(fw,v(0,1,0))),up=cross(rt,fw);F tn=tanf(fov*.5f*3.14159f/180);F*O=calloc((size_t)W*H*4,4);
 F Z0=md==1?1.5f:1,ST=md==1?.13f:md==0?.055f:.045f;
#pragma omp parallel for schedule(dynamic,2)
 for(int j=0;j<H;j++)for(int i=0;i<W;i++){F X=(i+.5f-W*.5f)/(H*.5f)*tn,Y=-(j+.5f-H*.5f)/(H*.5f)*tn;V d=nor(add(fw,add(mul(rt,X),mul(up,Y))));F ta=0,tb=0;
  V lo,hi;if(md==0){lo=v(-3.4f,-.05f,-3.0f);hi=v(3.4f,A1*1.35f,3.0f);}else if(md==1){lo=v(-26,A1-1.7f,-30);hi=v(26,A1+1.7f,8);}else{lo=v(-A1*1.7f,-.05f,-A1*1.4f);hi=v(A1*1.7f,A1*A2*1.35f+.2f,A1*1.4f);}
  {ta=0;tb=1e9;F*o=&cp.x,*D=&d.x,*l=&lo.x,*h=&hi.x;for(int k=0;k<3;k++){F iv=1/(fabsf(D[k])<1e-6f?1e-6f:D[k]),a=(l[k]-o[k])*iv,b=(h[k]-o[k])*iv;if(a>b){F q=a;a=b;b=q;}ta=mx(ta,a);tb=mn(tb,b);}}if(ta>=tb)continue;ta=mx(ta,md==1?Z0:.2f);
  static const int NS=5;V cs=v(0,0,0);F as=0;for(int sm=0;sm<NS;sm++){F t=ta+ST*((sm+hsh(i,j,7)*.5f+.5f)/NS),tr=1;V c=v(0,0,0);int cnt=0;while(t<tb&&tr>.012f&&cnt++<(md==1?260:420)){V p=add(cp,mul(d,t));F T;F q=den(p,&T);F st=ST*(md==1?mx(1,t*.10f):1);if(q>.01f){
     V l=sub(LP,p);F D=len(l);l=mul(l,1/D);F ls=md==1?.24f:.15f,od=0;F t2;for(int k=1;k<=5;k++)od+=den(add(p,mul(l,ls*k*(.55f+.2f*k))),&t2)*ls*(.55f+.35f*k);F li=expf(-od*2.6f)+.32f*expf(-od*.7f);F pw=expf(-q*2.2f);F du=0;for(int k=1;k<=2;k++)du+=den(add(p,v(0,.22f*k,0)),&t2)*.3f;
     V alb=v(.62f,.56f,.55f);if(md!=1)alb=v(.13f,.105f,.110f);V s=mul(had(alb,LCc),li*(1.15f-.35f*pw)/(md==1?(1+D*D*.012f):1)*1.5f);s=add(s,mul(had(alb,AM),.35f+.65f*expf(-du*1.8f)));
     if(hot>0&&T>0){F h=T*hot*(.55f+.9f*fabsf(ns(mul(p,2.6f)))+.35f*ns(mul(p,6)));s=add(s,mul(fire(mn(h,1.25f)),2.0f));}
     F a=1-expf(-q*st*(md==1?3.2f:9.5f));c=add(c,mul(s,a*tr));tr*=1-a;}
   t+=q>.01f?st:st*1.7f;}
  cs=add(cs,mul(c,1.f/NS));as+=(1-tr)/NS;}V c=cs;F al=as;F*o=O+((size_t)j*W+i)*4;if(al>.003f){o[0]=aces(c.x/al);o[1]=aces(c.y/al);o[2]=aces(c.z/al);o[3]=cl((al-.004f)*1.02f,0,1);}}
 save(fn,O,W,H);return 0;}
