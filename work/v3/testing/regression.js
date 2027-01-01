import {gather} from '../sink'
import {SPADE} from '../equipment'
import {wolfPose} from '../beasts'
import {furnished,rooms} from '../rooms'
import {glade,gladePath,supper} from '../layout'
import {xf} from '../core'
import {travellerCamera} from '../wayfarer'
import {fallenPose,woundSite,strikePoint,spatter} from '../impact'
import {strict as assert} from 'node:assert'
import {World, fresh} from '../world'
import {v,PI,dist,planar,add,point,clamp} from '../core'
import {trips} from '../pages'
import {pose,contact} from '../motion'
import {encounter,objective} from '../story'
import {chapters,camera,prepareScene} from '../view'
const step=(w,t,input={},watching=false)=>{for(let i=0;i<Math.round(t*60);i++)w.step(1/60,input,watching)}
const person=(w,id)=>w.s.actors.find(a=>a.id===id)
const reload=w=>new World(JSON.parse(w.snapshot()))
let passed=0
function test(label,run){
 try{let info=run();passed++;console.log('PASS',label,info||'')}
 catch(e){console.log('FAIL',label,e.message.slice(0,310),e.stack.split('\n').slice(1,4).join(' '));process.exitCode=1}
}
function choose(w,id,word){
 let npc=person(w,id)
 let t=npc?{type:'npc',obj:npc}:{type:'site',obj:w.town.interactions.find(o=>o.id===id)}
 let actions=new Map(),pages={header(){},text(){},small(){},line(){},btn:(l,cb)=>actions.set(l,cb)}
 encounter({w,pages,close(){},save(){}},t)
 let k=[...actions.keys()].find(k=>k.includes(word))
 assert.ok(k,id+' · '+word+' missing, found '+[...actions.keys()])
 actions.get(k)()
}
test('Trip arrival positions',()=>{
 let w=new World()
 let result=[]
 for(let [name,x,z,yaw,pitch,mount] of trips){
  w.p.mount=mount;w.warp(x,z,yaw,pitch)
  assert.ok(w.space.free(x,z,mount?.363:.252),'Bad arrival in '+name)
  step(w,.16);assert.ok(dist(w.p,{x,z})<.13,'Overlap on arrival at '+name)
  result.push(name+'→'+(w.focus?.obj?.id||'-'))
 }
 return result.join(' ')
})
test('Pass to village on horseback',()=>{
 let w=new World()
 step(w,8,{z:1,run:true})
 assert.ok(w.p.z>3&&w.p.z<14,'rider stopped at '+JSON.stringify([w.p.x,w.p.z]))
 return w.p.z.toFixed(2)+'m'
})
test('All six real activities and tool contact',()=>{
 let w=new World();w.p.mount=false;w.warp(.7,11.8);w.s.safe=true
 let samples=[],seen=new Set(),errors={},actions=['fell','buck','haul','hammer','stir','eat']
 for(let i=1;i<=30*60;i++){
   w.step(1/60,{},true)
   for(let j=0;j<6;j++){
     let ch=chapters[j],a=person(w,ch.id)
     if(w.s.time>=ch.start&&w.s.time<ch.end&&a.action===actions[j])seen.add(ch.title)
     if(Math.abs(w.s.time-ch.frame)<.0084){
      let q=camera(w,j,.45);assert.ok(Number.isFinite(q.eye.y))
      samples.push(a.action)
     }
   }
   if(i%4===0)for(let a of w.folk.slice(0,4)){
     if(!a.actionLocked)continue
     let u=pose(a,a.start+(contact[a.action]||.5)*a.duration,(x,z)=>w.land.floor(x,z))
     assert.ok(u.bones.every(b=>b.elements.every(Number.isFinite)),'invalid joint matrix '+a.id)
     if(!['fell','buck','hammer'].includes(a.action))continue
     let d=u.tip.distanceTo(a.focus);errors[a.action]=Math.max(d,errors[a.action]||0)
     assert.ok(d<.001,'Tool miss '+a.action+' '+d)
   }
 }
 assert.equal(seen.size,6)
 return JSON.stringify(errors)
})
test('NPC economy, save and both decisions',()=>{
 let w=new World()
 choose(w,'una','Burn')
 assert.equal(w.s.crown,'free')
 step(w,54,{},true);w=reload(w);step(w,174,{},true)
 assert.equal(w.s.lodge,10)
 assert.ok(w.folk.reduce((n,a)=>n+a.meals,0)>=8)
 choose(w,'una','Give Una');w=reload(w);choose(w,'mael','pardon');w=reload(w)
 assert.ok(w.s.pardon&&w.s.keyGiven&&person(w,'una').trust>0)
 let result=objective(w)
 let other=new World()
 choose(other,'una','Sign');other=reload(other)
 choose(other,'mael','Deliver');other=reload(other)
 assert.ok(other.s.collected&&person(other,'una').trust<0)
 return result+' / '+objective(other)
})
test('Witnesses and healer treatment survive reload',()=>{
 let w=new World();w.p.mount=false;w.warp(1.53,7.44,PI/2,.09)
 step(w,2)
 let a=person(w,'una');w.damage(a,35,'blade',true)
 assert.ok(w.s.law>0&&a.memory.includes('You hurt me.'))
 choose(w,'healer','sanctuary')
 step(w,8);w=reload(w);step(w,26)
 let u=person(w,'una')
 assert.ok(u.hp>=90&&u.memory.some(m=>m.includes('Rin')),u.hp+' '+JSON.stringify(u.memory))
 assert.ok(w.s.law===0&&w.s.actors.some(a=>a.memory.some(m=>m.includes('injure Una'))))
 return u.hp+' health'
})
test('Independent witness reactions require sight',()=>{
 let w=new World();let a=person(w,'orr')
 w.folk=w.folk.filter(o=>o===a||o.role==='healer')
 let h=person(w,'rin')
 a.x=-7.8;a.z=-5.2;h.x=-12;h.z=-5.2
 w.damage(a,26,'blade',true)
 assert.equal(w.s.law,0)
})
test('Deformed terrain and tools persist',()=>{
 let w=new World();w.p.mount=false;w.warp(0,43,PI)
 let h=w.land.floor(0,41.27);w.dig();w.dig();w=reload(w)
 assert.ok(w.land.floor(0,41.27)<h-.4)
 w.p.edge=0;w.equip(0);w.hit();assert.ok(!w.p.swing)
 choose(w,'vale','Repair');assert.equal(w.p.edge,48)
})
test('Tree hinge, rigid log contact, splitting, throw and packing',()=>{
 let w=new World()
 w.p.mount=false;w.warp(5.11,12.11,0,.346);w.equip(1)
 let tree=w.wilds.trees.get('grove4'),hits=0
 while(!tree.felled&&hits++<14){
  assert.equal(w.target()?.obj?.id,'grove4')
  w.hit();step(w,.82)
 }
 assert.ok(tree.felled&&w.timber.bodies.some(b=>b.hinge))
 w=reload(w)
 let b=w.timber.bodies.find(b=>b.owner==='player');assert.ok(b.hinge)
 step(w,6.2)
 assert.ok(!b.hinge&&!b.tree&&Math.abs(b.axis.y)<.5,'trunk not settled')
 let pieces=w.timber.split(b,w.p)
 assert.ok(pieces.length>=3&&pieces.every(a=>a.len<2.34))
 let log=pieces[0]
 w.warp(log.c.x+1.5,log.c.z,-PI/2,.31)
 w.timber.hold(log);step(w,.81);assert.equal(w.timber.held?.id,log.id)
 w.hit();assert.ok(!w.timber.held&&log.vel.length()>2)
 step(w,1.1)
 w.timber.hold(pieces[1]);w.pack();assert.equal(w.p.logs,1);let stock=w.s.stock
 choose(w,'rack','Deliver');assert.equal(w.s.stock,stock+1)
 assert.equal(w.p.logs,0);return hits+' swings · '+pieces.length+' logs'
})
test('Rolling logs collide with living people',()=>{
 let w=new World(),a=person(w,'orr')
 let log=w.timber.spawnLoad(v(a.x-.91,a.y+1.02,a.z),{axis:v(0,0,1),len:1.55,rad:.131},'player')
 log.age=1;log.vel.x=7
 step(w,.35);assert.ok(a.hp<100&&a.memory.some(m=>m.includes('trunk')))
})
test('College, crypt, bell and return',()=>{
 let w=new World()
 choose(w,'college','Learn');assert.equal(w.p.tool,2);assert.ok(w.s.magic)
 choose(w,'burial','Travel');assert.equal(w.s.zone,1)
 for(let j=0;j<5&&person(w,'shade').hp>0;j++){w.hit();step(w,.96)}
 assert.equal(person(w,'shade').hp,0)
 choose(w,'low','Recover');assert.ok(w.s.echo)
 choose(w,'exit','Travel');choose(w,'sky','Travel');assert.equal(w.s.zone,2)
 choose(w,'bell','Restore');assert.ok(w.s.chimed);w=reload(w)
 choose(w,'exit','Travel');assert.equal(w.s.zone,0)
})
test('Physical movement cannot pass through the inn wall',()=>{
 let w=new World();w.p.mount=false;w.warp(4,1,PI/2)
 step(w,3,{z:1});assert.ok(w.p.x<7)
 w.warp(4,2,PI/2)
 step(w,1.35,{z:1});assert.ok(w.p.x>7.6,'blocked at open door '+w.p.x)
})
test('Lodge hoist survives a mid-lift reload',()=>{
 let w=new World()
 step(w,9,{},true);assert.equal(w.s.hoist.stage,1)
 w=reload(w);step(w,3,{},true)
 assert.equal(w.s.lodge,1);assert.equal(w.s.hoist,null)
 step(w,10,{},true)
 assert.ok(w.s.hoist.stage===2)
 const a=person(w,'vale');w.damage(a,35,'timber',false)
 assert.equal(w.s.hoist,null)
 assert.ok(w.timber.bodies.some(b=>b.owner==='forester'&&b.len<2))
 step(w,211,{},true)
 assert.equal(w.s.lodge,10)
})
test('Healing camera uses a real log injury',()=>{
 let w=new World();w.p.mount=false;w.warp(.7,11.8);w.s.safe=true
 prepareScene(w,7)
 step(w,.6,{},true)
 const guard=person(w,'edric');let prior=guard.hp
 assert.ok(guard.hp<100)
 step(w,7.5,{},true)
 assert.ok(guard.hp>prior)
 return prior+' → '+guard.hp
})
test('Workers continue in the vale while exploring another region',()=>{
 let w=new World()
 step(w,8.9,{},true)
 assert.ok(w.s.hoist)
 w.changeZone(2);step(w,6,{},true)
 assert.equal(w.s.lodge,1)
 assert.ok(w.s.stumps.grove0)
 const foodBefore=person(w,'una').meals
 w=reload(w)
 assert.equal(w.s.zone,2)
 assert.equal(w.vale.s.time,w.s.time)
 step(w,39,{},true)
 const first=w.s.lodge
 assert.ok(first>=2)
 assert.ok(w.vale.timber.bodies.length||person(w,'orr').carry)
 w.changeZone(1)
 // Defeat the crypt guardian so the traveller survives the rest of the test.
 w.damage(person(w,'shade'),100,'fire',true)
 step(w,177,{},true)
 assert.equal(w.s.lodge,10)
 assert.ok(person(w,'una').meals>foodBefore)
 assert.equal(w.s.zone,1)
 assert.equal(w.vale.s.time,w.s.time)
 w.changeZone(0)
 assert.equal(w.vale,null)
 assert.equal(w.s.lodge,10)
 assert.ok(w.s.history.some(s=>s.includes('lodge is finished')))
 assert.equal(w.wilds.trees.get('grove0').felled,true)
 return first+' → '+w.s.lodge+' stages'
})
test('Excavation destabilises roots, with a persistent stump and one falling body',()=>{
 let w=new World()
 w.p.mount=false;w.warp(5.11,12.11,0,.346)
 let o=w.wilds.trees.get('grove4'),height=o.y
 w.warp(o.x,o.z-1.73,0,0)
 w.dig()
 assert.ok(w.land.ground(o.x,o.z)<height-.15)
 assert.ok(!o.felled&&Math.abs(o.y-height)<.00001)
 w=reload(w);o=w.wilds.trees.get('grove4')
 assert.ok(!o.felled&&Math.abs(o.y-height)<.00001)
 for(let i=0;i<8&&!o.felled;i++)w.dig()
 assert.ok(o.felled,'Tree support still intact')
 assert.ok(w.timber.bodies.some(b=>b.tree?.id===o.id&&b.hinge))
 w.dig();w=reload(w)
 assert.equal(w.timber.bodies.filter(b=>b.tree?.id===o.id).length,1)
 step(w,5.4,{},true)
 assert.ok(w.wilds.trees.get('grove4').felled)
 assert.equal(w.wilds.trees.get('grove4').y,w.land.ground(o.x,o.z))
})
test('A spell swap cannot extend a sword, and healing requires an injury',()=>{
 let w=new World()
 w.p.mount=false;w.warp(0,0,0,0);w.s.magic=true
 let a=person(w,'edric');a.x=0;a.z=6
 w.folk=[a]
 w.hit();w.equip(3);w.impact(0)
 assert.equal(a.hp,100)
 assert.equal(w.p.edge,48)
 w.impact(3)
 assert.equal(a.trust,0);assert.equal(w.p.mana,100)
 a.hp=55;w.impact(3)
 assert.equal(a.hp,93);assert.equal(a.trust,2)
})
test('Local wounds, impact direction and matching medical treatment',()=>{
 let w=new World()
 let a=person(w,'edric')
 a.yaw=0
 assert.equal(woundSite(a,v(a.x,a.y+1.67,a.z)),'head')
 assert.equal(woundSite(a,v(a.x-.26,a.y+1.21,a.z)),'right arm')
 const old=a.z
 w.damage(a,38,'timber',false,v(a.x+.18,a.y+.43,a.z),v(0,0,4))
 assert.equal(a.injury.part,'left leg')
 step(w,.3,{},true)
 assert.ok(a.z>old+.12)
 w=reload(w)
 step(w,24,{},true);a=person(w,'edric')
 assert.equal(a.injury.part,'left leg')
 assert.ok(a.bandagedUntil>w.s.time&&a.hp>=89)
 const u=pose(a,w.s.time,(x,z)=>w.land.floor(x,z))
 assert.ok(u.bones.every(b=>b.elements.every(Number.isFinite)))
 assert.ok(u.items.some(o=>o.matrix.elements[13]<a.y+.61))
})
test('Articulated fall, separated limb, ground contact and mid-fall reload',()=>{
 let w=new World()
 let a=person(w,'edric')
 a.yaw=0;w.p.mount=false
 w.warp(a.x-.293,a.z+2,PI,.24)
 const hit=strikePoint(w,a)
 a.hp=29
 assert.equal(woundSite(a,hit),'right arm')
 assert.equal(w.target().obj,a)
 w.impact(0);assert.equal(a.hp,0)
 assert.equal(a.fall.cut,'right arm')
 step(w,.217,{},true)
 w=reload(w);a=person(w,'edric')
 // The spin of a fall is random. One in thirty needs a little more than five seconds.
 step(w,5,{},true);if(!a.fall.rest)step(w,3,{},true)
 assert.ok(a.fall.rest)
 const pts=a.fall.points.map(p=>v(...p))
 assert.equal(pts.length,16)
 assert.ok(pts[4].distanceTo(pts[15])>.05,'pieces '+pts[4].distanceTo(pts[15]))
 assert.ok(pts[0].y<a.y+.5)
 for(let p of pts)assert.ok(p.y>=w.land.floor(p.x,p.z)-.03,'under the ground by '+(w.land.floor(p.x,p.z)-p.y))
 assert.equal(fallenPose(a.fall).length,28)
 const previous=JSON.parse(JSON.stringify(a.fall));previous.bind.length=24
 assert.ok(fallenPose(previous).length===28&&fallenPose(previous).every(m=>m.elements.every(Number.isFinite)))
 assert.ok(fallenPose(a.fall).every(b=>b.elements.every(Number.isFinite)))
 let end=reload(w);assert.deepEqual(person(end,'edric').fall,a.fall)
 assert.ok(end.s.stains.length)
})
test('Blunt trauma leaves the skeleton intact',()=>{
 const w=new World(),a=person(w,'orr')
 w.damage(a,100,'timber',false,v(a.x+.31,a.y+1.36,a.z),v(0,0,-3))
 step(w,2.04,{},true)
 assert.ok(a.fall&&!a.fall.cut&&a.fall.points.length===15)
 assert.ok(fallenPose(a.fall).every(b=>b.elements.every(Number.isFinite)))
})
test('Forest walk, reload, uninterrupted path and manual camera',()=>{
 let w=new World()
 Object.assign(w.p,{mount:false,stroll:true,view:2})
 w.warp(glade.x,glade.z,glade.yaw,0)
 for(let i=0;i<52;i++){
   step(w,1)
   if(i===14)w=reload(w)
   if(i<46){
    assert.ok(w.p.stroll&&w.p.view===2)
    assert.ok(Math.abs(w.p.z-gladePath(w.p.x))<.33,'Drift at '+w.p.x)
    assert.ok(w.p.x>-74+.893*i,'Blocked at '+[w.p.x,w.p.z])
   }
 }
 assert.ok(!w.p.stroll&&w.p.view===1&&w.p.x>=-28)
 let q=travellerCamera(w,2.21)
 assert.ok(q?.subject&&q.eye.distanceTo(q.target)>1.2)
 w.p.view=2;w.p.stroll=true
 step(w,.21,{lookX:.46})
 assert.equal(w.p.view,1);assert.ok(!w.p.stroll)
 return w.p.x.toFixed(2)+' m'
})
test('Every furnished room has a walkable aisle, usable objects and solid furniture',()=>{
 let w=new World()
 w.s.lodge=10;w.town.lodge();w.space.rebuild()
 w.p.mount=false;w.folk=[]
 let checked=[]
 for(const room of w.town.rooms){
   let {mid,mat}=room
   let base=xf(mat,v(0,0,.311))
   w.warp(base.x,base.z)
   assert.ok(w.space.free(base.x,base.z,.267),'Centre blocked in '+room.id)
   for(let q of w.town.interactions.filter(q=>q.room===room)){
    let found=false
    // In a room larger than a house the player walks up to the thing first.
    const large=!!rooms[room.type].custom,near=large?v(q.x,q.y,q.z).applyMatrix4(mat.clone().invert()):v()
    for(let z of large?[1.9,1.4,-1.4,0,2.3]:[.311,-.478,.921,1.274])for(let x of large?[0,-1.6,1.6]:[0,.411,-.493]){
     let eye=xf(mat,v(near.x+x,0,near.z+z))
     if(!w.space.free(eye.x,eye.z,.255))continue
     w.warp(eye.x,eye.z,planar(eye,q),Math.atan2(eye.y+1.617-q.y,dist(eye,q)))
     if(w.target()?.obj===q)found=true
    }
    assert.ok(found,'Cannot select '+q.id+' in '+room.id)
    checked.push(q.id)
   }
   const solids=w.town.boxes.filter(b=>(b.id===room.id||b.room===room.id)&&b.furniture)
   assert.ok(solids.length>=3,room.id+' has only '+solids.length+' solid pieces')
   for(let b of solids)if(b.y0<room.floor+1.3)assert.ok(!w.space.free(b.x,b.z),room.id+' lets people through '+(b.body?.kind||'wall'))
   // The castle's loose things are drawn one by one, so only its walls share a mesh.
   // It has seven rooms, a vaulted hall and two galleries, drawn room by room (sightlines.js); meshes beyond 65535 corners get 32-bit indices (Mesh.pack).
  const mesh=room.type==='court'||room.type==='school'?gather(()=>furnished(room.type)):furnished(room.type)
   assert.ok(mesh.v.every(Number.isFinite)&&mesh.count<(room.type==='court'?180000:65535),room.id+' uses '+mesh.count+' vertices')
 }
 for(let o of w.town.objects)assert.ok(o.near.count<65535,o.id+' mesh too large '+o.near.count)
 w.warp(4.99,2,PI/2,.13)
 assert.ok(w.target()?.type==='door'||!w.target()?.obj?.room)
 let q=w.s.food
 choose(w,'supper','Eat stew');assert.equal(w.s.food,q-1)
 choose(w,'embers','Simmer');assert.equal(w.s.food,q+1)
 choose(w,'orrery','moon');assert.equal(w.s.night,true)
 choose(w,'folio','Learn');assert.ok(w.s.magic)
 choose(w,'linen','Pack');assert.equal(w.p.wrap,1)
 w.p.edge=3;choose(w,'bench','Sharpen');assert.equal(w.p.edge,48)
 w=reload(w);assert.equal(w.p.wrap,1);assert.equal(w.town.rooms.length,41)
 return checked.length+' usable furnishings'
})
test('Lethal sword and axe sweeps detach at the aimed joint and land independently',()=>{
 for(let [tool,x,pitch,part,joint] of [[0,0,.004,'head',1],[1,-.097,.535,'right leg',10],[1,.146,.56,'left leg',13],[0,.31,.227,'left arm',7],[0,0,.246,'right arm',4]]){
   let w=new World(),a=person(w,'edric')
   a.yaw=0;a.hp=21;w.p.mount=false;w.s.safe=true
   w.warp(a.x+x,a.z+1.742,PI,pitch)
   assert.equal(w.target(tool).obj,a)
   w.impact(tool)
   assert.equal(a.fall?.cut,part)
   assert.ok(w.gore?.n>18,'no blood')
   step(w,.44,{},true);w=reload(w);a=person(w,'edric')
   step(w,5.17,{},true);if(!a.fall.rest)step(w,3,{},true)
   const p=a.fall.points.map(q=>v(...q))
   assert.ok(a.fall.rest)
   assert.ok(p[joint].distanceTo(p[15])>.201,part+' still attached')
   assert.ok(w.s.stains.some(o=>o.pool),'no blood pool on '+part)
   assert.ok(fallenPose(a.fall).every(b=>b.elements.every(Number.isFinite)))
 }
})
test('Inn floor supports people, refuses excavation and keeps furniture on the same datum',()=>{
 let w=new World()
 const room=w.town.rooms.find(o=>o.id==='inn')
 assert.equal(w.land.floor(9,2),room.floor)
 assert.equal(w.land.dig(9,2),false)
 assert.equal(w.land.deck(-6.84,3.8),null)
 w.s.lodge=1;w.town.lodge();assert.equal(w.land.deck(-6.84,3.8),.198)
 assert.equal(w.land.dig(-7,4),false)
})
test('Timber settles on a tabletop, stays in hand through a save and can be thrown',()=>{
 let w=new World()
 w.p.mount=false;w.warp(2.91,7.98,PI/2,.37)
 let b=w.timber.spawnLoad(v(4.15,2.5,7.98),{axis:v(0,0,1),len:1.36,rad:.128},'player')
 b.vel.y=-12
 step(w,2.31,{},true)
 assert.ok(b.sleep&&Math.abs(b.c.y-(.83+.128))<.006,'unexpected rest at '+b.c.toArray())
 assert.ok(Math.abs(b.c.x-4.15)<.015)
 w.timber.hold(b);step(w,.62)
 let old=b.c.clone()
 w=reload(w)
 let held=w.timber.held
 assert.equal(held?.id,b.id);assert.ok(held.c.distanceTo(old)<.002)
 w.hit();assert.ok(!w.timber.held&&held.vel.x>3)
 held.impacts.add('orr')
 w=reload(w);assert.ok(!w.timber.held&&w.timber.get(b.id).grace>.38)
 assert.ok(w.timber.get(b.id).impacts.has('orr'))
})
test('Timber impact depends on mass, direction and contact, and only hits once',()=>{
 function harm(rad,len,dir,z=0){
   let w=new World(),a=person(w,'orr'),b=w.timber.spawnLoad(v(a.x-.29,a.y+1.01,a.z+z),{axis:v(0,0,1),len,rad},'accident')
   b.age=1;b.vel.x=dir*7
   w.timber.actorImpact(b,a)
   let hp=a.hp
   w.timber.actorImpact(b,a)
   assert.equal(a.hp,hp)
   return 100-hp
 }
 assert.equal(harm(.14,1.51,-1),0)
 let small=harm(.085,1,1),log=harm(.14,1.51,1),tip=harm(.14,1.51,1,.733),tree=harm(.21,6.33,1)
 assert.ok(small<log&&tip<log&&log<tree&&tree>=90)
 return [small,tip,log,tree].join(' / ')+' damage'
})
test('A landing on furniture supports the player and a step off it falls to the floor',()=>{
 let w=new World()
 w.p.mount=false;w.warp(4.15,7.98,PI/2);w.p.air=true;w.p.y=1.44
 step(w,.61)
 assert.ok(Math.abs(w.p.y-.83)<.005&&!w.p.air)
 step(w,.48,{z:1});step(w,.72)
 assert.ok(Math.abs(w.p.y-w.land.floor(w.p.x,w.p.z))<.005&&!w.p.air)
})
test('The steward and courier share one real bowl from worktop to bench across reloads',()=>{
 // Walks take as long as the room is wide, so each step waits for the one before.
 let w=new World();const until=(f,most=16)=>{let t=0;while(!f()&&t<most){step(w,1/60,{},true);t+=1/60}assert.ok(f(),'waited '+most+' s for '+f)}
 until(()=>w.s.innMeal==='lifting')
 assert.equal(w.s.food,0)
 assert.equal(w.s.innMeal,'lifting')
 w=reload(w);until(()=>w.s.innMeal==='carried'&&person(w,'sera').action==='service'&&person(w,'bram').seat===4);step(w,.8,{},true)
 let guest=person(w,'bram'),server=person(w,'sera')
 assert.equal(guest.seat,4)
 assert.ok(server.dish&&server.action==='service')
 assert.ok(dist(guest,supper.seat)<.02)
 assert.equal(w.s.innMeal,'carried')
 w=reload(w);until(()=>person(w,'sera').action==='lay')
 // While she sets it down, the bowl in her hands comes to rest exactly on its place.
 let near=9;while((server=person(w,'sera')).action==='lay'){const frame=pose(server,w.s.time,(x,z)=>w.land.floor(x,z));if(frame.items[0])near=Math.min(near,v().setFromMatrixPosition(frame.items[0].matrix).distanceTo(supper.table));step(w,1/60,{},true)}
 assert.ok(near<.01,'bowl '+near)
 w=reload(w);until(()=>w.s.innMeal==='set'&&person(w,'bram').action==='eat')
 guest=person(w,'bram')
 assert.equal(w.s.innMeal,'set')
 assert.equal(guest.action,'eat')
 let bite=pose(guest,guest.start+guest.duration*.66,(x,z)=>w.land.floor(x,z))
 assert.ok(bite.bowl.distanceTo(supper.table)<.008)
 assert.ok(bite.tip.distanceTo(bite.mouth)<.023)
 w.changeZone(2);step(w,9,{},true)
 guest=person(w,'bram')
 assert.equal(guest.meals,1);assert.equal(guest.seat,-1);assert.equal(w.s.innMeal,null)
 step(w,21,{},true)
 assert.ok(guest.memory.some(x=>x.includes('letters')))
})
test('An interrupted dinner releases the guest, and interrupted pickups drop one log',()=>{
 let w=new World()
 for(let t=0;t<900&&person(w,'sera').action!=='service';t++)step(w,1/60,{},true)
 assert.equal(person(w,'bram').seat,4)
 w.damage(person(w,'sera'),38,'timber',false)
 step(w,1.25,{},true)
 assert.equal(person(w,'bram').seat,-1)
 assert.ok(!w.s.innMeal&&!person(w,'sera').dish)
 w=new World();step(w,.71,{},true)
 let a=person(w,'vale')
 assert.equal(a.action,'take')
 let n=w.timber.bodies.length
 w.damage(a,24,'timber',false)
 assert.equal(w.timber.bodies.length,n+1)
 assert.equal(w.s.stock,1)
 w=reload(w);assert.equal(w.timber.bodies.length,n+1)
})
test('Existing version-three saves acquire the new inn roles exactly once',()=>{
 let state=fresh()
 state.actors=state.actors.filter(a=>a.id!=='bram'&&a.id!=='sera')
 state.actors[1].hp=0;state.actors[0].trust=3
 const w=reload(new World(state))
 for(let id of ['bram','sera'])assert.equal(w.s.actors.filter(a=>a.id===id).length,1)
 assert.equal(person(w,'vale').hp,0);assert.equal(person(w,'orr').trust,3)
})
test('The wolf recoils and settles on its own skeleton after a mid-fall save',()=>{
 let w=new World()
 let a=person(w,'briar'),ground=(x,z)=>w.land.floor(x,z)
 w.damage(a,100,'blade',true,v(a.x,a.y+.681,a.z),v(-2,0,1))
 assert.ok(!a.fall)
 const top=wolfPose(a,w.s.time,ground)[0].elements[13]
 step(w,.24,{},true);w=reload(w);a=person(w,'briar')
 step(w,2,{},true)
 const bones=wolfPose(a,w.s.time,ground)
 assert.ok(bones.every(m=>m.elements.every(Number.isFinite)))
 assert.ok(bones[0].elements[13]<top-.2)
 assert.deepEqual(wolfPose(a,w.s.time+5,ground),bones)
})
test('Digging has a two-handed windup and one soil contact per stroke',()=>{
 let w=new World()
 w.startDig()
 assert.ok(!w.p.mount&&!w.p.swing)
 w.warp(0,43,PI);w.p.view=1
 const before=w.land.floor(0,41.27)
 w.startDig();w.jump()
 assert.ok(w.p.swing.tool===SPADE&&!w.p.air)
 step(w,.481)
 assert.equal(w.land.floor(0,41.27),before)
 let a=travellerCamera(w,1.78).subject
 assert.equal(a.action,'dig')
 const shot=pose({...a,role:'wayfarer',hp:100},a.start+a.duration*.5,(x,z)=>w.land.floor(x,z))
 assert.ok(Math.abs(shot.tip.y-w.land.floor(shot.tip.x,shot.tip.z))<.024)
 assert.ok(shot.errors.every(d=>d<.002))
 step(w,.08)
 assert.ok(w.fxList.some(o=>o.kind==='dirt'))
 const bite=before-w.land.floor(0,41.27);assert.ok(bite>.18&&bite<.4,'bite '+bite)
 w.startDig()
 step(w,.71)
 assert.equal(w.events.filter(q=>q.type==='dug').length,1)
 step(w,.8);let aside=0;for(let x=-2.4;x<=2.4;x+=.2)for(let z=39.8;z<=42.4;z+=.2)aside+=w.land.dirt.looseAt(x,z);assert.ok(aside>.3,'the earth is thrown aside')
 let load=w.timber.spawnLoad(v(0,w.p.y+.64,42.2),{axis:v(1,0,0),len:1.31,rad:.11},'player')
 w.timber.hold(load);w.startDig()
 assert.ok(!w.p.swing&&w.timber.held===load)
 w.timber.release(false)
 w.warp(7.42,2,PI/2);w.startDig();step(w,1.2)
 assert.equal(w.events.filter(q=>q.type==='dug').length,1)
})
test('Falling bodies and droplets meet a raised table before the terrain',()=>{
 let w=new World(),a=person(w,'edric')
 const table=w.town.boxes.find(b=>b.body?.kind==='board')
 assert.ok(table)
 const drop={kind:'blood',s:.027,splat:true,p:v(4.15,.829,7.98)}
 assert.ok(spatter(w,drop,.842))
 assert.equal(w.s.stains.at(-1).surface,table.y1)
 Object.assign(a,{x:4.15,y:table.y1,z:7.43,yaw:0})
 a.hp=1;w.damage(a,12,'timber',false,v(a.x,a.y+1.1,a.z),v(0,0,1))
 let supported=0
 for(let i=0;i<230;i++){
   w.step(1/60,{},true)
   for(const p of a.fall.points){
     if(table.body.box!==table)continue
     if(p[0]<=table.minX||p[0]>=table.maxX||p[2]<=table.minZ||p[2]>=table.maxZ)continue
     assert.ok(p[1]>=table.y1-.075,'passed through tabletop at '+p)
     if(p[1]<table.y1+.25)supported++
   }
 }
 assert.ok(supported>12,'no contact with table')
 assert.ok(a.fall.points.flat().every(Number.isFinite))
})
console.log('Passed',passed)

test('A save from before the castle had rooms brings its court indoors',()=>{
 const old=JSON.parse(new World().snapshot());for(const [id,x,z] of [['mael',0,-69],['isolde',2.05,-68.1],['wren',-3.4,-62.6]]){const a=old.actors.find(a=>a.id===id);a.x=x;a.z=z}
 old.actors=old.actors.filter(a=>!['joan','hugh','lucan'].includes(a.id))
 const w=new World(old)
 for(const id of ['mael','isolde','wren','joan','hugh','lucan'])assert.ok(w.s.actors.find(a=>a.id===id)?.z<-85,id)
})
