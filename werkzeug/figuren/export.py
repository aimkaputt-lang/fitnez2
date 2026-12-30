# export.py ziel [übungen]: gross/ (1000 px) und klein/ (320 px) für die App
import sys,glob,os,numpy as np
from PIL import Image
from concurrent.futures import ProcessPoolExecutor
Z=sys.argv[1]
def eins(i):
    P=[Image.open(f'gross/{i}-{n}.png') for n in(1,2) if os.path.exists(f'gross/{i}-{n}.png')];B=[p.getchannel('A').point(lambda a:255*(a>20)).getbbox() for p in P]
    x0,y0,x1,y1=min(b[0] for b in B),min(b[1] for b in B),max(b[2] for b in B),max(b[3] for b in B);s=max(x1-x0,y1-y0)*1.05;cx,cy=(x0+x1)/2,(y0+y1)/2
    for n,p in enumerate(P,1):
        c=np.asarray(p.convert('RGBA')).astype(np.float32);c[...,:3]*=c[...,3:]/255
        for g,k,q in(('gross',1000,80),('klein',320,80)):
            t=[Image.fromarray(c[...,j]).transform((1280,1280),Image.AFFINE,(s/1280,0,cx-s/2,0,s/1280,cy-s/2),Image.BICUBIC).resize((k,k),Image.LANCZOS) for j in range(4)]
            d=np.dstack([np.asarray(a) for a in t]);a=np.clip(d[...,3:],0,255);d=np.dstack([np.clip(d[...,:3]*255/np.maximum(a,1),0,255),a]).round().astype('uint8')
            Image.fromarray(d).save(f'{Z}/{g}/{i}-{n}.webp',quality=q,method=4)
if __name__=='__main__':
    for g in('gross','klein'): os.makedirs(f'{Z}/{g}',exist_ok=True)
    with ProcessPoolExecutor(4) as pool: list(pool.map(eins,sys.argv[2:] or sorted({os.path.basename(f)[:-6] for f in glob.glob('gross/*.png')})))
