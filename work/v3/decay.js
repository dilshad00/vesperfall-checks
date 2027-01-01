import {v,at,add,sub,scale,mix,mul,rng,tint,blend,sin,cos,PI,TAU,UP,Z,min,max,abs,smooth,clamp,lerp,hypot,Matrix4,Quaternion} from './core'
import {Mesh,MAT as M} from './mesh'
import {restPose,HIP,SHOULDER} from './sculpt'
import {bouquet} from './rooms'
// ---- time. Hours since death decide everything, so sleeping ages the dead.
export const gameHours=s=>(s.day||0)*24+(s.clock??9.5)
export const PHASES=['Fresh','Decaying','Flesh and bone','Skeleton','Overgrown bones']
export const phase=h=>h<8?0:h<26?1:h<60?2:h<96?3:4
// How much of the flesh has gone, and how far the ground has taken it back.
export const rotOf=h=>h<4?0:h<8?lerp(0,.12,(h-4)/4):h<26?lerp(.12,.42,(h-8)/18):h<60?lerp(.42,.92,(h-26)/34):h<72?lerp(.92,1.05,(h-60)/12):1.05
export const growOf=h=>smooth(66,132,h)
export const hoursDead=(w,died)=>max(0,gameHours(w.s)-died)
// ---- human bones, on the same rest pose as the living
const sets=new Map()
export function skeleton(build,old=false){
 const key=build+'/'+old;if(sets.has(key))return sets.get(key)
 const m=new Mesh(),J=restPose(build).J,r=rng(old?911:313),c=()=>old?blend(tint(0xb0a684,.75+.3*r()),0x6b5a40,r()<.5?.45:.1):tint(0xe2d8be,.86+.18*r()),gone=()=>old&&r()<.3,y=h=>HIP+h
 const long=(a,b,w,bone)=>{if(gone())return;m.bone(bone).rod(a,b,w,w*.88,c(),7,M.rock);for(const e of [a,b])m.oval(e,w*1.6,w*1.35,w*1.6,c(),7,5,M.rock)}
 for(let i=0;i<15;i++){if(gone())continue;const f=i/14,h=lerp(.02,.56,f),z=lerp(-.05,-.03,f)-.03*sin(f*PI);m.bone(h<.12?0:h>.53?2:1).oval(v(0,y(h),z),.021,.014,.018,c(),7,4,M.rock);m.rod(v(0,y(h),z),v(0,y(h)-.012,z-.036),.007,.003,c(),4,M.rock)}
 for(let i=0;i<9;i++)for(const s of [-1,1]){if(gone())continue;const h=.47-i*.036,w=(.085+.036*sin((i+1)/9*2.4))*(.7+.3*build),pts=[];for(let j=0;j<=8;j++){const a=j/8*2.75;pts.push(v(s*w*sin(a)*1.12,y(h)-.05*(j/8)*(1.2-i*.03),-.045-.0+.105*(1-cos(a))*.92-.01))}m.bone(1).line(pts,.0062,c(),M.rock,5)}
 if(!gone())m.bone(1).box(v(0,y(.37),.142),.032,.17,.012,c(),M.rock)
 for(const s of [-1,1]){
  const q=J[s],A=s<0?3:6,L=s<0?9:12;m.bone(s<0?24:25).rod(v(s*.02,y(.475),.1),add(q.S,v(-s*.02,.02,.0)),.009,.008,c(),6,M.rock);m.bone(1).tri(v(s*.05,y(.44),-.085),v(s*.13,y(.45),-.08),v(s*.075,y(.3),-.095),c(),M.rock,v(0,0,-1))
  long(q.S,q.E,.0155,A);for(const o of [-.011,.011])if(!gone())m.bone(A+1).rod(add(q.E,v(o,0,0)),add(q.W,v(o*.8,0,0)),.0085,.0075,c(),5,M.rock)
  if(!gone())for(let f=0;f<4;f++){const w=q.W.clone().addScaledVector(q.d,.02);let p=add(w,v(s*.004*(f-1.5),0,.012*(f-1.5)));for(let k=0;k<3;k++){const n=p.clone().addScaledVector(q.d,.032-.006*k).add(v(-s*.006*k,0,.004*k));m.bone(A+2).rod(p,n,.0055,.005,c(),4,M.rock);p=n}}
  long(add(q.H,v(0,-.02,0)),q.K,.021,L);long(q.K,q.F,.0165,L+1);if(!gone())m.bone(L+1).rod(add(q.K,v(s*.022,-.03,-.012)),add(q.F,v(s*.018,.02,-.01)),.007,.007,c(),5,M.rock);m.bone(L).oval(add(q.K,v(0,.005,.034)),.021,.024,.011,c(),7,4,M.rock)
  if(!gone()){m.bone(L+2).oval(v(q.F.x,.045,q.F.z-.03),.022,.024,.034,c(),6,4,M.rock);for(let f=0;f<4;f++)m.rod(v(q.F.x+s*.008*(f-1.5),.045,q.F.z+.01),v(q.F.x+s*.014*(f-1.5),.018,q.F.z+.125),.007,.005,c(),4,M.rock)}
  // Hip blades
  m.bone(0).oval(v(s*.07,y(.02),-.012),.05,.068,.03,c(),8,5,M.rock);m.oval(v(s*.085,y(-.012),.004),.022,.022,.022,0x5a4f40,6,4,M.rock)
 }
 // Skull with sockets, nose, teeth, and a jaw on its own bone.
 const P=v(0,HIP+.586,.029);m.bone(2).oval(add(P,v(0,.152,-.012)),.074,.082,.092,c(),14,10,M.rock);m.oval(add(P,v(0,.098,.038)),.052,.05,.05,c(),10,7,M.rock);for(const s of [-1,1]){m.oval(add(P,v(s*.029,.121,.068)),.0195,.018,.016,0x1a1411,9,6,M.cloth);m.oval(add(P,v(s*.054,.098,.04)),.014,.012,.03,c(),7,5,M.rock)}m.tri(add(P,v(-.0105,.076,.0895)),add(P,v(.0105,.076,.0895)),add(P,v(0,.103,.0885)),0x1a1411,M.cloth,Z)
 for(let i=0;i<8;i++){const a=(i-3.5)*.21;m.box(add(P,v(sin(a)*.043,.057,.04+cos(a)*.043)),.0075,.013,.006,0xefe6cf,M.metal)}
 if(!gone()){m.bone(23);for(const s of [-1,1])m.line([add(P,v(s*.056,.075,.0)),add(P,v(s*.053,.03,.018)),add(P,v(s*.022,.018,.074)),add(P,v(0,.018,.08))],[.009,.0115,.012,.012],c(),M.rock,6);for(let i=0;i<8;i++){const a=(i-3.5)*.21;m.box(add(P,v(sin(a)*.041,.04,.036+cos(a)*.042)),.0072,.011,.006,0xe8dfc6,M.metal)}}
 sets.set(key,m.pack());return m
}
// ---- what grows over them
// Plants belong to the ground, not to the body. They need days on open soil, and when
// the body is taken away they stay where they are. lay is where it has been lying.
export function growthAt(w,o,x,z,h){
 const now=gameHours(w.s),s=w.s;let q=o.lay
 if(!q||(q.x-x)**2+(q.z-z)**2>.36){if(q&&growOf(now-q.at)>.12&&q.soil){(s.patches??=[]).push({zone:s.zone,x:q.x,z:q.z,g:+growOf(now-q.at).toFixed(2),n:q.n,k:q.k,at:now});if(s.patches.length>14)s.patches.shift()}
  q=o.lay={x:+x.toFixed(2),z:+z.toFixed(2),at:q?now:now-h,n:(x*7+z*3|0)&31,k:1,soil:!s.zone&&w.land.deck(x,z)==null&&!w.barren?.(x,z)&&!wild(w,x,z)}}
 return q.soil?growOf(min(h,now-q.at)):0
}
const wild=(w,x,z)=>w.town.rooms.some(o=>abs(x-o.mid.x)<o.hx+.4&&abs(z-o.mid.z)<o.hz+.4)
// What has grown where somebody lay, and slowly turns into the meadow round it.
export function drawPatches(w,r){for(const q of w.s.patches||[]){if(q.zone!==w.s.zone)continue;const e=r.cam.position;if((q.x-e.x)**2+(q.z-e.z)**2>576)continue;const u=q.g*(1-smooth(20,96,gameHours(w.s)-q.at));if(u>.03){const p=v(q.x,w.land.floor(q.x,q.z)-.02,q.z);if(r.visible(p,1.6))drawNature(r,p,u,q.n,1.05*q.k,w.land.slope(q.x,q.z))}}}
const green=new Map()
export function overgrowth(n){
 if(green.has(n))return green.get(n)
 const m=new Mesh(),r=rng(1200+n*77);for(let i=0;i<120;i++){const a=r()*TAU,q=.42+Math.sqrt(r())*.62,x=sin(a)*q,z=cos(a)*q*1.15,h=.12+.3*r()*(1.2-q*.6),t=r()*TAU,w=.014+.012*r(),c=blend(0x3f6b32,0x9fae48,r()),b=v(x,-.03,z),j=m.vertex(add(b,v(cos(t)*w,0,-sin(t)*w)),UP,tint(c,.5),M.blade,.6,0);m.vertex(add(b,v(-cos(t)*w,0,sin(t)*w)),UP,tint(c,.55),M.blade,.6,0);m.vertex(add(b,v(sin(t)*h*.35,h,cos(t)*h*.35)),UP,tint(c,1.25),M.blade,1,h);m.i.push(j,j+1,j+2)}
 for(let i=0;i<7;i++){const a=i*2.4+n,q=.55+.4*r();bouquet(m,v(sin(a)*q,-.02,cos(a)*q),.55+.5*r(),r,true)}
 for(let i=0;i<9;i++){const a=i*2.1+n*2,q=.5+.42*r(),h=.05+.07*r(),x=sin(a)*q,z=cos(a)*q,R=.03+.03*r(),red=i%3===0;m.rod(v(x,-.02,z),v(x+.01,h,z),.009,.007,0xe9dfc8,6,M.cloth);m.loft([[h-.012,R,R,x+.01,z],[h+.012,R*.86,R*.86,x+.01,z],[h+.03,R*.35,R*.35,x+.01,z],[h+.034,.002,.002,x+.01,z]],red?0xb8392a:0xb98a5a,8,M.skin);if(red)for(let k=0;k<4;k++)m.oval(v(x+.01+sin(k*1.7)*R*.55,h+.02,z+cos(k*1.7)*R*.55),.006,.003,.006,0xf6f0e2,5,3,M.cloth)}
 green.set(n,m.pack());return m
}
export function drawNature(r,p,g,seed,size=1,slope=null){
 if(g<.02)return
 const q=slope?new Matrix4().makeRotationFromQuaternion(new Quaternion().setFromUnitVectors(UP,slope)).setPosition(p):at(p),k=size*(.55+.45*g);r.draw(overgrowth(seed%3|0),mul(q,at(v(),seed*2.4,0,0,v(k,size*g,k))),p,1.6,1,false)
}
const speck=new Mesh().oval(v(),1,.7,1.3,0x17140f,4,3,M.cloth).pack()
export function drawFlies(r,p,t,k,seed){if(k<.05)return;const n=k*9|0;for(let i=0;i<n;i++){const a=t*(2.1+.4*(i%3))+i*2.4+seed,q=.25+.2*sin(t*1.7+i*3);r.draw(speck,at(v(p.x+q*sin(a),p.y+.24+.18*sin(t*3.1+i*1.9),p.z+q*cos(a*1.13)),a,0,0,.0075),p,.6,1,false)}}
