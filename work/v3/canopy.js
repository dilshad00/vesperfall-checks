import {v,at,smooth,hypot,sin,cos,max,min,PI,floor} from './core'
import {Mesh} from './mesh'
import {VIEWS,TILT} from './album'
import {treeCrown} from './wilds'
import {snowAt} from './places'
import {green} from './greens'
// Distant trees are photographs of the near ones. Each kind stands in for its
// portrait twice, from four heights between the ground and straight above, and
// a far tree is then a single card that shows the two nearest pictures.
export const kindsShown=[0,1,3,4,5,6,7,8],SEEDS=2
const frames=new Map()
// The ball that holds a tree of size 1: height of its middle, and its radius.
export function frameOf(kind,seed){
 const id=kind+'/'+seed+(green.leaves?'L':'');let f=frames.get(id);if(f)return f
 const V=treeCrown(kind,seed,1).v;let lo=1e9,hi=-1e9,R=0,W=0
 for(let i=1;i<V.length;i+=12){lo=min(lo,V[i]);hi=max(hi,V[i])}
 const mid=(max(lo,0)+hi)/2;for(let i=0;i<V.length;i+=12)R=max(R,hypot(V[i],V[i+1]-mid,V[i+2])),W=max(W,hypot(V[i],V[i+2]))
 frames.set(id,f={mid,R:R*1.02,W:min(1,W/R)});return f
}
export function* portraits(){
 for(const [k,kind] of kindsShown.entries())for(let s=0;s<SEEDS;s++)for(let e=0;e<VIEWS;e++){
  const cell=(k*SEEDS+s)*VIEWS+e,{mid,R}=frameOf(kind,s),a=e*TILT,D=30,turn=.7+s*2.1
  yield {cell,mesh:treeCrown(kind,s,0),eye:v(sin(turn)*cos(a)*D,mid+sin(a)*D,cos(turn)*cos(a)*D),mid:v(0,mid,0),fov:360/PI*Math.asin(R/D)}
 }
}
// Four corners per tree. Position is the foot; the rest rides in the other slots.
export function card(m,o){
 const seed=o.seed%SEEDS,k=max(0,kindsShown.indexOf(o.kind)),{mid,R,W}=frameOf(kindsShown[k],seed),row=(k*SEEDS+seed)*VIEWS,snow=o.z<-62&&o.x<-4?snowAt(o.x,o.z)*smooth(26,31,o.y):0,j=m.count
 const p=v(o.x,o.y+mid*o.size,o.z),tone=.88+.24*((o.seed*.37+o.rotation)%1)
 for(const [x,y] of [[-1,-1],[1,-1],[1,1],[-1,1]])m.vertex(p,v(x*W,y,R*o.size),[row,tone,snow],0,1,0)
 m.i.push(j,j+1,j+2,j,j+2,j+3);m.cards=true
}
