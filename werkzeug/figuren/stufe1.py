import sys,os,importlib,cv2,numpy as np,io,contextlib
from concurrent.futures import ProcessPoolExecutor,as_completed
from PIL import Image
MOD='brust ruecken schultern bizeps trizeps beine bauch cardio dehnen reverse'.split()
def alt(p):
    """Klasse je Pixel aus dem alten Bild"""
    a=np.asarray(Image.open(p)).astype(np.float32);c=a[...,:3];r,g,b=c[...,0],c[...,1],c[...,2];mx=c.max(2);s=(mx-c.min(2))/np.maximum(mx,1)
    k=np.where(b>r*1.25,2,np.where((r>b*1.22),1,np.where(mx>108,3,4)));k[a[...,3]<128]=0
    return k
def eins(w):
    cv2.setNumThreads(1);import neu,flaeche as F
    m=importlib.import_module(w[0]);i=w[1];q,*sp=m.S[i];o=[]
    with contextlib.redirect_stdout(io.StringIO()):
        F.eng(q);gs=m.QUELLE[i]() if i in getattr(m,'QUELLE',{}) else F.paar2(q)
        for n,((g,gr),s) in enumerate(zip(gs,sp),1):
            f=g if gr is None else gr;p=f'fertig/{i}-{n}.png';art=0;A=np.roll(alt(p),-s.get('dx',0),1)
            def lab_(s): return neu.karte_(g,s,gr)
            def ver(l): l=np.where(l==5,4,l);x=(l!=A)&((cv2.distanceTransform((A>0).astype('uint8'),cv2.DIST_L2,3)>3)|(l>0));return round(float(cv2.erode(x.astype('uint8'),np.ones((9,9))).sum()/(A>0).sum()),4)
            l=lab_(s);v=ver(l);v0=v
            T,D,h=F.teile(f)
            if v>.004:
                t=dict(s);[t.pop(c,None) for c in neu.NAMEN];t['rest']='haut'
                for k,mm in T.items():
                    if not k: continue
                    c=np.bincount(A[mm],minlength=5).argmax();pm=np.median(np.roll(np.asarray(Image.open(p)),-s.get('dx',0),1)[mm][:,:3].astype(float),0);c=5 if c==4 and pm[0]>pm[1]*1.02 else c;t.setdefault(neu.NAMEN[c],[]).append(k)
                l2=lab_(t);v2=ver(l2)
                if v2<v*.8: l,v=l2,v2
            reg=np.zeros(g.shape,np.int32)
            for k,mm in T.items():
                if k: reg[mm]=k
            np.savez_compressed(f'lab/{i}-{n}.npz',g=g,f=f,lab=l.astype(np.uint8),reg=reg);o.append((v0,v))
    return w,o
if __name__=='__main__':
    W=[(m,i) for m in MOD for i in importlib.import_module(m).S if len(sys.argv)<2 or i in sys.argv[1:]]
    with ProcessPoolExecutor(4) as p:
        f={p.submit(eins,w):w for w in W}
        for x in as_completed(f):
            try: (m,i),o=x.result();print(max(a[1] for a in o),m,i,o,flush=True)
            except Exception as e: print('9 FEHLER',f[x],repr(e)[:150],flush=True)
