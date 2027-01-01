# Pixel pictures enlarged without smoothing: <name> <columns> <scale> <shots...>
import sys
from PIL import Image
out,cols,k,*n=sys.argv[1:];cols=int(cols);k=int(k);I=[Image.open(f'shots/{x}.jpg') for x in n];W,H=I[0].width*k,I[0].height*k
o=Image.new('RGB',(cols*W,(len(n)+cols-1)//cols*H))
for i,a in enumerate(I):o.paste(a.resize((W,H),0),(i%cols*W,i//cols*H))
o.save(f'shots/{out}.png')
