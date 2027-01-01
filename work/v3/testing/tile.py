# Whole pictures side by side: python testing/tile.py <name> <columns> <shots...>
import sys
from PIL import Image
out,cols,*n=sys.argv[1:];cols=int(cols);a0=Image.open(f'shots/{n[0]}.jpg');W=640;H=round(W*a0.height/a0.width)
o=Image.new('RGB',(cols*W,(len(n)+cols-1)//cols*H))
for i,k in enumerate(n):o.paste(Image.open(f'shots/{k}.jpg').resize((W,H)),(i%cols*W,i//cols*H))
o.save(f'shots/{out}.jpg',quality=90)
