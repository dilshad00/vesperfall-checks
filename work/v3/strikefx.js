import {v,hypot,sin,cos,min,max,clamp,smooth,TAU} from './core'
import {cloud} from './blast'
import {drawSwing} from './brand'
// What one sees when steel meets something: a star of light that stands for a few pictures, long
// sparks that fly on in the direction of the blow, fall and bounce, and dust from cloth and earth.
//   w.flashes=[{p,born,S,tone,spin,sparks}]     tone 0 steel (white gold), 1 the pale hand (sea green)
const R=Math.random,span=(a,b)=>a+(b-a)*R()
export function flash(w,p,dir,S=1,tone=0){
 if(w.silent)return;const l=w.flashes??=[],d=v(dir?.x||0,dir?.y||0,dir?.z||0);if(d.lengthSq()>.001)d.normalize()
 const n=Math.round((tone?13:17)*min(1.7,.55+.6*S)),floor=w.land.floor(p.x,p.z)
 l.push({p:v(p.x,p.y,p.z),born:w.s.time,S,tone,spin:R()*TAU,floor,sparks:Array.from({length:n},()=>{const q=v(span(-1,1),span(-.5,1),span(-1,1)).normalize().multiplyScalar(span(.4,1)).addScaledVector(d,span(.5,1.7)).multiplyScalar(span(2.2,7.5)*(.6+.5*S));q.y+=span(.3,1.8);return {v:q,life:span(.18,.62)*(.8+.3*S),w:span(.002,.0052)*(.8+.3*S)}})})
 if(l.length>14)l.shift()
}
// Glowing grains struck off by steel: thin, many, white where they are young and red before they die.
// They fly in a fan away from the blow, fall, spring off the ground once or twice and go out.
export function embers(w,p,n=6,dir=null){
 if(w.silent)return;const l=w.flashes??=[],floor=w.land.floor(p.x,p.z),k=min(44,Math.round(8+n*2.1))
 l.push({p:v(p.x,p.y,p.z),born:w.s.time,S:0,tone:0,spin:0,floor,sparks:Array.from({length:k},(_,i)=>{const slow=i%5===0,q=v(span(-1,1),span(-.25,1),span(-1,1)).normalize().multiplyScalar(slow?span(.4,1.5):span(1.6,6.2));if(dir)q.addScaledVector(dir,span(.5,2.4));q.y+=span(.4,1.9);return {v:q,life:slow?span(.7,1.25):span(.22,.7),w:slow?span(.0022,.0036):span(.0016,.0042),slow}})})
 if(l.length>14)l.shift()
}
// Where such a grain is after u seconds: slowed by the air, thrown back by the ground.
function grain(q,s,u){
 const g=slowG(s),f=(1-Math.exp(-1.7*u))/1.7;let y=q.p.y,vy=s.v.y,t=u,k=1;for(let i=0;i<3;i++){const h=max(0,y-q.floor-.012),hit=(vy+Math.sqrt(vy*vy+2*g*h))/g;if(t<hit){y+=vy*t-.5*g*t*t;break}t-=hit;y=q.floor+.012;vy=(g*hit-vy)*.34;k*=.8;if(vy<.25){break}}
 return {x:q.p.x+s.v.x*f*k,y,z:q.p.z+s.v.z*f*k}
}
const slowG=s=>s.slow?4.2:9.4
// Dust that is knocked out of clothes and torn off the ground.
export function dust(w,p,dir,S=1){
 if(w.silent)return;const t=w.s.time,d=dir||v();for(let i=0,n=Math.round(3+4*S);i<n;i++)cloud(w,{p:v(p.x+span(-.2,.2)*S,p.y+span(-.15,.2),p.z+span(-.2,.2)*S),v:v(d.x*span(.4,2)*S+span(-.7,.7),span(.1,.9),d.z*span(.4,2)*S+span(-.7,.7)),born:t+.02*i,life:span(.4,.9)*(.8+.3*S),r0:.07*S,r1:span(.22,.44)*(.6+.45*S),heat:0,cool:1,kind:1,alpha:.17,drag:3.4,hold:.12})
}
// The path of the blade just now, as a breath of light in the air.
export function drawStrikes(w,r){
 const t=w.s.time,l=w.flashes,e=r.cam.matrixWorld.elements
 if(l?.length){w.flashes=l.filter(q=>t-q.born<1.3)
  for(const q of w.flashes){const a=t-q.born;if(a<0)continue;// Close to the eye the star must not fill the whole view.
   const p=q.p,S=q.S*clamp(hypot(p.x-e[12],p.y-e[13],p.z-e[14])/3.2,.4,1),k=q.tone?5:4,star=q.S?clamp(1-a/.17):0
   if(star>0){const g=star*star,L=S*(.34+.5*smooth(0,.05,a));r.puff(p.x,p.y,p.z,S*(.75+.5*a*6),0,q.tone?1:0,0,0,1.15*g,9);r.puff(p.x,p.y,p.z,S*.3,0,q.tone?1:0,0,0,1.6*g,9)
    for(let i=0;i<4;i++){const b=q.spin+i*TAU/8+(i%2?.12:0),f=L*(i%2?.5:1)*(i===0?1.5:1),x=cos(b)*f,y=sin(b)*f,X=e[0]*x+e[4]*y,Y=e[1]*x+e[5]*y,Z=e[2]*x+e[6]*y;r.ribbon([{x:p.x-X,y:p.y-Y,z:p.z-Z,w:.002,a:.2*g},{x:p.x,y:p.y,z:p.z,w:.034*S*(i%2?.7:1),a:1.2*g},{x:p.x+X,y:p.y+Y,z:p.z+Z,w:.002,a:.2*g}],q.tone?5:12)}}
   for(const s of q.sparks){if(a>s.life)continue;const f=a/s.life,tail=s.slow?.016:.034,heat=(1.75-1.45*f)*(s.slow?.75+.25*sin(t*37+s.v.x*9):1);r.ribbon([max(0,a-tail),max(0,a-tail*.45),a].map((u,i)=>({...grain(q,s,u),w:s.w*(.3+.35*i)*(1-.45*f),a:(i?i:.12)*.62*heat*(1-f**4)})),k)}}
 }
 const b=w.edgeTrail;if(b?.length>1){w.edgeTrail=b.filter(q=>t-q.t<(q.storm?.3:.13));const g=w.edgeTrail;if(g.length>1){const at0=(q,f)=>({x:q.a.x+(q.b.x-q.a.x)*f,y:q.a.y+(q.b.y-q.a.y)*f,z:q.a.z+(q.b.z-q.a.z)*f});if(g[0].storm)drawSwing(w,r,g,at0);else for(const [f,W,A] of [[.96,.05,.5],[.72,.1,.2],[.46,.1,.1]])r.ribbon(g.map((q,i)=>({...at0(q,f),w:W*(.3+.7*i/(g.length-1)),a:A*(i/(g.length-1))*(1-(t-q.t)/.14)*q.k})),q0(g))}}
}
const q0=g=>g[0].tone?5:1
