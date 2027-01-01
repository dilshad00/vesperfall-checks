import {strict as assert} from 'node:assert'
import {World} from '../world'
import {heldSpell,ballSize,blastSize} from '../magic'
import {callBroom} from '../broom'
import {armory,BLAST,CURSE,STORM,costOf} from '../equipment'
import {v,PI,TAU,hypot} from '../core'
import {braziers} from '../school'
const part=process.argv[3]||''
const make=()=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.air.rain=0;w.warp(33,67.5,PI,0);w.p.mana=100;w.folk=[];return w}
const foe=(w,id='crow',x=33,z=62,hp=100)=>{const a=w.s.actors.find(a=>a.id===id);Object.assign(a,{zone:0,x,z,y:w.land.floor(x,z),hp,maxHP:hp,yaw:0,nextStrike:1e9,guardUntil:0});w.folk.push(a);return a}
const hold=(w,t,f)=>{w.pressed=true;for(let k=0;k<t*60;k++){f?.();w.step(1/60,{cast:true})}},go=(w,t)=>{for(let k=0;k<t*60;k++)w.step(1/60,{})}
if(!part||part==='beams'){
 {const w=make(),a=foe(w,'crow',33,62,300);w.p.tool=2;assert.ok(heldSpell(w));hold(w,.15);assert.ok(!w.cast?.on);go(w,.6);assert.ok(w.bolts.length||a.hp<300,'a tap throws a bolt');go(w,1.5);
  a.hp=300;w.p.mana=100;hold(w,1.6,()=>Object.assign(a,{x:33,z:62}));assert.ok(w.cast?.on&&w.clouds.some(c=>c.kind===5),'fire pours');assert.ok(a.hp<250&&a.burning>w.s.time,'and burns '+a.hp);assert.ok(w.p.mana<84);
  w.p.mana=100;hold(w,6,()=>Object.assign(a,{x:33,z:62,hp:300}));assert.ok(!w.cast,'focus runs out');console.log('PASS stream of fire, tap and hold')}
 {const w=make(),a=foe(w,'crow',33,60,300),b=foe(w,'nettle',35,58.6,300);w.p.tool=STORM;hold(w,1.4,()=>{Object.assign(a,{x:33,z:60});Object.assign(b,{x:35,z:58.6})});assert.ok(a.hp<265,'lightning '+a.hp);assert.ok(b.hp<298,'leaps on '+b.hp);go(w,.1);assert.ok(!w.cast);console.log('PASS rope of lightning, and its leap')}
 {const w=make(),f=foe(w,'edric',33,63,100),k=w.s.actors.find(a=>a.role==='kid0');w.p.tool=2;hold(w,1.3,()=>Object.assign(f,{x:33,z:63}));assert.ok(w.s.law<=4,'the watch is not told ten times a second '+w.s.law);
  const c=make();Object.assign(k,{});const kid=foe(c,k.id,33,63,100);Object.assign(kid,{parents:[],walks:true,bedOf:'maud'});kid.born=(c.s.day||0)*24+c.s.clock-40;c.p.tool=2;hold(c,1);assert.equal(kid.hp,100);console.log('PASS law and children')}
 {const w=make();w.s.school={step:'fire',shards:[],lit:{}};w.warp(33,65.8,PI,0);let lit=0;for(let i=0;i<4&&!lit;i++){const q=braziers[i];w.p.yaw=Math.atan2(q.x-w.p.x,q.z-w.p.z);w.p.pitch=Math.atan2(w.p.eye.y-q.y-.2,hypot(q.x-w.p.x,q.z-w.p.z));w.p.mana=100;w.p.tool=2;hold(w,.8);go(w,.1);lit=Object.values(w.s.school.lit).filter(x=>x>w.s.time).length}assert.ok(lit,'the stream lights a brazier');console.log('PASS braziers of the school')}
 {const w=make();callBroom(w);for(let k=0;k<80;k++)w.step(1/60,{});w.p.tool=2;hold(w,.8);assert.ok(w.cast?.on,'from the broom');w.equip(STORM);w.step(1/60,{cast:true});assert.ok(!w.cast,'another spell ends it');w.warp(0,60);assert.equal(w.cast,null);console.log('PASS from the broom, and clean endings')}
}
if(!part||part==='ball'){
 const w=make();w.p.tool=BLAST;w.pressed=true;w.step(1/60,{cast:true});w.step(1/60,{});assert.ok(w.bolts.some(b=>b.heavy&&!b.charge),'quick throw');const small=w.bolts.find(b=>b.heavy);go(w,2.5)
 w.p.mana=100;hold(w,2.2);assert.ok(w.cast.full&&w.cast.charge===1,'full');const mana=w.p.mana;w.step(1/60,{});const big=w.bolts.find(b=>b.heavy);assert.ok(big&&big.charge===1);assert.ok(blastSize(big)>2*blastSize(small)&&ballSize(big)>2*ballSize(small));assert.ok(w.p.mana<mana);assert.ok(w.clouds.some(c=>c.born>w.s.time-.2),'it leaves a trail');go(w,2.5);assert.equal(w.events.filter(e=>e.type==='blast').length,2);assert.equal(w.events.filter(e=>e.type==='charged').length,1)
 w.p.mana=5;w.pressed=true;w.step(1/60,{cast:true});assert.ok(!w.cast,'no focus, no ball');const s=new World(JSON.parse(w.snapshot()));assert.ok(!s.cast&&!s.clouds);console.log('PASS small throw, growing ball, big blast')
}
if(!part||part==='curse'){
 const w=make(),a=foe(w,'crow',33,60,100);assert.equal(armory[CURSE],'Mortis');w.p.tool=CURSE;w.hit();go(w,.5);assert.equal(a.hp,0,'one touch');assert.ok(a.fall&&!a.fall.cut&&a.cursed);assert.ok(w.p.mana<100-costOf(w.s,CURSE)+10);assert.ok(w.curses.length);go(w,1.5);assert.ok(!w.s.stains?.length,'no blood')
 const c=make(),kid=foe(c,'nia',33,61,100);Object.assign(kid,{parents:[],walks:true,bedOf:'maud'});kid.born=(c.s.day||0)*24+c.s.clock-40;c.p.tool=CURSE;c.hit();go(c,.6);assert.equal(kid.hp,100,'never a child')
 const h=make();h.warp(-147,-138.5,PI,.02);go(h,.4);const b=h.beasts.find(b=>b.kind==='hrim'),hp=b.hp;Object.assign(h.p,{yaw:Math.atan2(b.x-h.p.x,b.z-h.p.z),tool:CURSE,mana:100});h.p.x=b.x-Math.sin(h.p.yaw)*5;h.p.z=b.z-Math.cos(h.p.yaw)*5;go(h,.05);h.p.pitch=.1;h.hit();go(h,.6);assert.ok(b.hp<hp&&b.hp>0,'a great beast is hurt, not felled '+b.hp);console.log('PASS the green curse')
}
