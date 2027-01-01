import {hypot,atan2,sin,cos} from './core'
import {isAbove} from './above'
// Where a blow of sword or axe goes. While the stick (or W A S D) is pushed, that way; with the stick at
// rest, where the eye points, as before. Bow, spells and thrown steel know nothing of this: they aim.
export const MELEE={dead:.25}
// Called once a step with the stick as it is: remembers it as a direction in the world.
export function feel(w,x,z){const p=w.p,m=hypot(x,z);p.wish={m,yaw:m>.001?atan2(z*sin(p.yaw)-x*cos(p.yaw),z*cos(p.yaw)+x*sin(p.yaw)):p.yaw}}
// From the traveller's own eyes a blow to the side would be out of sight, and from above the mouse already points.
export function bladeWay(w){const p=w.p,q=p.wish;return !q||q.m<=MELEE.dead||!p.view||p.mount||p.broom||p.swim||isAbove(w)&&w.cursor?null:q.yaw}
// Does something as if the traveller looked that way, level, and looks back again.
export function facing(w,yaw,what){if(yaw==null)return what();const p=w.p,a=p.yaw,b=p.pitch;p.yaw=yaw;p.pitch=.14;w.updateLook();try{return what()}finally{p.yaw=a;p.pitch=b;w.updateLook()}}
