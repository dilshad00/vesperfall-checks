# python -I thumbsheet.py <folder of thumbnails> <output.jpg>
import sys,os,glob
sys.path.append(os.path.expandvars(r'%APPDATA%\Python\Python314\site-packages'))
from PIL import Image,ImageDraw
src,out=sys.argv[1:3];ok=[]
for x in sorted(glob.glob(os.path.join(src,'*.png'))):
    try: ok.append((os.path.basename(x)[:-4],Image.open(x).convert('RGBA').resize((256,256))))
    except Exception: print('missing',os.path.basename(x))
W=Image.new('RGB',(256*7,280*((len(ok)+6)//7)),(20,20,20));d=ImageDraw.Draw(W)
for i,(n,im) in enumerate(ok):
    p=((i%7)*256,(i//7)*280);W.paste(im,p,im);d.text((p[0]+4,p[1]+260),n,fill=(255,255,255))
W.save(out,quality=88);print(len(ok))
