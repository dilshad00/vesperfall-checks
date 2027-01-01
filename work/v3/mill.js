import {v,min,floor,Quaternion} from './core'
import {Loose,makeBody} from './physics'
import {Space} from './space'
// The wreckage of houses flies on a core of its own. This is what runs there: the very same
// bodies and the very same solver as in the game (physics.js), on a copy of the ground and of
// the walls round about. It knows nothing of the rest of the world.
// millhand.js is the side of the game. In a test both can live on one thread.
//   in   {upto, reset, add:[…], drop:[h…], kick:[[h,dvx,dvy,dvz,dwx,dwy,dwz]…], tiles:[[key,heights]…], walls:[…]}
//   out  [{step, n, state:Float32Array(n*STRIDE), hits:[…]}…]
export const TILE=8,GRID=17,STRIDE=15,SLEEP=1,TOUCH=2
export const tileKey=(x,z)=>floor(x/TILE)*4096+floor(z/TILE)
class Yard extends Loose{
 settle(){}
 unwall(){}
 wake(b,c=null){
  // Furniture is only a copy here. The game itself sets the true one in motion.
  // Only a true blow does: a piece that merely lies jammed in it would wake it for ever.
  if(b.solid){if(c&&!b.told&&c.in<-.3&&c.j*b.im>.05){b.told=true;const s=c.o===b?-1:1,k=min(3,c.j*b.im)*s;this.hits.push([-1,b.h,-1,0,c.nx*k,c.ny*k,c.nz*k])}return}
  super.wake(b)
 }
}
export class Mill{
 constructor(){this.clear()}
 clear(){
  this.step=null;this.tiles=new Map();this.byHand=new Map()
  const at=(x,z)=>{const t=this.tiles.get(tileKey(x,z));if(!t)return -1e3;const u=x/TILE*(GRID-1),q=z/TILE*(GRID-1),i=floor(u),j=floor(q),a=i-floor(x/TILE)*(GRID-1),b=j-floor(z/TILE)*(GRID-1),f=u-i,g=q-j,o=b*GRID+a;return (t[o]*(1-f)+t[o+1]*f)*(1-g)+(t[o+GRID]*(1-f)+t[o+GRID+1]*f)*g}
  const w=this.w={s:{time:0,zone:1},p:{x:1e6,z:1e6},town:{boxes:[],revision:0},wilds:{trees:new Map(),rocks:[],revision:0},land:{floor:at,deck:()=>null,slope:(x,z)=>{const e=.25,h=at(x,z);if(h<-900)return v(0,1,0);return v(at(x-e,z)-at(x+e,z),2*e,at(x,z-e)-at(x,z+e)).normalize()}}}
  w.space=new Space(w);const l=this.l=w.loose=new Yard(w);l.hits=[];l.onHit=(c,s)=>l.hits.push([c.a.h,c.o?c.o.h:-1,c.wall?c.wall.n:-1,s,c.nx,c.ny,c.nz])
 }
 run(m){
  if(m.reset)this.clear();const l=this.l,w=this.w,ahead=this.step==null?0:this.step-m.now;this.step??=m.now
  for(const [k,t] of m.tiles||[])this.tiles.set(k,t)
  if(m.walls){w.town.boxes=m.walls;m.walls.forEach((b,n)=>b.n=n);w.town.revision++}
  w.space.rebuild()
  for(const h of m.drop||[]){const b=this.byHand.get(h);if(b){this.byHand.delete(h);l.remove(b)}}
  for(const a of m.add||[]){
   const b=makeBody('',a.spec,v(...a.c),new Quaternion(...a.q));[b.vx,b.vy,b.vz,b.wx,b.wy,b.wz]=a.v;b.h=a.h;b.lite=!a.solid;b.solid=a.solid;b.sleep=!!a.solid;b.age=a.age||0;b.moved=true;this.byHand.set(a.h,b);l.add(b,a.h)
   // The clock here runs a few steps ahead of the game: what is new catches up at once.
   if(!a.solid)for(let i=0;i<ahead;i++)if(!b.gone&&!b.sleep)l.sub([b],1/60)
  }
  for(const [h,x,y,z,a,b,c] of m.kick||[]){const o=this.byHand.get(h);if(!o||o.solid)continue;l.wake(o);o.vx+=x;o.vy+=y;o.vz+=z;o.wx+=a;o.wy+=b;o.wz+=c;o.age=min(o.age,.5)}
  // A mere question how it lies: it wakes nothing.
  let asked=(m.ask||[]).map(h=>this.byHand.get(h)).filter(o=>o&&!o.solid)
  const out=[]
  while(this.step<m.upto){
   this.step++;w.s.time+=1/60;const was=(l.live||[]).filter(b=>!b.sleep);l.step(1/60)
   const list=new Set([...was,...asked]);asked=[];for(const b of l.live||[])list.add(b);const state=new Float32Array(list.size*STRIDE);let i=0
   for(const b of list){if(b.solid)continue;state.set([b.h,b.c.x,b.c.y,b.c.z,b.q.x,b.q.y,b.q.z,b.q.w,b.vx,b.vy,b.vz,b.wx,b.wy,b.wz,(b.gone||b.sleep?SLEEP:0)+(b.touched?TOUCH:0)],i);i+=STRIDE}
   out.push({step:this.step,n:i/STRIDE,state,hits:l.hits});l.hits=[]
  }
  return out
 }
}
