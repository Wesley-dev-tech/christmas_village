# Berekent kerk/licht.webp opnieuw. Doe dit na elke wijziging aan de vormen van het kerkinterieur: python3 bak.py [stralen]
# 1) de kerk wordt gebouwd in een browser zonder scherm, 2) bak.c rekent het licht per punt uit, 3) het resultaat gaat in een plaatje: kleur, richting en daglicht onder elkaar
import sys,os,base64,http.server,functools,socketserver,threading,subprocess,struct,time
import numpy as np, scipy.sparse as sp
from PIL import Image
from playwright.sync_api import sync_playwright
HIER=os.path.dirname(os.path.abspath(__file__)); MAP=os.path.dirname(os.path.dirname(HIER)); T=os.environ.get('TMPDIR','/tmp'); M=int(sys.argv[1]) if len(sys.argv)>1 else 160
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*a): pass
if '--her' not in sys.argv:
    srv=socketserver.ThreadingTCPServer(('127.0.0.1',0),functools.partial(Q,directory=MAP)); threading.Thread(target=srv.serve_forever,daemon=True).start()
    with sync_playwright() as p:
        b=p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); pg=b.new_page(viewport={'width':64,'height':64}); pg.set_default_timeout(120000); pg.on('pageerror',lambda e:print('FOUT',e)); pg.add_init_script('window.__stil=true;window.__kerkbak=true')
        pg.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); pg.wait_for_function('window.kerstdorp')
        info=pg.evaluate("()=>{const k=kerstdorp.kerk;k.bouwAlles();window.D=k.bouw.meshes.slice(0,3).map(m=>m.ruw);return {vlam:k.bouw.vlammen.map(v=>v.slice(0,4)),lamp:k.bouw.lampen}}")
        def haal(i,n):
            s='';o=0
            while True:
                d=pg.evaluate("([i,n,o])=>{const a=D[i][n],u=new Uint8Array(a.buffer).subarray(o,o+3e6);let s='';for(let q=0;q<u.length;q+=32768)s+=String.fromCharCode.apply(null,u.subarray(q,q+32768));return btoa(s)}",[i,n,o])
                if not d: break
                s+=d; o+=3000000
            return base64.b64decode(s) if len(s)<4000004 else b''.join(base64.b64decode(s[j:j+4000000]) for j in range(0,len(s),4000000))
        P=[];N=[];K=[];X=[];I=[];v0=0
        for i in range(3):
            q=lambda n,t,w:np.frombuffer(haal(i,n),t).reshape(-1,w); pp=q('pos',np.float32,3); P.append(pp);N.append(q('nor',np.float32,3));K.append(q('kl',np.float32,4));X.append(q('tx',np.float32,3));I.append(q('idx',np.uint32,3)+v0);v0+=len(pp)
        b.close()
    P,N,K,X,I=[np.concatenate(a) for a in (P,N,K,X,I)]; np.savez(T+'/kerkbak.npz',P=P,N=N,K=K,X=X,I=I,vlam=np.array(info['vlam'],float),lamp=np.array(info['lamp'],float))
z=np.load(T+'/kerkbak.npz'); P,N,K,X,I=[z[k] for k in 'PNKXI']; I=I.astype(np.int64)
glasd=X[I[:,0],2]>10.5; gl=K[I,3].max(1); hou=glasd|(gl<.5); J=I[hou]; alb=np.clip(K[J,:3].mean(1)*.8,0,.88); alb[glasd[hou]]=.06
tri=np.concatenate([P[J[:,0]],P[J[:,1]],P[J[:,2]],alb,glasd[hou][:,None].astype(float)],1).astype(np.float32)
L=[]
for x,y,q,s in z['vlam']: L.append([x,y+.03,q,1*s,.55*s,.2*s,.016])
G={}
for x,y,q,r in z['lamp']:
    if r<.02: G.setdefault((round(x/.55),round(y/.55),round(q/.55)),[]).append((x,y,q)) # lampjes per handvol samen, dat rekent veel vlugger
    else: k=1.2*(r/.12); L.append([x,y,q,1*k,.62*k,.27*k,max(r,.012)])
