import sys
from PIL import Image
# Contact sheet of whole frames: wide.py <name> <columns> <shots...>
out,cols,*n=sys.argv[1:];cols=int(cols);w=960 if cols<3 else 640;h=w*9//16
o=Image.new('RGB',(cols*w,(len(n)+cols-1)//cols*h))
for i,k in enumerate(n):o.paste(Image.open(f'shots/{k}.jpg').resize((w,h)),(i%cols*w,i//cols*h))
o.save(f'shots/{out}.jpg',quality=90)
