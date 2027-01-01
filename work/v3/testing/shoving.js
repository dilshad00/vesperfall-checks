// Hands on what stands in the way: the right hand for the right side, both for wide things, none for what cannot be.
// Doors open under the palm, people step aside and stay on their feet, stools go over, a barrel slides, a counter stays.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,PI,xf,hypot,at,mul} from '../core'
import {figureOf} from '../wayfarer'
import {palmsOf,fallen,setUpright} from '../shoving'
import {choicesFor} from '../choices'
import {rooms} from '../rooms'
import {orient} from '../physics'
const fresh=()=>{const w=new World();w.s.safe=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];w.wild=true;return w}
const open=w=>{w.folk=w.folk.filter(a=>hypot(a.x-70,a.z-30)>30);w.beasts=[]}
const arms=(w,on)=>{w.p.tool=0;w.p.armed=on}
const run=(w,n,input,each)=>{for(let i=0;i<n;i++){w.halt=0;w.step(1/60,input);each?.(i)}}
// A level, empty place to try things: the road by the farm.
const place=w=>{w.warp(52,24,PI/2,0);w.folk=[];w.beasts=[];return {x:52,z:24}}
const only=process.argv[3]||''
if(!only||only==='side'){
 for(const [side,hand] of [[.5,1],[-.5,0]])for(const view of [0,1]){
  const w=fresh(),o=place(w);arms(w,false);w.p.view=view;const y=w.land.floor(o.x+1.5,o.z-side)
  // Walking east: left is north, which is minus z.
  const b=w.spawnThing('stool',v(o.x+1.5,y+.24,o.z-side)),c=w.spawnThing('crate:0.9',v(o.x+1.5,y+.48,o.z-side));w.loose.remove(b);let most=[0,0],err=0,n=0
  run(w,75,{z:1},()=>{const P=palmsOf(w);if(P)for(const j of [0,1])most[j]=Math.max(most[j],P.k[j]);if(P&&P.k[hand]>.97){const H=figureOf(w).hands[hand];err+=H.distanceTo(P.at[hand]);n++}})
  console.log(side>0?'on the left':'on the right',view?'third person':'first person','right hand',most[0].toFixed(2),'left',most[1].toFixed(2),'palm off by',(err/Math.max(1,n)).toFixed(3),'moved',(c.c.x-o.x-1.5).toFixed(2))
  assert.ok(most[1-hand]<.1,'the other hand pushes too');assert.ok(most[hand]>.9,'the hand on that side does not push');assert.ok(c.c.x-o.x-1.5>.15,'it does not move');assert.ok(!n||err/n<.16,'the palm is not on it')
 }
 console.log('PASS the hand on the side of the thing')
}
if(!only||only==='steel'){
 const w=fresh(),o=place(w);arms(w,true);const y=w.land.floor(o.x+1.5,o.z);w.spawnThing('crate:1',v(o.x+1.5,y+.53,o.z));let R=0,L=0;run(w,70,{z:1},()=>{const P=palmsOf(w);if(P){R=Math.max(R,P.k[0]);L=Math.max(L,P.k[1])}});console.log('with the sword drawn: right',R.toFixed(2),'left',L.toFixed(2));assert.ok(R<.05&&L>.9);console.log('PASS the sword hand stays with the sword')
}
if(!only||only==='things'){
 for(const [kind,h,input,want] of [['stool',.24,{z:1},'goes'],['barrel',.5,{z:1},'goes'],['barrel',.5,{z:1,run:true},'goes'],['counter:3',.52,{z:1},'stays'],['crate:1',.53,{z:1,run:true},'goes']]){
  const w=fresh(),o=place(w);arms(w,false);const y=w.land.floor(o.x+1.9,o.z),b=w.spawnThing(kind,v(o.x+1.9,y+h,o.z+.04));if(!b){console.log('no',kind);continue}run(w,30,{});const x0=b.c.x;let P=0;run(w,110,input,()=>{P=Math.max(P,...(palmsOf(w)?.k||[0]))});const d=b.c.x-x0
  console.log(kind,input.run?'at a run':'at a walk','moved',d.toFixed(2),'upright',b.R[4].toFixed(2),'hands',P.toFixed(2),'speed of it',hypot(b.vx,b.vz).toFixed(1));assert.ok(Number.isFinite(b.c.x)&&b.c.y>y-.3&&b.c.y<y+2);if(kind==='barrel')assert.equal(b.R[4]>.8,!input.run,'a barrel slides at a walk and goes over at a run');if(want==='goes')assert.ok(d>.25,kind+' does not give way');else assert.ok(Math.abs(d)<.06,kind+' should stand')
 }
 console.log('PASS light things go, heavy ones are leant on')
}
if(!only||only==='people'){
 for(const fast of [false,true]){const w=fresh();place(w);const a=w.s.actors.find(a=>a.id==='jonas')||w.s.actors[4];w.folk=[a];arms(w,false);run(w,5,{});const hp=a.hp;let k=0,near=9;const x=w.p.x+1.7,z=w.p.z-.1;let way=0
  run(w,fast?60:95,{z:1,run:fast},i=>{if(i===0){a.x=x;a.z=z;a.actionLocked=null;a.seat=-1}w.folk=[a];k=Math.max(k,...(palmsOf(w)?.k||[0]));near=Math.min(near,hypot(a.x-w.p.x,a.z-w.p.z))})
  way=hypot(a.x-x,a.z-z);console.log(a.id,fast?'run into':'walked into','hands',k.toFixed(2),'nearest',near.toFixed(2),'stepped',way.toFixed(2),'walker came',(w.p.x-52).toFixed(2),'hp',a.hp,a.reel>0?'reeled':'');assert.ok(k>.8,'no hand on him');assert.equal(a.hp,hp);assert.ok(!a.fall);assert.ok(w.p.x-52>(fast?2.2:2.4),'he blocks the way');assert.ok(near>.3)}
 console.log('PASS people step aside and keep their feet')
}
if(!only||only==='doors'){
 const w=fresh();let n=0,good=0;for(const d of w.doors.slice(0,7)){if(d.room.type==='gate')continue;const e=xf(d.room.mat,v(.05,0,d.z+2.2)),g=xf(d.room.mat,v(.05,0,d.z-1));w.warp(e.x,e.z,Math.atan2(g.x-e.x,g.z-e.z),0);w.folk=[];arms(w,false);let k=0,worst=0,first=null;run(w,80,{z:1},()=>{const P=palmsOf(w);const m=Math.max(...(P?.k||[0]));if(m>.5&&first==null)first=Math.abs(d.open);k=Math.max(k,m)});n++;const ok=k>.8&&Math.abs(d.open)>(rooms[d.room.type].gate?.15:.7);if(ok)good++;console.log(d.room.id||d.room.type,'hand',k.toFixed(2),'open when it is there',first?.toFixed(2),'then',d.open.toFixed(2))}
 assert.ok(n>2&&good>=n-1,'doors without hands '+good+'/'+n);console.log('PASS doors open under the palm')
}
if(!only||only==='upright'){
 for(const [kind,h] of [['stool',.24],['barrel',.5]]){const w=fresh(),o=place(w);arms(w,false);const y=w.land.floor(o.x+1,o.z),b=w.spawnThing(kind,v(o.x+1,y+h+.1,o.z));b.q.setFromAxisAngle(v(0,0,1),1.5);orient(b);w.loose.wake(b);run(w,60,{});assert.ok(fallen(b),kind+' does not lie');const list=choicesFor(w,{type:'thing',obj:b,pos:b.c.clone(),len:1},true).map(c=>c.label);assert.equal(list[0],'Set upright');setUpright(w,b);let k=0;run(w,150,{},()=>{k=Math.max(k,palmsOf(w)?.k[1]||0)});console.log(kind,'upright',b.R[4].toFixed(2),'hands',k.toFixed(2),'height',(b.c.y-y).toFixed(2));assert.ok(b.R[4]>.95&&!fallen(b)&&k>.5)}
 console.log('PASS set upright')
}
