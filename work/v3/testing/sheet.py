# Lays pictures under one another for comparison: sheet.py out.jpg cols a.jpg b.jpg ...
import sys
from PIL import Image
o,c,*f=sys.argv[1:];c=int(c);I=[Image.open(x).convert('RGB') for x in f];w=min(i.width for i in I);I=[i.resize((w,i.height*w//i.width)) for i in I];h=max(i.height for i in I)
s=Image.new('RGB',(w*c,h*((len(I)+c-1)//c)))
for n,i in enumerate(I):s.paste(i,(n%c*w,n//c*h))
s.save(o,quality=90)
