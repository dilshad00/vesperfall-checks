import sys
from PIL import Image
out,w,h,cols=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),int(sys.argv[4]);l=sys.argv[5:]
o=Image.new('RGB',(w*cols,h*((len(l)+cols-1)//cols)))
for i,n in enumerate(l):o.paste(Image.open(f'shots/{n}.png').convert('RGB').resize((w,h)),((i%cols)*w,(i//cols)*h))
o.save(f'shots/{out}.jpg',quality=90)
