import {strict as assert} from 'node:assert'
import {World} from '../world'
import {newcomers,newPosts,newLooks,voices} from '../townsfolk'
import {posts} from '../citizens'
import {own} from '../routine'
import {looks} from '../body'
import {tasks} from '../work'
import {dist} from '../core'
// Everybody new has a place, a bed, a face and a day's work that can really be reached.
const part=process.argv[3],w=new World();w.p.mount=false;w.s.safe=true
if(!part||part==='places'){
 for(const [id,name,role] of newcomers){assert.ok(looks[role]&&(/^kid/.test(role)||voices[id]&&newPosts[id]),id);const a=w.s.actors.find(a=>a.id===id),o=w.town.rooms.find(o=>o.id===own(a));assert.ok(o,id+' has no home '+own(a))}
 const bad=[],{hasStation}=await import('../gear');for(const q of w.town.objects){if(!q.mat||!w.town.doors[q.id])continue;const d=w.town.doors[q.id];for(const l of Object.values(posts))for(const e of l){if(!hasStation(tasks[e[3]]?.at))continue;const X=e[0]+Math.sin(e[2])*.6,Z=e[1]+Math.cos(e[2])*.6;if(Math.hypot(X-d.x,Z-d.z)<1.5)bad.push(e[4]+' blocks the door of '+q.id+' '+Math.hypot(X-d.x,Z-d.z).toFixed(1))}}
 for(const [id,l] of Object.entries(posts))for(const q of l){if(!newPosts[id])continue;w.warp(q[0],q[1]+1);w.space.rebuild?.();if(!w.space.free(q[0],q[1],.24))bad.push(id+' '+q[4]+' '+q[0]+','+q[1])}
 console.log(bad.join('\n'));assert.equal(bad.length,0);console.log('PASS',newcomers.length,'new people with looks, words, homes and free places to work')
}
if(!part||part==='castle'||part==='lane'){
 const lane=part==='lane',at=lane?[-82,24]:[0,-82],group=newcomers.filter(q=>!['hollow','school'].includes(q[7])&&(q[7]==='lane')===lane).map(q=>q[0]);w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.warp(...at);for(const a of w.s.actors)a.fed=w.s.day||0;const seen={},stuck={};let slow=0,n=0
 for(let i=0;i<60*45;i++){w.halt=0;const t=performance.now();w.step(1/60);slow+=performance.now()-t;n++;if(i%60===0)for(const id of group){const a=w.folk.find(a=>a.id===id);if(!a)continue;(seen[id]??=new Set()).add(a.action);if(a.stuck>1)stuck[id]=(stuck[id]||0)+1}}
 for(const id of group)console.log(id.padEnd(9),[...seen[id]||[]].join(' '),stuck[id]?'STUCK '+stuck[id]:'')
 console.log('a step takes',(slow/n).toFixed(2),'ms');for(const id of group){assert.ok([...seen[id]].some(k=>k!=='idle'&&k!=='walk')||newPosts[id].every(q=>q[3]==='idle')&&seen[id].has('idle'),id+' never works');assert.ok(!(stuck[id]>12),id+' is stuck')}
 console.log('PASS everybody at work')
}
