// One's own furniture: sleeping, storing, breaking: node testing/sim.mjs testing/household.js [sleep|store|break|save]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {v,PI} from '../core'
import {layOut,layoutSpot,planOf} from '../blueprint'
import {pack} from '../shops'
import {useful,isBed,isBox,sleepIn,moveStore,storeOf,carriedOf,homeLabel} from '../household'
import {shatter} from '../things'
const part=process.argv[3]||'',on=k=>!part||part===k
const go=(w,t)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.folk=[];w.p.hp=100;w.step(1/60,{})}}
const start=()=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;setHour(w.s,10);w.s.weather={kind:'clear',until:1e9,count:0};w.warp(57,34,PI,.2);w.p.view=1;w.folk=[];w.beasts=[];return w}
const make=(w,id)=>{layOut(w,id);for(let i=0;i<64&&!layoutSpot(w).ok;i++)w.warp(57+(i%8-4)*3,21+(i>>3)*3,PI,.2);w.use();w.s.sites.at(-1).have={...planOf(id).need};go(w,1.5);const o=w.loose.bodies.filter(b=>b.spec.key===planOf(id).thing).pop();assert.ok(o&&w.s.own[o.id]);return o}
if(on('sleep')){const w=start(),b=make(w,'bed');assert.ok(isBed(b)&&useful(w,b));setHour(w.s,22);w.p.hp=40;assert.ok(sleepIn(w,b));assert.ok(!w.s.night&&w.s.clock<7&&w.p.hp===100);assert.ok(sleepIn(w,b));assert.ok(w.s.night);w.folk=[{hp:50,role:'wolf',x:w.p.x+3,z:w.p.z}];assert.ok(!sleepIn(w,b),'slept beside a wolf');
 // Use opens the panel instead of dragging the bed away, and the bed can still be moved.
 let asked=null;w.hook.choose=q=>asked=q;w.folk=[];w.warp(b.c.x,b.c.z+1.9,PI,.45);w.p.view=0;w.updateLook();setHour(w.s,10);go(w,.1);const t=w.target();assert.equal(t?.obj,b);w.use();assert.deepEqual(asked?.list.map(q=>q.label).slice(0,2),['Rest until dusk','Move it']);assert.ok(!w.hold);asked.list[1].run();assert.equal(w.hold?.b,b);const other=w.loose.bodies.find(o=>o.spec.name==='bed'&&o!==b);assert.ok(!useful(w,other),'somebody else’s bed');console.log('PASS sleep: until morning, until dusk, never beside a wolf; it can be moved')}
if(on('store')){const w=start(),b=make(w,'chest'),P=pack(w.s);assert.ok(isBox(b));Object.assign(P,{stick:12,stone:30,hide:2});w.p.logs=4;w.s.purse=55;const all=JSON.stringify(carriedOf(w).sort());for(const [k] of carriedOf(w))moveStore(w,b,k,1);assert.equal(carriedOf(w).length,0);assert.equal(storeOf(w,b).stone,30);assert.match(homeLabel(w,b)[0],/kinds/);w.p.logs=3;moveStore(w,b,'log',-1);assert.equal(w.p.logs,4);assert.equal(storeOf(w,b).log,3);w.p.logs=1;moveStore(w,b,'log',-1);for(const k of Object.keys(storeOf(w,b)))moveStore(w,b,k,-1);assert.equal(JSON.stringify(carriedOf(w).sort()),all);assert.ok(!w.s.stores[b.id]);console.log('PASS store: everything in, everything out, nothing lost')}
if(on('break')){const w=start(),b=make(w,'chest'),P=pack(w.s);P.stick=5;w.s.purse=20;moveStore(w,b,'stick',1);moveStore(w,b,'coins',1);shatter(w,b);go(w,.5);assert.equal(P.stick,5);assert.equal(w.s.purse,20);assert.ok(!w.s.own[b.id]);console.log('PASS break: what was in it is saved')}
if(on('save')){const w=start(),b=make(w,'chest'),id=b.id;pack(w.s).rope=7;moveStore(w,b,'rope',1);for(let i=0;i<170;i++){const o=w.loose.bodies[i];if(o)o.moved=true}const x=new World(JSON.parse(w.snapshot())),c=x.loose.bodies.find(o=>o.id===id);assert.ok(c,'pushed out by rubble');assert.ok(useful(x,c));assert.equal(storeOf(x,c).rope,7);console.log('PASS save: the chest and its contents outlast 170 moved things')}
