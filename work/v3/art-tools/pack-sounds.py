"""python pack-sounds.py sounds.json source-folder out.bin sheet.png
Trims, levels and packs all recordings into one file: a JSON head, then Opus files."""
import json,sys,os,subprocess,struct,zipfile,re,tempfile
import numpy as np
from concurrent.futures import ThreadPoolExecutor
S=json.load(open(sys.argv[1],encoding='utf8')); D=sys.argv[2]; SR=48000
def raw(path,ss=0,t=None):
    c=['ffmpeg','-v','error','-ss',str(ss),'-i',path]+(['-t',str(t)] if t else [])+['-ac','1','-ar',str(SR),'-f','f32le','-']
    return np.frombuffer(subprocess.run(c,capture_output=True,check=True).stdout,np.float32).copy()
T=tempfile.mkdtemp()
def member(pack,name):
    z=zipfile.ZipFile(D+'/packs/'+pack+'.zip')
    for n in z.namelist():
        if n.split('/')[-1].rsplit('.',1)[0]==name:
            f=os.path.join(T,pack+'_'+os.path.basename(n)); open(f,'wb').write(z.read(n)); return f
    raise SystemExit('missing '+pack+'/'+name)
def mean2(a,w):
    c=np.concatenate([[0],np.cumsum(a.astype(np.float64)**2)]);return np.maximum(0,(c[w:]-c[:-w])/w)
def env(a,w=480):
    w=min(w,len(a));m=mean2(a,w);k=w//2;return np.sqrt(np.concatenate([np.full(k,m[0]),m,np.full(max(0,len(a)-k-len(m)),m[-1])])[:len(a)]+1e-12)
