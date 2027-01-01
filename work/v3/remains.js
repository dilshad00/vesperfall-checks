import {v,at,mul,xf,add,min,max,abs,clamp,smooth,hypot,sin,cos,PI,Matrix4} from './core'
import {pose} from './motion'
import {jointsOf} from './impact'
import {looks,drawDead,skinFor} from './body'
import {rotOf,growOf,hoursDead,gameHours} from './decay'
import {YARDS,spot,DEEP,trench} from './graveyard'
import {C,settleOn} from './dirt'
import {isChild,person} from './kin'
// Who was buried lies in the grave, on the back, head to the stone, and goes
// the way of all flesh there. The earth hides them. Dig, and they come to
// light; a hand or the Grasp spell lifts them out, and they are a body again.
const get=(s,id)=>s.actors.find(a=>a.id===id)
const beds=new Map()
export const levelOf=(w,g)=>{const f=YARDS[g.yard],k=spot(g.yard,g.slot);return !f||f.bare||!(f.pad||f.stage>=3)?w.land.base(k.x,k.z):f.y}
// The bones of somebody lying in a grave, in the world.
export function bedOf(w,g){
 const a=get(w.s,g.id);if(!a)return null;const k=spot(g.yard,g.slot),y=levelOf(w,g)-(YARDS[g.yard]?.bare?.78:DEEP)+.24,key=g.id+','+k.x+','+k.z+','+y.toFixed(2);let b=beds.get(key);if(b)return b
 const still={role:a.role,seed:a.seed,x:0,y:0,z:0,yaw:0,size:a.size,gait:0,stride:0,run:0,speed:0,hp:0,action:'idle',still:1,bare:a.bare},P=pose(still,3,()=>0).bones,z=a.size||1
 const lay=mul(at(v(k.x,y,k.z+.86*z),0),at(v(),0,-PI/2)),bones=P.map(m=>mul(lay,m));b={bones,joints:jointsOf(bones),y};if(beds.size>80)beds.clear();beds.set(key,b);return b
}
// How much of the body the earth has given back, 0 to 1.
export function shown(w,g){
 if(g.empty)return 0;const k=spot(g.yard,g.slot);if(w.land.dirt.delta(k.x,k.z)>-.2&&w.land.dirt.delta(k.x,k.z-.6)>-.2&&w.land.dirt.delta(k.x,k.z+.6)>-.2)return 0
 const b=bedOf(w,g);if(!b)return 0;let n=0;for(const p of b.joints)if(w.land.ground(p.x,p.z)<p.y+.07)n++;return n/b.joints.length
}
// Looking into an open grave.
export function aimGrave(w,eye,d,far){
 let best=null,len=far;for(const g of w.s.graves||[]){if(g.empty)continue;const k=spot(g.yard,g.slot);if(hypot(k.x-eye.x,k.z-eye.z)>far+1.4||!(shown(w,g)>.06))continue
  bedOf(w,g).joints.forEach((p,i)=>{if(w.land.ground(p.x,p.z)>p.y+.08)return;const x=p.x-eye.x,y=p.y-eye.y,z=p.z-eye.z,t=x*d.x+y*d.y+z*d.z;if(t>.2&&t<len&&x*x+y*y+z*z-t*t<.07){len=t;best={type:'remains',obj:g,part:i,pos:p.clone(),len:t}}})}
 return best
}
// Out of the grave: from here on an ordinary body, that can be carried, thrown, found and buried again.
export function exhume(w,g){
 const s=w.s,a=get(s,g.id),b=bedOf(w,g);if(!a||!b)return null
 const died=a.diedAt??((g.day||1)-1)*24+9,round=x=>Math.round(x*1e4)/1e4,pts=b.joints.map(p=>[round(p.x),round(p.y+.03),round(p.z)])
 // The last of the earth slides off.
 const k=spot(g.yard,g.slot),d=w.land.dirt;let V=0;d.each(k.x,k.z,1.15,(i,j)=>{const X=i*C,Z=j*C;if(abs(X-k.x)>.42)return;const h=d.height(i,j),over=h-(b.y+.02);if(over>0){const c=d.make(i,j),o=d.o,q=min(c.loose[o],over);c.loose[o]-=q;c.cut[o]+=over-q;V+=over*C*C;d.touch(c,i,j);d.heat(i,j)}});if(V>0)d.pour(k.x+1.2,k.z,V,.6)
 Object.assign(a,{buried:false,wrapped:false,asleep:false,laid:false,hp:0,zone:s.zone,x:k.x,z:k.z,y:b.y,duty:null,task:'Fallen',diedAt:died})
 a.fall={bind:b.bones.map(m=>m.toArray().map(round)),points:pts,last:pts.map(p=>p.slice()),cut:null,life:0,rest:false,kind:'grave',died}
 g.empty=true;g.flowers=0;if(!w.folk.includes(a))w.folk.push(a);for(const q of s.actors)if(q.knows)q.knows=q.knows.filter(id=>id!==a.id)
 settleOn(w,k.x,k.z,3);w.fx('dig',v(k.x,b.y+.2,k.z),14);w.event('exhumed',a.id)
 // Robbing a grave is not forgotten by those who see it.
 let seen=null;for(const q of w.folk)if(q!==a&&q.hp>20&&person(q)&&!q.undead&&hypot(q.x-w.p.x,q.z-w.p.z)<15&&w.space.line(v(q.x,q.y+1.5,q.z),w.p.eye,.03,null,true)){q.trust=max(-5,(q.trust||0)-2);q.memory=['You took '+a.name+' out of the grave.',...q.memory].slice(0,14);seen??=q}
 if(seen&&!w.silent)w.say(seen.name+': “Leave the dead in peace!”',3)
 w.town.revision=(w.town.revision||0)+1;return a
}
export function drawRemains(w,r,linen){
 const eye=r.cam.position
 for(const g of w.s.graves||[]){
  const k=spot(g.yard,g.slot),d=hypot(k.x-eye.x,k.z-eye.z);if(g.empty||d>26||!(shown(w,g)>0))continue
  const a=get(w.s,g.id),b=bedOf(w,g);if(!a||!b)continue
  const h=hoursDead(w,a.diedAt??((g.day||1)-1)*24+9),rot=rotOf(h),grow=0,c=v(k.x,b.y,k.z),build=(looks[a.role]||looks.mason).build,skin=b.skin??=skinFor({},b.bones,build)
  drawDead(r,a,skin,c,rot,grow,{near:d<9*r.p.detail?1:0,tone:.8,radius:2,bone:.98,hours:h})
  // What is left of the shroud under them.
  if(h<120&&linen)r.draw(linen,at(v(k.x,b.y-.1,k.z)),c,2,1,false,.72)
 }
}
