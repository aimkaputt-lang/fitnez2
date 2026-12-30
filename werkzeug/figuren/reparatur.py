# Ergänzt Geräteteile, die in den Vorlagen fehlen oder abgeschnitten sind (Koordinaten im 1040er Raster)
import cv2,numpy as np
N=1040;MET,DUN,POL=3,4,5
class Bild:
    def __init__(s,d): s.g,s.f,s.lab,s.reg=[d[k].copy() for k in('g','f','lab','reg')];s.lab=s.lab.astype(np.uint8);s.pos=[]
    def form(s,p,c=MET,ueber=(0,)):
        """Fläche mit Umriss, liegt hinter allem außer den Klassen in ueber"""
        q=[np.round(np.array(p)*8).astype(np.int32)];m=np.zeros((N,N),np.uint8);cv2.fillPoly(m,q,1,cv2.LINE_8,3)
        frei=np.isin(s.lab,ueber);a=(m>0)&frei;s.g[a]=255;s.f[a]=255
        r=np.full((N,N),255,np.uint8);cv2.polylines(r,q,True,0,8,cv2.LINE_AA,3);w=frei&(r<255)
        s.lab[a]=c;s.reg[a]=s.reg.max()+1;s.g[w]=np.minimum(s.g,r)[w];s.reg[w&(r<128)]=0
        k=(cv2.dilate((~frei).astype('uint8'),np.ones((9,9)))>0)&a;s.g[k]=np.minimum(s.g[k],0) if False else s.g[k]
        rand=(cv2.dilate((~frei).astype('uint8'),np.ones((7,7)))>0)&a;s.g[rand]=0;s.reg[rand]=0
    def stab(s,a,b,w=30,c=MET,ueber=(0,)):
        a,b=np.array(a,float),np.array(b,float);d=(b-a)/np.linalg.norm(b-a);n=np.array([-d[1],d[0]])*w/2;s.form([a+n,b+n,b-n,a-n],c,ueber)
    def weg(s,x0,y0,x1,y1,k=(0,)):
        m=np.zeros((N,N),bool);m[y0:y1,x0:x1]=1;m&=np.isin(s.lab,k);n=cv2.dilate((~np.isin(s.lab,k)).astype('uint8'),np.ones((7,7)))>0
        s.lab[m]=0;s.reg[m]=0;m&=~n;s.g[m]=255;s.f[m]=255
    def seil(s,a,b): s.weg(min(a[0],b[0]),min(a[1],b[1])-14,max(a[0],b[0]),max(a[1],b[1])+14,(0,3,4));s.stab(a,b,15,ueber=(0,3,4))
    def von(s,o,x0,y0,x1,y1):
        m=np.zeros((N,N),bool);m[y0:y1,x0:x1]=1;m&=~np.isin(s.lab,(1,2))&~np.isin(o['lab'],(1,2));r=s.reg.max()+1
        s.g[m]=o['g'][m];s.f[m]=o['f'][m];s.lab[m]=o['lab'][m];s.reg[m]=np.where(o['reg'][m]>0,o['reg'][m]+r,0)
    def masstab(s,k,x,y):
        """x'=k*x0+x, y'=k*y0+y"""
        A=np.float32([[k,0,x],[0,k,y]]);W=lambda a,i,b:cv2.warpAffine(a,A,(N,N),flags=i,borderValue=b)
        s.g=W(s.g,cv2.INTER_AREA,255);s.f=s.g.copy();s.lab=W(s.lab,cv2.INTER_NEAREST,0);s.reg=W(s.reg.astype(np.float32),cv2.INTER_NEAREST,0).astype(np.int32);s.pos.append((k,x,y))
    def halo(s,nur=None):
        """doppelten Außenrand der Vorlage entfernen"""
        i=((255-s.g.astype(int))<110)&(s.lab>0);K=lambda n:cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(n,n))
        c,l,st,_=cv2.connectedComponentsWithStats(i.astype('uint8'),connectivity=4);D=cv2.distanceTransform(i.astype('uint8'),cv2.DIST_L2,5)
        nb=cv2.dilate((s.lab==0).astype('uint8'),K(13))>0
        for k in range(1,c):
            x,y,w,h,_=st[k];z=np.s_[y:y+h,x:x+w];m=l[z]==k
            if nur and np.bincount(s.lab[z][m]).argmax() not in nur: continue
            if D[z][m].max()<4.6 and (nb[z]&m).any(): q=cv2.dilate((l==k).astype('uint8'),K(5))>0;s.lab[q]=0;s.reg[q]=0;s.g[q]=255
        # Linienreste außen
        t=((s.g<150)&(cv2.dilate((s.lab>0).astype('uint8'),K(5))==0));s.g[t]=255
    def dict(s): return dict(g=s.g,f=s.g if s.pos else s.f,lab=s.lab,reg=s.reg)
FIX={}
def fix(*n):
    def t(fn):
        for i in n: FIX[i]=fn
        return fn
    return t
