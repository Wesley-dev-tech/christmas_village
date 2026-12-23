# Maakt kerk/stof.webp: twaalf naadloze oppervlakken onder elkaar, links de tint en rechts de hoogte (512 x 512 elk). Alles is berekend, geen foto's.
import numpy as np, sys
from PIL import Image, ImageDraw, ImageFont, ImageFilter
from scipy import ndimage as nd
N=512; R=np.random.default_rng(24); fx=np.fft.fftfreq(N)[None,:]*N; fy=np.fft.fftfreq(N)[:,None]*N
def ruis(a=1.8,lo=1,hi=256,sx=1,sy=1,s=None): # naadloze ruis: sx, sy rekken ze uit
    r=np.random.default_rng(s) if s is not None else R; f=np.hypot(fx*sx,fy*sy); f[0,0]=1; A=f**(-a)*((f>=lo)&(f<=hi)); u=np.fft.ifft2(np.fft.fft2(r.standard_normal((N,N)))*A).real; return (u-u.mean())/u.std()
def n01(x,k=3): return np.clip(x/(2*k)+.5,0,1)
gl=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
Y,X=np.mgrid[0:N,0:N].astype(float); L=[]
def wr(img,s): return nd.gaussian_filter(img,s,mode='wrap')
# 0 muur van natuursteen: 2 x 2 meter, acht lagen met verspringende voegen, afgeronde randen, putjes en slijtage
def blokken():
    t=np.zeros((N,N)); h=np.zeros((N,N)); wob=ruis(1.6,2,40)*1.6; y0=0; rij=[62,70,58,66,72,60,64,60]
    for i,hh in enumerate(rij):
        x=int(R.integers(0,N)); x0=x
        w=[]
        while sum(w)<N-60: w.append(int(R.integers(84,150)))
        w[-1]+=N-sum(w)
        for ww in w:
            xx=(X-x+wob)%N; yy=(Y-y0+np.roll(wob,77,0))%N; d=np.minimum(np.minimum(xx,ww-xx),np.minimum(yy,hh-yy)); m=(xx<ww)&(yy>=0)&(yy<hh); e=gl(2.0,8,d+ruis_k*1.3); b=R.uniform(.66,1.08); k=R.uniform(-1,1); sch=(xx-ww/2)*R.uniform(-.0012,.0012)+(yy-hh/2)*R.uniform(-.0016,.0016)
            h[m]=(e*(.62+.07*k+sch))[m]; t[m]=(b*gl(1.5,5,d)+.52*(1-gl(1.5,5,d)))[m]; x+=ww
        y0+=hh
    return t,h
