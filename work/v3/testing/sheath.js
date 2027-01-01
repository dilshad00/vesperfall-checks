import {strict as assert} from 'node:assert'
import {pose} from '../motion'
import {prop} from '../props'
import {BLADE} from '../sheath'
import {drawn,sheathe} from '../combat'
import {World} from '../world'
import {cycle} from '../moves'
import {v,xf} from '../core'
// Standing, running, rolling over the hips: the blade never leaves the scabbard sideways, and the hand stays on the hilt.
let worst=0,far=0,n=0
for(const speed of [0,1.4,3.4,6])for(let k=0;k<12;k++)for(let u=0;u<=.64;u+=.04){
 const a={role:'wayfarer',seed:6,hp:100,x:1,y:0,z:2,yaw:.7,action:'walk',gait:speed?1:0,speed,run:Math.max(0,Math.min(1,(speed-1.52)/3.11)),stride:k/12,stepLength:speed?cycle(speed):0,start:0,duration:1,wield:0,drawn:u,turning:0,surge:0},p=pose(a,3+k*.21,()=>0),sword=p.items.find(i=>i.mesh===prop('sword')).matrix,cover=p.items.find(i=>i.mesh===prop('scabbard')).matrix.clone().invert()
 // Points along the blade, in the space of the scabbard: those below its mouth must lie inside the leather.
 for(let y=.16;y<1.19;y+=.06)for(const x of [-.045,.045]){const w=y>1.03?Math.max(.004,.03*(1.19-y)/.16):Math.abs(x)*(1-.32*(y-.14)/.9),q=xf(cover,xf(sword,v(Math.sign(x)*w,y,0)));if(q.y>.02){worst=Math.max(worst,Math.abs(q.x)-.061,Math.abs(q.z)-.032);assert.ok(q.y<1.11,'through the end '+q.y)}}
 if(u===0){const q=xf(cover,xf(sword,v(0,.146,0)));assert.ok(Math.abs(q.y)<.02,'not all the way in')}
 if(u>.2)far=Math.max(far,p.hands[0].distanceTo(xf(sword,v(0,-.02,0))));n++
}
console.log('blade outside the leather by',(worst*1000).toFixed(1),'mm at most, hand off the hilt by',(far*100).toFixed(1),'cm');assert.ok(worst<.004);assert.ok(far<.09)
for(const wield of [0,1])for(const extra of [{},{air:true,vy:2},{swim:true},{roll:.4},{slide:.7},{guard:.6},{action:'swing',move:'slash'}])for(let u=0;u<=1.0001;u+=.01){const p=pose({role:'wayfarer',seed:6,hp:100,x:1,y:0,z:2,yaw:.7,action:'walk',gait:.6,speed:2,stride:u*3,start:3,duration:1,wield,drawn:Math.min(1,u),turning:0,surge:0,...extra},3+u,()=>0);assert.ok(p.bones.every(m=>m.elements.every(Number.isFinite))&&p.items.some(i=>i.mesh===prop(wield?'axe':'sword')),'moment '+u)}
const w=new World();w.p.mount=false;w.s.safe=true;w.p.view=1;w.p.armed=true;w.warp(0,30);w.p.armed=true;assert.ok(sheathe(w,false));let last=1,t=0;while(w.p.drawing&&t<3){w.step(1/60);t+=1/60;const d=drawn(w.p,w.s.time);assert.ok(d<=last+1e-9&&last-d<.06);last=d}assert.ok(t>.9&&t<1.2&&last===0,'home in '+t);assert.ok(sheathe(w,true));t=0;while(w.p.drawing&&t<3){w.step(1/60);t+=1/60}assert.ok(t>.5&&t<.8);console.log('PASS',n,'moments: in, out and back again')
