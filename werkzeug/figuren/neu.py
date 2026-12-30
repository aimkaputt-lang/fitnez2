import cv2,numpy as np,inspect,importlib,sys,re
from PIL import Image
import flaeche as F,male
from male import *
_s=inspect.getsource(male.render);_s=_s[:_s.index("    ln=np.clip((255-g")].replace('def render(','def karte_(')+"    return lab\n"
_a="lab=watershed(-D,mk)-1\n";assert _a in _s
_s=_s.replace(_a,_a+"""    tint=(D<=1.5)&(mk==0)
    from scipy.ndimage import distance_transform_edt as edt
    iy,ix=edt(tint,return_distances=False,return_indices=True);lab=lab[iy,ix]
""")
exec(_s)
Z=2;M=N*Z
FB={'haut':(232,180,146),'hose':(52,98,158),'metall':(164,170,182),'dunkel':(64,66,78),'polster':(88,84,102)}
G=lambda a,s:cv2.GaussianBlur(a,(0,0),s)
S_=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
def hoch(a): return cv2.resize(a.astype(np.float32),(M,M),interpolation=cv2.INTER_CUBIC)
def render2(g,sp,gr=None):
    lab=karte_(g,sp,gr);ln=(255-g.astype(np.float32))/255
    L=G(hoch(ln),2.2)
    linie=S_(L,.42,.62)
    P=np.stack([G(hoch(lab==i),4.5) for i in range(len(NAMEN))]);la=P.argmax(0)
    k=S_(1-P[0],.46,.54)
    # Farbflächen
    farbe=np.array([(40,30,34)]+[FB[c] for c in NAMEN[1:]],np.float32)
    col=farbe[la];q=P[1:].argmax(0)+1;col=farbe[q]
    # Schatten: Form jeder Fläche, nicht jeder Linie
    sch=np.zeros((M,M),np.float32);li=np.zeros((M,M),np.float32)
    for i in range(1,len(NAMEN)):
        m=(q==i)&(k>.5)
        if not m.any(): continue
        D=cv2.distanceTransform((m&(L<.5)).astype('uint8'),cv2.DIST_L2,5);r=64. if i in(1,2) else 26.
        h=np.sqrt(np.clip(1-(1-np.minimum(D/r,1))**2,0,1))*r;h=G(h,11 if i in(1,2) else 5)
        gx=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8;gy=cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8
        d=(gx*.55+gy*.83)   # >0: Fläche steigt nach rechts unten = lichtzugewandt
        sch+=m*S_(-d,.16,.42);li+=m*S_(d,.30,.60)
    ks={1:(.80,.66,.62),2:(.70,.70,.76),3:(.68,.68,.72),4:(.70,.70,.72),5:(.72,.72,.76)}
    sm=np.array([(1,1,1)]+[ks[i] for i in range(1,6)],np.float32)[q]
    haut=(q==1).astype(np.float32);koerper=((q==1)|(q==2)).astype(np.float32)
    for ps,f,kk,wo in ((sp.get('n',()),(226,128,104),.80,haut),(sp.get('m',()),(208,44,44),.95,haut),(sp.get('nh',()),(170,86,112),.55,koerper),(sp.get('mh',()),(200,46,58),.85,koerper)):
        m=np.zeros((M,M),np.float32)
        for p in ps: cv2.fillPoly(m,[(np.array(p)*Z).astype(np.int32)],1.)
        m=S_(G(m,9),.34,.60)*wo*kk
        col=col*(1-m[...,None])+np.array(f,np.float32)*m[...,None]
    s=G(sch,1.6)[...,None];col=col*(1-s*(1-sm));l=G(li,2)[...,None]*.20;col=col+(255-col)*l*np.array([1,.95,.9])
    # Innenlinien in dunkler Eigenfarbe, Außenlinien kräftig
    r=np.zeros((M,M),np.uint8);A=np.where(k>.5,q,0);r[:-1]|=(A[:-1]!=A[1:]);r[:,:-1]|=(A[:,:-1]!=A[:,1:])
    DR=cv2.distanceTransform(1-r,cv2.DIST_L2,5);rand=1-S_(DR,3.6,5.4)
    innen=linie*S_(DR,3,9)
    ton=np.array([(0,0,0),(128,66,50),(22,44,84),(84,88,100),(26,27,34),(40,37,50)],np.float32)[q]
    col=col*(1-innen[...,None]*.85)+ton*innen[...,None]*.85
    col=col*(1-rand[...,None])+np.array((34,24,28),np.float32)*rand[...,None]
    a=np.maximum(k,rand)
    return np.dstack([np.clip(col,0,255),a*255]).astype('uint8')
def paar_(mod,i):
    q,*sp=mod.S[i];F.eng(q);gs=mod.QUELLE[i]() if i in getattr(mod,'QUELLE',{}) else F.paar2(q)
    return [Image.fromarray(render2(g,s,gr)) for (g,gr),s in zip(gs,sp)]
if __name__=='__main__':
    W=[a.split(':') for a in sys.argv[2:]]
    from concurrent.futures import ProcessPoolExecutor
    def eins(w): return paar_(importlib.import_module(w[0]),w[1])
    with ProcessPoolExecutor(4) as p: R=list(p.map(eins,W))
    o=Image.new('RGB',(1400*1,700*len(R)),(45,43,50))
    for y,r in enumerate(R):
        for x,m in enumerate(r):
            m.save(f'fertig/n_{W[y][1]}-{x+1}.png');m=m.resize((700,700),Image.LANCZOS);o.paste(m,(x*700,y*700),m)
    o.save(sys.argv[1])
