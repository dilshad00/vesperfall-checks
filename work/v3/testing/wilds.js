// Homes, doors, water, animals and decay, each in its own short run.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {homes,waterAt,LAKE,lakeR} from '../places'
import {rooms} from '../rooms'
import {spawn} from '../things'
import {hurtBeast} from '../fauna'
import {species,critter,critterPose,bonesOf} from '../critters'
import {framePose as gaitPose,frameOf as gaitFrame,pace as gaitPace,footAt} from '../critters'
import {fowl,bird,birdPose} from '../birds'
import {herdPose,rigOf,strideOf,clipped} from '../herd'
import {skeleton,rotOf,phase,gameHours} from '../decay'
import {v,xf,PI,atan2,hypot} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const start=(x,z,yaw=0)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(x,z,yaw);return w}
const walk=(w,to,limit=40,near=.6)=>{let t=0;while(hypot(w.p.x-to[0],w.p.z-to[1])>near&&t<limit){w.p.yaw=atan2(to[0]-w.p.x,to[1]-w.p.z);w.updateLook();w.step(1/60,{z:1});t+=1/60}return t<limit}
run('doors swing open for whoever walks in and close behind them',()=>{
 let n=0;for(const id of ['farm','barn','mill','hut','mere','watch','inn','healer','salt2']){
  const w=start(0,20),d=w.doors.find(d=>d.room.id===id),D=rooms[d.room.type].d,a=xf(d.room.mat,v(0,0,D+2.6)),b=xf(d.room.mat,v(0,0,D-1.15));w.warp(a.x,a.z);assert.ok(Math.abs(d.open)<.02,id+' starts open')
  let top=0;const to=[b.x,b.z];for(let i=0;i<60*6&&hypot(w.p.x-to[0],w.p.z-to[1])>.35;i++){w.p.yaw=atan2(to[0]-w.p.x,to[1]-w.p.z);w.updateLook();w.step(1/60,{z:1});top=Math.max(top,Math.abs(w.doors.find(d=>d.room.id===id).open))}
  assert.ok(hypot(w.p.x-to[0],w.p.z-to[1])<.6,id+' cannot be entered, stuck at '+xf(d.inv,v(w.p.x,w.p.y,w.p.z)).toArray().map(x=>x.toFixed(2)));assert.ok(top>.7,id+' opened only '+top)
  for(let i=0;i<60*6;i++)w.step(1/60);assert.ok(Math.abs(d.open)<.12,id+' stays open '+d.open);w.warp(a.x,a.z);w.p.yaw=d.room.type?atan2(b.x-a.x,b.z-a.z):0;w.p.pitch=0;const e=xf(d.room.mat,v(.1,0,D+1.4));w.warp(e.x,e.z,atan2(b.x-e.x,b.z-e.z),.12);w.step(1/60);assert.equal(w.focus?.type,'door',id+' focus '+w.focus?.type);w.use();for(let i=0;i<60;i++)w.step(1/60);assert.ok(Math.abs(d.open)>.9,id+' E does not open');n++}
 return n+' houses'
})
run('ways lead on foot from the road to every home',()=>{
 for(const [name,path] of [['farm',[[57,-4],[56,1],[53,8],[50.6,10]]],['mill',[[53,24],[55,28.5],[64,29]]],['tower',[[54,18.4],[70,18.4],[84,19],[93,21],[104,29],[110,42],[105,53],[98,54],[98,50]]],['lake house',[[84,-7.6],[84,-13],[84,-30],[84.6,-39],[82.8,-47],[82.4,-55.6]]],['cabin',[[-50,4.4],[-51.4,-2],[-50,-10.6]]]]){
  const w=start(...path[0]);for(const p of path.slice(1))assert.ok(walk(w,p),name+': blocked at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1)+' on the way to '+p)}
})
run('water carries, floats, sinks and ripples',()=>{
 const w=start(70,-20.6),y=waterAt(60,-24.4).y,log=spawn(w,'barrel',v(66,.6,-24.2)),anvil=spawn(w,'anvil',v(64,.6,-24.2));for(const b of [log,anvil])w.loose.wake(b);const x0=log.c.x;for(let i=0;i<60*9;i++)w.step(1/60)
 assert.ok(log.c.y>y-.35&&log.c.y<y+.5,'barrel at '+log.c.y);assert.ok(log.c.x-x0>2.5,'drifted '+(log.c.x-x0));assert.ok(anvil.c.y<y-.6,'anvil floats '+anvil.c.y)
 const s=start(LAKE.x+LAKE.rx-1.5,LAKE.z+4.5);assert.ok(lakeR(s.p.x,s.p.z)<1.2);walk(s,[LAKE.x,LAKE.z],14,4);assert.ok(s.p.swim&&Math.abs(s.p.y-(LAKE.level-1.04))<.09,'swims at '+s.p.y);assert.ok(s.ripples.rev>60,'no rings')
 s.p.yaw=PI/2;for(let i=0;i<60*24&&s.p.swim;i++)s.step(1/60,{z:1});assert.ok(!s.p.swim,'cannot leave the lake');return 'drift '+(log.c.x-x0).toFixed(1)+' m'
})
run('every species is well formed, alive and afraid of the right things',()=>{
 for(const k of Object.keys(species))for(const d of [0,1]){const m=critter(k,d),n=m.v.length/12;assert.ok(m.v.every(Number.isFinite)&&n<9000,k);for(let i=0;i<n;i++){const c=m.v[i*12+10];assert.ok(c%32<28&&(c/32|0)%32<28,k+' bone '+c)}for(const a of [{gait:1,run:0},{gait:1,run:1},{graze:1},{lie:1}])for(const b of critterPose(k,{x:0,y:0,z:0,yaw:1,stride:.3,...a},1,()=>0))assert.ok(b.elements.every(Number.isFinite),k)}
 for(const k of Object.keys(fowl))for(const o of [false,true])assert.ok(bird(k,o).v.every(Number.isFinite)&&birdPose(k,{x:0,y:0,z:0,yaw:0,seed:1,air:o?1:0},1).length===6)
 const w=start(56,18);w.s.safe=false;for(let i=0;i<60*8;i++)w.step(1/60);const kinds=new Set(w.beasts.map(b=>b.kind));assert.ok(kinds.size>=9,'only '+[...kinds]);for(const b of w.beasts.filter(b=>b.home.pen))assert.ok(b.x>56.6&&b.x<82.4&&b.z>19.6&&b.z<28,b.kind+' left the pasture '+b.x+','+b.z)
 const q=start(-60,6);let deer=null;for(let k=0;k<1;k++){for(let i=0;i<30;i++)q.step(1/60);deer=q.beasts.find(b=>['deer','stag','rabbit','hare'].includes(b.kind)&&q.space.free(b.x+3,b.z,.4))}q.s.safe=false;q.warp(deer.x+3,deer.z);const at=q.beasts.find(b=>['deer','stag','rabbit','hare'].includes(b.kind)&&hypot(b.x-q.p.x,b.z-q.p.z)<8)||deer,d0=hypot(at.x-q.p.x,at.z-q.p.z);for(let i=0;i<60*3;i++)q.step(1/60);assert.ok(hypot(at.x-q.p.x,at.z-q.p.z)>d0+4||!q.beasts.includes(at),at.kind+' did not flee')
 return kinds.size+' kinds round the farm'
})
run('the dead pass through five stages, give meat while fresh, and are saved',()=>{
 for(const k of Object.keys(species))for(const old of [false,true])assert.ok(bonesOf(k,old).v.every(Number.isFinite));assert.ok(skeleton(1).v.every(Number.isFinite)&&skeleton(.9,true).v.every(Number.isFinite))
 assert.deepEqual([1,18,40,75,150].map(phase),[0,1,2,3,4]);assert.ok(rotOf(1)===0&&rotOf(40)>.5&&rotOf(40)<1&&rotOf(80)>1)
 const w=start(-60,6);for(let i=0;i<20;i++)w.step(1/60);const b=w.beasts.find(b=>species[b.kind]);hurtBeast(w,b,999,'blade',v(1,0,0),'player');for(let i=0;i<60*5;i++)w.step(1/60);const o=w.loose.bodies.find(o=>o.spec.carcass);assert.ok(o&&o.sleep,'no carcass at rest');assert.ok(w.s.killed[b.id]!=null)
 const food=w.s.food,e=o.c;w.warp(e.x+1.1,e.z);w.p.yaw=-PI/2;w.p.pitch=-Math.atan2(e.y-w.p.eye.y,1.1);w.updateLook();w.p.tool=0;w.step(1/60);w.impact(0);assert.ok(w.s.food>food,'no meat')
 const k=new World(JSON.parse(w.snapshot())),c=k.loose.bodies.find(o=>o.spec.carcass);assert.ok(c&&c.died!=null&&gameHours(k.s)-c.died<9);return o.spec.title
})

{ // A standing hoof stays where it is while the body moves over it.
 for(const k of ['goat','badger'])for(const run of [0,1]){
  const F=gaitFrame(k),len=F.top*gaitPace(run),A=[];let stood=0,worst=0
  for(let i=0;i<=400;i++){const u=i/100,z=u*len,a={x:0,y:0,z,yaw:0,stride:u,gait:1,run,seed:1},c=footAt(u,run),m=gaitPose(k,a,0,()=>0)[6+3*F.legs.findIndex(L=>L.f<0&&L.s>0)+2],L=F.legs.find(L=>L.f<0&&L.s>0),p=new m.elements.constructor(3);const e=m.elements;p[2]=e[2]*L.F.x+e[6]*L.F.y+e[10]*L.F.z+e[14]
   if(c[2]===0&&A.length){worst=Math.max(worst,Math.abs(p[2]-A[A.length-1]));stood++}if(c[2]===0)A.push(p[2]);else A.length=0}
  assert.ok(stood>60&&worst<len*.006,k+' slides '+worst+' per hundredth of '+len)}
 console.log('PASS hooves and paws stay planted')
}

{ // Animals that move by an artist's clips: every foot has a time in each round when it stays put on the ground.
 for(const k of Object.keys(species).filter(clipped))for(const run of [0,.42,1]){
  const L=strideOf(k,run),P=rigOf(k),feet=P.chains.filter(c=>c.kind==='leg').map(c=>c.nodes[c.nodes.length-1]),n=48,track=feet.map(()=>[])
  for(let i=0;i<=n;i++){const u=i/n,m=herdPose(k,{x:0,y:0,z:u*L,yaw:0,stride:u,gait:1,run,seed:1},0);feet.forEach((f,j)=>track[j].push(v(...P.o[f]).applyMatrix4(m[f])))}
  // The stillest seventh of the round, against the way the body went in that time.
  const w=7,worst=Math.max(...track.map(t=>{let best=9;for(let i=0;i<n;i++)best=Math.min(best,Math.abs(t[(i+w)%n].z+(i+w>=n?L:0)-t[i].z)/(L*w/n));return best}));assert.ok(worst<.5,k+' slides on its feet at '+run+': '+worst.toFixed(2))
 }
 console.log('PASS the feet of all artist-made animals hold the ground')
}
