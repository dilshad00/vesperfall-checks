import {strict as assert} from 'node:assert'
import {World} from '../world'
import {setHour} from '../days'
import {purse,coinsOf,standing,earn,pay} from '../money'
import {KEEPERS,GOODS,stockOf,priceOf,hasGood,give,consume,offers,owned,armour,bite,pack,swordMesh} from '../shops'
import {CROP,farmAt} from '../estates'
import {ruinOf} from '../destroy'
import {wearRole} from '../wardrobe'
import {buildBody} from '../body'
import {spawn} from '../things'
import {own} from '../routine'
import {STAGES} from '../newhomes'
import {v,PI,dist,hypot} from '../core'
const part=process.argv[3]||'',make=(x=-80,z=26,h=9)=>{const w=new World();w.p.mount=false;w.s.safe=true;w.wild=true;w.s.weather={kind:'clear',until:1e9,count:0};setHour(w.s,h);w.warp(x,z,PI,0);return w},go=(w,t,f)=>{for(let i=0;i<t*60;i++){w.halt=0;w.step(1/60);if(f&&f(i))return i/60}return null},who=(w,id)=>w.s.actors.find(a=>a.id===id)
if(!part||part==='flow'){
 const w=make(0,30,11);go(w,2);const a0=w.s.actors.filter(a=>a.hp>0).reduce((n,a)=>n+coinsOf(a),0),jonas=coinsOf(who(w,'jonas')),smith=coinsOf(who(w,'brannoc'));assert.equal(standing(who(w,'jonas')),'Poor');assert.equal(standing(who(w,'mael')),'Rich')
 for(let d=0;d<12;d++){w.s.day++;go(w,1.2)}const a1=w.s.actors.filter(a=>a.hp>0).reduce((n,a)=>n+coinsOf(a),0);for(const a of w.s.actors)assert.ok(!(a.coins<-.01)&&Number.isFinite(coinsOf(a)),a.id+' '+a.coins);assert.ok(coinsOf(who(w,'dob'))<1,'the bound earn nothing');assert.ok(w.s.econ.treasury>0&&w.s.econ.treasury<=1500)
 console.log('coins in the country',a0,'>',a1,'after twelve days · Jonas',jonas,'>',coinsOf(who(w,'jonas')),'· smith',smith,'>',coinsOf(who(w,'brannoc')),'· treasury',w.s.econ.treasury|0,'· estates',JSON.stringify(Object.fromEntries(Object.entries(w.s.estates).filter(([k,e])=>e.level||e.work).map(([k,e])=>[k,e.level+(e.work?'+':'')]))),'· fields',w.s.farms.length,'· houses',w.s.built.length);assert.ok(a1<a0*4,'no flood of money');assert.ok(Object.values(w.s.estates).some(e=>e.level),'nobody improved a house');const t=new World(JSON.parse(w.snapshot()));assert.equal(t.s.purse,w.s.purse);console.log('PASS money goes round for twelve days')
}
if(!part||part==='shops'){
 const w=make();go(w,.5);w.s.purse=5000;let n=0;const owns0=Object.keys(owned(w.s)).length
 for(const id in KEEPERS){const o=who(w,id);assert.ok(o,id);const stock=stockOf(w.s,id);for(const g of KEEPERS[id].sells){assert.ok(GOODS[g],g);const p=priceOf(w,o,g);assert.ok(p>=1&&Number.isInteger(p));if(hasGood(w,g))continue;const before=purse(w.s);assert.ok(pay(w,p));give(w,g);assert.equal(purse(w.s),before-p);if(GOODS[g].one)assert.ok(hasGood(w,g),g);buildBody(wearRole(w.s),1);n++}}
 assert.ok(armour(w.s)<.97);assert.ok(bite(w.s,0)===1.5&&bite(w.s,1)>1.3);assert.ok(swordMesh(1).i.length&&swordMesh(2).i.length);w.s.wear.outer='plate';w.s.wear.helm=1;assert.ok(armour(w.s)<.56);buildBody(wearRole(w.s),2);w.p.hp=10;assert.ok(consume(w,'pie'));assert.equal(w.p.hp,55);assert.ok(!pay(w,1e9))
 const h=who(w,'hollis');pack(w.s).meat=2;pack(w.s).hide=1;w.p.logs=2;let l=offers(w,h);assert.deepEqual(l.map(e=>e.name),['Cut of meat','Hide']);l[0].take();assert.equal(w.s.provisions.meat,1);const b=spawn(w,'sword',v(w.p.x,w.p.y+1,w.p.z-1));w.hold={b,mode:'hand'};l=offers(w,who(w,'brannoc'));assert.ok(l.some(e=>/in your hands/.test(e.name)));l.find(e=>/hands/.test(e.name)).take();assert.ok(b.gone&&!w.hold);h.trust=5;const good=priceOf(w,h,'pie');h.trust=-5;assert.ok(priceOf(w,h,'pie')>good);console.log('PASS',n,'things bought from',Object.keys(KEEPERS).length,'keepers, and sold again')
}
if(!part||part==='walk'){
 const w=make(-80,26,8.2);let n=0;w.step(1/60);const seen=new Set();go(w,170,()=>{if(w.s.clock>16)return true;for(const a of w.folk)if(a.trip)seen.add(a.id);return w.events.filter(e=>e.type==='bought').length>=3});const l=w.events.filter(e=>e.type==='bought').map(e=>e.id);console.log('bought supper:',l.join(' '),'· on the way:',[...seen].join(' '));assert.ok(l.length>=2);const a=who(w,l[0]);assert.ok(a.basket>0&&a.fed===(w.s.day||0));console.log('PASS people walk to the shop, pay, and carry a basket home')
}
if(!part||part==='home'){
 const w=make(-80,31);go(w,14,()=>ruinOf(w,'gold5'));const q=ruinOf(w,'gold5');assert.ok(q?.poor&&q.lost.length>1,'Jonas has a sound roof');const n=q.lost.length;go(w,25);assert.equal(ruinOf(w,'gold5').lost.length,n,'nobody mends for nothing');who(w,'jonas').coins=80;w.s.day++;setHour(w.s,11);go(w,4);assert.equal(q.poor,false);assert.ok(coinsOf(who(w,'jonas'))<50);w.s.day+=2;go(w,3);assert.ok(!ruinOf(w,'gold5')?.lost?.length,'still '+ruinOf(w,'gold5')?.lost?.length);console.log('PASS a leaking roof of',n,'pieces, mended once it was paid for')
}
if(!part||part==='land'){
 const w=make(-80,26,11);go(w,2);const o=who(w,'osgood');o.coins=900;w.s.estateDay=-1;w.s.farms=[];go(w,3);console.log('fields',w.s.farms.map(f=>f.owner+' '+f.x.toFixed(0)+','+f.z.toFixed(0)+' hand '+f.hand).join(' | '),'houses',w.s.built.map(b=>b.owner+' '+b.type+' '+b.x.toFixed(0)+','+b.z.toFixed(0)).join(' | '))
 for(let d=0;d<6&&!(w.s.farms.length&&w.s.built.length);d++){for(const id of ['osgood','brannoc'])who(w,id).coins=900;w.s.day++;setHour(w.s,11);go(w,3)}assert.ok(w.s.farms.length,'no field');assert.ok(w.s.built.length,'no house');const f=w.s.farms[0],b=w.s.built[0];assert.ok(farmAt(w.s,f.x,f.z)&&farmAt(w.s,b.x,b.z));for(let d=0;d<5;d++){w.s.day++;setHour(w.s,12);go(w,1.5)}assert.equal(b.stage,STAGES,'stage '+b.stage);const a=who(w,b.owner);assert.equal(own(a),b.id);assert.ok(w.town.rooms.some(r=>r.id===b.id)&&w.town.doors[b.id]);assert.ok(f.stage>=1&&f.stage<CROP.length)
 const hand=who(w,f.hand||f.owner);f.stage=3;f.reaped=70;Object.assign(hand,{x:f.x+4,z:f.z+4,route:[],fed:w.s.day,trip:null});w.warp(f.x+9,f.z+9);if(!w.folk.includes(hand))w.folk.push(hand);setHour(w.s,14);const c=coinsOf(who(w,f.owner)),t=go(w,60,()=>f.stage===0);console.log('harvest by',hand.name,'after',t,'s,',hand.task);assert.ok(t!=null,'never harvested: '+hand.task);assert.ok(coinsOf(who(w,f.owner))>c+30);const l=new World(JSON.parse(w.snapshot()));l.p.mount=false;l.wild=true;l.warp(b.x,b.z+8);go(l,3);assert.ok(l.town.rooms.some(r=>r.id===b.id),'gone after loading');console.log('PASS land, hired hands, harvest, a new house, and all of it after loading')
}
