// The new way of fighting: node testing/sim.mjs testing/fight.js <poses|contact|chain|poise|parry|throw|stone|recall|wood|palms|orb|cost>
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {PI,v,dist,hypot} from '../core'
import {acts,stage} from '../fight'
import {animatedPose} from '../motion'
import {reeling} from '../poise'
import {WISP} from '../wisp'
import {steelOf} from '../wayfarer'
const part=process.argv[3]
const arena=(id='edric',gap=1.5,more=[],at=[0,13])=>{const w=new World();w.p.mount=false;w.s.magic=true;w.warp(at[0],at[1],PI,0);w.s.safe=true;w.s.law=1;w.s.crimeAt=1e9;const all=[id,...more].map(id=>w.folk.find(a=>a.id===id));for(const a of w.s.actors)if(!all.includes(a))a.zone=9;w.folk=all.filter(Boolean);w.folk.forEach((a,i)=>{a.x=at[0]+i*.75;a.z=at[1]-gap;a.y=w.land.floor(a.x,a.z);a.yaw=0;a.nextStrike=1e9;a.hp=100;a.home={x:a.x,z:a.z}});return [w,w.folk[0]]}
// Time as the game has it, with the halts, unless told otherwise.
const go=(w,t,i={},f)=>{for(let k=0;k<Math.round(t*60);k++){if(w.halt>0){w.halt-=1/60;continue}w.beasts=[];w.p.hp=100;w.s.weather={kind:'clear',until:1e9,count:0};w.step(1/60,i);f?.(k)}},hold=(a,x,z)=>()=>{if(!a.fall&&!a.tumble){a.x=x;a.z=z}}
const look=(w,o,h=1.2)=>{const e=w.p.eye,x=o.x-e.x,z=o.z-e.z;w.p.yaw=Math.atan2(x,z);w.p.pitch=-Math.atan2(o.y+h-e.y,hypot(x,z))-(w.p.slope||0);w.updateLook()}
const sound=q=>q.bones.every(b=>!b||b.elements.every(Number.isFinite))&&q.errors!==0
if(part==='poses'){
 for(const n in acts){let reach=0,foot=0,last=null,leap=0;for(let u=0;u<=1.0001;u+=1/60){const a={id:'player',x:0,y:0,z:0,yaw:0,role:'wayfarer',seed:1,gait:0,stride:0,speed:0,wield:acts[n].open?19:0,fight:n,moment:u,started:1,aim:0,start:0,duration:1,action:acts[n].open?'weave':'swing'},q=animatedPose(a,10+u*acts[n].len,()=>0);assert.ok(sound(q),n+' at '+u);for(const h of q.hands){assert.ok(h.y>.2&&h.y<2.3,n+' hand '+h.y)}const s=stage(n,u);for(const k of [39,49])foot=Math.max(foot,hypot(s.m[k]-s.m[0]-(k===39?-.1:.1),s.m[k+1]-s.m[1],s.m[k+2]-s.m[2]));reach=Math.max(reach,hypot(s.hand.x+.2,s.hand.y-s.m[1]-.5,s.hand.z-s.m[2]));if(last)leap=Math.max(leap,q.hands[0].distanceTo(last));last=q.hands[0].clone();if(!acts[n].open&&!acts[n].reach&&n!=='aim')assert.ok(q.steel,n+' has no steel')}assert.ok(foot<1.02,n+' leg of '+foot.toFixed(2));assert.ok(leap<.42,n+' leaps '+leap.toFixed(2));console.log(n.padEnd(8),'longest leg',foot.toFixed(2),'arm',reach.toFixed(2),'fastest hand',(leap*60/acts[n].len).toFixed(1),'m/s')}
 console.log('PASS poses:',Object.keys(acts).length,'acts')}
