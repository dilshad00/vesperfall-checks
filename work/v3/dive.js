import {sin,cos,abs,min,max,clamp,smooth,hypot,approach} from './core'
import {waterNow} from './flood'
import {splash} from './water'
import {shore} from './layout'


// Under the surface. Whoever swims and looks down while going forward dives; looking up, or
// Jump, brings one back. A breath lasts most of a minute. p.sunk is how far below the
// ordinary swimming height the traveller is, p.breath what is left of the air (1 to 0).
const BREATH=52
export function dive(w,input,dt,surface,bed){
 const p=w.p,f=w.forward,go=clamp(input.z||0,-1,1),side=abs(input.x||0),t=w.s.time,was=p.sunk||0;let want=0
 if(go>.1&&(was>.05||f.y<-.36))want=f.y*(input.run?3.1:2.2)*go;else if(go<-.1&&was>.05)want=-f.y*1.1
 if(p.rise>t)want=2.6
 p.dv=approach(p.dv||0,want,5,dt);{const s=hypot(p.vx||0,p.vz||0);p.prone=approach(p.prone||0,was>.25&&(s>.5||abs(p.dv)>.6)?1:0,3,dt);p.nose=approach(p.nose||0,clamp(-Math.atan2(p.dv,max(.6,s)),-1.2,.9),3,dt)}const most=max(0,surface-1.04-bed-.42);p.sunk=clamp(was-p.dv*dt,0,most);if(p.sunk<=0||p.sunk>=most)p.dv*=.5
 const under=p.eye.y<surface-.05;if(under!==!!p.under){p.under=under;splash(w,p,under?.55:.7,surface);w.fx('splash',p.eye,0);if(!under&&p.breath<.55)w.say('Air!',1)}
 const lung=w.s.pearl?2.4:1;if(under){p.breath=max(0,(p.breath??1)-dt/(BREATH*lung)*(input.run&&go>.1?1.5:1));if(p.breath<.34&&!p.gasp){p.gasp=1;w.say('Your air is running out. Up!',2.2)}if(p.breath<=0&&!(p.choke>t)){p.choke=t+1.3;w.hitPlayer(9);w.hook.vibrate?.(60)}
  if(!w.silent&&w.number%34===0)for(let i=0;i<3;i++)(w.bubbles??=[]).push({x:p.eye.x+f.x*.35+(Math.random()-.5)*.12,y:p.eye.y-.12,z:p.eye.z+f.z*.35+(Math.random()-.5)*.12,r:.012+.03*Math.random(),born:t+i*.12,s:Math.random()*9,top:surface})
 }else{p.breath=min(1,(p.breath??1)+dt/2.6);if(p.breath>.6)p.gasp=0}
 void side;return p.sunk
}
export const surfaceAgain=p=>{p.sunk=0;p.dv=0;p.prone=0;if(p.under)p.under=false;p.breath=min(1,(p.breath??1)+.02)}
// ------------------------------------------------------------- what the last pass needs
export function deepView(w,r){
 if(w.s.zone)return null;const e=r.cam.position,q=waterNow(e.x,e.z);if(!q||e.y>q.y-.01)return null;const sea=!!q.sea||e.x>shore(e.z)-3,c=r.cam,m=c.matrixWorld.elements
 return {deep:[q.y-e.y,sea?0:1,1,w.s.time%900],at:[e.x,e.y,e.z],spin:[m[0],m[1],m[2],m[4],m[5],m[6],m[8],m[9],m[10]],lens:[1/c.projectionMatrix.elements[0],1/c.projectionMatrix.elements[5]]}
}
const h=n=>{const x=sin(n*127.1)*43758.5453;return x-Math.floor(x)}
// Bubbles, and the fine snow that always drifts in the sea.
export function drawDeepWater(w,r){
 const t=w.s.time,e=r.cam.position,q=w.s.zone?null:waterNow(e.x,e.z)
 if(w.bubbles?.length){w.bubbles=w.bubbles.filter(b=>t-b.born<9&&b.y+1.1*(t-b.born)<b.top);for(const b of w.bubbles){const a=t-b.born;if(a<0)continue;const R=b.r*(1+.12*a);r.puff(b.x+.06*sin(a*5+b.s),b.y+1.1*a,b.z+.06*cos(a*4+b.s),R*2.2,0,1,0,0,.55,9)}}
 if(!q||e.y>q.y)return;const B=11,n=w.heavy?46:90;for(let i=0;i<n;i++){const d=[.12+.1*h(i+3),-.05-.06*h(i+5),.09*h(i+7)],P=[0,1,2].map(j=>{const o=[e.x,e.y,e.z][j],a=h(i*3.1+j*17.7)*B+d[j]*t+.2*sin(t*.4+i+j),u=((a-o)%B+B)%B;return o-B/2+u});if(P[1]>q.y-.05||P[1]<w.land.ground(P[0],P[2]))continue;const l=hypot(P[0]-e.x,P[1]-e.y,P[2]-e.z);if(l<.5)continue;r.puff(P[0],P[1],P[2],.018+.026*h(i*7.3),0,1,0,0,(.35+.3*h(i))*(1-smooth(3.6,5.5,l)),9)}
}

