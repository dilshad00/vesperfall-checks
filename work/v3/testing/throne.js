// The throne hall: up both stairs, along the galleries, down again; nothing blocks the doors, nobody drops through.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {NAVE,STAIRS,DAIS,stairAt} from '../throne'
import {v,xf,hypot,atan2,abs} from '../core'
import {shatter} from '../things'
import {placesOf} from '../homelife'
const w=new World();w.s.safe=true;const o=w.town.rooms.find(o=>o.id==='royal'),p=w.p,inv=o.mat.clone().invert(),to=(x,z)=>xf(o.mat,v(x,0,z)),L=()=>xf(inv,v(p.x,p.y,p.z)),h=()=>p.y-o.floor
const go=(path,run=false,limit=14)=>{for(const [x,z] of path){const q=to(x,z);let t=0;while(hypot(p.x-q.x,p.z-q.z)>.4&&t<limit){p.yaw=atan2(q.x-p.x,q.z-p.z);w.updateLook();w.halt=0;w.step(1/60,{z:1,run});t+=1/60}const l=L();assert.ok(hypot(p.x-q.x,p.z-q.z)<.55,'stuck at '+l.x.toFixed(2)+','+h().toFixed(2)+','+l.z.toFixed(2)+' on the way to '+x+','+z)}}
const s=to(0,8.6);p.mount=false;w.warp(s.x,s.z);w.folk=[];for(let i=0;i<30;i++)w.step(1/60)
for(const e of [-1,1])for(const run of [false,true]){
 go([[0,-3],[0,-5.4],[0,-7.75]],run);assert.ok(abs(h()-DAIS[6].y)<.12,'on the dais '+h());go([[e*1.95,-7.6],[e*2.0,-8.6]],run);go([[e*5.1,-8.65]],run);assert.ok(abs(h()-stairAt(L().x))<.2,'on the stair '+h());go([[e*7.4,-8.65],[e*8.6,-8.5],[e*8,-6.5],[e*7.8,0],[e*7.8,8.6]],run);assert.ok(abs(h()-NAVE.gallery)<.1,'on the gallery '+h())
 // Against the parapet and the rail of the well: nobody walks through.
 const q=to(e*5,4.8);for(let i=0;i<120;i++){p.yaw=atan2(q.x-p.x,q.z-p.z);w.updateLook();w.halt=0;w.step(1/60,{z:1})}assert.ok(h()>5,'over the parapet');go([[e*7.8,6.4],[e*7.8,-6],[e*8.6,-8],[e*8.4,-8.65],[e*5,-8.65],[e*2,-8.6],[e*1.95,-7.6],[0,-7],[0,-3]],run);assert.ok(h()<.2)}
console.log('PASS up both stairs, along the galleries and down again')
// Every door of the nave.
go([[0,3.8],[-.3,5],[-1.1,5.15]]);go([[0,5.2],[4.4,5.2],[6.6,5.2],[4.4,5.2],[0,5.2],[-4.4,5.2],[-6.6,5.2],[-4.4,5.2],[0,5.2],[0,-4.6],[-4.4,-4.6],[-6.6,-4.6],[-4.4,-4.6],[0,-4.9],[1,-5.2],[4.4,-5.0],[6.6,-4.6]]);console.log('PASS all four doors')
// Under the stair one walks upright.
{const a=to(-7,-7.4);w.warp(a.x,a.z);assert.ok(h()<.3,'under the gallery '+h());go([[-7,-8.3]],false,3);assert.ok(h()<.3)}console.log('PASS room below the stair')
{const n={};for(const b of w.loose.bodies)if(b.room==='royal'){n[b.spec.name]=(n[b.spec.name]||0)+1;assert.ok(b.c.y>o.floor-.1,b.spec.name+' fell')}assert.ok(n.stall===18&&n.feast===4,JSON.stringify(n));const b=w.loose.bodies.find(b=>b.spec.name==='stall'),was=w.loose.bodies.length;shatter(w,b,v(0,1,1));assert.ok(w.loose.bodies.length>was+1);console.log('PASS '+w.loose.bodies.filter(b=>b.room==='royal').length+' loose things: '+JSON.stringify(n))}
{const w=new World(),o=w.town.rooms.find(o=>o.id==='royal'),q=placesOf(w,o).list.filter(p=>p.kind==='seat');assert.ok(q.length>=20,'seats '+q.length);console.log('PASS '+q.length+' places to sit')}
