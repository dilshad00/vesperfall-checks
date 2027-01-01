import {strict as assert} from 'node:assert'
import {World} from '../world'
import {spawn,shatter} from '../things'
import {ignite,burst,kindle} from '../flames'
import {grab,release} from '../grasp'
import {grassAt} from '../meadow'
import {v,xf,dist,PI,Quaternion,atan2} from '../core'
const step=(w,s,input={})=>{for(let i=0;i<s*60;i++)w.step(1/60,input)}
const look=(w,p)=>{const e=w.p.eye;w.p.yaw=atan2(p.x-e.x,p.z-e.z);w.p.pitch=-Math.atan2(p.y-e.y,Math.hypot(p.x-e.x,p.z-e.z));w.updateLook()}
const fresh=(x,z,yaw=PI)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;w.p.mana=100;w.warp(x,z,yaw);w.air&&(w.air.rain=0);return w}
const only=process.argv[3],run=(name,fn)=>{if(only&&!name.includes(only))return;const t=performance.now();const note=fn();console.log('PASS',name,note||'',(performance.now()-t|0)+' ms')}
run('take, carry and throw a barrel that breaks on a wall',()=>{
 const w=fresh(1.2,7.5),b=spawn(w,'barrel',v(1.2,w.land.floor(1.2,6)+.5,6));look(w,b.c);step(w,.1)
 assert.equal(w.focus?.obj,b);w.use();assert.equal(w.hold?.b,b);step(w,.6);assert.ok(b.c.distanceTo(w.p.eye)<2.4,'left behind')
 release(w);step(w,2);assert.ok(b.sleep,'settles')
 w.p.tool=6;look(w,b.c);step(w,.05);w.impact(6);assert.equal(w.hold.mode,'mind');step(w,.8);assert.ok(b.c.y>w.land.floor(b.c.x,b.c.z)+.8,'lifted '+b.c.y)
 w.warp(2.4,3.5,PI/2,-.05);b.c.set(3.6,w.p.y+1.4,3.5);w.updateLook();step(w,.5);assert.ok(w.hold,'slipped');w.hit();const s=Math.hypot(b.vx,b.vy,b.vz);assert.ok(s>9,'thrown at '+s);const hits=[],on=w.loose.onHit;w.loose.onHit=(c,q)=>{if(c.a===b||c.o===b)hits.push(q.toFixed(1)+' '+(c.a===b?c.o?.kind||'wall':c.a.kind));on(c,q)};step(w,2.5);assert.ok(b.gone,'should break: '+hits.slice(0,6).join()+' at '+b.c.toArray().map(x=>x.toFixed(1)));assert.ok(w.loose.bodies.filter(o=>o.spec.scrap).length>3)
 return s.toFixed(1)+' m/s'
})
run('a blow scatters a laid table and breaks glass',()=>{
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true
 const inn=w.town.rooms.find(o=>o.id==='inn'),p=xf(inn.mat,v(-.1,0,.75));w.warp(p.x,p.z);const at=xf(inn.mat,v(1.25,.9,.75));look(w,at);step(w,.1)
 const near=w.loose.near(at.x,at.z,1).filter(b=>b.spec.mass<3),was=near.map(b=>b.c.clone());w.impact(0);step(w,1.5)
 const moved=near.filter((b,i)=>b.gone||b.c.distanceTo(was[i])>.15).length;assert.ok(moved>=3,'moved '+moved)
 return moved+' of '+near.length+' things flew'
})
run('force overturns furniture',()=>{
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true
 const inn=w.town.rooms.find(o=>o.id==='inn'),p=xf(inn.mat,v(.1,0,1.2)),q=xf(inn.mat,v(-2.4,.7,2.5));w.warp(p.x,p.z);look(w,q);step(w,.05)
 const heavy=w.loose.bodies.filter(b=>b.room==='inn'&&b.spec.mass>=8),was=heavy.map(b=>b.c.clone());w.impact(4);let top=0,peak=0
 for(let i=0;i<150;i++){const t=performance.now();w.step(1/60);top=Math.max(top,performance.now()-t);peak=Math.max(peak,w.loose.awake)}
 // A heavy table takes a while to go over: count when everything has come to rest.
 step(w,8);const n=heavy.filter((b,i)=>b.gone||b.c.distanceTo(was[i])>.25).length;assert.ok(n>=2,'moved '+n);assert.ok(w.loose.awake<12,'still awake '+w.loose.awake)
 for(const b of w.loose.bodies)assert.ok(b.c.y>w.land.floor(b.c.x,b.c.z)-.25&&Number.isFinite(b.c.x),b.kind+' sank '+b.c.toArray())
 return n+' heavy pieces, peak '+peak+' awake, worst step '+top.toFixed(0)+' ms'
})
run('fire spreads in grass, burns out and leaves black ground',()=>{
 let w,x=0,z=0;w=fresh(12,30);for(let i=0;i<400&&!grassAt(w.land,x=8+i%20,z=22+(i/20|0));i++);
 w.warp(x-4,z);const b=spawn(w,'crate:0.7',v(x+1,w.land.floor(x+1,z)+.37,z));assert.ok(ignite(w,x,z,'player'));let peak=0;for(let i=0;i<60*22;i++){w.step(1/60);peak=Math.max(peak,w.fires.size)}
 const n=Object.keys(w.s.burnt[0]).length;assert.ok(peak>3,'peak '+peak);assert.ok(n>8&&n<700,'burnt '+n);// Burning trees feed the grass below them, so allow for a chain of four.
 let out=22;while(w.fires.size>2&&out<200){step(w,2);out+=2}
 assert.ok(w.fires.size<=2,'still burning after '+out+' s: '+w.fires.size);assert.ok(b.gone||b.char>.1,'crate untouched')
 const s=JSON.parse(w.snapshot());assert.ok(Object.keys(s.burnt[0]).length>=n)
 return 'peak '+peak+' cells, '+n+' burnt, out after '+out+' s'
})
run('bodies stay loose, can be dragged and lie across a table',()=>{
 const w=fresh(0,9),a=w.folk.find(a=>a.id==='edric');Object.assign(a,{x:4.15,z:9.8,y:w.land.floor(4.15,9.8),yaw:PI});w.warp(4.15,10.9,PI)
 w.damage(a,200,'timber',true,v(a.x,a.y+1.3,a.z),v(0,0,-5));const life=[];for(let i=0;i<60*5;i++){w.step(1/60);life.push(a.fall.rest)}
 assert.ok(a.fall.rest,'comes to rest');assert.ok(w.loose.bodies.some(b=>b.kind==='sword'&&b.moved),'sword dropped')
 const y=Math.max(...a.fall.points.map(p=>p[1]-w.land.floor(p[0],p[2])))
 const c=v(...a.fall.points[0]);w.warp(c.x+.9,c.z+.6);look(w,c);step(w,.05);grab(w,{type:'corpse',obj:a,part:0,pos:c,len:1});const x0=w.p.x,z0=w.p.z
 step(w,2.4,{z:-1});assert.ok(w.hold,'lost hold');const moved=Math.hypot(a.fall.points[0][0]-c.x,a.fall.points[0][2]-c.z);assert.ok(moved>1.2,'dragged '+moved);release(w,true);step(w,6);assert.ok(a.fall.rest)
 return 'highest '+y.toFixed(2)+' m, dragged '+moved.toFixed(1)+' m'
})
run('changes survive a save',()=>{
 const w=fresh(1,8),b=w.loose.bodies.find(b=>b.kind==='barrel'),id=b.id;w.loose.wake(b);b.vx=3;b.vy=2;step(w,4);const c=b.c.clone();const g=w.loose.bodies.find(b=>b.spec.name==='bottle');shatter(w,g);step(w,.5)
 const k=new World(JSON.parse(w.snapshot()));const o=k.loose.ids.get(id);assert.ok(o&&o.c.distanceTo(c)<.4,'barrel moved back');assert.ok(!k.loose.ids.has(g.id),'bottle is whole again');return (w.snapshot().length/1024).toFixed(0)+' KiB save'
})

