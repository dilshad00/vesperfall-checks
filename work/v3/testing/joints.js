import {strict as assert} from 'node:assert'
import {buildBody,looks,skinFor} from '../body'
import {pose} from '../motion'
import {v} from '../core'
import {restPose} from '../sculpt'
// Elbows and knees keep their thickness when they bend, and the skin never tears.
let worstThin=9
for(const role of ['wayfarer','mason','lady','guard'])for(const act of ['walk','kneel','toast','practise']){
 const m=buildBody(role,2),a={role,x:0,y:0,z:0,yaw:0,seed:3,gait:act==='walk'?1:0,run:act==='walk'?1:0,stride:.3,speed:act==='walk'?5:0,action:act,duration:2.4,start:0,hp:100},B=pose(a,1.2,()=>0).bones,S=skinFor(a,B,looks[role].build),J=restPose(looks[role].build).bones
 assert.equal(S.length,32);assert.ok(S.every(q=>q.elements.every(Number.isFinite)))
 const at=i=>{const c=m.v[i+10],p=v(m.v[i],m.v[i+1],m.v[i+2]),x=p.clone().applyMatrix4(S[c%32]);return c<32?x:x.lerp(p.applyMatrix4(S[(c/32|0)%32]),(c/1024|0)/15)}
 for(const [A,C] of [[3,4],[6,7],[9,10],[12,13]]){
  // Distance of the skin near the joint from the joint, against the same at rest.
  const j=v().setFromMatrixPosition(J[C]),w=v().setFromMatrixPosition(B[C]);let r=0,n=0,q=0;for(let i=0;i<m.v.length;i+=12){const p=v(m.v[i],m.v[i+1],m.v[i+2]);if(p.distanceTo(j)<.062){r+=p.distanceTo(j);q+=at(i).distanceTo(w);n++}}if(n>8)worstThin=Math.min(worstThin,q/r)
 }
}
console.log('thinnest joint',(worstThin*100).toFixed(0)+'% of its size at rest');assert.ok(worstThin>.86,'a joint collapses');console.log('PASS joints stay round')
