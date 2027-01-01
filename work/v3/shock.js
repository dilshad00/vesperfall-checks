import {v,sub,sin,cos,min,max,hypot,clamp,PI,TAU,Matrix4} from './core'
import {cloud} from './blast'
import {tumble,heartOf} from './impact'
import {hurt} from './things'
import {isChild} from './kin'
import {shake} from './combat'
import {stunWater} from './aquatic'
// The pressure wave of an explosion. It races outwards from the burst, grows weaker and
// slower, and gives everything it passes a push: the light far, the heavy hardly at
// all. Walls give shelter. Grass is pressed flat and swings back, whole trees bend from
// the root and sway until they are still (render.js uShock, wilds.js bent()).
//   w.shocks=[{x,y,z,born,W,k,list,hit}]      W how far it reaches, k its strength
// The same three lines stand in the shader: change them together.
const SPEED=46
export const front=(s,age)=>s.W*(1-Math.exp(-age*SPEED/s.W))
export const pressure=(s,d)=>s.k*clamp(1-d/s.W)**1.6
export const arrival=(s,d)=>-s.W/SPEED*Math.log(max(.0001,1-d/s.W))
const LAST=3.6
export function shock(w,p,size,owner){
 const W=8+17*size,s={x:p.x,y:p.y,z:p.z,born:w.s.time,W,k:size**.8,size,owner,at:0,hit:new Set()}
 // Whatever could be moved, nearest first. More than this is not needed for the eye, nor good for the phone.
 s.list=[...(w.loose?.near(p.x,p.z,W*.8)||[])].filter(b=>!b.gone&&!b.hung&&b!==w.hold?.b).map(o=>({o,d:o.c.distanceTo(p)})).sort((a,b)=>a.d-b.d).slice(0,70)
 ;(w.shocks??=[]).push(s);if(!w.s.zone)stunWater(w,p.x,p.z,3+6*size,60*size);if(w.shocks.length>4)w.shocks.shift();return s
}
// How fast something is thrown: the surface the wave presses on against the mass behind it.
export const thrown=(f,rad,mass)=>min(13*min(1.3,f),f*135*rad*rad*PI/(mass+1.2))
export function stepShocks(w){
 const t=w.s.time;if(!w.shocks?.length)return;w.shocks=w.shocks.filter(s=>t>=s.born&&t-s.born<LAST+s.W/SPEED)
 for(const s of w.shocks){
  const was=s.at,R=s.at=front(s,t-s.born);if(R-was<.001||was>s.W*.97)continue
  const passed=d=>d>=was&&d<R,open=(c,skip)=>w.space.line(v(s.x,s.y+.35+.85*s.size,s.z),c,.03,skip||null,true),
   // Behind a wall there is shelter. From a wave as great as Sunfall's a wall only takes half.
   felt=(f,c,skip)=>open(c,skip)?f:s.size>1.6?f*.5:0
  while(s.list.length&&s.list[0].d<R){
   const {o:b}=s.list.shift();if(b.gone||b===w.hold?.b)continue;const d=b.c.distanceTo(s),f=felt(pressure(s,d),b.c,b.box);if(f<.05)continue
   const out=sub(b.c,s).normalize(),V=thrown(f,b.rad,b.spec.mass)*(.8+.4*Math.random());if(V<.25)continue
   const m=b.spec.mass,r=b.rad*.45;out.y=max(out.y,.1);w.loose.wake(b);b.moved=true;b.owner=s.owner
   // It takes hold above the middle, so that things topple and roll instead of sliding.
   w.loose.kick(b,v(b.c.x-out.x*r,b.c.y+b.spec.size[1]*.28,b.c.z-out.z*r),out.x*V*m,(out.y*.5+.3)*V*m,out.z*V*m)
   if(['glass','clay'].includes(b.spec.mat)&&f>.3)hurt(w,b,26*f,out)
  }
  for(const l of w.timber.bodies){const d=l.c.distanceTo(s);if(l===w.timber.held||l.tree||!passed(d))continue;const f=felt(pressure(s,d),l.c),V=min(5,f*22/(1+l.len*l.rad*l.rad*30));if(V<.3)continue;const out=sub(l.c,s).normalize();l.sleep=false;l.still=0;l.vel.addScaledVector(out,V);l.vel.y+=V*.3}
  for(const a of w.folk){
   const c=heartOf(a),d=c.distanceTo(s);if(!passed(d)||a.fall?.under||a.wrapped)continue;const f=felt(pressure(s,d),c),out=v(a.x-s.x,0,a.z-s.z).normalize();if(f<.12)continue
   if(a.fall){if(a.fall.pins)continue;a.fall.rest=false;a.fall.life=0;a.fall.quiet=0;a.fall.shove={x:out.x*4.5*f,y:2*f,z:out.z*4.5*f};continue}
   if(a.hp<=0)continue;a.scared=max(a.scared||0,t+5);if(isChild(w.s,a)||!(f>.42&&tumble(w,a,out,22+26*f,.4+1.2*f)))a.gust={born:t,x:out.x,z:out.z,strength:min(1.1,1.5*f)}
  }
  for(const b of w.beasts||[])if(passed(hypot(b.x-s.x,b.z-s.z))&&b.hp>0&&b.kind!=='trout')b.fear=t+7
  const p=w.p,d=hypot(p.x-s.x,p.y+1-s.y,p.z-s.z);if(passed(d)){const f=pressure(s,d);shake(w,min(.7,.6*f));w.hook.vibrate?.(Math.round(12+50*f));if(!p.mount&&f>.15&&open(p.eye)){const a=Math.atan2(p.x-s.x,p.z-s.z);p.vx+=sin(a)*3.4*f;p.vz+=cos(a)*3.4*f}}
  if(w.silent)continue
  // Dust is torn off the ground all along the front.
  if(s.size>.45&&R<s.W*.8){const n=min(9,Math.round((R-was)*5)),f=pressure(s,R);for(let i=0;i<n;i++){const a=Math.random()*TAU,x=s.x+sin(a)*R,z=s.z+cos(a)*R,y=w.land.floor(x,z);if(Math.abs(y-s.y)>7||w.land.wet?.(x,z,.1))continue;cloud(w,{p:v(x,y+.2,z),v:v(sin(a)*9*f,.7,cos(a)*9*f),born:t,life:.5+.5*Math.random(),r0:.18,r1:.45+.75*f,heat:0,cool:1,kind:4,alpha:.42*min(1,f*1.6),drag:3.2,hold:.12})}}
  // Leaves are shaken out of the crowns.
  let k=0;for(const o of w.wilds.trees.values()){if(o.felled||k>2)continue;const e=hypot(o.x-s.x,o.z-s.z);if(passed(e)&&pressure(s,e)>.12){k++;w.leaves(v(o.x,o.y+o.h*.55,o.z),o.kind,Math.round(3+8*pressure(s,e)))}}
 }
}
// How far a tree leans at this moment, as sideways metres for each metre of height.
export function lean(w,o){
 let x=0,z=0;for(const s of w.shocks||[]){const X=o.x-s.x,Z=o.z-s.z,d=max(.3,hypot(X,Z));if(d>=s.W)continue;const u=w.s.time-s.born-arrival(s,d);if(u<=0)continue;const f=pressure(s,d)*.2/(.5+.5*(o.size||1))*sin(min(u,9)*(5.2/(.6+.4*(o.size||1))))*Math.exp(-1.35*u);x+=X/d*f;z+=Z/d*f}
 return hypot(x,z)>.0012?[x,z]:null
}
// Where the front stands in the picture: middle and radius as a share of its height, and how strongly it bends the light.
export function onScreen(w,r){
 const c=r.cam,t=w.s.time;let best=null;for(const s of w.shocks||[]){const R=front(s,t-s.born),k=min(1,1.5*pressure(s,R)),e=c.position,D=hypot(s.x-e.x,s.y-e.y,s.z-e.z);if(R<.5||k<.04||R>D*.96)continue
  const q=v(s.x,s.y,s.z).applyMatrix4(r.vp),f=c.projectionMatrix.elements[5]/2;if(v(s.x-e.x,s.y-e.y,s.z-e.z).dot(c.getWorldDirection(v()))<=0)continue;best=[q.x*.5+.5,q.y*.5+.5,R/Math.sqrt(D*D-R*R)*f,k]}
 return best
}
const M=new Matrix4()
export function bent(w,o,m){const q=lean(w,o);if(!q)return m;const y=o.y;M.set(1,q[0],0,-q[0]*y, 0,1,0,0, 0,q[1],1,-q[1]*y, 0,0,0,1);return new Matrix4().multiplyMatrices(M,m)}
