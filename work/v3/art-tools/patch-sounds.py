"""python patch-sounds.py sounds.json source-folder sounds.bin cue...
Builds only the named cues anew and puts them into the packed file. The other recordings stay as they are.
The mp3 files of these cues must lie in source-folder/fs."""
import json,struct,sys
src=open(__file__.replace('patch-sounds','pack-sounds'),encoding='utf8').read().split("head={'cues'")[0]
out,names=sys.argv[3],sys.argv[4:];exec(src)
blob=open(out,'rb').read();n=struct.unpack('<I',blob[:4])[0];head=json.loads(blob[4:4+n]);body=bytearray(blob[4+n:])
code=open(__file__.replace('patch-sounds','pack-sounds'),encoding='utf8').read();i=code.index('def cue(kv)');exec(code[i:code.index('with ThreadPoolExecutor',i)])
for k in names:
    _,vol,takes=cue((k,S['cues'][k]));l=[]
    for t in takes: l.append([len(body),len(t[2])]);body+=t[2];print(k,t[0],'%.2f s'%(len(t[1])/SR),'attack %.0f ms'%(t[4]*1000),'tone %.0f Hz'%t[3])
    head['cues'][k]=[vol,l]
# Leave out what nobody uses any more.
new=bytearray()
def move(r):
    a=len(new);new.extend(body[r[0]:r[0]+r[1]]);return [a,r[1]]
for v in head['cues'].values(): v[1]=[move(r) for r in v[1]]
for t in ('beds','music'):
    for v in head[t].values(): v[1]=move(v[1])
h=json.dumps(head,separators=(',',':')).encode();open(out,'wb').write(struct.pack('<I',len(h))+h+bytes(new));print(len(blob)//1024,'>',(len(new)+len(h))//1024,'KiB')
