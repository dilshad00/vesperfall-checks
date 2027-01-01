// From tree to sticks, with the player's own axe.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,dist,atan2,hypot,sub} from '../core'
import {limbPlace,plan} from '../woodcraft'
const part=process.argv[3]||'',go=(w,t)=>{for(let i=0;i<t*60;i++){w.halt=0;w.step(1/60)}}
export const face=(w,p)=>{const e=w.p.eye;w.p.yaw=atan2(p.x-e.x,p.z-e.z);w.p.pitch=-atan2(p.y-e.y,hypot(p.x-e.x,p.z-e.z));w.updateLook()}
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(-20,36,PI);w.folk=[];w.p.tool=1;w.p.armed=true;w.p.axe=64;const o=[...w.wilds.trees.values()].filter(o=>!o.felled&&o.size>.9&&o.size<1.5&&hypot(o.x+20,o.z-36)<22).sort((a,b)=>hypot(a.x+20,a.z-36)-hypot(b.x+20,b.z-36))[0];return [w,o]}
const round=(w,o,a,d=1.75)=>{w.warp(o.x+Math.sin(a)*(o.rad+d),o.z+Math.cos(a)*(o.rad+d),a+PI);w.folk=[];w.beasts=[]},blow=(w,p)=>{face(w,p);w.hit();for(let i=0;i<70&&(w.p.swing||!i);i++){w.halt=0;w.beasts=[];w.p.stamina=100;w.step(1/60)}}
if(!part||part==='fell'){
 const [w,o]=start();round(w,o,.4);let n=0;blow(w,v(o.x,o.y+1,o.z));n++;const d=o.cut.d,deep=d.indexOf(Math.max(...d))*15,want=(.4*180/PI);assert.ok(Math.abs(((deep-want+540)%360)-180)<24,'the notch is at '+deep+', the axe came from '+want);const back=d[(d.indexOf(Math.max(...d))+12)%24];assert.ok(back<3,'untouched on the far side')
 for(;n<4;n++)blow(w,v(o.x,o.y+1,o.z));round(w,o,1.9);while(!o.felled&&n++<30)blow(w,v(o.x,o.y+1,o.z));assert.ok(o.felled&&n>=6&&n<=16,'strokes '+n);assert.ok(w.s.stumps[o.id].d.some(x=>x>60));const b=w.timber.bodies[0];assert.ok(b.butt);w.warp(o.x-6,o.z-6);go(w,7);assert.ok(!b.tree&&b.limbs.length>=6&&b.r0>b.r1);console.log('PASS felled with',n,'strokes, boughs',b.limbs.length)
 const s=new World(JSON.parse(w.snapshot())),q=s.timber.get(b.id);assert.deepEqual(q.limbs,b.limbs);assert.equal(q.r0,b.r0);assert.ok(s.s.stumps[o.id].d)
 // boughs
 let k=0;for(let g;(g=w.timber.bodies.find(b=>b.limbs))&&k++<40;){const L=limbPlace(g,g.limbs[0]),h=Math.hypot(L.dir.x,L.dir.z)||1,x=L.root.x+L.dir.x/h*1.5,z=L.root.z+L.dir.z/h*1.5;w.warp(x,z,0);w.folk=[];w.beasts=[];w.wilds.trees.clear();const P=L.root.clone().lerp(L.mid,.7);face(w,P);blow(w,P)}assert.ok(!w.timber.bodies.some(b=>b.limbs),'boughs left');assert.equal(w.timber.bodies.length,1,'the trunk was cut too');const br=w.loose.bodies.filter(o=>o.spec.name==='bough');assert.ok(br.length>=5);console.log('PASS boughs cut off with',k,'strokes,',br.length,'lie on the ground')
}
if(!part||part==='split'){
 const [w]=start(),x=-20,z=30;w.warp(x,z+1.9,PI);w.loose.bodies.length=0;const b=w.timber.spawnLoad(v(x,w.land.floor(x,z)+.25,z),{len:8,rad:.2,axis:v(1,0,0)},'player');b.r0=.24;b.r1=.1;go(w,1.5);let n=0
 while(w.timber.bodies.some(b=>b.len>2.34)&&n++<40){const b=w.timber.bodies.find(b=>b.len>2.34),q=plan(b,b.c,w.forward),p=b.c.clone().addScaledVector(b.axis,q.u);w.warp(p.x,p.z+1.5,PI);blow(w,p)}
 assert.ok(!w.timber.bodies.some(b=>b.len>2.34),'long ones left');const logs=w.timber.bodies.length;assert.ok(logs>=4);const l=w.timber.bodies[0];const mass=l.mass;for(let i=0;i<8&&w.timber.bodies.includes(l);i++){w.warp(l.c.x-l.len/2-1,l.c.z,PI/2);blow(w,l.c.clone().addScaledVector(l.axis,-.4*Math.sign(l.axis.x)*l.len*.8))}
 const half=w.timber.bodies.filter(b=>b.part===.5);assert.equal(half.length,2,'halves '+w.timber.bodies.map(b=>b.part||1));assert.ok(Math.abs(half[0].mass*2/mass-1)<.35);go(w,1.5);assert.ok(half.every(b=>b.sleep||b.vel.length()<.2));console.log('PASS',logs,'logs, one of them split into halves of',half[0].mass.toFixed(0),'kg')
 const s=new World(JSON.parse(w.snapshot()));assert.equal(s.timber.bodies.filter(b=>b.part===.5).length,2)
 for(let i=0;i<12&&w.timber.bodies.includes(half[0]);i++){const h=half[0],e=h.axis.x>0?-1:1;w.warp(h.c.x-h.len/2-1,h.c.z,PI/2);blow(w,h.c.clone().addScaledVector(h.axis,e*.3*h.len))}
 const q=w.timber.bodies.filter(b=>b.part===.25);assert.equal(q.length,2,'quarters');go(w,1);for(let i=0;i<12&&w.timber.bodies.includes(q[0]);i++){const h=q[0],e=h.axis.x>0?-1:1;w.warp(h.c.x-h.len/2-1,h.c.z,PI/2);blow(w,h.c.clone().addScaledVector(h.axis,e*.3*h.len))}
 assert.equal(w.loose.bodies.filter(o=>o.spec.name==='stick').length,4);console.log('PASS halves, quarters, sticks')
}
