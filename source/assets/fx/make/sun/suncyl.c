// 太阳的表皮，摊成一圈能左右接起来的长图（x = 转一整圈，y = 上下）。模式 0 烧着的；1 冷下来的黑壳 + 金缝；2 细火丝（四边都能接，叠在上面加细节）
#include "lib.h"
int main(int n,char**A){ninit();int md=atoi(A[1]),W=atoi(A[2]),H=atoi(A[3]);F*O=calloc((size_t)W*H*4,4);
#pragma omp parallel for schedule(dynamic,4)
for(int j=0;j<H;j++)for(int i=0;i<W;i++){V p;V col;if(md<2){F a=(i+.5f)/W*6.28318f,v0=1-2*(j+.5f)/H;p=v(cosf(a),v0*1.02f,sinf(a));}
 else{F a=(i+.5f)/W*6.28318f,b=(j+.5f)/H*6.28318f;p=v(cosf(a)*.42f+cosf(b)*.0f,sinf(a)*.42f+.55f*cosf(b)*.76f,.55f*sinf(b)*.76f);p.x+=.21f*cosf(b);}
 V q=mul(p,3.1f);V w=v(fbm(add(q,v(1,2,3)),4),fbm(add(q,v(7,1,9)),4),fbm(add(q,v(4,8,2)),4));
 F big=fbm(add(mul(p,2.9f),mul(w,2.6f)),6);V q2=mul(p,9.f);V w2=v(fbm(add(q2,v(3,0,1)),3),fbm(add(q2,v(0,5,2)),3),fbm(add(q2,v(8,2,0)),3));
 F fil=1-fabsf(ns(add(mul(p,11),mul(w2,3.2f))))*1.7f;fil=mx(fil,0);fil=fil*fil*fil;F fil2=1-fabsf(ns(add(mul(p,24),mul(w2,5.f))))*1.9f;fil2=mx(fil2,0);fil2*=fil2;F e;voro(add(mul(p,30),mul(w2,3.5f)),&e,0);F gr=ss(.02f,.40f,e);
 if(md==0){F dk=ss(.05f,.42f,fbm(add(mul(p,1.9f),mul(w,1.9f)),4));F h=.50f+.66f*big+.32f*fil+.15f*fil2+.12f*(gr-.5f);h=h*(1-.52f*dk);col=mul(fire(mx(h,.05f)),1.30f);}
 else if(md==1){F e2;V q3=add(mul(p,2.7f),mul(w2,.40f));q3=add(q3,mul(w,.5f));F id=voro(q3,&e2,0);F e3;voro(add(mul(p,7.f),mul(w2,1.2f)),&e3,0);F hc=ss(-.45f,.35f,big);F ck=ss(.075f,.0f,e2)*(.62f+.45f*hc)+.36f*ss(.05f,.0f,e3)*hc;F rl=.5f+.5f*fbm(add(mul(p,9),mul(w,1.2f)),5);F h=.10f+.05f*id+.09f*(rl-.5f)+.03f*(gr-.5f)+.95f*ck+.17f*expf(-e2*8)*hc;col=mul(fire(mx(h,.02f)),1.35f);col=add(col,mul(v(.05f,.030f,.034f),rl*(1-ss(0,.4f,ck))));}
 else{F h=.02f+.62f*fil+.30f*fil2+.22f*mx(0,big);col=mul(fire(h*.86f),.95f);}
 F*o=O+((size_t)j*W+i)*4;o[0]=aces(col.x);o[1]=aces(col.y);o[2]=aces(col.z);o[3]=1;}
save(A[4],O,W,H);return 0;}
