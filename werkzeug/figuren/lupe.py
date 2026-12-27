import sys
from PIL import Image,ImageDraw,ImageFont
f=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',13)
# lupe.py aus.png Zoom  name:x0:y0:x1:y1 ...
out,z=sys.argv[1],float(sys.argv[2]);L=[]
for a in sys.argv[3:]:
    n,*b=a.split(':');b=list(map(int,b));im=Image.open(f'lin_{n}.png').convert('RGB').crop(b);im=im.resize((int(im.width*z),int(im.height*z)));d=ImageDraw.Draw(im)
    for x in range((b[0]+19)//20*20,b[2],20):
        X=(x-b[0])*z;d.line((X,0,X,im.height),fill=(255,120,120) if x%100==0 else (255,205,205))
        if x%40==0:d.text((X+1,0),str(x),fill='red',font=f)
    for y in range((b[1]+19)//20*20,b[3],20):
        Y=(y-b[1])*z;d.line((0,Y,im.width,Y),fill=(255,120,120) if y%100==0 else (255,205,205))
        if y%40==0:d.text((0,Y),str(y),fill='red',font=f)
    d.text((40,im.height-18),n,fill='blue',font=f);L.append(im)
h=max(i.height for i in L[:2]);w=max(i.width for i in L);r=(len(L)+1)//2;h=max(i.height for i in L)
o=Image.new('RGB',(2*w+8,r*h+8*(r-1)),'gray')
for k,i in enumerate(L):o.paste(i,(k%2*(w+8),k//2*(h+8)))
o.save(out)
