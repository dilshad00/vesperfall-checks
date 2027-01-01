# Puts the painted sheets into art/wear.webp, in the order of wear.js SHEETS:
# python art-tools/pack-wear.py <folder> <role>...   (<folder>/<role>4_art.png)
# The grey ground is replaced by the colours of the clothes beside it, so that no
# grey shows at the outlines.
import sys,os
import numpy as np
from PIL import Image,ImageFilter,ImageDraw
D=sys.argv[1];R=sys.argv[2:];N=4096;W,H=N/3,N/4.5
A=Image.new('RGB',(N,N),(110,95,80))
Y,X=np.mgrid[0:1024,0:1536];Y=Y/512-1;X=X/768-1;B=np.stack([X*0+1,X,Y,X*X,X*Y,Y*Y,X**3,X*X*Y,X*Y*Y,Y**3],-1).astype(np.float32)
def grow(m,r):
    im=Image.fromarray((m*255).astype(np.uint8)).resize((384,256),Image.BOX).point(lambda v:255 if v>0 else 0)
    return np.asarray(im.filter(ImageFilter.MaxFilter(r//4*2+1)).resize((1536,1024),Image.NEAREST))>0
def ground(a,tol,mask):
    # The painted ground is not even: a soft surface is fitted to what lies well outside of the figures.
    free=~grow(mask,36);s=free&(np.random.default_rng(1).random(free.shape)<.03);c,*_=np.linalg.lstsq(B[s],a[s],rcond=None);return np.abs(a-B@c).max(2)>tol
def even(a,k):
    # Undyed cloth: brought to one brightness, the folds and the weave stay.
    hi,lo=a.max(2),a.min(2);plain=np.clip((.2-(hi-lo)/np.maximum(hi,1))/.08,0,1)*k*(hi>45);L=hi*plain
    blur=lambda q:np.asarray(Image.fromarray(np.clip(q,0,255).astype(np.uint8)).resize((384,256),Image.BOX).filter(ImageFilter.BoxBlur(9)).filter(ImageFilter.BoxBlur(9)).resize((1536,1024),Image.BILINEAR),np.float32)
    mean=blur(L)/np.maximum(blur(plain*255)/255,.02);f=(202/np.clip(mean,60,255))**.85;return np.clip(a*(1+(f-1)*plain)[...,None],0,250)
HOLES={'wayfarer':[((318,524),(343,676),19),((640,600),(658,674),17),((925,524),(893,676),19),((1356,512),(1424,672),19)],
 'angler':[((284,372),(275,494),12),((548,380),(540,492),11)]}
def fill(im,mask,role):
    a=np.asarray(im.convert('RGB'),np.float32);k=mask if role.startswith('arms') else ground(a,13,mask)&mask
    k=np.asarray(Image.fromarray((k*255).astype(np.uint8)).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7 if role.startswith('arms') else 13)))>0
    if role in PALE:a=even(a,k)
    # Boots a good deal darker than skin, or people look barefoot in the sun.
    if not role.startswith('arms'):top=938 if role in ('una','king','goodwife','angler','priest','lady') else 872;a=a*(1-.36*np.clip((np.arange(1024)-top)/10,0,1))[:,None,None]
    h=Image.new('L',(1536,1024),0)
    for p0,p1,r in HOLES.get(role,[]):ImageDraw.Draw(h).line([p0,p1],fill=255,width=2*r)
    h=np.asarray(h)>0;k=k&~h
    # Colours flow outwards: averages of what is there, from fine to coarse, then back.
    L=[(a*k[...,None],k.astype(np.float32))]
    while min(L[-1][1].shape)>4:
        c,n=L[-1];H2,W2=n.shape[0]//2,n.shape[1]//2;c=c[:H2*2,:W2*2].reshape(H2,2,W2,2,3).sum((1,3));n=n[:H2*2,:W2*2].reshape(H2,2,W2,2).sum((1,3));f=np.where(n>0,1/np.maximum(n,1e-6),0);L.append((c*f[...,None],(n>0).astype(np.float32)))
    c,n=L[-1];have=n>0;c=np.where(have[...,None],c,c[have].mean(0))
    for d,n in reversed(L[:-1]):
        up=np.stack([np.asarray(Image.fromarray(c[...,e]).resize((n.shape[1],n.shape[0]),Image.BILINEAR)) for e in range(3)],-1);c=np.where(n[...,None]>0,d,up)
    if h.any():grain=a-np.asarray(Image.fromarray(a.astype(np.uint8)).filter(ImageFilter.GaussianBlur(9)),np.float32);c=c+np.roll(grain,-165,0)*h[...,None]
    return Image.fromarray(np.clip(c,0,255).astype(np.uint8))
# Codex keeps the figures nearly in place. What is left is measured: the outline of
# every view is laid exactly over the outline of its template (<role>4_mask.png, magenta ground).
def outline(m):
    ys=np.where(m.sum(1)>5)[0];xs=np.where(m.sum(0)>5)[0];return xs[0],xs[-1]+1,ys[0],ys[-1]+1
def cuts(m):
    c=m.sum(0)>5;runs=[];s=None
    for x in range(len(c)):
        if c[x] and s is None:s=x
        if not c[x] and s is not None:
            if x-s>60:runs.append((s,x))
            s=None
    if s is not None and len(c)-s>60:runs.append((s,len(c)))
    return runs
def settle(im,mask):
    a=np.asarray(im.convert('RGB'),np.float32);q=np.asarray(mask.convert('RGB'),np.float32);T=~((q[...,0]>120)&(q[...,2]>120)&(q[...,1]<90));A=ground(a,16,T)
    ct=cuts(T);ca=cuts(A)
    if len(ca)!=4 and len(ct)==4:
        # Two views touch: part them where the fewest points lie.
        n=A.sum(0);s=[0]+[(e+u)//2-40+int(np.argmin(n[(e+u)//2-40:(e+u)//2+40])) for (_,e),(u,_) in zip(ct,ct[1:])]+[1536];ca=list(zip(s,s[1:]))
    if len(ca)!=4 or len(ct)!=4:print('   views',len(ca),len(ct),'left as they are');return im
    out=Image.new('RGB',im.size,tuple(int(v) for v in np.median(a[:30].reshape(-1,3),0)));say=[]
    for (s,e),(u,v) in zip(ca,ct):
        x0,x1,y0,y1=outline(A[:,s:e]);X0,X1,Y0,Y1=outline(T[:,u:v]);x0+=s;x1+=s;X0+=u;X1+=u;m=6
        kx,ky=(X1-X0)/(x1-x0),(Y1-Y0)/(y1-y0);b=im.crop((x0-m,y0-m,x1+m,y1+m)).resize((round((x1-x0+2*m)*kx),round((y1-y0+2*m)*ky)),Image.LANCZOS);out.paste(b,(round(X0-m*kx),round(Y0-m*ky)));say.append('%+d,%+d x%.3f x%.3f'%(X0-x0,Y0-y0,kx,ky))
    print('  ',' | '.join(say));return out
PALE={'farmer','goodwife','angler','priest','lady'}
for i,r in enumerate(R):
    f=f'{D}/{r}4_art.png'
    if not os.path.exists(f):print('missing',r);continue
    print(r);im=Image.open(f).convert('RGB').resize((1536,1024));mask=Image.open(f'{D}/{r}4_mask.png');im=settle(im,mask)
    q=np.asarray(mask.convert('RGB'),np.float32);T=~((q[...,0]>120)&(q[...,2]>120)&(q[...,1]<90))
    x0,x1,y0,y1=round(i%3*W),round((i%3+1)*W),round(i//3*H),round((i//3+1)*H);A.paste(fill(im,T,r).resize((x1-x0,y1-y0),Image.LANCZOS),(x0,y0))
# Weapons: the strips along the lower edge, see arms.js (template corner and scale, place, size, scale).
ARMS=[('arms_a',(111,10,900),(0,3641),(1007,260),690),('arms_a',(111,342,900),(1007,3641),(1007,260),690),('arms_a',(111,674,900),(2014,3641),(1007,260),690),('arms_b',(20,360,1000),(3021,3641),(600,210),690),('arms_b',(890,150,1000),(3621,3641),(400,455),640)]
done={}
for name,(X0,Y0,S),at,size,scale in ARMS:
    f=f'{D}/{name}_art.png'
    if not os.path.exists(f):print('missing',name);continue
    if name not in done:
        q=np.asarray(Image.open(f'{D}/{name}_mask.png').convert('RGB'),np.float32);T=~((q[...,0]>120)&(q[...,2]>120)&(q[...,1]<90));im=Image.open(f).convert('RGB').resize((1536,1024),Image.LANCZOS)
        G=ground(np.asarray(im,np.float32),16,T);print(name,'template',outline(T),'painted',outline(G));done[name]=fill(im,T,name)
    k=S/scale;A.paste(done[name].crop((X0,Y0,round(X0+size[0]*k),round(Y0+size[1]*k))).resize(size,Image.LANCZOS),at)
A.save('../art/wear.webp',quality=86,method=4);print(os.path.getsize('../art/wear.webp')//1024,'KiB')
