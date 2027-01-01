// Triangle and vertex totals for each source of geometry, without a GPU.
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {v,PI} from '../core'
import {drawWorld} from '../view'
import {treeCrown} from '../wilds'
const crowns=new Map()
for(let kind=0;kind<4;kind++)for(let seed=0;seed<4;seed++)for(let lod=0;lod<(kind===3?5:4);lod++)crowns.set(treeCrown(kind,seed,lod),'tree'+kind+' lod'+lod)
const size={}
for(const [m,n] of crowns)(size[n]??=[]).push(m.i.length/3|0,m.v.length/12|0)
console.log(Object.entries(size).map(([k,a])=>k+' '+a[0]+'t/'+a[1]+'v').join(' | '))
const w=new World();w.s.safe=true
for(const [id,x,z,mount,yaw] of [['pass',0,91,true,PI],['village',.7,11.8,false,PI],['wood',-74,4,false,PI/2]]){
 const r=new SceneFrame();r.p=presets.balanced;r.map=r.p.map;r.quality='balanced';r.cam.aspect=16/9;r.end=()=>{}
 w.p.mount=mount;w.warp(x,z,yaw,.03);drawWorld(w,r)
 const sum={}
 for(const o of r.list){
  const n=crowns.get(o.m)||(o.posed?'actor':o.fog===.73?'house':o.fog===.44?'room':o.fog===.95?'ground':o.fog===1?'grass+props':'other '+o.fog)
  const s=sum[n]??=[0,0,0,0];if(o.show){s[0]++;s[1]+=o.m.i.length/3;s[2]+=o.m.v.length/12}
  if(o.cast)s[3]+=o.caster.i.length/3
 }
 console.log('\n'+id);for(const [k,a] of Object.entries(sum).sort((a,b)=>b[1][2]-a[1][2]).slice(0,11))console.log('  '+k.padEnd(14),a[0]+'x',a[1]+' tris',a[2]+' verts','shadow '+a[3])
}
