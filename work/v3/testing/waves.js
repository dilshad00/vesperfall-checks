// Waves on open water: node testing/sim.mjs testing/waves.js <open|ring|ride>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI} from '../core'
import {shore} from '../layout'
import {waveAt,ringWave,ringAt} from '../waves'
const part=process.argv[3],w=new World();w.p.mount=false;w.s.safe=true;w.folk=[];const go=(t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.p.breath=1;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,{});f?.(k)}},span=(x,z)=>{let a=9,b=-9;for(let i=0;i<400;i++){w.s.time+=.05;const y=waveAt(w,x,z);a=Math.min(a,y);b=Math.max(b,y)}return b-a}
if(part==='open'){w.air={storm:0,rain:0,wet:0,flash:0,fog:0};const sea=span(shore(30)+40,30),surf=span(shore(60)+8,60),lake=span(62,-55),land=span(20,20);assert.ok(sea>.4&&sea<1.2,'sea '+sea);assert.ok(surf>.3,'surf '+surf);assert.ok(lake>.05&&lake<.2,'lake '+lake);assert.equal(land,0);w.air.storm=1;assert.ok(span(62,-55)>lake*2,'a storm lifts it');console.log('PASS open: sea',sea.toFixed(2),'surf',surf.toFixed(2),'lake',lake.toFixed(2),'m')}
if(part==='ring'){w.warp(60,-58,PI,0);assert.ok(ringWave(w,62,-57,1.5));assert.ok(!ringWave(w,20,20,1.5));const q=w.rings[0],at=d=>{let m=0,t0=0;for(let t=0;t<8;t+=.02){const y=Math.abs(ringAt(q,62+d,-57,q.born+t));if(y>m){m=y;t0=t}}return [m,t0]},[a,ta]=at(4),[b,tb]=at(12);assert.ok(tb>ta+.9&&b<a&&b>.05,'runs out and grows weaker '+[a,ta,b,tb]);go(10);assert.ok(!w.rings.length);console.log('PASS ring:',a.toFixed(2),'m high at 4 m,',b.toFixed(2),'at 12')}
if(part==='ride'){w.warp(shore(30)+40,30,PI/2,0);go(1);assert.ok(w.p.swim);let a=9,b=-9;go(12,()=>{a=Math.min(a,w.p.y);b=Math.max(b,w.p.y)});assert.ok(b-a>.25&&b-a<1.3,'rides on the swell '+(b-a));assert.ok(w.p.swim&&!w.p.air);console.log('PASS ride: up and down',(b-a).toFixed(2),'m')}
if(part==='sheets'){
 // Every water that is drawn, near and far, is marked as water: one that is not would be black.
 const {drawWater}=await import('../water'),{lakesAround}=await import('../beyond'),{v}=await import('../core'),seen=new Set(),bad=[];w.p.away=false;const at=[[0,0],[-260,-24],[-700,-24],[150,-24],[62,-58]];for(let x=-1500;x<200;x+=230)for(let z=-1500;z<1500;z+=230)for(const l of lakesAround(x,z,240))at.push([l.x,l.z]);for(const [x,z] of at){const r={cam:{position:v(x,14,z)},visible:()=>true,draw:m=>{if(m.v?.[9]!==34)return;seen.add(m);if(!m.vapor)bad.push([x|0,z|0])}};drawWater(w,r)}assert.deepEqual(bad,[]);assert.ok(seen.size>25,'waters '+seen.size);console.log('PASS sheets:',at.length,'places,',seen.size,'sheets of water')}
process.exit(0)