if(part==='contact'){
 // Only what the steel really passes through is struck, and where it passes.
 const [w,g]=arena('edric',1.6);let at=null;const d0=w.damage;w.damage=function(a,p,why,me,where,dir){at??={p,where:where?.clone(),dir:dir?.clone(),t:w.s.time,x:a.x,y:a.y};return d0.apply(this,arguments)};w.hit();const s=w.p.swing;assert.equal(s.act,'slash');let tip=0,last=null;go(w,.8,{},()=>{const m=steelOf(w);if(m&&w.p.swing){const q=v(0,1.127,0).applyMatrix4(m);if(last)tip=Math.max(tip,q.distanceTo(last)*60);last=q}})
 assert.ok(at&&g.hp<100,'missed '+g.hp+' '+JSON.stringify(w.p.swing?.act));const u=(at.t-s.born)/s.length;assert.ok(u>.26&&u<.55,'struck at '+u);assert.ok(Math.abs(at.where.x-at.x)<.4&&at.where.y>at.y+.6&&at.where.y<at.y+1.75,'where '+[at.where.x-at.x,at.where.y-at.y]);assert.ok(Math.abs(at.dir.x)>.3,'the blow comes from the side '+at.dir.x);assert.ok(tip>9&&tip<60,'tip '+tip)
 // One who stands behind the back is not touched; one who steps out of the way neither.
 const [w2,g2]=arena('edric',-1.4);w2.hit();go(w2,.8);assert.equal(g2.hp,100,'struck behind the back');const [w3,g3]=arena('edric',1.6);w3.hit();go(w3,.18);g3.x+=3.5;go(w3,.6);assert.equal(g3.hp,100,'struck from afar');console.log('PASS contact at',u.toFixed(2),'of the blow, power',at.p,'tip up to',tip.toFixed(0),'m/s, height',(at.where.y-at.y).toFixed(2))}
if(part==='chain'){
 // A hand may be cut off on the way; then it is tried again.
 let hits,seen,w,g;for(let n=0;n<6;n++){[w,g]=arena('edric',1.7);g.bare=true;seen=[];hits=[];w.hit();let was=null;go(w,4.2,{},()=>{hold(g,0,11.3)();g.poise=0;g.thin=0;const s=w.p.swing;if(s&&s!==was){was=s;seen.push(s.act)}if(s&&seen.length<4&&!s.next)w.hit();if(g.hp<90&&g.hp>0){hits.push([seen.at(-1),Math.round(100-g.hp)]);g.hp=100}});if(!g.maim&&hits.length===4)break}
 assert.deepEqual(seen,['slash','back','rise','over']);assert.equal(hits.length,4,JSON.stringify(hits));assert.ok(hits[3][1]>hits[0][1]*1.05,'the last weighs most '+JSON.stringify(hits));assert.ok(hits[0][1]>=22&&hits[0][1]<=36,'strength '+hits[0][1]);assert.ok(dist(w.p,g)>.6&&dist(w.p,g)<2.3,'far '+dist(w.p,g));console.log('PASS chain',hits.map(h=>h.join(' ')).join(', '))
 const [a,b]=arena('tomas',1.6,['hale']);a.hit();go(a,.75);assert.ok(a.folk.every(q=>q.hp<100),'a wide cut reaches both '+a.folk.map(q=>q.hp))}
if(part==='poise'){
 // A cut that takes a hand throws people down at once; then it is tried again.
 let w,g,q,h;for(let n=0;n<6;n++){[w,g]=arena('tomas',1.6);let reel=false;w.hit();go(w,5,{},()=>{if(reeling(w,g))reel=true;if(!reel){hold(g,0,w.p.z-1.5)();g.hp=Math.max(g.hp,100);if(!w.p.swing||!w.p.swing.next)w.hit()}});if(!g.maim)break}
 assert.ok(w.events.some(e=>e.type==='reeling'),'never loses footing');for(let n=0;n<6;n++){[q,h]=arena('tomas',1.5);h.hp=90;h.poise=99;q.hit();go(q,1);if(!h.maim)break}
 assert.ok(reeling(q,h),'reels '+h.hp);assert.equal(h.action,'clip:stagger');h.x=0;h.z=q.p.z-1.6;q.hit();assert.equal(q.p.swing.act,'finish');const z=h.z;go(q,2.2);assert.ok(h.hp<=0&&h.fall,'finished');const c=h.fall.points[1];assert.ok(z-c[2]>.9,'thrown off the blade '+(z-c[2]));console.log('PASS poise, finish: thrown',(z-c[2]).toFixed(1),'m')}
