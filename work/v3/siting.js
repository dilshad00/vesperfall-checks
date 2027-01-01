import {rooms} from './rooms'
import {abs,sin,cos,max,min} from './core'
// Where a house may stand. A house needs a clear way out of its front door, may
// not stand in anybody else's, and keeps its distance on every side. Whoever
// builds asks here first, and testing/siting.js holds the whole country to it.
export const GAP=2.6,FRONT=5.5
const extra={hut:.5,smithy:5.2,chapel:.6,lion:.6,hospital:.6}
export const plan=h=>{const q=rooms[h.type]||{w:2.2,d:2.2};return {x:h.x,z:h.z,w:(q.w||2.2)+.3,d:(q.d||2.2)+(extra[h.type]&&h.type!=='smithy'?extra[h.type]:.3),sx:sin(h.angle),cz:cos(h.angle)}}
// The rectangle of a house, or of the way before its door, as [x0, x1, z0, z1]. All houses stand square to the map.
export const footprint=(h,m=0)=>{const q=plan(h),side=abs(q.sx)>.5,a=(side?q.d:q.w)+m,b=(side?q.w:q.d)+m;return [h.x-a,h.x+a,h.z-b,h.z+b]}
export const forecourt=(h,deep=FRONT)=>{const q=plan(h),side=abs(q.sx)>.5,half=min(1.5,q.w),s=side?Math.sign(q.sx):Math.sign(q.cz),a=q.d,b=q.d+deep;return side?[s>0?h.x+a:h.x-b,s>0?h.x+b:h.x-a,h.z-half,h.z+half]:[h.x-half,h.x+half,s>0?h.z+a:h.z-b,s>0?h.z+b:h.z-a]}
export const meet=(a,b)=>a[0]<b[1]&&a[1]>b[0]&&a[2]<b[3]&&a[3]>b[2]
// Why a house cannot stand here, or null when it can.
export function trouble(h,others,{gap=GAP,front=FRONT}={}){
 for(const o of others){if(o===h||o.id===h.id)continue
  if(meet(footprint(h,gap/2),footprint(o,gap/2)))return 'too close to '+o.id
  if(meet(forecourt(h,front),footprint(o)))return 'its door looks at the wall of '+o.id
  if(meet(forecourt(o,front),footprint(h)))return 'stands before the door of '+o.id}
 return null
}
// The best of several places: turned towards the way, and with nothing in front.
export function choose(spots,others,options){for(const h of spots)if(!trouble(h,others,options))return h;return null}
