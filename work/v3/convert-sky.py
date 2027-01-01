# Makes the sky layers from the generated pictures: python convert-sky.py <folder>
# Each one is joined into a ring by fading its last part into what lies before
# its first. The range loses its magenta and gains an alpha channel.
import sys,numpy as np
from PIL import Image
D=sys.argv[1]+'/';W,H=2048,640
def ring(a,f=.13):
    n=int(a.shape[1]*f);k=np.linspace(0,1,n)[None,:,None];k=k*k*(3-2*k);out=a[:,n:].copy();out[:,-n:]=a[:,-n:]*(1-k)+a[:,:n]*k;return out
def save(a,name,q):
    a=np.clip(a,0,255).astype('uint8');Image.fromarray(a).resize((W,H),Image.LANCZOS).save('../art/'+name,quality=q,method=6);print(name,a.shape)
for src,name in (('gold/sky_gold.png','sky-gold.webp'),('storm/sky_storm.png','sky-storm.webp')):
    save(ring(np.asarray(Image.open(D+src).convert('RGB')).astype('float32')),name,86)
a=np.asarray(Image.open(D+'range/range.png').convert('RGB')).astype('float32');r,g,b=a[...,0],a[...,1],a[...,2]
pink=np.clip((np.minimum(r,b)-g-52)/150,0,1);alpha=1-pink
# What is left of the pink at the edge is taken out of the colour.
over=np.maximum(0,np.minimum(r,b)-g)*(pink>0);c=np.stack([r-over*.9,g+over*.05,b-over*.75],-1)
solid=alpha>.98;rows=np.arange(a.shape[0])
top=np.argmax(solid,0);fill=c.copy()
for x in range(a.shape[1]):
    t=min(top[x]+2,a.shape[0]-1);fill[:t,x]=c[t,x]
rgba=np.dstack([np.where(alpha[...,None]>.98,c,fill),alpha*255]);cut=int(a.shape[0]*.30);rgba=rgba[cut:]
save(ring(rgba,.1),'range.webp',88)
