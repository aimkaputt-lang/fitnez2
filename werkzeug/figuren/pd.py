import flaeche as f,cv2,numpy as np
from PIL import Image
a,b=f.paar('wg:pec-deck:13')
A=(255-a[560:]).astype(np.float32);best=None
for dx in range(-12,13):
    for dy in range(-12,13):
        s=(np.roll(A,(dy,dx),(0,1))*(255-b[560:].astype(np.float32))).sum()
        if best is None or s>best[0]: best=(s,dx,dy)
print(best)
a=np.roll(a,(best[2],best[1]),(0,1))
o=cv2.morphologyEx(b,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_ELLIPSE,(7,7)))
Y=505
o[Y:]=a[Y:];b[Y:]=a[Y:]
Image.fromarray(o).save('pd_region.png');Image.fromarray(b).save('pd_schatten.png')
T,D,_=f.teile(o);f.karte(o,T,D).resize((1560,1560)).save('k_pd1.png')
