import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,hypot} from '../core'
import {DRAW,drawn} from '../combat'
import {DRAWS} from '../sheath'
const step=(w,t,i={})=>{for(let k=0;k<Math.round(t*60);k++)w.step(1/60,i)}
const open=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(152,4,PI/2);w.p.view=1;w.step(1/60);w.step(1/60);return w}
let w=open(),x=w.p.x
step(w,.2,{z:1,run:true});const early=hypot(w.p.vx,w.p.vz);step(w,1,{z:1,run:true});const top=hypot(w.p.vx,w.p.vz)
assert.ok(early<top*.9&&top>5.4,'Speed must build '+early+' '+top)
step(w,.05,{z:-1,run:true});assert.ok(w.p.plantUntil>w.s.time);console.log('PASS momentum and planted turn, sprint '+top.toFixed(2)+' m/s')
w=open();step(w,1.1,{z:1,run:true});x=w.p.x;assert.ok(w.dodge({z:1})&&w.p.slide);step(w,.5,{z:1,run:true});assert.ok(w.p.slide);step(w,1.6,{z:1,run:true});assert.ok(!w.p.slide&&w.p.x-x>5)
w=open();x=w.p.x;assert.ok(w.dodge({z:1})&&w.p.dodge&&!w.p.slide);step(w,.8);const d=w.p.x-x;assert.ok(d>1.2&&d<3,'Roll '+d);console.log('PASS slide from a sprint, roll from standing, '+d.toFixed(2)+' m')
w=open();const box={id:'wall',minX:w.p.x+.5,maxX:w.p.x+2,minZ:2,maxZ:6,x:w.p.x+1.2,z:4,y0:-9,y1:w.p.y+1.6};w.space.insert(box)
w.jump();assert.ok(w.p.climb,'Climb a 1.6 m wall');step(w,1.1);assert.ok(!w.p.climb&&Math.abs(w.p.y-box.y1)<.06&&!w.p.air,'On top at '+w.p.y+' wanted '+box.y1)
w=open();w.space.insert({...box,y1:w.p.y+2.6});w.jump();assert.ok(!w.p.climb&&w.p.air,'Too high to climb');console.log('PASS climbing a wall, and jumping when it is too high')
w=open();assert.equal(drawn(w.p,w.s.time),1);w.sheathe();step(w,.1);assert.ok(drawn(w.p,w.s.time)<1);step(w,DRAWS.home);assert.equal(drawn(w.p,w.s.time),0)
step(w,1.2,{z:1,run:true});assert.ok(hypot(w.p.vx,w.p.vz)>top+.3,'Faster with the weapon away');step(w,.5)
w.equip(0);assert.ok(w.p.drawing);step(w,DRAW+.06);w.hit();assert.ok(w.p.swing,'The strike follows the draw');step(w,1)
step(w,19);assert.notEqual(w.p.armed,false,'It stays in the hand until it is put away');w.equip(0);assert.equal(w.p.armed,false,'The button of the sword puts it away');step(w,1.2);w.hit();assert.ok(!w.p.swing&&!w.p.drawing,'What is put away does not strike');w.equip(0);assert.ok(w.p.armed&&w.p.drawing,'and the same button draws it');step(w,1);w.equip(1);assert.ok(w.p.armed&&w.p.drawing)
w=new World(JSON.parse(w.snapshot()));assert.ok(!w.p.slide&&!w.p.climb&&!w.p.drawing);console.log('PASS draw, sheathe, strike from the hip, quiet sheathing and reload')
