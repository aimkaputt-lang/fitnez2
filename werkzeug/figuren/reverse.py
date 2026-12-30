# Reverse Flys an der Maschine: Figur aus "machine-row", Gerät und linker Arm neu gezeichnet
import cv2,numpy as np,flaeche as F
Q='wg:machine-row:3!1'
def kurve(p,n=14):
    p=np.array([p[0]]+list(p)+[p[-1]],float);o=[]
    for a,b,c,d in zip(p,p[1:],p[2:],p[3:]):
        for t in np.linspace(0,1,n,endpoint=False): o.append(.5*(2*b+(c-a)*t+(2*a-5*b+4*c-d)*t*t+(3*b-a-3*c+d)*t**3))
    return np.array(o+[p[-1]])
def pol(g,p,w=7,f=255):
    p=np.round(np.array(p)*8).astype(np.int32);cv2.fillPoly(g,[p],f,cv2.LINE_AA,3)
    if w: cv2.polylines(g,[p],True,0,w,cv2.LINE_AA,3)
def lin(g,p,w=6): cv2.polylines(g,[np.round(np.array(p)*8).astype(np.int32)],False,0,w,cv2.LINE_AA,3)
def stab(g,a,b,w):
    a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);n=np.array([-d[1],d[0]])*w/2;pol(g,[a+n,b+n,b-n,a-n])
def rund(g,x0,y0,x1,y1,r):
    q=[(cx+r*np.cos(t),cy+r*np.sin(t)) for cx,cy,s in ((x1-r,y1-r,0),(x0+r,y1-r,1),(x0+r,y0+r,2),(x1-r,y0+r,3)) for t in np.linspace(s*np.pi/2,(s+1)*np.pi/2,8)]
    pol(g,q)
def geraet(k):
    g=np.full((F.N,F.N),255,np.uint8)
    pol(g,[(800,58),(835,64),(862,92),(862,796),(822,812),(800,790)])
    rund(g,636,58,826,808,34);pol(g,[(664,90),(798,90),(798,762),(664,762)])
    for x in (700,766): stab(g,(x,90),(x,762),17)
    stab(g,(733,90),(733,600 if not k else 440),14);cv2.circle(g,(733,112),17,255,-1,cv2.LINE_AA);cv2.circle(g,(733,112),17,0,6,cv2.LINE_AA)
    for y in ([600+18*i for i in range(9)] if not k else [440+18*i for i in range(5)]+[690+18*i for i in range(4)])[::-1]: pol(g,[(682,y),(784,y),(784,y+18),(682,y+18)],5)
    pol(g,[(300,886),(640,768),(640,802),(330,912)])
    rund(g,498,96,530,838,4)
    rund(g,262,74,650,106,14)
    for x,l,r in ((300,228,352),(430,372,560)):
        rund(g,l,34,r,56,9);stab(g,(x,56),(x,128),24)
    (j1,h1),(j2,h2)=(((548,250),420),((590,250),402)) if not k else (((48,235),372),((595,236),366))
    for x,j,h in ((300,j1,h1),(430,j2,h2)):
        stab(g,(x,118),j,21);stab(g,(j[0],j[1]-14),(j[0],h),24)
    stab(g,(440,470),(512,492),24)
    pol(g,[(384,352),(418,340),(450,344),(446,580),(380,580)]);lin(g,[(424,342),(420,580)])
    return g
