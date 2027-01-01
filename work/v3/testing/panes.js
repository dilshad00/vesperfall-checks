// Every window of every kind of house: real panes, and those still painted. node testing/sim.mjs testing/panes.js
import {World} from '../world'
import {rooms} from '../rooms'
const w=new World(),seen=new Set(),f=x=>x.toFixed(2)
for(const o of w.town.objects){const k=o.key||o.id;if(seen.has(k))continue;seen.add(k);const m=o.near,q=rooms[o.type];const real=m.panes?.length||0,fake=m.windows||[]
 console.log(k,m.count);if(fake.length)console.log((k+' '+(o.type||'')).padEnd(26),'real',real,'painted',fake.length,q?`w${q.w} d${q.d} H${q.H} R${q.R} U${q.U||0} ${q.custom?'custom':''}${q.tall?'tall':''}${q.fill?'fill':''}`:'',fake.slice(0,14).map(p=>`[${f(p.c.x)},${f(p.c.y)},${f(p.c.z)} n${f(p.n.x)},${f(p.n.z)} ${f(p.w)}x${f(p.h)}]`).join(' '))}
