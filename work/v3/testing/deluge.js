// The great flood: warning, sacks, flight, roofs, the raft; and what fast water takes with it.
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {floodDeeds,levelOf} from '../deluge'
import {ruinOf} from '../destroy'
import {spawn} from '../things'
import {v,PI,hypot} from '../core'
const part=process.argv[3]||'',open=(x,z)=>{const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,10);w.warp(x,z,PI,.2);return w},go=(w,t,x,z,f)=>{for(let k=0;k<t*30;k++){w.halt=0;w.beasts=[];w.p.hp=100;w.p.x=x;w.p.z=z;w.p.y=w.land.floor(x,z);w.p.vx=w.p.vz=0;w.step(1/30);f?.(k)}},storm=(w,rise)=>{w.s.weather={kind:'storm',until:1e9,count:0};w.air.rain=1;w.air.storm=1;w.flood.soak=1;w.flood.rise=rise}
if(!part||part==='people'){
 const w=open(0,14);go(w,1,0,14);floodDeeds[0][1](w);w.flood.rush=1.9;const seen=new Set();let bags=0,swum=0;go(w,165,0,14,k=>{if(process.argv[4]&&k%450===0){const f=w.s.deluge?.raft;console.log(k/30,w.flood.rise.toFixed(2),f&&[f.built.toFixed(1),f.state,f.x.toFixed(1),f.z.toFixed(1),f.goal?.kind,f.riders.length,f.way?.length].join(' '),w.s.deluge?.saved,w.folk.filter(a=>a.flood&&!a.flood.safe).map(a=>a.id+':'+a.flood.job).join(' '))}if(w.s.deluge?.saved>1)return;for(const a of w.folk)if(a.flood){seen.add(a.flood.job);if(a.swim)swum++}const D=w.s.deluge;if(D)bags=Math.max(bags,D.bags.filter(b=>b.full>=.8).length)})
 const D=w.s.deluge;assert.equal(D.stage,2);for(const j of ['bags','go','stay','roof','raft','aboard'])assert.ok(seen.has(j),j+' never happened, only '+[...seen]);assert.ok(bags>1,'sacks '+bags);assert.ok(D.saved>0,'nobody was fetched');assert.ok(w.s.actors.filter(a=>a.hp<=0).length<=1,'drowned: '+w.s.actors.filter(a=>a.hp<=0).map(a=>a.name))
 for(const a of w.folk)if(a.flood?.safe&&a.flood.job==='go')assert.ok(w.land.base(a.x,a.z)>levelOf(w)-.12,a.id+' stands in the water');const s=new World(JSON.parse(w.snapshot()));assert.equal(s.s.deluge.saved,D.saved)
 w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=w.air.storm=0;w.flood.rise=.1;go(w,25,0,14);assert.equal(D.stage,0);assert.ok(!w.folk.some(a=>a.flood||a.swim),'back to their lives: '+w.folk.filter(a=>a.flood).map(a=>a.id));console.log('PASS warned, sacks at',bags,'doors, roofs, raft:',D.saved,'saved, then home again')
}
if(!part||part==='swept'){
 const w=open(-3,-14);go(w,.5,-3,-14);const l=[];for(let i=0;i<4;i++)l.push(spawn(w,i%2?'crate:0.6':'bucket',v(3+i,.5,-17.5)));go(w,1,-3,-14);const from=l.map(b=>b.c.clone());storm(w,1.7);go(w,14,-3,-14);const moved=l.map((b,i)=>b.gone?9:b.c.distanceTo(from[i]));assert.ok(moved.filter(d=>d>2.5).length>=3,'swept '+moved.map(d=>d.toFixed(1)));
 // The same stretch in calm shallow water keeps its things.
 const c=open(-3,-14);go(c,.5,-3,-14);const b=spawn(c,'crate:0.6',v(3,.5,-17.5));go(c,1,-3,-14);const b0=b.c.clone();c.flood.ensure(3,-17);c.flood.pour(3,-17.5,.3,1);go(c,4,-3,-14);assert.ok(b.c.distanceTo(b0)<.6,'moved by a puddle '+b.c.distanceTo(b0));console.log('PASS a flood carries things',moved.map(d=>d.toFixed(1)).join(', '),'m away, a puddle does not')
}
if(!part||part==='walls'){
 const w=open(-14,-2);go(w,.5,-14,-2);const lost=()=>w.town.objects.reduce((n,o)=>n+(o.key?ruinOf(w,o.id)?.lost?.length||0:0),0);storm(w,1.2);go(w,12,-14,-2);const slow=lost();storm(w,2.25);w.flood.rush=2.25;let top=0;go(w,40,-14,-2,k=>{if(k%200===0)w.flood.wave=w.s.time;const s=w.flood.stream(-12,-8);if(s)top=Math.max(top,hypot(s.x,s.z))});const names=w.town.objects.filter(o=>o.key&&ruinOf(w,o.id)?.lost?.length).map(o=>o.id+' '+ruinOf(w,o.id).lost.length);assert.ok(lost()>slow+3,'nothing broke at '+top.toFixed(1)+' m/s');console.log('PASS at',top.toFixed(1),'m/s it tore out',lost(),'pieces ('+names.join(', ')+'), a slow flood',slow)
}
