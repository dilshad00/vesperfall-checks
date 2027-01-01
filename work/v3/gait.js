import {clips,sample,blend} from './moves'
import {clamp,smooth,lerp,sin,cos,abs,min,hypot,atan2,max,PI,TAU,v} from './core'
import {stage} from './fight'
// How the traveller goes. One state for the whole body, stepped with the world (going.js), and one pose
// for every moment of it (travel). The movements themselves were recorded from real people
// (convert-gaits.mjs); here they are chosen by speed and by the direction one goes as seen from the
// body, laid over each other footfall on footfall, and fitted to the ground that is really covered.
//   standing · turning on the spot · walk · brisk walk · jog · sprint · to the side · backward · ready to
//   fight · start and stop (surge) · dodge (tumble, hop, dash)
// p.walkYaw is where the body faces, always, and it never jumps.  p.going: the way it goes, seen from
// there (left +).  p.ready 0..1: a drawn weapon and an enemy near.  p.heft: how the steel hangs back.
const AHEAD=[['walkF',1.22],['briskF',1.72],['jogF',3.05],['runS',4.6]]
// Metres of ground for two steps, as measured, and carried on for speeds nobody recorded.
const LENGTH=[[0,.75],[.6,.95],[1.22,1.38],[1.72,1.67],[3.31,2.5],[4.85,3.2],[6.3,3.8],[12,5]],ASIDE=[[0,.45],[.5,.62],[1.3,.94],[2.5,1.4],[4,1.95],[12,3]]
const along=(T,s)=>{let i=0;while(i<T.length-2&&s>T[i+1][0])i++;return lerp(T[i][1],T[i+1][1],clamp((s-T[i][0])/(T[i+1][0]-T[i][0])))}
export const strideFor=(speed,going=0)=>lerp(along(LENGTH,speed),along(ASIDE,speed),smooth(.35,1.45,abs(going)))
const ROW=59,fresh=()=>new Float64Array(ROW),A=fresh(),B=fresh(),C=fresh(),D=fresh(),E=fresh(),E2=fresh()
const middles=new Map(),middle=name=>{let m=middles.get(name);if(!m){m=fresh();const n=clips[name].n;for(let i=0;i<n;i++){sample(name,i/n,E);for(let k=0;k<ROW;k++)m[k]+=E[k]/n}middles.set(name,m)}return m}
// A cycle whose feet cover `far` metres: they swing about their own middle, lift less and rock less when
// the steps are short.
function fitted(name,step,far,out){
 const c=clips[name],m=middle(name),k=clamp(far/c.far,0,1.7),y=min(1.12,.3+.7*k);sample(name,step,out)
 for(const q of [39,49]){out[q]=m[q]+(out[q]-m[q])*k;out[q+2]=m[q+2]+(out[q+2]-m[q+2])*k;out[q+1]=.11+(out[q+1]-.11)*y}
 out[1]=m[1]+(out[1]-m[1])*min(1,y);out[0]*=min(1,k);return out
}
// A recording that is averaged loses some of its life, and seen from far behind the rest looks flat. This
// gives it back: he rises and falls more, hips and shoulders turn against each other, the trunk rolls
// over the standing leg, the knee comes up. Every rotation is carried on from its own middle.
function lively(name,out,k){
 if(k<=0)return out;const m=middle(name);out[1]=m[1]+(out[1]-m[1])*(1+.55*k);out[0]*=1+.5*k
 for(const [q,gx,gy,gz] of [[3,.35,.7,1],[7,.45,.95,.8]]){
  const n=1/(hypot(hypot(m[q],m[q+1],m[q+2]),m[q+3])||1),a=-m[q]*n,b=-m[q+1]*n,c=-m[q+2]*n,d=m[q+3]*n,x=out[q],y=out[q+1],z=out[q+2],w=out[q+3]
  let X=w*a+x*d+y*c-z*b,Y=w*b-x*c+y*d+z*a,Z=w*c+x*b-y*a+z*d,W=w*d-x*a-y*b-z*c;if(W<0){X=-X;Y=-Y;Z=-Z;W=-W}X*=1+gx*k;Y*=1+gy*k;Z*=1+gz*k;W=Math.sqrt(Math.max(.01,1-X*X-Y*Y-Z*Z))
  const A=-a,B=-b,C=-c;let r=[W*A+X*d+Y*C-Z*B,W*B-X*C+Y*d+Z*A,W*C+X*B-Y*A+Z*d,W*d-X*A-Y*B-Z*C],l=1/hypot(hypot(r[0],r[1],r[2]),r[3]);for(let i=0;i<4;i++)out[q+i]=r[i]*l}
 for(const q of [39,49]){const up=out[q+1]-.14;if(up>0)out[q+1]+=up*.16*k}
 return out
}
// The people who were recorded are narrower in hips and shoulders than the traveller. Taken over as they
// are, his feet would fall on one line and his fists vanish before his chest. So: a foot under each hip,
// elbows a hand's breadth from the ribs, forearms ahead instead of across, and the lean of his speed.
function own(m,speed){
 const w=smooth(.4,1.2,speed),j=smooth(1.9,3.1,speed),s=smooth(3.8,5.4,speed)
 for(const [q,S] of [[39,-1],[49,1]]){const mean=S*.05;m[q]=mean+(m[q]-mean)*lerp(.8,.5,j)+S*(.018*w+.022*j);turnTo3(m,q+7,m[q+7]+S*.12*j,m[q+8],m[q+9])}
 for(const [q,S] of [[15,-1],[27,1]]){turnTo3(m,q,m[q]+S*(.07*w+.17*j),m[q+1],m[q+2]*(1+.3*j));const inward=m[q+3]*S<0;turnTo3(m,q+3,m[q+3]*(inward?1-.5*j:1)+S*.05*j,m[q+4],m[q+5])}
 const lean=.02*w+.085*j+.075*s;tip(m,7,lean);tip(m,3,lean*.35);return m
}
function turnTo3(m,k,x,y,z){const l=1/(hypot(x,y,z)||1);m[k]=x*l;m[k+1]=y*l;m[k+2]=z*l}
// Leans a rotation forward, as seen from the body.
function tip(m,k,a){const s=sin(a/2),c=cos(a/2),x=m[k],y=m[k+1],z=m[k+2],w=m[k+3];m[k]=c*x+s*w;m[k+1]=c*y-s*z;m[k+2]=c*z+s*y;m[k+3]=c*w-s*x}
export function forward(speed,step,far,out){
 let i=0;while(i<AHEAD.length-2&&speed>AHEAD[i+1][1])i++;const [a,s]=AHEAD[i],[b,z]=AHEAD[i+1],f=smooth(0,1,clamp((speed-s)/(z-s)));const go=.45*smooth(.6,1.4,speed)+.55*smooth(2,3.2,speed);lively(a,fitted(a,step,far,out),go);if(f>0)blend(out,lively(b,fitted(b,step,far,D),go*(b==='runS'?.55:1)),f);return own(out,speed)
}
// The body at this moment.
export function travel(a,time,out){
 const g=clamp(a.gait||0),r=clamp(a.ready||0),speed=a.speed||0,going=a.going||0,step=a.stride||0
 sample('stand',time/clips.stand.t,out);out[1]-=.004
 if(r>0){const q=stage('ready',0,pad);blend(out,q.m,r)}
 if(g>.004){
  const far=a.stepLength||strideFor(speed,going),c=cos(going),s=sin(going),w=smooth(.2,1.35,min(abs(going),PI-abs(going))),back=c<0
  if(back)fitted('gaitB',step,far*abs(c),B);else forward(speed,step,far*max(abs(c),.001),B)
  if(w>.002){
   // Slow and quick steps aside are two recordings; between them they are mixed, never switched.
   const side=s>0?'L':'R',q0=smooth(.55,1.35,speed),n=q0<1?fitted('gait'+side,step,far*abs(s),C):C;if(q0>0)q0<1?blend(n,fitted('run'+side,step,far*abs(s),E2),q0):fitted('run'+side,step,far*abs(s),n)
   const mixed=(x,y,f)=>k=>x[k]+(y[k]-x[k])*f,one=middle('gaitB'),mb=back?k=>one[k]:mixed(middle('walkF'),middle('jogF'),smooth(1.72,3.31,speed)),mc=mixed(middle('gait'+side),middle('run'+side),q0),feet=[]
   // Going aslant is going ahead and to the side at once: the ways of both feet add up.
   for(const q of [39,49])for(const k of [0,2])feet.push(q+k,lerp(mb(q+k),mc(q+k),w)+(B[q+k]-mb(q+k))+(n[q+k]-mc(q+k)))
   blend(B,n,w);for(let i=0;i<feet.length;i+=2)B[feet[i]]=feet[i+1]
  }
  // Backward and to the side one looks up, not at one's feet.
  if(back||w>.3)upright(B,7,.45*max(w,back?1:0));upright(B,11,.5)
  // The harder one runs, the more the whole body falls forward into it.
  if(r>0){upright(B,7,.35*r);B[1]-=.055*r}
  blend(out,B,smooth(0,1,g))
 }
 return out
}
const pad={}
// Takes pitch and roll out of a rotation, by a share: the head stays level while the body works.
function upright(m,k,share){const x=m[k],y=m[k+1],z=m[k+2],w=m[k+3],l=hypot(y,w)||1,s=w<0?-1:1,Y=y/l*s,W=w/l*s;let n=0;const o=[x*s*(1-share),y*s*(1-share)+Y*share,z*s*(1-share),w*s*(1-share)+W*share];for(const q of o)n+=q*q;n=1/Math.sqrt(n);for(let i=0;i<4;i++)m[k+i]=o[i]*n}
// ------------------------------------------------------------- the sword on the way
// While one goes, the arm hangs from its shoulder as an arm does, always equally bent, and swings a
// little about it: way is where the hand is from the shoulder. In a stance the hand has a place of its
// own (from between the feet). Then where the blade points: az round the body (0 ahead, minus to the
// right), el above the level.
const D2=PI/180,arm={stand:[-.2,-.97,.07,-20,-40],walk:[-.21,-.96,.09,-24,-35],jog:[-.36,-.86,-.3,-140,-27],run:[-.38,-.82,-.4,-148,-19]}
const place={ready:[-.27,1.035,.31,7,50],guard:[-.187,1.262,.461,84,28],air:[-.46,1.16,.0,-112,2],slide:[-.5,.66,.02,-150,12],land:[-.42,.98,.12,-70,-14]}
const five=(o,b,k)=>{for(let i=0;i<5;i++)o[i]+=(b[i]-o[i])*k}
export const REACH=.572
export function hold(a,m,shoulder,out={}){
 const g=clamp(a.gait||0),s=a.speed||0,r=clamp(a.ready||0),o=[...arm.stand],step=a.stride||0
 five(o,arm.walk,g*smooth(.3,1.2,s));const jog=g*smooth(2.1,3.2,s),run=g*smooth(3.9,5.4,s);five(o,arm.jog,jog);five(o,arm.run,run)
 // It swings against the leg of its own side, less than the free arm: there is a kilogram and a half in it.
 const calm=1-Math.max(a.guard||0,a.slide||0,a.air?1:0),W=g*calm*(1-.6*r),q=sin(TAU*(step+.02)),b=cos(TAU*(step*2+.1)),f=(.2*(1-jog)+.15*jog+.05*run)*q*W,y=o[1]*cos(f)+o[2]*sin(f),z=o[2]*cos(f)-o[1]*sin(f),l=REACH/hypot(o[0],y,z)
 o[0]=shoulder.x+o[0]*l;o[1]=shoulder.y+y*l;o[2]=shoulder.z+z*l;o[4]+=(2.5*b+4*q*(1-jog))*W;o[3]+=4*q*W
 // Places of the stances turn with the chest and sink with the hips.
 const yaw=2*atan2(m[8],m[10])*.55,put=p=>[p[0]*cos(yaw)+(p[2]-m[2])*sin(yaw)+m[0],p[1]+(m[1]-.93)*.8,-p[0]*sin(yaw)+(p[2]-m[2])*cos(yaw)+m[2],p[3],p[4]]
 let own=1;const go=(p,k)=>{if(k>0){five(o,put(p),k);own*=1-k}}
 go(place.ready,r*(1-.85*jog));if(a.air)go(place.air,.85);go(place.land,.4*(a.landed||0));go(place.guard,a.guard||0);go(place.slide,a.slide||0)
 const h=a.heft;if(h){o[3]+=h.a/D2;o[4]+=h.e/D2}
 const br=sin((a.now||0)*1.7);o[1]+=.003*br;o[4]+=.7*br
 const az=o[3]*D2+yaw*.45,el=o[4]*D2;out.hand=v(o[0],o[1],o[2]);out.blade=v(sin(az)*cos(el),sin(el),cos(az)*cos(el));out.jog=jog;out.own=own;return out
}
// Rolling over the shoulder: the steel lies out to the side, along the line one turns about, so it goes
// round with the body and never through the ground.
export function tucked(u,torso){
 const k=smooth(0,.16,u)*(1-smooth(.78,1,u));const dir=v(-.93,.05,.34).transformDirection(torso);dir.y*=.3;return {hand:v(-.4,.2,.2).applyMatrix4(torso),dir:dir.normalize(),k}
}
// ------------------------------------------------------------- stepping out of the way
// Three ways, chosen by the stick: a roll over the shoulder towards it, a hop back when it is at rest,
// and, facing an enemy, a low dash to the side. How far and how fast is told by the recording itself.
export const DODGES={roll:{t:.88,far:2.5},hop:{t:.5,far:1.45,act:'hop'},dash:{t:.54,far:1.9}}
const HOP=[[0,0],[.14,.03],[.3,.36],[.55,.84],[.72,.97],[1,1]]
export function covered(kind,f){f=clamp(f);if(kind==='roll'){const P=clips.tumble.path,x=f*(P.length-1),i=min(P.length-2,Math.floor(x));return (P[i]+(P[i+1]-P[i])*(x-i))/P.at(-1)}return along(HOP,f)}
