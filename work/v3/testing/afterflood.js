// What a flood leaves behind must not keep the game busy for ever.
// node testing/sim.mjs testing/afterflood.js [cost|calm|carried]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {hypot,abs,v} from '../core'
const part=process.argv[3]||''
const flood=(x,z,rise=1.2)=>{const w=new World();w.p.mount=false;w.s.safe=true;setHour(w.s,11);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(x,z,Math.PI,.02);const hold=n=>{for(let i=0;i<n;i++){w.halt=0;w.beasts=[];w.step(1/60)}};hold(20);const F=w.flood;F.soak=1;F.rise=rise;F.awake=true;F.ox=F.oz=1e9;F.K.fill(0);F.D.fill(0);F.todo.length=0;for(let k=0;k<9;k++)F.ensure(x,z);return {w,F,hold}}
const awake=w=>w.loose.bodies.filter(b=>!b.sleep),adrift=w=>awake(w).filter(b=>b.adrift).length
if(!part||part==='cost'){
 const {w,hold}=flood(4,-8),T={},wrap=(o,k,n)=>{const f=o[k];o[k]=function(...a){const t=performance.now(),r=f.apply(this,a);T[n]=(T[n]||0)+performance.now()-t;return r}};wrap(w.flood,'flow','water');wrap(w.drops,'step','drops');wrap(w.loose,'step','things')
 for(let s=1;s<=6;s++){for(const k in T)T[k]=0;const t=performance.now();hold(60);const all=performance.now()-t;console.log(s+' s: whole step',(all/60).toFixed(1),'ms |',Object.entries(T).map(([k,v])=>k+' '+(v/60).toFixed(1)).join(', '),'| awake',awake(w).length,'adrift',adrift(w),'drops',w.drops.n)}
 const l=awake(w),by={};for(const b of l){const k=(b.spec.float?'floats':'sinks')+(b.wet&&w.s.time-b.wet<.1?' wet':' dry')+(b.lite?' lite':'')+(b.adrift?' adrift':'');by[k]=(by[k]||0)+1}console.log(JSON.stringify(by));const L=l.map(b=>hypot(b.vx,b.vy,b.vz)).sort((a,b)=>a-b);assert.ok(l.length<20||adrift(w)>l.length*.5,'the flood never lets go');console.log('PASS cost');console.log('speeds',L[L.length>>2]?.toFixed(2),L[L.length>>1]?.toFixed(2),L[L.length*.9|0]?.toFixed(2),'names',Object.entries(l.reduce((m,b)=>(m[b.kind]=(m[b.kind]||0)+1,m),{})).sort((a,b)=>b[1]-a[1]).slice(0,12).join(' '))
}
// Quiet water carries its load cheaply, and the load is still a real thing.
const open=()=>{const q=flood(0,6,1.35);for(const b of [...q.w.loose.bodies])if(hypot(b.c.x,b.c.z-6)<30)q.w.loose.remove(b);return q},put=(w,F,kind,x,z)=>{const q=F.level(x,z);assert.ok(q&&F.depth(x,z)>.5,'no deep water at '+x+','+z);const b=w.spawnThing(kind,v(x,q.y+.1,z));w.loose.wake(b);return b}
if(!part||part==='calm'){
 const {w,F,hold}=open(),keep=n=>{for(let i=0;i<n;i++){F.rise=1.35;hold(1)}},l=[];keep(120);let n=0
 for(const [k,x,z] of [['barrel',0,3],['stool',.6,5.4],['stool',-.6,8],['barrel',0,10.5]])l.push(put(w,F,k,x,z));keep(420);const low=l.filter(b=>b.adrift).length;assert.ok(low>=2,'calm things stay in the solver')
 for(const b of l){const q=F.level(b.c.x,b.c.z);assert.ok(q&&abs(b.c.y-q.y)<b.rad,'it left the surface');assert.ok(b.c.y>w.land.floor(b.c.x,b.c.z),'it went into the ground')}
 // No jump from one picture to the next.
 let jump=0;for(let k=0;k<180;k++){const a=l.map(b=>b.c.clone());keep(1);l.forEach((b,i)=>jump=Math.max(jump,b.c.distanceTo(a[i])))}assert.ok(jump<.03,'it jumps by '+jump)
 // A push is answered at once.
 const b=l.find(b=>b.adrift),x=b.c.x;w.loose.kick(b,b.c,60,0,0);keep(1);assert.ok(!b.adrift,'a push did not wake it');keep(20);assert.ok(b.c.x-x>.1,'it did not move: '+(b.c.x-x));console.log('PASS calm: jump',(jump*1000).toFixed(1),'mm, pushed',(b.c.x-x).toFixed(2),'m in a third of a second')
 // The water goes, and everything lies on the ground.
 F.rise=0;F.D.fill(0);F.soak=0;hold(420);for(const b of l){const h=b.c.y-w.land.floor(b.c.x,b.c.z);const l=[];w.loose.contacts(b,l);assert.ok(!b.adrift,b.kind+' floats on water that is gone');assert.ok(!b.adrift&&(h<b.rad+.1||l.length),b.kind+' hangs in the air at '+h+(b.sleep?' asleep':' awake')+' age '+b.age+' at '+[b.c.x,b.c.z]);assert.ok(b.sleep,'it never comes to rest')}console.log('PASS stranded: all on the ground, asleep')
}
if(!part||part==='carried'){
 const {w,F,hold}=open();for(let i=0;i<120;i++){F.rise=1.35;hold(1)}const b=put(w,F,'stool',0,6);for(let i=0;i<300;i++){F.rise=1.35;hold(1)}const x=b.c.x,z=b.c.z,was=!!b.adrift,L=F.level.bind(F);F.level=(x,z)=>{const q=L(x,z);if(q){q.fx=1.6;q.fz=0}return q};for(let i=0;i<120;i++){F.rise=1.35;hold(1)}
 assert.ok(b.c.x-x>.5,'the current does not take it: '+(b.c.x-x));console.log('PASS carried: adrift',was,'then',(b.c.x-x).toFixed(1),'m in 2 s with the current')
}

