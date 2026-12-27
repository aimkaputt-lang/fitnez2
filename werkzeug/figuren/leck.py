# leck.py q bild x y [cuts als "x,y,x,y" ...]: engste Stelle auf dem Weg vom Punkt nach außen (wo die Fläche offen ist)
import sys,cv2,numpy as np,flaeche as F
from skimage.graph import route_through_array
def suche(g,x,y,cuts=(),n=4,ziel=(5,5)):
    cuts=list(cuts);neu=[]
    for _ in range(n):
        T,D,h=F.teile(g,cuts)
        c=np.where(D<=0,1e5,1/np.maximum(D,.1)**4+1e-5)
        if D[y,x]<=0: print('Startpunkt auf Linie');break
        p,_=route_through_array(c,(y,x),ziel[::-1]);d=[D[a] for a in p];k=int(np.argmin(d[20:]))+20
        if d[k]<=F.ENG: break
        yy,xx=p[k]
        # naechste Linienpunkte beidseits
        o,w=max(yy-40,0),max(xx-40,0);ys,xs=np.nonzero(h[o:yy+41,w:xx+41]);ys=ys+o;xs=xs+w
        if not len(ys): print('Punkt liegt im Hintergrund',(x,y));break
        v=np.stack([xs-xx,ys-yy],1).astype(float);dd=np.hypot(*v.T);j=dd.argmin();u=v[j]/max(dd[j],.1)
        gg=[m for m in range(len(dd)) if (v[m]@u)/max(dd[m],.1)<-.5]
        if not gg: print('offen bei',(xx,yy),d[k]);break
        m=min(gg,key=lambda m:dd[m]);s=[(int(xs[j]),int(ys[j])),(int(xs[m]),int(ys[m]))]
        neu.append(s);cuts.append(s)
    else: print('noch offen')
    return neu
if __name__=='__main__':
    q,i,x,y=sys.argv[1:5];c=[(lambda b:[(b[0],b[1]),(b[2],b[3])])(list(map(int,a.split(',')))) for a in sys.argv[5:]]
    F.eng(q);print(q,i,(int(x),int(y)),suche(cv2.imread(f'lin_{q.replace(":","_")}_{i}.png',0),int(x),int(y),c,8))
