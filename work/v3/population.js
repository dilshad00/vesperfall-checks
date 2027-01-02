import {v,sin,cos,min,max,hypot,floor,dist,turn,planar,hash,TAU} from './core'
import {gameHours} from './decay'
import {hour} from './days'
import {person,isChild,spouseOf,childrenOf,yearsOf,townOf} from './kin'
import {pillar,natureOf,roomy,guiltyOf,KIND} from './law'
import {passAway,note,hasPost} from './lives'
import {interrupt,remember} from './citizens'
import {watchman} from './routine'
import {HEARTS} from './graveyard'
// Too many people in one place. The game watches itself: when the picture has been too slow for a good
// while, the script is what holds it up, and a crowd lives round about, then the crowd grows smaller, one
// life at a time and always for a reason one can see or hear about: old age first, then a fever, a knife in
// an alley, or riders of Karth, the kingdom behind the mountains. Nobody the tale needs is ever taken,
// nobody who holds an office, and never a child. As soon as the game runs well again it stops, and for
// two days no new families come and no child is expected there.
//   w.strain  seconds of slowness, told by game.js        s.crowd = {n,left,next,done}        s.calm = until which hour
//   s.raid = {id,phase,t,x,z,from,kills,want}             a.raider, a.ail
export const REACH=62,ROOM=24,LONG=16
const get=(s,id)=>s.actors.find(a=>a.id===id)
export const crowdRound=(w,p=w.p,R=REACH)=>w.folk.filter(a=>a.hp>0&&!a.far&&!a.away&&person(a)&&hypot(a.x-p.x,a.z-p.z)<R)
// May this one go? Not whoever is needed, in office, in care, in love, in custody or in somebody's arms.
export function mayGo(w,a){
 const s=w.s;return a.hp>0&&person(a)&&!a.far&&!a.away&&!isChild(s,a)&&!/^kid/.test(a.role)&&!hasPost(a)&&!pillar(a)&&!a.office&&!a.was&&!a.patient&&!a.visit&&!a.bier&&!a.rite&&!a.riter&&!a.wedding&&!a.law&&!a.bound&&!a.tied&&!a.roped&&a.altar==null&&!a.duty&&!a.lifted&&!a.infant&&!a.due&&!a.reunion&&!a.marvel&&!a.ail&&!a.plot&&s.worthy!==a.id&&s.worthy?.id!==a.id&&!guiltyOf(s,a)
}
// Those whom nobody waits for go first; a mother of small children last of all.
const missed=(s,a)=>childrenOf(s,a).filter(b=>b.hp>0&&isChild(s,b)).length*3+(get(s,spouseOf(s,a))?.hp>0?1:0)+(a.trade?.5:0)
export const quietNow=s=>s.calm>gameHours(s)
const tell=(w,t)=>{w.record(t);if(!w.silent&&!w.p.away&&!w.p.stroll)w.say(t,5)}
const placeOf=(s,p)=>{const V=(s.villages||[]).find(q=>hypot(q.x-p.x,q.z-p.z)<50);if(V)return V.name;const k=Object.keys(HEARTS).sort((a,b)=>hypot(HEARTS[a].x-p.x,HEARTS[a].z-p.z)-hypot(HEARTS[b].x-p.x,HEARTS[b].z-p.z))[0];return HEARTS[k]?.name||'the village'}
export function stepPopulation(w){
 const s=w.s;if(s.zone||w.staged||w.p.away)return
 if(s.raid)stepRaid(w);else for(const a of s.actors)if(a.raider&&a.hp>0){s.actors=s.actors.filter(b=>!(b.raider&&b.hp>0));w.folkChanged=true;break}
 if(s.cheats?.immortal){s.crowd=null;return}
 let C=s.crowd
 if(!C){
  if(!((w.strain||0)>=LONG))return;const l=crowdRound(w),open=l.filter(a=>mayGo(w,a));if(l.length<=ROOM+2||!open.length)return
  C=s.crowd={n:l.length,left:max(1,min(12,Math.ceil((l.length-ROOM)*.55),open.length)),next:s.time+5,done:0};s.calm=gameHours(s)+48;w.event('crowded',l.length)
 }
 // Well again, empty enough, or nobody left who may go.
 const l=crowdRound(w);if(!(w.strain>0)||l.length<=ROOM||C.left<=0){s.crowd=null;s.calm=gameHours(s)+48;return}
 if(s.time<C.next||s.raid||l.some(a=>a.ail))return
 const open=l.filter(a=>mayGo(w,a)).sort((a,b)=>missed(s,a)-missed(s,b));if(!open.length){s.crowd=null;return}
 const h=hour(s),day=h>7&&h<20,turnOf=C.done%4,peace=s.cheats?.peace||s.cheats?.quiet;C.done++;C.next=s.time+26+14*Math.random()
 const old=open.filter(a=>yearsOf(s,a)>=58).sort((a,b)=>yearsOf(s,b)-yearsOf(s,a))[0];if(old){C.left--;passAway(w,old);return}
 if(turnOf===1&&!peace&&day&&C.left>=3&&!(s.raidAt>gameHours(s))&&raid(w,min(4,C.left),l)){C.left-=s.raid.want;C.next=s.time+75;return}
 if(turnOf===2&&!peace&&murder(w,open)){C.left--;C.next=s.time+60;return}
 const a=open[floor(Math.random()*min(3,open.length))];a.ail={t:s.time};C.left--;remember(a,'I do not feel well today.')
}
// ------------------------------------------------------------- a fever
// Home if it is near, down on the knees, and then no more. Out of sight it takes no time.
export function ailMind(w,a,dt,walk){
 const s=w.s,q=a.ail;if(!q)return false;const since=s.time-q.t;if(a.actionLocked||a.seat>=0||a.carry||a.dish)interrupt(w,a)
 if(dist(a,w.p)>50&&since>3||since>34){a.ail=null;passAway(w,a,'after a short fever');return true}
 if(since<20&&dist(a,a.home)>1.6&&dist(a,a.home)<40&&!walk(w,a,dt,v(a.home.x,0,a.home.z),'Going home with a fever',.8,.8))return true
 a.action='kneel';a.task='Burning with fever';a.speed=0;return true
}
// ------------------------------------------------------------- a knife: law.js does the deed, and the law follows
function murder(w,open){
 const s=w.s;if((s.cases||[]).filter(c=>['report','wanted','held','cell','summon','hearing'].includes(c.phase)).length>=3)return false
 const l=w.folk.filter(a=>roomy(w,a)&&!pillar(a)&&!a.plot&&!a.ail&&!a.office&&!watchman(a)&&!guiltyOf(s,a)&&natureOf(a)<-.15).sort((a,b)=>natureOf(a)-natureOf(b));
 for(const a of l){const b=open.filter(b=>b!==a&&dist(a,b)<60&&spouseOf(s,a)!==b.id).sort((x,y)=>dist(a,x)-dist(a,y))[0];if(b){a.plot={kind:'murder',victim:b.id,till:s.time+75,blows:0};w.event('plotted',a.id+'>'+b.id);return true}}
 return false
}
void KIND
// ------------------------------------------------------------- riders of Karth
const NAMES=['Varek','Osmund','Drustan','Halvar','Ketil','Ragnor','Sten','Ulric']
export function raid(w,want,near=crowdRound(w)){
 const s=w.s,c=near.reduce((q,a)=>({x:q.x+a.x/near.length,z:q.z+a.z/near.length}),{x:0,z:0}),f=w.forward||v(0,0,1);let at=null,best=-9
 for(let i=0;i<48;i++){const a=i*TAU/24,R=i<24?44:34,x=c.x+sin(a)*R,z=c.z+cos(a)*R,y=w.land.floor(x,z),d=hypot(x-w.p.x,z-w.p.z);if(d<26||!w.space.free(x,z,.6)||w.land.wet?.(x,z)||Math.abs(y-w.land.floor(c.x,c.z))>9)continue;const q=-((x-w.p.x)*f.x+(z-w.p.z)*f.z)/max(1,d)+.3*hash(i,floor(s.time));if(q>best){best=q;at=v(x,y,z)}}
 if(!at)return false
 const n=(s.raids||0)+1,team=3+(want>2?1:0),name=placeOf(s,c);s.raids=n;s.raidAt=gameHours(s)+30;s.raid={id:n,phase:'come',t:s.time,x:c.x,z:c.z,from:[at.x,at.z],kills:0,want:min(want,3),name}
 for(let i=0;i<team;i++){const x=at.x+(i%2)*1.1,z=at.z+floor(i/2)*1.1;s.actors.push({id:'karth'+n+'-'+i,name:NAMES[(n*3+i)%NAMES.length]+' of Karth',role:'bandit',raider:1,x,z,y:w.land.floor(x,z),home:{x:at.x,z:at.z},yaw:Math.atan2(c.x-x,c.z-z),zone:0,hp:80,maxHP:80,memory:['We were told to bring fear over the mountains.'],trust:-5,scared:0,task:'Riding out',seed:700+n*5+i,action:'idle',start:0,duration:0,actionLocked:false,stride:0,gait:0,route:[],speed:0,stuck:0,hunger:0,seat:-1,bites:0,meals:0,carry:null,tree:null,work:0,leg:i,coins:12+i*5})}
 w.folkChanged=true;w.fx('bell',v(c.x,w.land.floor(c.x,c.z)+8,c.z),0);tell(w,'Riders of Karth fall upon '+name+'! The bell calls the watch.');note(w,'raid','Riders of Karth fell upon '+name+'.');w.event('raid',n);return true
}
const riders=w=>w.folk.filter(a=>a.raider&&a.hp>0)
function stepRaid(w){
 const s=w.s,q=s.raid,l=riders(w),since=s.time-q.t;if(!w.folkChanged&&!l.length){over(w);return}
 // People run from drawn steel.
 for(const a of w.folk){if(a.hp<=0||a.raider||!person(a)||watchman(a)||a.ail)continue;const r=l.find(r=>dist(r,a)<11);if(r&&q.phase!=='leave'){a.scared=max(a.scared||0,s.time+4);a.fearOf=r.id}}
 if(q.phase==='come'&&(since>45||l.some(r=>hypot(r.x-q.x,r.z-q.z)<16)))q.phase='fight'
 if(q.phase!=='leave'&&(q.kills>=q.want||since>130||l.length<2)){q.phase='leave';q.gone=s.time;if(l.length)tell(w,'The riders of Karth turn back.')}
 if(q.phase==='leave'){let some=false;for(const r of l)if(hypot(r.x-q.from[0],r.z-q.from[1])<3||dist(r,w.p)>60||s.time-q.gone>45&&dist(r,w.p)>22||s.time-q.gone>100){r.hp=0;r.buried=r.gone=true;some=true}if(some){s.actors=s.actors.filter(a=>!(a.raider&&a.gone));w.folkChanged=true}}
}
function over(w){const s=w.s,q=s.raid;s.raid=null;s.actors=s.actors.filter(a=>!(a.raider&&a.hp>0));w.folkChanged=true;note(w,'raid',q.kills?'The riders of Karth killed '+q.kills+(q.kills===1?' person in ':' people in ')+q.name+'.':'The watch drove the riders of Karth away.');w.event('raid over',q.kills)}
// Who has fallen to them, told by the blow itself (citizens.js).
export function slainBy(w,a,b){const s=w.s;if(!s.raid||!a.raider||b.hp>0)return;s.raid.kills++;b.killer=a.id;w.record(b.name+' was killed by riders of Karth.');note(w,'death',b.name+' was killed by riders of Karth.')}
export function raiderMind(w,a,dt,walk,defend){
 const s=w.s,q=s.raid,t=s.time;if(!q){a.task='Waiting';return}
 if(q.phase==='leave'){walk(w,a,dt,v(q.from[0],0,q.from[1]),'Riding home to Karth',.8,3.4);return}
 const p=w.p,guard=w.folk.filter(b=>watchman(b)&&b.hp>0&&dist(a,b)<8).sort((x,y)=>dist(a,x)-dist(a,y))[0]
 if(!s.safe&&!s.cheats?.peace&&!p.away&&dist(a,p)<6.5&&Math.abs(p.y-a.y)<3&&p.hp>0){defend(w,a,dt,p);return}
 if(guard){defend(w,a,dt,guard);return}
 let b=a.prey_&&w.folk.find(b=>b.id===a.prey_&&b.hp>0);if(!b||t>(a.preyTill||0)){b=w.folk.filter(b=>mayGo(w,b)&&!b.abed&&hypot(b.x-q.x,b.z-q.z)<REACH&&!w.folk.some(r=>r!==a&&r.raider&&r.hp>0&&r.prey_===b.id)).sort((x,y)=>dist(a,x)-dist(a,y))[0];a.prey_=b?.id;a.preyTill=t+16}
 if(b&&q.kills<q.want){defend(w,a,dt,b);return}
 if(walk(w,a,dt,v(q.x+2*sin(a.leg*2),0,q.z+2*cos(a.leg*2)),'Looking for somebody',1,2.6)){a.yaw=turn(a.yaw,planar(a,p),dt*2);a.task='Shouting for the king';a.action='idle'}
}
void townOf