ruis_k=ruis(1.1,8,200); t,h=blokken(); put=np.clip(ruis(.7,20,220)-1.7,0,1); h+=ruis(1.5,6,250)*.03-put*.16; t*=1+.055*ruis(1.7,2,60)+.04*ruis(.8,20,250)-.22*put; t*=1-.10*gl(.3,2,ruis(2.2,1,10)); L.append((t*.86,h))
# 1 gehouwen kalksteen, glad met beitelslag en verweerde plekken: 1 meter
b=ruis(1.4,4,250); sl=np.sin((X+Y*.35+ruis(1.8,1,20)*10)*2*np.pi*48/N); L.append((.84+.05*ruis(1.8,1,30)+.035*ruis(.8,24,250)-.12*np.clip(ruis(.8,20,200)-1.6,0,1),.5+.055*b+.018*sl-.14*np.clip(ruis(.8,16,200)-1.6,0,1)))
# 2 geolied eikenhout, nerf langs x: 1 meter
w=ruis(1.9,1,30,sx=5,sy=1); ring_=(Y/N*9+w*.75+.25*ruis(1.7,1,60,sx=9,sy=1)); r_=ring_%1; band=np.where(r_<.8,r_/.8,(1-r_)/.2); por=np.clip(ruis(.6,8,256,sx=22,sy=1)-.8,0,2); spiegel=np.clip(ruis(1,6,90,sx=1.4,sy=4)-1.5,0,1); L.append((.80+.11*(band-.5)-.10*por+.04*ruis(.9,4,256,sx=14,sy=1)+.02*spiegel+.05*ruis(1.9,1,6),.55+.05*(band-.5)-.12*por+.03*ruis(.9,8,256,sx=14,sy=1)))
# 3 gepolijste vloersteen met aders: 1 meter
q=ruis(2,1,24); a=np.abs(ruis(1.8,1,40)+.4*q); ad=np.exp(-(a/.05)**2); a2=np.exp(-(np.abs(ruis(1.7,2,60))/.04)**2); fos=np.clip(ruis(.9,14,120)-1.9,0,1); L.append((.82+.07*q*.6+.05*ruis(1.1,8,250)-.16*ad+.10*a2-.12*fos,.6+.012*ruis(1.2,6,250)-.05*ad-.03*fos))
# 4 tapijt: korte pool in rijtjes: .25 meter
c=np.zeros((N,N)); s=64
for j in range(s):
    for i in range(s):
        u=(i+.5*(j%2)+R.uniform(-.15,.15))*N/s; v=(j+R.uniform(-.15,.15))*N/s; k=R.uniform(.7,1.15); dx=(X[:12,:12]-6-u%1); dy=(Y[:12,:12]-6-v%1); g=np.exp(-((dx*.8)**2+(dy*1.1)**2)/9)*k; ys=(np.arange(12)+int(v)-6)%N; xs=(np.arange(12)+int(u)-6)%N; c[np.ix_(ys,xs)]=np.maximum(c[np.ix_(ys,xs)],g)
L.append((.45+.5*c+.05*ruis(1.7,1,12),.2+.6*c+.04*ruis(.6,30,256)))
# 5 geweven wol en linnen: .35 meter
f=48*2*np.pi/N; kx=.5+.5*np.sin(X*f); ky=.5+.5*np.sin(Y*f); ruit=((np.floor(X*48/N)+np.floor(Y*48/N))%2); wv=np.where(ruit>0,np.abs(np.sin(X*f/2))**.6,np.abs(np.sin(Y*f/2))**.6); L.append((.82+.12*(wv-.6)+.05*ruis(.9,6,250)+.05*ruis(1.9,1,10),.45+.2*(wv-.6)+.05*ruis(1.0,8,250)+.05*ruis(1.9,2,14)))
# 6 mos, stro en aarde: .5 meter
m=np.clip(ruis(1.0,10,160),-2,2.5); L.append((.72+.13*m+.06*ruis(.4,40,256),.45+.13*m+.05*ruis(.5,30,256)))
# 7 gehamerd ijzer en geslagen goud: .4 meter
P=R.uniform(0,N,(190,2)); D=np.full((N,N),1e9)
for px,py in P: dx=np.minimum(np.abs(X-px),N-np.abs(X-px)); dy=np.minimum(np.abs(Y-py),N-np.abs(Y-py)); D=np.minimum(D,np.hypot(dx,dy))
L.append((.86+.05*ruis(1.5,2,60)-.10*np.clip(ruis(.9,10,200)-1.1,0,1),.42+.38*np.clip(D/26,0,1)**2+.02*ruis(.7,30,256)))
# 8 ruw hout met schors, barsten en noesten, nerf langs x: .8 meter
w=ruis(1.6,1,40,sx=4,sy=1); ba=np.clip(ruis(.9,4,200,sx=12,sy=1)-1.0,0,2.2); gr=ruis(.8,6,256,sx=16,sy=1); t8=.74+.08*w-.2*ba+.07*gr; h8=.55+.09*w-.24*ba+.06*gr
for _ in range(5):
    px,py,rr=R.uniform(0,N),R.uniform(0,N),R.uniform(9,17); dx=((X-px+N/2)%N)-N/2; dy=((Y-py+N/2)%N)-N/2; d=np.hypot(dx*.75,dy)/rr; k=np.exp(-d**2); t8-=.3*k*(1+.3*np.sin(d*14)); h8+=.10*k*np.cos(d*9)