if(part==='parry'){
 const [w,g]=arena('edric',1.4);w.s.safe=false;go(w,.1,{guard:true});const hp=w.p.hp;w.damage(w.p,20,'soldier',false,null,null,g);assert.equal(w.p.hp,hp);assert.ok((g.poise||0)>=50&&g.openUntil>w.s.time&&w.flashes?.length!==0);
 // A blow can be left for a roll before it goes out, and after, but not in the middle.
 const [a]=arena('edric',9);a.hit();go(a,.05);assert.ok(a.dodge({z:-1}),'early');assert.ok(a.p.dodge&&!a.p.swing);const [b]=arena('edric',9);b.hit();go(b,.3);assert.ok(!b.dodge({z:-1}),'in the middle');go(b,.17);assert.ok(b.dodge({x:1}),'after');console.log('PASS parry and cancels')}
const aim=(w,t=.9)=>{w.hit();go(w,.7+t,{cast:true});assert.equal(w.p.deed?.act,'aim','stance '+w.p.deed?.act+' '+w.p.swing?.act)}
if(part==='throw'){
 const [w,g]=arena('tomas',14,[],[0,40]);let far=0,high=0;look(w,g);aim(w);const from=v(w.p.x,w.p.y,w.p.z);let spin=0,was=null,hitAt=null;go(w,2.4,{},()=>{const q=w.hurled;if(!q)return;if(q.phase==='fly'){far=dist(q.p,from);high=Math.max(high,q.p.y-w.p.y);if(was!=null)spin+=Math.abs(q.th-was);was=q.th}else hitAt??=q.phase})
 assert.ok(w.events.some(e=>e.type==='hurled'));assert.ok(g.hp<65,'hp '+g.hp);assert.equal(w.hurled?.phase,'stuck');assert.equal(w.hurled.in,g);assert.ok(spin>5,'it turns '+spin);assert.ok(dist(w.hurled.p,g)<1.4);
 // Whoever is struck carries it along.
 const p0=w.hurled.p.clone();if(!g.fall&&!g.tumble){g.x+=2;go(w,.1);assert.ok(w.hurled.p.distanceTo(p0)>1.2,'it stays in the air')}
 // Long throws fall in a curve and stand in the ground.
 const [a]=arena('edric',60,[],[0,40]);a.folk=[];a.p.pitch=-.5;a.updateLook();aim(a);let top=0;go(a,6,{},()=>{if(a.hurled?.phase==='fly')top=Math.max(top,a.hurled.p.y-a.p.y)});assert.ok(['stuck','lie'].includes(a.hurled?.phase),a.hurled?.phase);const L=dist(a.hurled.p,a.p);assert.ok(L>22&&top>3,'flew '+L+' high '+top);console.log('PASS throw: hit at',far.toFixed(1),'m after',(spin/6.283).toFixed(1),'turns; long throw',L.toFixed(0),'m, up to',top.toFixed(1),'m high,',a.hurled.phase)}
if(part==='recall'){
 const [w,g]=arena('tomas',9,['hale'],[0,40]);const h=w.folk[1];h.x=6;h.z=37;look(w,g);aim(w);go(w,1.6);assert.ok(w.hurled&&w.hurled.phase!=='fly',w.hurled?.phase);h.x=0;h.z=w.p.z-4.2;h.hp=100;let max=0,near=1e9,t=0;w.hit();assert.equal(w.hurled.phase,'back');assert.equal(w.p.deed?.act,'call');let caught=null;go(w,3.5,{},k=>{hold(h,0,w.p.z-4.2);const q=w.hurled;if(q){max=Math.max(max,q.v.length());t=k/60}else if(!caught){caught=w.p.swing?.act;near=t}})
 assert.ok(!w.hurled,'it never came');assert.equal(caught,'grab');assert.ok(max>10&&max<48,'speed '+max);assert.ok(near<2.2,'took '+near);assert.ok(h.hp<100,'whoever stands in the way is cut '+h.hp)
 // Round a wall and home again.
 const [a]=arena('edric',60,[],[0,40]);a.folk=[];a.p.pitch=.02;a.updateLook();aim(a);go(a,2.2);assert.ok(a.hurled);const box={id:'wall',minX:-3,maxX:3,minZ:a.p.z-6,maxZ:a.p.z-5.5,x:0,z:a.p.z-5.75,y0:-9,y1:a.p.y+3};a.town.boxes.push(box);a.town.revision=(a.town.revision||0)+1;a.space.rebuild();a.hit();let high=0;go(a,5,{},()=>{if(a.hurled)high=Math.max(high,a.hurled.p.y-a.p.y)});assert.ok(!a.hurled,'caught behind the wall '+JSON.stringify(a.hurled?.p));assert.ok(high>2.4,'it went through the wall '+high);console.log('PASS recall in',near.toFixed(2),'s, at most',max.toFixed(0),'m/s, over the wall at',high.toFixed(1),'m')}
