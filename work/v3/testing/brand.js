// The enchanted sword: it stays where it was thrown, strikes with lightning, draws a crowd, and only the worthy lift it.
//   node testing/sim.mjs testing/brand.js [stay|strike|crowd|bag|cost]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,hypot,PI,dist} from '../core'
import {GOODS,armsTier,useArms,armoury,pack,giveAll,owned,swordAway} from '../shops'
import {natureOf} from '../law'
import {bag} from '../hold'
import {worthy,restingBrand} from '../worthy'
import {arcsOf} from '../brand'
import {figureOf} from '../wayfarer'
const on=k=>!process.argv[3]||process.argv[3]===k
const make=(tier=3)=>{const w=new World();w.s.safe=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];if(tier!=null){armoury(w.s).sword.push(3);useArms(w,'sword',tier)}w.p.tool=0;w.p.armed=true;return w}
const go=(w,t,f,i={})=>{for(let k=0;k<t*60;k++){w.halt=0;w.beasts=[];w.p.hp=100;f?.(w,k);w.step(1/60,i)}}
const plant=(w,x,z,tier=3)=>{w.hurled={p:v(x,w.land.floor(x,z)+.47,z),v:v(),f:v(0,0,1),th:-PI/2,om:0,phase:'stuck',tier,born:w.s.time,zone:w.s.zone,struck:new Set(),trail:[],far:9}}
if(on('stay')){
 for(const tier of [0,3]){const w=make(tier);w.warp(0,40,PI,0);w.folk=[];plant(w,0,34,tier);const p0=w.hurled.p.clone();w.warp(0,340,0,0);go(w,1);w.s.time+=400;go(w,2,()=>{w.folk=[]});assert.ok(w.hurled,'it came by itself');assert.equal(w.hurled.phase,'stuck');assert.ok(w.hurled.p.distanceTo(p0)<.05,'it moved')
  // A saved game keeps the place; another country does too.
  const s=new World(JSON.parse(w.snapshot()));go(s,.1);assert.ok(s.hurled&&s.hurled.p.distanceTo(p0)<.1,'the saved game lost it');assert.equal(s.hurled.tier,tier)
  w.changeZone(2);go(w,1);assert.ok(w.hurled&&w.hurled.zone===0);w.changeZone(0);w.warp(0,300,0,0);go(w,.3);assert.ok(w.hurled&&w.hurled.p.distanceTo(p0)<.1)
  w.p.tool=0;w.hit();assert.equal(w.hurled.phase,'back');let t=0;go(w,12,()=>{if(w.hurled)t+=1/60});assert.ok(!w.hurled,'called, it does not come');console.log('tier',tier,'stayed 300 m away for 400 s, came in',t.toFixed(1),'s')}
 // Walked up to, it can be taken by hand.
 const w=make(3);w.warp(0,40,PI,0);w.folk=[];plant(w,0,38.6);go(w,.1,()=>{w.folk=[]});w.p.pitch=.3;w.updateLook();assert.equal(w.target()?.type,'blade');w.use();assert.ok(!w.hurled&&w.p.armed);console.log('PASS stays until called, taken by hand')
}
if(on('strike')){
 const hit=tier=>{const w=make(tier);w.s.safe=false;w.warp(0,40,PI,0);const l=w.s.actors.filter(a=>a.role==='bandit').slice(0,3);l.forEach((a,i)=>Object.assign(a,{x:[0,1.6,-1.8][i],z:[38.7,37,36.6][i],y:w.land.floor(0,38),hp:300,maxHP:300,zone:0,nextStrike:1e9}));w.folk=l;go(w,.1,()=>{w.folk=l});w.hit();go(w,1,()=>{w.folk=l;for(const a of l)a.nextStrike=1e9});return {lost:l.map(a=>300-a.hp),arcs:(w.arcs||[]).length,edge:w.p.edge}}
 const a=hit(0),b=hit(3);console.log('plain blade',a.lost.map(Math.round).join(' '),' enchanted',b.lost.map(Math.round).join(' '),'bolts',b.arcs);assert.ok(b.lost[0]>a.lost[0]*3,'not stronger');assert.ok(b.lost[1]>20||b.lost[2]>20,'the lightning does not leap');assert.ok(a.lost[1]+a.lost[2]<b.lost[1]+b.lost[2])
 for(let t=0;t<20;t+=.05)for(const q of arcsOf(t,5))for(const p of q.line)assert.ok(Number.isFinite(p.x+p.y+p.z)&&Math.abs(p.x)<.45&&p.y>-.4&&p.y<1.45);console.log('PASS thunder in the blow')
}
if(on('crowd')){
 const w=make(3);const spot={x:3,z:14};w.warp(spot.x+7,spot.z+5,-2.2,0);go(w,1);plant(w,spot.x,spot.z);const good=w.folk.filter(a=>worthy(w.s,a));console.log('worthy in the vale:',good.map(a=>a.name+' '+natureOf(a).toFixed(2)).join(', ')||'nobody','of',w.folk.length);assert.equal(good.length,1,'worthy: '+good.length)
 let most=0,tries=0,held=0,low=9,err=0;const seen=new Set(),unworthy=new Set(),lifted=new Set();const heard=[],tell=w.event.bind(w);w.event=(type,id)=>{heard.push({type,id});return tell(type,id)};let n0=0
 const look=()=>{const q=w.hurled;const l=w.folk.filter(a=>a.marvel);most=Math.max(most,l.filter(a=>a.marvel.there).length);for(const a of l){seen.add(a.id);if(a.marvel.as==='try'&&a.marvel.at)tries=Math.max(tries,1)}if(q?.phase==='held')held++;for(const e of heard.slice(n0)){if(e.type==='unworthy')unworthy.add(e.id);if(e.type==='worthy')lifted.add(e.id)}n0=heard.length}
 // One who is good through and through stands near.
 const saint=w.folk.find(a=>a.role!=='guard'&&dist(a,spot)<30&&a.hp>60&&!a.undead&&a.role!=='king'&&a.role!=='soldier');if(saint){saint.nature=.95;w.s.worthy=saint.id}
 const p0=w.hurled.p.clone();go(w,150,look);console.log('came',seen.size,'most at once',most,'failed',unworthy.size,'lifted by',[...lifted].join(',')||'nobody','held for',(held/60).toFixed(1),'s','saint',saint?.id)
 assert.ok(most>=3,'nobody gathers');assert.ok(unworthy.size+lifted.size>=2,'nobody tries');for(const id of lifted)assert.ok(worthy(w.s,w.s.actors.find(a=>a.id===id)),id+' is not worthy');for(const id of unworthy)assert.ok(!worthy(w.s,w.s.actors.find(a=>a.id===id)),id+' should have lifted it')
 // A pull made by hand, for both kinds.
 const pull=(nature)=>{const a=w.folk.find(a=>a.marvel?.there&&a.marvel.as==='look'&&!['guard','soldier','king','mage'].includes(a.role));if(!a)return null;w.s.worthy=nature>.5?a.id:'nobody else';if(nature<.5){const o=w.s.actors.find(o=>o!==a&&o.hp>0&&!o.zone&&o.role==='fisher'||o!==a&&o.hp>0&&!o.zone&&!['king','guard','soldier','mage'].includes(o.role));w.s.worthy=o.id}for(const b of w.folk)if(b.marvel&&b!==a&&b.marvel.as!=='look')b.marvel.as='look';w.hurled.nextTry=1e9;Object.assign(a.marvel,{as:'try',at:null,start:w.s.time,till:w.s.time+60});const n=heard.length;let h=0;go(w,22,()=>{if(w.hurled.phase==='held')h=Math.max(h,w.hurled.p.y-a.y)});return {a:a.id,good:heard.slice(n).some(e=>e.type==='worthy'&&e.id===a.id),bad:heard.slice(n).some(e=>e.type==='unworthy'&&e.id===a.id),h}}
 const A=pull(.95),B=pull(.1);console.log('good',JSON.stringify(A),'ordinary',JSON.stringify(B));if(A)assert.ok(A.good&&A.h>1.9,'the worthy cannot lift it');if(B)assert.ok(B.bad&&!B.good,'the unworthy lifts it')
 assert.ok(w.hurled&&w.hurled.p.distanceTo(p0)<.1,'it is not put back');JSON.parse(w.snapshot());w.p.tool=0;w.hit();go(w,8);assert.ok(!w.hurled);assert.ok(!w.folk.some(a=>a.marvel),'they still stare');console.log('PASS they gather, they try, and only the worthy lift it')
}
if(on('notice')){
 // Really thrown, in the middle of a working day, from several places: how long until somebody comes?
 for(const [x,z,yaw,h] of [[3,19,PI,11],[-6,2,PI/2,15],[8,-6,-2,9]]){const w=make(3);w.s.safe=false;w.s.clock=h;w.warp(x,z,yaw,.12);go(w,2);w.p.pitch=.16;w.updateLook();w.hit();go(w,1.6,null,{cast:true});go(w,3);const q=w.hurled;assert.ok(q,'not thrown');let first=null,near=null,come=0;go(w,60,(w,k)=>{const l=w.folk.filter(a=>a.marvel);if(l.length&&first==null)first=k/60;if(l.some(a=>a.marvel.there)&&near==null)near=k/60;come=Math.max(come,l.filter(a=>a.marvel.there).length)});console.log('thrown at',x,z,'hour',h,'lies at',q.p.x.toFixed(0),q.p.z.toFixed(0),q.phase,'tier',q.tier,'above ground',(q.p.y-w.land.floor(q.p.x,q.p.z)).toFixed(2),'in',q.in?.id||q.in?.kind||q.thing?.spec?.name||'-','noticed after',first?.toFixed(1),'s, first there after',near?.toFixed(1),'s, at most',come);if(!q.in&&!q.thing)assert.ok(first!=null&&first<8&&near<45,'nobody comes')}
 console.log('PASS a thrown sword is noticed')
}
if(on('bag')){
 const w=make(null),s=w.s;giveAll(w);const l=bag(w),ids=l.map(q=>q.id);for(const id of ['sword','sword1','sword2','sword3','axe','axe1','bow0','bow1','bow2','plate','helm','robe','jerkin','fur'])assert.ok(ids.includes(id),id+' is missing');assert.ok(w.p.logs>20&&s.arrows>200&&pack(s).apple>=25);assert.equal(armsTier(s,'sword'),0,'the cheat must not change what is in hand')
 w.p.edge=11;l.find(q=>q.id==='sword3').act();assert.equal(armsTier(s,'sword'),3);assert.equal(w.p.tool,0);assert.equal(w.p.edge,48);bag(w).find(q=>q.id==='sword1').act();assert.equal(armsTier(s,'sword'),1);assert.equal(w.p.edge,11,'the edge of the old one');assert.equal(bag(w).filter(q=>q.id.startsWith('sword')&&q.on).length,1)
 // An old game, in which a better weapon had replaced the first.
 const old=new World(JSON.parse(w.snapshot()));delete old.s.armoury;assert.deepEqual(armoury(old.s).sword,[0,1]);assert.ok(Object.keys(GOODS).length>30&&owned(s).plate);assert.ok(!swordAway(w));console.log('PASS everything in the bag, one of each in use')
}
if(on('cost')){const w=make(3);w.warp(0,40,PI,0);w.folk=[];go(w,.2);figureOf(w);const t=performance.now();for(let i=0;i<2000;i++)arcsOf(i*.016,5);console.log('lightning',((performance.now()-t)/2000).toFixed(3),'ms a picture')}
