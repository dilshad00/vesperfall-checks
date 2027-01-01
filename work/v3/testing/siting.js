// No house may stand before another one's door, and all keep their distance.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {settlements,site,trail,gladePath,eastRoad} from '../layout'
import {plots,wayAt,laneX} from '../places'
import {trouble,choose,plan} from '../siting'
import {rooms} from '../rooms'
const w=new World(),lodge={id:'lodge',x:site.x,z:site.z,angle:Math.PI/2,type:'lodge'},all=[...settlements[0].filter(h=>rooms[h.type]&&h.type!=='castle'),...plots,lodge],bad=[]
for(const h of all){const t=trouble(h,all,{gap:h.id.startsWith('salt')||h.id==='quay'?.8:1.6});if(t)bad.push(h.id+': '+t)}
assert.deepEqual(bad,[]);console.log('PASS '+all.length+' houses, every door with a free way out')
// The door looks to where people walk, not to the wood behind.
const road=(x,z)=>Math.min(wayAt(x,z).d,Math.abs(z)<130?Math.abs(x-trail(z)):99,x>12?Math.abs(z-eastRoad(x)):99,x<-22?Math.abs(z-gladePath(x)):99,x<-66&&z>3&&z<43?Math.abs(x-laneX(z)):99)
const back=[];for(const h of all){if(h.type==='lamp'||h.type==='school')continue;const f=[Math.sin(h.angle),Math.cos(h.angle)],go=s=>{for(let k=plan(h).d+.6;k<34;k+=.4)if(road(h.x+f[0]*k*s,h.z+f[1]*k*s)<1.8)return k;return 99},a=go(1),b=go(-1);if(b<a-3)back.push(h.id+' ahead '+a.toFixed(0)+' behind '+b.toFixed(0))}
assert.deepEqual(back,[]);console.log('PASS every door looks towards a way')
const h={id:'new',type:'wood1',x:site.x-6,z:site.z,angle:Math.PI/2};assert.ok(trouble(h,all));assert.ok(!choose([h],all));console.log('PASS a house behind the lodge is refused: '+trouble(h,all))
