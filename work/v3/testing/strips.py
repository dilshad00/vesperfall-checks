# The middle of wide pictures, one under the other: python testing/strips.py <name> <top> <bottom> <shots...>
import sys
from PIL import Image
out,a,b,*n=sys.argv[1:];a=int(a);b=int(b);o=Image.new('RGB',(1280,len(n)*(b-a)))
for i,q in enumerate(n):o.paste(Image.open(f'shots/{q}.jpg').crop((0,a,1280,b)),(0,i*(b-a)))
o.save(f'shots/{out}.jpg',quality=90)
