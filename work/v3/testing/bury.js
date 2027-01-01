// A hole anywhere, a body in it, the earth back on top.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {beginFall} from '../impact'
import {settleOn,spadeful} from '../dirt'
import {corpseRay} from '../grasp'
import {v,PI,hypot} from '../core'
const go=(w,t)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.step(1/60)}},w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(30,38.5,PI,.6);w.folk=[]
const X=30,Z=36,d=w.land.dirt,flat=w.land.floor(X,Z);let V=0;for(let i=0;i<5;i++)for(const [x,z] of [[0,-.5],[0,0],[0,.5],[.25,.25],[-.25,-.25]])V+=d.scoop(X+x,Z+z,.75,.2)
go(w,1.5);assert.ok(flat-w.land.floor(X,Z)>.6,'a pit of '+(flat-w.land.floor(X,Z)));const a=w.s.actors.find(a=>a.id==='crow');Object.assign(a,{zone:0,x:X,z:Z,y:w.land.floor(X,Z),yaw:0});w.folk=[a];a.hp=0;beginFall(w,a,v(0,0,-.3),6,'blow');go(w,7);const y0=a.fall.points[0][1];assert.ok(y0<flat-.3,'it lies in the pit')
let n=0,calm=0;while(calm<12&&n++<320){const q=a.fall.points[n%15];if(!a.fall.under)d.pour(q[0],q[2],.05,.42);settleOn(w,q[0],q[2],2);go(w,.15);calm=a.fall.under?calm+1:0}
assert.ok(a.fall.under,'covered after '+n+' spadefuls');const up=Math.max(...a.fall.points.map((q,i)=>q[1]-w.land.floor(q[0],q[2])));assert.ok(up<.02,'sticks out by '+up);assert.ok(Math.abs(a.fall.points[0][1]-y0)<.2,'it rose by '+(a.fall.points[0][1]-y0).toFixed(2))
assert.equal(corpseRay(w,v(X,flat+1.6,Z),v(0,-1,0),4),null,'nothing to grab');const l=new World(JSON.parse(w.snapshot()));assert.ok(l.s.actors.find(a=>a.id==='crow').fall.under);console.log('PASS buried in the open under',n,'spadefuls, and still there after loading')
for(let i=0;i<14&&a.fall.under;i++){for(const q of a.fall.points)d.scoop(q[0],q[2],.4,.1);settleOn(w,X,Z,2);go(w,.2)}assert.ok(!a.fall.under);console.log('PASS dug up again')
