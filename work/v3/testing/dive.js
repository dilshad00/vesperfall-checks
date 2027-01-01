// Diving and the places on the sea bed: node testing/sim.mjs testing/dive.js <down|air|places|chest|solid|cost>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {PI,hypot} from '../core'
import {shore} from '../layout'
import {places,chests,chestAt} from '../sunken'
import {tile} from '../seabed'
import {Mesh} from '../mesh'
import {rng} from '../core'
const part=process.argv[3],make=(off,z)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.warp(shore(z)+off,z,PI/2,0);w.folk=[];return w}
const go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.haunts=new Map();w.aquatic=true;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,i);f?.(k)}},look=(w,down)=>{w.p.pitch=down;w.updateLook();if(down*w.forward.y>0){w.p.pitch=-down;w.updateLook()}}
if(part==='down'){const w=make(40,60);go(w,1);assert.ok(w.p.swim&&!w.p.under,'swims on top');look(w,0);go(w,1.5,{z:1});assert.ok(!(w.p.sunk>.1),'straight on it stays up');look(w,.8);let low=9;go(w,6,{z:1},()=>low=Math.min(low,w.p.y-w.land.ground(w.p.x,w.p.z)));assert.ok(w.p.under&&w.p.sunk>2,'dives '+w.p.sunk);assert.ok(low>.1,'through the bottom '+low);const d=w.p.sunk;look(w,0);go(w,2);assert.ok(Math.abs(w.p.sunk-d)<.5,'hangs in the water');for(let i=0;i<8;i++){w.jump();go(w,.7)}assert.ok(!w.p.under&&w.p.sunk<.1,'jump brings one up '+w.p.sunk);w.warp(shore(60)-20,60,0,0);go(w,1);assert.ok(!w.p.swim&&!w.p.sunk);console.log('PASS down: dived',d.toFixed(1),'m and came up')}
if(part==='air'){const w=make(60,60);w.p.hp=100;go(w,1);look(w,.8);go(w,4,{z:1});look(w,0);assert.ok(w.p.under);let hurt=0;go(w,75,{},k=>{if(w.p.hp<100&&!hurt)hurt=k/60});assert.ok(w.p.breath<=0);assert.ok(hurt>25&&hurt<60||w.s.safe,'air for '+hurt);for(let i=0;i<9;i++){w.jump();go(w,.7)}go(w,4);assert.ok(w.p.breath>.9,'breathes again');console.log('PASS air: gone after',hurt?hurt.toFixed(0)+' s':'a while (nobody is hurt in safe mode)')}
if(part==='places'){let n=0;for(const q of places)for(const far of [false,true]){const m=new Mesh();q.build(m,rng(q.id.length*991+q.z*7+3),far);assert.ok(!m.v.some(Number.isNaN),q.id);assert.ok(m.count<65000,q.id+' has '+m.count);n+=!far}for(const [i,j] of [[20,3],[22,-5],[6,-6],[0,-3]])for(const near of [true,false]){const m=new Mesh();void m;const t=tile({land:make.land??=make(40,60).land},i,j,near);assert.ok(t.v.length/12<65000&&!t.v.some(Number.isNaN))}const w=make(62,62);w.p.swim=true;w.s.found=undefined;go(w,1);look(w,.8);go(w,4,{z:1});assert.ok(w.s.found?.heron,'the ship is noticed');console.log('PASS places:',n)}
if(part==='chest'){const w=make(60,60),q=places.find(q=>q.id==='heron');go(w,1);w.p.under=true;const c=chestAt(w,q);assert.ok(chests(w).length>=1);w.p.x=c.x;w.p.z=c.z+1.6;w.p.sunk=20;go(w,.3);w.p.yaw=PI;const e=w.p.eye;w.p.pitch=Math.atan2(e.y-c.y,hypot(c.x-e.x,c.z-e.z));w.updateLook();const t=w.target();assert.equal(t?.type,'chest','sees '+t?.type);const m=w.s.purse||0;w.use();assert.ok((w.s.purse||0)>m+30);assert.ok(!chests(w).some(([o])=>o===q));console.log('PASS chest')}
if(part==='solid'){const w=make(60,-78),q=places.find(q=>q.id==='temple'),x=q.x();go(w,1);w.p.x=x-4;w.p.z=q.z;w.p.sunk=20;go(w,.3);let near=9;w.p.yaw=PI/2;look(w,0);w.p.yaw=PI/2;w.updateLook();go(w,5,{z:1},()=>near=Math.min(near,hypot(w.p.x-x,w.p.z-q.z)));assert.ok(near>1,'swims through the altar '+near);console.log('PASS solid')}
if(part==='cost'){const w=make(60,60);go(w,2);const T=[];for(let i=20;i<26;i++)for(let j=2;j<8;j++){const t=performance.now();tile(w,i,j,true);T.push(performance.now()-t)}T.sort((a,b)=>a-b);assert.ok(T.at(-1)<160);console.log('PASS cost: a tile of the sea floor takes',T[18].toFixed(0),'ms, most',T.at(-1).toFixed(0))}
process.exit(0)
