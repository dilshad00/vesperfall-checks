// Life in the water: node testing/sim.mjs testing/aquatic.js <live|keep|flee|hunt|dry|blast|cost>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {PI,hypot} from '../core'
import {water} from '../fish'
import {swimmers,makeSwimmer} from '../aquatic'
import {waterNow} from '../flood'
import {shore} from '../layout'
const part=process.argv[3],make=(x,z)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.warp(x,z,PI,0);w.folk=[];return w}
const go=(w,t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,{});f?.(k)}}
const LAKE=[80,-50],RIVER=[6,-16],SEA=[shore(4)+22,4],put=(w,kind,x,z,n=1)=>{w.haunts=new Map();w.aquatic=true;const s={id:'t',kind,x,z,home:{x,z},yaw:1,l:[],until:0,start:n};for(let i=0;i<n;i++)s.l.push(makeSwimmer(w,kind,x+(i%5)*.2,z+(i/5|0)*.2,Math.random,s));w.haunts.set('0,0',[s]);return s}
if(part==='live'){
 const seen={};for(const [n,x,z] of [['river',...RIVER],['lake',...LAKE],['sea',...SEA],['river west',-60,-16],['far sea',shore(-60)+70,-60]]){const w=make(x,z);go(w,2);const l=swimmers(w),c={};for(const b of l){c[b.kind]=(c[b.kind]||0)+1;seen[b.kind]=1}assert.ok(l.length>4,n+' is empty');console.log(n+':',Object.entries(c).map(q=>q.join(' ')).join(', '))}
 console.log('PASS live:',Object.keys(seen).length,'kinds met at five places')
}
if(part==='keep'){
 // Every kind swims for a while in water that suits it and stays in it.
 for(const kind in water){const q=water[kind],sea=/coast|deep/.test(q.habitat),[x,z]=kind==='goldfish'?[34,74]:sea?[shore(4)+(q.L>1.4?78:36),30]:q.L>1.6||/still|lake/.test(q.habitat)?[64,-57]:[6,-24.2],w=make(x+(kind==='goldfish'?5:sea?-6:14),z+(sea?0:kind==='goldfish'?0:8)),s=put(w,kind,x,z,Math.min(6,q.shoal));let out=0,moved=0,n=0;const was=s.l.map(b=>[b.x,b.z]);go(w,14,k=>{w.p.x=x+30;if(k%6)return;w.haunts.set('0,0',[s]);for(const b of s.l){n++;const W=waterNow(b.x,b.z);if(!b.leap&&(!W||b.y>W.y+q.L*.2||b.y<w.land.ground(b.x,b.z)-q.L*.1-.02))out++}});s.l.forEach((b,i)=>moved=Math.max(moved,hypot(b.x-was[i][0],b.z-was[i][1])));assert.ok(out<n*.03,kind+' leaves the water '+out+' of '+n);assert.ok(moved>q.speed*.4||q.speed<.12,kind+' does not swim '+moved);assert.ok(s.l.every(b=>[b.x,b.y,b.z,b.yaw,b.pitch,b.beat].every(Number.isFinite)))}
 console.log('PASS keep:',Object.keys(water).length,'kinds stay in their water')
}
if(part==='flee'){const w=make(6,-18),s=put(w,'roach',6,-24.2,8);go(w,1);const b=s.l[0],d0=2;w.p.x=b.x+.8;w.p.z=b.z;w.p.y=b.y;const was=[b.x,b.z];go(w,.9,()=>{w.haunts.set('0,0',[s])});assert.ok(s.l.filter(b=>hypot(b.x-w.p.x,b.z-w.p.z)>d0).length>=5,'they dart away');void was;console.log('PASS flee')}
if(part==='hunt'){const w=make(74,-46),s=put(w,'pike',64,-57,1),o={id:'o',kind:'roach',x:65,z:-56,home:{x:65,z:-56},yaw:1,l:[],until:0,start:10};for(let i=0;i<10;i++)o.l.push(makeSwimmer(w,'roach',65+i*.15,-56,Math.random,o));let left=10;go(w,50,()=>{w.haunts=new Map([['0,0',[s,o]]]);w.p.x=84;w.p.z=-44;left=o.l.length});assert.ok(left<10,'the pike catches nothing');console.log('PASS hunt:',10-left,'roach eaten in 50 s')}
if(part==='dry'){const w=make(74,-44),s=put(w,'perch',64,-57,6);w.s.drought=1;w.s.lows={lake:9,beck:9,pond:9,river:9};w.pondsOn=false;let hop=0;go(w,20,()=>{w.haunts.set('0,0',[s]);if(s.l.some(b=>b.hop>0))hop++});assert.ok(!w.land.wet(64,-57));assert.ok(hop>60&&s.l.every(b=>Math.abs(b.roll)>1&&Math.abs(b.y-w.land.floor(b.x,b.z))<.4),'they lie and flap');w.s.drought=0;w.s.lows=undefined;w.pondsOn=false;go(w,5,()=>w.haunts.set('0,0',[s]));assert.ok(s.l.length&&s.l.every(b=>b.hp>0&&Math.abs(b.roll)<.4),'water again: they swim on');console.log('PASS dry')}
if(part==='blast'){const {explode}=await import('../blast'),{v}=await import('../core'),w=make(6,-12),s=put(w,'trout',6,-24.2,6);go(w,.5);explode(w,v(6,-.6,-24),1.3,'player');go(w,6,()=>w.haunts.set('0,0',[s]));assert.ok(s.l.filter(b=>b.hp<=0&&Math.abs(b.roll)>2).length>=4,'stunned fish float '+s.l.map(b=>b.hp));console.log('PASS blast')}
if(part==='catch'){const {v}=await import('../core'),{shotIntoWater,withinReach}=await import('../aquatic'),w=make(6,-19),s=put(w,'trout',6,-22.6,1),b=s.l[0];go(w,.2,()=>w.haunts.set('0,0',[s]));const p=v(b.x,b.y+.5,b.z+.3),d=v(b.x,b.y,b.z).sub(p).normalize();shotIntoWater(w,p,d,90);assert.ok(b.hp<=0,'an arrow kills it');go(w,3,()=>w.haunts.set('0,0',[s]));w.warp(b.x,b.z+1.7,PI,.7);w.haunts.set('0,0',[s]);assert.ok(withinReach(w,b));const e=w.p.eye;w.p.pitch=Math.atan2(e.y-b.y,1.7);w.updateLook();w.aquatic=true;const t=w.target();assert.equal(t?.type,'fish','target '+t?.type);w.use();assert.ok(w.s.provisions.fish>=1&&!s.l.length,'in the bag');console.log('PASS catch')}
if(part==='cost'){for(const [n,x,z] of [['lake',...LAKE],['sea',...SEA]]){const w=make(x,z);go(w,3);const l=swimmers(w).length,T=[];for(let k=0;k<300;k++){const a=performance.now();go(w,1/60);T.push(performance.now()-a)}T.sort((a,b)=>a-b);const H=w.haunts;const T2=[];w.haunts=new Map();for(let k=0;k<200;k++){w.haunts=new Map([...Array(81)].map((_,i)=>[(Math.floor(w.p.x/22)-4+i%9)+','+(Math.floor(w.p.z/22)-4+(i/9|0)),[]]));const a=performance.now();go(w,1/60);T2.push(performance.now()-a)}T2.sort((a,b)=>a-b);void H;console.log('PASS cost',n+':',l,'animals, step',T[150].toFixed(2),'ms, without them',T2[100].toFixed(2))}}
process.exit(0)