def figur(k):
    (a,ar),_=F.paar2(Q);T,_,_=F.teile(ar)
    m=np.zeros((F.N,F.N),np.uint8)
    for i in (7,27,35,47,45,46,50,51,52,63,64): m[T[i]]=1
    m=cv2.morphologyEx(m,cv2.MORPH_CLOSE,np.ones((13,13)));m=cv2.dilate(m,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(15,15)))
    kap=np.zeros_like(m);cv2.rectangle(kap,(560,388),(612,414),1,-1);cv2.rectangle(kap,(556,464),(604,488),1,-1);m|=kap
    for i in (a,ar):   # verdeckte Wade ergänzen
        pol(i,[(436,700),(462,690),(469,722),(462,752),(449,782),(441,800),(428,796),(430,750)],0);lin(i,kurve([(457,662),(468,700),(468,734),(457,766),(444,802)]),9)
    l=np.zeros_like(m)+255;lin(l,kurve([(457,662),(468,700),(468,734),(457,766),(444,802)]),16);m[l<128]=1;pol(m,[(436,700),(462,690),(469,722),(462,752),(449,782),(441,800),(428,796),(430,750)],0,1)
    if not k: return a,ar,m
    # rechter Arm etwas höher
    y,x=np.mgrid[:F.N,:F.N].astype(np.float32);dx,dy=x-400,y-370;r=np.hypot(dx,dy);s=np.clip((r-25)/110,0,1);w=np.radians(10)*s*s*(3-2*s)*((x>395)&(y<500)&(y>300))
    X=400+dx*np.cos(w)-dy*np.sin(w);Y=370+dx*np.sin(w)+dy*np.cos(w)
    o=[cv2.remap(i,X.astype(np.float32),Y.astype(np.float32),cv2.INTER_LINEAR if i is not m else cv2.INTER_NEAREST,borderValue=255) for i in (a,ar,m)]
    # linker Arm zur Seite
    P=[(240,292),(212,296),(188,300),(164,316),(140,328),(114,334),(88,346),(66,358)]
    H=[(66,358),(50,352),(34,358),(27,374),(29,392),(40,404),(56,404),(68,392)]
    U=[(68,392),(94,392),(120,386),(146,388),(176,396),(204,402),(226,412)]
    arm=np.vstack([kurve(P),kurve(H),kurve(U)])
    for i in o[:2]:
        pol(i,np.vstack([arm,[(238,400),(238,300)]]),0)
        for q in (P,H,U): lin(i,kurve(q),10)
        for q in ([(196,318),(180,338),(182,362)],[(158,346),(136,350),(116,358)],[(150,372),(128,372)],[(68,360),(74,376),(68,392)],[(28,374),(44,376)],[(30,388),(46,390)]): lin(i,kurve(q),4)
    pol(o[2],np.vstack([arm,[(238,400),(238,300)]]),0,1);l=np.zeros_like(m)+255;lin(l,arm,12);o[2][l<128]=1
    return o
def bilder():
    r=[]
    for k in (0,1):
        a,ar,m=figur(k);g=geraet(k);h=g.copy();g[m>0]=a[m>0];h[m>0]=ar[m>0];r.append((g,h))
    return r
QUELLE={'reverse-butterfly':bilder}
_n=[[(280,265),(318,275),(345,308),(310,318),(294,345),(296,385),(288,440),(268,370),(265,320)],[(262,318),(247,330),(249,395),(265,425),(262,370)]]
_d=[(345,322),(385,312),(415,328),(424,352),(400,354),(360,348),(338,340)]
S={'reverse-butterfly':(Q,
 dict(rest='metall',ohne=1,haut=[21,38,47],hose=[37],polster=[29,30,31,42,43,44,45,46],pkt=[('metall',[(590,236),(590,392)],11)],dunkel=[1,3,23,40,41,49,50,51,57,58,59,60],bg=[10,13,15,16,20,22,24,25,32,36,39,48,55],
  m=[_d,[(212,330),(230,315),(240,345),(240,395),(215,380),(210,355)]],n=_n),
 dict(rest='metall',ohne=1,haut=[21,29,46,53],hose=[42],polster=[28,31,32,48,49,50,51,52],pkt=[('metall',[(595,224),(595,362)],11),('metall',[(49,408),(49,418)],10)],dunkel=[1,3,23,36,37,39,40,41,60,61,62,63],bg=[7,13,15,16,20,22,24,27,33,38,44,47,54,58],
  m=[_d,[(236,300),(190,304),(166,322),(180,345),(205,360),(234,362)]],n=_n))}
if __name__=='__main__':
    from PIL import Image
    F.eng(Q);o=Image.new('RGB',(2080,1040))
    for i,(g,h) in enumerate(bilder()): T,D,_=F.teile(h);o.paste(F.karte(g,T,D),(i*1040,0))
    o.save('kk.png')
