"""python -P convert-animals.py <folder with the glb files> <out.bin> <sheet.png>
Turns the CC-BY animals into one small file: bodies with the colour of their fur in
every corner, at most 27 bones, and the clips the game plays, a few frames a second."""
import json,struct,sys,os,io,math
import numpy as np
from PIL import Image,ImageDraw
if sys.argv[1]=='join':
    out,parts=sys.argv[2],sys.argv[3:];body=b'';ix={}
    for f in parts:
        b=open(f,'rb').read();n=struct.unpack('<I',b[:4])[0];q=json.loads(b[4:4+n]);d=b[4+n:]
        for k,x in q.items():ix[k]=[x[0]+len(body),x[1]] if isinstance(x,list) else x
        body+=d+b'\0'*((4-len(d)%4)%4)
    h=json.dumps(ix,separators=(',',':')).encode();h+=b' '*((4-len(h)%4)%4);open(out,'wb').write(struct.pack('<I',len(h))+h+body);print(out,os.path.getsize(out)//1024,'KiB');sys.exit()
SRC,OUT,SHEET=sys.argv[1:4]
T={5120:np.int8,5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32};N={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}
class Glb:
    def __init__(s,f):
        b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];s.j=json.loads(b[20:20+n]);s.b=b[28+n:];s.cache={}
        s.parent={c:i for i,q in enumerate(s.j['nodes']) for c in q.get('children',[])}
    def acc(s,i):
        if i in s.cache:return s.cache[i]
        a=s.j['accessors'][i];t=T[a['componentType']];k=N[a['type']];out=np.zeros((a['count'],k),np.float64)
        if 'bufferView' in a:
            v=s.j['bufferViews'][a['bufferView']];o=v.get('byteOffset',0)+a.get('byteOffset',0);z=np.dtype(t).itemsize*k;st=v.get('byteStride',z)
            raw=np.frombuffer(s.b,np.uint8,count=st*(a['count']-1)+z,offset=o);ix=np.arange(a['count'])[:,None]*st+np.arange(z);out=raw[ix].copy().view(t).reshape(a['count'],k).astype(np.float64)
        if 'sparse' in a:
            q=a['sparse'];vi=s.j['bufferViews'][q['indices']['bufferView']];vv=s.j['bufferViews'][q['values']['bufferView']]
            ix=np.frombuffer(s.b,T[q['indices']['componentType']],count=q['count'],offset=vi.get('byteOffset',0)+q['indices'].get('byteOffset',0));out[ix]=np.frombuffer(s.b,t,count=q['count']*k,offset=vv.get('byteOffset',0)+q['values'].get('byteOffset',0)).reshape(-1,k)
        if a.get('normalized'):out/={np.int8:127,np.uint8:255,np.uint16:65535}[t]
        s.cache[i]=out;return out
    def image(s,ti):
        im=s.j['images'][s.j['textures'][ti]['source']];v=s.j['bufferViews'][im['bufferView']];return Image.open(io.BytesIO(s.b[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']])).convert('RGB')
def quat(q):
    x,y,z,w=q/np.linalg.norm(q);return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def trs(t,r,s): m=np.eye(4);m[:3,:3]=quat(np.array(r))*np.array(s);m[:3,3]=t;return m
def toquat(m):
    t=np.trace(m);
    if t>0: s=math.sqrt(t+1)*2;q=[(m[2,1]-m[1,2])/s,(m[0,2]-m[2,0])/s,(m[1,0]-m[0,1])/s,s/4]
    else:
        i=int(np.argmax(np.diag(m)));j,k=(i+1)%3,(i+2)%3;s=math.sqrt(max(1e-12,1+m[i,i]-m[j,j]-m[k,k]))*2;q=[0]*4;q[i]=s/4;q[j]=(m[j,i]+m[i,j])/s;q[k]=(m[k,i]+m[i,k])/s;q[3]=(m[k,j]-m[j,k])/s
    q=np.array(q);return q/np.linalg.norm(q)
def pose(g,clip=None,t=0):
    """World matrix of every node, t seconds into a clip."""
    n=g.j['nodes'];loc=[[np.array(q.get('translation',[0,0,0]),float),np.array(q.get('rotation',[0,0,0,1]),float),np.array(q.get('scale',[1,1,1]),float)] for q in n];w=None
    if clip is not None:
        for c in clip['channels']:
            s=clip['samplers'][c['sampler']];k=g.acc(s['input'])[:,0];v=g.acc(s['output']);p=c['target']['path'];i=c['target'].get('node')
            if p=='weights': v=v.reshape(len(k),-1)
            a=min(max(np.searchsorted(k,t)-1,0),len(k)-1);b=min(a+1,len(k)-1);f=0 if b==a else min(max((t-k[a])/(k[b]-k[a]),0),1);A,B=v[a],v[b]
            if p=='rotation' and A@B<0:B=-B
            x=A+(B-A)*f
            if p=='weights':w=x
            else:loc[i][{'translation':0,'rotation':1,'scale':2}[p]]=x
    out=[None]*len(n)
    def go(i):
        if out[i] is None:
            m=np.array(n[i]['matrix'],float).reshape(4,4).T if 'matrix' in n[i] else trs(*loc[i]);out[i]=go(g.parent[i])@m if i in g.parent else m
        return out[i]
    for i in range(len(n)):go(i)
    return out,w
def colour(g,mat,uv,size=256):
    m=g.j['materials'][mat];d=m.get('extensions',{}).get('KHR_materials_pbrSpecularGlossiness') or m.get('pbrMetallicRoughness',{});t=d.get('diffuseTexture') or d.get('baseColorTexture');f=np.array((d.get('diffuseFactor') or d.get('baseColorFactor') or [1,1,1,1])[:3])
    if t is None:return np.tile(f*.2,(len(uv),1))
    im=np.asarray(g.image(t['index']).resize((size,size),Image.LANCZOS),float)/255;u=(uv%1)*size-.5;i=np.floor(u).astype(int);r=u-i;px=lambda a,b:im[(i[:,1]+b)%size,(i[:,0]+a)%size]
    c=(px(0,0)*(1-r[:,:1])+px(1,0)*r[:,:1])*(1-r[:,1:])+(px(0,1)*(1-r[:,:1])+px(1,1)*r[:,:1])*r[:,1:];return c*np.clip(f,0,1)
def normals(p,f):
    n=np.zeros_like(p);c=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);
    for k in range(3):np.add.at(n,f[:,k],c)
    return n/np.maximum(np.linalg.norm(n,axis=1,keepdims=True),1e-9)
def cluster(p,c,W,f,cell):
    """Fewer corners: all that share a small cube become one."""
    k=np.floor(p/(cell if np.ndim(cell)==0 else cell[:,None])).astype(np.int64);k-=k.min(0);key=k[:,0]*4000003+k[:,1]*2003+k[:,2]
    if np.ndim(cell):key=key*8+np.unique(cell,return_inverse=True)[1]
    u,ix=np.unique(key,return_inverse=True);n=np.bincount(ix).astype(float)[:,None];av=lambda a:np.stack([np.bincount(ix,a[:,q]) for q in range(a.shape[1])],1)/n
    g=ix[f];g=g[(g[:,0]!=g[:,1])&(g[:,1]!=g[:,2])&(g[:,0]!=g[:,2])];s=np.sort(g,1);_,q=np.unique(s[:,0]*10**12+s[:,1]*10**6+s[:,2],return_index=True);return av(p),av(c),av(W),g[np.sort(q)]
GAME={}
def game(name,**k):GAME[name]=k
E_='Stand_Eating_01';wild=dict(idle='Stand_Breathing_01',eat='Stand_Eating_01',walk='Walk',trot='Trot',run='Sprint',lie='Lying_Breathing_01',hit='Hit_Stand_L01',die='Death_Stand_R01',down='Trans_Stand_to_Lying')
game('stag',file='deer',h=1.12,clips=wild,cell=.013);game('deer',file='doe',h=.95,clips=wild,cell=.013,tone=np.array([1.75,1.5,1.25]));game('elk',file='elk',h=1.42,clips=wild,cell=.017);game('moose',file='moose',h=1.75,clips=wild,cell=.02)
game('bear',file='bear',h=1.12,clips=dict(idle='Stand_Breathing_01',eat='Stand_Eating_01',walk='Walk',trot='Trot',run='Sprint',lie='Lying_Breathing_01',hit='Hit_Stand_F01',die='Death_Stand_R01',down='Trans_Stand_to_Lying',bite='Attack_StandAngry_01_High',rear='StandHind_Idle_01'),cell=.016)
game('horse',file='horse',h=1.52,clips=dict(idle='Skeleton|1 Ilde',eat='Skeleton|6 Eat',walk='Skeleton|Walk',trot='Skeleton|Walk',run='Skeleton|Gallop',lie='Skeleton|Sleep',die='Skeleton|Death'),skip=('Saddle','Horseshoe','Cornea'),cell=.027)
game('wolf',file='wolf',h=.74,clips=dict(idle='01_Idle',eat='05_Sniff',walk='02_Walk',trot='03_Trot',run='04_Gallop',lie='07_Lie',bite='10_Bite',howl='08_Howl',sit='06_Sit'),skip=('Wolf_Fur','Wolf_Mouth'),cell=.0185,loop=1)
game('boar',file='boar',h=.78,fit=1,still='idle',cell=.014);game('cow',file='cow',h=1.32,fit=1,still='Armature|idle1',cell=.02);game('sheep',file='sheep',h=.74,fit=1,cell=.017);game('fox',file='fox',h=.38,fit=1,cell=.0085);game('hen',file='chicken',h=.3,fit=1,still='Take 001',cell=.007)
def find(g,name):
    for q in g.j.get('animations',[]):
        if q.get('name')==name or q.get('name','').endswith('|'+name):return q
    raise SystemExit('no clip '+name)
length=lambda g,q:max(g.acc(s['input'])[-1,0] for s in q['samplers'])
def body(g,q):
    """All corners in the space in which the skin was bound, with weights for every joint."""
    P,C,W,F,part=[],[],[],[],[];n0=0;sk=g.j.get('skins',[None])[0];J=sk['joints'] if sk else [];IB=[g.acc(sk['inverseBindMatrices'])[k].reshape(4,4).T for k in range(len(J))] if sk else []
    rest,_=pose(g);mesh=[(i,p) for i,nd in enumerate(g.j['nodes']) if 'mesh' in nd for p in g.j['meshes'][nd['mesh']]['primitives']]
    for i,p in mesh:
        m=g.j['materials'][p['material']];
        if m.get('name') in q.get('skip',()):continue
        a=p['attributes'];v=g.acc(a['POSITION']);w=np.zeros((len(v),max(1,len(J))));f=g.acc(p['indices']).astype(int).reshape(-1,3) if 'indices' in p else np.arange(len(v)).reshape(-1,3)
        if 'JOINTS_0' in a:
            for k in range(4):np.add.at(w,(np.arange(len(v)),g.acc(a['JOINTS_0'])[:,k].astype(int)),g.acc(a['WEIGHTS_0'])[:,k])
        elif J:
            k=i
            while k not in J:k=g.parent[k]
            b=J.index(k);M=np.linalg.inv(IB[b])@np.linalg.inv(rest[k])@rest[i];v=(np.c_[v,np.ones(len(v))]@M.T)[:,:3];w[:,b]=1
        P.append(v);C.append(colour(g,p['material'],g.acc(a['TEXCOORD_0']) if 'TEXCOORD_0' in a else np.zeros((len(v),2))));W.append(w/np.maximum(w.sum(1,keepdims=True),1e-9));F.append(f+n0);part+= [m.get('name','')]*len(v);n0+=len(v)
    return np.concatenate(P),np.concatenate(C),np.concatenate(W),np.concatenate(F),J,IB,np.array(part),mesh
def skinmats(g,J,IB,clip,t,root=None):
    # The root joint stays where it is when the animal stands: no clip may walk away or turn over.
    w,_=pose(g,clip,t)
    if root is not None:
        k,m=root;fix=m@np.linalg.inv(w[k]);w=[fix@x for x in w]
    return np.stack([w[j]@IB[k] for k,j in enumerate(J)])
def posed(P,W,M):return np.einsum('vb,bij,vj->vi',W,M[:,:3,:],np.c_[P,np.ones(len(P))])
def frame_of(X,head,h,shoulder):
    """Nose along +z, feet on the ground, the back at the height the game wants."""
    d=head;a=math.atan2(d[0],d[2]);c,s=math.cos(-a),math.sin(-a);R=np.array([[c,0,s],[0,1,0],[-s,0,c]]);Y=X@R.T;lo=np.percentile(Y[:,1],.3);k=h/(shoulder-lo);S=np.eye(4);S[:3,:3]=R*k;S[1,3]=-lo*k;return S,k
chunks=[];index={};pics=[]
def put(name,a):
    b=a.tobytes();at=sum(map(len,chunks));pad=(4-at%4)%4
    if pad:chunks.append(b'\0'*pad)
    index[name]=[at+pad,len(a.reshape(-1))];chunks.append(b)
def store(k,p,n,c,f,bones,lo,hi):
    put(k+'.p',np.round((p-lo)/(hi-lo)*65535).astype(np.uint16));put(k+'.n',np.round(n*127).astype(np.int8));put(k+'.c',np.round(np.clip(c,0,1)*255).astype(np.uint8));put(k+'.b',bones.astype(np.uint16));put(k+'.i',f.astype(np.uint16))
def two(W):
    """The two bones that matter most, in the game's own code: a + 32 b + 1024 w."""
    o=np.argsort(-W,1);a,b=o[:,0],o[:,1 if W.shape[1]>1 else 0];r=np.arange(len(W));wa,wb=W[r,a],W[r,b];q=np.round(wb/np.maximum(wa+wb,1e-9)*15).astype(int);return np.where(q==0,a,a+32*b+1024*q)
def draw(d,x0,y0,s,p,c,f,side):
    n=normals(p,f);V=p[:,[2,1]] if side else p[:,[0,1]];z=p[f].mean(1)[:,0 if side else 2];fc=c[f].mean(1);fn=np.cross(p[f[:,1]]-p[f[:,0]],p[f[:,2]]-p[f[:,0]]);fn/=np.maximum(np.linalg.norm(fn,axis=1,keepdims=True),1e-9);l=.55+.45*np.clip(fn@np.array([.5,.75,.42]),-.6,1)
    for i in np.argsort(z):d.polygon([(x0+V[k,0]*s,y0-V[k,1]*s) for k in f[i]],fill=tuple(int(min(255,x*255*l[i])) for x in fc[i]))
def sm(a,b,x):t=np.clip((x-a)/(b-a),0,1);return t*t*(3-2*t)
def fit(name,q,X,C,F,W,J0,names):
    """Animals without usable movement get the game's own skeleton: 0 hips, 1 chest, 2 neck, 3 head, 4 jaw, 5 tail, then three bones a leg."""
    h=q['h'];Jl={k.lower():np.array(p) for k,p in J0.items()};jn=lambda t:next(p for k,p in Jl.items() if t in k)
    if name=='sheep':
        lo=X.min(0);u=X.max(0)[1]-lo[1];Y=(X-lo)/u;Y=np.c_[Y[:,2]-.245,Y[:,1],.82-Y[:,0]];k=h/.8;Y*=k;X=Y;z=lambda x:(.82-x)*k;yy=lambda y:y*k
        low=X[X[:,1]<yy(.06)];legs=[];
        for f in(1,-1):
            for s in(1,-1):
                c=low[(np.sign(low[:,2])==f)&(np.sign(low[:,0])==s)].mean(0);m=X[(abs(X[:,1]-yy(.2))<yy(.03))&(np.sign(X[:,2])==f)&(np.sign(X[:,0])==s)].mean(0);legs.append(dict(H=[m[0],yy(.47),m[2]+(0 if f>0 else .02)],K=[m[0],yy(.2),m[2]],F=[c[0],yy(.035),c[2]],f=f,s=s))
        fr=dict(hips=[0,yy(.6),z(1.08)],chest=[0,yy(.58),z(.55)],neck=[0,yy(.66),z(.38)],skull=[0,yy(.86),z(.22)],nose=[0,yy(.82),z(.02)],tail=[0,yy(.66),z(1.24)],belly=yy(.3))
        W18=np.zeros((len(X),18));x,y=X[:,2],X[:,1];b=sm(z(.95),z(.62),x);W18[:,0]=1-b;W18[:,1]=b;nb,sk=np.array(fr['neck'])[1:],np.array(fr['skull'])[1:];d=sk-nb;t=((X[:,1:]-nb)@d)/(d@d);t=np.where((x>z(.52))&(y>yy(.48)),t,-1);nk=sm(-.15,.45,t);hdw=sm(.7,1.05,t)
        W18*=(1-nk)[:,None];W18[:,2]+=nk*(1-hdw);W18[:,3]+=nk*hdw;tl=sm(z(1.24),z(1.3),x)*(y>yy(.48));W18*=(1-tl)[:,None];W18[:,5]+=tl
    else:
        Mp=dict(cow=[('spine_01',0),('spine2',0),('spine3',0),('spine4',1),('spine5',1),('spine6',1),('neck',2),('head_',3),('horn',3),('ear',3),('tail',5)],boar=[('pelvis',0),('spine_04',0),('spine1',1),('clavicle',1),('neck_',1),('neck1',2),('neck2',2),('head',3),('queue',4)],hen=[('neck',1),('head',1),('queue',1),('thigh',0)])[name]
        base=X[:,1].min();mid=(jn({'cow':'lfl1','boar':'l_upperarm','hen':'l-thigh'}[name])[2]+jn({'cow':'lbl1','boar':'l_thigh','hen':'l-thigh'}[name])[2])/2;k=h/{'cow':.43,'boar':1.05,'hen':.478}[name];G=lambda p:(np.asarray(p)-np.array([0,base,mid]))*k
        X=G(X);J2={a:G(p) for a,p in Jl.items()};jn=lambda t:next(p for a,p in J2.items() if t in a)
        if name=='hen':
            W6=np.zeros((len(X),6))
            for i,nm in enumerate(names):
                R='-r-' in nm;Lf='-l-' in nm;b=next((b for t,b in Mp if t in nm),None)
                if b is None:b=(4 if R else 5) if any(t in nm for t in('calf','horselink','foot','toe')) else (2 if R else 3) if any(t in nm for t in('arm','hand','clavicle')) else 0
                W6[:,b]+=W[:,i]
            fr=dict(neck=jn('neck_02').tolist(),wings=[jn('r-upperarm').tolist(),jn('l-upperarm').tolist()],legs=[jn('r-calf').tolist(),jn('l-calf').tolist()]);p2,c2,w2,f2=cluster(X,C,W6,F,.0006);W18=None
        else:
            P4={'cow':(('lfl1','lfl2','twf.l'),('lfr1','lfr2','twf.r'),('lbl1','lbl2','twb.l'),('lbr1','lbr2','twb.r')),'boar':(('l_upperarm','l_hand','l_finger'),('r_upperarm','r_hand','r_finger'),('l_thigh','l_horselink','l_foot'),('r_thigh','r_horselink','r_foot'))}[name];legs=[]
            for i,(a,b,c) in enumerate(P4):legs.append(dict(H=jn(a).tolist(),K=jn(b).tolist(),F=jn(c).tolist(),f=1 if i<2 else -1,s=1 if jn(a)[0]>0 else -1))
            o=sorted(range(4),key=lambda i:(-legs[i]['f'],-legs[i]['s']));P4=[P4[i] for i in o];legs=[legs[i] for i in o];W18=np.zeros((len(X),18));extra={'cow':dict(feetf=2,feetb=2),'boar':dict(calf=0,forearm=0)}[name]
            for i,nm in enumerate(names):
                b=None
                for li,t3 in enumerate(P4):
                    for ji,t in enumerate(t3):
                        if t in nm:b=6+li*3+ji
                    sd={'cow':t3[2][-2:],'boar':t3[0][:2]}[name]
                    for t,ji in extra.items():
                        if t in nm and sd in nm and (legs[li]['f']>0)==(t in('feetf','forearm')):b=6+li*3+ji
                if b is None:b=next((b for t,b in Mp if t in nm),0)
                W18[:,b]+=W[:,i]
            g_=dict(cow=dict(hips='spine_01',chest='spine5',neck='neck2',skull='head_',tail='tail0'),boar=dict(hips='pelvis',chest='spine1',neck='neck1',skull='head_0',tail='pelvis'))[name];fr={a:jn(t).tolist() for a,t in g_.items()};H=X[W18[:,3]>.5];fr['nose']=[0,float(H[H[:,2].argmax(),1]),float(H[:,2].max())];fr['belly']=float(np.percentile(X[(W18[:,0]+W18[:,1])>.8,1],4))
    if W18 is not None:
        if name=='sheep':
            for li,l in enumerate(legs):
                H,K,Fo=[np.array(l[a]) for a in 'HKF'];on=(np.sign(X[:,2])==l['f'])&(np.sign(X[:,0])==l['s']);near=on&(np.hypot(X[:,0]-H[0],X[:,2]-H[2])<.15);w=near*sm(.44*k,.3*k,X[:,1]);lw=sm(K[1]+.035,K[1]-.035,X[:,1]);ft=sm(.07*k,.03*k,X[:,1]);W18*=(1-w)[:,None];W18[:,6+li*3]+=w*(1-lw);W18[:,7+li*3]+=w*lw*(1-ft);W18[:,8+li*3]+=w*lw*ft
        fr['legs']=legs;fr['top']=float(np.mean([l['H'][1] for l in legs]))
        size=np.where(X[:,2]>fr['neck'][2],q['cell']*.6,q['cell']) if name=='sheep' else .0008;p2,c2,w2,f2=cluster(X,C,W18,F,size)
    lo,hi=p2.min(0)-.02,p2.max(0)+.02;n=normals(p2,f2)
    if ((np.cross(p2[f2[:,1]]-p2[f2[:,0]],p2[f2[:,2]]-p2[f2[:,0]])*(p2[f2].mean(1)-p2.mean(0))).sum()<0):f2=f2[:,[0,2,1]];n=-n
    def out(tag,c):
        c=np.clip(c,0,1);store(tag,p2,n,c,f2,two(w2),lo,hi);p4,c4,w4,f4=cluster(p2,c,w2,f2,q['cell']*(4 if name!='hen' else 2.6));store(tag+'.far',p4,normals(p4,f4),c4,f4,two(w4),lo,hi);index[tag]=dict(src=q['file'],fit=1,frame=fr,lo=lo.tolist(),hi=hi.tolist(),n=len(p2),h=h);pics.append((tag+' %d'%len(f2),p2,c,f2));print(tag,'corners',len(p2),'tris',len(f2),'far',len(f4))
    L=c2.mean(1);L=np.clip(L/np.median(L),.4,1.8)[:,None]
    if name=='boar':out('boar',c2*1.15);out('pig',np.where(L<.55,c2*1.2,np.array([.8,.6,.52])*(.55+.45*L)))
    elif name=='hen':
        red=((c2[:,0]>c2[:,1]*2.1)&(c2[:,0]>.4))[:,None];tl=(p2[:,2]<np.percentile(p2[:,2],22))[:,None];nk=(w2[:,1]>.5)[:,None];out('hen',c2*1.1);out('rooster',np.where(red,c2,np.where(tl,np.array([.07,.2,.18])*(.5+.6*L),np.where(nk,np.array([.8,.45,.16])*(.5+.5*L),np.where((w2[:,4:].sum(1)>.5)[:,None],c2,np.array([.42,.13,.08])*(.5+.6*L))))))
    else:out(name,c2*(1.12 if name=='sheep' else 1.2))
only=sys.argv[4:] or list(GAME)
for name in only:
    q=GAME[name];g=Glb(os.path.join(SRC,q['file']+'.glb'));info={'src':q['file']}
    if not q.get('fit'):
        P,C,W,F,J,IB,part,_=body(g,q);idle=find(g,q['clips']['idle']);sc=np.cbrt(abs(np.linalg.det(skinmats(g,J,IB,idle,0)[2][:3,:3])));P=P*sc;IB=[m@np.diag([1/sc]*3+[1]) for m in IB];M0=skinmats(g,J,IB,idle,0);X=posed(P,W,M0);names=[g.j['nodes'][k].get('name','') for k in J];low=[x.lower() for x in names]
        at=lambda *w:next(i for x in w for i,l in enumerate(low) if x in l);w0,_=pose(g,idle,0);rn=next((k for k in J if 'rigroot' in g.j['nodes'][k].get('name','').lower() or 'bn_root' in g.j['nodes'][k].get('name','').lower() or g.j['nodes'][k].get('name','').startswith('root_')),None);ROOT=(rn,w0[rn]) if rn is not None else None;J0=np.array([w0[k][:3,3] for k in J]);hd,pv=J0[at('head')],J0[at('pelvis','spine_00')];ch=J0[at('chest','spine_05','spine_03')]
        S,k=frame_of(X,hd-pv,q['h'],max(ch[1],pv[1]));fw=[(S@np.r_[J0[i]*1.0,1])[:3] for i,l_ in enumerate(low) if any(t in l_ for t in('lfleg1','rfleg1','upperarm','lbleg1','rbleg1','thigh','thing'))];mz=np.mean(fw,0);S[0,3]-=mz[0];S[2,3]-=mz[2];Si=np.linalg.inv(S)
        # Merge the least of the joints into their parents until 27 are left.
        W=W.copy();up={}
        for a,jn in enumerate(J):
            n=g.parent.get(jn)
            while n is not None and n not in J:n=g.parent.get(n)
            up[a]=J.index(n) if n is not None else None
        # What matters is how far the skin would be off without a joint, over all clips.
        smp=np.stack([skinmats(g,J,IB,find(g,c),length(g,find(g,c))*u,ROOT) for c in dict.fromkeys(q['clips'].values()) for u in(.1,.4,.75)]);alive=set(range(len(J)));Ph=np.c_[P,np.ones(len(P))]
        def tot(a):
            b=root(up[a]);o=np.argsort(-W[:,a])[::max(1,int((W[:,a]>.02).sum())//40)][:40];d=np.einsum('sij,vj->svi',(smp[:,a]-smp[:,b])[:,:3],Ph[o]);return (np.linalg.norm(d,axis=2)*W[o,a]).mean()*k*W[:,a].sum()**.35
        for a in list(alive):
            if W[:,a].sum()<1e-6:alive.discard(a)
        def root(a):
            while a is not None and a not in alive:a=up[a]
            return a
        while len(alive)>27:
            a=min((x for x in alive if root(up[x]) is not None),key=tot);b=root(up[a]);W[:,b]+=W[:,a];W[:,a]=0;alive.discard(a)
        keep=sorted(alive);W=W[:,keep];cell=q['cell']/k
        dense=len(P)>9000;size=np.where(np.char.find(np.char.lower(part.astype(str)),'eye')>=0,cell*.45,np.where(np.char.find(np.char.lower(part.astype(str)),'head')>=0,cell*.62,cell)) if dense else None
        Xs=(np.c_[X,np.ones(len(X))]@S.T)[:,:3]
        # Bodies are kept in the space of the skin, but thinned by where they are in the pose at rest.
        A=np.c_[P,Xs];p2,c2,w2,f2=cluster(X,np.c_[C,A],W,F,size) if dense else (X,np.c_[C,A],W,F)
        if not dense: # weld corners that differ only in their picture
            p2,c2,w2,f2=cluster(X,np.c_[C,A],W,F,.0009/k)
        Pb=c2[:,3:6];C2=c2[:,:3]*q.get('tone',1);C2=np.clip(C2,0,1);bone=two(w2);rest=(np.c_[Pb,np.ones(len(Pb))]@S.T)[:,:3];n=normals(rest,f2);
        if ((np.cross(rest[f2[:,1]]-rest[f2[:,0]],rest[f2[:,2]]-rest[f2[:,0]])*rest[f2].mean(1)).sum()<0):f2=f2[:,[0,2,1]];n=-n
        kn=[low[x] for x in keep];of=lambda *t:np.array([i for i,x in enumerate(kn) if any(y in x for y in t)],int);on=lambda *t:w2[:,of(*t)].sum(1) if len(of(*t)) else np.zeros(len(w2))
        if name=='wolf': # what the fur adds to the skin
            fur=np.clip(1-on('head','ear','jaw','lip','eye','brow','hand','foot','ball','toe','calf','lowerarm')*1.4,0,1);rest=rest+n*(.017*fur)[:,None];Pb=(np.c_[rest,np.ones(len(rest))]@Si.T)[:,:3]
        lo,hi=rest.min(0),rest.max(0);lo=lo-.08;hi=hi+.08;store(name,rest,n,C2,f2,bone,lo,hi)
        if name=='wolf':
            L=C2.mean(1);L=np.clip(L/np.median(L),.45,1.7)[:,None];y=rest[:,1]/q['h'];tail=on('tail');leg=np.clip((.42-y)/.16,0,1)[:,None]*(1-tail[:,None]);under=np.clip(-n[:,1]*1.6+(rest[:,2]>.35)*(.35-n[:,1])*.7,0,1)[:,None];ear=on('ear')[:,None];face=(on('head','jaw','lip','eye','brow','ear')>.5)[:,None];eye=(np.char.find(np.char.lower(np.array([str(x) for x in part])),'eye')>=0);dark=(C2.mean(1)<.09)[:,None]
            tz=rest[:,2];tip=np.clip((tz.min()+.16-tz)/.05,0,1)[:,None]*(tail>.4)[:,None]
            def dress(tag,back,belly,sock,tipc,earc,shape):
                c=np.array(back)*(.52+.48*L);c=c*(1-under)+np.array(belly)*(.6+.4*L)*under;c=c*(1-leg)+np.array(sock)*(.6+.4*L)*leg;c=c*(1-tip)+np.array(tipc)*tip;c=np.where((ear>.5)&(n[:,2:3]<.1),np.array(earc),c);c=np.where(dark&face,C2,c);pp=shape(rest.copy());nn=normals(pp,f2);store(tag,pp,nn,np.clip(c,0,1),f2,bone,lo,hi);pics.append((tag,pp,np.clip(c,0,1),f2))
                p4,c4,w4,f4=cluster(pp,np.c_[c,pp],w2,f2,q['cell']*5);store(tag+'.far',c4[:,3:6],normals(c4[:,3:6],f4),c4[:,:3],f4,two(w4),lo,hi)
            def thick(pp,sel,f):
                z=pp[sel];o=np.argsort(z[:,2]);x=z[o,2];ker=lambda col:np.interp(z[:,2],x[::12],np.convolve(np.pad(z[o,col],20,mode='edge'),np.ones(41)/41,'valid')[::12]);cx,cy=ker(0),ker(1);z[:,0]=cx+(z[:,0]-cx)*f;z[:,1]=cy+(z[:,1]-cy)*f;pp[sel]=z;return pp
            def foxy(pp):
                pp=thick(pp,tail>.45,1.95);e=ear[:,0]>.5;yb=np.percentile(pp[e,1],45);pp[e,1]+=np.maximum(0,pp[e,1]-yb)*.6;return pp
            dress('fox',[.72,.33,.12],[.93,.88,.8],[.13,.09,.08],[.95,.92,.86],[.1,.07,.06],foxy)
            dress('dog',[.36,.25,.17],[.86,.8,.7],[.74,.62,.46],[.88,.83,.74],[.2,.13,.09],lambda pp:thick(pp,tail>.45,1.25))
        p3,c3,w3,f3=cluster((np.c_[posed(Pb,w2,M0[keep]),np.ones(len(Pb))]@S.T)[:,:3],np.c_[C2,rest],w2,f2,q['cell']*5.5);r3=c3[:,3:6];store(name+'.far',r3,normals(r3,f3),c3[:,:3],f3,two(w3),lo,hi)
        clips={};data=[];feet=[i for i,l in enumerate(low) if ('ankle' in l or 'foot' in l or 'hand' in l or 'horselink' in l) and i in alive] or [keep[-1]]
        for cn,src in q['clips'].items():
            cl=find(g,src);L=length(g,cl);t0=0
            if cn in('walk','trot','run') and q.get('loop'):
                # Cut one step cycle out of a longer clip: when does the pose come back?
                ts=np.linspace(0,L,150);Z=np.stack([skinmats(g,J,IB,cl,t)[feet][:,:3,:3].reshape(-1) for t in ts]);best=(9,0,0)
                for i in range(25,70):
                    for j in range(i+9,min(149,i+60)):
                        e=np.abs(Z[i]-Z[j]).mean()+np.abs(Z[min(149,i+4)]-Z[min(149,j+4)]).mean()+.0004*(j-i)
                        if e<best[0]:best=(e,i,j)
                t0,L=ts[best[1]],ts[best[2]]-ts[best[1]]
            fps={'walk':14,'trot':18,'run':26,'die':12,'hit':10,'bite':14,'down':8,'howl':7}.get(cn,5);full=min(L,6 if cn in('idle','eat','lie','sit','rear','howl') else L);nf=max(2,int(round(full*fps)));loop=cn not in('die','hit','bite','down','howl');Q=[]
            for i in range(nf+(0 if loop else 1)):
                t=t0+full*i/nf;M=skinmats(g,J,IB,cl,t,ROOT)[keep];M=np.einsum('ij,bjk,kl->bil',S,M,Si);Q.append(M)
            Q=np.stack(Q);
            # No clip may wander off: whatever the middle of the body travels is taken out.
            mid=posedmid=np.einsum('fij,j->fi',Q[:,keep.index(at('pelvis','spine_00','spine_01')) if at('pelvis','spine_00','spine_01') in keep else 0],np.r_[(S@np.r_[Si[:3,:3]@np.zeros(3),1])[:3]*0+rest.mean(0),1])[:,:3]
            if loop:
                d=(mid-mid[0]);sl=(mid[-1]-mid[0])*len(mid)/max(1,len(mid)-1)
                Q[:,:,0,3]-=(np.arange(len(mid))/len(mid)*sl[0]*(abs(sl[0])>.12))[:,None];Q[:,:,2,3]-=(np.arange(len(mid))/len(mid)*sl[2]*(abs(sl[2])>.12))[:,None]
            e={'at':sum(len(x) for x in data),'n':len(Q),'t':round(full,3),'loop':loop}
            if cn in('walk','trot','run'):
                b=[keep.index(x) for x in feet];o=np.array([(S@np.linalg.inv(IB[x])@np.r_[0,0,0,1])[:3] for x in feet]);tr=np.stack([[ (Q[f][bi]@np.r_[o[u],1])[:3] for u,bi in enumerate(b)] for f in range(len(Q))]);vz=(np.roll(tr[:,:,2],-1,0)-tr[:,:,2])*nf/full;low_=tr[:,:,1]<np.percentile(tr[:,:,1],30,axis=0)+.01;sp=-np.percentile(vz[low_],30);e['drift']=round(float(sl[2]),2);e['stride']=round(float(abs(sp))*full,3)
            clips[cn]=e;data.append(Q)
        Q=np.concatenate(data);O=np.array([(S@np.linalg.inv(IB[x])@np.r_[0,0,0,1])[:3] for x in keep]);T_=np.einsum('fbij,bj->fbi',Q[:,:,:3,:],np.c_[O,np.ones(len(O))]);tl,th=T_.min(),T_.max();R_=np.array([[toquat(m[:3,:3]/np.cbrt(max(1e-9,np.linalg.det(m[:3,:3])))) for m in fr] for fr in Q])
        put(name+'.r',np.round(R_*32767).astype(np.int16));put(name+'.t',np.round((T_-tl)/(th-tl)*65535).astype(np.uint16))
        hd_=at('head');kids=[]
        for i_,x in enumerate(keep):
            y_=x
            while y_ is not None and y_!=hd_:y_=up[y_]
            if y_==hd_:kids.append(i_)
        info.update(o=np.round(O,4).tolist(),kids=kids,pelvis=keep.index(root(at('pelvis','spine_00','spine_01'))),bones=len(keep),names=[low[x] for x in keep],clips=clips,tl=float(tl),th=float(th),lo=lo.tolist(),hi=hi.tolist(),n=len(rest),head=keep.index(at('head')) if at('head') in keep else 0);show=[(cn,e['at']+int(e['n']*.35 if cn not in('die','down') else e['n']-1)) for cn,e in clips.items()]
        for cn,i in show:pics.append((name+' '+cn+(' %.2fm'%clips[cn]['stride'] if 'stride' in clips[cn] else ''),posed(rest,w2,Q[i]),C2,f2))
        print(name,'corners',len(rest),'tris',len(f2),'far',len(f3),'bones',len(keep),'frames',len(Q),{c:(e['t'],e.get('stride')) for c,e in clips.items()})
    else:
        if g.j.get('skins'):
            P,C,W,F,J,IB,part,_=body(g,q);cl=find(g,q['still']);X=posed(P,W,skinmats(g,J,IB,cl,0));w0,_=pose(g,cl,0);J0={g.j['nodes'][k].get('name',''):(w0[k][:3,3]).tolist() for k in J};frames=[X]
        else:
            nd=next(i for i,x in enumerate(g.j['nodes']) if 'mesh' in x);p=g.j['meshes'][g.j['nodes'][nd]['mesh']]['primitives'][0];base=g.acc(p['attributes']['POSITION']);F=g.acc(p['indices']).astype(int).reshape(-1,3);C=colour(g,p['material'],g.acc(p['attributes']['TEXCOORD_0']));J0={};cl=g.j['animations'][0];L=length(g,cl);frames=[]
            for t in np.linspace(0,L,9)[:-1]:
                w,mw=pose(g,cl,t);v=base.copy()
                for a in np.nonzero(np.abs(mw)>1e-4)[0]:v+=mw[a]*g.acc(p['targets'][a]['POSITION'])
                frames.append((np.c_[v,np.ones(len(v))]@w[nd].T)[:,:3])
        fit(name,q,frames[0],C,F,W if J0 else None,J0,[g.j['nodes'][k].get('name','').lower() for k in J] if J0 else [])
        continue
    index[name]=info
cw,ch,cols=300,230,7;S=Image.new('RGB',(cw*cols,ch*((len(pics)+cols-1)//cols)),(200,205,210));d=ImageDraw.Draw(S)
for i,(t,p,c,f) in enumerate(pics):
    x,y=i%cols*cw,i//cols*ch;raw=' raw ' in t;w=p.max(0)-p.min(0);s=min(180/max(w[2] if not raw else max(w[0],w[2]),.01),165/max(w[1],.01));side=w[2]>=w[0];o=(p[:,2].min()+p[:,2].max())/2 if side else (p[:,0].min()+p[:,0].max())/2
    if len(f)>9000:
        k=np.arange(len(f));f=f[k]
    draw(d,x+cw/2-o*s,y+ch-22+min(0,p[:,1].min())*s,s,p,c,f,side);d.line((x+10,y+ch-22,x+cw-10,y+ch-22),fill=(120,120,120));d.text((x+6,y+4),t,fill=(0,0,0))
S.save(SHEET);h=json.dumps(index,separators=(',',':')).encode();h+=b' '*((4-len(h)%4)%4);open(OUT,'wb').write(struct.pack('<I',len(h))+h+b''.join(chunks));print(os.path.getsize(OUT)//1024,'KiB',S.size)
