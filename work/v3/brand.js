import {v,add,sub,mix,align,at,mul,xf,rng,floor,sin,cos,min,max,clamp,hypot,smooth,PI,TAU,dist} from './core'
import {Mesh,MAT} from './mesh'
import {enchanted} from './shops'
import {victims} from './storm'
import {hostile} from './citizens'
import {hurtBeast} from './fauna'
import {flash,dust,embers} from './strikefx'
import {shake} from './combat'
// The enchanted sword, apart from its shape (swords.js) and its steel (steelwork.js): the golden
// lightning that never leaves it, what it does where it strikes, and the bolt that greets it from the sky.
const TIPS=[[-.186,.206],[.186,.206]]
// Lightning that crawls over it now: lines in the space of the sword (fist at y=.03, point at 1.24).
export function arcsOf(t,many=4){
 const out=[];for(let i=0;i<many;i++){
  const T=.15+.045*(i%3),x=t/T+i*.37,n=floor(x),u=x-n,r=rng(n*97+i*31+7);if(r()<(i?.3:.08))continue
  const s=r()<.5?-1:1,kind=r();let a,b,out1=.05
  if(kind<.55){const y=.18+.55*r();a=v(s*.045,y,0);b=v(-s*(r()<.5?.045:-.045),min(1.2,y+.28+.4*r()),0);out1=.06}
  else if(kind<.82){const q=TIPS[s<0?0:1];a=v(q[0],q[1],0);b=v(s*(.05+.05*r()),.5+.5*r(),0);out1=.03}
  else{a=v(s*.012,-.2,0);b=v(s*(.03+.1*r()),.125,0);out1=.07}
  const N=10,line=[],zz=(r()-.5)*.09;let jx=0;for(let k=0;k<=N;k++){const f=k/N,w=sin(PI*f);jx=jx*.45+(r()-.5)*.055;line.push(v(a.x+(b.x-a.x)*f+(s*out1+jx)*w,a.y+(b.y-a.y)*f+(r()-.5)*.025*w,zz*w+(r()-.5)*.03*w))}
  out.push({line,k:(1-u*u)*(.7+.5*r())})}
 return out
}
// In the world, for everybody to see. m: where the sword is; k: how much it burns.
export function drawBrand(w,r,m,k=1){
 const t=w.s.time,c=r.cam.position,o=xf(m,v(0,.4,0)),d=o.distanceTo(c);if(d>70||k<=0)return;const thick=max(1,d/2.4)
 for(const q of arcsOf(t,d>18?2:5)){const l=q.line.map(p=>xf(m,p));for(const [W,A] of [[.0042,1.5],[.017,.42]])r.ribbon(l.map((p,i)=>({x:p.x,y:p.y,z:p.z,w:W*thick*(1-.5*i/l.length),a:A*q.k*k})),12)}
 const y=[.22,.5,.78,1.06];for(const h of y){const p=xf(m,v(0,h,0));r.puff(p.x,p.y,p.z,.13,0,1,0,0,(.17+.04*sin(t*7+h*9))*k,9)}
 // The surge that runs along it, as in the steel itself.
 const beat=(r.time%1000*.31)%1,h=.1+beat*1.5;if(h<1.25){const p=xf(m,v(.02,h,0));for(const [o,R,a] of [[-.07,.07,.28],[0,.1,.42],[.07,.07,.28]]){const q=xf(m,v(.02,h+o,0));r.puff(q.x,q.y,q.z,R,0,0,0,0,a*k*(1-beat*.5),9)}void p}
}
// One straight piece of golden light, for the traveller's own eyes, where the sword is laid over the world.
let piece
export function goldBolt(){
 if(piece)return piece;const m=new Mesh();for(let c=0;c<3;c++){const t=c*PI/3,x=cos(t),z=sin(t);for(const [R,col,al] of [[1,[1.6,.86,.4],.32],[.2,[1.6,1.4,1.1],1]])for(const s of [-1,1]){const j=m.count,q=(d,y,a)=>m.vertex(v(x*d*s*R,y,z*d*s*R),v(-z,0,x),col,MAT.breeze,a,0);q(0,0,al);q(0,1,al);q(1,1,0);q(1,0,0);m.i.push(j,j+1,j+2,j,j+2,j+3)}}
 m.vapor=true;return piece=m.pack()
}
export function eyeBrand(w,draw,m){for(const q of arcsOf(w.s.time,3))for(let i=1;i<q.line.length;i++){const a=xf(m,q.line[i-1]),b=xf(m,q.line[i]);if(a.distanceTo(b)>1e-4)draw(goldBolt(),mul(align(a,b),at(v(),0,0,0,v(.011*q.k,1,.011*q.k))))}}
// ------------------------------------------------------------- what it does
const bolt=(w,a,b,k=1)=>{const l=w.arcs??=[];l.push({a:a.clone(),b:b.clone(),k,gold:1,born:w.s.time,seed:(w.number*7+l.length*13)%997});if(l.length>26)l.shift()}
const R=Math.random
function leap(w,from,far,power,most,skip){
 const done=new Set(skip?[skip]:[]);let n=0
 for(const q of victims(w,from,far,done)){if(n>=most)break;if(q.kind==='npc'?!hostile(w,q.o)||q.o.fall:q.kind!=='beast'||q.o.tame)continue;if(!w.space.line(from,q.c,.03,null,true))continue
  const d=sub(q.c,from).setY(0);if(d.lengthSq()<.01)d.set(0,0,1);d.normalize();bolt(w,from,q.c,.8);n++
  if(q.kind==='npc'){w.damage(q.o,power,'storm',true,q.c,d);if(q.o.hp>0){q.o.openUntil=max(q.o.openUntil||0,w.s.time+1);q.o.nextStrike=max(q.o.nextStrike||0,w.s.time+1.1)}}else hurtBeast(w,q.o,power,'storm',d,'player',q.c)}
 return n
}
// Steel has met flesh: thunder in the blow, and it leaps on to others who mean harm.
export function thunderHit(w,at0,dir,o,S=1,heavy=false){
 if(!enchanted(w))return;flash(w,at0,dir,1.5+.5*S);embers(w,at0,16,dir)
 for(let i=0;i<(heavy?6:4);i++){const a=R()*TAU,l=.5+.8*R();bolt(w,at0,add(at0,v(cos(a)*l+dir.x*.5,(R()-.25)*l,sin(a)*l+dir.z*.5)),.55)}
 leap(w,at0,heavy?7:5.2,heavy?70:45,heavy?6:3,o);w.fx('zap',at0,7);if(w.air)w.air.flash=max(w.air.flash||0,.3);shake(w,heavy?.55:.34);w.kick=max(w.kick||0,.6);w.hook.vibrate?.(30)
 if(heavy)skyBolt(w,at0,.6)
}
// A bolt from above, where there is sky.
export function skyBolt(w,p,S=1,harm=true){
 const open=w.s.zone!==1&&w.space.line(v(p.x,p.y+.7,p.z),v(p.x,p.y+13,p.z),.05,null,true);if(open){const top=v(p.x+(R()-.5)*7,p.y+27,p.z+(R()-.5)*7);bolt(w,top,p,1.9*S);bolt(w,top,p,1.1*S);if(w.air)w.air.flash=max(w.air.flash||0,.75*S)}
 const y=w.s.zone==null?p.y:w.land.floor(p.x,p.z)+.06;for(let i=0;i<7;i++){const a=i*TAU/7+R(),l=(1.1+1.4*R())*S;bolt(w,v(p.x,max(y,p.y-.2),p.z),v(p.x+cos(a)*l,w.land.floor(p.x+cos(a)*l,p.z+sin(a)*l)+.05,p.z+sin(a)*l),.5)}
 flash(w,p,v(0,1,0),1.9*S);embers(w,p,26,v(0,1,0));dust(w,v(p.x,y,p.z),v(0,1,0),1.6*S);w.fx(open?'thunder':'zap',p,0);shake(w,.6*S*clamp(1.3-dist(p,w.p)/40));if(harm)leap(w,p,4.6*S,70,6,null)
}
// The way the blade has gone just now: gold at the edge, sea green within, lightning along it.
export function drawSwing(w,r,g,at0){
 const t=w.s.time,n=g.length,life=q=>clamp(1-(t-q.t)/.3),d=dist(g[n-1].b,r.cam.position),thick=clamp(d/3,.5,1.6)
 for(const [f,W,A,kind] of [[1,.055,1.1,12],[.9,.12,.5,12],[.72,.17,.5,5],[.5,.18,.3,5],[.3,.14,.16,5]])r.ribbon(g.map((q,i)=>({...at0(q,f),w:W*thick*(.25+.75*i/(n-1)),a:A*q.k*life(q)*(i/(n-1))**.6})),kind)
 if(n>3)for(let j=0;j<3;j++){const c=rng(floor(t*26)*13+j*7+3),line=g.map(q=>{const p=at0(q,.62+.4*c()),s=.09;return {x:p.x+(c()-.5)*s,y:p.y+(c()-.5)*s,z:p.z+(c()-.5)*s,q}});for(const [W,A] of [[.005,1.5],[.02,.4]])r.ribbon(line.map(p=>({x:p.x,y:p.y,z:p.z,w:W*thick*1.6,a:A*p.q.k*life(p.q)})),12)}
}
void mix;void smooth;void hypot
