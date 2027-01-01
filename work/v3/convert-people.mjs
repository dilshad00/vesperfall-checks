// Turns the CC0 Quaternius base characters into art/people.bin.
// Run from work/v3: node convert-people.mjs "<folder with the glTF files>"
import fs from 'node:fs'
import path from 'node:path'
import {Matrix4,Vector3,Quaternion} from 'three'
const dir=process.argv[2],V=(x,y,z)=>new Vector3(x,y,z)
const sizes={5120:1,5121:1,5123:2,5125:4,5126:4},kinds={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16},types={5120:Int8Array,5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}
function load(name){
 const g=JSON.parse(fs.readFileSync(path.join(dir,name+'.gltf'))),bins=g.buffers.map(b=>fs.readFileSync(path.join(dir,decodeURIComponent(b.uri))))
 const read=i=>{
  const a=g.accessors[i],b=g.bufferViews[a.bufferView],n=kinds[a.type],s=sizes[a.componentType],raw=bins[b.buffer],stride=b.byteStride||n*s,out=new Float64Array(a.count*n),view=new DataView(raw.buffer,raw.byteOffset)
  const get={5120:'getInt8',5121:'getUint8',5123:'getUint16',5125:'getUint32',5126:'getFloat32'}[a.componentType],scale=a.normalized?{5120:127,5121:255,5123:65535}[a.componentType]:1
  for(let k=0;k<a.count;k++)for(let j=0;j<n;j++)out[k*n+j]=view[get]((b.byteOffset||0)+(a.byteOffset||0)+k*stride+j*s,true)/scale
  return out
 }
 const world=new Map(),walk=(i,m)=>{const n=g.nodes[i],l=n.matrix?new Matrix4().fromArray(n.matrix):new Matrix4().compose(V(...(n.translation||[0,0,0])),new Quaternion(...(n.rotation||[0,0,0,1])),V(...(n.scale||[1,1,1])));const w=m.clone().multiply(l);world.set(i,w);for(const c of n.children||[])walk(c,w)}
 for(const r of g.scenes[0].nodes)walk(r,new Matrix4())
 const parts=[]
 g.nodes.forEach((n,i)=>{if(n.mesh==null)return;for(const p of g.meshes[n.mesh].primitives)parts.push({name:g.materials[p.material].name,world:world.get(i),skin:n.skin,pos:read(p.attributes.POSITION),nor:read(p.attributes.NORMAL),uv:read(p.attributes.TEXCOORD_0),idx:read(p.indices),j:p.attributes.JOINTS_0!=null&&read(p.attributes.JOINTS_0),w:p.attributes.WEIGHTS_0!=null&&read(p.attributes.WEIGHTS_0)})})
 return {g,read,parts,world}
}
// Our bones: 0 pelvis, 1 chest, 2 head, 3-5 right arm, 6-8 left arm, 9-11
// right leg, 12-14 left leg, 24/25 collarbones. 28 is the neck, 29 the waist.
function boneOf(n){
 const L=n.endsWith('_l');n=n.replace(/_[lr]$/,'')
 if(n==='pelvis'||n==='root')return 0;if(n==='spine_01')return 29;if(n.startsWith('spine'))return 1;if(n==='neck_01')return 28;if(n==='Head')return 2
 if(n==='clavicle')return L?25:24;if(n==='upperarm')return L?6:3;if(n==='lowerarm')return L?7:4
 if(n==='thigh')return L?12:9;if(n==='calf')return L?13:10;if(n==='foot'||n.startsWith('ball'))return L?14:11
 return L?8:5
}
const chunks=[],index={}
const put=(name,array)=>{const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength),at=chunks.reduce((n,c)=>n+c.length,0),pad=(4-at%4)%4;if(pad)chunks.push(Buffer.alloc(pad));index[name]=[at+pad,array.length,array.constructor.name];chunks.push(b)}
function store(name,pos,nor,uv,idx,bones){
 const n=pos.length/3,lo=[9,9,9],hi=[-9,-9,-9];for(let i=0;i<n*3;i++){lo[i%3]=Math.min(lo[i%3],pos[i]);hi[i%3]=Math.max(hi[i%3],pos[i])}
 put(name+'.p',Uint16Array.from(pos,(x,i)=>Math.round((x-lo[i%3])/(hi[i%3]-lo[i%3])*65535)))
 put(name+'.n',Int8Array.from(nor,x=>Math.round(Math.max(-1,Math.min(1,x))*127)))
 put(name+'.u',Uint16Array.from(uv,x=>Math.round(Math.max(0,Math.min(1,x))*65535)));put(name+'.i',Uint16Array.from(idx))
 if(bones)put(name+'.b',Uint8Array.from(bones))
 index[name]={lo,hi,n}
}
for(const [key,file] of [['male','Superhero_Male_FullBody'],['female','Superhero_Female_FullBody']]){
 const {g,read,parts}=load(file),skin=g.skins[0],names=skin.joints.map(i=>g.nodes[i].name),ib=read(skin.inverseBindMatrices)
 const bind=names.map((_,k)=>new Matrix4().fromArray(ib.slice(k*16,k*16+16)).invert()),parent=names.map((_,k)=>{const node=skin.joints[k],p=g.nodes.findIndex(n=>n.children?.includes(node));return skin.joints.indexOf(p)})
 // Close the hand around a grip. The palm faces the ground in the bind pose.
 const curl=k=>{
 const posed=bind.map(m=>m.clone()),order=names.map((_,k)=>k).sort((a,b)=>{const d=k=>{let n=0;while((k=parent[k])>=0)n++;return n};return d(a)-d(b)})
 for(const q of order){
  if(parent[q]>=0)posed[q]=posed[parent[q]].clone().multiply(bind[parent[q]].clone().invert()).multiply(bind[q])
  const f=/^(index|middle|ring|pinky|thumb)_0([123])_([lr])$/.exec(names[q]);if(!f)continue
  const child=names.findIndex((n,i)=>parent[i]===q),o=V().setFromMatrixPosition(posed[q]),d=V().setFromMatrixPosition(posed[child>=0?child:q])
  // Follow the bone's own next joint in the updated pose.
  const next=child>=0?posed[q].clone().multiply(bind[q].clone().invert()).multiply(bind[child]):posed[q];d.setFromMatrixPosition(next).sub(o).normalize()
  const side=f[3]==='l'?1:-1,palm=V(0,-1,0),thumb=f[1]==='thumb'
  const axis=thumb?V(side*.25,-.35,-1).cross(d).negate().normalize():V().crossVectors(d,palm).normalize()
  if(axis.lengthSq()<.5)axis.set(0,0,-side)
  const angle=thumb?[.32,.38,.3][f[2]-1]*(k<1?.35:1):[.86,1.12,.7][f[2]-1]*(k<1?k*{index:.8,middle:1,ring:1.18,pinky:1.34}[f[1]]:1)
  const turn=new Matrix4().makeRotationAxis(thumb?axis:V(0,0,-side),angle)
  posed[q]=new Matrix4().makeTranslation(o.x,o.y,o.z).multiply(turn).multiply(new Matrix4().makeTranslation(-o.x,-o.y,-o.z)).multiply(posed[q])
 }
 return bind.map((m,k)=>posed[k].clone().multiply(m.clone().invert()))
 }
 // A fist for holding things, and a loose hand for everything else.
 const move=curl(1),easy=curl(.3),at=n=>V().setFromMatrixPosition(bind[names.indexOf(n)]).toArray()
 index[key+'.joints']=Object.fromEntries(['pelvis','spine_01','spine_03','neck_01','Head','clavicle_l','upperarm_l','lowerarm_l','hand_l','thigh_l','calf_l','foot_l','ball_l'].map(n=>[n,at(n)]))
 for(const part of parts){
  const kind=part.name.includes('Eyes')?'eyes':part.name.includes('Hair')?'brows':'skin',n=part.pos.length/3,pos=[],nor=[],bones=[],open=[],openAt=[]
  for(let i=0;i<n;i++){
   const e=V(),p=V(),q=V(),a=V(...part.pos.slice(i*3,i*3+3)),b=V(...part.nor.slice(i*3,i*3+3)),sum=new Map()
   for(let k=0;k<4;k++){const w=part.w[i*4+k],j=part.j[i*4+k];if(!w)continue;p.addScaledVector(a.clone().applyMatrix4(move[j]),w);e.addScaledVector(a.clone().applyMatrix4(easy[j]),w);q.addScaledVector(b.clone().transformDirection(move[j]),w);const o=boneOf(names[j]);sum.set(o,(sum.get(o)||0)+w)}
   pos.push(...p.toArray());nor.push(...q.normalize().toArray());if(p.distanceTo(e)>1e-4){open.push(i);openAt.push(...e.toArray().map(x=>Math.round(x*18000)))}
   const two=[...sum].sort((x,y)=>y[1]-x[1]).slice(0,3),t=two.reduce((s,x)=>s+x[1],0);for(let k=0;k<3;k++)bones.push(two[k]?two[k][0]:255,two[k]?Math.round(two[k][1]/t*255):0)
  }
  store(key+'.'+kind,pos,nor,part.uv,part.idx,bones)
  if(kind==='skin'){put(key+'.open.i',Uint16Array.from(open));put(key+'.open.p',Int16Array.from(openAt));console.log(key,'open hand',open.length)}
 }
}
for(const [name,file] of [['long','Hair_Long'],['parted','Hair_SimpleParted'],['buns','Hair_Buns'],['buzz','Hair_Buzzed'],['buzzF','Hair_BuzzedFemale'],['beard','Hair_Beard']]){
 const {parts}=load(file),part=parts[0],pos=[],nor=[]
 for(let i=0;i<part.pos.length/3;i++){pos.push(...V(...part.pos.slice(i*3,i*3+3)).applyMatrix4(part.world).toArray());nor.push(...V(...part.nor.slice(i*3,i*3+3)).transformDirection(part.world).toArray())}
 store(name,pos,nor,part.uv,part.idx);index[name].sheet=part.name.endsWith('1')?1:2
}
// The traveller's own hand, seen from behind the eyes: left hand and forearm of
// the male base, in its bind pose, with one bone per finger joint.
{
 const {g,read,parts}=load('Superhero_Male_FullBody'),skin=g.skins[0],names=skin.joints.map(i=>g.nodes[i].name),ib=read(skin.inverseBindMatrices)
 const bind=names.map((_,k)=>new Matrix4().fromArray(ib.slice(k*16,k*16+16)).invert()),at=n=>V().setFromMatrixPosition(bind[names.indexOf(n)])
 const list=['lowerarm_l','hand_l',...['thumb','index','middle','ring','pinky'].flatMap(f=>[1,2,3].map(j=>f+'_0'+j+'_l'))],idOf=n=>list.indexOf(n.replace(/_leaf|_end|_04/,'_03'))
 const part=parts.find(p=>!p.name.includes('Eyes')&&!p.name.includes('Hair')),wrist=at('hand_l'),elbow=at('lowerarm_l'),n=part.pos.length/3,ok=new Int32Array(n).fill(-1),pos=[],nor=[],uv=[],bones=[]
 for(let i=0;i<n;i++){
  const p=V(...part.pos.slice(i*3,i*3+3)),sum=new Map();let mine=0
  for(let k=0;k<4;k++){const w=part.w[i*4+k];if(!w)continue;const nm=names[part.j[i*4+k]],b=idOf(nm);if(b>=0){mine+=w;sum.set(b,(sum.get(b)||0)+w)}}
  if(mine<.5||p.x<elbow.x+(wrist.x-elbow.x)*.5)continue
  ok[i]=pos.length/3;pos.push(p.x-wrist.x,p.y-wrist.y,p.z-wrist.z);nor.push(...part.nor.slice(i*3,i*3+3));uv.push(...part.uv.slice(i*2,i*2+2))
  const two=[...sum].sort((x,y)=>y[1]-x[1]).slice(0,3),t=two.reduce((s,x)=>s+x[1],0);for(let k=0;k<3;k++)bones.push(two[k]?two[k][0]:255,two[k]?Math.round(two[k][1]/t*255):0)
 }
 const idx=[];for(let t=0;t<part.idx.length;t+=3){const q=[0,1,2].map(k=>ok[part.idx[t+k]]);if(q.every(x=>x>=0))idx.push(...q)}
 store('hand',pos,nor,uv,idx,bones);index['hand.joints']=list.map(n=>at(n).sub(wrist).toArray().map(x=>+x.toFixed(5)))
 console.log('hand',pos.length/3,'vertices',idx.length/3,'triangles');console.log(list.map((n,i)=>n+' '+index['hand.joints'][i].map(x=>x.toFixed(3))).join('\n'))
}
const head=Buffer.from(JSON.stringify(index)),size=Buffer.alloc(4);size.writeUInt32LE(head.length)
const lead=Buffer.concat([size,head]),pad=Buffer.alloc((4-lead.length%4)%4)
fs.writeFileSync('../art/people.bin',Buffer.concat([lead,pad,...chunks]))
console.log('people.bin',fs.statSync('../art/people.bin').size,'bytes');for(const [k,x] of Object.entries(index))if(x.lo)console.log(k,x.n,x.lo.map(q=>q.toFixed(3)).join(),x.hi.map(q=>q.toFixed(3)).join());console.log(JSON.stringify(index['male.joints']),'\n',JSON.stringify(index['female.joints']))
