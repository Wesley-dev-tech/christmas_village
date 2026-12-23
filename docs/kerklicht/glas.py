# Maakt kerk/glas.webp: acht gebrandschilderde ramen (4 naast elkaar, 2 rijen, elk 256 x 512). Eigen ontwerp, getekend met veelhoeken, loodlijnen en grisaille.
import numpy as np, math, sys
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd
K=4; W,H=256*K,512*K; ASP=(256/1.16)/(512/3.3) # een vak is uitgerekt: x telt dichter dan y
R=np.random.default_rng(5); LOOD=(22,18,20)
def hexk(h): return tuple(int(h[i:i+2],16) for i in (1,3,5))
def tint(k,f=.16): f=1+R.uniform(-f,f); return tuple(int(max(0,min(255,c*f))) for c in k)
class Raam:
    def __init__(s): s.im=Image.new('RGB',(W,H),LOOD); s.d=ImageDraw.Draw(s.im)
    def p(s,x,y): return (W/2+x*ASP*s.u, y*s.u) # x, y in raameenheden: breedte = 1.16, hoogte = 3.3, y naar beneden
    u=H/3.3
    def vlak(s,P,k,lood=7,f=.12):
        q=[s.p(*a) for a in P]; s.d.polygon(q,fill=tint(hexk(k) if isinstance(k,str) else k,f)); 
        if lood: s.d.line(q+[q[0],q[1]],fill=LOOD,width=lood*K//2,joint='curve')
    def lijn(s,P,w=3,k=(40,26,24)): s.d.line([s.p(*a) for a in P],fill=k,width=max(1,int(w*K/2)),joint='curve')
    def rond(s,x,y,rx,ry,k,lood=7,n=40,f=.05): s.vlak([(x+math.cos(a)*rx,y+math.sin(a)*ry) for a in np.linspace(0,2*math.pi,n,endpoint=False)],k,lood,f)
def boog(t,P): # bezier-achtig: Catmull-Rom door punten
    out=[]; n=len(P)
    for i in range(n-1):
        a,b,c,d=P[max(0,i-1)],P[i],P[i+1],P[min(n-1,i+2)]
        for q in np.linspace(0,1,t,endpoint=False): out.append(tuple(.5*(2*b[j]+(c[j]-a[j])*q+(2*a[j]-5*b[j]+4*c[j]-d[j])*q*q+(3*b[j]-a[j]-3*c[j]+d[j])*q**3) for j in (0,1)))
    return out+[P[-1]]
def achtergrond(r,kl,stap=.15):
    # onregelmatige ruitjes rond verschoven punten
    ny=int(3.3/stap)+2; nx=int(1.16/stap)+3; G={}
    for j in range(ny+1):
        for i in range(nx+1): G[i,j]=((i-nx/2+.5*(j%2))*stap+R.uniform(-.018,.018),(j-.6)*stap+R.uniform(-.018,.018))
    for j in range(ny):
        for i in range(nx):
            a,b,c,d=G[i,j],G[i+1,j],G[i,j+1],G[i+1,j+1]
            for T in ([(a,b,d),(a,d,c)] if j%2 else [(a,b,c),(b,d,c)]): r.vlak(T,kl[int(R.integers(len(kl)))],5,.2)
def stralen(r,x,y,k1,k2,n=22,L=1.1):
    for i in range(n): a=i/n*2*math.pi; b=(i+1)/n*2*math.pi; r.vlak([(x,y),(x+math.cos(a)*L,y+math.sin(a)*L),(x+math.cos(b)*L,y+math.sin(b)*L)],k1 if i%2 else k2,5)
def ster(r,x,y,s,k='#ffe9a0'):
    r.vlak([(x+math.sin(i*math.pi/8)*s*(1 if i%4==0 else .32 if i%2 else .62),y-math.cos(i*math.pi/8)*s*(1 if i%4==0 else .32 if i%2 else .62)) for i in range(16)],k,6,.03); r.rond(x,y,s*.16,s*.16,'#fffbe6',4)
def gezicht(r,x,y,s,huid='#e9c3a0',haar='#6a4326',baard=None,kijk=0,sluier=None,halo='#f4c64a',lang=True,kaal=False):
    if halo: r.rond(x,y-.01*s,.155*s,.155*s,halo,7); r.d.ellipse([*r.p(x-.128*s,y-.138*s),*r.p(x+.128*s,y+.118*s)],outline=(150,96,24),width=2*K)
    if sluier: r.vlak(boog(6,[(x-.1*s,y+.17*s),(x-.105*s,y),(x-.07*s,y-.1*s),(x,y-.13*s),(x+.07*s,y-.1*s),(x+.105*s,y),(x+.1*s,y+.17*s)]),sluier,7)
    elif not kaal: r.vlak(boog(6,[(x-.088*s,y+(.15 if lang else .02)*s),(x-.09*s,y),(x-.065*s,y-.085*s),(x,y-.115*s),(x+.065*s,y-.085*s),(x+.09*s,y),(x+.088*s,y+(.15 if lang else .02)*s)]),haar,6)
    if not sluier: r.vlak([(x-.034*s,y+.05*s),(x+.034*s,y+.05*s),(x+.046*s,y+.175*s),(x-.046*s,y+.175*s)],tuple(int(int(huid[i:i+2],16)*.86) for i in (1,3,5)),4,.02)
    r.vlak(boog(6,[(x,y-.082*s),(x+.05*s,y-.06*s),(x+.062*s,y),(x+.043*s,y+.062*s),(x,y+.092*s),(x-.043*s,y+.062*s),(x-.062*s,y),(x-.05*s,y-.06*s),(x,y-.082*s)]),huid,5,.02)
    if baard: r.vlak(boog(6,[(x-.058*s,y+.018*s),(x-.03*s,y+.036*s),(x,y+.03*s),(x+.03*s,y+.036*s),(x+.058*s,y+.018*s),(x+.045*s,y+.09*s),(x,y+.15*s),(x-.045*s,y+.09*s),(x-.058*s,y+.018*s)]),baard,3,.02); [r.lijn([(x+q*.02*s,y+.06*s),(x+q*.014*s,y+.125*s)],1.4,(90,70,60)) for q in (-1.4,-.5,.5,1.4)]
    v=(74,44,34); kx=kijk*.012*s
    for q in (-1,1):
        ex=x+q*.026*s+kx; ey=y-.008*s; r.lijn(boog(4,[(ex-.015*s,ey),(ex,ey-.008*s),(ex+.015*s,ey)]),2.4,v); r.lijn(boog(4,[(ex-.012*s,ey+.004*s),(ex,ey+.007*s),(ex+.012*s,ey+.004*s)]),1.2,v); r.rond(ex+kijk*.003*s,ey+.0005*s,.0046*s,.006*s,(50,30,26),0,12,0); r.lijn(boog(4,[(ex-.018*s,ey-.02*s),(ex,ey-.029*s),(ex+.018*s,ey-.021*s)]),2.2,v)
    r.lijn([(x-.006*s+kx,y-.012*s),(x-.009*s+kx*1.4,y+.022*s),(x+.004*s+kx*1.4,y+.026*s)],1.8,v); r.lijn(boog(4,[(x-.017*s+kx,y+.045*s),(x+kx,y+.049*s),(x+.017*s+kx,y+.045*s)]),2.6,(150,60,50)); r.lijn(boog(4,[(x-.009*s+kx,y+.056*s),(x+kx,y+.059*s),(x+.009*s+kx,y+.056*s)]),1.2,v)
def plooi(r,x0,x1,y0,y1,n,k=(40,24,24),w=2.4,sch=0):
    for i in range(1,n): u=i/n; a=x0+(x1-x0)*(.5+(u-.5)*.55); b=x0+(x1-x0)*u; r.lijn(boog(5,[(a+sch*.3,y0),((a+b)/2+R.uniform(-.012,.012)+sch*.6,(y0+y1)/2),(b+sch,y1-R.uniform(0,.05))]),w*(1+.5*(i%2)),k)
def hand(r,x,y,s=1,huid='#e9c3a0',q=1): r.vlak(boog(4,[(x-.022*s,y+.03*s),(x-.024*s,y-.012*s),(x-.004*s,y-.042*s),(x+.02*s,y-.03*s),(x+.024*s,y+.016*s),(x,y+.036*s),(x-.022*s,y+.03*s)]),huid,4,.02); [r.lijn([(x-.012*s+i*.011*s,y-.03*s),(x-.012*s+i*.012*s,y+.006*s)],1.2,(120,70,56)) for i in range(3)]
def heilige(r,x,kop,voet,b,kleed,mantel,voering,**g): # rechtstaande figuur met kleed en mantel
    h=voet-kop; sy=kop+.17; r.vlak(boog(5,[(x-.1,sy),(x-.13,sy+.3*h),(x-b*.8,voet-.05),(x-b*.4,voet),(x,voet-.03),(x+b*.4,voet),(x+b*.8,voet-.05),(x+.13,sy+.3*h),(x+.1,sy)]),kleed); plooi(r,x-b*.72,x+b*.72,sy+.18,voet-.02,8)
    for q in (-1,1):
        r.vlak(boog(5,[(x+q*.035,sy-.03),(x+q*.15,sy+.02),(x+q*.225,sy+.26),(x+q*b,voet-.25),(x+q*b*.98,voet-.02),(x+q*b*.5,voet-.1),(x+q*.12,sy+.62*h),(x+q*.1,sy+.3),(x+q*.035,sy-.03)]),mantel); r.lijn(boog(5,[(x+q*.1,sy+.06),(x+q*.17,sy+.4),(x+q*b*.8,voet-.12)]),3); r.lijn(boog(5,[(x+q*.07,sy+.05),(x+q*.13,sy+.5),(x+q*b*.62,voet-.14)]),2.4); r.lijn(boog(5,[(x+q*.16,sy+.1),(x+q*.22,sy+.5),(x+q*b*.92,voet-.1)]),2)
        r.vlak(boog(5,[(x+q*b*.98,voet-.02),(x+q*b*.5,voet-.1),(x+q*.12,sy+.62*h),(x+q*.15,sy+.66*h),(x+q*b*.62,voet-.13),(x+q*b*.98,voet-.02)]),voering,4)
    gezicht(r,x,kop,1.15,**g)
def mouw(r,x,q,y,hx,hy,k): r.vlak(boog(5,[(x+q*.14,y+.02),(x+q*.215,y+.2),(x+q*.12+(hx-x)*.3,hy+.09),(hx+q*.02,hy+.05),(hx+q*.01,hy-.03),(x+q*.1,y+.17),(x+q*.14,y+.02)]),k); r.lijn(boog(5,[(x+q*.17,y+.12),(x+q*.15,hy+.02),(hx+q*.04,hy+.02)]),2)
def vleugels(r,x,y,s,k1,k2):
    for q in (-1,1):
        T=boog(3,[(x+q*.08,y-.02),(x+q*.2,y-.34),(x+q*.33,y-.6),(x+q*.42,y-.62)]); U=boog(3,[(x+q*.1,y+.75),(x+q*.24,y+1.0),(x+q*.36,y+.9),(x+q*.43,y+.55)]); n=len(T)-1
        for i in range(n-1,-1,-1): r.vlak([T[i],T[i+1],((T[i+1][0]+U[i+1][0])/2,(T[i+1][1]+U[i+1][1])/2),U[i+1],((U[i][0]+U[i+1][0])/2,max(U[i][1],U[i+1][1])+.035),U[i]],k1 if i%3 else k2,4)
        for f,k in ((.36,k2),(.2,'#f6e3a4')): r.lijn([(T[i][0]*(1-f)+U[i][0]*f,T[i][1]*(1-f)+U[i][1]*f+.02*(i%2)) for i in range(n+1)],7); 
        r.lijn(T,10,(244,206,110))
def rand(r,k1,k2):
    b=.075
    def om(d): # boogvorm op afstand d van de rand
        q=.58-d; return [(-q,3.3-d*.9)]+[(-q*math.cos(a),.58-q*math.sin(a)) for a in np.linspace(0,math.pi,30)]+[(q,3.3-d*.9),(-q,3.3-d*.9)]
    A,B=om(.012),om(b)
    def langs(P):
        P=np.array(P); l=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))]; return lambda t:(np.interp(t*l[-1],l,P[:,0]),np.interp(t*l[-1],l,P[:,1]))
    fa,fb=langs(A),langs(B); n=66
    m=Image.new('L',(W,H),0); ImageDraw.Draw(m).polygon([r.p(*q) for q in B],fill=255); r.im=Image.composite(r.im,Image.new('RGB',(W,H),LOOD),m); r.d=ImageDraw.Draw(r.im)
    for i in range(n): r.vlak([fa(i/n),fa((i+1)/n),fb((i+1)/n),fb(i/n)],'#f2dfa8' if i%4==0 else k1 if i%2 else k2,5)
    r.d.line([r.p(*q) for q in B],fill=LOOD,width=6*K,joint='curve')
