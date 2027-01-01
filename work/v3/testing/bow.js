import {strict as assert} from 'node:assert'
import {World} from '../world'
import {lob,loose,speedOf,damageOf,placed} from '../bow'
import {make} from '../fauna'
import {species} from '../critters'
import {spawn} from '../things'
import {setHour} from '../days'
import {larder} from '../hunt'
import {v,PI,hypot} from '../core'
const part=process.argv[3]||'',go=(w,t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){w.halt=0;w.step(1/60,typeof i==='function'?i(k):i);if(f?.())return k/60}return null}
const open=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(33,67.5,PI,0);w.folk=[];w.fauned=true;return w},look=(w,p)=>{const e=w.p.eye;w.p.yaw=Math.atan2(p.x-e.x,p.z-e.z);w.p.pitch=Math.atan2(e.y-p.y,Math.hypot(p.x-e.x,p.z-e.z));w.updateLook()}
if(!part||part==='shots'){
 // The sum behind an aimed arrow, and its real flight, meet.
 for(const D of [8,20,34]){const w=open(),from=v(33,24,66),to=v(33,22,66-D),a=loose(w,from,lob(from,to,speedOf(1)),'x',1);let best=9;for(let i=0;i<240&&!a.done&&!a.stuck;i++){w.step(1/60);best=Math.min(best,a.p.distanceTo(to))}assert.ok(best<1.1+.02*D,D+' m: missed by '+best.toFixed(2))}
 const w=open();w.equip(13);assert.equal(w.p.tool,13);const n=w.s.arrows??24;go(w,1.4,{cast:true});assert.ok(w.p.bow.draw>.97&&w.p.raised>.9);go(w,.1);assert.equal(w.arrows.length,1);assert.equal(w.s.arrows,n-1);const fast=w.arrows[0].v.length();assert.ok(fast>32);go(w,4);assert.ok(w.arrows[0]?.stuck,'it sticks somewhere');
 go(w,.6);w.pressed=true;go(w,.05);go(w,.8);assert.equal(w.arrows.length,2,'a tap is a quick shot');assert.ok(w.arrows[1].draw<.45)
 // A crate takes the arrow along, and it can be taken back.
 const c=spawn(w,'crate:0.8',v(33,w.land.floor(33,60)+.42,60));go(w,.3);look(w,c.c);w.p.nextShot=0;go(w,1.2,{cast:true});go(w,1);const a=w.arrows.find(a=>a.stuck?.body===c);assert.ok(a,'in the crate');const p0=placed(w,a).o;c.c.x+=1;c.c.y+=.5;const p1=placed(w,a).o;assert.ok(Math.abs(p1.x-p0.x-1)<1e-6);const left=w.s.arrows;w.p.x=p1.x;w.p.z=p1.z+.6;w.p.y=c.c.y-.8;go(w,.2);assert.ok(w.s.arrows>left,'picked up');console.log('PASS draw, loose, stick, move along, pick up')
}
if(!part||part==='game'){
 const w=open(),b=make(w,'deer',33,55,'d1',Math.random,{x:33,z:55,r:3});b.yaw=PI/2;b.state='graze';b.until=1e9;w.beasts=[b];w.equip(13);const hp=b.hp;w.s.safe=true;look(w,v(33,b.y+species.deer.h*.75+.12,55));go(w,1.15,{cast:true},()=>{b.x=33;b.z=55;b.speed=0;b.fear=0;return false});go(w,.8);assert.ok(b.hp<hp,'the deer is hit '+b.hp+'/'+hp);const a=w.arrows.find(a=>a.stuck);assert.ok(a);let n=0;while(b.hp>0&&n++<9){loose(w,v(b.x,b.y+.8,b.z+3),v(0,0,-40),'player',1);go(w,.4)}assert.ok(b.hp<=0);go(w,1);assert.ok(w.arrows.some(a=>a.stuck?.body?.spec.carcass==='deer'),'arrows stay in the body');assert.ok(damageOf(1,true)>damageOf(1)*1.9)
 const t=w.s.actors.find(a=>a.id==='crow');Object.assign(t,{zone:0,x:33,z:58,y:w.land.floor(33,58),hp:74,yaw:0,nextStrike:1e9});w.folk=[t];loose(w,v(33,t.y+1.15,62),v(0,0,-42),'player',1);go(w,.3);assert.ok(t.hp<74,'a robber is hit');console.log('PASS game and people: hit, kept in the body, more in the head')
}
if(!part||part==='hunt'){
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.weather={kind:'clear',until:1e9,count:0};setHour(w.s,8);w.wild=true;w.warp(-58,-2,PI,0);const g=w.s.actors.find(a=>a.id==='garrick'),h=w.s.actors.find(a=>a.id==='hollis'),seen=[],m0=larder(w.s).meat;const T=Date.now()
 for(let i=0;i<60*420;i++){w.halt=0;w.step(1/60);if(w.s.clock>15)w.s.clock=9;const s=g.prey?.step;if(s&&s!==seen[seen.length-1])seen.push(s);const o=g.prey?.body;if(o?.carried&&i%30===0&&g.prey.at<w.s.time-3)assert.ok(hypot(o.c.x-g.x,o.c.z-g.z)<.5&&o.c.y>g.y+1.2,'the load slipped');if(larder(w.s).meat>m0)break}
 console.log(seen.join(' > '),'·',g.task,'· coins',g.coins,'· Hollis:',h.task,'·',(w.s.time|0)+' s,',((Date.now()-T)/1000|0)+' s real');assert.ok(['stalk','aim','watch','fetch','open','carry'].every(s=>seen.includes(s)));assert.ok(g.coins>0&&larder(w.s).meat>m0&&larder(w.s).hides>0);console.log('PASS a hunt from the first track to the butcher’s hook')
}
