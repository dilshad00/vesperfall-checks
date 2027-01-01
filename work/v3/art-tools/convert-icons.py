# The painted icons: five sheets of 4 x 4 (made with the owner's Codex, prompts in E:/ClaudeData/work/icons125)
# become art/icons.webp, 10 x 8 cells of 128 points. Their names, in the same order, stand in painted.js.
import sys
from PIL import Image
D=sys.argv[1] if len(sys.argv)>1 else 'E:/ClaudeData/work/icons125/'
o=Image.new('RGB',(1280,1024))
for s in range(5):
    im=Image.open(f'{D}i{s+1}.png').convert('RGB').resize((1024,1024),Image.LANCZOS)
    for k in range(16):
        x,y=(k%4)*256,(k//4)*256;n=s*16+k
        o.paste(im.crop((x+3,y+3,x+253,y+253)).resize((128,128),Image.LANCZOS),((n%10)*128,(n//10)*128))
o.save('../art/icons.webp',quality=86,method=6)
