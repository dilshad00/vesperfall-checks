import {v,at,hypot} from './core'
import {station,hasStation} from './gear'
import {tasks} from './work'
import {posts} from './citizens'
// What stands where people work: anvils, benches, tubs. The lasting ones belong
// to the rounds in citizens.js, the others come and go with whoever needs them.
let fixed=null
const lasting=()=>fixed??=Object.values(posts).flatMap(l=>l.filter(q=>hasStation(tasks[q[3]]?.at)).map(q=>({x:q[0],z:q[1],yaw:q[2],kind:tasks[q[3]].at})))
export const forget=()=>fixed=null
export function drawStations(w,r){
 if(w.s.zone)return
 const eye=r.cam.position,put=q=>{const d=hypot(q.x-eye.x,q.z-eye.z);if(d>46)return;const y=w.land.floor(q.x,q.z),c=v(q.x+Math.sin(q.yaw)*.6,y+.6,q.z+Math.cos(q.yaw)*.6);r.draw(station(q.kind),at(v(q.x,y,q.z),q.yaw),c,1.6,1)}
 for(const q of lasting())put(q);for(const q of w.spots||[])if(!(q.until<w.s.time))put(q)
}
