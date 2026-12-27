import cv2,numpy as np,sys,os,importlib
from PIL import Image
from skimage.segmentation import watershed
import flaeche as F
FARBE={'bg':None,'haut':(226,172,138),'hose':(58,96,140),'metall':(150,152,162),'dunkel':(72,72,82),'polster':(92,88,102)}
NAMEN=list(FARBE);N=F.N
def render(g,sp,gr=None):
    """g: Linienbild, gr: Linienbild nur für die Flächen; sp: Flächennummern je Art, m/n: Muskelflächen, zu: [(Linie,Punkt,Art)]"""
    gr=g if gr is None else gr
    T,D,h=F.teile(gr);art={k:sp.get('rest','haut') for k in T};art[0]='bg'
    for c in NAMEN:
        for k in sp.get(c,()): art[k]=c
    mk=np.zeros((N,N),np.int32);mk[:4]=mk[-4:]=1;mk[:,:4]=mk[:,-4:]=1
    for k,m in T.items(): mk[m]=NAMEN.index(art[k])+1
    if sp.get('auto'):
        import leck
        zu=list(sp.get('zu',()))
        for (x,y),c in sp['auto']:
            s=leck.suche(gr,x,y,[z[0] for z in zu]);print('  ',(x,y),'Lücken',s);zu+=[(a,(x,y),c) for a in s] or [([(-9,-9),(-9,-9)],(x,y),c)]
        sp=dict(sp,zu=zu)
    if sp.get('zu'):
        T2,D2,_=F.teile(gr,[z[0] for z in sp['zu']])
        for _,(x,y),c in sp['zu']:
            for k,m in T2.items():
                if m[y,x] and k: mk[m]=NAMEN.index(c)+1;break
            else: print('Punkt trifft nichts',(x,y))
        D=np.minimum(D,D2)
    for k,b,*f in sp.get('rad',()):   # Rad: Reifen als Ring, innen frei
        m=T[k];y,x=np.nonzero(m^cv2.erode(m.astype('uint8'),np.ones((3,3))).astype(bool));w=(x>=f[0][0])&(x<=f[0][1])&(y>=f[0][2])&(y<=f[0][3]) if f else x>=0
        r_=np.zeros((N,N),np.uint8);cv2.ellipse(r_,cv2.fitEllipse(cv2.convexHull(np.stack([x[w],y[w]],1).astype(np.int32))),1,b)
        mk[m]=1;mk[(r_>0)&(cv2.dilate(m.astype('uint8'),np.ones((9,9)))>0)]=NAMEN.index('metall')+1
    for c,p,b in sp.get('pkt',()): cv2.polylines(mk,[np.array(p,np.int32)],False,NAMEN.index(c)+1,b)
    lab=watershed(-D,mk)-1
    nb,lb,sb,_=cv2.connectedComponentsWithStats((lab==0).astype('uint8'))
    for i in range(1,nb):
        if sb[i][4]<250:
            w=lb==i;rand=cv2.dilate(w.astype('uint8'),np.ones((5,5)))>0;v=lab[rand&~w];lab[w]=np.bincount(v[v>0]).argmax() if (v>0).any() else 0
    lab=np.argmax([cv2.GaussianBlur((lab==i).astype(np.float32),(0,0),2.2) for i in range(len(NAMEN))],0)
    ln=np.clip((255-g.astype(np.float32))/255,0,1)
    Dg=cv2.distanceTransform((ln<=.45).astype('uint8'),cv2.DIST_L2,5)
    R=34.;H=np.sqrt(np.clip(1-(1-np.minimum(Dg/R,1))**2,0,1))*R
    H=cv2.GaussianBlur(H,(0,0),7);gx=cv2.Sobel(H,cv2.CV_32F,1,0,ksize=5)/128;gy=cv2.Sobel(H,cv2.CV_32F,0,1,ksize=5)/128
    n=np.dstack([-gx,-gy,np.ones_like(H)*1.1]);n/=np.linalg.norm(n,axis=2,keepdims=True)
    l=np.array([-.45,-.65,.75]);l/=np.linalg.norm(l);s=.62+.5*np.clip(n@l,0,1)
    col=np.zeros((N,N,3),np.float32)
    for i,c in enumerate(NAMEN):
        if FARBE[c]: col[lab==i]=FARBE[c]
    haut=(lab==1).astype(np.float32)
    koerper=((lab==1)|(lab==2)).astype(np.float32)
    for ps,f,k,wo in ((sp.get('n',()),(218,92,76),.7,haut),(sp.get('m',()),(206,38,40),.88,haut),(sp.get('nh',()),(190,84,92),.5,koerper),(sp.get('mh',()),(198,44,56),.75,koerper)):
        m=np.zeros((N,N),np.float32)
        for p in ps: cv2.fillPoly(m,[np.array(p,np.int32)],1.)
        m=(cv2.GaussianBlur(m,(0,0),4.5)*wo)[...,None]*k;col=col*(1-m)+np.array(f,np.float32)*m
    col*=s[...,None]
    r=np.zeros((N,N),np.uint8);r[:-1]|=(lab[:-1]!=lab[1:]);r[:,:-1]|=(lab[:,:-1]!=lab[:,1:])
    nah=cv2.GaussianBlur(cv2.dilate(r,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))).astype(np.float32),(0,0),1.5)
    kontur=np.clip(cv2.GaussianBlur(cv2.dilate(r,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5))).astype(np.float32),(0,0),1.3)*1.1,0,1)
    innen=ln*np.clip(1-nah,0,1)
    w=np.clip(cv2.GaussianBlur(innen,(0,0),5)*1.1,0,.5)+np.clip(cv2.GaussianBlur(innen,(0,0),1.4),0,1)*.3
    col*=1-np.clip(w,0,.7)[...,None]*np.array([.62,.78,.82],np.float32)
    a=cv2.GaussianBlur((lab>0).astype(np.float32),(0,0),1)
    k=(kontur*.8)[...,None];col=col*(1-k)+np.array([44,30,30],np.float32)*k
    b=(lab==0).astype('uint8');frei=cv2.GaussianBlur(((lab==0)&(cv2.erode(b,np.ones((9,9)))>0)).astype(np.float32),(0,0),1.5)
    nz,lz,sz,_=cv2.connectedComponentsWithStats(((ln*frei)>.2).astype('uint8'),connectivity=8)
    for i in range(1,nz):
        if np.hypot(sz[i][2],sz[i][3])<90: frei[cv2.dilate((lz==i).astype('uint8'),np.ones((9,9)))>0]=0
    z=(ln*frei*(0 if sp.get('ohne') else 1))[...,None];col=col*(1-z)+np.array([150,152,162],np.float32)*z;a=np.maximum(a,z[...,0])
    return np.dstack([np.clip(col,0,255),np.clip(a,0,1)*255]).astype('uint8')
if __name__=='__main__':
    from concurrent.futures import ProcessPoolExecutor
    mod=importlib.import_module(sys.argv[1]);nur=sys.argv[2:]
    os.makedirs('fertig',exist_ok=True)
    global eins
    def eins(i):
        q,*sp=mod.S[i];F.eng(q);gs=mod.QUELLE[i]() if i in getattr(mod,'QUELLE',{}) else F.paar2(q)
        bl=Image.new('RGB',(2*N,N),(45,43,50))
        for j,((g,gr),s) in enumerate(zip(gs,sp)):
            o=Image.fromarray(np.roll(render(g,s,gr),s.get('dx',0),1));o.save(f'fertig/{i}-{j+1}.png');bl.paste(o,(j*N,0),o)
        bl.resize((1400,700),Image.LANCZOS).save(f'fertig/_{i}.png')
    with ProcessPoolExecutor(4) as p: list(p.map(eins,nur or list(mod.S)))
