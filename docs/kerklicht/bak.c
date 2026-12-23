/* Berekent het licht op elk punt van het kerkinterieur: kaarsen met schaduw, twee weerkaatsingen, en los daarvan het licht door de ramen.
   gcc -O3 -march=native -ffast-math -fopenmp bak.c -o bak -lm ; ./bak in.bin uit.bin stralen */
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
typedef struct{float x,y,z;}V; static inline V v(float a,float b,float c){V r={a,b,c};return r;} static inline V ad(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V sb(V a,V b){return v(a.x-b.x,a.y-b.y,a.z-b.z);} static inline V sc(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline V ml(V a,V b){return v(a.x*b.x,a.y*b.y,a.z*b.z);} static inline float dt(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cr(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static inline V nm(V a){float l=sqrtf(dt(a,a));return l>1e-12f?sc(a,1/l):v(0,1,0);}
typedef struct{V a,e1,e2,n,k;float ge;}T; typedef struct{float lo[3],hi[3];int l,n;}N; typedef struct{V p,k;float r;}L;
static T*tr;static N*nd;static int nn,nt,nv,nl;static V*P,*Q;static L*li;static float (*cn)[3];static int*ix;
static int cax;static int cmp(const void*a,const void*b){float x=cn[*(int*)a][cax],y=cn[*(int*)b][cax];return x<y?-1:x>y;}
static void bx(int i,float*lo,float*hi){T*t=tr+i;V q[3]={t->a,ad(t->a,t->e1),ad(t->a,t->e2)};for(int j=0;j<3;j++){float*f=(float*)(q+j);for(int k=0;k<3;k++){if(f[k]<lo[k])lo[k]=f[k];if(f[k]>hi[k])hi[k]=f[k];}}}
static int bouw(int s,int n){int me=nn++;N*q=nd+me;for(int k=0;k<3;k++){q->lo[k]=1e9;q->hi[k]=-1e9;}float cl[3]={1e9,1e9,1e9},ch[3]={-1e9,-1e9,-1e9};for(int i=0;i<n;i++){bx(ix[s+i],q->lo,q->hi);for(int k=0;k<3;k++){float c=cn[ix[s+i]][k];if(c<cl[k])cl[k]=c;if(c>ch[k])ch[k]=c;}}
 if(n<=4){q->l=s;q->n=n;return me;}
 int ba=-1,bs=0;float bc=1e30;enum{B=16};for(int k=0;k<3;k++){float w=ch[k]-cl[k];if(w<1e-6f)continue;int c[B]={0};float lo[B][3],hi[B][3];for(int b=0;b<B;b++)for(int j=0;j<3;j++){lo[b][j]=1e9;hi[b][j]=-1e9;}for(int i=0;i<n;i++){int t=ix[s+i],b=(cn[t][k]-cl[k])/w*B;if(b>=B)b=B-1;c[b]++;bx(t,lo[b],hi[b]);}
  float rl[3],rh[3],ra[B];int rc[B];for(int j=0;j<3;j++){rl[j]=1e9;rh[j]=-1e9;}int m=0;for(int b=B-1;b>0;b--){m+=c[b];for(int j=0;j<3;j++){if(lo[b][j]<rl[j])rl[j]=lo[b][j];if(hi[b][j]>rh[j])rh[j]=hi[b][j];}float x=rh[0]-rl[0],y=rh[1]-rl[1],z=rh[2]-rl[2];ra[b]=m?x*y+y*z+z*x:0;rc[b]=m;}
  for(int j=0;j<3;j++){rl[j]=1e9;rh[j]=-1e9;}m=0;for(int b=0;b<B-1;b++){m+=c[b];for(int j=0;j<3;j++){if(lo[b][j]<rl[j])rl[j]=lo[b][j];if(hi[b][j]>rh[j])rh[j]=hi[b][j];}if(!m||!rc[b+1])continue;float x=rh[0]-rl[0],y=rh[1]-rl[1],z=rh[2]-rl[2],k2=(x*y+y*z+z*x)*m+ra[b+1]*rc[b+1];if(k2<bc){bc=k2;ba=k;bs=b;}}}
 int mid;if(ba<0)mid=n/2;else{int i=0,j=n-1;float w=ch[ba]-cl[ba];while(i<=j){int b=(cn[ix[s+i]][ba]-cl[ba])/w*B;if(b>=B)b=B-1;if(b<=bs)i++;else{int t=ix[s+i];ix[s+i]=ix[s+j];ix[s+j]=t;j--;}}mid=i;if(mid<=0||mid>=n)mid=n/2;}
 int a=bouw(s,mid),b=bouw(s+mid,n-mid);nd[me].l=a;nd[me].n=-b;return me;}
static inline int raak(V o,V d,float tm,float*to,int any){float ix_=1/(fabsf(d.x)<1e-9f?1e-9f:d.x),iy=1/(fabsf(d.y)<1e-9f?1e-9f:d.y),iz=1/(fabsf(d.z)<1e-9f?1e-9f:d.z);int st[96],sp=0,best=-1;st[sp++]=0;while(sp){N*q=nd+st[--sp];float a=(q->lo[0]-o.x)*ix_,b=(q->hi[0]-o.x)*ix_,t0=fminf(a,b),t1=fmaxf(a,b);a=(q->lo[1]-o.y)*iy;b=(q->hi[1]-o.y)*iy;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));a=(q->lo[2]-o.z)*iz;b=(q->hi[2]-o.z)*iz;t0=fmaxf(t0,fminf(a,b));t1=fminf(t1,fmaxf(a,b));if(t1<fmaxf(t0,0)||t0>tm)continue;
  if(q->n>0){for(int i=0;i<q->n;i++){T*t=tr+ix[q->l+i];V p=cr(d,t->e2);float de=dt(t->e1,p);if(fabsf(de)<1e-12f)continue;float id=1/de;V s=sb(o,t->a);float u=dt(s,p)*id;if(u<0||u>1)continue;V r=cr(s,t->e1);float w=dt(d,r)*id;if(w<0||u+w>1)continue;float k=dt(t->e2,r)*id;if(k>1e-4f&&k<tm){tm=k;best=ix[q->l+i];if(any)return best;}}}
  else{int l=q->l,r=-q->n;st[sp++]=l;st[sp++]=r;}}*to=tm;return best;}
static inline float rn(unsigned*s){*s^=*s<<13;*s^=*s>>17;*s^=*s<<5;return (*s>>8)*(1.f/16777216.f);}
static inline V hemi(V n,unsigned*s){float a=6.2831853f*rn(s),u=rn(s),r=sqrtf(u);V t=fabsf(n.y)<.9f?nm(cr(n,v(0,1,0))):nm(cr(n,v(1,0,0))),b=cr(n,t);return nm(ad(ad(sc(t,r*cosf(a)),sc(b,r*sinf(a))),sc(n,sqrtf(1-u))));}
/* licht van een willekeurig gekozen lamp, gewogen naar hoeveel ze hier hooguit geeft */
static V lamp(V p,V n,unsigned*s,V*dir){static __thread float*w=0;if(!w)w=malloc(sizeof(float)*nl);float som=0;for(int i=0;i<nl;i++){V d=sb(li[i].p,p);float q=dt(d,d)+.004f,c=dt(d,n);w[i]=c>-li[i].r?(li[i].k.x+li[i].k.y)*fmaxf(c/sqrtf(q),.02f)/q:0;som+=w[i];}if(som<=0)return v(0,0,0);float u=rn(s)*som;int i=0;while(i<nl-1&&u>=w[i]){u-=w[i];i++;}if(w[i]<=0)return v(0,0,0);V g=hemi(v(0,1,0),s);if(rn(s)<.5f)g.y=-g.y;V d=sb(ad(li[i].p,sc(g,li[i].r)),p);float q=dt(d,d),l=sqrtf(q);d=sc(d,1/l);float c=dt(d,n);if(c<=0)return v(0,0,0);float t;if(raak(ad(p,sc(n,2e-3f)),d,l-.012f-li[i].r*.9f,&t,1)>=0)return v(0,0,0);if(dir)*dir=d;return sc(li[i].k,c/(q+.003f)*som/w[i]);}
int main(int c,char**a){FILE*f=fopen(a[1],"rb");int h[4];fread(h,4,4,f);nv=h[0];nt=h[1];nl=h[2];int M=atoi(a[3]);P=malloc(sizeof(V)*nv);Q=malloc(sizeof(V)*nv);fread(P,sizeof(V),nv,f);fread(Q,sizeof(V),nv,f);tr=malloc(sizeof(T)*nt);cn=malloc(sizeof(*cn)*nt);ix=malloc(4*nt);nd=malloc(sizeof(N)*nt*2);float*b=malloc(4*(size_t)nt*13);fread(b,4,(size_t)nt*13,f);for(int i=0;i<nt;i++){float*q=b+i*13;V p0=v(q[0],q[1],q[2]),p1=v(q[3],q[4],q[5]),p2=v(q[6],q[7],q[8]);T*t=tr+i;t->a=p0;t->e1=sb(p1,p0);t->e2=sb(p2,p0);t->n=nm(cr(t->e1,t->e2));t->k=v(q[9],q[10],q[11]);t->ge=q[12];ix[i]=i;for(int k=0;k<3;k++)cn[i][k]=(q[k]+q[3+k]+q[6+k])/3;}li=malloc(sizeof(L)*nl);fread(li,sizeof(L),nl,f);fclose(f);bouw(0,nt);fprintf(stderr,"%d punten %d driehoeken %d lampen %d knopen\n",nv,nt,nl,nn);
 float(*U)[8]=calloc(nv,sizeof(*U));int kl=0;
 #pragma omp parallel for schedule(dynamic,512)
 for(int i=0;i<nv;i++){unsigned s=i*2654435761u+12345u;V n=nm(Q[i]),p=ad(P[i],sc(n,4e-3f)),E=v(0,0,0),D=v(0,0,0);float W=0;int fout=0,K=M/3+4;for(int j=0;j<K;j++){V d;V e=lamp(p,n,&s,&d);float l=e.x*.4f+e.y*.5f+e.z*.1f;if(l>0){E=ad(E,sc(e,1.f/K));D=ad(D,sc(d,l/K));}}
  for(int j=0;j<M;j++){V o=p,m=n,th=v(1,1,1),d0=v(0,0,0);for(int b_=0;b_<3;b_++){V d=hemi(m,&s);if(!b_)d0=d;float t;int r=raak(ad(o,sc(m,1e-3f)),d,1e9,&t,0);if(r<0)break;T*q=tr+r;if(q->ge>0){W+=th.y*q->ge*3.14159f/M;break;}V g=q->n;if(dt(g,d)>0){if(!b_&&q->ge==0&&t<.35f)fout++;g=sc(g,-1);}o=ad(o,sc(d,t));m=g;th=ml(th,q->k);V e=ml(th,lamp(ad(o,sc(m,2e-3f)),m,&s,0));float l=e.x*.4f+e.y*.5f+e.z*.1f,mx=6;if(l>mx){e=sc(e,mx/l);l=mx;}E=ad(E,sc(e,1.f/M));D=ad(D,sc(d0,l/M));}}
  U[i][0]=E.x;U[i][1]=E.y;U[i][2]=E.z;U[i][3]=W;U[i][4]=D.x;U[i][5]=D.y;U[i][6]=D.z;U[i][7]=(float)fout/M;
  int kk;
  #pragma omp atomic capture
  kk=++kl;
  if(kk%50000==0)fprintf(stderr,"%d ",kk);}
 f=fopen(a[2],"wb");fwrite(U,sizeof(*U),nv,f);fclose(f);return 0;}
