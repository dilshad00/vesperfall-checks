// The pressure wave of a blast: node testing/sim.mjs testing/shock.js <throw|shelter|tree|people|cost>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI,hypot} from '../core'
import {explode} from '../blast'
import {lean,arrival,shock,stepShocks} from '../shock'
import {spawn} from '../things'
const part=process.argv[3],make=(x=33,z=70)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.warp(x,z,PI,0);w.folk=[];return w}
const go=(w,t,folk=[],f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=folk;w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,{});f?.(k)}}
if(part==='throw'){
 const run=(size,key,d)=>{const w=make(),x=33,z=58,g=w.land.floor(x,z-d),b=spawn(w,key,v(x,g+.4,z-d));go(w,1);const a=b.c.clone();let top=0,when=0;explode(w,v(x,w.land.floor(x,z)+.4,z),size);const t0=w.s.time;go(w,3,[],()=>{const s=hypot(b.vx,b.vy,b.vz);if(s>top&&(!when||w.s.time-t0<when+.35))top=s;if(!when&&s>.3)when=w.s.time-t0});return {far:b.gone?9:hypot(b.c.x-a.x,b.c.z-a.z),top,when}}
 const big=run(1.3,'bucket',8),small=run(.62,'bucket',8),near=run(1.3,'bucket',6),heavy=run(1.3,'sack',8);console.log(JSON.stringify({big,small,near,heavy}))
 assert.ok(big.far>1&&big.top>3,'the big one throws');assert.ok(big.top>small.top*1.4,'bigger blast, bigger push');assert.ok(heavy.top<big.top*.75,'heavy things less');assert.ok(big.when>.1&&big.when<.5,'it arrives when the front does '+big.when);assert.ok(big.top<13&&near.top<16,'not into the sky');console.log('PASS throw')
}
if(part==='shelter'){
 const run=wall=>{const w=make(),x=33,z=58,b=spawn(w,'bucket',v(x,w.land.floor(x,50)+.4,50));go(w,1);if(wall)w.space.insert({id:'wall',minX:x-3,maxX:x+3,minZ:53,maxZ:53.4,x,z:53.2,y0:-9,y1:b.c.y+3});shock(w,v(x,w.land.floor(x,z)+.4,z),1.3,'player');let top=0;for(let k=0;k<50;k++){w.halt=0;stepShocks(w);w.s.time+=1/60;top=Math.max(top,hypot(b.vx,b.vz))}return top}
 const open=run(false),behind=run(true);assert.ok(open>1.5&&behind<open*.1,'a wall gives shelter '+behind+' '+open);console.log('PASS shelter: open',open.toFixed(1),'m/s, behind a wall',behind.toFixed(1))
}
if(part==='tree'){
 const w=make(-20,46),o=[...w.wilds.trees.values()].filter(o=>!o.felled&&hypot(o.x+20,o.z-36)<9).sort((a,b)=>hypot(b.x+20,b.z-36)-hypot(a.x+20,a.z-36))[0];explode(w,v(-20,w.land.floor(-20,36)+.4,36),1.3);const s=w.shocks[0],d=hypot(o.x-s.x,o.z-s.z);let most=0,back=0,early=0;go(w,5,[],()=>{const l=lean(w,o),t=w.s.time-s.born,k=l?(l[0]*(o.x-s.x)+l[1]*(o.z-s.z))/d:0;if(t<arrival(s,d)-.02&&l)early++;most=Math.max(most,k);back=Math.min(back,k)})
 assert.equal(early,0);assert.ok(most>.02&&most<.3&&back<-.004,'bends and swings back '+most+' '+back);assert.ok(!lean(w,o)&&!w.shocks.length,'comes to rest');console.log('PASS tree at',d.toFixed(1),'m leans',(most*100).toFixed(1),'cm a metre and',(back*100).toFixed(1),'back')
}
if(part==='people'){
 const w=make(),a=w.s.actors.find(a=>a.id==='una'),b=w.s.actors.find(a=>a.id==='orr'),g=(x,z)=>w.land.floor(x,z);Object.assign(a,{x:33,z:50.5,y:g(33,50.5),hp:100,abed:null,asleep:false});Object.assign(b,{x:31,z:72,y:g(31,72),hp:100,abed:null,asleep:false});go(w,.2,[a,b]);explode(w,v(33,g(33,58)+.4,58),1.3);let down=0,reel=0;go(w,1.2,[a,b],()=>{if(a.tumble)down=1;if(b.gust||b.tumble)reel=1});assert.ok(down,'thrown to the ground at 7.5 m');assert.ok(reel,'staggers at 14 m');assert.ok(a.hp===100&&b.hp===100,'pressure alone wounds nobody '+a.hp);console.log('PASS people')
}
if(part==='cost'){
 const w=make(0,14);go(w,2);for(let i=0;i<60;i++)spawn(w,['bucket','crate:0.5','basket'][i%3],v(Math.sin(i)*(3+i*.12),w.land.floor(Math.sin(i)*(3+i*.12),14+Math.cos(i)*(3+i*.12))+.4,14+Math.cos(i)*(3+i*.12)));go(w,2);const T=[];const step=w.step.bind(w);explode(w,v(0,w.land.floor(0,14)+.4,14),1.3);go(w,2.5,[],k=>{});void step;for(let k=0;k<60;k++){const t=performance.now();go(w,1/60);T.push(performance.now()-t)}T.sort((a,b)=>a-b);assert.ok(w.loose.bodies.every(b=>Number.isFinite(b.c.x+b.c.y+b.vx)),'nothing flies off');console.log('PASS cost: sixty things thrown, median step afterwards',T[30].toFixed(1),'ms')
}
process.exit(0)
