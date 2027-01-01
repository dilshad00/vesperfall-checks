import {v,xf,sub,abs,min,max,hypot,smooth,lerp,clamp} from './core'
import {Mesh,MAT as M} from './mesh'
import {rooms} from './rooms'
import {ruinOf} from './destroy'
import {hour} from './days'
import {may,made} from './spare'
// The light of the lamps indoors falls out through every window: a warm pool on
// the ground before it, longer and paler from upstairs, and a soft glow round
// the glass. It comes with dusk and goes with the morning.
export const duskOf=s=>{const h=hour(s);return max(smooth(17.4,19.6,h),1-smooth(5,6.9,h))}
// All windows of a house, in its own measures: middle, way out, size.
const windowsOf=mesh=>mesh.lamps??=[...(mesh.panes||[]).map(q=>({c:q.c.clone?.()||v(q.c.x,q.c.y,q.c.z),n:v(q.n.x,q.n.y,q.n.z),w:q.w,h:q.h})),...(mesh.windows||[])].filter(q=>abs(q.n.y)<.5)
const pools=new WeakMap()
function poolOf(w,o){
 const old=pools.get(o),key=o.key;if(old&&old.key===key)return old
 const m=new Mesh(),list=[],o0=xf(o.mat,v()),L=w.land;m.vapor=true
 for(const q of windowsOf(o.near)){
  const c=xf(o.mat,q.c),n=sub(xf(o.mat,q.n),o0).setY(0).normalize(),g=L.ground(c.x+n.x*.6,c.z+n.z*.6),high=c.y-g;if(high<.3||high>9)continue
  const side=v(n.z,0,-n.x),near=.06+max(0,high-1.6)*.5,long=2.3+high*1.25,wide=q.w*.5+.2,power=1/(1+max(0,high-1.6)*.3);list.push({c:c.clone().addScaledVector(n,.16),R:.55+.75*max(q.w,q.h),power})
  // The pool follows the ground, so it is a small net and not one flat card.
  const N=4,K=8,k0=m.count;for(let j=0;j<=K;j++)for(let i=0;i<=N;i++){const t=j/K,u=i/N*2-1,far=near+t*long,x=c.x+n.x*far+side.x*u*wide*lerp(1.1,2.7,t),z=c.z+n.z*far+side.z*u*wide*lerp(1.1,2.7,t);m.v.push(x,L.ground(x,z)+.05,z,0,1,0,u,t,power,M.spill,0,1)}
  for(let j=0;j<K;j++)for(let i=0;i<N;i++){const a=k0+j*(N+1)+i;m.i.push(a,a+1,a+N+2,a,a+N+2,a+N+1)}
 }
 const q={key,mesh:m.i.length?m.pack():null,list};pools.set(o,q);return q
}
export function drawWindowLight(w,r){
 if(w.s.zone||r.enclosed||!(r.dusk>.02))return;const e=r.cam.position,E=r.dusk*(1-.0*r.air.storm)
 for(const o of w.town.objects){
  if(!o.mat||!o.key||!rooms[o.type]||o.type==='castle')continue;const d=hypot(o.mid.x-e.x,o.mid.z-e.z);if(d>70||!r.visible(o.mid,o.radius+5))continue;if(ruinOf(w,o.id)?.fallen||o.blaze)continue
  if(!pools.has(o)&&!may('pools'))continue;const q=pools.has(o)?poolOf(w,o):made('pools',()=>poolOf(w,o)),fade=clamp((70-d)/18)
  if(q.mesh&&d<56)r.draw(q.mesh,undefined,o.mid,o.radius+5,1,false,E*min(1,(56-d)/12))
  if(d<44)for(const l of q.list)r.puff(l.c.x,l.c.y,l.c.z,l.R*2.3,0,3,0,0,.045*E*fade,9)
 }
}
