# Joins the pictures of testing/watch.js survey_<x>_<z> to one map of the Vale.
# The camera has no perspective, so every picture has one place and fits its
# neighbours. A point of the world lies at
#   right = x, up = y cos T - z sin T, T = .93
# and the map shows right X0..X1, up U0..U1 (the same numbers stand in book.js).
import sys,glob,re,math
import numpy as np
from PIL import Image
T=.93;X0,X1,U0,U1=-180,200,-95,158.333
WIDE,HIGH=72.,40.5
def join(folder,scale):
    W,H=round((X1-X0)*scale),round((U1-U0)*scale);S=np.zeros((H,W,3),np.float32);N=np.zeros((H,W,1),np.float32)
    w,h=round(WIDE*scale),round(HIGH*scale)
    # Weight falls to nothing at the rim, where the lens darkens.
    a=np.clip((1-np.abs(np.linspace(-1,1,w)))*3.2,0,1);b=np.clip((1-np.abs(np.linspace(-1,1,h)))*3.4,0,1);M=(np.outer(b,a)**1.5+1e-4)[...,None].astype(np.float32)
    n=0
    for f in glob.glob(folder+'/survey_*.jpg'):
        q=re.search(r'survey_(-?[\d.]+)_(-?[\d.]+)\.jpg',f)
        if not q:continue
        x,z=float(q[1]),float(q[2]);u=-z*math.sin(T);i=np.asarray(Image.open(f).convert('RGB').resize((w,h),Image.LANCZOS),np.float32)
        l=round((x-WIDE/2-X0)*scale);t=round((U1-u-HIGH/2)*scale)
        a0,b0,a1,b1=max(0,l),max(0,t),min(W,l+w),min(H,t+h)
        if a1<=a0 or b1<=b0:continue
        p,m=i[b0-t:b1-t,a0-l:a1-l],M[b0-t:b1-t,a0-l:a1-l];S[b0:b1,a0:a1]+=p*m;N[b0:b1,a0:a1]+=m;n+=1
    print(n,'pictures',W,'x',H,'uncovered',float((N==0).mean()))
    return Image.fromarray(np.clip(S/np.maximum(N,1e-4),0,255).astype(np.uint8))
if __name__=='__main__':
    join(sys.argv[1],float(sys.argv[3]) if len(sys.argv)>3 else 8).save(sys.argv[2],quality=94)
