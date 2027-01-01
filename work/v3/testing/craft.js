// From the forest floor to a finished bow.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {spawn} from '../things'
import {RECIPES,craft,hindrance,camps,nearFire,plume} from '../craft'
import {pack} from '../shops'
import {learned,BOW} from '../equipment'
import {campfires} from '../country'
import {bag} from '../hold'
import {v,PI} from '../core'
const go=(w,t,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.step(1/60,i)}},w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(33,64,PI,.6);w.folk=[];const g=w.land.floor(33,62.6),at=(x,z,y=.1)=>v(x,g+y,z)
const look=o=>{const e=w.p.eye;w.p.yaw=Math.atan2(o.c.x-e.x,o.c.z-e.z);w.p.pitch=-Math.atan2(o.c.y-e.y,Math.hypot(o.c.x-e.x,o.c.z-e.z));w.updateLook()}
for(let i=0;i<4;i++)spawn(w,'stick',at(33+i*.1,62.6,.1+.06*i));const b=spawn(w,'bough:1,1.4,2',at(34.6,62.9,.3));go(w,1);const s=w.loose.bodies.find(o=>o.spec.name==='stick');look(s);assert.equal(w.target()?.obj?.spec?.name,'stick');w.use();assert.ok(w.p.stoop);go(w,1);assert.equal(pack(w.s).stick,4,'all in one go');assert.ok(!w.loose.bodies.some(o=>o.spec.name==='stick'))
look(b);w.use();go(w,1.8);assert.equal(pack(w.s).stick,7);assert.equal(pack(w.s).fibre,2);assert.ok(b.gone);console.log('PASS sticks gathered, a bough stripped')
w.s.bowless=true;w.s.arrows=0;assert.ok(!learned(w.s,BOW)&&!bag(w).some(q=>q.id==='bow0'));const R=id=>RECIPES.find(r=>r.id===id);assert.equal(hindrance(w,R('rope')),'Something is missing.');pack(w.s).fibre=6;assert.ok(craft(w,R('rope')));assert.equal(pack(w.s).rope,1);assert.ok(craft(w,R('bow')));assert.ok(learned(w.s,BOW)&&bag(w).some(q=>q.id==='bow0'));assert.equal(hindrance(w,R('bow')),'You have a bow.');assert.ok(!pack(w.s).rope&&pack(w.s).stick===4)
plume(w,{spec:{carcass:'hen'}});assert.equal(pack(w.s).feather,4);assert.ok(craft(w,R('arrows'))&&craft(w,R('arrows')));assert.equal(w.s.arrows,8);console.log('PASS rope, bow and eight arrows')
Object.assign(pack(w.s),{stick:3,billet:2,meat:1});assert.match(hindrance(w,R('roast')),/fire/);assert.ok(craft(w,R('fire')));assert.ok(nearFire(w)&&campfires(w).length);assert.ok(craft(w,R('roast')));assert.equal(pack(w.s).roast,1);const l=new World(JSON.parse(w.snapshot()));assert.equal(camps(l).length,1);w.s.day=(w.s.day||0)+2;assert.equal(camps(w).length,0);console.log('PASS a campfire, a roast, and the fire goes out after a day')