for g_ in G.values(): c=np.mean(g_,0); k=.03*len(g_); L.append([*c,1*k,.62*k,.27*k,.05])
L.append([0,1.86,-12.78,.42,.27,.13,.07]); L=np.array(L,np.float32) # de laatste: zacht licht uit de kribbe
n=len(P); _,eerst,lijm=np.unique(np.c_[np.round(P/.0015),np.round(N*3)].astype(np.int64),axis=0,return_index=True,return_inverse=True); lijm=lijm.ravel(); m=len(eerst) # punten op dezelfde plek rekenen we een keer uit
with open(T+'/in.bin','wb') as f: f.write(struct.pack('4i',m,len(tri),len(L),0)); f.write(P[eerst].astype(np.float32).tobytes()); f.write(N[eerst].astype(np.float32).tobytes()); f.write(tri.tobytes()); f.write(L.tobytes())
if '--her' not in sys.argv or '--bak' in sys.argv:
    t=time.time(); subprocess.run(['gcc','-O3','-march=native','-ffast-math','-fopenmp','-w',HIER+'/bak.c','-o',T+'/kerkbak','-lm'],check=True); subprocess.run(['nice','-n','5',T+'/kerkbak',T+'/in.bin',T+'/uit.bin',str(M)],check=True); print('gerekend in',round(time.time()-t),'s')
U=np.fromfile(T+'/uit.bin',np.float32).reshape(-1,8); U=np.nan_to_num(U)[lijm]
# punten die binnen in iets zitten krijgen het licht van hun buren, en daarna halen we de ruis eruit over buren met dezelfde richting
goed=U[:,7]<.6
E=np.concatenate([I[:,[0,1]],I[:,[1,2]],I[:,[2,0]]]); w=np.clip((N[E[:,0]]*N[E[:,1]]).sum(1),0,1)**6*np.exp(-np.linalg.norm(P[E[:,0]]-P[E[:,1]],axis=1)/.25)+1e-4; A=sp.coo_matrix((np.r_[w,w],(np.r_[lijm[E[:,0]],lijm[E[:,1]]],np.r_[lijm[E[:,1]],lijm[E[:,0]]])),shape=(m,m)).tocsr()
g=goed.astype(float); cnt=np.bincount(lijm,g,m); V=np.stack([np.bincount(lijm,U[:,j]*g,m) for j in range(7)],1); V=V/np.maximum(cnt,1e-9)[:,None]; ok=cnt>0
for _ in range(12):
    if ok.all(): break
    s=A@(V*ok[:,None]); c=A@ok.astype(float); nieuw=(~ok)&(c>1e-7); V[nieuw]=s[nieuw]/c[nieuw][:,None]; ok|=nieuw
g=np.sqrt(np.maximum(V[:,:4],0))
for it in range(2): d=np.asarray(A.sum(1)).ravel()+1e-9; b=.55; g=(1-b)*g+b*(A@g)/d[:,None]; V[:,4:]=(1-b)*V[:,4:]+b*(A@V[:,4:])/d[:,None]
g=g[lijm]; D=V[lijm][:,4:]; D/=np.linalg.norm(D,axis=1,keepdims=True)+1e-9
vloer=(np.abs(P[:,1]-.2)<.03)&(np.abs(P[:,0])<2)&(P[:,2]<-4)&(P[:,2]>-10); ref=np.median((g[vloer,:3]**2).mean(1)); S=float(os.environ.get('HELDER','.075'))/ref; print('punten',n,'vloer',ref,'schaal',S,'ongeldig',(~goed).mean(),'daglicht',np.percentile(g[:,3]**2,[50,90,99]))
a=np.clip(g[:,:3]*np.sqrt(S/8),0,1); W=np.clip(g[:,3]*1.6,0,1); br=1024; H=n//br+1; B=np.zeros((H*3*br,3),np.uint8); o=H*br; B[:n]=np.minimum(255,np.round(a*255/6)*6); B[o:o+n]=np.round(D*4)*28+128; B[2*o:2*o+n]=np.minimum(255,np.round(W*255/8)*8)[:,None]; B[-1]=n%251
Image.fromarray(B.reshape(H*3,br,3)).save(MAP+'/kerk/licht.webp',lossless=True,method=6); print('licht.webp',os.path.getsize(MAP+'/kerk/licht.webp')//1024,'kB')