def sokkel(r,k='#c98a2e'): # architectuur: voetstuk en spitsboogbaldakijn
    r.vlak([(-.5,2.93),(.5,2.93),(.5,3.22),(-.5,3.22)],'#8a2434'); [r.vlak([(-.46+i*.155,2.97),(-.33+i*.155,2.97),(-.33+i*.155,3.18),(-.46+i*.155,3.18)],['#e6c26a','#3f6fae','#e6c26a'][i%3],5) for i in range(6)]
    for q in (-1,1): r.vlak([(q*.505,.62),(q*.44,.62),(q*.44,2.93),(q*.505,2.93)],k); [r.lijn([(q*.505,.8+i*.27),(q*.44,.8+i*.27)],3) for i in range(8)]
    P=boog(6,[(-.505,.66),(-.36,.4),(-.16,.24),(0,.12),(.16,.24),(.36,.4),(.505,.66)]); Q=boog(6,[(-.44,.7),(-.32,.48),(-.15,.34),(0,.23),(.15,.34),(.32,.48),(.44,.7)]); r.vlak(P+Q[::-1],k,6)
    for i in range(3,34,3): r.lijn([P[i],Q[i]],3)
def af(r,grauw=.13): # penseel, vuil en oneffen glas
    a=np.asarray(r.im.resize((256,512),Image.LANCZOS)).astype(float)/255; n=nd.gaussian_filter(R.standard_normal((512,256)),(2.2,1.1)); n/=n.std(); m=nd.gaussian_filter(R.standard_normal((512,256)),14); m/=m.std(); licht=a.mean(2)>.12; d=nd.gaussian_filter((~licht).astype(float),2.2); a*=(1+.05*n+.07*m-grauw*d*1.6)[...,None]; return np.clip(a,0,1)
