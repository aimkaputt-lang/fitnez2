import sys,glob,cv2,numpy as np,os
from PIL import Image,ImageDraw,ImageFont
E='/home/user/everkinetic/data/src/images-ai/';WG='../pk/wg/package/assets/'
N=1040;F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',13)
# Quelle: "0042" (Everkinetic F und S) oder "wg:slug:13"
def roh(q):
    if q.startswith('wg:'):
        _,s,fr=q.split(':');o=[]
        for f in fr:
            a=np.asarray(Image.open(f'{WG}{s}/frame-{f}.png').convert('RGBA')).astype(float);c=a[...,3]*a[...,:3].mean(2)/255
            c=np.clip(c/np.percentile(c[c>25],85),0,1);o.append((255-c*255).astype('uint8'))
        return o
    o=[]
    for t in q.split('+')[1:] and [q.split('+')[0]+x for x in q.split('+')[1:]] or [q+'-F',q+'-S']:
        p=E+t+' new.ai.png'
        if not os.path.exists(p): p=E+t+'.ai.png'
        a=Image.open(p).convert('RGBA');b=Image.new('RGBA',a.size,'white');b.alpha_composite(a);o.append(np.asarray(b.convert('L')))
    return o
def paar(q,anker='unten'):
    """Beide Bilder im selben Maßstab, am unteren Teil ausgerichtet"""
    ims=roh(q)
    if q.startswith('wg:') or len(ims)==1: off=[(0,0)]*len(ims)
    else:
        a,b=ims;k=8;M=640
        def kl(i,pad):
            j=cv2.resize(255-i,(i.shape[1]//k,i.shape[0]//k),interpolation=cv2.INTER_AREA).astype(np.float32);j=cv2.GaussianBlur(j,(0,0),1.5)
            if anker=='unten': j[:int(j.shape[0]*.55)]=0
            z=np.zeros((M*2,M*2),np.float32);z[M-j.shape[0]:M,:j.shape[1]]=j;return z
        A,B=kl(a,0),kl(b,0);c=np.fft.irfft2(np.fft.rfft2(A)*np.conj(np.fft.rfft2(B)),s=A.shape)
        y,x=np.unravel_index(c.argmax(),c.shape);y=y-2*M if y>M else y;x=x-2*M if x>M else x
        # B unten bündig + Versatz; oben links rechnen
        off=[(0,0),(x*k,a.shape[0]-b.shape[0]+y*k)]
    x0=min(o[0] for o in off);y0=min(o[1] for o in off);x1=max(o[0]+i.shape[1] for o,i in zip(off,ims));y1=max(o[1]+i.shape[0] for o,i in zip(off,ims))
    k=(N-40)/max(x1-x0,y1-y0);res=[]
    for (ox,oy),i in zip(off,ims):
        g=np.full((N,N),255,np.uint8);j=cv2.resize(i,None,fx=k,fy=k,interpolation=cv2.INTER_AREA if k<1 else cv2.INTER_CUBIC)
        px=round((N-(x1-x0)*k)/2+(ox-x0)*k);py=round((N-(y1-y0)*k)/2+(oy-y0)*k);g[py:py+j.shape[0],px:px+j.shape[1]]=j[:N-py,:N-px];res.append(g)
    return res
def teile(g,schnitt=()):
    ln=255-g.astype(int);h=(ln>115).astype('uint8')
    for l in schnitt: cv2.polylines(h,[np.array(l,np.int32)],False,1,3)
    D=cv2.distanceTransform(1-h,cv2.DIST_L2,5)
    n,lab,st,_=cv2.connectedComponentsWithStats((D>1.9).astype('uint8'),connectivity=4)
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
if __name__=='__main__':
    for q in sys.argv[1:]:
        L=[]
        for i,g in enumerate(paar(q)):
            Image.fromarray(g).save(f'lin_{q.replace(":","_")}_{i}.png');T,D,_=teile(g);L.append(karte(g,T,D))
        o=Image.new('RGB',(N*len(L),N))
        for i,x in enumerate(L): o.paste(x,(i*N,0))
        o.crop((0,0,o.width,N)).save(f'k_{q.replace(":","_")}.png')
