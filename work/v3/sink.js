import {at,mul,Matrix4} from './core'
// While a building is modelled, its loose furniture is noted here instead of
// being baked into the walls. things.js turns each note into a physical body.
let sink=null
export function gather(fn){const old=sink;sink=[];try{const mesh=fn();mesh.things=sink;return mesh}finally{sink=old}}
export function fixed(fn){const old=sink;sink=null;try{return fn()}finally{sink=old}}
export function drop(m,key,p,yaw=0,s=1,rx=0,rz=0){
 if(!sink)return false
 const local=at(p,yaw,rx,rz);sink.push({key,s,mat:m.matrix?mul(m.matrix,local):new Matrix4().copy(local)});return true
}
