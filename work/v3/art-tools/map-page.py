# The painted land runs out into old paper at the rim of the page.
import sys
import numpy as np
from PIL import Image,ImageFilter
W,H=2048,1365
i=Image.open(sys.argv[1]).convert('RGB').resize((W,H),Image.LANCZOS).filter(ImageFilter.UnsharpMask(1.2,45,2));a=np.asarray(i,np.float32)
r=np.random.default_rng(4)
def noise(w,h):return np.asarray(Image.fromarray((r.random((h,w))*255).astype(np.uint8)).resize((W,H),Image.BICUBIC),np.float32)/255
n=.5*noise(26,18)+.3*noise(80,54)+.2*noise(300,200);x=np.minimum(np.arange(W),W-1-np.arange(W))[None,:];y=np.minimum(np.arange(H),H-1-np.arange(H))[:,None];d=np.minimum(x,y)
k=np.clip((d-10-34*n)/9,0,1)[...,None];paper=np.array([233,212,168.])*(.93+.1*noise(400,270)[...,None])*(.94+.1*noise(12,8)[...,None])
rim=np.exp(-((d-16-34*n)/5)**2)[...,None];o=paper*(1-k)+a*k;o=o*(1-.45*rim)+np.array([84,50,24.])*.45*rim
o*=(1-.16*np.exp(-d/60.))[...,None];Image.fromarray(np.clip(o,0,255).astype(np.uint8)).save(sys.argv[2],quality=80,method=6)
