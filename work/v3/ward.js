import {v,dist,planar,turn,min,max,floor,sin} from './core'
import {begin,interrupt,hostile,remember} from './citizens'
import {placesOf,getUp} from './homelife'
import {person} from './kin'
// The Hospital of Saint Alder (hospital.js). Whoever is badly hurt goes there, lies down in a free bed, is
// examined, bandaged and given something to drink, and gets up again when well. Small wounds Rin still
// sees to in Bellwick.
//   a.ward={bed:place id,phase:'go'|'sit'|'lie',t,seen,last}
export const SEVERE=62,STAFF=new Set(['physician','surgeon','nurse'])
export const hospital=w=>w.town.rooms.find(o=>o.type==='hospital'&&!o.fallen)||null
const KEEP=2
export const bedsOf=w=>{const o=hospital(w);if(!o)return [];const l=placesOf(w,o).list.filter(p=>p.kind==='bed');return l.slice(KEEP)}
const ill=(w,a)=>a.hp>0&&a.hp<SEVERE&&!a.ward&&!a.far&&!a.undead&&!a.fall&&!a.tumble&&!a.lifted&&!a.bound&&!a.tied&&!a.roped&&!a.law&&a.altar==null&&person(a)&&!hostile(w,a)&&a.role!=='captive'&&!(a.scared>w.s.time)&&!a.rite
const leave=(w,a)=>{if(a.abed)getUp(w,a);a.ward=null;a.inCare=false;a.route=[]}
export function stepWard(w){
 if(w.number%18||w.s.zone||w.s.deluge)return;const o=hospital(w);if(!o)return
 const staff=w.folk.some(a=>STAFF.has(a.role)&&a.hp>0)
 const beds=bedsOf(w),used=new Set(w.folk.filter(a=>a.ward).map(a=>a.ward.bed))
 if(staff)for(const a of w.folk)if(ill(w,a)&&dist(a,o.mid)<230&&!STAFF.has(a.role)){const b=beds.filter(p=>!used.has(p.id)&&!w.folk.some(q=>q.abed===p.id))[0];if(!b)break;used.add(b.id);interrupt(w,a);a.indoors=null;a.abed=null;a.ward={bed:b.id,phase:'go',t:w.s.time};w.event('admitted',a.id)}
}
// Comes before sleep and work. True while the hospital decides what the patient does.
export function wardMind(w,a,dt,walk){
 const q=a.ward;if(!q)return false;const t=w.s.time,p=bedsOf(w).find(p=>p.id===q.bed)
 if(!p||w.s.zone||a.scared>t||w.s.deluge||a.undead||a.fall){leave(w,a);return false}
 if(q.phase==='go'){
  const e=p.edge||p,far=dist(a,e)
  if(!walk(w,a,dt,v(e.x,0,e.z),'Going to the hospital',.4,a.hp<35?.95:1.35)&&!(a.stuck>.6&&far<1.5)){if(t-q.t>260){a.x=e.x;a.z=e.z;a.y=w.land.floor(e.x,e.z)}return true}
  q.phase='sit';q.t=t;return true
 }
 a.speed=0;a.walked=false
 if(q.phase==='sit'){a.yaw=turn(a.yaw,planar(a,p)+Math.PI,dt*6);a.action='rest';a.task='Lying down';if(t-q.t>1.6){a.abed=p.id;a.lie=p;a.indoors=null;a.route=[];q.phase='lie';q.t=t}return true}
 a.abed=p.id;a.lie=p;a.x=p.x;a.z=p.z;a.y=w.land.floor(p.x,p.z);a.action='slumber';a.inCare=true
 a.task=q.nurse&&q.nurse>t-1?'Being treated in the hospital':'Resting in a hospital bed';a.hunger=max(0,(a.hunger||0)-dt*.2)
 // A bed and quiet do some of the work, those who tend him the rest.
 a.hp=min(100,a.hp+dt*(q.visits?.32:.1))
 if(a.hp>=97&&t-q.t>8){remember(a,'They put me back on my feet at the hospital.');const n=w.folk.find(b=>STAFF.has(b.role)&&b.hp>0&&dist(a,b)<9);leave(w,a);if(!w.silent&&!w.p.away&&dist(a,w.p)<12)w.say(a.name+': “I can stand. '+(n?'Thank you, '+n.name+'.':'I can really stand.')+'”',3.4);w.event('discharged',a.id)}
 return true
}
// One visit at a bed: look, listen to the heart, wash and bandage, a cup to drink, and a line in the book.
const ROUND=[['examine','Examining',3.2],['mend','Bandaging',2.81],['dose','Giving medicine to',3],['write','Writing down the state of',2.6]]
export function staffMind(w,a,dt,walk){
 if(!STAFF.has(a.role)||w.s.zone||a.hp<SEVERE||a.office||a.law||a.duty)return false;const t=w.s.time
 let q=a.visit;if(q){const b=w.folk.find(b=>b.id===q.id);if(!b||b.hp<=0||!b.ward||b.ward.phase!=='lie'){a.visit=null;q=null}}
 if(!q){
  const l=w.folk.filter(b=>b!==a&&b.ward?.phase==='lie'&&b.hp<96&&!w.folk.some(c=>c!==a&&c.visit?.id===b.id)&&!(b.ward.rest>t)).sort((x,y)=>x.hp-y.hp)[0]
  if(!l)return false;if(a.actionLocked||a.seat>=0||a.carry)interrupt(w,a);if(a.abed)getUp(w,a);a.indoors=null;q=a.visit={id:l.id,step:0,t:0};a.chore=null
 }
 const b=w.folk.find(b=>b.id===q.id),p=b.lie,e=p.edge||p
 if(!q.there){if(!walk(w,a,dt,v(e.x,0,e.z),'Hurrying to '+b.name+'’s bed',.45,2.2)&&!(a.stuck>.6&&dist(a,p)<1.9))return true;q.there=true;q.t=t}
 b.ward.nurse=t;a.yaw=turn(a.yaw,planar(a,p),dt*5);a.speed=0;a.walked=false
 const [act,word,len]=ROUND[q.step];if(act==='mend'){if(!q.begun){q.begun=true;begin(w,a,'mend',len,v(b.x,p.y+.35,b.z),{id:b.id});a.task='Bandaging '+b.name;return true}if(a.actionLocked)return true}
 else{a.task=word+' '+b.name;a.look=v(b.x,p.y+.3,b.z);a.action=act==='write'?'write':act==='dose'?'serve':'idle';a.start=t-(t-q.t)%len;a.duration=len;if(act==='dose'&&!q.drunk&&t-q.t>1.5){q.drunk=true;b.hp=min(100,b.hp+6);w.fx('bite',v(b.x,p.y+.3,b.z),0)}if(t-q.t<len)return true}
 q.step++;q.t=t;if(q.step>=ROUND.length){b.ward.visits=(b.ward.visits||0)+1;b.ward.rest=t+9;a.visit=null;a.action='idle';w.event('visited',b.id)}
 return true
}
void floor;void sin
