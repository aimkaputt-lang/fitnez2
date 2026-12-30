import sys,os,importlib,cv2,numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
from neu import N,Z,M,NAMEN,FB,G,S_,hoch
from reparatur import lade
from scipy.ndimage import distance_transform_edt as edt
MOD='brust ruecken schultern bizeps trizeps beine bauch cardio dehnen reverse'.split()
DICK=()
K9=cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(9,9))
FARBE=np.array([(0,0,0)]+[FB[c] for c in NAMEN[1:]],np.float32)
KS=np.array([(1,1,1),(.80,.66,.62),(.70,.70,.76),(.68,.68,.72),(.70,.70,.72),(.72,.72,.76)],np.float32)
TON=np.array([(0,0,0),(112,54,42),(16,32,66),(58,61,74),(20,21,27),(30,27,38)],np.float32)
RAND=np.array((26,19,23),np.float32)
def zeichne(i,n,sp):
    d,pos=lade(i,n)
    for k,x,y in pos: sp=dict(sp,**{c:[[(a*k+x,b*k+y) for a,b in p] for p in sp.get(c,())] for c in('m','n','mh','nh')})
    g,lab,reg=d['g'],d['lab'].astype(int),d['reg'];ln=(255-g.astype(np.float32))/255
    if i in DICK:   # Vorlage mit doppelten Linien: zusammenfassen und dünner machen
        t=cv2.erode((d['f']<120).astype('uint8'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(5,5)))
        c,l,st,_=cv2.connectedComponentsWithStats(t);ln=np.where(st[l,4]<30,0,t).astype(np.float32);ln=G(ln,1.2)
    L=G(hoch(ln),2.);linie=S_(L,.40,.60)
    P=np.stack([G(hoch(lab==j),4.) for j in range(len(NAMEN))]);k=S_(1-P[0],.46,.54);q=P[1:].argmax(0)+1
    # Teile: jede geschlossene Fläche mit ihrem Anteil der Linien drumherum
    iy,ix=edt(reg==0,return_distances=False,return_indices=True);v=reg[iy,ix]
    gr=np.bincount(v.ravel(),minlength=v.max()+1);tr=np.zeros((N,N),np.uint8)
    for a,b,la,lb,s in ((v[:-1],v[1:],lab[:-1],lab[1:],np.s_[:-1]),(v[:,:-1],v[:,1:],lab[:,:-1],lab[:,1:],np.s_[:,:-1])):
        w=(a!=b)&(la>0)&(lb>0)&((np.minimum(gr[a],gr[b])>2600)|(la!=1)|(lb!=1));tr[s]|=w
    teil=S_(G(hoch(cv2.dilate(tr,K9)),3),.35,.65)
    col=FARBE[q];sch=np.zeros((M,M),np.float32);li=sch.copy()
    for j in range(1,len(NAMEN)):
        m=(q==j)&(k>.5)
        if not m.any(): continue
        D=cv2.distanceTransform((m&(L<.5)).astype('uint8'),cv2.DIST_L2,5);r=64. if j<3 else 26.
        h=np.sqrt(np.clip(1-(1-np.minimum(D/r,1))**2,0,1))*r;h=G(h,11 if j<3 else 5)
        d_=cv2.Sobel(h,cv2.CV_32F,1,0,ksize=3)/8*.55+cv2.Sobel(h,cv2.CV_32F,0,1,ksize=3)/8*.83
        sch+=m*S_(-d_,.16,.42);li+=m*S_(d_,.30,.60)
    haut=(q==1).astype(np.float32);ko=((q==1)|(q==2)).astype(np.float32)
    for ps,f,kk,wo in ((sp.get('n',()),(228,124,100),.80,haut),(sp.get('m',()),(208,40,42),.96,haut),(sp.get('nh',()),(170,86,112),.55,ko),(sp.get('mh',()),(200,46,58),.85,ko)):
        m=np.zeros((M,M),np.float32)
        for p in ps: cv2.fillPoly(m,[(np.array(p)*Z).astype(np.int32)],1.)
        m=(S_(G(m,8),.34,.60)*wo*kk)[...,None];col=col*(1-m)+np.array(f,np.float32)*m
    s=G(sch,1.6)[...,None];col=col*(1-s*(1-KS[q]));col+=(255-col)*G(li,2)[...,None]*.20*np.array([1,.95,.9],np.float32)
    A=np.where(k>.5,q,0);r=np.zeros((M,M),np.uint8);r[:-1]|=(A[:-1]!=A[1:]);r[:,:-1]|=(A[:,:-1]!=A[:,1:])
    DR=cv2.distanceTransform(1-r,cv2.DIST_L2,5);rand=1-S_(DR,4.,6.)
    x=(linie*S_(DR,3,9)*.92)[...,None];col=col*(1-x)+TON[q]*x
    x=np.maximum(rand,np.maximum(linie*teil,teil*S_(L,.2,.45)))[...,None];col=col*(1-x)+RAND*x
    a=np.maximum(k,rand)
    if not sp.get('ohne'):   # Seile und Kabel im freien Raum
        fr=(cv2.dilate((lab>0).astype('uint8'),np.ones((11,11)))==0);z=linie*G(hoch(fr),2);b=(z>.4).astype('uint8');c,l,st,_=cv2.connectedComponentsWithStats(b)
        gut=np.zeros(c,bool);gut[1:]=np.hypot(st[1:,2],st[1:,3])>=180;ok=cv2.dilate(gut[l].astype('uint8'),K9)
        z=(z*ok)[...,None];col=col*(1-z)+np.array((164,170,182),np.float32)*z;a=np.maximum(a,z[...,0])
    o=np.dstack([np.clip(col,0,255),np.clip(a,0,1)*255]).astype('uint8');return Image.fromarray(np.roll(o,sp.get('dx',0)*Z,1))
def eins(w):
    cv2.setNumThreads(1);m,i=w;sp=importlib.import_module(m).S[i][1:];o=[]
    for n,s in enumerate(sp,1):
        r=zeichne(i,n,s);r=r.resize((1300,1300),Image.LANCZOS);r.save(f'gross/{i}-{n}.png',compress_level=1);o.append(r)
    return i
if __name__=='__main__':
    W=[(m,i) for m in MOD for i in importlib.import_module(m).S if len(sys.argv)<2 or i in sys.argv[1:]]
    with ProcessPoolExecutor(4) as p:
        for i in p.map(eins,W): print(i,flush=True)
