import {v,at,mul,align,xf,sub,add,scale,mix,Matrix4,Quaternion,clamp,sin,cos,PI,tint,min,abs,smooth,lerp,Z} from './core'
import {Mesh,MAT as M,ring} from './mesh'
import {pair} from './sculpt'
import {handData} from './artist'
// First-person hands. The mesh is an artist's hand (CC0, Quaternius) in a soft
// leather glove. Bone 0 is the forearm, 1 the palm, then three for each finger
// from the thumb outwards. In its own space the fingers point along +x, the
// palm looks down -y and the thumb lies towards +z.
const D=handData(),J=D.joints,mirror=new Matrix4().makeScale(-1,1,1)
const leather=0x7a4a2b,dark=0x4a2b1c,brass=0xb98a45
const make=skin=>{
 const m=new Mesh(),{p,nor,b,i,n}=D,knuckle=J.slice(2)
 for(let k=0;k<n;k++){
  const q=v(p[k*3],p[k*3+1],p[k*3+2]),N=v(nor[k*3]/127,nor[k*3+1]/127,nor[k*3+2]/127).normalize(),w=[0,1,2].map(j=>[b[k*6+j*2],b[k*6+j*2+1]]).filter(x=>x[0]!==255).sort((a,c)=>c[1]-a[1])
  // Creases darken at the joints and the cuff is a second, darker hide.
  const crease=min(1,Math.min(...knuckle.map(o=>o.distanceTo(q)))/.024),cuff=q.x<-.012,back=N.y>.3&&q.x>.02&&q.x<.1
  q.addScaledVector(N,skin!=null?0:cuff?.0045:.0022)
  const c=skin!=null?tint(skin,.86+.14*crease):tint(cuff?dark:back?0x86532f:leather,(.72+.28*crease)*(.94+.08*sin(q.x*190+q.z*120)))
  m.vertex(q,N,c,skin!=null?M.skin??M.wood:M.wood,.8+.2*crease,w.length>1?pair(w[0][0],w[1][0],w[1][1]/(w[0][1]+w[1][1])):w[0][0])
 }
 m.i=Array.from(i)
 if(skin!=null)return m.pack()
 // Stitched band and studs over the knuckles, and the strap of the cuff.
 m.bone(1)
 for(const [x,r0,r1] of [[-.014,.039,.031],[-.05,.044,.037]]){const s=22;for(let k=0;k<s;k++){const f=a=>v(x,cos(a)*r1+.003,sin(a)*r0),a=k*2*PI/s;m.bone(x<-.03?0:1).beam(f(a),f(a+2.2*PI/s),.012,.004,k%2?brass:0xa5773a,M.metal)}}
 for(const o of [J[5],J[8],J[11],J[14]])m.bone(1).oval(add(o,v(-.014,.0165,0)),.0052,.003,.0052,brass,7,4,M.metal)
 return m.pack()
}
const glove=make(),bare=new Map()
const curlAxis=v(0,0,-1),spin=(o,axis,a)=>{const m=new Matrix4().makeRotationAxis(axis,a),q=o.clone().applyMatrix4(m);return m.setPosition(sub(o,q))}
const thumbAxis=[2,3,4].map(k=>{const d=sub(J[Math.min(4,k+1)],J[k<4?k:3]).normalize();return v(.25,-.35,-1).cross(d).negate().normalize()})
export const POSE={
 grip:{f:[1.02,1.26,.8],t:[.42,.62,.5],fan:0},open:{f:[-.06,.05,.02],t:[-.2,-.08,0],fan:.11},
 rest:{f:[.26,.42,.3],t:[.1,.16,.12],fan:.05},cup:{f:[.24,.34,.2],t:[.02,.12,.1],fan:.09},hold:{f:[.3,.5,.35],t:[-.05,.2,.2],fan:.07}
}
export const blendPose=(a,b,k)=>({f:a.f.map((x,i)=>x+(b.f[i]-x)*k),t:a.t.map((x,i)=>x+(b.t[i]-x)*k),fan:a.fan+(b.fan-a.fan)*k})
export function fingers(pose,time=0){
 const out=[null,new Matrix4()]
 for(let f=0;f<5;f++){
  let m=new Matrix4()
  for(let j=0;j<3;j++){
   const k=2+f*3+j,live=.03*sin(time*1.9+f*1.1)*(pose.fan>.03?1:.2),two=pose.two||0,a=f?lerp(pose.f[j],f<3?pose.f[j]:[1.15,1.3,.8][j],two)*(1+.05*(f-2.5)*(pose.f[0]>.6?1:.6))+live:pose.t[j]+live*.6
   m=mul(m,spin(J[k],f?curlAxis:thumbAxis[j],a));if(!j&&pose.fan)m=mul(m,spin(J[k],v(0,1,0),f?(f-2.4)*pose.fan:-pose.fan*1.1))
   out[k]=m
  }
 }
 return out
}
// A hand frame from the way the fingers point and the way the palm looks.
export function palm(pos,point,look){
 const x=point.clone().normalize(),y=look.clone().multiplyScalar(-1);y.addScaledVector(x,-y.dot(x)).normalize();const zed=v().crossVectors(x,y)
 return new Matrix4().makeBasis(x,y,zed).setPosition(pos)
}
// Round a haft that runs along the +y of a tool's own frame.
const roundHaft=new Matrix4().makeBasis(v(0,0,-1),v(-1,0,0),v(0,1,0)),seat=at(v(-.098,.036,-.002))
export const grasped=tool=>mul(tool,mul(roundHaft,seat))
// side 1 is the right hand: the same mesh, mirrored about the frame's own middle.
export function drawHand(r,camera,side,frame,pose,time,elbow,light=1.12,skin=null){
 const flip=side>0,F=flip?mul(frame,at(v(),0,0,0,v(1,1,-1))):frame,bones=fingers(pose,time)
 const wrist=xf(F,v()),inv=F.clone().invert(),e=xf(inv,elbow).normalize(),q=new Quaternion().setFromUnitVectors(v(-1,0,0),e)
 bones[0]=new Matrix4().makeRotationFromQuaternion(new Quaternion().slerp(q,.93))
 const top=mul(camera,F);r.draw(skin==null?glove:bare.get(skin)||(bare.set(skin,make(skin)),bare.get(skin)),bones.map(m=>mul(top,m)),null,3,0,false,light,true)
 return wrist
}
// For the right hand the haft frame is mirrored as well, palm to the left.
export const graspedRight=tool=>mul(tool,mul(new Matrix4().makeBasis(v(0,0,-1),v(1,0,0),v(0,-1,0)),at(v(-.098,.036,.002))))
