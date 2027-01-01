import {v,at,add,sub,scale,mix,sin,cos,abs,min,max,hypot,clamp,lerp,smooth,dist,planar,turn,angleDiff,atan2,PI,TAU,floor,Matrix4,Quaternion} from './core'
import {costOf,RAISE,CURSE} from './equipment'
import {gameHours,hoursDead,rotOf,growOf,skeleton,phase,PHASES} from './decay'
import {remember,hostile,interrupt} from './citizens'
import {corpseRay} from './grasp'
import {lose} from './things'
import {fallenPose} from './impact'
import {looks,buildBody,bodyAt,skinFor,bareRole,drawDead,drawLiving,naked,wornOf,RAG} from './body'
import {drawMending,stages} from './flesh'
import {strip} from './reclothe'
import {pose,animatedPose} from './motion'
import {species,frameOf} from './critters'
import {fowl} from './birds'
import {hurtBeast,make} from './fauna'
import {spot,settle,free,YARDS} from './mortal'
import {near,isChild,present,person,townOf} from './kin'
import {news,watchman} from './routine'
import {shake} from './combat'
import {rand} from './magic'
import {seekMind,wakeEmmet,wrongEmmet,reunited,fellBack} from './reckoning'
// Calling back the dead, in three ways.
//  thrall    rises as it lies, rotten or bare bone, and serves the caster
//  restless  rises the same way and serves nobody
//  life      rises whole, and takes up the life that was broken off
// What people make of it is up to them: s.raised keeps the record for later.
export const ways=[
 {id:'thrall',name:'Thrall',cost:46,hue:'#b98cff',tint:2,halo:8,what:'It rises as it is, and serves you.'},
 {id:'restless',name:'Restless',cost:30,hue:'#7ddf5a',tint:4,halo:10,what:'It rises as it is, and serves no one.'},
 {id:'life',name:'True life',cost:84,hue:'#ffe39a',tint:0,halo:12,what:'Healed, whole, and free.'}
]
export const wayOf=s=>ways[s.raise||0]
export const raiseCost=s=>costOf(s,RAISE)
// True life on an old body takes its time: the longer dead, the more there is to make.
const RISE=2.7,DIG=9.2,MOST=6,healTime=h=>{const r=rotOf(h);return r<=.12?0:5.5+6.5*min(1,r)},get=(s,id)=>s.actors.find(a=>a.id===id)
const says=(w,a,line,far=15)=>{if(!w.silent&&dist(w.p,a)<far)w.say((a.name||'')+(a.name?': ':'')+line,4.2)}
const chance=(a,b,k=0)=>{const x=sin((a.seed||1)*12.9898+(b.seed||1)*78.233+k*37.7+(a.name?.length||3))*43758.5453;return x-floor(x)}
// How deep the feet are, and how far along the grave the body is, on the way out.
const OUT=1.42
const depth=u=>-1.72+.04*smooth(.08,.26,u)+.28*smooth(.42,.56,u)+.53*smooth(.57,.7,u)+.4*smooth(.72,.83,u)+.47*smooth(.84,.95,u)
const along=u=>.12+.12*smooth(.56,.7,u)+(OUT-.24)*smooth(.74,.97,u)
// How far the earth has been thrown aside: 0 a whole mound, 1 an open grave.
export const opening=(w,g)=>{for(const q of Object.values(w.risings||{}))if(q.grave?.yard===g.yard&&q.grave.slot===g.slot){const u=(w.s.time-q.at)/DIG;return {open:smooth(.12,.62,u),shake:smooth(0,.05,u)*(1-smooth(.2,.62,u))}}return {open:1,shake:0}}
// Earth in the air, and the sounds of it.
function digging(w,q){
 const g=q.grave,u=(w.s.time-q.at)/DIG,y=w.land.floor(g.x,g.z),n=w.number
 const throw0=(x,z,k,out,up)=>{for(let i=0;i<k&&w.fxList.length<118;i++){const e=rand()*TAU;w.fxList.push({kind:'dirt',p:v(x+(rand()-.5)*.22,y+.12,z+(rand()-.5)*.22),v:v(out+(rand()-.5)*1.6+sin(e)*.5,up*(.5+rand()),(rand()-.5)*1.8),age:0,life:.5+.7*rand(),s:.025+.06*rand()})}}
 const once=(k,at0,f)=>{if(u>=at0&&!q[k]){q[k]=true;f()}}
 if(u<.62&&n%9===0)throw0(g.x+(rand()-.5)*.6,g.z+(rand()-.5)*1.5,2,0,1.1)
 once('a',.02,()=>{w.fx('rumble',v(g.x,y,g.z),0);shake(w,.35*clamp(1.2-dist(w.p,g)/14))})
 once('b',.1,()=>{throw0(g.x-.14,g.z+.2,20,0,3.4);w.fx('dig',v(g.x,y,g.z),0);w.fx('thump',v(g.x,y,g.z),0);shake(w,.3*clamp(1.2-dist(w.p,g)/14));w.hook.vibrate?.(30)})
 once('c',.2,()=>{throw0(g.x+.14,g.z+.2,20,0,3.2);w.fx('dig',v(g.x,y,g.z),0);w.fx('groan',v(g.x,y,g.z),0)})
 if(u>.3&&u<.57){const c=floor(u*54);if(c!==q.stroke){q.stroke=c;const s=c%2?1:-1;throw0(g.x+s*.32,g.z+.45,9,s*2.3,2);w.fx('dig',v(g.x,y,g.z),0)}}
 if(u>.46&&u<.86&&n%3===0)throw0(g.x+(rand()-.5)*.4,g.z+along(u),1,0,.5)
 once('d',.66,()=>{throw0(g.x,g.z+.4,14,0,1.6);w.fx('groan',v(g.x,y+1,g.z),0)})
 once('e',.8,()=>w.fx('step',v(g.x,y,g.z),0));once('f',.93,()=>w.fx('landfoot',v(g.x,y,g.z),0))
}
// ------------------------------------------------------------- who is meant
// A body in the open, a carcass, a shroud on its way to the grave, or a grave.
export function aimDead(w,far=14){
 const eye=w.p.eye,d=w.forward,s=w.s;let best=null,len=far
 const c=corpseRay(w,eye,d,far);if(c){const p=v(...c.a.fall.points[c.i]);if(w.space.line(eye,p,.01,null,true)){best={type:'corpse',a:c.a,pos:p,name:c.a.name,hours:hoursDead(w,c.a.fall.died??gameHours(s))};len=c.t}}
 const near0=(x,y,z,r)=>{const q=v(x-eye.x,y-eye.y,z-eye.z),t=q.dot(d);return t>.3&&t<len&&q.addScaledVector(d,-t).length()<r+.05*t?t:0}
 // The spell is not fussy: close to a body is good enough.
 if(!best)for(const a of w.folk){if(!a.fall||a.wrapped||a.hp>0||a.role==='wolf')continue;for(const i of [1,0,10,13]){const q=a.fall.points[i],t=near0(q[0],q[1]+.12,q[2],.62);if(t){len=t+.35;best={type:'corpse',a,pos:v(q[0],q[1],q[2]),name:a.name,hours:hoursDead(w,a.fall.died??gameHours(s))};break}}}
 for(const b of w.loose?.bodies||[]){if(!b.spec.carcass||b.gone)continue;const t=near0(b.c.x,b.c.y,b.c.z,max(.5,b.rad));if(t&&w.space.line(eye,b.c,.01,b.box,true)){len=t;best={type:'beast',b,pos:b.c.clone(),name:b.spec.title,hours:hoursDead(w,b.died??gameHours(s))}}}
 if(!s.zone){
  for(const q of s.burials||[]){const a=get(s,q.id);if(!a?.wrapped)continue;const g=w.land.floor(q.x,q.z),t=near0(q.x,(q.y??g)+.2,q.z,.75);if(t){len=t;best={type:'shroud',a,pos:v(q.x,(q.y??g)+.2,q.z),name:a.name,hours:a.fall?.died!=null?hoursDead(w,a.fall.died):6}}}
  for(const g of s.graves||[]){const a=get(s,g.id);if(!a||g.empty)continue;const k=spot(g.yard,g.slot),y=w.land.floor(k.x,k.z),t=near0(k.x,y+.25,k.z,.95)||near0(k.x,y+.6,k.z-1,.5);if(t){len=t;best={type:'grave',a,g,pos:v(k.x,y,k.z),name:a.name,hours:max(0,gameHours(s)-(a.diedAt??(g.day-1)*24+9))}}}
 }
 return best
}
export const deadFor=h=>h<20?'dead since today':h<44?'dead for a day':h>9000?'dead for '+Math.round(h/8766)+(h<13000?' year':' years'):'dead for '+Math.round(h/24)+' days'
export function aimLabel(w){
 if((w.deadAt||0)<w.s.time){w.deadAt=w.s.time+.14;w.deadAim=aimDead(w)}
 const t=w.deadAim,k=wayOf(w.s);return t?[t.name+' · '+(t.type==='grave'?'in the grave, ':'')+deadFor(t.hours)+' · '+k.name,'Raise']:[k.name+' · '+k.what,'Raise']
}
// ------------------------------------------------------------- the calling
const servants=w=>[...w.s.actors.filter(a=>a.hp>0&&a.undead?.kind==='thrall'),...(w.s.pack||[])]
export function castRaise(w){
 const s=w.s,p=w.p,k=wayOf(s),t=aimDead(w)
 if(!t){w.fx('swish',p.eye,0);return w.say('Look at someone dead, or at a grave.',2)}
 const cost=raiseCost(s);if(p.mana<cost)return w.say('You need '+cost+' focus for '+k.name+'.',2)
 if(k.id==='thrall'&&servants(w).length>=MOST)return w.say('You cannot hold more than '+MOST+' at once. Let one go first.',2.6)
 if(t.a&&k.id!=='life'&&isChild(s,t.a))return w.say('No. A child is called back to life, or left in peace.',3)
 const small=t.type==='beast'&&!species[t.b.spec.carcass]&&!fowl[t.b.spec.carcass];if(small)return w.say('There is nothing left to call.',2)
 p.mana-=cost;(w.raises??=[]).push({p:t.pos.clone(),kind:k.id,born:s.time,len:(t.type==='grave'?DIG*.72:RISE)+(k.id==='life'?healTime(t.hours)*(t.type==='beast'?.7:1):0),seed:rand()*9})
 w.fx('raise',t.pos,0);w.fx(k.id==='life'?'heal':'groan',t.pos,0);shake(w,t.type==='grave'?.5:.25);w.hook.vibrate?.(50)
 if(t.type==='beast')return raiseBeast(w,t,k)
 raisePerson(w,t,k)
}
export function raisePerson(w,t,k){
 const s=w.s,a=t.a,now=gameHours(s),grave=t.type==='grave',heal=k.id==='life'?healTime(t.hours):0
 const bones=a.fall&&!a.wrapped?fallenPose(a.fall).map(m=>m.clone()):null,where=a.fall&&!a.wrapped?{x:a.fall.points[0][0],z:a.fall.points[0][2]}:{x:t.pos.x,z:t.pos.z}
 // Out of the earth, out of the linen, out of every list of the dead.
 if(grave){s.graves=s.graves.filter(g=>g!==t.g);(s.opened??=[]).push({yard:t.g.yard,slot:t.g.slot,at:now});if(s.opened.length>12)s.opened.shift()}
 for(const q of s.burials||[])if(q.id===a.id)for(const b of s.actors)if(b.duty===a.id)free(b)
 s.burials=(s.burials||[]).filter(q=>q.id!==a.id)
 const mourners=s.actors.filter(b=>b!==a&&b.knows?.includes(a.id)).map(b=>b.id);for(const b of s.actors)if(b.knows)b.knows=b.knows.filter(id=>id!==a.id)
 if(w.hold?.a===a)w.hold=null
 const byYou=a.killer==='player',spotFree=(x,z)=>w.space.free(x,z,.27);let {x,z}=where;for(let i=0;i<12&&!spotFree(x,z);i++){x=where.x+sin(i*2.4)*(.4+.12*i);z=where.z+cos(i*2.4)*(.4+.12*i)}
 Object.assign(a,{fall:null,buried:false,wrapped:false,asleep:false,laid:false,injury:null,bandagedUntil:0,cursed:0,burning:0,lit:null,chill:0,scared:0,fearOf:null,shelter:null,duty:null,errand:null,gust:null,chat:null,x,z,y:w.land.floor(x,z),zone:s.zone,route:[],action:'idle',actionLocked:false,seat:-1,carry:null,dish:null,work:0,tree:null,stuck:0,perch:0,gait:0,speed:0,reunion:null,killer:null})
 if(k.id==='life')Object.assign(a,{undead:null,hp:a.maxHP||100,hunger:60,grief:0,returned:{at:now,hours:t.hours,grave,byYou,told:mourners,met:[]}}),strip(w,a,t.hours,grave)
 else{const h=max(t.hours,0);Object.assign(a,{returned:null,hp:k.id==='thrall'?120:95,maxHP:100,undead:{kind:k.id,hours:h,rot:rotOf(h),grow:0,since:now}})}
 if(!w.folk.includes(a))w.folk.push(a)
 // Whoever lies in the earth has to dig, and stands at the foot of the grave when
 // it is done, with the back to the stone.
 if(grave){a.x=t.pos.x;a.z=t.pos.z+OUT;a.yaw=0;a.y=w.land.floor(a.x,a.z)}
 ;(w.risings??={})[a.id]={at:s.time,bones,grave:grave?{yard:t.g.yard,slot:t.g.slot,x:t.pos.x,z:t.pos.z}:null,kind:k.id,heal,rot:rotOf(t.hours),grow:0,hours:t.hours};a.risen=s.time+(grave?DIG:heal?0:RISE)+heal
 if(heal&&!grave)a.yaw=planar(a,w.p)
 if(a.id==='emmet'&&k.id!=='life')wrongEmmet(w,k.id)
 if(!s.zone)settle(w);record(w,a.id,a.name,k.id,t.hours);w.record(k.id==='life'?a.name+' draws breath again.':a.name+(k.id==='thrall'?' rises, and waits for your word.':' rises, and there is no one behind the eyes.'))
}
const record=(w,id,name,kind,hours)=>{const l=w.s.raised??=[];l.push({id,name,kind,hours:Math.round(hours),day:(w.s.day||0)+1});if(l.length>60)l.shift();w.event('raised',id+':'+kind)}
// Thralls and the restless fall again as what they were.
export const fellAgain=(w,a)=>{const u=a.undead;if(!u)return;if(a.fall)a.fall.died=gameHours(w.s)-u.hours;a.diedAt=gameHours(w.s)-u.hours;a.undead=null;w.fx('groan',a,0);fellBack(w,a)}
export function letGo(w,a){const u=a.undead;if(!u)return;w.damage(a,999,'curse',false,v(a.x,a.y+1.1,a.z),v(0,0,.3));w.record(a.name+' is at rest.')}
// ------------------------------------------------------------- the minds of the raised
const alive=(w,b)=>b.hp>0&&!b.undead&&!b.asleep
export function undeadMind(w,a,dt,{motion,begin,defend}){
 const s=w.s,t=s.time,p=w.p,u=a.undead;a.speed=0;a.walked=false;a.look=null;a.scared=0
 if(a.actionLocked)return false
 a.action='idle'
 if(u.seek&&seekMind(w,a,dt,motion))return true
 const strike=(o,reach)=>{
  const d=dist(a,o);if(d>reach){motion(w,a,dt,o,u.kind==='thrall'?'Attacking '+(o.name||species[o.kind]?.name||'the enemy'):'Shambling towards the living',reach-.15,u.kind==='thrall'?3.3:1.25+.5*(1-min(1,u.rot)));a.alarm=t;return}
  a.yaw=turn(a.yaw,planar(a,o),dt*6);a.task='Attacking';if(t>(a.nextStrike||0)){begin(w,a,'strike',u.kind==='thrall'?1.05:1.5,v(o.x,(o.y||a.y)+1.05,o.z),{id:o===p?'player':o.id,beast:!!o.kind});a.nextStrike=t+(u.kind==='thrall'?1.5:2.1)}
 }
 if(u.kind==='thrall'){
  const post=u.post,mid=post||p,far=15
  let foe=null,best=far;for(const b of w.folk)if(b!==a&&b.hp>0&&(hostile(w,b)&&b.act!=='kneel'||b.hunts===a.id)&&dist(b,mid)<far&&dist(a,b)<best){best=dist(a,b);foe=b}
  for(const b of w.beasts||[])if(b.hp>0&&!(b.undead?.kind==='thrall')&&(b.state==='attack'||b.undead||b.kind==='hrim'&&b.act!=='sleep')&&hypot(b.x-mid.x,b.z-mid.z)<far&&hypot(a.x-b.x,a.z-b.z)<best){best=hypot(a.x-b.x,a.z-b.z);foe=b}
  if(foe&&!s.safe){strike(foe,foe.kind?1.3+(species[foe.kind]?.rx||.2):1.35);return true}
  if(post){if(dist(a,post)>.7)motion(w,a,dt,post,'Returning to its post',.4,1.5);else{a.yaw=turn(a.yaw,post.yaw||0,dt*2);a.task='Keeping watch'}return true}
  const all=servants(w),i=max(0,all.indexOf(a)),e=(p.walkYaw??p.yaw)+PI+(i-(all.length-1)/2)*.62,R=1.9+.35*(i%2),goal=v(p.x+sin(e)*R,0,p.z+cos(e)*R),d=dist(a,p)
  // Left far behind, it finds its own way through the dark.
  if(d>42&&!p.away){for(let j=0;j<10;j++){const q=e+(rand()-.5)*1.6,X=p.x+sin(q)*9,Z=p.z+cos(q)*9;if(w.space.free(X,Z,.3)&&w.land.floor(X,Z)>-.4){a.x=X;a.z=Z;a.route=[];break}}return true}
  if(dist(a,goal)>.8&&d>1.6||d>4)motion(w,a,dt,d>3?goal:goal,'Following you',.7,d>9?4.6:d>4?3.1:1.55);else{a.task='Waiting for your word';a.yaw=turn(a.yaw,planar(a,p),dt*2)}
  return true
 }
 // The restless know one thing: warmth.
 let prey=null,best=15;const can=o=>w.space.line(v(a.x,a.y+1.4,a.z),v(o.x,(o.y||0)+1.2,o.z),.03,null,true)
 if(!s.safe&&!p.away&&p.hp>0&&!(p.broom&&p.y-a.y>2)&&dist(a,p)<best&&(dist(a,p)<5||can(p))){prey=p;best=dist(a,p)}
 for(const b of w.folk)if(b!==a&&(alive(w,b)&&!isChild(s,b)&&b.role!=='wraith'||b.undead?.kind==='thrall')&&dist(a,b)<best&&(dist(a,b)<4||can(b))){prey=b;best=dist(a,b)}
 for(const b of w.beasts||[])if(b.hp>0&&!b.bird&&!b.undead&&species[b.kind]&&hypot(a.x-b.x,a.z-b.z)<min(best,7)){prey=b;best=hypot(a.x-b.x,a.z-b.z)}
 if((a.moan||0)<t){a.moan=t+5+7*rand();w.fx('groan',v(a.x,a.y+1.5,a.z),0)}
 if(prey){strike(prey,prey.kind?1.2+(species[prey.kind]?.rx||.2):1.3);return true}
 if(!u.to||dist(a,u.to)<1||t>(u.till||0)){const e=rand()*TAU,R=3+7*rand();u.to={x:a.x+sin(e)*R,z:a.z+cos(e)*R};u.till=t+13}
 motion(w,a,dt,u.to,'Wandering without aim',.8,.75);return true
}
// ------------------------------------------------------------- how the living take it
const joy=(b,a,k)=>[
 k==='child'?'“You came back. I told them. I told them you would.”':'“'+a.name+'? '+a.name+'! You are warm. You are warm!”',
 '“I had your cup still standing on the table. Oh, '+a.name+'.”','“Say something. Say anything. It is really you.”'][floor(chance(b,a,2)*3)]
