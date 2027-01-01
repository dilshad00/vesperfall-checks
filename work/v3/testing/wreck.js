// Breaking, burning, falling and rebuilding of houses.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {strikeWall,breach,collapse,torch,ruinOf,stuff,unsupported,blowWalls,wallAt,ownerOf,tornMesh} from '../destroy'
import {stepMend} from '../mending'
import {plan} from '../shards'
import {explode} from '../blast'
import {rooms} from '../rooms'
import {spawn} from '../things'
import {v,xf,PI,atan2,hypot} from '../core'
const only=process.argv[3],run=(n,f)=>{if(only&&!n.includes(only))return;const t=performance.now();console.log('PASS',n,f()||'',(performance.now()-t|0)+' ms')}
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.magic=true;return w},house=(w,id)=>w.town.objects.find(o=>o.id===id)
const front=(w,o,x,y,z=0)=>xf(o.mat,v(x,y,rooms[o.type].d+z)),face=(w,p)=>{const e=w.p.eye;w.p.yaw=atan2(p.x-e.x,p.z-e.z);w.p.pitch=-Math.atan2(p.y-e.y,hypot(p.x-e.x,p.z-e.z));w.updateLook()}
run('an axe opens a way through a wooden wall, stone stands far longer',()=>{
 const out=[];for(const [id,limit] of [['hut',14],['farm',18],['college',60]]){
  const w=start(),o=house(w,id),R=rooms[o.type],x=R.w*.62,p=front(w,o,x,1,1.5);w.warp(p.x,p.z);w.p.tool=1;let n=0;for(;n<limit&&!ruinOf(w,id)?.lost.length;n++){face(w,front(w,o,x,1.05));w.p.axe=64;w.impact(1)}
  assert.ok(ruinOf(w,id)?.lost.length,id+' did not break in '+limit);out.push(id+' '+n)
  for(let k=0;k<limit*3&&ruinOf(w,id).lost.length<4;k++){face(w,front(w,o,x+(k%3-1)*.35,.9));w.p.axe=64;w.impact(1)}
  for(let i=0;i<200;i++)w.step(1/60);assert.ok(w.loose.bodies.some(b=>b.spec.scrap),'no debris')
 }
 const w=start(),o=house(w,'farm'),R=rooms.farm;breach(w,o,v(R.w*.62,1,R.d),1.05,null,v(0,0,-1),true);const a=front(w,o,R.w*.62,0,1.6),b=front(w,o,R.w*.62,0,-1.1);for(const q of [...w.loose.bodies])if(q.room==='farm')w.loose.remove(q);w.warp(a.x,a.z);w.p.yaw=atan2(b.x-a.x,b.z-a.z);w.updateLook();for(let i=0;i<300;i++)w.step(1/60,{z:1})
 const L=xf(o.mat.clone().invert(),v(w.p.x,w.p.y,w.p.z));assert.ok(L.z<R.d-.6,'cannot walk through the hole '+L.z.toFixed(2));return out.join(' blows, ')+' blows'
})
run('force and thrown weight break walls',()=>{
 const w=start(),o=house(w,'hut'),p=front(w,o,1.7,1.2,2.6);w.warp(p.x,p.z);face(w,front(w,o,1.7,1.2));w.p.mana=100;w.impact(4);for(let i=0;i<30;i++)w.step(1/60);const n=ruinOf(w,'hut')?.lost.length||0;assert.ok(n>=1,'gale did nothing')
 const k=start(),b=house(k,'barn');for(let i=0;i<6&&!ruinOf(k,'barn')?.lost.length;i++){const c=front(k,b,2.4,1.3,2),t=spawn(k,'anvil',c),d=xf(b.mat,v(0,0,-1)).sub(xf(b.mat,v()));k.loose.wake(t);t.owner='player';t.vx=d.x*16;t.vz=d.z*16;for(let j=0;j<40;j++)k.step(1/60)}assert.ok(ruinOf(k,'barn')?.lost.length,'anvil bounced off')
})
run('fire spreads over a house until it falls, rain puts it out',()=>{
 const w=start(),o=house(w,'mere'),p=front(w,o,1.4,.9);w.warp(p.x-14,p.z);w.air.rain=0;w.s.weather={kind:'clear',until:1e9,count:0};torch(w,o,p,'x');torch(w,o,p,'x');assert.ok(o.blaze);let t=0;while(o.blaze&&t<200){w.step(1/60);t+=1/60}assert.ok(ruinOf(w,'mere')?.fallen,'still standing after '+t.toFixed(0));
 const k=start(),q=house(k,'farm');torch(k,q,front(k,q,1,1),'x');torch(k,q,front(k,q,1,1),'x');k.s.weather={kind:'storm',until:1e9,count:0};for(let i=0;i<60*24;i++)k.step(1/60);assert.ok(!q.blaze,'rain did not stop it');return 'fell after '+t.toFixed(0)+' s'
})
run('ruins are saved and rebuilt in time',()=>{
 const w=start(),o=house(w,'farm');w.warp(20,30);const before=w.town.boxes.filter(b=>b.id==='farm'&&!b.body).length;collapse(w,o);assert.ok(w.loose.bodies.filter(b=>b.spec.scrap).length<190,'too much wreckage');let top=0;for(let i=0;i<240;i++){const t=performance.now();w.step(1/60);if(i>5)top=Math.max(top,performance.now()-t)}assert.ok(top<220,'slow '+top)
 assert.ok(ruinOf(w,'farm').fallen);const lost=ruinOf(w,'farm').lost.length;assert.ok(lost>plan('farm').solid.length*.55,'much is gone '+lost)
 const k=new World(JSON.parse(w.snapshot())),q=house(k,'farm');assert.ok(ruinOf(k,'farm').fallen&&k.town.rooms.find(r=>r.id==='farm').fallen);assert.equal(ruinOf(k,'farm').lost.length,lost);k.warp(-20,30);stepMend(k);k.s.day=(k.s.day||0)+4;stepMend(k);assert.ok(!ruinOf(k,'farm'),'not rebuilt '+ruinOf(k,'farm')?.lost.length);assert.equal(k.town.boxes.filter(b=>b.id==='farm'&&!b.body).length,before);assert.ok(k.loose.bodies.filter(b=>b.room==='farm').length>30,'still empty');return lost+' cells, slowest step '+top.toFixed(0)+' ms'
})
run('support: a floor without walls comes down, a small hole does not matter',()=>{
 const w=start();for(const id of ['inn','smithy','chapel','gold1','gold2','gold3'])assert.equal(unsupported(w,house(w,id)).length,0,id+' would not stand by itself');const o=house(w,'quay'),R=rooms.quay,P=plan('quay');assert.equal(unsupported(w,o).length,0,'a whole house stands');breach(w,o,v(R.w*.6,1.2,R.d),.6);for(let i=0;i<90;i++)w.step(1/60);const a=ruinOf(w,'quay').lost.length;assert.ok(a>0&&a<14,'one hole takes '+a)
 for(const [x,z] of [[1,1],[-1,1],[1,-1],[-1,-1],[0,1],[0,-1],[1,0],[-1,0]])breach(w,o,v(x*R.w*.8,1.2,z*R.d*.9),1.5,null,null,true);for(let i=0;i<240;i++)w.step(1/60);const q=ruinOf(w,'quay'),up=P.solid.filter(c=>c.mid[1]>R.H&&!q.lost.includes(c.id)).length;assert.ok(up<P.solid.filter(c=>c.mid[1]>R.H).length*.1,'the upper floor hangs in the air '+up);return a+' cells for a hole, then '+q.lost.length
})
run('nothing is made of iron',()=>{
 const w=start(),out=[],bad=[];for(const o of w.town.objects){if(o.id==='river')continue;assert.ok(o.key,o.id+' cannot break');if(o.keep||o.key==='castle')continue;const P=plan(o.key),c=P.solid.filter(c=>c.hi[1]-c.ground>.6).sort((a,b)=>b.area-a.area)[0];if(!c)continue;const p=o.mat?xf(o.mat,v(...c.mid)):v(...c.mid);blowWalls(w,p,1.4,null);if(!ruinOf(w,o.id)?.lost.length)bad.push(o.id);out.push(o.id)}
 // The wave reaches the neighbours a moment later, one house in a step.
 for(let i=0;i<200&&w.waitingWalls?.length;i++)w.step(1/60);assert.ok(!w.waitingWalls?.length,'walls still wait');bad.splice(0,99,...bad.filter(id=>!ruinOf(w,id)?.lost.length))
 assert.deepEqual(bad,[]);for(const id of ['royal','school','light']){const o=house(w,id);if(!o)continue;const c=plan(o.key).solid.filter(c=>c.mid[1]-c.ground<4&&c.hi[1]-c.ground>1).sort((a,b)=>b.area-a.area)[0];for(let i=0;i<4;i++)blowWalls(w,xf(o.mat,v(...c.mid)),1.6,null);for(let i=0;i<60&&w.waitingWalls?.length;i++)w.step(1/60);assert.ok(ruinOf(w,id)?.lost.length,id+' stands like iron');out.push(id)}
 const own=[...new Set(w.town.boxes.filter(b=>!b.body&&!b.rad&&!ownerOf(w,b)&&!w.town.objects.some(o=>o.id===b.id&&!o.key)).map(b=>b.id))];return out.length+' buildings and yards. Blocks nobody owns: '+own.join(' ')
})
run('neighbours gather the pieces and rebuild',()=>{
 const w=start(),o=house(w,'farm'),R=rooms.farm;w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(52,16);explode(w,xf(o.mat,v(R.w*.6,1.1,R.d+.3)),1.1,null);w.fires?.clear();for(let i=0;i<20;i++)w.step(1/60);w.fires?.clear();const q=ruinOf(w,'farm'),acts=new Set();let t=0,scrap=0,n=0
 for(;t<150&&ruinOf(w,'farm');t+=1/60){w.fires?.clear();for(const b of w.loose.bodies)b.fire=null;w.halt=0;w.step(1/60);if(t<12)n=Math.max(n,ruinOf(w,'farm')?.lost.length||0);if(!scrap&&t>10)scrap=w.loose.bodies.filter(b=>b.from==='farm').length;for(const a of w.folk)if(a.mend)acts.add(a.task)}
 const left=ruinOf(w,'farm')?.lost.length||0;assert.ok(left<n*.8,'they get nowhere: '+n+' > '+left+' '+[...acts]);assert.ok([...acts].some(x=>/Picking up/.test(x))&&acts.has('Setting it back in place'),[...acts].join());assert.ok(w.loose.bodies.filter(b=>b.from==='farm').length<scrap);return n+' cells broken, '+left+' left after '+t.toFixed(0)+' s · '+[...acts].join(', ')
})
