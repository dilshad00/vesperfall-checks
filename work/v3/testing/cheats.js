import {strict as assert} from 'node:assert'
import {World} from '../world'
import {set,switches,skyNow,hourNow,deeds,skies} from '../cheats'
import {learned,armory} from '../equipment'
import {ruinOf} from '../destroy'
import {v,PI} from '../core'
const w=new World();w.p.mount=false;w.warp(52,17,PI);const go=t=>{for(let i=0;i<t*60;i++){w.halt=0;w.step(1/60)}},deed=n=>deeds.find(d=>d[0].startsWith(n))[1](w)
assert.ok(!learned(w.s,2));set(w,'spells',true);assert.ok(armory.every((_,i)=>i===5||learned(w.s,i)),'every spell');for(const [k] of switches)set(w,k,true)
w.p.mana=5;w.p.stamina=5;w.p.hp=40;w.s.law=2;go(.1);assert.ok(w.p.mana>=99&&w.p.stamina>=99&&w.p.hp===100&&w.s.law===0);w.hitPlayer(50,{x:0,z:0});assert.equal(w.p.hp,100)
for(const [k] of skies)if(k){skyNow(w,k);go(.5);assert.equal(w.s.weather.kind,k)}skyNow(w,'storm');w.s.weather.until=0;go(1);assert.equal(w.s.weather.kind,'storm','stays');skyNow(w,null);assert.ok(w.s.weather.until<w.s.time+61)
hourNow(w,12);set(w,'flow',0);const h=w.s.clock;go(2);assert.equal(w.s.clock,h,'the sun stands still');set(w,'flow',60);go(2);assert.ok(w.s.clock>h+2,'and runs '+w.s.clock);set(w,'flow',1)
console.log('PASS switches, weather and time')
deed('Bring down');go(2);const id=Object.keys(w.s.ruins).find(k=>!w.s.ruins[k].poor).slice(1);assert.ok(ruinOf(w,id).fallen);deed('Repair every');assert.equal(Object.keys(w.s.ruins).length,0);const a=w.s.actors.find(a=>a.id==='orr');w.damage(a,999,'timber',false,v(a.x,a.y+1,a.z),v(0,0,1));go(2);deed('Bring back');assert.ok(a.hp>0&&!a.fall);assert.ok(w.s.actors.find(a=>a.id==='emmet').hp<=0,'Emmet sleeps on')
for(const [n,f] of deeds)if(!/Bring|Repair/.test(n))f(w);go(1);assert.ok(w.s.lodge===10&&w.s.hollow.stage.every(n=>n>=10)&&w.p.logs===4);const s=new World(JSON.parse(w.snapshot()));assert.ok(s.s.cheats.spells);console.log('PASS everything on the page works, and is saved · '+id)
