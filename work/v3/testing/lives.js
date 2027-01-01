// Generations and growth: node testing/sim.mjs testing/lives.js [years|wedding|village|heir]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {gameHours} from '../decay'
import {spouseOf,childrenOf,yearsOf,isChild} from '../kin'
import {passAway,stepLives,limitOf} from '../lives'
import {villagesOf,census,found,stepGrowth} from '../growth'
import {looks,faceKey,buildBody} from '../body'
import {STAGES} from '../newhomes'
import {CHAPEL} from '../faith'
import {PI,dist,hypot} from '../core'
const part=process.argv[3]||'',on=k=>!part||part===k,get=(w,id)=>w.s.actors.find(a=>a.id===id),log=(...q)=>process.env.LOG&&console.log(...q)
const start=(h=9)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.s.crimeAt=1e9;w.s.clock=h;w.s.weather={kind:'clear',until:1e9,count:0};w.warp(20,24,PI,.1);w.s.time=300;return w}
const go=(w,t,f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.s.weather.kind='clear';w.step(1/60);if(k%30===0&&f?.())return k/60}return null}
const pass=(w,h)=>{const s=w.s;let n=(s.clock??9)+h;while(n>=24){n-=24;s.day=(s.day||0)+1}s.clock=n}
if(on('years')){
 const w=start(),t0=Date.now(),first=census(w.s);let most=0;w.s.crimeAt=1e9
 for(let i=0;i<+(process.env.HOURS||300)/2;i++){pass(w,2);w.number=w.number-w.number%120+27;for(let k=0;k<18;k++){w.halt=0;w.beasts=[];w.step(1/60)}most=Math.max(most,w.folk.length);if(i%40===39){const c=census(w.s);log('hour',(i+1)*2,JSON.stringify(c),'folk',w.folk.length,'pairs',(w.s.pairs||[]).length)}}
 const c=census(w.s),s=w.s;log((s.annals||[]).slice(0,30).map(a=>a.day+' '+a.text).join('\n'))
 assert.ok(s.annals.some(a=>a.kind==='death'),'nobody died of age');assert.ok(s.annals.some(a=>a.kind==='wedding'),'nobody married');assert.ok(s.births>3,'births '+s.births);assert.ok(c.houses>=3,'houses '+c.houses);assert.ok(villagesOf(s).length>=1,'no village');assert.ok(c.fields>=2);assert.ok(most<=125,'too many people at once: '+most);assert.ok(c.total>=first.total*.8,'the Vale empties: '+first.total+' -> '+c.total)
 for(const id of ['mael','rin','aldous','sera'])assert.ok(get(w,id)?.hp>0,id+' is missing');const n=JSON.stringify(s).length;const l=new World(JSON.parse(w.snapshot()));go(l,2);assert.equal(census(l.s).total,c.total)
 console.log('PASS years:',first.total,'->',c.total,'people,',s.births,'births,',s.annals.filter(a=>a.kind==='wedding').length,'weddings,',s.annals.filter(a=>a.kind==='death').length,'deaths of age,',c.houses,'new houses,',villagesOf(s).length,'new villages,',c.fields,'fields; at most',most,'about; save',(n/1e6).toFixed(1),'MB;',((Date.now()-t0)/1000).toFixed(0),'s')
}
if(on('wedding')){
 const w=start(12.6);go(w,1.2);const a=get(w,'jonas'),b=get(w,'lisbet');for(const q of [a,b])q.dob=gameHours(w.s)-260;w.warp(CHAPEL.x,40,0,.1);w.s.wedDay=w.s.day||0;w.s.wedding={a:a.id,b:b.id,at:gameHours(w.s)+1.1,phase:'set'};let guests=0;const t=go(w,330,()=>{guests=Math.max(guests,w.folk.filter(q=>q.wedding?.as==='guest'&&dist(q,CHAPEL)<5.5).length);return (w.s.pairs||[]).length});assert.ok(t!=null,'no wedding '+JSON.stringify(w.s.wedding)+a.task+' '+b.task);assert.equal(spouseOf(w.s,a),b.id);assert.ok(guests>=4,'guests '+guests);const out=go(w,40,()=>w.folk.filter(q=>/Drinking to/.test(q.task)).length>=3);assert.ok(out!=null,'no feast');go(w,60);assert.ok(!w.s.wedding&&!w.folk.some(q=>q.wedding));console.log('PASS wedding after',t.toFixed(0),'s with',guests,'guests, and they drank to it')
}
if(on('village')){
 const w=start(),v0=found(w);assert.ok(v0,'no place');log(JSON.stringify(v0));const B=w.s.built.filter(b=>b.village===v0.id);assert.ok(B.length>=1,'nobody builds');for(const a of w.s.built)for(const b of w.s.built)if(a!==b)assert.ok(hypot(a.x-b.x,a.z-b.z)>6);w.warp(v0.x+6,v0.z+8,PI,.1);go(w,1.5);const folk=w.folk.filter(a=>a.village===v0.id);assert.ok(folk.length>=4,'only '+folk.length);go(w,25);log(folk.map(a=>a.name+': '+a.task).join(', '));assert.ok(folk.some(a=>/Building|building/.test(a.task)));for(let i=0;i<64;i++){pass(w,1);w.number=w.number-w.number%120+42;for(let k=0;k<3;k++){w.halt=0;w.step(1/60)}}go(w,1.5);assert.ok(B.every(b=>b.stage>=STAGES),B.map(b=>b.stage).join());assert.ok(folk.filter(a=>a.house).length>=4,'homeless');assert.ok(w.s.farms.length>=1,'no field');w.warp(60,20,PI,.1);go(w,1.2);assert.ok(folk.every(a=>a.away)&&!w.folk.some(a=>a.village),'they are not put away');console.log('PASS village:',v0.name,'at',v0.x,v0.z,'with',B.length,'houses,',folk.length,'people,',w.s.farms.length,'fields')
}
if(on('heir')){
 const w=start(),k=get(w,'mael'),was=k.name;go(w,1.2);const d=passAway(w,k);assert.ok(d!==k&&d.hp===0&&d.name===was);assert.ok(k.hp>0&&k.name!==was&&k.role==='king');const f=faceKey(k);assert.ok(looks[f]&&f!=='king',f);buildBody(f,0);go(w,3);const c=w.folk.find(a=>a.id==='wat');c.dob=gameHours(w.s)-(limitOf(c)+1)*10;w.s.lastAged=null;w.s.clock=10;stepLives(w);assert.equal(c.hp,0);const b=go(w,400,()=>w.s.burials?.some(q=>q.id==='wat')||c.buried);assert.ok(b!=null,'not found by anybody');const e=get(w,'marrow');assert.ok(e.elder>=1&&/\^/.test(faceKey(e))||looks.fisher.age,faceKey(e));console.log('PASS heir: long live King',k.name+'; Wat was found after',b.toFixed(0),'s')
}
void [childrenOf,yearsOf,isChild,stepGrowth]
