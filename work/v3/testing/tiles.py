# python testing/tiles.py out.jpg <pictures...>: one sheet, two in a row, names on them.
import sys,os
from PIL import Image,ImageDraw
out,l=sys.argv[1],[n for n in sys.argv[2:] if os.path.exists('shots/'+n+'.jpg')]
import os as _o;W,H=map(int,_o.environ.get("TILE","760x428").split("x"));s=Image.new('RGB',(W*2,H*((len(l)+1)//2)))
d=ImageDraw.Draw(s)
for i,n in enumerate(l):
    x,y=i%2*W,i//2*H;s.paste(Image.open('shots/'+n+'.jpg').convert('RGB').resize((W-4,H-4)),(x,y));d.rectangle((x,y,x+len(n)*7+6,y+14),fill='white');d.text((x+3,y+1),n,fill='black')
s.save('shots/'+out,quality=88)
