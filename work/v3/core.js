import {Vector3, Matrix4, Euler, Quaternion} from 'three'
export {Matrix4,Vector3,Quaternion}
export const {sin,cos,tan,abs,min,max,pow,sqrt,atan2,PI,floor,round,exp}=Math
// Math.hypot guards against numbers nobody here has, and is many times slower than this.
export const hypot=function(a,b,c){return arguments.length>3?Math.hypot(...arguments):sqrt(a*a+(b===undefined?0:b*b)+(c===undefined?0:c*c))}
export const TAU=2*PI, UP=new Vector3(0,1,0), X=new Vector3(1,0,0), Z=new Vector3(0,0,1)
export const v=(x=0,y=0,z=0)=>new Vector3(x,y,z)
export const add=(a,b)=>v().addVectors(a,b),sub=(a,b)=>v().subVectors(a,b),mix=(a,b,t)=>v().lerpVectors(a,b,t)
export const scale=(a,s)=>v().copy(a).multiplyScalar(s)
export const clamp=(val,l=0,h=1)=>val<l?l:val>h?h:val
export const lerp=(a,b,f)=>a+(b-a)*f
export const smooth=(lo,hi,x)=>{let t=clamp((x-lo)/(hi-lo));return t*t*(3-2*t)}
export const ease=(x)=>smooth(0,1,x)
export const dist=(a,b)=>hypot(a.x-b.x,a.z-b.z)
export const planar=(a,b)=>atan2(b.x-a.x,b.z-a.z)
export const towards=(yaw,n=1)=>v(n*sin(yaw),0,n*cos(yaw))
export const angleDiff=(a,b)=>atan2(sin(b-a),cos(b-a))
export const approach=(a,b,rate,dt)=>lerp(a,b,1-exp(-rate*dt))
export const turn=(a,b,amount)=>a+clamp(angleDiff(a,b),-amount,amount)
export function rng(s){return ()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
export function hash(x,y=0){
 let h=Math.imul(x|0,0x1f1f1f1f)^Math.imul(y|0,0x712947a5)
 h=Math.imul(h^h>>>16,0x85ebca6b);h=Math.imul(h^h>>>13,0xc2b2ae35)
 return ((h^h>>>16)>>>0)/4294967296
}
export function noise(x,z){
 let i=floor(x),j=floor(z),u=ease(x-i),w=ease(z-j)
 return lerp(lerp(hash(i,j),hash(i+1,j),u),lerp(hash(i,j+1),hash(i+1,j+1),u),w)
}
const E=new Euler()
export function at(pos=v(),ry=0,rx=0,rz=0,s=1){
 let m=new Matrix4().makeRotationFromEuler(E.set(rx,ry,rz,'YXZ'))
 if(s!==1)m.scale(typeof s=='number'?v(s,s,s):s)
 return m.setPosition(pos)
}
export function align(a,b,hint=Z,unit=1){
 let y=sub(b,a),l=max(.0001,y.length());y.multiplyScalar(1/l)
 let x=v().crossVectors(y,hint)
 if(x.lengthSq()<.0001)x.crossVectors(y,abs(y.x)>.9?Z:X)
 x.normalize()
 let z=v().crossVectors(x,y)
 if(unit)y.multiplyScalar(l/unit)
 return new Matrix4().makeBasis(x,y,z).setPosition(a)
}
export const xf=(m,p)=>p.clone().applyMatrix4(m)
export const mul=(a,b)=>new Matrix4().multiplyMatrices(a,b)
export function rgb(h){return typeof h=='number'?[(h>>16)/255,((h>>8)&255)/255,(h&255)/255]:h}
export function tint(h,l){let c=rgb(h);return [c[0]*l,c[1]*l,c[2]*l]}
export function blend(a,b,t){a=rgb(a);b=rgb(b);return [lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
export function closest(a,b,p){let u=sub(b,a);return mix(a,b,clamp(sub(p,a).dot(u)/(u.lengthSq()||1)))}
export function nearestXZ(a,b,p){
 let x=b.x-a.x,z=b.z-a.z,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/(x*x+z*z||1))
 return mix(a,b,t)
}
export const point=(p)=>v(p.x,p.y,p.z)
export const compact=(x)=>Math.round(x*1000)/1000
export const posArray=(p)=>[compact(p.x),compact(p.y),compact(p.z)]
export function ui(id){return document.getElementById(id)}