HITS=set('bowloose arrowhit arrowsoil heart anvil squelch chop split land tap crack thump dig step stepstone stepwood stepsnow stepwater hoof landfoot bite parry block splash smash ice zap boom pop shatter blood curse cursehit clink clang soft select dust ouch sheathe bearroar baa spell growl creak'.split())
def cut(a,hit=False):
    # Start where the sound starts, end where it has died away.
    e=env(a);top=e.max();on=np.nonzero(e>top*.018)[0];first=np.nonzero(e>top*(.4 if hit else .045))[0]
    if len(on)==0: return a
    s=max(0,first[0]-(620 if hit else 240));q=min(len(a),on[-1]+2400);a=a[s:q].copy()
    f=min(96,len(a));a[:f]*=np.linspace(0,1,f);k=min(int(.18*SR),len(a)//3);a[-k:]*=np.linspace(1,0,k)**1.5
    return a
def level(a,db):
    # The loudest fifth of a second decides, the way the ear does.
    w=min(len(a),int(.2*SR));r=np.sqrt(mean2(a,w).max()+1e-12);g=10**(db/20)/r
    a=a*g;p=abs(a).max()
    return np.tanh(a/.8)*.8 if p>.7 else a
def slices(a,gap,length,n):
    e=env(a,960);thr=e.max()*.35;out=[];i=0;last=-10**9
    while i<len(e):
        if e[i]>thr and i-last>gap*SR:
            s=max(0,i-600);seg=a[s:s+int(length*SR)]
            if len(seg)>.09*SR: out.append(seg)
            last=i;i+=int(gap*SR)
        else: i+=120
    out.sort(key=lambda x:-abs(x).max());return out[:n]
def mix(name):
    # Several recordings laid over each other: [source, start, gain, speed, low-pass in Hz or 0, time in which it dies to a third].
    out=np.zeros(int(3.2*SR))
    for src,at0,gain,speed,low,fade in S['mixes'][name]:
        a=clips(src)[0];a=np.interp(np.arange(0,len(a)-1,speed),np.arange(len(a)),a)
        if low:
            sp=np.fft.rfft(a);fr=np.fft.rfftfreq(len(a),1/SR);a=np.fft.irfft(sp/np.sqrt(1+(fr/low)**4),len(a))
        a=a/np.sqrt(mean2(a,min(len(a),int(.1*SR))).max()+1e-12)*gain*np.exp(-np.arange(len(a))/SR/fade);k=min(len(a),int(.04*SR));a[-k:]*=np.linspace(1,0,k)
        i=int(at0*SR);n=min(len(a),len(out)-i);out[i:i+n]+=a[:n]
    return out.astype(np.float32)
def clips(src):
    if src[0]=='X': return [mix(src[1:])]
    if src[0]=='Z':
        if src[-2:]!='01': return []
        kind=src[1:-2];r=[]
        z=zipfile.ZipFile(D+'/packs/steps.zip');kind={'stone':('stone','gravel')}.get(kind,kind)
        for n in z.namelist():
            if n.startswith(kind):
                f=os.path.join(T,n);open(f,'wb').write(z.read(n));r+=slices(raw(f),.28,.34,6)
        return r[:6]
    if src=='Hoof': return slices(raw(D+'/fs/175356.mp3'),.09,.16,4)+slices(raw(D+'/fs/479774.mp3'),.16,.2,4)
    p=src.split(':');ss=float(p[1] or 0) if len(p)>1 else 0;t=float(p[2]) if len(p)>2 else None
    f=D+'/fs/'+p[0][1:]+'.mp3' if p[0][0]=='F' else member(*p[0][1:].split('/')) if p[0][0]=='P' else D+'/'+p[0]
    return [raw(f,ss,t)]
def opus(a,rate):
    r=subprocess.run(['ffmpeg','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-c:a','libopus','-b:a',str(rate)+'k','-application','audio','-map_metadata','-1','-fflags','+bitexact','-f','ogg','-'],input=a.astype(np.float32).tobytes(),capture_output=True,check=True);return r.stdout
head={'cues':{},'beds':{},'music':{}};blob=[];pos=0;report=[];pics=[]
def add(b):
    global pos
    blob.append(b);r=[pos,len(b)];pos+=len(b);return r
def cue(kv):
    k,l=kv;out=[]
    for s in l[1:]:
        for a in clips(s):
            a=level(cut(a,k in HITS),-17);sp=abs(np.fft.rfft(a[:SR*2]));fr=np.fft.rfftfreq(min(len(a),SR*2),1/SR);e=env(a)
            out.append((s,a,opus(a,44),(sp*fr).sum()/sp.sum(),np.argmax(e>e.max()*.5)/SR))
    return k,l[0],out
with ThreadPoolExecutor(6) as ex:
    for k,vol,out in ex.map(cue,S['cues'].items()):
        head['cues'][k]=[vol,[add(o[2]) for o in out]]
        for s,a,b,c,on in out: report.append('%-10s %-34s %5.2f s  attack %4.0f ms  tone %5.0f Hz  peak %.2f'%(k,s,len(a)/SR,on*1000,c,abs(a).max()));pics.append((k+' '+s[-14:],a))
def bed(kv):
    k,(s,t)=kv;p=s.split(':');a=raw(D+'/fs/'+p[0][1:]+'.mp3' if s[0]=='F' else D+'/'+p[0],float(p[1]) if len(p)>1 else 0,t)
    e=env(a,SR)[SR//2:-SR//2];return k,a,20*np.log10(e.max()/np.median(e))
with ThreadPoolExecutor(6) as ex:
    for k,a,sw in ex.map(bed,S['beds'].items()):
        a=a*(10**(-23/20)/np.sqrt((a*a).mean()));a=np.tanh(a);head['beds'][k]=[round(len(a)/SR,2),add(opus(a,32))];report.append('bed   %-9s %5.1f s  swing %4.1f dB'%(k,len(a)/SR,sw));pics.append(('bed '+k,a))
    for k,a,sw in ex.map(bed,S['music'].items()):
        a=a*(10**(-20/20)/np.sqrt((a*a).mean()));a=np.tanh(a);n=int(.4*SR);a[:n]*=np.linspace(0,1,n);n=5*SR;a[-n:]*=np.linspace(1,0,n);head['music'][k]=[round(len(a)/SR,2),add(opus(a,36))];report.append('music %-9s %5.1f s'%(k,len(a)/SR))
h=json.dumps(head,separators=(',',':')).encode();open(sys.argv[3],'wb').write(struct.pack('<I',len(h))+h+b''.join(blob))
print('\n'.join(report));print(sum(len(v[1]) for v in head['cues'].values()),'clips',os.path.getsize(sys.argv[3])//1024,'KiB; missing cues:',[k for k,v in head['cues'].items() if not v[1]])
from PIL import Image,ImageDraw
W,H=190,64;C=10;im=Image.new('RGB',(W*C,H*((len(pics)+C-1)//C)),(18,20,24));d=ImageDraw.Draw(im)
for i,(n,a) in enumerate(pics):
    x,y=i%C*W,i//C*H;m=len(a)//(W-6)or 1
    for j in range(W-6):
        s=a[j*m:(j+1)*m]
        if len(s): d.line((x+3+j,y+38-s.max()*24,x+3+j,y+38-s.min()*24),fill=(120,200,160))
    d.text((x+3,y+1),n,fill=(235,235,235))
im.save(sys.argv[4])
