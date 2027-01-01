import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {docks,shore,SEA,lighthouse,eastRoad,dockAt} from '../layout'
import {encounter} from '../story'
import {dist,PI,planar} from '../core'
import {waveAt} from '../waves'
const get=(w,id)=>w.s.actors.find(a=>a.id===id)
const start=(x,z,yaw=PI/2)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.warp(x,z,yaw,0);return w}
// Follow the River Road on horseback without leaving it.
let w=start(14,eastRoad(14));w.p.mount=true;w.warp(14,eastRoad(14),PI/2,0)
let t=0;while(w.p.x<128&&t<60){const x=w.p.x+4;w.p.yaw=planar(w.p,{x,z:eastRoad(x)});w.step(1/60,{z:1,run:true});t+=1/60}
assert.ok(w.p.x>=128,'Stuck on the road at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1));console.log('PASS River Road ridden in '+t.toFixed(0)+' s')
// Street, pier and sea.
w=start(128,4);t=0;while(w.p.x<docks[0].x1-1&&t<40){w.p.yaw=planar(w.p,{x:w.p.x+3,z:w.p.x>150&&w.p.x<158?4.6:4});w.step(1/60,{z:1,run:true});t+=1/60}
assert.ok(w.p.x>docks[0].x1-1.4&&Math.abs(w.p.y-.62)<.02,'Pier reached '+w.p.x)
w=start(shore(45)-6,45);for(let i=0;i<60*24;i++)w.step(1/60,{z:1})
assert.ok(w.p.swim&&Math.abs(w.p.y-(SEA-1.04)-waveAt(w,w.p.x,w.p.z))<.1&&w.p.x<=shore(w.p.z)+64.1);w.p.yaw=-PI/2;for(let i=0;i<60*70&&w.p.swim;i++)w.step(1/60,{z:1})
assert.ok(!w.p.swim,'A swimmer must be able to walk ashore');console.log('PASS street, pier, swimming out and coming ashore')
// The bridge and the climb to the light.
w=start(150,-15,PI);t=0;while(dist(w.p,{x:158,z:-54.6})>1.3&&t<40){const to=w.p.z>-31?{x:150,z:w.p.z-3}:{x:158,z:-54.4};w.p.yaw=planar(w.p,to);w.step(1/60,{z:1});t+=1/60}
assert.ok(t<40,'Path to the light blocked at '+w.p.x.toFixed(1)+','+w.p.z.toFixed(1))
const choose=(w,obj,word)=>{const acts=new Map(),pages={header(){},text(){},small(){},line(){},btn:(l,f)=>acts.set(l,f)};encounter({w,pages,close(){},save(){}},{obj,type:obj.role?'npc':'site'});const k=[...acts.keys()].find(k=>k.includes(word));assert.ok(k,'No '+word+' in '+[...acts.keys()]);acts.get(k)()}
const light=w.town.interactions.find(o=>o.id==='light');w.p.logs=3;choose(w,light,'Light the lamp');assert.ok(w.s.beacon&&w.p.logs===0);choose(w,get(w,'odessa'),'thanks')
assert.ok(new World(JSON.parse(w.snapshot())).s.beacon);console.log('PASS bridge, headland, lighting the lamp, reward and reload')
// A working day by the water.
w=start(120,20);setHour(w.s,9);const seen={}
for(let i=0;i<60*75;i++){w.step(1/60);if(i%20===0)for(const id of ['marrow','tamsin','odessa','hob','jory','pip','grete']){const a=get(w,id);(seen[id]??=new Set()).add(a.action);assert.ok(dist(a,{x:160,z:0})<48,id+' wandered to '+a.x.toFixed(0)+','+a.z.toFixed(0));assert.ok(a.y>-.5,id+' is in the water')}}
assert.ok(seen.marrow.has('fish')&&seen.pip.has('fish')&&seen.jory.has('crate')&&seen.tamsin.has('sweep')&&seen.grete.has('sweep'),Object.entries(seen).map(([k,v])=>k+':'+[...v]).join(' '))
setHour(w.s,18.6);for(let i=0;i<60*40;i++)w.step(1/60)
assert.ok(['marrow','tamsin','hob','jory','odessa','pip'].filter(id=>dist(get(w,id),{x:151.2,z:.55})<3.4||get(w,id).indoors).length>=5,'an evening by the fire or at home')
setHour(w.s,22.8);for(let i=0;i<60*60;i++)w.step(1/60)
assert.ok(['marrow','tamsin','hob','grete','pip'].filter(id=>get(w,id).asleep||get(w,id).abed).length>=4)
console.log('PASS fishing, crates, sweeping, the evening fire and sleep in Saltmere')
