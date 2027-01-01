import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour,hour,nightAmount,HOUR} from '../days'
import {sleepers,knock,news} from '../routine'
import {hostile} from '../citizens'
import {dist,PI} from '../core'
const run=(w,t,input={})=>{for(let i=0;i<Math.round(t*60);i++)w.step(1/60,input)}
const get=(w,id)=>w.s.actors.find(a=>a.id===id)
const fresh=h=>{const w=new World();w.p.mount=false;w.warp(-30,14);w.s.safe=true;setHour(w.s,h);return w}
const part=process.argv[3]||'all'
if(part==='all'||part==='clock'){
 const w=fresh(9.5);const day=w.s.day;run(w,60)
 assert.ok(Math.abs(hour(w.s)-9.5-60/HOUR)<.01);assert.equal(w.s.night,false);assert.equal(nightAmount(w.s),0)
 setHour(w.s,20.1);run(w,10);assert.ok(w.s.night&&nightAmount(w.s)>.4)
 setHour(w.s,23.9);run(w,8);assert.ok(w.s.day>day&&hour(w.s)<1)
 const seen=new Set();for(let i=0;i<60;i++){w.s.weather.until=0;w.step(1/60);seen.add(w.s.weather.kind)}
 assert.ok(['clear','cloud','rain','storm','fog'].every(k=>seen.has(k)),[...seen].join())
 w.s.weather={kind:'storm',until:1e9,count:1};run(w,20);assert.ok(w.air.storm>.9&&w.air.wet>.8)
 console.log('PASS clock, nightfall, midnight, five kinds of weather, storm and wet ground')
}
if(part==='all'||part==='night'){
 const w=fresh(18.4);run(w,42)
 const near=['orr','vale','una','bram','corvin'].filter(id=>dist(get(w,id),{x:4.1,z:4.9})<3.6)
 assert.ok(near.length>=3,'Evening circle: '+near.join()+' '+['orr','vale','una','bram','corvin'].map(i=>get(w,i).task))
 setHour(w.s,22.6);run(w,62)
 const abed=w.s.actors.filter(a=>a.asleep||a.abed).map(a=>a.id)
 assert.ok(abed.length>=7,'Asleep: '+abed+' awake '+w.folk.map(a=>a.id+':'+a.task).join(' | '))
 assert.ok(!w.folk.some(a=>a.asleep)&&['edric','tomas','hale'].every(id=>!get(w,id).asleep))
 const back=new World(JSON.parse(w.snapshot()));assert.ok(!back.folk.some(a=>a.asleep))
 const iva=sleepers(w,'ivas').find(a=>a.id==='iva');assert.ok(iva);knock(w,iva);assert.ok(w.folk.includes(iva)&&iva.memory[0].includes('woke'))
 setHour(w.s,7.4);run(w,3);assert.ok(!w.s.actors.some(a=>a.asleep||a.abed));run(w,30)
 assert.ok(['orr','vale','iva'].every(id=>!/sleep/.test(get(w,id).task)))
 console.log('PASS evening fire ('+near.join(', ')+'), '+abed.length+' asleep, reload, knocking and a working morning')
}
if(part==='all'||part==='news'){
 let w=fresh(12);const una=get(w,'una'),vale=get(w,'vale')
 news(w,'burned the bridge',-1,['una']);const before=get(w,'edric').trust
 let far=0;for(let i=0;i<150&&far<4;i++){run(w,1);far=w.s.actors.filter(a=>a.heard?.length).length}
 assert.ok(far>=4,'News reached only '+far)
 assert.ok(w.s.actors.some(a=>a.memory.some(m=>/told me you burned the bridge/.test(m))&&a.trust<0))
 console.log('PASS news passed by word of mouth to '+far+' people')
}
if(part==='all'||part==='folk'){
 const w=fresh(23);w.s.safe=false
 assert.ok(['crow','nettle','slate'].every(id=>hostile(w,get(w,id))))
 w.warp(7.2,52,0);let hp=w.p.hp,low=hp;for(let i=0;i<60*9;i++){w.step(1/60);low=Math.min(low,w.p.hp)}
 assert.ok(low<hp,'Robbers must attack at night')
 const day=fresh(12);day.s.safe=false;day.warp(0,59,PI);run(day,4);assert.equal(day.p.hp,100,'The road is safe by day')
 const t=get(day,'tomas'),z=t.z;run(day,25);assert.ok(Math.abs(t.z-z)>6,'Patrol moved '+(t.z-z))
 const old=JSON.parse(day.snapshot());old.actors=old.actors.filter(a=>!['wren','tomas','corvin'].includes(a.id));delete old.clock;delete old.weather
 const up=new World(old);assert.ok(get(up,'wren')&&get(up,'tomas')&&hour(up.s)===9.5)
 console.log('PASS robbers by night, safe road by day, soldiers on patrol, older saves gain the new people')
}
