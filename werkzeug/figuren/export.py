# export.py gruppe ziel [übersicht.png]
import sys,importlib,os,numpy as np
from PIL import Image,ImageDraw,ImageFont
S=importlib.import_module(sys.argv[1]).S;Z=sys.argv[2];os.makedirs(Z,exist_ok=True);K=[]
def eins(i):
    P=[Image.open(f'fertig/{i}-{n}.png') for n in(1,2) if os.path.exists(f'fertig/{i}-{n}.png')];B=[p.getchannel('A').point(lambda a:255*(a>20)).getbbox() for p in P]
    x0,y0,x1,y1=min(b[0] for b in B),min(b[1] for b in B),max(b[2] for b in B),max(b[3] for b in B)
    s=max(x1-x0,y1-y0)*1.05;cx,cy=(x0+x1)/2,(y0+y1)/2;q=[]
    for n,p in enumerate(P,1):
        c=np.asarray(p).astype(np.float32);c[...,:3]*=c[...,3:]/255
        t=[Image.fromarray(c[...,k]).transform((800,800),Image.AFFINE,(s/800,0,cx-s/2,0,s/800,cy-s/2),Image.BICUBIC).resize((400,400),Image.LANCZOS) for k in range(4)]
        c=np.dstack([np.asarray(a) for a in t]);a=np.clip(c[...,3:],0,255);c=np.dstack([np.clip(c[...,:3]*255/np.maximum(a,1),0,255),a]).astype('uint8')
        o=Image.fromarray(c);o.save(f'{Z}/{i}-{n}.webp',quality=82,method=6);q.append(Image.open(f'{Z}/{i}-{n}.webp').convert('RGBA'))
    return i,[p.copy() for p in q]
from concurrent.futures import ProcessPoolExecutor
with ProcessPoolExecutor(4) as pool: K=list(pool.map(eins,S))
if len(sys.argv)>3:
    nm={l.split('=')[0]:l.strip().split('=')[1] for l in open('namen.txt')};f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',22)
    sp=3;w,h=816,450;r=-(-len(K)//sp);b=Image.new('RGB',(sp*w+(sp+1)*16,r*(h+16)+16),(21,20,24));d=ImageDraw.Draw(b)
    for k,(i,q) in enumerate(K):
        x=16+k%sp*(w+16);y=16+k//sp*(h+16);d.rounded_rectangle((x,y,x+w,y+h),18,fill=(45,43,50))
        for n,p in enumerate(q): b.paste(p,(x+4+n*408+(204 if len(q)==1 else 0),y+6),p)
        d.text((x+w/2,y+h-22),nm.get(i,i),font=f,fill='white',anchor='mm')
    b.save(sys.argv[3])
