// What the orders to the graphics chip are made of, without a chip: how often the same model comes, and what stands alone.
import {SceneFrame,presets} from '../render'
import {World} from '../world'
import {v,PI} from '../core'
import {drawWorld} from '../view'
const w=new World();w.s.safe=true
for(const [id,x,z,yaw] of [['farm',70,14,0],['village',.7,11.8,PI],['wood',-74,4,PI/2],['pass',0,91,PI]]){
 const r=new SceneFrame();r.p=presets.fine;r.map=r.p.map;r.quality='fine';r.cam.aspect=2.23;r.end=()=>{}
 w.p.mount=false;w.p.view=1;w.warp(x,z,yaw,.03);for(let i=0;i<20;i++)w.step(1/60);drawWorld(w,r);drawWorld(w,r)
 const sort=o=>o.posed?'people':o.overlay?'hands':o.m.live?'cloth':o.fog===1.17?'tree near':o.m.cards||o.fog===1.18?'tree far':o.fog===.73?'house':o.fog===.44?'room':o.fog===.95?'ground':o.fog===.96?'land far':o.fog===1.01?'grass far':o.fog===1?(o.model?'things':'grass, stones'):'other '+o.fog
 const k={},same=new Map();for(const o of r.list){if(!o.show)continue;const s=sort(o),q=k[s]??={n:0,meshes:new Set(),tris:0,small:0};q.n++;q.meshes.add(o.m);q.tris+=o.m.i.length/3;if(o.m.i.length<900)q.small++}
 const cast=r.list.filter(o=>o.cast).length
 console.log(id,'shown',r.list.filter(o=>o.show).length,'cast',cast,'vapour',r.vapors.length,'stands',r.stands.length);for(const [s,q] of Object.entries(k).sort((a,b)=>b[1].n-a[1].n))console.log('   ',s.padEnd(14),q.n,'orders of',q.meshes.size,'models,',Math.round(q.tris),'triangles, small',q.small)
}
