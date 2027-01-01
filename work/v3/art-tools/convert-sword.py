"""python convert-sword.py <folder with dagger.gltf> <../art> : the traveller's sword and scabbard, made from
the Ornate Medieval Dagger of Poly Haven (CC0). The hilt keeps its shape, the blade is drawn out to a
sword's length, and so is the leather of the scabbard. blade.bin: u32 length, json, then for each part
places (int16*3, 1/20000 m), normals (int8*3+0), uv (uint16*2), corners (uint16).
steel-a.webp: colour with the shadow of its hollows. steel-b.webp: normal in red and green, and in blue
the roughness, 0..127 for metal and 128..255 for leather."""
import json,struct,sys,os,numpy as np
from PIL import Image
S,O=sys.argv[1:3];j=json.load(open(S+'/dagger.gltf'));raw=open(S+'/ornate_medieval_dagger.bin','rb').read()
def acc(i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];t={5126:np.float32,5123:np.uint16,5125:np.uint32}[a['componentType']];n={'SCALAR':1,'VEC2':2,'VEC3':3}[a['type']]
    return np.frombuffer(raw,t,a['count']*n,v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,n).astype(np.float64)
ss=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1));pw=lambda y,xs,ys:np.interp(y,xs,ys)
def sword(P):
    y=P[:,1];g=ss(.031,.039,y);b=ss(.052,.062,y);sx=1.62+g*1.0;sz=1.62+g*.35+b*.25
    return np.stack([P[:,0]*sx,pw(y,[-.0787,.075,.2672],[.135-.1237*2.05,.135+.03*2.05,1.19]),P[:,2]*sz],1),np.stack([1/sx,1/pw(y,[-.0787,.07,.08,.2672],[2.05,2.05,5.16,5.16]),1/sz],1)
def sheath(P):
    y=P[:,1];return np.stack([P[:,0]*2.5,pw(y,[-.0749,-.04,.088,.1443],[-.014,.072,.965,1.1]),P[:,2]*2.7],1),np.stack([np.full(len(P),1/2.5),1/pw(y,[-.0749,-.041,-.039,.087,.089,.1443],[2.45,2.45,6.98,6.98,2.4,2.4]),np.full(len(P),1/2.7)],1)
head={};body=b''
for name,(p,u,n,i),f in(('sword',(0,1,2,3),sword),('scabbard',(4,5,6,7),sheath)):
    P,k=f(acc(p));N=acc(n)*k;N/=np.linalg.norm(N,axis=1)[:,None]+1e-9;I=acc(i).astype(int).ravel();U=acc(u)
    head[name]=[len(body),len(P),len(I)];body+=np.round(P*20000).astype('<i2').tobytes()
    if len(body)%4:body+=b'\0'*(4-len(body)%4)
    body+=np.concatenate([np.round(N*127),np.zeros((len(P),1))],1).astype('i1').tobytes()+np.round(np.clip(U,0,1)*65535).astype('<u2').tobytes()+I.astype('<u2').tobytes();body+=b'\0'*(-len(body)%4);print(name,len(P),len(I)//3,P.min(0).round(3),P.max(0).round(3))
h=json.dumps(head).encode();h+=b' '*(-len(h)%4);open(O+'/blade.bin','wb').write(struct.pack('<I',len(h))+h+body)
T=lambda q:np.asarray(Image.open(S+'/textures/ornate_medieval_dagger_%s_2k.jpg'%q).convert('RGB').resize((1024,1024),Image.LANCZOS),np.float32)
d,a,n=T('diff'),T('arm'),T('nor_gl');ao=.35+.65*a[...,:1]/255;Image.fromarray(np.clip(d*ao,0,255).astype('u1')).save(O+'/steel-a.webp',quality=88,method=6)
r=a[...,1]/255;m=a[...,2]/255;Image.fromarray(np.stack([n[...,0],n[...,1],np.where(m>.5,r*126,129+r*126)],2).astype('u1')).save(O+'/steel-b.webp',quality=92,method=6)
print({f:os.path.getsize(O+'/'+f)//1024 for f in('blade.bin','steel-a.webp','steel-b.webp')},'metal',round(float(m.mean()),2),'rough of metal',round(float(r[m>.5].mean()),2),'colour of metal',d[m>.5].mean(0).round())
