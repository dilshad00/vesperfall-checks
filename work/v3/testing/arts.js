import {SPADE} from '../equipment'
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,PI,dist} from '../core'
import {castGale} from '../arcana'
import {focusCost,learned} from '../equipment'
import {pose} from '../motion'
import {SceneFrame,presets} from '../render'
import {firstPerson} from '../rider'

const step=(w,n)=>{for(let i=0;i<Math.round(60*n);i++)w.step(1/60,{},true)}
const person=(w,id)=>w.folk.find(o=>o.id===id)
const reload=w=>new World(JSON.parse(w.snapshot()))
function field(){
 let w=new World()
 w.p.mount=false;w.warp(0,14,PI,.127)
 w.s.magic=true;w.s.safe=true
 return w
}
{
 const w=field()
 w.s.magic=false
 w.equip(4);assert.equal(w.p.tool,0)
 w.s.magic=true
 w.equip(4);assert.equal(w.p.tool,4)
 w.equip(5);assert.equal(w.p.tool,4)
 w.s.chimed=true;w.equip(5);assert.equal(w.p.tool,4,'Bloom is gone');assert.ok(!learned(w.s,5)&&learned(w.s,SPADE)&&learned(w.s,14))
 w.p.mana=focusCost[4]-1;w.hit()
 assert.equal(w.p.swing,null)
 w.p.mana=100;w.hit()
 for(let i=0;i<20;i++)w.step(1/60)
 assert.ok(!w.s.waves?.length)
 w.equip(1);w.step(1/60)
 assert.equal(w.s.waves?.length,1)
 assert.ok(Math.abs(w.p.mana-72)<1.5,'focus '+w.p.mana)
}
console.log('PASS College unlocks, cost, windup and locked cast identity')
{
 let w=field()
 const b=w.timber.spawnLoad(v(-.25,.16,11.7),{axis:v(1,0,0),len:1.47,rad:.139},'unclaimed')
 b.sleep=true
 castGale(w);step(w,.05)
 assert.ok(b.sleep)
 w=reload(w);step(w,.14)
 let log=w.timber.get(b.id)
 assert.ok(log.vel.z< -2&&log.vel.y>0)
 assert.ok(!log.sleep&&log.owner==='player')
 assert.equal(w.events.filter(e=>e.type==='windblown').length,1)
 assert.ok(log.omega.length()>.1)
 w=reload(w);step(w,1.2)
 assert.equal(w.s.waves.length,0)
 assert.equal(w.events.filter(e=>e.type==='windblown').length,0)
}
{
 const w=field()
 const b=w.timber.spawnLoad(v(0,.134,10.9),{axis:v(1,0,0),len:1.4,rad:.125},'unclaimed')
 b.sleep=true
 w.space.insert({minX:-1.1,maxX:1.1,minZ:12.36,maxZ:12.54,y0:0,y1:3})
 castGale(w);step(w,1)
 assert.ok(b.sleep&&b.vel.length()===0,'solid wall must block gust')
}
console.log('PASS travelling pressure front, impulse and torque, one strike across reload, wall blocking')
{
 let w=field()
 let guest=person(w,'edric')
 Object.assign(guest,{x:0,y:0,z:11.7,action:'idle',scared:0})
 const trust=guest.trust
 castGale(w);step(w,.284)
 // Near by, the wind takes the feet from under him; he is up again later.
 assert.ok(guest.tumble,'knocked over')
 assert.ok(guest.trust<trust)
 assert.ok(guest.memory.some(s=>s.includes('wind spell')))
 assert.ok(w.s.law>0)
 step(w,7);assert.ok(!guest.tumble&&guest.hp>0,'on his feet again')
 w=reload(w);step(w,.56)
 assert.ok(!person(w,'edric').gust)
}
console.log('PASS villagers brace, move, remember a shove and resume decisions')
{
 const w=field(),p=w.p,r=new SceneFrame()
 r.p=presets.light;r.quality='light';r.cam.aspect=.454
 let frames=0
 for(let tool=2;tool<=5;tool++){
  p.tool=tool;p.view=0;p.swing={born:0,length:.68,tool}
  let rest,low=10,high=-10
  for(let i=0;i<=60;i++){
    w.s.time=.68*i/60
    r.begin(p.eye,p.eye.clone().add(w.forward),74,w.s.time,0,0)
    firstPerson(w,r)
    const hand=r.list.filter(o=>o.overlay&&o.posed&&o.model.length===17).at(-1)
    assert.ok(hand?.model.length===17&&hand.model.every(m=>m.elements.every(Number.isFinite)))
    // How far the hand turns from its rest, whichever way.
    const e=hand.model[1].elements,d=[e[0],e[1],e[2],e[4],e[5],e[6]];if(!i)rest=d;const angle=Math.hypot(...d.map((x,k)=>x-rest[k]))
    high=Math.max(high,angle);low=Math.min(low,angle)
    frames++
  }
  assert.ok(high-low>.4,'tool '+tool+' turns '+(high-low))
 }
 console.log('PASS',frames,'articulated casting hand poses across four spells')
}
{
 let w=field()
 const tree=w.wilds.trees.get('grove4')
 w.warp(tree.x,tree.z+2.48,PI,0)
 const strikes=Math.ceil(3*tree.size+1)
 for(let k=1;k<strikes;k++){
    w.timber.chop(tree,w.p)
    assert.equal(tree.cut.hits,k)
    assert.ok(!tree.felled)
 }
 w=reload(w)
 const twig=w.wilds.trees.get('grove4')
 assert.equal(twig.cut.hits,strikes-1)
 castGale(w)
 step(w,.058);assert.ok(!twig.felled)
 step(w,.248)
 assert.ok(twig.felled&&w.timber.bodies.some(b=>b.tree?.id===twig.id&&b.hinge))
 w=reload(w)
 assert.ok(w.wilds.trees.get('grove4').felled&&!w.s.cuts.grove4)
 assert.equal(w.timber.bodies.filter(b=>b.tree?.id==='grove4').length,1)
 console.log('PASS persistent notch, Gale finishes a weakened tree and preserves one falling trunk')
}
