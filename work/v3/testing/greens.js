// The lush way of growing (greens.js) beside the old one: size, sound numbers, the same boughs, and that nothing old changed.
import {treeCrown,limbMesh} from '../wilds'
import {shrub} from '../flora'
import {green} from '../greens'
import {MAT} from '../mesh'
let bad=0;const say=(ok,...t)=>{if(!ok)bad++;console.log(ok?'ok  ':'FAIL',...t)}
const box=m=>{let lo=[9e9,9e9,9e9],hi=[-9e9,-9e9,-9e9];for(let i=0;i<m.v.length;i+=12)for(let k=0;k<3;k++){lo[k]=Math.min(lo[k],m.v[i+k]);hi[k]=Math.max(hi[k],m.v[i+k])}return [...lo,...hi]}
const sound=m=>{for(const x of m.v)if(!Number.isFinite(x))return false;const n=m.v.length/12;for(const i of m.i)if(i>=n)return false;return true}
const names=['pine','oak','','forest oak','birch','willow','apple','beech','rowan']
for(const kind of [0,1,3,4,5,6,7,8]){const line=[]
 for(let lod=0;lod<(kind===3?5:4);lod++)for(let seed=0;seed<4;seed++){
  green.leaves=false;const a=treeCrown(kind,seed,lod);green.leaves=true;const t=performance.now(),b=treeCrown(kind,seed,lod),ms=performance.now()-t
  if(!kind){if(a!==b)say(false,'the pine is not the old one');if(!seed)line.push('as before');continue}
  if(!sound(b))say(false,names[kind],lod,seed,'broken numbers');const A=box(a),B=box(b);for(let k=0;k<6;k++)if(Math.abs(A[k]-B[k])>1.9)say(false,names[kind],lod,seed,'other size',A.map(x=>x.toFixed(1))+' | '+B.map(x=>x.toFixed(1)))
  if(b.shade===b||b.shade.v.some((x,i)=>i%12===9&&x===MAT.frond))say(false,names[kind],'shadow is not the plain crown')
  if(!seed)line.push(a.i.length/3+'>'+b.i.length/3+' ('+ms.toFixed(0)+' ms)')}
 say(true,names[kind],line.join('  '))}
for(const k of ['hazel','berry','rose','fern','elder']){const a=shrub(k,0),b=shrub(k,0,true);say(sound(a)&&sound(b),k,a.i.length/3,b.i.length/3)}
for(const k of [0,1,3,4])say(sound(limbMesh(k,1))&&limbMesh(k,1)!==limbMesh(k,1).shade,'bough',k,limbMesh(k,1).i.length/3)
if(bad)throw Error(bad+' wrong')