if(part==='stone'){
 // Stone throws it back, wood holds it, water slows it.
 const [w]=arena('edric',60,[],[0,40]);w.folk=[];const wall=(id,extra={})=>{const box={id,minX:-4,maxX:4,minZ:w.p.z-9,maxZ:w.p.z-8.4,x:0,z:w.p.z-8.7,y0:-9,y1:w.p.y+5,...extra};w.town.boxes.push(box);w.town.revision=(w.town.revision||0)+1;w.space.rebuild();return box},b=wall('stonewall');w.p.pitch=0;w.updateLook();aim(w);let back=false;go(w,2.5,{},()=>{if(w.hurled?.v.z>.5)back=true});assert.ok(back,'it does not spring back');assert.ok(w.hurled.p.z>w.p.z-8.3,'it is in the stone');w.hurled=null;w.town.boxes=w.town.boxes.filter(o=>o!==b);wall('timber');w.p.pitch=0;w.updateLook();go(w,.5);aim(w);go(w,2);assert.equal(w.hurled.phase,'stuck','wood holds it: '+w.hurled.phase);console.log('PASS stone and wood')}
if(part==='palms'){
 const [w,g]=arena('tomas',7,[],[0,40]);w.equip(WISP);assert.equal(w.p.tool,WISP);w.p.mana=100;g.hp=1e4;const seen=[];let was=null,flew=0,curve=0;w.hit();go(w,2.6,{},()=>{hold(g,0,33)();g.poise=0;const s=w.p.swing;if(s&&s!==was){was=s;seen.push(s.act)}if(s&&seen.length<3&&!s.next)w.hit();for(const q of w.wisps||[]){flew=Math.max(flew,1);curve=Math.max(curve,Math.abs(q.p.x))}});assert.deepEqual(seen,['palmR','palmL','palms']);assert.ok(flew&&curve>.5,'they swing in from the side '+curve);const far=1e4-g.hp;assert.ok(far>=30,'harm '+far);
 const [a,b]=arena('tomas',1.4);a.equip(WISP);a.p.mana=100;a.hit();go(a,.6);assert.ok(b.hp<100&&!a.wisps?.length,'close by the palm strikes');console.log('PASS palms: bolts swing out',curve.toFixed(1),'m, harm',far,'from afar,',100-b.hp,'close by')}
if(part==='orb'){
 const [w,g]=arena('tomas',9,['hale'],[0,40]);w.folk[1].x=1.4;w.equip(WISP);w.p.mana=100;look(w,g);const crate=w.spawnThing('crate:0.6',v(-1.3,w.land.floor(-1.3,31)+.31,31));go(w,.4);const c0=crate.c.clone();w.hit();go(w,1.9,{cast:true});assert.equal(w.p.deed?.act,'gather');assert.ok(w.p.deed.charge>.95,'charge '+w.p.deed.charge);const log=[];go(w,1.6,{},k=>{if(k%8===0)log.push([w.p.swing?.act,w.p.deed?.act,w.wisps?.length,w.wisps?.[0]?.p.z.toFixed(1)].join('/'))});assert.ok(w.events.some(e=>e.type==='ring'),'no ring '+log.join(' ')+' '+w.events.slice(-8).map(e=>e.type));assert.ok(w.folk.every(a=>a.hp<100),'both are struck '+w.folk.map(a=>a.hp));assert.ok(w.folk.some(a=>a.tumble||a.fall),'nobody falls');assert.ok(crate.gone||crate.c.distanceTo(c0)>.15,'the crate stands');console.log('PASS orb: hp',w.folk.map(a=>a.hp).join())}
if(part==='cost'){const [w,g]=arena('edric',1.6);g.hp=1e6;const T=[];w.hit();for(let k=0;k<900;k++){w.halt=0;g.x=0;g.z=w.p.z-1.6;g.poise=0;if(!w.p.swing||!w.p.swing.next)w.hit();const t=performance.now();w.step(1/60);T.push(performance.now()-t)}T.sort((a,b)=>a-b);console.log('PASS cost: a step while fighting',T[450].toFixed(2),'ms, worst twentieth',T[855].toFixed(2));assert.ok(T[450]<6)}
process.exit(0)
