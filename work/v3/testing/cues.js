import {World} from '../world'
const w=new World()
w.p.mount=false;w.warp(.7,11.8)
w.s.safe=true
let last={}
for(let i=0;i<=60*280;i++){
 w.step(1/60,{},true)
 for (let a of w.folk.slice(0,4)){
  let key=a.action+' '+a.task
  if(last[a.id]===key)continue
  last[a.id]=key
  if(i/60<28&&a.id=='vale'||i/60<28&&a.id==='orr'&&['haul','buck'].includes(a.action)||a.action==='hoist')console.log((i/60).toFixed(2),a.id,a.action,...[a.x,a.z,a.yaw].map(n=>n.toFixed(2)),a.focus?[a.focus.x.toFixed(2),a.focus.y.toFixed(2),a.focus.z.toFixed(2)].join(','):'',a.task)
 }
}
console.log('Built',w.s.lodge)
