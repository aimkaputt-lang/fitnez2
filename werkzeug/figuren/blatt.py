import sys,os
from PIL import Image,ImageDraw
z,sp,g=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]);I=sys.argv[4:]
o=Image.new('RGB',(sp*2*g,-(-len(I)//sp)*g),(45,43,50));d=ImageDraw.Draw(o)
for k,i in enumerate(I):
    for n in(1,2):
        p=f'gross/{i}-{n}.png'
        if os.path.exists(p): m=Image.open(p).resize((g,g),Image.LANCZOS);o.paste(m,((k%sp*2+n-1)*g,k//sp*g),m)
    d.text((k%sp*2*g+6,k//sp*g+4),i,fill='white')
o.save(z)
