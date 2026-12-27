import sys,glob,cv2,numpy as np,os
from PIL import Image,ImageDraw,ImageFont
E='/home/user/everkinetic/data/src/images-ai/';WG='../pk/wg/package/assets/'
N=1040;F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
# Quelle: "0042" (Everkinetic F und S) oder "wg:slug:13"
def roh(q):
    if q.startswith('wg:'):
        _,s,fr=q.split(':');o=[]
        teil=s.split('~') if '~' in s else [f'{s}/{f}' for f in fr]   # "wg:a/3~b/1:12": Bilder aus zwei Vorlagen
        for f in teil:
            a=np.asarray(Image.open(f'{WG}'+f.replace('/','/frame-')+'.png').convert('RGBA')).astype(float);c=a[...,3]*a[...,:3].mean(2)/255
            c=np.clip(c/np.percentile(c[c>25],85),0,1);o.append((255-c*255).astype('uint8'))
        return o
    if q.startswith('e:'):   # Everkinetic-Einzelbild, z. B. "e:running"
        a=Image.open(E+q[2:]+'.ai.png').convert('RGBA');b=Image.new('RGBA',a.size,'white');b.alpha_composite(a);return [np.asarray(b.convert('L'))]
    if q.endswith('b'): return [beine(a) for a in roh(q[:-1]+'+-S+-F')]
    o=[]
    for t in q.split('+')[1:] and [q.split('+')[0]+x for x in q.split('+')[1:]] or [q+'-F',q+'-S']:
        p=E+t+' new.ai.png'
        if not os.path.exists(p): p=E+t+'.ai.png'
        if not os.path.exists(p): p=E+'../../dist/png/'+t.replace('-F','-tension').replace('-S','-relaxation')+'.png'
        a=Image.open(p).convert('RGBA');b=Image.new('RGBA',a.size,'white');b.alpha_composite(a);o.append(np.asarray(b.convert('L')))
    return o
def beine(a):
    """Vorlage endet an den Schienbeinen: Unterschenkel und Füße der gleichen Figur (0033) ansetzen"""
    B=cv2.resize(roh('0033')[1],None,fx=.49,fy=.49,interpolation=cv2.INTER_AREA);a=a[:np.where(a.min(1)<120)[0].max()+1];h,w=a.shape;y=int(h*.87);T=a[y:h-12];sp_=np.where(T.min(0)<150)[0]
    T=T[:,sp_.min():sp_.max()+1];G=lambda i:cv2.GaussianBlur(255-i,(0,0),2)
    _,v,_,p=cv2.minMaxLoc(cv2.matchTemplate(G(B),G(T),cv2.TM_CCOEFF_NORMED));print('Beine',round(v,2),p)
    dx=sp_.min()-p[0];dy=y-p[1];H=dy+B.shape[0];x0=min(0,dx);W=max(w,dx+B.shape[1])-x0
    o=np.full((H,W),255,np.uint8);o[:h-6,-x0:w-x0]=a[:h-6];g=B[h-6-dy:];o[h-6:h-6+g.shape[0],dx-x0:dx-x0+g.shape[1]]=np.minimum(o[h-6:h-6+g.shape[0],dx-x0:dx-x0+g.shape[1]],g)
    return o
# Ausrichtung je Vorlage: (Teil des Bildes, an dem beide Positionen deckungsgleich sein sollen) (x0,y0,x1,y1) in Anteilen von Bild 1, Maßstabsbereich
ANKER={}
def passe(a,b,q):
    """Maßstab und Versatz, mit denen Bild b auf Bild a liegt"""
    fx0,fy0,fx1,fy1,lo,hi=ANKER.get(q,(0,.55,1,1,1,1));k=6;M=800
    def kl(i,s=1.):
        j=cv2.resize(255-i,None,fx=s/k,fy=s/k,interpolation=cv2.INTER_AREA).astype(np.float32);return cv2.GaussianBlur(j,(0,0),1.5)
    A=kl(a);h,w=A.shape;m=np.zeros_like(A);m[int(fy0*h):int(fy1*h),int(fx0*w):int(fx1*w)]=1;A=A*m;best=None
    Z=np.zeros((M,M),np.float32);Z[:h,:w]=A;FA=np.fft.rfft2(Z);W=np.zeros((M,M),np.float32);W[:h,:w]=m;FW=np.fft.rfft2(W)
    for s in ([1.] if lo==hi else np.arange(lo,hi+.001,.01)):
        B=kl(b,s);Y=np.zeros((M,M),np.float32);Y[:B.shape[0],:B.shape[1]]=B;FB=np.conj(np.fft.rfft2(Y));E=np.conj(np.fft.rfft2(Y*Y))
        c=np.fft.irfft2(FA*FB,s=(M,M));e=np.sqrt(np.maximum(np.fft.irfft2(FW*E,s=(M,M)),1));n=c/np.maximum(e,e.max()*.3)
        y,x=np.unravel_index(n.argmax(),n.shape)
        if best is None or n[y,x]>best[0]: best=(n[y,x],s,(x-M if x>M/2 else x)*k,(y-M if y>M/2 else y)*k)
    return best