BLAUW=['#1d3f86','#2a55a4','#17306a','#3568b4','#22488f','#4a7cc0']; ROOD=['#8e1b2a','#a92636','#74121f','#b83a3a']; GROEN=['#1f5e47','#2d7a58','#17463a','#4a8f62']; PAARS=['#4a2a6e','#5d3a88','#3a2058','#74509a']
V=[]
# oost midden: Maria met het Kind onder de ster
r=Raam(); achtergrond(r,BLAUW); stralen(r,0,.62,'#3568b4','#22488f',26,.62); ster(r,0,.52,.27); heilige(r,0,1.12,2.94,.36,'#b8323e','#2b5cae','#e9e2cf',sluier='#2b5cae',huid='#edcaa8',kijk=.8); r.vlak(boog(5,[(.0,1.62),(.12,1.56),(.22,1.66),(.24,1.9),(.1,1.98),(-.04,1.9),(.0,1.62)]),'#f3ecd8'); [r.lijn(boog(4,[(.0+i*.04,1.66),(.03+i*.045,1.8),(.02+i*.04,1.94)]),2,(150,130,110)) for i in range(5)]; mouw(r,0,1,1.32,.2,1.9,'#b8323e'); mouw(r,0,-1,1.32,.02,1.86,'#b8323e'); hand(r,.21,1.9); hand(r,.0,1.84); gezicht(r,.13,1.47,.74,haar='#c08a48',lang=False,kijk=-.6); rand(r,'#a92636','#2a55a4'); V.append(af(r))
# oost links en rechts: engelen met wierookvat en schriftrol
for q,kl,ve in ((1,'#f1e6c6','#d99a34'),(-1,'#f3ead2','#b8434a')):
    r=Raam(); achtergrond(r,ROOD if q>0 else GROEN); sokkel(r); vleugels(r,0,1.42,1.25,'#e9b84a' if q>0 else '#d8e4ee',ve); heilige(r,0,1.05,2.92,.3,kl,'#c9d6e8' if q<0 else '#4a8f62','#f2c95a',haar='#c8923f',kijk=q*.7); mouw(r,0,1,1.25,.03,1.62,kl); mouw(r,0,-1,1.25,-.03,1.62,kl); hand(r,.02,1.58); hand(r,-.02,1.58); rand(r,'#2a55a4','#e0a83c'); V.append(af(r))
