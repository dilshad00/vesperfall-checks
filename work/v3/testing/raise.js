import {strict as assert} from 'node:assert'
import {World} from '../world'
import {castRaise,aimDead,aimLabel,raiseCost,letGo,graveSpot} from '../raise'
import {RAISE,armory,costOf} from '../equipment'
import {gameHours} from '../decay'
import {hostile} from '../citizens'
import {encounter} from '../story'
import {v,PI,dist,hypot,planar} from '../core'
const part=process.argv[3]||''
const get=(w,id)=>w.s.actors.find(a=>a.id===id),go=(w,t,f)=>{for(let k=0;k<t*60;k++){f?.();w.step(1/60,{})}}
const make=(x=56,z=2,keep=[])=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.clock=10;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.warp(x,z,PI,0);w.p.mana=100;if(keep)w.folk=w.folk.filter(a=>keep.includes(a.id));return w}
const put=(w,id,x,z,yaw=0)=>{const a=get(w,id);Object.assign(a,{x,z,y:w.land.floor(x,z),yaw,route:[],action:'idle',actionLocked:false,asleep:false,seat:-1,carry:null,dish:null});if(!w.folk.includes(a))w.folk.push(a);return a}
const kill=(w,a,hours=0,you=false)=>{w.damage(a,300,'timber',you,v(a.x,a.y+1.2,a.z),v(0,0,1));go(w,2.5);a.fall.died=gameHours(w.s)-hours;a.diedAt=a.fall.died;return a}
const aim=(w,p,back=3.2)=>{w.p.x=p.x;w.p.z=p.z+back;w.warp(w.p.x,w.p.z,PI,0);const e=w.p.eye;w.p.yaw=Math.atan2(p.x-e.x,p.z-e.z);w.p.pitch=Math.atan2(e.y-p.y,hypot(p.x-e.x,p.z-e.z));w.updateLook();w.p.tool=RAISE;w.p.mana=100}
const raise=(w,way,p)=>{w.s.raise=way;aim(w,p);const t=aimDead(w);assert.ok(t,'nobody dead in sight');castRaise(w);return t}
const bodyOf=a=>v(...a.fall.points[0])
if(!part||part==='thrall'){
 const w=make(),a=put(w,'wat',56,-2);kill(w,a,50);const t=raise(w,0,bodyOf(a));assert.equal(t.type,'corpse');assert.ok(Math.abs(t.hours-50)<.5);assert.ok(a.hp>0&&a.undead.kind==='thrall'&&a.undead.rot>.5,'as rotten as it was '+a.undead.rot);assert.ok(w.p.mana<100-40)
 go(w,3.4);assert.ok(!hostile(w,a));w.warp(56,14,PI,0);go(w,9);assert.ok(dist(a,w.p)<4.5,'it follows '+dist(a,w.p))
 const foe=put(w,'crow',56,9.5);foe.hp=60;w.s.safe=false;w.p.hp=1e6;go(w,16);assert.ok(foe.hp<=0,'it fights '+foe.hp)
 const acts=new Map(),ui={header(){},text(){},small(){},line(){},btn:(l,f)=>acts.set(l,f)};encounter({w,pages:ui,close(){},save(){}},{type:'npc',obj:a});acts.get('Stay here and keep watch')();const at={x:a.x,z:a.z};w.warp(56,30,PI,0);go(w,5);assert.ok(dist(a,at)<1.6,'it keeps its post')
 const s=new World(JSON.parse(w.snapshot())),b=get(s,'wat');assert.ok(b.undead&&b.hp>0);letGo(w,a);assert.ok(a.hp<=0&&!a.undead);assert.ok(Math.abs(gameHours(w.s)-a.fall.died-50)<1,'and falls as old as it was');console.log('PASS thrall: rises rotten, follows, fights, guards, is let go')
 const m=make();for(let i=0;i<7;i++){const id=['wat','maud','oswin','edda','bertram','garrick','nils'][i],q=put(m,id,56,-2);kill(m,q,100);for(const b of m.folk)if(b!==q)b.x=70;raise(m,0,bodyOf(q))}assert.equal(m.s.actors.filter(a=>a.undead?.kind==='thrall').length,6,'six at most');console.log('PASS six servants and no more')
}
if(!part||part==='restless'){
 const w=make(),a=put(w,'wat',56,-2);kill(w,a,120);raise(w,1,bodyOf(a));assert.ok(a.undead.rot>1&&hostile(w,a));w.warp(56,20,PI,0);const n=put(w,'oswin',56,2.5,PI);go(w,3);go(w,2,()=>{if(!(n.scared>w.s.time))put(w,'oswin',a.x,a.z+5,PI)});assert.ok(n.scared>0&&n.memory.some(m=>m.startsWith('I saw the dead walk')),'the living run')
 const g=put(w,'tomas',a.x+1,a.z+5,PI);const hp=a.hp;go(w,14);assert.ok(a.hp<hp||g.hp<100,'the watch fights it '+a.hp+' '+g.hp);w.s.safe=false;w.p.hp=100;if(a.hp<=0){a.hp=95;a.undead={kind:'restless',hours:120,rot:1.05,grow:.7};a.fall=null}w.folk=[a];w.warp(a.x,a.z+3,PI,0);go(w,9);assert.ok(w.p.hp<100,'and it comes for you too');w.damage(a,300,'blade',true,v(a.x,a.y+1,a.z),v(0,0,1));assert.ok(a.hp<=0&&w.s.law===0,'no crime');console.log('PASS restless: hunts the living, feared, fought, no crime to end it')
}
if(!part||part==='life'){
 const w=make(),a=put(w,'wat',56,-2),m=put(w,'maud',56,3.5,PI);kill(w,a,30);for(let i=0;i<30&&!m.knows?.includes('wat');i++){put(w,'maud',a.x,a.z+4,PI);go(w,.6)}assert.ok(m.knows?.includes('wat'),'Maud has found him');assert.ok(m.grief>0);raise(w,2,w.s.burials?.find(q=>q.id==='wat')&&a.wrapped?v(w.s.burials[0].x,.3,w.s.burials[0].z):bodyOf(a));assert.ok(a.hp===100&&!a.undead&&!a.fall&&a.returned);assert.ok(!m.knows.includes('wat')&&!w.s.burials.length&&!m.duty,'no more burial')
 go(w,Math.max(4,a.risen-w.s.time+1.3));assert.ok(a.memory.some(q=>/dead|rest/.test(q)),'he remembers');put(w,'maud',a.x,a.z+5,PI);go(w,8);assert.ok(w.events.some(e=>e.type==='reunion'&&e.id.startsWith('maud:')),'they meet');assert.equal(m.grief,0);const e=w.events.find(e=>e.type==='reunion').id
 go(w,30);assert.ok(!/Rising/.test(a.task)&&a.hp>90);console.log('PASS true life:',e,'· then:',a.task)
 // The same loss, many families: not everyone takes it alike.
 const seen={joy:0,fear:0,awe:0};for(const [x,y] of [['wat','maud'],['maud','wat'],['dunstan','maren'],['maren','dunstan'],['torvald','sigrid'],['sigrid','torvald'],['hob','tamsin'],['tamsin','hob'],['orr','vale'],['iva','sera'],['nils','astrid'],['odessa','jory'],['grete','hob'],['una','rin']]){const q=make(),d=put(q,x,56,-2),b=put(q,y,56,4,PI);kill(q,d,80);go(q,2);if(!b.knows?.includes(x)){b.knows=[x]}raise(q,2,q.s.burials?.length&&d.wrapped?v(q.s.burials[0].x,.3,q.s.burials[0].z):bodyOf(d));q.risings[x].heal=0;d.risen=q.s.time+2.7;go(q,3);put(q,y,d.x,d.z+4,PI);go(q,2.5);const r=q.events.find(e=>e.type==='reunion'&&e.id.startsWith(y+':'));if(r)seen[r.id.split(':')[1]]++}
 assert.ok(seen.joy&&(seen.fear||seen.awe),JSON.stringify(seen));console.log('PASS reactions of fourteen people',JSON.stringify(seen))
 const k=make(),c=put(k,'wat',56,-2);kill(k,c,1,true);raise(k,2,bodyOf(c));go(k,3.4);assert.ok(c.trust<0&&c.memory.some(m=>m.includes('You killed me')),'he knows his killer');console.log('PASS the murdered remember')
}
if(!part||part==='grave'){
 const w=make(38,20),a=put(w,'wat',38,16);kill(w,a,2);const slot=1,yard='farm';w.s.graves=[{yard,slot,id:'wat',name:'Wat',day:1,flowers:2,kin:['maud']}];Object.assign(a,{buried:true,fall:null,diedAt:gameHours(w.s)-90});w.folk=w.folk.filter(b=>b!==a);const k=graveSpot(yard,slot),y=w.land.floor(k.x,k.z);aim(w,v(k.x,y+.2,k.z));w.s.raise=0;assert.match(aimLabel(w)[0],/Wat · in the grave/);const t=raise(w,0,v(k.x,y+.2,k.z));assert.equal(t.type,'grave');assert.ok(!w.s.graves.length&&w.s.opened.length===1&&a.hp>0&&!a.buried);assert.ok(a.undead.rot>1,'bare bone '+a.undead.rot);assert.ok(w.folk.includes(a));const seen={};for(let i=0;i<552;i++){go(w,1/60);for(const e of w.fxList)if(e.kind==='dirt')seen.dirt=1;if(i===200){assert.ok(/Rising/.test(a.task)&&w.risings.wat,'still digging');seen.dug=1}}assert.ok(seen.dirt&&seen.dug,'earth flies');go(w,2);assert.ok(!w.risings.wat&&!/Rising/.test(a.task),'out and about: '+a.task);assert.ok(dist(a,k)<6);assert.ok(new World(JSON.parse(w.snapshot())).s.opened.length);console.log('PASS out of the grave')
}
if(!part||part==='beasts'){
 const w=make(56,2);w.wild=true;const drop=(k,x,z,h)=>{const o=w.dropCarcass({kind:k,x,z,y:w.land.floor(x,z),yaw:0,seed:1});o.died=gameHours(w.s)-h;return o}
 let o=drop('deer',56,-1,0);go(w,1);raise(w,2,o.c);let b=w.beasts.find(b=>b.id.startsWith('raised'));assert.ok(b&&!b.undead&&o.gone!==false);go(w,3);assert.ok(b.hp>0&&w.beasts.includes(b),'lives');b.hp=0;w.beasts=w.beasts.filter(q=>q!==b)
 o=drop('wolf',58,-1,70);go(w,1);raise(w,0,o.c);b=w.beasts.find(b=>b.undead);assert.ok(b.undead.kind==='thrall'&&w.s.pack.length===1);w.warp(56,16,PI,0);go(w,8);assert.ok(hypot(b.x-w.p.x,b.z-w.p.z)<6,'the wolf follows '+hypot(b.x-w.p.x,b.z-w.p.z));const foe=put(w,'crow',57,12);foe.hp=40;w.s.safe=false;w.p.hp=1e6;go(w,14);assert.ok(foe.hp<40,'and bites '+foe.hp)
 const s=new World(JSON.parse(w.snapshot()));s.wild=true;go(s,1);assert.ok(s.beasts.some(b=>b.undead?.kind==='thrall'),'it is still there after loading')
 w.beasts=w.beasts.filter(q=>q!==b);w.s.pack=[];w.s.safe=true;let r=null;for(let n=0;n<4&&!r;n++){o=drop('boar',w.p.x+(n%2?1:-1)*n*.5,w.p.z-3,40);go(w,1);raise(w,1,o.c);r=w.beasts.find(b=>b.undead?.kind==='restless')}assert.ok(r);console.log('PASS animals: alive again, tame bones, wild bones')
}
if(!part||part==='rules'){
 const w=make();aim(w,v(56,1,-20));w.s.raise=2;const m=w.p.mana;castRaise(w);assert.equal(w.p.mana,m,'nothing there, nothing spent');assert.equal(armory[RAISE],'Raise');assert.deepEqual([0,1,2].map(i=>costOf({...w.s,raise:i},RAISE)),[46,30,84]);const c=put(w,'osric',56,-2);c.born=gameHours(w.s)-60;Object.assign(c,{parents:[],walks:true,bedOf:'maud'});c.hp=0;c.fall=null;const a=put(w,'wat',57,-2);kill(w,a,1);Object.assign(c,{fall:JSON.parse(JSON.stringify(a.fall))});c.fall.points.forEach(p=>p[0]-=3);w.folk=w.folk.filter(b=>b!==a);raise(w,0,bodyOf(c));assert.ok(c.hp<=0,'no child is made a servant');assert.ok(w.s.raised===undefined||!w.s.raised.length);w.p.mana=100;raise(w,2,bodyOf(c));assert.ok(c.hp>0&&w.s.raised.length===1);console.log('PASS costs, empty ground, children only to life, a record is kept')
}
