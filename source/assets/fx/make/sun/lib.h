// 公用：向量、噪声、输出
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <math.h>
#include <stdint.h>
typedef float F;typedef struct{F x,y,z;}V;
#define I static inline
I V v(F x,F y,F z){V a={x,y,z};return a;}I V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);}I V sub(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);}I V mul(V a,F s){return v(a.x*s,a.y*s,a.z*s);}I V had(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);}
I F dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}I V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);}I F len(V a){return sqrtf(dot(a,a));}I V nor(V a){return mul(a,1/(len(a)+1e-9f));}
I F cl(F x,F a,F b){return x<a?a:x>b?b:x;}I F mx(F a,F b){return a>b?a:b;}I F mn(F a,F b){return a<b?a:b;}I F ss(F a,F b,F x){x=cl((x-a)/(b-a),0,1);return x*x*(3-2*x);}I F mix(F a,F b,F t){return a+(b-a)*t;}I V mixv(V a,V b,F t){return add(mul(a,1-t),mul(b,t));}I F fr(F x){return x-floorf(x);}
I F hsh(int x,int y,int z){unsigned n=x*374761393u+y*668265263u+z*1610612741u;n=(n^(n>>13))*1274126177u;return((n^(n>>16))&0xffff)/65535.f*2-1;}
#define NT 64
static F TX[NT][NT][NT];
static void ninit(void){for(int a=0;a<NT;a++)for(int b=0;b<NT;b++)for(int c=0;c<NT;c++)TX[a][b][c]=hsh(a+3,b+7,c+11);}
I F ns(V p){int X=(int)floorf(p.x),Y=(int)floorf(p.y),Z=(int)floorf(p.z);F a=p.x-X,b=p.y-Y,c=p.z-Z;a=a*a*(3-2*a);b=b*b*(3-2*b);c=c*c*(3-2*c);
#define M_(k) ((k)&(NT-1))
 int x0=M_(X),x1=M_(X+1),y0=M_(Y),y1=M_(Y+1),z0=M_(Z),z1=M_(Z+1);
 F q0=mix(mix(TX[z0][y0][x0],TX[z0][y0][x1],a),mix(TX[z0][y1][x0],TX[z0][y1][x1],a),b),q1=mix(mix(TX[z1][y0][x0],TX[z1][y0][x1],a),mix(TX[z1][y1][x0],TX[z1][y1][x1],a),b);return mix(q0,q1,c);}
I F fbm(V p,int o){F r=0,a=.5f;for(int i=0;i<o;i++){r+=a*ns(p);p=v(p.y*2.03f+3.1f,-p.x*2.03f+1.7f,p.z*2.03f+5.3f);a*=.5f;}return r;}
I F bil(V p,int o){F r=0,a=.5f,s=0;for(int i=0;i<o;i++){r+=a*fabsf(ns(p));s+=a;p=v(p.y*2.03f+3.1f,-p.x*2.03f+1.7f,p.z*2.03f+5.3f);a*=.5f;}return r/s;}   // 一团团
I F voro(V p,F*e,V*cen){int X=(int)floorf(p.x),Y=(int)floorf(p.y),Z=(int)floorf(p.z);F d1=9,d2=9,id=0;for(int i=-1;i<2;i++)for(int j=-1;j<2;j++)for(int k=-1;k<2;k++){int a=X+i,b=Y+j,c=Z+k;V q=v(a+.5f+.46f*TX[M_(a)][M_(b)][M_(c)],b+.5f+.46f*TX[M_(a+7)][M_(b+13)][M_(c)],c+.5f+.46f*TX[M_(a)][M_(b+31)][M_(c+5)]);V dd=sub(p,q);F d=dot(dd,dd);if(d<d1){d2=d1;d1=d;id=TX[M_(a+5)][M_(b+7)][M_(c+3)];if(cen)*cen=q;}else if(d<d2)d2=d;}*e=sqrtf(d2)-sqrtf(d1);return id;}
// 火的颜色：h 0 黑 → 暗红 → 橙 → 黄 → 白
I V fire(F h){h=mx(h,0);return v(1.9f*powf(h,1.15f),.95f*powf(h,2.3f),.55f*powf(h,4.2f));}
I F aces(F x){x=mx(x,0);return cl((x*(2.51f*x+.03f))/(x*(2.43f*x+.59f)+.14f),0,1);}
static void save(const char*fn,F*O,int W,int H){FILE*g=fopen(fn,"wb");int hd[2]={W,H};fwrite(hd,4,2,g);fwrite(O,4,(size_t)W*H*4,g);fclose(g);}