# zijramen
def zij(bg,kleed,mantel,voering,wat,r1,r2,**g):
    r=Raam(); achtergrond(r,bg); sokkel(r); 
    if wat=='herder': r.lijn(boog(6,[(-.27,2.9),(-.27,1.2),(-.27,.98),(-.21,.9),(-.15,.96),(-.17,1.04)]),13,(200,150,80))
    if wat=='staf': r.lijn(boog(6,[(-.27,2.9),(-.27,1.1),(-.28,.92),(-.2,.82),(-.12,.9),(-.16,.98),(-.21,.93)]),12,(240,196,90))
    heilige(r,0,1.12,2.92,.3,kleed,mantel,voering,**g)
    if wat=='staf': r.vlak([(-.075,1.05),(-.095,.94),(0,.78),(.095,.94),(.075,1.05)],'#f0e2b8'); r.lijn([(0,.82),(0,1.04)],5,(180,50,50)); r.lijn([(-.04,.96),(.04,.96)],5,(180,50,50))
    if wat=='kroon': r.vlak([(-.08,1.04),(-.1,.92),(-.05,.98),(0,.88),(.05,.98),(.1,.92),(.08,1.04)],'#ffd25a')
    if wat=='herder':
        r.rond(.1,1.62,.15,.1,'#f3efe4'); r.rond(.22,1.54,.055,.05,'#f3efe4'); [r.lijn([(.03+i*.05,1.7),(.02+i*.05,1.8)],6,(230,222,205)) for i in range(4)]; [r.lijn(boog(4,[(.0+i*.045,1.6),(.02+i*.045,1.57),(.04+i*.045,1.61)]),1.6,(130,116,100)) for i in range(5)]; r.rond(.235,1.535,.006,.008,(40,26,24),0)
    if wat=='kroon': r.vlak([(-.07,1.5),(.07,1.5),(.085,1.66),(-.085,1.66)],'#ffcf52'); r.vlak([(-.075,1.5),(0,1.4),(.075,1.5)],'#e0a030')
    if wat in('boek','staf'): r.vlak([(.02,1.5),(.17,1.46),(.18,1.7),(.03,1.74)],'#8a2434'); r.vlak([(.04,1.52),(.155,1.49),(.162,1.68),(.05,1.71)],'#f3ead0',4); [r.lijn([(.055,1.55+i*.035),(.145,1.527+i*.035)],1.4,(120,90,70)) for i in range(4)]
    if wat=='lelie': r.lijn(boog(5,[(-.16,2.3),(-.17,1.6),(-.2,1.2)]),6,(70,130,70)); [r.vlak([(x,y),(x-.05,y-.07),(x,y-.045),(x+.05,y-.07)],'#fffaf0',4) for x,y in ((-.2,1.2),(-.26,1.36),(-.13,1.33),(-.2,1.48))]
    if wat=='harp': r.vlak(boog(5,[(.0,1.86),(.02,1.42),(.12,1.36),(.26,1.46),(.23,1.52),(.12,1.44),(.06,1.5),(.05,1.86),(.0,1.86)]),'#e6b04a'); r.lijn([(.03,1.86),(.24,1.5)],8,(210,150,60)); [r.lijn([(.07+i*.03,1.47+i*.004),(.07+i*.03,1.79-i*.05)],1.6,(250,240,210)) for i in range(5)]
    hx=.12 if wat!='kroon' else .06; mouw(r,0,1,1.32,hx,1.72,kleed); mouw(r,0,-1,1.32,-.2 if wat in('herder','staf') else -.12 if wat=='lelie' else -.06,1.6 if wat in('herder','staf','lelie') else 1.68,kleed); hand(r,hx,1.7); hand(r,-.25 if wat in('herder','staf') else -.17 if wat=='lelie' else -.06,1.58 if wat in('herder','staf','lelie') else 1.66); rand(r,r1,r2); V.append(af(r))
