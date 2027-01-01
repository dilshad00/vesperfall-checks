import {v,at,dist,planar,turn,sin,cos,max,min,clamp,hypot,PI} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {own} from './routine'
import {homeOf,placesOf} from './homelife'
import {near,person,isChild} from './kin'
import {remember} from './citizens'
import {fling,helmed,shielded} from './duel'
import {lose} from './things'
import {openNow} from './shops'
// Who comes back from the dead brings nothing along. They wake in what they were
// buried in, wash, look for something to wear, make what they cannot find, and
// only after a day or two of work look like themselves again.
const armed=a=>['guard','soldier','bandit'].includes(a.role),says=(w,a,line)=>{if(!w.silent&&dist(w.p,a)<13&&(w.until||0)<w.s.time)w.say(a.name+': '+line,3.6)}
export function strip(w,a,hours,grave){
 const old=hours>=8
 if(old)a.coins=0;a.lost=true;a.dirt=grave||old?1:.75
 if(helmed(a)&&old){fling(w,a,'helm',1.6*(a.size||1),0,.4)}
 if(shielded(a)&&old)fling(w,a,'shield',1,.4,.4)
 if(armed(a)&&!a.disarmed&&old)fling(w,a,'sword',.9,-.4,.4)
 if(armed(a)){a.disarmed=true;a.shieldless=true}
 if(old){a.bare=true;a.garb='rags'}
 a.needs={step:'look',until:0,garb:a.garb||null}
}
const bench=(w,a,kind,x,z,yaw)=>{w.spots=(w.spots||[]).filter(q=>q.id!==a.id);if(kind)w.spots.push({id:a.id,kind,x,z,yaw})}
// Somewhere to work: at home on the floor, or just where one stands.
function place(w,a,q){
 if(q.x!=null&&q.zone===w.s.zone)return q
 const o=homeOf(w,a,own);let p=null;if(o){const l=placesOf(w,o).list.filter(p=>p.kind==='floor'&&w.space.free(p.x+sin(p.yaw)*.5,p.z+cos(p.yaw)*.5,.42));p=l[(a.seed||0)%max(1,l.length)]}
 Object.assign(q,p?{x:p.x,z:p.z,yaw:p.yaw,home:o.id}:{x:a.x,z:a.z,yaw:a.yaw,home:null});q.zone=w.s.zone;return q
}
export function reclothe(w,a,dt,motion){
 const q=a.needs;if(!q||a.undead||w.s.zone)return false
 const s=w.s,t=s.time,h=hour(s);if(h<6||h>21.4)return false
 const next=(step,k=0)=>{bench(w,a);q.step=step;q.until=0;q.who=null;if(k)q.x=null},stay=(sec,action,task,kind)=>{const p=place(w,a,q);if(!motion(w,a,dt,v(p.x,0,p.z),q.home&&a.garb==='rags'?'Going home in rags':task,.3,1.25)){if(a.stuck>.9||t>(q.give||=t+90)){q.x=a.x;q.z=a.z}return false}q.give=0;if(!q.until){q.until=t+sec;if(kind)bench(w,a,kind,a.x,a.z,p.yaw)}a.yaw=turn(a.yaw,p.yaw,dt*4);a.action=action;a.task=task;return t>q.until}
 a.action='idle'
 if(q.step==='look'){
  q.until||=t+3.4;a.task='Looking at the rags on the bones';a.look=v(a.x+sin(a.yaw)*.4,a.y+.8,a.z+cos(a.yaw)*.4)
  if(!q.said){q.said=true;if(a.garb==='rags')says(w,a,['“These are the clothes they buried me in.”','“I am falling out of my own shirt.”','“I smell like a cellar.”'][(a.seed||0)%3])}
  if(t>q.until)next('wash');return true
 }
 if(q.step==='wash'){
  const done=stay(19,'scrub','Washing off the earth','tub');if(q.until)a.dirt=max(.1,(a.dirt||0)-dt/20)
  if(done)next(a.garb!=='rags'?'tools':!a.chest?'chest':'ask');return true
 }
 if(q.step==='chest'){
  // Everybody has one old set of clothes at the bottom of a chest. Only one.
  if(!homeOf(w,a,own)){next('ask');return true}
  if(stay(6.5,'open','Looking through the old chest','chest')){a.chest=true;dress(w,a,'found an old shirt in the chest');next('tools')}return true
 }
 if(q.step==='ask'){
  let b=q.who&&w.folk.find(b=>b.id===q.who&&b.hp>0);if(!b){b=w.folk.filter(b=>b!==a&&b.hp>0&&person(b)&&!b.undead&&!b.garb&&!b.abed&&!(b.scared>t)&&!isChild(s,b)&&b.fearOf!==a.id&&dist(a,b)<60&&!(q.no||[]).includes(b.id)).sort((x,y)=>dist(a,x)-20*near(s,a,x)-dist(a,y)+20*near(s,a,y))[0];if(!b||(q.no||[]).length>1){next((a.coins||0)>=12?'buy':'sew');return true}q.who=b.id;q.until=0;q.from=t}
  a.look=v(b.x,b.y+1.5,b.z);if(t-q.from>70){(q.no??=[]).push(b.id);q.who=null;return true}
  if(!motion(w,a,dt,b,'Asking '+b.name+' for clothes',1.15,1.4))return true
  a.yaw=turn(a.yaw,planar(a,b),dt*5);a.task='Asking '+b.name+' for clothes';if(!q.until){q.until=t+5.5;b.chat={with:a.id,until:t+5};a.chat={with:b.id,until:t+5};says(w,b,['“Take this. It has seen better days, but so have you.”','“You cannot walk about like that. Here.”','“It was my brother’s. Wear it out for him.”'][(b.seed||0)%3])}
  if(t>q.until){dress(w,a,'was given clothes by '+b.name);remember(b,'I gave '+a.name+' something to wear.');remember(a,b.name+' gave me clothes when I had none.');next('tools')}return true
 }
 if(q.step==='buy'){
  // Coins in the purse: the tailor has something for everybody.
  const b=w.folk.find(b=>b.id==='lisbet'&&openNow(w,b));if(!b||t-(q.from??=t)>110){next('sew');return true}
  if(!motion(w,a,dt,v(b.x+sin(b.yaw)*1.5,0,b.z+cos(b.yaw)*1.5),'Going to the tailor',.5,1.4))return true
  a.yaw=turn(a.yaw,planar(a,b),dt*5);a.task='Buying a shirt';if(!q.until)q.until=t+5;if(t>q.until){a.coins-=10;b.coins=(b.coins||0)+7;w.fx('coins',a,0);dress(w,a,'bought plain clothes from '+b.name);next('tools')}return true
 }
 if(q.step==='sew'){if(stay(52,'sew','Sewing a shirt out of sacking')){dress(w,a,'sewed a shirt out of sacking');next('tools')}return true}
 if(q.step==='tools'){
  // A soldier looks for what was dropped before making anything new.
  if(armed(a)){for(const [kind,missing] of [['sword',a.disarmed],['shield',a.shieldless&&a.role==='soldier'],['helm',a.bare&&a.role!=='bandit'&&!a.garb]]){if(!missing)continue
    const b=(w.loose?.bodies||[]).filter(b=>b.spec.name===kind&&!b.gone&&!b.hung&&hypot(b.c.x-a.x,b.c.z-a.z)<34&&Math.abs(b.c.y-a.y)<2&&b!==w.hold?.body).sort((x,y)=>hypot(x.c.x-a.x,x.c.z-a.z)-hypot(y.c.x-a.x,y.c.z-a.z))[0]
    if(b&&t<(q.seek||=t+60)){if(motion(w,a,dt,v(b.c.x,0,b.c.z),'Looking for the '+(kind==='helm'?'helmet':kind),.75,1.5)){a.task='Picking up the '+kind;lose(w,b);w.fx('clink',a,0);if(kind==='sword')a.disarmed=false;else if(kind==='shield')a.shieldless=false;else a.bare=false}return true}
    if(stay(48,'smith',kind==='sword'?'Forging a new sword':kind==='shield'?'Riveting a new shield':'Beating out a helmet','anvil')){if(kind==='sword')a.disarmed=false;else if(kind==='shield')a.shieldless=false;else a.bare=false;q.until=0;q.seek=0;bench(w,a)}return true}}
  else if(a.lost&&!isChild(s,a)){if(stay(26,'whittle','Carving a new handle')){a.lost=false;q.until=0}return true}
  a.lost=false;next('earn');q.at=gameHours(s)+30;return false
 }
 if(q.step==='earn'){
  a.dirt=max(0,(a.dirt||0)-dt/600)
  if(!a.garb){a.needs=null;return false}
  if(gameHours(s)<q.at)return false
  if(stay(40,'sew','Sewing new clothes')){a.garb=null;a.bare=armed(a)&&a.role!=='bandit';a.needs=a.bare?{step:'tools',until:0}:null;bench(w,a);remember(a,'I look like myself again.')}return true
 }
 return false
}
function dress(w,a,how){a.garb='plain';w.fx('swish',v(a.x,a.y+1,a.z),0);remember(a,'I '+how+'.');w.event('dressed',a.id)}
