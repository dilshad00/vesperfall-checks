import {v,at,mul,add,sub,scale,mix,xf,sin,PI,smooth,lerp,clamp,Matrix4,Quaternion,Z} from './core'
// The sword in its scabbard, and the way out of it and back. While steel is in
// the leather the two always share one axis: the blade can only slide. So the
// scabbard hangs from the hips and the sword hangs from the scabbard.
//   0 to .2     the hand finds the hilt, the other steadies the scabbard and tips it
//   .2 to .64   the blade slides out along its own length
//   .64 to 1    it swings free into the guard, the scabbard falls back to the hip
// Putting it away is the same, backwards and slower.
export const BLADE=1.07,DRAWS={out:.66,home:1.02}
const SEAT=-.146,HANG=at(v(.228,.052,.055),.1,-2.5,.15),pa=v(),pb=v(),qa=new Quaternion(),qb=new Quaternion(),sa=v(),sb=v()
const between=(a,b,f)=>{a.decompose(pa,qa,sa);b.decompose(pb,qb,sb);return new Matrix4().compose(pa.lerp(pb,f),qa.slerp(qb,f),sa.lerp(sb,f))}
export const hanging=pelvis=>mul(pelvis,HANG)
export const phases=u=>({reach:smooth(0,.17,u),tip:smooth(.02,.24,u)*(1-smooth(.68,.97,u)),slide:smooth(.19,.64,u),free:smooth(.62,1,u)})
// Where everything is at moment u. ready is the sword held in the guard.
export function sheathing(u,pelvis,ready){
 const q=phases(u),rest=hanging(pelvis),dir=v(-.5,.73,.47).normalize(),hip=xf(pelvis,v(.19,.07,.13))
 const y=scale(dir,-1),x=v(1,0,0).addScaledVector(y,-y.x).normalize(),z=v().crossVectors(x,y),held=new Matrix4().makeBasis(x,y,z).setPosition(add(hip,scale(dir,-.17*q.slide)))
 const scabbard=q.tip>.001?between(rest,held,q.tip):rest,inside=mul(scabbard,at(v(0,SEAT-BLADE*q.slide,0)))
 const sword=q.free>0?between(inside,ready,q.free):inside
 return {scabbard,sword,right:xf(sword,v(0,-.02,0)),left:xf(scabbard,v(.0,.07,.03)),q}
}
// The same from the traveller's own eyes: up from the left hip, the point last.
export function eyeDraw(u,hand,ready,F){
 const q=phases(u),hip=v(-.3*F,-.7*F,-.24),low=v(-.2*F,-.46*F,-.4),high=v(.17*F,-.1*F,-.6),p=mix(low,high,q.slide);p.y-=.3*(1-q.reach);p.x-=.04*sin(PI*q.slide)
 const y=sub(hip,p).normalize(),x=v(1,0,.25).addScaledVector(y,-v(1,0,.25).dot(y)).normalize(),m=new Matrix4().makeBasis(x,y,v().crossVectors(x,y)).setPosition(p)
 const out=between(m,ready,q.free),pos=mix(p,hand,q.free);pos.y+=.05*sin(PI*q.free);return out.setPosition(pos)
}
