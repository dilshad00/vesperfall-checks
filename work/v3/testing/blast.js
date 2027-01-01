import {strict as assert} from 'node:assert'
import {World} from '../world'
import {explode} from '../blast'
import {frameOf,kindsShown,card} from '../canopy'
import {rangeAt} from '../peaks'
import {learned,BLAST,armory} from '../equipment'
import {rooms} from '../rooms'
import {Mesh} from '../mesh'
import {v,xf,PI,TAU,hypot,sin,cos} from '../core'
import {shore} from '../layout'
const make=(x=33,z=66)=>{const w=new World();w.p.mount=false;w.s.magic=true;w.air.rain=0;w.warp(x,z,PI,.05);return w},run=(w,t,i={})=>{for(let k=0;k<t*60;k++)w.step(1/60,i)}
{const w=make(2,40);w.s.safe=true;assert.ok(learned(w.s,BLAST)&&armory[BLAST]==='Blast');w.equip(BLAST);w.p.mana=100;w.hit();run(w,.5);assert.ok(w.bolts.some(b=>b.heavy));assert.ok(w.p.mana<70);run(w,2.4);assert.ok(w.events.some(e=>e.type==='blast'),'the lob bursts');console.log('PASS spell is thrown and bursts')}
{const w=make(8,52);w.s.safe=true;const a=w.s.actors.find(a=>a.id==='crow'),g=w.land.floor(8,46);Object.assign(a,{x:8,z:46.8,y:g});w.folk=[a];explode(w,v(8,g+.3,46));assert.ok(a.hp<=15,'enemy '+a.hp);
 const kid=w.s.actors.find(a=>a.role==='kid0');Object.assign(kid,{x:8,z:46.8,zone:0,y:g});w.folk=[kid];const hp=kid.hp;kid.born=(w.s.day||0)*24+w.s.clock-40;explode(w,v(8,g+.3,46));assert.equal(kid.hp,hp,'children are never hurt');console.log('PASS enemies fall, children do not')}
{const w=make();const g=w.land.floor(33,60);w.s.safe=true;const n0=w.loose.bodies.length,c=[0,1,2].map(i=>w.spawnThing('crate:0.7',v(32+i,g+.4,59.4)));explode(w,v(33,g+.3,59));run(w,.3);assert.ok(c.filter(b=>b.gone).length>=2,'crates break');assert.ok(w.loose.bodies.length>n0+6,'into real pieces')
 w.s.safe=false;w.p.hp=100;w.warp(33,61);explode(w,v(33,g+.3,60));assert.ok(w.p.hp<95&&w.p.vz>1,'too near is dangerous '+w.p.hp);const h=w.p.hp;w.warp(33,70);explode(w,v(33,g+.3,60));assert.equal(w.p.hp,h);console.log('PASS crates, and the thrower standing too close')}
{const w=make(0,60);w.s.safe=true;let x=0,z=0;for(let i=0;i<200&&!x;i++){const a=9+i*.37%14,b=42+i*.61%12;if(!w.space.around(a,b,2).length&&w.land.deck(a,b)==null)x=a,z=b}const y=w.land.ground(Math.round(x),Math.round(z));w.warp(x+6,z);explode(w,v(x,y+.2,z));assert.ok(w.land.ground(Math.round(x),Math.round(z))<y-.1,'crater');const s=new World(JSON.parse(w.snapshot()));assert.ok(!s.blasts?.length);console.log('PASS crater in soft ground, clean save')}
{const w=make();w.s.safe=true;const o=w.town.objects.find(o=>o.id==='barn'),R=rooms[o.type],p=xf(o.mat,v(R.w*.6,1.2,R.d+.1)),d=xf(o.mat,v(0,0,-1)).sub(xf(o.mat,v()));w.warp(p.x-d.x*7,p.z-d.z*7);explode(w,p,1,'player',d);assert.ok(Object.values(w.s.ruins||{}).some(q=>q.lost.length),'a wooden wall is holed');console.log('PASS hole in the barn')}
{for(const k of kindsShown)for(const s of [0,1]){const f=frameOf(k,s);assert.ok(f.R>2&&f.R<11&&f.mid>1,k+' '+JSON.stringify(f))}const m=new Mesh();card(m,{x:0,y:1,z:0,size:1,seed:3,kind:7,rotation:1});assert.ok(m.cards&&m.i.length===6)
 for(let i=0;i<360;i++){const a=i/360*TAU;for(const r of [176,185]){const h=rangeAt(a,r);assert.ok(Number.isFinite(h)&&h<75,'the range rises outside the border '+h)}const x=sin(a)*290,z=cos(a)*290;if(x>shore(z)+40)assert.ok(rangeAt(a,290)<0,'open sea')}console.log('PASS tree portraits and mountains outside the border')}