const dread=(b,a,grave)=>grave?['“No. I threw the earth on you myself. Stay away from me!”','“That is '+a.name+'’s face. That is not '+a.name+'!”'][floor(chance(b,a,3)*2)]:['“You were dead. I saw you. You were dead!”','“Get back! What are you?”'][floor(chance(b,a,3)*2)]
const awe=(b,a)=>['“They say you were gone, '+a.name+'. I do not know what to say to that.”','“'+a.name+'. By the old bell. Sit down before I do.”','“So it is true. '+a.name+' is walking about.”'][floor(chance(b,a,4)*3)]
function meet(w,b,a){
 const s=w.s,t=s.time,q=a.returned,k=near(s,b,a);q.met.push(b.id)
 // Love pulls, the grave pushes, and everyone has a nature of their own.
 const fear=.3+(q.grave?.24:0)+min(.22,q.hours/24*.05)-(k>1?.42:0)-(isChild(s,b)?.14:0)+(chance(b,a)-.5)*.72-(b.trust||0)*.02,close=k>1
 const kind=reunited(b,a)?'joy':fear>.5?'fear':close||fear<.12&&(b.trust||0)>=0&&k?'joy':'awe';b.reunion={id:a.id,kind,till:t+(kind==='joy'?9:4.5),at:t};b.grief=0
 if(q.known&&!q.spread){q.spread=true;news(w,'called '+a.name+' back from the dead',kind==='fear'?-1:1,[b,a])}
 if(kind==='joy'){says(w,b,joy(b,a,isChild(s,b)?'child':0));remember(b,a.name+' came back to us, alive.');if(q.byYou0||q.known)b.trust=clamp((b.trust||0)+(close?4:1),-5,5);if(q.known)remember(b,'You gave '+a.name+' back to me.');a.reunion={id:b.id,kind:'joy',till:t+8,at:t}}
 else if(kind==='fear'){says(w,b,dread(b,a,q.grave));b.scared=t+9;b.fearOf=a.id;remember(b,'I saw '+a.name+' walk, who was dead.');b.uneasy={id:a.id,until:gameHours(s)+(close?5:16)};if(q.known)b.trust=clamp((b.trust||0)-1,-5,5)}
 else{says(w,b,awe(b,a));remember(b,a.name+' is alive again. Nobody can explain it.')}
 w.event('reunion',b.id+':'+kind+':'+a.id)
}
export function reunion(w,b,dt,motion){
 const q=b.reunion,t=w.s.time;if(!q)return false
 const a=w.folk.find(a=>a.id===q.id&&a.hp>0);if(!a||t>q.till||b.actionLocked){b.reunion=null;return false}
 if(q.kind==='fear')return false
 if(q.kind==='awe'){b.speed=0;b.action='idle';b.task='Staring at '+a.name;b.look=v(a.x,a.y+1.5,a.z);b.yaw=turn(b.yaw,planar(b,a),dt*4);return true}
 b.look=v(a.x,a.y+1.5,a.z);const d=dist(a,b)
 if(d>.66){const lead=b.id<a.id||a.reunion?.id!==b.id||a.actionLocked;if(lead||d>1.6)motion(w,b,dt,a,'Running to '+a.name,.6,d>2?3.4:1.4);else{b.action='idle';b.yaw=turn(b.yaw,planar(b,a),dt*5)}if(d>1)q.till=max(q.till,t+5);if(t-q.at>25)b.reunion=null;return true}
 b.yaw=turn(b.yaw,planar(b,a),dt*6);b.action='embrace';b.task='Holding '+a.name;return true
}
// The one who came back. Most are grateful, some are lost, and some were at peace.
function wakeUp(w,a){
 const s=w.s,q=a.returned,here=dist(w.p,a)<16;q.woke=true;if(!here)return
 if(a.eased){a.trust=-5;q.known=true;q.weary=true;remember(a,'I asked you to let me go, and you called me back again.');says(w,a,'“No. No! You promised me.”');w.event('woke',a.id);return}
 if(a.id==='emmet'&&!q.byYou){q.known=true;remember(a,'You called me back from the dead.');wakeEmmet(w,a);w.event('woke',a.id);return}
 q.known=true;const n=chance(a,{seed:q.hours,name:'x'},7);a.look=w.p.eye
 if(q.byYou){a.trust=-4;a.scared=s.time+10;remember(a,'You killed me, and then you called me back.');says(w,a,'“You. It was you. Keep away from me!”')}
 else if(n<.64){a.trust=clamp((a.trust||0)+4,-5,5);remember(a,'You called me back from the dead.');says(w,a,q.grave?'“It was so dark. And then I heard you. Thank you. Thank you.”':['“I was cold, and then I was not. That was you? Then I owe you everything.”','“Thank you. I do not know what else there is to say. Thank you.”'][n<.3?0:1]);s.gifts??={}}
 else if(n<.84){remember(a,'I was dead. I do not remember all of it.');a.trust=clamp((a.trust||0)+1,-5,5);says(w,a,'“How long was I …? Is it still autumn?”')}
 else{a.trust=clamp((a.trust||0)-1,-5,5);q.weary=!isChild(s,a);remember(a,'I was at rest, and you pulled me out of it.');says(w,a,'“I was at rest. Why would you do that?”')}
 w.event('woke',a.id)
}
// What is heard while a body is made anew.
function mending(w,id,q){
 const a=get(w.s,id);if(!a)return;const u=(w.s.time-q.at-(q.grave?DIG:0))/q.heal,c=v(a.x,a.y+1.7,a.z);if(u<0||u>1)return
 const once=(k,at0,cue,n=0)=>{if(u>=at0&&!q[k]){q[k]=true;w.fx(cue,c,n)}},g=stages(u,q.rot)
 if(g.beat>.3&&u<.97){const e=w.s.time*1.15,b=Math.floor(e-.1)+Math.floor(e-.31);if(b!==q.thud){q.thud=b;w.fx('heart',c,0)}}
 once('h1',.03,'raise');once('h2',.2,'squelch');once('h2b',.28,'squelch');once('h3',.37,'squelch');once('h4',.46,'squelch');once('h5',.62,'heal');once('h6',.93,'heal',12);once('h7',.985,'landfoot')
}
export function stepRaise(w){
 const s=w.s,t=s.time,now=gameHours(s)
 for(const [id,q] of Object.entries(w.risings||{})){if(q.grave)digging(w,q);if(q.heal)mending(w,id,q);if(t-q.at>(q.grave?DIG:q.heal?0:RISE)+(q.heal||0)+.3)delete w.risings[id]}
 if(w.number%18)return
 if(s.opened?.length&&s.opened.some(o=>now-o.at>=30)){s.opened=s.opened.filter(o=>now-o.at<30);if(!s.zone)settle(w)}
 for(const a of w.folk){
  if(a.hp<=0||a.risen>t)continue
  const q=a.returned;if(q){
   if(!q.woke)wakeUp(w,a);if(now-q.at>240&&!q.weary){a.returned=null;continue}
   if(!w.p.away)for(const b of w.folk){
    if(b===a||b.hp<=0||!person(b)||b.duty||b.reunion||q.met.includes(b.id)||b.risen>t||b.actionLocked)continue
    // Only those who had known of it, or who are kin, have reason to wonder.
    if(!q.told.includes(b.id)&&near(s,b,a)<2)continue
    const d=dist(a,b);if(d<(near(s,a,b)>1?17:9)&&(d<2.4||abs(angleDiff(planar(b,a),b.yaw))<1.4)&&w.space.line(v(b.x,b.y+1.5,b.z),v(a.x,a.y+1.4,a.z),.03,null,true))meet(w,b,a)
   }
  }
  // People do not get used to the walking dead.
  if(a.undead&&!s.zone)for(const b of w.folk){
   if(!person(b)||b.hp<=0||watchman(b)||b.scared>t+2)continue
   const d=dist(a,b);if(d>10||!w.space.line(v(b.x,b.y+1.5,b.z),v(a.x,a.y+1.2,a.z),.03,null,true)||d>3&&abs(angleDiff(planar(b,a),b.yaw))>1.35)continue
   const first=!b.memory?.some(m=>m.startsWith('I saw the dead walk'));b.scared=t+6;b.fearOf=a.id;if(b.actionLocked||b.seat>=0)interrupt(w,b)
   if(first){remember(b,'I saw the dead walk.');const kin=near(s,b,a)>1,yours=a.undead.kind==='thrall'&&dist(w.p,a)<12;says(w,b,kin?'“'+a.name+'? What have they done to you?!”':['“The dead! The dead are walking!”','“Run! Do not let it touch you!”'][floor(chance(b,a)*2)]);if(yours){b.trust=clamp((b.trust||0)-(kin?4:2),-5,5);remember(b,kin?'You made a slave of '+a.name+'.':'The dead obey you.');if(!a.undead.spread){a.undead.spread=true;news(w,'keeps '+a.name+' walking, dead as ever',-2,[b])}}}
  }
 }
}
// ------------------------------------------------------------- animals
function raiseBeast(w,t,k){
 const s=w.s,b=t.b,kind=b.spec.carcass,h=t.hours,q=species[kind]||fowl[kind],n=s.raisedCount=(s.raisedCount||0)+1,x=b.c.x,z=b.c.z
 for(const id of Object.keys(s.killed||{}))if(b.beastId===id)delete s.killed[id]
 lose(w,b);const o=make(w,kind,x,z,'raised'+n,rand,{x,z,r:9});o.y=w.land.floor(x,z);o.air=0;o.yaw=rand()*TAU;o.risen=s.time+1.6;o.lie=1
 if(k.id!=='life'){o.undead={kind:k.id,hours:h,rot:rotOf(h),grow:0,n};o.hp=min(260,(q.hp||8)*(k.id==='thrall'?1.3:1));if(k.id==='thrall')(s.pack??=[]).push({n,kind,hours:h,size:o.size,hp:o.hp})}
 if(k.id==='life'&&species[kind]){const len=healTime(h)*.8;if(len){o.mended={at:s.time,len,rot:rotOf(h),grow:0};o.risen=s.time+len}}
 ;(w.beasts??=[]).push(o);record(w,'raised'+n,q.name,k.id,h);w.say(q.name+(k.id==='life'?' breathes again.':k.id==='thrall'?' rises, and is yours.':' rises. Keep your distance.'),2.4)
}
export function recallPack(w){
 // The animals that serve you come along, wherever you go.
 const s=w.s,p=w.p;for(const q of s.pack||[]){if(w.beasts.some(b=>b.undead?.n===q.n))continue;for(let i=0;i<10;i++){const e=rand()*TAU,x=p.x+sin(e)*7,z=p.z+cos(e)*7;if(!w.space.free(x,z,.4)||w.land.floor(x,z)<-.4)continue;const o=make(w,q.kind,x,z,'raised'+q.n,rand,{x,z,r:9});Object.assign(o,{size:q.size,hp:q.hp,air:0,y:w.land.floor(x,z),undead:{kind:'thrall',hours:q.hours,rot:rotOf(q.hours),grow:growOf(q.hours),n:q.n}});w.beasts.push(o);break}}
}
export const beastFell=(w,b,o)=>{if(b.undead){if(o)o.died=gameHours(w.s)-b.undead.hours;w.s.pack=(w.s.pack||[]).filter(q=>q.n!==b.undead.n)}else if(o)o.beastId=b.id}
export function raisedBeast(w,b,q,d,k,go){
 const t=w.s.time,p=w.p,u=b.undead,bite=q.bite||clamp((q.h||q.s)*7,2,14),speed=q.run||q.fly||3;b.fear=0;b.graze=0;b.lie=b.risen>t?1:0;b.state='alert';if(b.risen>t){b.speed=0;return}
 let foe=null,best=u.kind==='thrall'?13:15;const mid=u.kind==='thrall'?p:b,look=(o,D)=>{if(D<best){best=D;foe=o}}
 for(const a of w.folk)if(a.hp>0&&(u.kind==='thrall'?hostile(w,a):!isChild(w.s,a)&&a.role!=='wraith'&&a.undead?.kind!=='restless')&&hypot(a.x-mid.x,a.z-mid.z)<13)look(a,hypot(a.x-b.x,a.z-b.z))
 for(const o of w.beasts)if(o!==b&&o.hp>0&&(u.kind==='thrall'?o.state==='attack'||o.undead?.kind==='restless'||o.kind==='hrim'&&o.act!=='sleep':o.undead?.kind!=='restless'&&!o.bird&&species[o.kind]&&hypot(o.x-b.x,o.z-b.z)<8)&&hypot(o.x-mid.x,o.z-mid.z)<13)look(o,hypot(o.x-b.x,o.z-b.z))
 if(u.kind==='restless'&&!w.s.safe&&p.hp>0&&d<best&&!(p.broom&&p.y-b.y>2)){best=d;foe=p}
 if(foe&&!(u.kind==='thrall'&&w.s.safe)){
  const face=atan2(foe.x-b.x,foe.z-b.z),reach=.85+(q.rx||.15)*1.3;b.state='attack2'
  if(best>reach)go(w,b,face+((b.block||0)>.3?1.1:0),speed*(u.kind==='thrall'?.85:.5),k,5);else{go(w,b,face,.15,k,7);if((b.bitten||0)<t){b.bitten=t+1.25;b.lunge=t;if(foe===p)w.hitPlayer(Math.round(bite),{id:b.id,x:b.x,z:b.z});else if(foe.kind)hurtBeast(w,foe,Math.round(bite*1.3),'bite',v(sin(b.yaw),0,cos(b.yaw)));else w.damage(foe,Math.round(bite*1.2),'bite',false,v(foe.x,foe.y+.8,foe.z),v(sin(b.yaw),0,cos(b.yaw)),b)}}
 }else if(u.kind==='thrall'){
  const i=(w.s.pack||[]).findIndex(q=>q.n===u.n),e=(p.walkYaw??p.yaw)+PI+(i%2?1:-1)*(.75+.3*i),X=p.x+sin(e)*2.6,Z=p.z+cos(e)*2.6,D=hypot(X-b.x,Z-b.z)
  if(d>46){b.x=p.x+sin(e)*9;b.z=p.z+cos(e)*9;b.y=w.land.floor(b.x,b.z)}else if(D>1.1)go(w,b,atan2(X-b.x,Z-b.z)+((b.block||0)>.3?1.2:0),clamp(D*.9,q.walk||.6,speed*.95),k,5);else{b.speed*=.86;b.yaw=turn(b.yaw,p.yaw,k*1.6)}
 }else{if(t>(b.until||0)){b.go=rand()*TAU;b.until=t+3+5*rand()}go(w,b,b.go,(q.walk||.5)*.7,k,1.6)}
}
// ------------------------------------------------------------- the picture
const P=v(),Q=new Quaternion(),S=v(),P2=v(),Q2=new Quaternion(),S2=v()
const between=(a,b,f)=>{a.decompose(P,Q,S);b.decompose(P2,Q2,S2);return new Matrix4().compose(P.clone().lerp(P2,f),Q.clone().slerp(Q2,f),S.clone().lerp(S2,f))}
// A body that is being made anew: lifted, mended from the heart outwards, set down.
export function drawMended(w,r,a,q,u,t,ground,c,d){
 const near=d<16*r.p.detail?1:0,build=(looks[a.role]||looks.mason).build,up=smooth(0,.16,u)*(1-smooth(.88,.985,u)),y=a.y+.46*up+.02*sin(t*1.3)*up
 const air=pose({...a,y,action:'ascend',actionLocked:false,gait:0,run:0,speed:0,look:null,infant:false},t,()=>y).bones,stand=u>.86||!q.bones&&u<.13?pose({...a,look:null},t,ground).bones:null
 let bones=stand?air.map((m,i)=>between(m,stand[i],u<.5?1-smooth(0,.12,u):smooth(.88,.99,u))):air
 if(q.bones&&u<.24)bones=bones.map((m,i)=>q.bones[i]?between(q.bones[i],m,smooth(0,1,clamp(u/.17*1.25-(i>8&&i<15?.25:i>2&&i<9?.16:0)))):m)
 const skin=skinFor(a,bones,build),s=looks[a.role]||looks.mason,role=bareRole(a),light=1.05+.12*up,wear=max(.0,q.rot)
 drawMending(r,s,a.role,skin,c,t,u,q.rot,{
  bones:(k,f)=>{const old=q.grow>.45&&k<.5;if(q.rot>.3)r.draw(skeleton(build,old),skin,c,1.9,1,true,lerp(1.04,1.22,k),false,f>-.1?[0,3,f-.16,1,0]:0)},
  old:f=>r.draw(naked(a.role,near),skin,c,1.9,1,true,light,false,[q.rot,3,f,1,0]),
  naked:(f,h)=>r.draw(naked(a.role,near),skin,c,1.9,1,f>.6,light,false,[0,1,f,h,(a.dirt||0)*.6*smooth(.8,1.1,f)]),
  cloth:o=>r.draw(buildBody(role,near),skin,c,1.9,1,true,light,false,[smooth(.5,1.05,q.rot)*(1-smooth(.4,.66,u)),2,lerp(min(1.6,wornOf(q.rot,q.grow,q.hours)),RAG,smooth(.05,.6,u)),o*smooth(.04,.16,u)*1.05,1])
 })
 if(d<20){const e=v(a.x,y+1.3,a.z),g=stages(u,q.rot),k=smooth(.02,.12,u)*(1-smooth(.9,1,u));r.puff(e.x,e.y,e.z,.8,0,0,0,0,.16*k,9)
  // Sparks of light run along the wave.
  for(let i=0;i<9;i++){const f=(t*.55+i*.37)%1,b=[1,1,4,7,10,13,2,0,1][i],m=bones[b].elements;r.puff(m[12]+.16*sin(t*2+i*2),m[13]+.3*f-.05,m[14]+.16*cos(t*2.3+i),.028,0,0,0,0,k*(1-f)*.8,9)}}
 return true
}
// Draws the risen, and everybody while they rise. True when it has drawn them.
export function drawRisen(w,r,a,t,ground){
 const q=w.risings?.[a.id],u=a.undead;if(!q&&!u)return false
 const c=v(a.x,a.y+1,a.z),d=max(1,c.distanceTo(r.cam.position)-(r.stand||0));if(d>(r.p.detail<.6?38:57)||!r.visible(c,2.5)&&(!r.map||!r.visible(c,2.5,r.shadowView.planes)))return true
 const u0=q?.grave?clamp((t-q.at)/DIG):1,climbing=u0<1,sink=climbing?depth(u0):0
 // The heavy work of True life happens in the air.
 const m0=q?.heal?(t-q.at-(q.grave?DIG:0))/q.heal:2
 if(q?.heal&&!climbing&&m0<1)return drawMended(w,r,a,q,m0,t,ground,c,d)
 const posed=climbing?pose({...a,undead:null,action:'unearth',start:q.at,duration:DIG,sink,y:w.land.floor(q.grave.x,q.grave.z)+sink,z:q.grave.z+along(u0),yaw:0,gait:0,look:null},t,ground):d<14&&!q?animatedPose(a,t,ground):pose(a,t,ground);let bones=posed.bones;const f=q&&!q.grave?clamp((t-q.at)/RISE):1
 if(f<1){
  // The chest is lifted first, as on a string. The feet find the ground last.
  const k=smooth(.1,1,f)
  if(q.bones)bones=bones.map((m,i)=>q.bones[i]?between(q.bones[i],m,smooth(0,1,clamp(k*1.35-(i>8&&i<15?.35:i>2&&i<9?.22:0)))):m);else{const up=at(v(0,-1.75*(1-smooth(0,.92,f)),0));bones=bones.map(m=>new Matrix4().multiplyMatrices(up,m))}
  bones=bones.map((m,i)=>i>2?m:new Matrix4().multiplyMatrices(at(v(0,.02*sin(t*37+i)*(1-f),0)),m))
 }
 const build=(looks[a.role]||looks.mason).build,skin=skinFor(a,bones,build),rot=u?u.rot:0,tone=(a.flash>t?1.7:1)*(u?.9:1)*(climbing?lerp(1.45,1,smooth(.5,.8,u0)):1)
 const old=u||q?.heal&&climbing?u||q:null
 if(old)drawDead(r,{...a,garb:u?a.garb:null},skin,c,old.rot,old.grow,{near:d<12*r.p.detail?1:0,tone,radius:1.7,hours:u?u.hours:q.hours})
 else drawLiving(r,a,skin,c,d<9*r.p.detail?1:0,climbing?0:posed.hold,1.7,true,tone)
 if(f>=1)for(const i of posed.items)r.draw(i.mesh,i.matrix,c,2.1)
 if(u&&d<26&&f>.6&&u0>.5){const e=new Matrix4().multiplyMatrices(bones[2],at(v(0,.121,.09))).elements,k=u.kind==='thrall'?2:3;for(const s of [-1,1])r.puff(e[12]+s*.029*e[0],e[13]+s*.029*e[1],e[14]+s*.029*e[2],.055,0,k,0,0,.95,9)}
 return true
}
export function drawRaises(w,r){
 const t=w.s.time,l=w.raises,p0=w.p
 // What waits in the open hand: a few threads of light that will not lie still.
 if((p0.tool===RAISE||p0.tool===CURSE)&&!w.hold&&!p0.mount&&!w.cast&&(!p0.broom||p0.broom.eyes>.5||w.castHand)){
  const k=p0.tool===CURSE?{tint:4,halo:10}:wayOf(w.s),out=p0.view||p0.broom;if(!out){
   const q=p0.eye.clone().addScaledVector(w.forward,.62).add(v(cos(p0.yaw)*.235,-.17,-sin(p0.yaw)*.235)),f=1-.7*(p0.swing?smooth(.3,.6,(t-p0.swing.born)/p0.swing.length):0)
   for(let i=0;i<5;i++){const line=[],n=12;for(let j=0;j<=n;j++){const s=j/n,a=t*(2.6+.3*i)+i*TAU/5+s*3.4,e=.055*(1-.45*s)+.012*sin(t*5+i*2+s*6);line.push({x:q.x+cos(a)*e,y:q.y-.035+s*.15+.012*sin(t*3+i),z:q.z+sin(a)*e,w:.0125*(1-.6*s),a:f*sin(PI*min(1,s*1.1+.04))*.85})}r.ribbon(line,k.halo)}
   r.puff(q.x,q.y+.02,q.z,.13+.012*sin(t*7),0,k.tint,0,0,.42*f,9)
  }
 }
 if(l?.length){
  w.raises=l.filter(q=>t-q.born<(q.len||RISE)+.8)
  for(const q of w.raises){
   const k=ways.find(k=>k.id===q.kind),age=t-q.born,f=smooth(0,.35,age)*(1-smooth((q.len||RISE)-.4,(q.len||RISE)+.8,age))*(q.len>RISE?.55:1),g=w.land.floor(q.p.x,q.p.z)
   // Threads of light wind up out of the ground and close over the body.
   for(let i=0;i<11;i++){const a0=i*TAU/11+q.seed,line=[];for(let j=0;j<=14;j++){const s=j/14,h=s*(1.1+1.5*smooth(0,RISE,age)),a=a0+s*2.6+t*1.7,R=lerp(1.25,.25,smooth(0,1,s))*(1+.12*sin(t*5+i+s*6));line.push({x:q.p.x+cos(a)*R,y:g+.05+h,z:q.p.z+sin(a)*R,w:.02+.045*(1-s),a:f*(1-s)**.7*(.55+.45*sin(t*6-s*9+i))})}r.ribbon(line,k.halo)}
   for(let i=0;i<2;i++){const R=.5+((age*.8+i*.5)%1)*2.1,line=Array.from({length:29},(_,j)=>{const a=j/28*TAU;return {x:q.p.x+sin(a)*R,y:g+.09,z:q.p.z+cos(a)*R,w:.12,a:f*(1-(R-.5)/2.1)*.8}});r.ribbon(line,k.halo)}
   const o=sub(q.p,w.p.eye),hand=w.castHand&&w.p.view?w.castHand:w.p.eye.clone().addScaledVector(w.forward,.55).add(v(cos(w.p.yaw)*.25,-.24,-sin(w.p.yaw)*.25));if(age<1.3)for(let i=0;i<3;i++){const line=Array.from({length:13},(_,j)=>{const s=j/12;return {x:lerp(hand.x,q.p.x,s)+.18*sin(s*7+t*6+i*2)*sin(PI*s),y:lerp(hand.y,q.p.y+.2,s)+.55*sin(PI*s)+.12*cos(s*8+t*5+i),z:lerp(hand.z,q.p.z,s)+.18*cos(s*6-t*5+i*2)*sin(PI*s),w:.035,a:(1-smooth(.7,1.3,age))*smooth(0,.12,age-s*.25)}});r.ribbon(line,k.halo)}
   r.puff(q.p.x,g+.7,q.p.z,2.1,0,k.tint,0,0,.32*f,9)
  }
 }
 for(const b of w.beasts||[])if(b.undead&&b.risen<t){const F=species[b.kind]?frameOf(b.kind):null,h=F?b.y+(species[b.kind].h+species[b.kind].neck*.5):b.y+.3,L=F?species[b.kind].l*.5+species[b.kind].neck*.8+species[b.kind].head*.35:.1;if(hypot(b.x-r.cam.position.x,b.z-r.cam.position.z)<26)r.puff(b.x+sin(b.yaw)*L,h,b.z+cos(b.yaw)*L,.16,0,b.undead.kind==='thrall'?2:3,0,0,.6,9)}
}
export {spot as graveSpot}
