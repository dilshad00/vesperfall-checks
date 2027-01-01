# From high above the small waves of the sea make a pattern. The open sea keeps
# its colours, from turquoise to deep blue, and gets a few hand-drawn crests.
import sys,json,math,random
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
T=.93;X0,X1,U0,U1=-180,200,-95,158.333
i=Image.open(sys.argv[1]).convert('RGB');W,H=i.size;k=W/(X1-X0);S=json.load(open(sys.argv[2]))
Y=np.arange(H);Z=-(U1-Y/k)/math.sin(T);sh=np.interp(Z,np.arange(-215,131),S);X=X0+np.arange(W)/k
d=X[None,:]-sh[:,None];m=np.clip((d-np.where(Z[:,None]<-28,2.,9.))/7,0,1)
dock=(X[None,:]<196)&(Z[:,None]>-4)&(Z[:,None]<22);m=np.where(dock,m*np.clip((d-46)/6,0,1),m)
# Smooth colour by distance from the shore, taken from the picture itself.
a=np.asarray(i,np.float32);D=np.clip(d,0,90).astype(int);col=np.zeros((91,3))
for q in range(91):
    s=a[(D==q)&(d>0)&~dock]
    col[q]=np.median(s,0) if len(s)>50 else col[max(0,q-1)]
g=np.exp(-np.linspace(-2,2,17)**2);g/=g.sum()
for c in range(3):col[:,c]=np.convolve(np.pad(col[:,c],8,'edge'),g,'valid')
deep=np.array([22,78,108.]);t=np.clip((np.arange(91)-14)/40,0,1)[:,None];col=col*(1-.55*t)+deep*.55*t
f=np.stack([np.interp(np.clip(d,0,90),np.arange(91),col[:,c]) for c in range(3)],-1)
r=np.random.default_rng(5);n=Image.fromarray((r.random((H//40,W//90))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC);f*=(.88+.24*np.asarray(n,np.float32)/255)[...,None]
o=Image.fromarray(np.clip(a*(1-m[...,None])+f*m[...,None],0,255).astype(np.uint8));dr=ImageDraw.Draw(o,'RGBA');random.seed(9)
for _ in range(330):
    y=random.randrange(10,H-10);x=random.uniform(sh[y]+14,X1);px=(x-X0)*k
    if dock[y].any() and x<sh[y]+52:continue
    w=random.uniform(9,24);al=random.randint(70,170)
    for e in (0,1):dr.arc([px+e*w*.9-w/2,y-w*.3,px+e*w*.9+w/2,y+w*.3],200,340,fill=(225,243,240,al),width=2)
o.save(sys.argv[3])
