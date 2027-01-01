# python -I pack-textures.py <folder from fetch-textures> <art folder>
# Sixteen materials on two sheets of 4 by 4. Colour is stored relative to the
# mean of each material, so that a model's own colour decides the tone. The
# second sheet holds the relief: slopes in red and green, hollows in blue.
import sys,os
sys.path.append(os.path.expandvars(r'%APPDATA%\Python\Python314\site-packages'))
import numpy as np
from PIL import Image
src,out=sys.argv[1:3]
L=['medieval_blocks_05','medieval_blocks_03','rock_face_03','red_brick_03','rock_wall_08','roof_slates_03','roof_slates_02','worn_cracked_plaster','weathered_planks','monastery_stone_floor','cobblestone_floor_08','natural_walnut_veneer','old_wood_floor','velour_velvet','quatrefoil_jacquard_fabric','rusty_metal_02']
S=512
# how much of the material's own hue and contrast stays
HUE=[.35,.3,.35,.8,.3,.4,.5,.5,.5,.45,.5,.8,.6,.1,.1,.35];CON=[1,1,1,1,1,1.1,1,.75,1,1,1,1.5,1.1,.7,1.6,.6]
def find(n,k):
    for e in ('.jpg','.png'):
        p=os.path.join(src,n+'_'+k+e)
        if os.path.exists(p):return Image.open(p).convert('RGB').resize((S,S),Image.LANCZOS)
A=Image.new('RGB',(S*4,S*4));B=Image.new('RGB',(S*4,S*4),(128,128,255))
for i,n in enumerate(L):
    d=find(n,'diff');q=np.asarray(d).astype('float32')/255;lin=q**2.2;m=lin.reshape(-1,3).mean(0);g=lin.mean(2,keepdims=True)
    # large stains would show the repeat, so they are flattened first
    low=np.asarray(Image.fromarray((np.clip(g[...,0],0,1)*255).astype('uint8')).resize((8,8),Image.BOX).resize((S,S),Image.BICUBIC)).astype('float32')[...,None]/255+1e-3;flat=g/(low**.7*m.mean()**.3)
    hue=(lin/m)/np.maximum((lin/m).mean(2,keepdims=True),1e-3);r=flat/flat.mean()*(1+(hue-1)*HUE[i]);r=1+(r-1)*CON[i]
    x=np.clip(r*.5,0,1)**(1/2.2);p=((i%4)*S,(i//4)*S);A.paste(Image.fromarray((x*255).astype('uint8')),p)
    nor=find(n,'nor');ao=find(n,'ao');a=np.asarray(nor).copy() if nor else np.full((S,S,3),(128,128,255),'uint8');a[...,2]=np.asarray(ao)[...,0] if ao else 255;B.paste(Image.fromarray(a),p)
    print(i,n,[round(float(v)**(1/2.2),2) for v in m],'nor' if nor else '-','ao' if ao else '-')
A.save(os.path.join(out,'skins.webp'),quality=80,method=6);B.save(os.path.join(out,'relief.webp'),quality=82,method=6)
for f in ('skins.webp','relief.webp'):print(f,os.path.getsize(os.path.join(out,f))//1024,'KB')
