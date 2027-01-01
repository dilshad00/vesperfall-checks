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
h=json.dumps(head,separators=(',',':')).encode();open(new,'wb').write(struct.pack('<I',len(h))+h+b''.join(blob));print(len(b)//1024,'->',os.path.getsize(new)//1024,'KiB')
from PIL import Image,ImageDraw
W,H=1100,150;im=Image.new('RGB',(W,H*len(pics)),(18,20,24));d=ImageDraw.Draw(im)
for i,(t,a) in enumerate(pics):
    F=np.abs(np.array([np.fft.rfft(a[j:j+1024]*np.hanning(1024)) for j in range(0,max(1,len(a)-1024),max(1,(len(a)-1024)//W))]))[:W,:220]
    v=np.clip(20*np.log10(F/F.max()+1e-5)/60+1,0,1);P=np.uint8(255*v.T[::-1]);im.paste(Image.fromarray(P).resize((v.shape[0],H-16)).convert('RGB'),(0,i*H+16));d.text((4,i*H+2),t+'  %.2f s'%(len(a)/SR),fill=(255,220,120))
im.save(sheet)
