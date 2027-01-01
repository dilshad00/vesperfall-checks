// Ascendant: flight, blink, palm shots, fists, the falling star, the beam, the last blow, somebody carried.
//   node testing/sim.mjs testing/ascend.js [fly|blink|shots|fists|star|beam|shatter|carry|cost]
import {strict as assert} from 'node:assert'
import {World} from '../world'
import {v,hypot,PI,dist,atan2} from '../core'
import {figureOf} from '../wayfarer'
import {ASCEND,mark,blink,takeOff,liftUp,setDown,drawSky,drawAura,carried} from '../ascend'
import {pose} from '../motion'
import {make as beast} from '../fauna'
import {stage,acts} from '../fight'
const on=k=>!process.argv[3]||process.argv[3]===k
const make=(z=40)=>{const w=new World();w.s.safe=true;w.s.magic=true;w.p.mount=false;w.s.clock=11;w.s.weather={kind:'clear',until:1e9,count:0};w.beasts=[];w.warp(0,z,PI,0);w.folk=[];w.equip(ASCEND);assert.equal(w.p.tool,ASCEND);return w}
const go=(w,t,i={},f)=>{for(let k=0;k<t*60;k++){w.halt=0;w.p.mana=100;if(w.keepFolk)w.folk=w.keepFolk.filter(a=>!a.gone);if(!w.keepBeasts)w.beasts=[];w.step(1/60,typeof i==='function'?i(k):i);if(f?.(k))break;for(const q of ['x','y','z','vx','vy','vz'])assert.ok(Number.isFinite(w.p[q]??0),q+' is no number')}}
const foe=(w,d,x=0,hp=100,role='bandit')=>{const a=w.s.actors.filter(a=>a.role===role&&!a.used)[0];a.used=true;Object.assign(a,{x,z:w.p.z-d,y:w.land.floor(x,w.p.z-d),hp,maxHP:hp,zone:0,nextStrike:1e9,yaw:0,fall:null,tumble:null});(w.keepFolk??=[]).push(a);w.folk=w.keepFolk;return a}
const aim=(w,c)=>{const e=w.p.eye;w.p.yaw=atan2(c.x-e.x,c.z-e.z);w.p.pitch=-Math.atan2(c.y-e.y,hypot(c.x-e.x,c.z-e.z))-(w.p.slope||0);w.updateLook()}
// A surface that only counts what is drawn, and looks for what is no number.
const paper=()=>({n:0,p:{detail:1},swarm(q){this.n++;assert.ok([q.p.x,q.p.y,q.p.z,q.dir.x,q.dir.y,q.dir.z,q.age,q.size,q.share,q.yaw].every(Number.isFinite),'a swarm that is no number')},cam:{position:v(3,3,46),matrixWorld:{elements:[1,0,0,0,0,1,0,0,0,0,1,0,3,3,46,1]}},ribbon(l){this.n++;for(const p of l)assert.ok(Number.isFinite(p.x+p.y+p.z+p.w+p.a),'a ribbon that is no number')},puff(...a){this.n++;assert.ok(a.every(Number.isFinite),'a light that is no number')}})
if(on('fly')){
 for(const n of Object.keys(acts).filter(n=>n.startsWith('sky')))for(let i=0;i<=20;i++){const q=stage(n,i/20,{});for(const h of [q.hand,q.off])assert.ok(Math.abs(h.x)<.8&&h.y>.05&&h.y<2.1,n)}
 const w=make();w.p.stroll=false;const y=w.p.y;w.jump();assert.ok(w.p.broom?.sky,'no take-off');go(w,1,{up:true});assert.ok(w.p.y>y+4,'rises '+(w.p.y-y));let top=0;go(w,3.2,{z:1,run:true},()=>{top=Math.max(top,w.p.broom.speed)});const r=paper();drawSky(w,r);const F=figureOf(w);drawAura(w,r,F.bones,F.hands,F.feet,null);assert.ok(r.n>20);assert.ok(top>36,'speed '+top);assert.ok(w.p.broom.lean>.9,'not flat '+w.p.broom.lean)
 const head=F.head,foot=F.feet[0],flat=Math.abs(head.y-foot.y)/head.distanceTo(foot);assert.ok(flat<.55,'he stands in the air '+flat);assert.ok(w.p.broom.path.length>20);go(w,2,{});assert.ok(w.p.broom.speed<2,'does not come to rest');assert.ok(w.p.broom.lean<.1);const h=w.p.y;go(w,2,{});assert.ok(Math.abs(w.p.y-h)<.3,'sinks')
 let n=0;go(w,14,{guard:true},()=>{n++;return !w.p.broom});assert.ok(!w.p.broom,'does not land');go(w,1.5);assert.ok(Math.abs(w.p.y-w.land.floor(w.p.x,w.p.z))<.1);w.equip(0);assert.equal(w.p.tool,0);console.log('PASS flies: top',top.toFixed(0),'m/s, down after',(n/60).toFixed(1),'s')
 // Another tool in the hand ends the flight.
 w.equip(ASCEND);w.jump();go(w,1,{up:true});w.equip(0);go(w,.1);assert.ok(!w.p.broom);go(w,4);assert.ok(!w.p.air,'hangs in the air')
}
if(on('blink')){
 const w=make(),x=w.p.x,z=w.p.z;assert.ok(blink(w,{z:1}));const d=hypot(w.p.x-x,w.p.z-z);assert.ok(d>6&&d<9.3,'goes '+d);assert.ok(!blink(w,{z:1}),'twice at once');go(w,.5);takeOff(w);go(w,1,{up:true});const a=foe(w,10);aim(w,v(a.x,a.y+1.1,a.z));w.p.pitch-=0;go(w,.1);const m=mark(w,40);assert.equal(m?.o,a);assert.ok(blink(w,{}));assert.ok(dist(w.p,a)<2.6,'not behind him: '+dist(w.p,a));assert.ok(w.p.z<a.z,'in front of him');w.s.safe=false;const hp=w.p.hp;w.hitPlayer(30,{id:'x',bolt:1,x:0,z:0});assert.equal(w.p.hp,hp,'hit while he is not there');console.log('PASS blinks',d.toFixed(1),'m, and behind an enemy')
}
if(on('shots')){
 const w=make(),a=foe(w,14,0,400);aim(w,v(a.x,a.y+1.1,a.z));for(let i=0;i<4;i++){w.hit();go(w,.42)}go(w,.8);assert.ok(a.hp<400-60,'four shots took '+(400-a.hp));const sides=w.events.filter(e=>e.type==='comet').length;assert.ok(sides>=3);takeOff(w);go(w,.9,{up:true});const hp=a.hp;if(a.tumble||a.fall){a.tumble=null}aim(w,v(a.x,a.y+1.1,a.z));w.hit();go(w,1);assert.ok(a.hp<hp,'from the air nothing arrives');console.log('PASS palms: four shots',Math.round(400-hp))
}
if(on('fists')){
 const w=make(),a=foe(w,1.6,0,900);aim(w,v(a.x,a.y+1.1,a.z));const hp=[];let high=0;for(let i=0;i<3;i++){w.hit();go(w,i===2?.7:.44,{},()=>{const s=a.tumble?.s;if(s)high=Math.max(high,s.points[0][1]-w.land.floor(s.points[0][0],s.points[0][2]))});hp.push(Math.round(900-a.hp))}assert.ok(hp[0]>10&&hp[1]>hp[0]&&hp[2]>hp[1]+20,'blows '+hp);assert.ok(high>1.2,'the last one does not lift him '+high);console.log('PASS fists',hp.join(' '),'lifted',high.toFixed(1),'m')
}
if(on('star')){
 const w=make(60);takeOff(w);go(w,2.4,{up:true});const a=foe(w,40,0,300);aim(w,v(a.x,a.y+1.1,a.z));go(w,1.1,{z:1,run:true});aim(w,v(a.x,a.y+1.1,a.z));go(w,.05,{z:1,run:true});const g=w.land.floor(a.x,a.z),V=w.p.broom.speed;w.hit();assert.ok(w.p.broom.strike,'no dive, speed '+V+' mark '+!!mark(w,70));let n=0;go(w,2,{},()=>{n++;return !w.p.broom.strike});assert.ok(!w.p.broom.strike&&w.events.some(e=>e.type==='star'));go(w,.3);assert.ok(a.hp<230,'hp '+a.hp);const deep=g-w.land.floor(a.x,a.z);assert.ok(w.p.broom,'he should hang in the air');assert.ok(w.land.dirt.chunks.size>0,'no crater');console.log('PASS falling star after',(n/60).toFixed(2),'s, harm',Math.round(300-a.hp),'earth',deep.toFixed(2))
}
if(on('beam')){
 const w=make(),a=foe(w,18,0,600);aim(w,v(a.x,a.y+1.1,a.z));w.hit();const r=paper();let was=0;go(w,2.6,{cast:true},()=>{if(w.beam?.b){was++;if(was%20===0)drawSky(w,r)}});assert.ok(was>50,'no beam '+was);assert.ok(a.hp<600-90,'harm '+(600-a.hp));go(w,1.1,{});assert.ok(!w.beam&&!w.p.deed,'it does not stop');assert.ok(w.sky.some(q=>q.kind==='dots'));drawSky(w,r);console.log('PASS beam for',(was/60).toFixed(1),'s, harm',Math.round(600-a.hp),'strokes',r.n)
}
if(on('shatter')){
 const w=make(),a=foe(w,1.6,0,60);a.maxHP=200;w.p.fists={n:2,until:w.s.time+1};aim(w,v(a.x,a.y+1.1,a.z));w.hit();assert.equal(w.p.swing?.act,'skyburst');go(w,.6);assert.ok(a.hp<=0&&a.gone,'he is still there');assert.ok(!w.folk.includes(a));const q=w.sky.find(q=>q.kind==='swarm');assert.ok(q);const r=paper();r.cam.position=v(0,2,w.p.z+4);const t=performance.now();for(let i=0;i<20;i++)drawSky(w,r);const ms=(performance.now()-t)/20;console.log('PASS shattered into',q.n,'splinters;',ms.toFixed(1),'ms a picture');JSON.parse(w.snapshot())
 const u=make();u.keepBeasts=true;const b=beast(u,'wolf',0,u.p.z-1.5,'t1',Math.random,{x:0,z:u.p.z,r:3});b.hp=20;u.beasts=[b];u.p.fists={n:2,until:u.s.time+1};aim(u,v(b.x,b.y+.5,b.z));u.hit();go(u,.6);assert.ok(!u.beasts.includes(b),'the wolf is still there')
}
if(on('carry')){
 const w=make(),a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:0,z:38.8,y:w.land.floor(0,38.8),zone:0,hp:100,seat:-1,actionLocked:false});w.keepFolk=[a];w.folk=[a];assert.ok(liftUp(w,a));go(w,3,{up:true});assert.ok(a.y>w.land.floor(a.x,a.z)+4,'left behind');assert.ok(dist(a,w.p)<1);assert.ok(!setDown(w),'dropped from high up');let n=0;go(w,12,{guard:true},()=>!w.p.broom||w.p.y-w.land.floor(w.p.x,w.p.z)<1);if(w.p.broom)w.use();go(w,1.2);assert.ok(!a.lifted&&!a.abed&&Math.abs(a.y-w.land.floor(a.x,a.z))<.3,'not on the ground');JSON.parse(w.snapshot());console.log('PASS carried and set down')
}
// The beam by its button; it goes through a wall, a tree and a rock. The body gives in a turn. Both hands make one cup.
if(on('ray')){
 const w=make();w.hit;go(w,.1,{beam:true});assert.equal(w.p.deed?.act,'skycharge','the button does not start it');go(w,.05,{});let was=0;go(w,1.6,{},()=>{if(w.beam?.b)was++});assert.ok(was>20,'a tap gives no beam '+was);go(w,1,{});assert.ok(!w.beam&&!w.p.deed);console.log('PASS a tap is enough, beam for',(was/60).toFixed(2),'s')
}
if(on('ruin')){
 const w=make(),o=w.town.objects.find(o=>o.id==='gold1'),c=o.mid;w.warp(c.x+13,c.z,-Math.PI/2,0);w.equip(20);aim(w,v(c.x,w.land.floor(c.x,c.z)+1.5,c.z));go(w,3.4,{beam:true});const lost=w.s.ruins?.['0gold1']?.lost?.length||0;assert.ok(lost>3,'the wall stands, lost '+lost);console.log('PASS the beam breaks walls:',lost,'pieces')
}
if(on('bend')){
 const w=make();takeOff(w);go(w,1.5,{up:true});go(w,1.2,{z:1,run:true});let most=0,after=0;go(w,.9,{z:1,run:true,lookX:-1.6},()=>{most=Math.max(most,Math.abs(w.p.broom.flex.side))});go(w,1.6,{z:1,run:true});after=Math.abs(w.p.broom.flex.side);assert.ok(most>.35,'stiff as a board '+most);assert.ok(after<.15,'stays bent '+after);const F=figureOf(w);for(const m of F.bones)for(const x of m.elements)assert.ok(Number.isFinite(x));console.log('PASS bends by',most.toFixed(2),'and comes back to',after.toFixed(2))
}
// Really in his arms: the arm under the knees, the other behind the back, knees and hips bent, the legs hanging.
if(on('cradle')){
 const w=make(),a=w.s.actors.find(a=>a.id==='jonas');Object.assign(a,{x:0,z:38.8,y:w.land.floor(0,38.8),zone:0,hp:100,seat:-1,actionLocked:false});w.keepFolk=[a];w.folk=[a];liftUp(w,a);go(w,.3);assert.ok(w.p.y-w.land.floor(w.p.x,w.p.z)<.4,'he is off before he has them');go(w,1.4,{up:true});
 for(const [name,i] of [['hanging',{}],['flying',{z:1}],['turning',{z:1,lookX:1.2}]]){go(w,1.2,i);const F=figureOf(w),q=carried(w,F.root),P=pose({...a,x:0,y:0,z:0,cradle:q.root,abed:null,lie:null,lifted:0,fight:'cradled',moment:.2,started:0,unarmed:true,gait:0,speed:0,action:'idle'},w.s.time,()=>-1e4),o=m=>v(m.elements[12],m.elements[13],m.elements[14]);
  // 1 trunk, 9/10 and 12/13 the legs; the knee is where the lower leg begins.
  const B=P.bones,knee=[10,13].map(k=>o(B[k])),hip=[9,12].map(k=>o(B[k])),foot=P.feet,mid=knee[0].clone().lerp(knee[1],.5),back=v(0,.34,-.1).applyMatrix4(B[1]),R=F.hands[0],L=F.hands[1];
  const u=hip[0].clone().sub(knee[0]).normalize(),d=foot[0].clone().sub(knee[0]).normalize(),bend=Math.acos(u.dot(d))*57.3,sit=Math.acos(hip[0].clone().sub(knee[0]).normalize().dot(v(0,.3,0).applyMatrix4(B[1]).sub(v(0,0,0).applyMatrix4(B[1])).normalize()))*57.3;
  console.log(name,'knee to hand',R.distanceTo(mid).toFixed(2),'back to hand',L.distanceTo(back).toFixed(2),'knee',bend.toFixed(0),'hip',(180-sit).toFixed(0));assert.ok(R.distanceTo(mid)<.3,name+': no arm under the knees '+R.distanceTo(mid));assert.ok(L.distanceTo(back)<.36,name+': no arm behind the back '+L.distanceTo(back));assert.ok(bend<135,name+': legs straight as a log '+bend)}
 console.log('PASS held in both arms')
}
// On foot he walks like anybody: no stance, no spell held up before the chest, and no light on him.
if(on('walk')){
 const w=make();const arms=(name,i)=>{let high=0,n=0,near=0;go(w,.8,i);go(w,1.6,i,()=>{const F=figureOf(w),c=v(w.p.x,w.p.y,w.p.z);for(const h of F.hands){high=Math.max(high,h.y-w.p.y);near+=Math.hypot(h.x-c.x,h.z-c.z);n++}});console.log(name,'hands at most',high.toFixed(2),'m up');return high};
 assert.ok(arms('standing',{})<1.12,'stands as if to fight');assert.ok(arms('walking',{z:.5})<1.2,'walks as if to fight');assert.ok(arms('running',{z:1,run:true})<1.45,'runs with his arms up');let lines=0;const F=figureOf(w),r=paper();r.cam={position:v(3,3,46),matrixWorld:r.cam.matrixWorld};r.ribbon=()=>lines++;drawAura(w,r,F.bones,F.hands,F.feet,{});assert.equal(lines,0,'lines on the body of a walker');takeOff(w);go(w,1.5,{up:true});go(w,1,{z:1,run:true});lines=0;const G=figureOf(w);drawAura(w,r,G.bones,G.hands,G.feet,{});console.log('strokes of light in flight',lines);assert.ok(lines<=24,'too many lines');console.log('PASS walks like a man')
}
// Straight through a house and a tree at full speed, out on the other side, and never stuck in a wall.
if(on('ram')){
 const w=make(),o=w.town.objects.find(o=>o.id==='gold1'),c=o.mid,g=w.land.ground(c.x,c.z);w.warp(c.x+34,c.z,-Math.PI/2,0);w.equip(20);w.folk=[];takeOff(w);go(w,.5,{up:true});w.p.y=g+1.6;w.p.broom.y=w.p.y;w.p.yaw=-Math.PI/2;w.p.pitch=0;let out=null,still=0;
 go(w,4.5,{z:1,run:true},()=>{w.p.yaw=-Math.PI/2;if(Math.abs(w.p.x-c.x)<12)w.p.y=Math.max(w.p.y,w.land.ground(w.p.x,w.p.z)+1.4);if(w.p.broom&&w.p.broom.speed<3&&w.p.broom.boost>.2)still++;if(w.p.x<c.x-14){out=w.p.broom?.speed;return true}});const lost=w.s.ruins?.['0gold1']?.lost?.length||0;console.log('behind the house with',out?.toFixed(1),'m/s, pieces',lost,'x',w.p.x.toFixed(1));assert.ok(out>12,'stopped at '+(w.p.x-c.x).toFixed(1)+' m');assert.ok(lost>3,'the house is whole');assert.ok(still<8,'stuck');
 const q=make();let tree=null;q.warp(0,62,0,0);q.equip(20);for(const o of [...q.wilds.trees.values()].flat())if(o?.p&&o.size>.8&&!o.felled&&Math.hypot(o.x,o.z-62)<60&&q.land.ground(o.x,o.z)>0){tree=o;break}
 if(tree){const y=q.land.ground(tree.x,tree.z);q.warp(tree.x,tree.z+26,Math.PI,0);q.equip(20);q.folk=[];takeOff(q);go(q,.4,{up:true});go(q,3,{z:1,run:true},()=>{q.p.x+=(tree.x-q.p.x)*.2;q.p.y=Math.max(y+1.2,q.land.ground(q.p.x,q.p.z)+1.2);q.p.yaw=Math.PI;return tree.felled||q.p.z<tree.z-6});assert.ok(tree.felled,'the tree still stands');console.log('the tree falls')}
 console.log('PASS through walls and trees')
}
