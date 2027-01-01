import {min,max,hypot,smooth} from './core'
// The dust of an explosion: fine, dry air that runs outwards. What is far away pales first,
// then the houses near by, then it passes over whoever watches, and clears again in patches.
// It has no edge and no shape of its own. The last pass of the picture (render.js sunGLSL)
// looks through it: thick near the ground, thinner above, torn by a slow noise.
//   w.surges=[{x,y,z,born,S}]      S 1.25 is Sunfall, about .5 a full Blast
export const lifeOf=S=>2.7+2.5*S
export const reachOf=(q,a)=>(10+36*q.S)*(1-Math.exp(-a*(1.35-.35*q.S)))
export function surge(w,x,y,z,S,delay=0){if(w.silent)return;(w.surges??=[]).push({x,y,z,born:w.s.time+delay,S});if(w.surges.length>5)w.surges.shift()}
const thick=(q,a)=>smooth(0,.35,a)*(1-smooth(.42,1,a/lifeOf(q.S)))*min(1,.5+.5*q.S)
// The one cloud that matters most from here, for the last pass.
export function dustView(w,r){
 const t=w.s.time;if(!w.surges?.length)return null;w.surges=w.surges.filter(q=>t-q.born<lifeOf(q.S));const c=r.cam,e=c.position;let best=null,most=.01
 for(const q of w.surges){const a=t-q.born;if(a<=0)continue;const R=reachOf(q,a),k=thick(q,a),d=hypot(q.x-e.x,q.z-e.z),score=k*(.3+q.S)*(1-smooth(R+40,R+150,d));if(score>most){most=score;best={q,a,R,k}}}
 if(!best)return null;const {q,a,R,k}=best,m=c.matrixWorld.elements
 return {at:[e.x-q.x,e.y-q.y,e.z-q.z,max(.5,R)],k,torn:smooth(.3,1,a/lifeOf(q.S)),time:a,spin:[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]],lens:[1/c.projectionMatrix.elements[0],1/c.projectionMatrix.elements[5]]}
}
