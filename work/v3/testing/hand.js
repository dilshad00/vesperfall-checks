import {World} from '../world'
import {pose} from '../motion'
import {v,dist} from '../core'
let w=new World(),worst={},stage={}
for(let i=0;i<60*221;i++){
 w.step(1/60,{},true)
 if(i%4===0)for(let a of w.folk.slice(0,4)){
  if(!a.actionLocked)continue
  let q=pose(a,w.s.time,(x,z)=>w.land.floor(x,z)),f=(w.s.time-a.start)/a.duration
  let e=Math.max(...q.errors),key=a.id+' '+a.action
  if(!worst[key]||worst[key]<e){
    worst[key]=e;stage[key]={err:e.toFixed(3),phase:f.toFixed(3),goal:a.focus&&[dist(a,a.focus).toFixed(2),(a.focus.y-a.y).toFixed(2)],t:w.s.time.toFixed(2),hand:q.hands[0].toArray().map(l=>l.toFixed(2))}
  }
 }
}
for(let [k,o] of Object.entries(stage))if(+o.err>.003)console.log(k,JSON.stringify(o))