def paar2(q):
    """[(Linienbild, Bild für die Flächen)] beider Positionen, gleicher Maßstab, ausgerichtet"""
    ims=roh(q.replace('!',''));gl=[False]*len(ims)
    if q.startswith('wg:'):
        f=q.split(':')[2];gl=[];
        for z in f:
            if z=='!': gl[-1]=True
            else: gl.append(False)
    sk=[1.]*len(ims);off=[(0,0)]*len(ims)
    if len(ims)==2 and (q in ANKER or not q.startswith('wg:')):
        n,s,x,y=(0,)+ANKER[q][1:] if ANKER.get(q,[0])[0]=='fest' else passe(*ims,q);sk[1]=s;off[1]=(x,y);print(q,'Maßstab %.2f Versatz %d,%d'%(s,x,y))
    gr=[(int(i.shape[1]*s),int(i.shape[0]*s)) for i,s in zip(ims,sk)]
    x0=min(o[0] for o in off);y0=min(o[1] for o in off);x1=max(o[0]+g[0] for o,g in zip(off,gr));y1=max(o[1]+g[1] for o,g in zip(off,gr))
    if q.startswith('wg:') and q in ANKER:
        kn=[(ox+c.min()*s,oy+r.min()*s,ox+c.max()*s,oy+r.max()*s) for (ox,oy),i,s in zip(off,ims,sk) for r,c in [np.where(i<170)]]
        x0,y0,x1,y1=min(a[0] for a in kn),min(a[1] for a in kn),max(a[2] for a in kn),max(a[3] for a in kn)
        ims=[i.copy() for i in ims]
        bz=[]
        for (ox,oy),i,s in zip(off,ims,sk):
            dx=max(0,int((x0-ox)/s));dy=max(0,int((y0-oy)/s));bz.append((ox+dx*s,oy+dy*s))
            j=i[dy:,dx:];bz[-1]+=(j,)
        off=[b[:2] for b in bz];ims=[b[2] for b in bz]
    k=(N-40)/max(x1-x0,y1-y0);res=[]
    for (ox,oy),i,s,r in zip(off,ims,sk,gl):
        g=np.full((N,N),255,np.uint8);j=cv2.resize(i,None,fx=k*s,fy=k*s,interpolation=cv2.INTER_AREA if k*s<1 else cv2.INTER_CUBIC)
        px=round((N-(x1-x0)*k)/2+(ox-x0)*k);py=round((N-(y1-y0)*k)/2+(oy-y0)*k);j=j[:N-py,:N-px];g[py:py+j.shape[0],px:px+j.shape[1]]=j
        res.append((g,cv2.morphologyEx(g,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7))) if r else None))
    return res
def paar(q): return [g for g,_ in paar2(q)]
ENG=1.9
def eng(q):
    global ENG;ENG=4.5 if q[:4].isdigit() and int(q[:4])>146 else 1.9
def teile(g,schnitt=()):
    ln=255-g.astype(int);h=(ln>115).astype('uint8')
    for l in schnitt: cv2.polylines(h,[np.array(l,np.int32)],False,1,3)
    D=cv2.distanceTransform(1-h,cv2.DIST_L2,5)
    n,lab,st,_=cv2.connectedComponentsWithStats((D>ENG).astype('uint8'),connectivity=4)
    hg=lab[2,2];ord_=[i for i in range(1,n) if i!=hg and st[i][4]>=45 and st[i][4]]
    ord_.sort(key=lambda i:(st[i][1]//40,st[i][0]));out={0:lab==hg}
    for k,i in enumerate(ord_,1): out[k]=lab==i
    return out,D,h
def karte(g,T,D):
    rng=np.random.RandomState(3);c=np.full((N,N,3),255,np.uint8)
    for k,m in T.items():
        if k: c[m]=rng.randint(170,250,3)
    c=(c*(g[...,None]/255.)).astype('uint8');im=Image.fromarray(c);d=ImageDraw.Draw(im)
    for t in range(0,N,100): d.line((t,0,t,N),fill=(255,150,150));d.line((0,t,N,t),fill=(255,150,150));d.text((t+2,0),str(t),fill=(255,0,0));d.text((0,t+1),str(t),fill=(255,0,0))
    for k,m in T.items():
        if not k: continue
        y,x=np.unravel_index((D*m).argmax(),m.shape);d.text((x,y),str(k),font=F,fill=(0,0,200),anchor='mm',stroke_width=1,stroke_fill='white')
    return im
try: from anker import ANKER
except ImportError: pass
if __name__=='__main__':
    for q in sys.argv[1:]:
        eng(q)
        L=[]
        for i,(g,gr) in enumerate(paar2(q)):
            Image.fromarray(g).save(f'lin_{q.replace(":","_").replace("/","_")}_{i}.png');g=g if gr is None else gr;T,D,_=teile(g);L.append(karte(g,T,D))
        o=Image.new('RGB',(N*len(L),N))
        for i,x in enumerate(L): o.paste(x,(i*N,0))
        o.crop((0,0,o.width,N)).save(f'k_{q.replace(":","_").replace("/","_")}.png')