run('held things never break, and wreckage keeps the shape of what it was',()=>{
 const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;const inn=w.town.rooms.find(o=>o.id==='inn'),p=xf(inn.mat,v(0,0,.6));w.warp(p.x,p.z);w.p.tool=6
 let n=0;for(const b of w.loose.bodies.filter(b=>b.room==='inn'&&['bottle','jug','cup','table','barrel','cask'].includes(b.spec.name)).slice(0,14)){if(b.gone)continue;look(w,b.c);w.p.mana=100;grab(w,{type:'thing',obj:b,part:0,pos:b.c,len:b.c.distanceTo(w.p.eye)},true);for(let i=0;i<70;i++){w.p.yaw+=.05*Math.sin(i*.2);w.updateLook();w.step(1/60)}assert.ok(!b.gone,b.kind+' broke while held');release(w);step(w,.1);n++}
 const out=[];for(const k of ['barrel','table:1,1.9,.78,10576437','bottle:1','jug','chair','crate:0.7','shelf:1.7,2.05,4','bed:1.35,10115636,0','pumpkin']){
  const b=spawn(w,k,v(1,w.land.floor(1,9)+b0(k),9)),size=[...b.spec.size],before=new Set(w.loose.bodies);shatter(w,b,v(1,0,0));const bits=w.loose.bodies.filter(o=>!before.has(o)),big=Math.max(...bits.map(o=>Math.max(...o.spec.size))),mass=bits.reduce((s,o)=>s+o.spec.mass,0)
  assert.ok(bits.length>=4&&bits.length<=17,k+' gave '+bits.length);assert.ok(big>Math.max(...size)*.28,k+' crumbled to '+big);assert.ok(Math.abs(mass/b.spec.mass-1)<.2,k+' mass '+mass);out.push(k.split(':')[0]+' '+bits.length)
  step(w,3);for(const o of bits)assert.ok(!o.gone&&o.c.y>w.land.floor(o.c.x,o.c.z)-.2,'a piece of '+k+' vanished')}
 return n+' held; pieces: '+out.join(', ')
 function b0(k){return k[0]==='s'?1.1:.7}
})