def fuss(b,x,y0,y1,w=26,br=44): b.stab((x,y0),(x,y1),w);b.stab((x-br,y1+10),(x+br,y1+10),24,ueber=(0,3))
@fix('kurzhantelrudern-1','kurzhantelrudern-2')
def _(b,o,n): b.weg(330,632,400,820);b.weg(780,620,860,820);fuss(b,372,628,880);fuss(b,820,616,850)
@fix('trizeps-kickbacks-1','trizeps-kickbacks-2')
def _(b,o,n): b.weg(300,628,400,800,(0,3,4));b.weg(780,622,850,800,(0,3,4));fuss(b,366,620,870);fuss(b,802,612,840)
@fix('schraege-brustpresse-1','schraege-brustpresse-2')
def _(b,o,n):
    b.masstab(.80,90,190);T=lambda x,y:(x*.80+90,y*.80+190);P,Q=T(681,-181),T(965,-121);E=[((408,92),(676,158)),((510,175),(812,262))][n-1]
    b.stab(T(*E[0]),P,28,ueber=(0,3));b.stab(T(*E[1]),Q,28,ueber=(0,3))
    b.stab((P[0]-22,P[1]-3),(Q[0]+22,Q[1]+4),30,ueber=(0,3));m=((P[0]+Q[0])/2,(P[1]+Q[1])/2+16);b.stab(m,(m[0],838),36);b.stab(T(655,788),(m[0]+60,846),30)
@fix('trizeps-dips-1','trizeps-dips-2')
def _(b,o,n): b.weg(150,440,360,600,(0,3));b.stab((165,455),(432,662),32);b.stab((660,570),(870,733),32);fuss(b,205,500,985,30,50);fuss(b,845,725,985,30,50)
@fix('brust-dips-1','brust-dips-2')
def _(b,o,n):
    k=.84;b.masstab(k,80,-20+(n-1)*200*k);y=-20;T=lambda x,yy:(x*k+80,yy*k+y);b.stab(T(130,527),T(438,752),30,ueber=(0,3));b.stab(T(650,656),T(880,824),30,ueber=(0,3));fuss(b,T(165,0)[0],T(0,560)[1],985,28,48);fuss(b,T(855,0)[0],T(0,815)[1],985,28,48)
@fix('bank-dips-1','bank-dips-2')
def _(b,o,n): fuss(b,775,635,850);fuss(b,935,745,905)
@fix('dip-maschine-1','dip-maschine-2')
def _(b,o,n): b.stab((835,551) if n==1 else (745,639),(985,622) if n==1 else (985,637),32,ueber=(0,3));b.stab((770,734),(985,676),34,ueber=(0,3));b.stab((985,585),(985,722),40,ueber=(0,3))
@fix('konzentrationscurls-1','konzentrationscurls-2')
def _(b,o,n): b.stab((550,590),(550,850),30);b.stab((450,862),(650,862),28,ueber=(0,3));b.form([(385,535),(715,535),(715,600),(385,600)],POL,(0,3))
@fix('hackenschmidt-kniebeugen-1','hackenschmidt-kniebeugen-2')
def _(b,o,n): b.weg(50,420,330,780);b.stab((150,640),(312,742),28);b.form([(92,436),(64,478),(136,652),(166,632),(84,458)],MET)
@fix('beinbeuger-liegend-1','beinbeuger-liegend-2')
def _(b,o,n): b.stab((285,600),(285,850),30);b.stab((590,690),(590,870),30);b.stab((225,862),(345,862),26,ueber=(0,3));b.stab((530,882),(650,882),26,ueber=(0,3))
@fix('kniebeugen-multipresse-1','kniebeugen-multipresse-2')
def _(b,o,n): b.weg(262,40,330,980);b.weg(640,40,706,980);b.stab((301,60),(301,870),38);b.stab((672,60),(672,965),38);b.stab((245,876),(357,876),26,ueber=(0,3));b.stab((616,972),(728,972),26,ueber=(0,3))
@fix('latzug-enger-griff-1','latzug-enger-griff-2','latzug-im-untergriff-1','latzug-im-untergriff-2')
def _(b,o,n): b.weg(335,60,412,760);b.stab((376,70),(376,985),46);b.stab((548,868),(548,985),32);b.stab((330,992),(640,992),26,ueber=(0,3))
@fix('hueftabduktion-am-kabel-1')
def _(b,o,n): b.halo();b.seil((512,832),(708,842))
@fix('hueftabduktion-am-kabel-2')
def _(b,o,n): b.seil((222,708),(470,778));b.seil((512,790),(716,848))
@fix('trap-bar-kreuzheben-2')
def _(b,o,n): b.stab((636,706),(764,664),15,ueber=(0,3))
@fix('latzug-zur-brust-1')
def _(b,o,n): b.von(o,598,500,722,850)
@fix('holzhacker-am-kabel-1')
def _(b,o,n): b.halo((1,2));b.von(o,735,530,860,795)
@fix('klimmzuege-normal-1')
def _(b,o,n): b.stab((255,170),(255,985),32,ueber=(0,3));b.stab((778,180),(778,985),32,ueber=(0,3))
@fix('beinheben-haengend-1','beinheben-haengend-2')
def _(b,o,n): b.stab((176,75),(176,960),28,ueber=(0,3));b.stab((826,150),(826,960),28,ueber=(0,3))
@fix('wadenheben-ohne-gewicht-1','fire-hydrants-1','knieheben-haengend-1','kniebeugen-ohne-gewicht-1')
def _(b,o,n): b.halo()
@fix('adduktorenmaschine-2','kabel-kickbacks-1')
def _(b,o,n): b.halo((1,2))
ALLE=(0,1,2,3,4,5)
def kabel(*p,w=14):
    def f(b,o,n):
        for a,c in p: b.stab(a,c,w,ueber=ALLE)
    return f