zij(BLAUW,'#a8763a','#4a8f62','#e8d8b0','herder','#a92636','#e0a83c',haar='#5a3820',lang=False)
zij(GROEN,'#f0e6cc','#a92636','#f2c95a','staf','#2a55a4','#e0a83c',baard='#eee8dc',haar='#e6dfd2')
zij(ROOD,'#e9dcc0','#2a55a4','#f2c95a','harp','#e0a83c','#2d7a58',haar='#a8662e')
zij(PAARS,'#d8a83c','#8e1b2a','#efe6d0','kroon','#2a55a4','#c9a24a',baard='#4a2c1a',haar='#4a2c1a')
zij(BLAUW,'#8a5a34','#6a3a58','#e0c890','lelie','#2d7a58','#e0a83c',baard='#6a4326',haar='#6a4326')
G=np.zeros((1024,1024,3))
for i,v in enumerate(V): G[i//4*512:i//4*512+512,i%4*256:i%4*256+256]=v
im=Image.fromarray((G*255).astype(np.uint8)); im.save('../../kerk/glas.webp',quality=86,method=6)
s=Image.new('RGB',(8*200,560)); [s.paste(Image.fromarray((v*255).astype(np.uint8)).resize((196,558)),(i*200,0)) for i,v in enumerate(V)]; s.save('/tmp/kk/glas.jpg')
