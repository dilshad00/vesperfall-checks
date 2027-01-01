import {v,add,point,planar,turn,dist,min,max,abs,sin,clamp,angleDiff} from './core'
import {hour} from './days'
import {newBeds} from './townsfolk'
import {remember,hostile,walkTo} from './citizens'
import {plots} from './places'
import {present,isChild} from './kin'
import {comeDown} from './upstairs'
import {homeOf,goToBed,getUp,atHome,leaveSeat,countMats} from './homelife'

// Who keeps which hours, and where they go when the work is done.
const beds={mael:'royal',isolde:'royal',joan:'royal',lucan:'royal',emmet:'inn',orr:'orrs',vale:'vales',iva:'ivas',una:'inn',sera:'seras',bram:'brams',rin:'healer',ansel:'college',corvin:'corvins',wren:'wrens',marrow:'salt2',tamsin:'salt1',odessa:'salt3',hob:'salt4',jory:'salt5',pip:'salt1',grete:'quay',wat:'farm',maud:'farm',robin:'farm',garrick:'hut',oswin:'mill',edda:'mere',bertram:'watch',torvald:'high3',sigrid:'high0',nils:'high2',astrid:'high1',hask:'new0',dunstan:'new1',maren:'new1',tib:'new1',linnet:'new2',ysolde:'school',corbin:'school',thane:'school',nia:'school',osric:'school',fen:'school',...newBeds}
// Until a house stands, its people sleep in the camp.
let state=null
export const own=a=>{if(a.house)return a.house;const b=beds[a.bedOf||a.id];return (a.id==='una'||a.id==='emmet')&&state?.keyGiven&&state.lodge>=10?'lodge':b}
const bed=(w,a)=>{const b=own(a);return plots.some(p=>p.id===b)&&!w.town.doors[b]?'camp':b}
// Each village has its own evening fire.
const fires={
 bell:{x:4.12,z:4.93,inn:'inn',face:-Math.PI/2,spots:[[2.48,4.26],[2.42,5.62],[3.08,3.32],[1.72,4.92],[2.98,6.5]]},
 salt:{x:151.2,z:.55,inn:'quay',face:Math.PI,spots:[[149.7,1.35],[152.6,1.45],[151.3,2.35],[149.8,-.6],[152.7,-.55],[153.3,.5]]},
 hollow:{x:-52,z:24,inn:'camp',face:-2.4,spots:[[-53.6,25],[-50.6,22.7],[-50.4,25.2],[-52,26.2],[-53.7,22.8]]}
}
const circle={orr:0,vale:1,una:2,bram:3,corvin:4,marrow:0,tamsin:1,hob:2,jory:3,odessa:4,pip:5,hask:0,dunstan:1,linnet:2,maren:3,tib:4}
const homeFire=a=>/^new/.test(own(a))?fires.hollow:/^salt|^quay/.test(beds[a.id])?fires.salt:fires.bell
export const watchman=a=>a.role==='guard'||a.role==='soldier'
const late=a=>(a.seed%5)*.17
const busy=(w,a)=>a.actionLocked||a.carry||a.dish||a.seat>=0||w.s.innMeal&&(a.role==='host'||a.role==='courier')
export function wantsBed(w,a){
 if(a.undead||!own(a)||a.duty||a.law||a.wedding||a.hp<89||a.scared>w.s.time||w.s.zone)return false
 // The healer, whoever that is now, sits up with anyone who is hurt.
 if(['healer','physician','nurse'].includes(a.role)&&w.s.actors.some(b=>b.hp>0&&b.hp<89&&b.zone===0&&!hostile(w,b)))return false
 const h=hour(w.s)
 return h>=(isChild(w.s,a)?20.3:21.7)+late(a)||h<5.7+late(a)
}
// Returns true while the routine, rather than a trade, decides what to do.
// Fields that point into the room are never saved.
const secret=a=>{if(a.homely)return;for(const k of ['homely','indoors','lie','back'])Object.defineProperty(a,k,{value:null,writable:true,enumerable:false,configurable:true});a.homely=true}
// Called first of all: whoever lies in bed stays there until there is a reason to rise.
export function resting(w,a,dt){
 secret(a);state=w.s;const t=w.s.time
 if(!a.abed&&a.up){const o=homeOf(w,a,own);if(!o){a.up=null;a.perch=0;return false}if(wantsBed(w,a)&&goToBed(w,a,dt,walkTo,o,own))return true;a.abedAt=null;comeDown(w,a,dt,o);return true}
 if(!a.abed){if(a.indoors&&(a.scared>t||a.duty||a.undead||a.mend))leaveSeat(a);return false}
 const o=homeOf(w,a,own);if(!o||a.undead||a.scared>t||a.knocked>t||!wantsBed(w,a)||!goToBed(w,a,dt,walkTo,o,own)){getUp(w,a);return false}
 return true
}
export function routine(w,a,dt){
 state=w.s;const old=a.indoors,done=day(w,a,dt);if(a.indoors&&a.indoors===old&&!a.homeNow)leaveSeat(a);return done
}
function day(w,a,dt){
 a.homeNow=false
 if(w.s.zone||busy(w,a)||a.work)return false
 const h=hour(w.s),t=w.s.time
 if(wantsBed(w,a)){
  const o=homeOf(w,a,own);if(o){countMats(w,own);a.homeNow=true;if(goToBed(w,a,dt,walkTo,o,own))return true}
  const door=w.town.doors[bed(w,a)]
  if(!door)return false
  if(walkTo(w,a,dt,door,'Going home to sleep',.42,1.42)){a.asleep=true;a.route=[];a.gait=0;w.folkChanged=true}
  return true
 }
 const storm=w.air?.storm>.86&&w.air.rain>.7
 // Meals, bad weather and every other evening belong to the house.
 const evening=h>=18.1+late(a)&&(circle[a.id]==null||isChild(w.s,a)||((w.s.day||0)+a.seed)%2===0),noon=h>12&&h<13.2&&((w.s.day||0)+a.seed)%3===0&&!isChild(w.s,a)
 if((evening||noon||storm)&&own(a)&&a.role!=='merchant'&&!watchman(a)&&!(a.role==='king'&&h<20)&&!(w.s.innMeal&&own(a)==='inn')){const o=homeOf(w,a,own);if(o&&(evening||dist(a,o.mid)<48)){countMats(w,own);if(atHome(w,a,dt,walkTo,o)){a.homeNow=true;return true}}}
 if(storm&&circle[a.id]!=null&&a.role!=='merchant'){
  const f=homeFire(a),door=w.town.doors[f.inn],i=circle[a.id],salt=f===fires.salt,to=v(door.x+(salt?(i-2)*.6:i%2?.34:-.36),0,door.z+(salt?(i%2?-.3:.1):(i-1.5)*.62))
  if(walkTo(w,a,dt,to,'Running for shelter',.4,3.02)){a.task='Sheltering from the storm';a.yaw=turn(a.yaw,f.face,dt*3)}
  return true
 }
 if(circle[a.id]!=null&&h>=18.1+late(a)){
  const f=homeFire(a),[x,z]=f.spots[circle[a.id]]
  if(walkTo(w,a,dt,v(x,0,z),'Joining the others by the fire',.3,1.44)){
   a.yaw=turn(a.yaw,planar(a,f),dt*3)
   a.task='Sharing the day by the fire'
   const other=a.chat&&a.chat.until>t&&w.folk.find(b=>b.id===a.chat.with)
   if(other)a.look=v(other.x,other.y+1.55,other.z)
   a.action=(t+a.seed*3.1)%11<(f===fires.salt?3:6)?'warm':f===fires.salt?'toast':'idle'
  }
  return true
 }
 return false
}
export function stepSleep(w){
 const s=w.s,h=hour(s)
 let changed=w.folkChanged
 for(const a of s.actors){
  if(!a.asleep||a.zone!==s.zone)continue
  if(a.hp<=0||!wantsBed(w,a)&&(h>5&&h<21)||a.knocked>s.time){
   const door=w.town.doors[bed(w,a)]||a.home
   Object.assign(a,{asleep:false,x:door.x,z:door.z,y:w.land.floor(door.x,door.z),route:[],action:'idle',actionLocked:false,hp:max(a.hp,min(100,a.hp+20))})
   changed=true
  }
 }
 if(changed){w.folk=s.actors.filter(a=>present(s,a));w.folkChanged=false}
}
export const sleepers=(w,house)=>w.s.actors.filter(a=>(a.asleep||a.abed)&&a.hp>0&&own(a)===house)
export function knock(w,a){
 a.knocked=w.s.time+70
 remember(a,'You woke me in the night.')
 if(a.trust<2)a.trust=max(-5,a.trust-1)
 stepSleep(w)
}
// ---- news. Each item is known only to those who saw it or were told.
export function news(w,text,trust=0,knowers=[]){
 const s=w.s,list=s.news??=[]
 const item={id:s.newsCount=(s.newsCount||0)+1,text,trust}
 list.push(item);if(list.length>18)list.shift()
 for(const q of knowers){const a=typeof q==='string'?s.actors.find(b=>b.id===q):q;if(a)(a.heard??=[]).push(item.id)}
 return item
}
const talks=a=>a.hp>0&&!a.abed&&!a.undead&&!a.fall&&!a.tumble&&!a.roped&&!a.tied&&a.role!=='wolf'&&a.role!=='wraith'&&a.role!=='bandit'
export function stepGossip(w){
 const s=w.s,t=s.time,list=s.news
 if(!list?.length)return
 for(const a of w.folk){
  if(!talks(a)||a.scared>t||(a.talkAt||0)>t||!a.heard?.length)continue
  for(const b of w.folk){
   if(b===a||!talks(b)||b.scared>t||(b.talkAt||0)>t||dist(a,b)>2.7||abs(a.y-b.y)>1)continue
   let item=null
   for(let i=list.length-1;i>=0;i--)if(a.heard.includes(list[i].id)&&!b.heard?.includes(list[i].id)&&!list[i].text.includes(b.name)&&!list[i].text.includes(a.name)){item=list[i];break}
   if(!item)continue
   ;(b.heard??=[]).push(item.id);if(b.heard.length>24)b.heard.shift()
   a.talkAt=t+7;b.talkAt=t+5
   a.chat={with:b.id,until:t+3.4};b.chat={with:a.id,until:t+3.4}
   remember(b,a.name+' told me you '+item.text+'.')
   // Hearsay counts for less than seeing it, and friends doubt bad news.
   if(item.trust)b.trust=clamp(b.trust+Math.sign(item.trust)*(item.trust<0&&b.trust>=3?0:1),-5,5)
   w.event('gossip',b.id)
   if(!w.silent&&dist(w.p,a)<6.5&&(w.until||0)<t)w.say(a.name+' to '+b.name+': “Did you hear? The traveller '+item.text+'.”',3.3)
   break
  }
 }
}
