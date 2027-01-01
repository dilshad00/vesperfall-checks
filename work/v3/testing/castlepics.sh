# Pictures with WebGL 2, like the phone: Windows' own renderer has it, this PC's old graphics chip does not.
W=${W:-720} H=${H:-405} ANGLE=d3d11-warp timeout 110 node testing/look.mjs "$@" 2>&1 | tr -d '\n' | cut -c1-600
python - "$@" <<'P'
from PIL import Image
import sys,os
n=sys.argv[1:];W=Image.new('RGB',(1920,540*((len(n)+1)//2)),0)
for i,k in enumerate(n):
    f='shots/'+k+'.jpg'
    if os.path.exists(f): W.paste(Image.open(f).convert('RGB').resize((960,540),Image.LANCZOS),((i%2)*960,(i//2)*540))
W.save('shots/sheet_k.jpg',quality=92)
P
