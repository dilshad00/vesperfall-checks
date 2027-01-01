import {v,clamp,abs,sin,cos,hypot,dist,turn,planar,PI,TAU} from './core'
import {PRACTICE,POND,RING,ISLE} from './places'
import {braziers,orbRings} from './school'
import {shake} from './combat'
import {hour,setHour} from './days'
import {remember} from './citizens'
import {spawn} from './things'
import {waterNow} from './flood'
// The Glass School: three lessons, three shards, one night. s.school.step is
// new, fire, hands, frost, shards, ritual, duel, choice or done.
export const school=s=>s.school??={step:'new',shards:[],lit:{},end:null}
export const goal=s=>{
 const q=school(s);return {
  new:'A school of magic stands on the crag above the pass road. Its headmistress takes pupils of any age.',
  fire:'First lesson. Light all four braziers in the practice yard with Ember before the first one goes out.',
  hands:'Second lesson. Use Grasp to set each of the three star orbs on a brass ring in the yard.',
  frost:'Third lesson. Learn Frost from Thane, then freeze the pond beside the practice yard.',
  shards:'The Great Glass is broken. '+(3-q.shards.length)+' of 3 shards are missing: '+[['lake','one lies on the little isle in Mirrormere'],['ring','one sleeps in the stone ring west of Newhollow, and wakes after dark'],['king','one is on Lucan’s desk in the High Court']].filter(([k])=>!q.shards.includes(k)).map(x=>x[1]).join('; ')+'.',
  ritual:'All three shards are found. Stand before the Great Glass after nightfall and set them.',
  duel:'The Pale Magister has stepped out of the Glass. Strike with what his ward does not hold.',
  choice:'The Pale Magister is beaten. Decide what becomes of him.',
  done:q.end==='freed'?'The Pale Magister is free, and the Great Glass is whole.':'The Pale Magister is bound in the Great Glass, and his strength is yours.'}[q.step]
}
// ------------------------------------------------------------- frost
export function freeze(w,p,big=1){
 const s=w.s,ice=s.ice??=[],q=waterNow(p.x,p.z);if(!q||s.zone)return false
 const near=ice.find(i=>hypot(i.x-p.x,i.z-p.z)<.7&&i.till>s.time);if(near){near.till=s.time+34;return true}
 ice.push({x:p.x,z:p.z,y:q.y+.03,r:2.1*big,born:s.time,till:s.time+34});if(ice.length>26)ice.shift()
 w.fx('ice',v(p.x,q.y,p.z),16);w.event('frozen',[p.x,p.z]);return true
}
export function castFrost(w,target){
 const p=w.p;w.bolts.push({p:p.eye.clone().addScaledVector(w.forward,.53),vel:(target||w.forward.clone()).multiplyScalar(17),age:0,owner:'player',frost:true});w.fx('spell',p.eye)
}
// What a bolt of frost does where it lands. Fires go out round it.
export function chill(w,p){
 w.fx('ice',p,18);for(const [k,f] of w.fires||[])if(hypot(f.x-p.x,f.z-p.z)<2.6)w.fires.delete(k)
 for(const b of w.loose?.near(p.x,p.z,2.2)||[])if(b.fire)b.fire=null
 for(const a of w.folk)if(a.burning>w.s.time&&dist(a,p)<2.4)a.burning=0
 for(const o of w.town.objects)if(o.blaze){o.blaze.wet=(o.blaze.wet||0)+3;if(hypot(o.mid.x-p.x,o.mid.z-p.z)<8&&o.blaze.wet>9){o.blaze=null;o.warm=0}}
}
// A player's bolt in flight. True when the school has used it up.
export function schoolBolt(w,b){
 const s=w.s;if(s.zone)return false
 if(b.frost){const q=waterNow(b.p.x,b.p.z);if(q&&b.p.y<q.y+.1&&w.land.floor(b.p.x,b.p.z)<q.y){freeze(w,b.p);return true}return false}
 if(hypot(b.p.x-PRACTICE.x,b.p.z-PRACTICE.z)>9)return false
 for(const [i,q] of braziers.entries())if(hypot(b.p.x-q.x,b.p.z-q.z)<.75&&abs(b.p.y-q.y-.2)<.8){school(s).lit[i]=s.time+26;w.fx('ember',q,14);return true}
 return false
}
// ------------------------------------------------------------- places that change
export function placeShards(w){
 const s=w.s,q=school(s),t=w.town;t.interactions=t.interactions.filter(o=>!o.shard);w.shardSites=[];if(s.zone)return
 const put=(shard,x,y,z,title)=>{t.interactions.push({id:'shard',shard,title,x,y,z,rad:.75});w.shardSites.push({x,y,z,shard})}
 if(q.step==='shards'){if(!q.shards.includes('lake'))put('lake',ISLE.x,ISLE.y+1.35,ISLE.z,'A shard of the Great Glass');if(!q.shards.includes('ring')&&q.woken==='slain')put('ring',RING.x,RING.y+1.1,RING.z,'A shard of the Great Glass')}
}
export function advance(w,step){school(w.s).step=step;placeShards(w);w.event('school',step)}
export function takeShard(w,k){
 const q=school(w.s);if(q.shards.includes(k))return;q.shards.push(k);w.fx('heal',w.p.eye,14);w.fx('chime',w.p.eye,0)
 if(q.shards.length>=3){advance(w,'ritual');w.record('You have all three shards. Return to the Great Glass after nightfall.')}else{placeShards(w);w.record('A shard of the Great Glass. '+(3-q.shards.length)+(q.shards.length===2?' is':' are')+' still missing.')}
}
const ghost=(w,id,name,x,z,hp)=>({id,name,role:'wraith',x,z,y:w.land.floor(x,z),home:{x,z},yaw:0,zone:0,hp,maxHP:hp,memory:[],trust:0,scared:0,task:'Drifting',seed:70+id.length*7+id.charCodeAt(id.length-1),action:'idle',start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,hunger:0,seat:-1,bites:0,meals:0,carry:null,tree:null,work:0,leg:0,summoned:true})
export function giveOrbs(w){
 if(w.loose.bodies.some(b=>b.spec.name==='orb'&&!b.gone))return
 for(let i=0;i<3;i++){const x=PRACTICE.x-1.4+i*1.4,z=PRACTICE.z+7.6,b=spawn(w,'orb:'+i,v(x,w.land.floor(x,z)+.3,z));b.moved=true}
}
const seated=w=>orbRings.filter(o=>w.loose.bodies.some(b=>b.spec.name==='orb'&&!b.gone&&b!==w.hold?.b&&hypot(b.c.x-o.x,b.c.z-o.z)<.62&&b.c.y<o.y+.8)).length
export function stepSchool(w,dt){
 const s=w.s;if(s.zone)return
 const q=school(s),t=s.time,p=w.p,mine=hypot(p.x-PRACTICE.x,p.z-PRACTICE.z)
 if(s.ice?.length&&s.ice[0].till<t-1)s.ice=s.ice.filter(i=>i.till>t)
 if(q.step==='fire'){
  const on=Object.values(q.lit).filter(x=>x>t).length;if(on!==q.on){if(on>(q.on||0)&&on<4)w.say(on+' of 4 braziers burning.',1.6);q.on=on}
  if(on===4){for(const k of [0,1,2,3])q.lit[k]=t+240;advance(w,'hands');giveOrbs(w);w.fx('heal',p.eye,12);w.record('Four fires at once. Corbin nods: your Ember now strikes harder. Three star orbs wait on the lawn.')}
 }else if(q.step==='hands'){
  if(mine<30&&w.number%40===0){giveOrbs(w);const n=seated(w);if(n!==q.set){if(n>(q.set||0)&&n<3)w.say(n+' of 3 orbs in place.',1.6);q.set=n}if(n===3){advance(w,'frost');w.fx('heal',p.eye,12);w.record('The orbs hum in their rings. Grasp now takes half the focus. Thane is waiting by the pond.')}}
 }else if(q.step==='frost'){
  if(s.frost&&(s.ice||[]).some(i=>i.till>t&&hypot(i.x-POND.x,i.z-POND.z)<POND.r)){advance(w,'shards');w.fx('heal',p.eye,12);w.record('The pond is ice. You have finished your lessons. Ask Ysolde about the broken Glass.')}
 }else if(q.step==='shards'&&!q.shards.includes('ring')&&q.woken!=='slain'){
  const d=hypot(p.x-RING.x,p.z-RING.z),h=hour(s),dark=h>20||h<5.4
  if(q.woken!=='up'&&dark&&d<9){q.woken='up';for(let i=0;i<3;i++){const a=i*TAU/3+1,g=ghost(w,'gleam'+i,'Hollow Light',RING.x+sin(a)*6.4,RING.z+cos(a)*6.4,62);g.ward=null;s.actors=s.actors.filter(x=>x.id!==g.id);s.actors.push(g);w.folk.push(g);w.fx('ice',v(g.x,g.y+1,g.z),14)}w.fx('thunder',null);w.say('The stones wake. Three pale lights turn towards you.',3)}
  if(q.woken==='up'){const live=w.folk.filter(a=>a.id.startsWith('gleam')&&a.hp>0);if(!live.length){q.woken='slain';clear(w,'gleam');placeShards(w);w.record('The lights go out one by one. Something shines on the middle stone.')}else if(d>46||!dark){q.woken=null;clear(w,'gleam')}}
 }
 duelStep(w,q,dt)
}
const clear=(w,id)=>{w.s.actors=w.s.actors.filter(a=>!a.id.startsWith(id));w.folk=w.folk.filter(a=>!a.id.startsWith(id))}
// ------------------------------------------------------------- the Pale Magister
export const PALE=340
const room=w=>w.town.rooms.find(o=>o.type==='school')
const inside=(w,x,z)=>v(x,0,z).applyMatrix4(room(w).mat)
export function startDuel(w){
 const q=school(w.s),c=inside(w,0,-4.2);if(hour(w.s)<21&&hour(w.s)>5)setHour(w.s,23.6);advance(w,'duel');q.pale=true
 clear(w,'pale');const a=ghost(w,'pale','The Pale Magister',c.x,c.z,PALE);a.y=room(w).floor;a.yaw=room(w).door?PI:0;Object.assign(a,{ward:'blade',act:'rise',actAt:w.s.time,next:w.s.time+3,wardAt:w.s.time+7});w.s.actors.push(a);w.folk.push(a)
 w.fx('thunder',null);w.fx('ice',v(c.x,a.y+1.2,c.z),30);shake(w,.7);w.record('The Glass takes the shards, and something behind it takes a breath.')
}
function duelStep(w,q){
 const a=w.folk.find(a=>a.id==='pale'),o=room(w);if(!o)return
 if(q.step!=='duel')return
 // Beaten, or gone: he waits in the Glass until you come back.
 if(!a||hypot(w.p.x-o.mid.x,w.p.z-o.mid.z)>30){clear(w,'pale');q.pale=false;advance(w,'ritual');w.say('The Glass goes dark again. It will keep.',2.6)}
}
const wards=['fire','storm','blade']
// Returns what is left of a blow after his ward, or null when it is swallowed.
export function throughWard(w,a,hurt,why){
 const t=w.s.time;if(a.act==='kneel')return null
 if(why==='frost'){if(a.ward){a.ward=null;a.wardAt=t+4.2;a.chill=t+4.2;w.fx('crack',v(a.x,a.y+1,a.z),14);w.say('His ward shatters!',1.6)}return hurt}
 const kind=['blade','blow','timber','slam'].includes(why)?'blade':why
 if(a.ward===kind){w.fx('block',v(a.x,a.y+1.1,a.z),5);if((a.told||0)<t){a.told=t+3;w.say({fire:'The orange ward drinks your fire.',storm:'The violet ward swallows the lightning.',blade:'Your blade slides off the silver ward.'}[kind],1.7)}return null}
 return hurt*(a.chill>t?1.35:1)
}
export function kneel(w,a){
 a.hp=1;a.act='kneel';a.ward=null;a.action='kneel';a.actionLocked=false;clear(w,'mirror');school(w.s).pale=true;advance(w,'choice');w.fx('heal',v(a.x,a.y+1,a.z),24);shake(w,.5)
 w.bolts=w.bolts.filter(b=>b.owner==='player');w.record('The Pale Magister falls to his knees. Speak to him.')
}
export function paleMind(w,a,dt){
 const s=w.s,t=s.time,p=w.p,o=room(w),d=dist(a,p),foe=!s.safe&&p.hp>0,rage=a.hp<PALE*.6,last=a.hp<PALE*.33,slow=a.chill>t?.45:1,u=t-(a.actAt||0)
 a.speed=0;a.walked=true;a.gait=0;a.y=o.floor+.09+.05*sin(t*1.8);a.look=p.eye;a.route=[]
 if(a.act==='kneel'){a.y=o.floor;a.action='kneel';a.task='Beaten';a.yaw=turn(a.yaw,planar(a,p),dt*2);return}
 a.yaw=turn(a.yaw,planar(a,p),dt*5*slow)
 const go=(act)=>{a.act=act;a.actAt=t;a.done=0}
 // The ward changes: watch its colour.
 if(!a.ward&&t>a.wardAt||a.ward&&t>a.wardAt){const other=wards.filter(x=>x!==a.lastWard);a.ward=other[Math.random()*other.length|0];a.lastWard=a.ward;a.wardAt=t+(last?5:7);w.fx('chime',v(a.x,a.y+1,a.z),0)}
 a.action='idle';a.task='Watching you'
 if(a.act==='rise'){if(u>2)go('drift')}
 else if(a.act==='drift'){
  // He slides sideways and keeps his distance.
  const side=sin(t*.6+a.seed)>0?1:-1,b=v(p.x-a.x,0,p.z-a.z).normalize(),k=(d<3.6?-1.5:d>7?1.3:0)*dt*slow,m=1.25*side*dt*slow;w.space.move(a,b.x*k+b.z*m,b.z*k-b.x*m,.25)
  if(foe&&t>a.next){const r=Math.random();go(d<3.2&&r<.6?'blink':rage&&r<.34?'nova':last&&r<.6&&!w.folk.some(x=>x.id.startsWith('mirror'))&&t>(a.mirrorAt||0)?'mirror':'volley')}
 }else if(a.act==='volley'){
  a.action='cast';a.start=a.actAt;a.duration=2;a.task='Casting';const n=rage?4:3;if(a.done<n&&u*slow>.7+a.done*.28){const spread=(a.done-(n-1)/2)*.12,eye=v(a.x+sin(a.yaw)*.4,a.y+1.35,a.z+cos(a.yaw)*.4),aim=v(p.x,p.y+1,p.z).sub(eye).normalize(),x=aim.x*cos(spread)+aim.z*sin(spread),z=-aim.x*sin(spread)+aim.z*cos(spread);w.bolts.push({p:eye,vel:v(x,aim.y,z).multiplyScalar(rage?10.5:9),age:0,owner:a.id});w.fx('spell',eye);a.done++}
  if(u*slow>2){a.next=t+(rage?.9:1.5);go('drift')}
 }else if(a.act==='blink'){
  if(!a.done&&u>.25){a.done=1;w.fx('ice',v(a.x,a.y+1,a.z),16);let best=null,far=0;for(const [x,z] of [[0,-3.6],[-2.8,-1],[2.8,-1],[-2.8,3.6],[2.8,3.6],[0,5]]){const q=inside(w,x,z),e=hypot(q.x-p.x,q.z-p.z);if(e>far&&e<9){far=e;best=q}}if(best){a.x=best.x;a.z=best.z}w.fx('ice',v(a.x,a.y+1,a.z),16);w.fx('gale',v(a.x,a.y,a.z),0)}
  if(u>.7){a.next=t+.5;go('drift')}
 }else if(a.act==='nova'){
  // A ring of cold runs over the floor. Jump it, or stand behind a pillar.
  a.action='cast';a.start=a.actAt;a.duration=2.4;a.task='Drawing in the cold';a.nova=u>1.1?(u-1.1)*6.4:0;if(!a.told2){a.told2=true;w.say('He draws in the cold. Jump the ring!',2.2)}
  if(u<1.1&&w.number%8===0)w.fx('ice',v(a.x+sin(t*9)*1.2,a.y+.4,a.z+cos(t*9)*1.2),2)
  if(a.nova){if(w.number%2===0)for(let i=0;i<5;i++){const e=Math.random()*TAU;w.fx('ice',v(a.x+sin(e)*a.nova,a.y+.12,a.z+cos(e)*a.nova),1)}if(!a.done&&abs(d-a.nova)<.5&&foe){a.done=1;if(!(p.air&&p.y-o.floor>.3)&&w.space.line(v(a.x,a.y+.9,a.z),v(p.x,p.y+.9,p.z),.05))w.hitPlayer(24,{id:a.id,x:a.x,z:a.z})}}
  if(u>2.5){a.nova=0;a.next=t+1.1;go('drift')}
 }else if(a.act==='mirror'){
  if(!a.done&&u>.6){a.done=1;a.mirrorAt=t+22;for(let i=0;i<2;i++){const e=planar(p,a)+(i?1.7:-1.7),m=ghost(w,'mirror'+i,'A reflection',p.x+sin(e)*3.2,p.z+cos(e)*3.2,16);if(!w.space.free(m.x,m.z,.3))Object.assign(m,(q=>({x:q.x,z:q.z}))(inside(w,i?2.6:-2.6,1)));m.y=o.floor;m.nextStrike=t+1.6+i;s.actors.push(m);w.folk.push(m);w.fx('ice',v(m.x,m.y+1,m.z),12)}w.say('Two of them are only light.',1.8)}
  if(u>1.2){a.next=t+1;go('drift')}
 }
}
export function endSchool(w,how){
 const q=school(w.s),a=w.folk.find(a=>a.id==='pale'),s=w.s;q.end=how;q.pale=false;if(a){w.fx(how==='freed'?'heal':'ice',v(a.x,a.y+1,a.z),36);w.fx('bell',v(a.x,a.y+2,a.z),0)}clear(w,'pale');clear(w,'mirror');advance(w,'done')
 for(const id of ['ysolde','corbin','thane','ansel','nia','osric','fen']){const b=s.actors.find(b=>b.id===id);if(b){remember(b,how==='freed'?'You mended the Glass and let the old Magister go.':'You mended the Glass and bound the old Magister in it.');b.trust=clamp(b.trust+(how==='freed'?3:1),-5,5)}}
 w.news?.(how==='freed'?'mended the Great Glass and freed the Pale Magister':'mended the Great Glass and bound the Pale Magister')
 w.record(how==='freed'?'He thanks you, and is gone like breath off a window. Your spells cost a quarter less focus.':'The Glass closes over him. Your fire, lightning and frost strike a quarter harder.')
}
