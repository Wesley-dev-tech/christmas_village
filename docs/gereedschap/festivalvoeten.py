#!/usr/bin/env python3
# Meet onder elke voet van de festivalopbouw (src/festival.js) hoe hoog de echte sneeuw, steen of het dak daar is, en schrijft src/festivalvoeten.js. Daarna controleert het of alles vastzit.
# Gebruik: python3 docs/gereedschap/festivalvoeten.py <werkmap> [controle]. In de werkmap komt een kopie van de code die haar vlakken bewaart.
import json, os, re, shutil, subprocess, sys, functools, socketserver, threading, http.server
from playwright.sync_api import sync_playwright
HIER = os.path.abspath(os.path.join(os.path.dirname(__file__), '../..')); W = sys.argv[1]; CONTROLE = len(sys.argv) > 2
STRAAL = """(pts,filter)=>{const k=kerstdorp,V=k.camera.position.constructor,top=pts.map(()=>[]),a=new V(),M4=k.camera.matrixWorld.constructor;k.scene.traverse(m=>{if(!m.isMesh||m.isSkinnedMesh||!m.visible||m.geometry.isInstancedBufferGeometry||!filter(m))return;if(m.material.transparent||m.material.depthWrite===false)return;let p=m.parent,z=true;while(p){if(!p.visible)z=false;p=p.parent}if(!z)return;const g=m.geometry,P=g.attributes.position;if(!P||P.count<3)return;m.updateWorldMatrix(true,false);const I=g.index,N=I?I.count:P.count,aant=m.isInstancedMesh?m.count:1;for(let n=0;n<aant;n++){let M=m.matrixWorld;if(m.isInstancedMesh){const q=new M4();m.getMatrixAt(n,q);M=new M4().multiplyMatrices(m.matrixWorld,q)}const f=j=>I?I.getX(j):j,W=new Float32Array(P.count*3),mx=[1e9,-1e9,1e9,-1e9];for(let i=0;i<P.count;i++){a.fromBufferAttribute(P,i).applyMatrix4(M);W[i*3]=a.x;W[i*3+1]=a.y;W[i*3+2]=a.z;mx[0]=Math.min(mx[0],a.x);mx[1]=Math.max(mx[1],a.x);mx[2]=Math.min(mx[2],a.z);mx[3]=Math.max(mx[3],a.z)}const H=pts.map((p,i)=>i).filter(i=>pts[i][0]>=mx[0]&&pts[i][0]<=mx[1]&&pts[i][1]>=mx[2]&&pts[i][1]<=mx[3]);if(!H.length)continue;for(let i=0;i<N;i+=3){const A=f(i)*3,B=f(i+1)*3,C=f(i+2)*3,ax=W[A],az=W[A+2],bx=W[B],bz=W[B+2],cx=W[C],cz=W[C+2],x0=Math.min(ax,bx,cx),x1=Math.max(ax,bx,cx),z0=Math.min(az,bz,cz),z1=Math.max(az,bz,cz),d=(bx-ax)*(cz-az)-(cx-ax)*(bz-az);if(Math.abs(d)<1e-10)continue;for(const q of H){const x=pts[q][0],zz=pts[q][1];if(x<x0||x>x1||zz<z0||zz>z1)continue;const u=((x-ax)*(cz-az)-(cx-ax)*(zz-az))/d,w=((bx-ax)*(zz-az)-(x-ax)*(bz-az))/d;if(u<-1e-6||w<-1e-6||u+w>1.000001)continue;top[q].push(W[A+1]+u*(W[B+1]-W[A+1])+w*(W[C+1]-W[A+1]))}}}});return top}"""
class S(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
def draai():
    for d in ('src',): shutil.rmtree(f'{W}/{d}', ignore_errors=True); shutil.copytree(f'{HIER}/{d}', f'{W}/{d}')
    if not os.path.exists(f'{W}/index.html'): shutil.copytree(HIER, W, dirs_exist_ok=True, ignore=shutil.ignore_patterns('.git'))
    p = f'{W}/src/main.js'; s = open(p).read(); a = "(a.isInterleavedBufferAttribute ? a.data : a).onUpload(weg); g.index?.onUpload(weg);"; assert a in s; open(p, 'w').write(s.replace(a, 'void a;'))
    subprocess.run(['sh', 'bouw.sh'], cwd=W, check=True, capture_output=True)
    srv = socketserver.ThreadingTCPServer(('127.0.0.1', 0), functools.partial(S, directory=W)); srv.daemon_threads = True; threading.Thread(target=srv.serve_forever, daemon=True).start()
    with sync_playwright() as p:
        b = p.chromium.launch(executable_path=os.environ.get('CHROME', '/usr/bin/google-chrome'), args=['--use-angle=vulkan', '--ignore-gpu-blocklist', '--no-sandbox', '--headless=new']); g = b.new_page(viewport={'width': 440, 'height': 840}); g.set_default_timeout(300000); g.on('pageerror', lambda e: print('FOUT', str(e)[:400]))
        g.add_init_script("window.__stil=true;window.__meet=true;{const D=Date,b=new D(2027,0,1,20,30,0).getTime();window.__ft=0;window.Date=class extends D{constructor(...a){a.length?super(...a):super(b+window.__ft*1000)}static now(){return b+window.__ft*1000}}}")
        g.goto(f'http://127.0.0.1:{srv.server_address[1]}/index.html'); g.wait_for_function('window.kerstdorp')
        g.evaluate("async()=>{const k=kerstdorp;k.meet();k.gaNaar('dorp',true);await k.warmShow();for(let i=0;i<10;i++)k.werkBij(1/30);k.show.start(true,'nieuwjaar');const A=k.show.stand.film.A;k.feestfilm.naar(A,1/30);k.werkBij(1/30)}")
        uit = g.evaluate("()=>{const S=" + STRAAL + ",F=kerstdorp.scene.getObjectByName('festival').userData.F,niet=m=>{let p=m;while(p){if(p.name==='festival')return false;p=p.parent}return true};const T=S(F.steunen.map(q=>[q[1],q[2]]),niet);return {steunen:F.steunen,vlak:T.map((t,i)=>{const L=t.filter(y=>y<F.steunen[i][3]&&y>-1);return L.length?Math.max(...L):null}),delen:F.delen,punten:F.punten}}")
        b.close()
    return uit
def schrijf(u):
    r = {}
    for (n, x, z, pl, y), v in zip(u['steunen'], u['vlak']):
        if v is not None: r[f'{x:.2f},{z:.2f}'] = round(v, 4)
    open(f'{HIER}/src/festivalvoeten.js', 'w').write('// Gemaakt door docs/gereedschap/festivalvoeten.py: hoe hoog de sneeuw, de steen of het dak is onder elke voet van de festivalopbouw (x,z: meter)\nexport const VOET = ' + json.dumps(r, separators=(',', ':')) + ';\n'); return len(r)
if not CONTROLE: print('voeten', schrijf(draai()))
u = draai(); json.dump(u, open(f'{W}/meting.json', 'w')); erg = {}
for (n, x, z, pl, y), v in zip(u['steunen'], u['vlak']):
    d = None if v is None or y is None else (y - .015) - v; erg.setdefault(n.split(' ')[0], []).append(d)
for n, L in erg.items(): G = [q for q in L if q is not None]; print(f"{n:8} voeten {len(L):3}  zonder meting {len(L) - len(G)}  diepste {min(G) * 100 if G else 0:.1f} cm  hoogste {max(G) * 100 if G else 0:.1f} cm")
# hangt alles aan elkaar? twee onderdelen horen samen als hun omhullende elkaar raakt. Alles moet zo met een voet verbonden zijn
from collections import defaultdict
gr = defaultdict(list)
for d in u['delen']: gr[d[0]].append(d[1:])
for n, D in gr.items():
    P = list(range(len(D)))
    def w(i):
        while P[i] != i: P[i] = P[P[i]]; i = P[i]
        return i
    O = sorted(range(len(D)), key=lambda i: D[i][0])
    for a, i in enumerate(O):
        for j in O[a + 1:]:
            if D[j][0] > D[i][1] + .004: break
            if all(D[i][q] <= D[j][q + 1] + .004 and D[j][q] <= D[i][q + 1] + .004 for q in (2, 4)): P[w(i)] = w(j)
    T = defaultdict(list)
    for i in range(len(D)): T[w(i)].append(i)
    g = max(T.values(), key=len); los = [D[i] for q in T.values() if q is not g for i in q]
    print(f"{n:22} onderdelen {len(D):4}  los {len(los)}", [[round(v, 2) for v in q] for q in los[:4]] if los else '')
