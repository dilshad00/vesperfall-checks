import {Renderer} from '../render'
import {Mesh,MAT} from '../mesh'
import {v,at,UP,add,sub} from '../core'
import {drawPerson,pose} from '../motion'
import {buildBody} from '../body'
import {prop} from '../props'
const r=new Renderer(document.querySelector('canvas'))
r.ready.then(()=>{
 r.configure('balanced')
 const floor=new Mesh().box(v(0,-.15,0),24,.3,24,0x898440,MAT.ground)
 window.inspectFrame=n=>{
  let [role,action='idle',phase=48,side=.41]=n.split('-')
  let time=+phase/100
  let group=role=='group'
  let x=Number(side)
  let p=group?v(.42,1.46,5.15):action=='face'?v(.23,1.66,.66):v(2.45*Math.sin(x),1.46,2.45*Math.cos(x))
  r.begin(p,v(0,group?1.08:action=='face'?1.553:.985,0),group?44:action=='face'?42:51,time)
  r.draw(floor)
  let roles=group?['forester','cook','mason','guard','healer','una','king','sage']:[role]
  let out={}
  for(let [i,k] of roles.entries()){
   let a={x:group?(i-3.5)*.856:0,y:0,z:0,role:k,seed:0,yaw:group?-.42:0,action,start:0,duration:1,focus:v(0,.76,.927)}
   if(action=='hammer')a.focus=v(0,.919,.664)
   if(action=='stir'){a.focus=v(0,.82,.79);r.draw(prop('pot'),at(v(0,.47,.79)))}
   let q=drawPerson(r,a,time,()=>0)
   if(!group)out={tip:q?.tip?.toArray(),errors:q?.errors,hand:q?.hands?.[0].toArray()}
  }
  r.end()
  return {...out,tris:r.tris,calls:r.calls,err:r.gl.getError()}
 }
})
