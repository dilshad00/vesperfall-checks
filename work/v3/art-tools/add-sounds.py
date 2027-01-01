"""python add-sounds.py sounds.json source-folder old.bin new.bin sheet.png cue [cue ...]
Adds (or replaces) single cues in a packed file and leaves all others as they are. For when the sources of the
old ones are no longer at hand. Uses the same cutting, levelling and mixing as pack-sounds.py."""
import sys,os
names=sys.argv[6:];old,new,sheet=sys.argv[3:6];code=open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'pack-sounds.py'),encoding='utf8').read()
exec(code[:code.index('with ThreadPoolExecutor(6) as ex:\n    for k,vol,out in ex.map(cue')])
b=open(old,'rb').read();n=struct.unpack('<I',b[:4])[0];head=json.loads(b[4:4+n]);blob=[b[4+n:]];pos=len(blob[0]);pics=[]
for k in names:
    k,vol,out=cue((k,S['cues'][k]));head['cues'][k]=[vol,[add(o[2]) for o in out]]
    for s,a,o,c,on in out: print('%-9s %-12s %5.2f s  attack %4.0f ms  tone %5.0f Hz  peak %.2f'%(k,s,len(a)/SR,on*1000,c,abs(a).max()));pics.append((k+' '+s,a))
# Loops without a seam: [seconds, steady layers [source, gain, speed, low-pass], blows [source, gain, speed, low-pass, dies in, times a second]].
def loop(name):
    P,steady,blows=S['loops'][name];n=int(P*SR);x=int(.35*SR);out=np.zeros(n);rnd=np.random.RandomState(len(name)*7)
    def prep(src,speed,low):
        a=clips(src)[0];a=np.interp(np.arange(0,len(a)-1,speed),np.arange(len(a)),a)
        if low:
            sp=np.fft.rfft(a);fr=np.fft.rfftfreq(len(a),1/SR);a=np.fft.irfft(sp/np.sqrt(1+(fr/low)**4),len(a))
        return a/np.sqrt((a*a).mean()+1e-12)
    for src,gain,speed,low in steady:
        a=prep(src,speed,low);e=env(a,4800);a=a*np.clip(np.median(e)/np.maximum(e,1e-3),.4,2.2);up=np.sin(np.linspace(0,np.pi/2,x));at0=0
        while at0<n:
            b=a.copy();b[:x]*=up;b[-x:]*=up[::-1];i=(at0+np.arange(len(b)))%n
            if at0+len(b)-x>n+x and at0>0: b=b[:max(2*x,n-at0+x)];b[-x:]*=up[::-1];i=i[:len(b)]
            np.add.at(out,i,b*gain);at0+=len(b)-x
            if len(a)>=n+x: break
        if len(a)>=n+x:
            out-=0
    for src,gain,speed,low,die,rate in blows:
        a=prep(src,speed,low);a=a[:int(.7*SR)]*np.exp(-np.arange(min(len(a),int(.7*SR)))/SR/die);a/=abs(a).max()+1e-9;t=0
        while t<P:
            i=(int(t*SR)+np.arange(len(a)))%n;np.add.at(out,i,a*gain*3.2*(.55+.6*rnd.rand()));t+=(.45+1.1*rnd.rand())/rate
    out*=10**(-19/20)/np.sqrt((out*out).mean());out=np.tanh(out/.85)*.85;return np.concatenate([out,out[:int(.5*SR)]]).astype(np.float32),P
for k in S.get('loops',{}):
    a,P=loop(k);head.setdefault('loops',{})[k]=[P,add(opus(a,56))];e=env(a,4800);print('loop %-9s %.1f s  steadiness %.1f dB'%(k,P,20*np.log10(e.max()/np.median(e))));pics.append(('loop '+k,a))
h=json.dumps(head,separators=(',',':')).encode();open(new,'wb').write(struct.pack('<I',len(h))+h+b''.join(blob));print(len(b)//1024,'->',os.path.getsize(new)//1024,'KiB')
from PIL import Image,ImageDraw
W,H=1100,150;im=Image.new('RGB',(W,H*len(pics)),(18,20,24));d=ImageDraw.Draw(im)
for i,(t,a) in enumerate(pics):
    F=np.abs(np.array([np.fft.rfft(a[j:j+1024]*np.hanning(1024)) for j in range(0,max(1,len(a)-1024),max(1,(len(a)-1024)//W))]))[:W,:220]
    v=np.clip(20*np.log10(F/F.max()+1e-5)/60+1,0,1);P=np.uint8(255*v.T[::-1]);im.paste(Image.fromarray(P).resize((v.shape[0],H-16)).convert('RGB'),(0,i*H+16));d.text((4,i*H+2),t+'  %.2f s'%(len(a)/SR),fill=(255,220,120))
im.save(sheet)
