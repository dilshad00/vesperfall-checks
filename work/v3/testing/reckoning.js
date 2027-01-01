import {strict as assert} from 'node:assert'
import {World,fresh} from '../world'
import {castRaise,aimDead,graveSpot} from '../raise'
import {RAISE} from '../equipment'
import {gameHours,rotOf} from '../decay'
import {encounter,objective} from '../story'
import {SLEDGE,debtGoal,raisedNow,huntGoal} from '../reckoning'
import {v,PI,dist,hypot} from '../core'
const part=process.argv[3]||''
const get=(w,id)=>w.s.actors.find(a=>a.id===id),go=(w,t,f)=>{for(let k=0;k<t*60;k++){f?.();w.halt=0;w.step(1/60,{})}}
const make=()=>{const w=new World();w.p.mount=false;w.s.magic=true;w.s.safe=true;w.s.clock=9;w.s.weather={kind:'clear',until:1e9,count:0};w.air.rain=0;w.warp(.7,11.8,PI,0);w.p.mana=100;return w}
const put=(w,id,x,z,yaw=0)=>{const a=get(w,id);Object.assign(a,{x,z,y:w.land.floor(x,z),yaw,route:[],action:'idle',actionLocked:false,asleep:false,seat:-1,carry:null,dish:null});if(!w.folk.includes(a))w.folk.push(a);return a}
const talk=(w,t)=>{const acts=new Map(),lines=[],push=x=>lines.push(x),ui={header:push,text:push,small:push,line(){},btn:(l,f)=>acts.set(l,f)};encounter({w,pages:ui,close(){},save(){},open(){}},t);const text=lines.join('\n');return {acts,text,pick:q=>{const k=[...acts.keys()].find(l=>l.includes(q));assert.ok(k,'no choice "'+q+'" in: '+[...acts.keys()].join(' | ')+'\n'+text);acts.get(k)()}}}
const to=(w,id)=>talk(w,{type:'npc',obj:get(w,id)}),at=(w,id)=>talk(w,{type:'site',obj:w.town.interactions.find(q=>q.id===id)})
const raise=(w,way,p)=>{w.s.raise=way;w.p.x=p.x;w.p.z=p.z+3.2;w.warp(p.x,p.z+3.2,PI,0);const e=w.p.eye;w.p.yaw=Math.atan2(p.x-e.x,p.z-e.z);w.p.pitch=Math.atan2(e.y-p.y,hypot(p.x-e.x,p.z-e.z));w.updateLook();w.p.tool=RAISE;w.p.mana=100;const t=aimDead(w);assert.ok(t,'nobody dead in sight');castRaise(w);return t}
const grave=w=>{const k=graveSpot('lone',0);return v(k.x,w.land.floor(k.x,k.z)+.2,k.z)}
if(!part||part==='life'){
 const w=make(),a=get(w,'emmet');assert.ok(a.buried&&a.hp===0&&!w.folk.includes(a));assert.equal(debtGoal(w.s),null)
 to(w,'una').pick('Ask about her father');assert.equal(w.s.debt.step,'heard');assert.match(debtGoal(w.s),/hill west/)
 assert.match(at(w,'sledge').text,/runner/,'nothing to find yet');assert.ok(at(w,'grave').text.includes('Woodcutter'))
 const t=raise(w,2,grave(w));assert.equal(t.a.id,'emmet');go(w,a.risen-w.s.time+2);assert.ok(a.hp===100&&a.returned.known,'awake');assert.ok(!a.memory.some(m=>/at rest/.test(m)))
 let n=0;while(!a.metUna&&n++<150)go(w,1);assert.ok(a.metUna,'he finds Una, now at '+a.x.toFixed(1)+','+a.z.toFixed(1)+' '+a.task);go(w,3);const e=w.events.find(e=>e.type==='reunion'&&e.id==='una:joy:emmet');assert.ok(e,'and she is glad '+JSON.stringify(w.events.filter(e=>e.type==='reunion')));console.log('PASS he walks home and finds her after '+n+' s')
 to(w,'emmet').pick('Ask where');assert.equal(w.s.debt.step,'tin');at(w,'sledge').pick('Dig beside');assert.equal(w.s.debt.step,'proof');assert.match(debtGoal(w.s),/Mael/)
 const s=new World(JSON.parse(w.snapshot()));assert.equal(s.s.debt.step,'proof');assert.ok(get(s,'emmet').hp>0&&!s.s.graves.some(g=>g.id==='emmet'),'not buried twice')
 const una=get(w,'una'),trust=una.trust;to(w,'mael').pick('she is free');assert.ok(w.s.pardon&&w.s.crown==='free'&&w.s.debt.step==='paid');assert.ok(una.trust>trust);assert.match(objective(w),/logs/);to(w,'una');to(w,'emmet');go(w,40);console.log('PASS the receipt frees Una · Emmet:',a.task)
}
if(!part||part==='thrall'){
 const w=make(),a=get(w,'emmet');w.s.crown='crown';w.s.collected=true;raise(w,0,grave(w));go(w,11);assert.ok(a.undead.kind==='thrall'&&a.undead.rot>1);assert.equal(w.s.debt.wronged,'thrall');to(w,'emmet').pick('Find the receipt')
 let n=0;w.warp(-6,14,PI);while(w.s.debt.step!=='proof'&&n++<260)go(w,1);assert.equal(w.s.debt.step,'proof','at '+a.x.toFixed(1)+','+a.z.toFixed(1)+' '+a.task);assert.ok(dist(a,SLEDGE)<2.4);console.log('PASS the dead hands remember, '+n+' s')
 w.folk=w.folk.filter(b=>!['edric','tomas','hale'].includes(b.id));a.hp=120;const una=put(w,'una',a.x,a.z+5,PI);w.warp(a.x+3,a.z+4,PI);go(w,3);assert.ok(una.memory.some(m=>m.includes('You made a slave')),'Una saw it: '+una.memory);assert.match(to(w,'una').text,/string on my father/);assert.ok(w.s.news.some(n=>n.trust===-2),'and it is talked about')
 to(w,'emmet').pick('Let go');go(w,2);assert.ok(a.hp<=0);to(w,'mael').pick('she is free');assert.ok(w.s.crown==='free'&&w.s.pardon,'even after signing');console.log('PASS a signed levy is undone too')
}
if(!part||part==='hunt'){
 const w=make(),a=get(w,'emmet');raise(w,1,grave(w));go(w,11);w.s.law=1;w.warp(.7,11.8,PI);assert.match(to(w,'una').text,/did not know me/);const q=to(w,'edric');assert.match(q.text,/paces (north|south|east|west)/);console.log(' ',q.text.match(/\d+ paces [\w-]+/)[0]);q.pick('Promise');assert.match(huntGoal(w.s),/Emmet/);assert.ok(raisedNow(w.s)[0].includes('Emmet'))
 w.damage(a,300,'blade',true,v(a.x,a.y+1,a.z),v(0,0,1));assert.ok(w.s.hunt.done);to(w,'edric').pick('thanks');assert.ok(!w.s.hunt&&w.s.law===0&&w.s.hunts===1&&w.p.edge===48)
 go(w,3);raise(w,2,v(...a.fall.points[0]));go(w,4);assert.ok(a.hp===100&&!a.undead&&a.returned,'called again, truly');to(w,'emmet').pick('Ask where');w.s.hunts=2;w.s.hunt={id:'x',name:'Somebody',done:true};const t0=get(w,'edric').trust;to(w,'edric').pick('Say nothing');assert.equal(get(w,'edric').trust,t0-1,'he can count');console.log('PASS the watch asks, pays, and begins to wonder')
}
if(!part||part==='quiet'){
 const set=(id)=>{const w=make(),a=put(w,id,2,14);w.s.clock=9;a.returned={at:gameHours(w.s)-12,hours:50,told:[],met:w.s.actors.map(b=>b.id),woke:true,known:true,weary:true};w.warp(2,8,PI);return [w,a]}
 let [w,a]=set('wat');let heard='';w.hook.note=m=>heard+=m+'\n';let close=99;go(w,9,()=>close=Math.min(close,dist(a,w.p)));assert.match(heard,/ask you for something/);assert.ok(close<2.6,'he comes to you '+close);const m=get(w,'maud').trust;to(w,'wat').pick('Let Wat go');assert.ok(a.hp<=0&&a.eased&&w.s.law===0);assert.equal(get(w,'maud').trust,m+1);go(w,3);w.s.burials=[];raise(w,2,v(...a.fall.points[0]));go(w,4);assert.equal(a.trust,-5,'called back against his word');console.log('PASS let go in peace, and never forgiven for the second time')
 ;[w,a]=set('wat');to(w,'wat').pick('one more spring');assert.ok(!a.returned.weary&&a.hp>0);[w,a]=set('garrick');to(w,'garrick').pick('one more spring');assert.ok(a.returned.weary);assert.ok(![...to(w,'garrick').acts.keys()].some(k=>k.includes('spring')));console.log('PASS stays for someone, not for no one')
}
if(!part||part==='saves'){
 const old=fresh();old.actors=old.actors.filter(a=>a.id!=='emmet');old.graves=Array.from({length:3},(_,i)=>({yard:'bell',slot:i,id:'orr',name:'x',day:1,kin:[]}));const w=new World(old);assert.ok(w.s.graves.some(g=>g.id==='emmet'));assert.equal(w.s.actors.filter(a=>a.id==='emmet').length,1);const n=w.s.graves.length;const s=new World(JSON.parse(w.snapshot()));assert.equal(s.s.graves.length,n)
 s.changeZone(2);go(s,1);s.changeZone(0);assert.equal(s.s.graves.length,n);assert.equal(s.town.interactions.filter(q=>q.id==='sledge').length,1);console.log('PASS older journeys, other regions')
}
