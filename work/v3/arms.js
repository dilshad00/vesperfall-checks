import {Mesh} from './mesh'
import {prop} from './props'
import {kinds} from './things'
// Painted weapons. Like the clothes (wear.js) they were painted over pictures of our
// own models; here they lie along the lower edge of art/wear.webp.
// key: which way the template looks at it, points per metre there, and the corner of
// the thing in the strip. Along: x of the picture is y of the thing.
export const STRIP={scale:690,top:3641}
export const ARMS={
 sword0:{of:'sword',sheet:'a',draft:[111,10,900],at:[0,3641],size:[1007,260]},
 sword1:{of:'sword',sheet:'a',draft:[111,342,900],at:[1007,3641],size:[1007,260]},
 sword2:{of:'sword',sheet:'a',draft:[111,674,900],at:[2014,3641],size:[1007,260]},
 axe:{of:'axe',sheet:'b',draft:[20,360,1000],side:1,at:[3021,3641],size:[600,210]},
 shield:{of:'shield',sheet:'b',draft:[890,150,1000],up:1,at:[3621,3641],size:[400,455],scale:640}
}
// Where a point of the thing lies, in points from the corner of its strip.
export const spot=(q,x,y,z)=>q.up?[q.size[0]/2+x*q.scale,q.size[1]-12-y*q.scale]:q.side?[24+(y+.02)*STRIP.scale,130-z*STRIP.scale]:[12+(y+.24)*STRIP.scale,q.size[1]/2-x*STRIP.scale]
const made=new Map()
export const plainOf=name=>{if(name==='shield'){const m=new Mesh();kinds.shield().draw(m);return m}return prop(name)}
export function painted(key){
 if(made.has(key))return made.get(key)
 const q=ARMS[key],raw=plainOf(q.of),m=new Mesh();m.v=Array.from(raw.v);m.i=Array.from(raw.i);const V=m.v
 for(let o=0;o<V.length;o+=12){V[o+10]=0
  // The back of the shield keeps its bare boards.
  if(q.up&&V[o+5]<-.2)continue
  const [a,b]=spot(q,V[o],V[o+1],V[o+2]);V[o+6]=(q.at[0]+a)/4096;V[o+7]=(q.at[1]+b)/4096;V[o+8]=0;V[o+9]=1300+V[o+9]}
 made.set(key,m.pack());return made.get(key)
}
// The axe or the first sword, with its painted twin.
export const steel=name=>{const m=prop(name);m.fine??=painted(name==='sword'?'sword0':name);return m}
