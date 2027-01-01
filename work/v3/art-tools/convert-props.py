"""python convert-props.py <folder with the gltf files> <out.bin> : furniture from the Fantasy Props MegaKit
(Quaternius, CC0) as one small file. Every corner carries the colour of its texture and what it is made of.
layout: u32 length, json {name:[offset verts, count, offset index, count, scale, [x0,y0,z0]]}, then
per vertex 3*u16 place, 3*i8 normal, 3*u8 colour, u8 kind, u8 0 (14 bytes); per index u16."""
import json,struct,sys,os,numpy as np
from PIL import Image,ImageFilter
SRC,OUT=sys.argv[1:3] # and the folder with the textures
NAMES={'Bed_Twin1':'bed1','Bench':'bench','Bookcase_2':'bookcase','BookStand':'lectern','Cabinet':'cabinet','CandleStick_Stand':'candelabra','CandleStick_Triple':'candlestick','Cauldron':'cauldron','Chair_1':'chair','Chest_Wood':'chest','Nightstand_Shelf':'nightstand','Shelf_Arch':'shelf','Stool':'stool','Table_Large':'table','Vase_2':'vase','Vase_4':'urn','WeaponStand':'weapons','Workbench':'workbench','Barrel_Holder':'keg','Stall_Empty':'stall'}
KIND={'MI_Trim_Furniture':1,'MI_Trim_Metal':6,'MI_Trim_Cloth':0,'MI_Banner':0,'MI_Trim_Props':0,'MI_Trim_Props_Vertex':0}
T={5120:np.int8,5121:np.uint8,5122:np.int16,5123:np.uint16,5125:np.uint32,5126:np.float32};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}
pics={}
def tex(p):
    if p not in pics:pics[p]=np.asarray(Image.open(p if os.path.exists(p) else os.path.join(sys.argv[3],os.path.basename(p))).convert('RGB').resize((1024,1024)).filter(ImageFilter.GaussianBlur(3)),np.float32)
    return pics[p]
def rot(q):
    x,y,z,w=q;return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
head={};body=b''
for f,name in NAMES.items():
    j=json.load(open(os.path.join(SRC,f+'.gltf')));bufs=[open(os.path.join(SRC,b['uri'].replace('%20',' ')),'rb').read() for b in j['buffers']]
    def acc(i):
        a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t=T[a['componentType']];k=N[a['type']];z=np.dtype(t).itemsize*k;st=v.get('byteStride',z);o=v.get('byteOffset',0)+a.get('byteOffset',0)
        raw=np.frombuffer(bufs[v['buffer']],np.uint8,count=st*(a['count']-1)+z,offset=o);out=raw[np.arange(a['count'])[:,None]*st+np.arange(z)].copy().view(t).reshape(a['count'],k).astype(np.float64)
        if a.get('normalized') or (a['componentType'] in(5121,5123) and k==4):out/={np.uint8:255,np.uint16:65535,np.int8:127,np.int16:32767}[t]
        return out
    corners=[]
    def walk(i,M):
        q=j['nodes'][i];L=np.eye(4)
        if 'matrix' in q:L=np.array(q['matrix']).reshape(4,4).T
        else:
            L[:3,:3]=rot(q.get('rotation',[0,0,0,1]))*np.array(q.get('scale',[1,1,1]));L[:3,3]=q.get('translation',[0,0,0])
        W=M@L
        if 'mesh' in q:
            if 'skin' in q:W=np.eye(4)
            for p in j['meshes'][q['mesh']]['primitives']:
                A=p['attributes'];P=acc(A['POSITION'])@W[:3,:3].T+W[:3,3];NN=acc(A['NORMAL'])@np.linalg.inv(W[:3,:3]);NN/=np.linalg.norm(NN,axis=1)[:,None]+1e-9;U=acc(A['TEXCOORD_0']);C=acc(A['COLOR_0'])[:,:3] if 'COLOR_0' in A else None
                m=j['materials'][p['material']];img=tex(os.path.join(SRC,j['images'][j['textures'][m['pbrMetallicRoughness']['baseColorTexture']['index']]['source']]['uri'].replace('%20',' ')));I=acc(p['indices']).astype(int).reshape(-1,3);kind=KIND[m['name']];vertex=m['name'].endswith('Vertex')
                if name in('vase','urn'):kind=2
                for tri in I:
                    uv=U[tri];mid=uv.mean(0)
                    for c in range(3):
                        s=np.mean([img[int((q[1]%1)*1023),int((q[0]%1)*1023)] for q in(mid,mid*.5+uv[c]*.5,mid*.3+uv[c]*.7)],axis=0)
                        if vertex and C is not None:s=s*(np.clip(C[tri[c]],0,1)**(1/2.2))
                        corners.append((P[tri[c]],NN[tri[c]],s,kind))
        for c in q.get('children',[]):walk(c,W)
    for r in j['scenes'][j.get('scene',0)]['nodes']:walk(r,np.eye(4))
    P=np.array([c[0] for c in corners]);lo=P.min(0);hi=P.max(0);sc=float((hi-lo).max())/65535
    # It stands on the ground, in the middle of its own place.
    shift=np.array([(lo[0]+hi[0])/2,lo[1],(lo[2]+hi[2])/2]);seen={};V=[];I=[]
    for p,n,c,k in corners:
        a=tuple(np.round((p-lo)/sc).astype(int));b=tuple(np.round(n*127).astype(int));e=tuple((np.clip(c,0,255)//10*10+4).astype(int));key=(a,tuple(x//12 for x in b),e,k)
        if key not in seen:seen[key]=len(V);V.append(struct.pack('<3H3b3BBB',*a,*b,*[min(255,x) for x in e],k,0))
        I.append(seen[key])
    while len(body)%4:body+=b'\0'
    ov=len(body);body+=b''.join(V);oi=len(body);body+=struct.pack('<%dH'%len(I),*I)
    head[name]=[ov,len(V),oi,len(I),sc,[round(float(x),4) for x in lo-shift],[round(float(x),3) for x in hi-lo]];print(name,len(I)//3,len(V),head[name][6])
h=json.dumps(head,separators=(',',':')).encode();h+=b' '*((4-len(h)%4)%4);open(OUT,'wb').write(struct.pack('<I',len(h))+h+body);print(os.path.getsize(OUT)//1024,'KiB')
