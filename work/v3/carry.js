import {v,add,sub,scale,mix,clamp,lerp,smooth,sin,cos,min,max,PI} from './core'
// On the shoulder. A log, a body or a deer is taken with bent knees, lifted
// before the chest, and laid over the right shoulder. Putting it down is the
// same way back. u runs from 0 (on the ground) to 1 (on the shoulder).
export const LIFT=1.15,GRIPPED=.36,CHEST=.68
export function sides(p){const s=sin(p.yaw),c=cos(p.yaw);return {F:v(s,0,c),R:v(-c,0,s),P:v(p.x,p.y,p.z)}}
export const upTo=(w,h)=>h.down!=null?clamp(1-(w.s.time-h.down)/(LIFT*.85)):clamp((w.s.time-h.born)/LIFT)
// Between where it lay, the chest and the shoulder, all as points.
export function way(u,from,chest,shoulder){
 if(u<GRIPPED)return from.clone();if(u<CHEST)return mix(from,chest,smooth(GRIPPED,CHEST,u))
 const k=smooth(CHEST,1,u),q=mix(chest,shoulder,k);q.y+=.16*sin(PI*k);return q
}
// The place on the shoulder. Seen from inside it sits a little lower and further out.
export function shoulderAt(p,r=0){const {F,R,P}=sides(p),inside=!p.view,bob=.014*sin((p.walk||0)*2)*(p.motion||0);return P.addScaledVector(R,.2+r*.35+(inside?.13:0)).addScaledVector(F,.06+(inside?.1:0)).add(v(0,1.5+r*.92-(inside?.17+r*.3:0)+bob,0))}
export const chestAt=(p,r=0)=>{const {F,P}=sides(p);return P.addScaledVector(F,.4+r).add(v(0,1.06,0))}
// What the body of the traveller has to know about it.
export function burdenOf(w){
 const t=w.timber.held;if(t){const S=w.setting;if(S){const u=clamp((w.s.time-S.born)/S.T),x=t.axis.clone().multiplyScalar(.27);return {u:lerp(1,.62,smooth(0,.35,u)),kind:'log',hands:[t.c.clone().add(x),t.c.clone().sub(x)]}}const R=sides(w.p).R,x=t.axis.clone().multiplyScalar(t.axis.dot(R)<0?-.27:.27);return {u:upTo(w,w.timber.lift||{born:-9}),kind:'log',hands:[t.c.clone().add(x),t.c.clone().sub(x)]}}
 const h=w.hold;if(!h?.shoulder)return null
 return {u:upTo(w,h),kind:h.a?'body':'beast',hands:h.a?.fall?[v(...h.a.fall.points[0]),v(...h.a.fall.points[1])]:h.b?[h.b.c.clone(),h.b.c.clone()]:null}
}
// Where the joints of a dead body go: hips on the shoulder, head behind, legs before.
export function bodyPins(w,h){
 const p=w.p,{F,R}=sides(p),u=upTo(w,h),S=shoulderAt(p,.1),C=chestAt(p,.12),o=(b,f,r,y)=>b.clone().addScaledVector(F,f).addScaledVector(R,r).add(v(0,y,0)),g=h.from
 const on=[[0,o(S,0,0,.02)],[1,o(S,-.34,.01,-.33)],[2,o(S,-.4,.02,-.52)],[10,o(S,.3,-.05,-.22)],[13,o(S,.3,.1,-.22)]],arm=[[0,o(C,0,0,0)],[1,o(C,-.02,-.46,.1)],[2,o(C,-.02,-.62,.1)],[10,o(C,.02,.4,.06)],[13,o(C,-.04,.4,.02)]]
 const down=h.down!=null?(i=>{const G=o(sides(p).P,.75,[0,-.5,-.66,0,0,0,0,0,0,0,.42,0,0,.42][i]||0,0);G.y=w.land.floor(G.x,G.z)+.12;return G}):null
 return on.map(([i,s],k)=>[i,way(u,down?down(i):v(...g[i]),arm[k][1],s),u<GRIPPED&&h.down==null?0:.5+.4*u])
}
