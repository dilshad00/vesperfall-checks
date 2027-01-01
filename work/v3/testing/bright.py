# How bright is the plant life: bright.py new.jpg old.jpg ... (pairs). Lower part of the picture, 0 to 255.
import sys
from PIL import Image
f=sys.argv[1:]
for i in range(0,len(f),2):
    for x in f[i:i+2]:
        im=Image.open(x).convert('RGB');w,h=im.size;d=list(im.crop((0,int(h*.35),w,h)).resize((320,120)).getdata())
        l=sorted(.3*r+.59*g+.11*b for r,g,b in d);n=len(l);print(f'{x[:44]:45} mean {sum(l)/n:5.0f}  top tenth {l[int(n*.9)]:4.0f}  brightest {l[int(n*.99)]:4.0f}')
