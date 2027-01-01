import sys,json
from PIL import Image,ImageDraw
d=json.loads([l for l in sys.stdin.read().split('\n') if l.startswith('STICKS')][0][6:]);W,H,S=150,190,82
im=Image.new('RGB',(W*max(len(r['frames']) for r in d),H*len(d)),'#f4f2ec');g=ImageDraw.Draw(im)
for j,r in enumerate(d):
    for i,f in enumerate(r['frames']):
        ox,oy=i*W+W/2,(j+1)*H-14
        def p(q):
            x={'side':q[2],'back':-q[0],'front':q[0],'top':-q[0]}[r['view']];y=q[2] if r['view']=='top' else q[1];return (ox+x*S,oy-y*S-(60 if r['view']=='top' else 0))
        g.line([(i*W,oy),((i+1)*W,oy)],fill='#bbb')
        def L(pts,c,w=3): g.line([p(q) for q in pts],fill=c,width=w,joint='curve')
        far,near=('L','l'),('R','r')
        for a,c in((far,'#3a7bd5'),(near,'#d2452f')) : L(f[a[0]],c);L(f[a[1]],c,4)
        L([f['hip'],f['neck']],'#222',5);h=p(f['head']);g.ellipse([h[0]-9,h[1]-10,h[0]+9,h[1]+10],outline='#222',width=2)
        for n,q in enumerate(f['items']): L(q,'#0a9a6a' if n else '#c9c0a8',3 if n else 2)
    g.text((4,j*H+3),r['name']+' '+r['view'],fill='#000')
im.save(sys.argv[1])
