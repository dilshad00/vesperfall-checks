import {World} from '../world'
import {plan} from '../shards'
const w=new World();let sum=0;const seen=new Set()
for(const o of w.town.objects){if(!o.key||seen.has(o.key))continue;seen.add(o.key);const t=performance.now(),P=plan(o.key),ms=performance.now()-t;sum+=ms
 const c=[...P.cells.values()],tris=c.reduce((s,q)=>s+(q.parts.near?.i.length||0)/3,0),room=c.reduce((s,q)=>s+(q.parts.room?.i.length||0)/3,0),src=c.reduce((s,q)=>s+(q.parts.near?.v.length||0)/12,0)
 // How much of it hangs together from the ground up.
 const held=new Set(c.filter(q=>q.anchor).map(q=>q.id)),todo=[...held];while(todo.length){for(const n of P.cells.get(todo.pop()).links.keys())if(!held.has(n)){held.add(n);todo.push(n)}}
 console.log(o.key.padEnd(20),String(ms|0).padStart(5)+' ms',c.length+' cells','near '+(o.near.i.length/3|0)+'>'+tris,'room '+room,'loose '+(c.length-held.size),'anchors '+c.filter(q=>q.anchor).length)}
console.log('all',sum|0,'ms')
