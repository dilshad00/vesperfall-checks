import {v,sin,cos,min,max,hypot,floor,tint,rgb,TAU} from './core'
import {Mesh,MAT as M} from './mesh'
import {waterNow} from './flood'
import {windOf} from './wind'
// Leaves come off the trees. In still air one sails down now and then, rocking from side to side; in
// a gust whole flocks let go, fly with the wind, and what lies on the ground is swept along. Every
// leaf starts in the crown of a real tree near by and has its colours. Apple trees lose petals.
// Firs keep their needles. All of them are one small mesh that is filled anew for every picture.
const MOST=170,tones={1:[0xd8861c,0xf0b432,0xc9541c,0xe88a30,0x9dbd3c],3:[0x5f8f35,0x86ab3a,0xc9b23c,0x4c7d38],4:[0xe6c545,0xf0d768,0xb9bf48],5:[0xb0be55,0x93ab48,0xd6cf6a],6:[0xfbe4ea,0xf6c3d0,0xffffff],7:[0x8fb53a,0xd6a83a,0xe0c04a,0x6f9a35],8:[0xd8552c,0xe0a23a,0x9a9a3a]}
const R=Math.random
function near(w){
 const p=w.p.eye||w.p,l=[];for(const o of w.wilds.trees.values()){if(o.felled||!tones[o.kind])continue;const d=hypot(o.x-p.x,o.z-p.z);if(d<36)l.push(o)}return l
}
export function stepLeaves(w,dt){
 if(w.s.zone||w.p.away){w.fallen=null;return}
 const L=w.fallen??={l:[],trees:[],n:0,due:0},[dx,dz,wind]=windOf(w),t=w.s.time;if(L.n++%45===0)L.trees=near(w)
 const all=min(1,L.trees.length/7),most=(18+min(1.25,wind)*120)*all*(w.heavy?.5:1)
 // So many a second: a few in a breeze, a shower in a gust.
 L.due+=dt*most*.115*(1+2*max(0,wind-.7));while(L.due>1){L.due--;if(L.l.length>=min(MOST,most)||!L.trees.length)continue
  const o=L.trees[floor(R()*L.trees.length)],a=R()*TAU,c=o.size*(o.kind===3?3.4:o.kind===1?2.5:1.7)*Math.sqrt(R()),y=o.y+o.h*(.34+.5*R()),T=tones[o.kind],small=o.kind===6?.55:o.kind===4||o.kind===5?.75:1
  L.l.push({x:o.x+sin(a)*c,y,z:o.z+cos(a)*c,vx:0,vy:0,vz:0,c:rgb(tint(T[floor(R()*T.length)],.85+.3*R())),s:(.055+.04*R())*small,ph:R()*TAU,w:2.2+1.8*R(),spin:(R()-.5)*3,yaw:R()*TAU,g:null,k:floor(R()*9),age:0,lie:0,petal:o.kind===6})
 }
 const p=w.p.eye||w.p
 for(let i=L.l.length-1;i>=0;i--){const q=L.l[i];q.age+=dt
  if(hypot(q.x-p.x,q.z-p.z)>46||q.age>40){L.l.splice(i,1);continue}
  if(q.g==null||(L.n+q.k)%9===0){const f=w.land.floor(q.x,q.z),e=waterNow(q.x,q.z);q.wet=!!e&&e.y>f;q.g=q.wet?e.y:f
   // Nothing falls through a roof.
   for(const o of w.town.rooms)if(Math.abs(q.x-o.mid.x)<o.hx+.3&&Math.abs(q.z-o.mid.z)<o.hz+.3&&!o.fallen){q.lie=99;break}}
  if(q.lie){
   q.lie+=dt;if(q.lie>90||q.lie>7+q.k){L.l.splice(i,1);continue}
   // A gust picks it up again.
   if(!q.wet&&wind>.8&&R()<dt*(wind-.6)*1.2){q.lie=0;q.vy=.9+1.5*R();q.vx=dx*wind*3;q.vz=dz*wind*3;q.y+=.04}else continue
  }
  const rock=sin(q.age*q.w+q.ph),blow=.5+2.9*wind,wantX=dx*blow+cos(q.yaw)*rock*.75,wantZ=dz*blow+sin(q.yaw)*rock*.75,sink=-(q.petal?.5:.72)*(1-.45*Math.abs(rock))+wind*.42*sin(q.age*1.3+q.ph*2)
  const k=min(1,dt*2.6);q.vx+=(wantX-q.vx)*k;q.vz+=(wantZ-q.vz)*k;q.vy+=(sink-q.vy)*k;q.x+=q.vx*dt;q.y+=q.vy*dt;q.z+=q.vz*dt;q.yaw+=q.spin*dt*(.4+wind)
  if(q.y<q.g+.025){q.y=q.g+.025;q.lie=.01}
 }
 void t
}
// Two halves, folded along the middle: tip, left, right, foot, and the middle twice, once for each half.
let mesh
export function drawLeaves(w,r){
 const l=w.fallen?.l;if(!l?.length)return
 if(!mesh){mesh=new Mesh();for(let i=0;i<MOST;i++){const j=mesh.count;for(let k=0;k<6;k++)mesh.vertex(v(),v(0,1,0),[1,1,1],M.petal,1,0);mesh.i.push(j,j+1,j+3,j+4,j+5,j+2)}mesh.pack();mesh.live=1;mesh.stamp=0}
 const V=mesh.v;let o=0,put=(x,y,z,n,c,g)=>{V[o]=x;V[o+1]=y;V[o+2]=z;V[o+3]=n[0];V[o+4]=n[1];V[o+5]=n[2];V[o+6]=c[0]*g;V[o+7]=c[1]*g;V[o+8]=c[2]*g;o+=12}
 const lead=(w.lead||0)/60
 for(const q of l.slice(0,MOST)){
  const age=q.age+lead,lie=q.lie>0,roll=lie?.12*sin(q.ph):.95*sin(age*q.w+q.ph+.9),nod=lie?.1*cos(q.ph):.7*sin(age*q.w*.63+q.ph*2),a=q.yaw,s=q.s*min(1,q.age*3)*(lie?min(1,(7+q.k-q.lie)*.9):1)
  const x=q.x+(lie?0:q.vx*lead),y=q.y+(lie?0:q.vy*lead),z=q.z+(lie?0:q.vz*lead)
  // u along the leaf, e across it, n its upper side.
  const cn=cos(nod),sn=sin(nod),cr=cos(roll),sr=sin(roll),ca=cos(a),sa=sin(a),u=[sa*cn,sn,ca*cn],f=[-sa*sn,cn,-ca*sn],e0=[ca,0,-sa],e=[e0[0]*cr+f[0]*sr,e0[1]*cr+f[1]*sr,e0[2]*cr+f[2]*sr],n=[f[0]*cr-e0[0]*sr,f[1]*cr-e0[1]*sr,f[2]*cr-e0[2]*sr],up=n[1]<0?-1:1
  const n1=[(n[0]-e[0]*.45)*up,(n[1]-e[1]*.45)*up,(n[2]-e[2]*.45)*up],n2=[(n[0]+e[0]*.45)*up,(n[1]+e[1]*.45)*up,(n[2]+e[2]*.45)*up],W=s*.52,F=s*.16
  put(x+u[0]*s,y+u[1]*s,z+u[2]*s,n1,q.c,1.06);put(x+e[0]*W+n[0]*F,y+e[1]*W+n[1]*F,z+e[2]*W+n[2]*F,n1,q.c,1);put(x-e[0]*W+n[0]*F,y-e[1]*W+n[1]*F,z-e[2]*W+n[2]*F,n2,q.c,.9);put(x-u[0]*s*.8,y-u[1]*s*.8,z-u[2]*s*.8,n1,q.c,.72);put(x+u[0]*s,y+u[1]*s,z+u[2]*s,n2,q.c,.98);put(x-u[0]*s*.8,y-u[1]*s*.8,z-u[2]*s*.8,n2,q.c,.7)
 }
 // What is left over from fuller moments shrinks to nothing.
 const end=mesh.used||0;mesh.used=o;if(o<end)for(let i=o;i<end;i+=12)V[i]=V[i+1]=V[i+2]=0
 mesh.stamp++;r.draw(mesh,undefined,null,50,1,false)
}
