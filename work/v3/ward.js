import {v,at,dist,planar,turn,min,max,floor,sin,cos,hypot,atan2,lerp,smooth} from './core'
import {begin,interrupt,hostile,remember} from './citizens'
import {placesOf,getUp} from './homelife'
import {person} from './kin'
import {Mesh} from './mesh'
import {kinds} from './hospital'
// The Hospital of Saint Alder (hospital.js). Whoever is badly hurt goes there, lies down in a free bed, is
// examined, bandaged and given something to drink, and gets up again when well. Small wounds Rin still
// sees to in Bellwick.
// Who cannot walk any more (under GRAVE) lies where he is until two of the staff come with the stretcher.
//   a.patient={bed:place id,phase:'go'|'sit'|'lie'|'wait'|'lift'|'borne'|'set',t,seen,last,x,y,z,yaw,by:[ids]}   a.bier=patient id
export const SEVERE=62,GRAVE=36,STAFF=new Set(['physician','surgeon','nurse'])
export const hospital=w=>w.town.rooms.find(o=>o.type==='hospital'&&!o.fallen)||null
const KEEP=2
export const bedsOf=w=>{const o=hospital(w);if(!o)return [];const l=placesOf(w,o).list.filter(p=>p.kind==='bed');return l.slice(KEEP)}
const ill=(w,a)=>a.hp>0&&a.hp<SEVERE&&!a.patient&&!a.far&&!a.undead&&!a.fall&&!a.tumble&&!a.lifted&&!a.bound&&!a.tied&&!a.roped&&!a.law&&a.altar==null&&person(a)&&!hostile(w,a)&&a.role!=='captive'&&!(a.scared>w.s.time)&&!a.rite
const free=(w,c)=>STAFF.has(c.role)&&c.hp>SEVERE&&!c.bier&&!c.office&&!c.law&&!c.duty&&!c.riter&&!c.undead&&!c.fall&&!c.visit?.there
const letGo=(w,q)=>{for(const id of q?.by||[]){const c=w.s.actors.find(c=>c.id===id);if(c)c.bier=null}}
const leave=(w,a)=>{letGo(w,a.patient);a.lifted=0;if(a.abed)getUp(w,a);a.patient=null;a.inCare=false;a.route=[]}
export function stepWard(w){
 if(w.number%18||w.s.zone||w.s.deluge)return;const o=hospital(w);if(!o)return
 const staff=w.folk.some(a=>STAFF.has(a.role)&&a.hp>0)
 const beds=bedsOf(w),used=new Set(w.folk.filter(a=>a.patient).map(a=>a.patient.bed))
 if(staff)for(const a of w.folk)if(ill(w,a)&&dist(a,o.mid)<230&&!STAFF.has(a.role)){const b=beds.filter(p=>!used.has(p.id)&&!w.folk.some(q=>q.abed===p.id))[0];if(!b)break;used.add(b.id);interrupt(w,a);a.indoors=null;a.abed=null;a.patient={bed:b.id,phase:'go',t:w.s.time};if(a.hp<GRAVE&&dist(a,o.mid)>9&&!(a.size<.7)){const l=w.folk.filter(c=>free(w,c)).sort((x,y)=>dist(x,a)-dist(y,a)).slice(0,2);if(l.length===2){Object.assign(a.patient,{phase:'wait',x:a.x,z:a.z,y:w.land.floor(a.x,a.z),yaw:a.yaw,by:l.map(c=>c.id)});for(const c of l){if(c.abed)getUp(w,c);if(c.actionLocked||c.seat>=0||c.carry)interrupt(w,c);c.indoors=null;c.chore=null;c.visit=null;c.bier=a.id}}}w.event('admitted',a.id)}
}
// Comes before sleep and work. True while the hospital decides what the patient does.
export function wardMind(w,a,dt,walk){
 const q=a.patient;if(!q)return false;const t=w.s.time,p=bedsOf(w).find(p=>p.id===q.bed)
 if(!p||w.s.zone||a.scared>t||w.s.deluge||a.undead||a.fall){leave(w,a);return false}
 if(q.by)return borne(w,a,q,p,dt)
 if(q.phase==='go'){
  const e=p.edge||p,far=dist(a,e)
  if(!walk(w,a,dt,v(e.x,0,e.z),'Going to the hospital',.4,a.hp<35?.95:1.35)&&!(far<1.5&&t-(q.close??=t)>1.6)){if(t-q.t>260){a.x=e.x;a.z=e.z;a.y=w.land.floor(e.x,e.z)}return true}
  q.phase='sit';q.t=t;return true
 }
 a.speed=0;a.walked=false
 if(q.phase==='sit'){a.yaw=turn(a.yaw,planar(a,p)+Math.PI,dt*6);a.action='rest';a.task='Lying down';if(t-q.t>1.6){a.abed=p.id;a.lie=p;a.indoors=null;a.route=[];q.phase='lie';q.t=t}return true}
 a.abed=p.id;a.lie=p;a.x=p.x;a.z=p.z;a.y=w.land.floor(p.x,p.z);a.action='slumber';a.inCare=true
 a.task=q.nurse&&q.nurse>t-1?'Being treated in the hospital':'Resting in a hospital bed';a.hunger=max(0,(a.hunger||0)-dt*.2)
 // A bed and quiet do some of the work, those who tend him the rest.
 a.hp=min(100,a.hp+dt*(q.visits?.32:.1))
 if(a.hp>=97&&t-q.t>8&&!(q.nurse>t-.5)){remember(a,'They put me back on my feet at the hospital.');const n=w.folk.find(b=>STAFF.has(b.role)&&b.hp>0&&dist(a,b)<9);leave(w,a);if(!w.silent&&!w.p.away&&dist(a,w.p)<12)w.say(a.name+': “I can stand. '+(n?'Thank you, '+n.name+'.':'I can really stand.')+'”',3.4);w.event('discharged',a.id)}
 return true
}
// On the stretcher: he lies on it from the moment it is set down beside him until he is rolled into the bed.
function borne(w,a,q,p,dt){
 const t=w.s.time,l=q.by.map(id=>w.folk.find(c=>c.id===id&&c.hp>0&&c.bier===a.id)),since=t-q.t
 // The bearers are gone: he is set down and has to go on by himself.
 if(q.phase==='wait'&&a.hp>=89){leave(w,a);a.abed=null;a.lie=null;return true}
 if(l.some(c=>!c)||t-(q.since??=t)>(q.phase==='wait'?150:420)){letGo(w,q);a.abed=null;a.lie=null;a.y=w.land.floor(a.x,a.z);q.by=null;q.phase='go';q.t=t;return true}
 const ground=w.land.floor(q.x,q.z);a.speed=0;a.walked=false;a.action='slumber';a.abed='sky';a.inCare=true;a.hp=max(a.hp,min(20,a.hp+dt))
 if(q.phase==='wait'){a.task='Too badly hurt to walk';q.y=ground+.02;if(l.every(c=>c.beside)){q.phase='lift';q.t=t}}
 else if(q.phase==='lift'){a.task='Being laid on a stretcher';q.y=ground+.02+.66*smooth(1.6,2.9,since);if(since>3){q.phase='borne';q.t=t}}
 else if(q.phase==='borne'){
  const [f,b]=l,mx=(f.x+b.x)/2,mz=(f.z+b.z)/2,k=min(1,dt*9);q.x=lerp(q.x,mx,k);q.z=lerp(q.z,mz,k);if(hypot(f.x-b.x,f.z-b.z)>.6)q.yaw=turn(q.yaw,atan2(f.x-b.x,f.z-b.z),dt*5);q.y=lerp(q.y,w.land.floor(q.x,q.z)+.7+.012*sin(t*8),min(1,dt*8));a.task='Being carried to the hospital'
  if(f.beside==='bed'){q.phase='set';q.t=t;q.from={x:q.x,y:q.y,z:q.z,yaw:q.yaw}}
 }else{const u=smooth(0,2.2,since),o=q.from;a.task='Being laid in a bed';q.x=lerp(o.x,p.x,u);q.z=lerp(o.z,p.z,u);q.y=lerp(o.y,p.y-.05,u)+.22*sin(u*Math.PI);let d=p.yaw-o.yaw;while(d>Math.PI)d-=2*Math.PI;while(d<-Math.PI)d+=2*Math.PI;q.yaw=o.yaw+d*u;if(since>2.3){letGo(w,q);q.by=null;q.phase='lie';q.t=t;a.abed=p.id;a.lie=p;w.event('carried',a.id);return true}}
 a.x=q.x;a.z=q.z;a.y=w.land.floor(q.x,q.z);a.lie={x:q.x-sin(q.yaw)*.05,y:q.y+.12,z:q.z-cos(q.yaw)*.05,yaw:q.yaw};return true
}
// The two with the poles: one before, one behind.
export function bearerMind(w,a,dt,walk){
 if(!a.bier)return false;const b=w.folk.find(b=>b.id===a.bier),q=b?.patient;if(!q?.by?.includes(a.id)||a.scared>w.s.time){a.bier=null;a.beside=null;return false}
 const i=q.by.indexOf(a.id),e=i?-1:1,t=w.s.time,sx=sin(q.yaw),cz=cos(q.yaw),px=q.x+sx*1.25*e,pz=q.z+cz*1.25*e,stand=(task,act)=>{a.speed=0;a.walked=false;a.action=act;a.task=task;a.start=t-(t%2);a.duration=2}
 if(q.phase==='wait'){const near=hypot(a.x-px,a.z-pz)<.5;if(near||walk(w,a,dt,v(px,0,pz),'Running with the stretcher',.35,3)||a.stuck>.45&&hypot(a.x-px,a.z-pz)<1.5){a.beside='ground';a.yaw=turn(a.yaw,planar(a,b),dt*6);stand('Waiting beside '+b.name,'kneel')}return true}
 if(q.phase==='lift'){const d=hypot(a.x-px,a.z-pz);if(d>.05){const k=min(1,dt*3);a.x=lerp(a.x,px,k);a.z=lerp(a.z,pz,k);a.y=w.land.floor(a.x,a.z)}a.yaw=turn(a.yaw,t-q.t<1.6?planar(a,b):q.yaw,dt*6);stand('Laying '+b.name+' on the stretcher',t-q.t<1.6?'kneel':'bear');a.beside=null;return true}
 if(q.phase==='borne'){
  const p=bedsOf(w).find(p=>p.id===q.bed),g=p?.edge||p;if(!p)return true
  if(!i){if(walk(w,a,dt,v(g.x,0,g.z),'Carrying '+b.name+' to the hospital',.45,1.5,'bear')||a.stuck>.45&&dist(a,g)<1.8)a.beside='bed';return true}
  // The one behind walks in the steps of the one in front.
  const f=w.folk.find(c=>c.id===q.by[0]);if(!f)return true;const T=(f.inStep??[]);if(!T.length||hypot(T.at(-1)[0]-f.x,T.at(-1)[1]-f.z)>.12)T.push([f.x,f.z]);if(T.length>60)T.shift();Object.defineProperty(f,'inStep',{value:T,writable:true,configurable:true,enumerable:false})
  let n=T.length-1,len=0;while(n>0&&len<2.45){len+=hypot(T[n][0]-T[n-1][0],T[n][1]-T[n-1][1]);n--}let [x,z]=T[n];if(len<2.4){const d=hypot(a.x-f.x,a.z-f.z)||1;x=f.x+(a.x-f.x)/d*2.45;z=f.z+(a.z-f.z)/d*2.45}
  const d=hypot(x-a.x,z-a.z),m=min(d,dt*2.3);if(d>.02){a.x+=(x-a.x)/d*m;a.z+=(z-a.z)/d*m;a.y=w.land.floor(a.x,a.z)}a.speed=m/dt;a.walked=m/dt>.2;if(a.walked)a.stride=(a.stride||0)+m/.72;a.stepLength=.72;a.yaw=turn(a.yaw,atan2(f.x-a.x,f.z-a.z),dt*7);a.action='bear';a.task='Carrying '+b.name+' to the hospital';return true
 }
 a.yaw=turn(a.yaw,planar(a,b),dt*6);stand('Laying '+b.name+' in a bed',t-q.t<2?'bear':'idle');return true
}
let bier
export function drawWard(w,r){for(const a of w.folk){const q=a.patient;if(!q?.by||q.phase==='wait'&&!q.by.some(id=>w.folk.find(c=>c.id===id)?.beside))continue;if(!bier){bier=new Mesh();kinds.stretcher().draw(bier);bier.pack()}const set=q.phase==='set'?q.from:q,y=set.y-(q.phase==='wait'?0:.02);r.draw(bier,at(v(set.x,y-.02,set.z),set.yaw),v(set.x,y+.1,set.z),1.3,1)}}
// One visit at a bed: look, listen to the heart, wash and bandage, a cup to drink, and a line in the book.
const ROUND=[['examine','Examining',3.2],['mend','Bandaging',2.81],['dose','Giving medicine to',3],['write','Writing down the state of',2.6]]
export function staffMind(w,a,dt,walk){
 if(!STAFF.has(a.role)||w.s.zone||a.hp<SEVERE||a.office||a.law||a.duty)return false;const t=w.s.time
 let q=a.visit;if(q){const b=w.folk.find(b=>b.id===q.id);if(!b||b.hp<=0||!b.patient||b.patient.phase!=='lie'){a.visit=null;q=null}}
 if(!q){
  const l=w.folk.filter(b=>b!==a&&b.patient?.phase==='lie'&&(b.hp<96||!b.patient.visits)&&!w.folk.some(c=>c!==a&&c.visit?.id===b.id)&&!(b.patient.rest>t)).sort((x,y)=>x.hp-y.hp)[0]
  if(!l)return false;if(a.actionLocked||a.seat>=0||a.carry)interrupt(w,a);if(a.abed)getUp(w,a);a.indoors=null;q=a.visit={id:l.id,step:0,t:0};a.chore=null
 }
 const b=w.folk.find(b=>b.id===q.id),p=b.lie,e=p.edge||p
 if(!q.there){if(!walk(w,a,dt,v(e.x,0,e.z),'Hurrying to '+b.name+'’s bed',.45,2.2)&&!(dist(a,p)<1.9&&t-(q.close??=t)>1.6))return true;q.there=true;q.t=t}
 b.patient.nurse=t;a.yaw=turn(a.yaw,planar(a,p),dt*5);a.speed=0;a.walked=false
 const [act,word,len]=ROUND[q.step];if(act==='mend'){if(!q.begun){q.begun=true;begin(w,a,'mend',len,v(b.x,p.y+.35,b.z),{id:b.id});a.task='Bandaging '+b.name;return true}if(a.actionLocked)return true}
 else{a.task=word+' '+b.name;a.look=v(b.x,p.y+.3,b.z);a.action=act==='write'?'write':act==='dose'?'serve':'idle';a.start=t-(t-q.t)%len;a.duration=len;if(act==='dose'&&!q.drunk&&t-q.t>1.5){q.drunk=true;b.hp=min(100,b.hp+6);w.fx('bite',v(b.x,p.y+.3,b.z),0)}if(t-q.t<len)return true}
 q.step++;q.t=t;if(q.step>=ROUND.length){b.patient.visits=(b.patient.visits||0)+1;b.patient.rest=t+9;a.visit=null;a.action='idle';w.event('visited',b.id)}
 return true
}
void floor;void sin