L.append((t8,h8))
# 9 pleister, huid en was: heel fijn: .5 meter
L.append((.88+.02*ruis(1.6,2,60),.5+.012*ruis(1.2,6,200)))
# 10 letters: banderol (bovenste kwart), psalmbordcijfers, bladmuziek
im=Image.new('L',(N,N),225); d=ImageDraw.Draw(im); F=lambda s:ImageFont.truetype(FONT,s)
import glob
FONT=[p for p in glob.glob('/usr/share/fonts/**/*erif*old*.ttf',recursive=True)+glob.glob('/usr/share/fonts/**/*.ttf',recursive=True)][0]
def tekst(s,x0,y0,x1,y1,k=40):
    f=F(200); b=f.getbbox(s); q=Image.new('L',(b[2]-b[0]+8,b[3]-b[1]+8),225); ImageDraw.Draw(q).text((4-b[0],4-b[1]),s,font=f,fill=k); im.paste(q.resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
tekst('GLORIA IN EXCELSIS DEO',10,34,502,94)
for i,s in enumerate(['112','74','103','18']): tekst(s,14+i*126,150,14+i*126+96,232)
for i in range(14): d.line((20+(i%3)*4,274+i*16,236,274+i*16),fill=120,width=3)
for i in range(3):
    for j in range(5): d.line((270,280+i*76+j*9,496,280+i*76+j*9),fill=110,width=2)
    for j in range(9): px=284+j*24; py=280+i*76+int(R.integers(0,5))*9; d.ellipse((px-5,py-4,px+5,py+4),fill=40); d.line((px+4,py,px+4,py-24),fill=40,width=2)
t10=np.asarray(im)/255.; L.append((t10,np.full((N,N),.5)))
# 11 vacht: korte haren langs x, in plukjes die een beetje uitwaaieren: .35 meter
def haren(s):
    r=np.random.default_rng(s); t=np.zeros((N*2,N*2)); hh=np.zeros((N*2,N*2)); M=N*2; ric=np.fft.fftfreq(M)*M; q=np.random.default_rng(s+1).standard_normal((M,M)); f=np.hypot(ric[None,:],ric[:,None]); f[0,0]=1; w=np.fft.ifft2(np.fft.fft2(q)*f**-2.2*(f<9)).real; w=w/w.std()*.16
    im=Image.new('L',(M,M),70); d=ImageDraw.Draw(im); n=15000
    for i in range(n):
        x,y=r.uniform(0,M,2); L_=r.uniform(46,120); k=i/n; c=int(70+150*k*r.uniform(.55,1.08)); a=w[int(y)%M,int(x)%M]+r.normal(0,.07); b=r.uniform(-.25,.25); br=r.uniform(2.2,4.6); P=[]; Q=[]
        for j in range(9):
            u=j/8; a2=a+b*u; px=x+L_*u*np.cos(a2); py=y+L_*u*np.sin(a2); e=br*.5*(1-u)**.7*min(1,u*6+.3); P.append((px,py-e)); Q.append((px,py+e))
        for ox in (-M,0,M):
            for oy in (-M,0,M):
                if x+ox>M or x+ox+L_<0 or y+oy>M+60 or y+oy<-60: continue
                d.polygon([(p+ox,z+oy) for p,z in P+Q[::-1]],fill=c)
    return np.asarray(im.resize((N,N),Image.LANCZOS),float)/255
v=haren(5); v2=wr(v,14); L.append((.74+.62*(v-v2)+.10*(v2-v2.mean())/v2.std()*.4,.42+1.0*(v-v2)))
uit=np.concatenate([np.concatenate([np.clip(a,0,1),np.clip(b,0,1)],1) for a,b in L]); Image.fromarray((uit*255).astype(np.uint8)).convert('RGB').save('../../kerk/stof.webp',quality=72,method=6)
Image.fromarray((np.concatenate([np.concatenate([np.clip(a,0,1) for a,b in L[i:i+6]]+([np.zeros((N,N))]*(6-len(L[i:i+6]))),1) for i in (0,6)])*255).astype(np.uint8)).resize((1536,512)).save('/tmp/kk/stof.jpg')
