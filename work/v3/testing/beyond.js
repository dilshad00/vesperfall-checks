// The wide country: nothing is lost on the way out and back, places are raised and
// taken away, houses can be entered, and a long journey stays as quick as a short one.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {sitesAround,outside,region,lakesAround,roadAt} from '../beyond'
import {baseH} from '../terrain'
import {trail,gladePath} from '../layout'
import {trouble} from '../siting'
import {hypot} from '../core'
import {rooms} from '../rooms'
const part=process.argv[3]||''
const all=[...sitesAround(-200,1200,2400)],kinds={};for(const q of all)kinds[q.kind]=(kinds[q.kind]||0)+1
if(!part||part==='places'){
 assert.ok(Object.keys(kinds).length===7,JSON.stringify(kinds));assert.ok(all.filter(q=>q.way).length>8,'places on the roads')
 for(const q of all){assert.ok(outside(q.x,q.z)>60);for(const h of q.houses){const t=trouble(h,q.houses,{gap:1.2,front:4.5});assert.ok(!t,q.id+' '+h.id+' '+t);assert.ok(Math.abs(baseH(h.x,h.z,0)-q.y)<.12,q.name+' not level '+(baseH(h.x,h.z,0)-q.y).toFixed(2))}for(const l of lakesAround(q.x,q.z,60))assert.ok(hypot(l.x-q.x,l.z-q.z)>l.r+q.R,'in the water')}
 for(let z=130;z<4000;z+=2)assert.ok(Math.abs(baseH(trail(z+1),z+1,0)-baseH(trail(z),z,0))<1.1,'road too steep at '+z)
 console.log('PASS '+all.length+' places within 2.4 km: '+JSON.stringify(kinds)+', all level, dry and with free doors')
}
if(!part||part==='visit'){
 const w=new World();w.p.mount=false;w.s.safe=true;const start={o:w.town.objects.length,b:w.town.boxes.length,r:w.town.rooms.length,l:w.loose.bodies.length}
 for(const kind of ['hamlet','farm','camp','ruin','stones','shrine','hut']){const q=all.filter(q=>q.kind===kind)[0];w.warp(q.x+2,q.z+q.R*.6);for(let i=0;i<60;i++)w.step(1/60);assert.ok(w.town.objects.length>start.o,kind+' is not there')
  for(const h of q.houses){const o=w.town.rooms.find(o=>o.id===h.id),d=w.town.doors[h.id];assert.ok(o&&d,h.id);assert.ok(w.space.free(d.x,d.z,.28),kind+' door of '+h.type+' blocked');assert.ok(w.loose.bodies.some(b=>b.room===h.id)||h.type==='mill',h.type+' has no furniture')
   // Straight in through the door.
   w.warp(d.x,d.z);for(let i=0;i<150;i++){w.p.yaw=Math.atan2(o.mid.x-w.p.x,o.mid.z-w.p.z);w.updateLook();w.halt=0;w.step(1/60,{z:1})}assert.ok(Math.abs(w.p.x-o.mid.x)<o.hx&&Math.abs(w.p.z-o.mid.z)<o.hz,'cannot enter '+h.type)}}
 const snap=JSON.parse(w.snapshot());assert.ok(new World(snap));w.warp(.7,11.8);for(let i=0;i<40;i++)w.step(1/60);const end={o:w.town.objects.length,b:w.town.boxes.filter(b=>!b.body).length,r:w.town.rooms.length};assert.equal(end.o,start.o);assert.equal(end.r,start.r);assert.ok(Math.abs(w.loose.bodies.length-start.l)<25,'things left over '+(w.loose.bodies.length-start.l));console.log('PASS all kinds of places visited, entered, saved and left behind')
}
if(!part||part==='journey'){
 const w=new World();w.p.mount=false;w.s.safe=true;const run=(z0,z1)=>{const t=[];for(let z=z0;z<z1;z+=1.2){w.p.x=trail(z);w.p.z=z;w.p.y=w.land.floor(w.p.x,z);const a=performance.now();w.wilds.grow(w.p.x,z);w.step(1/60);t.push(performance.now()-a)}t.sort((a,b)=>a-b);return [t[t.length>>1],t[t.length*.99|0],t.at(-1)]}
 w.warp(0,92);const near=run(92,300),mid=run(300,1500),far=run(1500,2700);console.log('ms per step (middle, 99 %, worst): near',near.map(n=>n.toFixed(1)).join(' '),'| to 1.5 km',mid.map(n=>n.toFixed(1)).join(' '),'| to 2.7 km',far.map(n=>n.toFixed(1)).join(' '),'· trees',w.wilds.trees.size,'things',w.loose.bodies.length,'objects',w.town.objects.length)
 assert.ok(far[0]<near[0]*2+1.5,'slower with distance');console.log('trees',w.wilds.trees.size,'houses',w.town.objects.length,'things',w.loose.bodies.length);assert.ok(w.wilds.trees.size<2200&&w.town.objects.length<120&&w.loose.bodies.length<2900);console.log('PASS nearly three kilometres at a gallop, nothing piles up')
}