FIX['curls-am-kabel-1']=kabel(((535,545),(577,915)));FIX['curls-am-kabel-2']=kabel(((555,265),(572,915)))
FIX['hammercurls-am-seil-1']=kabel(((492,592),(546,682)),((588,560),(550,682)),((548,676),(578,915)))
FIX['hammercurls-am-seil-2']=kabel(((497,290),(552,387)),((570,245),(554,387)),((552,380),(578,915)))
FIX['trizepsdruecken-am-kabel-1']=kabel(((528,15),(530,422)));FIX['trizepsdruecken-am-kabel-2']=kabel(((528,15),(530,560)))
FIX['trizepsdruecken-am-seil-1']=kabel(((528,290),(505,445)),((528,290),(543,445)),((528,15),(528,296)))
FIX['trizepsdruecken-am-seil-2']=kabel(((543,488),(490,562)),((543,488),(582,552)),((543,15),(543,494)))
FIX['frontheben-am-kabel-2']=kabel(((591,368),(305,930)));FIX['band-pull-aparts-2']=kabel(((168,228),(878,228)),w=17)
FIX['cable-crossover-2']=kabel(((138,352),(610,640)),w=12)
@fix('wadenheben-stehend-1','wadenheben-stehend-2')
def _(b,o,n): b.stab((815,60),(815,1015),40,ueber=(0,));n==2 and b.stab((740,136),(799,145),26,ueber=(0,3))
@fix('face-pulls-2')
def _(b,o,n): b.stab((545,208),(312,214),14)
def farbe(*k):
    def f(b,o,n):
        for x0,y0,x1,y1 in k: q=b.lab[y0:y1,x0:x1];q[q==5]=4
    return f
FIX['bankdruecken-2']=farbe((100,350,345,570),(765,210,910,430));FIX['kurzhantel-schraegbankdruecken-2']=farbe((230,260,365,425),(560,180,720,360))
_t=FIX['trap-bar-kreuzheben-2']
FIX['trap-bar-kreuzheben-2']=lambda b,o,n:(farbe((0,0,1040,1040))(b,o,n),_t(b,o,n))
@fix('trizepsmaschine-1','trizepsmaschine-2')
def _(b,o,n): b.stab((470,93),(872,66),28,ueber=(0,3));b.stab((850,80),(850,890),32,ueber=(0,));b.stab((740,825),(835,868),26);b.stab((800,900),(900,900),24,ueber=(0,3))
@fix('schulterpresse-1','schulterpresse-2')
def _(b,o,n): b.stab((195,170),(195,800),34,ueber=(0,3));b.stab((212,775),(470,712),28);b.stab((130,812),(262,812),26,ueber=(0,3))
@fix('beinpresse-1','beinpresse-2')
def _(b,o,n): b.stab((955,290),(955,850),32,ueber=(0,3));b.stab((490,745),(940,835),28);b.stab((900,862),(1010,862),26,ueber=(0,3))
def lade(i,n):
    d=dict(np.load(f'lab/{i}-{n}.npz'));k=f'{i}-{n}';pos=[]
    if k in FIX:
        import os
        a=f'lab/{i}-{3-n}.npz';b=Bild(d);FIX[k](b,dict(np.load(a)) if os.path.exists(a) else None,n);d=b.dict();pos=b.pos
    # dünne dunkle Seile und Griffe hell, sonst verschwinden sie vor dem Hintergrund
    m=(d['lab']==4).astype('uint8');t=m&~cv2.dilate(cv2.morphologyEx(m,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(17,17))),np.ones((7,7)))
    c,l,st,_=cv2.connectedComponentsWithStats(t);g=np.hypot(st[:,2],st[:,3])>90;g[0]=0;k=g[l]
    if k.any():
        d['lab'],d['g'],d['f'],d['reg']=[d[q].copy() for q in('lab','g','f','reg')];w=cv2.dilate(k.astype('uint8'),cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))>0
        d['g'][w]=0;d['reg'][w]=0;d['lab'][w&(d['lab']==0)]=3;d['lab'][k]=3;d['g'][k]=255;d['f'][k]=255;d['reg'][k]=d['reg'].max()+1
    return d,pos
